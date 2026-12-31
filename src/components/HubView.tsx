import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  Database,
  FileScan,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Layers,
  ListFilter,
  Lock,
  MessageSquare,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { BIO_DIAGRAMS } from '../data/diagramsData';
import {
  MINISTERIAL_QUESTIONS,
  MINISTERIAL_SECTIONS,
  MINISTERIAL_TYPES,
} from '../data/ministerialBio';
import type { AppTab, ViewerMode } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface HubViewProps {
  examsCount: number;
  paperExamsCount: number;
  lecturesCount: number;
  attemptsCount: number;
  isSignedIn: boolean;
  isAdmin: boolean;
  viewerMode?: ViewerMode | null;
  userLabel?: string;
  activeCode?: string;
  onNavigate: (tab: AppTab) => void;
}

interface SquareTile {
  id: AppTab;
  title: string;
  subtitle: string;
  countLabel: string;
  icon: typeof FileText;
}

export function HubView({
  examsCount,
  paperExamsCount,
  lecturesCount,
  attemptsCount,
  isSignedIn,
  isAdmin,
  viewerMode = null,
  userLabel,
  activeCode,
  onNavigate,
}: HubViewProps) {
  const isGuardianMode = !isAdmin && isSignedIn && viewerMode === 'guardian';
  const squareTabs: SquareTile[] = [
    ...(isAdmin
      ? [
          {
            id: 'codes' as AppTab,
            title: 'منشئ الكودات',
            subtitle: 'توليد وإدارة كودات دخول الطلاب ومشاركتها عبر واتساب',
            countLabel: 'للأستاذ',
            icon: KeyRound,
          },
        ]
      : []),
    {
      id: 'ministerial',
      title: 'الوزاريات',
      subtitle: 'الأسئلة الوزارية مع إخفاء الجواب والسنة',
      countLabel: `${MINISTERIAL_QUESTIONS.length} سؤال`,
      icon: FileText,
    },
    {
      id: 'topics',
      title: 'تحديد الموضوع',
      subtitle: 'تصفية الأسئلة حسب مواضيع الفصول الأول إلى الخامس',
      countLabel: `${MINISTERIAL_SECTIONS.length} موضوع`,
      icon: Layers,
    },
    {
      id: 'types',
      title: 'نوع السؤال',
      subtitle: 'تعريف، علل، فراغات، مقارنة، رسم والمزيد',
      countLabel: `${MINISTERIAL_TYPES.length} نوع`,
      icon: ListFilter,
    },
    {
      id: 'exams',
      title: 'الاختبارات',
      subtitle: 'اختبارات دورية ومؤقتة في الأحياء',
      countLabel: `${examsCount} اختبار`,
      icon: ClipboardCheck,
    },
    {
      id: 'paperExams',
      title: 'الامتحانات الورقية',
      subtitle: 'تصحيح فوري بالذكاء الاصطناعي بدون حفظ الصور',
      countLabel: `${paperExamsCount} امتحان`,
      icon: FileScan,
    },
    {
      id: 'level',
      title: 'مستوى الطالب',
      subtitle: 'متابعة درجاتك ونسبة إنجازك الحقيقية',
      countLabel: `${attemptsCount} محاولة`,
      icon: TrendingUp,
    },
    {
      id: 'lectures',
      title: 'المحاضرات',
      subtitle: 'المحاضرات المضافة من الأستاذ علي غالب',
      countLabel: `${lecturesCount} محاضرة`,
      icon: BookOpen,
    },
    {
      id: 'diagrams',
      title: 'الرسومات',
      subtitle: 'رسومات الكتاب الوزاري المطلوبة للحفظ مع عناوينها',
      countLabel: `${BIO_DIAGRAMS.length} رسم`,
      icon: ImageIcon,
    },
    {
      id: 'chat',
      title: 'دردشة المدرس',
      subtitle: 'تواصل مباشر وخاص مع الأستاذ',
      countLabel: 'مباشر',
      icon: MessageSquare,
    },
  ];

  const visibleTiles = isGuardianMode
    ? squareTabs.filter((tile) => tile.id === 'level' || tile.id === 'chat')
    : squareTabs;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-[#1E1B4B] dark:text-white">
          {isGuardianMode ? 'بوابة ولي الأمر' : 'أقسام المنصة'}
        </h1>
        <p className="text-sm text-[#475569] dark:text-slate-300">
          {isGuardianMode
            ? 'متابعة مستوى الطالب والتواصل المباشر مع الأستاذ علي غالب.'
            : 'جميع التبويبات في مكان واحد — الأحياء للصف السادس العلمي.'}
        </p>
      </div>

      {/* Prominent Dedicated Login Tab (Full Width & Tall) */}
      <div className="rounded-3xl bg-white dark:bg-[#131736] border-2 border-[#6366F1]/70 dark:border-[#6366F1] p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="flex items-start sm:items-center gap-4 min-w-0 text-right cursor-pointer group"
        >
          <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-[#EEF2FF] dark:bg-[#1E1B4B] border border-[#C7D2FE] dark:border-[#4338CA] flex items-center justify-center shrink-0 text-[#4338CA] dark:text-[#A5B4FC] group-hover:scale-105 transition-transform">
            {isAdmin ? (
              <ShieldCheck className="h-8 w-8 sm:h-10 sm:w-10" />
            ) : (
              <KeyRound className="h-8 w-8 sm:h-10 sm:w-10" />
            )}
          </div>
          <div className="min-w-0 space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B] dark:text-white group-hover:text-[#4338CA] dark:group-hover:text-[#A5B4FC] transition-colors">
              {isAdmin
                ? 'حساب الأستاذ مفعّل'
                : isSignedIn
                  ? `أهلاً بك يا ${userLabel || 'طالب'}`
                  : 'تسجيل الدخول بالكود'}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 leading-relaxed max-w-2xl">
              {isAdmin
                ? 'يمكنك إنشاء كودات دخول الطلاب وإدارتها ومتابعة قاعدة البيانات والاختبارات مباشرة.'
                : isSignedIn
                  ? activeCode
                    ? `دخولك مفعّل بالكود (${activeCode}) — اضغط هنا لإدارة حسابك أو ربطه بحساب Google.`
                    : 'دخولك مفعّل عبر حساب Google — اضغط هنا لإدارة حسابك أو إدخال كود طالب.'
                  : 'بوابة تسجيل الدخول الخاصة بالطلاب باستخدام الكود الصادر من الأستاذ علي غالب، ودخول الأستاذ لإدارة الكودات والمحتوى.'}
            </p>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('codes')}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#4338CA] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#3730A3] transition-colors whitespace-nowrap cursor-pointer"
            >
              <KeyRound className="h-4 w-4" />
              <span>منشئ الكودات</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1E1B4B] dark:bg-[#E0E7FF] px-6 py-3.5 text-sm font-bold text-white dark:text-[#1E1B4B] hover:bg-[#312E81] dark:hover:bg-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>{isSignedIn ? 'إدارة تسجيل الدخول' : 'الدخول الآن'}</span>
            <ArrowLeft className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Install App Icon Banner (auto-hides when installed) */}
      <PWAInstallButton variant="card" />

      {/* Rectangular Database Tab (Full Width - hidden for guardians) */}
      {!isGuardianMode && (
        <button
          type="button"
          onClick={() => onNavigate('database')}
          className="starry-indigo-bar group w-full text-right rounded-2xl border border-[#A5B4FC] dark:border-[#4F46E5] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition-colors hover:border-[#6366F1] dark:hover:border-[#818CF8] cursor-pointer"
        >
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="h-14 w-14 rounded-2xl bg-white/90 dark:bg-[#0B0E23]/80 border border-[#C7D2FE] dark:border-[#4338CA] flex items-center justify-center shrink-0 text-[#4338CA] dark:text-[#A5B4FC]">
              <Database className="h-7 w-7" />
            </div>
            <div className="min-w-0 space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1E1B4B] dark:text-white">
                قاعدة البيانات
              </h2>
              <p className="text-xs sm:text-sm text-[#312E81]/85 dark:text-[#E0E7FF]/85 leading-relaxed">
                جدول شامل لكل الأسئلة الوزارية ({MINISTERIAL_QUESTIONS.length})، المواضيع ({MINISTERIAL_SECTIONS.length})، الأنواع ({MINISTERIAL_TYPES.length})، والمحاضرات المضافة ({lecturesCount}).
              </p>
            </div>
          </div>

          <div className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#312E81] dark:bg-[#E0E7FF] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white dark:text-[#1E1B4B] group-hover:bg-[#1E1B4B] dark:group-hover:bg-white transition-colors whitespace-nowrap shrink-0">
            {!isSignedIn && <Lock className="h-4 w-4" />}
            <span>{isSignedIn ? 'فتح قاعدة البيانات' : 'مقفل — أدخل الكود'}</span>
            <ArrowLeft className="h-4 w-4" />
          </div>
        </button>
      )}

      {/* Square Section Tabs Grid */}
      <div
        className={
          isGuardianMode
            ? 'grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-3xl'
            : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4'
        }
      >
        {visibleTiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onNavigate(tile.id)}
              className={`group relative aspect-square rounded-2xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] hover:border-[#6366F1] dark:hover:border-[#818CF8] p-4 sm:p-5 flex flex-col justify-between text-right transition-colors cursor-pointer ${
                !isSignedIn ? 'opacity-90' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#4338CA] dark:text-[#A5B4FC] flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                {isSignedIn ? (
                  <span className="font-mono-nums text-[11px] sm:text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
                    {tile.countLabel}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#EEF2FF] dark:bg-[#1E1B4B] px-2 py-1 text-[10px] font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                    <Lock className="h-3 w-3" />
                    مقفل
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#1E1B4B] dark:text-white group-hover:text-[#4338CA] dark:group-hover:text-[#A5B4FC] transition-colors">
                  {tile.title}
                </h3>
                <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-slate-400 leading-relaxed line-clamp-2">
                  {isSignedIn ? tile.subtitle : 'أدخل كود الدخول لفتح هذا القسم.'}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
