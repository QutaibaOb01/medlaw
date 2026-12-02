import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { LoadError, PageLoading } from '../../components/ui';
import { isMembershipActive, listMemberships, listPayments } from '../../lib/api/billing';
import { listUsers } from '../../lib/api/core';
import { formatMinutes, listTimeEntries, totalMinutes } from '../../lib/api/events';
import { listLawyers } from '../../lib/api/lawyers';
import { listRequests } from '../../lib/api/requests';
import { ACCOUNT_STATUS, REQUEST_TYPE } from '../../lib/constants';
import { downloadCsv, isoDate } from '../../lib/csv';
import { formatJod } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { averageResponse, countBy, formatHours, lastMonths, monthKey, revenueDate, revenuePayments, sumJod } from '../../lib/reports';
import type { AccountStatus, RequestType } from '../../lib/types';
import { tr } from '../../lib/i18n';

const MONTHS_AR = [tr('كانون الثاني'), tr('شباط'), tr('آذار'), tr('نيسان'), tr('أيار'), tr('حزيران'), tr('تموز'), tr('آب'), tr('أيلول'), tr('تشرين الأول'), tr('تشرين الثاني'), tr('كانون الأول')];
const MONTHS_SHORT = [tr('ك2'), tr('شباط'), tr('آذار'), tr('نيسان'), tr('أيار'), tr('حزيران'), tr('تموز'), tr('آب'), tr('أيلول'), tr('ت1'), tr('ت2'), tr('ك1')];
const monthLabel = (key: string) => `${MONTHS_AR[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}`;

