import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { UserCheck, X } from 'lucide-react';
import { normalizePhoneE164 } from '../firebase';
import { clampText, FIELD_LIMITS } from '../types';

export interface StudentRegistrationData {
  fullName: string;
  phoneNumber: string;
  guardianName: string;
  guardianPhone: string;
  phoneVerified: boolean;
}

interface StudentRegistrationModalProps {
  open: boolean;
  existingUser: User | null;
  initialValues?: Partial<StudentRegistrationData>;
  onClose: () => void;
  onComplete: (user: User, data: StudentRegistrationData) => Promise<void>;
  onDirectGoogleSignIn: () => Promise<void>;
  onAcquireGoogleUser: () => Promise<User>;
}

/**
 * Student profile editor (no SMS OTP — students sign in with Teacher Access Codes or Google).
 */
export function StudentRegistrationModal({
  open,
  existingUser,
  initialValues,
  onClose,
  onComplete,
  onDirectGoogleSignIn,
  onAcquireGoogleUser,
}: StudentRegistrationModalProps) {
  const [fullName, setFullName] = useState(initialValues?.fullName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(initialValues?.phoneNumber ?? '');
  const [guardianName, setGuardianName] = useState(initialValues?.guardianName ?? '');
  const [guardianPhone, setGuardianPhone] = useState(initialValues?.guardianPhone ?? '');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) {
      setFullName(initialValues?.fullName ?? existingUser?.displayName ?? '');
      setPhoneNumber(initialValues?.phoneNumber ?? '');
      setGuardianName(initialValues?.guardianName ?? '');
      setGuardianPhone(initialValues?.guardianPhone ?? '');
      setErrorMsg('');
    }
  }, [
    open,
    initialValues?.fullName,
    initialValues?.phoneNumber,
    initialValues?.guardianName,
    initialValues?.guardianPhone,
    existingUser?.displayName,
  ]);

  if (!open) return null;

  const validateAndNormalize = () => {
    setErrorMsg('');
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length < 3) {
      setErrorMsg('يرجى كتابة الاسم الثلاثي أو الرباعي للطالب.');
      return null;
    }
    const studentE164 = normalizePhoneE164(phoneNumber);
    if (!studentE164) {
      setErrorMsg('يرجى إدخال رقم هاتف طالب صحيح (مثال: 07701234567 أو +9647701234567).');
      return null;
    }
    if (guardianName.trim().length < 3) {
      setErrorMsg('يرجى إدخال اسم ولي الأمر.');
      return null;
    }
    const guardianE164 = normalizePhoneE164(guardianPhone);
    if (!guardianE164) {
      setErrorMsg('يرجى إدخال رقم هاتف ولي أمر صحيح.');
      return null;
    }
    return { studentE164, guardianE164 };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const phones = validateAndNormalize();
    if (!phones) return;

    setBusy(true);
    try {
      const targetUser = existingUser ?? (await onAcquireGoogleUser());
      await onComplete(targetUser, {
        fullName: clampText(fullName, FIELD_LIMITS.FULL_NAME_MAX),
        phoneNumber: clampText(phones.studentE164, FIELD_LIMITS.PHONE_MAX),
        guardianName: clampText(guardianName, FIELD_LIMITS.GUARDIAN_NAME_MAX),
        guardianPhone: clampText(phones.guardianE164, FIELD_LIMITS.PHONE_MAX),
        phoneVerified: Boolean(initialValues?.phoneVerified),
      });
      onClose();
    } catch {
      setErrorMsg('تعذر حفظ بيانات الطالب. حاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="بيانات الطالب"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#312E81] p-6 sm:p-7 space-y-5 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1E1B4B] dark:text-white">
              {existingUser ? 'بيانات الطالب وولي الأمر' : 'حفظ بيانات الطالب'}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              املأ الاسم ورقم الهاتف وبيانات ولي الأمر لمتابعة مستواك الدراسي مع الأستاذ علي غالب.
            </p>
          </div>
          <button
            type="button"
            aria-label="إغلاق"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E1B4B] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#450A0A]/50 border border-[#FECACA] dark:border-[#991B1B] px-4 py-3 text-xs text-[#991B1B] dark:text-[#FCA5A5] leading-relaxed">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="reg-fullname"
              className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
            >
              الاسم الرباعي للطالب *
            </label>
            <input
              id="reg-fullname"
              type="text"
              maxLength={FIELD_LIMITS.FULL_NAME_MAX}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="مثال: علي محمد حسن كريم"
              className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/35"
            />
          </div>

          <div>
            <label
              htmlFor="reg-phone"
              className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
            >
              رقم تلفون الطالب *
            </label>
            <input
              id="reg-phone"
              type="tel"
              dir="ltr"
              maxLength={FIELD_LIMITS.PHONE_MAX}
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="0770 123 4567"
              className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm font-mono-nums text-[#1E1B4B] dark:text-white text-right focus:outline-none focus:ring-2 focus:ring-[#6366F1]/35"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="reg-guardian-name"
                className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
              >
                اسم ولي الأمر *
              </label>
              <input
                id="reg-guardian-name"
                type="text"
                maxLength={FIELD_LIMITS.GUARDIAN_NAME_MAX}
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder="الاسم الثلاثي أو الكامل"
                className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/35"
              />
            </div>

            <div>
              <label
                htmlFor="reg-guardian-phone"
                className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
              >
                رقم ولي الأمر *
              </label>
              <input
                id="reg-guardian-phone"
                type="tel"
                dir="ltr"
                maxLength={FIELD_LIMITS.PHONE_MAX}
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="0780 123 4567"
                className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm font-mono-nums text-[#1E1B4B] dark:text-white text-right focus:outline-none focus:ring-2 focus:ring-[#6366F1]/35"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4338CA] py-3 text-sm font-semibold text-white hover:bg-[#3730A3] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <UserCheck className="h-4 w-4" />
            {busy
              ? 'جاري الحفظ...'
              : existingUser
                ? 'حفظ بيانات الطالب'
                : 'حفظ البيانات وربط حساب Google'}
          </button>

          {!existingUser && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                onClose();
                void onDirectGoogleSignIn();
              }}
              className="w-full text-center text-[11px] text-[#64748B] dark:text-slate-400 hover:underline cursor-pointer"
            >
              لدي حساب Google مسجّل — الدخول مباشرة
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
