import { backend } from '../backend';
import { EVENT_KIND_AR } from '../constants';
import { isEn } from '../i18n';
import { localStamp } from '../format';
import { dateTimeParam, msg } from '../stored';
import { requireActor } from '../session';
import type { CaseEvent, EventKind, LegalRequest, Role, TimeEntry } from '../types';
import { byNewest, logAction, notify } from './core';

const db = () => backend().db;

/* ---------------- Appointments, hearings and deadlines (§9, §14-ب) ---------------- */

const byTime = (a: CaseEvent, b: CaseEvent) => a.at - b.at;

/**
 * Events of one file. The query always carries the viewer's own id so that the Security Rules
 * can prove a doctor / lawyer only receives events of their own files.
 */
export async function listRequestEvents(req: LegalRequest, viewer: Role, uid: string) {
  const where: Array<[string, '==', unknown]> = [['requestId', '==', req.id]];
  if (viewer === 'doctor') where.push(['doctorId', '==', uid]);
  if (viewer === 'lawyer') where.push(['lawyerUid', '==', uid]);
  const items = await db().list<CaseEvent>('events', { where });
  return items.sort(byTime);
}

export async function listMyEvents(viewer: Role, uid: string) {
  const where: Array<[string, '==', unknown]> =
    viewer === 'doctor' ? [['doctorId', '==', uid]] : viewer === 'lawyer' ? [['lawyerUid', '==', uid]] : [];
  const items = await db().list<CaseEvent>('events', { where });
  return items.sort(byTime);
}

export const upcoming = (events: CaseEvent[], days = 60) => {
  const now = Date.now();
  return events.filter((e) => !e.cancelled && e.at >= now - 3600000 && e.at <= now + days * 86400000);
};

export interface NewEventInput {
  kind: EventKind;
  title: string;
  at: number;
  location: string;
  notes: string;
}

export async function addEvent(req: LegalRequest, input: NewEventInput) {
  const actor = requireActor();
  const id = db().newId('events');
  const data: Omit<CaseEvent, 'id'> = {
    requestId: req.id,
    requestRef: req.ref,
    doctorId: req.doctorId,
    lawyerUid: req.lawyerUid,
    kind: input.kind,
    title: input.title.trim(),
    at: input.at,
    location: input.location.trim(),
    notes: input.notes.trim(),
    cancelled: false,
    createdBy: actor.uid,
    createdByName: actor.name,
    createdAt: Date.now(),
  };
  await db().set('events', id, data);
  const when = { title: data.title, at: dateTimeParam(input.at), place: data.location ? ` — ${data.location}` : '' };
  await notify(
    req.doctorId,
    msg('{kind} جديد على ملف {ref}', { kind: EVENT_KIND_AR[input.kind], ref: req.ref }),
    msg('{title} — {at}{place}', when),
    `/doctor/requests/${req.id}`,
    req.id,
  );
  if (actor.role === 'admin' && req.lawyerUid) {
    await notify(req.lawyerUid, msg('موعد جديد على ملف {ref}', { ref: req.ref }), msg('{title} — {at}{place}', when), `/lawyer/files/${req.id}`, req.id);
  }
  await logAction('event.created', 'request', req.id, `${req.ref}: ${data.title} @ ${localStamp(input.at)}`);
  return id;
}

export async function cancelEvent(req: LegalRequest, event: CaseEvent) {
  requireActor();
  await db().update('events', event.id, { cancelled: true });
  await notify(
    req.doctorId,
    msg('تم إلغاء موعد على ملف {ref}', { ref: req.ref }),
    msg('{title} — {at}', { title: event.title, at: dateTimeParam(event.at) }),
    `/doctor/requests/${req.id}`,
    req.id,
  );
  await logAction('event.cancelled', 'request', req.id, `${req.ref}: ${event.title}`);
}

/* ---------------- Lawyer work log (§9: تسجيل وقت العمل والمهام المنجزة) ---------------- */

export async function listTimeEntries(filter: { lawyerUid?: string; requestId?: string } = {}) {
  const where: Array<[string, '==', unknown]> = [];
  if (filter.lawyerUid) where.push(['lawyerUid', '==', filter.lawyerUid]);
  if (filter.requestId) where.push(['requestId', '==', filter.requestId]);
  const items = await db().list<TimeEntry>('timeEntries', { where });
  return items.sort(byNewest);
}

export async function addTimeEntry(req: LegalRequest, input: { minutes: number; task: string; date: string }) {
  const actor = requireActor();
  const id = db().newId('timeEntries');
  await db().set('timeEntries', id, {
    requestId: req.id,
    requestRef: req.ref,
    lawyerUid: actor.uid,
    lawyerName: actor.name,
    minutes: Math.round(input.minutes),
    task: input.task.trim(),
    date: input.date,
    createdAt: Date.now(),
  });
  await logAction('time.logged', 'request', req.id, `${req.ref}: ${input.minutes}m — ${input.task.slice(0, 80)}`);
  return id;
}

export const totalMinutes = (entries: TimeEntry[]) => entries.reduce((s, e) => s + e.minutes, 0);

export function formatMinutes(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (isEn()) {
    if (!h) return `${m} min`;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  if (!h) return `${m} دقيقة`;
  return m ? `${h} س ${m} د` : `${h} ساعة`;
}
