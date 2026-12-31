import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  Timestamp,
} from 'firebase/firestore';
import {
  BookOpen,
  Calendar,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Lock,
  MessageCircle,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  MINISTERIAL_QUESTIONS,
  MINISTERIAL_SECTIONS,
  MINISTERIAL_TYPES,
} from '../data/ministerialBio';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { BioLesson, MinisterialQuestionType } from '../types';

interface RegisteredStudentRow {
  uid: string;
  displayName: string;
  fullName: string;
  phoneNumber: string;
  guardianName: string;
  guardianPhone: string;
  phoneVerified: boolean;
  email: string;
  schoolName: string;
  targetAverage: number | null;
  createdAtIso: string;
}

interface DatabaseViewProps {
  lectures: BioLesson[];
  attemptsCount: number;
  isAdmin: boolean;
  onDeleteLecture: (lectureId: string) => Promise<void>;
  onOpenLecturesTab: () => void;
  onOpenCodesTab?: () => void;
  onRequireSignIn: () => void;
}

type DbMode = 'students' | 'questions' | 'lectures';
type SmsRecipientTarget = 'student' | 'guardian' | 'both';

const SMS_TEMPLATES = [
  {
    label: 'تذكير بالامتحان',
    text: 'السلام عليكم، تذكير من أستاذ علي غالب بموعد اختبار الأحياء القادم. يرجى المراجعة والاستعداد جيداً.',
  },
  {
    label: 'محاضرة جديدة',
    text: 'السلام عليكم، تمت إضافة محاضرة جديدة في مادة الأحياء على منصة أستاذ علي غالب. بالتوفيق للجميع.',
  },
  {
    label: 'متابعة ولي الأمر',
    text: 'تحية طيبة من أستاذ علي غالب، نود إبلاغكم بمتابعة مستوى الطالب في مادة الأحياء للصف السادس العلمي.',
  },
];

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return '';
}

