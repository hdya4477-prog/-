import type { AccessCodeRecord, AccessCodeStatus } from '../types';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEVICE_ID_STORAGE_KEY = 'ali_ghalib_device_id_v1';

/**
 * Generates a cryptographically random, unambiguous access code formatted as AG-XXXX-XXXX.
 */
export function generateAccessCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let raw = '';
  for (let i = 0; i < bytes.length; i += 1) {
    raw += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `AG-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

/**
 * Normalizes user-entered access codes to uppercase AG-XXXX-XXXX format when valid.
 * Accepts inputs with or without dashes/spaces.
 */
export function normalizeAccessCode(input: string): string {
  const cleaned = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length === 10 && cleaned.startsWith('AG')) {
    return `AG-${cleaned.slice(2, 6)}-${cleaned.slice(6, 10)}`;
  }
  if (cleaned.length === 8) {
    return `AG-${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}`;
  }
  return input
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\-]/g, '');
}

export function isValidAccessCodeFormat(code: string): boolean {
  return /^AG-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(code);
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_\-]{8,64}$/.test(existing)) {
      return existing;
    }
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    const nextId = `dev_${hex}`;
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, nextId);
    return nextId;
  } catch {
    return `dev_${Date.now().toString(36)}`;
  }
}

export function isAccessCodeExpired(expiresAtIso: string | null): boolean {
  if (!expiresAtIso) return false;
  const ms = Date.parse(expiresAtIso);
  if (Number.isNaN(ms)) return false;
  return Date.now() > ms;
}

export type DurationUnit = 'hours' | 'days' | 'weeks' | 'months' | 'years';

export const DURATION_UNIT_LABELS: Record<DurationUnit, string> = {
  hours: 'ساعة',
  days: 'يوم',
  weeks: 'أسبوع',
  months: 'شهر',
  years: 'سنة',
};

const DURATION_UNIT_MS: Record<DurationUnit, number> = {
  hours: 60 * 60 * 1000,
  days: 24 * 60 * 60 * 1000,
  weeks: 7 * 24 * 60 * 60 * 1000,
  months: 30 * 24 * 60 * 60 * 1000,
  years: 365 * 24 * 60 * 60 * 1000,
};

export function durationToMs(amount: number, unit: DurationUnit): number {
  const safe = Math.max(1, Math.floor(Number(amount) || 1));
  const maxMs = 10 * DURATION_UNIT_MS.years;
  return Math.min(maxMs, safe * DURATION_UNIT_MS[unit]);
}

export function toDateTimeLocalInput(iso: string | null, fallbackOffsetMs = 30 * 24 * 60 * 60 * 1000): string {
  const date = iso && !Number.isNaN(Date.parse(iso))
    ? new Date(iso)
    : new Date(Date.now() + fallbackOffsetMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatExpiryDateTime(msOrIso: number | string | null): string {
  if (msOrIso === null) return 'دائم (بلا انتهاء)';
  const ms = typeof msOrIso === 'number' ? msOrIso : Date.parse(msOrIso);
  if (Number.isNaN(ms)) return '—';
  const d = new Date(ms);
  return d.toLocaleString('ar-IQ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRemainingDuration(expiresAtIso: string | null): string {
  if (!expiresAtIso) return 'دائم';
  const ms = Date.parse(expiresAtIso);
  if (Number.isNaN(ms)) return '—';
  const diff = ms - Date.now();
  if (diff <= 0) return 'منتهي';

  const minutes = Math.floor(diff / (60 * 1000));
  if (minutes < 60) {
    return minutes <= 1 ? 'أقل من دقيقة' : `متبقي ${minutes} دقيقة`;
  }
  const hours = Math.floor(diff / (60 * 60 * 1000));
  if (hours < 24) {
    if (hours === 1) return 'متبقي ساعة';
    if (hours === 2) return 'متبقي ساعتان';
    return hours <= 10 ? `متبقي ${hours} ساعات` : `متبقي ${hours} ساعة`;
  }
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  if (days < 30) {
    if (days === 1) return 'متبقي يوم';
    if (days === 2) return 'متبقي يومان';
    return days <= 10 ? `متبقي ${days} أيام` : `متبقي ${days} يوم`;
  }
  const months = Math.floor(days / 30);
  if (months < 12) {
    if (months === 1) return 'متبقي شهر';
    if (months === 2) return 'متبقي شهران';
    return months <= 10 ? `متبقي ${months} أشهر` : `متبقي ${months} شهر`;
  }
  const years = Math.floor(days / 365);
  if (years === 1) return 'متبقي سنة';
  if (years === 2) return 'متبقي سنتان';
  return `متبقي ${years} سنوات`;
}

export type EffectiveCodeStatus = AccessCodeStatus | 'expired';

export function getEffectiveCodeStatus(
  record: Pick<AccessCodeRecord, 'status' | 'expiresAtIso' | 'usedCount' | 'maxUses'>,
): EffectiveCodeStatus {
  if (record.status === 'revoked') return 'revoked';
  if (isAccessCodeExpired(record.expiresAtIso)) return 'expired';
  if (record.maxUses > 0 && (record.status === 'used' || record.usedCount >= record.maxUses)) {
    return 'used';
  }
  return 'active';
}

export function buildCodeShareMessage(code: string, studentLabel?: string): string {
  const greeting = studentLabel?.trim()
    ? `مرحباً ${studentLabel.trim()}،`
    : 'مرحباً بك،';
  return `${greeting}\nهذا هو كود الدخول الخاص بك في منصة أستاذ علي غالب (الأحياء - السادس العلمي):\n\nكود الدخول: ${code}\n\nافتح المنصة، اختر تبويب "تسجيل الدخول"، وأدخل الكود واسمك للدخول مباشرة. بالتوفيق!`;
}

export function buildWhatsAppShareUrl(
  code: string,
  studentLabel?: string,
  phoneE164?: string,
): string {
  const msg = encodeURIComponent(buildCodeShareMessage(code, studentLabel));
  const cleanPhone = (phoneE164 ?? '').replace(/\D/g, '');
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${msg}`
    : `https://wa.me/?text=${msg}`;
}
