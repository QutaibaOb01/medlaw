import { isEn } from './i18n';

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Levantine month names, as used in Jordan.
const MONTHS_AR = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
];

const WEEKDAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const months = () => (isEn() ? MONTHS_EN : MONTHS_AR);

function toDate(value: number | string | Date): Date {
  if (value instanceof Date) return value;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(value);
}

export function formatDate(value?: number | string | null, opts: { year?: boolean } = {}): string {
  if (value === undefined || value === null || value === '') return '—';
  const d = toDate(value);
  if (Number.isNaN(d.getTime())) return '—';
  const base = `${d.getDate()} ${months()[d.getMonth()]}`;
  return opts.year === false ? base : `${base} ${d.getFullYear()}`;
}

export function formatTime(value: number | Date): string {
  const d = toDate(value);
  let h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, '0');
  const suffix = isEn() ? (h < 12 ? 'AM' : 'PM') : h < 12 ? 'ص' : 'م';
  h = h % 12 || 12;
  return `${h}:${m} ${suffix}`;
}

export function formatDateTime(value?: number | null): string {
  if (!value) return '—';
  return `${formatDate(value)} · ${formatTime(value)}`;
}

export function weekday(value: number | string): string {
  return (isEn() ? WEEKDAYS_EN : WEEKDAYS_AR)[toDate(value).getDay()];
}

export function relativeTime(value: number): string {
  const diff = Date.now() - value;
  const min = Math.round(diff / 60000);
  if (isEn()) {
    if (min < 1) return 'just now';
    if (min < 60) return min === 1 ? '1 minute ago' : `${min} minutes ago`;
    const h = Math.round(min / 60);
    if (h < 24) return h === 1 ? '1 hour ago' : `${h} hours ago`;
    const dd = Math.round(h / 24);
    if (dd === 1) return 'yesterday';
    if (dd < 7) return `${dd} days ago`;
    return formatDate(value);
  }
  if (min < 1) return 'الآن';
  if (min < 60) return min === 1 ? 'قبل دقيقة' : min === 2 ? 'قبل دقيقتين' : `قبل ${min} دقيقة`;
  const hours = Math.round(min / 60);
  if (hours < 24) return hours === 1 ? 'قبل ساعة' : hours === 2 ? 'قبل ساعتين' : `قبل ${hours} ساعات`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'أمس';
  if (days < 7) return days === 2 ? 'قبل يومين' : `قبل ${days} أيام`;
  return formatDate(value);
}

export function formatJod(amount: number, opts: { fils?: boolean } = {}): string {
  const value = opts.fils ? amount.toFixed(3) : Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return isEn() ? `JOD ${value}` : `${value} د.أ`;
}

export function formatUsd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function daysUntil(value: number | string): number {
  const d = toDate(value).getTime();
  return Math.ceil((d - Date.now()) / 86400000);
}

export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Short random code using an unambiguous alphabet. */
export function randomCode(length = 5): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

/** Normalises a Jordanian mobile number to E.164 (+9627XXXXXXXX). Returns '' if invalid. */
export function normaliseJordanPhone(input: string): string {
  const digits = input.replace(/[^\d+]/g, '').replace(/^00/, '+');
  let local = digits;
  if (local.startsWith('+962')) local = local.slice(4);
  else if (local.startsWith('962')) local = local.slice(3);
  if (local.startsWith('0')) local = local.slice(1);
  return /^7[789]\d{7}$/.test(local) ? `+962${local}` : '';
}

export function initials(name: string): string {
  const clean = name.replace(/^د\.\s*/, '').trim();
  return clean ? clean[0] : '؟';
}

/** Arabic counted nouns: 1 يوم واحد، 2 يومان، 3–10 أيام، 11+ يوماً. */
export function countAr(n: number, forms: [one: string, two: string, few: string, many: string]) {
  const v = Math.abs(Math.round(n));
  if (v === 1) return forms[0];
  if (v === 2) return forms[1];
  if (v >= 3 && v <= 10) return `${v} ${forms[2]}`;
  return `${v} ${forms[3]}`;
}

const countEn = (n: number, one: string, many: string) => {
  const v = Math.abs(Math.round(n));
  return v === 1 ? `1 ${one}` : `${v} ${many}`;
};

/** Counted days / hours in the interface language. */
export const daysAr = (n: number) => (isEn() ? countEn(n, 'day', 'days') : countAr(n, ['يوم واحد', 'يومان', 'أيام', 'يوماً']));
export const hoursAr = (n: number) => (isEn() ? countEn(n, 'hour', 'hours') : countAr(n, ['ساعة واحدة', 'ساعتان', 'ساعات', 'ساعة']));
export const consultationsCount = (n: number) =>
  isEn() ? countEn(n, 'consultation', 'consultations') : countAr(n, ['استشارة واحدة', 'استشارتان', 'استشارات', 'استشارة']);
export const reviewsCount = (n: number) => (isEn() ? countEn(n, 'review', 'reviews') : countAr(n, ['مراجعة واحدة', 'مراجعتان', 'مراجعات', 'مراجعة']));

/** Language-neutral local timestamp (YYYY-MM-DD HH:mm) for audit details. */
export function localStamp(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
