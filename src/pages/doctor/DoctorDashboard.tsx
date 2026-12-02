import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { AccountStatusBadge, Alert, Badge, Empty, LoadError, PageLoading, PaymentStatusBadge, Progress, RequestStatusBadge } from '../../components/ui';
import { isMembershipActive } from '../../lib/api/billing';
import { upcoming } from '../../lib/api/events';
import { runDoctorReminders } from '../../lib/api/reminders';
import { canSubmitRequests } from '../../lib/api/requests';
import { useAuth } from '../../lib/auth';
import { BILLING_CYCLE, EVENT_KIND, PAYMENT_METHOD, REQUEST_TYPE } from '../../lib/constants';
import { daysAr, daysUntil, formatDate, formatJod, formatTime, relativeTime, weekday } from '../../lib/format';
import { useSettings } from '../../lib/settings';
import { useDoctorData } from './useDoctorData';
import { tr } from '../../lib/i18n';
import { renderStored } from '../../lib/stored';

export function DoctorDashboard() {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const { data, loading, error, reload } = useDoctorData();
  const reminded = useRef(false);

  // early warning (§14-ب): membership / licence / insurance expiry and upcoming hearings
  useEffect(() => {
    if (!data || !profile || reminded.current) return;
    reminded.current = true;
    runDoctorReminders(profile, data.membership, data.events, settings).then((created) => {
      if (created > 0) reload();
    });
  }, [data, profile, settings, reload]);

  if (loading && !data) return <PageLoading />;
  if (error || !data || !profile) return <LoadError message={error ?? ''} onRetry={reload} />;

  const { membership, requests, notifications, payments, events } = data;
  const active = isMembershipActive(membership);
  const can = canSubmitRequests(profile, membership);
  const pendingPayment = payments.find((p) => p.status === 'pending_review');
  const openRequests = requests.filter((r) => r.status !== 'closed');
  const deadlines = requests
    .filter((r) => r.deadline && r.status !== 'closed' && daysUntil(r.deadline) >= 0)
    .sort((a, b) => (a.deadline! < b.deadline! ? -1 : 1));
  const nextEvents = upcoming(events, 90);
  const awaitingInfo = requests.filter((r) => r.status === 'awaiting_info');
  const membershipDays = membership ? daysUntil(membership.endAt) : 0;
  const licenseDays = profile.licenseExpiry ? daysUntil(profile.licenseExpiry) : null;
  const insuranceDays = profile.insuranceExpiry ? daysUntil(profile.insuranceExpiry) : null;

  return (
    <>
      <div className="topbar">
        <div>
          <h1>{tr('أهلاً بك، {0}', { 0: profile.fullName })}</h1>
          <p className="muted small">
            {tr('{0} {1} · حالة الحساب: ', { 0: weekday(Date.now()), 1: formatDate(Date.now()) })}<AccountStatusBadge status={profile.status} />
          </p>
        </div>
        <Link to="/doctor/notifications" className="icon-btn" aria-label={tr('الإشعارات، {0} جديدة', { 0: notifications.filter((n) => !n.read).length })}>
          <Icon name="bell" />
          {notifications.some((n) => !n.read) && <span className="dot" />}
        </Link>
      </div>

      {/* ---------- status alerts ---------- */}
      {profile.status === 'pending' && (
        <Alert kind="warning" title={tr('حسابك قيد المراجعة')}>
          {tr('تراجع الإدارة بياناتك المهنية الآن. {0}', { 0: !active && !pendingPayment && tr('يمكنك اختيار باقتك وإتمام الدفع خلال المراجعة.') })}
        </Alert>
      )}
      {(profile.status === 'rejected' || profile.status === 'suspended') && (
        <Alert kind="danger" title={profile.status === 'rejected' ? tr('تعذّر اعتماد حسابك') : tr('حسابك موقوف مؤقتاً')}>
          {profile.reviewNote || tr('يرجى التواصل مع الإدارة لمعرفة التفاصيل.')}
        </Alert>
      )}
      {pendingPayment && (
        <Alert kind="info" title={tr('دفعتك قيد التأكيد')}>
          {tr('استلمنا دفعة باقة {0} ({1}). ستُفعَّل العضوية بعد تأكيدها من الإدارة.', { 0: pendingPayment.packageCode, 1: PAYMENT_METHOD[pendingPayment.method] })}</Alert>
      )}
      {!active && !pendingPayment && profile.status !== 'rejected' && (
        <Alert
          kind="info"
          title={tr('لا توجد عضوية فعّالة')}
          action={
            <Link to="/doctor/membership" className="btn btn-primary btn-sm">
              {tr('اختر باقتك')}</Link>
          }
        >
          {tr('اختر باقة وأكمل الدفع لتتمكن من طلب الاستشارات ومراجعة المستندات والدفاع القانوني.')}</Alert>
      )}
      {active && membershipDays <= 7 && (
        <Alert
          kind="warning"
          title={tr('تنتهي عضويتك خلال {0}', { 0: daysAr(membershipDays) })}
          action={
            <Link to="/doctor/membership" className="btn btn-outline btn-sm">
              {tr('تجديد')}</Link>
          }
        >
          {tr('جدّد اشتراكك لتجنّب توقف مزايا العضوية.')}</Alert>
      )}
      {awaitingInfo.length > 0 && (
        <Alert
          kind="warning"
          title={tr('مطلوب منك استكمال مستندات ({0})', { 0: awaitingInfo.length })}
          action={
            <Link to={`/doctor/requests/${awaitingInfo[0].id}`} className="btn btn-outline btn-sm">
              {tr('عرض الطلب')}</Link>
          }
        >
          {tr('طلب المحامي معلومات أو مستندات إضافية على ملف ')}<span className="latin">{awaitingInfo[0].ref}</span>.
        </Alert>
      )}
      {licenseDays !== null && licenseDays <= 60 && (
        <Alert kind="warning" title={licenseDays < 0 ? tr('رخصة مزاولة المهنة منتهية') : tr('رخصة مزاولة المهنة تنتهي خلال {0}', { 0: daysAr(licenseDays) })}>
          {tr('حدّث تاريخ الترخيص من ')}<Link to="/doctor/profile">{tr('ملفك المهني')}</Link> {tr(' بعد التجديد.')}</Alert>
      )}
      {insuranceDays !== null && insuranceDays <= 30 && (
        <Alert kind="warning" title={insuranceDays < 0 ? tr('التأمين المسجّل منتهٍ') : tr('التأمين المسجّل ينتهي خلال {0}', { 0: daysAr(insuranceDays) })}>
          {tr('تأكد من تجديد التأمين المهني أو الاشتراك في الصندوق.')}</Alert>
      )}

      {/* ---------- urgent help ---------- */}
      <section className="urgent-banner" aria-label={tr('مساعدة قانونية عاجلة')}>
        <span className="urgent-icon" style={{ width: 48, height: 48 }}>
          <Icon name="alert" size={24} />
        </span>
        <div className="grow" style={{ flex: '1 1 380px' }}>
          <h2 style={{ fontSize: 18, lineHeight: 1.5 }}>{tr('تواجه موقفاً قانونياً عاجلاً؟')}</h2>
          <p className="text-2 small" style={{ lineHeight: 1.7 }}>
            {tr('أرسل بلاغاً أولياً وسيتواصل معك الفريق القانوني في أقرب وقت. {0}', { 0: settings.legal.urgentDisclaimer })}
          </p>
        </div>
        {can.ok ? (
          <Link to="/doctor/requests/new/urgent" className="btn btn-danger">
            {tr('طلب مساعدة قانونية عاجلة')}</Link>
        ) : (
          <span className="small muted">{tr('متاح بعد تفعيل العضوية')}</span>
        )}
      </section>

      {/* ---------- quick actions ---------- */}
      <div className="quick-actions">
        {(
          [
            ['consultation', 'chatPlus', tr('استشارة جديدة'), active ? tr('متبقٍ لك {0}', { 0: membership!.consultationsLimit - membership!.consultationsUsed }) : tr('تحتاج عضوية فعّالة')],
            ['document_review', 'filePlus', tr('طلب مراجعة مستند'), active ? tr('متبقٍ لك {0}', { 0: membership!.documentReviewsLimit - membership!.documentReviewsUsed }) : tr('تحتاج عضوية فعّالة')],
            ['defense', 'shield', tr('طلب دفاع قانوني'), tr('شكوى أو استدعاء أو مساءلة')],
          ] as const
        ).map(([type, icon, title, sub]) => (
          <Link key={type} to={`/doctor/requests/new/${type}`} className="quick-action">
            <span className="qa-icon">
              <Icon name={icon} />
            </span>
            <span>
              <span className="bold" style={{ display: 'block' }}>
                {title}
              </span>
              <span className="xsmall muted">{sub}</span>
            </span>
          </Link>
        ))}
      </div>

      {/* ---------- stats ---------- */}
      <div className="stats">
        <div className="stat">
          <span className="stat-label">{tr('عضويتك')}</span>
          {active ? (
            <>
              <span className="stat-value latin">{membership.packageCode}</span>
              <span className="xsmall muted">
                {tr('{0} · سارية حتى {1}', { 0: BILLING_CYCLE[membership.billingCycle], 1: formatDate(membership.endAt) })}
              </span>
            </>
          ) : (
            <span className="stat-value" style={{ fontSize: 18 }}>
              {tr('غير مفعّلة')}</span>
          )}
          <Link to="/doctor/membership" className="link-arrow small" style={{ minHeight: 32 }}>
            {active ? tr('تجديد أو ترقية') : tr('اختيار باقة')} <Icon name="arrowLeft" size={16} />
          </Link>
        </div>
        <div className="stat">
          <span className="stat-label">{tr('الاستشارات المتبقية')}</span>
          <span className="stat-value">
            {active ? membership.consultationsLimit - membership.consultationsUsed : 0} <small>{tr('من {0} سنوياً', { 0: membership?.consultationsLimit ?? 0 })}</small>
          </span>
          <Progress
            value={active ? membership.consultationsLimit - membership.consultationsUsed : 0}
            max={membership?.consultationsLimit ?? 0}
            label={tr('الاستشارات المتبقية')}
          />
        </div>
        <div className="stat">
          <span className="stat-label">{tr('مراجعات المستندات المتبقية')}</span>
          <span className="stat-value">
            {active ? membership.documentReviewsLimit - membership.documentReviewsUsed : 0} <small>{tr('من {0} سنوياً', { 0: membership?.documentReviewsLimit ?? 0 })}</small>
          </span>
          <Progress
            value={active ? membership.documentReviewsLimit - membership.documentReviewsUsed : 0}
            max={membership?.documentReviewsLimit ?? 0}
            label={tr('مراجعات المستندات المتبقية')}
          />
        </div>
        <div className="stat">
          <span className="stat-label">{tr('خصمك على الخدمات الإضافية')}</span>
          <span className="stat-value">{active ? `${membership.discountPercent}%` : '—'}</span>
          <span className="xsmall muted">{tr('على الخدمات القانونية غير المشمولة في باقتك')}</span>
        </div>
      </div>

      {/* ---------- files + side ---------- */}
      <div className="cols">
        <section className="card col-main" style={{ gap: 0 }}>
          <div className="card-header">
            <h2 className="card-title">{tr('ملفاتي القانونية')}</h2>
            <Link to="/doctor/requests" className="link-arrow small">
              {tr('عرض الكل ')}<Icon name="arrowLeft" size={16} />
            </Link>
          </div>
          {openRequests.length === 0 ? (
            <Empty>{tr('لا توجد ملفات مفتوحة حالياً.')}</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table" style={{ minWidth: 520 }}>
                <thead>
                  <tr>
                    <th>{tr('الملف')}</th>
                    <th>{tr('الحالة')}</th>
                    <th>{tr('المحامي')}</th>
                    <th>{tr('آخر تحديث')}</th>
                  </tr>
                </thead>
                <tbody>
                  {openRequests.slice(0, 6).map((r) => (
                    <tr key={r.id}>
                      <td>
                        <Link to={`/doctor/requests/${r.id}`} className="latin bold">
                          {r.ref}
                        </Link>
                        <span className="xsmall muted" style={{ display: 'block' }}>
                          {REQUEST_TYPE[r.type].short}
                        </span>
                      </td>
                      <td>
                        <RequestStatusBadge status={r.status} />
                      </td>
                      <td className={r.lawyerName ? '' : 'muted'}>{r.lawyerName ?? tr('لم يُعيَّن بعد')}</td>
                      <td className="nowrap muted">{formatDate(r.updatedAt, { year: false })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="col-side">
          <section className="card">
            <div className="card-header" style={{ marginBottom: 6 }}>
              <h2 className="card-title">{tr('المواعيد والجلسات القادمة')}</h2>
              <Link to="/doctor/calendar" className="link-arrow small" style={{ minHeight: 32 }}>
                {tr('الكل')}</Link>
            </div>
            {nextEvents.length > 0 && (
              <ul className="list-plain" style={{ marginBottom: deadlines.length ? 8 : 0 }}>
                {nextEvents.slice(0, 4).map((ev) => (
                  <li key={ev.id} className="list-item" style={{ alignItems: 'center' }}>
                    <span className={`date-chip ${daysUntil(ev.at) <= 2 ? 'urgent' : ''}`}>
                      <strong>{new Date(ev.at).getDate()}</strong>
                      <span>{weekday(ev.at)}</span>
                    </span>
                    <div className="grow">
                      <Link to={`/doctor/requests/${ev.requestId}`} className="li-title" style={{ color: 'var(--ink)' }}>
                        {ev.title}
                      </Link>
                      <p className="li-sub">
                        <span className="latin">{formatTime(ev.at)}</span>
                        {ev.location ? ` · ${ev.location}` : ''}
                      </p>
                    </div>
                    <Badge tone={EVENT_KIND[ev.kind].tone}>{EVENT_KIND[ev.kind].label}</Badge>
                  </li>
                ))}
              </ul>
            )}
            {deadlines.length === 0 && nextEvents.length === 0 ? (
              <p className="muted small">{tr('لا توجد مواعيد مسجّلة.')}</p>
            ) : (
              <ul className="list-plain">
                {deadlines.slice(0, 4).map((r) => (
                  <li key={r.id} className="list-item" style={{ alignItems: 'center' }}>
                    <span className={`date-chip ${daysUntil(r.deadline!) <= 7 ? 'urgent' : ''}`}>
                      <strong>{new Date(r.deadline!).getDate()}</strong>
                      <span>{weekday(r.deadline!)}</span>
                    </span>
                    <div>
                      <Link to={`/doctor/requests/${r.id}`} className="li-title" style={{ color: 'var(--ink)' }}>
                        {tr('موعد نهائي — {0}', { 0: r.subject })}
                      </Link>
                      <p className="li-sub latin">{r.ref}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="card-header" style={{ marginBottom: 6 }}>
              <h2 className="card-title">{tr('الإشعارات')}</h2>
              <Link to="/doctor/notifications" className="link-arrow small" style={{ minHeight: 32 }}>
                {tr('الكل')}</Link>
            </div>
            {notifications.length === 0 ? (
              <p className="muted small">{tr('لا توجد إشعارات.')}</p>
            ) : (
              <ul className="list-plain">
                {notifications.slice(0, 4).map((n) => (
                  <li key={n.id} className={`list-item ${n.read ? '' : 'unread'}`}>
                    <span className="icon-circle" style={{ width: 36, height: 36 }}>
                      <Icon name="bell" size={18} />
                    </span>
                    <div>
                      {n.link ? (
                        <Link to={n.link} className="li-title" style={{ color: 'var(--ink)' }}>
                          {renderStored(n.tpl?.t, n.title)}
                        </Link>
                      ) : (
                        <p className="li-title">{renderStored(n.tpl?.t, n.title)}</p>
                      )}
                      <p className="li-sub">
                        {renderStored(n.tpl?.b, n.body)} · {relativeTime(n.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="card row row-between" style={{ gap: 12 }}>
        <div>
          <h2 className="card-title">{tr('تحتاج مساعدة من الدعم الفني أو الإداري؟')}</h2>
          <p className="small text-2">{tr('لأسئلة الحساب والعضوية والدفع — للأسئلة القانونية افتح استشارة.')}</p>
        </div>
        <Link to="/doctor/support" className="btn btn-outline">
          <Icon name="help" size={18} />
          {tr('تواصل مع الدعم')}</Link>
      </section>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{tr('المدفوعات والفواتير')}</h2>
          <Link to="/doctor/membership" className="link-arrow small">
            {tr('السجل الكامل ')}<Icon name="arrowLeft" size={16} />
          </Link>
        </div>
        {payments.length === 0 ? (
          <p className="muted small">{tr('لا توجد مدفوعات بعد.')}</p>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 520 }}>
              <thead>
                <tr>
                  <th>{tr('التاريخ')}</th>
                  <th>{tr('الوصف')}</th>
                  <th>{tr('المبلغ')}</th>
                  <th>{tr('الحالة')}</th>
                  <th>{tr('رقم الفاتورة')}</th>
                </tr>
              </thead>
              <tbody>
                {payments.slice(0, 3).map((p) => (
                  <tr key={p.id}>
                    <td className="nowrap">{formatDate(p.createdAt)}</td>
                    <td>
                      {tr('اشتراك {0} — {1}', { 0: p.packageCode, 1: BILLING_CYCLE[p.billingCycle] })}
                    </td>
                    <td className="nowrap bold">{formatJod(p.amountJod, { fils: true })}</td>
                    <td>
                      <PaymentStatusBadge status={p.status} />
                    </td>
                    <td className="latin small">
                      <Link to={`/doctor/invoices/${p.id}`}>{p.invoiceNumber}</Link>
                    </td>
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
