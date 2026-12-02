import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Badge, Empty, LoadError, PageLoading, PriorityBadge, RequestStatusBadge } from '../../components/ui';
import { listLawyers } from '../../lib/api/lawyers';
import { listRequests } from '../../lib/api/requests';
import { PRIORITY, REQUEST_STATUS, REQUEST_TYPE } from '../../lib/constants';
import { downloadCsv, isoDate } from '../../lib/csv';
import { daysUntil, formatDate } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { formatHours as hours, responseHours } from '../../lib/reports';
import type { LegalRequest, Priority, RequestStatus, RequestType } from '../../lib/types';

type Scope = 'attention' | 'open' | 'closed' | 'all';

export function AdminRequestsPage() {
  const [params, setParams] = useSearchParams();
  const scope = (params.get('scope') ?? 'open') as Scope;
  const [type, setType] = useState<RequestType | ''>((params.get('type') as RequestType) ?? '');
  const [status, setStatus] = useState<RequestStatus | ''>('');
  const [lawyer, setLawyer] = useState(params.get('lawyer') ?? '');
  const [priority, setPriority] = useState<Priority | ''>('');
  const [q, setQ] = useState('');

  const { data, loading, error, reload } = useLoad(async () => {
    const [requests, lawyers] = await Promise.all([listRequests(), listLawyers()]);
    return { requests, lawyers };
  }, []);

  const scopes = useMemo(
    (): Array<[Scope, string, (r: LegalRequest) => boolean]> => [
      ['attention', 'تحتاج إجراءً', (r) => ['received', 'conflict_review'].includes(r.status) || (r.status !== 'closed' && !r.lawyerId && r.status !== 'awaiting_info')],
      ['open', 'المفتوحة', (r) => r.status !== 'closed'],
      ['closed', 'المغلقة', (r) => r.status === 'closed'],
      ['all', 'الكل', () => true],
    ],
    [],
  );

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  const term = q.trim().toLowerCase();
  const scopeFn = scopes.find(([s]) => s === scope)?.[2] ?? (() => true);
  const rows = data.requests.filter(
    (r) =>
      scopeFn(r) &&
      (!type || r.type === type) &&
      (!status || r.status === status) &&
      (!priority || r.priority === priority) &&
      (!lawyer || (lawyer === 'none' ? !r.lawyerId : r.lawyerId === lawyer)) &&
      (!term || [r.ref, r.subject, r.doctorName, r.lawyerName ?? ''].some((v) => v.toLowerCase().includes(term))),
  );

  const exportCsv = () =>
    downloadCsv(`medlaw-files-${isoDate(Date.now())}`, rows, [
      { label: 'رقم الملف', value: (r) => r.ref },
      { label: 'النوع', value: (r) => REQUEST_TYPE[r.type].label },
      { label: 'خدمة إضافية', value: (r) => (r.additional ? 'نعم' : 'لا') },
      { label: 'الموضوع', value: (r) => r.subject },
      { label: 'العضو', value: (r) => r.doctorName },
      { label: 'المحامي', value: (r) => r.lawyerName ?? '' },
      { label: 'الحالة', value: (r) => REQUEST_STATUS[r.status].label },
      { label: 'الأولوية', value: (r) => PRIORITY[r.priority].label },
      { label: 'المجال / نوع الواقعة', value: (r) => r.legalArea ?? r.incidentType ?? r.documentType ?? '' },
      { label: 'تاريخ التقديم', value: (r) => isoDate(r.createdAt) },
      { label: 'بدء المعالجة', value: (r) => isoDate(r.startedAt) },
      { label: 'تاريخ الرد', value: (r) => isoDate(r.respondedAt) },
      { label: 'مدة الاستشارة (دقيقة)', value: (r) => r.durationMinutes ?? '' },
      { label: 'زمن الاستجابة (ساعة)', value: (r) => (responseHours(r) === null ? '' : Math.round(responseHours(r)!)) },
      { label: 'الموعد النهائي', value: (r) => r.deadline ?? '' },
      { label: 'تاريخ الإغلاق', value: (r) => isoDate(r.closedAt) },
      { label: 'سبب الإغلاق', value: (r) => r.closeReason ?? '' },
    ]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>الطلبات والملفات القانونية</h1>
          <p>الاستشارات ومراجعات المستندات وملفات الدفاع والبلاغات العاجلة — مع تعيين المحامي ومراقبة زمن الاستجابة.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={exportCsv} disabled={!rows.length}>
          <Icon name="download" size={18} />
          تقرير CSV
        </button>
      </div>

      <div className="pills" role="group" aria-label="نطاق العرض">
        {scopes.map(([s, label, fn]) => (
          <button key={s} type="button" className="pill" aria-pressed={scope === s} onClick={() => setParams({ scope: s })}>
            {label} ({data.requests.filter(fn).length})
          </button>
        ))}
      </div>

      <div className="toolbar">
        <div className="row" style={{ gap: 8 }}>
          <select className="select" style={{ width: 'auto' }} aria-label="النوع" value={type} onChange={(e) => setType(e.target.value as RequestType | '')}>
            <option value="">كل الأنواع</option>
            {(Object.keys(REQUEST_TYPE) as RequestType[]).map((t) => (
              <option key={t} value={t}>
                {REQUEST_TYPE[t].label}
              </option>
            ))}
          </select>
          <select className="select" style={{ width: 'auto' }} aria-label="الحالة" value={status} onChange={(e) => setStatus(e.target.value as RequestStatus | '')}>
            <option value="">كل الحالات</option>
            {(Object.keys(REQUEST_STATUS) as RequestStatus[]).map((s) => (
              <option key={s} value={s}>
                {REQUEST_STATUS[s].label}
              </option>
            ))}
          </select>
          <select className="select" style={{ width: 'auto' }} aria-label="المحامي" value={lawyer} onChange={(e) => setLawyer(e.target.value)}>
            <option value="">كل المحامين</option>
            <option value="none">بدون محامٍ</option>
            {data.lawyers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.fullName}
              </option>
            ))}
          </select>
          <select className="select" style={{ width: 'auto' }} aria-label="الأولوية" value={priority} onChange={(e) => setPriority(e.target.value as Priority | '')}>
            <option value="">كل الأولويات</option>
            {(Object.keys(PRIORITY) as Priority[]).map((p) => (
              <option key={p} value={p}>
                {PRIORITY[p].label}
              </option>
            ))}
          </select>
        </div>
        <label htmlFor="rsearch" className="sr-only">
          بحث
        </label>
        <input id="rsearch" className="input" placeholder="بحث برقم الملف أو الاسم…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <section className="card">
        {rows.length === 0 ? (
          <Empty>لا توجد ملفات مطابقة.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 980 }}>
              <thead>
                <tr>
                  <th>رقم الملف</th>
                  <th>النوع</th>
                  <th>الموضوع</th>
                  <th>العضو</th>
                  <th>المحامي</th>
                  <th>الحالة</th>
                  <th>الأولوية</th>
                  <th>زمن الاستجابة</th>
                  <th>التقديم</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const h = responseHours(r);
                  const waited = (Date.now() - r.createdAt) / 3600000;
                  return (
                    <tr key={r.id}>
                      <td>
                        <Link to={`/admin/requests/${r.id}`} className="latin bold">
                          {r.ref}
                        </Link>
                        {r.additional && (
                          <div>
                            <Badge tone="navy">إضافية</Badge>
                          </div>
                        )}
                      </td>
                      <td className="nowrap">{REQUEST_TYPE[r.type].short}</td>
                      <td>
                        {r.subject}
                        {r.deadline && r.status !== 'closed' && daysUntil(r.deadline) <= 7 && (
                          <div className="xsmall" style={{ color: 'var(--danger)' }}>
                            موعد نهائي {formatDate(r.deadline)}
                          </div>
                        )}
                      </td>
                      <td className="nowrap">{r.doctorName}</td>
                      <td className={r.lawyerName ? 'nowrap' : 'muted'}>{r.lawyerName ?? '—'}</td>
                      <td>
                        <RequestStatusBadge status={r.status} />
                      </td>
                      <td>
                        <PriorityBadge priority={r.priority} />
                      </td>
                      <td className="nowrap">
                        {h !== null ? (
                          hours(h)
                        ) : r.status === 'closed' ? (
                          '—'
                        ) : (
                          <span style={{ color: waited > 48 ? 'var(--danger)' : 'var(--muted)' }}>ينتظر منذ {hours(waited)}</span>
                        )}
                      </td>
                      <td className="nowrap muted">{formatDate(r.createdAt, { year: false })}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
