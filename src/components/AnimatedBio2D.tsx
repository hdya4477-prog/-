import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useBackClose } from '../hooks/useBackClose';
import { CHAPTER1_2D } from './bio2d/chapter1';
import { CHAPTER2_2D } from './bio2d/chapter2';
import { CHAPTER3_2D } from './bio2d/chapter3';
import { CHAPTER5_2D } from './bio2d/chapter5';
import type { Diagram2DItem } from './bio2d/shared';

export const ALL_2D_DIAGRAMS: Diagram2DItem[] = [
  ...CHAPTER1_2D,
  ...CHAPTER2_2D,
  ...CHAPTER3_2D,
  ...CHAPTER5_2D,
];

type ChapterFilter2D = 'all' | 1 | 2 | 3 | 5;

const SPEED_OPTIONS: { value: number; label: string }[] = [
  { value: 0.55, label: 'بطيء' },
  { value: 1, label: 'عادي' },
  { value: 1.8, label: 'سريع' },
];

/**
 * Only animates SVG diagrams while visible on screen so mobile GPUs stay
 * sharp and smooth instead of running 53 simultaneous animations at once.
 */
function VisibleBioCanvas({
  playing,
  children,
}: {
  playing: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        setInView(entries[0]?.isIntersecting ?? true);
      },
      { rootMargin: '120px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const paused = !playing || !inView;

  return (
    <div
      ref={ref}
      className={`w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:[shape-rendering:geometricPrecision] [&>svg]:[text-rendering:geometricPrecision] ${
        paused ? 'bio-paused' : ''
      }`}
    >
      {children}
    </div>
  );
}

export function AnimatedBio2D() {
  const [chapterFilter, setChapterFilter] = useState<ChapterFilter2D>('all');
  const [search, setSearch] = useState('');
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<number>(1);
  const [showLabels, setShowLabels] = useState(true);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);

  const chapterCounts = useMemo(
    () => ({
      1: CHAPTER1_2D.length,
      2: CHAPTER2_2D.length,
      3: CHAPTER3_2D.length,
      5: CHAPTER5_2D.length,
    }),
    [],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_2D_DIAGRAMS.filter((item) => {
      if (chapterFilter !== 'all' && item.chapterNumber !== chapterFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.figureLabel.toLowerCase().includes(q) ||
        item.chapterTitle.toLowerCase().includes(q) ||
        item.motionNote.toLowerCase().includes(q) ||
        String(item.pageNumber).includes(q)
      );
    });
  }, [chapterFilter, search]);

  const activeDiagram =
    activeIndex !== null ? filtered[activeIndex] ?? null : null;

  useBackClose('diagrams-2d-lightbox', activeIndex !== null, () =>
    setActiveIndex(null),
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null || filtered.length === 0
            ? null
            : (prev + 1) % filtered.length,
        );
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null || filtered.length === 0
            ? null
            : (prev - 1 + filtered.length) % filtered.length,
        );
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, filtered.length]);

  const speedStyle = {
    ['--bio-speed' as string]: String(speed),
  } as React.CSSProperties;

  const openDiagram = (idx: number) => {
    setZoom(1);
    setActiveIndex(idx);
  };

  const goNext = () => {
    if (filtered.length === 0) return;
    setZoom(1);
    setActiveIndex((prev) =>
      prev === null ? 0 : (prev + 1) % filtered.length,
    );
  };

  const goPrev = () => {
    if (filtered.length === 0) return;
    setZoom(1);
    setActiveIndex((prev) =>
      prev === null ? 0 : (prev - 1 + filtered.length) % filtered.length,
    );
  };

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              جميع رسومات الكتاب ({ALL_2D_DIAGRAMS.length} رسم 2D متحرك) بدقة عالية وتأشيرات واضحة
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                playing
                  ? 'bg-[#4338CA] text-white hover:bg-[#3730A3]'
                  : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE]'
              }`}
            >
              {playing ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>إيقاف الحركة</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>تشغيل الحركة</span>
                </>
              )}
            </button>

            <div className="inline-flex items-center rounded-xl bg-[#F5F7FF] dark:bg-[#0B0E23] border border-[#E0E7FF] dark:border-[#272B57] p-1 gap-0.5">
              {SPEED_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSpeed(opt.value)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    speed === opt.value
                      ? 'bg-[#312E81] dark:bg-[#E0E7FF] text-white dark:text-[#1E1B4B]'
                      : 'text-[#475569] dark:text-slate-300 hover:text-[#1E1B4B] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C7D2FE] dark:border-[#3730A3] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] transition-colors cursor-pointer"
            >
              {showLabels ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>إخفاء التأشيرات</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>إظهار التأشيرات</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B] dark:text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setActiveIndex(null);
            }}
            placeholder="ابحث في الرسومات المتحركة (مثال: براميسيوم، بكتيريا، نطفة، أهداب، 1-7)..."
            className="w-full rounded-xl bg-[#F8FAFF] dark:bg-[#0B0E23] border border-[#E0E7FF] dark:border-[#272B57] focus:border-[#6366F1] focus:outline-none pr-10 pl-10 py-2.5 text-sm text-[#1E1B4B] dark:text-white placeholder:text-[#94A3B8]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="مسح البحث"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#1E1B4B] dark:hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Chapter Filter Chips */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `الكل (${ALL_2D_DIAGRAMS.length})` },
              { id: 1, label: `الفصل الأول (${chapterCounts[1]})` },
              { id: 2, label: `الفصل الثاني (${chapterCounts[2]})` },
              { id: 3, label: `الفصل الثالث (${chapterCounts[3]})` },
              { id: 5, label: `الفصل الخامس (${chapterCounts[5]})` },
            ] as { id: ChapterFilter2D; label: string }[]
          ).map((ch) => (
            <button
              key={String(ch.id)}
              type="button"
              onClick={() => {
                setChapterFilter(ch.id);
                setActiveIndex(null);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                chapterFilter === ch.id
                  ? 'bg-[#312E81] dark:bg-[#E0E7FF] text-white dark:text-[#1E1B4B]'
                  : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#E0E7FF] dark:hover:bg-[#272B57]'
              }`}
            >
              {ch.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] p-12 text-center space-y-2">
          <Sparkles className="h-10 w-10 mx-auto text-[#94A3B8]" />
          <p className="text-sm font-semibold text-[#1E1B4B] dark:text-white">
            لا توجد رسومات متحركة مطابقة لبحثك
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            جرّب كلمة بحث أخرى أو اختر «الكل».
          </p>
        </div>
      ) : (
        <div
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
          style={speedStyle}
        >
          {filtered.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openDiagram(idx)}
              className="group text-right rounded-2xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] hover:border-[#6366F1] dark:hover:border-[#818CF8] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
            >
              {/* Crisp Solid Canvas for Maximum Readability */}
              <div className="relative bg-white dark:bg-[#0F132E] aspect-[4/3] w-full flex items-center justify-center p-3 border-b border-[#E0E7FF] dark:border-[#272B57] overflow-hidden">
                <VisibleBioCanvas playing={playing}>
                  {item.render(showLabels)}
                </VisibleBioCanvas>
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg bg-[#1E1B4B]/80 text-white px-2.5 py-1.5 text-[11px] font-semibold shadow-sm transition-transform group-hover:scale-105">
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>فتح</span>
                </span>
              </div>

              {/* Metadata */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                  <span className="text-[#4338CA] dark:text-[#A5B4FC]">
                    {item.figureLabel}
                  </span>
                  <span className="text-[#64748B] dark:text-slate-400 font-mono-nums">
                    الفصل {item.chapterNumber} · ص {item.pageNumber}
                  </span>
                </div>

                <h2 className="font-display text-sm sm:text-base font-bold text-[#1E1B4B] dark:text-white leading-snug group-hover:text-[#4338CA] dark:group-hover:text-[#A5B4FC] transition-colors">
                  {item.title}
                </h2>

                <p className="text-[11px] text-[#64748B] dark:text-slate-400 leading-relaxed">
                  الحركة: {item.motionNote}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Animated Lightbox (portaled to body so transforms never trap it) */}
      {activeDiagram &&
        activeIndex !== null &&
        createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeDiagram.title}
          className={`fixed inset-0 z-[100] bg-[#0B0E23]/95 flex flex-col ${
            playing ? '' : 'bio-paused'
          }`}
          style={speedStyle}
          onClick={() => setActiveIndex(null)}
        >
          {/* Top Bar */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#131736] border-b border-[#272B57] text-white shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="text-[11px] text-[#A5B4FC] font-semibold">
                {activeDiagram.figureLabel} · الفصل {activeDiagram.chapterNumber} ({activeDiagram.chapterTitle}) · ص {activeDiagram.pageNumber}
              </p>
              <h3 className="font-display text-sm sm:text-base font-bold truncate">
                {activeDiagram.title}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.35).toFixed(2)))}
                aria-label="تصغير"
                className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                aria-label="إعادة الحجم"
                className="h-9 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1 text-xs font-mono-nums cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{Math.round(zoom * 100)}%</span>
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.35).toFixed(2)))}
                aria-label="تكبير"
                className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <ZoomIn className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setPlaying((v) => !v)}
                className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                {playing ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">إيقاف</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">تشغيل</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                {showLabels ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">إخفاء التأشيرات</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">إظهار التأشيرات</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="إغلاق"
                className="h-9 w-9 rounded-lg bg-rose-500/85 hover:bg-rose-500 flex items-center justify-center mr-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center SVG Canvas */}
          <div
            className="flex-1 overflow-auto flex flex-col items-center justify-center p-4 sm:p-8 gap-3"
            onClick={() => setActiveIndex(null)}
          >
            <div
              style={
                zoom === 1
                  ? undefined
                  : { width: `${Math.round(zoom * 82)}vw`, maxWidth: 'none' }
              }
              className={`${
                zoom === 1 ? 'w-full max-w-4xl' : 'm-auto shrink-0'
              } bg-white dark:bg-[#0F132E] rounded-2xl shadow-2xl p-4 sm:p-6 border border-[#C7D2FE] dark:border-[#312E81]`}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className={`w-full aspect-[4/3] ${
                  zoom === 1 ? 'max-h-[66vh]' : ''
                } flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:[shape-rendering:geometricPrecision] [&>svg]:[text-rendering:geometricPrecision]`}
              >
                {activeDiagram.render(showLabels)}
              </div>
              <p className="mt-3 text-center text-xs text-[#475569] dark:text-[#C7D2FE]">
                الحركة الحيوية: {activeDiagram.motionNote}
              </p>
            </div>
          </div>

          {/* Bottom Prev/Next Navigation */}
          <div
            className="flex items-center justify-between gap-4 px-4 py-3 bg-[#131736] border-t border-[#272B57] text-white shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={goPrev}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
              <span>السابق</span>
            </button>

            <span className="font-mono-nums text-xs text-[#C7D2FE]">
              {activeIndex + 1} / {filtered.length}
            </span>

            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              <span>التالي</span>
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
