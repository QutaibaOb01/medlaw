import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { AccountStatusBadge, Alert, Empty, Field, LoadError, PageLoading, useToast } from '../../components/ui';
import { createAccountFor } from '../../lib/api/account';
import { isMembershipActive, listMemberships } from '../../lib/api/billing';
import { listUsers } from '../../lib/api/core';
import { ACCOUNT_STATUS, INSURANCE_STATUS, PRACTICE_TYPE, SPECIALTIES } from '../../lib/constants';
import { downloadCsv, isoDate } from '../../lib/csv';
import { formatDate, normaliseJordanPhone } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { AccountStatus, InsuranceStatus, PracticeType } from '../../lib/types';

/** Admin adds a doctor registered offline; the doctor receives an email to set their password. */
function AddMember({ onCancel }: { onCancel: () => void }) {
  const toast = useToast();
  const navigate = useNavigate();
  const action = useAction();
  const [f, setF] = useState({
    fullName: '',
    email: '',
    phone: '',
    specialty: SPECIALTIES[0],
    licenseNumber: '',
    licenseExpiry: '',
    workplace: '',
    practiceType: 'clinic' as PracticeType,
    insuranceStatus: 'none' as InsuranceStatus,
    status: 'pending' as AccountStatus,
  });
  const set = (k: keyof typeof f, v: string) => setF((cur) => ({ ...cur, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const phone = normaliseJordanPhone(f.phone);
    if (!f.fullName.trim() || !f.licenseNumber.trim()) return action.setError('أدخل الاسم ورقم مزاولة المهنة.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return action.setError('صيغة البريد الإلكتروني غير صحيحة.');
    if (!phone) return action.setError('رقم الهاتف الأردني غير صحيح (مثال: 0791234567).');
    const res = await action.run(() => createAccountFor({ role: 'doctor', ...f, phone }));
    if (res) {
      toast(res.tempPassword ? `تم إنشاء الحساب (تجريبي) — كلمة المرور المؤقتة ${res.tempPassword}` : 'تم إنشاء الحساب وأرسلنا للطبيب رابط تعيين كلمة المرور.');
      navigate(`/admin/members/${res.uid}`);
    }
  };

  return (
    <form className="card stack" style={{ gap: 14 }} onSubmit={submit}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <h2 className="card-title">إضافة عضو</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
          إغلاق
        </button>
      </div>
      {action.error && <Alert kind="danger">{action.error}</Alert>}
      <div className="form-grid">
        <Field label="الاسم الكامل" htmlFor="mfn" required>
          <input id="mfn" className="input" value={f.fullName} onChange={(e) => set('fullName', e.target.value)} />
        </Field>
        <Field label="البريد الإلكتروني" htmlFor="mem" required>
          <input id="mem" type="email" className="input ltr" value={f.email} onChange={(e) => set('email', e.target.value)} />
        </Field>
        <Field label="رقم الهاتف" htmlFor="mph" required>
          <input id="mph" className="input ltr" value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="07XXXXXXXX" />
        </Field>
        <Field label="التخصص" htmlFor="msp">
          <select id="msp" className="select" value={f.specialty} onChange={(e) => set('specialty', e.target.value)}>
            {SPECIALTIES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label="رقم مزاولة المهنة" htmlFor="mlic" required>
          <input id="mlic" className="input latin" value={f.licenseNumber} onChange={(e) => set('licenseNumber', e.target.value)} />
        </Field>
        <Field label="انتهاء الترخيص" htmlFor="mlexp">
          <input id="mlexp" type="date" className="input" value={f.licenseExpiry} onChange={(e) => set('licenseExpiry', e.target.value)} />
        </Field>
        <Field label="مكان العمل" htmlFor="mwp">
          <input id="mwp" className="input" value={f.workplace} onChange={(e) => set('workplace', e.target.value)} />
        </Field>
        <Field label="نوع الممارسة" htmlFor="mpt">
          <select id="mpt" className="select" value={f.practiceType} onChange={(e) => set('practiceType', e.target.value)}>
            {(Object.keys(PRACTICE_TYPE) as PracticeType[]).map((k) => (
              <option key={k} value={k}>
                {PRACTICE_TYPE[k]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="التأمين" htmlFor="mins">
          <select id="mins" className="select" value={f.insuranceStatus} onChange={(e) => set('insuranceStatus', e.target.value)}>
            {(Object.keys(INSURANCE_STATUS) as InsuranceStatus[]).map((k) => (
              <option key={k} value={k}>
                {INSURANCE_STATUS[k]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="حالة الحساب" htmlFor="mst">
          <select id="mst" className="select" value={f.status} onChange={(e) => set('status', e.target.value)}>
            <option value="pending">قيد المراجعة</option>
            <option value="active">مفعّل (تم التحقق من البيانات)</option>
          </select>
        </Field>
      </div>
      <p className="hint">يصل للطبيب بريد لتعيين كلمة المرور. يوثّق رقم هاتفه برمز OTP عند أول دخول إن لزم.</p>
      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={action.busy}>
          إنشاء الحساب
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          إلغاء
        </button>
      </div>
    </form>
  );
}

export function MembersPage() {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? 'all') as AccountStatus | 'all';
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const { data, loading, error, reload } = useLoad(async () => {
    const [users, memberships] = await Promise.all([listUsers({ role: 'doctor' }), listMemberships()]);
    return { users, memberships: new Map(memberships.map((m) => [m.uid, m])) };
  }, []);

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  const term = q.trim().toLowerCase();
  const rows = data.users.filter(
    (u) =>
      (status === 'all' || u.status === status) &&
      (!term || [u.fullName, u.email, u.licenseNumber, u.phone, u.specialty].some((v) => v?.toLowerCase().includes(term))),
  );

  const exportCsv = () =>
    downloadCsv(`medlaw-members-${isoDate(Date.now())}`, rows, [
      { label: 'الاسم', value: (u) => u.fullName },
      { label: 'البريد', value: (u) => u.email },
      { label: 'الهاتف', value: (u) => u.phone },
      { label: 'التخصص', value: (u) => u.specialty },
      { label: 'رقم الترخيص', value: (u) => u.licenseNumber },
      { label: 'انتهاء الترخيص', value: (u) => u.licenseExpiry },
      { label: 'نوع الممارسة', value: (u) => PRACTICE_TYPE[u.practiceType] },
      { label: 'حالة الحساب', value: (u) => ACCOUNT_STATUS[u.status].label },
      { label: 'الباقة', value: (u) => data.memberships.get(u.uid)?.packageCode ?? '' },
      { label: 'انتهاء العضوية', value: (u) => isoDate(data.memberships.get(u.uid)?.endAt) },
      { label: 'العضوية نشطة', value: (u) => (isMembershipActive(data.memberships.get(u.uid)) ? 'نعم' : 'لا') },
      { label: 'تاريخ التسجيل', value: (u) => isoDate(u.createdAt) },
    ]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>الأعضاء</h1>
          <p>مراجعة طلبات التسجيل والتحقق من بيانات الأطباء، وإدارة الحسابات والعضويات والتجديدات.</p>
        </div>
        <div className="row">
          <button type="button" className="btn btn-outline" onClick={exportCsv}>
            <Icon name="download" size={18} />
            CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            <Icon name="plus" size={18} />
            إضافة عضو
          </button>
        </div>
      </div>
      {adding && <AddMember onCancel={() => setAdding(false)} />}
      <div className="toolbar">
        <div className="pills" role="group" aria-label="تصفية حسب الحالة">
          <button type="button" className="pill" aria-pressed={status === 'all'} onClick={() => setParams({})}>
            الكل ({data.users.length})
          </button>
          {(Object.keys(ACCOUNT_STATUS) as AccountStatus[]).map((s) => (
            <button key={s} type="button" className="pill" aria-pressed={status === s} onClick={() => setParams({ status: s })}>
              {ACCOUNT_STATUS[s].label} ({data.users.filter((u) => u.status === s).length})
            </button>
          ))}
        </div>
        <label htmlFor="search" className="sr-only">
          بحث
        </label>
        <input id="search" className="input" placeholder="بحث بالاسم أو الترخيص أو البريد…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <section className="card">
        {rows.length === 0 ? (
          <Empty icon="users">لا يوجد أعضاء مطابقون.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 820 }}>
              <thead>
                <tr>
                  <th>الطبيب</th>
                  <th>التخصص</th>
                  <th>رقم الترخيص</th>
                  <th>حالة الحساب</th>
                  <th>العضوية</th>
                  <th>تنتهي في</th>
                  <th>تاريخ التسجيل</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => {
                  const m = data.memberships.get(u.uid);
                  return (
                    <tr key={u.uid}>
                      <td>
                        <Link to={`/admin/members/${u.uid}`} className="bold">
                          {u.fullName}
                        </Link>
                        <div className="xsmall muted ltr" style={{ textAlign: 'right' }}>
                          {u.email}
                        </div>
                      </td>
                      <td>{u.specialty}</td>
                      <td className="latin">{u.licenseNumber}</td>
                      <td>
                        <AccountStatusBadge status={u.status} />
                      </td>
                      <td>
                        {isMembershipActive(m) ? (
                          <span className="badge badge-green latin">{m.packageCode}</span>
                        ) : m ? (
                          <span className="badge badge-gray">{m.status === 'cancelled' ? 'موقوفة' : 'منتهية'}</span>
                        ) : (
                          <span className="muted small">—</span>
                        )}
                      </td>
                      <td className="nowrap">{m ? formatDate(m.endAt) : '—'}</td>
                      <td className="nowrap muted">{formatDate(u.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
