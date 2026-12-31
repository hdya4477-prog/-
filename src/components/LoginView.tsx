import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  increment,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  GraduationCap,
  KeyRound,
  LogOut,
  ShieldAlert,
  UserCheck,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { db } from '../firebase';
import {
  clampText,
  FIELD_LIMITS,
  type AppTab,
  type StudentCodeSession,
  type UserProfileRecord,
  type ViewerMode,
} from '../types';
import {
  getOrCreateDeviceId,
  isValidAccessCodeFormat,
  normalizeAccessCode,
} from '../utils/accessCodes';

interface LoginViewProps {
  user: User | null;
  profile: UserProfileRecord | null;
  codeSession: StudentCodeSession | null;
  isAdmin: boolean;
  signingIn: boolean;
  savedViewerMode?: ViewerMode | null;
  sessionEvictedMessage?: string | null;
  onDismissEvictedMessage?: () => void;
  onGoogleSignIn: () => Promise<void>;
  onCodeSessionSuccess: (session: StudentCodeSession) => void;
  onClearCodeSession: () => void;
  onSignOut: () => Promise<void>;
  onOpenProfileModal: () => void;
  onNavigate: (tab: AppTab) => void;
}

export function LoginView({
  user,
  profile,
  codeSession,
  isAdmin,
  signingIn,
  savedViewerMode = null,
  sessionEvictedMessage = null,
  onDismissEvictedMessage,
  onGoogleSignIn,
  onCodeSessionSuccess,
  onClearCodeSession,
  onSignOut,
  onOpenProfileModal,
  onNavigate,
}: LoginViewProps) {
  const [codeInput, setCodeInput] = useState('');
  const [studentNameInput, setStudentNameInput] = useState(
    codeSession?.studentName ?? profile?.fullName ?? '',
  );
  const [selectedRole, setSelectedRole] = useState<ViewerMode | null>(
    savedViewerMode ?? codeSession?.viewerMode ?? profile?.viewerMode ?? null,
  );
  const lockedRole = savedViewerMode ?? profile?.viewerMode ?? null;
  const effectiveRole: ViewerMode | null = lockedRole ?? selectedRole;
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!effectiveRole) {
      setErrorMsg('يرجى تحديد هل أنت طالب أم ولي أمر أولاً.');
      return;
    }

    const normalizedCode = normalizeAccessCode(codeInput);
    if (!isValidAccessCodeFormat(normalizedCode)) {
      setErrorMsg('صيغة الكود غير صحيحة. يجب أن تكون مثل: AG-4K9M-2P7X');
      return;
    }

    const cleanName = clampText(studentNameInput, FIELD_LIMITS.FULL_NAME_MAX);
    if (cleanName.length < 2) {
      setErrorMsg('يرجى إدخال اسمك الكامل قبل الدخول بالكود.');
      return;
    }

    setBusy(true);
    try {
      const codeRef = doc(db, 'accessCodes', normalizedCode);
      const snap = await getDoc(codeRef);

      if (!snap.exists()) {
        setErrorMsg('هذا الكود غير موجود. تأكد من كتابة الكود كما وصلك من الأستاذ.');
        return;
      }

      const data = snap.data();
      const status = String(data.status ?? 'active');
      const maxUses = Number(data.maxUses ?? 0);
      const isUnlimited = maxUses === 0;
      const usedCount = Number(data.usedCount ?? 0);
      const activatedByDevice = String(data.activatedByDevice ?? '');
      const label = String(data.label ?? '');
      const expiresAtVal = data.expiresAt;
      const expiresMs =
        expiresAtVal instanceof Timestamp ? expiresAtVal.toMillis() : null;
      const deviceId = getOrCreateDeviceId();

      if (status === 'revoked') {
        setErrorMsg('هذا الكود محظور حالياً من قبل الأستاذ. يرجى التواصل مع الأستاذ علي غالب لإعادة فتحه.');
        return;
      }

      if (expiresMs !== null && Date.now() > expiresMs) {
        setErrorMsg('انتهت صلاحية هذا الكود. يرجى طلب كود جديد من الأستاذ.');
        return;
      }

      // Allow returning student on the exact same device OR same linked Google account
      const boundUid = String(data.boundUid ?? '');
      const isSameDevice = activatedByDevice === deviceId && usedCount >= 1;
      const isSameGoogleUser = Boolean(user && !isAdmin && boundUid === user.uid);

      if (isSameDevice || isSameGoogleUser) {
        if (user && !isAdmin) {
          if (boundUid === '') {
            await updateDoc(codeRef, {
              boundUid: user.uid,
              updatedAt: serverTimestamp(),
            });
          }
          await updateDoc(doc(db, 'users', user.uid), {
            activeCode: normalizedCode,
            updatedAt: serverTimestamp(),
          });
        }

        const session: StudentCodeSession = {
          code: normalizedCode,
          studentName: cleanName || String(data.activatedStudentName ?? label ?? 'طالب'),
          label,
          deviceId,
          redeemedAtIso: new Date().toISOString(),
          viewerMode: effectiveRole,
        };
        onCodeSessionSuccess(session);
        setSuccessMsg('أهلاً بعودتك! تم تفعيل دخولك بالكود بنجاح.');
        setCodeInput('');
        return;
      }

      if (!isUnlimited && (status === 'used' || usedCount >= maxUses)) {
        setErrorMsg(
          'هذا الكود مستخدم مسبقاً على جهاز آخر. اطلب كوداً جديداً من الأستاذ أو اطلب إعادة تصفيره.',
        );
        return;
      }

      const nextUsedCount = usedCount + 1;
      const nextStatus: 'active' | 'used' =
        !isUnlimited && nextUsedCount >= maxUses ? 'used' : 'active';
      const nextBoundUid =
        user && !isAdmin
          ? user.uid
          : boundUid;

      await updateDoc(codeRef, {
        usedCount: isUnlimited ? increment(1) : nextUsedCount,
        status: nextStatus,
        activatedByDevice: deviceId,
        activatedStudentName: cleanName,
        boundUid: nextBoundUid,
        lastUsedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (user && !isAdmin) {
        const userPatch: Record<string, unknown> = {
          activeCode: normalizedCode,
          updatedAt: serverTimestamp(),
        };
        if (!profile?.viewerMode) {
          userPatch.viewerMode = effectiveRole;
        }
        await updateDoc(doc(db, 'users', user.uid), userPatch);
      }

      const session: StudentCodeSession = {
        code: normalizedCode,
        studentName: cleanName,
        label,
        deviceId,
        redeemedAtIso: new Date().toISOString(),
        viewerMode: effectiveRole,
      };
      onCodeSessionSuccess(session);
      setSuccessMsg(
        effectiveRole === 'guardian'
          ? 'تم تسجيل دخولك بصفة ولي أمر بنجاح! يمكنك الآن متابعة مستوى الطالب والتواصل مع الأستاذ.'
          : 'تم تفعيل الكود وتسجيل دخولك بنجاح! يمكنك الآن تصفح جميع الأقسام.',
      );
      setCodeInput('');
    } catch (err) {
      console.error('Access code login failed:', err);
      setErrorMsg('تعذر التحقق من الكود حالياً. تأكد من اتصالك بالإنترنت وحاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  };

  const hasActiveStudentSession = Boolean(codeSession);
  const googleWithoutCode = Boolean(user && !isAdmin && !codeSession);

  return (
    <div className="space-y-6">
      {/* Big Hero Header */}
      <div className="starry-indigo-bar rounded-3xl border border-[#A5B4FC] dark:border-[#4F46E5] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4">
          <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-white/90 dark:bg-[#0B0E23]/80 border border-[#C7D2FE] dark:border-[#4338CA] flex items-center justify-center shrink-0 text-[#4338CA] dark:text-[#A5B4FC]">
            <KeyRound className="h-7 w-7 sm:h-8 sm:w-8" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B] dark:text-white">
              بوابة تسجيل الدخول
            </h1>
            <p className="text-sm text-[#312E81]/85 dark:text-[#E0E7FF]/85 leading-relaxed">
              دخول الطلاب بالكود الخاص الصادر من الأستاذ علي غالب، ودخول الأستاذ لإدارة الكودات والمحتوى.
            </p>
          </div>
        </div>

        {(user || codeSession) && (
          <button
            type="button"
            onClick={() => onNavigate('hub')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#312E81] dark:bg-[#E0E7FF] px-5 py-3 text-xs sm:text-sm font-semibold text-white dark:text-[#1E1B4B] hover:bg-[#1E1B4B] dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>العودة إلى الأقسام</span>
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Single-device session evicted alert */}
      {sessionEvictedMessage && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FEF2F2] dark:bg-[#450A0A]/55 border border-[#FCA5A5] dark:border-[#991B1B] p-5 sm:p-6 flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-[#FEE2E2] dark:bg-[#7F1D1D] text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-center shrink-0">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#991B1B] dark:text-[#FEE2E2]">
                تم إغلاق الجلسة من هذا الجهاز
              </h2>
              <p className="text-xs sm:text-sm text-[#B91C1C] dark:text-[#FECACA] leading-relaxed">
                {sessionEvictedMessage}
              </p>
            </div>
          </div>
          {onDismissEvictedMessage && (
            <button
              type="button"
              aria-label="إغلاق التنبيه"
              onClick={onDismissEvictedMessage}
              className="p-1.5 rounded-lg text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#7F1D1D]/50 shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Google signed in without access code notice */}
      {googleWithoutCode && (
        <div
          role="status"
          className="rounded-2xl bg-[#FFFBEB] dark:bg-[#451A03]/45 border border-[#FCD34D] dark:border-[#B45309] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-[#FEF3C7] dark:bg-[#78350F] text-[#B45309] dark:text-[#FCD34D] flex items-center justify-center shrink-0">
              <KeyRound className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#92400E] dark:text-[#FEF3C7]">
                حساب Google مرتبط — أدخل كود الدخول لفتح الأقسام
              </h2>
              <p className="text-xs sm:text-sm text-[#B45309] dark:text-[#FDE68A] leading-relaxed">
                مسجّل بحساب ({user?.email ?? ''}). تبقى جميع أقسام المنصة مقفلة حتى تُدخل كود الدخول الصادر من الأستاذ علي غالب في الحقل أدناه.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#FCD34D] dark:border-[#B45309] bg-white dark:bg-[#0B0E23] px-4 py-2.5 text-xs font-semibold text-[#92400E] dark:text-[#FDE68A] hover:bg-[#FEF3C7] transition-colors shrink-0 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            تسجيل الخروج
          </button>
        </div>
      )}

      {/* Active Session Banner */}
      {(isAdmin || hasActiveStudentSession) && (
        <div className="rounded-2xl bg-[#F0FDF4] dark:bg-[#052E16]/40 border border-[#86EFAC] dark:border-[#15803D] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-[#DCFCE7] dark:bg-[#14532D] text-[#15803D] dark:text-[#86EFAC] flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#14532D] dark:text-[#DCFCE7]">
                {isAdmin
                  ? 'مرحباً أستاذ علي غالب — حساب المدرس مفعّل'
                  : `أهلاً بك يا ${codeSession?.studentName || profile?.fullName || profile?.displayName || user?.displayName || 'طالب'}`}
              </h2>
              <p className="text-xs sm:text-sm text-[#166534] dark:text-[#BBF7D0]">
                {isAdmin
                  ? `الحساب المعتمد: ${user?.email ?? ''}`
                  : codeSession
                    ? `${codeSession.viewerMode === 'guardian' ? 'الصفة: ولي أمر · ' : 'الصفة: طالب · '}الكود: ${codeSession.code}${user ? ' · ومرتبط بحساب Google للمزامنة' : ''}`
                    : `مسجّل الدخول بحساب Google: ${user?.email ?? ''}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('codes')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4338CA] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#3730A3] transition-colors cursor-pointer"
                >
                  <KeyRound className="h-4 w-4" />
                  منشئ الكودات
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('database')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#0B0E23] border border-[#86EFAC] dark:border-[#15803D] px-4 py-2.5 text-xs font-semibold text-[#14532D] dark:text-[#DCFCE7] hover:bg-[#DCFCE7] dark:hover:bg-[#14532D]/50 transition-colors cursor-pointer"
                >
                  <Database className="h-4 w-4" />
                  قاعدة البيانات
                </button>
              </>
            )}

            {user && !isAdmin && (
              <button
                type="button"
                onClick={onOpenProfileModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#0B0E23] border border-[#86EFAC] dark:border-[#15803D] px-4 py-2.5 text-xs font-semibold text-[#14532D] dark:text-[#DCFCE7] hover:bg-[#DCFCE7] dark:hover:bg-[#14532D]/50 transition-colors cursor-pointer"
              >
                <UserCheck className="h-4 w-4" />
                بيانات الطالب وولي الأمر
              </button>
            )}

            {codeSession && !user && (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void onGoogleSignIn()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#312E81] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E1B4B] transition-colors cursor-pointer"
              >
                <UserCircle2 className="h-4 w-4" />
                ربط بحساب Google للمزامنة
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (user) {
                  void onSignOut();
                } else {
                  onClearCodeSession();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#FCA5A5] dark:border-[#991B1B] bg-white dark:bg-[#450A0A]/40 px-4 py-2.5 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              تسجيل الخروج
            </button>
          </div>
        </div>
      )}

      {/* Main Centered Student Login Card */}
      <div className="max-w-2xl mx-auto">
        <section className="rounded-3xl bg-white dark:bg-[#131736] border-2 border-[#C7D2FE] dark:border-[#3730A3] p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#4338CA] dark:text-[#A5B4FC] flex items-center justify-center shrink-0">
              <KeyRound className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1E1B4B] dark:text-white">
                تسجيل دخول الطالب بالكود
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
                أدخل كود الدخول الذي استلمته من الأستاذ علي غالب مع اسمك الكامل للدخول فوراً.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-[#FEF2F2] dark:bg-[#450A0A]/50 border border-[#FECACA] dark:border-[#991B1B] px-4 py-3 text-xs sm:text-sm text-[#991B1B] dark:text-[#FCA5A5] leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="rounded-xl bg-[#F0FDF4] dark:bg-[#052E16]/50 border border-[#BBF7D0] dark:border-[#15803D] px-4 py-3 text-xs sm:text-sm text-[#166534] dark:text-[#86EFAC] leading-relaxed"
            >
              {successMsg}
            </div>
          )}

          <form onSubmit={handleCodeSubmit} className="space-y-5">
            {lockedRole ? (
              <div className="rounded-xl bg-[#F8FAFF] dark:bg-[#0B0E23] border border-[#C7D2FE] dark:border-[#312E81] px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE]">
                {lockedRole === 'guardian' ? (
                  <>
                    <Users className="h-4 w-4 text-[#B45309] dark:text-[#FCD34D]" />
                    <span>نوع الدخول المحفوظ: ولي أمر (المستوى والدردشة)</span>
                  </>
                ) : (
                  <>
                    <GraduationCap className="h-4 w-4 text-[#4338CA] dark:text-[#A5B4FC]" />
                    <span>نوع الدخول المحفوظ: طالب (جميع الأقسام)</span>
                  </>
                )}
              </div>
            ) : (
              <div>
                <span className="block text-sm font-semibold text-[#1E1B4B] dark:text-slate-100 mb-2">
                  هل أنت طالب أم ولي أمر؟ * (يُسأل مرة واحدة فقط)
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole('student');
                      if (errorMsg) setErrorMsg('');
                    }}
                    className={`rounded-2xl border-2 p-3.5 text-right transition-all flex items-center gap-3 cursor-pointer ${
                      selectedRole === 'student'
                        ? 'border-[#4338CA] bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#1E1B4B] dark:text-white shadow-sm'
                        : 'border-[#E0E7FF] dark:border-[#272B57] bg-[#F8FAFF] dark:bg-[#0B0E23] text-[#475569] dark:text-slate-300 hover:border-[#A5B4FC]'
                    }`}
                  >
                    <div className="h-10 w-10 rounded-xl bg-white dark:bg-[#131736] text-[#4338CA] dark:text-[#A5B4FC] flex items-center justify-center shrink-0">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold">طالب</p>
                      <p className="text-[11px] opacity-80 truncate">جميع الأقسام</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole('guardian');
                      if (errorMsg) setErrorMsg('');
                    }}
                    className={`rounded-2xl border-2 p-3.5 text-right transition-all flex items-center gap-3 cursor-pointer ${
                      selectedRole === 'guardian'
                        ? 'border-[#B45309] bg-[#FEF3C7]/70 dark:bg-[#78350F]/40 text-[#92400E] dark:text-[#FEF3C7] shadow-sm'
                        : 'border-[#E0E7FF] dark:border-[#272B57] bg-[#F8FAFF] dark:bg-[#0B0E23] text-[#475569] dark:text-slate-300 hover:border-[#FCD34D]'
                    }`}
                  >
                    <div className="h-10 w-10 rounded-xl bg-white dark:bg-[#131736] text-[#B45309] dark:text-[#FCD34D] flex items-center justify-center shrink-0">
                      <Users className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold">ولي أمر</p>
                      <p className="text-[11px] opacity-80 truncate">المستوى والدردشة</p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="login-student-code"
                className="block text-sm font-semibold text-[#1E1B4B] dark:text-slate-100 mb-2"
              >
                كود الدخول *
              </label>
              <input
                id="login-student-code"
                type="text"
                dir="ltr"
                autoComplete="off"
                maxLength={14}
                value={codeInput}
                onChange={(e) => {
                  const upper = e.target.value.toUpperCase();
                  setCodeInput(upper);
                  if (errorMsg) setErrorMsg('');
                }}
                onBlur={() => setCodeInput((prev) => normalizeAccessCode(prev))}
                placeholder="AG-XXXX-XXXX"
                className="w-full rounded-2xl border-2 border-[#C7D2FE] dark:border-[#3730A3] bg-[#F8FAFF] dark:bg-[#0B0E23] px-4 py-4 text-center text-2xl sm:text-3xl font-mono-nums font-bold tracking-[0.2em] text-[#312E81] dark:text-[#C7D2FE] placeholder:text-[#94A3B8]/60 placeholder:font-normal focus:outline-none focus:ring-4 focus:ring-[#6366F1]/25 focus:border-[#4F46E5]"
              />
            </div>

            <div>
              <label
                htmlFor="login-student-name"
                className="block text-sm font-semibold text-[#1E1B4B] dark:text-slate-100 mb-2"
              >
                اسم الطالب الكامل *
              </label>
              <input
                id="login-student-name"
                type="text"
                maxLength={FIELD_LIMITS.FULL_NAME_MAX}
                value={studentNameInput}
                onChange={(e) => setStudentNameInput(e.target.value)}
                placeholder="مثال: علي محمد حسن كريم"
                className="w-full rounded-2xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-4 py-3.5 text-sm sm:text-base text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/35"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#4338CA] py-4 text-base font-bold text-white hover:bg-[#3730A3] disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
            >
              <KeyRound className="h-5 w-5" />
              {busy ? 'جاري التحقق من الكود...' : 'تفعيل الكود والدخول'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#E0E7FF] dark:border-[#272B57] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                لا تملك كوداً بعد؟ يمكنك الحصول عليه مباشرة من الأستاذ علي غالب عبر الواتساب أو المعهد.
              </p>
              {!user && (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void onGoogleSignIn()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C7D2FE] dark:border-[#3730A3] bg-[#F8FAFF] dark:bg-[#0B0E23] px-4 py-2 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserCircle2 className="h-4 w-4" />
                  {signingIn ? 'جاري الدخول...' : 'الدخول بحساب Google'}
                </button>
              )}
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-slate-400">
              لحماية حسابك، يعمل الإيميل على جهاز واحد فقط — عند الدخول بنفس الإيميل من جهاز آخر تُغلق الجلسة تلقائياً في الجهاز الأول.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