function sanitizeExcelText(value: string): string {
  if (!value) return '';
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function buildSmsHref(phones: string[], body: string): string {
  const cleanPhones = Array.from(
    new Set(phones.map((p) => p.replace(/[^\d+]/g, '')).filter(Boolean)),
  );
  const encodedBody = encodeURIComponent(body.trim());
  if (cleanPhones.length === 0) return '#';
  const joined = cleanPhones.join(',');
  return encodedBody ? `sms:${joined}?body=${encodedBody}` : `sms:${joined}`;
}

export function DatabaseView({
  lectures,
  attemptsCount,
  isAdmin,
  onDeleteLecture,
  onOpenLecturesTab,
  onOpenCodesTab,
  onRequireSignIn,
}: DatabaseViewProps) {
  const [mode, setMode] = useState<DbMode>(isAdmin ? 'students' : 'questions');
  const [searchQuery, setSearchQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | MinisterialQuestionType>('all');
  const [revealedAnswers, setRevealedAnswers] = useState<Set<string>>(new Set());
  const [revealedYears, setRevealedYears] = useState<Set<string>>(new Set());

  const [students, setStudents] = useState<RegisteredStudentRow[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  // Admin SMS composer state
  const [selectedUids, setSelectedUids] = useState<Set<string>>(new Set());
  const [smsTarget, setSmsTarget] = useState<SmsRecipientTarget>('student');
  const [smsBody, setSmsBody] = useState(SMS_TEMPLATES[0].text);
  const [smsNotice, setSmsNotice] = useState('');

  // Admin-only live subscription to real registered students in Firestore /users
  useEffect(() => {
    if (!isAdmin) {
      setStudents([]);
      setStudentsLoading(false);
      return;
    }

    setStudentsLoading(true);
    const studentsQuery = query(collection(db, 'users'), limit(200));
    const unsub = onSnapshot(
      studentsQuery,
      (snap) => {
        const rows: RegisteredStudentRow[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: d.id,
            displayName: String(data.displayName ?? ''),
            fullName: String(data.fullName ?? data.displayName ?? ''),
            phoneNumber: String(data.phoneNumber ?? ''),
            guardianName: String(data.guardianName ?? ''),
            guardianPhone: String(data.guardianPhone ?? ''),
            phoneVerified: Boolean(data.phoneVerified),
            email: String(data.email ?? ''),
            schoolName: String(data.schoolName ?? ''),
            targetAverage:
              typeof data.targetAverage === 'number'
                ? data.targetAverage
                : null,
            createdAtIso: toIsoString(data.createdAt),
          };
        });
        rows.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
        setStudents(rows);
        setStudentsLoading(false);
      },
      (err) => {
        setStudentsLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'users');
      },
    );
    return unsub;
  }, [isAdmin]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.displayName.toLowerCase().includes(q) ||
        s.phoneNumber.toLowerCase().includes(q) ||
        s.guardianName.toLowerCase().includes(q) ||
        s.guardianPhone.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.schoolName.toLowerCase().includes(q),
    );
  }, [students, searchQuery]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MINISTERIAL_QUESTIONS.filter((item) => {
      if (sectionFilter !== 'all' && item.section !== sectionFilter) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, sectionFilter, typeFilter]);

  const filteredLectures = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return lectures;
    return lectures.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.topic.toLowerCase().includes(q) ||
        l.chapterTitle.toLowerCase().includes(q),
    );
  }, [lectures, searchQuery]);

  const recipientPhones = useMemo(() => {
    const pool =
      selectedUids.size > 0
        ? filteredStudents.filter((s) => selectedUids.has(s.uid))
        : filteredStudents;
    const phones: string[] = [];
    for (const s of pool) {
      if (smsTarget === 'student' || smsTarget === 'both') {
        if (s.phoneNumber.trim()) phones.push(s.phoneNumber.trim());
      }
      if (smsTarget === 'guardian' || smsTarget === 'both') {
        if (s.guardianPhone.trim()) phones.push(s.guardianPhone.trim());
      }
    }
    return Array.from(new Set(phones));
  }, [filteredStudents, selectedUids, smsTarget]);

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

  const toggleStudentSelection = (uid: string) => {
    setSelectedUids((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    const allSelected =
      filteredStudents.length > 0 &&
      filteredStudents.every((s) => selectedUids.has(s.uid));
    if (allSelected) {
      setSelectedUids(new Set());
    } else {
      setSelectedUids(new Set(filteredStudents.map((s) => s.uid)));
    }
  };

  const handleDeleteStudent = async (uid: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'users', uid));
      setConfirmDeleteUid(null);
      setSelectedUids((prev) => {
        const next = new Set(prev);
        next.delete(uid);
        return next;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }
  };

  // True Arabic RTL Excel (.xlsx) Export via SheetJS
  const handleExportStudentsExcel = () => {
    const headers = [
      'ت',
      'الاسم الرباعي',
      'رقم الطالب',
      'اسم ولي الأمر',
      'رقم ولي الأمر',
      'طريقة التوثيق',
      'المدرسة',
      'الهدف الدراسي',
      'البريد الإلكتروني',
      'تاريخ التسجيل',
    ];
    const dataRows = filteredStudents.map((s, idx) => [
      idx + 1,
      sanitizeExcelText(s.fullName || s.displayName || '—'),
      sanitizeExcelText(s.phoneNumber || '—'),
      sanitizeExcelText(s.guardianName || '—'),
      sanitizeExcelText(s.guardianPhone || '—'),
      s.phoneVerified ? 'موثّق' : 'عبر حساب Google',
      sanitizeExcelText(s.schoolName || '—'),
      s.targetAverage !== null ? `${s.targetAverage}%` : '—',
      sanitizeExcelText(s.email || '—'),
      s.createdAtIso
        ? new Date(s.createdAtIso).toLocaleDateString('ar-IQ')
        : '—',
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
    worksheet['!cols'] = [
      { wch: 6 },
      { wch: 28 },
      { wch: 18 },
      { wch: 24 },
      { wch: 18 },
      { wch: 18 },
      { wch: 22 },
      { wch: 14 },
      { wch: 28 },
      { wch: 16 },
    ];
    worksheet['!views'] = [{ rightToLeft: true }];

    const workbook = XLSX.utils.book_new();
    workbook.Workbook = { Views: [{ RTL: true }] };
    XLSX.utils.book_append_sheet(workbook, worksheet, 'الطلاب المسجلون');
    XLSX.writeFile(workbook, 'قاعدة_بيانات_الطلاب.xlsx');
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setSmsNotice(label);
      window.setTimeout(() => setSmsNotice(''), 2500);
    } catch {
      setSmsNotice('تعذر النسخ التلقائي — حدّد النص وانسخه يدوياً.');
      window.setTimeout(() => setSmsNotice(''), 3000);
    }
  };

  const activeCount =
    mode === 'students'
      ? filteredStudents.length
      : mode === 'questions'
        ? filteredQuestions.length
        : filteredLectures.length;

  const allFilteredSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((s) => selectedUids.has(s.uid));

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-[#1E1B4B] dark:text-white">
          قاعدة البيانات
        </h1>
        <p className="text-sm text-[#475569] dark:text-slate-300">
          عرض جدولي موحّد لبيانات الطلاب المسجلين (خاصة بالأستاذ فقط)، والأسئلة الوزارية، والمحاضرات المضافة.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-[#E0E7FF] dark:divide-[#272B57]">
        <div className="p-5">
          <p className="text-xs text-[#64748B] dark:text-slate-400">الطلاب المسجلون</p>
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold text-[#4338CA] dark:text-[#A5B4FC] mt-1">
            {isAdmin ? students.length : 'خاص'}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#64748B] dark:text-slate-400">الأسئلة الوزارية</p>
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold text-[#1E1B4B] dark:text-white mt-1">
            {MINISTERIAL_QUESTIONS.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#64748B] dark:text-slate-400">المواضيع / الأنواع</p>
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold text-[#1E1B4B] dark:text-white mt-1">
            {MINISTERIAL_SECTIONS.length} / {MINISTERIAL_TYPES.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#64748B] dark:text-slate-400">المحاضرات / محاولاتك</p>
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold text-[#1E1B4B] dark:text-white mt-1">
            {lectures.length} / {attemptsCount}
          </p>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-xl bg-[#F5F7FF] dark:bg-[#0B0E23] p-1 border border-[#E0E7FF] dark:border-[#272B57] gap-1">
            <button
              type="button"
              onClick={() => {
                setMode('students');
                setSearchQuery('');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'students'
                  ? 'bg-[#4338CA] text-white'
                  : 'text-[#312E81] dark:text-[#C7D2FE]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              الطلاب المسجلون{isAdmin ? ` (${students.length})` : ''}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('questions');
                setSearchQuery('');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'questions'
                  ? 'bg-[#4338CA] text-white'
                  : 'text-[#312E81] dark:text-[#C7D2FE]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              الأسئلة الوزارية ({MINISTERIAL_QUESTIONS.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('lectures');
                setSearchQuery('');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'lectures'
                  ? 'bg-[#4338CA] text-white'
                  : 'text-[#312E81] dark:text-[#C7D2FE]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              المحاضرات ({lectures.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && onOpenCodesTab && (
              <button
                type="button"
                onClick={onOpenCodesTab}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#3730A3] cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5" />
                منشئ الكودات
              </button>
            )}
            {mode === 'students' && isAdmin && filteredStudents.length > 0 && (
              <button
                type="button"
                onClick={handleExportStudentsExcel}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#047857] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                تصدير ملف Excel عربي (.xlsx)
              </button>
            )}
            <span className="font-mono-nums text-xs text-[#64748B] dark:text-slate-400">
              {mode === 'students' && !isAdmin ? 'مقفل' : `نتائج العرض: ${activeCount}`}
            </span>
          </div>
        </div>

        {(mode !== 'students' || isAdmin) && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className={`${mode === 'questions' ? 'md:col-span-6' : 'md:col-span-12'} relative`}>
              <Search className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6366F1]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  mode === 'students'
                    ? 'ابحث بالاسم الرباعي أو رقم الطالب أو ولي الأمر أو المدرسة...'
                    : mode === 'questions'
                      ? 'ابحث في جدول الأسئلة...'
                      : 'ابحث في جدول المحاضرات...'
                }
                className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] pr-9 pl-3 py-2 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
              />
            </div>

            {mode === 'questions' && (
              <>
                <div className="md:col-span-3">
                  <select
                    aria-label="تصفية حسب الموضوع"
                    value={sectionFilter}
                    onChange={(e) => setSectionFilter(e.target.value)}
                    className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                  >
                    <option value="all">جميع المواضيع</option>
                    {MINISTERIAL_SECTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-3">
                  <select
                    aria-label="تصفية حسب نوع السؤال"
                    value={typeFilter}
                    onChange={(e) =>
                      setTypeFilter(e.target.value as 'all' | MinisterialQuestionType)
                    }
                    className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                  >
                    <option value="all">جميع الأنواع (11)</option>
                    {MINISTERIAL_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Mode: Registered Students Database + SMS Composer (Admin-Only PII Protected) */}
      {mode === 'students' ? (
        !isAdmin ? (
          <section className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-10 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#4338CA] dark:text-[#A5B4FC] flex items-center justify-center">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
              قاعدة بيانات الطلاب محمية
            </h2>
            <p className="text-sm text-[#475569] dark:text-slate-300 max-w-md mx-auto leading-relaxed">
              هذا القسم مخصّص لحساب الأستاذ علي غالب فقط لحماية خصوصية أسماء الطلاب وأرقام هواتفهم وأرقام أولياء الأمور.
            </p>
            <button
              type="button"
              onClick={onRequireSignIn}
              className="rounded-lg bg-[#4338CA] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3730A3] cursor-pointer"
            >
              تسجيل الدخول
            </button>
          </section>
        ) : studentsLoading ? (
          <section className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
            جاري تحميل بيانات الطلاب المسجلين...
          </section>
        ) : (
          <div className="space-y-6">
            {/* Teacher SMS Composer Panel */}
            <section className="bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#312E81] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <MessageCircle className="h-5 w-5 text-[#4338CA] dark:text-[#A5B4FC]" />
                  <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
                    إرسال رسالة SMS للطلاب وأولياء الأمور
                  </h2>
                </div>
                <span className="font-mono-nums text-xs text-[#4338CA] dark:text-[#A5B4FC] font-semibold">
                  {selectedUids.size > 0
                    ? `المحددون: ${selectedUids.size} طالب (${recipientPhones.length} رقم)`
                    : `الكل الظاهر: ${recipientPhones.length} رقم`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#475569] dark:text-slate-300">
                  إرسال إلى:
                </span>
                {(
                  [
                    { id: 'student', label: 'رقم الطالب' },
                    { id: 'guardian', label: 'رقم ولي الأمر' },
                    { id: 'both', label: 'الاثنين معاً' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSmsTarget(opt.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                      smsTarget === opt.id
                        ? 'bg-[#4338CA] text-white border-[#4338CA]'
                        : 'border-[#C7D2FE] dark:border-[#312E81] text-[#312E81] dark:text-[#C7D2FE]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#64748B] dark:text-slate-400">
                  قوالب جاهزة:
                </span>
                {SMS_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => setSmsBody(tpl.text)}
                    className="rounded-lg bg-[#EEF2FF] dark:bg-[#1E1B4B] px-3 py-1 text-xs font-medium text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#E0E7FF] cursor-pointer"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={smsBody}
                onChange={(e) => setSmsBody(e.target.value)}
                placeholder="اكتب نص رسالة SMS هنا..."
                className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-4 py-3 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {recipientPhones.length > 0 ? (
                    <a
                      href={buildSmsHref(recipientPhones, smsBody)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3730A3] transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" />
                      فتح تطبيق الرسائل SMS ({recipientPhones.length})
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 rounded-lg bg-[#94A3B8]/40 px-4 py-2 text-xs font-semibold text-[#475569] dark:text-slate-300">
                      لا توجد أرقام متاحة للإرسال
                    </span>
                  )}

                  {recipientPhones.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText(
                          recipientPhones.join(', '),
                          `تم نسخ ${recipientPhones.length} رقم هاتف`,
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7D2FE] dark:border-[#312E81] px-3 py-2 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      نسخ الأرقام
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText(smsBody, 'تم نسخ نص الرسالة')
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7D2FE] dark:border-[#312E81] px-3 py-2 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    نسخ الرسالة
                  </button>
                </div>

                {smsNotice && (
                  <span className="text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                    {smsNotice}
                  </span>
                )}
              </div>

              <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                يفتح زر SMS تطبيق الرسائل في هاتفك مباشرة مع الأرقام والنص جاهزَين؛ للإرسال الآلي الجماعي من السيرفر يلزم ربط بوابة SMS مدفوعة (مثل Twilio أو مزوّد SMS محلي).
              </p>
            </section>

            {/* Students Table */}
            {filteredStudents.length === 0 ? (
              <section className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-10 text-center space-y-2">
                <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
                  {students.length === 0
                    ? 'لا يوجد طلاب مسجلون بعد'
                    : 'لا توجد نتائج مطابقة لبحثك'}
                </h2>
                <p className="text-sm text-[#475569] dark:text-slate-300">
                  {students.length === 0
                    ? 'سيظهر هنا كل طالب حقيقي يسجّل دخوله تلقائياً مع اسمه الرباعي ورقمه وبيانات ولي أمره.'
                    : 'جرّب البحث بكلمة أو رقم مختلف.'}
                </p>
              </section>
            ) : (
              <section className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs sm:text-sm">
                    <thead className="bg-[#F5F7FF] dark:bg-[#0B0E23] text-[#475569] dark:text-slate-300 border-b border-[#E0E7FF] dark:border-[#272B57]">
                      <tr>
                        <th className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label="تحديد جميع الطلاب"
                            checked={allFilteredSelected}
                            onChange={toggleSelectAllFiltered}
                            className="h-4 w-4 accent-[#4338CA] cursor-pointer"
                          />
                        </th>
                        <th className="px-4 py-3 font-semibold">#</th>
                        <th className="px-4 py-3 font-semibold whitespace-nowrap">الاسم الرباعي</th>
                        <th className="px-4 py-3 font-semibold whitespace-nowrap">رقم الطالب</th>
                        <th className="px-4 py-3 font-semibold whitespace-nowrap">اسم ولي الأمر</th>
                        <th className="px-4 py-3 font-semibold whitespace-nowrap">رقم ولي الأمر</th>
                        <th className="px-4 py-3 font-semibold whitespace-nowrap">التوثيق</th>
                        <th className="px-4 py-3 font-semibold whitespace-nowrap">SMS مباشر</th>
                        <th className="px-4 py-3 font-semibold whitespace-nowrap">المدرسة</th>
                        <th className="px-4 py-3 font-semibold whitespace-nowrap">التسجيل</th>
                        <th className="px-4 py-3 font-semibold whitespace-nowrap">حذف</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E0E7FF] dark:divide-[#272B57]">
                      {filteredStudents.map((s, idx) => (
                        <tr key={s.uid} className="hover:bg-[#F8FAFF] dark:hover:bg-[#191E45]">
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              aria-label={`تحديد ${s.fullName || s.displayName}`}
                              checked={selectedUids.has(s.uid)}
                              onChange={() => toggleStudentSelection(s.uid)}
                              className="h-4 w-4 accent-[#4338CA] cursor-pointer"
                            />
                          </td>
                          <td className="px-4 py-3 font-mono-nums text-[#64748B] dark:text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#1E1B4B] dark:text-white whitespace-nowrap">
                            {s.fullName || s.displayName || '—'}
                          </td>
                          <td
                            dir="ltr"
                            className="px-4 py-3 font-mono-nums text-[#312E81] dark:text-[#C7D2FE] whitespace-nowrap text-right"
                          >
                            {s.phoneNumber || '—'}
                          </td>
                          <td className="px-4 py-3 text-[#475569] dark:text-slate-300 whitespace-nowrap">
                            {s.guardianName || '—'}
                          </td>
                          <td
                            dir="ltr"
                            className="px-4 py-3 font-mono-nums text-[#475569] dark:text-slate-300 whitespace-nowrap text-right"
                          >
                            {s.guardianPhone || '—'}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`text-xs font-semibold ${
                                s.phoneVerified
                                  ? 'text-[#059669] dark:text-[#34D399]'
                                  : 'text-[#64748B] dark:text-slate-400'
                              }`}
                            >
                              {s.phoneVerified ? 'موثّق' : 'Google'}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {s.phoneNumber && (
                                <a
                                  href={buildSmsHref([s.phoneNumber], smsBody)}
                                  className="rounded-md bg-[#EEF2FF] dark:bg-[#1E1B4B] px-2 py-1 text-[11px] font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#E0E7FF]"
                                >
                                  للطالب
                                </a>
                              )}
                              {s.guardianPhone && (
                                <a
                                  href={buildSmsHref([s.guardianPhone], smsBody)}
                                  className="rounded-md border border-[#C7D2FE] dark:border-[#312E81] px-2 py-1 text-[11px] font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B]"
                                >
                                  لولي الأمر
                                </a>
                              )}
                              {!s.phoneNumber && !s.guardianPhone && '—'}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[#475569] dark:text-slate-300 whitespace-nowrap">
                            {s.schoolName || '—'}
                          </td>
                          <td className="px-4 py-3 font-mono-nums text-xs text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                            {s.createdAtIso
                              ? new Date(s.createdAtIso).toLocaleDateString('ar-IQ')
                              : '—'}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {confirmDeleteUid === s.uid ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteStudent(s.uid)}
                                  className="rounded-md bg-[#DC2626] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                                >
                                  تأكيد
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUid(null)}
                                  className="rounded-md border border-[#CBD5E1] dark:border-[#334155] px-2 py-1 text-[11px] text-[#475569] dark:text-slate-300 cursor-pointer"
                                >
                                  إلغاء
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUid(s.uid)}
                                aria-label="حذف سجل الطالب"
                                className="p-1.5 rounded-lg text-[#DC2626] hover:bg-[#DC2626]/10 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )
      ) : mode === 'questions' ? (
        <section className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-[#F5F7FF] dark:bg-[#0B0E23] text-[#475569] dark:text-slate-300 border-b border-[#E0E7FF] dark:border-[#272B57]">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold min-w-[260px]">السؤال الوزاري</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">الموضوع</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">النوع</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">ص</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">السنة</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">الجواب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E7FF] dark:divide-[#272B57]">
                {filteredQuestions.map((item, idx) => {
                  const showAnswer = revealedAnswers.has(item.id);
                  const showYear = revealedYears.has(item.id);
                  return (
                    <Fragment key={item.id}>
                      <tr className="hover:bg-[#F8FAFF] dark:hover:bg-[#191E45]">
                        <td className="px-4 py-3 font-mono-nums text-[#64748B] dark:text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3 text-[#1E1B4B] dark:text-white font-medium leading-relaxed">
                          {item.question}
                        </td>
                        <td className="px-4 py-3 text-[#475569] dark:text-slate-300 whitespace-nowrap">
                          {item.section}
                        </td>
                        <td className="px-4 py-3 text-[#312E81] dark:text-[#C7D2FE] whitespace-nowrap">
                          {item.type}
                        </td>
                        <td className="px-4 py-3 font-mono-nums text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                          {item.pageNumber}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => toggleYear(item.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#C7D2FE] dark:border-[#312E81] px-2.5 py-1 text-[11px] font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] cursor-pointer"
                          >
                            <Calendar className="h-3 w-3" />
                            {showYear ? item.years : 'إظهار'}
                          </button>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => toggleAnswer(item.id)}
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                              showAnswer
                                ? 'bg-[#4338CA] text-white'
                                : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE]'
                            }`}
                          >
                            {showAnswer ? (
                              <>
                                <EyeOff className="h-3 w-3" />
                                إخفاء
                              </>
                            ) : (
                              <>
                                <Eye className="h-3 w-3" />
                                عرض
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                      {showAnswer && (
                        <tr className="bg-[#F0FDF4]/70 dark:bg-[#052E16]/35">
                          <td colSpan={7} className="px-5 py-4 space-y-2">
                            <p className="text-xs font-semibold text-[#166534] dark:text-[#86EFAC]">
                              الجواب النموذجي
                            </p>
                            <p className="text-sm text-[#1E293B] dark:text-slate-100 leading-relaxed whitespace-pre-line">
                              {item.answer}
                            </p>
                            {item.table && (
                              <div className="overflow-x-auto rounded-lg border border-[#BBF7D0] dark:border-[#14532D] bg-white dark:bg-[#0B0E23] mt-2">
                                <table className="w-full text-right text-xs">
                                  <thead className="bg-[#DCFCE7] dark:bg-[#14532D]/60 text-[#14532D] dark:text-[#BBF7D0]">
                                    <tr>
                                      {item.table.headers.map((h, hIdx) => (
                                        <th key={hIdx} className="px-3 py-2 font-semibold">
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
                                            className="px-3 py-2 text-[#1E293B] dark:text-slate-200 align-top"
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
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
                {filteredQuestions.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-10 text-center text-sm text-[#64748B] dark:text-slate-400"
                    >
                      لا توجد نتائج مطابقة للبحث.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl overflow-hidden">
          {filteredLectures.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-[#475569] dark:text-slate-300">
                لا توجد محاضرات مسجلة في قاعدة البيانات بعد.
              </p>
              <button
                type="button"
                onClick={onOpenLecturesTab}
                className="rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3730A3] cursor-pointer"
              >
                الانتقال إلى قسم المحاضرات
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm">
                <thead className="bg-[#F5F7FF] dark:bg-[#0B0E23] text-[#475569] dark:text-slate-300 border-b border-[#E0E7FF] dark:border-[#272B57]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">#</th>
                    <th className="px-4 py-3 font-semibold">عنوان المحاضرة</th>
                    <th className="px-4 py-3 font-semibold">الفصل</th>
                    <th className="px-4 py-3 font-semibold">الموضوع</th>
                    <th className="px-4 py-3 font-semibold">الصفحات</th>
                    {isAdmin && <th className="px-4 py-3 font-semibold">إجراء</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E0E7FF] dark:divide-[#272B57]">
                  {filteredLectures.map((lec, idx) => (
                    <tr key={lec.id}>
                      <td className="px-4 py-3 font-mono-nums text-[#64748B]">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#1E1B4B] dark:text-white">
                        {lec.title}
                      </td>
                      <td className="px-4 py-3 text-[#475569] dark:text-slate-300">
                        الفصل {lec.chapterNumber}: {lec.chapterTitle}
                      </td>
                      <td className="px-4 py-3 text-[#475569] dark:text-slate-300">
                        {lec.topic || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono-nums text-[#64748B]">
                        {lec.pageRange || '—'}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => void onDeleteLecture(lec.id)}
                            aria-label="حذف المحاضرة"
                            className="p-1.5 rounded-lg text-[#DC2626] hover:bg-[#DC2626]/10 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
