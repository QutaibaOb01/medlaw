import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import {
  AccountStatusBadge,
  Alert,
  Badge,
  Empty,
  Field,
  LoadError,
  PageLoading,
  PriorityBadge,
  RequestStatusBadge,
  useToast,
} from '../../components/ui';
import { getUser } from '../../lib/api/core';
import { addEvent, addTimeEntry, cancelEvent, formatMinutes, listRequestEvents, listTimeEntries, totalMinutes } from '../../lib/api/events';
import { listLawyers } from '../../lib/api/lawyers';
import {
  addUpdate,
  adminUpdateRequest,
  canUploadFiles,
  getRequest,
  lawyerUpdateRequest,
  listFiles,
  listUpdates,
  openRequestFile,
  reviewConflict,
  uploadRequestFile,
} from '../../lib/api/requests';
import { useAuth } from '../../lib/auth';
import {
  ACCEPTED_FILE_TYPES,
  ADMIN_STATUSES,
  CONTACT_METHOD,
  EVENT_KIND,
  INSURANCE_STATUS,
  LAWYER_STATUSES,
  PRIORITY,
  REQUEST_STATUS,
  REQUEST_TYPE,
  ROLE_LABEL,
  STATUS_FLOW,
  URGENCY,
} from '../../lib/constants';
import { errorMessage } from '../../lib/errors';
import { formatBytes, formatDate, formatDateTime, todayIso, weekday } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import type {
  CaseEvent,
  EventKind,
  Lawyer,
  LegalRequest,
  Priority,
  RequestFile,
  RequestStatus,
  RequestUpdate,
  Role,
  TimeEntry,
  UpdateVisibility,
} from '../../lib/types';

type Viewer = 'doctor' | 'lawyer' | 'admin';

const BACK: Record<Viewer, [string, string]> = {
  doctor: ['/doctor/requests', 'ملفي القانوني'],
  lawyer: ['/lawyer/files', 'الملفات المسندة إليّ'],
  admin: ['/admin/requests', 'كل الطلبات'],
};

function Timeline({ req }: { req: LegalRequest }) {
  const flow = STATUS_FLOW[req.type];
  const idx = flow.indexOf(req.status);
  return (
    <ol className="timeline">
      {flow.map((s, i) => {
        const state = req.status === 'closed' || i < idx ? 'done' : i === idx ? 'current' : 'pending';
        return (
          <li key={s} className={state}>
            <span className="dot">{state === 'done' && <Icon name="check" size={14} strokeWidth={3} />}</span>
            <span className="step-title">{REQUEST_STATUS[s].label}</span>
          </li>
        );
      })}
      {idx === -1 && req.status !== 'closed' && (
        <li className="current">
          <span className="dot" />
          <span className="step-title">{REQUEST_STATUS[req.status].label}</span>
        </li>
      )}
    </ol>
  );
}

/* ---------------- Messages & notes ---------------- */

