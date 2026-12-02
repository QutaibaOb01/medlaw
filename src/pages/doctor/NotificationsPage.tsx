import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Empty, LoadError, PageLoading } from '../../components/ui';
import { listMyNotifications, markNotificationsRead } from '../../lib/api/core';
import { useAuth } from '../../lib/auth';
import { formatDateTime } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import { tr } from '../../lib/i18n';
import { renderStored } from '../../lib/stored';

export function NotificationsPage() {
  const { profile } = useAuth();
  const { data, loading, error, reload } = useLoad(() => listMyNotifications(profile!.uid, 100), [profile?.uid]);
  const { busy, run } = useAction();

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;
  const unread = data.filter((n) => !n.read);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('الإشعارات')}</h1>
          <p>{tr('تنبيهات ملفاتك وعضويتك ومواعيدك.')}</p>
        </div>
        {unread.length > 0 && (
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy}
            onClick={async () => {
              await run(() => markNotificationsRead(unread.map((n) => n.id)));
              reload();
            }}
          >
            {tr('تعليم الكل كمقروء')}</button>
        )}
      </div>
      <section className="card">
        {data.length === 0 ? (
          <Empty icon="bell">{tr('لا توجد إشعارات.')}</Empty>
        ) : (
          <ul className="list-plain">
            {data.map((n) => (
              <li key={n.id} className={`list-item ${n.read ? '' : 'unread'}`}>
                <span className="icon-circle" style={{ width: 40, height: 40 }}>
                  <Icon name="bell" size={18} />
                </span>
                <div className="grow">
                  <p className="li-title">{renderStored(n.tpl?.t, n.title)}</p>
                  <p className="li-sub">{renderStored(n.tpl?.b, n.body)}</p>
                  <p className="li-sub">{formatDateTime(n.createdAt)}</p>
                </div>
                {n.link && (
                  <Link to={n.link} className="btn btn-ghost btn-sm" onClick={() => !n.read && markNotificationsRead([n.id])}>
                    {tr('عرض')}</Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
