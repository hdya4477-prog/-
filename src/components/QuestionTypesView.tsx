import { useMemo } from 'react';
import { ArrowLeft, ListFilter } from 'lucide-react';
import {
  MINISTERIAL_QUESTIONS,
  MINISTERIAL_TYPES,
} from '../data/ministerialBio';
import type { MinisterialQuestionType } from '../types';

interface QuestionTypesViewProps {
  selectedType: 'all' | MinisterialQuestionType;
  onChooseType: (type: 'all' | MinisterialQuestionType) => void;
}

export function QuestionTypesView({
  selectedType,
  onChooseType,
}: QuestionTypesViewProps) {
  const typeRows = useMemo(() => {
    return MINISTERIAL_TYPES.map((type) => {
      const count = MINISTERIAL_QUESTIONS.filter((q) => q.type === type).length;
      return { type, count };
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#1E1B4B] dark:text-white">
            نوع السؤال الوزاري
          </h1>
          <p className="text-sm text-[#475569] dark:text-slate-300 mt-1">
            اختر نوع السؤال من الأقسام الـ 11 التالية لعرض أسئلته الوزارية مباشرة.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChooseType('all')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedType === 'all'
              ? 'bg-[#4338CA] text-white'
              : 'border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#131736] text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B]'
          }`}
        >
          <ListFilter className="h-3.5 w-3.5" />
          عرض جميع الأنواع ({MINISTERIAL_QUESTIONS.length})
        </button>
      </div>

      {/* Crisp Radio Selection List (all 11 types matching the attached screenshot) */}
      <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl overflow-hidden divide-y divide-[#E0E7FF] dark:divide-[#272B57] max-w-3xl">
        {typeRows.map(({ type, count }) => {
          const active = selectedType === type;
          return (
            <button
              key={type}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChooseType(type)}
              className={`w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 text-right transition-colors cursor-pointer ${
                active
                  ? 'bg-[#EEF2FF] dark:bg-[#1E1B4B]'
                  : 'hover:bg-[#F8FAFF] dark:hover:bg-[#191E45]'
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <span className="font-display text-lg sm:text-xl font-semibold text-[#1E1B4B] dark:text-white">
                  {type}
                </span>
                <span className="font-mono-nums text-xs text-[#64748B] dark:text-slate-400">
                  ({count} سؤال)
                </span>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
                  فتح
                  <ArrowLeft className="h-3.5 w-3.5" />
                </span>
                <span
                  aria-hidden="true"
                  className={`h-6 w-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                    active
                      ? 'border-[#4338CA] dark:border-[#A5B4FC]'
                      : 'border-[#94A3B8] dark:border-[#6366F1]/70'
                  }`}
                >
                  {active && (
                    <span className="h-3 w-3 rounded-full bg-[#4338CA] dark:bg-[#A5B4FC]" />
                  )}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
