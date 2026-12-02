import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { AccountStatusBadge, Alert, Badge, Field, LoadError, PageLoading, PaymentStatusBadge, RequestStatusBadge, useToast } from '../../components/ui';
import { cancelMembership, getMembership, isMembershipActive, listMyPayments, quote, recordManualPayment, validateCoupon } from '../../lib/api/billing';
import { listMyMessages } from '../../lib/api/content';
import { adminUpdateUser, getUser, listPackages, setUserStatus, type ProfilePatch } from '../../lib/api/core';
import { listMyEvents } from '../../lib/api/events';
import { listMyRequests } from '../../lib/api/requests';
import { BILLING_CYCLE, EVENT_KIND, INSURANCE_STATUS, PAYMENT_METHOD, PRACTICE_TYPE, REQUEST_TYPE, SPECIALTIES } from '../../lib/constants';
import { formatDate, formatDateTime, formatJod } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import type { AccountStatus, BillingCycle, InsuranceStatus, PracticeType, UserProfile } from '../../lib/types';
import { tr } from '../../lib/i18n';

type Tab = 'requests' | 'events' | 'messages' | 'payments';

function EditProfile({ user, onSaved, onCancel }: { user: UserProfile; onSaved: () => void; onCancel: () => void }) {
  const toast = useToast();
  const action = useAction();
  const [f, setF] = useState<ProfilePatch & { licenseNumber: string }>({
    fullName: user.fullName,
    phone: user.phone,
    nationalId: user.nationalId,
    specialty: user.specialty,
    licenseNumber: user.licenseNumber,
    licenseExpiry: user.licenseExpiry,
    workplace: user.workplace,
    practiceType: user.practiceType,
    insuranceStatus: user.insuranceStatus,
    insuranceExpiry: user.insuranceExpiry,
  });
  const set = (k: keyof typeof f, v: string) => setF((cur) => ({ ...cur, [k]: v }));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await action.run(async () => {
      await adminUpdateUser(user, f);
      return true;
    });
    if (ok) {
      toast(tr('تم تعديل البيانات وتسجيل التعديل.'));
      onSaved();
    }
  };
  return (
    <form className="stack" style={{ gap: 14 }} onSubmit={submit}>
      {action.error && <Alert kind="danger">{action.error}</Alert>}
      <div className="form-grid">
        <Field label={tr('الاسم الكامل')} htmlFor="efn">
          <input id="efn" className="input" value={f.fullName} onChange={(e) => set('fullName', e.target.value)} />
        </Field>
        <Field label={tr('الهاتف')} htmlFor="eph">
          <input id="eph" className="input ltr" value={f.phone} onChange={(e) => set('phone', e.target.value)} />
        </Field>
        <Field label={tr('الرقم الوطني / التعريفي')} htmlFor="enid">
          <input id="enid" className="input" value={f.nationalId} onChange={(e) => set('nationalId', e.target.value)} />
        </Field>
        <Field label={tr('التخصص')} htmlFor="esp">
          <input id="esp" className="input" list="specialties" value={f.specialty} onChange={(e) => set('specialty', e.target.value)} />
          <datalist id="specialties">
            {SPECIALTIES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <Field label={tr('رقم مزاولة المهنة')} htmlFor="elic">
          <input id="elic" className="input latin" value={f.licenseNumber} onChange={(e) => set('licenseNumber', e.target.value)} />
        </Field>
        <Field label={tr('انتهاء الترخيص')} htmlFor="elexp">
          <input id="elexp" type="date" className="input" value={f.licenseExpiry} onChange={(e) => set('licenseExpiry', e.target.value)} />
        </Field>
        <Field label={tr('مكان العمل')} htmlFor="ewp">
          <input id="ewp" className="input" value={f.workplace} onChange={(e) => set('workplace', e.target.value)} />
        </Field>
        <Field label={tr('نوع الممارسة')} htmlFor="ept">
          <select id="ept" className="select" value={f.practiceType} onChange={(e) => set('practiceType', e.target.value as PracticeType)}>
            {(Object.keys(PRACTICE_TYPE) as PracticeType[]).map((k) => (
              <option key={k} value={k}>
                {PRACTICE_TYPE[k]}
              </option>
            ))}
          </select>
        </Field>
        <Field label={tr('التأمين')} htmlFor="eins">
          <select id="eins" className="select" value={f.insuranceStatus} onChange={(e) => set('insuranceStatus', e.target.value as InsuranceStatus)}>
            {(Object.keys(INSURANCE_STATUS) as InsuranceStatus[]).map((k) => (
              <option key={k} value={k}>
                {INSURANCE_STATUS[k]}
              </option>
            ))}
          </select>
        </Field>
        <Field label={tr('انتهاء التأمين')} htmlFor="eiexp">
          <input id="eiexp" type="date" className="input" value={f.insuranceExpiry} onChange={(e) => set('insuranceExpiry', e.target.value)} />
        </Field>
      </div>
      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={action.busy}>
          {tr('حفظ التعديلات')}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          {tr('إلغاء')}</button>
      </div>
    </form>
  );
}

