import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Badge, Empty, LoadError, PageLoading, RequestStatusBadge } from '../../components/ui';
import { listMyMessages } from '../../lib/api/content';
import { listMyEvents } from '../../lib/api/events';
import { listMyRequests } from '../../lib/api/requests';
import { useAuth } from '../../lib/auth';
import { EVENT_KIND, REQUEST_TYPE } from '../../lib/constants';
import { formatDate, formatDateTime } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import type { LegalRequest } from '../../lib/types';

type Filter = 'all' | 'cases' | 'consultation' | 'document_review' | 'closed';

const FILTERS: Array<[Filter, string, (r: LegalRequest) => boolean]> = [
  ['all', 'الكل', () => true],
  ['cases', 'القضايا المفتوحة', (r) => (r.type === 'defense' || r.type === 'urgent') && r.status !== 'closed'],
  ['consultation', 'الاستشارات', (r) => r.type === 'consultation'],
  ['document_review', 'المستندات المراجَعة', (r) => r.type === 'document_review'],
  ['closed', 'المغلقة', (r) => r.status === 'closed'],
];

/** The unified legal file (§14-أ): requests, consultations, reviewed documents, cases, communication and appointments. */
export function MyRequestsPage() {
  const { profile } = useAuth();
  const uid = profile!.uid;
  const [filter, setFilter] = useState<Filter>('all');
  const { data, loading, error, reload } = useLoad(async () => {
    const [requests, events, messages] = await Promise.all([listMyRequests(uid), listMyEvents('doctor', uid), listMyMessages(uid)]);
    return { requests, events, messages };
  }, [uid]);

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;
  const { requests, events, messages } = data;
  const test = FILTERS.find(([f]) => f === filter)![2];
  const rows = requests.filter(test);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>ملفي القانوني</h1>
          <p>طلباتك واستشاراتك ومستنداتك وقضاياك وسجل التواصل والمواعيد — في ملف واحد سري لا يطّلع عليه إلا أنت والمخوّلون.</p>
        </div>
        <Link to="/doctor/requests/new/consultation" className="btn btn-primary">
          <Icon name="plus" size={18} />
          استشارة جديدة
        </Link>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat-label">القضايا المفتوحة</span>
          <span className="stat-value">{requests.filter(FILTERS[1][2]).length}</span>
        </div>
        <div className="stat">
          <span className="stat-label">الاستشارات</span>
          <span className="stat-value">{requests.filter((r) => r.type === 'consultation').length}</span>
        </div>
        <div className="stat">
          <span className="stat-label">المستندات المراجَعة</span>
          <span className="stat-value">{requests.filter((r) => r.type === 'document_review').length}</span>
        </div>
        <div className="stat">
          <span className="stat-label">المواعيد القادمة</span>
          <span className="stat-value">{events.filter((e) => !e.cancelled && e.at > Date.now()).length}</span>
        </div>
      </div>

      <div className="pills" role="group" aria-label="تصفية">
        {FILTERS.map(([f, label, fn]) => (
          <button key={f} type="button" className="pill" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {label} ({requests.filter(fn).length})
          </button>
        ))}
      </div>
      <section className="card">
        {rows.length === 0 ? (
          <Empty>لا توجد طلبات هنا بعد.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th>رقم الملف</th>
                  <th>النوع</th>
                  <th>العنوان</th>
                  <th>الحالة</th>
                  <th>المحامي</th>
                  <th>تاريخ التقديم</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link to={`/doctor/requests/${r.id}`} className="latin bold">
                        {r.ref}
                      </Link>
                    </td>
                    <td className="nowrap">{REQUEST_TYPE[r.type].short}</td>
                    <td>{r.subject}</td>
                    <td>
                      <RequestStatusBadge status={r.status} />
                    </td>
                    <td className={r.lawyerName ? '' : 'muted'}>{r.lawyerName ?? '—'}</td>
                    <td className="nowrap muted">{formatDate(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="cards-2">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">سجل الإجراءات والمواعيد</h2>
            <Link to="/doctor/calendar" className="link-arrow small">
              التقويم <Icon name="arrowLeft" size={16} />
            </Link>
          </div>
          {events.length === 0 ? (
            <p className="muted small">لا توجد مواعيد مسجّلة.</p>
          ) : (
            <ul className="list-plain" style={{ gap: 8 }}>
              {[...events]
                .reverse()
                .slice(0, 6)
                .map((ev) => (
                  <li key={ev.id} className="list-item" style={{ opacity: ev.cancelled ? 0.55 : 1 }}>
                    <div className="grow">
                      <Link to={`/doctor/requests/${ev.requestId}`} className="li-title">
                        {ev.title}
                      </Link>
                      <p className="li-sub">
                        {formatDateTime(ev.at)} · <span className="latin">{ev.requestRef}</span>
                      </p>
                    </div>
                    <Badge tone={ev.cancelled ? 'gray' : EVENT_KIND[ev.kind].tone}>{ev.cancelled ? 'ملغى' : EVENT_KIND[ev.kind].label}</Badge>
                  </li>
                ))}
            </ul>
          )}
        </section>
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">سجل التواصل مع الدعم</h2>
            <Link to="/doctor/support" className="link-arrow small">
              الدعم <Icon name="arrowLeft" size={16} />
            </Link>
          </div>
          {messages.length === 0 ? (
            <p className="muted small">لا توجد رسائل. مراسلات المحامي تظهر داخل كل ملف.</p>
          ) : (
            <ul className="list-plain" style={{ gap: 8 }}>
              {messages.slice(0, 6).map((m) => (
                <li key={m.id} className="list-item">
                  <div className="grow">
                    <p className="li-title">{m.subject}</p>
                    <p className="li-sub">{formatDateTime(m.createdAt)}</p>
                  </div>
                  <Badge tone={m.status === 'replied' ? 'green' : m.status === 'new' ? 'amber' : 'gray'}>
                    {m.status === 'replied' ? 'تم الرد' : m.status === 'new' ? 'بانتظار الرد' : 'مغلقة'}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
