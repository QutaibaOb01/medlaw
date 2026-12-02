import { backend } from '../backend';
import { DEFAULT_PACKAGES, DEFAULT_SETTINGS } from '../defaults';
import { currentActor, requireActor, type Actor } from '../session';
import { arabicOf, msg, type StoredText } from '../stored';
import type { AppNotification, AuditEntry, Package, SiteSettings, UserProfile } from '../types';

const db = () => backend().db;

/** Strips the `id` field before writing a document. */
export function withoutId<T extends { id?: string }>(obj: T): Omit<T, 'id'> {
  const { id: _id, ...rest } = obj;
  void _id;
  return rest;
}

export const byNewest = <T extends { createdAt: number }>(a: T, b: T) => b.createdAt - a.createdAt;

/* ---------------- Audit log (create-only; Security Rules forbid edits) ---------------- */

export async function logAction(action: string, targetType: string, targetId: string, details = '', as?: Actor) {
  const a = as ?? currentActor();
  if (!a) return;
  try {
    await db().set('auditLogs', db().newId('auditLogs'), {
      actorId: a.uid,
      actorName: a.name,
      actorRole: a.role,
      action,
      targetType,
      targetId,
      details,
      createdAt: Date.now(),
    });
  } catch (e) {
    console.warn('Audit log write failed', e);
  }
}

export function listAudit(max = 500) {
  return db().list<AuditEntry>('auditLogs', { orderBy: ['createdAt', 'desc'], limit: max });
}

/* ---------------- Notifications ---------------- */

/** Title/body: a template (shown in each reader's language) or text typed by a user (shown as written). */
export type MessageText = StoredText | string;

function notificationData(uid: string, title: MessageText, body: MessageText, link: string) {
  const tpl: { t?: StoredText; b?: StoredText } = {};
  if (typeof title !== 'string') tpl.t = title;
  if (typeof body !== 'string') tpl.b = body;
  return {
    uid,
    title: arabicOf(title),
    body: arabicOf(body),
    link,
    read: false,
    ...(tpl.t || tpl.b ? { tpl } : {}),
    createdAt: Date.now(),
  };
}

export async function notify(uid: string | null | undefined, title: MessageText, body: MessageText, link = '', requestId?: string) {
  if (!uid) return;
  try {
    await db().set('notifications', db().newId('notifications'), {
      ...notificationData(uid, title, body, link),
      ...(requestId ? { requestId } : {}),
    });
  } catch (e) {
    console.warn('Notification write failed', e);
  }
}

/**
 * Creates a notification once (deterministic id). Used for early-warning reminders (§14-ب)
 * that are generated when the member opens the dashboard — no server job needed.
 */
export async function notifyOnce(id: string, uid: string, title: MessageText, body: MessageText, link = '') {
  try {
    const existing = await db().get<AppNotification>('notifications', id);
    if (existing) return false;
    await db().set('notifications', id, notificationData(uid, title, body, link));
    return true;
  } catch (e) {
    console.warn('Reminder write failed', e);
    return false;
  }
}

export async function listMyNotifications(uid: string, max = 40) {
  const items = await db().list<AppNotification>('notifications', { where: [['uid', '==', uid]] });
  return items.sort(byNewest).slice(0, max);
}

export async function markNotificationsRead(ids: string[]) {
  await Promise.all(ids.map((id) => db().update('notifications', id, { read: true })));
}

/* ---------------- Users ---------------- */

export function getUser(uid: string) {
  return db().get<UserProfile>('users', uid);
}

export async function listUsers(filter: { role?: string; status?: string } = {}) {
  const where: Array<[string, '==', unknown]> = [];
  if (filter.role) where.push(['role', '==', filter.role]);
  if (filter.status) where.push(['status', '==', filter.status]);
  const users = await db().list<UserProfile>('users', { where });
  return users.sort(byNewest);
}

const homeLink = (role: UserProfile['role']) => (role === 'admin' ? '/admin' : role === 'lawyer' ? '/lawyer' : '/doctor');

