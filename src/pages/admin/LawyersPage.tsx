import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { features } from '../../config';
import { Icon } from '../../components/Icon';
import { AccountStatusBadge, Alert, Badge, Empty, Field, LoadError, PageLoading, useToast } from '../../components/ui';
import { listUsers, setUserStatus } from '../../lib/api/core';
import { formatMinutes, listTimeEntries, totalMinutes } from '../../lib/api/events';
import { createLawyerLogin, lawyerDocumentUrl, listLawyers, saveLawyer, setLicenseVerified, uploadLawyerDocument } from '../../lib/api/lawyers';
import { listRequests } from '../../lib/api/requests';
import { ACCEPTED_FILE_TYPES, LEGAL_AREAS } from '../../lib/constants';
import { errorMessage } from '../../lib/errors';
import { formatBytes, formatDate } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import type { Lawyer, LegalRequest, TimeEntry, UserProfile } from '../../lib/types';
import { tr } from '../../lib/i18n';

const EMPTY: Lawyer = {
  id: '',
  fullName: '',
  licenseNumber: '',
  specialties: [],
  phone: '',
  email: '',
  active: true,
  linkedUid: null,
  licenseVerified: false,
  documents: [],
  notes: '',
  createdAt: 0,
  updatedAt: 0,
};

function LawyerEditor({ initial, onSaved, onCancel }: { initial: Lawyer; onSaved: () => void; onCancel: () => void }) {
  const toast = useToast();
  const action = useAction();
  const [l, setL] = useState<Lawyer>(initial);
  const [extra, setExtra] = useState(initial.specialties.filter((s) => !LEGAL_AREAS.includes(s)).join(tr('، ')));
  const set = <K extends keyof Lawyer>(k: K, v: Lawyer[K]) => setL((cur) => ({ ...cur, [k]: v }));
  const toggle = (s: string) => set('specialties', l.specialties.includes(s) ? l.specialties.filter((x) => x !== s) : [...l.specialties, s]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!l.fullName.trim() || !l.licenseNumber.trim()) return action.setError(tr('أدخل الاسم ورقم العضوية في النقابة.'));
    if (l.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l.email.trim())) return action.setError(tr('صيغة البريد الإلكتروني غير صحيحة.'));
    const specialties = [
      ...l.specialties.filter((s) => LEGAL_AREAS.includes(s)),
      ...extra
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ];
    const ok = await action.run(() => saveLawyer({ ...l, fullName: l.fullName.trim(), email: l.email.trim().toLowerCase(), specialties }));
    if (ok) {
      toast(tr('تم حفظ بيانات المحامي.'));
      onSaved();
    }
  };

  return (
    <form className="card stack" style={{ gap: 16 }} onSubmit={submit}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <h2 className="card-title">{initial.id ? tr('تعديل: {0}', { 0: initial.fullName }) : tr('إضافة محامٍ')}</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
          {tr('إغلاق')}</button>
      </div>
      {action.error && <Alert kind="danger">{action.error}</Alert>}
      <div className="form-grid">
        <Field label={tr('الاسم الكامل')} htmlFor="lname" required>
          <input id="lname" className="input" value={l.fullName} onChange={(e) => set('fullName', e.target.value)} />
        </Field>
        <Field label={tr('رقم العضوية في نقابة المحامين')} htmlFor="llic" required>
          <input id="llic" className="input latin" value={l.licenseNumber} onChange={(e) => set('licenseNumber', e.target.value)} />
        </Field>
        <Field label={tr('الهاتف المهني')} htmlFor="lphone">
          <input id="lphone" className="input ltr" value={l.phone} onChange={(e) => set('phone', e.target.value)} />
        </Field>
        <Field label={tr('البريد الإلكتروني المهني')} htmlFor="lemail" hint={tr('يُستخدم لإنشاء حساب الدخول.')}>
          <input id="lemail" type="email" className="input ltr" value={l.email} disabled={Boolean(initial.linkedUid)} onChange={(e) => set('email', e.target.value)} />
        </Field>
      </div>
      <fieldset className="stack" style={{ gap: 8, border: 0, padding: 0, margin: 0 }}>
        <legend className="field-label">{tr('التخصصات')}</legend>
        <div className="radio-cards">
          {LEGAL_AREAS.map((s) => (
            <label key={s} className="radio-card">
              <input type="checkbox" checked={l.specialties.includes(s)} onChange={() => toggle(s)} />
              {tr(s)}
            </label>
          ))}
        </div>
        <Field label={tr('تخصصات أخرى (افصل بفاصلة)')} htmlFor="lextra">
          <input id="lextra" className="input" value={extra} onChange={(e) => setExtra(e.target.value)} />
        </Field>
      </fieldset>
      <Field label={tr('ملاحظات إدارية')} htmlFor="lnotes">
        <textarea id="lnotes" className="textarea" value={l.notes} onChange={(e) => set('notes', e.target.value)} />
      </Field>
      <label className="check">
        <input type="checkbox" checked={l.active} onChange={(e) => set('active', e.target.checked)} />
        {tr('نشط ويمكن إسناد ملفات جديدة إليه')}</label>
      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={action.busy}>
          {tr('حفظ')}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          {tr('إلغاء')}</button>
      </div>
    </form>
  );
}

