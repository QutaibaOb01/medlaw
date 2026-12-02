import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Empty, LoadError, PageLoading } from '../../components/ui';
import { listMyEvents } from '../../lib/api/events';
import { useAuth } from '../../lib/auth';
import { EVENT_KIND } from '../../lib/constants';
import { formatDate, formatTime, weekday } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import type { CaseEvent } from '../../lib/types';
import { tr } from '../../lib/i18n';

type Viewer = 'doctor' | 'lawyer' | 'admin';

const FILE_LINK: Record<Viewer, (id: string) => string> = {
  doctor: (id) => `/doctor/requests/${id}`,
  lawyer: (id) => `/lawyer/files/${id}`,
  admin: (id) => `/admin/requests/${id}`,
};

const dayKey = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Appointments, hearings and deadlines across all of the viewer's files (§8-8, §9, §10). */
export function CalendarPage({ viewer }: { viewer: Viewer }) {
  const { profile } = useAuth();
  const [when, setWhen] = useState<'upcoming' | 'past'>('upcoming');
  const { data, loading, error, reload } = useLoad(() => listMyEvents(viewer, profile!.uid), [viewer, profile?.uid]);

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  const now = Date.now() - 3600000;
  const rows = when === 'upcoming' ? data.filter((e) => e.at >= now) : data.filter((e) => e.at < now).reverse();
  const groups = rows.reduce<Array<[string, CaseEvent[]]>>((acc, ev) => {
    const k = dayKey(ev.at);
    const last = acc[acc.length - 1];
    if (last && last[0] === k) last[1].push(ev);
    else acc.push([k, [ev]]);
    return acc;
  }, []);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('المواعيد والجلسات')}</h1>
          <p>
            {viewer === 'admin'
              ? tr('مراقبة كل المواعيد والجلسات المسجّلة على الملفات.')
              : viewer === 'lawyer'
                ? tr('مواعيد وجلسات الملفات المسندة إليك. تُضاف المواعيد من صفحة كل ملف.')
                : tr('مواعيد وجلسات ملفاتك كما يسجّلها المحامي أو الإدارة، مع تذكير قبل كل موعد.')}
          </p>
        </div>
      </div>
      <div className="pills" role="group" aria-label={tr('الفترة')}>
        <button type="button" className="pill" aria-pressed={when === 'upcoming'} onClick={() => setWhen('upcoming')}>
          {tr('القادمة ({0})', { 0: data.filter((e) => e.at >= now).length })}</button>
        <button type="button" className="pill" aria-pressed={when === 'past'} onClick={() => setWhen('past')}>
          {tr('السابقة ({0})', { 0: data.filter((e) => e.at < now).length })}</button>
      </div>
      {groups.length === 0 ? (
        <section className="card">
          <Empty icon="calendar">{tr('لا توجد مواعيد {0}.', { 0: when === 'upcoming' ? tr('قادمة') : tr('سابقة') })}</Empty>
        </section>
      ) : (
        <div className="stack" style={{ gap: 14 }}>
          {groups.map(([k, evs]) => (
            <section key={k} className="card">
              <h2 className="card-title" style={{ marginBottom: 10 }}>
                {weekday(evs[0].at)} {formatDate(evs[0].at)}
              </h2>
              <ul className="list-plain" style={{ gap: 8 }}>
                {evs.map((ev) => (
                  <li key={ev.id} className="list-item" style={{ opacity: ev.cancelled ? 0.55 : 1 }}>
                    <div className="date-chip">
                      <span>{tr('الساعة')}</span>
                      <strong className="latin" style={{ fontSize: 15 }}>
                        {formatTime(ev.at)}
                      </strong>
                    </div>
                    <div className="grow">
                      <Link to={FILE_LINK[viewer](ev.requestId)} className="li-title" style={{ textDecoration: ev.cancelled ? 'line-through' : undefined }}>
                        {ev.title}
                      </Link>
                      <p className="li-sub">
                        <span className="latin">{ev.requestRef}</span>
                        {ev.location ? ` · ${ev.location}` : ''}
                        {viewer !== 'doctor' ? tr(' · أضافه {0}', { 0: ev.createdByName }) : ''}
                      </p>
                      {ev.notes && <p dir="auto" className="li-sub">{ev.notes}</p>}
                    </div>
                    <Badge tone={ev.cancelled ? 'gray' : EVENT_KIND[ev.kind].tone}>{ev.cancelled ? tr('ملغى') : EVENT_KIND[ev.kind].label}</Badge>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
