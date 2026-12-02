import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Badge, Empty, Field, LoadError, PageLoading, useToast } from '../../components/ui';
import { listMyMessages, submitMessage } from '../../lib/api/content';
import { useAuth } from '../../lib/auth';
import { formatDateTime } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import { tr } from '../../lib/i18n';
import { SUPPORT_TOPICS } from '../../lib/constants';

const TOPICS = SUPPORT_TOPICS;

/** Technical & administrative support (§8-12). Legal questions go through a consultation instead. */
export function SupportPage() {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const toast = useToast();
  const action = useAction();
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');
  const { data, loading, error, reload } = useLoad(() => listMyMessages(profile!.uid), [profile?.uid]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 10) return action.setError(tr('اكتب تفاصيل أكثر (10 أحرف على الأقل).'));
    const ok = await action.run(async () => {
      await submitMessage({
        kind: 'support',
        uid: profile!.uid,
        name: profile!.fullName,
        email: profile!.email,
        phone: profile!.phone,
        subject: topic,
        message,
      });
      return true;
    });
    if (ok) {
      setMessage('');
      toast(tr('تم إرسال رسالتك، وسيصلك إشعار عند الرد.'));
      reload();
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('الدعم والتواصل')}</h1>
          <p>{tr('للأسئلة الإدارية والتقنية والمالية. للأسئلة القانونية افتح استشارة حتى يتولاها محامٍ مختص.')}</p>
        </div>
        <Link to="/doctor/requests/new/consultation" className="btn btn-outline">
          {tr('استشارة قانونية')}</Link>
      </div>
      <div className="cols">
        <div className="col-main">
          <form className="card stack" style={{ gap: 14 }} onSubmit={submit}>
            <h2 className="card-title">{tr('رسالة جديدة')}</h2>
            {action.error && <Alert kind="danger">{action.error}</Alert>}
            <Field label={tr('الموضوع')} htmlFor="stopic">
              <select id="stopic" className="select" value={topic} onChange={(e) => setTopic(e.target.value)}>
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {tr(t)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={tr('رسالتك')} htmlFor="smsg" required>
              <textarea id="smsg" className="textarea" value={message} onChange={(e) => setMessage(e.target.value)} />
            </Field>
            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} disabled={action.busy}>
              {tr('إرسال')}</button>
          </form>

          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              {tr('رسائلي السابقة')}</h2>
            {loading && !data ? (
              <PageLoading />
            ) : error ? (
              <LoadError message={error} onRetry={reload} />
            ) : !data?.length ? (
              <Empty icon="inbox">{tr('لا توجد رسائل سابقة.')}</Empty>
            ) : (
              <ul className="list-plain" style={{ gap: 10 }}>
                {data.map((m) => (
                  <li key={m.id} className="update-item">
                    <div className="row row-between">
                      <span className="small bold">{tr(m.subject)}</span>
                      <span className="row" style={{ gap: 8 }}>
                        <span className="xsmall muted">{formatDateTime(m.createdAt)}</span>
                        <Badge tone={m.status === 'new' ? 'amber' : m.status === 'replied' ? 'green' : 'gray'}>
                          {m.status === 'new' ? tr('بانتظار الرد') : m.status === 'replied' ? tr('تم الرد') : tr('مغلقة')}
                        </Badge>
                      </span>
                    </div>
                    <p dir="auto" className="small pre-line" style={{ marginTop: 6 }}>
                      {m.message}
                    </p>
                    {m.reply && (
                      <div className="reply-box">
                        <p className="xsmall bold">{tr('رد فريق MedLaw {0}', { 0: m.repliedAt ? `· ${formatDateTime(m.repliedAt)}` : '' })}</p>
                        <p dir="auto" className="small pre-line">{m.reply}</p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <aside className="col-side">
          <section className="card stack" style={{ gap: 10 }}>
            <h2 className="card-title">{tr('قنوات التواصل')}</h2>
            {settings.contactPhone && (
              <a href={`tel:${settings.contactPhone.replace(/\s/g, '')}`} className="ltr align-page-start">
                {settings.contactPhone}
              </a>
            )}
            {settings.contactEmail && (
              <a href={`mailto:${settings.contactEmail}`} className="ltr align-page-start">
                {settings.contactEmail}
              </a>
            )}
            <p className="small text-2">{settings.address}</p>
          </section>
          <section className="card stack" style={{ gap: 8 }}>
            <h2 className="card-title">{tr('حالة طارئة؟')}</h2>
            <p className="small text-2" style={{ lineHeight: 1.8 }}>
              {settings.legal.urgentDisclaimer}
            </p>
            <Link to="/doctor/requests/new/urgent" className="btn btn-danger btn-sm" style={{ alignSelf: 'flex-start' }}>
              {tr('طلب مساعدة قانونية عاجلة')}</Link>
          </section>
        </aside>
      </div>
    </>
  );
}