/** Single-series horizontal bars: one hue (magnitude), value labelled in text ink, anchored at the baseline. */
function BarList({ rows, format = String, label }: { rows: Array<[string, number]>; format?: (n: number) => string; label: string }) {
  const max = Math.max(1, ...rows.map(([, v]) => v));
  if (!rows.length) return <p className="muted small">{tr('لا توجد بيانات بعد.')}</p>;
  return (
    <ul className="bar-list" aria-label={label}>
      {rows.map(([k, v]) => (
        <li key={k} title={`${tr(k)}: ${format(v)}`}>
          <span className="bar-label">{tr(k)}</span>
          <span className="bar-track" aria-hidden="true">
            <span className="bar-fill" style={{ width: v > 0 ? `${Math.max(2, (v / max) * 100)}%` : 0 }} />
          </span>
          <span className="bar-value">{format(v)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Monthly revenue columns (one series) with a value tooltip per column and a table view below. */
function RevenueColumns({ data }: { data: Array<[string, number]> }) {
  const [table, setTable] = useState(false);
  const max = Math.max(1, ...data.map(([, v]) => v));
  return (
    <>
      <div className="row row-between" style={{ marginBottom: 8 }}>
        <span className="xsmall muted">{tr('آخر 12 شهراً — دينار أردني')}</span>
        <button type="button" className="btn btn-ghost btn-sm" aria-pressed={table} onClick={() => setTable((t) => !t)}>
          {table ? tr('عرض الرسم') : tr('عرض كجدول')}
        </button>
      </div>
      {table ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{tr('الشهر')}</th>
                <th>{tr('الإيراد')}</th>
              </tr>
            </thead>
            <tbody>
              {data.map(([k, v]) => (
                <tr key={k}>
                  <td>{monthLabel(k)}</td>
                  <td>{formatJod(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="columns-chart" role="img" aria-label={tr('الإيرادات الشهرية: {0}', { 0: data.map(([k, v]) => `${monthLabel(k)} ${v}`).join(tr('، ')) })}>
          {data.map(([k, v]) => (
            <div key={k} className="col" title={`${monthLabel(k)}: ${formatJod(v)}`} tabIndex={0}>
              <span className="col-value">{v ? Math.round(v) : ''}</span>
              <span className="col-bar" style={{ height: `${v ? Math.max(3, (v / max) * 100) : 0}%` }} />
              <span className="col-label">{MONTHS_SHORT[Number(k.slice(5)) - 1]}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function ReportsPage() {
  const { data, loading, error, reload } = useLoad(async () => {
    const [users, memberships, payments, requests, lawyers, time] = await Promise.all([
      listUsers({ role: 'doctor' }),
      listMemberships(),
      listPayments(),
      listRequests(),
      listLawyers(),
      listTimeEntries(),
    ]);
    return { users, memberships, payments, requests, lawyers, time };
  }, []);

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  const { users, memberships, payments, requests, lawyers, time } = data;
  const active = memberships.filter(isMembershipActive);
  const ended = memberships.filter((m) => !isMembershipActive(m));
  const revenue = revenuePayments(payments);
  const months = lastMonths(12);
  const byMonth = months.map((k) => [k, sumJod(revenue.filter((p) => monthKey(revenueDate(p)) === k))] as [string, number]);
  const year = new Date().getFullYear();
  const years = Array.from(new Set(revenue.map((p) => new Date(revenueDate(p)).getFullYear()))).sort();
  const consultations = requests.filter((r) => r.type === 'consultation');
  const defense = requests.filter((r) => r.type === 'defense');

  const lawyerRows = lawyers.map((l) => {
    const files = requests.filter((r) => r.lawyerId === l.id);
    const avg = averageResponse(files);
    return {
      name: l.fullName,
      assigned: files.length,
      open: files.filter((f) => f.status !== 'closed').length,
      closed: files.filter((f) => f.status === 'closed').length,
      avg,
      minutes: totalMinutes(time.filter((t) => l.linkedUid && t.lawyerUid === l.linkedUid)),
    };
  });

  const exportAll = () =>
    downloadCsv(`medlaw-report-${isoDate(Date.now())}`, [
      [tr('الأعضاء المسجّلون'), users.length],
      ...(Object.keys(ACCOUNT_STATUS) as AccountStatus[]).map((s) => [tr('أعضاء — {0}', { 0: ACCOUNT_STATUS[s].label }), users.filter((u) => u.status === s).length] as [string, number]),
      [tr('العضويات النشطة'), active.length],
      [tr('العضويات المنتهية أو الموقوفة'), ended.length],
      ...countBy(active, (m) => m.packageCode).map(([k, v]) => [tr('نشطة — {0}', { 0: k }), v] as [string, number]),
      ...byMonth.map(([k, v]) => [tr('إيراد {0}', { 0: k }), v] as [string, number]),
      ...years.map((y) => [tr('إيراد سنة {0}', { 0: y }), sumJod(revenue.filter((p) => new Date(revenueDate(p)).getFullYear() === y))] as [string, number]),
      ...(Object.keys(REQUEST_TYPE) as RequestType[]).map((t) => [tr('عدد {0}', { 0: REQUEST_TYPE[t].label }), requests.filter((r) => r.type === t).length] as [string, number]),
      [tr('متوسط زمن الاستجابة (ساعة)'), Math.round(averageResponse(requests) ?? 0)],
      ...lawyerRows.map((l) => [tr('أداء {0}: ملفات مسندة / مغلقة / ساعات عمل', { 0: l.name }), `${l.assigned} / ${l.closed} / ${Math.round(l.minutes / 60)}`] as [string, string]),
    ] as Array<[string, string | number]>, [
      { label: tr('المؤشر'), value: (r) => r[0] },
      { label: tr('القيمة'), value: (r) => r[1] },
    ]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('التقارير')}</h1>
          <p>{tr('الأعضاء والاشتراكات والإيرادات والطلبات وأداء المحامين. الإيرادات هنا رسوم عضوية فقط، منفصلة عن أتعاب المحاماة.')}</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={exportAll}>
          <Icon name="download" size={18} />
          {tr('تصدير التقرير CSV')}</button>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat-label">{tr('عدد الأعضاء')}</span>
          <span className="stat-value">{users.length}</span>
          <span className="xsmall muted">
            {tr('{0} مفعّل · {1} قيد المراجعة', { 0: users.filter((u) => u.status === 'active').length, 1: users.filter((u) => u.status === 'pending').length })}</span>
        </div>
        <div className="stat">
          <span className="stat-label">{tr('الاشتراكات النشطة / المنتهية')}</span>
          <span className="stat-value">
            {active.length} <span className="muted" style={{ fontSize: 20 }}>/ {ended.length}</span>
          </span>
          <span className="xsmall muted">{tr('المنتهية تشمل الموقوفة')}</span>
        </div>
        <div className="stat">
          <span className="stat-label">{tr('إيرادات {0}', { 0: year })}</span>
          <span className="stat-value" style={{ fontSize: 28 }}>
            {formatJod(sumJod(revenue.filter((p) => new Date(revenueDate(p)).getFullYear() === year)))}
          </span>
          <span className="xsmall muted">{tr('هذا الشهر: {0}', { 0: formatJod(byMonth[byMonth.length - 1][1]) })}</span>
        </div>
        <div className="stat">
          <span className="stat-label">{tr('متوسط زمن الاستجابة')}</span>
          <span className="stat-value" style={{ fontSize: 28 }}>
            {averageResponse(requests) === null ? '—' : formatHours(averageResponse(requests)!)}
          </span>
          <span className="xsmall muted">{tr('من التقديم حتى الرد')}</span>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{tr('الإيرادات الشهرية')}</h2>
          <span className="small">
            {years.map((y) => (
              <span key={y} style={{ marginInlineStart: 12 }}>
                {y}: <strong>{formatJod(sumJod(revenue.filter((p) => new Date(revenueDate(p)).getFullYear() === y)))}</strong>
              </span>
            ))}
          </span>
        </div>
        <RevenueColumns data={byMonth} />
      </section>

      <div className="cards-2">
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            {tr('الأعضاء بحسب الباقة (العضويات النشطة)')}</h2>
          <BarList label={tr('الأعضاء بحسب الباقة')} rows={countBy(active, (m) => m.packageCode)} />
        </section>
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            {tr('الطلبات بحسب النوع')}</h2>
          <BarList label={tr('الطلبات بحسب النوع')} rows={(Object.keys(REQUEST_TYPE) as RequestType[]).map((t) => [REQUEST_TYPE[t].label, requests.filter((r) => r.type === t).length])} />
          <p className="xsmall muted" style={{ marginTop: 10 }}>
            {tr('الاستشارات: {0} (منها {1} خدمة إضافية) · ملفات الدفاع: {2} (مفتوحة {3})', { 0: consultations.length, 1: consultations.filter((c) => c.additional).length, 2: defense.length, 3: defense.filter((d) => d.status !== 'closed').length })}</p>
        </section>
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            {tr('أنواع القضايا الأكثر شيوعاً')}</h2>
          <BarList label={tr('أنواع القضايا')} rows={countBy(defense, (r) => r.incidentType)} />
        </section>
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            {tr('مجالات الاستشارات الأكثر طلباً')}</h2>
          <BarList label={tr('مجالات الاستشارات')} rows={countBy(consultations, (r) => r.legalArea)} />
        </section>
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            {tr('متوسط زمن الاستجابة بحسب النوع')}</h2>
          <BarList
            label={tr('متوسط زمن الاستجابة')}
            format={(h) => formatHours(h)}
            rows={(Object.keys(REQUEST_TYPE) as RequestType[])
              .map((t) => [REQUEST_TYPE[t].label, averageResponse(requests.filter((r) => r.type === t))] as [string, number | null])
              .filter((r): r is [string, number] => r[1] !== null)}
          />
        </section>
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            {tr('حالة الأعضاء')}</h2>
          <BarList label={tr('حالة الأعضاء')} rows={(Object.keys(ACCOUNT_STATUS) as AccountStatus[]).map((s) => [ACCOUNT_STATUS[s].label, users.filter((u) => u.status === s).length])} />
        </section>
      </div>

      <section className="card">
        <h2 className="card-title" style={{ marginBottom: 12 }}>
          {tr('أداء المحامين')}</h2>
        <div className="table-wrap">
          <table className="table" style={{ minWidth: 640 }}>
            <thead>
              <tr>
                <th>{tr('المحامي')}</th>
                <th>{tr('ملفات مسندة')}</th>
                <th>{tr('مفتوحة')}</th>
                <th>{tr('مغلقة')}</th>
                <th>{tr('متوسط زمن الرد')}</th>
                <th>{tr('وقت العمل المسجّل')}</th>
              </tr>
            </thead>
            <tbody>
              {lawyerRows.map((l) => (
                <tr key={l.name}>
                  <td className="bold">{l.name}</td>
                  <td>{l.assigned}</td>
                  <td>{l.open}</td>
                  <td>{l.closed}</td>
                  <td>{l.avg === null ? '—' : formatHours(l.avg)}</td>
                  <td>{formatMinutes(l.minutes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
