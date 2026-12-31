import { useMemo } from 'react';
import { ArrowLeft, Layers } from 'lucide-react';
import {
  MINISTERIAL_QUESTIONS,
  MINISTERIAL_SECTIONS,
} from '../data/ministerialBio';

interface TopicsViewProps {
  selectedSection: string;
  onChooseSection: (section: string) => void;
}

export function TopicsView({
  selectedSection,
  onChooseSection,
}: TopicsViewProps) {
  const topicCards = useMemo(() => {
    return MINISTERIAL_SECTIONS.map((section) => {
      const items = MINISTERIAL_QUESTIONS.filter((q) => q.section === section);
      const types = Array.from(new Set(items.map((q) => q.type)));
      const pages = Array.from(new Set(items.map((q) => q.pageNumber))).sort(
        (a, b) => a - b,
      );
      const pageLabel =
        pages.length === 1
          ? `ص ${pages[0]}`
          : `ص ${pages[0]} - ص ${pages[pages.length - 1]}`;
      return {
        section,
        count: items.length,
        types,
        pageLabel,
      };
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#1E1B4B] dark:text-white">
            تحديد الموضوع
          </h1>
          <p className="text-sm text-[#475569] dark:text-slate-300 mt-1">
            اختر موضوعاً من مواضيع الفصول الأول إلى الخامس للانتقال مباشرة إلى أسئلته الوزارية.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChooseSection('all')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedSection === 'all'
              ? 'bg-[#4338CA] text-white'
              : 'border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#131736] text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B]'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          عرض جميع المواضيع ({MINISTERIAL_QUESTIONS.length})
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {topicCards.map((topic, idx) => {
          const isSelected = selectedSection === topic.section;
          return (
            <button
              key={topic.section}
              type="button"
              onClick={() => onChooseSection(topic.section)}
              className={`group text-right rounded-2xl p-5 border transition-colors flex flex-col justify-between gap-4 cursor-pointer ${
                isSelected
                  ? 'bg-[#EEF2FF] dark:bg-[#1E1B4B] border-[#6366F1] dark:border-[#818CF8]'
                  : 'bg-white dark:bg-[#131736] border-[#E0E7FF] dark:border-[#272B57] hover:border-[#818CF8] dark:hover:border-[#6366F1]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400">
                  <span className="font-mono-nums font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="font-mono-nums">{topic.pageLabel}</span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white group-hover:text-[#4338CA] dark:group-hover:text-[#A5B4FC] transition-colors">
                  {topic.section}
                </h2>
                <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                  {topic.types.slice(0, 4).join(' · ')}
                  {topic.types.length > 4 ? ` · +${topic.types.length - 4}` : ''}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#EEF2FF] dark:border-[#232752] text-xs font-semibold">
                <span className="font-mono-nums text-[#312E81] dark:text-[#C7D2FE]">
                  {topic.count} سؤال وزاري
                </span>
                <span className="inline-flex items-center gap-1 text-[#4338CA] dark:text-[#A5B4FC]">
                  فتح الأسئلة
                  <ArrowLeft className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
