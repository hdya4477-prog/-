import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BookOpen,
  ClipboardCheck,
  FileScan,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutGrid,
  ListFilter,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  Sun,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { CodeGeneratorView } from './components/CodeGeneratorView';
import { DatabaseView } from './components/DatabaseView';
import { DiagramsView } from './components/DiagramsView';
import { DrawingSplash } from './components/DrawingSplash';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamsView, type NewExamInput } from './components/ExamsView';
import { HubView } from './components/HubView';
import { LecturesView, type NewLectureInput } from './components/LecturesView';
import { LoginView } from './components/LoginView';
import { MinisterialView } from './components/MinisterialView';
import { NotificationsBell } from './components/NotificationsBell';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  PaperExamsView,
  type NewPaperExamInput,
} from './components/PaperExamsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuestionTypesView } from './components/QuestionTypesView';
import { ResultsView } from './components/ResultsView';
import { RoleSelectModal } from './components/RoleSelectModal';
import {
  StudentRegistrationModal,
  type StudentRegistrationData,
} from './components/StudentRegistrationModal';
import { TeacherChatView } from './components/TeacherChatView';
import { TopicsView } from './components/TopicsView';
import { WelcomeOverlay } from './components/WelcomeOverlay';
import { useBackClose } from './hooks/useBackClose';
import { BIO_EXAMS } from './data/bioCurriculum';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './firebase';
import {
  clampText,
  FIELD_LIMITS,
  getAdminDisplayName,
  isAllowedAdminEmail,
  sanitizeId,
  type AppTab,
  type BioExam,
  type BioLesson,
  type ExamAttemptRecord,
  type LessonProgressRecord,
  type MinisterialQuestionType,
  type PaperExamRecord,
  type PaperQuestionGrade,
  type PaperSubmissionRecord,
  type StudentCodeSession,
  type UserProfileRecord,
  type ViewerMode,
} from './types';
import { getOrCreateDeviceId, isValidAccessCodeFormat } from './utils/accessCodes';
import type { NormalizedPaperGrade } from './utils/aiHelpers';
import {
  evaluateRemoteSession,
  generateSessionId,
  loadLocalSessionId,
  saveLocalSessionId,
} from './utils/sessionGuard';

const GUEST_STORAGE_KEY = 'ali_ghalib_bio_guest_v2';
const CODE_SESSION_STORAGE_KEY = 'ali_ghalib_code_session_v1';
const VIEWER_MODE_STORAGE_KEY = 'ali_ghalib_viewer_mode_v1';
const THEME_STORAGE_KEY = 'ali_ghalib_theme';
const GUARDIAN_ALLOWED_TABS: readonly AppTab[] = ['hub', 'level', 'chat', 'login'];

function loadSavedViewerMode(): ViewerMode | null {
  try {
    const raw = window.localStorage.getItem(VIEWER_MODE_STORAGE_KEY);
    if (raw === 'guardian' || raw === 'student') return raw;
    return null;
  } catch {
    return null;
  }
}

