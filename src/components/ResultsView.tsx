import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  type Timestamp,
} from 'firebase/firestore';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Phone,
  RefreshCw,
  Save,
  School,
  Search,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  FIELD_LIMITS,
  type BioLesson,
  type ExamAttemptRecord,
  type LessonProgressRecord,
  type UserProfileRecord,
} from '../types';

interface ResultsViewProps {
  profile: UserProfileRecord | null;
  isSignedIn: boolean;
  isAdmin: boolean;
  attempts: ExamAttemptRecord[];
  lessons: BioLesson[];
  progressMap: Record<string, LessonProgressRecord>;
  onSaveProfile: (schoolName: string, targetAverage: number) => Promise<void>;
  onRequireSignIn: () => void;
  onGoToExams?: () => void;
  isGuardianMode?: boolean;
}

interface RegisteredStudentSummary {
  uid: string;
  fullName: string;
  displayName: string;
  email: string;
  phoneNumber: string;
  guardianName: string;
  guardianPhone: string;
  phoneVerified: boolean;
  schoolName: string;
  targetAverage: number;
  createdAtIso: string;
}

function toIsoString(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (
    typeof val === 'object' &&
    val !== null &&
    'toDate' in val &&
    typeof (val as Timestamp).toDate === 'function'
  ) {
    try {
      return (val as Timestamp).toDate().toISOString();
    } catch {
      return '';
    }
  }
  return '';
}

function useAnimatedNumber(
  target: number | null,
  triggerKey: string,
  durationMs = 950,
): number | null {
  const [value, setValue] = useState<number | null>(target === null ? null : 0);

  useEffect(() => {
    if (target === null) {
      setValue(null);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setValue(target);
      return;
    }

    let frameId = 0;
    const start = performance.now();
    setValue(0);

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, triggerKey, durationMs]);

  return value;
}

function getLevelMeta(avg: number | null): {
  label: string;
  strokeStart: string;
  strokeEnd: string;
  badgeClass: string;
  haloColor: string;
} {
  if (avg === null) {
    return {
      label: 'لم يُقَيَّم بعد',
      strokeStart: '#94A3B8',
      strokeEnd: '#CBD5E1',
      badgeClass:
        'bg-slate-100 text-slate-600 dark:bg-slate-800/80 dark:text-slate-300',
      haloColor: 'rgba(148,163,184,0.22)',
    };
  }
  if (avg >= 90) {
    return {
      label: 'ممتاز',
      strokeStart: '#059669',
      strokeEnd: '#34D399',
      badgeClass:
        'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300',
      haloColor: 'rgba(16,185,129,0.28)',
    };
  }
  if (avg >= 80) {
    return {
      label: 'جيد جداً',
      strokeStart: '#4338CA',
      strokeEnd: '#818CF8',
      badgeClass:
        'bg-indigo-500/12 text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-200',
      haloColor: 'rgba(99,102,241,0.32)',
    };
  }
  if (avg >= 65) {
    return {
      label: 'جيد',
      strokeStart: '#D97706',
      strokeEnd: '#FBBF24',
      badgeClass:
        'bg-amber-500/12 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300',
      haloColor: 'rgba(245,158,11,0.26)',
    };
  }
  return {
    label: 'بحاجة لمراجعة',
    strokeStart: '#DC2626',
    strokeEnd: '#F87171',
    badgeClass:
      'bg-rose-500/12 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300',
    haloColor: 'rgba(244,63,94,0.26)',
  };
}

interface RadialGaugeProps {
  avg: number | null;
  animKey: string;
  targetAverage: number;
}

