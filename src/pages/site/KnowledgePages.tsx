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
import { tr } from '../../lib/i18n';
import { articleTexts } from '../../lib/localize';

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
  const rows = items.filter((a) => (!cat || a.category === cat) && (!term || [a.title, a.summary, a.body, a.en?.title ?? '', a.en?.summary ?? '', a.en?.body ?? ''].some((v) => v.toLowerCase().includes(term))));

  return (
    <>
      <PageHero
        eyebrow={tr('مركز المعرفة القانونية')}
        title={tr('اعرف حقوقك قبل أن تحتاجها')}
        lead={tr('أدلة ومقالات قانونية للأطباء، ونماذج وقوائم تحقق قابلة للتحميل — كل معلومة مرتبطة بمصدرها وتاريخ آخر مراجعة.')}
      />
      <section className="section">
        <div className="container stack" style={{ gap: 20 }}>
          <div className="toolbar">
            <div className="pills" role="group" aria-label={tr('التصنيف')}>
              <button type="button" className="pill" aria-pressed={!cat} onClick={() => setCat('')}>
                {tr('الكل ({0})', { 0: items.length })}</button>
              {cats.map((c) => (
                <button key={c} type="button" className="pill" aria-pressed={cat === c} onClick={() => setCat(c)}>
                  {tr(c)}
                </button>
              ))}
            </div>
            <label htmlFor="ksearch" className="sr-only">
              {tr('بحث في المقالات')}</label>
            <input id="ksearch" className="input" placeholder={tr('ابحث في الأدلة والمقالات…')} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {loading && !data ? (
            <PageLoading />
          ) : error ? (
            <Alert kind="danger">{error}</Alert>
          ) : rows.length === 0 ? (
            <Empty icon="book">{tr('لا توجد مقالات مطابقة بعد.')}</Empty>
          ) : (
            <div className="cards-3">
              {rows.map((a) => (
                <Link key={a.id} to={`/knowledge/${a.id}`} className="article-card" style={{ color: 'inherit', textDecoration: 'none' }}>
                  <div className="row" style={{ gap: 6 }}>
                    <Badge tone="blue">{tr(a.category)}</Badge>
                    {a.audience === 'members' && <Badge tone="teal">{tr('للأعضاء')}</Badge>}
                    {a.attachmentUrl && <Badge tone="gray">{tr('نموذج للتحميل')}</Badge>}
                  </div>
                  <h2 style={{ fontSize: 19, lineHeight: 1.55 }}>{articleTexts(a).title}</h2>
                  <p className="text-2 small" style={{ lineHeight: 1.8 }}>
                    {articleTexts(a).summary}
                  </p>
                  <div className="article-meta">
                    <span className="xsmall muted">{tr('آخر مراجعة {0}', { 0: formatDate(a.lastReviewedAt) })}</span>
                    <Icon name="arrowLeft" size={18} className="muted" />
                  </div>
                </Link>
              ))}
            </div>
          )}
          {!profile && (
            <Alert kind="info" title={tr('أدلة ونماذج إضافية للأعضاء')}>
              {tr('بعض الأدلة المتخصصة والنماذج متاحة لأعضاء MedLaw فقط. ')}<Link to="/register">{tr('أنشئ حسابك')}</Link> {tr(' أو ')}<Link to="/login">{tr('سجّل الدخول')}</Link>.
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
          <Alert kind="warning" title={tr('المقال غير متاح')}>
            {tr('ربما تم نقله، أو أنه متاح للأعضاء فقط. ')}<Link to="/knowledge">{tr('العودة إلى مركز المعرفة')}</Link>
          </Alert>
        </div>
      </section>
    );
  }

  const txt = articleTexts(data);

  return (
    <article className="section">
      <div className="container article-page">
        <Link to="/knowledge" className="back-link">
          <Icon name="arrowRight" size={16} />
          {tr('مركز المعرفة')}</Link>
        <div className="row" style={{ gap: 6 }}>
          <Badge tone="blue">{tr(data.category)}</Badge>
          {data.audience === 'members' && <Badge tone="teal">{tr('للأعضاء')}</Badge>}
        </div>
        <h1 className="section-title" style={{ marginTop: 12 }}>
          {txt.title}
        </h1>
        {txt.summary && <p className="section-lead">{txt.summary}</p>}
        <p className="xsmall muted" style={{ marginTop: 8 }}>
          {tr('{0} · آخر مراجعة {1}', { 0: txt.author, 1: formatDate(data.lastReviewedAt) })}
        </p>
        <Alert kind="info">{settings.legal.educationalDisclaimer}</Alert>
        {!txt.translated && <p className="xsmall muted">{tr('هذا المحتوى متاح حالياً باللغة العربية فقط.')}</p>}
        <div className="prose" dir={txt.translated ? undefined : 'rtl'}>
          {txt.body.split(/\n{2,}/).map((para, i) => (
            <p key={i} dir="auto" className="pre-line">
              {para}
            </p>
          ))}
        </div>
        {data.attachmentUrl && (
          <a href={data.attachmentUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline" style={{ alignSelf: 'flex-start' }}>
            <Icon name="download" size={18} />
            {tr('تحميل {0}', { 0: data.attachmentName || tr('النموذج') })}
          </a>
        )}
        <div className="source-box">
          <p className="xsmall bold">{tr('المصدر')}</p>
          <p className="small">{txt.source || '—'}</p>
        </div>
      </div>
    </article>
  );
}
