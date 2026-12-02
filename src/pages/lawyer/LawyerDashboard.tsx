import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Badge, Empty, LoadError, PageLoading, PriorityBadge, RequestStatusBadge } from '../../components/ui';
import { listMyNotifications } from '../../lib/api/core';
import { formatMinutes, listMyEvents, listTimeEntries, totalMinutes, upcoming } from '../../lib/api/events';
import { listLawyerRequests } from '../../lib/api/requests';
import { useAuth } from '../../lib/auth';
import { EVENT_KIND, PRIORITY, REQUEST_TYPE } from '../../lib/constants';
import { daysAr, daysUntil, formatDate, formatDateTime, relativeTime, weekday } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import type { LegalRequest } from '../../lib/types';

const PRIORITY_RANK = { high: 0, medium: 1, standard: 2 } as const;

/** Files that need the lawyer's attention first: new assignments, urgent ones, close deadlines. */
function needsAction(r: LegalRequest) {
  if (r.status === 'closed') return false;
  if (r.status === 'lawyer_assigned' || r.type === 'urgent') return true;
  if (r.type === 'consultation' && r.status !== 'answered') return true;
  if (r.type === 'document_review' && r.status !== 'completed') return true;
  return Boolean(r.deadline && daysUntil(r.deadline) <= 7);
}

