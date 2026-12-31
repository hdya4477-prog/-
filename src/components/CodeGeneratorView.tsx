import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Ban,
  Check,
  Clock,
  Copy,
  Download,
  KeyRound,
  Lock,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  db,
  handleFirestoreError,
  normalizePhoneE164,
  OperationType,
} from '../firebase';
import {
  clampText,
  FIELD_LIMITS,
  type AccessCodePrivateRecord,
  type AccessCodeRecord,
  type AccessCodeStatus,
} from '../types';
import { useBackClose } from '../hooks/useBackClose';
import {
  buildWhatsAppShareUrl,
  DURATION_UNIT_LABELS,
  durationToMs,
  formatExpiryDateTime,
  formatRemainingDuration,
  generateAccessCode,
  getEffectiveCodeStatus,
  isAccessCodeExpired,
  toDateTimeLocalInput,
  type DurationUnit,
  type EffectiveCodeStatus,
} from '../utils/accessCodes';

interface CodeGeneratorViewProps {
  isAdmin: boolean;
  adminUid: string | null;
  onRequireSignIn: () => void;
}

type StatusFilter = 'all' | EffectiveCodeStatus;
type ExpiryMode = 'permanent' | 'custom' | 'date';
type EditExpiryMode = 'keep' | ExpiryMode;

const EXPIRY_PRESETS: { label: string; amount: number; unit: DurationUnit }[] = [
  { label: '6 ساعات', amount: 6, unit: 'hours' },
  { label: 'يوم', amount: 1, unit: 'days' },
  { label: '3 أيام', amount: 3, unit: 'days' },
  { label: '7 أيام', amount: 7, unit: 'days' },
  { label: '30 يوم', amount: 30, unit: 'days' },
  { label: '3 أشهر', amount: 3, unit: 'months' },
  { label: 'سنة', amount: 1, unit: 'years' },
];

function toIso(val: unknown): string | null {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val) return val;
  return null;
}

