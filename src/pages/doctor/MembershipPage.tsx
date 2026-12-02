import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { PayPalCheckout } from '../../components/PayPalCheckout';
import { Alert, Badge, Field, LoadError, PageLoading, PaymentStatusBadge, Progress, useToast } from '../../components/ui';
import { canRequestRefund, isMembershipActive, priceFor, quote, REFUND_WINDOW_DAYS, requestRefund, submitPayment, validateCoupon } from '../../lib/api/billing';
import { listPackages } from '../../lib/api/core';
import { useAuth } from '../../lib/auth';
import { BILLING_CYCLE, PAYMENT_METHOD } from '../../lib/constants';
import { consultationsCount, formatDate, formatJod, formatUsd, reviewsCount } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import type { BillingCycle, Coupon, Payment } from '../../lib/types';
import { useDoctorData } from './useDoctorData';
import { tr } from '../../lib/i18n';

type Method = 'paypal' | 'cliq' | 'bank_transfer';

function RefundRequest({ payment, onDone }: { payment: Payment; onDone: () => void }) {
  const toast = useToast();
  const action = useAction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  if (!open) {
    return (
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
        {tr('طلب استرداد')}</button>
    );
  }
  return (
    <div className="stack" style={{ gap: 6, minWidth: 220 }}>
      <label htmlFor={`rr-${payment.id}`} className="xsmall bold">
        {tr('سبب الطلب')}</label>
      <input id={`rr-${payment.id}`} className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
      {action.error && <span className="error-text">{action.error}</span>}
      <div className="row" style={{ gap: 6 }}>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={action.busy || !reason.trim()}
          onClick={async () => {
            const ok = await action.run(async () => {
              await requestRefund(payment, reason);
              return true;
            });
            if (ok) {
              toast(tr('تم إرسال طلب الاسترداد للإدارة.'));
              onDone();
            }
          }}
        >
          {tr('إرسال')}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
          {tr('إلغاء')}</button>
      </div>
    </div>
  );
}

