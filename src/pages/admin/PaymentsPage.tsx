import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { AccountStatusBadge, Alert, Badge, Empty, Field, LoadError, PageLoading, PaymentStatusBadge, useToast } from '../../components/ui';
import { confirmPayment, decideRefund, isMembershipActive, listMemberships, listPayments, priceFor, rejectPayment } from '../../lib/api/billing';
import { listPackages, listUsers } from '../../lib/api/core';
import { BILLING_CYCLE, PAYMENT_METHOD, PAYMENT_STATUS } from '../../lib/constants';
import { downloadCsv, isoDate } from '../../lib/csv';
import { daysAr, daysUntil, formatDate, formatDateTime, formatJod, formatUsd } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { Package, Payment, UserProfile } from '../../lib/types';
import { tr } from '../../lib/i18n';

type Tab = 'pending' | 'refunds' | 'all' | 'renewals';

function PendingCard({ p, pkg, user, onDone }: { p: Payment; pkg?: Package; user?: UserProfile; onDone: () => void }) {
  const toast = useToast();
  const action = useAction();
  const [approve, setApprove] = useState(user?.status === 'pending');
  const [note, setNote] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const expected = pkg ? priceFor(pkg, p.billingCycle) : null;
  const priceMismatch = expected !== null && Math.abs(expected - (p.listPriceJod ?? p.amountJod)) > 0.001;

  const confirm = async () => {
    if (!pkg) return;
    const ok = await action.run(async () => {
      await confirmPayment(p, pkg, { approveAccount: approve });
      return true;
    });
    if (ok) {
      toast(tr('تم تأكيد الدفع وتفعيل العضوية.'));
      onDone();
    }
  };
  const reject = async () => {
    if (!note.trim()) {
      action.setError(tr('اكتب سبب الرفض ليصل للطبيب.'));
      return;
    }
    const ok = await action.run(async () => {
      await rejectPayment(p, note.trim());
      return true;
    });
    if (ok) {
      toast(tr('تم رفض الدفعة.'));
      onDone();
    }
  };

  return (
    <article className="card stack" style={{ gap: 12 }}>
      <div className="row row-between">
        <div>
          <p className="bold">
            {p.doctorName} {user && <AccountStatusBadge status={user.status} />}
          </p>
          <p className="xsmall muted ltr align-page-start">
            {p.doctorEmail}
          </p>
        </div>
        <Badge tone="amber">{PAYMENT_METHOD[p.method]}</Badge>
      </div>
      <dl className="kv">
        <dt>{tr('الباقة')}</dt>
        <dd>
          <span className="latin bold">{p.packageCode}</span> — {BILLING_CYCLE[p.billingCycle]}
        </dd>
        <dt>{tr('السعر')}</dt>
        <dd>{formatJod(p.listPriceJod ?? p.amountJod)}</dd>
        {p.discountJod > 0 && (
          <>
            <dt>{tr('الخصم')}</dt>
            <dd>
              − {formatJod(p.discountJod)} <span className="latin">({p.couponCode})</span>
            </dd>
          </>
        )}
        <dt>{tr('المطلوب')}</dt>
        <dd className="bold">
          {formatJod(p.amountJod)} {p.method === 'paypal' && <span className="muted">≈ {formatUsd(p.amountUsd)}</span>}
        </dd>
        {p.paypalOrderId && (
          <>
            <dt>{tr('رقم عملية PayPal')}</dt>
            <dd className="latin">{p.paypalOrderId}</dd>
          </>
        )}
        {p.reference && (
          <>
            <dt>{tr('مرجع التحويل')}</dt>
            <dd className="latin">{p.reference}</dd>
          </>
        )}
        {p.note && (
          <>
            <dt>{tr('ملاحظة الطبيب')}</dt>
            <dd>{p.note}</dd>
          </>
        )}
        <dt>{tr('التاريخ')}</dt>
        <dd>{formatDateTime(p.createdAt)}</dd>
      </dl>
      {priceMismatch && <Alert kind="warning">{tr('المبلغ لا يطابق سعر الباقة الحالي ({0}). تحقّق قبل التأكيد.', { 0: formatJod(expected!) })}</Alert>}
      {!pkg && <Alert kind="danger">{tr('الباقة غير موجودة أو محذوفة.')}</Alert>}
      <Alert kind="info">{tr('طابق المبلغ ورقم العملية مع حساب PayPal أو كشف البنك قبل التأكيد.')}</Alert>
      {action.error && <Alert kind="danger">{action.error}</Alert>}
      {user?.status === 'pending' && (
        <label className="check">
          <input type="checkbox" checked={approve} onChange={(e) => setApprove(e.target.checked)} />
          {tr('اعتماد حساب الطبيب أيضاً (تمت مراجعة بياناته المهنية)')}</label>
      )}
      {rejecting ? (
        <div className="stack" style={{ gap: 8 }}>
          <Field label={tr('سبب الرفض (يصل للطبيب)')} htmlFor={`rj-${p.id}`}>
            <input id={`rj-${p.id}`} className="input" value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="row">
            <button type="button" className="btn btn-danger btn-sm" disabled={action.busy} onClick={reject}>
              {tr('تأكيد الرفض')}</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRejecting(false)}>
              {tr('تراجع')}</button>
          </div>
        </div>
      ) : (
        <div className="row">
          <button type="button" className="btn btn-primary" disabled={action.busy || !pkg} onClick={confirm}>
            <Icon name="check" size={18} />
            {tr('تأكيد الدفع وتفعيل العضوية')}</button>
          <button type="button" className="btn btn-outline" disabled={action.busy} onClick={() => setRejecting(true)}>
            {tr('رفض')}</button>
        </div>
      )}
    </article>
  );
}

