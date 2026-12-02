import { useState, type FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { Alert, Badge, Empty, Field, LoadError, PageLoading, useToast } from '../../components/ui';
import { listCoupons, saveCoupon } from '../../lib/api/billing';
import { listPackages } from '../../lib/api/core';
import { BILLING_CYCLE } from '../../lib/constants';
import { formatDate, todayIso } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { BillingCycle, Coupon, Package } from '../../lib/types';
import { tr } from '../../lib/i18n';

const EMPTY: Coupon = {
  id: '',
  code: '',
  description: '',
  percentOff: 10,
  packageIds: [],
  cycles: [],
  maxUses: 0,
  usedCount: 0,
  validFrom: '',
  validUntil: '',
  active: true,
  createdAt: 0,
  updatedAt: 0,
};

function couponState(c: Coupon) {
  const today = todayIso();
  if (!c.active) return [tr('موقوف'), 'gray'] as const;
  if (c.validUntil && today > c.validUntil) return [tr('منتهٍ'), 'gray'] as const;
  if (c.validFrom && today < c.validFrom) return [tr('لم يبدأ'), 'blue'] as const;
  if (c.maxUses > 0 && c.usedCount >= c.maxUses) return [tr('مستنفد'), 'amber'] as const;
  return [tr('فعّال'), 'green'] as const;
}

function CouponEditor({ initial, packages, onSaved, onCancel }: { initial: Coupon; packages: Package[]; onSaved: () => void; onCancel: () => void }) {
  const toast = useToast();
  const action = useAction();
  const [c, setC] = useState<Coupon>(initial);
  const isNew = !initial.createdAt;
  const set = <K extends keyof Coupon>(k: K, v: Coupon[K]) => setC((cur) => ({ ...cur, [k]: v }));
  const toggle = <T extends string>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[A-Z0-9_-]{3,24}$/i.test(c.code.trim())) return action.setError(tr('الكود من 3 إلى 24 حرفاً لاتينياً أو رقماً.'));
    if (!(c.percentOff > 0 && c.percentOff <= 100)) return action.setError(tr('نسبة الخصم بين 1 و100.'));
    if (c.validFrom && c.validUntil && c.validFrom > c.validUntil) return action.setError(tr('تاريخ البداية بعد تاريخ الانتهاء.'));
    const ok = await action.run(() => saveCoupon(c));
    if (ok) {
      toast(tr('تم حفظ الكوبون.'));
      onSaved();
    }
  };

  return (
    <form className="card stack" style={{ gap: 16 }} onSubmit={submit}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <h2 className="card-title">{isNew ? tr('كوبون جديد') : tr('تعديل {0}', { 0: initial.code })}</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
          {tr('إغلاق')}</button>
      </div>
      {action.error && <Alert kind="danger">{action.error}</Alert>}
      <div className="form-grid">
        <Field label={tr('الكود')} htmlFor="ccode" required>
          <input id="ccode" className="input latin" value={c.code} disabled={!isNew} onChange={(e) => set('code', e.target.value.toUpperCase())} />
        </Field>
        <Field label={tr('نسبة الخصم (%)')} htmlFor="cpct" required>
          <input id="cpct" type="number" min={1} max={100} className="input" value={c.percentOff} onChange={(e) => set('percentOff', Number(e.target.value))} />
        </Field>
        <Field label={tr('الوصف / العرض الترويجي')} htmlFor="cdesc" className="span-all">
          <input id="cdesc" className="input" value={c.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <Field label={tr('يبدأ من')} htmlFor="cfrom">
          <input id="cfrom" type="date" className="input" value={c.validFrom} onChange={(e) => set('validFrom', e.target.value)} />
        </Field>
        <Field label={tr('ينتهي في')} htmlFor="cuntil">
          <input id="cuntil" type="date" className="input" value={c.validUntil} onChange={(e) => set('validUntil', e.target.value)} />
        </Field>
        <Field label={tr('الحد الأقصى للاستخدام')} htmlFor="cmax" hint={tr('0 = بلا حد')}>
          <input id="cmax" type="number" min={0} className="input" value={c.maxUses} onChange={(e) => set('maxUses', Number(e.target.value))} />
        </Field>
      </div>
      <fieldset className="stack" style={{ gap: 8, border: 0, padding: 0, margin: 0 }}>
        <legend className="field-label">{tr('الباقات المشمولة (بدون اختيار = كل الباقات)')}</legend>
        <div className="row">
          {packages.map((p) => (
            <label key={p.id} className="check">
              <input type="checkbox" checked={c.packageIds.includes(p.id)} onChange={() => set('packageIds', toggle(c.packageIds, p.id))} />
              <span className="latin">{p.code}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="stack" style={{ gap: 8, border: 0, padding: 0, margin: 0 }}>
        <legend className="field-label">{tr('مدة الاشتراك (بدون اختيار = الشهري والسنوي)')}</legend>
        <div className="row">
          {(Object.keys(BILLING_CYCLE) as BillingCycle[]).map((cy) => (
            <label key={cy} className="check">
              <input type="checkbox" checked={c.cycles.includes(cy)} onChange={() => set('cycles', toggle(c.cycles, cy))} />
              {BILLING_CYCLE[cy]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={c.active} onChange={(e) => set('active', e.target.checked)} />
        {tr('الكوبون مفعّل')}</label>
      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={action.busy}>
          {tr('حفظ')}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          {tr('إلغاء')}</button>
      </div>
    </form>
  );
}

export function CouponsPage() {
  const { data, loading, error, reload } = useLoad(async () => {
    const [coupons, packages] = await Promise.all([listCoupons(), listPackages({ includeInactive: true })]);
    return { coupons, packages };
  }, []);
  const [editing, setEditing] = useState<Coupon | null>(null);

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('الكوبونات والعروض الترويجية')}</h1>
          <p>{tr('خصومات على رسوم العضوية يُدخلها الطبيب عند الدفع، وتُحتسب مرات الاستخدام عند تأكيد الدفعة.')}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({ ...EMPTY })}>
          <Icon name="plus" size={18} />
          {tr('كوبون جديد')}</button>
      </div>

      {editing && (
        <CouponEditor
          key={editing.code || 'new'}
          initial={editing}
          packages={data.packages}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      <section className="card">
        {data.coupons.length === 0 ? (
          <Empty icon="tag">{tr('لا توجد كوبونات.')}</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 760 }}>
              <thead>
                <tr>
                  <th>{tr('الكود')}</th>
                  <th>{tr('الخصم')}</th>
                  <th>{tr('ينطبق على')}</th>
                  <th>{tr('الصلاحية')}</th>
                  <th>{tr('الاستخدام')}</th>
                  <th>{tr('الحالة')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.coupons.map((c) => {
                  const [label, tone] = couponState(c);
                  return (
                    <tr key={c.id}>
                      <td>
                        <span className="latin bold">{c.code}</span>
                        <div className="xsmall muted">{c.description}</div>
                      </td>
                      <td>{c.percentOff}%</td>
                      <td className="small">
                        <span className="latin">{c.packageIds.length ? c.packageIds.map((id) => data.packages.find((p) => p.id === id)?.code ?? id).join(', ') : tr('كل الباقات')}</span>
                        {' · '}
                        {c.cycles.length ? c.cycles.map((cy) => BILLING_CYCLE[cy]).join(tr('، ')) : tr('كل المدد')}
                      </td>
                      <td className="nowrap small">
                        {c.validFrom ? formatDate(c.validFrom) : '—'} ← {c.validUntil ? formatDate(c.validUntil) : tr('مفتوح')}
                      </td>
                      <td>
                        {c.usedCount}
                        {c.maxUses ? ` / ${c.maxUses}` : ''}
                      </td>
                      <td>
                        <Badge tone={tone}>{label}</Badge>
                      </td>
                      <td>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(c)}>
                          <Icon name="edit" size={16} />
                          {tr('تعديل')}</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
