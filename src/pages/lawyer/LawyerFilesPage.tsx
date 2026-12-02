import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Empty, LoadError, PageLoading, PriorityBadge, RequestStatusBadge } from '../../components/ui';
import { listLawyerRequests } from '../../lib/api/requests';
import { useAuth } from '../../lib/auth';
import { REQUEST_TYPE } from '../../lib/constants';
import { daysUntil, formatDate, relativeTime } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import type { LegalRequest, RequestType } from '../../lib/types';
import { tr } from '../../lib/i18n';

type Scope = 'open' | 'awaiting_info' | 'closed' | 'all';

const SCOPES: Array<[Scope, string, (r: LegalRequest) => boolean]> = [
  ['open', tr('المفتوحة'), (r) => r.status !== 'closed'],
  ['awaiting_info', tr('بانتظار مستندات'), (r) => r.status === 'awaiting_info'],
  ['closed', tr('المغلقة'), (r) => r.status === 'closed'],
  ['all', tr('الكل'), () => true],
];

export function LawyerFilesPage() {
  const { profile } = useAuth();
  const [scope, setScope] = useState<Scope>('open');
  const [type, setType] = useState<RequestType | ''>('');
  const [q, setQ] = useState('');
  const { data, loading, error, reload } = useLoad(() => listLawyerRequests(profile!.uid), [profile?.uid]);

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  const term = q.trim().toLowerCase();
  const test = SCOPES.find(([s]) => s === scope)![2];
  const rows = data.filter(
    (r) =>
      test(r) &&
      (!type || r.type === type) &&
      (!term || [r.ref, r.subject, r.doctorName].some((v) => v?.toLowerCase().includes(term))),
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('الملفات المسندة إليّ')}</h1>
          <p>{tr('لا تظهر هنا إلا الملفات التي أسندتها الإدارة إليك بعد فحص تعارض المصالح.')}</p>
        </div>
      </div>
      <div className="toolbar">
        <div className="pills" role="group" aria-label={tr('تصفية حسب الحالة')}>
          {SCOPES.map(([s, label, fn]) => (
            <button key={s} type="button" className="pill" aria-pressed={scope === s} onClick={() => setScope(s)}>
              {label} ({data.filter(fn).length})
            </button>
          ))}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <label htmlFor="ltype" className="sr-only">
            {tr('نوع الطلب')}</label>
          <select id="ltype" className="select" style={{ width: 'auto' }} value={type} onChange={(e) => setType(e.target.value as RequestType | '')}>
            <option value="">{tr('كل الأنواع')}</option>
            {(Object.keys(REQUEST_TYPE) as RequestType[]).map((t) => (
              <option key={t} value={t}>
                {REQUEST_TYPE[t].label}
              </option>
            ))}
          </select>
          <label htmlFor="lsearch" className="sr-only">
            {tr('بحث')}</label>
          <input id="lsearch" className="input" placeholder={tr('بحث برقم الملف أو الاسم…')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <section className="card">
        {rows.length === 0 ? (
          <Empty>{tr('لا توجد ملفات مطابقة.')}</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 860 }}>
              <thead>
                <tr>
                  <th>{tr('رقم الملف')}</th>
                  <th>{tr('الموضوع')}</th>
                  <th>{tr('العضو')}</th>
                  <th>{tr('النوع')}</th>
                  <th>{tr('الحالة')}</th>
                  <th>{tr('الأولوية')}</th>
                  <th>{tr('الموعد النهائي')}</th>
                  <th>{tr('آخر تحديث')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link to={`/lawyer/files/${r.id}`} className="latin bold">
                        {r.ref}
                      </Link>
                    </td>
                    <td>{r.subject}</td>
                    <td className="nowrap">{r.doctorName}</td>
                    <td className="nowrap">{REQUEST_TYPE[r.type].short}</td>
                    <td>
                      <RequestStatusBadge status={r.status} />
                    </td>
                    <td>
                      <PriorityBadge priority={r.priority} />
                    </td>
                    <td className="nowrap">
                      {r.deadline ? (
                        <Badge tone={r.status !== 'closed' && daysUntil(r.deadline) <= 3 ? 'red' : 'gray'}>{formatDate(r.deadline)}</Badge>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td className="nowrap muted">{relativeTime(r.updatedAt)}</td>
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
