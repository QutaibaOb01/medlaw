import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { PageHero } from '../../components/site/Sections';
import { Alert, Badge, Empty, PageLoading } from '../../components/ui';
import { getArticle, listArticles } from '../../lib/api/content';
import { useAuth } from '../../lib/auth';
import { formatDate } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';

/** Legal Knowledge Center (§13). Member-only guides appear for signed-in active members. */
export function KnowledgeListPage() {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const scope = profile?.status === 'active' ? 'members' : 'public';
  const { data, loading, error } = useLoad(() => listArticles({ scope }), [scope]);
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');

  const items = data ?? [];
  const cats = Array.from(new Set(items.map((a) => a.category)));
  const term = q.trim().toLowerCase();
  const rows = items.filter((a) => (!cat || a.category === cat) && (!term || [a.title, a.summary, a.body].some((v) => v.toLowerCase().includes(term))));

  return (
    <>
      <PageHero
        eyebrow="مركز المعرفة القانونية"
        title="اعرف حقوقك قبل أن تحتاجها"
        lead="أدلة ومقالات قانونية للأطباء، ونماذج وقوائم تحقق قابلة للتحميل — كل معلومة مرتبطة بمصدرها وتاريخ آخر مراجعة."
      />
      <section className="section">
        <div className="container stack" style={{ gap: 20 }}>
          <div className="toolbar">
            <div className="pills" role="group" aria-label="التصنيف">
              <button type="button" className="pill" aria-pressed={!cat} onClick={() => setCat('')}>
                الكل ({items.length})
              </button>
              {cats.map((c) => (
                <button key={c} type="button" className="pill" aria-pressed={cat === c} onClick={() => setCat(c)}>
                  {c}
                </button>
              ))}
            </div>
            <label htmlFor="ksearch" className="sr-only">
              بحث في المقالات
            </label>
            <input id="ksearch" className="input" placeholder="ابحث في الأدلة والمقالات…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {loading && !data ? (
            <PageLoading />
          ) : error ? (
            <Alert kind="danger">{error}</Alert>
          ) : rows.length === 0 ? (
            <Empty icon="book">لا توجد مقالات مطابقة بعد.</Empty>
          ) : (
            <div className="cards-3">
              {rows.map((a) => (
                <Link key={a.id} to={`/knowledge/${a.id}`} className="article-card" style={{ color: 'inherit', textDecoration: 'none' }}>
                  <div className="row" style={{ gap: 6 }}>
                    <Badge tone="blue">{a.category}</Badge>
                    {a.audience === 'members' && <Badge tone="teal">للأعضاء</Badge>}
                    {a.attachmentUrl && <Badge tone="gray">نموذج للتحميل</Badge>}
                  </div>
                  <h2 style={{ fontSize: 19, lineHeight: 1.55 }}>{a.title}</h2>
                  <p className="text-2 small" style={{ lineHeight: 1.8 }}>
                    {a.summary}
                  </p>
                  <div className="article-meta">
                    <span className="xsmall muted">آخر مراجعة {formatDate(a.lastReviewedAt)}</span>
                    <Icon name="arrowLeft" size={18} className="muted" />
                  </div>
                </Link>
              ))}
            </div>
          )}
          {!profile && (
            <Alert kind="info" title="أدلة ونماذج إضافية للأعضاء">
              بعض الأدلة المتخصصة والنماذج متاحة لأعضاء MedLaw فقط. <Link to="/register">أنشئ حسابك</Link> أو <Link to="/login">سجّل الدخول</Link>.
            </Alert>
          )}
          <p className="muted small">{settings.legal.educationalDisclaimer}</p>
        </div>
      </section>
    </>
  );
}

export function ArticlePage() {
  const { id } = useParams();
  const { profile } = useAuth();
  const { settings } = useSettings();
  const { data, loading, error } = useLoad(() => getArticle(id!), [id]);

  if (loading && !data) return <PageLoading />;
  if (error || !data || !data.published || (data.audience === 'members' && profile?.status !== 'active')) {
    return (
      <section className="section">
        <div className="container">
          <Alert kind="warning" title="المقال غير متاح">
            ربما تم نقله، أو أنه متاح للأعضاء فقط. <Link to="/knowledge">العودة إلى مركز المعرفة</Link>
          </Alert>
        </div>
      </section>
    );
  }

  return (
    <article className="section">
      <div className="container article-page">
        <Link to="/knowledge" className="back-link">
          <Icon name="arrowRight" size={16} />
          مركز المعرفة
        </Link>
        <div className="row" style={{ gap: 6 }}>
          <Badge tone="blue">{data.category}</Badge>
          {data.audience === 'members' && <Badge tone="teal">للأعضاء</Badge>}
        </div>
        <h1 className="section-title" style={{ marginTop: 12 }}>
          {data.title}
        </h1>
        {data.summary && <p className="section-lead">{data.summary}</p>}
        <p className="xsmall muted" style={{ marginTop: 8 }}>
          {data.authorName} · آخر مراجعة {formatDate(data.lastReviewedAt)}
        </p>
        <Alert kind="info">{settings.legal.educationalDisclaimer}</Alert>
        <div className="prose">
          {data.body.split(/\n{2,}/).map((para, i) => (
            <p key={i} className="pre-line">
              {para}
            </p>
          ))}
        </div>
        {data.attachmentUrl && (
          <a href={data.attachmentUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline" style={{ alignSelf: 'flex-start' }}>
            <Icon name="download" size={18} />
            تحميل {data.attachmentName || 'النموذج'}
          </a>
        )}
        <div className="source-box">
          <p className="xsmall bold">المصدر</p>
          <p className="small">{data.source || '—'}</p>
        </div>
      </div>
    </article>
  );
}
