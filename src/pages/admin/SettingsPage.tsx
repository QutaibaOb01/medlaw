import { useEffect, useState, type FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { Alert, Field, LoadError, PageLoading, useToast } from '../../components/ui';
import { getSettings, saveSettings } from '../../lib/api/core';
import { useAction, useLoad } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import type { FaqItem, LegalTexts, SiteSettings } from '../../lib/types';

/** Every legal / contractual text, where it appears — all editable without code changes (§22-10). */
const LEGAL_FIELDS: Array<[keyof LegalTexts, string, string]> = [
  ['registrationConsent', 'الموافقة الإلكترونية عند التسجيل', 'صفحة إنشاء الحساب'],
  ['consultationDefinition', 'تعريف الاستشارة ونطاقها', 'نموذج طلب الاستشارة وصفحة الاستشارات'],
  ['defenseTerms', 'إقرار طلب الدفاع القانوني', 'نموذج طلب الدفاع'],
  ['insuranceNotice', 'تنبيه التأمين وصندوق التأمين', 'نموذج طلب الدفاع'],
  ['urgentDisclaimer', 'تنبيه طلب المساعدة العاجلة', 'نموذج البلاغ العاجل والصفحة الرئيسية'],
  ['paymentTerms', 'شروط الدفع', 'صفحة العضوية والدفع'],
  ['refundPolicy', 'سياسة الاسترداد', 'صفحة سياسة الاسترداد وصفحة العضوية'],
  ['packagesNote', 'ملاحظة الباقات', 'أسفل جدول الباقات'],
  ['educationalDisclaimer', 'تنبيه المحتوى التثقيفي', 'مركز المعرفة والمقالات'],
  ['footerDisclaimer', 'تنبيه تذييل الموقع', 'أسفل كل صفحات الموقع'],
  ['invoiceNote', 'ملاحظة الفاتورة (الفصل المحاسبي)', 'الفواتير الإلكترونية'],
];

export function SettingsPage() {
  const toast = useToast();
  const { reload: reloadApp } = useSettings();
  const action = useAction();
  const { data, loading, error, reload } = useLoad(getSettings, []);
  const [s, setS] = useState<SiteSettings | null>(null);

  useEffect(() => {
    if (data) setS(data);
  }, [data]);

  if ((loading && !data) || (!s && !error)) return <PageLoading />;
  if (error || !s) return <LoadError message={error ?? ''} onRetry={reload} />;

  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS((cur) => (cur ? { ...cur, [k]: v } : cur));
  const setLegal = (k: keyof LegalTexts, v: string) => setS((cur) => (cur ? { ...cur, legal: { ...cur.legal, [k]: v } } : cur));
  const setFaq = (faq: FaqItem[]) => set('faq', faq);
  const num = (v: string) => (v === '' ? 0 : Number(v));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!(s.usdRate > 0)) return action.setError('سعر صرف الدولار يجب أن يكون أكبر من صفر.');
    if (!(s.maxUploadMb > 0 && s.maxUploadMb <= 20)) return action.setError('الحد الأقصى لحجم الملف بين 1 و20 ميغابايت (حد قواعد التخزين).');
    const ok = await action.run(async () => {
      await saveSettings({ ...s, faq: s.faq.filter((f) => f.q.trim() && f.a.trim()) });
      return true;
    });
    if (ok) {
      toast('تم حفظ الإعدادات والنصوص.');
      await reloadApp();
      reload();
    }
  };

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 20 }}>
      <div className="page-head">
        <div>
          <h1>الإعدادات والنصوص القانونية</h1>
          <p>بيانات الشركة والتواصل والدفع والحدود، وكل النصوص القانونية والتعاقدية — تُعدَّل من هنا دون أي تعديل برمجي.</p>
        </div>
        <button type="submit" className="btn btn-primary" disabled={action.busy}>
          {action.busy ? 'جارٍ الحفظ…' : 'حفظ كل التغييرات'}
        </button>
      </div>
      {action.error && <Alert kind="danger">{action.error}</Alert>}

      <section className="card stack" style={{ gap: 14 }}>
        <h2 className="card-title">بيانات الشركة والتواصل</h2>
        <div className="form-grid">
          <Field label="اسم الشركة" htmlFor="sname">
            <input id="sname" className="input" value={s.companyName} onChange={(e) => set('companyName', e.target.value)} />
          </Field>
          <Field label="رقم السجل التجاري" htmlFor="sreg">
            <input id="sreg" className="input" value={s.companyRegistration} onChange={(e) => set('companyRegistration', e.target.value)} />
          </Field>
          <Field label="هاتف التواصل" htmlFor="sphone">
            <input id="sphone" className="input ltr" value={s.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} />
          </Field>
          <Field label="بريد التواصل" htmlFor="semail">
            <input id="semail" type="email" className="input ltr" value={s.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} />
          </Field>
          <Field label="العنوان" htmlFor="saddr" className="span-all">
            <input id="saddr" className="input" value={s.address} onChange={(e) => set('address', e.target.value)} />
          </Field>
        </div>
      </section>

      <section className="card stack" style={{ gap: 14 }}>
        <h2 className="card-title">الدفع</h2>
        <div className="form-grid">
          <Field label="سعر صرف الدينار مقابل الدولار (لـ PayPal)" htmlFor="susd" hint="PayPal لا يدعم الدينار، فيُحصَّل المبلغ بالدولار وفق هذا السعر.">
            <input id="susd" type="number" step="0.0001" min={0} className="input" value={s.usdRate} onChange={(e) => set('usdRate', num(e.target.value))} />
          </Field>
          <Field label="الاسم المستعار لـ CliQ" htmlFor="scliq" hint="يظهر للطبيب عند اختيار الدفع عبر CliQ.">
            <input id="scliq" className="input latin" value={s.cliqAlias} onChange={(e) => set('cliqAlias', e.target.value)} />
          </Field>
          <Field label="بيانات التحويل البنكي" htmlFor="sbank" className="span-all">
            <textarea id="sbank" className="textarea" value={s.bankTransferInfo} onChange={(e) => set('bankTransferInfo', e.target.value)} />
          </Field>
        </div>
      </section>

      <section className="card stack" style={{ gap: 14 }}>
        <h2 className="card-title">الحدود والتنبيهات</h2>
        <div className="form-grid">
          <Field label="الحد الأقصى لحجم الملف (ميغابايت)" htmlFor="smb">
            <input id="smb" type="number" min={1} max={20} className="input" value={s.maxUploadMb} onChange={(e) => set('maxUploadMb', num(e.target.value))} />
          </Field>
          <Field label="الحد الأقصى لصفحات المستند للمراجعة" htmlFor="spages">
            <input id="spages" type="number" min={1} className="input" value={s.maxDocumentPages} onChange={(e) => set('maxDocumentPages', num(e.target.value))} />
          </Field>
          <Field label="التنبيه قبل انتهاء العضوية (أيام)" htmlFor="sremind">
            <input id="sremind" type="number" min={1} max={60} className="input" value={s.renewalReminderDays} onChange={(e) => set('renewalReminderDays', num(e.target.value))} />
          </Field>
        </div>
      </section>

      <section className="card stack" style={{ gap: 14 }}>
        <h2 className="card-title">النصوص القانونية والتعاقدية</h2>
        <Alert kind="warning">النصوص الحالية مسودات أولية. يجب مراجعتها واعتمادها من محامٍ قبل الإطلاق الرسمي.</Alert>
        <Field label="سياسة الخصوصية" htmlFor="sprivacy" hint="تظهر في صفحة سياسة الخصوصية. تشمل مدة الاحتفاظ بالبيانات وآلية التعامل مع الاختراقات.">
          <textarea id="sprivacy" className="textarea" style={{ minHeight: 220 }} value={s.privacyPolicy} onChange={(e) => set('privacyPolicy', e.target.value)} />
        </Field>
        <Field label="الشروط والأحكام" htmlFor="sterms">
          <textarea id="sterms" className="textarea" style={{ minHeight: 220 }} value={s.terms} onChange={(e) => set('terms', e.target.value)} />
        </Field>
        {LEGAL_FIELDS.map(([k, label, where]) => (
          <Field key={k} label={label} htmlFor={`legal-${k}`} hint={`يظهر في: ${where}`}>
            <textarea id={`legal-${k}`} className="textarea" style={{ minHeight: k === 'refundPolicy' ? 140 : 80 }} value={s.legal[k]} onChange={(e) => setLegal(k, e.target.value)} />
          </Field>
        ))}
      </section>

      <section className="card stack" style={{ gap: 14 }}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <h2 className="card-title">الأسئلة الشائعة</h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setFaq([...s.faq, { q: '', a: '' }])}>
            <Icon name="plus" size={16} />
            سؤال جديد
          </button>
        </div>
        {s.faq.map((f, i) => (
          <div key={i} className="faq-edit">
            <div className="grow stack" style={{ gap: 8 }}>
              <label htmlFor={`fq-${i}`} className="sr-only">
                السؤال {i + 1}
              </label>
              <input id={`fq-${i}`} className="input bold" placeholder="السؤال" value={f.q} onChange={(e) => setFaq(s.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} />
              <label htmlFor={`fa-${i}`} className="sr-only">
                الإجابة {i + 1}
              </label>
              <textarea id={`fa-${i}`} className="textarea" placeholder="الإجابة" value={f.a} onChange={(e) => setFaq(s.faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} />
            </div>
            <div className="stack" style={{ gap: 6 }}>
              <button type="button" className="btn btn-ghost btn-sm" aria-label="تحريك للأعلى" disabled={i === 0} onClick={() => setFaq(s.faq.map((x, j) => (j === i - 1 ? s.faq[i] : j === i ? s.faq[i - 1] : x)))}>
                ↑
              </button>
              <button type="button" className="btn btn-ghost btn-sm" aria-label="حذف السؤال" onClick={() => setFaq(s.faq.filter((_, j) => j !== i))}>
                <Icon name="x" size={16} />
              </button>
            </div>
          </div>
        ))}
      </section>

      <div className="row">
        <button type="submit" className="btn btn-primary btn-lg" disabled={action.busy}>
          {action.busy ? 'جارٍ الحفظ…' : 'حفظ كل التغييرات'}
        </button>
      </div>
    </form>
  );
}
