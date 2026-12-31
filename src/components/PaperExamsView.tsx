import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileScan,
  Loader2,
  Plus,
  Printer,
  Trash2,
  Upload,
  XCircle,
  AlertTriangle,
  Save,
  ArrowRight,
  Eye,
} from 'lucide-react';
import {
  clampText,
  FIELD_LIMITS,
  type PaperExamRecord,
  type PaperQuestionGrade,
  type PaperSubmissionRecord,
} from '../types';
import { calculatePaperStats, type NormalizedPaperGrade } from '../utils/aiHelpers';
import { compressImageFile, type CompressedImageResult } from '../utils/imageCompress';

export interface NewPaperExamInput {
  title: string;
  chapterLabel: string;
  durationMinutes: number;
  totalPoints: number;
  questionsText: string;
  modelAnswer: string;
  instructions: string;
}

interface PaperExamsViewProps {
  exams: PaperExamRecord[];
  submissions: PaperSubmissionRecord[];
  isAdmin: boolean;
  isSignedIn: boolean;
  currentUserName: string;
  onCreateExam: (input: NewPaperExamInput) => Promise<void>;
  onDeleteExam: (examId: string) => Promise<void>;
  onSaveSubmission: (payload: {
    exam: PaperExamRecord;
    grade: NormalizedPaperGrade;
    imageFileName: string;
  }) => Promise<void>;
  onReviewSubmission: (payload: {
    submission: PaperSubmissionRecord;
    score: number;
    teacherNote: string;
  }) => Promise<void>;
  onDeleteSubmission: (submissionId: string) => Promise<void>;
}

function statusMeta(status: PaperQuestionGrade['status']): { label: string; className: string } {
  if (status === 'correct') {
    return {
      label: 'صحيحة',
      className: 'text-[#15803D] dark:text-[#86EFAC]',
    };
  }
  if (status === 'partial') {
    return {
      label: 'جزئية',
      className: 'text-[#B45309] dark:text-[#FCD34D]',
    };
  }
  return {
    label: 'خاطئة',
    className: 'text-[#B91C1C] dark:text-[#FCA5A5]',
  };
}

function performanceLabel(pct: number): string {
  if (pct >= 90) return 'ممتاز';
  if (pct >= 80) return 'جيد جداً';
  if (pct >= 65) return 'جيد';
  if (pct >= 50) return 'مقبول';
  return 'يحتاج مراجعة';
}

