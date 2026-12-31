import { useEffect, useMemo, useState } from 'react';
import {
  Baby,
  BookOpen,
  Calendar,
  Dna,
  Eye,
  EyeOff,
  Flower2,
  Layers,
  ListFilter,
  Microscope,
  Search,
  Sparkles,
} from 'lucide-react';
import { MINISTERIAL_QUESTIONS } from '../data/ministerialBio';
import type { MinisterialQuestionType } from '../types';

type ChapterFilter = 'all' | 1 | 2 | 3 | 4 | 5;

function getChapterNumber(section: string): 1 | 2 | 3 | 4 | 5 {
  if (section.startsWith('الفصل الثاني:')) return 2;
  if (section.startsWith('الفصل الثالث:')) return 3;
  if (section.startsWith('الفصل الرابع:')) return 4;
  if (section.startsWith('الفصل الخامس:')) return 5;
  return 1;
}

interface ChapterTabMeta {
  id: ChapterFilter;
  badge: string;
  title: string;
  icon: typeof BookOpen;
  cardClass: string;
  activeClass: string;
  iconWrapClass: string;
  badgeClass: string;
}

const CHAPTER_TABS: ChapterTabMeta[] = [
  {
    id: 'all',
    badge: 'الكل',
    title: 'جميع الفصول',
    icon: BookOpen,
    cardClass:
      'bg-[#EEF2FF] border-[#C7D2FE] text-[#1E1B4B] hover:border-[#818CF8] dark:bg-[#1E1B4B]/70 dark:border-[#3730A3] dark:text-[#E0E7FF] dark:hover:border-[#818CF8]',
    activeClass:
      'ring-2 ring-[#4F46E5] dark:ring-[#818CF8] border-[#4F46E5] dark:border-[#818CF8] shadow-sm',
    iconWrapClass:
      'bg-white/80 text-[#4338CA] dark:bg-[#0F172A]/50 dark:text-[#A5B4FC]',
    badgeClass: 'text-[#4338CA] dark:text-[#A5B4FC]',
  },
  {
    id: 1,
    badge: 'الفصل الأول',
    title: 'الخلية',
    icon: Microscope,
    cardClass:
      'bg-[#E0F2FE] border-[#BAE6FD] text-[#0C4A6E] hover:border-[#38BDF8] dark:bg-[#0C4A6E]/35 dark:border-[#0369A1] dark:text-[#E0F2FE] dark:hover:border-[#38BDF8]',
    activeClass:
      'ring-2 ring-[#0284C7] dark:ring-[#38BDF8] border-[#0284C7] dark:border-[#38BDF8] shadow-sm',
    iconWrapClass:
      'bg-white/80 text-[#0284C7] dark:bg-[#082F49]/60 dark:text-[#7DD3FC]',
    badgeClass: 'text-[#0369A1] dark:text-[#7DD3FC]',
  },
  {
    id: 2,
    badge: 'الفصل الثاني',
    title: 'الأنسجة',
    icon: Sparkles,
    cardClass:
      'bg-[#DCFCE7] border-[#BBF7D0] text-[#14532D] hover:border-[#4ADE80] dark:bg-[#14532D]/35 dark:border-[#15803D] dark:text-[#DCFCE7] dark:hover:border-[#4ADE80]',
    activeClass:
      'ring-2 ring-[#16A34A] dark:ring-[#4ADE80] border-[#16A34A] dark:border-[#4ADE80] shadow-sm',
    iconWrapClass:
      'bg-white/80 text-[#15803D] dark:bg-[#052E16]/60 dark:text-[#86EFAC]',
    badgeClass: 'text-[#166534] dark:text-[#86EFAC]',
  },
  {
    id: 3,
    badge: 'الفصل الثالث',
    title: 'التكاثر',
    icon: Flower2,
    cardClass:
      'bg-[#FEF3C7] border-[#FDE68A] text-[#78350F] hover:border-[#FBBF24] dark:bg-[#78350F]/30 dark:border-[#B45309] dark:text-[#FEF3C7] dark:hover:border-[#FBBF24]',
    activeClass:
      'ring-2 ring-[#D97706] dark:ring-[#FBBF24] border-[#D97706] dark:border-[#FBBF24] shadow-sm',
    iconWrapClass:
      'bg-white/80 text-[#B45309] dark:bg-[#451A03]/60 dark:text-[#FCD34D]',
    badgeClass: 'text-[#92400E] dark:text-[#FCD34D]',
  },
  {
    id: 4,
    badge: 'الفصل الرابع',
    title: 'التكوين الجنيني',
    icon: Baby,
    cardClass:
      'bg-[#FFE4E6] border-[#FECDD3] text-[#881337] hover:border-[#FB7185] dark:bg-[#881337]/30 dark:border-[#BE123C] dark:text-[#FFE4E6] dark:hover:border-[#FB7185]',
    activeClass:
      'ring-2 ring-[#E11D48] dark:ring-[#FB7185] border-[#E11D48] dark:border-[#FB7185] shadow-sm',
    iconWrapClass:
      'bg-white/80 text-[#BE123C] dark:bg-[#4C0519]/60 dark:text-[#FDA4AF]',
    badgeClass: 'text-[#9F1239] dark:text-[#FDA4AF]',
  },
  {
    id: 5,
    badge: 'الفصل الخامس',
    title: 'الوراثة',
    icon: Dna,
    cardClass:
      'bg-[#F3E8FF] border-[#E9D5FF] text-[#581C87] hover:border-[#C084FC] dark:bg-[#581C87]/35 dark:border-[#7E22CE] dark:text-[#F3E8FF] dark:hover:border-[#C084FC]',
    activeClass:
      'ring-2 ring-[#9333EA] dark:ring-[#C084FC] border-[#9333EA] dark:border-[#C084FC] shadow-sm',
    iconWrapClass:
      'bg-white/80 text-[#7E22CE] dark:bg-[#3B0764]/60 dark:text-[#D8B4FE]',
    badgeClass: 'text-[#6B21A8] dark:text-[#D8B4FE]',
  },
];

