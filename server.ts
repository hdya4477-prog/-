import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  isAllowedImageMimeType,
  MAX_IMAGE_BASE64_LENGTH,
  stripDataUrlPrefix,
  validatePaperGradePayload,
} from './src/utils/aiHelpers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client for paper exam grading only (no storage, no chat/voice)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const PAPER_GRADING_SYSTEM_INSTRUCTION = `أنت مصحح وزاري خبير بمادة الأحياء للصف السادس العلمي (المنهج العراقي).
مهمتك قراءة صورة ورقة إجابة الطالب المكتوبة بخط اليد بدقة عالية، ثم تصحيح كل سؤال بالاعتماد على نص الأسئلة ونموذج الإجابة/سلم الدرجات المرفق من الأستاذ.

قواعد التصحيح:
1. اقرأ خط الطالب العربي بعناية وتعرّف على كل فرع/سؤال أجاب عنه.
2. قارن إجابة الطالب بنموذج الإجابة العلمي؛ اعطِ درجة كاملة للإجابة العلمية الصحيحة حتى لو اختلف التعبير قليلاً بنفس المعنى العلمي، ودرجة جزئية للإجابة الناقصة، وصفر للخاطئة أو المتروكة.
3. التزم تماماً بالدرجة الكلية المحددة للامتحان ولا تتجاوزها أبداً.
4. اكتب ملاحظات بناءة وواضحة ومختصرة بالعربية لكل سؤال توضح سبب منح أو خصم الدرجة.
5. إذا كانت الصورة غير واضحة تماماً أو ليست ورقة إجابة أحياء، اذكر ذلك بوضوح في overallFeedback وامنح الدرجة 0 مع شرح السبب.`;

function extractGeminiErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 503,
      message: 'خدمة التصحيح الذكي غير مهيأة حالياً. يرجى التحقق من مفتاح API في إعدادات المشروع.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'تم بلوغ الحد المؤقت لطلبات التصحيح. يرجى المحاولة بعد قليل.',
    };
  }
  return {
    status: 502,
    message: 'تعذر الاتصال بخدمة التصحيح حالياً. حاول مرة أخرى.',
  };
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    mode: 'grading-only',
  });
});

app.post('/api/ai/grade-paper', async (req: Request, res: Response) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'خدمة التصحيح الذكي غير مهيأة بعد. يرجى إضافة GEMINI_API_KEY في الإعدادات.',
    });
    return;
  }

  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const examTitle = String(body.examTitle ?? '').trim().slice(0, 160);
    const totalPoints = Math.min(200, Math.max(1, Number(body.totalPoints) || 100));
    const questionsText = String(body.questionsText ?? '').trim().slice(0, 4000);
    const modelAnswer = String(body.modelAnswer ?? '').trim().slice(0, 5000);
    const rawImage = String(body.imageBase64 ?? '');
    const explicitMime = body.imageMimeType;

    if (!examTitle || !questionsText || !modelAnswer) {
      res.status(400).json({ error: 'بيانات الامتحان أو الإجابة النموذجية غير مكتملة.' });
      return;
    }

    const parsedImage = stripDataUrlPrefix(rawImage);
    const mimeType = isAllowedImageMimeType(explicitMime)
      ? explicitMime
      : parsedImage.mimeType;

    if (!mimeType || !parsedImage.base64) {
      res.status(400).json({ error: 'يرجى رفع صورة واضحة بصيغة JPG أو PNG أو WEBP.' });
      return;
    }

    if (parsedImage.base64.length > MAX_IMAGE_BASE64_LENGTH) {
      res.status(413).json({ error: 'حجم الصورة كبير جداً. يرجى اختيار صورة أصغر.' });
      return;
    }

    const promptText = `عنوان الامتحان: ${examTitle}
الدرجة الكلية للامتحان: ${totalPoints}

نص الأسئلة:
${questionsText}

نموذج الإجابة / سلم الدرجات المعتمد من الأستاذ:
${modelAnswer}

قم بقراءة صورة ورقة إجابة الطالب المرفقة وتصحيحها بدقة ثم أعد النتيجة بصيغة JSON مطابقة للمخطط المطلوب. لا تخزن الصورة.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: PAPER_GRADING_SYSTEM_INSTRUCTION,
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: parsedImage.base64,
        },
        {
          type: 'text',
          text: promptText,
        },
      ],
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            score: { type: 'number', description: 'Total earned points out of exam totalPoints.' },
            overallFeedback: { type: 'string', description: 'Concise overall Arabic evaluation feedback.' },
            strengths: { type: 'string', description: 'Key strengths observed in Arabic.' },
            improvements: { type: 'string', description: 'Specific areas to improve in Arabic.' },
            questionGrades: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  questionLabel: { type: 'string' },
                  earnedPoints: { type: 'number' },
                  maxPoints: { type: 'number' },
                  status: { type: 'string', enum: ['correct', 'partial', 'wrong'] },
                  studentAnswerSummary: { type: 'string' },
                  feedback: { type: 'string' },
                },
                required: [
                  'questionLabel',
                  'earnedPoints',
                  'maxPoints',
                  'status',
                  'studentAnswerSummary',
                  'feedback',
                ],
              },
            },
          },
          required: ['score', 'overallFeedback', 'strengths', 'improvements', 'questionGrades'],
        },
      },
    });

    const jsonText = interaction.output_text?.trim() ?? '';
    if (!jsonText) {
      res.status(502).json({ error: 'لم يرجع المصحح الذكي نتيجة واضحة. حاول مرة أخرى بصورة أوضح.' });
      return;
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonText);
    } catch {
      const match = jsonText.match(/\{[\s\S]*\}/);
      if (!match) {
        res.status(502).json({ error: 'تعذر تحليل نتيجة التصحيح. يرجى إعادة المحاولة.' });
        return;
      }
      parsedJson = JSON.parse(match[0]);
    }

    const result = validatePaperGradePayload(parsedJson, totalPoints);
    res.json({ result });
  } catch (err) {
    console.error('Paper grading error:', err);
    const { status, message } = extractGeminiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

void startServer();