function RefundCard({ p, onDone }: { p: Payment; onDone: () => void }) {
  const toast = useToast();
  const action = useAction();
  const [note, setNote] = useState('');
  const [cancel, setCancel] = useState(true);
  const decide = async (approve: boolean) => {
    const ok = await action.run(async () => {
      await decideRefund(p, approve, note, { cancelMembership: cancel });
      return true;
    });
    if (ok) {
      toast(approve ? tr('تمت الموافقة على الاسترداد.') : tr('تم رفض طلب الاسترداد.'));
      onDone();
    }
  };
  return (
    <article className="card stack" style={{ gap: 10 }}>
      <div className="row row-between">
        <p className="bold">{p.doctorName}</p>
        <span className="latin small">{p.invoiceNumber}</span>
      </div>
      <p className="small">
        <span className="latin bold">{p.packageCode}</span> {tr(' — {0} · {1} · {2} · دُفعت {3}', { 0: BILLING_CYCLE[p.billingCycle], 1: formatJod(p.amountJod), 2: PAYMENT_METHOD[p.method], 3: formatDate(p.createdAt) })}
      </p>
      <p className="small">
        <span className="muted">{tr('سبب الطلب:')}</span> {p.refundReason || '—'}
      </p>
      <p className="xsmall muted">{tr('تاريخ الطلب: {0}', { 0: formatDateTime(p.refundRequestedAt) })}</p>
      {action.error && <Alert kind="danger">{action.error}</Alert>}
      <Field label={tr('ملاحظة للطبيب')} htmlFor={`rf-${p.id}`}>
        <input id={`rf-${p.id}`} className="input" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <label className="check">
        <input type="checkbox" checked={cancel} onChange={(e) => setCancel(e.target.checked)} />
        {tr('إيقاف العضوية عند الموافقة')}</label>
      <div className="row">
        <button type="button" className="btn btn-primary btn-sm" disabled={action.busy} onClick={() => decide(true)}>
          {tr('الموافقة على الاسترداد')}</button>
        <button type="button" className="btn btn-outline btn-sm" disabled={action.busy} onClick={() => decide(false)}>
          {tr('رفض الطلب')}</button>
      </div>
      <p className="hint">{tr('نفّذ التحويل المالي الفعلي من PayPal أو البنك، ثم سجّل القرار هنا.')}</p>
    </article>
  );
}

