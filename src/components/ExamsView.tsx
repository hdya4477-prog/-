import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Plus,
  RotateCcw,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useBackClose } from '../hooks/useBackClose';
import {
  FIELD_LIMITS,
  type BioExam,
  type ExamAttemptRecord,
  type ExamQuestion,
} from '../types';

export interface NewExamInput {
  title: string;
  chapterLabel: string;
  durationMinutes: number;
  totalPoints: number;
  examType: BioExam['examType'];
  description: string;
  questions: ExamQuestion[];
}

interface ExamsViewProps {
  exams: BioExam[];
  customExamIds: Set<string>;
  attempts: ExamAttemptRecord[];
  isSignedIn: boolean;
  isAdmin: boolean;
  onSubmitAttempt: (payload: {
    exam: BioExam;
    score: number;
    correctCount: number;
    durationSeconds: number;
  }) => Promise<void>;
  onCreateExam: (input: NewExamInput) => Promise<void>;
  onDeleteExam: (examId: string) => Promise<void>;
  onRequireSignIn: () => void;
  onGoToLevel: () => void;
}

type ExamTypeFilter = 'all' | BioExam['examType'];

interface DraftQuestion {
  text: string;
  options: [string, string, string, string];
  correctIndex: number;
  points: string;
  explanation: string;
  source: string;
}

function emptyDraftQuestion(): DraftQuestion {
  return {
    text: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    points: '10',
    explanation: '',
    source: 'إضافة الأستاذ علي غالب',
  };
}

