import { backend } from '../backend';
import type { BatchOp } from '../backend/types';
import { BILLING_CYCLE_AR } from '../constants';
import { AppError } from '../errors';
import { randomCode, todayIso } from '../format';
import { requireActor } from '../session';
import type { BillingCycle, Coupon, Membership, Package, Payment, PaymentMethod, UserProfile } from '../types';
import { msg } from '../stored';
import { byNewest, logAction, notify, withoutId } from './core';

const db = () => backend().db;

function addMonths(ms: number, months: number) {
  const d = new Date(ms);
  d.setMonth(d.getMonth() + months);
  return d.getTime();
}

export function priceFor(pkg: Package, cycle: BillingCycle) {
  return cycle === 'monthly' ? pkg.monthlyPrice : pkg.annualPrice;
}

export function toUsd(amountJod: number, rate: number) {
  return Math.round(amountJod * rate * 100) / 100;
}

/** JOD has 3 decimals (fils). */
const roundJod = (n: number) => Math.round(n * 1000) / 1000;

export function couponDiscount(listPriceJod: number, coupon: Coupon | null | undefined) {
  if (!coupon) return 0;
  return roundJod((listPriceJod * coupon.percentOff) / 100);
}

/** Price breakdown shown to the doctor and stored on the payment. */
export function quote(pkg: Package, cycle: BillingCycle, coupon: Coupon | null | undefined, usdRate: number) {
  const listPriceJod = priceFor(pkg, cycle);
  const discountJod = couponDiscount(listPriceJod, coupon);
  const amountJod = listPriceJod - discountJod;
  return { listPriceJod, discountJod, amountJod, amountUsd: toUsd(amountJod, usdRate) };
}

/* ---------------- Memberships ---------------- */

export function getMembership(uid: string) {
  return db().get<Membership>('memberships', uid);
}

export function listMemberships() {
  return db().list<Membership>('memberships');
}

/**
 * "active" only while not past its end date — benefits stop automatically at expiry (§12).
 * The predicate type keeps expired memberships typed as Membership in the false branch.
 */
export function isMembershipActive(m: Membership | null | undefined): m is Membership & { status: 'active' } {
  return Boolean(m && m.status === 'active' && m.endAt > Date.now());
}

/**
 * Activates or renews a membership (admin). Quotas are yearly (§4), so a renewal inside the
 * current quota year keeps the used counters; a new year (or a first activation) resets them.
 */
function membershipData(existing: Membership | null, uid: string, pkg: Package, cycle: BillingCycle) {
  const now = Date.now();
  const extendFrom = existing && existing.status === 'active' && existing.endAt > now ? existing.endAt : now;
  const keepQuota = Boolean(existing && existing.quotaResetAt > now);
  return {
    uid,
    packageId: pkg.id,
    packageCode: pkg.code,
    billingCycle: cycle,
    status: 'active',
    startAt: keepQuota && existing ? existing.startAt : now,
    endAt: addMonths(extendFrom, cycle === 'monthly' ? 1 : 12),
    quotaResetAt: keepQuota && existing ? existing.quotaResetAt : addMonths(now, 12),
    consultationsLimit: pkg.consultationsPerYear,
    documentReviewsLimit: pkg.documentReviewsPerYear,
    consultationsUsed: keepQuota && existing ? existing.consultationsUsed : 0,
    documentReviewsUsed: keepQuota && existing ? existing.documentReviewsUsed : 0,
    discountPercent: pkg.discountPercent,
    priority: pkg.priority,
    updatedAt: now,
  };
}

export async function cancelMembership(uid: string, reason = '') {
  requireActor();
  await db().update('memberships', uid, { status: 'cancelled', updatedAt: Date.now() });
  await notify(uid, msg('تم إيقاف عضويتك'), reason || msg('يرجى التواصل مع الإدارة لمعرفة التفاصيل.'), '/doctor/membership');
  await logAction('membership.cancelled', 'membership', uid, reason);
}

/* ---------------- Coupons (§4-3) ---------------- */

export function listCoupons() {
  return db().list<Coupon>('coupons').then((c) => c.sort(byNewest));
}

export async function saveCoupon(coupon: Coupon) {
  requireActor();
  const id = coupon.code.trim().toUpperCase();
  const now = Date.now();
  await db().set('coupons', id, { ...withoutId(coupon), code: id, createdAt: coupon.createdAt || now, updatedAt: now });
  await logAction(coupon.createdAt ? 'coupon.updated' : 'coupon.created', 'coupon', id, `${coupon.percentOff}%`);
  return id;
}