export function PaperExamsView({
  exams,
  submissions,
  isAdmin,
  isSignedIn,
  currentUserName,
  onCreateExam,
  onDeleteExam,
  onSaveSubmission,
  onReviewSubmission,
  onDeleteSubmission,
}: PaperExamsViewProps) {
  const [section, setSection] = useState<'exams' | 'submissions'>('exams');
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Admin create exam form state
  const [title, setTitle] = useState('');
  const [chapterLabel, setChapterLabel] = useState('الفصل الأول: الخلية');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [totalPoints, setTotalPoints] = useState(20);
  const [questionsText, setQuestionsText] = useState('');
  const [modelAnswer, setModelAnswer] = useState('');
  const [instructions, setInstructions] = useState('اكتب الإجابات بخط واضح ورقّم كل سؤال وفرع، ثم صوّر الورقة بإضاءة جيدة.');
  const [formError, setFormError] = useState('');
  const [savingExam, setSavingExam] = useState(false);

  // Student upload & AI grading state
  const [photo, setPhoto] = useState<CompressedImageResult | null>(null);
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState('');
  const [latestGrade, setLatestGrade] = useState<NormalizedPaperGrade | null>(null);

  // Admin review state
  const [activeSubId, setActiveSubId] = useState<string | null>(null);
  const [reviewScore, setReviewScore] = useState<string>('');
  const [reviewNote, setReviewNote] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const selectedExam = exams.find((e) => e.id === selectedExamId) ?? null;

  useEffect(() => {
    setPhoto(null);
    setGradeError('');
    setLatestGrade(null);
  }, [selectedExamId]);

  const handleFileChosen = async (file: File | undefined) => {
    if (!file) return;
    setGradeError('');
    setLatestGrade(null);
    try {
      const compressed = await compressImageFile(file);
      setPhoto(compressed);
    } catch (err) {
      setGradeError(err instanceof Error ? err.message : 'تعذر قراءة الصورة.');
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanTitle = clampText(title, FIELD_LIMITS.EXAM_TITLE_MAX);
    const cleanChapter = clampText(chapterLabel, FIELD_LIMITS.EXAM_CHAPTER_MAX);
    const cleanQuestions = clampText(questionsText, FIELD_LIMITS.PAPER_QUESTIONS_MAX);
    const cleanAnswer = clampText(modelAnswer, FIELD_LIMITS.PAPER_MODEL_ANSWER_MAX);
    const cleanInstructions = clampText(instructions, FIELD_LIMITS.PAPER_INSTRUCTIONS_MAX);

    if (cleanTitle.length < 2) {
      setFormError('يرجى كتابة عنوان واضح للامتحان الورقي.');
      return;
    }
    if (cleanQuestions.length < 5) {
      setFormError('يرجى كتابة نص أسئلة الامتحان الورقي.');
      return;
    }
    if (cleanAnswer.length < 5) {
      setFormError('يرجى كتابة نموذج الإجابة وسلم الدرجات ليعتمد عليه المصحح الذكي.');
      return;
    }

    setSavingExam(true);
    try {
      await onCreateExam({
        title: cleanTitle,
        chapterLabel: cleanChapter || 'الأحياء',
        durationMinutes: Math.min(240, Math.max(1, Number(durationMinutes) || 30)),
        totalPoints: Math.min(200, Math.max(1, Number(totalPoints) || 20)),
        questionsText: cleanQuestions,
        modelAnswer: cleanAnswer,
        instructions: cleanInstructions,
      });
      setTitle('');
      setQuestionsText('');
      setModelAnswer('');
      setShowCreateForm(false);
    } catch {
      setFormError('تعذر نشر الامتحان الورقي حالياً. حاول مرة أخرى.');
    } finally {
      setSavingExam(false);
    }
  };

  const clearLocalPhoto = () => {
    setPhoto(null);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const handleSubmitForGrading = async () => {
    if (!selectedExam || !photo) return;
    const payloadImageBase64 = photo.base64;
    const payloadImageMimeType = photo.mimeType;

    setGrading(true);
    setGradeError('');
    setLatestGrade(null);

    try {
      const response = await fetch('/api/ai/grade-paper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examTitle: selectedExam.title,
          totalPoints: selectedExam.totalPoints,
          questionsText: selectedExam.questionsText,
          modelAnswer: selectedExam.modelAnswer,
          imageBase64: payloadImageBase64,
          imageMimeType: payloadImageMimeType,
        }),
      });
      const payload = (await response.json()) as {
        result?: NormalizedPaperGrade;
        error?: string;
      };

      if (!response.ok || !payload.result) {
        setGradeError(payload.error || 'تعذر تصحيح الورقة حالياً. حاول مرة أخرى.');
        return;
      }

      // Immediately release the temporary image from memory — never stored in Firebase or app
      clearLocalPhoto();
      setLatestGrade(payload.result);
      await onSaveSubmission({
        exam: selectedExam,
        grade: payload.result,
        imageFileName: '',
      });
    } catch {
      setGradeError('تعذر الاتصال بخادم التصحيح الذكي. تحقق من الاتصال وأعد المحاولة.');
    } finally {
      setGrading(false);
    }
  };

  const openReview = (sub: PaperSubmissionRecord) => {
    if (activeSubId === sub.id) {
      setActiveSubId(null);
      return;
    }
    setActiveSubId(sub.id);
    setReviewScore(String(sub.score));
    setReviewNote(sub.teacherNote);
  };

  const handleSaveReview = async (sub: PaperSubmissionRecord) => {
    const parsedScore = Number(reviewScore);
    if (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > sub.totalPoints) {
      return;
    }
    setSavingReview(true);
    try {
      await onReviewSubmission({
        submission: sub,
        score: Math.round(parsedScore * 10) / 10,
        teacherNote: clampText(reviewNote, FIELD_LIMITS.PAPER_NOTE_MAX),
      });
      setActiveSubId(null);
    } finally {
      setSavingReview(false);
    }
  };

  const stats = calculatePaperStats(submissions);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="starry-indigo-bar rounded-3xl border border-[#A5B4FC] dark:border-[#4F46E5] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div className="h-14 w-14 rounded-2xl bg-white/90 dark:bg-[#0B0E23]/80 border border-[#C7D2FE] dark:border-[#4338CA] flex items-center justify-center shrink-0 text-[#4338CA] dark:text-[#A5B4FC]">
            <FileScan className="h-7 w-7" />
          </div>
          <div className="min-w-0 space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B] dark:text-white text-balance">
              الامتحانات الورقية والتصحيح بالذكاء الاصطناعي
            </h1>
            <p className="text-xs sm:text-sm text-[#312E81]/85 dark:text-[#E0E7FF]/85 leading-relaxed">
              {isAdmin
                ? 'أضف الامتحانات الورقية مع نموذج الإجابة، وراجع أوراق الطلاب المصححة تلقائياً.'
                : 'اطّلع على الأسئلة الورقية، حلّها بخط يدك، صوّر الورقة وأرسلها للتصحيح الفوري.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setSection('exams');
                setSelectedExamId(null);
                setShowCreateForm((v) => !v);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#4338CA] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#3730A3] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {showCreateForm ? 'إغلاق النموذج' : 'إضافة امتحان ورقي'}
            </button>
          )}
        </div>
      </div>

      {/* Summary Metrics + Section Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E0E7FF] dark:border-[#272B57] pb-4">
        <div
          role="tablist"
          aria-label="أقسام الامتحانات الورقية"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF2FF] dark:bg-[#131736] w-fit"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'exams'}
            onClick={() => setSection('exams')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              section === 'exams'
                ? 'bg-white dark:bg-[#312E81] text-[#1E1B4B] dark:text-white shadow-xs'
                : 'text-[#475569] dark:text-slate-300 hover:text-[#1E1B4B] dark:hover:text-white'
            }`}
          >
            الامتحانات الورقية ({exams.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'submissions'}
            onClick={() => setSection('submissions')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              section === 'submissions'
                ? 'bg-white dark:bg-[#312E81] text-[#1E1B4B] dark:text-white shadow-xs'
                : 'text-[#475569] dark:text-slate-300 hover:text-[#1E1B4B] dark:hover:text-white'
            }`}
          >
            {isAdmin ? `تصحيحات الطلاب (${submissions.length})` : `إجاباتي المصححة (${submissions.length})`}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-slate-300 tabular-nums">
          <span>المتوسط: {stats.averagePercentage}%</span>
          <span aria-hidden="true">·</span>
          <span>الأوراق المصححة: {stats.count}</span>
          <span aria-hidden="true">·</span>
          <span>الناجحون: {stats.passedCount}</span>
        </div>
      </div>

      {/* Admin Create Paper Exam Form */}
      {isAdmin && showCreateForm && section === 'exams' && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-2xl bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#3730A3] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
              إضافة امتحان ورقي جديد
            </h2>
            <span className="text-xs text-[#64748B] dark:text-slate-400">
              يُستخدم نموذج الإجابة للتصحيح بالذكاء الاصطناعي فقط
            </span>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl bg-[#FEF2F2] dark:bg-[#450A0A]/50 border border-[#FECACA] dark:border-[#991B1B] px-4 py-3 text-xs text-[#991B1B] dark:text-[#FCA5A5]"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="pe-title" className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1.5">
                عنوان الامتحان الورقي *
              </label>
              <input
                id="pe-title"
                type="text"
                maxLength={FIELD_LIMITS.EXAM_TITLE_MAX}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: امتحان ورقي شامل - الفصل الأول (الخلية)"
                className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/35"
              />
            </div>

            <div>
              <label htmlFor="pe-chapter" className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1.5">
                الفصل / الموضوع
              </label>
              <input
                id="pe-chapter"
                type="text"
                maxLength={FIELD_LIMITS.EXAM_CHAPTER_MAX}
                value={chapterLabel}
                onChange={(e) => setChapterLabel(e.target.value)}
                className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/35"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pe-points" className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1.5">
                  الدرجة
                </label>
                <input
                  id="pe-points"
                  type="number"
                  min={1}
                  max={200}
                  value={totalPoints}
                  onChange={(e) => setTotalPoints(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2.5 text-sm font-mono-nums text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/35"
                />
              </div>
              <div>
                <label htmlFor="pe-duration" className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1.5">
                  المدة (د)
                </label>
                <input
                  id="pe-duration"
                  type="number"
                  min={1}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2.5 text-sm font-mono-nums text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/35"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pe-questions" className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1.5">
                نص أسئلة الامتحان الورقي (مع درجة كل سؤال) *
              </label>
              <textarea
                id="pe-questions"
                rows={6}
                maxLength={FIELD_LIMITS.PAPER_QUESTIONS_MAX}
                value={questionsText}
                onChange={(e) => setQuestionsText(e.target.value)}
                placeholder={'س1 (10 درجات): عرّف ما يأتي: الميتوكوندريا، الانتشار.\nس2 (10 درجات): علّل ما يأتي: توجد الأعراف في الميتوكوندريا.'}
                className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-3 text-sm text-[#1E1B4B] dark:text-white leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#6366F1]/35"
              />
            </div>

            <div>
              <label htmlFor="pe-answer" className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1.5">
                نموذج الإجابة وسلم التصحيح (للذكاء الاصطناعي) *
              </label>
              <textarea
                id="pe-answer"
                rows={6}
                maxLength={FIELD_LIMITS.PAPER_MODEL_ANSWER_MAX}
                value={modelAnswer}
                onChange={(e) => setModelAnswer(e.target.value)}
                placeholder={'س1 (5 لكل تعريف): الميتوكوندريا تراكيب كروية أو خيطية...\nس2 (10 درجات): لزيادة المساحة السطحية للطبقة الداخلية الغشائية...'}
                className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-3 text-sm text-[#1E1B4B] dark:text-white leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#6366F1]/35"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pe-instructions" className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1.5">
              تعليمات للطالب قبل التصوير
            </label>
            <input
              id="pe-instructions"
              type="text"
              maxLength={FIELD_LIMITS.PAPER_INSTRUCTIONS_MAX}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/35"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] dark:border-[#312E81] text-xs font-semibold text-[#475569] dark:text-slate-300 hover:bg-[#F8FAFF] dark:hover:bg-[#1E1B4B] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={savingExam}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4338CA] text-xs font-semibold text-white hover:bg-[#3730A3] disabled:opacity-60 cursor-pointer"
            >
              {savingExam ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {savingExam ? 'جاري النشر...' : 'نشر الامتحان الورقي'}
            </button>
          </div>
        </form>
      )}

      {/* Exams Tab */}
      {section === 'exams' && !selectedExam && (
        exams.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] p-10 text-center space-y-3">
            <ClipboardCheck className="h-10 w-10 mx-auto text-[#6366F1]/60" />
            <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
              لا توجد امتحانات ورقية بعد
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 max-w-md mx-auto">
              {isAdmin
                ? 'اضغط على «إضافة امتحان ورقي» لنشر أول امتحان مع نموذج إجابته ليتمكن الطلاب من تصوير أوراقهم وتصحيحها تلقائياً.'
                : 'سيقوم الأستاذ علي غالب بإضافة الامتحانات الورقية قريباً. فور نشرها ستظهر هنا لتصوير ورقتك وإرسالها.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {exams.map((exam) => {
              const examSubs = submissions.filter((s) => s.examId === exam.id);
              return (
                <article
                  key={exam.id}
                  className="rounded-2xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] hover:border-[#6366F1] dark:hover:border-[#818CF8] p-5 flex flex-col justify-between gap-4 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white leading-snug">
                        {exam.title}
                      </h3>
                      {isAdmin && (
                        <button
                          type="button"
                          aria-label={`حذف امتحان ${exam.title}`}
                          onClick={() => void onDeleteExam(exam.id)}
                          className="p-2 rounded-lg text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/50 shrink-0 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                      {exam.chapterLabel} · {exam.durationMinutes} دقيقة · {exam.totalPoints} درجة
                      {examSubs.length > 0 ? ` · ${examSubs.length} تسليم` : ''}
                    </p>
                    <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 line-clamp-3 whitespace-pre-line leading-relaxed">
                      {exam.questionsText}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedExamId(exam.id)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#EEF2FF] dark:bg-[#1E1B4B] hover:bg-[#4338CA] hover:text-white dark:hover:bg-[#4F46E5] py-2.5 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] transition-colors cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                    {isAdmin ? 'معاينة الأسئلة وتجربة التصحيح' : 'فتح الامتحان وتصوير الورقة'}
                  </button>
                </article>
              );
            })}
          </div>
        )
      )}

      {/* Selected Exam: Questions + Photo Upload + AI Grading Result */}
      {section === 'exams' && selectedExam && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedExamId(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:underline cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" />
              العودة إلى قائمة الامتحانات الورقية
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#C7D2FE] dark:border-[#312E81] text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              طباعة الأسئلة
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Questions Sheet */}
            <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#312E81] p-6 space-y-4">
              <div className="space-y-1 border-b border-[#EEF2FF] dark:border-[#272B57] pb-4">
                <h2 className="font-display text-xl font-bold text-[#1E1B4B] dark:text-white">
                  {selectedExam.title}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                  {selectedExam.chapterLabel} · {selectedExam.durationMinutes} دقيقة · الدرجة الكلية: {selectedExam.totalPoints}
                </p>
              </div>

              {selectedExam.instructions && (
                <p className="text-xs text-[#312E81] dark:text-[#C7D2FE] bg-[#F8FAFF] dark:bg-[#0B0E23] border border-[#E0E7FF] dark:border-[#272B57] rounded-xl px-4 py-3 leading-relaxed">
                  {selectedExam.instructions}
                </p>
              )}

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#1E1B4B] dark:text-white">
                  الأسئلة المطلوبة
                </h3>
                <div className="text-sm text-[#1E293B] dark:text-slate-200 whitespace-pre-line leading-8 bg-[#F8FAFF] dark:bg-[#0B0E23] rounded-xl p-4 border border-[#E0E7FF] dark:border-[#272B57]">
                  {selectedExam.questionsText}
                </div>
              </div>

              {isAdmin && (
                <div className="space-y-2 pt-2 border-t border-[#EEF2FF] dark:border-[#272B57]">
                  <h3 className="text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
                    نموذج الإجابة (يظهر للأستاذ فقط)
                  </h3>
                  <div className="text-xs text-[#334155] dark:text-slate-300 whitespace-pre-line leading-relaxed bg-[#EEF2FF]/60 dark:bg-[#1E1B4B]/40 rounded-xl p-4">
                    {selectedExam.modelAnswer}
                  </div>
                </div>
              )}
            </section>

            {/* Upload / Camera Capture & Submit */}
            <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#312E81] p-6 space-y-5">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
                  تصوير ورقة الإجابة وإرسالها
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  التقط صورة واضحة لورقتك بخط اليد ليصححها الذكاء الاصطناعي فوراً. لا يتم تخزين أو حفظ الصورة في التطبيق أو في Firebase وتُمسح من الذاكرة فور التصحيح.
                </p>
              </div>

              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => void handleFileChosen(e.target.files?.[0])}
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => void handleFileChosen(e.target.files?.[0])}
              />

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4338CA] py-3.5 px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#3730A3] transition-colors cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  تصوير بالكاميرا
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#C7D2FE] dark:border-[#3730A3] bg-[#F8FAFF] dark:bg-[#0B0E23] py-3.5 px-4 text-xs sm:text-sm font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] transition-colors cursor-pointer"
                >
                  <Upload className="h-4 w-4" />
                  رفع من المعرض
                </button>
              </div>

              {photo ? (
                <div className="space-y-4">
                  <div className="relative rounded-xl overflow-hidden border border-[#C7D2FE] dark:border-[#312E81] bg-[#0B0E23]/5 dark:bg-[#0B0E23]">
                    <img
                      src={photo.dataUrl}
                      alt="معاينة ورقة إجابة الطالب"
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[380px] object-contain mx-auto"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400">
                    <span className="truncate max-w-[200px]">{photo.fileName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        clearLocalPhoto();
                        setLatestGrade(null);
                        setGradeError('');
                      }}
                      className="text-[#B91C1C] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                    >
                      تغيير الصورة
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={grading}
                    onClick={() => void handleSubmitForGrading()}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E1B4B] dark:bg-[#E0E7FF] py-3.5 text-sm font-bold text-white dark:text-[#1E1B4B] hover:bg-[#312E81] dark:hover:bg-white disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {grading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        جاري قراءة الورقة وتصحيحها بالذكاء الاصطناعي...
                      </>
                    ) : (
                      <>
                        <FileScan className="h-4 w-4" />
                        إرسال للتصحيح بالذكاء الاصطناعي
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#A5B4FC] dark:border-[#4338CA] bg-[#F8FAFF] dark:bg-[#0B0E23] p-8 text-center space-y-2">
                  <Camera className="h-8 w-8 mx-auto text-[#6366F1]/70" />
                  <p className="text-xs font-medium text-[#475569] dark:text-slate-300">
                    لم تُرفع صورة بعد — اختر «تصوير بالكاميرا» أو «رفع من المعرض»
                  </p>
                </div>
              )}

              {gradeError && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#FEF2F2] dark:bg-[#450A0A]/50 border border-[#FECACA] dark:border-[#991B1B] px-4 py-3 text-xs text-[#991B1B] dark:text-[#FCA5A5] leading-relaxed"
                >
                  {gradeError}
                </div>
              )}

              {!isSignedIn && latestGrade && (
                <p className="text-xs text-[#B45309] dark:text-[#FCD34D] bg-[#FFFBEB] dark:bg-[#451A03]/40 border border-[#FCD34D]/60 dark:border-[#B45309] rounded-xl px-4 py-2.5">
                  ظهرت نتيجتك الفورية! لحفظ الدرجة تلقائياً لدى الأستاذ علي غالب، اربط حساب Google من تبويب «تسجيل الدخول».
                </p>
              )}
            </section>
          </div>

          {/* Grading Result Report */}
          {latestGrade && (
            <section className="rounded-2xl bg-white dark:bg-[#131736] border border-[#86EFAC] dark:border-[#15803D] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E0E7FF] dark:border-[#272B57] pb-4">
                <div className="space-y-1">
                  <h3 className="font-display text-xl font-bold text-[#1E1B4B] dark:text-white">
                    نتيجة التصحيح — {currentUserName}
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    {selectedExam.title} · التقييم: {performanceLabel(latestGrade.percentage)}
                  </p>
                </div>

                <div className="text-right sm:text-left font-mono-nums">
                  <p className="text-3xl font-bold text-[#1E1B4B] dark:text-white">
                    {latestGrade.score} / {latestGrade.totalPoints}
                  </p>
                  <p className="text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
                    النسبة: {latestGrade.percentage}%
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#1E293B] dark:text-slate-200 leading-relaxed">
                {latestGrade.overallFeedback}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div className="rounded-xl bg-[#F0FDF4] dark:bg-[#052E16]/40 border border-[#BBF7D0] dark:border-[#15803D] p-4 space-y-1">
                  <p className="font-semibold text-[#15803D] dark:text-[#86EFAC]">نقاط القوة</p>
                  <p className="text-[#166534] dark:text-[#DCFCE7] leading-relaxed">{latestGrade.strengths}</p>
                </div>
                <div className="rounded-xl bg-[#FFFBEB] dark:bg-[#451A03]/40 border border-[#FDE68A] dark:border-[#B45309] p-4 space-y-1">
                  <p className="font-semibold text-[#B45309] dark:text-[#FCD34D]">نقاط تحتاج تحسين</p>
                  <p className="text-[#92400E] dark:text-[#FEF3C7] leading-relaxed">{latestGrade.improvements}</p>
                </div>
              </div>

              {latestGrade.questionGrades.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-[#E0E7FF] dark:border-[#272B57] text-[#475569] dark:text-slate-400">
                        <th className="py-2.5 px-3 font-semibold">السؤال</th>
                        <th className="py-2.5 px-3 font-semibold">الدرجة</th>
                        <th className="py-2.5 px-3 font-semibold">الحالة</th>
                        <th className="py-2.5 px-3 font-semibold">ملخص إجابتك</th>
                        <th className="py-2.5 px-3 font-semibold">ملاحظة المصحح</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2FF] dark:divide-[#272B57]">
                      {latestGrade.questionGrades.map((qg, idx) => {
                        const meta = statusMeta(qg.status);
                        return (
                          <tr key={`${qg.questionLabel}_${idx}`} className="align-top">
                            <td className="py-3 px-3 font-semibold text-[#1E1B4B] dark:text-white whitespace-nowrap">
                              {qg.questionLabel}
                            </td>
                            <td className="py-3 px-3 font-mono-nums whitespace-nowrap text-[#1E1B4B] dark:text-slate-200">
                              {qg.earnedPoints}/{qg.maxPoints}
                            </td>
                            <td className={`py-3 px-3 font-semibold whitespace-nowrap ${meta.className}`}>
                              {meta.label}
                            </td>
                            <td className="py-3 px-3 text-[#475569] dark:text-slate-300 leading-relaxed min-w-[160px]">
                              {qg.studentAnswerSummary}
                            </td>
                            <td className="py-3 px-3 text-[#334155] dark:text-slate-200 leading-relaxed min-w-[180px]">
                              {qg.feedback}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* Submissions History / Admin Review */}
      {section === 'submissions' && (
        submissions.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] p-10 text-center space-y-2">
            <FileScan className="h-9 w-9 mx-auto text-[#6366F1]/60" />
            <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
              لا توجد أوراق مصححة بعد
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
              فور قيام الطالب بتصوير ورقة الإجابة وتصحيحها بالذكاء الاصطناعي ستظهر النتيجة وتفاصيلها هنا.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {submissions.map((sub) => {
              const isOpen = activeSubId === sub.id;
              return (
                <article
                  key={sub.id}
                  className="rounded-2xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#1E1B4B] dark:text-white">
                        {sub.examTitle}
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                        {sub.studentName} · {new Date(sub.submittedAtIso).toLocaleDateString('ar-IQ')}
                        {sub.reviewedByTeacher ? ' · معتمد من الأستاذ' : ' · تصحيح ذكي'}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-left font-mono-nums">
                        <p className="text-lg font-bold text-[#1E1B4B] dark:text-white">
                          {sub.score} / {sub.totalPoints}
                        </p>
                        <p className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
                          sub.percentage >= 80
                            ? 'text-[#15803D] dark:text-[#86EFAC]'
                            : sub.percentage >= 50
                              ? 'text-[#B45309] dark:text-[#FCD34D]'
                              : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                        }`}>
                          {sub.percentage >= 80 ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : sub.percentage >= 50 ? (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          {sub.percentage}%
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openReview(sub)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#EEF2FF] dark:bg-[#1E1B4B] text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#C7D2FE]/60 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {isOpen ? 'إخفاء' : isAdmin ? 'تفاصيل ومراجعة' : 'التفاصيل'}
                      </button>

                      {isAdmin && (
                        <button
                          type="button"
                          aria-label={`حذف تسليم ${sub.studentName}`}
                          onClick={() => void onDeleteSubmission(sub.id)}
                          className="p-2 rounded-lg text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {sub.teacherNote && !isOpen && (
                    <p className="text-xs text-[#312E81] dark:text-[#C7D2FE] bg-[#F8FAFF] dark:bg-[#0B0E23] rounded-lg px-3 py-2">
                      ملاحظة الأستاذ: {sub.teacherNote}
                    </p>
                  )}

                  {isOpen && (
                    <div className="border-t border-[#EEF2FF] dark:border-[#272B57] pt-4 space-y-4">
                      <p className="text-xs sm:text-sm text-[#334155] dark:text-slate-200 leading-relaxed">
                        {sub.overallFeedback}
                      </p>

                      {sub.questionGrades.length > 0 && (
                        <div className="overflow-x-auto">
                          <table className="w-full text-right text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-[#E0E7FF] dark:border-[#272B57] text-[#64748B] dark:text-slate-400">
                                <th className="py-2 px-2">السؤال</th>
                                <th className="py-2 px-2">الدرجة</th>
                                <th className="py-2 px-2">إجابة الطالب</th>
                                <th className="py-2 px-2">الملاحظة</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2FF] dark:divide-[#272B57]">
                              {sub.questionGrades.map((qg, idx) => (
                                <tr key={`${sub.id}_q_${idx}`} className="align-top">
                                  <td className="py-2 px-2 font-semibold whitespace-nowrap text-[#1E1B4B] dark:text-white">
                                    {qg.questionLabel}
                                  </td>
                                  <td className="py-2 px-2 font-mono-nums whitespace-nowrap text-[#1E1B4B] dark:text-slate-200">
                                    {qg.earnedPoints}/{qg.maxPoints}
                                  </td>
                                  <td className="py-2 px-2 text-[#475569] dark:text-slate-300">
                                    {qg.studentAnswerSummary}
                                  </td>
                                  <td className="py-2 px-2 text-[#334155] dark:text-slate-200">
                                    {qg.feedback}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {isAdmin && (
                        <div className="rounded-xl bg-[#F8FAFF] dark:bg-[#0B0E23] border border-[#C7D2FE] dark:border-[#312E81] p-4 space-y-3">
                          <h4 className="text-xs font-bold text-[#312E81] dark:text-[#C7D2FE]">
                            اعتماد / تعديل الدرجة من الأستاذ
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div>
                              <label htmlFor={`rev-score-${sub.id}`} className="block text-[11px] font-semibold text-[#475569] dark:text-slate-300 mb-1">
                                الدرجة الجديدة (من {sub.totalPoints})
                              </label>
                              <input
                                id={`rev-score-${sub.id}`}
                                type="number"
                                step="0.5"
                                min={0}
                                max={sub.totalPoints}
                                value={reviewScore}
                                onChange={(e) => setReviewScore(e.target.value)}
                                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#131736] px-3 py-2 text-sm font-mono-nums text-[#1E1B4B] dark:text-white"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label htmlFor={`rev-note-${sub.id}`} className="block text-[11px] font-semibold text-[#475569] dark:text-slate-300 mb-1">
                                ملاحظة الأستاذ للطالب
                              </label>
                              <input
                                id={`rev-note-${sub.id}`}
                                type="text"
                                maxLength={FIELD_LIMITS.PAPER_NOTE_MAX}
                                value={reviewNote}
                                onChange={(e) => setReviewNote(e.target.value)}
                                placeholder="مثال: أحسنت، خطك واضح وإجابتك مطابقة للنموذج الوزاري."
                                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#131736] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              disabled={savingReview}
                              onClick={() => void handleSaveReview(sub)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3730A3] disabled:opacity-60 cursor-pointer"
                            >
                              <Save className="h-3.5 w-3.5" />
                              {savingReview ? 'جاري الحفظ...' : 'حفظ واعتماد الدرجة'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