function RadialLevelGauge({ avg, animKey, targetAverage }: RadialGaugeProps) {
  const [filled, setFilled] = useState(false);
  const animatedAvg = useAnimatedNumber(avg, animKey, 1050);
  const meta = getLevelMeta(avg);
  const gradientId = `gauge-grad-${animKey.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  useEffect(() => {
    setFilled(false);
    let innerId = 0;
    const outerId = requestAnimationFrame(() => {
      innerId = requestAnimationFrame(() => setFilled(true));
    });
    return () => {
      cancelAnimationFrame(outerId);
      cancelAnimationFrame(innerId);
    };
  }, [avg, animKey]);

  const pct = avg === null ? 0 : Math.max(0, Math.min(100, avg));
  const dashOffset = filled ? 100 - pct : 100;

  return (
    <div className="relative flex flex-col items-center justify-center">
      <div className="relative w-44 h-44 flex items-center justify-center">
        {avg !== null && (
          <div
            className="splash-pulse-ring absolute inset-3 rounded-full pointer-events-none"
            style={{ backgroundColor: meta.haloColor }}
          />
        )}
        <svg
          viewBox="0 0 120 120"
          className="w-44 h-44 -rotate-90 drop-shadow-sm"
          role="img"
          aria-label={`مؤشر المستوى ${avg !== null ? `${avg}%` : 'غير مقيم'}`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={meta.strokeStart} />
              <stop offset="100%" stopColor={meta.strokeEnd} />
            </linearGradient>
          </defs>
          <circle
            cx="60"
            cy="60"
            r="49"
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            className="text-[#E0E7FF] dark:text-[#232854]"
          />
          <circle
            cx="60"
            cy="60"
            r="49"
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="10"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="100 100"
            strokeDashoffset={dashOffset}
            style={{
              transition: 'stroke-dashoffset 1.1s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono-nums text-4xl font-bold tracking-tight text-[#1E1B4B] dark:text-white leading-none">
            {animatedAvg !== null ? `${animatedAvg}%` : '—'}
          </span>
          <span
            className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
          >
            {avg !== null && avg >= 90 && <Sparkles className="h-3 w-3" />}
            {meta.label}
          </span>
        </div>
      </div>

      <p className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400 font-mono-nums">
        الهدف الدراسي: {targetAverage}%
      </p>
    </div>
  );
}

export function ResultsView({
  profile,
  isSignedIn,
  isAdmin,
  attempts,
  lessons,
  progressMap,
  onSaveProfile,
  onRequireSignIn,
  onGoToExams,
  isGuardianMode = false,
}: ResultsViewProps) {
  const [adminTab, setAdminTab] = useState<'students' | 'mine'>(
    isAdmin ? 'students' : 'mine',
  );
  const [schoolDraft, setSchoolDraft] = useState(profile?.schoolName ?? '');
  const [targetDraft, setTargetDraft] = useState(
    String(profile?.targetAverage ?? 95),
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  // Admin student-level tracking state
  const [students, setStudents] = useState<RegisteredStudentSummary[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [studentsError, setStudentsError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null,
  );
  const [selectedAttempts, setSelectedAttempts] = useState<ExamAttemptRecord[]>(
    [],
  );
  const [selectedProgress, setSelectedProgress] = useState<
    Record<string, LessonProgressRecord>
  >({});
  const [loadingStudentDetail, setLoadingStudentDetail] = useState(false);
  const [studentDetailError, setStudentDetailError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    setAdminTab(isAdmin ? 'students' : 'mine');
  }, [isAdmin]);

  useEffect(() => {
    setSchoolDraft(profile?.schoolName ?? '');
    setTargetDraft(String(profile?.targetAverage ?? 95));
  }, [profile?.schoolName, profile?.targetAverage]);

  const fetchStudents = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingStudents(true);
    setStudentsError(null);
    try {
      const snap = await getDocs(query(collection(db, 'users'), limit(200)));
      const rows: RegisteredStudentSummary[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          uid: d.id,
          fullName: String(data.fullName ?? ''),
          displayName: String(data.displayName ?? ''),
          email: String(data.email ?? ''),
          phoneNumber: String(data.phoneNumber ?? ''),
          guardianName: String(data.guardianName ?? ''),
          guardianPhone: String(data.guardianPhone ?? ''),
          phoneVerified: Boolean(data.phoneVerified),
          schoolName: String(data.schoolName ?? ''),
          targetAverage: Number(data.targetAverage ?? 95) || 95,
          createdAtIso: toIsoString(data.createdAt),
        };
      });
      rows.sort((a, b) =>
        (b.createdAtIso || '').localeCompare(a.createdAtIso || ''),
      );
      setStudents(rows);
      setSelectedStudentId((prev) =>
        prev && rows.some((r) => r.uid === prev)
          ? prev
          : rows[0]?.uid ?? null,
      );
    } catch (err) {
      setStudentsError('تعذّر تحميل قائمة الطلاب المسجلين.');
      handleFirestoreError(err, OperationType.LIST, 'users');
    } finally {
      setLoadingStudents(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin && adminTab === 'students') {
      void fetchStudents().catch(() => {
        // Error already displayed in UI
      });
    }
  }, [isAdmin, adminTab, fetchStudents]);

  useEffect(() => {
    if (!isAdmin || adminTab !== 'students' || !selectedStudentId) {
      return;
    }

    let cancelled = false;
    setLoadingStudentDetail(true);
    setStudentDetailError(null);

    const loadStudentDetail = async () => {
      try {
        const [progSnap, attSnap] = await Promise.all([
          getDocs(
            query(
              collection(db, 'users', selectedStudentId, 'progress'),
              limit(100),
            ),
          ),
          getDocs(
            query(
              collection(db, 'users', selectedStudentId, 'examAttempts'),
              orderBy('submittedAt', 'desc'),
              limit(50),
            ),
          ),
        ]);

        if (cancelled) return;

        const nextProgress: Record<string, LessonProgressRecord> = {};
        progSnap.docs.forEach((d) => {
          const data = d.data();
          if (data.subjectId !== 'biology') return;
          nextProgress[d.id] = {
            userId: selectedStudentId,
            lessonId: d.id,
            subjectId: 'biology',
            completed: Boolean(data.completed),
            note: String(data.note ?? ''),
            updatedAtIso: toIsoString(data.updatedAt),
          };
        });

        const nextAttempts: ExamAttemptRecord[] = attSnap.docs
          .filter((d) => d.data().subjectId === 'biology')
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: selectedStudentId,
              examId: String(data.examId ?? ''),
              subjectId: 'biology',
              examTitle: String(data.examTitle ?? ''),
              score: Number(data.score ?? 0),
              totalPoints: Number(data.totalPoints ?? 100),
              percentage: Number(data.percentage ?? 0),
              correctCount: Number(data.correctCount ?? 0),
              totalQuestions: Number(data.totalQuestions ?? 0),
              durationSeconds: Number(data.durationSeconds ?? 0),
              status: 'submitted',
              submittedAtIso: toIsoString(data.submittedAt),
            };
          });

        setSelectedProgress(nextProgress);
        setSelectedAttempts(nextAttempts);
      } catch (err) {
        if (!cancelled) {
          setStudentDetailError('تعذّر تحميل درجات هذا الطالب حالياً.');
        }
        handleFirestoreError(
          err,
          OperationType.LIST,
          `users/${selectedStudentId}/examAttempts`,
        );
      } finally {
        if (!cancelled) {
          setLoadingStudentDetail(false);
        }
      }
    };

    void loadStudentDetail().catch(() => {
      // Handled above
    });

    return () => {
      cancelled = true;
    };
  }, [isAdmin, adminTab, selectedStudentId]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) =>
      [
        s.fullName,
        s.displayName,
        s.phoneNumber,
        s.guardianName,
        s.guardianPhone,
        s.schoolName,
        s.email,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [students, searchQuery]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.uid === selectedStudentId) ?? null,
    [students, selectedStudentId],
  );

  const isViewingStudent = isAdmin && adminTab === 'students';
  const activeAttempts = isViewingStudent ? selectedAttempts : attempts;
  const activeProgress = isViewingStudent ? selectedProgress : progressMap;
  const activeTarget = isViewingStudent
    ? selectedStudent?.targetAverage ?? 95
    : profile?.targetAverage ?? 95;
  const animKey = isViewingStudent
    ? `stu-${selectedStudentId ?? 'none'}-${selectedAttempts.length}`
    : `me-${attempts.length}-${profile?.targetAverage ?? 95}`;

  const stats = useMemo(() => {
    const completedLessons = lessons.filter(
      (l) => activeProgress[l.id]?.completed,
    ).length;
    const lessonPct =
      lessons.length > 0
        ? Math.round((completedLessons / lessons.length) * 100)
        : 0;
    if (activeAttempts.length === 0) {
      return {
        avg: null,
        best: null,
        totalAttempts: 0,
        completedLessons,
        lessonPct,
      };
    }
    const avg = Math.round(
      activeAttempts.reduce((sum, a) => sum + a.percentage, 0) /
        activeAttempts.length,
    );
    const best = Math.max(...activeAttempts.map((a) => a.percentage));
    return {
      avg,
      best,
      totalAttempts: activeAttempts.length,
      completedLessons,
      lessonPct,
    };
  }, [activeAttempts, lessons, activeProgress]);

  const animatedBest = useAnimatedNumber(stats.best, animKey, 900);
  const animatedAttempts = useAnimatedNumber(stats.totalAttempts, animKey, 750);
  const animatedLessonPct = useAnimatedNumber(stats.lessonPct, animKey, 900);
  const animatedAvgKpi = useAnimatedNumber(stats.avg, animKey, 950);

  const chartData = useMemo(() => {
    const recent = [...activeAttempts].reverse().slice(-8);
    if (recent.length === 0) return { points: [], polyline: '', areaPath: '' };
    const width = 620;
    const height = 220;
    const padX = 40;
    const padY = 26;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;
    const baselineY = padY + usableH;

    const points = recent.map((a, idx) => {
      const x =
        recent.length === 1
          ? width / 2
          : padX + (idx / (recent.length - 1)) * usableW;
      const y =
        padY +
        usableH -
        (Math.max(0, Math.min(100, a.percentage)) / 100) * usableH;
      return { x, y, attempt: a };
    });

    const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
    const areaPath =
      points.length > 1
        ? `M ${points[0].x} ${baselineY} L ${points.map((p) => `${p.x} ${p.y}`).join(' L ')} L ${points[points.length - 1].x} ${baselineY} Z`
        : '';

    return { points, polyline, areaPath };
  }, [activeAttempts]);

  const targetLineY =
    26 + 168 - (Math.max(0, Math.min(100, activeTarget)) / 100) * 168;

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const numericTarget = Math.min(
        100,
        Math.max(50, Number(targetDraft) || 95),
      );
      await onSaveProfile(
        schoolDraft.slice(0, FIELD_LIMITS.SCHOOL_NAME_MAX),
        numericTarget,
      );
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2500);
    } finally {
      setSavingProfile(false);
    }
  };

  const levelMeta = getLevelMeta(stats.avg);
  const activeStudentLabel =
    selectedStudent?.fullName ||
    selectedStudent?.displayName ||
    selectedStudent?.email ||
    'طالب مسجل';

  const renderDashboardBody = () => (
    <div key={animKey} className="space-y-6">
      {/* Hero Level Summary + Radial Gauge + KPI Grid */}
      <section className="anim-card-enter relative overflow-hidden rounded-3xl border border-[#C7D2FE] dark:border-[#312E81] bg-gradient-to-bl from-[#EEF2FF] via-white to-[#F5F3FF] dark:from-[#171B42] dark:via-[#121633] dark:to-[#1E1B4B] p-6 md:p-7">
        <div className="pointer-events-none absolute -top-20 -left-20 h-56 w-56 rounded-full bg-[#6366F1]/12 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-20 h-56 w-56 rounded-full bg-[#34D399]/10 blur-3xl" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 flex flex-col items-center">
            <RadialLevelGauge
              avg={stats.avg}
              animKey={animKey}
              targetAverage={activeTarget}
            />
          </div>

          <div className="lg:col-span-8 space-y-5">
            {isViewingStudent && selectedStudent && (
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E0E7FF] dark:border-[#272B57] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl md:text-2xl font-bold text-[#1E1B4B] dark:text-white">
                      {activeStudentLabel}
                    </h2>
                    {selectedStudent.phoneVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        رقم موثق
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#475569] dark:text-slate-300">
                    {selectedStudent.phoneNumber && (
                      <a
                        href={`tel:${selectedStudent.phoneNumber}`}
                        className="inline-flex items-center gap-1.5 font-mono-nums hover:text-[#4338CA] dark:hover:text-[#A5B4FC]"
                        dir="ltr"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#4338CA] dark:text-[#A5B4FC]" />
                        {selectedStudent.phoneNumber}
                      </a>
                    )}
                    {selectedStudent.guardianName && (
                      <span className="inline-flex items-center gap-1.5">
                        <UserCheck className="h-3.5 w-3.5 text-[#6366F1]" />
                        ولي الأمر: {selectedStudent.guardianName}
                      </span>
                    )}
                    {selectedStudent.guardianPhone && (
                      <a
                        href={`tel:${selectedStudent.guardianPhone}`}
                        className="inline-flex items-center gap-1.5 font-mono-nums hover:text-[#4338CA] dark:hover:text-[#A5B4FC]"
                        dir="ltr"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#059669]" />
                        {selectedStudent.guardianPhone}
                      </a>
                    )}
                    {selectedStudent.schoolName && (
                      <span className="inline-flex items-center gap-1.5">
                        <School className="h-3.5 w-3.5 text-[#6366F1]" />
                        {selectedStudent.schoolName}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 4 Animated KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div
                className="anim-card-enter rounded-2xl bg-white/85 dark:bg-[#0E122B]/80 border border-[#E0E7FF] dark:border-[#272B57] p-4"
                style={{ animationDelay: '0.06s' }}
              >
                <div className="flex items-center justify-between text-[#64748B] dark:text-slate-400">
                  <span className="text-[11px] font-medium">المعدل</span>
                  <TrendingUp className="h-4 w-4 text-[#4338CA] dark:text-[#A5B4FC]" />
                </div>
                <p className="font-mono-nums text-2xl font-bold text-[#4338CA] dark:text-[#A5B4FC] mt-2">
                  {animatedAvgKpi !== null ? `${animatedAvgKpi}%` : '—'}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                  {levelMeta.label}
                </p>
              </div>

              <div
                className="anim-card-enter rounded-2xl bg-white/85 dark:bg-[#0E122B]/80 border border-[#E0E7FF] dark:border-[#272B57] p-4"
                style={{ animationDelay: '0.13s' }}
              >
                <div className="flex items-center justify-between text-[#64748B] dark:text-slate-400">
                  <span className="text-[11px] font-medium">أعلى درجة</span>
                  <Award className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="font-mono-nums text-2xl font-bold text-[#1E1B4B] dark:text-white mt-2">
                  {animatedBest !== null ? `${animatedBest}%` : '—'}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                  أفضل محاولة
                </p>
              </div>

              <div
                className="anim-card-enter rounded-2xl bg-white/85 dark:bg-[#0E122B]/80 border border-[#E0E7FF] dark:border-[#272B57] p-4"
                style={{ animationDelay: '0.2s' }}
              >
                <div className="flex items-center justify-between text-[#64748B] dark:text-slate-400">
                  <span className="text-[11px] font-medium">الاختبارات</span>
                  <ClipboardCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
                </div>
                <p className="font-mono-nums text-2xl font-bold text-[#1E1B4B] dark:text-white mt-2">
                  {animatedAttempts ?? 0}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                  محاولة مكتملة
                </p>
              </div>

              <div
                className="anim-card-enter rounded-2xl bg-white/85 dark:bg-[#0E122B]/80 border border-[#E0E7FF] dark:border-[#272B57] p-4"
                style={{ animationDelay: '0.27s' }}
              >
                <div className="flex items-center justify-between text-[#64748B] dark:text-slate-400">
                  <span className="text-[11px] font-medium">المحاضرات</span>
                  <BookOpen className="h-4 w-4 text-violet-600 dark:text-violet-300" />
                </div>
                <p className="font-mono-nums text-2xl font-bold text-[#1E1B4B] dark:text-white mt-2">
                  {stats.completedLessons}/{lessons.length}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5 font-mono-nums">
                  {animatedLessonPct ?? 0}% إنجاز
                </p>
              </div>
            </div>

            {/* Animated Lecture Completion Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#334155] dark:text-slate-200">
                  نسبة إتمام محاضرات الأحياء
                </span>
                <span className="font-mono-nums font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                  {animatedLessonPct ?? 0}%
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-[#E0E7FF] dark:bg-[#1E224A] overflow-hidden">
                <div
                  className="anim-bar-grow h-full rounded-full bg-gradient-to-l from-[#4338CA] via-[#6366F1] to-[#10B981]"
                  style={{ width: `${stats.lessonPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Chart + (Personal Target Form only in personal view) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section
          className={`anim-card-enter ${
            isViewingStudent ? 'lg:col-span-12' : 'lg:col-span-8'
          } bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-6`}
          style={{ animationDelay: '0.12s' }}
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
                {isViewingStudent
                  ? `منحنى تطور درجات ${activeStudentLabel}`
                  : 'منحنى تطور درجاتك'}
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                خط الهدف المتقطع عند {activeTarget}% · آخر 8 اختبارات
              </p>
            </div>
          </div>

          {chartData.points.length === 0 ? (
            <div className="h-[220px] flex flex-col items-center justify-center text-center gap-3 rounded-xl bg-[#F8FAFF] dark:bg-[#0B0E23] border border-dashed border-[#C7D2FE] dark:border-[#272B57]">
              <p className="text-sm text-[#475569] dark:text-slate-300">
                {isViewingStudent
                  ? 'لا توجد اختبارات مسجلة لهذا الطالب حتى الآن.'
                  : 'لا توجد اختبارات مسجلة حتى الآن.'}
              </p>
              {!isViewingStudent && !isGuardianMode && onGoToExams && (
                <button
                  type="button"
                  onClick={onGoToExams}
                  className="rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3730A3] cursor-pointer"
                >
                  ابدأ أول اختبار في الأحياء
                </button>
              )}
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 620 220"
                className="w-full min-w-[340px] h-[220px] overflow-visible"
                role="img"
                aria-label="منحنى تطور درجات الطالب"
              >
                <defs>
                  <linearGradient
                    id={`area-grad-${animKey.replace(/[^a-zA-Z0-9_-]/g, '')}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#6366F1" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#6366F1" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {[0, 25, 50, 75, 100].map((val) => {
                  const y = 26 + 168 - (val / 100) * 168;
                  return (
                    <g key={val}>
                      <line
                        x1="40"
                        y1={y}
                        x2="580"
                        y2={y}
                        stroke="currentColor"
                        className="text-[#E0E7FF] dark:text-[#232854]"
                        strokeWidth="1"
                      />
                      <text
                        x="30"
                        y={y + 4}
                        textAnchor="end"
                        className="fill-[#64748B] dark:fill-slate-400 text-[10px] font-mono-nums"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* Target threshold line */}
                <line
                  x1="40"
                  y1={targetLineY}
                  x2="580"
                  y2={targetLineY}
                  stroke="#10B981"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                  opacity="0.7"
                />

                {chartData.areaPath && (
                  <path
                    d={chartData.areaPath}
                    fill={`url(#area-grad-${animKey.replace(/[^a-zA-Z0-9_-]/g, '')})`}
                    className="anim-area-fade"
                  />
                )}

                {chartData.points.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#6366F1"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pathLength={1}
                    points={chartData.polyline}
                    className="anim-line-draw"
                  />
                )}

                {chartData.points.map((pt, idx) => (
                  <g
                    key={pt.attempt.id}
                    className="splash-pop"
                    style={{ animationDelay: `${0.25 + idx * 0.12}s` }}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="9"
                      fill="#6366F1"
                      opacity="0.18"
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="5"
                      className="fill-[#4338CA] dark:fill-[#818CF8] stroke-white dark:stroke-[#131736]"
                      strokeWidth="2.5"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 13}
                      textAnchor="middle"
                      className="fill-[#1E1B4B] dark:fill-white text-[11px] font-bold font-mono-nums"
                    >
                      {pt.attempt.percentage}%
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </section>

        {!isViewingStudent && (
          <section
            className="anim-card-enter lg:col-span-4 bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-6"
            style={{ animationDelay: '0.2s' }}
          >
            <h3 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white mb-1">
              الهدف الدراسي
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mb-5">
              بياناتك الشخصية فقط (لا يتم عرض أي طالب افتراضي).
            </p>
            <form onSubmit={handleProfileSave} className="space-y-4">
              <div>
                <label
                  htmlFor="school-name"
                  className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1.5"
                >
                  المدرسة / الإعدادية
                </label>
                <input
                  id="school-name"
                  type="text"
                  maxLength={FIELD_LIMITS.SCHOOL_NAME_MAX}
                  value={schoolDraft}
                  onChange={(e) => setSchoolDraft(e.target.value)}
                  placeholder="أدخل اسم مدرستك"
                  className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                />
              </div>
              <div>
                <label
                  htmlFor="target-avg"
                  className="block text-xs font-medium text-[#334155] dark:text-slate-300 mb-1.5"
                >
                  الدرجة المستهدفة في الأحياء (%)
                </label>
                <input
                  id="target-avg"
                  type="number"
                  min={50}
                  max={100}
                  value={targetDraft}
                  onChange={(e) => setTargetDraft(e.target.value)}
                  className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm font-mono-nums text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs text-[#059669] dark:text-[#34D399]">
                  {profileSaved ? 'تم الحفظ' : ''}
                </span>
                <button
                  type="submit"
                  disabled={savingProfile || !isSignedIn}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3730A3] disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {isSignedIn ? 'حفظ الهدف' : 'سجّل الدخول للحفظ'}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>

      {/* Attempt History Table */}
      {activeAttempts.length > 0 && (
        <section
          className="anim-card-enter bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl overflow-hidden"
          style={{ animationDelay: '0.26s' }}
        >
          <div className="px-6 py-4 border-b border-[#E0E7FF] dark:border-[#272B57]">
            <h3 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
              {isViewingStudent
                ? `سجل اختبارات ${activeStudentLabel}`
                : 'سجل اختباراتك السابقة'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#F5F7FF] dark:bg-[#0B0E23] text-xs text-[#64748B] dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3 font-medium">الاختبار</th>
                  <th className="px-6 py-3 font-medium">الدرجة</th>
                  <th className="px-6 py-3 font-medium">النسبة</th>
                  <th className="px-6 py-3 font-medium">التقييم</th>
                  <th className="px-6 py-3 font-medium">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E7FF] dark:divide-[#272B57]">
                {activeAttempts.map((a) => {
                  const rowMeta = getLevelMeta(a.percentage);
                  return (
                    <tr
                      key={a.id}
                      className="hover:bg-[#F8FAFF] dark:hover:bg-[#181C40] transition-colors"
                    >
                      <td className="px-6 py-4 font-medium text-[#1E1B4B] dark:text-white">
                        {a.examTitle}
                      </td>
                      <td className="px-6 py-4 font-mono-nums text-[#475569] dark:text-slate-300">
                        {a.score} / {a.totalPoints}
                      </td>
                      <td className="px-6 py-4 font-mono-nums font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                        {a.percentage}%
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${rowMeta.badgeClass}`}
                        >
                          {rowMeta.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono-nums text-xs text-[#64748B] dark:text-slate-400">
                        {a.submittedAtIso
                          ? new Date(a.submittedAtIso).toLocaleDateString('ar-IQ')
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header + Teacher Mode Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#1E1B4B] dark:text-white">
            {isViewingStudent
              ? 'متابعة مستويات الطلاب — الأحياء'
              : 'مستوى الطالب — الأحياء'}
          </h1>
          <p className="text-sm text-[#475569] dark:text-slate-300 mt-1">
            {isViewingStudent
              ? 'اختر أي طالب مسجل لعرض معدله الحقيقي ومنحنى درجاته وإنجازه في المحاضرات.'
              : 'يُعرض هنا مستواك الحقيقي فقط بناءً على اختباراتك وإنجازك في المحاضرات.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <div className="inline-flex rounded-xl bg-[#EEF2FF] dark:bg-[#171B42] border border-[#C7D2FE] dark:border-[#312E81] p-1">
              <button
                type="button"
                onClick={() => setAdminTab('students')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  adminTab === 'students'
                    ? 'bg-[#4338CA] text-white shadow-sm'
                    : 'text-[#312E81] dark:text-[#C7D2FE] hover:bg-white/60 dark:hover:bg-white/5'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                متابعة مستويات الطلاب
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('mine')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  adminTab === 'mine'
                    ? 'bg-[#4338CA] text-white shadow-sm'
                    : 'text-[#312E81] dark:text-[#C7D2FE] hover:bg-white/60 dark:hover:bg-white/5'
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" />
                مستواي الشخصي
              </button>
            </div>
          )}

          {!isSignedIn && (
            <button
              type="button"
              onClick={onRequireSignIn}
              className="rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3730A3] cursor-pointer"
            >
              سجّل دخولك لحفظ مستواك سحابياً
            </button>
          )}
        </div>
      </div>

      {/* Teacher Student Picker + Selected Student Dashboard */}
      {isViewingStudent ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Students Sidebar */}
          <aside className="xl:col-span-3 bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#4338CA] dark:text-[#A5B4FC]" />
                <h2 className="font-display text-sm font-bold text-[#1E1B4B] dark:text-white">
                  الطلاب المسجلون
                </h2>
                <span className="rounded-full bg-[#EEF2FF] dark:bg-[#1E1B4B] px-2 py-0.5 text-[11px] font-mono-nums font-semibold text-[#4338CA] dark:text-[#A5B4FC]">
                  {students.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void fetchStudents().catch(() => {})}
                disabled={loadingStudents}
                aria-label="تحديث قائمة الطلاب"
                className="rounded-lg p-1.5 text-[#4338CA] dark:text-[#A5B4FC] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loadingStudents ? 'animate-spin' : ''}`}
                />
              </button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none h-4 w-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالاسم أو الهاتف..."
                className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] pr-9 pl-3 py-2 text-xs text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
              />
            </div>

            {studentsError && (
              <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {studentsError}
              </p>
            )}

            {loadingStudents && students.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B] dark:text-slate-400">
                جاري تحميل الطلاب...
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B] dark:text-slate-400">
                {students.length === 0
                  ? 'لا يوجد طلاب مسجلون بعد.'
                  : 'لا توجد نتائج مطابقة للبحث.'}
              </div>
            ) : (
              <div className="max-h-[420px] overflow-y-auto space-y-1.5 pl-1">
                {filteredStudents.map((s) => {
                  const isActive = s.uid === selectedStudentId;
                  const label = s.fullName || s.displayName || s.email || 'طالب';
                  return (
                    <button
                      key={s.uid}
                      type="button"
                      onClick={() => setSelectedStudentId(s.uid)}
                      className={`w-full text-right rounded-xl px-3 py-2.5 border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#EEF2FF] dark:bg-[#232859] border-[#6366F1] shadow-sm'
                          : 'bg-transparent border-transparent hover:bg-[#F8FAFF] dark:hover:bg-[#191D42]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#1E1B4B] dark:text-white truncate">
                          {label}
                        </span>
                        {s.phoneVerified && (
                          <span
                            className="h-2 w-2 rounded-full bg-emerald-500 shrink-0"
                            title="رقم موثق"
                          />
                        )}
                      </div>
                      <p
                        className="mt-0.5 text-[11px] font-mono-nums text-[#64748B] dark:text-slate-400 truncate text-right"
                        dir="ltr"
                      >
                        {s.phoneNumber || s.email || 'بدون هاتف'}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Student Detail Area */}
          <div className="xl:col-span-9 min-w-0">
            {!selectedStudent ? (
              <div className="anim-card-enter rounded-2xl border border-dashed border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#131736] p-12 text-center space-y-2">
                <Users className="h-9 w-9 text-[#6366F1] mx-auto opacity-80" />
                <p className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
                  {students.length === 0
                    ? 'لم يسجّل أي طالب بعد'
                    : 'اختر طالباً من القائمة'}
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  {students.length === 0
                    ? 'عندما يسجّل الطلاب ويؤدّون الاختبارات ستظهر مستوياتهم هنا تلقائياً.'
                    : 'سيُعرض معدل الطالب ومنحنى درجاته وإنجازه في المحاضرات فوراً.'}
                </p>
              </div>
            ) : loadingStudentDetail ? (
              <div className="rounded-2xl border border-[#E0E7FF] dark:border-[#272B57] bg-white dark:bg-[#131736] p-12 text-center space-y-3">
                <div className="mx-auto h-10 w-10 rounded-full border-4 border-[#E0E7FF] border-t-[#4338CA] animate-spin" />
                <p className="text-sm text-[#475569] dark:text-slate-300">
                  جاري تحميل مستوى {activeStudentLabel}...
                </p>
              </div>
            ) : studentDetailError ? (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300">
                {studentDetailError}
              </div>
            ) : (
              renderDashboardBody()
            )}
          </div>
        </div>
      ) : (
        renderDashboardBody()
      )}
    </div>
  );
}