/** Checks a coupon code for a package + cycle; throws an AppError with the reason. */
export async function validateCoupon(code: string, pkg: Package, cycle: BillingCycle) {
  const id = code.trim().toUpperCase();
  if (!id) throw new AppError('app/coupon-invalid');
  let coupon: Coupon | null = null;
  try {
    coupon = await db().get<Coupon>('coupons', id);
  } catch {
    coupon = null;
  }
  if (!coupon || !coupon.active) throw new AppError('app/coupon-invalid');
  const today = todayIso();
  if ((coupon.validFrom && today < coupon.validFrom) || (coupon.validUntil && today > coupon.validUntil)) {
    throw new AppError('app/coupon-expired');
  }
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) throw new AppError('app/coupon-used-up');
  if ((coupon.packageIds.length && !coupon.packageIds.includes(pkg.id)) || (coupon.cycles.length && !coupon.cycles.includes(cycle))) {
    throw new AppError('app/coupon-not-applicable');
  }
  return coupon;
}

/* ---------------- Payments ---------------- */

export async function listMyPayments(uid: string) {
  const items = await db().list<Payment>('payments', { where: [['uid', '==', uid]] });
  return items.sort(byNewest);
}

export async function listPayments() {
  const items = await db().list<Payment>('payments', { orderBy: ['createdAt', 'desc'], limit: 1000 });
  return items.sort(byNewest);
}

export function getPayment(id: string) {
  return db().get<Payment>('payments', id);
}

function invoiceNumber() {
  const d = new Date();
  return `INV-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}-${randomCode(5)}`;
}

/**
 * Doctor reports a payment (PayPal capture, CliQ or bank transfer). Nothing is activated until
 * the admin matches it with the gateway / bank statement and confirms it (§11).
 */
export async function submitPayment(args: {
  profile: UserProfile;
  pkg: Package;
  cycle: BillingCycle;
  method: Extract<PaymentMethod, 'paypal' | 'cliq' | 'bank_transfer'>;
  usdRate: number;
  coupon?: Coupon | null;
  paypalOrderId?: string;
  reference?: string;
  note?: string;
}) {
  const q = quote(args.pkg, args.cycle, args.coupon, args.usdRate);
  const id = db().newId('payments');
  const data: Omit<Payment, 'id'> = {
    uid: args.profile.uid,
    doctorName: args.profile.fullName,
    doctorEmail: args.profile.email,
    packageId: args.pkg.id,
    packageCode: args.pkg.code,
    billingCycle: args.cycle,
    ...q,
    couponCode: args.coupon?.code ?? '',
    method: args.method,
    status: 'pending_review',
    paypalOrderId: args.paypalOrderId ?? '',
    reference: (args.reference ?? '').trim(),
    invoiceNumber: invoiceNumber(),
    note: (args.note ?? '').trim(),
    createdAt: Date.now(),
  };
  await db().set('payments', id, data);
  await logAction('payment.submitted', 'payment', id, `${args.pkg.code} — ${args.cycle} — ${args.method}`);
  return id;
}

/** Admin confirms a payment → membership becomes active (and optionally the account is approved). */
export async function confirmPayment(payment: Payment, pkg: Package, opts: { approveAccount: boolean }) {
  const actor = requireActor();
  const existing = await getMembership(payment.uid);
  const now = Date.now();
  const ops: BatchOp[] = [
    { kind: 'update', path: 'payments', id: payment.id, data: { status: 'confirmed', reviewedAt: now, reviewedBy: actor.uid } },
    { kind: 'set', path: 'memberships', id: payment.uid, data: membershipData(existing, payment.uid, pkg, payment.billingCycle) },
  ];
  if (opts.approveAccount) {
    ops.push({ kind: 'update', path: 'users', id: payment.uid, data: { status: 'active', updatedAt: now } });
  }
  if (payment.couponCode) {
    ops.push({ kind: 'update', path: 'coupons', id: payment.couponCode, data: { usedCount: db().increment(1), updatedAt: now } });
  }
  await db().batch(ops);
  await notify(
    payment.uid,
    msg('تم تفعيل عضويتك'),
    msg('تم تأكيد الدفع وتفعيل باقة {code} ({cycle}). الفاتورة متاحة في صفحة العضوية.', { code: pkg.code, cycle: BILLING_CYCLE_AR[payment.billingCycle] }),
    '/doctor/membership',
  );
  await logAction('payment.confirmed', 'payment', payment.id, `${payment.packageCode} — ${payment.amountJod} JOD`);
}