function sanitizeExcelText(value: string): string {
  if (!value) return '';
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

const STATUS_BADGES: Record<
  EffectiveCodeStatus,
  { label: string; className: string }
> = {
  active: {
    label: 'متاح',
    className:
      'bg-[#DCFCE7] text-[#166534] dark:bg-[#14532D]/50 dark:text-[#86EFAC]',
  },
  used: {
    label: 'مستخدم',
    className:
      'bg-[#E0F2FE] text-[#075985] dark:bg-[#0C4A6E]/50 dark:text-[#7DD3FC]',
  },
  revoked: {
    label: 'محظور',
    className:
      'bg-[#FEE2E2] text-[#991B1B] dark:bg-[#7F1D1D]/45 dark:text-[#FCA5A5]',
  },
  expired: {
    label: 'منتهي',
    className:
      'bg-[#FEF3C7] text-[#92400E] dark:bg-[#78350F]/45 dark:text-[#FCD34D]',
  },
};

export function CodeGeneratorView({
  isAdmin,
  adminUid,
  onRequireSignIn,
}: CodeGeneratorViewProps) {
  const [codes, setCodes] = useState<AccessCodeRecord[]>([]);
  const [privateMap, setPrivateMap] = useState<Record<string, AccessCodePrivateRecord>>({});
  const [loading, setLoading] = useState(false);

  // Generator form state
  const [count, setCount] = useState(1);
  const [label, setLabel] = useState('');
  const [note, setNote] = useState('');
  const [isUnlimited, setIsUnlimited] = useState(true);
  const [maxUses, setMaxUses] = useState(1);
  const [expiryMode, setExpiryMode] = useState<ExpiryMode>('permanent');
  const [expiryAmount, setExpiryAmount] = useState<number>(30);
  const [expiryUnit, setExpiryUnit] = useState<DurationUnit>('days');
  const [expiryDateInput, setExpiryDateInput] = useState<string>(() =>
    toDateTimeLocalInput(null),
  );
  const [studentPhone, setStudentPhone] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');

  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [lastCreatedCodes, setLastCreatedCodes] = useState<string[]>([]);

  // Filters & UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDeleteCode, setConfirmDeleteCode] = useState<string | null>(null);

  // Edit code modal state
  const [editingCode, setEditingCode] = useState<AccessCodeRecord | null>(null);
  useBackClose('code-edit-modal', Boolean(editingCode), () =>
    setEditingCode(null),
  );
  const [editLabel, setEditLabel] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editIsUnlimited, setEditIsUnlimited] = useState(false);
  const [editMaxUses, setEditMaxUses] = useState(1);
  const [editExpiryMode, setEditExpiryMode] = useState<EditExpiryMode>('keep');
  const [editExpiryAmount, setEditExpiryAmount] = useState<number>(30);
  const [editExpiryUnit, setEditExpiryUnit] = useState<DurationUnit>('days');
  const [editExpiryDateInput, setEditExpiryDateInput] = useState<string>(() =>
    toDateTimeLocalInput(null),
  );
  const [editResetUsage, setEditResetUsage] = useState(false);
  const [editBlocked, setEditBlocked] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  // Live subscription (admin only)
  useEffect(() => {
    if (!isAdmin) {
      setCodes([]);
      setPrivateMap({});
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, 'accessCodes'),
      orderBy('createdAt', 'desc'),
      limit(500),
    );
    const unsubPublic = onSnapshot(
      q,
      (snap) => {
        const list: AccessCodeRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const rawStatus = String(data.status ?? 'active');
          const status: AccessCodeStatus =
            rawStatus === 'used' || rawStatus === 'revoked' ? rawStatus : 'active';
          return {
            code: d.id,
            label: String(data.label ?? ''),
            note: String(data.note ?? ''),
            status,
            maxUses: Number(data.maxUses ?? 0),
            usedCount: Number(data.usedCount ?? 0),
            activatedByDevice: String(data.activatedByDevice ?? ''),
            activatedStudentName: String(data.activatedStudentName ?? ''),
            boundUid: String(data.boundUid ?? ''),
            authorId: String(data.authorId ?? ''),
            expiresAtIso: toIso(data.expiresAt),
            lastUsedAtIso: toIso(data.lastUsedAt),
            createdAtIso: toIso(data.createdAt) ?? new Date().toISOString(),
            updatedAtIso: toIso(data.updatedAt) ?? new Date().toISOString(),
          };
        });
        setCodes(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'accessCodes');
      },
    );

    const privQuery = query(collection(db, 'accessCodesPrivate'), limit(500));
    const unsubPrivate = onSnapshot(
      privQuery,
      (snap) => {
        const map: Record<string, AccessCodePrivateRecord> = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          map[d.id] = {
            code: d.id,
            studentPhone: String(data.studentPhone ?? ''),
            guardianName: String(data.guardianName ?? ''),
            guardianPhone: String(data.guardianPhone ?? ''),
            authorId: String(data.authorId ?? ''),
            updatedAtIso: toIso(data.updatedAt) ?? '',
          };
        });
        setPrivateMap(map);
      },
      (err) => {
        console.warn('accessCodesPrivate listener warning:', err);
      },
    );

    return () => {
      unsubPublic();
      unsubPrivate();
    };
  }, [isAdmin]);

  const stats = useMemo(() => {
    let active = 0;
    let used = 0;
    let revokedOrExpired = 0;
    codes.forEach((c) => {
      const eff = getEffectiveCodeStatus(c);
      if (eff === 'active') active += 1;
      else if (eff === 'used') used += 1;
      else revokedOrExpired += 1;
    });
    return { total: codes.length, active, used, revokedOrExpired };
  }, [codes]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return codes.filter((c) => {
      const eff = getEffectiveCodeStatus(c);
      if (statusFilter !== 'all' && eff !== statusFilter) return false;
      if (!q) return true;
      const priv = privateMap[c.code];
      return (
        c.code.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q) ||
        c.note.toLowerCase().includes(q) ||
        c.activatedStudentName.toLowerCase().includes(q) ||
        (priv?.studentPhone ?? '').includes(q) ||
        (priv?.guardianName ?? '').toLowerCase().includes(q)
      );
    });
  }, [codes, privateMap, statusFilter, searchQuery]);

  const handleCopy = async (text: string, key: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setNotice(msg);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      setErrorMsg('تعذر النسخ التلقائي. انسخ الكود يدوياً.');
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !adminUid) return;

    setErrorMsg('');
    setNotice('');

    const qty = Math.min(500, Math.max(1, Math.floor(Number(count) || 1)));
    const uses = isUnlimited
      ? 0
      : Math.min(500, Math.max(1, Math.floor(Number(maxUses) || 1)));
    const cleanLabel = clampText(label, FIELD_LIMITS.CODE_LABEL_MAX);
    const cleanNote = clampText(note, FIELD_LIMITS.CODE_NOTE_MAX);

    let normalizedStudentPhone = '';
    let normalizedGuardianPhone = '';
    if (qty === 1 && studentPhone.trim()) {
      const parsed = normalizePhoneE164(studentPhone);
      if (!parsed) {
        setErrorMsg('رقم هاتف الطالب غير صحيح (مثال: 07701234567).');
        return;
      }
      normalizedStudentPhone = parsed;
    }
    if (qty === 1 && guardianPhone.trim()) {
      const parsed = normalizePhoneE164(guardianPhone);
      if (!parsed) {
        setErrorMsg('رقم هاتف ولي الأمر غير صحيح (مثال: 07801234567).');
        return;
      }
      normalizedGuardianPhone = parsed;
    }

    let expiresAtTimestamp: Timestamp | null = null;
    if (expiryMode === 'custom') {
      const safeAmount = Math.floor(Number(expiryAmount) || 0);
      if (safeAmount < 1) {
        setErrorMsg('أدخل مدة صالحة (1 على الأقل).');
        return;
      }
      expiresAtTimestamp = Timestamp.fromMillis(
        Date.now() + durationToMs(safeAmount, expiryUnit),
      );
    } else if (expiryMode === 'date') {
      const parsedMs = Date.parse(expiryDateInput);
      if (Number.isNaN(parsedMs)) {
        setErrorMsg('يرجى اختيار تاريخ ووقت انتهاء صحيحين.');
        return;
      }
      if (parsedMs <= Date.now()) {
        setErrorMsg('تاريخ الانتهاء يجب أن يكون في المستقبل.');
        return;
      }
      expiresAtTimestamp = Timestamp.fromMillis(parsedMs);
    }

    setGenerating(true);
    try {
      const existingSet = new Set(codes.map((c) => c.code));
      const newCodes: string[] = [];

      // Chunk writes safely under Firestore's 500-op writeBatch cap
      const CHUNK_SIZE = 200;
      for (let start = 0; start < qty; start += CHUNK_SIZE) {
        const end = Math.min(qty, start + CHUNK_SIZE);
        const batch = writeBatch(db);

        for (let i = start; i < end; i += 1) {
          let code = generateAccessCode();
          while (existingSet.has(code)) {
            code = generateAccessCode();
          }
          existingSet.add(code);
          newCodes.push(code);

          const rowLabel =
            qty > 1 && cleanLabel ? `${cleanLabel} (${i + 1})` : cleanLabel;

          batch.set(doc(db, 'accessCodes', code), {
            code,
            label: clampText(rowLabel, FIELD_LIMITS.CODE_LABEL_MAX),
            note: cleanNote,
            status: 'active',
            maxUses: uses,
            usedCount: 0,
            activatedByDevice: '',
            activatedStudentName: '',
            boundUid: '',
            authorId: adminUid,
            expiresAt: expiresAtTimestamp,
            lastUsedAt: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          if (
            qty === 1 &&
            (normalizedStudentPhone || guardianName.trim() || normalizedGuardianPhone)
          ) {
            batch.set(doc(db, 'accessCodesPrivate', code), {
              code,
              studentPhone: clampText(normalizedStudentPhone, FIELD_LIMITS.PHONE_MAX),
              guardianName: clampText(guardianName, FIELD_LIMITS.GUARDIAN_NAME_MAX),
              guardianPhone: clampText(normalizedGuardianPhone, FIELD_LIMITS.PHONE_MAX),
              authorId: adminUid,
              updatedAt: serverTimestamp(),
            });
          }
        }

        await batch.commit();
      }
      setLastCreatedCodes(newCodes);
      setNotice(
        qty === 1
          ? `تم إنشاء الكود ${newCodes[0]} بنجاح.`
          : `تم إنشاء ${newCodes.length} كود دخول بنجاح.`,
      );
      setLabel('');
      setNote('');
      setStudentPhone('');
      setGuardianName('');
      setGuardianPhone('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'accessCodes');
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleRevoke = async (record: AccessCodeRecord) => {
    const nextStatus: AccessCodeStatus =
      record.status === 'revoked'
        ? record.maxUses > 0 && record.usedCount >= record.maxUses
          ? 'used'
          : 'active'
        : 'revoked';
    try {
      await updateDoc(doc(db, 'accessCodes', record.code), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setNotice(
        nextStatus === 'revoked'
          ? `تم حظر الكود ${record.code} ولن يتمكن أي طالب من استخدامه.`
          : `تمت إعادة فتح الكود ${record.code} بنجاح.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `accessCodes/${record.code}`);
    }
  };

  const openEditModal = (record: AccessCodeRecord) => {
    setEditingCode(record);
    setEditLabel(record.label);
    setEditNote(record.note);
    setEditIsUnlimited(record.maxUses === 0);
    setEditMaxUses(record.maxUses > 0 ? record.maxUses : 1);
    setEditExpiryMode('keep');
    setEditExpiryAmount(30);
    setEditExpiryUnit('days');
    setEditExpiryDateInput(toDateTimeLocalInput(record.expiresAtIso));
    setEditResetUsage(false);
    setEditBlocked(record.status === 'revoked');
    setEditError('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCode || !isAdmin) return;

    setEditError('');
    const nextMaxUses = editIsUnlimited
      ? 0
      : Math.min(500, Math.max(1, Math.floor(Number(editMaxUses) || 1)));
    const nextUsedCount = editResetUsage ? 0 : editingCode.usedCount;

    if (nextMaxUses > 0 && nextUsedCount > nextMaxUses) {
      setEditError(
        `هذا الكود استُخدم ${editingCode.usedCount} مرة بالفعل. ارفع الحد الأقصى إلى ${editingCode.usedCount} أو أكثر، أو فعّل خيار «تصفير الاستخدام الحالي».`,
      );
      return;
    }

    let nextExpiresAt: Timestamp | null | undefined = undefined;
    if (editExpiryMode === 'permanent') {
      nextExpiresAt = null;
    } else if (editExpiryMode === 'custom') {
      const safeAmount = Math.floor(Number(editExpiryAmount) || 0);
      if (safeAmount < 1) {
        setEditError('أدخل مدة صالحة (1 على الأقل).');
        return;
      }
      nextExpiresAt = Timestamp.fromMillis(
        Date.now() + durationToMs(safeAmount, editExpiryUnit),
      );
    } else if (editExpiryMode === 'date') {
      const parsedMs = Date.parse(editExpiryDateInput);
      if (Number.isNaN(parsedMs)) {
        setEditError('يرجى اختيار تاريخ ووقت انتهاء صحيحين.');
        return;
      }
      if (parsedMs <= Date.now()) {
        setEditError('تاريخ الانتهاء الجديد يجب أن يكون في المستقبل.');
        return;
      }
      nextExpiresAt = Timestamp.fromMillis(parsedMs);
    }

    const nextStatus: AccessCodeStatus = editBlocked
      ? 'revoked'
      : nextMaxUses > 0 && nextUsedCount >= nextMaxUses
        ? 'used'
        : 'active';

    const cleanLabel = clampText(editLabel, FIELD_LIMITS.CODE_LABEL_MAX);
    const cleanNote = clampText(editNote, FIELD_LIMITS.CODE_NOTE_MAX);

    setEditSaving(true);
    try {
      const payload: Record<string, unknown> = {
        label: cleanLabel,
        note: cleanNote,
        maxUses: nextMaxUses,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      };
      if (editExpiryMode !== 'keep') {
        payload.expiresAt = nextExpiresAt ?? null;
      }
      if (editResetUsage) {
        payload.usedCount = 0;
        payload.activatedByDevice = '';
        payload.activatedStudentName = '';
        payload.boundUid = '';
        payload.lastUsedAt = null;
      }
      await updateDoc(doc(db, 'accessCodes', editingCode.code), payload);
      setNotice(`تم تحديث الكود ${editingCode.code} بنجاح.`);
      setEditingCode(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `accessCodes/${editingCode.code}`,
      );
    } finally {
      setEditSaving(false);
    }
  };

  const handleResetUsage = async (record: AccessCodeRecord) => {
    try {
      await updateDoc(doc(db, 'accessCodes', record.code), {
        status: record.status === 'revoked' ? 'revoked' : 'active',
        usedCount: 0,
        activatedByDevice: '',
        activatedStudentName: '',
        boundUid: '',
        lastUsedAt: null,
        updatedAt: serverTimestamp(),
      });
      setNotice(`تم تصفير استخدام الكود ${record.code} وأصبح متاحاً لجهاز جديد.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `accessCodes/${record.code}`);
    }
  };

  const handleDelete = async (code: string) => {
    try {
      await Promise.all([
        deleteDoc(doc(db, 'accessCodes', code)),
        deleteDoc(doc(db, 'accessCodesPrivate', code)).catch(() => undefined),
      ]);
      setConfirmDeleteCode(null);
      setNotice(`تم حذف الكود ${code}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `accessCodes/${code}`);
    }
  };

  const handleExportExcel = () => {
    const rows = filtered.map((c, idx) => {
      const priv = privateMap[c.code];
      const eff = getEffectiveCodeStatus(c);
      return {
        '#': idx + 1,
        'كود الدخول': sanitizeExcelText(c.code),
        'الحالة': STATUS_BADGES[eff].label,
        'التسمية / الطالب': sanitizeExcelText(c.label || '—'),
        'الاسم الذي فعّل الكود': sanitizeExcelText(c.activatedStudentName || '—'),
        'الاستخدام': c.maxUses === 0 ? `${c.usedCount} / ∞ (لانهائي)` : `${c.usedCount} / ${c.maxUses}`,
        'ملاحظة / الكروب': sanitizeExcelText(c.note || '—'),
        'هاتف الطالب': sanitizeExcelText(priv?.studentPhone || '—'),
        'اسم ولي الأمر': sanitizeExcelText(priv?.guardianName || '—'),
        'هاتف ولي الأمر': sanitizeExcelText(priv?.guardianPhone || '—'),
        'تاريخ الإنشاء': new Date(c.createdAtIso).toLocaleDateString('ar-IQ'),
        'تاريخ الانتهاء': c.expiresAtIso
          ? formatExpiryDateTime(c.expiresAtIso)
          : 'دائم',
        'المدة المتبقية': formatRemainingDuration(c.expiresAtIso),
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'كودات الطلاب');
    XLSX.writeFile(
      workbook,
      `كودات_الطلاب_أستاذ_علي_غالب_${new Date().toISOString().slice(0, 10)}.xlsx`,
    );
  };

  const handleCopyAllActive = () => {
    const activeCodes = filtered
      .filter((c) => getEffectiveCodeStatus(c) === 'active')
      .map((c) => (c.label ? `${c.label}: ${c.code}` : c.code));
    if (activeCodes.length === 0) {
      setErrorMsg('لا توجد كودات متاحة في القائمة الحالية للنسخ.');
      return;
    }
    void handleCopy(
      activeCodes.join('\n'),
      'all_active',
      `تم نسخ ${activeCodes.length} كود متاح.`,
    );
  };

  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-3xl p-8 sm:p-12 text-center space-y-4">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#4338CA] dark:text-[#A5B4FC] flex items-center justify-center">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#1E1B4B] dark:text-white">
          منشئ الكودات — للأستاذ فقط
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-md mx-auto leading-relaxed">
          هذه الصفحة مخصّصة حصراً للأستاذ علي غالب لإنشاء كودات دخول الطلاب وإدارتها. يرجى تسجيل الدخول بحساب الأستاذ المعتمد.
        </p>
        <button
          type="button"
          onClick={onRequireSignIn}
          className="inline-flex items-center gap-2 rounded-xl bg-[#4338CA] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3730A3] transition-colors cursor-pointer"
        >
          <ShieldCheck className="h-4 w-4" />
          تسجيل دخول الأستاذ
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#1E1B4B] dark:text-white">
            منشئ كودات دخول الطلاب
          </h1>
          <p className="text-sm text-[#475569] dark:text-slate-300">
            أنشئ كودات دخول فريدة وآمنة للطلاب بدلاً من SMS، وشاركها مباشرة عبر الواتساب أو ملف Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyAllActive}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF2FF] dark:bg-[#1E1B4B] border border-[#C7D2FE] dark:border-[#3730A3] px-4 py-2.5 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#E0E7FF] transition-colors cursor-pointer"
          >
            <Copy className="h-4 w-4" />
            نسخ الكودات المتاحة
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#047857] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            تصدير Excel بالعربي
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] p-4">
          <p className="text-xs text-[#64748B] dark:text-slate-400">إجمالي الكودات</p>
          <p className="font-mono-nums text-2xl font-bold text-[#1E1B4B] dark:text-white mt-1">
            {stats.total}
          </p>
        </div>
        <div className="rounded-2xl bg-[#F0FDF4] dark:bg-[#052E16]/35 border border-[#BBF7D0] dark:border-[#14532D] p-4">
          <p className="text-xs text-[#166534] dark:text-[#86EFAC]">متاحة للدخول</p>
          <p className="font-mono-nums text-2xl font-bold text-[#15803D] dark:text-[#4ADE80] mt-1">
            {stats.active}
          </p>
        </div>
        <div className="rounded-2xl bg-[#E0F2FE] dark:bg-[#0C4A6E]/35 border border-[#BAE6FD] dark:border-[#0369A1] p-4">
          <p className="text-xs text-[#075985] dark:text-[#7DD3FC]">مستخدمة</p>
          <p className="font-mono-nums text-2xl font-bold text-[#0284C7] dark:text-[#38BDF8] mt-1">
            {stats.used}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FEF2F2] dark:bg-[#450A0A]/35 border border-[#FECACA] dark:border-[#991B1B] p-4">
          <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">محظورة / منتهية</p>
          <p className="font-mono-nums text-2xl font-bold text-[#DC2626] dark:text-[#F87171] mt-1">
            {stats.revokedOrExpired}
          </p>
        </div>
      </div>

      {/* Feedback messages */}
      {errorMsg && (
        <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#450A0A]/50 border border-[#FECACA] dark:border-[#991B1B] px-4 py-3 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
          {errorMsg}
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-[#F0FDF4] dark:bg-[#052E16]/50 border border-[#BBF7D0] dark:border-[#14532D] px-4 py-3 text-xs text-[#166534] dark:text-[#86EFAC]">
          {notice}
        </div>
      )}

      {/* Generator Form */}
      <form
        onSubmit={handleGenerate}
        className="rounded-3xl bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#3730A3] p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-5 w-5 text-[#4338CA] dark:text-[#A5B4FC]" />
          <h2 className="font-display text-lg font-bold text-[#1E1B4B] dark:text-white">
            توليد كودات جديدة
          </h2>
        </div>

        <label className="flex items-center gap-3 rounded-2xl bg-[#EEF2FF] dark:bg-[#1E1B4B]/60 border border-[#C7D2FE] dark:border-[#3730A3] px-4 py-3 cursor-pointer">
          <input
            type="checkbox"
            checked={isUnlimited}
            onChange={(e) => setIsUnlimited(e.target.checked)}
            className="h-4 w-4 accent-[#4338CA] cursor-pointer"
          />
          <span className="text-xs sm:text-sm font-semibold text-[#1E1B4B] dark:text-[#E0E7FF]">
            عدد استخدامات وأجهزة بلا حد ∞
          </span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label
              htmlFor="gen-count"
              className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
            >
              عدد الكودات بالدفعة (1 - 500، إجمالي لانهائي)
            </label>
            <input
              id="gen-count"
              type="number"
              min={1}
              max={500}
              value={count}
              onChange={(e) => setCount(Math.min(500, Math.max(1, Number(e.target.value) || 1)))}
              className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm font-mono-nums text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
            />
          </div>

          <div>
            <label
              htmlFor="gen-uses"
              className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
            >
              عدد مرات الاستخدام لكل كود
            </label>
            {isUnlimited ? (
              <div className="w-full rounded-xl border border-[#A5B4FC] dark:border-[#4F46E5] bg-[#EEF2FF] dark:bg-[#1E1B4B] px-3.5 py-2.5 text-sm font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                ∞ لانهائي (بلا حد)
              </div>
            ) : (
              <input
                id="gen-uses"
                type="number"
                min={1}
                max={500}
                value={maxUses}
                onChange={(e) => setMaxUses(Math.min(500, Math.max(1, Number(e.target.value) || 1)))}
                className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm font-mono-nums text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
              />
            )}
            <div className="mt-1.5 flex flex-wrap gap-1">
              {[1, 2, 3, 5, 10].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setIsUnlimited(false);
                    setMaxUses(preset);
                  }}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-mono-nums font-semibold cursor-pointer ${
                    !isUnlimited && maxUses === preset
                      ? 'bg-[#4338CA] text-white'
                      : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE]'
                  }`}
                >
                  {preset}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setIsUnlimited(true)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                  isUnlimited
                    ? 'bg-[#4338CA] text-white'
                    : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE]'
                }`}
              >
                ∞
              </button>
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-2 space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200">
              <Clock className="h-3.5 w-3.5 text-[#4338CA] dark:text-[#A5B4FC]" />
              مدة صلاحية الكود
            </label>

            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0B0E23] p-1 border border-[#E2E8F0] dark:border-[#272B57]">
              {(
                [
                  { id: 'permanent', label: 'دائم' },
                  { id: 'custom', label: 'مدة مخصصة' },
                  { id: 'date', label: 'تاريخ محدد' },
                ] as { id: ExpiryMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setExpiryMode(m.id)}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    expiryMode === m.id
                      ? 'bg-[#4338CA] text-white'
                      : 'text-[#475569] dark:text-slate-300 hover:text-[#1E1B4B] dark:hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {expiryMode === 'permanent' && (
              <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                يبقى الكود فعّالاً بلا تاريخ انتهاء ما لم يتم حظره يدوياً.
              </p>
            )}

            {expiryMode === 'custom' && (
              <div className="space-y-2">
                <div className="grid grid-cols-[1fr_1.15fr] gap-2">
                  <input
                    id="gen-expiry-amount"
                    type="number"
                    min={1}
                    max={3650}
                    value={expiryAmount}
                    onChange={(e) =>
                      setExpiryAmount(
                        Math.min(3650, Math.max(1, Math.floor(Number(e.target.value) || 1))),
                      )
                    }
                    aria-label="المدة"
                    className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2 text-sm font-mono-nums text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                  />
                  <select
                    id="gen-expiry-unit"
                    value={expiryUnit}
                    onChange={(e) => setExpiryUnit(e.target.value as DurationUnit)}
                    aria-label="وحدة المدة"
                    className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                  >
                    {(Object.keys(DURATION_UNIT_LABELS) as DurationUnit[]).map((u) => (
                      <option key={u} value={u}>
                        {DURATION_UNIT_LABELS[u]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-1">
                  {EXPIRY_PRESETS.map((p) => {
                    const active = expiryAmount === p.amount && expiryUnit === p.unit;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setExpiryAmount(p.amount);
                          setExpiryUnit(p.unit);
                        }}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                          active
                            ? 'bg-[#4338CA] text-white'
                            : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE]'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-[#4338CA] dark:text-[#A5B4FC]">
                  ينتهي في: {formatExpiryDateTime(Date.now() + durationToMs(expiryAmount, expiryUnit))}
                </p>
              </div>
            )}

            {expiryMode === 'date' && (
              <div className="space-y-1.5">
                <input
                  id="gen-expiry-date"
                  type="datetime-local"
                  dir="ltr"
                  value={expiryDateInput}
                  onChange={(e) => setExpiryDateInput(e.target.value)}
                  className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2 text-sm font-mono-nums text-[#1E1B4B] dark:text-white text-right focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                />
                {!Number.isNaN(Date.parse(expiryDateInput)) && (
                  <p
                    className={`text-[11px] ${
                      Date.parse(expiryDateInput) > Date.now()
                        ? 'text-[#4338CA] dark:text-[#A5B4FC]'
                        : 'text-[#DC2626] dark:text-[#FCA5A5]'
                    }`}
                  >
                    {Date.parse(expiryDateInput) > Date.now()
                      ? `ينتهي في: ${formatExpiryDateTime(Date.parse(expiryDateInput))} (${formatRemainingDuration(new Date(Date.parse(expiryDateInput)).toISOString())})`
                      : 'التاريخ المحدد في الماضي — اختر وقتاً مستقبلياً.'}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2 lg:col-span-2">
            <label
              htmlFor="gen-label"
              className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
            >
              {count === 1 ? 'اسم الطالب المخصّص للكود' : 'بادئة اسم الطلاب / المجموعة'}
            </label>
            <input
              id="gen-label"
              type="text"
              maxLength={FIELD_LIMITS.CODE_LABEL_MAX}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={count === 1 ? 'مثال: أحمد كريم حسن' : 'مثال: كروب أ - السادس'}
              className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
            />
          </div>
          <div className={count === 1 ? 'sm:col-span-2 lg:col-span-2' : 'sm:col-span-2 lg:col-span-2'}>
            <label
              htmlFor="gen-note"
              className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
            >
              ملاحظة / الكروب / الشعبة (اختياري)
            </label>
            <input
              id="gen-note"
              type="text"
              maxLength={FIELD_LIMITS.CODE_NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: معهد النخبة - بنين"
              className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
            />
          </div>

          {count === 1 && (
            <>
              <div>
                <label
                  htmlFor="gen-student-phone"
                  className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
                >
                  هاتف الطالب (سري للأستاذ)
                </label>
                <input
                  id="gen-student-phone"
                  type="tel"
                  dir="ltr"
                  maxLength={FIELD_LIMITS.PHONE_MAX}
                  value={studentPhone}
                  onChange={(e) => setStudentPhone(e.target.value)}
                  placeholder="07701234567"
                  className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm font-mono-nums text-[#1E1B4B] dark:text-white text-right focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="gen-guardian-name"
                  className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
                >
                  اسم ولي الأمر (سري للأستاذ)
                </label>
                <input
                  id="gen-guardian-name"
                  type="text"
                  maxLength={FIELD_LIMITS.GUARDIAN_NAME_MAX}
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder="الاسم الكامل"
                  className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="gen-guardian-phone"
                  className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
                >
                  هاتف ولي الأمر (سري للأستاذ)
                </label>
                <input
                  id="gen-guardian-phone"
                  type="tel"
                  dir="ltr"
                  maxLength={FIELD_LIMITS.PHONE_MAX}
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  placeholder="07801234567"
                  className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm font-mono-nums text-[#1E1B4B] dark:text-white text-right focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                />
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EEF2FF] dark:border-[#232752]">
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">
            أرقام الهواتف تُحفظ في سجل خاص بالأستاذ فقط ولا تظهر للطلاب حتى لو امتلكوا الكود.
          </p>
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4338CA] px-6 py-3 text-sm font-bold text-white hover:bg-[#3730A3] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {generating
              ? 'جاري الإنشاء...'
              : count === 1
                ? 'إنشاء كود دخول'
                : `إنشاء ${count} كودات الآن`}
          </button>
        </div>

        {lastCreatedCodes.length > 0 && (
          <div className="rounded-2xl bg-[#EEF2FF] dark:bg-[#1E1B4B]/60 border border-[#C7D2FE] dark:border-[#3730A3] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#312E81] dark:text-[#C7D2FE]">
                آخر كودات تم إنشاؤها ({lastCreatedCodes.length})
              </p>
              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    lastCreatedCodes.join('\n'),
                    'last_batch',
                    'تم نسخ الكودات الجديدة.',
                  )
                }
                className="text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:underline cursor-pointer"
              >
                نسخ الكل
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {lastCreatedCodes.slice(0, 12).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() =>
                    void handleCopy(code, `new_${code}`, `تم نسخ الكود ${code}`)
                  }
                  dir="ltr"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-[#0B0E23] border border-[#C7D2FE] dark:border-[#3730A3] px-3 py-1.5 font-mono-nums text-xs font-bold text-[#312E81] dark:text-[#C7D2FE] cursor-pointer"
                >
                  {copiedKey === `new_${code}` ? (
                    <Check className="h-3.5 w-3.5 text-[#059669]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 opacity-70" />
                  )}
                  {code}
                </button>
              ))}
              {lastCreatedCodes.length > 12 && (
                <span className="text-xs text-[#64748B] dark:text-slate-400 self-center">
                  +{lastCreatedCodes.length - 12} كود إضافي في الجدول
                </span>
              )}
            </div>
          </div>
        )}
      </form>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6366F1]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالكود، اسم الطالب، الكروب، أو رقم الهاتف..."
            className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] pr-9 pl-3 py-2.5 text-sm text-[#1E1B4B] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'active', label: 'متاح' },
              { id: 'used', label: 'مستخدم' },
              { id: 'revoked', label: 'محظور' },
              { id: 'expired', label: 'منتهي' },
            ] as { id: StatusFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === f.id
                  ? 'bg-[#4338CA] text-white'
                  : 'bg-[#F1F5F9] dark:bg-[#1E1B4B] text-[#334155] dark:text-[#C7D2FE] hover:bg-[#E2E8F0]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Codes Table */}
      <div className="bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
            جاري تحميل الكودات...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
            لا توجد كودات مطابقة حالياً. ابدأ بإنشاء أول كود من النموذج أعلاه.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-[#F5F7FF] dark:bg-[#0B0E23] text-[#475569] dark:text-slate-300 border-b border-[#E0E7FF] dark:border-[#272B57]">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">كود الدخول</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">الحالة</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">الطالب / التسمية</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">فُعِّل بواسطة</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">الاستخدام</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">المدة / الانتهاء</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">ملاحظة</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E7FF] dark:divide-[#272B57]">
                {filtered.map((c, idx) => {
                  const eff = getEffectiveCodeStatus(c);
                  const badge = STATUS_BADGES[eff];
                  const priv = privateMap[c.code];
                  return (
                    <tr
                      key={c.code}
                      className="hover:bg-[#F8FAFF] dark:hover:bg-[#191E45]"
                    >
                      <td className="px-4 py-3 font-mono-nums text-[#64748B] dark:text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          dir="ltr"
                          className="inline-block font-mono-nums font-bold text-[#312E81] dark:text-[#C7D2FE]"
                        >
                          {c.code}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md px-2.5 py-1 text-[11px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-semibold text-[#1E1B4B] dark:text-white">
                          {c.label || '—'}
                        </p>
                        {priv?.studentPhone && (
                          <p
                            dir="ltr"
                            className="text-[11px] font-mono-nums text-[#64748B] dark:text-slate-400 text-right"
                          >
                            {priv.studentPhone}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[#334155] dark:text-slate-200">
                        {c.activatedStudentName || '—'}
                        {c.lastUsedAtIso && (
                          <p className="text-[10px] font-mono-nums text-[#64748B] dark:text-slate-400">
                            {new Date(c.lastUsedAtIso).toLocaleDateString('ar-IQ')}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono-nums whitespace-nowrap text-[#475569] dark:text-slate-300">
                        {c.maxUses === 0 ? `${c.usedCount} / ∞` : `${c.usedCount} / ${c.maxUses}`}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {c.expiresAtIso ? (
                          <div className="space-y-0.5">
                            <p
                              className={`text-[11px] font-semibold ${
                                isAccessCodeExpired(c.expiresAtIso)
                                  ? 'text-[#B45309] dark:text-[#FCD34D]'
                                  : 'text-[#047857] dark:text-[#6EE7B7]'
                              }`}
                            >
                              {formatRemainingDuration(c.expiresAtIso)}
                            </p>
                            <p className="text-[10px] font-mono-nums text-[#64748B] dark:text-slate-400">
                              {formatExpiryDateTime(c.expiresAtIso)}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs font-semibold text-[#475569] dark:text-slate-300">
                            دائم
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[#475569] dark:text-slate-300 max-w-[200px] truncate">
                        {c.note || '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            title="نسخ الكود"
                            onClick={() =>
                              void handleCopy(
                                c.code,
                                c.code,
                                `تم نسخ الكود ${c.code}`,
                              )
                            }
                            className="p-1.5 rounded-lg bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE] hover:bg-[#E0E7FF] cursor-pointer"
                          >
                            {copiedKey === c.code ? (
                              <Check className="h-3.5 w-3.5 text-[#059669]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>

                          <a
                            href={buildWhatsAppShareUrl(
                              c.code,
                              c.label,
                              priv?.studentPhone,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="إرسال عبر واتساب"
                            className="p-1.5 rounded-lg bg-[#DCFCE7] dark:bg-[#14532D]/50 text-[#15803D] dark:text-[#86EFAC] hover:bg-[#BBF7D0]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>

                          <button
                            type="button"
                            title="تعديل اسم الطالب والمدة وعدد الاستخدامات"
                            onClick={() => openEditModal(c)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#EEF2FF] dark:bg-[#1E1B4B] px-2 py-1.5 text-[11px] font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:bg-[#E0E7FF] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>تعديل</span>
                          </button>

                          <button
                            type="button"
                            title={
                              c.status === 'revoked' ? 'إعادة فتح الكود' : 'حظر الكود'
                            }
                            onClick={() => void handleToggleRevoke(c)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold cursor-pointer ${
                              c.status === 'revoked'
                                ? 'bg-[#DCFCE7] dark:bg-[#14532D]/50 text-[#15803D] dark:text-[#86EFAC] hover:bg-[#BBF7D0]'
                                : 'bg-[#FEE2E2] dark:bg-[#7F1D1D]/45 text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FECACA]'
                            }`}
                          >
                            {c.status === 'revoked' ? (
                              <>
                                <Unlock className="h-3.5 w-3.5" />
                                <span>إعادة فتح</span>
                              </>
                            ) : (
                              <>
                                <Ban className="h-3.5 w-3.5" />
                                <span>حظر</span>
                              </>
                            )}
                          </button>

                          {c.usedCount > 0 && (
                            <button
                              type="button"
                              title="تصفير الاستخدام (نقل لجهاز جديد)"
                              onClick={() => void handleResetUsage(c)}
                              className="p-1.5 rounded-lg bg-[#E0F2FE] dark:bg-[#0C4A6E]/40 text-[#0284C7] dark:text-[#7DD3FC] hover:bg-[#BAE6FD] cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {confirmDeleteCode === c.code ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleDelete(c.code)}
                                className="rounded-md bg-[#DC2626] px-2 py-1 text-[11px] font-semibold text-white cursor-pointer"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCode(null)}
                                className="rounded-md border border-[#CBD5E1] dark:border-[#334155] px-2 py-1 text-[11px] cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              title="حذف الكود"
                              onClick={() => setConfirmDeleteCode(c.code)}
                              className="p-1.5 rounded-lg text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEE2E2] dark:hover:bg-[#450A0A]/50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Code Modal */}
      {editingCode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تعديل الكود"
          className="fixed inset-0 z-50 bg-[#0B0E23]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingCode(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#3730A3] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1E1B4B] dark:text-white">
                  تعديل الكود
                </h2>
                <p
                  dir="ltr"
                  className="text-sm font-mono-nums font-bold text-[#4338CA] dark:text-[#A5B4FC] text-right mt-0.5"
                >
                  {editingCode.code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCode(null)}
                aria-label="إغلاق"
                className="h-9 w-9 rounded-lg bg-[#F1F5F9] dark:bg-[#1E1B4B] text-[#475569] dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#450A0A]/50 border border-[#FECACA] dark:border-[#991B1B] px-4 py-3 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                {editError}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="edit-code-label"
                  className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
                >
                  اسم الطالب المخصّص للكود
                </label>
                <input
                  id="edit-code-label"
                  type="text"
                  maxLength={FIELD_LIMITS.CODE_LABEL_MAX}
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                  placeholder="مثال: أحمد كريم حسن"
                  className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="edit-code-maxuses"
                    className="text-xs font-semibold text-[#334155] dark:text-slate-200"
                  >
                    عدد مرات الاستخدام المسموح بها (استُخدم: {editingCode.usedCount})
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4338CA] dark:text-[#A5B4FC] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editIsUnlimited}
                      onChange={(e) => setEditIsUnlimited(e.target.checked)}
                      className="h-4 w-4 accent-[#4338CA] cursor-pointer"
                    />
                    لانهائي ∞
                  </label>
                </div>

                {editIsUnlimited ? (
                  <div className="w-full rounded-xl border border-[#A5B4FC] dark:border-[#4F46E5] bg-[#EEF2FF] dark:bg-[#1E1B4B] px-3.5 py-2.5 text-sm font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                    ∞ لانهائي (بلا حد)
                  </div>
                ) : (
                  <input
                    id="edit-code-maxuses"
                    type="number"
                    min={1}
                    max={500}
                    value={editMaxUses}
                    onChange={(e) =>
                      setEditMaxUses(
                        Math.min(500, Math.max(1, Number(e.target.value) || 1)),
                      )
                    }
                    className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm font-mono-nums text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                  />
                )}

                <div className="flex flex-wrap gap-1.5">
                  {[1, 2, 3, 5, 10].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setEditIsUnlimited(false);
                        setEditMaxUses(preset);
                      }}
                      className={`rounded-md px-2.5 py-1 text-xs font-mono-nums font-semibold cursor-pointer ${
                        !editIsUnlimited && editMaxUses === preset
                          ? 'bg-[#4338CA] text-white'
                          : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setEditIsUnlimited(true)}
                    className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      editIsUnlimited
                        ? 'bg-[#4338CA] text-white'
                        : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE]'
                    }`}
                  >
                    ∞ لانهائي
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 rounded-2xl bg-[#F8FAFF] dark:bg-[#0B0E23]/70 border border-[#E0E7FF] dark:border-[#272B57] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200">
                    <Clock className="h-3.5 w-3.5 text-[#4338CA] dark:text-[#A5B4FC]" />
                    مدة صلاحية الكود
                  </span>
                  <span className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                    الحالية:{' '}
                    {editingCode.expiresAtIso
                      ? `${formatRemainingDuration(editingCode.expiresAtIso)} (${formatExpiryDateTime(editingCode.expiresAtIso)})`
                      : 'دائم'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'keep', label: 'إبقاء كما هو' },
                      { id: 'permanent', label: 'دائم' },
                      { id: 'custom', label: 'مدة جديدة' },
                      { id: 'date', label: 'تاريخ محدد' },
                    ] as { id: EditExpiryMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setEditExpiryMode(m.id)}
                      className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold cursor-pointer ${
                        editExpiryMode === m.id
                          ? 'bg-[#4338CA] text-white'
                          : 'bg-white dark:bg-[#1E1B4B] text-[#334155] dark:text-[#C7D2FE] border border-[#E2E8F0] dark:border-[#312E81]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {editExpiryMode === 'custom' && (
                  <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-[1fr_1.15fr] gap-2">
                      <input
                        id="edit-expiry-amount"
                        type="number"
                        min={1}
                        max={3650}
                        value={editExpiryAmount}
                        onChange={(e) =>
                          setEditExpiryAmount(
                            Math.min(3650, Math.max(1, Math.floor(Number(e.target.value) || 1))),
                          )
                        }
                        aria-label="المدة الجديدة"
                        className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#0B0E23] px-3 py-2 text-sm font-mono-nums text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                      />
                      <select
                        id="edit-expiry-unit"
                        value={editExpiryUnit}
                        onChange={(e) => setEditExpiryUnit(e.target.value as DurationUnit)}
                        aria-label="وحدة المدة الجديدة"
                        className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#0B0E23] px-3 py-2 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                      >
                        {(Object.keys(DURATION_UNIT_LABELS) as DurationUnit[]).map((u) => (
                          <option key={u} value={u}>
                            {DURATION_UNIT_LABELS[u]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {EXPIRY_PRESETS.map((p) => {
                        const active =
                          editExpiryAmount === p.amount && editExpiryUnit === p.unit;
                        return (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => {
                              setEditExpiryAmount(p.amount);
                              setEditExpiryUnit(p.unit);
                            }}
                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                              active
                                ? 'bg-[#4338CA] text-white'
                                : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#312E81] dark:text-[#C7D2FE]'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-[#4338CA] dark:text-[#A5B4FC]">
                      ينتهي في: {formatExpiryDateTime(Date.now() + durationToMs(editExpiryAmount, editExpiryUnit))}
                    </p>
                  </div>
                )}

                {editExpiryMode === 'date' && (
                  <div className="space-y-1 pt-1">
                    <input
                      id="edit-expiry-date"
                      type="datetime-local"
                      dir="ltr"
                      value={editExpiryDateInput}
                      onChange={(e) => setEditExpiryDateInput(e.target.value)}
                      className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#0B0E23] px-3 py-2 text-sm font-mono-nums text-[#1E1B4B] dark:text-white text-right focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                    />
                    {!Number.isNaN(Date.parse(editExpiryDateInput)) && (
                      <p
                        className={`text-[11px] ${
                          Date.parse(editExpiryDateInput) > Date.now()
                            ? 'text-[#4338CA] dark:text-[#A5B4FC]'
                            : 'text-[#DC2626] dark:text-[#FCA5A5]'
                        }`}
                      >
                        {Date.parse(editExpiryDateInput) > Date.now()
                          ? `ينتهي في: ${formatExpiryDateTime(Date.parse(editExpiryDateInput))} (${formatRemainingDuration(new Date(Date.parse(editExpiryDateInput)).toISOString())})`
                          : 'التاريخ المحدد في الماضي — اختر وقتاً مستقبلياً.'}
                      </p>
                    )}
                  </div>
                )}

                {editExpiryMode === 'permanent' && (
                  <p className="text-[11px] text-[#047857] dark:text-[#6EE7B7]">
                    سيتم إلغاء تاريخ الانتهاء ويصبح الكود دائماً.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="edit-code-note"
                  className="block text-xs font-semibold text-[#334155] dark:text-slate-200 mb-1"
                >
                  ملاحظة / الكروب (اختياري)
                </label>
                <input
                  id="edit-code-note"
                  type="text"
                  maxLength={FIELD_LIMITS.CODE_NOTE_MAX}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="w-full rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-[#F8FAFF] dark:bg-[#0B0E23] px-3.5 py-2.5 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                />
              </div>

              <div className="space-y-2 pt-1">
                {editingCode.usedCount > 0 && (
                  <label className="flex items-center gap-2.5 rounded-xl bg-[#E0F2FE]/60 dark:bg-[#0C4A6E]/30 border border-[#BAE6FD] dark:border-[#0369A1] px-3.5 py-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editResetUsage}
                      onChange={(e) => setEditResetUsage(e.target.checked)}
                      className="h-4 w-4 accent-[#0284C7] cursor-pointer"
                    />
                    <span className="text-xs font-semibold text-[#075985] dark:text-[#7DD3FC]">
                      تصفير الاستخدام الحالي (السماح لجهاز جديد بالدخول)
                    </span>
                  </label>
                )}

                <label className="flex items-center gap-2.5 rounded-xl bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#991B1B] px-3.5 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editBlocked}
                    onChange={(e) => setEditBlocked(e.target.checked)}
                    className="h-4 w-4 accent-[#DC2626] cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                    حظر هذا الكود (إلغاء صلاحية الدخول مؤقتاً حتى إعادة فتحه)
                  </span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E0E7FF] dark:border-[#272B57]">
              <button
                type="button"
                onClick={() => setEditingCode(null)}
                className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-4 py-2.5 text-xs font-semibold text-[#334155] dark:text-slate-200 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="rounded-xl bg-[#4338CA] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#3730A3] disabled:opacity-60 cursor-pointer"
              >
                {editSaving ? 'جاري الحفظ...' : 'حفظ التعديلات'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
