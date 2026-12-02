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
          <h1>أهلاً بك، {profile.fullName}</h1>
          <p className="muted small">
            {weekday(Date.now())} {formatDate(Date.now())} · حالة الحساب: <AccountStatusBadge status={profile.status} />
          </p>
        </div>
        <Link to="/doctor/notifications" className="icon-btn" aria-label={`الإشعارات، ${notifications.filter((n) => !n.read).length} جديدة`}>
          <Icon name="bell" />
          {notifications.some((n) => !n.read) && <span className="dot" />}
        </Link>
      </div>

      {/* ---------- status alerts ---------- */}
      {profile.status === 'pending' && (
        <Alert kind="warning" title="حسابك قيد المراجعة">
          تراجع الإدارة بياناتك المهنية الآن. {!active && !pendingPayment && 'يمكنك اختيار باقتك وإتمام الدفع خلال المراجعة.'}
        </Alert>
      )}
      {(profile.status === 'rejected' || profile.status === 'suspended') && (
        <Alert kind="danger" title={profile.status === 'rejected' ? 'تعذّر اعتماد حسابك' : 'حسابك موقوف مؤقتاً'}>
          {profile.reviewNote || 'يرجى التواصل مع الإدارة لمعرفة التفاصيل.'}
        </Alert>
      )}
      {pendingPayment && (
        <Alert kind="info" title="دفعتك قيد التأكيد">
          استلمنا دفعة باقة {pendingPayment.packageCode} ({PAYMENT_METHOD[pendingPayment.method]}). ستُفعَّل العضوية بعد تأكيدها من الإدارة.
        </Alert>
      )}
      {!active && !pendingPayment && profile.status !== 'rejected' && (
        <Alert
          kind="info"
          title="لا توجد عضوية فعّالة"
          action={
            <Link to="/doctor/membership" className="btn btn-primary btn-sm">
              اختر باقتك
            </Link>
          }
        >
          اختر باقة وأكمل الدفع لتتمكن من طلب الاستشارات ومراجعة المستندات والدفاع القانوني.
        </Alert>
      )}
      {active && membershipDays <= 7 && (
        <Alert
          kind="warning"
          title={`تنتهي عضويتك خلال ${daysAr(membershipDays)}`}
          action={
            <Link to="/doctor/membership" className="btn btn-outline btn-sm">
              تجديد
            </Link>
          }
        >
          جدّد اشتراكك لتجنّب توقف مزايا العضوية.
        </Alert>
      )}
      {awaitingInfo.length > 0 && (
        <Alert
          kind="warning"
          title={`مطلوب منك استكمال مستندات (${awaitingInfo.length})`}
          action={
            <Link to={`/doctor/requests/${awaitingInfo[0].id}`} className="btn btn-outline btn-sm">
              عرض الطلب
            </Link>
          }
        >
          طلب المحامي معلومات أو مستندات إضافية على ملف <span className="latin">{awaitingInfo[0].ref}</span>.
        </Alert>
      )}
      {licenseDays !== null && licenseDays <= 60 && (
        <Alert kind="warning" title={licenseDays < 0 ? 'رخصة مزاولة المهنة منتهية' : `رخصة مزاولة المهنة تنتهي خلال ${daysAr(licenseDays)}`}>
          حدّث تاريخ الترخيص من <Link to="/doctor/profile">ملفك المهني</Link> بعد التجديد.
        </Alert>
      )}
      {insuranceDays !== null && insuranceDays <= 30 && (
        <Alert kind="warning" title={insuranceDays < 0 ? 'التأمين المسجّل منتهٍ' : `التأمين المسجّل ينتهي خلال ${daysAr(insuranceDays)}`}>
          تأكد من تجديد التأمين المهني أو الاشتراك في الصندوق.
        </Alert>
      )}

      {/* ---------- urgent help ---------- */}
      <section className="urgent-banner" aria-label="مساعدة قانونية عاجلة">
        <span className="urgent-icon" style={{ width: 48, height: 48 }}>
          <Icon name="alert" size={24} />
        </span>
        <div className="grow" style={{ flex: '1 1 380px' }}>
          <h2 style={{ fontSize: 18, lineHeight: 1.5 }}>تواجه موقفاً قانونياً عاجلاً؟</h2>
          <p className="text-2 small" style={{ lineHeight: 1.7 }}>
            أرسل بلاغاً أولياً وسيتواصل معك الفريق القانوني في أقرب وقت. {settings.legal.urgentDisclaimer}
          </p>
        </div>
        {can.ok ? (
          <Link to="/doctor/requests/new/urgent" className="btn btn-danger">
            طلب مساعدة قانونية عاجلة
          </Link>
        ) : (
          <span className="small muted">متاح بعد تفعيل العضوية</span>
        )}
      </section>

      {/* ---------- quick actions ---------- */}
      <div className="quick-actions">
        {(
          [
            ['consultation', 'chatPlus', 'استشارة جديدة', active ? `متبقٍ لك ${membership!.consultationsLimit - membership!.consultationsUsed}` : 'تحتاج عضوية فعّالة'],
            ['document_review', 'filePlus', 'طلب مراجعة مستند', active ? `متبقٍ لك ${membership!.documentReviewsLimit - membership!.documentReviewsUsed}` : 'تحتاج عضوية فعّالة'],
            ['defense', 'shield', 'طلب دفاع قانوني', 'شكوى أو استدعاء أو مساءلة'],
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
          <span className="stat-label">عضويتك</span>
          {active ? (
            <>
              <span className="stat-value latin">{membership.packageCode}</span>
              <span className="xsmall muted">
                {BILLING_CYCLE[membership.billingCycle]} · سارية حتى {formatDate(membership.endAt)}
              </span>
            </>
          ) : (
            <span className="stat-value" style={{ fontSize: 18 }}>
              غير مفعّلة
            </span>
          )}
          <Link to="/doctor/membership" className="link-arrow small" style={{ minHeight: 32 }}>
            {active ? 'تجديد أو ترقية' : 'اختيار باقة'} <Icon name="arrowLeft" size={16} />
          </Link>
        </div>
        <div className="stat">
          <span className="stat-label">الاستشارات المتبقية</span>
          <span className="stat-value">
            {active ? membership.consultationsLimit - membership.consultationsUsed : 0} <small>من {membership?.consultationsLimit ?? 0} سنوياً</small>
          </span>
          <Progress
            value={active ? membership.consultationsLimit - membership.consultationsUsed : 0}
            max={membership?.consultationsLimit ?? 0}
            label="الاستشارات المتبقية"
          />
        </div>
        <div className="stat">
          <span className="stat-label">مراجعات المستندات المتبقية</span>
          <span className="stat-value">
            {active ? membership.documentReviewsLimit - membership.documentReviewsUsed : 0} <small>من {membership?.documentReviewsLimit ?? 0} سنوياً</small>
          </span>
          <Progress
            value={active ? membership.documentReviewsLimit - membership.documentReviewsUsed : 0}
            max={membership?.documentReviewsLimit ?? 0}
            label="مراجعات المستندات المتبقية"
          />
        </div>
        <div className="stat">
          <span className="stat-label">خصمك على الخدمات الإضافية</span>
          <span className="stat-value">{active ? `${membership.discountPercent}%` : '—'}</span>
          <span className="xsmall muted">على الخدمات القانونية غير المشمولة في باقتك</span>
        </div>
      </div>

      {/* ---------- files + side ---------- */}
      <div className="cols">
        <section className="card col-main" style={{ gap: 0 }}>
          <div className="card-header">
            <h2 className="card-title">ملفاتي القانونية</h2>
            <Link to="/doctor/requests" className="link-arrow small">
              عرض الكل <Icon name="arrowLeft" size={16} />
            </Link>
          </div>
          {openRequests.length === 0 ? (
            <Empty>لا توجد ملفات مفتوحة حالياً.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table" style={{ minWidth: 600 }}>
                <thead>
                  <tr>
                    <th>رقم الملف</th>
                    <th>النوع</th>
                    <th>الحالة</th>
                    <th>المحامي</th>
                    <th>آخر تحديث</th>
                  </tr>
                </thead>
                <tbody>
                  {openRequests.slice(0, 6).map((r) => (
                    <tr key={r.id}>
                      <td>
                        <Link to={`/doctor/requests/${r.id}`} className="latin bold">
                          {r.ref}
                        </Link>
                      </td>
                      <td>{REQUEST_TYPE[r.type].short}</td>
                      <td>
                        <RequestStatusBadge status={r.status} />
                      </td>
                      <td className={r.lawyerName ? '' : 'muted'}>{r.lawyerName ?? 'لم يُعيَّن بعد'}</td>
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
              <h2 className="card-title">المواعيد والجلسات القادمة</h2>
              <Link to="/doctor/calendar" className="link-arrow small" style={{ minHeight: 32 }}>
                الكل
              </Link>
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
              <p className="muted small">لا توجد مواعيد مسجّلة.</p>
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
                        موعد نهائي — {r.subject}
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
              <h2 className="card-title">الإشعارات</h2>
              <Link to="/doctor/notifications" className="link-arrow small" style={{ minHeight: 32 }}>
                الكل
              </Link>
            </div>
            {notifications.length === 0 ? (
              <p className="muted small">لا توجد إشعارات.</p>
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
                          {n.title}
                        </Link>
                      ) : (
                        <p className="li-title">{n.title}</p>
                      )}
                      <p className="li-sub">
                        {n.body} · {relativeTime(n.createdAt)}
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
          <h2 className="card-title">تحتاج مساعدة من الدعم الفني أو الإداري؟</h2>
          <p className="small text-2">لأسئلة الحساب والعضوية والدفع — للأسئلة القانونية افتح استشارة.</p>
        </div>
        <Link to="/doctor/support" className="btn btn-outline">
          <Icon name="help" size={18} />
          تواصل مع الدعم
        </Link>
      </section>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">المدفوعات والفواتير</h2>
          <Link to="/doctor/membership" className="link-arrow small">
            السجل الكامل <Icon name="arrowLeft" size={16} />
          </Link>
        </div>
        {payments.length === 0 ? (
          <p className="muted small">لا توجد مدفوعات بعد.</p>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 520 }}>
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>الوصف</th>
                  <th>المبلغ</th>
                  <th>الحالة</th>
                  <th>رقم الفاتورة</th>
                </tr>
              </thead>
              <tbody>
                {payments.slice(0, 3).map((p) => (
                  <tr key={p.id}>
                    <td className="nowrap">{formatDate(p.createdAt)}</td>
                    <td>
                      اشتراك {p.packageCode} — {BILLING_CYCLE[p.billingCycle]}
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
