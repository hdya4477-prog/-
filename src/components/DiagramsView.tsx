import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Maximize2,
  RotateCcw,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BIO_DIAGRAMS,
  DIAGRAM_CHAPTERS,
  type BioDiagram,
} from '../data/diagramsData';
import { useBackClose } from '../hooks/useBackClose';
import { ALL_2D_DIAGRAMS, AnimatedBio2D } from './AnimatedBio2D';

type ChapterFilter = 'all' | 1 | 2 | 3 | 5;
type DiagramMode = 'book' | '2d';

export function DiagramsView() {
  const [diagramMode, setDiagramMode] = useState<DiagramMode>('book');
  const [chapterFilter, setChapterFilter] = useState<ChapterFilter>('all');
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);

  const chapterCounts = useMemo(() => {
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 5: 0 };
    BIO_DIAGRAMS.forEach((d) => {
      counts[d.chapterNumber] = (counts[d.chapterNumber] ?? 0) + 1;
    });
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BIO_DIAGRAMS.filter((d) => {
      if (chapterFilter !== 'all' && d.chapterNumber !== chapterFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.figureLabel.toLowerCase().includes(q) ||
        d.chapterTitle.toLowerCase().includes(q) ||
        String(d.pageNumber).includes(q)
      );
    });
  }, [chapterFilter, search]);

  const activeDiagram: BioDiagram | null =
    activeIndex !== null ? filtered[activeIndex] ?? null : null;

  useBackClose('diagrams-2d', diagramMode === '2d', () => setDiagramMode('book'));
  useBackClose('diagrams-book-lightbox', activeIndex !== null, () =>
    setActiveIndex(null),
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % filtered.length,
        );
        setZoom(1);
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length,
        );
        setZoom(1);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, filtered.length]);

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
            <ImageIcon className="h-4 w-4" />
            <span>مستخرجة مباشرة من كتاب الأحياء الوزاري (دون رسومات الاطلاع والصور)</span>
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#1E1B4B] dark:text-white">
            الرسومات المطلوبة
          </h1>
          <p className="text-sm text-[#475569] dark:text-slate-300">
            اضغط على أي رسم لفتحه بالحجم الكامل والتكبير لقراءة جميع التأشيرات بوضوح.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] px-4 py-2 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] shrink-0">
          {diagramMode === 'book' ? (
            <>
              <span className="font-mono-nums text-base font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                {filtered.length}
              </span>
              <span>من أصل {BIO_DIAGRAMS.length} رسم</span>
            </>
          ) : (
            <>
              <span className="font-mono-nums text-base font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                {ALL_2D_DIAGRAMS.length}
              </span>
              <span>رسومات 2D متحركة</span>
            </>
          )}
        </div>
      </div>

      {/* Mode Switcher: Textbook Diagrams vs Animated 2D */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setDiagramMode('book')}
          className={`rounded-2xl border-2 px-4 py-3.5 text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            diagramMode === 'book'
              ? 'bg-[#312E81] dark:bg-[#E0E7FF] border-[#312E81] dark:border-[#E0E7FF] text-white dark:text-[#1E1B4B] shadow-sm'
              : 'bg-white dark:bg-[#131736] border-[#E0E7FF] dark:border-[#272B57] text-[#312E81] dark:text-[#C7D2FE] hover:border-[#6366F1]'
          }`}
        >
          <ImageIcon className="h-4 w-4" />
          <span>رسومات الكتاب الوزاري ({BIO_DIAGRAMS.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setDiagramMode('2d')}
          className={`rounded-2xl border-2 px-4 py-3.5 text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            diagramMode === '2d'
              ? 'bg-[#4338CA] border-[#4338CA] text-white shadow-sm'
              : 'bg-white dark:bg-[#131736] border-[#E0E7FF] dark:border-[#272B57] text-[#312E81] dark:text-[#C7D2FE] hover:border-[#6366F1]'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>رسومات 2D متحركة ({ALL_2D_DIAGRAMS.length})</span>
        </button>
      </div>

      {diagramMode === '2d' ? (
        <div className="tab-panel-enter">
          <AnimatedBio2D />
        </div>
      ) : (
        <>
      {/* Filters & Search */}
      <div className="rounded-2xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] p-4 space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B] dark:text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setActiveIndex(null);
            }}
            placeholder="ابحث بعنوان الرسم أو رقمه (مثال: الخلية النباتية، 1-7، البراميسيوم)..."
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

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setChapterFilter('all');
              setActiveIndex(null);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              chapterFilter === 'all'
                ? 'bg-[#312E81] dark:bg-[#E0E7FF] text-white dark:text-[#1E1B4B]'
                : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#E0E7FF] dark:hover:bg-[#272B57]'
            }`}
          >
            الكل ({BIO_DIAGRAMS.length})
          </button>

          {DIAGRAM_CHAPTERS.map((ch) => {
            const active = chapterFilter === ch.chapterNumber;
            return (
              <button
                key={ch.chapterNumber}
                type="button"
                onClick={() => {
                  setChapterFilter(ch.chapterNumber);
                  setActiveIndex(null);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#312E81] dark:bg-[#E0E7FF] text-white dark:text-[#1E1B4B]'
                    : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#E0E7FF] dark:hover:bg-[#272B57]'
                }`}
              >
                {ch.label} ({chapterCounts[ch.chapterNumber] ?? 0})
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] p-12 text-center space-y-2">
          <ImageIcon className="h-10 w-10 mx-auto text-[#94A3B8]" />
          <p className="text-sm font-semibold text-[#1E1B4B] dark:text-white">
            لا توجد رسومات مطابقة لبحثك
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            جرّب كلمة بحث أخرى أو اختر «الكل».
          </p>
        </div>
      ) : (
        /* Diagram Cards Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((diagram, idx) => (
            <button
              key={diagram.id}
              type="button"
              onClick={() => openDiagram(idx)}
              className="group text-right rounded-2xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] hover:border-[#6366F1] dark:hover:border-[#818CF8] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
            >
              {/* Pure White Diagram Canvas */}
              <div className="relative bg-white aspect-[4/3] w-full flex items-center justify-center p-3 border-b border-[#E0E7FF] dark:border-[#272B57] overflow-hidden">
                <img
                  src={diagram.imageUrl}
                  alt={diagram.title}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg bg-[#1E1B4B]/80 text-white px-2.5 py-1.5 text-[11px] font-semibold shadow-sm transition-transform group-hover:scale-105">
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>فتح</span>
                </span>
              </div>

              {/* Metadata & Exact Title */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                  <span className="text-[#4338CA] dark:text-[#A5B4FC]">
                    {diagram.figureLabel}
                  </span>
                  <span className="text-[#64748B] dark:text-slate-400 font-mono-nums">
                    الفصل {diagram.chapterNumber} · ص {diagram.pageNumber}
                  </span>
                </div>

                <h2 className="font-display text-sm sm:text-base font-bold text-[#1E1B4B] dark:text-white leading-snug group-hover:text-[#4338CA] dark:group-hover:text-[#A5B4FC] transition-colors">
                  {diagram.title}
                </h2>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Zoom Lightbox (portaled to body so transforms never trap it) */}
      {activeDiagram &&
        activeIndex !== null &&
        createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeDiagram.title}
          className="fixed inset-0 z-[100] bg-[#0B0E23]/95 flex flex-col"
          onClick={() => setActiveIndex(null)}
        >
          {/* Top Bar */}
          <div
            className="flex items-center justify-between gap-3 px-4 py-3 bg-[#131736]/95 border-b border-[#272B57] text-white shrink-0"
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

            <div className="flex items-center gap-1.5 shrink-0">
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
                onClick={() => setZoom((z) => Math.min(3, +(z + 0.35).toFixed(2)))}
                aria-label="تكبير"
                className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="إغلاق"
                className="h-9 w-9 rounded-lg bg-rose-500/80 hover:bg-rose-500 flex items-center justify-center mr-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center White Canvas */}
          <div
            className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8"
            onClick={() => setActiveIndex(null)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl p-3 sm:p-5 m-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={activeDiagram.imageUrl}
                alt={activeDiagram.title}
                style={
                  zoom === 1
                    ? undefined
                    : { width: `${Math.round(zoom * 82)}vw`, maxWidth: 'none', maxHeight: 'none' }
                }
                className={`${
                  zoom === 1 ? 'max-h-[72vh] max-w-[86vw]' : 'h-auto'
                } object-contain block select-none`}
                draggable={false}
              />
            </div>
          </div>

          {/* Bottom Prev/Next Navigation */}
          <div
            className="flex items-center justify-between gap-4 px-4 py-3 bg-[#131736]/95 border-t border-[#272B57] text-white shrink-0"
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
        </>
      )}
    </div>
  );
}