function LawyerCard({
  lawyer,
  account,
  files,
  time,
  onEdit,
  onChange,
}: {
  lawyer: Lawyer;
  account?: UserProfile;
  files: LegalRequest[];
  time: TimeEntry[];
  onEdit: () => void;
  onChange: () => void;
}) {
  const toast = useToast();
  const { settings } = useSettings();
  const action = useAction();
  const [file, setFile] = useState<File | null>(null);
  const [loginInfo, setLoginInfo] = useState('');
  const open = files.filter((f) => f.status !== 'closed');
  const answered = files.filter((f) => f.respondedAt);
  const avgHours = answered.length ? Math.round(answered.reduce((s, f) => s + (f.respondedAt! - (f.startedAt ?? f.createdAt)), 0) / answered.length / 3600000) : null;

  const createLogin = async () => {
    const res = await action.run(() => createLawyerLogin(lawyer));
    if (res) {
      setLoginInfo(
        res.tempPassword
          ? tr('تم إنشاء الحساب (تجريبي). كلمة المرور المؤقتة: {0}', { 0: res.tempPassword })
          : tr('تم إنشاء الحساب وأرسلنا رابط تعيين كلمة المرور إلى {0}.', { 0: lawyer.email }),
      );
      onChange();
    }
  };
  const verify = async (v: boolean) => {
    const ok = await action.run(async () => {
      await setLicenseVerified(lawyer, v);
      return true;
    });
    if (ok) onChange();
  };
  const upload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    const ok = await action.run(async () => {
      await uploadLawyerDocument(lawyer, file, settings.maxUploadMb);
      return true;
    });
    if (ok) {
      setFile(null);
      toast(tr('تم رفع المستند.'));
      onChange();
    }
  };
  const toggleLogin = async () => {
    if (!account) return;
    const ok = await action.run(async () => {
      await setUserStatus(account, account.status === 'active' ? 'suspended' : 'active');
      return true;
    });
    if (ok) onChange();
  };

  return (
    <article className="card stack" style={{ gap: 12, opacity: lawyer.active ? 1 : 0.75 }}>
      <div className="row row-between">
        <div>
          <h2 style={{ fontSize: 18 }}>{lawyer.fullName}</h2>
          <p className="xsmall muted">
            {tr('نقابة: ')}<span className="latin">{lawyer.licenseNumber}</span> · {lawyer.specialties.map((s) => tr(s)).join(tr('، ')) || '—'}
          </p>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {lawyer.licenseVerified ? <Badge tone="green">{tr('الترخيص متحقَّق منه')}</Badge> : <Badge tone="amber">{tr('بانتظار التحقق')}</Badge>}
          {!lawyer.active && <Badge tone="gray">{tr('غير نشط')}</Badge>}
        </div>
      </div>

      <div className="mini-stats">
        <div>
          <strong>{open.length}</strong>
          <span>{tr('مفتوحة')}</span>
        </div>
        <div>
          <strong>{files.length - open.length}</strong>
          <span>{tr('مغلقة')}</span>
        </div>
        <div>
          <strong>{avgHours === null ? '—' : tr('{0} س', { 0: avgHours })}</strong>
          <span>{tr('متوسط الرد')}</span>
        </div>
        <div>
          <strong>{formatMinutes(totalMinutes(time))}</strong>
          <span>{tr('وقت مسجّل')}</span>
        </div>
      </div>

      <dl className="kv">
        <dt>{tr('التواصل')}</dt>
        <dd className="ltr align-page-start">
          {[lawyer.phone, lawyer.email].filter(Boolean).join(' · ') || '—'}
        </dd>
        <dt>{tr('حساب الدخول')}</dt>
        <dd>
          {account ? (
            <>
              <AccountStatusBadge status={account.status} />{' '}
              <button type="button" className="btn btn-ghost btn-sm" disabled={action.busy} onClick={toggleLogin}>
                {account.status === 'active' ? tr('إيقاف الدخول') : tr('إعادة التفعيل')}
              </button>
            </>
          ) : (
            <span className="muted">{tr('لا يوجد')}</span>
          )}
        </dd>
        {lawyer.notes && (
          <>
            <dt>{tr('ملاحظات')}</dt>
            <dd dir="auto">{lawyer.notes}</dd>
          </>
        )}
      </dl>

      {lawyer.documents.length > 0 && (
        <div>
          <p className="field-label">{tr('مستندات التحقق من الترخيص')}</p>
          {lawyer.documents.map((d) => (
            <div key={d.path} className="file-row">
              <Icon name="fileText" size={18} />
              <span className="grow small">
                {d.name} <span className="muted xsmall">· {formatBytes(d.size)} · {formatDate(d.uploadedAt)}</span>
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={async () => {
                  try {
                    window.open(await lawyerDocumentUrl(d.path), '_blank', 'noopener');
                  } catch (err) {
                    toast(errorMessage(err), 'error');
                  }
                }}
              >
                {tr('عرض')}</button>
            </div>
          ))}
        </div>
      )}

      {action.error && <Alert kind="danger">{action.error}</Alert>}
      {loginInfo && <Alert kind="success">{loginInfo}</Alert>}

      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn btn-outline btn-sm" onClick={onEdit}>
          <Icon name="edit" size={16} />
          {tr('تعديل')}</button>
        {!lawyer.linkedUid && (
          <button type="button" className="btn btn-primary btn-sm" disabled={action.busy || !lawyer.email} onClick={createLogin} title={lawyer.email ? '' : tr('أضف البريد أولاً')}>
            <Icon name="lock" size={16} />
            {tr('إنشاء حساب دخول')}</button>
        )}
        <button type="button" className="btn btn-ghost btn-sm" disabled={action.busy} onClick={() => verify(!lawyer.licenseVerified)}>
          {lawyer.licenseVerified ? tr('إلغاء التحقق') : tr('تأكيد التحقق من الترخيص')}
        </button>
        <Link to={`/admin/requests?scope=all&lawyer=${lawyer.id}`} className="btn btn-ghost btn-sm">
          {tr('الملفات المسندة ({0})', { 0: files.length })}</Link>
      </div>

      {features.uploads ? (
        <form className="row" onSubmit={upload}>
          <label htmlFor={`ld-${lawyer.id}`} className="sr-only">
            {tr('مستند تحقق')}</label>
          <input id={`ld-${lawyer.id}`} type="file" className="input grow" accept={ACCEPTED_FILE_TYPES} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <button type="submit" className="btn btn-outline btn-sm" disabled={!file || action.busy}>
            {tr('رفع مستند تحقق')}</button>
        </form>
      ) : (
        <p className="hint">{tr('رفع مستندات التحقق (بطاقة النقابة / شهادة مزاولة) يتطلب تفعيل التخزين في Firebase.')}</p>
      )}
    </article>
  );
}