export async function setUserStatus(user: UserProfile, status: UserProfile['status'], note = '') {
  requireActor();
  await db().update('users', user.uid, { status, reviewNote: note, updatedAt: Date.now() });
  const messages: Record<string, [MessageText, MessageText]> = {
    active: [msg('تم اعتماد حسابك'), msg('تمت مراجعة بياناتك واعتماد حسابك في MedLaw.')],
    rejected: [msg('تعذّر اعتماد حسابك'), note || msg('يرجى التواصل مع الإدارة لمعرفة التفاصيل.')],
    suspended: [msg('تم إيقاف حسابك مؤقتاً'), note || msg('يرجى التواصل مع الإدارة.')],
  };
  if (messages[status]) await notify(user.uid, messages[status][0], messages[status][1], homeLink(user.role));
  await logAction(`user.${status}`, 'user', user.uid, note || user.fullName);
}

export type ProfilePatch = Partial<
  Pick<
    UserProfile,
    | 'fullName'
    | 'phone'
    | 'nationalId'
    | 'specialty'
    | 'licenseExpiry'
    | 'workplace'
    | 'practiceType'
    | 'insuranceStatus'
    | 'insuranceExpiry'
  >
>;

export async function updateOwnProfile(profile: UserProfile, patch: ProfilePatch) {
  const data: Record<string, unknown> = { ...patch, updatedAt: Date.now() };
  if (patch.phone && patch.phone !== profile.phone) data.phoneVerified = false;
  await db().update('users', profile.uid, data);
  await logAction('user.profile_updated', 'user', profile.uid);
}

/** Admin correction of a member's data (§10: إضافة وتعديل الحسابات), including the licence number. */
export async function adminUpdateUser(user: UserProfile, patch: ProfilePatch & { licenseNumber?: string }) {
  requireActor();
  const changed = Object.entries(patch)
    .filter(([k, v]) => (user as unknown as Record<string, unknown>)[k] !== v)
    .map(([k]) => k);
  if (!changed.length) return;
  await db().update('users', user.uid, { ...patch, updatedAt: Date.now() });
  await logAction('user.updated_by_admin', 'user', user.uid, changed.join(', '));
}

/* ---------------- Packages ---------------- */

export async function listPackages(opts: { includeInactive?: boolean; fallback?: boolean } = {}) {
  let items: Package[] = [];
  try {
    items = await db().list<Package>('packages');
  } catch (e) {
    if (!opts.fallback) throw e;
  }
  if (!items.length && opts.fallback) items = DEFAULT_PACKAGES;
  return items
    .map((p) => ({ ...p, cycles: p.cycles?.length ? p.cycles : (['monthly', 'annual'] as Package['cycles']), coveredStages: p.coveredStages ?? [] }))
    .filter((p) => opts.includeInactive || p.active)
    .sort((a, b) => a.order - b.order);
}

export async function savePackage(pkg: Package, isNew = false) {
  requireActor();
  const id = isNew ? pkg.id.trim().toLowerCase() : pkg.id;
  await db().set('packages', id, { ...withoutId(pkg), updatedAt: Date.now() });
  await logAction(isNew ? 'package.created' : 'package.saved', 'package', id, `${pkg.code}: ${pkg.monthlyPrice}/${pkg.annualPrice} JOD`);
  return id;
}

export async function seedDefaultPackages() {
  requireActor();
  await db().batch(
    DEFAULT_PACKAGES.map((p) => ({
      kind: 'set' as const,
      path: 'packages',
      id: p.id,
      data: { ...withoutId(p), updatedAt: Date.now() },
    })),
  );
  await logAction('package.seeded', 'package', '*', 'BASIC, PLUS, PREMIUM');
}

/* ---------------- Settings ---------------- */

export function mergeSettings(s: Partial<SiteSettings> | null): SiteSettings {
  if (!s) return DEFAULT_SETTINGS;
  const en = { ...DEFAULT_SETTINGS.en, ...(s.en ?? {}) };
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    legal: { ...DEFAULT_SETTINGS.legal, ...(s.legal ?? {}) },
    faq: s.faq ?? DEFAULT_SETTINGS.faq,
    en: { ...en, legal: { ...DEFAULT_SETTINGS.en.legal, ...(s.en?.legal ?? {}) }, faq: s.en?.faq ?? DEFAULT_SETTINGS.en.faq },
  };
}

export async function getSettings(): Promise<SiteSettings> {
  try {
    return mergeSettings(await db().get<SiteSettings>('settings', 'site'));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: SiteSettings) {
  requireActor();
  await db().set('settings', 'site', { ...withoutId(settings), updatedAt: Date.now() });
  await logAction('settings.updated', 'settings', 'site');
}