export function MemberDetailPage() {
  const { uid } = useParams();
  const toast = useToast();
  const { settings } = useSettings();
  const { busy, error, setError, run } = useAction();
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<Tab>('requests');
  const [pkgId, setPkgId] = useState('');
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [method, setMethod] = useState<'bank_transfer' | 'cliq' | 'cash'>('bank_transfer');
  const [reference, setReference] = useState('');
  const [payNote, setPayNote] = useState('');
  const [couponCode, setCouponCode] = useState('');

  const load = useLoad(async () => {
    const [user, membership, payments, requests, packages, events, messages] = await Promise.all([
      getUser(uid!),
      getMembership(uid!),
      listMyPayments(uid!),
      listMyRequests(uid!),
      listPackages({ includeInactive: false }),
      listMyEvents('admin', ''),
      listMyMessages(uid!),
    ]);
    return { user, membership, payments, requests, packages, events: events.filter((e) => e.doctorId === uid), messages };
  }, [uid]);

  if (load.loading && !load.data) return <PageLoading />;
  if (load.error || !load.data) return <LoadError message={load.error ?? ''} onRetry={load.reload} />;
  const { user, membership, payments, requests, packages, events, messages } = load.data;
  if (!user) return <Alert kind="warning">{tr('العضو غير موجود.')}</Alert>;

  const active = isMembershipActive(membership);
  const pkg = packages.find((p) => p.id === (pkgId || packages[0]?.id));
  const cycles = pkg?.cycles ?? ['monthly', 'annual'];
  const effectiveCycle = cycles.includes(cycle) ? cycle : cycles[0];

  const changeStatus = async (status: AccountStatus) => {
    if ((status === 'rejected' || status === 'suspended') && !note.trim()) {
      setError(tr('اكتب سبباً يظهر للطبيب.'));
      return;
    }
    const ok = await run(async () => {
      await setUserStatus(user, status, note.trim());
      return true;
    });
    if (ok) {
      setNote('');
      toast(tr('تم تحديث حالة الحساب.'));
      load.reload();
    }
  };

  const activate = async () => {
    if (!pkg) return;
    const ok = await run(async () => {
      const coupon = couponCode.trim() ? await validateCoupon(couponCode, pkg, effectiveCycle) : null;
      await recordManualPayment({
        doctor: user,
        pkg,
        cycle: effectiveCycle,
        method,
        usdRate: settings.usdRate,
        reference,
        note: payNote.trim(),
        coupon,
      });
      return true;
    });
    if (ok) {
      setPayNote('');
      setReference('');
      setCouponCode('');
      toast(tr('تم تسجيل الدفعة وإصدار الفاتورة وتفعيل العضوية.'));
      load.reload();
    }
  };

  const info: Array<[string, string]> = [
    [tr('البريد الإلكتروني'), user.email],
    [tr('الهاتف'), `${user.phone}${user.phoneVerified ? tr(' ✓ موثّق') : tr(' — غير موثّق')}`],
    [tr('التخصص'), tr(user.specialty)],
    [tr('رقم مزاولة المهنة'), user.licenseNumber],
    [tr('انتهاء الترخيص'), formatDate(user.licenseExpiry)],
    [tr('مكان العمل'), user.workplace],
    [tr('نوع الممارسة'), PRACTICE_TYPE[user.practiceType]],
    [tr('التأمين'), INSURANCE_STATUS[user.insuranceStatus]],
    [tr('انتهاء التأمين'), formatDate(user.insuranceExpiry)],
    [tr('الرقم الوطني / التعريفي'), user.nationalId || '—'],
    [tr('تاريخ التسجيل'), formatDateTime(user.createdAt)],
    [tr('الموافقة الإلكترونية'), user.consentAt ? formatDateTime(user.consentAt) : tr('أُنشئ من الإدارة')],
  ];

  const tabs: Array<[Tab, string, number]> = [
    ['requests', tr('الطلبات والقضايا'), requests.length],
    ['events', tr('المواعيد والإجراءات'), events.length],
    ['messages', tr('سجل التواصل'), messages.length],
    ['payments', tr('المدفوعات والفواتير'), payments.length],
  ];

  const q = pkg ? quote(pkg, effectiveCycle, null, settings.usdRate) : null;

  return (
    <>
      <Link to="/admin/members" className="back-link">
        <Icon name="arrowRight" size={16} />
        {tr('الأعضاء')}</Link>
      <div className="page-head">
        <div>
          <h1>{user.fullName}</h1>
          <p>
            <AccountStatusBadge status={user.status} /> {user.reviewNote && `· ${user.reviewNote}`}
          </p>
        </div>
      </div>
      {error && <Alert kind="danger">{error}</Alert>}

      <div className="cols">
        <div className="col-main">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">{tr('البيانات المهنية')}</h2>
              {!editing && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>
                  <Icon name="edit" size={16} />
                  {tr('تعديل')}</button>
              )}
            </div>
            {editing ? (
              <EditProfile
                user={user}
                onCancel={() => setEditing(false)}
                onSaved={() => {
                  setEditing(false);
                  load.reload();
                }}
              />
            ) : (
              <dl className="kv">
                {info.map(([k, v]) => (
                  <div key={k} style={{ display: 'contents' }}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">{tr('الملف القانوني الموحّد')}</h2>
            </div>
            <div className="pills" role="tablist" aria-label={tr('أقسام الملف')}>
              {tabs.map(([t, l, n]) => (
                <button key={t} type="button" role="tab" className="pill" aria-pressed={tab === t} aria-selected={tab === t} onClick={() => setTab(t)}>
                  {l} ({n})
                </button>
              ))}
            </div>

            {tab === 'requests' &&
              (requests.length === 0 ? (
                <p className="muted small">{tr('لا توجد طلبات.')}</p>
              ) : (
                <div className="table-wrap">
                  <table className="table" style={{ minWidth: 600 }}>
                    <tbody>
                      {requests.map((r) => (
                        <tr key={r.id}>
                          <td>
                            <Link to={`/admin/requests/${r.id}`} className="latin bold">
                              {r.ref}
                            </Link>
                          </td>
                          <td className="nowrap">{REQUEST_TYPE[r.type].short}</td>
                          <td>{r.subject}</td>
                          <td>
                            <RequestStatusBadge status={r.status} />
                          </td>
                          <td className="nowrap muted">{formatDate(r.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}

            {tab === 'events' &&
              (events.length === 0 ? (
                <p className="muted small">{tr('لا توجد مواعيد.')}</p>
              ) : (
                <ul className="list-plain" style={{ gap: 8 }}>
                  {events.map((ev) => (
                    <li key={ev.id} className="list-item" style={{ opacity: ev.cancelled ? 0.55 : 1 }}>
                      <div className="grow">
                        <Link to={`/admin/requests/${ev.requestId}`} className="li-title">
                          {ev.title}
                        </Link>
                        <p className="li-sub">
                          {formatDateTime(ev.at)} · <span className="latin">{ev.requestRef}</span> · {ev.createdByName}
                        </p>
                      </div>
                      <Badge tone={ev.cancelled ? 'gray' : EVENT_KIND[ev.kind].tone}>{ev.cancelled ? tr('ملغى') : EVENT_KIND[ev.kind].label}</Badge>
                    </li>
                  ))}
                </ul>
              ))}

            {tab === 'messages' &&
              (messages.length === 0 ? (
                <p className="muted small">{tr('لا توجد رسائل دعم من هذا العضو.')}</p>
              ) : (
                <ul className="list-plain" style={{ gap: 8 }}>
                  {messages.map((m) => (
                    <li key={m.id} className="update-item">
                      <div className="row row-between">
                        <span className="small bold">{tr(m.subject)}</span>
                        <span className="xsmall muted">{formatDateTime(m.createdAt)}</span>
                      </div>
                      <p dir="auto" className="small pre-line">{m.message}</p>
                      {m.reply && <p className="small text-2">{tr('الرد: {0}', { 0: m.reply })}</p>}
                    </li>
                  ))}
                </ul>
              ))}

            {tab === 'payments' &&
              (payments.length === 0 ? (
                <p className="muted small">{tr('لا توجد مدفوعات.')}</p>
              ) : (
                <div className="table-wrap">
                  <table className="table" style={{ minWidth: 600 }}>
                    <tbody>
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <Link to={`/admin/payments/${p.id}/invoice`} className="latin">
                              {p.invoiceNumber}
                            </Link>
                          </td>
                          <td className="nowrap">{formatDate(p.createdAt)}</td>
                          <td>
                            <span className="latin">{p.packageCode}</span> — {BILLING_CYCLE[p.billingCycle]}
                          </td>
                          <td className="bold nowrap">{formatJod(p.amountJod)}</td>
                          <td>{PAYMENT_METHOD[p.method]}</td>
                          <td>
                            <PaymentStatusBadge status={p.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
          </section>
        </div>

        <div className="col-side">
          <section className="card stack" style={{ gap: 12 }}>
            <h2 className="card-title">{tr('مراجعة الحساب')}</h2>
            <p className="small text-2">{tr('تحقّق من رقم مزاولة المهنة وصلاحية الترخيص وتوثيق الهاتف قبل الاعتماد.')}</p>
            {!user.phoneVerified && <Alert kind="warning">{tr('رقم الهاتف غير موثّق برمز OTP بعد.')}</Alert>}
            <Field label={tr('ملاحظة / سبب (يظهر للطبيب عند الرفض أو الإيقاف)')} htmlFor="note">
              <input id="note" className="input" value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <div className="row">
              {user.status !== 'active' && (
                <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => changeStatus('active')}>
                  {tr('اعتماد الحساب')}</button>
              )}
              {user.status === 'pending' && (
                <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => changeStatus('rejected')}>
                  {tr('رفض')}</button>
              )}
              {user.status === 'active' && (
                <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => changeStatus('suspended')}>
                  {tr('حظر / إيقاف مؤقت')}</button>
              )}
            </div>
          </section>

          <section className="card stack" style={{ gap: 12 }}>
            <h2 className="card-title">{tr('العضوية')}</h2>
            {active ? (
              <>
                <p className="bold">
                  <span className="latin">{membership.packageCode}</span> · {BILLING_CYCLE[membership.billingCycle]}
                </p>
                <p className="small text-2">
                  {tr('سارية حتى {0} · استشارات {1}/{2} · مراجعات {3}/{4} · خصم {5}%', { 0: formatDate(membership.endAt), 1: membership.consultationsUsed, 2: membership.consultationsLimit, 3: membership.documentReviewsUsed, 4: membership.documentReviewsLimit, 5: membership.discountPercent })}</p>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ alignSelf: 'flex-start', color: 'var(--danger)' }}
                  disabled={busy}
                  onClick={async () => {
                    if (!window.confirm(tr('إيقاف العضوية الحالية؟ ستتوقف مزاياها فوراً.'))) return;
                    await run(() => cancelMembership(user.uid, note.trim()));
                    load.reload();
                  }}
                >
                  {tr('إيقاف العضوية')}</button>
              </>
            ) : (
              <p className="small muted">{membership ? tr('منتهية منذ {0}', { 0: formatDate(membership.endAt) }) : tr('لا توجد عضوية فعّالة.')}</p>
            )}
            <hr className="divider" />
            <h3 style={{ fontSize: 15 }}>{active ? tr('تجديد / ترقية بدفعة يدوية') : tr('تفعيل بدفعة يدوية')}</h3>
            <Field label={tr('الباقة')} htmlFor="pkg">
              <select id="pkg" className="select" value={pkg?.id ?? ''} onChange={(e) => setPkgId(e.target.value)}>
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code}
                  </option>
                ))}
              </select>
            </Field>
            <div className="segmented" role="group" aria-label={tr('مدة الاشتراك')}>
              {cycles.map((c) => (
                <button key={c} type="button" aria-pressed={effectiveCycle === c} onClick={() => setCycle(c)}>
                  {BILLING_CYCLE[c]}
                </button>
              ))}
            </div>
            <Field label={tr('طريقة الدفع')} htmlFor="method">
              <select id="method" className="select" value={method} onChange={(e) => setMethod(e.target.value as 'bank_transfer' | 'cliq' | 'cash')}>
                <option value="bank_transfer">{tr('تحويل بنكي')}</option>
                <option value="cliq">CliQ</option>
                <option value="cash">{tr('نقداً')}</option>
              </select>
            </Field>
            <Field label={tr('مرجع الحوالة / الإيصال')} htmlFor="reference">
              <input id="reference" className="input latin" value={reference} onChange={(e) => setReference(e.target.value)} />
            </Field>
            <Field label={tr('كود خصم (اختياري)')} htmlFor="mcoupon">
              <input id="mcoupon" className="input latin" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} />
            </Field>
            <Field label={tr('ملاحظة')} htmlFor="payNote">
              <input id="payNote" className="input" value={payNote} onChange={(e) => setPayNote(e.target.value)} />
            </Field>
            <button type="button" className="btn btn-primary" disabled={busy || !pkg} onClick={activate}>
              {tr('تسجيل الدفعة وتفعيل العضوية {0}', { 0: q && `(${formatJod(q.listPriceJod)}${couponCode ? tr(' قبل الخصم') : ''})` })}
            </button>
            {user.status !== 'active' && <p className="hint">{tr('الحساب لم يُعتمد بعد — اعتمده حتى يتمكن الطبيب من تقديم الطلبات.')}</p>}
          </section>
        </div>
      </div>
    </>
  );
}
