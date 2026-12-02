import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { LoadError, PageLoading, RequestStatusBadge } from '../../components/ui';
import { isMembershipActive, listMemberships, listPayments } from '../../lib/api/billing';
import { listUsers } from '../../lib/api/core';
import { listRequests } from '../../lib/api/requests';
import { REQUEST_TYPE } from '../../lib/constants';
import { formatDate, formatJod, hoursAr } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import type { RequestType } from '../../lib/types';
import { tr } from '../../lib/i18n';

export function AdminOverview() {
  const { data, loading, error, reload } = useLoad(async () => {
    const [users, memberships, payments, requests] = await Promise.all([listUsers({ role: 'doctor' }), listMemberships(), listPayments(), listRequests()]);
    return { users, memberships, payments, requests };
  }, []);

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  const { users, memberships, payments, requests } = data;
  const now = new Date();
  const activeMemberships = memberships.filter(isMembershipActive);
  const byPackage = activeMemberships.reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.packageCode]: (acc[m.packageCode] ?? 0) + 1 }), {});
  const confirmed = payments.filter((p) => p.status === 'confirmed');
  const monthRevenue = confirmed
    .filter((p) => {
      const d = new Date(p.reviewedAt ?? p.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((s, p) => s + p.amountJod, 0);
  const yearRevenue = confirmed.filter((p) => new Date(p.reviewedAt ?? p.createdAt).getFullYear() === now.getFullYear()).reduce((s, p) => s + p.amountJod, 0);
  const open = requests.filter((r) => r.status !== 'closed');
  const answered = requests.filter((r) => r.respondedAt);
  const avgHours = answered.length
    ? Math.round(answered.reduce((s, r) => s + (r.respondedAt! - r.createdAt), 0) / answered.length / 3600000)
    : null;
  const byType = (Object.keys(REQUEST_TYPE) as RequestType[]).map((t) => [t, requests.filter((r) => r.type === t).length] as const);
  const incidentCounts = requests
    .filter((r) => r.incidentType)
    .reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.incidentType!]: (acc[r.incidentType!] ?? 0) + 1 }), {});
  const topIncidents = Object.entries(incidentCounts).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const pendingUsers = users.filter((u) => u.status === 'pending');
  const pendingPayments = payments.filter((p) => p.status === 'pending_review');

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('نظرة عامة')}</h1>
          <p>{tr('ملخص العضويات والطلبات والإيرادات حتى {0}.', { 0: formatDate(Date.now()) })}</p>
        </div>
      </div>

      {(pendingUsers.length > 0 || pendingPayments.length > 0) && (
        <div className="quick-actions">
          {pendingUsers.length > 0 && (
            <Link to="/admin/members?status=pending" className="quick-action">
              <span className="qa-icon" style={{ background: 'var(--amber-text)' }}>
                <Icon name="userCheck" />
              </span>
              <span>
                <span className="bold" style={{ display: 'block' }}>
                  {tr('{0} طلب تسجيل بانتظار المراجعة', { 0: pendingUsers.length })}</span>
                <span className="xsmall muted">{tr('راجع بيانات الأطباء واعتمدها')}</span>
              </span>
            </Link>
          )}
          {pendingPayments.length > 0 && (
            <Link to="/admin/payments" className="quick-action">
              <span className="qa-icon" style={{ background: 'var(--teal)' }}>
                <Icon name="card" />
              </span>
              <span>
                <span className="bold" style={{ display: 'block' }}>
                  {tr('{0} دفعة بانتظار التأكيد', { 0: pendingPayments.length })}</span>
                <span className="xsmall muted">{tr('طابقها مع PayPal أو الحوالة ثم فعّل العضوية')}</span>
              </span>
            </Link>
          )}
        </div>
      )}

      <div className="stats">
        <div className="stat">
          <span className="stat-label">{tr('الأطباء المسجّلون')}</span>
          <span className="stat-value">{users.length}</span>
          <span className="xsmall muted">
            {tr('{0} مفعّل · {1} قيد المراجعة', { 0: users.filter((u) => u.status === 'active').length, 1: pendingUsers.length })}</span>
        </div>
        <div className="stat">
          <span className="stat-label">{tr('العضويات النشطة')}</span>
          <span className="stat-value">{activeMemberships.length}</span>
          <span className="xsmall muted latin">
            {Object.entries(byPackage)
              .map(([k, v]) => `${k}: ${v}`)
              .join(' · ') || '—'}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">{tr('إيرادات هذا الشهر')}</span>
          <span className="stat-value">{formatJod(monthRevenue)}</span>
          <span className="xsmall muted">{tr('هذه السنة: {0}', { 0: formatJod(yearRevenue) })}</span>
        </div>
        <div className="stat">
          <span className="stat-label">{tr('الملفات المفتوحة')}</span>
          <span className="stat-value">{open.length}</span>
          <span className="xsmall muted">{tr('متوسط زمن الرد: {0}', { 0: avgHours === null ? '—' : hoursAr(avgHours) })}</span>
        </div>
      </div>

      <div className="cols">
        <section className="card col-main">
          <div className="card-header">
            <h2 className="card-title">{tr('أحدث الطلبات')}</h2>
            <Link to="/admin/requests" className="link-arrow small">
              {tr('كل الطلبات ')}<Icon name="arrowLeft" size={16} />
            </Link>
          </div>
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 640 }}>
              <thead>
                <tr>
                  <th>{tr('رقم الملف')}</th>
                  <th>{tr('النوع')}</th>
                  <th>{tr('الطبيب')}</th>
                  <th>{tr('الحالة')}</th>
                  <th>{tr('التاريخ')}</th>
                </tr>
              </thead>
              <tbody>
                {requests.slice(0, 8).map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link to={`/admin/requests/${r.id}`} className="latin bold">
                        {r.ref}
                      </Link>
                    </td>
                    <td className="nowrap">{REQUEST_TYPE[r.type].short}</td>
                    <td>{r.doctorName}</td>
                    <td>
                      <RequestStatusBadge status={r.status} />
                    </td>
                    <td className="nowrap muted">{formatDate(r.createdAt, { year: false })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <div className="col-side">
          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 10 }}>
              {tr('الطلبات حسب النوع')}</h2>
            <ul className="list-plain">
              {byType.map(([t, n]) => (
                <li key={t} className="list-item" style={{ justifyContent: 'space-between' }}>
                  <span>{REQUEST_TYPE[t].label}</span>
                  <strong>{n}</strong>
                </li>
              ))}
            </ul>
          </section>
          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 10 }}>
              {tr('أكثر أنواع القضايا')}</h2>
            {topIncidents.length === 0 ? (
              <p className="muted small">{tr('لا توجد بيانات بعد.')}</p>
            ) : (
              <ul className="list-plain">
                {topIncidents.map(([k, n]) => (
                  <li key={k} className="list-item" style={{ justifyContent: 'space-between' }}>
                    <span className="small">{tr(k)}</span>
                    <strong>{n}</strong>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