interface MinisterialViewProps {
  selectedSection: string;
  selectedType: 'all' | MinisterialQuestionType;
  onResetSection: () => void;
  onResetType: () => void;
  onOpenTopicsTab: () => void;
  onOpenTypesTab: () => void;
}

export function MinisterialView({
  selectedSection,
  selectedType,
  onResetSection,
  onResetType,
  onOpenTopicsTab,
  onOpenTypesTab,
}: MinisterialViewProps) {
  const [selectedChapter, setSelectedChapter] = useState<ChapterFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // BOTH answer AND year remain hidden by default until explicitly requested
  const [revealedAnswers, setRevealedAnswers] = useState<Set<string>>(new Set());
  const [revealedYears, setRevealedYears] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (selectedSection !== 'all') {
      setSelectedChapter('all');
    }
  }, [selectedSection]);

  const chapterCounts = useMemo(() => {
    const counts: Record<ChapterFilter, number> = {
      all: MINISTERIAL_QUESTIONS.length,
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    MINISTERIAL_QUESTIONS.forEach((item) => {
      counts[getChapterNumber(item.section)] += 1;
    });
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MINISTERIAL_QUESTIONS.filter((item) => {
      if (
        selectedChapter !== 'all' &&
        getChapterNumber(item.section) !== selectedChapter
      ) {
        return false;
      }
      if (selectedSection !== 'all' && item.section !== selectedSection) {
        return false;
      }
      if (selectedType !== 'all' && item.type !== selectedType) {
        return false;
      }
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
      );
    });
  }, [selectedChapter, selectedSection, selectedType, searchQuery]);

  const handleSelectChapter = (chapterId: ChapterFilter) => {
    setSelectedChapter(chapterId);
    if (selectedSection !== 'all') {
      onResetSection();
    }
  };

  const toggleAnswer = (id: string) => {
    setRevealedAnswers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleYear = (id: string) => {
    setRevealedYears((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const hideAll = () => {
    setRevealedAnswers(new Set());
    setRevealedYears(new Set());
  };

  const revealFilteredAnswers = () => {
    setRevealedAnswers((prev) => {
      const next = new Set(prev);
      filtered.forEach((item) => next.add(item.id));
      return next;
    });
  };

  const activeChapterMeta =
    selectedChapter === 'all'
      ? null
      : CHAPTER_TABS.find((tab) => tab.id === selectedChapter) ?? null;

  const activeFilterSummary = [
    activeChapterMeta ? `${activeChapterMeta.badge}: ${activeChapterMeta.title}` : null,
    selectedSection !== 'all' ? `الموضوع: ${selectedSection}` : null,
    selectedType !== 'all' ? `النوع: ${selectedType}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#1E1B4B] dark:text-white">
            الأسئلة الوزارية — الأحياء (الفصول الأول إلى الخامس)
          </h1>
          <p className="text-sm text-[#475569] dark:text-slate-300">
            {activeFilterSummary
              ? `${activeFilterSummary} (${filtered.length} سؤالاً).`
              : `جميع الأسئلة الوزارية المستخرجة (${MINISTERIAL_QUESTIONS.length} سؤالاً، ص 3 – ص 180).`}{' '}
            الجواب والسنة الوزارية مخفيان افتراضياً حتى تضغط لإظهارهما.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenTopicsTab}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#4338CA] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#3730A3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="h-4 w-4" />
            تحديد الموضوع
          </button>
          <button
            type="button"
            onClick={onOpenTypesTab}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#EEF2FF] dark:bg-[#1E1B4B] border border-[#C7D2FE] dark:border-[#3730A3] px-4 py-2.5 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#E0E7FF] dark:hover:bg-[#312E81] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ListFilter className="h-4 w-4" />
            نوع السؤال
          </button>
        </div>
      </div>

      {/* Square Chapter Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {CHAPTER_TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = selectedChapter === tab.id && selectedSection === 'all';
          return (
            <button
              key={String(tab.id)}
              type="button"
              onClick={() => handleSelectChapter(tab.id)}
              aria-pressed={isSelected}
              className={`aspect-square rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between text-right transition-all cursor-pointer ${tab.cardClass} ${
                isSelected ? tab.activeClass : 'opacity-95 hover:opacity-100'
              }`}
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div
                  className={`h-9 w-9 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center shrink-0 ${tab.iconWrapClass}`}
                >
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <span
                  className={`font-mono-nums text-[11px] sm:text-xs font-bold ${tab.badgeClass}`}
                >
                  {chapterCounts[tab.id]}
                </span>
              </div>

              <div className="space-y-0.5">
                <span className={`block text-[11px] font-semibold ${tab.badgeClass}`}>
                  {tab.badge}
                </span>
                <span className="block font-display text-sm sm:text-[15px] font-bold leading-snug">
                  {tab.title}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Search Bar (Topic & Question Type each live in their own dedicated tab) */}
      <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6366F1]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث داخل الأسئلة الوزارية..."
            className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] pr-9 pl-3 py-2 text-sm text-[#1E1B4B] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EEF2FF] dark:border-[#232752]">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569] dark:text-slate-300">
            <span className="font-mono-nums">
              عدد الأسئلة المعروضة: {filtered.length}
            </span>
            {selectedChapter !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedChapter('all')}
                className="font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
              >
                عرض جميع الفصول
              </button>
            )}
            {selectedSection !== 'all' && (
              <button
                type="button"
                onClick={onResetSection}
                className="font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
              >
                عرض جميع المواضيع
              </button>
            )}
            {selectedType !== 'all' && (
              <button
                type="button"
                onClick={onResetType}
                className="font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
              >
                عرض جميع الأنواع
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={revealFilteredAnswers}
              className="rounded-lg border border-[#C7D2FE] dark:border-[#3730A3] px-3 py-1.5 text-xs font-medium text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] transition-colors cursor-pointer"
            >
              إظهار أجوبة القائمة
            </button>
            <button
              type="button"
              onClick={hideAll}
              className="rounded-lg border border-[#E2E8F0] dark:border-[#334155] px-3 py-1.5 text-xs font-medium text-[#475569] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
            >
              إخفاء جميع الأجوبة والسنوات
            </button>
          </div>
        </div>
      </div>

      {/* Questions List */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-12 text-center">
          <p className="text-sm text-[#475569] dark:text-slate-300">
            لا توجد أسئلة مطابقة لبحثك. جرّب مسح كلمة البحث أو تغيير الموضوع.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item, idx) => {
            const showAnswer = revealedAnswers.has(item.id);
            const showYear = revealedYears.has(item.id);

            return (
              <article
                key={item.id}
                className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
                  <span className="font-mono-nums font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
                    س{idx + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#1E1B4B] dark:text-slate-200">
                    {item.section}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.type}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-nums">ص {item.pageNumber}</span>
                </div>

                <p className="text-[15px] sm:text-base font-semibold text-[#0F172A] dark:text-white leading-relaxed whitespace-pre-line">
                  {item.question}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => toggleAnswer(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      showAnswer
                        ? 'bg-[#4338CA] text-white hover:bg-[#3730A3]'
                        : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE] border border-[#C7D2FE] dark:border-[#3730A3] hover:bg-[#E0E7FF] dark:hover:bg-[#312E81]'
                    }`}
                  >
                    {showAnswer ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        إخفاء الجواب
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        عرض الجواب
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleYear(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      showYear
                        ? 'bg-[#0F172A] dark:bg-[#E0E7FF] text-white dark:text-[#1E1B4B]'
                        : 'border border-[#CBD5E1] dark:border-[#334155] text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    {showYear ? 'إخفاء السنة الوزارية' : 'عرض السنة الوزارية'}
                  </button>
                </div>

                {showYear && (
                  <div className="rounded-xl bg-[#F5F7FF] dark:bg-[#0B0E23] border border-[#C7D2FE] dark:border-[#312E81] px-4 py-3 text-xs sm:text-sm text-[#312E81] dark:text-[#C7D2FE] font-medium">
                    السنوات والأدوار الوزارية: <span className="font-mono-nums">{item.years}</span>
                  </div>
                )}

                {showAnswer && (
                  <div className="rounded-xl bg-[#F0FDF4] dark:bg-[#052E16]/40 border border-[#BBF7D0] dark:border-[#14532D] p-4 sm:p-5 space-y-3">
                    <p className="text-xs font-semibold text-[#166534] dark:text-[#86EFAC]">
                      الجواب النموذجي
                    </p>
                    <p className="text-sm text-[#1E293B] dark:text-slate-100 leading-relaxed whitespace-pre-line">
                      {item.answer}
                    </p>
                    {item.table && (
                      <div className="overflow-x-auto rounded-lg border border-[#BBF7D0] dark:border-[#14532D] bg-white dark:bg-[#0B0E23]">
                        <table className="w-full text-right text-xs sm:text-sm">
                          <thead className="bg-[#DCFCE7] dark:bg-[#14532D]/60 text-[#14532D] dark:text-[#BBF7D0]">
                            <tr>
                              {item.table.headers.map((h, hIdx) => (
                                <th key={hIdx} className="px-4 py-2.5 font-semibold">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#DCFCE7] dark:divide-[#14532D]">
                            {item.table.rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className="px-4 py-3 text-[#1E293B] dark:text-slate-200 align-top leading-relaxed"
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