export function ExamsView({
  exams,
  customExamIds,
  attempts,
  isSignedIn,
  isAdmin,
  onSubmitAttempt,
  onCreateExam,
  onDeleteExam,
  onRequireSignIn,
  onGoToLevel,
}: ExamsViewProps) {
  const [typeFilter, setTypeFilter] = useState<ExamTypeFilter>('all');
  const [activeExam, setActiveExam] = useState<BioExam | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState<number>(0);

  // Admin add exam form
  const [showAddExam, setShowAddExam] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [chapterLabel, setChapterLabel] = useState('الفصل الأول: الخلية');
  const [examType, setExamType] = useState<BioExam['examType']>('يومي');
  const [durationMinutes, setDurationMinutes] = useState('15');
  const [description, setDescription] = useState('');
  const [draftQuestions, setDraftQuestions] = useState<DraftQuestion[]>([
    emptyDraftQuestion(),
  ]);
  const [creatingExam, setCreatingExam] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    exam: BioExam;
    score: number;
    percentage: number;
    correctCount: number;
    durationSeconds: number;
    answers: Record<string, number>;
    savedToCloud: boolean;
  } | null>(null);

  useBackClose('exam-active', Boolean(activeExam), () => {
    setActiveExam(null);
    setSubmittedResult(null);
  });
  useBackClose('exam-result', Boolean(submittedResult && !activeExam), () => {
    setSubmittedResult(null);
  });

  const filteredExams = useMemo(() => {
    if (typeFilter === 'all') return exams;
    return exams.filter((e) => e.examType === typeFilter);
  }, [exams, typeFilter]);

  useEffect(() => {
    if (!activeExam || submittedResult) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam, submittedResult]);

  useEffect(() => {
    if (
      activeExam &&
      !submittedResult &&
      remainingSeconds === 0 &&
      startedAtMs > 0
    ) {
      void finalizeExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSeconds]);

  const startExam = (exam: BioExam) => {
    setActiveExam(exam);
    setCurrentIdx(0);
    setAnswers({});
    setSubmittedResult(null);
    setRemainingSeconds(exam.durationMinutes * 60);
    setStartedAtMs(Date.now());
  };

  const finalizeExam = async () => {
    if (!activeExam || submitting) return;
    setSubmitting(true);
    try {
      let score = 0;
      let correctCount = 0;
      for (const q of activeExam.questions) {
        if (answers[q.id] === q.correctIndex) {
          score += q.points;
          correctCount += 1;
        }
      }
      const percentage = Math.round((score / activeExam.totalPoints) * 100);
      const durationSeconds = Math.max(
        1,
        Math.min(
          activeExam.durationMinutes * 60,
          Math.round((Date.now() - startedAtMs) / 1000),
        ),
      );
      await onSubmitAttempt({
        exam: activeExam,
        score,
        correctCount,
        durationSeconds,
      });
      setSubmittedResult({
        exam: activeExam,
        score,
        percentage,
        correctCount,
        durationSeconds,
        answers: { ...answers },
        savedToCloud: isSignedIn,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const updateDraftQuestion = (
    idx: number,
    patch: Partial<DraftQuestion>,
  ) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)),
    );
  };

  const updateDraftOption = (qIdx: number, oIdx: number, val: string) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOptions: [string, string, string, string] = [...q.options] as [
          string,
          string,
          string,
          string,
        ];
        nextOptions[oIdx] = val;
        return { ...q, options: nextOptions };
      }),
    );
  };

  const handleCreateExamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanTitle = examTitle.trim();
    if (cleanTitle.length < 2) {
      setFormError('يرجى إدخال عنوان الاختبار.');
      return;
    }
    const parsedQuestions: ExamQuestion[] = [];
    let totalPoints = 0;
    for (let i = 0; i < draftQuestions.length; i += 1) {
      const dq = draftQuestions[i];
      const qText = dq.text.trim();
      const opts = dq.options.map((o) => o.trim().slice(0, FIELD_LIMITS.EXAM_OPTION_MAX));
      if (qText.length < 2) {
        setFormError(`يرجى كتابة نص السؤال رقم ${i + 1}.`);
        return;
      }
      if (opts.some((o) => o.length === 0)) {
        setFormError(`يرجى ملء جميع الاختيارات الأربعة في السؤال رقم ${i + 1}.`);
        return;
      }
      const pts = Math.min(100, Math.max(1, Number(dq.points) || 10));
      totalPoints += pts;
      parsedQuestions.push({
        id: `q_${Date.now()}_${i}`,
        text: qText.slice(0, FIELD_LIMITS.EXAM_QUESTION_MAX),
        options: opts,
        correctIndex: Math.min(3, Math.max(0, dq.correctIndex)),
        points: pts,
        explanation: dq.explanation.trim().slice(0, FIELD_LIMITS.EXAM_EXPLANATION_MAX),
        source: dq.source.trim().slice(0, FIELD_LIMITS.EXAM_SOURCE_MAX) || 'الأستاذ علي غالب',
      });
    }

    if (totalPoints > 200) {
      setFormError('مجموع درجات الاختبار يجب ألا يتجاوز 200 درجة.');
      return;
    }

    setCreatingExam(true);
    try {
      await onCreateExam({
        title: cleanTitle.slice(0, FIELD_LIMITS.EXAM_TITLE_MAX),
        chapterLabel:
          chapterLabel.trim().slice(0, FIELD_LIMITS.EXAM_CHAPTER_MAX) || 'الأحياء',
        durationMinutes: Math.min(240, Math.max(1, Number(durationMinutes) || 15)),
        totalPoints,
        examType,
        description: description.trim().slice(0, FIELD_LIMITS.EXAM_DESC_MAX),
        questions: parsedQuestions,
      });
      setExamTitle('');
      setDescription('');
      setDurationMinutes('15');
      setDraftQuestions([emptyDraftQuestion()]);
      setShowAddExam(false);
    } catch {
      setFormError('تعذر حفظ الاختبار. تأكد من تسجيل الدخول بحساب المدرس.');
    } finally {
      setCreatingExam(false);
    }
  };

  if (submittedResult) {
    const { exam, score, percentage, correctCount, durationSeconds } =
      submittedResult;
    const gradeLabel =
      percentage >= 90
        ? 'امتياز'
        : percentage >= 80
          ? 'جيد جداً'
          : percentage >= 70
            ? 'جيد'
            : percentage >= 50
              ? 'مقبول'
              : 'بحاجة لمراجعة';

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mb-1">
                الأحياء · {exam.chapterLabel}
              </p>
              <h1 className="font-display text-2xl font-bold text-[#1E1B4B] dark:text-white">
                نتيجة {exam.title}
              </h1>
            </div>
            <div className="text-left">
              <p className="font-mono-nums text-4xl font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                {percentage}%
              </p>
              <p
                className={`text-xs font-semibold ${
                  percentage >= 50
                    ? 'text-[#059669] dark:text-[#34D399]'
                    : 'text-[#DC2626] dark:text-[#F87171]'
                }`}
              >
                التقدير: {gradeLabel}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-x-reverse divide-[#E0E7FF] dark:divide-[#272B57] border border-[#E0E7FF] dark:border-[#272B57] rounded-xl bg-[#F5F7FF] dark:bg-[#0B0E23]">
            <div className="p-4 text-center">
              <p className="text-xs text-[#64748B] dark:text-slate-400">الدرجة</p>
              <p className="font-mono-nums text-lg font-bold text-[#1E1B4B] dark:text-white mt-0.5">
                {score} / {exam.totalPoints}
              </p>
            </div>
            <div className="p-4 text-center">
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                الإجابات الصحيحة
              </p>
              <p className="font-mono-nums text-lg font-bold text-[#1E1B4B] dark:text-white mt-0.5">
                {correctCount} / {exam.questions.length}
              </p>
            </div>
            <div className="p-4 text-center">
              <p className="text-xs text-[#64748B] dark:text-slate-400">الزمن</p>
              <p className="font-mono-nums text-lg font-bold text-[#1E1B4B] dark:text-white mt-0.5">
                {formatTimer(durationSeconds)}
              </p>
            </div>
          </div>

          {!submittedResult.savedToCloud && (
            <div className="rounded-xl bg-[#F5F7FF] dark:bg-[#0B0E23] border border-[#C7D2FE] dark:border-[#312E81] p-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#334155] dark:text-slate-300">
                حُفظت النتيجة على هذا الجهاز. سجّل دخولك لحفظ مستواك في حسابك.
              </p>
              <button
                type="button"
                onClick={onRequireSignIn}
                className="rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3730A3] cursor-pointer"
              >
                تسجيل الدخول
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onGoToLevel}
              className="rounded-lg bg-[#4338CA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3730A3] cursor-pointer"
            >
              عرض مستوى الطالب
            </button>
            <button
              type="button"
              onClick={() => startExam(exam)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#C7D2FE] dark:border-[#312E81] px-4 py-2.5 text-sm font-medium text-[#1E1B4B] dark:text-slate-100 hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              إعادة المحاولة
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveExam(null);
                setSubmittedResult(null);
              }}
              className="rounded-lg px-4 py-2.5 text-sm font-medium text-[#475569] dark:text-slate-300 hover:underline cursor-pointer"
            >
              العودة للاختبارات
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl divide-y divide-[#E0E7FF] dark:divide-[#272B57]">
          <div className="px-6 py-4">
            <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
              مراجعة الإجابات النموذجية
            </h2>
          </div>
          {exam.questions.map((q, idx) => {
            const chosen = submittedResult.answers[q.id];
            const isCorrect = chosen === q.correctIndex;
            return (
              <div key={q.id} className="p-6 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-white leading-relaxed">
                    س{idx + 1}. {q.text}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                      isCorrect
                        ? 'text-[#059669] dark:text-[#34D399]'
                        : 'text-[#DC2626] dark:text-[#F87171]'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        صحيحة
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" />
                        غير صحيحة
                      </>
                    )}
                  </span>
                </div>
                <div className="text-xs space-y-1 text-[#475569] dark:text-slate-300">
                  <p>
                    إجابتك:{' '}
                    <span className="font-semibold text-[#0F172A] dark:text-white">
                      {chosen !== undefined ? q.options[chosen] : 'لم يتم الاختيار'}
                    </span>
                  </p>
                  <p>
                    الإجابة النموذجية:{' '}
                    <span className="font-semibold text-[#059669] dark:text-[#34D399]">
                      {q.options[q.correctIndex]}
                    </span>
                  </p>
                  <p className="pt-1 leading-relaxed">
                    الشرح: {q.explanation} · {q.source}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeExam) {
    const question = activeExam.questions[currentIdx];
    const answeredCount = Object.keys(answers).length;
    const isLast = currentIdx === activeExam.questions.length - 1;
    const isLowTime = remainingSeconds <= 60;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              الأحياء · {activeExam.chapterLabel}
            </p>
            <h1 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
              {activeExam.title}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div
              className={`flex items-center gap-1.5 font-mono-nums text-base font-semibold ${
                isLowTime
                  ? 'text-[#DC2626] dark:text-[#F87171]'
                  : 'text-[#1E1B4B] dark:text-white'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{formatTimer(remainingSeconds)}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveExam(null)}
              className="text-xs font-medium text-[#64748B] hover:text-[#DC2626] cursor-pointer"
            >
              إنهاء دون حفظ
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {activeExam.questions.map((q, idx) => {
              const chosen = answers[q.id] !== undefined;
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-9 w-9 rounded-lg font-mono-nums text-xs font-semibold transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#4338CA] text-white'
                      : chosen
                        ? 'bg-[#059669]/15 text-[#059669] dark:text-[#34D399]'
                        : 'bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] text-[#475569] dark:text-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-[#64748B] dark:text-slate-400 font-mono-nums">
            أجبت على {answeredCount} من {activeExam.questions.length}
          </span>
        </div>

        <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-6 md:p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400">
              <span>
                السؤال {currentIdx + 1} من {activeExam.questions.length}
              </span>
              <span className="font-mono-nums">{question.points} درجة</span>
            </div>
            <h2 className="font-display text-xl font-bold text-[#1E1B4B] dark:text-white leading-relaxed">
              {question.text}
            </h2>
          </div>

          <div className="space-y-3">
            {question.options.map((opt, oIdx) => {
              const selected = answers[question.id] === oIdx;
              return (
                <button
                  key={oIdx}
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [question.id]: oIdx }))
                  }
                  className={`w-full text-right rounded-xl border p-4 text-sm font-medium transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    selected
                      ? 'border-[#4338CA] bg-[#EEF2FF] text-[#312E81] dark:border-[#818CF8] dark:bg-[#1E1B4B] dark:text-[#E0E7FF]'
                      : 'border-[#E0E7FF] dark:border-[#272B57] bg-[#F8FAFF] dark:bg-[#0B0E23] text-[#1E1B4B] dark:text-slate-200 hover:border-[#818CF8]'
                  }`}
                >
                  <span>{opt}</span>
                  <span className="font-mono-nums text-xs opacity-75">
                    {['أ', 'ب', 'ج', 'د'][oIdx]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#E0E7FF] dark:border-[#272B57]">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7D2FE] dark:border-[#312E81] px-4 py-2 text-sm font-medium text-[#1E1B4B] dark:text-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" />
              السابق
            </button>

            {isLast ? (
              <button
                type="button"
                disabled={submitting}
                onClick={finalizeExam}
                className="rounded-lg bg-[#059669] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#047857] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'جاري التصحيح...' : 'تسليم الاختبار وعرض النتيجة'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setCurrentIdx((i) =>
                    Math.min(activeExam.questions.length - 1, i + 1),
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-5 py-2 text-sm font-semibold text-white hover:bg-[#3730A3] cursor-pointer"
              >
                التالي
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#1E1B4B] dark:text-white">
            الاختبارات — الأحياء
          </h1>
          <p className="text-sm text-[#475569] dark:text-slate-300 mt-1">
            اختبارات إلكترونية موقوتة مبنية من أسئلة الفصل الأول الوزارية مع تصحيح فوري وشرح مفصل.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowAddExam((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3730A3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showAddExam ? (
                <>
                  <X className="h-4 w-4" />
                  إغلاق النموذج
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  إضافة اختبار جديد
                </>
              )}
            </button>
          )}

          <div className="flex items-center gap-1 p-1 bg-[#E0E7FF]/80 dark:bg-[#1E1B4B] rounded-lg">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'يومي', label: 'يومي' },
                { id: 'فصلي', label: 'فصلي' },
                { id: 'وزاري شامل', label: 'وزاري شامل' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  typeFilter === t.id
                    ? 'bg-white dark:bg-[#0B0E23] text-[#1E1B4B] dark:text-white shadow-sm'
                    : 'text-[#4338CA] dark:text-[#C7D2FE]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Admin Add Exam Form */}
      {isAdmin && showAddExam && (
        <form
          onSubmit={handleCreateExamSubmit}
          className="bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#312E81] rounded-2xl p-6 space-y-5"
        >
          <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
            إنشاء اختبار جديد للطلاب
          </h2>

          {formError && (
            <p className="text-xs font-semibold text-[#DC2626] dark:text-[#F87171]">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ex-title" className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1">
                عنوان الاختبار *
              </label>
              <input
                id="ex-title"
                type="text"
                maxLength={FIELD_LIMITS.EXAM_TITLE_MAX}
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="مثال: اختبار يومي - الغشاء البلازمي"
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="ex-chapter" className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1">
                الفصل / الموضوع
              </label>
              <input
                id="ex-chapter"
                type="text"
                maxLength={FIELD_LIMITS.EXAM_CHAPTER_MAX}
                value={chapterLabel}
                onChange={(e) => setChapterLabel(e.target.value)}
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="ex-type" className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1">
                نوع الاختبار
              </label>
              <select
                id="ex-type"
                value={examType}
                onChange={(e) => setExamType(e.target.value as BioExam['examType'])}
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
              >
                <option value="يومي">يومي</option>
                <option value="فصلي">فصلي</option>
                <option value="وزاري شامل">وزاري شامل</option>
              </select>
            </div>
            <div>
              <label htmlFor="ex-dur" className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1">
                المدة (بالدقائق)
              </label>
              <input
                id="ex-dur"
                type="number"
                min={1}
                max={240}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm font-mono-nums text-[#1E1B4B] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="ex-desc" className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1">
                وصف مختصر (اختياري)
              </label>
              <input
                id="ex-desc"
                type="text"
                maxLength={FIELD_LIMITS.EXAM_DESC_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="تعليمات للطالب..."
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-[#E0E7FF] dark:border-[#272B57]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
                أسئلة الاختبار ({draftQuestions.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setDraftQuestions((prev) =>
                    prev.length < 30 ? [...prev, emptyDraftQuestion()] : prev,
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg bg-[#EEF2FF] dark:bg-[#1E1B4B] px-3 py-1.5 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                إضافة سؤال
              </button>
            </div>

            {draftQuestions.map((dq, qIdx) => (
              <div
                key={qIdx}
                className="rounded-xl border border-[#E0E7FF] dark:border-[#272B57] bg-[#F8FAFF] dark:bg-[#0B0E23] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                    السؤال {qIdx + 1}
                  </span>
                  {draftQuestions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraftQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                      }
                      className="text-xs text-[#DC2626] hover:underline cursor-pointer"
                    >
                      حذف السؤال
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  maxLength={FIELD_LIMITS.EXAM_QUESTION_MAX}
                  value={dq.text}
                  onChange={(e) => updateDraftQuestion(qIdx, { text: e.target.value })}
                  placeholder="نص السؤال..."
                  className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#131736] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {dq.options.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${qIdx}`}
                        aria-label={`الإجابة الصحيحة ${['أ', 'ب', 'ج', 'د'][oIdx]}`}
                        checked={dq.correctIndex === oIdx}
                        onChange={() => updateDraftQuestion(qIdx, { correctIndex: oIdx })}
                        className="accent-[#059669] h-4 w-4 shrink-0 cursor-pointer"
                      />
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.EXAM_OPTION_MAX}
                        value={opt}
                        onChange={(e) => updateDraftOption(qIdx, oIdx, e.target.value)}
                        placeholder={`الاختيار ${['أ', 'ب', 'ج', 'د'][oIdx]}`}
                        className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#131736] px-3 py-1.5 text-xs text-[#1E1B4B] dark:text-white"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={dq.points}
                    onChange={(e) => updateDraftQuestion(qIdx, { points: e.target.value })}
                    placeholder="الدرجة"
                    className="rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#131736] px-3 py-1.5 text-xs font-mono-nums text-[#1E1B4B] dark:text-white"
                  />
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.EXAM_EXPLANATION_MAX}
                    value={dq.explanation}
                    onChange={(e) =>
                      updateDraftQuestion(qIdx, { explanation: e.target.value })
                    }
                    placeholder="توضيح الجواب (اختياري)"
                    className="sm:col-span-2 rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#131736] px-3 py-1.5 text-xs text-[#1E1B4B] dark:text-white"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddExam(false)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-4 py-2 text-xs font-medium text-[#475569] dark:text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={creatingExam}
              className="rounded-lg bg-[#4338CA] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3730A3] disabled:opacity-60 cursor-pointer"
            >
              {creatingExam ? 'جاري النشر...' : 'نشر الاختبار'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredExams.map((exam) => {
          const isCustom = customExamIds.has(exam.id);
          const best = attempts
            .filter((a) => a.examId === exam.id)
            .reduce<number | null>(
              (max, a) => (max === null || a.percentage > max ? a.percentage : max),
              null,
            );

          return (
            <div
              key={exam.id}
              className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
                      {exam.examType}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{exam.chapterLabel}</span>
                  </div>
                  {isAdmin && isCustom && (
                    <button
                      type="button"
                      onClick={() => void onDeleteExam(exam.id)}
                      aria-label="حذف الاختبار"
                      className="p-1.5 rounded-lg text-[#DC2626] hover:bg-[#DC2626]/10 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white leading-snug">
                  {exam.title}
                </h2>
                <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                  {exam.description}
                </p>
              </div>

              <div className="space-y-4 pt-4 border-t border-[#EEF2FF] dark:border-[#232752]">
                <div className="flex items-center justify-between text-xs text-[#475569] dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {exam.durationMinutes} دقيقة · {exam.questions.length} أسئلة
                  </span>
                  <span className="font-mono-nums font-medium">
                    {best !== null ? `أعلى درجة: ${best}%` : 'لم يُختبر بعد'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => startExam(exam)}
                  className="w-full rounded-lg bg-[#4338CA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3730A3] transition-colors cursor-pointer"
                >
                  {best !== null ? 'إعادة الاختبار' : 'بدء الاختبار'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
