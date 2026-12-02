import { backend } from '../backend';
import { requireActor } from '../session';
import type { Article, ContactMessage, MessageKind } from '../types';
import { msg } from '../stored';
import { byNewest, logAction, notify, withoutId } from './core';

const db = () => backend().db;

/* ---------------- Knowledge center (§13) ---------------- */

/**
 * Published articles. Visitors only get public ones; active members also get member-only
 * guides. Queries mirror the Security Rules so they are never rejected.
 */
export async function listArticles(opts: { scope: 'public' | 'members' | 'all' }) {
  const where: Array<[string, '==', unknown]> =
    opts.scope === 'all'
      ? []
      : opts.scope === 'public'
        ? [
            ['published', '==', true],
            ['audience', '==', 'public'],
          ]
        : [['published', '==', true]];
  const items = await db().list<Article>('articles', { where });
  return items.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getArticle(id: string) {
  return db().get<Article>('articles', id);
}

export async function saveArticle(article: Article) {
  requireActor();
  const id = article.id || db().newId('articles');
  const now = Date.now();
  await db().set('articles', id, { ...withoutId(article), createdAt: article.createdAt || now, updatedAt: now });
  await logAction(article.id ? 'article.updated' : 'article.created', 'article', id, article.title);
  return id;
}

/* ---------------- Contact & support messages ---------------- */

export interface NewMessageInput {
  kind: MessageKind;
  uid: string | null;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export async function submitMessage(input: NewMessageInput) {
  const id = db().newId('contactMessages');
  await db().set('contactMessages', id, {
    kind: input.kind,
    uid: input.uid,
    name: input.name.trim().slice(0, 120),
    email: input.email.trim().toLowerCase().slice(0, 160),
    phone: input.phone.trim().slice(0, 30),
    subject: input.subject.trim().slice(0, 200),
    message: input.message.trim().slice(0, 4000),
    status: 'new',
    reply: '',
    createdAt: Date.now(),
  });
  if (input.uid) await logAction('support.message_sent', 'message', id, input.subject.slice(0, 80));
  return id;
}

export async function listMyMessages(uid: string) {
  const items = await db().list<ContactMessage>('contactMessages', { where: [['uid', '==', uid]] });
  return items.sort(byNewest);
}

export async function listMessages() {
  const items = await db().list<ContactMessage>('contactMessages', { orderBy: ['createdAt', 'desc'], limit: 500 });
  return items.sort(byNewest);
}

export async function replyToMessage(m: ContactMessage, reply: string) {
  requireActor();
  await db().update('contactMessages', m.id, { reply: reply.trim(), status: 'replied', repliedAt: Date.now() });
  if (m.uid) await notify(m.uid, msg('رد على رسالتك: {subject}', { subject: m.subject }), reply.slice(0, 140), '/doctor/support');
  await logAction('support.replied', 'message', m.id, m.subject.slice(0, 80));
}

export async function closeMessage(msg: ContactMessage) {
  requireActor();
  await db().update('contactMessages', msg.id, { status: 'closed' });
  await logAction('support.closed', 'message', msg.id, msg.subject.slice(0, 80));
}
