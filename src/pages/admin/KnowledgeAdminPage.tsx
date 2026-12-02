import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Alert, Badge, Empty, Field, LoadError, PageLoading, useToast } from '../../components/ui';
import { listArticles, saveArticle } from '../../lib/api/content';
import { useAuth } from '../../lib/auth';
import { ARTICLE_CATEGORIES, DEFAULT_ARTICLE_AUTHOR } from '../../lib/constants';
import { formatDate, todayIso } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { Article, ArticleAudience } from '../../lib/types';
import { tr } from '../../lib/i18n';
import { articleTexts } from '../../lib/localize';

const EMPTY: Article = {
  id: '',
  title: '',
  category: ARTICLE_CATEGORIES[0],
  summary: '',
  body: '',
  source: '',
  lastReviewedAt: '',
  attachmentUrl: '',
  attachmentName: '',
  audience: 'public',
  published: false,
  authorName: '',
  createdAt: 0,
  updatedAt: 0,
};

function ArticleEditor({ initial, onSaved, onCancel }: { initial: Article; onSaved: () => void; onCancel: () => void }) {
  const toast = useToast();
  const { profile } = useAuth();
  const action = useAction();
  const [a, setA] = useState<Article>({ ...initial, authorName: initial.authorName || DEFAULT_ARTICLE_AUTHOR, lastReviewedAt: initial.lastReviewedAt || todayIso() });
  const set = <K extends keyof Article>(k: K, v: Article[K]) => setA((cur) => ({ ...cur, [k]: v }));
  const enText = a.en ?? { title: '', summary: '', body: '', source: '' };
  const setEnText = (k: keyof NonNullable<Article['en']>, v: string) => setA((cur) => ({ ...cur, en: { ...(cur.en ?? { title: '', summary: '', body: '', source: '' }), [k]: v } }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!a.title.trim() || !a.body.trim()) return action.setError(tr('أدخل العنوان والمحتوى.'));
    if (a.published && (!a.source.trim() || !a.lastReviewedAt)) {
      return action.setError(tr('لا يُنشر محتوى قانوني دون ذكر مصدره وتاريخ آخر مراجعة (§13).'));
    }
    if (a.attachmentUrl && !/^https:\/\//.test(a.attachmentUrl.trim())) return action.setError(tr('رابط الملف المرفق يجب أن يبدأ بـ https://'));
    const ok = await action.run(() => saveArticle({ ...a, authorName: a.authorName || profile?.fullName || '' }));
    if (ok) {
      toast(a.published ? tr('تم حفظ المقال ونشره.') : tr('تم حفظ المسودة.'));
      onSaved();
    }
  };

  return (
    <form className="card stack" style={{ gap: 16 }} onSubmit={submit}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <h2 className="card-title">{initial.id ? tr('تعديل المقال') : tr('مقال / دليل جديد')}</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
          {tr('إغلاق')}</button>
      </div>
      {action.error && <Alert kind="danger">{action.error}</Alert>}
      <div className="form-grid">
        <Field label={tr('العنوان')} htmlFor="atitle" required className="span-all">
          <input id="atitle" className="input" value={a.title} onChange={(e) => set('title', e.target.value)} />
        </Field>
        <Field label={tr('التصنيف')} htmlFor="acat">
          <input id="acat" className="input" list="article-cats" value={a.category} onChange={(e) => set('category', e.target.value)} />
          <datalist id="article-cats">
            {ARTICLE_CATEGORIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label={tr('الجمهور')} htmlFor="aaud">
          <select id="aaud" className="select" value={a.audience} onChange={(e) => set('audience', e.target.value as ArticleAudience)}>
            <option value="public">{tr('عام — يظهر لكل الزوار')}</option>
            <option value="members">{tr('للأعضاء فقط')}</option>
          </select>
        </Field>
        <Field label={tr('ملخص قصير')} htmlFor="asum" className="span-all">
          <input id="asum" className="input" value={a.summary} onChange={(e) => set('summary', e.target.value)} />
        </Field>
        <Field label={tr('المحتوى')} htmlFor="abody" required className="span-all" hint={tr('فقرات منفصلة بسطر فارغ.')}>
          <textarea id="abody" className="textarea" style={{ minHeight: 260 }} value={a.body} onChange={(e) => set('body', e.target.value)} />
        </Field>
        <Field label={tr('المصدر القانوني')} htmlFor="asrc" required className="span-all" hint={tr('اسم التشريع أو التعليمات ورقم المادة، أو رابط المصدر الرسمي.')}>
          <input id="asrc" className="input" value={a.source} onChange={(e) => set('source', e.target.value)} />
        </Field>
        <Field label={tr('تاريخ آخر مراجعة')} htmlFor="arev" required>
          <input id="arev" type="date" className="input" value={a.lastReviewedAt} onChange={(e) => set('lastReviewedAt', e.target.value)} />
        </Field>
        <Field label={tr('الكاتب / المراجع')} htmlFor="aauth">
          <input id="aauth" className="input" value={a.authorName} onChange={(e) => set('authorName', e.target.value)} />
        </Field>
        <Field label={tr('رابط نموذج أو قائمة تحقق للتحميل (اختياري)')} htmlFor="aurl">
          <input id="aurl" className="input ltr" placeholder="https://…" value={a.attachmentUrl} onChange={(e) => set('attachmentUrl', e.target.value)} />
        </Field>
        <Field label={tr('اسم الملف المرفق')} htmlFor="aname">
          <input id="aname" className="input" value={a.attachmentName} onChange={(e) => set('attachmentName', e.target.value)} />
        </Field>
      </div>
      <fieldset className="stack" style={{ gap: 12, border: '1px dashed var(--line)', borderRadius: 12, padding: 16, margin: 0 }}>
        <legend className="field-label" style={{ paddingInline: 6 }}>
          {tr('النسخة الإنجليزية (اختيارية)')}
        </legend>
        <Field label="Title" htmlFor="atitleEn">
          <input id="atitleEn" className="input" dir="ltr" value={enText.title} onChange={(e) => setEnText('title', e.target.value)} />
        </Field>
        <Field label="Summary" htmlFor="asumEn">
          <input id="asumEn" className="input" dir="ltr" value={enText.summary} onChange={(e) => setEnText('summary', e.target.value)} />
        </Field>
        <Field label="Body" htmlFor="abodyEn" hint="Paragraphs separated by a blank line.">
          <textarea id="abodyEn" className="textarea" dir="ltr" style={{ minHeight: 200 }} value={enText.body} onChange={(e) => setEnText('body', e.target.value)} />
        </Field>
        <Field label="Legal source" htmlFor="asrcEn">
          <input id="asrcEn" className="input" dir="ltr" value={enText.source} onChange={(e) => setEnText('source', e.target.value)} />
        </Field>
        <Field label="Author / reviewer" htmlFor="aauthEn" hint="Leave empty to use the Arabic name.">
          <input id="aauthEn" className="input" dir="ltr" value={enText.author ?? ''} onChange={(e) => setEnText('author', e.target.value)} />
        </Field>
        <p className="hint">{tr('بدون نسخة إنجليزية يظهر المقال بالعربية في الواجهة الإنجليزية مع تنبيه بذلك.')}</p>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={a.published} onChange={(e) => set('published', e.target.checked)} />
        {tr('منشور')}</label>
      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={action.busy}>
          {tr('حفظ')}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          {tr('إلغاء')}</button>
      </div>
    </form>
  );
}

export function KnowledgeAdminPage() {
  const { data, loading, error, reload } = useLoad(() => listArticles({ scope: 'all' }), []);
  const [editing, setEditing] = useState<Article | null>(null);
  const [cat, setCat] = useState('');

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;
  const cats = Array.from(new Set(data.map((a) => a.category)));
  const rows = data.filter((a) => !cat || a.category === cat);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('مركز المعرفة')}</h1>
          <p>{tr('إضافة المقالات والأدلة والنماذج وتصنيفها. كل محتوى قانوني منشور مرتبط بمصدره وتاريخ آخر مراجعة.')}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({ ...EMPTY })}>
          <Icon name="plus" size={18} />
          {tr('مقال جديد')}</button>
      </div>

      {editing && (
        <ArticleEditor
          key={editing.id || 'new'}
          initial={editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      <div className="pills" role="group" aria-label={tr('التصنيف')}>
        <button type="button" className="pill" aria-pressed={!cat} onClick={() => setCat('')}>
          {tr('الكل ({0})', { 0: data.length })}</button>
        {cats.map((c) => (
          <button key={c} type="button" className="pill" aria-pressed={cat === c} onClick={() => setCat(c)}>
            {tr(c)} ({data.filter((a) => a.category === c).length})
          </button>
        ))}
      </div>

      <section className="card">
        {rows.length === 0 ? (
          <Empty icon="book">{tr('لا توجد مقالات.')}</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 760 }}>
              <thead>
                <tr>
                  <th>{tr('العنوان')}</th>
                  <th>{tr('التصنيف')}</th>
                  <th>{tr('الجمهور')}</th>
                  <th>{tr('آخر مراجعة')}</th>
                  <th>{tr('الحالة')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td>
                      {a.published ? (
                        <Link to={`/knowledge/${a.id}`} className="bold">
                          {articleTexts(a).title}
                        </Link>
                      ) : (
                        <span className="bold">{articleTexts(a).title}</span>
                      )}
                      {a.attachmentUrl && <div className="xsmall muted">{tr('مرفق: {0}', { 0: a.attachmentName || tr('ملف') })}</div>}
                    </td>
                    <td className="small">{tr(a.category)}</td>
                    <td>{a.audience === 'public' ? tr('عام') : tr('للأعضاء')}</td>
                    <td className="nowrap">{formatDate(a.lastReviewedAt)}</td>
                    <td>{a.published ? <Badge tone="green">{tr('منشور')}</Badge> : <Badge tone="gray">{tr('مسودة')}</Badge>}</td>
                    <td>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(a)}>
                        <Icon name="edit" size={16} />
                        {tr('تعديل')}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
