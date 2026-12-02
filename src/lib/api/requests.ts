import { features } from '../../config';
import { backend } from '../backend';
import type { BatchOp } from '../backend/types';
import { ACCEPTED_FILE_TYPES, DEFAULT_SECTOR, REQUEST_STATUS_AR, REQUEST_TYPE } from '../constants';
import { AppError } from '../errors';
import { randomCode } from '../format';
import { requireActor } from '../session';
import type {
  CaseEvent,
  Lawyer,
  LegalRequest,
  Membership,
  Priority,
  RequestFile,
  RequestStatus,
  RequestType,
  RequestUpdate,
  Role,
  UpdateVisibility,
  UserProfile,
} from '../types';
import { isMembershipActive } from './billing';
import { arabicOf, msg, type StoredText } from '../stored';
import { byNewest, logAction, notify } from './core';

const db = () => backend().db;

export interface NewRequestInput {
  type: RequestType;
  subject: string;
  description: string;
  /** Out of quota: the doctor asks for it as a paid additional service at the package discount. */
  additional?: boolean;
  legalArea?: string;
  urgency?: 'normal' | 'urgent' | 'very_urgent';
  contactMethod?: 'written' | 'video' | 'phone';
  documentType?: string;
  pageCount?: number;
  incidentType?: string;
  issuingAuthority?: string;
  incidentDate?: string;
  noticeDate?: string;
  deadline?: string;
  conflictParties?: string;
  conflictFacility?: string;
}

export function canSubmitRequests(profile: UserProfile | null, membership: Membership | null) {
  if (!profile || profile.status !== 'active') return { ok: false, reason: 'app/account-pending' } as const;
  if (!isMembershipActive(membership)) return { ok: false, reason: 'app/membership-inactive' } as const;
  return { ok: true, reason: '' } as const;
}

export function quotaLeft(membership: Membership | null, type: RequestType) {
  if (!membership) return 0;
  if (type === 'consultation') return Math.max(0, membership.consultationsLimit - membership.consultationsUsed);
  if (type === 'document_review') return Math.max(0, membership.documentReviewsLimit - membership.documentReviewsUsed);
  return Infinity;
}

/**
 * Creates a request with its own reference number (§22-6). Consultations and document reviews
 * consume one unit of the yearly quota in the same atomic batch (Security Rules verify the +1),
 * unless requested as an additional paid service. Defense requests start in conflict review:
 * detailed documents can be uploaded only after the conflict check is cleared (§14-د, §22-5).
 */
export async function createRequest(profile: UserProfile, membership: Membership | null, input: NewRequestInput) {
  const check = canSubmitRequests(profile, membership);
  if (!check.ok || !membership) throw new AppError(check.reason);

  const now = Date.now();
  const id = db().newId('requests');
  const ref = `${REQUEST_TYPE[input.type].prefix}-${new Date().getFullYear()}-${randomCode(5)}`;
  const status: RequestStatus = input.type === 'defense' ? 'conflict_review' : 'received';
  const priority: Priority = input.type === 'urgent' ? 'high' : membership.priority;
  const quotaType = input.type === 'consultation' || input.type === 'document_review';
  const additional = quotaType && Boolean(input.additional);

  const data: Record<string, unknown> = {
    ref,
    sector: profile.sector || DEFAULT_SECTOR,
    type: input.type,
    additional,
    doctorId: profile.uid,
    doctorName: profile.fullName,
    doctorPhone: profile.phone,
    doctorEmail: profile.email,
    doctorSpecialty: profile.specialty,
    doctorLicense: profile.licenseNumber,
    doctorInsurance: profile.insuranceStatus,
    status,
    priority,
    subject: input.subject.trim(),
    description: input.description.trim(),
    lawyerId: null,
    lawyerName: null,
    lawyerUid: null,
    createdAt: now,
    updatedAt: now,
  };

  if (input.type === 'consultation') {
    Object.assign(data, { legalArea: input.legalArea, urgency: input.urgency, contactMethod: input.contactMethod });
  }
  if (input.type === 'document_review') {
    Object.assign(data, { documentType: input.documentType, pageCount: input.pageCount ?? 0 });
  }
  if (input.type === 'defense') {
    const incidentMs = input.incidentDate ? new Date(input.incidentDate).getTime() : now;
    Object.assign(data, {
      incidentType: input.incidentType,
      issuingAuthority: input.issuingAuthority,
      incidentDate: input.incidentDate ?? '',
      noticeDate: input.noticeDate ?? '',
      deadline: input.deadline ?? '',
      preMembershipIncident: incidentMs < membership.startAt,
      conflictCheck: { parties: input.conflictParties ?? '', facility: input.conflictFacility ?? '', status: 'pending' },
    });
  }

  const ops: BatchOp[] = [{ kind: 'set', path: 'requests', id, data }];
  if (quotaType && !additional) {
    if (quotaLeft(membership, input.type) <= 0) throw new AppError('app/quota-exceeded');
    const field = input.type === 'consultation' ? 'consultationsUsed' : 'documentReviewsUsed';
    ops.push({ kind: 'update', path: 'memberships', id: profile.uid, data: { [field]: db().increment(1), updatedAt: now } });
  }

  await db().batch(ops);
  await logAction('request.created', 'request', id, `${ref}${additional ? ' (additional service)' : ''}`);
  return id;
}

