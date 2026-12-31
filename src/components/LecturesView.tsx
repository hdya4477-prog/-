import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { BIOLOGY_BANNER_IMAGE } from '../data/bioCurriculum';
import {
  FIELD_LIMITS,
  type BioLesson,
  type LessonProgressRecord,
} from '../types';

export interface NewLectureInput {
  title: string;
  chapterNumber: number;
  chapterTitle: string;
  topic: string;
  pageRange: string;
  summary: string;
  keyPoints: string[];
  ministerialTip: string;
  videoUrl: string;
}

interface LecturesViewProps {
  lessons: BioLesson[];
  progressMap: Record<string, LessonProgressRecord>;
  isAdmin: boolean;
  onToggleComplete: (lesson: BioLesson) => Promise<void>;
  onSaveNote: (lesson: BioLesson, note: string) => Promise<void>;
  onCreateLecture: (input: NewLectureInput) => Promise<void>;
  onDeleteLecture: (lectureId: string) => Promise<void>;
}

export function LecturesView({
  lessons,
  progressMap,
  isAdmin,
  onToggleComplete,
  onSaveNote,
  onCreateLecture,
  onDeleteLecture,
}: LecturesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLessonId, setActiveLessonId] = useState<string>(
    lessons[0]?.id ?? '',
  );
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteSavedToast, setNoteSavedToast] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [bannerFailed, setBannerFailed] = useState(false);

  // Admin add lecture form
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [chapterNumber, setChapterNumber] = useState('1');
  const [chapterTitle, setChapterTitle] = useState('الخلية');
  const [topic, setTopic] = useState('');
  const [pageRange, setPageRange] = useState('');
  const [summary, setSummary] = useState('');
  const [keyPointsText, setKeyPointsText] = useState('');
  const [ministerialTip, setMinisterialTip] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return lessons;
    return lessons.filter(
      (lesson) =>
        lesson.title.toLowerCase().includes(q) ||
        lesson.topic.toLowerCase().includes(q) ||
        lesson.summary.toLowerCase().includes(q),
    );
  }, [lessons, searchQuery]);

  const activeLesson = useMemo(() => {
    return (
      filteredLessons.find((l) => l.id === activeLessonId) ??
      filteredLessons[0] ??
      null
    );
  }, [filteredLessons, activeLessonId]);

  useEffect(() => {
    if (activeLesson) {
      setNoteDraft(progressMap[activeLesson.id]?.note ?? '');
      setNoteSavedToast(false);
    }
  }, [activeLesson?.id, progressMap]);

  const handleSave = async () => {
    if (!activeLesson) return;
    setSavingNote(true);
    try {
      await onSaveNote(activeLesson, noteDraft.slice(0, FIELD_LIMITS.NOTE_MAX));
      setNoteSavedToast(true);
      setTimeout(() => setNoteSavedToast(false), 2500);
    } finally {
      setSavingNote(false);
    }
  };

  const handleToggle = async (lesson: BioLesson) => {
    setTogglingId(lesson.id);
    try {
      await onToggleComplete(lesson);
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanTitle = title.trim();
    const cleanSummary = summary.trim();
    const cleanChapterTitle = chapterTitle.trim() || 'الخلية';

    if (cleanTitle.length < 2) {
      setFormError('يرجى إدخال عنوان المحاضرة.');
      return;
    }
    if (cleanSummary.length < 5) {
      setFormError('يرجى كتابة شرح أو ملخص للمحاضرة (5 أحرف على الأقل).');
      return;
    }

    const parsedPoints = keyPointsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, FIELD_LIMITS.LECTURE_POINTS_MAX);

    const safeVideo = videoUrl.trim().slice(0, FIELD_LIMITS.LECTURE_VIDEO_MAX);
    if (safeVideo && !/^https?:\/\//i.test(safeVideo)) {
      setFormError('رابط الفيديو يجب أن يبدأ بـ http:// أو https://');
      return;
    }

    setCreating(true);
    try {
      await onCreateLecture({
        title: cleanTitle.slice(0, FIELD_LIMITS.LECTURE_TITLE_MAX),
        chapterNumber: Math.min(20, Math.max(1, Number(chapterNumber) || 1)),
        chapterTitle: cleanChapterTitle.slice(0, FIELD_LIMITS.LECTURE_CHAPTER_MAX),
        topic: topic.trim().slice(0, FIELD_LIMITS.LECTURE_TOPIC_MAX),
        pageRange: pageRange.trim().slice(0, FIELD_LIMITS.LECTURE_PAGE_MAX),
        summary: cleanSummary.slice(0, FIELD_LIMITS.LECTURE_SUMMARY_MAX),
        keyPoints: parsedPoints,
        ministerialTip: ministerialTip.trim().slice(0, FIELD_LIMITS.LECTURE_TIP_MAX),
        videoUrl: safeVideo,
      });
      setTitle('');
      setTopic('');
      setPageRange('');
      setSummary('');
      setKeyPointsText('');
      setMinisterialTip('');
      setVideoUrl('');
      setShowAddForm(false);
    } catch {
      setFormError('تعذر حفظ المحاضرة. تأكد من تسجيل الدخول بحساب المشرف.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Biology Header Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-[#E0E7FF] dark:border-[#272B57] bg-[#1E1B4B] min-h-[140px] flex items-end">
        {!bannerFailed && (
          <img
            src={BIOLOGY_BANNER_IMAGE}
            alt="محاضرات الأحياء - الصف السادس العلمي"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-50"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E1B4B]/95 via-[#1E1B4B]/65 to-[#312E81]/40" />
        <div className="relative z-10 w-full p-6 sm:p-7 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1 text-white">
            <p className="text-xs text-[#C7D2FE]">
              الأحياء · الصف السادس العلمي
            </p>
            <h1 className="font-display text-2xl md:text-3xl font-bold">
              المحاضرات
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {lessons.length > 0 && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#C7D2FE]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث في المحاضرات..."
                  className="w-full rounded-lg border border-white/25 bg-white/10 backdrop-blur-sm pr-9 pl-3 py-2 text-sm text-white placeholder:text-[#C7D2FE]/80 focus:outline-none focus:ring-2 focus:ring-white/40"
                />
              </div>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E0E7FF] px-4 py-2 text-xs font-semibold text-[#1E1B4B] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showAddForm ? (
                  <>
                    <X className="h-4 w-4" />
                    إغلاق النموذج
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    إضافة محاضرة
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Admin Add Lecture Form */}
      {isAdmin && showAddForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#312E81] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
            إضافة محاضرة جديدة
          </h2>

          {formError && (
            <p className="text-xs font-semibold text-[#DC2626] dark:text-[#F87171]">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="lec-title"
                className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1"
              >
                عنوان المحاضرة *
              </label>
              <input
                id="lec-title"
                type="text"
                maxLength={FIELD_LIMITS.LECTURE_TITLE_MAX}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: المحاضرة الأولى - الغشاء البلازمي"
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="lec-topic"
                className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1"
              >
                الموضوع
              </label>
              <input
                id="lec-topic"
                type="text"
                maxLength={FIELD_LIMITS.LECTURE_TOPIC_MAX}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="مثال: الغشاء البلازمي"
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="lec-chnum"
                className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1"
              >
                رقم الفصل
              </label>
              <input
                id="lec-chnum"
                type="number"
                min={1}
                max={20}
                value={chapterNumber}
                onChange={(e) => setChapterNumber(e.target.value)}
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm font-mono-nums text-[#1E1B4B] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="lec-chtitle"
                className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1"
              >
                اسم الفصل
              </label>
              <input
                id="lec-chtitle"
                type="text"
                maxLength={FIELD_LIMITS.LECTURE_CHAPTER_MAX}
                value={chapterTitle}
                onChange={(e) => setChapterTitle(e.target.value)}
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="lec-pages"
                className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1"
              >
                الصفحات (اختياري)
              </label>
              <input
                id="lec-pages"
                type="text"
                maxLength={FIELD_LIMITS.LECTURE_PAGE_MAX}
                value={pageRange}
                onChange={(e) => setPageRange(e.target.value)}
                placeholder="مثال: ص 5 - ص 7"
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="lec-summary"
              className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1"
            >
              شرح المحاضرة *
            </label>
            <textarea
              id="lec-summary"
              rows={4}
              maxLength={FIELD_LIMITS.LECTURE_SUMMARY_MAX}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="اكتب شرح المحاضرة أو الملاحظات التي يذاكر منها الطالب..."
              className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="lec-points"
              className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1"
            >
              النقاط المهمة (كل نقطة في سطر جديد - اختياري)
            </label>
            <textarea
              id="lec-points"
              rows={3}
              value={keyPointsText}
              onChange={(e) => setKeyPointsText(e.target.value)}
              placeholder="اكتب كل نقطة مهمة في سطر منفصل..."
              className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="lec-tip"
                className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1"
              >
                ملاحظة وزارية (اختياري)
              </label>
              <input
                id="lec-tip"
                type="text"
                maxLength={FIELD_LIMITS.LECTURE_TIP_MAX}
                value={ministerialTip}
                onChange={(e) => setMinisterialTip(e.target.value)}
                placeholder="تنبيه مهم للامتحان الوزاري..."
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="lec-video"
                className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1"
              >
                رابط فيديو أو ملف المحاضرة (اختياري)
              </label>
              <input
                id="lec-video"
                type="url"
                dir="ltr"
                maxLength={FIELD_LIMITS.LECTURE_VIDEO_MAX}
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-4 py-2 text-xs font-medium text-[#475569] dark:text-slate-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-[#4338CA] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3730A3] disabled:opacity-60 cursor-pointer"
            >
              {creating ? 'جاري النشر...' : 'نشر المحاضرة'}
            </button>
          </div>
        </form>
      )}

      {/* Empty State when no lectures have been added yet */}
      {lessons.length === 0 ? (
        <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-12 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-[#1E1B4B] dark:text-white">
            لا توجد محاضرات مضافة بعد
          </h2>
          <p className="text-sm text-[#475569] dark:text-slate-300 max-w-md mx-auto leading-relaxed">
            {isAdmin
              ? 'اضغط على "إضافة محاضرة" أعلاه لإضافة محاضراتك الخاصة ونشرها مباشرة للطلاب.'
              : 'سيقوم الأستاذ علي غالب بإضافة المحاضرات هنا قريباً.'}
          </p>
          {isAdmin && !showAddForm && (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#4338CA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3730A3] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              إضافة أول محاضرة
            </button>
          )}
        </div>
      ) : filteredLessons.length === 0 ? (
        <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-12 text-center">
          <p className="text-sm text-[#475569] dark:text-slate-300">
            لا توجد محاضرات مطابقة لبحثك.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl overflow-hidden divide-y divide-[#E0E7FF] dark:divide-[#272B57]">
            <div className="px-5 py-3.5 bg-[#F5F7FF] dark:bg-[#0B0E23]">
              <p className="text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE]">
                المحاضرات المضافة ({filteredLessons.length})
              </p>
            </div>
            <div className="divide-y divide-[#E0E7FF] dark:divide-[#272B57]">
              {filteredLessons.map((lesson, idx) => {
                const isActive = activeLesson?.id === lesson.id;
                const isDone = Boolean(progressMap[lesson.id]?.completed);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setActiveLessonId(lesson.id)}
                    className={`w-full text-right p-4 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#EEF2FF] dark:bg-[#1E1B4B]'
                        : 'hover:bg-[#F8FAFF] dark:hover:bg-[#1A1F4A]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-[#64748B] dark:text-slate-400 mb-1">
                          محاضرة {idx + 1} · الفصل {lesson.chapterNumber}
                          {lesson.pageRange ? ` · ${lesson.pageRange}` : ''}
                        </p>
                        <p
                          className={`text-sm font-semibold leading-snug ${
                            isActive
                              ? 'text-[#312E81] dark:text-[#C7D2FE]'
                              : 'text-[#1E1B4B] dark:text-slate-100'
                          }`}
                        >
                          {lesson.title}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 mt-0.5 ${
                          isDone
                            ? 'text-[#059669] dark:text-[#34D399]'
                            : 'text-[#94A3B8]'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {activeLesson && (
            <article className="lg:col-span-8 bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-6 md:p-8 space-y-6">
              <header className="space-y-4 pb-6 border-b border-[#E0E7FF] dark:border-[#272B57]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
                    <span className="font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
                      الفصل {activeLesson.chapterNumber}: {activeLesson.chapterTitle}
                    </span>
                    {activeLesson.topic && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{activeLesson.topic}</span>
                      </>
                    )}
                    {activeLesson.pageRange && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{activeLesson.pageRange}</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={togglingId === activeLesson.id}
                      onClick={() => handleToggle(activeLesson)}
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        progressMap[activeLesson.id]?.completed
                          ? 'bg-[#059669] text-white hover:bg-[#047857]'
                          : 'border border-[#C7D2FE] dark:border-[#312E81] text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B]'
                      }`}
                    >
                      {progressMap[activeLesson.id]?.completed ? (
                        <>
                          <Check className="h-4 w-4" />
                          مكتملة
                        </>
                      ) : (
                        <>
                          <Circle className="h-4 w-4" />
                          تحديد كمكتملة
                        </>
                      )}
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void onDeleteLecture(activeLesson.id)}
                        aria-label="حذف المحاضرة"
                        className="p-2 rounded-lg text-[#DC2626] hover:bg-[#DC2626]/10 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <h2 className="font-display text-2xl font-bold text-[#1E1B4B] dark:text-white leading-snug">
                  {activeLesson.title}
                </h2>
                <p className="text-[15px] leading-relaxed text-[#334155] dark:text-slate-300 whitespace-pre-line">
                  {activeLesson.summary}
                </p>

                {activeLesson.videoUrl && (
                  <a
                    href={activeLesson.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#EEF2FF] dark:bg-[#1E1B4B] border border-[#C7D2FE] dark:border-[#312E81] px-4 py-2 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#E0E7FF]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    فتح رابط المحاضرة / الفيديو
                  </a>
                )}
              </header>

              {activeLesson.keyPoints.length > 0 && (
                <section className="space-y-3">
                  <h3 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
                    أبرز النقاط الأساسية
                  </h3>
                  <ul className="space-y-2.5">
                    {activeLesson.keyPoints.map((point, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-sm leading-relaxed text-[#334155] dark:text-slate-300"
                      >
                        <span className="font-mono-nums text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] mt-1 shrink-0">
                          0{idx + 1}.
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {activeLesson.ministerialTip && (
                <section className="rounded-xl bg-[#EEF2FF]/60 dark:bg-[#1E1B4B]/60 border border-[#C7D2FE] dark:border-[#312E81] p-5">
                  <p className="text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] mb-1">
                    ملاحظة وزارية
                  </p>
                  <p className="text-sm text-[#334155] dark:text-slate-200 leading-relaxed">
                    {activeLesson.ministerialTip}
                  </p>
                </section>
              )}

              <section className="space-y-3 pt-4 border-t border-[#E0E7FF] dark:border-[#272B57]">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="lesson-note"
                    className="font-display text-base font-bold text-[#1E1B4B] dark:text-white"
                  >
                    ملاحظاتك الخاصة على هذه المحاضرة
                  </label>
                  <span className="font-mono-nums text-xs text-[#64748B] dark:text-slate-400">
                    {noteDraft.length}/{FIELD_LIMITS.NOTE_MAX}
                  </span>
                </div>
                <textarea
                  id="lesson-note"
                  rows={3}
                  maxLength={FIELD_LIMITS.NOTE_MAX}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="سجّل أسئلتك أو النقاط التي تريد مراجعتها..."
                  className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-4 py-3 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-[#059669] dark:text-[#34D399]">
                    {noteSavedToast ? 'تم حفظ الملاحظة' : ''}
                  </span>
                  <button
                    type="button"
                    disabled={savingNote}
                    onClick={handleSave}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3730A3] disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingNote ? 'جاري الحفظ...' : 'حفظ الملاحظة'}
                  </button>
                </div>
              </section>
            </article>
          )}
        </div>
      )}
    </div>
  );
}