export function MembershipPage() {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const [params] = useSearchParams();
  const data = useDoctorData();
  const packages = useLoad(() => listPackages({ fallback: true }), []);
  const [pkgId, setPkgId] = useState(params.get('package') ?? '');
  const [cycle, setCycle] = useState<BillingCycle>(params.get('cycle') === 'annual' ? 'annual' : 'monthly');
  const [method, setMethod] = useState<Method>('paypal');
  const [reference, setReference] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const couponAction = useAction();
  const { busy, error, run } = useAction();
  const toast = useToast();

  useEffect(() => {
    if (!pkgId && packages.data?.length) setPkgId((packages.data.find((p) => p.highlighted) ?? packages.data[0]).id);
  }, [packages.data, pkgId]);

  const pkg = packages.data?.find((p) => p.id === pkgId) ?? null;
  const cycles = pkg?.cycles?.length ? pkg.cycles : (['monthly', 'annual'] as BillingCycle[]);
  const effectiveCycle: BillingCycle = cycles.includes(cycle) ? cycle : cycles[0];
  const rate = settings.usdRate;
  const q = pkg ? quote(pkg, effectiveCycle, coupon, rate) : null;

  // a coupon is checked against one package + cycle: re-validate on change
  useEffect(() => {
    if (!coupon || !pkg) return;
    validateCoupon(coupon.code, pkg, effectiveCycle).catch(() => {
      setCoupon(null);
      couponAction.setError(tr('كود الخصم لا ينطبق على الاختيار الجديد.'));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pkg?.id, effectiveCycle]);

  const applyCoupon = async () => {
    if (!pkg) return;
    const c = await couponAction.run(() => validateCoupon(couponInput, pkg, effectiveCycle));
    if (c) {
      setCoupon(c);
      toast(tr('تم تطبيق خصم {0}%.', { 0: c.percentOff }));
    }
  };

  const onPaid = useCallback(
    async (orderId: string) => {
      if (!profile || !pkg) return;
      const ok = await run(async () => {
        await submitPayment({ profile, pkg, cycle: effectiveCycle, method: 'paypal', usdRate: rate, coupon, paypalOrderId: orderId });
        return true;
      });
      if (ok) {
        toast(tr('تم استلام الدفع، وستُفعَّل عضويتك بعد تأكيد الإدارة.'));
        setCoupon(null);
        data.reload();
      }
    },
    [profile, pkg, effectiveCycle, rate, coupon, run, toast, data],
  );

  const submitOffline = async () => {
    if (!profile || !pkg || method === 'paypal') return;
    if (!reference.trim()) {
      toast(tr('أدخل رقم الحوالة أو مرجع العملية.'), 'error');
      return;
    }
    const ok = await run(async () => {
      await submitPayment({ profile, pkg, cycle: effectiveCycle, method, usdRate: rate, coupon, reference });
      return true;
    });
    if (ok) {
      toast(tr('تم تسجيل الدفعة، وستُفعَّل عضويتك بعد التحقق منها.'));
      setReference('');
      setCoupon(null);
      data.reload();
    }
  };

  if ((data.loading && !data.data) || (packages.loading && !packages.data)) return <PageLoading />;
  if (data.error || !data.data) return <LoadError message={data.error ?? ''} onRetry={data.reload} />;

  const { membership, payments } = data.data;
  const active = isMembershipActive(membership);
  const pending = payments.find((p) => p.status === 'pending_review');

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('العضوية والفواتير')}</h1>
          <p>{tr('اختر باقتك أو جدّدها أو رقّها، وتُفعَّل العضوية بعد مراجعة بياناتك وتأكيد الدفع.')}</p>
        </div>
      </div>

      {membership && (
        <section className="card stack" style={{ gap: 14 }}>
          <div className="row row-between" style={{ alignItems: 'center' }}>
            <div className="row" style={{ gap: 16 }}>
              <span className="icon-circle" style={{ width: 52, height: 52 }}>
                <Icon name="shield" size={26} />
              </span>
              <div>
                <p className="muted small">{tr('عضويتك')}</p>
                <p className="bold" style={{ fontSize: 20 }}>
                  <span className="latin">{membership.packageCode}</span> · {BILLING_CYCLE[membership.billingCycle]}
                </p>
                <p className="muted small">
                  {tr('{0} · الرصيد السنوي يتجدد في {1}', { 0: active ? tr('سارية حتى {0}', { 0: formatDate(membership.endAt) }) : tr('انتهت في {0}', { 0: formatDate(membership.endAt) }), 1: formatDate(membership.quotaResetAt) })}
                </p>
              </div>
            </div>
            {active ? <Badge tone="green">{tr('فعّالة')}</Badge> : <Badge tone="gray">{membership.status === 'cancelled' ? tr('موقوفة') : tr('منتهية')}</Badge>}
          </div>
          {active && (
            <div className="cards-2" style={{ gap: 14 }}>
              <div className="stack" style={{ gap: 6 }}>
                <span className="small">
                  {tr('الاستشارات: استخدمت {0} من {1}', { 0: membership.consultationsUsed, 1: membership.consultationsLimit })}
                </span>
                <Progress value={membership.consultationsUsed} max={membership.consultationsLimit} label={tr('الاستشارات المستخدمة')} />
              </div>
              <div className="stack" style={{ gap: 6 }}>
                <span className="small">
                  {tr('مراجعة المستندات: استخدمت {0} من {1}', { 0: membership.documentReviewsUsed, 1: membership.documentReviewsLimit })}
                </span>
                <Progress value={membership.documentReviewsUsed} max={membership.documentReviewsLimit} label={tr('المراجعات المستخدمة')} />
              </div>
            </div>
          )}
        </section>
      )}

      {pending && (
        <Alert kind="info" title={tr('لديك دفعة بانتظار التأكيد')}>
          {tr('باقة {0} ({1}) — {2} عبر {3}، بتاريخ {4}.', { 0: pending.packageCode, 1: BILLING_CYCLE[pending.billingCycle], 2: formatJod(pending.amountJod), 3: PAYMENT_METHOD[pending.method], 4: formatDate(pending.createdAt) })}</Alert>
      )}

      {profile?.status === 'rejected' || profile?.status === 'suspended' ? (
        <Alert kind="danger">{tr('لا يمكن الاشتراك حالياً. يرجى التواصل مع الإدارة.')}</Alert>
      ) : (
        <section className="card stack" style={{ gap: 22 }}>
          <div className="row row-between">
            <h2 className="card-title">{active ? tr('تجديد أو ترقية العضوية') : tr('اختر باقتك')}</h2>
            <div className="segmented" role="group" aria-label={tr('مدة الاشتراك')}>
              {(['monthly', 'annual'] as BillingCycle[]).map((c) => (
                <button key={c} type="button" aria-pressed={effectiveCycle === c} disabled={!cycles.includes(c)} onClick={() => setCycle(c)}>
                  {BILLING_CYCLE[c]}
                </button>
              ))}
            </div>
          </div>

          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="sr-only">{tr('الباقة')}</legend>
            <div className="radio-cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              {packages.data?.map((p) => (
                <label key={p.id} className="radio-card" style={{ flexDirection: 'column', gap: 6, padding: 18 }}>
                  <span className="row" style={{ gap: 10 }}>
                    <input type="radio" name="package" checked={pkgId === p.id} onChange={() => setPkgId(p.id)} />
                    <span className="latin bold" style={{ fontSize: 17 }}>
                      {p.code}
                    </span>
                    {p.highlighted && <span className="badge badge-teal">{tr('موصى بها')}</span>}
                    {membership?.packageId === p.id && active && <span className="badge badge-green">{tr('باقتك')}</span>}
                  </span>
                  <span style={{ fontSize: 26, fontWeight: 700 }}>
                    {(p.cycles ?? ['monthly', 'annual']).includes(effectiveCycle) ? priceFor(p, effectiveCycle) : '—'}{' '}
                    <span className="small muted">{tr('دينار / {0}', { 0: effectiveCycle === 'monthly' ? tr('شهرياً') : tr('سنوياً') })}</span>
                  </span>
                  <span className="small text-2">
                    {tr('{0} · {1} سنوياً · خصم {2}%', { 0: consultationsCount(p.consultationsPerYear), 1: reviewsCount(p.documentReviewsPerYear), 2: p.discountPercent })}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {pkg && q && (
            <div className="cols" style={{ gap: 20 }}>
              <div className="col-main" style={{ flex: '1 1 300px', gap: 12 }}>
                <h3 style={{ fontSize: 16 }}>{tr('طريقة الدفع')}</h3>
                <div className="radio-cards">
                  <label className="radio-card">
                    <input type="radio" name="method" checked={method === 'paypal'} onChange={() => setMethod('paypal')} />
                    <span>
                      <span className="bold">PayPal</span>
                      <span className="hint" style={{ display: 'block' }}>
                        {tr('بطاقة ائتمانية أو حساب PayPal')}</span>
                    </span>
                  </label>
                  <label className="radio-card">
                    <input type="radio" name="method" checked={method === 'cliq'} onChange={() => setMethod('cliq')} />
                    <span>
                      <span className="bold">CliQ</span>
                      <span className="hint" style={{ display: 'block' }}>
                        {tr('تحويل فوري من تطبيق بنكك')}</span>
                    </span>
                  </label>
                  <label className="radio-card">
                    <input type="radio" name="method" checked={method === 'bank_transfer'} onChange={() => setMethod('bank_transfer')} />
                    <span>
                      <span className="bold">{tr('تحويل بنكي')}</span>
                      <span className="hint" style={{ display: 'block' }}>
                        {tr('يُفعَّل بعد التحقق من التحويل')}</span>
                    </span>
                  </label>
                </div>
                <div className="row" style={{ alignItems: 'flex-end' }}>
                  <Field label={tr('كود خصم')} htmlFor="coupon" className="grow" error={couponAction.error}>
                    <input id="coupon" className="input latin" value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} />
                  </Field>
                  {coupon ? (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        setCoupon(null);
                        setCouponInput('');
                      }}
                    >
                      {tr('إزالة')}</button>
                  ) : (
                    <button type="button" className="btn btn-outline" disabled={!couponInput.trim() || couponAction.busy} onClick={applyCoupon}>
                      {tr('تطبيق')}</button>
                  )}
                </div>
              </div>
              <div className="col-side card" style={{ flex: '1 1 300px', background: 'var(--sky)', border: 0, gap: 10 }}>
                <p className="muted small">{tr('ملخص الطلب')}</p>
                <p className="bold">
                  {tr('باقة ')}<span className="latin">{pkg.code}</span> — {BILLING_CYCLE[effectiveCycle]}
                </p>
                {q.discountJod > 0 && (
                  <p className="small">
                    {tr('{0} − خصم ', { 0: formatJod(q.listPriceJod) })}<span className="latin">{coupon?.code}</span> ({coupon?.percentOff}%) {formatJod(q.discountJod, { fils: true })}
                  </p>
                )}
                <p style={{ fontSize: 28, fontWeight: 700 }}>{formatJod(q.amountJod, { fils: q.discountJod > 0 })}</p>
                {method === 'paypal' && (
                  <p className="small text-2">
                    {tr('يُحصّل عبر PayPal بالدولار: ')}<strong className="latin">{formatUsd(q.amountUsd)}</strong> {tr(' (سعر التحويل {0} دولار لكل دينار)', { 0: rate })}</p>
                )}
              </div>
            </div>
          )}

          {error && <Alert kind="danger">{error}</Alert>}

          {pkg && q && method === 'paypal' && (
            <div style={{ maxWidth: 420 }}>
              {busy ? (
                <PageLoading />
              ) : (
                <PayPalCheckout
                  key={`${pkg.id}-${effectiveCycle}-${q.amountUsd}`}
                  amountUsd={q.amountUsd}
                  description={`MedLaw ${pkg.code} — ${effectiveCycle === 'monthly' ? 'Monthly' : 'Annual'} membership`}
                  referenceId={`${profile?.uid}-${pkg.id}-${effectiveCycle}`}
                  onApproved={onPaid}
                />
              )}
            </div>
          )}

          {pkg && q && method !== 'paypal' && (
            <div className="stack" style={{ maxWidth: 560 }}>
              <Alert kind="info" title={method === 'cliq' ? tr('الدفع عبر CliQ') : tr('بيانات التحويل البنكي')}>
                {method === 'cliq' ? (
                  settings.cliqAlias ? (
                    <>
                      {tr('حوّل المبلغ إلى الاسم المستعار ')}<strong className="latin">{settings.cliqAlias}</strong> {tr(' من تطبيق بنكك، ثم أدخل رقم العملية.')}</>
                  ) : (
                    tr('سيتم تزويدك بالاسم المستعار لـ CliQ عند التواصل معنا.')
                  )
                ) : (
                  <span dir="auto" className="pre-line">{settings.bankTransferInfo || tr('سيتم تزويدك ببيانات الحساب البنكي عند التواصل معنا.')}</span>
                )}
              </Alert>
              <Field label={tr('رقم العملية أو مرجع الحوالة')} htmlFor="reference" required hint={tr('يساعدنا على مطابقة الدفعة بسرعة.')}>
                <input id="reference" className="input latin" value={reference} onChange={(e) => setReference(e.target.value)} />
              </Field>
              <button type="button" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={submitOffline}>
                {tr('أرسلت المبلغ — {0}', { 0: formatJod(q.amountJod, { fils: q.discountJod > 0 }) })}
              </button>
            </div>
          )}

          <p className="hint">
            {settings.legal.paymentTerms} <Link to="/terms">{tr('الشروط والأحكام')}</Link> · <Link to="/refund-policy">{tr('سياسة الاسترداد')}</Link>
          </p>
        </section>
      )}

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{tr('سجل المدفوعات والفواتير')}</h2>
          <span className="xsmall muted">{tr('يمكن طلب الاسترداد خلال {0} يوماً وفق السياسة', { 0: REFUND_WINDOW_DAYS })}</span>
        </div>
        {payments.length === 0 ? (
          <p className="muted small">{tr('لا توجد مدفوعات بعد.')}</p>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th>{tr('رقم الفاتورة')}</th>
                  <th>{tr('التاريخ')}</th>
                  <th>{tr('الباقة')}</th>
                  <th>{tr('المبلغ')}</th>
                  <th>{tr('الطريقة')}</th>
                  <th>{tr('الحالة')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/doctor/invoices/${p.id}`} className="latin small bold">
                        {p.invoiceNumber}
                      </Link>
                    </td>
                    <td className="nowrap">{formatDate(p.createdAt)}</td>
                    <td>
                      <span className="latin">{p.packageCode}</span> — {BILLING_CYCLE[p.billingCycle]}
                    </td>
                    <td className="nowrap bold">{formatJod(p.amountJod, { fils: true })}</td>
                    <td>{PAYMENT_METHOD[p.method]}</td>
                    <td>
                      <PaymentStatusBadge status={p.status} />
                      {p.refundStatus === 'requested' && (
                        <div>
                          <Badge tone="amber">{tr('طلب استرداد قيد المراجعة')}</Badge>
                        </div>
                      )}
                      {p.refundStatus === 'declined' && (
                        <div className="xsmall muted">{tr('رُفض الاسترداد{0}', { 0: p.refundNote ? `: ${p.refundNote}` : '' })}</div>
                      )}
                    </td>
                    <td>{canRequestRefund(p) && <RefundRequest payment={p} onDone={data.reload} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
