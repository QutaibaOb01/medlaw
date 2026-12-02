import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Alert, Badge, Empty, Field, LoadError, PageLoading, useToast } from '../../components/ui';
import { listArticles, saveArticle } from '../../lib/api/content';
import { useAuth } from '../../lib/auth';
import { ARTICLE_CATEGORIES } from '../../lib/constants';
import { formatDate, todayIso } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { Article, ArticleAudience } from '../../lib/types';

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
  const [a, setA] = useState<Article>({ ...initial, authorName: initial.authorName || 'الفريق القانوني', lastReviewedAt: initial.lastReviewedAt || todayIso() });
  const set = <K extends keyof Article>(k: K, v: Article[K]) => setA((cur) => ({ ...cur, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!a.title.trim() || !a.body.trim()) return action.setError('أدخل العنوان والمحتوى.');
    if (a.published && (!a.source.trim() || !a.lastReviewedAt)) {
      return action.setError('لا يُنشر محتوى قانوني دون ذكر مصدره وتاريخ آخر مراجعة (§13).');
    }
    if (a.attachmentUrl && !/^https:\/\//.test(a.attachmentUrl.trim())) return action.setError('رابط الملف المرفق يجب أن يبدأ بـ https://');
    const ok = await action.run(() => saveArticle({ ...a, authorName: a.authorName || profile?.fullName || '' }));
    if (ok) {
      toast(a.published ? 'تم حفظ المقال ونشره.' : 'تم حفظ المسودة.');
      onSaved();
    }
  };

  return (
    <form className="card stack" style={{ gap: 16 }} onSubmit={submit}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <h2 className="card-title">{initial.id ? 'تعديل مقال' : 'مقال / دليل جديد'}</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
          إغلاق
        </button>
      </div>
      {action.error && <Alert kind="danger">{action.error}</Alert>}
      <div className="form-grid">
        <Field label="العنوان" htmlFor="atitle" required className="span-all">
          <input id="atitle" className="input" value={a.title} onChange={(e) => set('title', e.target.value)} />
        </Field>
        <Field label="التصنيف" htmlFor="acat">
          <input id="acat" className="input" list="article-cats" value={a.category} onChange={(e) => set('category', e.target.value)} />
          <datalist id="article-cats">
            {ARTICLE_CATEGORIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="الجمهور" htmlFor="aaud">
          <select id="aaud" className="select" value={a.audience} onChange={(e) => set('audience', e.target.value as ArticleAudience)}>
            <option value="public">عام — يظهر لكل الزوار</option>
            <option value="members">للأعضاء فقط</option>
          </select>
        </Field>
        <Field label="ملخص قصير" htmlFor="asum" className="span-all">
          <input id="asum" className="input" value={a.summary} onChange={(e) => set('summary', e.target.value)} />
        </Field>
        <Field label="المحتوى" htmlFor="abody" required className="span-all" hint="فقرات منفصلة بسطر فارغ.">
          <textarea id="abody" className="textarea" style={{ minHeight: 260 }} value={a.body} onChange={(e) => set('body', e.target.value)} />
        </Field>
        <Field label="المصدر القانوني" htmlFor="asrc" required className="span-all" hint="اسم التشريع أو التعليمات ورقم المادة، أو رابط المصدر الرسمي.">
          <input id="asrc" className="input" value={a.source} onChange={(e) => set('source', e.target.value)} />
        </Field>
        <Field label="تاريخ آخر مراجعة" htmlFor="arev" required>
          <input id="arev" type="date" className="input" value={a.lastReviewedAt} onChange={(e) => set('lastReviewedAt', e.target.value)} />
        </Field>
        <Field label="الكاتب / المراجع" htmlFor="aauth">
          <input id="aauth" className="input" value={a.authorName} onChange={(e) => set('authorName', e.target.value)} />
        </Field>
        <Field label="رابط نموذج أو قائمة تحقق للتحميل (اختياري)" htmlFor="aurl">
          <input id="aurl" className="input ltr" placeholder="https://…" value={a.attachmentUrl} onChange={(e) => set('attachmentUrl', e.target.value)} />
        </Field>
        <Field label="اسم الملف المرفق" htmlFor="aname">
          <input id="aname" className="input" value={a.attachmentName} onChange={(e) => set('attachmentName', e.target.value)} />
        </Field>
      </div>
      <label className="check">
        <input type="checkbox" checked={a.published} onChange={(e) => set('published', e.target.checked)} />
        منشور
      </label>
      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={action.busy}>
          حفظ
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          إلغاء
        </button>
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
          <h1>مركز المعرفة</h1>
          <p>إضافة المقالات والأدلة والنماذج وتصنيفها. كل محتوى قانوني منشور مرتبط بمصدره وتاريخ آخر مراجعة.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({ ...EMPTY })}>
          <Icon name="plus" size={18} />
          مقال جديد
        </button>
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

      <div className="pills" role="group" aria-label="التصنيف">
        <button type="button" className="pill" aria-pressed={!cat} onClick={() => setCat('')}>
          الكل ({data.length})
        </button>
        {cats.map((c) => (
          <button key={c} type="button" className="pill" aria-pressed={cat === c} onClick={() => setCat(c)}>
            {c} ({data.filter((a) => a.category === c).length})
          </button>
        ))}
      </div>

      <section className="card">
        {rows.length === 0 ? (
          <Empty icon="book">لا توجد مقالات.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 760 }}>
              <thead>
                <tr>
                  <th>العنوان</th>
                  <th>التصنيف</th>
                  <th>الجمهور</th>
                  <th>آخر مراجعة</th>
                  <th>الحالة</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td>
                      {a.published ? (
                        <Link to={`/knowledge/${a.id}`} className="bold">
                          {a.title}
                        </Link>
                      ) : (
                        <span className="bold">{a.title}</span>
                      )}
                      {a.attachmentUrl && <div className="xsmall muted">مرفق: {a.attachmentName || 'ملف'}</div>}
                    </td>
                    <td className="small">{a.category}</td>
                    <td>{a.audience === 'public' ? 'عام' : 'للأعضاء'}</td>
                    <td className="nowrap">{formatDate(a.lastReviewedAt)}</td>
                    <td>{a.published ? <Badge tone="green">منشور</Badge> : <Badge tone="gray">مسودة</Badge>}</td>
                    <td>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(a)}>
                        <Icon name="edit" size={16} />
                        تعديل
                      </button>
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