export function LawyerDashboard() {
  const { profile } = useAuth();
  const uid = profile!.uid;
  const { data, loading, error, reload } = useLoad(async () => {
    const [files, events, time, notifications] = await Promise.all([
      listLawyerRequests(uid),
      listMyEvents('lawyer', uid),
      listTimeEntries({ lawyerUid: uid }),
      listMyNotifications(uid, 6),
    ]);
    return { files, events, time, notifications };
  }, [uid]);

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  const { files, events, time, notifications } = data;
  const open = files.filter((f) => f.status !== 'closed');
  const action = open
    .filter(needsAction)
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || b.updatedAt - a.updatedAt);
  const waitingDoctor = open.filter((f) => f.status === 'awaiting_info');
  const next = upcoming(events, 30);
  const now = new Date();
  const monthMinutes = totalMinutes(
    time.filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }),
  );
  const deadlines = open
    .filter((f) => f.deadline && daysUntil(f.deadline) >= 0 && daysUntil(f.deadline) <= 21)
    .sort((a, b) => (a.deadline! < b.deadline! ? -1 : 1));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>أهلاً، {profile?.fullName}</h1>
          <p>الملفات المسندة إليك فقط، مع مواعيدها ومهامها.</p>
        </div>
        <Link to="/lawyer/files" className="btn btn-primary">
          <Icon name="folder" size={18} />
          كل ملفاتي
        </Link>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat-label">الملفات المفتوحة</span>
          <span className="stat-value">{open.length}</span>
          <span className="xsmall muted">من أصل {files.length} ملفاً مسنداً</span>
        </div>
        <div className="stat">
          <span className="stat-label">تحتاج إجراءً منك</span>
          <span className="stat-value">{action.length}</span>
          <span className="xsmall muted">ملفات جديدة أو بمواعيد قريبة</span>
        </div>
        <div className="stat">
          <span className="stat-label">بانتظار مستندات من الطبيب</span>
          <span className="stat-value">{waitingDoctor.length}</span>
          <span className="xsmall muted">طلبات استكمال قائمة</span>
        </div>
        <div className="stat">
          <span className="stat-label">ساعات العمل هذا الشهر</span>
          <span className="stat-value" style={{ fontSize: 26 }}>
            {formatMinutes(monthMinutes)}
          </span>
          <Link to="/lawyer/time" className="xsmall">
            سجل العمل
          </Link>
        </div>
      </div>

      <div className="cols">
        <div className="col-main">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">ملفات تحتاج إجراءً</h2>
              <Link to="/lawyer/files" className="link-arrow small">
                كل الملفات <Icon name="arrowLeft" size={16} />
              </Link>
            </div>
            {action.length === 0 ? (
              <Empty icon="check">لا توجد ملفات بانتظارك الآن.</Empty>
            ) : (
              <ul className="list-plain" style={{ gap: 8 }}>
                {action.slice(0, 8).map((r) => (
                  <li key={r.id}>
                    <Link to={`/lawyer/files/${r.id}`} className="list-item" style={{ textDecoration: 'none', color: 'inherit' }}>
                      <span className="icon-circle" style={{ width: 40, height: 40 }}>
                        <Icon name={r.type === 'defense' ? 'shield' : r.type === 'consultation' ? 'chat' : r.type === 'urgent' ? 'alert' : 'fileText'} size={18} />
                      </span>
                      <div className="grow">
                        <p className="li-title">{r.subject}</p>
                        <p className="li-sub">
                          <span className="latin">{r.ref}</span> · {REQUEST_TYPE[r.type].short} · {r.doctorName} · آخر تحديث {relativeTime(r.updatedAt)}
                        </p>
                      </div>
                      <div className="stack" style={{ gap: 6, alignItems: 'flex-end' }}>
                        <RequestStatusBadge status={r.status} />
                        {r.priority !== 'standard' && <PriorityBadge priority={r.priority} />}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">المواعيد النهائية القريبة</h2>
            </div>
            {deadlines.length === 0 ? (
              <p className="muted small">لا توجد مواعيد نهائية خلال الأسابيع الثلاثة القادمة.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>الملف</th>
                      <th>الموعد النهائي</th>
                      <th>المتبقي</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deadlines.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <Link to={`/lawyer/files/${r.id}`} className="latin bold">
                            {r.ref}
                          </Link>{' '}
                          <span className="small">{r.subject}</span>
                        </td>
                        <td className="nowrap">{formatDate(r.deadline)}</td>
                        <td>
                          <Badge tone={daysUntil(r.deadline!) <= 3 ? 'red' : 'amber'}>{daysAr(daysUntil(r.deadline!))}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="col-side">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">المواعيد القادمة</h2>
              <Link to="/lawyer/calendar" className="link-arrow small">
                التقويم <Icon name="arrowLeft" size={16} />
              </Link>
            </div>
            {next.length === 0 ? (
              <p className="muted small">لا توجد مواعيد خلال 30 يوماً.</p>
            ) : (
              <ul className="list-plain" style={{ gap: 8 }}>
                {next.slice(0, 5).map((ev) => (
                  <li key={ev.id} className="list-item">
                    <div className="date-chip">
                      <span>{weekday(ev.at)}</span>
                      <strong>{new Date(ev.at).getDate()}</strong>
                    </div>
                    <div className="grow">
                      <Link to={`/lawyer/files/${ev.requestId}`} className="li-title">
                        {ev.title}
                      </Link>
                      <p className="li-sub">
                        {formatDateTime(ev.at)} · <span className="latin">{ev.requestRef}</span>
                      </p>
                    </div>
                    <Badge tone={EVENT_KIND[ev.kind].tone}>{EVENT_KIND[ev.kind].label}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">آخر الإشعارات</h2>
              <Link to="/lawyer/notifications" className="link-arrow small">
                الكل <Icon name="arrowLeft" size={16} />
              </Link>
            </div>
            {notifications.length === 0 ? (
              <p className="muted small">لا توجد إشعارات.</p>
            ) : (
              <ul className="list-plain" style={{ gap: 6 }}>
                {notifications.map((n) => (
                  <li key={n.id} className={`list-item ${n.read ? '' : 'unread'}`}>
                    <div className="grow">
                      {n.link ? (
                        <Link to={n.link} className="li-title">
                          {n.title}
                        </Link>
                      ) : (
                        <p className="li-title">{n.title}</p>
                      )}
                      <p className="li-sub">{relativeTime(n.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card stack" style={{ gap: 8 }}>
            <h2 className="card-title">ضوابط الوصول</h2>
            <p className="small text-2" style={{ lineHeight: 1.8 }}>
              تظهر لك الملفات المسندة إليك فقط، وتُسجَّل كل الإجراءات وعمليات فتح المستندات في سجل تدقيق غير قابل للتعديل. الأولوية:{' '}
              {Object.values(PRIORITY)
                .map((p) => p.label)
                .join(' / ')}{' '}
              يحدّدها فريق الإدارة.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
