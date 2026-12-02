import { daysAr, hoursAr } from './format';
import { tr } from './i18n';
import type { LegalRequest, Payment } from './types';

/** Hours from submission to the reply (or closing); null while still waiting. */
export function responseHours(r: LegalRequest) {
  const end = r.respondedAt ?? (r.status === 'closed' ? r.closedAt : undefined);
  return end ? (end - r.createdAt) / 3600000 : null;
}

export function formatHours(h: number) {
  if (h < 1) return tr('أقل من ساعة');
  if (h < 48) return hoursAr(h);
  return daysAr(h / 24);
}

export function averageResponse(requests: LegalRequest[]) {
  const hs = requests.map(responseHours).filter((h): h is number => h !== null);
  return hs.length ? hs.reduce((s, h) => s + h, 0) / hs.length : null;
}

/** Membership revenue counts confirmed payments; refunded ones are excluded (§12 accounting split). */
export const revenuePayments = (payments: Payment[]) => payments.filter((p) => p.status === 'confirmed');

/** Revenue is recognised when the admin confirms the payment. */
export const revenueDate = (p: Payment) => p.reviewedAt ?? p.createdAt;

export const sumJod = (payments: Payment[]) => Math.round(payments.reduce((s, p) => s + p.amountJod, 0) * 1000) / 1000;

export function monthKey(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** The last `n` month keys, oldest first. */
export function lastMonths(n: number) {
  const out: string[] = [];
  const d = new Date();
  d.setDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(monthKey(x.getTime()));
  }
  return out;
}

export function countBy<T>(items: T[], key: (t: T) => string | undefined | null) {
  const out: Record<string, number> = {};
  for (const it of items) {
    const k = key(it);
    if (k) out[k] = (out[k] ?? 0) + 1;
  }
  return Object.entries(out).sort((a, b) => b[1] - a[1]);
}