function saveSavedViewerMode(mode: ViewerMode) {
  try {
    window.localStorage.setItem(VIEWER_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

function loadCodeSession(): StudentCodeSession | null {
  try {
    const raw = window.localStorage.getItem(CODE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudentCodeSession>;
    if (!parsed.code || !parsed.studentName || !parsed.deviceId) return null;
    const rawMode = parsed.viewerMode;
    const viewerMode: ViewerMode | undefined =
      rawMode === 'guardian' || rawMode === 'student' ? rawMode : undefined;
    return {
      code: String(parsed.code),
      studentName: String(parsed.studentName),
      label: String(parsed.label ?? ''),
      deviceId: String(parsed.deviceId),
      redeemedAtIso: String(parsed.redeemedAtIso ?? new Date().toISOString()),
      viewerMode,
    };
  } catch {
    return null;
  }
}

function saveCodeSession(session: StudentCodeSession | null) {
  try {
    if (!session) {
      window.localStorage.removeItem(CODE_SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(CODE_SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors
  }
}

interface GuestState {
  progressMap: Record<string, LessonProgressRecord>;
  attempts: ExamAttemptRecord[];
}

function loadGuestState(): GuestState {
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return { progressMap: {}, attempts: [] };
    const parsed = JSON.parse(raw) as Partial<GuestState>;
    return {
      progressMap: parsed.progressMap ?? {},
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
    };
  } catch {
    return { progressMap: {}, attempts: [] };
  }
}

function saveGuestState(state: GuestState) {
  try {
    window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function StarMark({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M12 1.5l2.3 7.2L21.5 11l-7.2 2.3L12 20.5l-2.3-7.2L2.5 11l7.2-2.3L12 1.5z" />
    </svg>
  );
}

function MainApp() {
  const [tab, setTab] = useState<AppTab>('hub');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [codeSession, setCodeSession] = useState<StudentCodeSession | null>(() =>
    loadCodeSession(),
  );
  const [savedViewerMode, setSavedViewerMode] = useState<ViewerMode | null>(() =>
    loadSavedViewerMode() ?? loadCodeSession()?.viewerMode ?? null,
  );
  const [authMenuOpen, setAuthMenuOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [showSplash, setShowSplash] = useState(true);
  const [welcomeName, setWelcomeName] = useState<string | null>(null);
  const [regModalOpen, setRegModalOpen] = useState(false);

  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<'all' | MinisterialQuestionType>('all');
  const [lectures, setLectures] = useState<BioLesson[]>([]);
  const [customExams, setCustomExams] = useState<BioExam[]>([]);
  const [paperExams, setPaperExams] = useState<PaperExamRecord[]>([]);
  const [paperSubmissions, setPaperSubmissions] = useState<PaperSubmissionRecord[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, LessonProgressRecord>>({});
  const [attempts, setAttempts] = useState<ExamAttemptRecord[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const [hasAdminDoc, setHasAdminDoc] = useState(false);
  const [sessionEvictedMessage, setSessionEvictedMessage] = useState<string | null>(null);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (isAllowedAdminEmail(user.email) || hasAdminDoc),
  );
  const hasAppAccess = Boolean(isAdmin || codeSession);
  const viewerMode: ViewerMode | null =
    profile?.viewerMode ?? codeSession?.viewerMode ?? savedViewerMode ?? null;
  const isGuardianMode = Boolean(!isAdmin && hasAppAccess && viewerMode === 'guardian');
  const needsRoleChoice = Boolean(!isAdmin && codeSession && !viewerMode);

  const currentTabRef = useRef<AppTab>('hub');
  const hasAppAccessRef = useRef<boolean>(hasAppAccess);
  const isGuardianModeRef = useRef<boolean>(isGuardianMode);
  const localSessionIdRef = useRef<string | null>(loadLocalSessionId());
  const claimingSessionRef = useRef<boolean>(false);
  const evictingSessionRef = useRef<boolean>(false);
  currentTabRef.current = tab;
  hasAppAccessRef.current = hasAppAccess;
  isGuardianModeRef.current = isGuardianMode;

  useBackClose('reg-modal', regModalOpen, () => setRegModalOpen(false));
  useBackClose('auth-menu', authMenuOpen, () => setAuthMenuOpen(false));

  // Keep browser/phone Back button stepping back through visited tabs until reaching the root hub
  useEffect(() => {
    const existingState =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : {};

    if (typeof existingState.appTab !== 'string') {
      window.history.replaceState({ appTab: 'hub' }, '');
    }

    const handlePopState = (event: PopStateEvent) => {
      const state =
        event.state && typeof event.state === 'object'
          ? (event.state as Record<string, unknown>)
          : {};

      const rawTab = typeof state.appTab === 'string' ? (state.appTab as AppTab) : 'hub';
      let targetTab: AppTab =
        !hasAppAccessRef.current && rawTab !== 'hub' && rawTab !== 'login'
          ? 'login'
          : rawTab;

      if (isGuardianModeRef.current && !GUARDIAN_ALLOWED_TABS.includes(targetTab)) {
        targetTab = 'level';
      }

      if (targetTab !== rawTab) {
        window.history.replaceState({ appTab: targetTab }, '');
      }

      if (targetTab !== currentTabRef.current) {
        currentTabRef.current = targetTab;
        setTab(targetTab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setHasAdminDoc(false);
      } else if (firebaseUser.emailVerified && !isAllowedAdminEmail(firebaseUser.email)) {
        void getDoc(doc(db, 'admins', firebaseUser.uid))
          .then((snap) => setHasAdminDoc(snap.exists()))
          .catch(() => setHasAdminDoc(false));
      } else {
        setHasAdminDoc(false);
      }
    });
    return unsub;
  }, []);

  // Enforce single active device per email account:
  // If the same email signs in from another device, immediately sign out here.
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    const profileRef = doc(db, 'users', uid);

    const unsub = onSnapshot(
      profileRef,
      (snap) => {
        if (!snap.exists() || evictingSessionRef.current) return;
        const data = snap.data();
        const remoteSessionId =
          typeof data.activeSessionId === 'string' ? data.activeSessionId : '';

        const decision = evaluateRemoteSession({
          remoteSessionId,
          localSessionId: localSessionIdRef.current,
          isClaiming: claimingSessionRef.current,
          fromCache: snap.metadata.fromCache,
        });

        if (decision === 'claim') {
          const nextSessionId = localSessionIdRef.current ?? generateSessionId();
          localSessionIdRef.current = nextSessionId;
          saveLocalSessionId(nextSessionId);
          claimingSessionRef.current = true;
          void updateDoc(profileRef, {
            activeSessionId: nextSessionId,
            activeDeviceId: getOrCreateDeviceId(),
            updatedAt: serverTimestamp(),
          })
            .catch((err) => {
              console.warn('Active session claim warning:', err);
            })
            .finally(() => {
              claimingSessionRef.current = false;
            });
          return;
        }

        if (decision === 'evict') {
          const evictedMsg =
            'تم تسجيل الخروج من هذا الجهاز لأن نفس الإيميل تم فتحه من جهاز آخر.';
          evictingSessionRef.current = true;
          localSessionIdRef.current = null;
          saveLocalSessionId(null);
          setCodeSession(null);
          saveCodeSession(null);
          setProfile(null);
          setProgressMap({});
          setAttempts([]);
          setHasAdminDoc(false);
          setAuthMenuOpen(false);
          setRegModalOpen(false);
          setSessionEvictedMessage(evictedMsg);
          currentTabRef.current = 'login';
          window.history.replaceState({ appTab: 'login' }, '');
          setTab('login');
          showToast(evictedMsg);
          void signOutUser()
            .catch(() => {
              // ignore sign-out errors
            })
            .finally(() => {
              evictingSessionRef.current = false;
            });
        }
      },
      (err) => {
        console.warn('Active session listener warning:', err);
      },
    );

    return unsub;
  }, [authReady, user]);

  // Watch active student code session so teacher blocking takes effect immediately
  // (even when the student also linked a Google account)
  useEffect(() => {
    const activeCode = codeSession?.code;
    if (!activeCode || isAdmin) return;
    const unsub = onSnapshot(
      doc(db, 'accessCodes', activeCode),
      (snap) => {
        if (!snap.exists()) {
          setCodeSession(null);
          saveCodeSession(null);
          currentTabRef.current = 'login';
          window.history.replaceState({ appTab: 'login' }, '');
          setTab('login');
          showToast('تم إلغاء كود الدخول الخاص بك. يرجى التواصل مع الأستاذ.');
          return;
        }
        const data = snap.data();
        const status = String(data.status ?? 'active');
        const expiresVal = data.expiresAt;
        const expired =
          expiresVal instanceof Timestamp && Date.now() > expiresVal.toMillis();
        if (status === 'revoked') {
          setCodeSession(null);
          saveCodeSession(null);
          currentTabRef.current = 'login';
          window.history.replaceState({ appTab: 'login' }, '');
          setTab('login');
          showToast('تم حظر هذا الكود من قبل الأستاذ.');
        } else if (expired) {
          setCodeSession(null);
          saveCodeSession(null);
          currentTabRef.current = 'login';
          window.history.replaceState({ appTab: 'login' }, '');
          setTab('login');
          showToast('انتهت صلاحية كود الدخول الخاص بك.');
        }
      },
      () => {
        // ignore transient offline snapshot errors
      },
    );
    return unsub;
  }, [codeSession?.code, isAdmin]);

  // Economical one-time fetch for lectures, exams, and paper exams (gated on access — zero reads when signed out or guardian)
  useEffect(() => {
    if (!hasAppAccess || isGuardianMode) {
      return;
    }
    let cancelled = false;

    const loadCatalog = async () => {
      try {
        const [lecSnap, exSnap, pexSnap] = await Promise.all([
          getDocs(query(collection(db, 'lectures'), orderBy('createdAt', 'desc'), limit(50))),
          getDocs(query(collection(db, 'exams'), orderBy('createdAt', 'desc'), limit(30))),
          getDocs(query(collection(db, 'paperExams'), orderBy('createdAt', 'desc'), limit(30))),
        ]);
        if (cancelled) return;

        const mappedLectures: BioLesson[] = lecSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            chapterNumber:
              typeof data.chapterNumber === 'number' ? data.chapterNumber : 1,
            chapterTitle: String(data.chapterTitle ?? 'الخلية'),
            topic: String(data.topic ?? ''),
            title: String(data.title ?? ''),
            pageRange: String(data.pageRange ?? ''),
            summary: String(data.summary ?? ''),
            keyPoints: Array.isArray(data.keyPoints)
              ? data.keyPoints.map((p) => String(p))
              : [],
            ministerialTip: String(data.ministerialTip ?? ''),
            videoUrl: String(data.videoUrl ?? ''),
            createdAtIso: timestampToIso(data.createdAt),
          };
        });
        setLectures(mappedLectures);

        const mappedExams: BioExam[] = exSnap.docs.map((d) => {
          const data = d.data();
          const rawType = String(data.examType ?? 'يومي');
          const examType: BioExam['examType'] =
            rawType === 'فصلي' || rawType === 'وزاري شامل' ? rawType : 'يومي';
          const questions = Array.isArray(data.questions)
            ? data.questions.map((q, idx) => ({
                id: String((q as Record<string, unknown>).id ?? `q_${idx}`),
                text: String((q as Record<string, unknown>).text ?? ''),
                options: Array.isArray((q as Record<string, unknown>).options)
                  ? ((q as Record<string, unknown>).options as unknown[]).map((o) =>
                      String(o),
                    )
                  : [],
                correctIndex: Number(
                  (q as Record<string, unknown>).correctIndex ?? 0,
                ),
                points: Number((q as Record<string, unknown>).points ?? 10),
                explanation: String(
                  (q as Record<string, unknown>).explanation ?? '',
                ),
                source: String(
                  (q as Record<string, unknown>).source ?? 'الأستاذ علي غالب',
                ),
              }))
            : [];
          return {
            id: d.id,
            title: String(data.title ?? ''),
            chapterLabel: String(data.chapterLabel ?? 'الأحياء'),
            durationMinutes: Number(data.durationMinutes ?? 15),
            totalPoints: Number(data.totalPoints ?? 100),
            examType,
            description: String(data.description ?? ''),
            questions,
          };
        });
        setCustomExams(mappedExams);

        const mappedPaperExams: PaperExamRecord[] = pexSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title ?? ''),
            chapterLabel: String(data.chapterLabel ?? 'الأحياء'),
            durationMinutes: Number(data.durationMinutes ?? 45),
            totalPoints: Number(data.totalPoints ?? 20),
            questionsText: String(data.questionsText ?? ''),
            modelAnswer: String(data.modelAnswer ?? ''),
            instructions: String(data.instructions ?? ''),
            authorId: String(data.authorId ?? ''),
            createdAtIso: timestampToIso(data.createdAt),
          };
        });
        setPaperExams(mappedPaperExams);
      } catch (err) {
        console.warn('Catalog load warning:', err);
      }
    };

    void loadCatalog();
    return () => {
      cancelled = true;
    };
  }, [hasAppAccess, isGuardianMode]);

  // Economical one-time fetch for AI-graded paper exam submissions (no real-time listener cost)
  useEffect(() => {
    if (!authReady || !user || isGuardianMode) {
      setPaperSubmissions([]);
      return;
    }

    let cancelled = false;
    const loadPaperSubmissions = async () => {
      try {
        const subsQuery = isAdmin
          ? query(
              collection(db, 'paperSubmissions'),
              orderBy('submittedAt', 'desc'),
              limit(50),
            )
          : query(
              collection(db, 'paperSubmissions'),
              where('studentId', '==', user.uid),
              limit(25),
            );
        const snap = await getDocs(subsQuery);
        if (cancelled) return;

        const mapped: PaperSubmissionRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const rawGrades = Array.isArray(data.questionGrades)
            ? data.questionGrades
            : [];
          const questionGrades: PaperQuestionGrade[] = rawGrades.map((g, idx) => {
            const obj = (g ?? {}) as Record<string, unknown>;
            const rawStatus = String(obj.status ?? 'partial');
            const status: PaperQuestionGrade['status'] =
              rawStatus === 'correct' || rawStatus === 'wrong'
                ? rawStatus
                : 'partial';
            return {
              questionLabel: String(obj.questionLabel ?? `سؤال ${idx + 1}`),
              earnedPoints: Number(obj.earnedPoints ?? 0),
              maxPoints: Number(obj.maxPoints ?? 0),
              status,
              studentAnswerSummary: String(obj.studentAnswerSummary ?? ''),
              feedback: String(obj.feedback ?? ''),
            };
          });
          return {
            id: d.id,
            examId: String(data.examId ?? ''),
            examTitle: String(data.examTitle ?? ''),
            studentId: String(data.studentId ?? ''),
            studentName: String(data.studentName ?? ''),
            score: Number(data.score ?? 0),
            totalPoints: Number(data.totalPoints ?? 20),
            percentage: Number(data.percentage ?? 0),
            overallFeedback: String(data.overallFeedback ?? ''),
            strengths: String(data.strengths ?? ''),
            improvements: String(data.improvements ?? ''),
            questionGrades,
            teacherNote: String(data.teacherNote ?? ''),
            reviewedByTeacher: Boolean(data.reviewedByTeacher),
            imageFileName: '',
            submittedAtIso: timestampToIso(data.submittedAt),
          };
        });
        mapped.sort((a, b) => b.submittedAtIso.localeCompare(a.submittedAtIso));
        setPaperSubmissions(mapped);
      } catch (err) {
        console.warn('Paper submissions load warning:', err);
      }
    };

    void loadPaperSubmissions();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, isAdmin, isGuardianMode]);

  // Load real student progress/results only (ZERO fake students)
  useEffect(() => {
    if (!authReady) return;

    if (!user) {
      const guest = loadGuestState();
      setProfile(null);
      setProgressMap(guest.progressMap);
      setAttempts(guest.attempts);
      return;
    }

    const uid = user.uid;
    let cancelled = false;

    const loadWorkspace = async () => {
      try {
        const profileRef = doc(db, 'users', uid);
        const snap = await getDoc(profileRef);
        const savedActiveCode =
          snap.exists() && typeof snap.data().activeCode === 'string'
            ? snap.data().activeCode.trim().toUpperCase()
            : '';
        const rawCloudMode = snap.exists() ? snap.data().viewerMode : undefined;
        const cloudViewerMode: ViewerMode | undefined =
          rawCloudMode === 'guardian' || rawCloudMode === 'student'
            ? rawCloudMode
            : undefined;
        const resolvedMode: ViewerMode | null =
          cloudViewerMode ?? loadSavedViewerMode() ?? loadCodeSession()?.viewerMode ?? null;
        if (cloudViewerMode) {
          saveSavedViewerMode(cloudViewerMode);
          if (!cancelled) setSavedViewerMode(cloudViewerMode);
        }

        if (!cancelled) {
          if (snap.exists()) {
            const d = snap.data();
            setProfile({
              uid,
              displayName: String(d.fullName ?? d.displayName ?? user.displayName ?? 'طالب'),
              email: String(d.email ?? user.email ?? ''),
              role: 'student',
              fullName: d.fullName ? String(d.fullName) : undefined,
              phoneNumber: d.phoneNumber ? String(d.phoneNumber) : undefined,
              guardianName: d.guardianName ? String(d.guardianName) : undefined,
              guardianPhone: d.guardianPhone ? String(d.guardianPhone) : undefined,
              phoneVerified: Boolean(d.phoneVerified),
              schoolName: d.schoolName ? String(d.schoolName) : undefined,
              targetAverage:
                typeof d.targetAverage === 'number' ? d.targetAverage : 95,
              activeCode: savedActiveCode || undefined,
              viewerMode: cloudViewerMode,
            });
          } else if (!claimingSessionRef.current && user.emailVerified && user.email) {
            const adminAlias = getAdminDisplayName(user.email);
            const displayName = clampText(
              adminAlias || user.displayName || user.email.split('@')[0] || 'طالب',
              FIELD_LIMITS.DISPLAY_NAME_MAX,
            );
            const email = clampText(user.email, FIELD_LIMITS.EMAIL_MAX);
            const nextSessionId = localSessionIdRef.current ?? generateSessionId();
            localSessionIdRef.current = nextSessionId;
            saveLocalSessionId(nextSessionId);
            await setDoc(profileRef, {
              uid,
              displayName,
              email,
              role: 'student',
              targetAverage: 95,
              activeSessionId: nextSessionId,
              activeDeviceId: getOrCreateDeviceId(),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setProfile({
              uid,
              displayName,
              email,
              role: 'student',
              targetAverage: 95,
              activeSessionId: nextSessionId,
              activeDeviceId: getOrCreateDeviceId(),
            });
          }
        }

        // Auto-restore verified access code bound to this Google email (non-admins)
        const isTeacherEmail = isAllowedAdminEmail(user.email);
        if (!cancelled && !isTeacherEmail) {
          if (savedActiveCode && isValidAccessCodeFormat(savedActiveCode)) {
            const codeSnap = await getDoc(doc(db, 'accessCodes', savedActiveCode));
            if (!cancelled) {
              if (!codeSnap.exists()) {
                setCodeSession(null);
                saveCodeSession(null);
              } else {
                const cd = codeSnap.data();
                const status = String(cd.status ?? 'active');
                const expiresVal = cd.expiresAt;
                const expired =
                  expiresVal instanceof Timestamp && Date.now() > expiresVal.toMillis();
                const boundUid = String(cd.boundUid ?? '');
                if (status === 'revoked') {
                  setCodeSession(null);
                  saveCodeSession(null);
                  showToast('الكود المرتبط بحسابك محظور حالياً من قبل الأستاذ.');
                } else if (expired) {
                  setCodeSession(null);
                  saveCodeSession(null);
                  showToast('انتهت صلاحية الكود المرتبط بحسابك.');
                } else if (boundUid === uid) {
                  const restored: StudentCodeSession = {
                    code: savedActiveCode,
                    studentName: String(
                      cd.activatedStudentName ||
                        (snap.exists() ? snap.data().fullName : '') ||
                        user.displayName ||
                        'طالب',
                    ),
                    label: String(cd.label ?? ''),
                    deviceId: getOrCreateDeviceId(),
                    redeemedAtIso: new Date().toISOString(),
                    viewerMode: resolvedMode ?? undefined,
                  };
                  setCodeSession(restored);
                  saveCodeSession(restored);
                  if (resolvedMode === 'guardian') {
                    currentTabRef.current = 'level';
                    window.history.replaceState({ appTab: 'level' }, '');
                    setTab('level');
                  }
                }
              }
            }
          } else {
            // If student entered a code on this device first and then linked Google, bind it permanently
            const localSession = loadCodeSession();
            if (localSession && isValidAccessCodeFormat(localSession.code)) {
              try {
                const codeRef = doc(db, 'accessCodes', localSession.code);
                const codeSnap = await getDoc(codeRef);
                if (codeSnap.exists()) {
                  const cd = codeSnap.data();
                  const status = String(cd.status ?? 'active');
                  const boundUid = String(cd.boundUid ?? '');
                  const expiresVal = cd.expiresAt;
                  const expired =
                    expiresVal instanceof Timestamp && Date.now() > expiresVal.toMillis();
                  if (status !== 'revoked' && !expired && (boundUid === '' || boundUid === uid)) {
                    if (boundUid === '') {
                      await updateDoc(codeRef, {
                        boundUid: uid,
                        updatedAt: serverTimestamp(),
                      });
                    }
                    await updateDoc(profileRef, {
                      activeCode: localSession.code,
                      updatedAt: serverTimestamp(),
                    });
                    if (!cancelled) {
                      setProfile((prev) =>
                        prev ? { ...prev, activeCode: localSession.code } : prev,
                      );
                    }
                  }
                }
              } catch {
                // ignore if code cannot be bound (e.g., already bound to another account)
              }
            }
          }
        }

        const [progSnap, attSnap] = await Promise.all([
          getDocs(query(collection(db, 'users', uid, 'progress'), limit(100))),
          getDocs(
            query(
              collection(db, 'users', uid, 'examAttempts'),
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
            userId: uid,
            lessonId: d.id,
            subjectId: 'biology',
            completed: Boolean(data.completed),
            note: String(data.note ?? ''),
            updatedAtIso: timestampToIso(data.updatedAt),
          };
        });
        setProgressMap(nextProgress);

        const nextAttempts: ExamAttemptRecord[] = attSnap.docs
          .filter((d) => d.data().subjectId === 'biology')
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: uid,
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
              submittedAtIso: timestampToIso(data.submittedAt),
            };
          });
        setAttempts(nextAttempts);
      } catch (err) {
        console.error('Failed loading user workspace:', err);
      }
    };

    void loadWorkspace();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const claimFreshDeviceSession = async (targetUser: User): Promise<string> => {
    const newSessionId = generateSessionId();
    const deviceId = getOrCreateDeviceId();
    localSessionIdRef.current = newSessionId;
    saveLocalSessionId(newSessionId);

    const profileRef = doc(db, 'users', targetUser.uid);
    const existingSnap = await getDoc(profileRef);
    if (existingSnap.exists()) {
      await updateDoc(profileRef, {
        activeSessionId: newSessionId,
        activeDeviceId: deviceId,
        updatedAt: serverTimestamp(),
      });
    } else if (targetUser.emailVerified && targetUser.email) {
      const adminAlias = getAdminDisplayName(targetUser.email);
      const displayName = clampText(
        adminAlias || targetUser.displayName || targetUser.email.split('@')[0] || 'طالب',
        FIELD_LIMITS.DISPLAY_NAME_MAX,
      );
      const email = clampText(targetUser.email, FIELD_LIMITS.EMAIL_MAX);
      await setDoc(profileRef, {
        uid: targetUser.uid,
        displayName,
        email,
        role: 'student',
        targetAverage: 95,
        activeSessionId: newSessionId,
        activeDeviceId: deviceId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return newSessionId;
  };

  const handleAcquireGoogleUser = async (): Promise<User> => {
    claimingSessionRef.current = true;
    try {
      const signedInUser = await signInWithGoogle();
      setSessionEvictedMessage(null);
      try {
        await claimFreshDeviceSession(signedInUser);
      } catch (sessionErr) {
        console.warn('Failed claiming single-device session:', sessionErr);
      }
      return signedInUser;
    } finally {
      claimingSessionRef.current = false;
    }
  };

  const handleDirectGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      const signedInUser = await handleAcquireGoogleUser();
      setAuthMenuOpen(false);
      const isTeacherEmail = isAllowedAdminEmail(signedInUser?.email);
      const adminAlias = getAdminDisplayName(signedInUser?.email);
      const display =
        adminAlias ||
        signedInUser?.displayName ||
        signedInUser?.email?.split('@')[0] ||
        'بك';

      if (isTeacherEmail || codeSession) {
        setWelcomeName(display);
        showToast(
          isTeacherEmail
            ? 'مرحباً أستاذ علي غالب — تم تفعيل حساب الإدارة'
            : 'تم ربط حساب Google بكودك بنجاح',
        );
      } else if (signedInUser) {
        // Check right away if this Google email already has a valid saved access code
        let restoredValidCode = false;
        try {
          const profSnap = await getDoc(doc(db, 'users', signedInUser.uid));
          const savedCode =
            profSnap.exists() && typeof profSnap.data().activeCode === 'string'
              ? profSnap.data().activeCode.trim().toUpperCase()
              : '';
          const rawCloudMode = profSnap.exists() ? profSnap.data().viewerMode : undefined;
          const cloudMode: ViewerMode | undefined =
            rawCloudMode === 'guardian' || rawCloudMode === 'student'
              ? rawCloudMode
              : undefined;
          const resolvedMode: ViewerMode | undefined =
            cloudMode ?? loadSavedViewerMode() ?? undefined;
          if (cloudMode) {
            saveSavedViewerMode(cloudMode);
            setSavedViewerMode(cloudMode);
          }
          if (savedCode && isValidAccessCodeFormat(savedCode)) {
            const codeSnap = await getDoc(doc(db, 'accessCodes', savedCode));
            if (codeSnap.exists()) {
              const cd = codeSnap.data();
              const status = String(cd.status ?? 'active');
              const expiresVal = cd.expiresAt;
              const expired =
                expiresVal instanceof Timestamp && Date.now() > expiresVal.toMillis();
              const boundUid = String(cd.boundUid ?? '');
              if (status !== 'revoked' && !expired && boundUid === signedInUser.uid) {
                const studentName = String(
                  cd.activatedStudentName ||
                    (profSnap.exists() ? profSnap.data().fullName : '') ||
                    display,
                );
                const restored: StudentCodeSession = {
                  code: savedCode,
                  studentName,
                  label: String(cd.label ?? ''),
                  deviceId: getOrCreateDeviceId(),
                  redeemedAtIso: new Date().toISOString(),
                  viewerMode: resolvedMode,
                };
                setCodeSession(restored);
                saveCodeSession(restored);
                if (resolvedMode === 'guardian') {
                  currentTabRef.current = 'level';
                  window.history.replaceState({ appTab: 'level' }, '');
                  setTab('level');
                }
                setWelcomeName(studentName);
                showToast(`أهلاً بعودتك يا ${studentName} — تم فتح المنصة تلقائياً`);
                restoredValidCode = true;
              }
            }
          }
        } catch {
          // fall through to login prompt if offline or denied
        }

        if (!restoredValidCode) {
          showToast('تم ربط حساب Google — أدخل كود الدخول الآن لفتح جميع الأقسام.');
          if (currentTabRef.current !== 'login') {
            window.history.pushState({ appTab: 'login' }, '');
            currentTabRef.current = 'login';
          }
          setTab('login');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    } catch {
      showToast('تعذر إكمال تسجيل الدخول. حاول مرة أخرى.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleOpenRegistration = () => {
    setAuthMenuOpen(false);
    setRegModalOpen(true);
  };

  const handleSelectViewerMode = (mode: ViewerMode) => {
    saveSavedViewerMode(mode);
    setSavedViewerMode(mode);
    if (user && !isAdmin && !profile?.viewerMode) {
      void updateDoc(doc(db, 'users', user.uid), {
        viewerMode: mode,
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // ignore if already set
      });
      setProfile((prev) => (prev ? { ...prev, viewerMode: mode } : prev));
    }
    if (!codeSession) return;
    const updated: StudentCodeSession = {
      ...codeSession,
      viewerMode: mode,
    };
    setCodeSession(updated);
    saveCodeSession(updated);
    setWelcomeName(updated.studentName);
    if (mode === 'guardian') {
      currentTabRef.current = 'level';
      window.history.pushState({ appTab: 'level' }, '');
      setTab('level');
      showToast('تم حفظ اختيارك: ولي أمر — يُعرض لك مستوى الطالب ودردشة المدرس فقط.');
    } else {
      showToast(`أهلاً بك يا ${updated.studentName}`);
    }
  };

  const handleCodeSessionSuccess = (session: StudentCodeSession) => {
    const mode = session.viewerMode ?? savedViewerMode ?? profile?.viewerMode ?? undefined;
    if (mode) {
      saveSavedViewerMode(mode);
      setSavedViewerMode(mode);
    }
    const merged: StudentCodeSession = {
      ...session,
      viewerMode: mode,
    };
    setCodeSession(merged);
    saveCodeSession(merged);
    if (user && !isAdmin) {
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              activeCode: merged.code,
              viewerMode: prev.viewerMode ?? mode,
            }
          : prev,
      );
    }
    if (mode === 'guardian') {
      setWelcomeName(merged.studentName);
      currentTabRef.current = 'level';
      window.history.pushState({ appTab: 'level' }, '');
      setTab('level');
      showToast('تم الدخول بصفة ولي أمر — مستوى الطالب ودردشة المدرس فقط.');
    } else if (mode === 'student') {
      setWelcomeName(merged.studentName);
      showToast(`أهلاً بك يا ${merged.studentName}`);
    }
  };

  const handleClearCodeSession = () => {
    setCodeSession(null);
    saveCodeSession(null);
    setAuthMenuOpen(false);
    showToast('تم تسجيل الخروج من جلسة الكود');
  };

  const handleCompleteRegistration = async (
    registeredUser: User,
    data: StudentRegistrationData,
  ) => {
    const uid = registeredUser.uid;
    const displayName = clampText(data.fullName, FIELD_LIMITS.DISPLAY_NAME_MAX);
    const fullName = clampText(data.fullName, FIELD_LIMITS.FULL_NAME_MAX);
    const phoneNumber = clampText(data.phoneNumber, FIELD_LIMITS.PHONE_MAX);
    const guardianName = clampText(
      data.guardianName,
      FIELD_LIMITS.GUARDIAN_NAME_MAX,
    );
    const guardianPhone = clampText(data.guardianPhone, FIELD_LIMITS.PHONE_MAX);
    const email = registeredUser.email
      ? clampText(registeredUser.email, FIELD_LIMITS.EMAIL_MAX)
      : '';
    const ref = doc(db, 'users', uid);
    const path = `users/${uid}`;

    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, {
          displayName,
          fullName,
          phoneNumber,
          guardianName,
          guardianPhone,
          phoneVerified: data.phoneVerified,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          uid,
          displayName,
          email,
          role: 'student',
          fullName,
          phoneNumber,
          guardianName,
          guardianPhone,
          phoneVerified: data.phoneVerified,
          targetAverage: 95,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setProfile({
        uid,
        displayName,
        email,
        role: 'student',
        fullName,
        phoneNumber,
        guardianName,
        guardianPhone,
        phoneVerified: data.phoneVerified,
        schoolName: profile?.schoolName,
        targetAverage: profile?.targetAverage ?? 95,
      });
      showToast(
        data.phoneVerified
          ? 'تم التحقق من رقمك وحفظ بيانات الطالب بنجاح'
          : 'تم حفظ بيانات الطالب بنجاح',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleSignOut = async () => {
    if (user && localSessionIdRef.current) {
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          activeSessionId: '',
          activeDeviceId: '',
          updatedAt: serverTimestamp(),
        });
      } catch {
        // ignore if offline or already revoked
      }
    }
    localSessionIdRef.current = null;
    saveLocalSessionId(null);
    setSessionEvictedMessage(null);
    await signOutUser();
    setCodeSession(null);
    saveCodeSession(null);
    setAuthMenuOpen(false);
    showToast('تم تسجيل الخروج');
  };

  const persistGuest = (partial: Partial<GuestState>) => {
    saveGuestState({
      progressMap: partial.progressMap ?? progressMap,
      attempts: partial.attempts ?? attempts,
    });
  };

  const handleToggleLessonComplete = async (lesson: BioLesson) => {
    const prev = progressMap[lesson.id];
    const nextCompleted = !prev?.completed;
    const note = clampText(prev?.note ?? '', FIELD_LIMITS.NOTE_MAX);
    const updated: LessonProgressRecord = {
      userId: user?.uid ?? 'guest',
      lessonId: lesson.id,
      subjectId: 'biology',
      completed: nextCompleted,
      note,
      updatedAtIso: new Date().toISOString(),
    };
    const nextMap = { ...progressMap, [lesson.id]: updated };
    setProgressMap(nextMap);

    if (!user) {
      persistGuest({ progressMap: nextMap });
      showToast(nextCompleted ? 'تم تسجيل إكمال المحاضرة' : 'أُزيلت علامة الإكمال');
      return;
    }

    const path = `users/${user.uid}/progress/${lesson.id}`;
    try {
      const ref = doc(db, 'users', user.uid, 'progress', lesson.id);
      if (prev) {
        await updateDoc(ref, {
          completed: nextCompleted,
          note,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          userId: user.uid,
          lessonId: lesson.id,
          subjectId: 'biology',
          completed: nextCompleted,
          note,
          updatedAt: serverTimestamp(),
        });
      }
      showToast(nextCompleted ? 'تم حفظ إكمال المحاضرة' : 'تم تحديث الحالة');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleSaveLessonNote = async (lesson: BioLesson, note: string) => {
    const cleanNote = note.trim().slice(0, FIELD_LIMITS.NOTE_MAX);
    const prev = progressMap[lesson.id];
    const completed = prev?.completed ?? false;
    const updated: LessonProgressRecord = {
      userId: user?.uid ?? 'guest',
      lessonId: lesson.id,
      subjectId: 'biology',
      completed,
      note: cleanNote,
      updatedAtIso: new Date().toISOString(),
    };
    const nextMap = { ...progressMap, [lesson.id]: updated };
    setProgressMap(nextMap);

    if (!user) {
      persistGuest({ progressMap: nextMap });
      return;
    }

    const path = `users/${user.uid}/progress/${lesson.id}`;
    try {
      const ref = doc(db, 'users', user.uid, 'progress', lesson.id);
      if (prev) {
        await updateDoc(ref, {
          completed,
          note: cleanNote,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          userId: user.uid,
          lessonId: lesson.id,
          subjectId: 'biology',
          completed,
          note: cleanNote,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleSubmitExamAttempt = async (payload: {
    exam: BioExam;
    score: number;
    correctCount: number;
    durationSeconds: number;
  }) => {
    const percentage = Math.round(
      (payload.score / payload.exam.totalPoints) * 100,
    );
    const attemptId = sanitizeId(`att_${payload.exam.id}_${Date.now()}`);
    const localRecord: ExamAttemptRecord = {
      id: attemptId,
      userId: user?.uid ?? 'guest',
      examId: payload.exam.id,
      subjectId: 'biology',
      examTitle: clampText(payload.exam.title, FIELD_LIMITS.EXAM_TITLE_MAX),
      score: payload.score,
      totalPoints: payload.exam.totalPoints,
      percentage,
      correctCount: payload.correctCount,
      totalQuestions: payload.exam.questions.length,
      durationSeconds: payload.durationSeconds,
      status: 'submitted',
      submittedAtIso: new Date().toISOString(),
    };
    const nextAttempts = [localRecord, ...attempts];
    setAttempts(nextAttempts);

    if (!user) {
      persistGuest({ attempts: nextAttempts });
      if (percentage < 80) {
        showToast('درجتك أقل من 80% — اربط حساب Google ليصل التنبيه تلقائياً للأستاذ وولي الأمر.');
      }
      return;
    }

    const path = `users/${user.uid}/examAttempts/${attemptId}`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'examAttempts', attemptId), {
        userId: user.uid,
        examId: payload.exam.id,
        subjectId: 'biology',
        examTitle: clampText(payload.exam.title, FIELD_LIMITS.EXAM_TITLE_MAX),
        score: payload.score,
        totalPoints: payload.exam.totalPoints,
        percentage,
        correctCount: payload.correctCount,
        totalQuestions: payload.exam.questions.length,
        durationSeconds: payload.durationSeconds,
        status: 'submitted',
        submittedAt: serverTimestamp(),
      });

      if (percentage < 80) {
        const studentName = clampText(
          codeSession?.studentName ||
            profile?.fullName ||
            profile?.displayName ||
            user.displayName ||
            'طالب',
          FIELD_LIMITS.DISPLAY_NAME_MAX,
        );
        const examTitle = clampText(payload.exam.title, FIELD_LIMITS.EXAM_TITLE_MAX);
        const message = clampText(
          `تنبيه: حصل الطالب ${studentName} على ${payload.score}/${payload.exam.totalPoints} (${percentage}%) في اختبار «${examTitle}» (أقل من 80%).`,
          300,
        );
        const notifId = sanitizeId(
          `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        );
        try {
          await setDoc(doc(db, 'notifications', notifId), {
            studentId: user.uid,
            studentName,
            examId: sanitizeId(payload.exam.id),
            examTitle,
            score: payload.score,
            totalPoints: payload.exam.totalPoints,
            percentage,
            type: 'low_score',
            message,
            readByAdmin: false,
            readByGuardian: false,
            createdAt: serverTimestamp(),
          });
        } catch (notifErr) {
          console.warn('Low-score notification write warning:', notifErr);
        }
        showToast('درجتك أقل من 80% — تم إرسال تنبيه تلقائي للأستاذ وولي الأمر.');
      } else {
        showToast('تم حفظ درجتك في مستوى الطالب');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleSaveProfile = async (
    schoolName: string,
    targetAverage: number,
  ) => {
    if (!user || !profile) return;
    const cleanSchool = clampText(schoolName, FIELD_LIMITS.SCHOOL_NAME_MAX);
    const path = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: profile.displayName,
        schoolName: cleanSchool,
        targetAverage,
        updatedAt: serverTimestamp(),
      });
      setProfile({ ...profile, schoolName: cleanSchool, targetAverage });
      showToast('تم تحديث الهدف الدراسي');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Real Firestore private 1-on-1 Teacher Chat send
  const handleSendChatMessage = async (
    studentId: string,
    studentName: string,
    text: string,
  ) => {
    if (!user) return;
    const role: 'student' | 'teacher' = isAdmin ? 'teacher' : 'student';
    const cleanText = clampText(text, FIELD_LIMITS.CHAT_MESSAGE_MAX);
    const preview = clampText(cleanText, FIELD_LIMITS.CHAT_PREVIEW_MAX);
    const senderName = isAdmin
      ? 'الأستاذ علي غالب'
      : clampText(
          profile?.displayName || user.displayName || 'طالب',
          FIELD_LIMITS.DISPLAY_NAME_MAX,
        );
    const threadRef = doc(db, 'chatThreads', studentId);
    const msgId = sanitizeId(`msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    const msgRef = doc(db, 'chatThreads', studentId, 'messages', msgId);

    try {
      const threadSnap = await getDoc(threadRef);
      const batch = writeBatch(db);
      if (threadSnap.exists()) {
        batch.update(threadRef, {
          lastMessage: preview,
          lastSenderRole: role,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(threadRef, {
          studentId,
          studentName: clampText(studentName, FIELD_LIMITS.DISPLAY_NAME_MAX),
          lastMessage: preview,
          lastSenderRole: role,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(msgRef, {
        studentId,
        senderId: user.uid,
        senderName,
        senderRole: role,
        text: cleanText,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `chatThreads/${studentId}`);
    }
  };

  const handleCreateLecture = async (input: NewLectureInput) => {
    if (!user || !isAdmin) return;
    const lectureId = sanitizeId(
      `lec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    );
    const path = `lectures/${lectureId}`;
    const cleanTitle = clampText(input.title, FIELD_LIMITS.LECTURE_TITLE_MAX);
    const cleanChapterNumber = Math.min(20, Math.max(1, Number(input.chapterNumber) || 1));
    const cleanChapterTitle = clampText(
      input.chapterTitle || 'الخلية',
      FIELD_LIMITS.LECTURE_CHAPTER_MAX,
    );
    const cleanTopic = clampText(input.topic, FIELD_LIMITS.LECTURE_TOPIC_MAX);
    const cleanPageRange = clampText(input.pageRange, FIELD_LIMITS.LECTURE_PAGE_MAX);
    const cleanSummary = clampText(input.summary, FIELD_LIMITS.LECTURE_SUMMARY_MAX);
    const cleanPoints = input.keyPoints
      .slice(0, FIELD_LIMITS.LECTURE_POINTS_MAX)
      .map((p) => String(p).trim())
      .filter(Boolean);
    const cleanTip = clampText(input.ministerialTip, FIELD_LIMITS.LECTURE_TIP_MAX);
    const cleanVideoUrl = clampText(input.videoUrl, FIELD_LIMITS.LECTURE_VIDEO_MAX);
    try {
      await setDoc(doc(db, 'lectures', lectureId), {
        title: cleanTitle,
        chapterNumber: cleanChapterNumber,
        chapterTitle: cleanChapterTitle,
        topic: cleanTopic,
        pageRange: cleanPageRange,
        summary: cleanSummary,
        keyPoints: cleanPoints,
        ministerialTip: cleanTip,
        videoUrl: cleanVideoUrl,
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setLectures((prev) => [
        {
          id: lectureId,
          chapterNumber: cleanChapterNumber,
          chapterTitle: cleanChapterTitle,
          topic: cleanTopic,
          title: cleanTitle,
          pageRange: cleanPageRange,
          summary: cleanSummary,
          keyPoints: cleanPoints,
          ministerialTip: cleanTip,
          videoUrl: cleanVideoUrl,
          createdAtIso: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast('تمت إضافة المحاضرة بنجاح');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleDeleteLecture = async (lectureId: string) => {
    if (!user || !isAdmin) return;
    const path = `lectures/${lectureId}`;
    try {
      await deleteDoc(doc(db, 'lectures', lectureId));
      setLectures((prev) => prev.filter((l) => l.id !== lectureId));
      showToast('تم حذف المحاضرة');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleCreateExam = async (input: NewExamInput) => {
    if (!user || !isAdmin) return;
    const examId = sanitizeId(
      `ex_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    );
    const path = `exams/${examId}`;
    const cleanTitle = clampText(input.title, FIELD_LIMITS.EXAM_TITLE_MAX);
    const cleanChapter = clampText(
      input.chapterLabel || 'الأحياء',
      FIELD_LIMITS.EXAM_CHAPTER_MAX,
    );
    const cleanDuration = Math.min(240, Math.max(1, Number(input.durationMinutes) || 15));
    const cleanTotal = Math.min(200, Math.max(1, Number(input.totalPoints) || 10));
    const cleanDesc = clampText(input.description, FIELD_LIMITS.EXAM_DESC_MAX);
    const cleanQuestions = input.questions.slice(0, 50).map((q, idx) => ({
      id: sanitizeId(q.id || `q_${idx}`),
      text: clampText(q.text, FIELD_LIMITS.EXAM_QUESTION_MAX),
      options: q.options
        .slice(0, 4)
        .map((o) => clampText(o, FIELD_LIMITS.EXAM_OPTION_MAX)),
      correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
      points: Math.min(100, Math.max(1, Number(q.points) || 10)),
      explanation: clampText(q.explanation, FIELD_LIMITS.EXAM_EXPLANATION_MAX),
      source: clampText(q.source || 'الأستاذ علي غالب', FIELD_LIMITS.EXAM_SOURCE_MAX),
    }));
    try {
      await setDoc(doc(db, 'exams', examId), {
        title: cleanTitle,
        chapterLabel: cleanChapter,
        durationMinutes: cleanDuration,
        totalPoints: cleanTotal,
        examType: input.examType,
        description: cleanDesc,
        questions: cleanQuestions,
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCustomExams((prev) => [
        {
          id: examId,
          title: cleanTitle,
          chapterLabel: cleanChapter,
          durationMinutes: cleanDuration,
          totalPoints: cleanTotal,
          examType: input.examType,
          description: cleanDesc,
          questions: cleanQuestions,
        },
        ...prev,
      ]);
      showToast('تم نشر الاختبار بنجاح');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleDeleteExam = async (examId: string) => {
    if (!user || !isAdmin) return;
    const path = `exams/${examId}`;
    try {
      await deleteDoc(doc(db, 'exams', examId));
      setCustomExams((prev) => prev.filter((e) => e.id !== examId));
      showToast('تم حذف الاختبار');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleCreatePaperExam = async (input: NewPaperExamInput) => {
    if (!user || !isAdmin) return;
    const examId = sanitizeId(
      `pex_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    );
    const path = `paperExams/${examId}`;
    const cleanTitle = clampText(input.title, FIELD_LIMITS.EXAM_TITLE_MAX);
    const cleanChapter = clampText(
      input.chapterLabel || 'الأحياء',
      FIELD_LIMITS.EXAM_CHAPTER_MAX,
    );
    const cleanDuration = Math.min(240, Math.max(1, Number(input.durationMinutes) || 45));
    const cleanTotal = Math.min(200, Math.max(1, Number(input.totalPoints) || 20));
    const cleanQuestions = clampText(input.questionsText, FIELD_LIMITS.PAPER_QUESTIONS_MAX);
    const cleanAnswer = clampText(input.modelAnswer, FIELD_LIMITS.PAPER_MODEL_ANSWER_MAX);
    const cleanInstructions = clampText(input.instructions, FIELD_LIMITS.PAPER_INSTRUCTIONS_MAX);
    try {
      await setDoc(doc(db, 'paperExams', examId), {
        title: cleanTitle,
        chapterLabel: cleanChapter,
        durationMinutes: cleanDuration,
        totalPoints: cleanTotal,
        questionsText: cleanQuestions,
        modelAnswer: cleanAnswer,
        instructions: cleanInstructions,
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setPaperExams((prev) => [
        {
          id: examId,
          title: cleanTitle,
          chapterLabel: cleanChapter,
          durationMinutes: cleanDuration,
          totalPoints: cleanTotal,
          questionsText: cleanQuestions,
          modelAnswer: cleanAnswer,
          instructions: cleanInstructions,
          authorId: user.uid,
          createdAtIso: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast('تم نشر الامتحان الورقي بنجاح');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleDeletePaperExam = async (examId: string) => {
    if (!user || !isAdmin) return;
    const path = `paperExams/${examId}`;
    try {
      await deleteDoc(doc(db, 'paperExams', examId));
      setPaperExams((prev) => prev.filter((e) => e.id !== examId));
      showToast('تم حذف الامتحان الورقي');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleSavePaperSubmission = async (payload: {
    exam: PaperExamRecord;
    grade: NormalizedPaperGrade;
    imageFileName: string;
  }) => {
    const submissionId = sanitizeId(
      `psub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    );
    const studentName = clampText(
      codeSession?.studentName ||
        profile?.fullName ||
        profile?.displayName ||
        user?.displayName ||
        'طالب',
      FIELD_LIMITS.DISPLAY_NAME_MAX,
    );
    const clampedTotal = Math.min(200, Math.max(1, payload.grade.totalPoints));
    const clampedScore = Math.min(clampedTotal, Math.max(0, payload.grade.score));
    const clampedPct = Math.min(100, Math.max(0, payload.grade.percentage));
    const compactFeedback = clampText(payload.grade.overallFeedback, 600);
    const compactStrengths = clampText(payload.grade.strengths, 300);
    const compactImprovements = clampText(payload.grade.improvements, 300);
    const compactGrades = payload.grade.questionGrades.slice(0, 25);

    const localSub: PaperSubmissionRecord = {
      id: submissionId,
      examId: sanitizeId(payload.exam.id),
      examTitle: clampText(payload.exam.title, FIELD_LIMITS.EXAM_TITLE_MAX),
      studentId: user?.uid ?? 'guest',
      studentName,
      score: clampedScore,
      totalPoints: clampedTotal,
      percentage: clampedPct,
      overallFeedback: compactFeedback,
      strengths: compactStrengths,
      improvements: compactImprovements,
      questionGrades: compactGrades,
      teacherNote: '',
      reviewedByTeacher: false,
      imageFileName: '',
      submittedAtIso: new Date().toISOString(),
    };

    if (!user) {
      setPaperSubmissions((prev) => [localSub, ...prev]);
      showToast('تم حفظ النتيجة مؤقتاً — اربط حساب Google لإرسالها للأستاذ رسمياً.');
      return;
    }

    const path = `paperSubmissions/${submissionId}`;
    try {
      await setDoc(doc(db, 'paperSubmissions', submissionId), {
        examId: localSub.examId,
        examTitle: localSub.examTitle,
        studentId: user.uid,
        studentName,
        score: clampedScore,
        totalPoints: clampedTotal,
        percentage: clampedPct,
        overallFeedback: compactFeedback,
        strengths: compactStrengths,
        improvements: compactImprovements,
        questionGrades: compactGrades,
        teacherNote: '',
        reviewedByTeacher: false,
        imageFileName: '',
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setPaperSubmissions((prev) => [localSub, ...prev]);

      if (clampedPct < 80) {
        const examTitle = localSub.examTitle;
        const message = clampText(
          `تنبيه: حصل الطالب ${studentName} على ${clampedScore}/${clampedTotal} (${clampedPct}%) في الامتحان الورقي «${examTitle}» (أقل من 80%).`,
          300,
        );
        const notifId = sanitizeId(
          `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        );
        try {
          await setDoc(doc(db, 'notifications', notifId), {
            studentId: user.uid,
            studentName,
            examId: localSub.examId,
            examTitle,
            score: clampedScore,
            totalPoints: clampedTotal,
            percentage: clampedPct,
            type: 'low_score',
            message,
            readByAdmin: false,
            readByGuardian: false,
            createdAt: serverTimestamp(),
          });
        } catch (notifErr) {
          console.warn('Paper low-score notification write warning:', notifErr);
        }
        showToast('تم إرسال الدرجة للأستاذ بدون حفظ الصورة — وأُرسل تنبيه لأن الدرجة أقل من 80%.');
      } else {
        showToast('تم إرسال الدرجة للأستاذ بنجاح (لم تُحفظ صورة الورقة)');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleReviewPaperSubmission = async (payload: {
    submission: PaperSubmissionRecord;
    score: number;
    teacherNote: string;
  }) => {
    if (!user || !isAdmin) return;
    const total = Math.max(1, payload.submission.totalPoints);
    const nextScore = Math.min(total, Math.max(0, Math.round(payload.score * 2) / 2));
    const nextPercentage = Math.min(100, Math.max(0, Math.round((nextScore / total) * 100)));
    const cleanNote = clampText(payload.teacherNote, FIELD_LIMITS.PAPER_NOTE_MAX);
    const path = `paperSubmissions/${payload.submission.id}`;
    try {
      await updateDoc(doc(db, 'paperSubmissions', payload.submission.id), {
        score: nextScore,
        percentage: nextPercentage,
        teacherNote: cleanNote,
        reviewedByTeacher: true,
        updatedAt: serverTimestamp(),
      });
      setPaperSubmissions((prev) =>
        prev.map((s) =>
          s.id === payload.submission.id
            ? {
                ...s,
                score: nextScore,
                percentage: nextPercentage,
                teacherNote: cleanNote,
                reviewedByTeacher: true,
              }
            : s,
        ),
      );
      showToast('تم اعتماد المراجعة وتحديث الدرجة');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeletePaperSubmission = async (submissionId: string) => {
    if (!user || !isAdmin) return;
    const path = `paperSubmissions/${submissionId}`;
    try {
      await deleteDoc(doc(db, 'paperSubmissions', submissionId));
      setPaperSubmissions((prev) => prev.filter((s) => s.id !== submissionId));
      showToast('تم حذف التسليم');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const allExams: BioExam[] = [...customExams, ...BIO_EXAMS];
  const customExamIds = new Set(customExams.map((e) => e.id));

  const navigate = (nextTab: AppTab) => {
    if (!hasAppAccess && nextTab !== 'hub' && nextTab !== 'login') {
      showToast('أدخل كود الدخول أولاً لفتح جميع أقسام المنصة');
      if (currentTabRef.current !== 'login') {
        window.history.pushState({ appTab: 'login' }, '');
        currentTabRef.current = 'login';
      }
      setTab('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (isGuardianMode && !GUARDIAN_ALLOWED_TABS.includes(nextTab)) {
      showToast('وضع ولي الأمر يعرض مستوى الطالب ودردشة المدرس فقط.');
      if (currentTabRef.current !== 'level') {
        window.history.pushState({ appTab: 'level' }, '');
        currentTabRef.current = 'level';
      }
      setTab('level');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nextTab !== currentTabRef.current) {
      window.history.pushState({ appTab: nextTab }, '');
      currentTabRef.current = nextTab;
    }
    setTab(nextTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const allTabs: {
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: typeof FileText;
  }[] = [
    { id: 'hub', label: 'الأقسام', mobileLabel: 'الأقسام', icon: LayoutGrid },
    { id: 'ministerial', label: 'الوزاريات', mobileLabel: 'الوزاريات', icon: FileText },
    { id: 'topics', label: 'المواضيع', mobileLabel: 'الموضوع', icon: Layers },
    { id: 'types', label: 'الأنواع', mobileLabel: 'النوع', icon: ListFilter },
    { id: 'exams', label: 'الاختبارات', mobileLabel: 'الاختبارات', icon: ClipboardCheck },
    { id: 'paperExams', label: 'الورقي', mobileLabel: 'الورقي', icon: FileScan },
    { id: 'level', label: 'المستوى', mobileLabel: 'المستوى', icon: TrendingUp },
    { id: 'lectures', label: 'المحاضرات', mobileLabel: 'المحاضرات', icon: BookOpen },
    { id: 'diagrams', label: 'الرسومات', mobileLabel: 'الرسومات', icon: ImageIcon },
    { id: 'chat', label: 'الدردشة', mobileLabel: 'الدردشة', icon: MessageSquare },
    ...(isAdmin
      ? [{ id: 'codes' as AppTab, label: 'الكودات', mobileLabel: 'الكودات', icon: KeyRound }]
      : []),
    { id: 'login', label: 'الدخول', mobileLabel: 'الدخول', icon: KeyRound },
  ];

  const tabs = isGuardianMode
    ? allTabs.filter((t) => GUARDIAN_ALLOWED_TABS.includes(t.id))
    : allTabs;

  const mobileTabs = isGuardianMode
    ? tabs
    : tabs.filter((t) =>
        ['hub', 'ministerial', 'diagrams', 'lectures', 'login'].includes(t.id),
      );

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FF] dark:bg-[#0B0E23] text-[#1E1B4B] dark:text-[#EEF2FF]">
      {/* Light Indigo Starry Header Bar (Strict 3 Zones) */}
      <header className="starry-indigo-bar sticky top-0 z-40 h-16 border-b border-[#C7D2FE] dark:border-[#312E81] relative">
        {/* Decorative delicate stars in header background */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <StarMark className="absolute top-2.5 right-[18%] h-2.5 w-2.5 text-white/90" />
          <StarMark className="absolute bottom-2 right-[38%] h-2 w-2 text-[#6366F1]/55 dark:text-[#C7D2FE]/70" />
          <StarMark className="absolute top-2 left-[28%] h-2.5 w-2.5 text-white/85" />
          <StarMark className="absolute bottom-2.5 left-[14%] h-2 w-2 text-[#4F46E5]/50 dark:text-[#A5B4FC]/70" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-6">
          {/* Zone 1: Brand Wordmark only (no portrait photo!) */}
          <button
            type="button"
            onClick={() => navigate('hub')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#1E1B4B] dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            أستاذ علي غالب
          </button>

          {/* Zone 2: Single-line Tabs (Desktop lg+) */}
          <nav
            aria-label="أقسام المنصة"
            className="hidden lg:flex items-center gap-0.5 text-[11px] xl:text-xs font-semibold"
          >
            {tabs.map((item) => {
              const active = tab === item.id;
              const locked = !hasAppAccess && item.id !== 'hub' && item.id !== 'login';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`inline-flex items-center gap-1 px-1.5 xl:px-2 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/90 dark:bg-[#0B0E23]/85 text-[#312E81] dark:text-[#E0E7FF] shadow-sm border border-[#A5B4FC]/70 dark:border-[#6366F1]/60'
                      : 'text-[#312E81]/85 dark:text-[#E0E7FF]/85 hover:bg-white/50 dark:hover:bg-white/10'
                  } ${locked ? 'opacity-75' : ''}`}
                >
                  {active && (
                    <StarMark className="h-3 w-3 text-[#6366F1] dark:text-[#A5B4FC]" />
                  )}
                  {locked && <Lock className="h-3 w-3 opacity-80" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Notification Bell (Admin & Guardian) + Single Primary Auth Action */}
          <div className="flex items-center gap-2 shrink-0">
            {user && (isAdmin || isGuardianMode) && (
              <NotificationsBell
                userId={user.uid}
                isAdmin={isAdmin}
                onNavigate={navigate}
                onNewAlertToast={showToast}
              />
            )}
            <div className="relative shrink-0">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => setAuthMenuOpen((v) => !v)}
                  className="px-4 py-2 rounded-lg bg-[#312E81] dark:bg-[#E0E7FF] text-xs font-semibold text-white dark:text-[#1E1B4B] hover:bg-[#1E1B4B] transition-colors whitespace-nowrap shrink-0 max-w-[155px] truncate cursor-pointer"
                >
                  {getAdminDisplayName(user.email) || profile?.displayName || user.displayName || 'حسابي'}
                </button>
                {authMenuOpen && (
                  <div className="absolute left-0 mt-2 w-60 rounded-xl bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#312E81] shadow-lg p-2 z-50">
                    <div className="px-3 py-2 border-b border-[#EEF2FF] dark:border-[#272B57] mb-1">
                      <p className="text-xs font-semibold text-[#1E1B4B] dark:text-white truncate">
                        {getAdminDisplayName(user.email) || profile?.fullName || profile?.displayName || user.displayName}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate font-mono-nums">
                        {profile?.phoneNumber || user.email || ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMenuOpen(false);
                        navigate('login');
                      }}
                      className="w-full flex items-center gap-2 text-right px-3 py-2 text-xs text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] rounded-lg cursor-pointer"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      بوابة تسجيل الدخول
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMenuOpen(false);
                          navigate('codes');
                        }}
                        className="w-full flex items-center gap-2 text-right px-3 py-2 text-xs text-[#4338CA] dark:text-[#A5B4FC] font-semibold hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] rounded-lg cursor-pointer"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        منشئ الكودات
                      </button>
                    )}
                    {!isAdmin && (
                      <button
                        type="button"
                        onClick={handleOpenRegistration}
                        className="w-full flex items-center gap-2 text-right px-3 py-2 text-xs text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] rounded-lg cursor-pointer"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        بيانات الطالب وولي الأمر
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="w-full flex items-center gap-2 text-right px-3 py-2 text-xs text-[#DC2626] dark:text-[#F87171] hover:bg-[#DC2626]/10 rounded-lg cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      تسجيل الخروج
                    </button>
                  </div>
                )}
              </>
            ) : codeSession ? (
              <>
                <button
                  type="button"
                  onClick={() => setAuthMenuOpen((v) => !v)}
                  className="px-4 py-2 rounded-lg bg-[#312E81] dark:bg-[#E0E7FF] text-xs font-semibold text-white dark:text-[#1E1B4B] hover:bg-[#1E1B4B] transition-colors whitespace-nowrap shrink-0 max-w-[155px] truncate cursor-pointer"
                >
                  {codeSession.studentName}
                </button>
                {authMenuOpen && (
                  <div className="absolute left-0 mt-2 w-60 rounded-xl bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#312E81] shadow-lg p-2 z-50">
                    <div className="px-3 py-2 border-b border-[#EEF2FF] dark:border-[#272B57] mb-1">
                      <p className="text-xs font-semibold text-[#1E1B4B] dark:text-white truncate">
                        {codeSession.studentName}
                      </p>
                      <p
                        dir="ltr"
                        className="text-[11px] text-[#64748B] dark:text-slate-400 truncate font-mono-nums text-right"
                      >
                        {codeSession.code}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMenuOpen(false);
                        navigate('login');
                      }}
                      className="w-full flex items-center gap-2 text-right px-3 py-2 text-xs text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] rounded-lg cursor-pointer"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      حسابي / ربط Google
                    </button>
                    <button
                      type="button"
                      onClick={handleClearCodeSession}
                      className="w-full flex items-center gap-2 text-right px-3 py-2 text-xs text-[#DC2626] dark:text-[#F87171] hover:bg-[#DC2626]/10 rounded-lg cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      تسجيل الخروج
                    </button>
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => navigate('login')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#312E81] dark:bg-[#E0E7FF] text-xs font-semibold text-white dark:text-[#1E1B4B] hover:bg-[#1E1B4B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5" />
                تسجيل الدخول
              </button>
            )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content with smooth animation on every tab switch */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 md:py-9 pb-24 lg:pb-12">
        <div key={tab} className="tab-panel-enter">
        {tab === 'hub' && (
          <HubView
            examsCount={allExams.length}
            paperExamsCount={paperExams.length}
            lecturesCount={lectures.length}
            attemptsCount={attempts.length}
            isSignedIn={hasAppAccess}
            isAdmin={isAdmin}
            viewerMode={viewerMode}
            userLabel={
              getAdminDisplayName(user?.email) ||
              codeSession?.studentName ||
              profile?.fullName ||
              profile?.displayName ||
              user?.displayName ||
              undefined
            }
            activeCode={codeSession?.code}
            onNavigate={navigate}
          />
        )}

        {(tab === 'login' || (!hasAppAccess && tab !== 'hub')) && (
          <LoginView
            user={user}
            profile={profile}
            codeSession={codeSession}
            isAdmin={isAdmin}
            signingIn={signingIn}
            savedViewerMode={savedViewerMode}
            sessionEvictedMessage={sessionEvictedMessage}
            onDismissEvictedMessage={() => setSessionEvictedMessage(null)}
            onGoogleSignIn={handleDirectGoogleSignIn}
            onCodeSessionSuccess={handleCodeSessionSuccess}
            onClearCodeSession={handleClearCodeSession}
            onSignOut={handleSignOut}
            onOpenProfileModal={handleOpenRegistration}
            onNavigate={navigate}
          />
        )}

        {hasAppAccess && !isGuardianMode && tab === 'codes' && (
          <CodeGeneratorView
            isAdmin={isAdmin}
            adminUid={user?.uid ?? null}
            onRequireSignIn={() => navigate('login')}
          />
        )}

        {hasAppAccess && !isGuardianMode && tab === 'ministerial' && (
          <MinisterialView
            selectedSection={selectedSection}
            selectedType={selectedType}
            onResetSection={() => setSelectedSection('all')}
            onResetType={() => setSelectedType('all')}
            onOpenTopicsTab={() => navigate('topics')}
            onOpenTypesTab={() => navigate('types')}
          />
        )}

        {hasAppAccess && !isGuardianMode && tab === 'topics' && (
          <TopicsView
            selectedSection={selectedSection}
            onChooseSection={(section) => {
              setSelectedSection(section);
              navigate('ministerial');
            }}
          />
        )}

        {hasAppAccess && !isGuardianMode && tab === 'types' && (
          <QuestionTypesView
            selectedType={selectedType}
            onChooseType={(type) => {
              setSelectedType(type);
              navigate('ministerial');
            }}
          />
        )}

        {hasAppAccess && !isGuardianMode && tab === 'database' && (
          <DatabaseView
            lectures={lectures}
            attemptsCount={attempts.length}
            isAdmin={isAdmin}
            onDeleteLecture={handleDeleteLecture}
            onOpenLecturesTab={() => navigate('lectures')}
            onOpenCodesTab={() => navigate('codes')}
            onRequireSignIn={() => navigate('login')}
          />
        )}

        {hasAppAccess && !isGuardianMode && tab === 'exams' && (
          <ExamsView
            exams={allExams}
            customExamIds={customExamIds}
            attempts={attempts}
            isSignedIn={hasAppAccess}
            isAdmin={isAdmin}
            onSubmitAttempt={handleSubmitExamAttempt}
            onCreateExam={handleCreateExam}
            onDeleteExam={handleDeleteExam}
            onRequireSignIn={() => navigate('login')}
            onGoToLevel={() => navigate('level')}
          />
        )}

        {hasAppAccess && !isGuardianMode && tab === 'paperExams' && (
          <PaperExamsView
            exams={paperExams}
            submissions={paperSubmissions}
            isAdmin={isAdmin}
            isSignedIn={Boolean(user)}
            currentUserName={
              codeSession?.studentName ||
              profile?.fullName ||
              profile?.displayName ||
              user?.displayName ||
              'طالب'
            }
            onCreateExam={handleCreatePaperExam}
            onDeleteExam={handleDeletePaperExam}
            onSaveSubmission={handleSavePaperSubmission}
            onReviewSubmission={handleReviewPaperSubmission}
            onDeleteSubmission={handleDeletePaperSubmission}
          />
        )}

        {hasAppAccess && tab === 'level' && (
          <ResultsView
            profile={profile}
            isSignedIn={Boolean(user)}
            isAdmin={isAdmin}
            isGuardianMode={isGuardianMode}
            attempts={attempts}
            lessons={lectures}
            progressMap={progressMap}
            onSaveProfile={handleSaveProfile}
            onRequireSignIn={() => navigate('login')}
            onGoToExams={isGuardianMode ? undefined : () => navigate('exams')}
          />
        )}

        {hasAppAccess && !isGuardianMode && tab === 'lectures' && (
          <LecturesView
            lessons={lectures}
            progressMap={progressMap}
            isAdmin={isAdmin}
            onToggleComplete={handleToggleLessonComplete}
            onSaveNote={handleSaveLessonNote}
            onCreateLecture={handleCreateLecture}
            onDeleteLecture={handleDeleteLecture}
          />
        )}

        {hasAppAccess && !isGuardianMode && tab === 'diagrams' && <DiagramsView />}

        {hasAppAccess && tab === 'chat' && (
          <TeacherChatView
            isSignedIn={Boolean(user)}
            isAdmin={isAdmin}
            currentUserId={user?.uid ?? null}
            currentUserName={
              isGuardianMode
                ? `ولي أمر ${codeSession?.studentName || profile?.fullName || 'الطالب'}`
                : codeSession?.studentName ||
                  profile?.fullName ||
                  profile?.displayName ||
                  user?.displayName ||
                  'طالب'
            }
            onRequireSignIn={() => navigate('login')}
            onSendMessage={handleSendChatMessage}
          />
        )}
        </div>
      </main>

      {/* Clean Footer */}
      <footer className="hidden lg:block border-t border-[#E0E7FF] dark:border-[#272B57] bg-white dark:bg-[#0B0E23]">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-5 flex items-center justify-between gap-4 text-xs text-[#64748B] dark:text-slate-400">
          <p>© 2026 أستاذ علي غالب · الأحياء للصف السادس العلمي</p>
          <div className="flex items-center gap-4">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[#312E81] dark:text-[#C7D2FE] hover:underline cursor-pointer"
            >
              {darkMode ? (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  الوضع النهاري
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  الوضع الليلي
                </>
              )}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile & Tablet Light Indigo Starry Bottom Tabs (56px height) */}
      <nav
        aria-label="تبويبات الجوال"
        className={`starry-indigo-bar lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 border-t border-[#C7D2FE] dark:border-[#312E81] grid ${
          isGuardianMode ? 'grid-cols-4' : 'grid-cols-5'
        }`}
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          const locked = !hasAppAccess && item.id !== 'hub' && item.id !== 'login';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-white/75 dark:bg-[#0B0E23]/75 text-[#312E81] dark:text-white'
                  : 'text-[#312E81]/80 dark:text-[#E0E7FF]/80'
              } ${locked ? 'opacity-75' : ''}`}
            >
              <Icon className="h-4 w-4" />
              {locked && (
                <Lock className="absolute top-1.5 right-3 h-2.5 w-2.5 text-[#4338CA] dark:text-[#A5B4FC]" />
              )}
              <span className="truncate max-w-full px-0.5">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 lg:bottom-6 left-4 z-50 rounded-lg bg-[#312E81] dark:bg-[#E0E7FF] text-white dark:text-[#1E1B4B] px-4 py-2.5 text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* Student Profile Modal */}
      <StudentRegistrationModal
        open={regModalOpen}
        existingUser={user}
        initialValues={{
          fullName: profile?.fullName,
          phoneNumber: profile?.phoneNumber,
          guardianName: profile?.guardianName,
          guardianPhone: profile?.guardianPhone,
          phoneVerified: profile?.phoneVerified,
        }}
        onClose={() => setRegModalOpen(false)}
        onComplete={handleCompleteRegistration}
        onDirectGoogleSignIn={handleDirectGoogleSignIn}
        onAcquireGoogleUser={handleAcquireGoogleUser}
      />

      {/* PWA Offline Indicator */}
      <OfflineIndicator />

      {/* Drawing Entrance Splash Animation */}
      {showSplash && <DrawingSplash onDone={() => setShowSplash(false)} />}

      {/* Student Welcome Typing Animation on Login */}
      {welcomeName && (
        <WelcomeOverlay
          name={welcomeName}
          onDone={() => setWelcomeName(null)}
        />
      )}

      {/* Ask Student vs Guardian whenever a session is unlocked without a chosen mode yet */}
      <RoleSelectModal
        open={needsRoleChoice && !showSplash}
        studentName={
          codeSession?.studentName ||
          profile?.fullName ||
          profile?.displayName ||
          user?.displayName ||
          'طالب'
        }
        onSelect={handleSelectViewerMode}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
