export const ALLOWED_IMAGE_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AllowedImageMime = (typeof ALLOWED_IMAGE_MIMES)[number];

export const MAX_IMAGE_BASE64_LENGTH = 7 * 1024 * 1024; // ~5 MB decoded image cap for temporary grading only
export const MAX_QUESTION_GRADES = 25;
export const CHAT_RETENTION_HOURS = 24;
export const CHAT_RETENTION_MS = CHAT_RETENTION_HOURS * 60 * 60 * 1000;

export function getChatCutoffMs(nowMs: number = Date.now()): number {
  return Math.max(0, nowMs - CHAT_RETENTION_MS);
}

export function isChatMessageExpired(
  createdAtIsoOrMs: string | number | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (createdAtIsoOrMs === null || createdAtIsoOrMs === undefined || createdAtIsoOrMs === '') {
    return false;
  }
  const ms =
    typeof createdAtIsoOrMs === 'number'
      ? createdAtIsoOrMs
      : Date.parse(createdAtIsoOrMs);
  if (!Number.isFinite(ms)) return false;
  return ms < getChatCutoffMs(nowMs);
}

export function isAllowedImageMimeType(mime: unknown): mime is AllowedImageMime {
  return (
    typeof mime === 'string' &&
    (ALLOWED_IMAGE_MIMES as readonly string[]).includes(mime.toLowerCase())
  );
}

export function stripDataUrlPrefix(raw: string): {
  base64: string;
  mimeType: AllowedImageMime | null;
} {
  const trimmed = raw.trim();
  const match = trimmed.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,([\s\S]+)$/);
  if (match) {
    const mimeCandidate = match[1].toLowerCase();
    return {
      base64: match[2].replace(/\s+/g, ''),
      mimeType: isAllowedImageMimeType(mimeCandidate) ? mimeCandidate : null,
    };
  }
  return {
    base64: trimmed.replace(/\s+/g, ''),
    mimeType: null,
  };
}

export interface NormalizedQuestionGrade {
  questionLabel: string;
  earnedPoints: number;
  maxPoints: number;
  status: 'correct' | 'partial' | 'wrong';
  studentAnswerSummary: string;
  feedback: string;
}

export interface NormalizedPaperGrade {
  score: number;
  totalPoints: number;
  percentage: number;
  overallFeedback: string;
  strengths: string;
  improvements: string;
  questionGrades: NormalizedQuestionGrade[];
}

function clampTextValue(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function clampNumber(raw: unknown, min: number, max: number, fallback = 0): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num * 10) / 10));
}

export function validatePaperGradePayload(
  raw: unknown,
  examTotalPoints: number,
): NormalizedPaperGrade {
  const safeTotal = clampNumber(examTotalPoints, 1, 200, 100);
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  const rawQuestions = Array.isArray(obj.questionGrades) ? obj.questionGrades : [];
  const questionGrades: NormalizedQuestionGrade[] = rawQuestions
    .slice(0, MAX_QUESTION_GRADES)
    .map((entry, idx) => {
      const q = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {};
      const maxPts = clampNumber(q.maxPoints, 0.5, safeTotal, 10);
      const earnedPts = clampNumber(q.earnedPoints, 0, maxPts, 0);
      const rawStatus = typeof q.status === 'string' ? q.status : '';
      const status: NormalizedQuestionGrade['status'] =
        rawStatus === 'correct' || rawStatus === 'partial' || rawStatus === 'wrong'
          ? rawStatus
          : earnedPts >= maxPts
            ? 'correct'
            : earnedPts > 0
              ? 'partial'
              : 'wrong';
      return {
        questionLabel: clampTextValue(q.questionLabel, 80) || `سؤال ${idx + 1}`,
        earnedPoints: earnedPts,
        maxPoints: maxPts,
        status,
        studentAnswerSummary: clampTextValue(q.studentAnswerSummary, 180) || '—',
        feedback: clampTextValue(q.feedback, 240) || 'تم التصحيح وفق نموذج الإجابة.',
      };
    });

  const sumFromQuestions =
    questionGrades.length > 0
      ? Math.round(questionGrades.reduce((acc, q) => acc + q.earnedPoints, 0) * 10) / 10
      : null;

  const scoreCandidate =
    raw && typeof obj.score === 'number' && Number.isFinite(obj.score)
      ? obj.score
      : (sumFromQuestions ?? 0);

  const score = clampNumber(scoreCandidate, 0, safeTotal, 0);
  const percentage = Math.min(100, Math.max(0, Math.round((score / safeTotal) * 100)));

  // Keep Firestore documents compact for economical storage across 2,000+ students
  return {
    score,
    totalPoints: safeTotal,
    percentage,
    overallFeedback:
      clampTextValue(obj.overallFeedback, 600) || 'تم تصحيح ورقة الامتحان وفق الإجابة النموذجية.',
    strengths: clampTextValue(obj.strengths, 300) || 'تم رصد الإجابات الصحيحة في الورقة.',
    improvements:
      clampTextValue(obj.improvements, 300) || 'راجع الأسئلة التي فقدت فيها درجات لضمان الدرجة الكاملة.',
    questionGrades,
  };
}

export function calculatePaperStats(
  submissions: ReadonlyArray<{ percentage: number }>,
): { count: number; averagePercentage: number; passedCount: number } {
  if (submissions.length === 0) {
    return { count: 0, averagePercentage: 0, passedCount: 0 };
  }
  let sum = 0;
  let passedCount = 0;
  for (const s of submissions) {
    const pct = Number.isFinite(s.percentage) ? s.percentage : 0;
    sum += pct;
    if (pct >= 50) passedCount += 1;
  }
  return {
    count: submissions.length,
    averagePercentage: Math.round(sum / submissions.length),
    passedCount,
  };
}