export function LawyersPage() {
  const { data, loading, error, reload } = useLoad(async () => {
    const [lawyers, accounts, requests, time] = await Promise.all([listLawyers(), listUsers({ role: 'lawyer' }), listRequests(), listTimeEntries()]);
    return { lawyers, accounts: new Map(accounts.map((a) => [a.uid, a])), requests, time };
  }, []);
  const [editing, setEditing] = useState<Lawyer | null>(null);

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('المحامون')}</h1>
          <p>{tr('شبكة المحامين: بيانات الترخيص والتخصص والتواصل، والتحقق من الترخيص، وحسابات الدخول، والملفات المسندة والأداء.')}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({ ...EMPTY })}>
          <Icon name="plus" size={18} />
          {tr('إضافة محامٍ')}</button>
      </div>

      {editing && (
        <LawyerEditor
          key={editing.id || 'new'}
          initial={editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      {data.lawyers.length === 0 ? (
        <section className="card">
          <Empty icon="briefcase">{tr('لم تتم إضافة محامين بعد.')}</Empty>
        </section>
      ) : (
        <div className="cards-2">
          {data.lawyers.map((l) => (
            <LawyerCard
              key={l.id}
              lawyer={l}
              account={l.linkedUid ? data.accounts.get(l.linkedUid) : undefined}
              files={data.requests.filter((r) => r.lawyerId === l.id)}
              time={data.time.filter((t) => l.linkedUid && t.lawyerUid === l.linkedUid)}
              onEdit={() => setEditing(l)}
              onChange={reload}
            />
          ))}
        </div>
      )}
    </>
  );
}
