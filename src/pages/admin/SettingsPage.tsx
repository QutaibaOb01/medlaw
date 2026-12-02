import { useEffect, useState, type FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { Alert, Field, LoadError, PageLoading, useToast } from '../../components/ui';
import { getSettings, saveSettings } from '../../lib/api/core';
import { useAction, useLoad } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import type { FaqItem, LegalTexts, SiteSettings, SiteTextsEn } from '../../lib/types';
import { getLang, isEn, tr } from '../../lib/i18n';

/** Every legal / contractual text, where it appears — all editable without code changes (§22-10). */
const LEGAL_FIELDS: Array<[keyof LegalTexts, string, string]> = [
  ['registrationConsent', tr('الموافقة الإلكترونية عند التسجيل'), tr('صفحة إنشاء الحساب')],
  ['consultationDefinition', tr('تعريف الاستشارة ونطاقها'), tr('نموذج طلب الاستشارة وصفحة الاستشارات')],
  ['defenseTerms', tr('إقرار طلب الدفاع القانوني'), tr('نموذج طلب الدفاع')],
  ['insuranceNotice', tr('تنبيه التأمين وصندوق التأمين'), tr('نموذج طلب الدفاع')],
  ['urgentDisclaimer', tr('تنبيه طلب المساعدة العاجلة'), tr('نموذج البلاغ العاجل والصفحة الرئيسية')],
  ['paymentTerms', tr('شروط الدفع'), tr('صفحة العضوية والدفع')],
  ['refundPolicy', tr('سياسة الاسترداد'), tr('صفحة سياسة الاسترداد وصفحة العضوية')],
  ['packagesNote', tr('ملاحظة الباقات'), tr('أسفل جدول الباقات')],
  ['educationalDisclaimer', tr('تنبيه المحتوى التثقيفي'), tr('مركز المعرفة والمقالات')],
  ['footerDisclaimer', tr('تنبيه تذييل الموقع'), tr('أسفل كل صفحات الموقع')],
  ['invoiceNote', tr('ملاحظة الفاتورة (الفصل المحاسبي)'), tr('الفواتير الإلكترونية')],
];

export function SettingsPage() {
  const toast = useToast();
  const { reload: reloadApp } = useSettings();
  const action = useAction();
  const { data, loading, error, reload } = useLoad(getSettings, []);
  const [s, setS] = useState<SiteSettings | null>(null);
  const [textLang, setTextLang] = useState<'ar' | 'en'>(getLang());

  useEffect(() => {
    if (data) setS(data);
  }, [data]);

  if ((loading && !data) || (!s && !error)) return <PageLoading />;
  if (error || !s) return <LoadError message={error ?? ''} onRetry={reload} />;

  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS((cur) => (cur ? { ...cur, [k]: v } : cur));
  const setEn = <K extends keyof SiteTextsEn>(k: K, v: SiteTextsEn[K]) => setS((cur) => (cur ? { ...cur, en: { ...cur.en, [k]: v } } : cur));
  // the legal texts and FAQ are edited per language (Arabic is the main copy)
  const en = textLang === 'en';
  const textLangName = isEn() ? (en ? 'English' : 'Arabic') : en ? 'الإنجليزية' : 'العربية';
  const L = en ? s.en : s;
  const textDirAttr = en ? 'ltr' : 'rtl';
  const setLegal = (k: keyof LegalTexts, v: string) =>
    setS((cur) => (cur ? (en ? { ...cur, en: { ...cur.en, legal: { ...cur.en.legal, [k]: v } } } : { ...cur, legal: { ...cur.legal, [k]: v } }) : cur));
  const setText = (k: 'privacyPolicy' | 'terms', v: string) => (en ? setEn(k, v) : set(k, v));
  const setFaq = (faq: FaqItem[]) => (en ? setEn('faq', faq) : set('faq', faq));
  const num = (v: string) => (v === '' ? 0 : Number(v));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!(s.usdRate > 0)) return action.setError(tr('سعر صرف الدولار يجب أن يكون أكبر من صفر.'));
    if (!(s.maxUploadMb > 0 && s.maxUploadMb <= 20)) return action.setError(tr('الحد الأقصى لحجم الملف بين 1 و20 ميغابايت (حد قواعد التخزين).'));
    const ok = await action.run(async () => {
      const clean = (faq: FaqItem[]) => faq.filter((f) => f.q.trim() && f.a.trim());
      await saveSettings({ ...s, faq: clean(s.faq), en: { ...s.en, faq: clean(s.en.faq) } });
      return true;
    });
    if (ok) {
      toast(tr('تم حفظ الإعدادات والنصوص.'));
      await reloadApp();
      reload();
    }
  };

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 20 }}>
      <div className="page-head">
        <div>
          <h1>{tr('الإعدادات والنصوص القانونية')}</h1>
          <p>{tr('بيانات الشركة والتواصل والدفع والحدود، وكل النصوص القانونية والتعاقدية — تُعدَّل من هنا دون أي تعديل برمجي.')}</p>
        </div>
        <button type="submit" className="btn btn-primary" disabled={action.busy}>
          {action.busy ? tr('جارٍ الحفظ…') : tr('حفظ كل التغييرات')}
        </button>
      </div>
      {action.error && <Alert kind="danger">{action.error}</Alert>}

      <section className="card stack" style={{ gap: 14 }}>
        <h2 className="card-title">{tr('بيانات الشركة والتواصل')}</h2>
        <div className="form-grid">
          <Field label={tr('اسم الشركة (بالعربية)')} htmlFor="sname">
            <input id="sname" className="input" value={s.companyName} onChange={(e) => set('companyName', e.target.value)} />
          </Field>
          <Field label={tr('رقم السجل التجاري')} htmlFor="sreg">
            <input id="sreg" className="input" value={s.companyRegistration} onChange={(e) => set('companyRegistration', e.target.value)} />
          </Field>
          <Field label={tr('هاتف التواصل')} htmlFor="sphone">
            <input id="sphone" className="input ltr" value={s.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} />
          </Field>
          <Field label={tr('بريد التواصل')} htmlFor="semail">
            <input id="semail" type="email" className="input ltr" value={s.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} />
          </Field>
          <Field label={tr('العنوان البريدي (بالعربية)')} htmlFor="saddr" className="span-all">
            <input id="saddr" className="input" value={s.address} onChange={(e) => set('address', e.target.value)} />
          </Field>
          <Field label="Company name (English)" htmlFor="snameEn">
            <input id="snameEn" className="input" dir="ltr" value={s.en.companyName} onChange={(e) => setEn('companyName', e.target.value)} />
          </Field>
          <Field label="Address (English)" htmlFor="saddrEn">
            <input id="saddrEn" className="input" dir="ltr" value={s.en.address} onChange={(e) => setEn('address', e.target.value)} />
          </Field>
        </div>
      </section>

      <section className="card stack" style={{ gap: 14 }}>
        <h2 className="card-title">{tr('الدفع')}</h2>
        <div className="form-grid">
          <Field label={tr('سعر صرف الدينار مقابل الدولار (لـ PayPal)')} htmlFor="susd" hint={tr('PayPal لا يدعم الدينار، فيُحصَّل المبلغ بالدولار وفق هذا السعر.')}>
            <input id="susd" type="number" step="0.0001" min={0} className="input" value={s.usdRate} onChange={(e) => set('usdRate', num(e.target.value))} />
          </Field>
          <Field label={tr('الاسم المستعار لـ CliQ')} htmlFor="scliq" hint={tr('يظهر للطبيب عند اختيار الدفع عبر CliQ.')}>
            <input id="scliq" className="input latin" value={s.cliqAlias} onChange={(e) => set('cliqAlias', e.target.value)} />
          </Field>
          <Field label={tr('بيانات التحويل البنكي (بالعربية)')} htmlFor="sbank" className="span-all">
            <textarea id="sbank" className="textarea" value={s.bankTransferInfo} onChange={(e) => set('bankTransferInfo', e.target.value)} />
          </Field>
          <Field label="Bank transfer details (English)" htmlFor="sbankEn" className="span-all">
            <textarea id="sbankEn" className="textarea" dir="ltr" value={s.en.bankTransferInfo} onChange={(e) => setEn('bankTransferInfo', e.target.value)} />
          </Field>
        </div>
      </section>

      <section className="card stack" style={{ gap: 14 }}>
        <h2 className="card-title">{tr('الحدود والتنبيهات')}</h2>
        <div className="form-grid">
          <Field label={tr('الحد الأقصى لحجم الملف (ميغابايت)')} htmlFor="smb">
            <input id="smb" type="number" min={1} max={20} className="input" value={s.maxUploadMb} onChange={(e) => set('maxUploadMb', num(e.target.value))} />
          </Field>
          <Field label={tr('الحد الأقصى لصفحات المستند للمراجعة')} htmlFor="spages">
            <input id="spages" type="number" min={1} className="input" value={s.maxDocumentPages} onChange={(e) => set('maxDocumentPages', num(e.target.value))} />
          </Field>
          <Field label={tr('التنبيه قبل انتهاء العضوية (أيام)')} htmlFor="sremind">
            <input id="sremind" type="number" min={1} max={60} className="input" value={s.renewalReminderDays} onChange={(e) => set('renewalReminderDays', num(e.target.value))} />
          </Field>
        </div>
      </section>

      <div className="row row-between" style={{ gap: 12 }}>
        <p className="small text-2">{tr('تُكتب كل النصوص بالعربية والإنجليزية، وتظهر لكل مستخدم بلغة الواجهة التي يختارها.')}</p>
        <div className="segmented" role="group" aria-label={tr('لغة النصوص')}>
          <button type="button" aria-pressed={!en} onClick={() => setTextLang('ar')}>
            العربية
          </button>
          <button type="button" aria-pressed={en} onClick={() => setTextLang('en')}>
            English
          </button>
        </div>
      </div>

      <section className="card stack" style={{ gap: 14 }}>
        <h2 className="card-title">
          {tr('النصوص القانونية والتعاقدية')} — {textLangName}
        </h2>
        <Alert kind="warning">{tr('النصوص الحالية مسودات أولية. يجب مراجعتها واعتمادها من محامٍ قبل الإطلاق الرسمي.')}</Alert>
        <Field label={tr('سياسة الخصوصية')} htmlFor="sprivacy" hint={tr('تظهر في صفحة سياسة الخصوصية. تشمل مدة الاحتفاظ بالبيانات وآلية التعامل مع الاختراقات.')}>
          <textarea id="sprivacy" className="textarea" style={{ minHeight: 220 }} dir={textDirAttr} value={L.privacyPolicy} onChange={(e) => setText('privacyPolicy', e.target.value)} />
        </Field>
        <Field label={tr('الشروط والأحكام')} htmlFor="sterms">
          <textarea id="sterms" className="textarea" style={{ minHeight: 220 }} dir={textDirAttr} value={L.terms} onChange={(e) => setText('terms', e.target.value)} />
        </Field>
        {LEGAL_FIELDS.map(([k, label, where]) => (
          <Field key={k} label={label} htmlFor={`legal-${k}`} hint={tr('يظهر في: {0}', { 0: where })}>
            <textarea id={`legal-${k}`} className="textarea" style={{ minHeight: k === 'refundPolicy' ? 140 : 80 }} dir={textDirAttr} value={L.legal[k]} onChange={(e) => setLegal(k, e.target.value)} />
          </Field>
        ))}
      </section>

      <section className="card stack" style={{ gap: 14 }}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <h2 className="card-title">
            {tr('الأسئلة الشائعة')} — {textLangName}
          </h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setFaq([...L.faq, { q: '', a: '' }])}>
            <Icon name="plus" size={16} />
            {tr('سؤال جديد')}</button>
        </div>
        {L.faq.map((f, i) => (
          <div key={i} className="faq-edit">
            <div className="grow stack" style={{ gap: 8 }}>
              <label htmlFor={`fq-${i}`} className="sr-only">
                {tr('السؤال {0}', { 0: i + 1 })}
              </label>
              <input id={`fq-${i}`} className="input bold" placeholder={tr('السؤال')} dir={textDirAttr} value={f.q} onChange={(e) => setFaq(L.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} />
              <label htmlFor={`fa-${i}`} className="sr-only">
                {tr('الإجابة {0}', { 0: i + 1 })}
              </label>
              <textarea id={`fa-${i}`} className="textarea" placeholder={tr('الإجابة')} dir={textDirAttr} value={f.a} onChange={(e) => setFaq(L.faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} />
            </div>
            <div className="stack" style={{ gap: 6 }}>
              <button type="button" className="btn btn-ghost btn-sm" aria-label={tr('تحريك للأعلى')} disabled={i === 0} onClick={() => setFaq(L.faq.map((x, j) => (j === i - 1 ? L.faq[i] : j === i ? L.faq[i - 1] : x)))}>
                ↑
              </button>
              <button type="button" className="btn btn-ghost btn-sm" aria-label={tr('حذف السؤال')} onClick={() => setFaq(L.faq.filter((_, j) => j !== i))}>
                <Icon name="x" size={16} />
              </button>
            </div>
          </div>
        ))}
      </section>

      <div className="row">
        <button type="submit" className="btn btn-primary btn-lg" disabled={action.busy}>
          {action.busy ? tr('جارٍ الحفظ…') : tr('حفظ كل التغييرات')}
        </button>
      </div>
    </form>
  );
}
