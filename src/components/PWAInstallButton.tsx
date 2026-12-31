import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { useBackClose } from '../hooks/useBackClose';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  useBackClose('pwa-install-guide', showGuide, () => setShowGuide(false));

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full rounded-2xl bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#312E81] hover:border-[#6366F1] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 text-right transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="أيقونة تطبيق أستاذ علي غالب"
              className="h-12 w-12 rounded-xl shrink-0 border border-[#C7D2FE] dark:border-[#312E81]"
            />
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
                تثبيت التطبيق على جهازك
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                أضف أيقونة أستاذ علي غالب إلى الشاشة الرئيسية ويعمل كـتطبيق مستقل.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0">
            <Download className="h-4 w-4" />
            تثبيت الآن
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#A5B4FC] dark:border-[#4F46E5] bg-white/80 dark:bg-[#0B0E23]/70 px-3 py-1.5 text-xs font-semibold text-[#312E81] dark:text-[#E0E7FF] hover:bg-white dark:hover:bg-[#1E1B4B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">تثبيت التطبيق</span>
        </button>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="طريقة تثبيت التطبيق"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#312E81] p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="أيقونة التطبيق"
                  className="h-11 w-11 rounded-xl border border-[#C7D2FE] dark:border-[#312E81]"
                />
                <div>
                  <h3 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
                    تثبيت تطبيق أستاذ علي غالب
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    كأيقونة تطبيق مستقل (PWA)
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E1B4B] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-[#334155] dark:text-slate-200 leading-relaxed list-decimal list-inside">
                <li>اضغط على زر <strong>مشاركة (Share)</strong> أسفل متصفح Safari.</li>
                <li>مرّر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.</li>
                <li>اضغط <strong>إضافة</strong> لتظهر أيقونة التطبيق على جهازك.</li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-[#334155] dark:text-slate-200 leading-relaxed list-decimal list-inside">
                <li>افتح قائمة المتصفح (الثلاث نقاط <strong>⋮</strong>) في Chrome.</li>
                <li>اختر <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
                <li>ستُضاف أيقونة التطبيق وتعمل بملء الشاشة مثل أي تطبيق مثبت.</li>
              </ol>
            )}

            <div className="rounded-xl bg-[#F5F7FF] dark:bg-[#0B0E23] border border-[#E0E7FF] dark:border-[#272B57] p-3.5 text-xs text-[#475569] dark:text-slate-300 flex items-start gap-2.5 leading-relaxed">
              <Smartphone className="h-4 w-4 text-[#4338CA] dark:text-[#A5B4FC] shrink-0 mt-0.5" />
              <span>
                التثبيت المباشر يعمل فوراً كـتطبيق مستقل. وإذا أردت ملف <strong>APK</strong> قابل للإرسال، استخدم موقع <strong>PWABuilder.com</strong> مع رابط المنصة المنشور لتحزيمه كتطبيق Android رسمي.
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rounded-xl bg-[#4338CA] py-2.5 text-sm font-semibold text-white hover:bg-[#3730A3] transition-colors cursor-pointer"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
}
