import { createPortal } from 'react-dom';
import { GraduationCap, MessageSquare, TrendingUp, Users } from 'lucide-react';
import type { ViewerMode } from '../types';

interface RoleSelectModalProps {
  open: boolean;
  studentName: string;
  onSelect: (mode: ViewerMode) => void;
}

export function RoleSelectModal({
  open,
  studentName,
  onSelect,
}: RoleSelectModalProps) {
  if (!open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="اختيار صفة الدخول"
      className="fixed inset-0 z-[105] bg-[#0B0E23]/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#131736] border-2 border-[#C7D2FE] dark:border-[#3730A3] p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <p className="text-xs font-bold text-[#4338CA] dark:text-[#A5B4FC]">
            أهلاً بك يا {studentName || 'طالب'}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B] dark:text-white">
            هل أنت طالب أم ولي أمر؟
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
            اختر صفتك ليتم عرض الأقسام المناسبة لك مباشرة.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onSelect('student')}
            className="group text-right rounded-2xl border-2 border-[#C7D2FE] dark:border-[#3730A3] bg-[#F8FAFF] dark:bg-[#0B0E23] hover:border-[#4338CA] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] p-5 space-y-3 transition-all cursor-pointer"
          >
            <div className="h-12 w-12 rounded-2xl bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#4338CA] dark:text-[#A5B4FC] flex items-center justify-center group-hover:scale-105 transition-transform">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
                أنا طالب
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                الدخول الكامل إلى الوزاريات، الرسومات، المحاضرات، الاختبارات، المستوى والدردشة.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelect('guardian')}
            className="group text-right rounded-2xl border-2 border-[#C7D2FE] dark:border-[#3730A3] bg-[#F8FAFF] dark:bg-[#0B0E23] hover:border-[#4338CA] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] p-5 space-y-3 transition-all cursor-pointer"
          >
            <div className="h-12 w-12 rounded-2xl bg-[#FEF3C7] dark:bg-[#78350F]/60 text-[#B45309] dark:text-[#FCD34D] flex items-center justify-center group-hover:scale-105 transition-transform">
              <Users className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
                أنا ولي أمر
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                عرض قسمي متابعة مستوى الطالب ودردشة المدرس فقط.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-1 text-[10px] font-bold text-[#4338CA] dark:text-[#A5B4FC]">
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#EEF2FF] dark:bg-[#1E1B4B] px-2 py-1">
                <TrendingUp className="h-3 w-3" />
                مستوى الطالب
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#EEF2FF] dark:bg-[#1E1B4B] px-2 py-1">
                <MessageSquare className="h-3 w-3" />
                دردشة المدرس
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
