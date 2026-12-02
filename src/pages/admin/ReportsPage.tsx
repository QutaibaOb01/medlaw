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

const MONTHS_AR = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
const MONTHS_SHORT = ['ك2', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'ت1', 'ت2', 'ك1'];
const monthLabel = (key: string) => `${MONTHS_AR[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}`;

/** Single-series horizontal bars: one hue (magnitude), value labelled in text ink, anchored at the baseline. */
function BarList({ rows, format = String, label }: { rows: Array<[string, number]>; format?: (n: number) => string; label: string }) {
  const max = Math.max(1, ...rows.map(([, v]) => v));
  if (!rows.length) return <p className="muted small">لا توجد بيانات بعد.</p>;
  return (
    <ul className="bar-list" aria-label={label}>
      {rows.map(([k, v]) => (
        <li key={k} title={`${k}: ${format(v)}`}>
          <span className="bar-label">{k}</span>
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
        <span className="xsmall muted">آخر 12 شهراً — دينار أردني</span>
        <button type="button" className="btn btn-ghost btn-sm" aria-pressed={table} onClick={() => setTable((t) => !t)}>
          {table ? 'عرض الرسم' : 'عرض كجدول'}
        </button>
      </div>
      {table ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>الشهر</th>
                <th>الإيراد</th>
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
        <div className="columns-chart" role="img" aria-label={`الإيرادات الشهرية: ${data.map(([k, v]) => `${monthLabel(k)} ${v}`).join('، ')}`}>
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
      ['الأعضاء المسجّلون', users.length],
      ...(Object.keys(ACCOUNT_STATUS) as AccountStatus[]).map((s) => [`أعضاء — ${ACCOUNT_STATUS[s].label}`, users.filter((u) => u.status === s).length] as [string, number]),
      ['العضويات النشطة', active.length],
      ['العضويات المنتهية أو الموقوفة', ended.length],
      ...countBy(active, (m) => m.packageCode).map(([k, v]) => [`نشطة — ${k}`, v] as [string, number]),
      ...byMonth.map(([k, v]) => [`إيراد ${k}`, v] as [string, number]),
      ...years.map((y) => [`إيراد سنة ${y}`, sumJod(revenue.filter((p) => new Date(revenueDate(p)).getFullYear() === y))] as [string, number]),
      ...(Object.keys(REQUEST_TYPE) as RequestType[]).map((t) => [`عدد ${REQUEST_TYPE[t].label}`, requests.filter((r) => r.type === t).length] as [string, number]),
      ['متوسط زمن الاستجابة (ساعة)', Math.round(averageResponse(requests) ?? 0)],
      ...lawyerRows.map((l) => [`أداء ${l.name}: ملفات مسندة / مغلقة / ساعات عمل`, `${l.assigned} / ${l.closed} / ${Math.round(l.minutes / 60)}`] as [string, string]),
    ] as Array<[string, string | number]>, [
      { label: 'المؤشر', value: (r) => r[0] },
      { label: 'القيمة', value: (r) => r[1] },
    ]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>التقارير</h1>
          <p>الأعضاء والاشتراكات والإيرادات والطلبات وأداء المحامين. الإيرادات هنا رسوم عضوية فقط، منفصلة عن أتعاب المحاماة.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={exportAll}>
          <Icon name="download" size={18} />
          تصدير التقرير CSV
        </button>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat-label">عدد الأعضاء</span>
          <span className="stat-value">{users.length}</span>
          <span className="xsmall muted">
            {users.filter((u) => u.status === 'active').length} مفعّل · {users.filter((u) => u.status === 'pending').length} قيد المراجعة
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">الاشتراكات النشطة / المنتهية</span>
          <span className="stat-value">
            {active.length} <span className="muted" style={{ fontSize: 20 }}>/ {ended.length}</span>
          </span>
          <span className="xsmall muted">المنتهية تشمل الموقوفة</span>
        </div>
        <div className="stat">
          <span className="stat-label">إيرادات {year}</span>
          <span className="stat-value" style={{ fontSize: 28 }}>
            {formatJod(sumJod(revenue.filter((p) => new Date(revenueDate(p)).getFullYear() === year)))}
          </span>
          <span className="xsmall muted">هذا الشهر: {formatJod(byMonth[byMonth.length - 1][1])}</span>
        </div>
        <div className="stat">
          <span className="stat-label">متوسط زمن الاستجابة</span>
          <span className="stat-value" style={{ fontSize: 28 }}>
            {averageResponse(requests) === null ? '—' : formatHours(averageResponse(requests)!)}
          </span>
          <span className="xsmall muted">من التقديم حتى الرد</span>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">الإيرادات الشهرية</h2>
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
            الأعضاء بحسب الباقة (العضويات النشطة)
          </h2>
          <BarList label="الأعضاء بحسب الباقة" rows={countBy(active, (m) => m.packageCode)} />
        </section>
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            الطلبات بحسب النوع
          </h2>
          <BarList label="الطلبات بحسب النوع" rows={(Object.keys(REQUEST_TYPE) as RequestType[]).map((t) => [REQUEST_TYPE[t].label, requests.filter((r) => r.type === t).length])} />
          <p className="xsmall muted" style={{ marginTop: 10 }}>
            الاستشارات: {consultations.length} (منها {consultations.filter((c) => c.additional).length} خدمة إضافية) · ملفات الدفاع: {defense.length} (مفتوحة{' '}
            {defense.filter((d) => d.status !== 'closed').length})
          </p>
        </section>
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            أنواع القضايا الأكثر شيوعاً
          </h2>
          <BarList label="أنواع القضايا" rows={countBy(defense, (r) => r.incidentType)} />
        </section>
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            مجالات الاستشارات الأكثر طلباً
          </h2>
          <BarList label="مجالات الاستشارات" rows={countBy(consultations, (r) => r.legalArea)} />
        </section>
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            متوسط زمن الاستجابة بحسب النوع
          </h2>
          <BarList
            label="متوسط زمن الاستجابة"
            format={(h) => formatHours(h)}
            rows={(Object.keys(REQUEST_TYPE) as RequestType[])
              .map((t) => [REQUEST_TYPE[t].label, averageResponse(requests.filter((r) => r.type === t))] as [string, number | null])
              .filter((r): r is [string, number] => r[1] !== null)}
          />
        </section>
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            حالة الأعضاء
          </h2>
          <BarList label="حالة الأعضاء" rows={(Object.keys(ACCOUNT_STATUS) as AccountStatus[]).map((s) => [ACCOUNT_STATUS[s].label, users.filter((u) => u.status === s).length])} />
        </section>
      </div>

      <section className="card">
        <h2 className="card-title" style={{ marginBottom: 12 }}>
          أداء المحامين
        </h2>
        <div className="table-wrap">
          <table className="table" style={{ minWidth: 640 }}>
            <thead>
              <tr>
                <th>المحامي</th>
                <th>ملفات مسندة</th>
                <th>مفتوحة</th>
                <th>مغلقة</th>
                <th>متوسط زمن الرد</th>
                <th>وقت العمل المسجّل</th>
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
