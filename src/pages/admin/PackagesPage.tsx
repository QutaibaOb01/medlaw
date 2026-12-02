import { useState, type FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { Alert, Badge, Empty, Field, LoadError, PageLoading, useToast } from '../../components/ui';
import { listPackages, savePackage, seedDefaultPackages } from '../../lib/api/core';
import { BILLING_CYCLE, DEFAULT_SECTOR, PRIORITY, SECTORS } from '../../lib/constants';
import { formatJod } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { BillingCycle, Package, Priority } from '../../lib/types';
import { tr } from '../../lib/i18n';
import { packageTexts } from '../../lib/localize';

const EMPTY: Package = {
  id: '',
  sector: DEFAULT_SECTOR,
  code: '',
  tagline: '',
  monthlyPrice: 0,
  annualPrice: 0,
  consultationsPerYear: 0,
  documentReviewsPerYear: 0,
  discountPercent: 0,
  priority: 'standard',
  features: [],
  coveredStages: [],
  cycles: ['monthly', 'annual'],
  highlighted: false,
  active: true,
  order: 10,
  updatedAt: 0,
};

const lines = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

function PackageEditor({ initial, isNew, onSaved, onCancel }: { initial: Package; isNew: boolean; onSaved: () => void; onCancel: () => void }) {
  const toast = useToast();
  const action = useAction();
  const [p, setP] = useState<Package>(initial);
  const [features, setFeatures] = useState(initial.features.join('\n'));
  const [stages, setStages] = useState(initial.coveredStages.join('\n'));
  const [taglineEn, setTaglineEn] = useState(initial.en?.tagline ?? '');
  const [featuresEn, setFeaturesEn] = useState((initial.en?.features ?? []).join('\n'));
  const [stagesEn, setStagesEn] = useState((initial.en?.coveredStages ?? []).join('\n'));
  const set = <K extends keyof Package>(k: K, v: Package[K]) => setP((cur) => ({ ...cur, [k]: v }));
  const num = (v: string) => (v === '' ? 0 : Number(v));

  const toggleCycle = (c: BillingCycle) =>
    set('cycles', p.cycles.includes(c) ? p.cycles.filter((x) => x !== c) : [...p.cycles, c]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (isNew && !/^[a-z0-9-]{2,30}$/.test(p.id.trim().toLowerCase())) {
      action.setError(tr('المعرّف بالأحرف اللاتينية الصغيرة والأرقام فقط (مثال: gold).'));
      return;
    }
    if (!p.code.trim()) return action.setError(tr('أدخل اسم الباقة.'));
    if (!p.cycles.length) return action.setError(tr('اختر مدة اشتراك واحدة على الأقل.'));
    if ([p.monthlyPrice, p.annualPrice, p.consultationsPerYear, p.documentReviewsPerYear, p.discountPercent].some((v) => !(v >= 0)) || p.discountPercent > 100) {
      return action.setError(tr('تحقّق من الأرقام: لا تقبل قيماً سالبة، والخصم بين 0 و100.'));
    }
    const ok = await action.run(() =>
      savePackage(
        {
          ...p,
          code: p.code.trim().toUpperCase(),
          features: lines(features),
          coveredStages: lines(stages),
          en: { tagline: taglineEn.trim(), features: lines(featuresEn), coveredStages: lines(stagesEn) },
        },
        isNew,
      ),
    );
    if (ok) {
      toast(tr('تم حفظ الباقة.'));
      onSaved();
    }
  };

  return (
    <form className="card stack" style={{ gap: 16 }} onSubmit={submit}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <h2 className="card-title">{isNew ? tr('باقة جديدة') : tr('تعديل باقة {0}', { 0: initial.code })}</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
          {tr('إغلاق')}</button>
      </div>
      {action.error && <Alert kind="danger">{action.error}</Alert>}
      <div className="form-grid">
        {isNew && (
          <Field label={tr('المعرّف (لاتيني)')} htmlFor="pid" required hint={tr('لا يمكن تغييره لاحقاً.')}>
            <input id="pid" className="input ltr" value={p.id} onChange={(e) => set('id', e.target.value)} />
          </Field>
        )}
        <Field label={tr('اسم الباقة')} htmlFor="pcode" required>
          <input id="pcode" className="input latin" value={p.code} onChange={(e) => set('code', e.target.value)} />
        </Field>
        <Field label={tr('القطاع المهني')} htmlFor="psector">
          <select id="psector" className="select" value={p.sector} onChange={(e) => set('sector', e.target.value)}>
            {Object.entries(SECTORS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Field label={tr('وصف مختصر')} htmlFor="ptag" className="span-all">
          <input id="ptag" className="input" value={p.tagline} onChange={(e) => set('tagline', e.target.value)} />
        </Field>
        <Field label={tr('السعر الشهري (دينار)')} htmlFor="pm">
          <input id="pm" type="number" min={0} step="0.001" className="input" value={p.monthlyPrice} onChange={(e) => set('monthlyPrice', num(e.target.value))} />
        </Field>
        <Field label={tr('السعر السنوي (دينار)')} htmlFor="pa">
          <input id="pa" type="number" min={0} step="0.001" className="input" value={p.annualPrice} onChange={(e) => set('annualPrice', num(e.target.value))} />
        </Field>
        <Field label={tr('عدد الاستشارات سنوياً')} htmlFor="pc">
          <input id="pc" type="number" min={0} className="input" value={p.consultationsPerYear} onChange={(e) => set('consultationsPerYear', num(e.target.value))} />
        </Field>
        <Field label={tr('عدد مراجعات المستندات سنوياً')} htmlFor="pd">
          <input id="pd" type="number" min={0} className="input" value={p.documentReviewsPerYear} onChange={(e) => set('documentReviewsPerYear', num(e.target.value))} />
        </Field>
        <Field label={tr('خصم الخدمات الإضافية (%)')} htmlFor="pdisc">
          <input id="pdisc" type="number" min={0} max={100} className="input" value={p.discountPercent} onChange={(e) => set('discountPercent', num(e.target.value))} />
        </Field>
        <Field label={tr('أولوية معالجة الطلبات')} htmlFor="pprio">
          <select id="pprio" className="select" value={p.priority} onChange={(e) => set('priority', e.target.value as Priority)}>
            {(Object.keys(PRIORITY) as Priority[]).map((k) => (
              <option key={k} value={k}>
                {PRIORITY[k].label}
              </option>
            ))}
          </select>
        </Field>
        <Field label={tr('ترتيب العرض')} htmlFor="porder">
          <input id="porder" type="number" className="input" value={p.order} onChange={(e) => set('order', num(e.target.value))} />
        </Field>
        <fieldset className="span-all stack" style={{ gap: 8, border: 0, padding: 0, margin: 0 }}>
          <legend className="field-label">{tr('مدة العضوية المتاحة')}</legend>
          <div className="row">
            {(Object.keys(BILLING_CYCLE) as BillingCycle[]).map((c) => (
              <label key={c} className="check">
                <input type="checkbox" checked={p.cycles.includes(c)} onChange={() => toggleCycle(c)} />
                {BILLING_CYCLE[c]} ({c === 'monthly' ? tr('شهر') : tr('12 شهراً')})
              </label>
            ))}
          </div>
        </fieldset>
        <Field label={tr('المزايا (ميزة في كل سطر)')} htmlFor="pfeat" className="span-all">
          <textarea id="pfeat" className="textarea" style={{ minHeight: 160 }} value={features} onChange={(e) => setFeatures(e.target.value)} />
        </Field>
        <Field label={tr('مراحل التقاضي المشمولة (مرحلة في كل سطر)')} htmlFor="pstages" className="span-all" hint={tr('تظهر للأطباء في صفحة الباقات، وتحدد نطاق خدمة الدفاع.')}>
          <textarea id="pstages" className="textarea" value={stages} onChange={(e) => setStages(e.target.value)} />
        </Field>
        <fieldset className="span-all stack" style={{ gap: 12, border: '1px dashed var(--line)', borderRadius: 12, padding: 16, margin: 0 }}>
          <legend className="field-label" style={{ paddingInline: 6 }}>
            {tr('النصوص الإنجليزية (للواجهة الإنجليزية)')}
          </legend>
          <Field label="Tagline" htmlFor="ptagEn">
            <input id="ptagEn" className="input" dir="ltr" value={taglineEn} onChange={(e) => setTaglineEn(e.target.value)} />
          </Field>
          <Field label="Features (one per line)" htmlFor="pfeatEn">
            <textarea id="pfeatEn" className="textarea" dir="ltr" style={{ minHeight: 140 }} value={featuresEn} onChange={(e) => setFeaturesEn(e.target.value)} />
          </Field>
          <Field label="Covered litigation stages (one per line)" htmlFor="pstagesEn">
            <textarea id="pstagesEn" className="textarea" dir="ltr" value={stagesEn} onChange={(e) => setStagesEn(e.target.value)} />
          </Field>
          <p className="hint">{tr('إذا تُركت فارغة تظهر النصوص العربية في الواجهة الإنجليزية.')}</p>
        </fieldset>
      </div>
      <div className="row">
        <label className="check">
          <input type="checkbox" checked={p.active} onChange={(e) => set('active', e.target.checked)} />
          {tr('الباقة مفعّلة ومتاحة للاشتراك')}</label>
        <label className="check">
          <input type="checkbox" checked={p.highlighted} onChange={(e) => set('highlighted', e.target.checked)} />
          {tr('تمييزها كباقة موصى بها')}</label>
      </div>
      <Alert kind="info">{tr('التعديلات تسري على الاشتراكات والتجديدات الجديدة، ولا تغيّر رصيد العضويات القائمة حتى تجديدها.')}</Alert>
      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={action.busy}>
          {action.busy ? tr('جارٍ الحفظ…') : tr('حفظ الباقة')}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          {tr('إلغاء')}</button>
      </div>
    </form>
  );
}

export function PackagesPage() {
  const toast = useToast();
  const seed = useAction();
  const { data, loading, error, reload } = useLoad(() => listPackages({ includeInactive: true }), []);
  const [editing, setEditing] = useState<{ pkg: Package; isNew: boolean } | null>(null);

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('الباقات والأسعار')}</h1>
          <p>{tr('كل الأسعار والمزايا وعدد الخدمات والخصومات ومدد العضوية تُدار من هنا — لا شيء منها ثابت في الكود.')}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({ pkg: { ...EMPTY }, isNew: true })}>
          <Icon name="plus" size={18} />
          {tr('باقة جديدة')}</button>
      </div>

      {data.length === 0 && (
        <Alert
          kind="info"
          title={tr('لا توجد باقات بعد')}
          action={
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={seed.busy}
              onClick={async () => {
                const ok = await seed.run(async () => {
                  await seedDefaultPackages();
                  return true;
                });
                if (ok) {
                  toast(tr('تم إنشاء الباقات الثلاث.'));
                  reload();
                }
              }}
            >
              {tr('إنشاء BASIC / PLUS / PREMIUM')}</button>
          }
        >
          {tr('أنشئ الباقات المقترحة في وثيقة المشروع ثم عدّلها كما تشاء.')}</Alert>
      )}

      {editing && (
        <PackageEditor
          key={editing.pkg.id || 'new'}
          initial={editing.pkg}
          isNew={editing.isNew}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      {data.length > 0 && (
        <section className="card">
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 860 }}>
              <thead>
                <tr>
                  <th>{tr('الباقة')}</th>
                  <th>{tr('شهري')}</th>
                  <th>{tr('سنوي')}</th>
                  <th>{tr('استشارات / سنة')}</th>
                  <th>{tr('مراجعات / سنة')}</th>
                  <th>{tr('الخصم')}</th>
                  <th>{tr('الأولوية')}</th>
                  <th>{tr('الحالة')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className="latin bold">{p.code}</span> {p.highlighted && <Badge tone="teal">{tr('موصى بها')}</Badge>}
                      <div className="xsmall muted">{packageTexts(p).tagline}</div>
                    </td>
                    <td className="nowrap">{p.cycles.includes('monthly') ? formatJod(p.monthlyPrice) : '—'}</td>
                    <td className="nowrap">{p.cycles.includes('annual') ? formatJod(p.annualPrice) : '—'}</td>
                    <td>{p.consultationsPerYear}</td>
                    <td>{p.documentReviewsPerYear}</td>
                    <td>{p.discountPercent}%</td>
                    <td>{PRIORITY[p.priority].label}</td>
                    <td>{p.active ? <Badge tone="green">{tr('مفعّلة')}</Badge> : <Badge tone="gray">{tr('موقوفة')}</Badge>}</td>
                    <td>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing({ pkg: p, isNew: false })}>
                        <Icon name="edit" size={16} />
                        {tr('تعديل')}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {data.length === 0 && !editing && (
        <section className="card">
          <Empty icon="receipt">{tr('لا توجد باقات.')}</Empty>
        </section>
      )}
    </>
  );
}