export async function listMyRequests(uid: string) {
  const items = await db().list<LegalRequest>('requests', { where: [['doctorId', '==', uid]] });
  return items.sort(byNewest);
}

/** Only the files assigned to this lawyer — the rules reject any wider query (§22-4). */
export async function listLawyerRequests(uid: string) {
  const items = await db().list<LegalRequest>('requests', { where: [['lawyerUid', '==', uid]] });
  return items.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function listRequests() {
  return db().list<LegalRequest>('requests', { orderBy: ['createdAt', 'desc'], limit: 1000 });
}

export function getRequest(id: string) {
  return db().get<LegalRequest>('requests', id);
}

/* ---------------- Updates (notes) — visibility controlled per note (§5, §22-8) ---------------- */

export async function listUpdates(requestId: string, viewer: Role) {
  const items = await db().list<RequestUpdate>(`requests/${requestId}/updates`, {
    where: viewer === 'doctor' ? [['visibility', '==', 'doctor']] : [],
  });
  return items.sort((a, b) => a.createdAt - b.createdAt);
}

const doctorLink = (req: LegalRequest) => `/doctor/requests/${req.id}`;
const lawyerLink = (req: LegalRequest) => `/lawyer/files/${req.id}`;

export async function addUpdate(req: LegalRequest, text: string, visibility: UpdateVisibility) {
  const actor = requireActor();
  const vis: UpdateVisibility = actor.role === 'doctor' ? 'doctor' : visibility;
  await db().set(`requests/${req.id}/updates`, db().newId(`requests/${req.id}/updates`), {
    text: text.trim(),
    visibility: vis,
    authorId: actor.uid,
    authorName: actor.name,
    authorRole: actor.role,
    createdAt: Date.now(),
  });
  if (actor.role !== 'doctor' && vis === 'doctor') {
    await notify(req.doctorId, msg('رسالة جديدة على ملف {ref}', { ref: req.ref }), text.slice(0, 140), doctorLink(req), req.id);
  }
  if (actor.role !== 'lawyer' && req.lawyerUid) {
    await notify(req.lawyerUid, msg('رسالة جديدة على ملف {ref}', { ref: req.ref }), text.slice(0, 140), lawyerLink(req), req.id);
  }
  await logAction('request.note_added', 'request', req.id, `${req.ref} (${vis})`);
}

function statusSideEffects(req: LegalRequest, next: RequestStatus, now: number, closeReason?: string) {
  const data: Record<string, unknown> = { status: next };
  if (['in_progress', 'in_review', 'legal_evaluation', 'lawyer_assigned'].includes(next) && !req.startedAt) data.startedAt = now;
  if (['answered', 'completed'].includes(next)) data.respondedAt = now;
  if (next === 'closed') {
    data.closedAt = now;
    data.closeReason = closeReason ?? '';
  }
  return data;
}

function statusNote(next: RequestStatus, closeReason?: string): StoredText {
  return msg('تم تحديث حالة الملف إلى: {status}{reason}', { status: REQUEST_STATUS_AR[next], reason: closeReason ? ` — ${closeReason}` : '' });
}

/** A note written by a person is stored as typed; an automatic note is stored as a template. */
function noteFields(userNote: string | undefined, auto: StoredText | null) {
  const typed = userNote?.trim();
  if (typed) return { text: typed };
  if (auto) return { text: arabicOf(auto), tpl: auto };
  return null;
}

/* ---------------- Admin actions ---------------- */

export interface AdminRequestPatch {
  status?: RequestStatus;
  priority?: Priority;
  lawyer?: Lawyer | null;
  closeReason?: string;
  note?: string;
  noteVisibility?: UpdateVisibility;
}

export async function adminUpdateRequest(req: LegalRequest, patch: AdminRequestPatch) {
  const actor = requireActor();
  const now = Date.now();
  let data: Record<string, unknown> = { updatedAt: now };
  const changes: string[] = [];
  const lawyerChanged = patch.lawyer !== undefined && (patch.lawyer?.id ?? null) !== req.lawyerId;

  if (lawyerChanged && patch.lawyer && req.type === 'defense' && req.conflictCheck?.status !== 'cleared') {
    throw new AppError('app/conflict-pending');
  }

  if (patch.status && patch.status !== req.status) {
    data = { ...data, ...statusSideEffects(req, patch.status, now, patch.closeReason) };
    changes.push(`status: ${req.status} → ${patch.status}`);
  }
  if (patch.priority && patch.priority !== req.priority) {
    data.priority = patch.priority;
    changes.push(`priority: ${patch.priority}`);
  }
  if (lawyerChanged) {
    data.lawyerId = patch.lawyer?.id ?? null;
    data.lawyerName = patch.lawyer?.fullName ?? null;
    data.lawyerUid = patch.lawyer?.linkedUid ?? null;
    changes.push(`lawyer: ${patch.lawyer?.fullName ?? '—'}`);
    if (patch.lawyer && !data.status && ['received', 'approved', 'legal_evaluation', 'insurance_check'].includes(req.status)) {
      data = { ...data, ...statusSideEffects(req, 'lawyer_assigned', now) };
    }
  }

  const ops: BatchOp[] = [{ kind: 'update', path: 'requests', id: req.id, data }];
  const newStatus = data.status as RequestStatus | undefined;
  const note = noteFields(patch.note, newStatus ? statusNote(newStatus, patch.closeReason) : null);
  if (note) {
    const updatesPath = `requests/${req.id}/updates`;
    ops.push({
      kind: 'set',
      path: updatesPath,
      id: db().newId(updatesPath),
      data: {
        ...note,
        visibility: patch.note?.trim() ? (patch.noteVisibility ?? 'doctor') : 'doctor',
        authorId: actor.uid,
        authorName: actor.name,
        authorRole: actor.role,
        ...(newStatus ? { statusFrom: req.status, statusTo: newStatus } : {}),
        createdAt: now,
      },
    });
  }
  // keep the file's appointments visible to the newly assigned lawyer only
  if (lawyerChanged) {
    const events = await db().list<CaseEvent>('events', { where: [['requestId', '==', req.id]] });
    for (const ev of events) ops.push({ kind: 'update', path: 'events', id: ev.id, data: { lawyerUid: patch.lawyer?.linkedUid ?? null } });
  }

  await db().batch(ops);
  if (newStatus) {
    await notify(req.doctorId, msg('تحديث على ملف {ref}', { ref: req.ref }), msg(REQUEST_STATUS_AR[newStatus]), doctorLink(req), req.id);
  } else if (patch.note?.trim() && patch.noteVisibility !== 'internal') {
    await notify(req.doctorId, msg('رسالة جديدة على ملف {ref}', { ref: req.ref }), patch.note.slice(0, 140), doctorLink(req), req.id);
  }
  if (lawyerChanged && patch.lawyer?.linkedUid) {
    await notify(patch.lawyer.linkedUid, msg('تم إسناد ملف جديد إليك'), `${req.ref} — ${req.subject}`, lawyerLink(req), req.id);
  }
  await logAction('request.updated', 'request', req.id, `${req.ref} — ${changes.join('; ') || 'note'}`);
}

/** Records the conflict-of-interest decision (§14-د). Clearing it unlocks uploads and lawyer assignment. */
export async function reviewConflict(req: LegalRequest, result: 'cleared' | 'conflict', note = '') {
  const actor = requireActor();
  const now = Date.now();
  const status: RequestStatus = result === 'cleared' ? 'legal_evaluation' : 'closed';
  const tpl =
    result === 'cleared'
      ? msg('تم فحص تعارض المصالح ولا يوجد تعارض. يمكنك الآن رفع المستندات التفصيلية للملف.')
      : msg('تعذّر قبول الملف بسبب وجود تعارض في المصالح.{note}', { note: note ? ` ${note}` : '' });
  const updatesPath = `requests/${req.id}/updates`;
  await db().batch([
    {
      kind: 'update',
      path: 'requests',
      id: req.id,
      data: {
        'conflictCheck.status': result,
        'conflictCheck.reviewedAt': now,
        'conflictCheck.reviewedBy': actor.uid,
        status,
        updatedAt: now,
        ...(result === 'cleared' && !req.startedAt ? { startedAt: now } : {}),
        ...(result === 'conflict' ? { closedAt: now, closeReason: 'تعارض مصالح' } : {}),
      },
    },
    {
      kind: 'set',
      path: updatesPath,
      id: db().newId(updatesPath),
      data: {
        text: arabicOf(tpl),
        tpl,
        visibility: 'doctor',
        authorId: actor.uid,
        authorName: actor.name,
        authorRole: actor.role,
        statusFrom: req.status,
        statusTo: status,
        createdAt: now,
      },
    },
  ]);
  await notify(req.doctorId, msg('نتيجة فحص تعارض المصالح — {ref}', { ref: req.ref }), tpl, doctorLink(req), req.id);
  await logAction(`request.conflict_${result}`, 'request', req.id, req.ref);
}

/* ---------------- Lawyer actions (§9) ---------------- */

export interface LawyerRequestPatch {
  status?: RequestStatus;
  closeReason?: string;
  durationMinutes?: number;
  note?: string;
  noteVisibility?: UpdateVisibility;
}

/**
 * The assigned lawyer updates the file: status, consultation reply + duration, documents request,
 * closing with a reason. Assignment and priority stay with the admin. Every change is dated and logged.
 */
export async function lawyerUpdateRequest(req: LegalRequest, patch: LawyerRequestPatch) {
  const actor = requireActor();
  if (req.lawyerUid !== actor.uid) throw new AppError('app/not-assigned');
  const now = Date.now();
  let data: Record<string, unknown> = { updatedAt: now };
  const changes: string[] = [];
  if (patch.status && patch.status !== req.status) {
    data = { ...data, ...statusSideEffects(req, patch.status, now, patch.closeReason) };
    changes.push(`status: ${req.status} → ${patch.status}`);
  }
  if (patch.durationMinutes !== undefined && patch.durationMinutes !== req.durationMinutes) {
    data.durationMinutes = patch.durationMinutes;
    changes.push(`duration: ${patch.durationMinutes}m`);
  }
  const newStatus = data.status as RequestStatus | undefined;
  const ops: BatchOp[] = [{ kind: 'update', path: 'requests', id: req.id, data }];
  const note = noteFields(patch.note, newStatus ? statusNote(newStatus, patch.closeReason) : null);
  const typedNote = patch.note?.trim() ?? '';
  const vis: UpdateVisibility = typedNote ? (patch.noteVisibility ?? 'doctor') : 'doctor';
  if (note) {
    const updatesPath = `requests/${req.id}/updates`;
    ops.push({
      kind: 'set',
      path: updatesPath,
      id: db().newId(updatesPath),
      data: {
        ...note,
        visibility: vis,
        authorId: actor.uid,
        authorName: actor.name,
        authorRole: actor.role,
        ...(newStatus ? { statusFrom: req.status, statusTo: newStatus } : {}),
        createdAt: now,
      },
    });
  }
  await db().batch(ops);
  if (newStatus === 'awaiting_info') {
    await notify(req.doctorId, msg('مطلوب استكمال مستندات — {ref}', { ref: req.ref }), typedNote.slice(0, 140) || msg('راجع رسالة المحامي على الملف.'), doctorLink(req), req.id);
  } else if (newStatus) {
    await notify(req.doctorId, msg('تحديث على ملف {ref}', { ref: req.ref }), msg(REQUEST_STATUS_AR[newStatus]), doctorLink(req), req.id);
  } else if (typedNote && vis === 'doctor') {
    await notify(req.doctorId, msg('رسالة جديدة على ملف {ref}', { ref: req.ref }), typedNote.slice(0, 140), doctorLink(req), req.id);
  }
  await logAction('request.lawyer_updated', 'request', req.id, `${req.ref} — ${changes.join('; ') || 'note'}`);
}

/* ---------------- Files ---------------- */

export function canUploadFiles(req: LegalRequest, role: Role) {
  if (!features.uploads) return { ok: false, reason: 'app/uploads-disabled' } as const;
  if (req.status === 'closed') return { ok: false, reason: 'closed' } as const;
  // No case documents enter a defense file — from anyone — before the conflict check is cleared (§22-5).
  if (req.type === 'defense' && req.conflictCheck?.status !== 'cleared') {
    return { ok: false, reason: 'conflict' } as const;
  }
  void role;
  return { ok: true, reason: '' } as const;
}

export function validateFile(file: File, maxMb: number) {
  if (!ACCEPTED_FILE_TYPES.split(',').includes(file.type)) throw new AppError('app/file-type');
  if (file.size > maxMb * 1024 * 1024) throw new AppError('app/file-too-large');
}

export async function uploadRequestFile(
  req: LegalRequest,
  file: File,
  opts: { maxMb: number; version?: 'original' | 'revised'; onProgress?: (p: number) => void },
) {
  const actor = requireActor();
  const allowed = canUploadFiles(req, actor.role);
  if (!allowed.ok) throw new AppError(allowed.reason === 'conflict' ? 'app/conflict-uploads' : allowed.reason === 'closed' ? 'app/request-closed' : 'app/uploads-disabled');
  validateFile(file, Math.min(opts.maxMb, 20));
  const safeName = file.name.replace(/[^\p{L}\p{N}._-]+/gu, '-').slice(-80);
  const path = `requests/${req.id}/${Date.now()}-${safeName}`;
  await backend().storage.upload(path, file, opts.onProgress);
  const filesPath = `requests/${req.id}/files`;
  await db().set(filesPath, db().newId(filesPath), {
    name: file.name,
    path,
    size: file.size,
    contentType: file.type,
    version: opts.version ?? 'original',
    uploadedBy: actor.uid,
    uploadedByName: actor.name,
    uploadedByRole: actor.role,
    createdAt: Date.now(),
  });
  if (actor.role !== 'doctor') {
    await notify(req.doctorId, msg('مستند جديد على ملف {ref}', { ref: req.ref }), file.name, doctorLink(req), req.id);
  }
  if (actor.role !== 'lawyer' && req.lawyerUid) {
    await notify(req.lawyerUid, msg('مستند جديد على ملف {ref}', { ref: req.ref }), file.name, lawyerLink(req), req.id);
  }
  await logAction('request.file_uploaded', 'request', req.id, `${req.ref}: ${file.name}`);
}

export async function listFiles(requestId: string) {
  const items = await db().list<RequestFile>(`requests/${requestId}/files`);
  return items.sort(byNewest);
}

/** Opening a document is logged too (§17: تسجيل عمليات التحميل). */
export async function openRequestFile(req: LegalRequest, file: RequestFile) {
  const url = await backend().storage.url(file.path);
  await logAction('request.file_opened', 'request', req.id, `${req.ref}: ${file.name}`);
  return url;
}