export async function rejectPayment(payment: Payment, note: string) {
  const actor = requireActor();
  await db().update('payments', payment.id, { status: 'rejected', note, reviewedAt: Date.now(), reviewedBy: actor.uid });
  await notify(payment.uid, msg('تعذّر تأكيد الدفع'), note || msg('يرجى التواصل مع الإدارة.'), '/doctor/membership');
  await logAction('payment.rejected', 'payment', payment.id, note);
}

/** Admin records an offline payment (bank transfer / CliQ / cash) and activates the membership in one step. */
export async function recordManualPayment(args: {
  doctor: UserProfile;
  pkg: Package;
  cycle: BillingCycle;
  method: Extract<PaymentMethod, 'bank_transfer' | 'cliq' | 'cash'>;
  usdRate: number;
  reference: string;
  note: string;
  coupon?: Coupon | null;
}) {
  const actor = requireActor();
  const existing = await getMembership(args.doctor.uid);
  const now = Date.now();
  const q = quote(args.pkg, args.cycle, args.coupon, args.usdRate);
  const id = db().newId('payments');
  const ops: BatchOp[] = [
    {
      kind: 'set',
      path: 'payments',
      id,
      data: {
        uid: args.doctor.uid,
        doctorName: args.doctor.fullName,
        doctorEmail: args.doctor.email,
        packageId: args.pkg.id,
        packageCode: args.pkg.code,
        billingCycle: args.cycle,
        ...q,
        couponCode: args.coupon?.code ?? '',
        method: args.method,
        status: 'confirmed',
        paypalOrderId: '',
        reference: args.reference.trim(),
        invoiceNumber: invoiceNumber(),
        note: args.note,
        createdAt: now,
        reviewedAt: now,
        reviewedBy: actor.uid,
      },
    },
    { kind: 'set', path: 'memberships', id: args.doctor.uid, data: membershipData(existing, args.doctor.uid, args.pkg, args.cycle) },
  ];
  if (args.coupon) {
    ops.push({ kind: 'update', path: 'coupons', id: args.coupon.code, data: { usedCount: db().increment(1), updatedAt: now } });
  }
  await db().batch(ops);
  await notify(args.doctor.uid, msg('تم تفعيل عضويتك'), msg('تم تفعيل باقة {code} ({cycle}).', { code: args.pkg.code, cycle: BILLING_CYCLE_AR[args.cycle] }), '/doctor/membership');
  await logAction('payment.recorded', 'payment', id, `${args.pkg.code} — ${q.amountJod} JOD — ${args.method}`);
  return id;
}

/* ---------------- Refunds (§12) ---------------- */

export const REFUND_WINDOW_DAYS = 14;

export function canRequestRefund(p: Payment) {
  return p.status === 'confirmed' && !p.refundStatus && Date.now() - p.createdAt <= REFUND_WINDOW_DAYS * 86400000;
}

export async function requestRefund(payment: Payment, reason: string) {
  if (!canRequestRefund(payment)) throw new AppError('app/refund-window');
  await db().update('payments', payment.id, {
    refundStatus: 'requested',
    refundReason: reason.trim(),
    refundRequestedAt: Date.now(),
  });
  await logAction('payment.refund_requested', 'payment', payment.id, reason.slice(0, 120));
}

export async function decideRefund(payment: Payment, approve: boolean, note: string, opts: { cancelMembership: boolean }) {
  const actor = requireActor();
  const now = Date.now();
  const ops: BatchOp[] = [
    {
      kind: 'update',
      path: 'payments',
      id: payment.id,
      data: {
        refundStatus: approve ? 'approved' : 'declined',
        refundNote: note.trim(),
        refundDecidedAt: now,
        reviewedBy: actor.uid,
        ...(approve ? { status: 'refunded' } : {}),
      },
    },
  ];
  if (approve && opts.cancelMembership) {
    ops.push({ kind: 'update', path: 'memberships', id: payment.uid, data: { status: 'cancelled', updatedAt: now } });
  }
  await db().batch(ops);
  await notify(
    payment.uid,
    msg(approve ? 'تمت الموافقة على طلب الاسترداد' : 'تعذّرت الموافقة على طلب الاسترداد'),
    note || msg(approve ? 'سيتم تحويل المبلغ بنفس وسيلة الدفع.' : 'راجع سياسة الاسترداد أو تواصل معنا.'),
    '/doctor/membership',
  );
  await logAction(approve ? 'payment.refunded' : 'payment.refund_declined', 'payment', payment.id, note);
}
