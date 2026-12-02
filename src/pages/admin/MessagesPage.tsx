import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Badge, Empty, LoadError, PageLoading, useToast } from '../../components/ui';
import { closeMessage, listMessages, replyToMessage } from '../../lib/api/content';
import { formatDateTime } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { ContactMessage, MessageStatus } from '../../lib/types';
import { tr } from '../../lib/i18n';

const STATUS: Record<MessageStatus, [string, 'amber' | 'green' | 'gray']> = {
  new: [tr('جديدة'), 'amber'],
  replied: [tr('تم الرد'), 'green'],
  closed: [tr('مغلقة'), 'gray'],
};

function MessageCard({ m, onDone }: { m: ContactMessage; onDone: () => void }) {
  const toast = useToast();
  const action = useAction();
  const [reply, setReply] = useState(m.reply);
  const send = async () => {
    if (!reply.trim()) return action.setError(tr('اكتب الرد.'));
    const ok = await action.run(async () => {
      await replyToMessage(m, reply);
      return true;
    });
    if (ok) {
      toast(m.uid ? tr('تم حفظ الرد وإشعار العضو.') : tr('تم حفظ الرد. أرسله للزائر عبر البريد أو الهاتف.'));
      onDone();
    }
  };
  const close = async () => {
    const ok = await action.run(async () => {
      await closeMessage(m);
      return true;
    });
    if (ok) onDone();
  };
  return (
    <article className="card stack" style={{ gap: 10 }}>
      <div className="row row-between">
        <div>
          <p className="bold">{m.subject ? tr(m.subject) : tr('(بدون موضوع)')}</p>
          <p className="xsmall muted">
            {m.kind === 'support' ? tr('دعم عضو') : tr('نموذج تواصل')} · {formatDateTime(m.createdAt)}
          </p>
        </div>
        <Badge tone={STATUS[m.status][1]}>{STATUS[m.status][0]}</Badge>
      </div>
      <p className="small">
        {m.uid ? <Link to={`/admin/members/${m.uid}`}>{m.name}</Link> : m.name} ·{' '}
        <a href={`mailto:${m.email}`} className="ltr">
          {m.email}
        </a>
        {m.phone && (
          <>
            {' · '}
            <a href={`tel:${m.phone}`} className="ltr">
              {m.phone}
            </a>
          </>
        )}
      </p>
      <p dir="auto" className="pre-line text-2" style={{ lineHeight: 1.8 }}>
        {m.message}
      </p>
      {action.error && <Alert kind="danger">{action.error}</Alert>}
      {m.status !== 'closed' && (
        <>
          <label htmlFor={`rep-${m.id}`} className="field-label">
            {tr('الرد')}</label>
          <textarea id={`rep-${m.id}`} className="textarea" style={{ minHeight: 80 }} value={reply} onChange={(e) => setReply(e.target.value)} />
          <div className="row">
            <button type="button" className="btn btn-primary btn-sm" disabled={action.busy} onClick={send}>
              {m.status === 'replied' ? tr('تحديث الرد') : tr('حفظ الرد')}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={action.busy} onClick={close}>
              {tr('إغلاق المحادثة')}</button>
          </div>
        </>
      )}
      {m.status === 'closed' && m.reply && <p className="small text-2">{tr('الرد: {0}', { 0: m.reply })}</p>}
    </article>
  );
}

export function MessagesPage() {
  const { data, loading, error, reload } = useLoad(listMessages, []);
  const [status, setStatus] = useState<MessageStatus | 'all'>('new');

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;
  const rows = data.filter((m) => status === 'all' || m.status === status);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('الرسائل والدعم')}</h1>
          <p>{tr('رسائل نموذج "تواصل معنا" وطلبات الدعم الفني والإداري من الأعضاء.')}</p>
        </div>
      </div>
      <div className="pills" role="group" aria-label={tr('الحالة')}>
        {(['new', 'replied', 'closed', 'all'] as const).map((s) => (
          <button key={s} type="button" className="pill" aria-pressed={status === s} onClick={() => setStatus(s)}>
            {s === 'all' ? tr('الكل') : STATUS[s][0]} ({s === 'all' ? data.length : data.filter((m) => m.status === s).length})
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <section className="card">
          <Empty icon="inbox">{tr('لا توجد رسائل.')}</Empty>
        </section>
      ) : (
        <div className="cards-2">
          {rows.map((m) => (
            <MessageCard key={m.id} m={m} onDone={reload} />
          ))}
        </div>
      )}
    </>
  );
}
