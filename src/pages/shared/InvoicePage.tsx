import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { ShieldMark } from '../../components/Logo';
import { Alert, LoadError, PageLoading, PaymentStatusBadge } from '../../components/ui';
import { getPayment } from '../../lib/api/billing';
import { getUser } from '../../lib/api/core';
import { useAuth } from '../../lib/auth';
import { BILLING_CYCLE, PAYMENT_METHOD } from '../../lib/constants';
import { formatDate, formatDateTime, formatJod, formatUsd } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import { tr } from '../../lib/i18n';

/** Electronic invoice for a membership payment (§12). Printable / save as PDF from the browser. */
export function InvoicePage({ viewer }: { viewer: 'doctor' | 'admin' }) {
  const { id } = useParams();
  const { profile } = useAuth();
  const { settings } = useSettings();
  const { data, loading, error, reload } = useLoad(async () => {
    const payment = await getPayment(id!);
    if (!payment) return null;
    if (viewer === 'doctor' && payment.uid !== profile?.uid) return null;
    const member = viewer === 'admin' ? await getUser(payment.uid) : profile;
    return { payment, member };
  }, [id, viewer, profile?.uid]);

  const back = viewer === 'admin' ? '/admin/payments' : '/doctor/membership';

  if (loading && !data) return <PageLoading />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!data) {
    return (
      <Alert kind="warning" title={tr('الفاتورة غير موجودة')}>
        <Link to={back}>{tr('العودة')}</Link>
      </Alert>
    );
  }

  const { payment: p, member } = data;
  const confirmed = p.status === 'confirmed' || p.status === 'refunded';

  return (
    <>
      <div className="row row-between no-print" style={{ marginBottom: 16 }}>
        <Link to={back} className="back-link" style={{ marginBottom: 0 }}>
          <Icon name="arrowRight" size={16} />
          {tr('رجوع')}</Link>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          <Icon name="printer" size={18} />
          {tr('طباعة / حفظ PDF')}</button>
      </div>

      <article className="invoice card">
        <header className="invoice-head">
          <div className="row" style={{ gap: 12 }}>
            <ShieldMark size={44} />
            <div>
              <p className="bold" style={{ fontSize: 20 }}>
                {settings.companyName || 'MedLaw'}
              </p>
              {settings.companyRegistration && <p className="xsmall muted">{tr('رقم التسجيل: {0}', { 0: settings.companyRegistration })}</p>}
              <p className="xsmall muted">{settings.address}</p>
              <p className="xsmall muted ltr align-page-start">
                {[settings.contactEmail, settings.contactPhone].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
          <div className="invoice-meta">
            <h1 style={{ fontSize: 22 }}>{confirmed ? tr('فاتورة إلكترونية') : tr('فاتورة مبدئية')}</h1>
            <p className="latin bold">{p.invoiceNumber}</p>
            <p className="small">{tr('التاريخ: {0}', { 0: formatDate(p.reviewedAt ?? p.createdAt) })}</p>
            <PaymentStatusBadge status={p.status} />
          </div>
        </header>

        {!confirmed && (
          <Alert kind="warning">{p.status === 'rejected' ? tr('هذه الدفعة مرفوضة ولا تُعد فاتورة.') : tr('بانتظار تأكيد الدفع من الإدارة — تصبح الفاتورة نهائية بعد التأكيد.')}</Alert>
        )}

        <section className="invoice-parties">
          <div>
            <p className="xsmall muted">{tr('فاتورة إلى')}</p>
            <p className="bold">{p.doctorName}</p>
            {member?.licenseNumber && <p className="small">{tr('رقم الترخيص: ')}<span className="latin">{member.licenseNumber}</span></p>}
            <p className="small ltr align-page-start">
              {p.doctorEmail || member?.email}
            </p>
          </div>
          <div>
            <p className="xsmall muted">{tr('طريقة الدفع')}</p>
            <p className="bold">{PAYMENT_METHOD[p.method]}</p>
            {p.paypalOrderId && <p className="small latin">PayPal: {p.paypalOrderId}</p>}
            {p.reference && <p className="small">{tr('المرجع: ')}<span className="latin">{p.reference}</span></p>}
            <p className="small">{tr('تاريخ الطلب: {0}', { 0: formatDateTime(p.createdAt) })}</p>
          </div>
        </section>

        <div className="table-wrap">
          <table className="table invoice-table">
            <thead>
              <tr>
                <th>{tr('البيان')}</th>
                <th>{tr('المدة')}</th>
                <th style={{ textAlign: 'end' }}>{tr('المبلغ')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  {tr('رسوم عضوية باقة ')}<span className="latin bold">{p.packageCode}</span>
                </td>
                <td>{BILLING_CYCLE[p.billingCycle]}</td>
                <td style={{ textAlign: 'end' }}>{formatJod(p.listPriceJod ?? p.amountJod, { fils: true })}</td>
              </tr>
              {p.discountJod > 0 && (
                <tr>
                  <td>
                    {tr('خصم كوبون ')}<span className="latin">{p.couponCode}</span>
                  </td>
                  <td />
                  <td style={{ textAlign: 'end' }}>− {formatJod(p.discountJod, { fils: true })}</td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2} className="bold">
                  {tr('الإجمالي')}</td>
                <td className="bold" style={{ textAlign: 'end' }}>
                  {formatJod(p.amountJod, { fils: true })}
                </td>
              </tr>
              {p.method === 'paypal' && p.amountUsd > 0 && (
                <tr>
                  <td colSpan={2} className="xsmall muted">
                    {tr('المبلغ المحصّل عبر PayPal بالدولار الأمريكي')}</td>
                  <td className="xsmall muted" style={{ textAlign: 'end' }}>
                    {formatUsd(p.amountUsd)}
                  </td>
                </tr>
              )}
            </tfoot>
          </table>
        </div>

        {p.status === 'refunded' && <Alert kind="info">{tr('تم استرداد هذه الدفعة{0}.', { 0: p.refundDecidedAt ? tr(' بتاريخ {0}', { 0: formatDate(p.refundDecidedAt) }) : '' })}</Alert>}

        <footer className="invoice-foot">
          <p className="small" style={{ lineHeight: 1.8 }}>
            {settings.legal.invoiceNote}
          </p>
          <p className="xsmall muted">{tr('فاتورة إلكترونية صادرة من منصة MedLaw ولا تحتاج إلى توقيع.')}</p>
        </footer>
      </article>
    </>
  );
}