export function PaymentsPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') ?? 'pending') as Tab;
  const { data, loading, error, reload } = useLoad(async () => {
    const [payments, packages, users, memberships] = await Promise.all([
      listPayments(),
      listPackages({ includeInactive: true }),
      listUsers({ role: 'doctor' }),
      listMemberships(),
    ]);
    return { payments, packages, users: new Map(users.map((u) => [u.uid, u])), memberships };
  }, []);

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  const pending = data.payments.filter((p) => p.status === 'pending_review');
  const refunds = data.payments.filter((p) => p.refundStatus === 'requested');
  const renewals = data.memberships
    .filter((m) => m.status === 'active' && daysUntil(m.endAt) <= 30 && daysUntil(m.endAt) >= -30)
    .sort((a, b) => a.endAt - b.endAt);

  const tabs: Array<[Tab, string, number]> = [
    ['pending', tr('بانتظار التأكيد'), pending.length],
    ['refunds', tr('طلبات الاسترداد'), refunds.length],
    ['renewals', tr('التجديدات القريبة'), renewals.length],
    ['all', tr('كل المدفوعات والفواتير'), data.payments.length],
  ];

  const exportCsv = () =>
    downloadCsv(`medlaw-payments-${isoDate(Date.now())}`, data.payments, [
      { label: tr('رقم الفاتورة'), value: (p) => p.invoiceNumber },
      { label: tr('التاريخ'), value: (p) => isoDate(p.createdAt) },
      { label: tr('العضو'), value: (p) => p.doctorName },
      { label: tr('البريد'), value: (p) => p.doctorEmail },
      { label: tr('الباقة'), value: (p) => p.packageCode },
      { label: tr('المدة'), value: (p) => BILLING_CYCLE[p.billingCycle] },
      { label: tr('السعر (د.أ)'), value: (p) => p.listPriceJod ?? p.amountJod },
      { label: tr('الخصم (د.أ)'), value: (p) => p.discountJod ?? 0 },
      { label: tr('الكوبون'), value: (p) => p.couponCode ?? '' },
      { label: tr('المبلغ (د.أ)'), value: (p) => p.amountJod },
      { label: tr('المبلغ (USD)'), value: (p) => (p.method === 'paypal' ? p.amountUsd : '') },
      { label: tr('طريقة الدفع'), value: (p) => PAYMENT_METHOD[p.method] },
      { label: tr('المرجع'), value: (p) => p.paypalOrderId || p.reference },
      { label: tr('الحالة'), value: (p) => PAYMENT_STATUS[p.status].label },
    ]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('المدفوعات والفواتير')}</h1>
          <p>{tr('تأكيد المدفوعات وتفعيل العضويات، والاستردادات، ومتابعة التجديدات. رسوم العضوية منفصلة عن أتعاب المحاماة ومصاريف القضايا.')}</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={exportCsv}>
          <Icon name="download" size={18} />
          {tr('تصدير CSV')}</button>
      </div>

      <div className="pills" role="tablist" aria-label={tr('أقسام المدفوعات')}>
        {tabs.map(([t, label, n]) => (
          <button key={t} type="button" role="tab" className="pill" aria-pressed={tab === t} aria-selected={tab === t} onClick={() => setParams({ tab: t })}>
            {label} ({n})
          </button>
        ))}
      </div>

      {tab === 'pending' &&
        (pending.length === 0 ? (
          <section className="card">
            <Empty icon="card">{tr('لا توجد مدفوعات بانتظار التأكيد.')}</Empty>
          </section>
        ) : (
          <div className="cards-2">
            {pending.map((p) => (
              <PendingCard key={p.id} p={p} pkg={data.packages.find((k) => k.id === p.packageId)} user={data.users.get(p.uid)} onDone={reload} />
            ))}
          </div>
        ))}

      {tab === 'refunds' &&
        (refunds.length === 0 ? (
          <section className="card">
            <Empty icon="receipt">{tr('لا توجد طلبات استرداد.')}</Empty>
          </section>
        ) : (
          <div className="cards-2">
            {refunds.map((p) => (
              <RefundCard key={p.id} p={p} onDone={reload} />
            ))}
          </div>
        ))}

      {tab === 'renewals' && (
        <section className="card">
          {renewals.length === 0 ? (
            <Empty icon="calendar">{tr('لا توجد عضويات تنتهي خلال 30 يوماً.')}</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table" style={{ minWidth: 640 }}>
                <thead>
                  <tr>
                    <th>{tr('العضو')}</th>
                    <th>{tr('الباقة')}</th>
                    <th>{tr('المدة')}</th>
                    <th>{tr('تاريخ الانتهاء')}</th>
                    <th>{tr('الحالة')}</th>
                  </tr>
                </thead>
                <tbody>
                  {renewals.map((m) => {
                    const left = daysUntil(m.endAt);
                    const u = data.users.get(m.uid);
                    return (
                      <tr key={m.uid}>
                        <td>
                          <Link to={`/admin/members/${m.uid}`} className="bold">
                            {u?.fullName ?? m.uid}
                          </Link>
                        </td>
                        <td className="latin">{m.packageCode}</td>
                        <td>{BILLING_CYCLE[m.billingCycle]}</td>
                        <td className="nowrap">{formatDate(m.endAt)}</td>
                        <td>{isMembershipActive(m) ? <Badge tone={left <= 7 ? 'red' : 'amber'}>{tr('متبقٍ {0}', { 0: daysAr(left) })}</Badge> : <Badge tone="gray">{tr('منتهية منذ {0}', { 0: daysAr(-left) })}</Badge>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="hint" style={{ marginTop: 12 }}>
            {tr('يصل للعضو تنبيه تلقائي قبل الانتهاء بالمدة المحددة في الإعدادات، ويستطيع التجديد من حسابه.')}</p>
        </section>
      )}

      {tab === 'all' && (
        <section className="card">
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 900 }}>
              <thead>
                <tr>
                  <th>{tr('الفاتورة')}</th>
                  <th>{tr('العضو')}</th>
                  <th>{tr('الباقة')}</th>
                  <th>{tr('المبلغ')}</th>
                  <th>{tr('الطريقة')}</th>
                  <th>{tr('الحالة')}</th>
                  <th>{tr('التاريخ')}</th>
                </tr>
              </thead>
              <tbody>
                {data.payments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/admin/payments/${p.id}/invoice`} className="latin bold">
                        {p.invoiceNumber}
                      </Link>
                    </td>
                    <td>
                      <Link to={`/admin/members/${p.uid}`}>{p.doctorName}</Link>
                    </td>
                    <td className="nowrap">
                      <span className="latin">{p.packageCode}</span> · {BILLING_CYCLE[p.billingCycle]}
                    </td>
                    <td className="nowrap">
                      {formatJod(p.amountJod)}
                      {p.couponCode && <div className="xsmall muted latin">{p.couponCode}</div>}
                    </td>
                    <td>{PAYMENT_METHOD[p.method]}</td>
                    <td>
                      <PaymentStatusBadge status={p.status} />
                      {p.refundStatus === 'requested' && (
                        <div>
                          <Badge tone="red">{tr('طلب استرداد')}</Badge>
                        </div>
                      )}
                    </td>
                    <td className="nowrap muted">{formatDate(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