function MessagesCard({ req, viewer, updates, onChange }: { req: LegalRequest; viewer: Viewer; updates: RequestUpdate[]; onChange: () => void }) {
  const toast = useToast();
  const action = useAction();
  const [text, setText] = useState('');
  const [visibility, setVisibility] = useState<UpdateVisibility>('doctor');
  const staff = viewer !== 'doctor';

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const ok = await action.run(async () => {
      await addUpdate(req, text, staff ? visibility : 'doctor');
      return true;
    });
    if (ok) {
      setText('');
      toast('تم الإرسال.');
      onChange();
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <h2 className="card-title">{staff ? 'الملاحظات القانونية والمراسلات' : 'المراسلات والتحديثات'}</h2>
        <span className="xsmall muted">كل إجراء مؤرّخ ومسجّل باسم من قام به</span>
      </div>
      {updates.length === 0 ? (
        <p className="muted small" style={{ marginBottom: 12 }}>
          لا توجد رسائل بعد.
        </p>
      ) : (
        <ul className="list-plain" style={{ gap: 10, marginBottom: 16 }}>
          {updates.map((u) => (
            <li key={u.id} className={`update-item ${u.visibility === 'internal' ? 'internal' : ''}`}>
              <div className="row row-between" style={{ gap: 8 }}>
                <span className="small bold">
                  {u.authorName} <span className="muted">· {ROLE_LABEL[u.authorRole]}</span>
                </span>
                <span className="xsmall muted">{formatDateTime(u.createdAt)}</span>
              </div>
              {u.statusTo && (
                <p className="xsmall" style={{ margin: '6px 0' }}>
                  <RequestStatusBadge status={u.statusTo} />
                </p>
              )}
              <p className="pre-line" style={{ lineHeight: 1.8, marginTop: 4 }}>
                {u.text}
              </p>
              {u.visibility === 'internal' && (
                <p className="xsmall bold" style={{ marginTop: 6 }}>
                  ملاحظة داخلية — لا تظهر للطبيب
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {req.status !== 'closed' && (
        <form className="stack" style={{ gap: 10 }} onSubmit={send}>
          {action.error && <Alert kind="danger">{action.error}</Alert>}
          <label htmlFor="message" className="field-label">
            {staff ? 'إضافة ملاحظة قانونية أو رسالة' : 'رسالة إلى الفريق القانوني'}
          </label>
          <textarea id="message" className="textarea" style={{ minHeight: 90 }} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="row">
            {staff && (
              <select className="select" style={{ width: 'auto' }} aria-label="ظهور الملاحظة" value={visibility} onChange={(e) => setVisibility(e.target.value as UpdateVisibility)}>
                <option value="doctor">تظهر للطبيب</option>
                <option value="internal">ملاحظة داخلية</option>
              </select>
            )}
            <button type="submit" className="btn btn-primary" disabled={action.busy || !text.trim()}>
              إرسال
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

/* ---------------- Documents ---------------- */

function FilesCard({ req, viewer, files, onChange }: { req: LegalRequest; viewer: Viewer; files: RequestFile[]; onChange: () => void }) {
  const toast = useToast();
  const { settings } = useSettings();
  const action = useAction();
  const [file, setFile] = useState<File | null>(null);
  const [version, setVersion] = useState<'original' | 'revised'>(viewer === 'doctor' ? 'original' : 'revised');
  const [progress, setProgress] = useState(0);
  const role: Role = viewer;
  const check = canUploadFiles(req, role);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    const ok = await action.run(async () => {
      await uploadRequestFile(req, file, { maxMb: settings.maxUploadMb, version, onProgress: setProgress });
      return true;
    });
    setProgress(0);
    if (ok) {
      setFile(null);
      toast('تم رفع الملف.');
      onChange();
    }
  };

  const open = async (f: RequestFile) => {
    try {
      window.open(await openRequestFile(req, f), '_blank', 'noopener');
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <h2 className="card-title">المستندات والمذكرات</h2>
        <span className="xsmall muted">تُحفظ النسخة الأصلية والمعدّلة مع تاريخ كل منها</span>
      </div>
      {files.length === 0 ? (
        <Empty icon="file">لا توجد مستندات مرفوعة.</Empty>
      ) : (
        <div>
          {files.map((f) => (
            <div key={f.id} className="file-row">
              <span className="icon-circle" style={{ width: 40, height: 40 }}>
                <Icon name="fileText" size={18} />
              </span>
              <div className="grow">
                <p className="small bold" style={{ overflowWrap: 'anywhere' }}>
                  {f.name}
                </p>
                <p className="xsmall muted">
                  <Badge tone={f.version === 'revised' ? 'teal' : 'gray'}>{f.version === 'revised' ? 'نسخة معدّلة / مذكرة' : 'نسخة أصلية'}</Badge> ·{' '}
                  {formatBytes(f.size)} · {f.uploadedByName} ({ROLE_LABEL[f.uploadedByRole]}) · {formatDateTime(f.createdAt)}
                </p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => open(f)}>
                <Icon name="download" size={16} />
                عرض
              </button>
            </div>
          ))}
        </div>
      )}
      <div style={{ marginTop: 14 }}>
        {check.ok ? (
          <form className="row" onSubmit={send}>
            <label htmlFor="upload" className="sr-only">
              اختر ملفاً
            </label>
            <input id="upload" className="input grow" style={{ flex: '1 1 240px' }} type="file" accept={ACCEPTED_FILE_TYPES} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            {viewer !== 'doctor' && (
              <select className="select" style={{ width: 'auto' }} aria-label="نوع النسخة" value={version} onChange={(e) => setVersion(e.target.value as 'original' | 'revised')}>
                <option value="revised">نسخة معدّلة / مذكرة</option>
                <option value="original">مستند أصلي</option>
              </select>
            )}
            <button type="submit" className="btn btn-outline" disabled={!file || action.busy}>
              <Icon name="upload" size={18} />
              {action.busy ? `جارٍ الرفع ${progress}%` : 'رفع'}
            </button>
            {action.error && <Alert kind="danger">{action.error}</Alert>}
          </form>
        ) : check.reason === 'conflict' ? (
          <p className="hint">
            <Icon name="lock" size={14} /> يُتاح رفع المستندات التفصيلية بعد اجتياز فحص تعارض المصالح.
          </p>
        ) : check.reason === 'app/uploads-disabled' ? (
          <p className="hint">رفع الملفات قيد التفعيل على الخادم (يتطلب تفعيل التخزين في Firebase).</p>
        ) : null}
        <p className="xsmall muted" style={{ marginTop: 8 }}>
          الحد الأقصى لحجم الملف {Math.min(settings.maxUploadMb, 20)} ميغابايت · PDF أو صورة أو Word.
        </p>
      </div>
    </section>
  );
}

/* ---------------- Appointments & hearings ---------------- */

function EventsCard({ req, viewer, events, onChange }: { req: LegalRequest; viewer: Viewer; events: CaseEvent[]; onChange: () => void }) {
  const toast = useToast();
  const action = useAction();
  const [show, setShow] = useState(false);
  const [kind, setKind] = useState<EventKind>('meeting');
  const [title, setTitle] = useState('');
  const [at, setAt] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const canEdit = viewer !== 'doctor' && req.status !== 'closed';

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !at) {
      action.setError('أدخل عنوان الموعد وتاريخه.');
      return;
    }
    const ok = await action.run(async () => {
      await addEvent(req, { kind, title, at: new Date(at).getTime(), location, notes });
      return true;
    });
    if (ok) {
      setTitle('');
      setAt('');
      setLocation('');
      setNotes('');
      setShow(false);
      toast('تمت إضافة الموعد وإشعار الطبيب.');
      onChange();
    }
  };

  const cancel = async (ev: CaseEvent) => {
    const ok = await action.run(async () => {
      await cancelEvent(req, ev);
      return true;
    });
    if (ok) {
      toast('تم إلغاء الموعد.');
      onChange();
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <h2 className="card-title">المواعيد والجلسات</h2>
        {canEdit && !show && (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setShow(true)}>
            <Icon name="plus" size={16} />
            موعد جديد
          </button>
        )}
      </div>
      {events.length === 0 ? (
        <p className="muted small">لا توجد مواعيد مسجّلة على هذا الملف.</p>
      ) : (
        <ul className="list-plain" style={{ gap: 8 }}>
          {events.map((ev) => (
            <li key={ev.id} className="list-item" style={{ opacity: ev.cancelled ? 0.55 : 1 }}>
              <div className="date-chip">
                <span>{weekday(ev.at)}</span>
                <strong>{new Date(ev.at).getDate()}</strong>
              </div>
              <div className="grow">
                <p className="small bold" style={{ textDecoration: ev.cancelled ? 'line-through' : undefined }}>
                  {ev.title}
                </p>
                <p className="xsmall muted">
                  {formatDateTime(ev.at)}
                  {ev.location ? ` · ${ev.location}` : ''} · أضافه {ev.createdByName}
                </p>
                {ev.notes && <p className="xsmall text-2">{ev.notes}</p>}
              </div>
              <Badge tone={ev.cancelled ? 'gray' : EVENT_KIND[ev.kind].tone}>{ev.cancelled ? 'ملغى' : EVENT_KIND[ev.kind].label}</Badge>
              {canEdit && !ev.cancelled && ev.at > Date.now() && (
                <button type="button" className="btn btn-ghost btn-sm" disabled={action.busy} onClick={() => cancel(ev)}>
                  إلغاء
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && show && (
        <form className="stack" style={{ gap: 12, marginTop: 16 }} onSubmit={save}>
          {action.error && <Alert kind="danger">{action.error}</Alert>}
          <div className="form-grid">
            <Field label="النوع" htmlFor="evKind">
              <select id="evKind" className="select" value={kind} onChange={(e) => setKind(e.target.value as EventKind)}>
                {(Object.keys(EVENT_KIND) as EventKind[]).map((k) => (
                  <option key={k} value={k}>
                    {EVENT_KIND[k].label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="التاريخ والوقت" htmlFor="evAt" required>
              <input id="evAt" type="datetime-local" className="input" value={at} onChange={(e) => setAt(e.target.value)} />
            </Field>
            <Field label="العنوان" htmlFor="evTitle" required>
              <input id="evTitle" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: جلسة أمام لجنة الشكاوى" />
            </Field>
            <Field label="المكان" htmlFor="evLoc">
              <input id="evLoc" className="input" value={location} onChange={(e) => setLocation(e.target.value)} />
            </Field>
          </div>
          <Field label="ملاحظات للطبيب" htmlFor="evNotes">
            <input id="evNotes" className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <div className="row">
            <button type="submit" className="btn btn-primary" disabled={action.busy}>
              حفظ الموعد
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setShow(false)}>
              إلغاء
            </button>
          </div>
          <p className="hint">يصل للطبيب إشعار فوري بالموعد، وتذكير قبل موعده بيومين.</p>
        </form>
      )}
    </section>
  );
}

/* ---------------- Lawyer work log ---------------- */

function TimeCard({ req, viewer, entries, onChange }: { req: LegalRequest; viewer: Viewer; entries: TimeEntry[]; onChange: () => void }) {
  const toast = useToast();
  const action = useAction();
  const [minutes, setMinutes] = useState('30');
  const [task, setTask] = useState('');
  const [date, setDate] = useState(todayIso());

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const m = Number(minutes);
    if (!task.trim() || !(m > 0) || m > 24 * 60) {
      action.setError('أدخل وصف المهمة ومدة صحيحة بالدقائق.');
      return;
    }
    const ok = await action.run(async () => {
      await addTimeEntry(req, { minutes: m, task, date });
      return true;
    });
    if (ok) {
      setTask('');
      toast('تم تسجيل الوقت.');
      onChange();
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <h2 className="card-title">سجل العمل والمهام</h2>
        <span className="small bold">{formatMinutes(totalMinutes(entries))}</span>
      </div>
      {entries.length === 0 ? (
        <p className="muted small">لا يوجد وقت مسجّل بعد.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>المهمة</th>
                <th>المدة</th>
                {viewer === 'admin' && <th>المحامي</th>}
              </tr>
            </thead>
            <tbody>
              {entries.map((t) => (
                <tr key={t.id}>
                  <td className="nowrap">{formatDate(t.date)}</td>
                  <td>{t.task}</td>
                  <td className="nowrap">{formatMinutes(t.minutes)}</td>
                  {viewer === 'admin' && <td>{t.lawyerName}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {viewer === 'lawyer' && (
        <form className="row" style={{ marginTop: 14, alignItems: 'flex-end' }} onSubmit={save}>
          <Field label="المهمة المنجزة" htmlFor="tTask" className="grow">
            <input id="tTask" className="input" value={task} onChange={(e) => setTask(e.target.value)} placeholder="مثال: إعداد مذكرة الدفاع" />
          </Field>
          <Field label="المدة (دقيقة)" htmlFor="tMin">
            <input id="tMin" type="number" min={1} max={1440} className="input" style={{ width: 110 }} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </Field>
          <Field label="التاريخ" htmlFor="tDate">
            <input id="tDate" type="date" className="input" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <button type="submit" className="btn btn-outline" disabled={action.busy}>
            تسجيل
          </button>
          {action.error && <Alert kind="danger">{action.error}</Alert>}
        </form>
      )}
    </section>
  );
}

/* ---------------- Side panels ---------------- */

function AdminPanel({ req, lawyers, onChange }: { req: LegalRequest; lawyers: Lawyer[]; onChange: () => void }) {
  const toast = useToast();
  const action = useAction();
  const [status, setStatus] = useState<RequestStatus>(req.status);
  const [priority, setPriority] = useState<Priority>(req.priority);
  const [lawyerId, setLawyerId] = useState(req.lawyerId ?? '');
  const [closeReason, setCloseReason] = useState('');
  const [note, setNote] = useState('');
  const [noteVis, setNoteVis] = useState<UpdateVisibility>('doctor');
  const doctor = useLoad(() => getUser(req.doctorId), [req.doctorId]);

  useEffect(() => {
    setStatus(req.status);
    setPriority(req.priority);
    setLawyerId(req.lawyerId ?? '');
  }, [req]);

  const conflictLocked = req.type === 'defense' && req.conflictCheck?.status !== 'cleared';

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'closed' && req.status !== 'closed' && !closeReason.trim()) {
      action.setError('اكتب سبب إغلاق الملف.');
      return;
    }
    const lawyer = lawyerId ? (lawyers.find((l) => l.id === lawyerId) ?? null) : null;
    const ok = await action.run(async () => {
      await adminUpdateRequest(req, {
        status,
        priority,
        lawyer: (lawyer?.id ?? null) !== req.lawyerId ? lawyer : undefined,
        closeReason: closeReason.trim(),
        note,
        noteVisibility: noteVis,
      });
      return true;
    });
    if (ok) {
      setNote('');
      setCloseReason('');
      toast('تم تحديث الملف.');
      onChange();
    }
  };

  const selected = lawyers.find((l) => l.id === lawyerId);
  const d = doctor.data;

  return (
    <>
      <form className="card stack" style={{ gap: 14 }} onSubmit={save}>
        <h2 className="card-title">إدارة الملف</h2>
        {action.error && <Alert kind="danger">{action.error}</Alert>}
        <Field label="الحالة" htmlFor="status">
          <select id="status" className="select" value={status} onChange={(e) => setStatus(e.target.value as RequestStatus)}>
            {Array.from(new Set([req.status, ...ADMIN_STATUSES[req.type]])).map((s) => (
              <option key={s} value={s}>
                {REQUEST_STATUS[s].label}
              </option>
            ))}
          </select>
        </Field>
        {status === 'closed' && req.status !== 'closed' && (
          <Field label="سبب الإغلاق" htmlFor="closeReason" required>
            <input id="closeReason" className="input" value={closeReason} onChange={(e) => setCloseReason(e.target.value)} />
          </Field>
        )}
        <Field label="الأولوية" htmlFor="priority">
          <select id="priority" className="select" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            {(Object.keys(PRIORITY) as Priority[]).map((p) => (
              <option key={p} value={p}>
                {PRIORITY[p].label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="المحامي المكلّف" htmlFor="lawyer" hint={conflictLocked ? 'يُعيَّن بعد اجتياز فحص تعارض المصالح.' : undefined}>
          <select id="lawyer" className="select" value={lawyerId} disabled={conflictLocked} onChange={(e) => setLawyerId(e.target.value)}>
            <option value="">— بدون —</option>
            {lawyers
              .filter((l) => l.active || l.id === req.lawyerId)
              .map((l) => (
                <option key={l.id} value={l.id}>
                  {l.fullName} — {l.specialties.join('، ')}
                </option>
              ))}
          </select>
        </Field>
        {selected && !selected.linkedUid && (
          <Alert kind="warning">ليس لهذا المحامي حساب دخول بعد، فلن يرى الملف في لوحته. أنشئ له حساباً من صفحة المحامين.</Alert>
        )}
        {selected && !selected.licenseVerified && <Alert kind="warning">لم يتم التحقق من ترخيص هذا المحامي بعد.</Alert>}
        <Field label="ملاحظة إدارية مع التحديث (اختياري)" htmlFor="adminNote">
          <textarea id="adminNote" className="textarea" style={{ minHeight: 80 }} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        {note.trim() && (
          <select className="select" aria-label="ظهور الملاحظة" value={noteVis} onChange={(e) => setNoteVis(e.target.value as UpdateVisibility)}>
            <option value="doctor">تظهر للطبيب</option>
            <option value="internal">داخلية</option>
          </select>
        )}
        <button type="submit" className="btn btn-primary" disabled={action.busy}>
          {action.busy ? 'جارٍ الحفظ…' : 'حفظ التحديث'}
        </button>
        <p className="hint">يُرسل للطبيب إشعار تلقائي عند تغيير الحالة، وللمحامي عند إسناد الملف إليه.</p>
      </form>

      <section className="card stack" style={{ gap: 10 }}>
        <h2 className="card-title">العضو</h2>
        <p className="bold">{req.doctorName}</p>
        <p className="small ltr" style={{ textAlign: 'right' }}>
          {req.doctorPhone}
        </p>
        {d && (
          <>
            <p className="small">
              حالة الحساب: <AccountStatusBadge status={d.status} />
            </p>
            <p className="small">التأمين: {INSURANCE_STATUS[d.insuranceStatus]}</p>
          </>
        )}
        <Link to={`/admin/members/${req.doctorId}`} className="link-arrow small">
          الملف القانوني الموحّد للعضو <Icon name="arrowLeft" size={16} />
        </Link>
        {req.type === 'defense' && req.doctorInsurance && req.doctorInsurance !== 'none' && (
          <Alert kind="warning">لدى الطبيب تأمين/صندوق: تحقّق من إجراءات الإخطار وتعيين المحامي لدى الجهة المؤمِّنة قبل المتابعة.</Alert>
        )}
      </section>
    </>
  );
}

function LawyerPanel({ req, onChange }: { req: LegalRequest; onChange: () => void }) {
  const toast = useToast();
  const action = useAction();
  const allowed = Array.from(new Set([req.status, ...LAWYER_STATUSES[req.type]]));
  const [status, setStatus] = useState<RequestStatus>(req.status);
  const [closeReason, setCloseReason] = useState('');
  const [duration, setDuration] = useState(req.durationMinutes ? String(req.durationMinutes) : '');
  const [note, setNote] = useState('');
  const [noteVis, setNoteVis] = useState<UpdateVisibility>('doctor');

  useEffect(() => setStatus(req.status), [req]);

  const isReply = status === 'answered' || status === 'completed';
  const isDocsRequest = status === 'awaiting_info';

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'closed' && req.status !== 'closed' && !closeReason.trim()) {
      action.setError('اكتب سبب إغلاق الملف.');
      return;
    }
    if ((isDocsRequest || (isReply && req.type === 'consultation')) && status !== req.status && !note.trim()) {
      action.setError(isDocsRequest ? 'اكتب المستندات أو المعلومات المطلوبة من الطبيب.' : 'اكتب نص الرد على الاستشارة.');
      return;
    }
    const minutes = duration ? Number(duration) : undefined;
    if (minutes !== undefined && !(minutes > 0 && minutes <= 600)) {
      action.setError('أدخل مدة الاستشارة بالدقائق (1 – 600).');
      return;
    }
    const ok = await action.run(async () => {
      await lawyerUpdateRequest(req, {
        status,
        closeReason: closeReason.trim(),
        durationMinutes: req.type === 'consultation' ? minutes : undefined,
        note,
        noteVisibility: isDocsRequest || isReply ? 'doctor' : noteVis,
      });
      return true;
    });
    if (ok) {
      setNote('');
      setCloseReason('');
      toast('تم تحديث الملف.');
      onChange();
    }
  };

  return (
    <>
      {req.status !== 'closed' && (
        <form className="card stack" style={{ gap: 14 }} onSubmit={save}>
          <h2 className="card-title">تحديث الملف</h2>
          {action.error && <Alert kind="danger">{action.error}</Alert>}
          <div className="row" style={{ gap: 8 }}>
            {req.type === 'consultation' && req.status !== 'answered' && (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setStatus('answered')}>
                <Icon name="chat" size={16} />
                إرسال رد الاستشارة
              </button>
            )}
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setStatus('awaiting_info')}>
              <Icon name="filePlus" size={16} />
              طلب استكمال مستندات
            </button>
          </div>
          <Field label="الحالة" htmlFor="lstatus">
            <select id="lstatus" className="select" value={status} onChange={(e) => setStatus(e.target.value as RequestStatus)}>
              {allowed.map((s) => (
                <option key={s} value={s}>
                  {REQUEST_STATUS[s].label}
                </option>
              ))}
            </select>
          </Field>
          {status === 'closed' && (
            <Field label="سبب الإغلاق" htmlFor="lclose" required>
              <input id="lclose" className="input" value={closeReason} onChange={(e) => setCloseReason(e.target.value)} />
            </Field>
          )}
          {req.type === 'consultation' && (isReply || req.durationMinutes) && (
            <Field label="مدة الاستشارة (دقيقة)" htmlFor="ldur" hint="تُسجَّل ضمن بيانات الاستشارة (§6).">
              <input id="ldur" type="number" min={1} max={600} className="input" value={duration} onChange={(e) => setDuration(e.target.value)} />
            </Field>
          )}
          <Field
            label={isDocsRequest ? 'المستندات / المعلومات المطلوبة' : isReply && req.type === 'consultation' ? 'نص الرد على الاستشارة' : 'ملاحظة مع التحديث'}
            htmlFor="lnote"
            required={isDocsRequest || (isReply && req.type === 'consultation')}
          >
            <textarea id="lnote" className="textarea" style={{ minHeight: isReply ? 160 : 90 }} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          {note.trim() && !isDocsRequest && !isReply && (
            <select className="select" aria-label="ظهور الملاحظة" value={noteVis} onChange={(e) => setNoteVis(e.target.value as UpdateVisibility)}>
              <option value="doctor">تظهر للطبيب</option>
              <option value="internal">داخلية (للمحامي والإدارة)</option>
            </select>
          )}
          <button type="submit" className="btn btn-primary" disabled={action.busy}>
            {action.busy ? 'جارٍ الحفظ…' : 'حفظ'}
          </button>
          <p className="hint">يصل للطبيب إشعار تلقائي، ويُسجَّل الإجراء في سجل الملف.</p>
        </form>
      )}
      <section className="card stack" style={{ gap: 8 }}>
        <h2 className="card-title">بيانات العضو</h2>
        <dl className="kv">
          <dt>الاسم</dt>
          <dd>{req.doctorName}</dd>
          <dt>التخصص</dt>
          <dd>{req.doctorSpecialty || '—'}</dd>
          <dt>رقم الترخيص</dt>
          <dd className="latin">{req.doctorLicense || '—'}</dd>
          <dt>الهاتف</dt>
          <dd className="ltr" style={{ textAlign: 'right' }}>
            <a href={`tel:${req.doctorPhone}`}>{req.doctorPhone}</a>
          </dd>
          <dt>البريد</dt>
          <dd className="ltr" style={{ textAlign: 'right', overflowWrap: 'anywhere' }}>
            {req.doctorEmail || '—'}
          </dd>
          <dt>التأمين</dt>
          <dd>{req.doctorInsurance ? INSURANCE_STATUS[req.doctorInsurance] : '—'}</dd>
        </dl>
        {req.type === 'defense' && req.doctorInsurance && req.doctorInsurance !== 'none' && (
          <Alert kind="warning">لدى الطبيب تأمين أو اشتراك في صندوق: راعِ إجراءات الإخطار وتعيين المحامي لدى الجهة المؤمِّنة.</Alert>
        )}
        <p className="xsmall muted">تظهر لك بيانات العضو اللازمة لهذا الملف فقط، بعد فحص تعارض المصالح.</p>
      </section>
    </>
  );
}

/* ---------------- Page ---------------- */

export function RequestDetailPage({ viewer }: { viewer: Viewer }) {
  const { id } = useParams();
  const { profile } = useAuth();
  const isAdmin = viewer === 'admin';

  const load = useLoad(async () => {
    const req = await getRequest(id!);
    if (!req || !profile) return null;
    // client-side guard (the Security Rules enforce the same on the server)
    if (viewer === 'doctor' && req.doctorId !== profile.uid) return null;
    if (viewer === 'lawyer' && req.lawyerUid !== profile.uid) return null;
    const [updates, files, events, time, lawyers] = await Promise.all([
      listUpdates(req.id, viewer),
      listFiles(req.id),
      listRequestEvents(req, viewer, profile.uid),
      viewer === 'doctor' ? Promise.resolve([] as TimeEntry[]) : listTimeEntries(viewer === 'lawyer' ? { requestId: req.id, lawyerUid: profile.uid } : { requestId: req.id }),
      isAdmin ? listLawyers() : Promise.resolve([] as Lawyer[]),
    ]);
    return { req, updates, files, events, time, lawyers };
  }, [id, viewer, profile?.uid]);

  const [back, backLabel] = BACK[viewer];
  const toast = useToast();
  const conflict = useAction();
  const [conflictNote, setConflictNote] = useState('');

  if (load.loading && !load.data) return <PageLoading />;
  if (load.error) return <LoadError message={load.error} onRetry={load.reload} />;
  if (!load.data) {
    return (
      <Alert kind="warning" title="الملف غير موجود أو غير مسند إليك">
        لا تملك صلاحية الاطلاع على هذا الملف. <Link to={back}>العودة إلى القائمة</Link>
      </Alert>
    );
  }

  const { req, updates, files, events, time, lawyers } = load.data;

  const decideConflict = async (result: 'cleared' | 'conflict') => {
    const ok = await conflict.run(async () => {
      await reviewConflict(req, result, conflictNote);
      return true;
    });
    if (ok) {
      toast(result === 'cleared' ? 'تم اعتماد فحص التعارض.' : 'تم رفض الملف لوجود تعارض.');
      load.reload();
    }
  };

  const details: Array<[string, string | undefined]> = [
    ['رقم الملف', req.ref],
    ['تاريخ التقديم', formatDateTime(req.createdAt)],
    ['بدء المعالجة', req.startedAt ? formatDateTime(req.startedAt) : undefined],
    ['تاريخ الرد', req.respondedAt ? formatDateTime(req.respondedAt) : undefined],
    ['مدة الاستشارة', req.durationMinutes ? formatMinutes(req.durationMinutes) : undefined],
    ['آخر تحديث', formatDateTime(req.updatedAt)],
    ['المحامي المكلّف', req.lawyerName ?? 'لم يُعيَّن بعد'],
    ['المجال القانوني', req.legalArea],
    ['درجة الاستعجال', req.urgency ? URGENCY[req.urgency] : undefined],
    ['وسيلة الرد', req.contactMethod ? CONTACT_METHOD[req.contactMethod] : undefined],
    ['نوع المستند', req.documentType ? `${req.documentType}${req.pageCount ? ` · ${req.pageCount} صفحة` : ''}` : undefined],
    ['نوع الواقعة', req.incidentType],
    ['الجهة المصدرة للإشعار', req.issuingAuthority],
    ['تاريخ الواقعة', req.incidentDate ? formatDate(req.incidentDate) : undefined],
    ['تاريخ استلام الإشعار', req.noticeDate ? formatDate(req.noticeDate) : undefined],
    ['الموعد النهائي', req.deadline ? formatDate(req.deadline) : undefined],
    ['تاريخ الإغلاق', req.closedAt ? formatDateTime(req.closedAt) : undefined],
    ['سبب الإغلاق', req.closeReason || undefined],
  ];

  return (
    <>
      <Link to={back} className="back-link">
        <Icon name="arrowRight" size={16} />
        {backLabel}
      </Link>

      <div className="page-head">
        <div className="stack" style={{ gap: 6 }}>
          <p className="muted small">
            {REQUEST_TYPE[req.type].label} · <span className="latin">{req.ref}</span>
            {viewer !== 'doctor' && <> · {req.doctorName}</>}
          </p>
          <h1>{req.subject}</h1>
          <div className="row" style={{ gap: 8 }}>
            <RequestStatusBadge status={req.status} />
            <PriorityBadge priority={req.priority} />
            {req.additional && <Badge tone="navy">خدمة إضافية بخصم الباقة</Badge>}
            {req.preMembershipIncident && <Badge tone="red">واقعة سابقة للاشتراك — تحتاج موافقة خاصة</Badge>}
          </div>
        </div>
      </div>

      {viewer === 'doctor' && req.status === 'awaiting_info' && (
        <Alert kind="warning" title="مطلوب منك استكمال معلومات أو مستندات">
          راجع آخر رسالة من الفريق القانوني بالأسفل، وأرسل المعلومات أو المستندات المطلوبة.
        </Alert>
      )}
      {viewer === 'lawyer' && req.status === 'lawyer_assigned' && (
        <Alert kind="info" title="ملف جديد مسند إليك">
          راجع تفاصيل الملف، وحدّد موعداً لتوقيع الوكالة واتفاقية التمثيل عند الحاجة، ثم حدّث الحالة.
        </Alert>
      )}

      <div className="cols">
        <div className="col-main">
          {viewer !== 'admin' && (
            <section className="card">
              <h2 className="card-title" style={{ marginBottom: 16 }}>
                مراحل الملف
              </h2>
              <Timeline req={req} />
            </section>
          )}

          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              تفاصيل الطلب
            </h2>
            <dl className="kv">
              {details
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} style={{ display: 'contents' }}>
                    <dt>{k}</dt>
                    <dd className={k === 'رقم الملف' ? 'latin' : undefined}>{v}</dd>
                  </div>
                ))}
            </dl>
            {req.description && (
              <>
                <hr className="divider" style={{ margin: '16px 0' }} />
                <p className="pre-line" style={{ lineHeight: 1.9 }}>
                  {req.description}
                </p>
              </>
            )}
          </section>

          {req.type === 'defense' && req.conflictCheck && (
            <section className="card stack" style={{ gap: 12 }}>
              <div className="card-header" style={{ marginBottom: 0 }}>
                <h2 className="card-title">فحص تعارض المصالح</h2>
                <Badge tone={req.conflictCheck.status === 'cleared' ? 'green' : req.conflictCheck.status === 'conflict' ? 'red' : 'amber'}>
                  {req.conflictCheck.status === 'cleared' ? 'لا يوجد تعارض' : req.conflictCheck.status === 'conflict' ? 'يوجد تعارض' : 'قيد الفحص'}
                </Badge>
              </div>
              <dl className="kv">
                <dt>أطراف الواقعة</dt>
                <dd>{req.conflictCheck.parties || '—'}</dd>
                <dt>المنشأة</dt>
                <dd>{req.conflictCheck.facility || '—'}</dd>
                {req.conflictCheck.reviewedAt && (
                  <>
                    <dt>تاريخ الفحص</dt>
                    <dd>{formatDateTime(req.conflictCheck.reviewedAt)}</dd>
                  </>
                )}
              </dl>
              {viewer === 'doctor' && req.conflictCheck.status === 'pending' && (
                <p className="hint">بعد اجتياز الفحص ستتمكن من رفع المستندات التفصيلية، وسيصلك إشعار بذلك.</p>
              )}
              {isAdmin && req.conflictCheck.status === 'pending' && (
                <div className="stack" style={{ gap: 10 }}>
                  {conflict.error && <Alert kind="danger">{conflict.error}</Alert>}
                  <Field label="ملاحظة (تظهر للطبيب عند الرفض)" htmlFor="conflictNote">
                    <input id="conflictNote" className="input" value={conflictNote} onChange={(e) => setConflictNote(e.target.value)} />
                  </Field>
                  <div className="row">
                    <button type="button" className="btn btn-primary" disabled={conflict.busy} onClick={() => decideConflict('cleared')}>
                      <Icon name="check" size={18} />
                      لا يوجد تعارض — متابعة
                    </button>
                    <button type="button" className="btn btn-outline" disabled={conflict.busy} onClick={() => decideConflict('conflict')}>
                      يوجد تعارض — رفض الملف
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          <MessagesCard req={req} viewer={viewer} updates={updates} onChange={load.reload} />
          <FilesCard req={req} viewer={viewer} files={files} onChange={load.reload} />
          <EventsCard req={req} viewer={viewer} events={events} onChange={load.reload} />
          {viewer !== 'doctor' && <TimeCard req={req} viewer={viewer} entries={time} onChange={load.reload} />}
        </div>

        <div className="col-side">
          {isAdmin && <AdminPanel req={req} lawyers={lawyers} onChange={load.reload} />}
          {viewer === 'lawyer' && <LawyerPanel req={req} onChange={load.reload} />}
          {viewer === 'doctor' && (
            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title">تحتاج مساعدة؟</h2>
              <p className="small text-2" style={{ lineHeight: 1.8 }}>
                استخدم المراسلات لإرسال أي معلومة جديدة لفريقنا. للحالات الطارئة استخدم طلب المساعدة العاجلة.
              </p>
              <Link to="/doctor/requests/new/urgent" className="btn btn-danger btn-sm" style={{ alignSelf: 'flex-start' }}>
                طلب مساعدة عاجلة
              </Link>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
