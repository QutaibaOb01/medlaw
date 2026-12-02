import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Empty, LoadError, PageLoading } from '../../components/ui';
import { formatMinutes, listTimeEntries, totalMinutes } from '../../lib/api/events';
import { useAuth } from '../../lib/auth';
import { downloadCsv } from '../../lib/csv';
import { formatDate } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { tr } from '../../lib/i18n';

const monthKey = (date: string) => date.slice(0, 7);

export function LawyerTimePage() {
  const { profile } = useAuth();
  const { data, loading, error, reload } = useLoad(() => listTimeEntries({ lawyerUid: profile!.uid }), [profile?.uid]);
  const [month, setMonth] = useState('');

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  const months = Array.from(new Set(data.map((t) => monthKey(t.date)))).sort().reverse();
  const rows = data.filter((t) => !month || monthKey(t.date) === month);
  const byFile = Object.values(
    rows.reduce<Record<string, { requestId: string; ref: string; minutes: number; count: number }>>((acc, t) => {
      const cur = acc[t.requestId] ?? { requestId: t.requestId, ref: t.requestRef, minutes: 0, count: 0 };
      cur.minutes += t.minutes;
      cur.count += 1;
      acc[t.requestId] = cur;
      return acc;
    }, {}),
  ).sort((a, b) => b.minutes - a.minutes);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('سجل العمل والمهام')}</h1>
          <p>{tr('الوقت المسجّل على ملفاتك. يُسجَّل الوقت من صفحة كل ملف.')}</p>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          disabled={!rows.length}
          onClick={() =>
            downloadCsv(`medlaw-time-${month || 'all'}`, rows, [
              { label: tr('التاريخ'), value: (t) => t.date },
              { label: tr('رقم الملف'), value: (t) => t.requestRef },
              { label: tr('المهمة'), value: (t) => t.task },
              { label: tr('الدقائق'), value: (t) => t.minutes },
            ])
          }
        >
          <Icon name="download" size={18} />
          {tr('تصدير CSV')}</button>
      </div>

      <div className="toolbar">
        <div className="pills" role="group" aria-label={tr('الشهر')}>
          <button type="button" className="pill" aria-pressed={!month} onClick={() => setMonth('')}>
            {tr('كل الفترات')}</button>
          {months.map((m) => (
            <button key={m} type="button" className="pill latin" aria-pressed={month === m} onClick={() => setMonth(m)}>
              {m}
            </button>
          ))}
        </div>
        <strong>{tr('المجموع: {0}', { 0: formatMinutes(totalMinutes(rows)) })}</strong>
      </div>

      <div className="cols">
        <section className="card col-main">
          {rows.length === 0 ? (
            <Empty icon="timer">{tr('لا يوجد وقت مسجّل.')}</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table" style={{ minWidth: 560 }}>
                <thead>
                  <tr>
                    <th>{tr('التاريخ')}</th>
                    <th>{tr('الملف')}</th>
                    <th>{tr('المهمة المنجزة')}</th>
                    <th>{tr('مدة العمل')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((t) => (
                    <tr key={t.id}>
                      <td className="nowrap">{formatDate(t.date)}</td>
                      <td>
                        <Link to={`/lawyer/files/${t.requestId}`} className="latin">
                          {t.requestRef}
                        </Link>
                      </td>
                      <td>{t.task}</td>
                      <td className="nowrap">{formatMinutes(t.minutes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="card col-side">
          <h2 className="card-title" style={{ marginBottom: 10 }}>
            {tr('حسب الملف')}</h2>
          <ul className="list-plain">
            {byFile.map((f) => (
              <li key={f.requestId} className="list-item" style={{ justifyContent: 'space-between' }}>
                <Link to={`/lawyer/files/${f.requestId}`} className="latin small">
                  {f.ref}
                </Link>
                <span className="small">
                  {formatMinutes(f.minutes)} <span className="muted">({f.count})</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
