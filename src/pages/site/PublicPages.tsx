import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon, type IconName } from '../../components/Icon';
import {
  BenefitsGrid,
  CtaBand,
  DEFENSE_CASES,
  FaqList,
  PackagesGrid,
  PageHero,
  SectionHead,
  ServicesBento,
  SpecialtyCards,
  StepsList,
  UrgentStrip,
  useCtaLinks,
} from '../../components/site/Sections';
import { Alert, Field } from '../../components/ui';
import { submitMessage } from '../../lib/api/content';
import { useAuth } from '../../lib/auth';
import { CONTACT_DEFAULT_SUBJECT, CONTACT_METHOD, DOCUMENT_TYPES, LEGAL_AREAS, REQUEST_STATUS, STATUS_FLOW, URGENCY } from '../../lib/constants';
import { useAction } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import { tr } from '../../lib/i18n';

function Bullets({ items, icon = 'check' }: { items: string[]; icon?: IconName }) {
  return (
    <ul className="feature-list">
      {items.map((t) => (
        <li key={t}>
          <span className="tick">
            <Icon name={icon} size={14} strokeWidth={3} />
          </span>
          {tr(t)}
        </li>
      ))}
    </ul>
  );
}

/* ---------------- من نحن ---------------- */

const GOALS = [
  tr('وسيلة إلكترونية سهلة وآمنة للحصول على خدمات قانونية متخصصة.'),
  tr('وصول الطبيب إلى محامٍ متخصص عند مواجهة شكوى أو مساءلة أو قضية.'),
  tr('استشارات قانونية وقائية تقلّل المخاطر المهنية.'),
  tr('مراجعة المستندات والعقود والنماذج الطبية.'),
  tr('تنظيم العلاقة بين الطبيب والمحامي عبر ملفات إلكترونية آمنة.'),
  tr('باقات تناسب الأطباء المستقلين والعاملين في المؤسسات الطبية.'),
  tr('شبكة من المحامين المتخصصين في المسؤولية الطبية والصحية.'),
];

const AUDIENCE = [
  tr('الأطباء العامّون'),
  tr('الأطباء الاختصاصيون والاستشاريون'),
  tr('أطباء الأسنان'),
  tr('أطباء الجراحة والتخصصات التداخلية'),
  tr('أطباء العيادات الخاصة'),
  tr('أصحاب العيادات والمراكز الطبية'),
  tr('الأطباء العاملون في المستشفيات والمراكز الطبية'),
  tr('المنشآت الطبية التي ترغب بعضويات لأطبائها (قريباً)'),
];

export function AboutPage() {
  const { settings } = useSettings();
  return (
    <>
      <PageHero
        eyebrow={tr('من نحن')}
        title={tr('شريكك القانوني في الممارسة الطبية')}
        lead={tr('MedLaw منصة إلكترونية أردنية متخصصة في تقديم وإدارة خدمات الحماية القانونية للممارسين الصحيين، عبر نظام عضويات يتيح الاستشارات والخدمات الوقائية وفتح الملفات القانونية والوصول إلى محامين متخصصين.')}
      />
      <section className="section">
        <div className="container cols">
          <div className="col-main stack" style={{ gap: 16 }}>
            <h2 className="section-title" style={{ fontSize: 26 }}>
              {tr('كيف نعمل')}</h2>
            <p className="text-2" style={{ lineHeight: 1.9 }}>
              {tr('تدير {0} المنصة الإلكترونية والعضويات والطلبات وخدمة العملاء، بينما تُقدَّم الخدمات القانونية من خلال شبكة من المحامين الأردنيين المرخّصين المتخصصين في المسؤولية الطبية والقضايا الجزائية والمهنية، وفق الاتفاقيات والوكالات القانونية اللازمة. المحامي مستقل مهنياً ويتولى الدفاع وفق القانون ومصلحة موكّله.', { 0: settings.companyName || 'MedLaw' })}</p>
            <h3 style={{ fontSize: 19 }}>{tr('أهدافنا')}</h3>
            <Bullets items={GOALS} />
          </div>
          <aside className="col-side">
            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title">{tr('لمن صُمّمت MedLaw؟')}</h2>
              <Bullets items={AUDIENCE} icon="user" />
            </section>
            <section className="card stack" style={{ gap: 8 }}>
              <h2 className="card-title">{tr('التزاماتنا')}</h2>
              <p className="small text-2" style={{ lineHeight: 1.8 }}>
                {tr('السرية وفحص تعارض المصالح قبل أي مشاركة، وصلاحيات دقيقة، وسجل إجراءات غير قابل للتعديل، والالتزام بقانون حماية البيانات الشخصية الأردني رقم 24 لسنة 2023.')}</p>
              {settings.companyRegistration && <p className="xsmall muted">{tr('السجل التجاري: {0}', { 0: settings.companyRegistration })}</p>}
            </section>
          </aside>
        </div>
      </section>
      <section className="section section-alt">
        <div className="container">
          <SectionHead eyebrow={tr('لماذا MedLaw')} title={tr('أكثر من موقع محاماة تقليدي')} />
          <BenefitsGrid />
        </div>
      </section>
      <CtaBand />
    </>
  );
}

/* ---------------- خدماتنا ---------------- */

export function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow={tr('خدماتنا')}
        title={tr('وقاية قبل المشكلة، ودفاع متخصص عند حدوثها')}
        lead={tr('استشارات قانونية، ومراجعة للعقود والمستندات الطبية، ودفاع قانوني عند الشكاوى والاستدعاءات والمساءلة الجزائية — من حساب واحد.')}
      />
      <section className="section">
        <div className="container">
          <ServicesBento />
        </div>
      </section>
      <section className="section section-alt">
        <div className="container cards-3">
          {(
            [
              ['shield', tr('الدفاع القانوني'), tr('ملف قانوني برقم مرجعي مستقل، وفحص تعارض المصالح، وتكليف محامٍ مختص بعد قبول الملف.'), '/legal-protection'],
              ['chat', tr('الاستشارات القانونية'), tr('رد مكتوب أو جلسة مرئية حسب الباقة، مع تسجيل تاريخ الرد ومدة الاستشارة.'), '/consultations'],
              ['fileText', tr('مراجعة المستندات'), tr('ترفع المستند ويعيده المحامي بملاحظاته أو بنسخة معدّلة، مع حفظ كل نسخة وتاريخها.'), '/consultations#documents'],
            ] as Array<[IconName, string, string, string]>
          ).map(([icon, title, text, to]) => (
            <article key={title} className="benefit">
              <span className="icon-circle">
                <Icon name={icon} size={22} />
              </span>
              <h3 style={{ fontSize: 18 }}>{title}</h3>
              <p className="text-2" style={{ fontSize: 15, lineHeight: 1.8 }}>
                {text}
              </p>
              <Link to={to} className="link-arrow small">
                {tr('التفاصيل ')}<Icon name="arrowLeft" size={16} />
              </Link>
            </article>
          ))}
        </div>
      </section>
      <section className="section">
        <div className="container">
          <UrgentStrip />
        </div>
      </section>
      <CtaBand />
    </>
  );
}

/* ---------------- الباقات ---------------- */

export function PackagesPage() {
  return (
    <>
      <PageHero eyebrow={tr('الباقات والاشتراكات')} title={tr('باقة لكل مرحلة من ممارستك')} lead={tr('اشتراك شهري أو سنوي، مع رصيد سنوي من الاستشارات ومراجعات المستندات، وخصم على الخدمات الإضافية غير المشمولة.')} />
      <section className="section">
        <div className="container stack" style={{ gap: 36 }}>
          <PackagesGrid showStages />
          <div className="cards-2">
            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title">{tr('ما الذي يشمله الاشتراك؟')}</h2>
              <Bullets
                items={[
                  tr('رصيد سنوي من الاستشارات ومراجعات المستندات يظهر في حسابك.'),
                  tr('فتح ملفات الدفاع القانوني وفق ضوابط الخدمة ومراحل التقاضي المشمولة في باقتك.'),
                  tr('خصم على الخدمات القانونية الإضافية غير المشمولة.'),
                  tr('التنبيهات وسجل الإجراءات ومركز المعرفة.'),
                ]}
              />
            </section>
            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title">{tr('ما الذي لا يشمله؟')}</h2>
              <Bullets
                icon="x"
                items={[
                  tr('ضمان نتيجة أي قضية.'),
                  tr('التعويضات أو الغرامات.'),
                  tr('الرسوم القضائية وأتعاب الخبراء والمصاريف غير المحددة صراحة في الباقة.'),
                  tr('الوقائع السابقة للاشتراك إلا بموافقة خاصة واتفاق مستقل.'),
                ]}
              />
            </section>
          </div>
          <p className="small text-2" style={{ textAlign: 'center' }}>
            {tr('الدفع عبر PayPal أو CliQ أو التحويل البنكي، وتصدر لك فاتورة إلكترونية. ')}<Link to="/refund-policy">{tr('سياسة الاسترداد')}</Link>
          </p>
        </div>
      </section>
      <section className="section section-alt">
        <div className="container">
          <SectionHead eyebrow={tr('أسئلة عن الاشتراك')} title={tr('قبل أن تشترك')} center />
          <FaqList limit={4} />
        </div>
      </section>
    </>
  );
}

/* ---------------- كيف تعمل ---------------- */

export function HowItWorksPage() {
  return (
    <>
      <PageHero eyebrow={tr('كيف تعمل MedLaw؟')} title={tr('من التسجيل إلى متابعة ملفك')} lead={tr('خطوات واضحة، وكل إجراء على ملفك مؤرّخ ومسجّل.')} />
      <section className="section">
        <div className="container">
          <StepsList />
        </div>
      </section>
      <section className="section section-alt">
        <div className="container cols">
          <div className="col-main stack" style={{ gap: 14 }}>
            <h2 className="section-title" style={{ fontSize: 26 }}>
              {tr('مسار طلب الدفاع القانوني')}</h2>
            <ol className="timeline">
              {STATUS_FLOW.defense.map((s) => (
                <li key={s} className="pending">
                  <span className="dot" />
                  <span className="step-title">{REQUEST_STATUS[s].label}</span>
                </li>
              ))}
            </ol>
          </div>
          <aside className="col-side">
            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title">{tr('بعد التسجيل')}</h2>
              <Bullets
                items={[
                  tr('نوثّق رقم هاتفك برمز تحقق.'),
                  tr('تراجع الإدارة رقم مزاولة المهنة وبياناتك قبل الاعتماد.'),
                  tr('تُفعَّل العضوية بعد تأكيد الدفع.'),
                  tr('تصلك التنبيهات قبل انتهاء العضوية أو الترخيص أو التأمين.'),
                ]}
              />
            </section>
          </aside>
        </div>
      </section>
      <CtaBand />
    </>
  );
}

/* ---------------- الحماية القانونية ---------------- */

export function LegalProtectionPage() {
  const links = useCtaLinks();
  const { settings } = useSettings();
  return (
    <>
      <PageHero
        eyebrow={tr('الحماية القانونية للأطباء')}
        title={tr('عند الشكوى أو الاستدعاء أو المساءلة، لست وحدك')}
        lead={tr('خدمة الدفاع القانوني هي الخدمة الأساسية في MedLaw: ملف إلكتروني آمن، وفحص تعارض المصالح، ومحامٍ مختص يتابع قضيتك.')}
      >
        <Link to={links.request('defense')} className="btn btn-bright btn-lg" style={{ marginTop: 20 }}>
          {tr('اطلب دفاعاً قانونياً')}</Link>
      </PageHero>
      <section className="section">
        <div className="container cols">
          <div className="col-main stack" style={{ gap: 14 }}>
            <h2 className="section-title" style={{ fontSize: 26 }}>
              {tr('متى تطلب الدفاع القانوني؟')}</h2>
            <Bullets
              items={[
                ...DEFENSE_CASES,
                tr('مساءلة جزائية مرتبطة بالممارسة الطبية'),
                tr('إجراء قانوني قد يؤدي إلى مساءلة الطبيب جزائياً'),
              ]}
            />
            <h3 style={{ fontSize: 19, marginTop: 10 }}>{tr('كيف يُعالَج طلبك')}</h3>
            <ol className="numbered">
              <li>{tr('تحدد نوع الواقعة والجهة التي أصدرت الإشعار وتاريخ الاستلام والموعد النهائي.')}</li>
              <li>{tr('تستلم رقم ملف مستقلاً، ونجري فحص تعارض المصالح ببيانات الأطراف فقط.')}</li>
              <li>{tr('بعد اجتياز الفحص ترفع المستندات التفصيلية بأمان.')}</li>
              <li>{tr('نتحقق من سريان العضوية والأهلية، ومن وجود تأمين أو تغطية من صندوق التأمين وإجراءات الإخطار.')}</li>
              <li>{tr('نكلّف المحامي المختص، وتُوقَّع الوكالة واتفاقية التمثيل.')}</li>
              <li>{tr('تتابع حالة الملف والتحديثات والمواعيد والجلسات من حسابك.')}</li>
            </ol>
          </div>
          <aside className="col-side">
            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title">{tr('ضوابط الخدمة')}</h2>
              <p className="small text-2" style={{ lineHeight: 1.8 }}>
                {settings.legal.defenseTerms}
              </p>
              <Alert kind="warning">{settings.legal.insuranceNotice}</Alert>
            </section>
          </aside>
        </div>
      </section>
      <section className="section section-alt">
        <div className="container">
          <UrgentStrip />
        </div>
      </section>
      <CtaBand />
    </>
  );
}

/* ---------------- الاستشارات ---------------- */

export function ConsultationsPage() {
  const links = useCtaLinks();
  const { settings } = useSettings();
  return (
    <>
      <PageHero eyebrow={tr('الاستشارات القانونية')} title={tr('إجابة محامٍ مختص على سؤالك المهني')} lead={settings.legal.consultationDefinition}>
        <Link to={links.consult} className="btn btn-bright btn-lg" style={{ marginTop: 20 }}>
          {tr('اطلب استشارة')}</Link>
      </PageHero>
      <section className="section">
        <div className="container cols">
          <div className="col-main stack" style={{ gap: 14 }}>
            <h2 className="section-title" style={{ fontSize: 26 }}>
              {tr('مجالات الاستشارات')}</h2>
            <Bullets items={LEGAL_AREAS} />
          </div>
          <aside className="col-side">
            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title">{tr('عند تقديم الاستشارة')}</h2>
              <Bullets
                items={[
                  tr('تحدد المجال القانوني وتكتب سؤالك.'),
                  tr('درجة الاستعجال: {0}.', { 0: Object.values(URGENCY).join(' / ') }),
                  tr('وسيلة الرد: {0} حسب الباقة.', { 0: Object.values(CONTACT_METHOD).join(' / ') }),
                  tr('ترفق مستندات عند الحاجة.'),
                  tr('يُسجَّل تاريخ التقديم والمحامي المكلّف وتاريخ الرد ومدة الاستشارة ورصيدك المتبقي.'),
                ]}
              />
            </section>
          </aside>
        </div>
      </section>
      <section className="section section-alt" id="documents">
        <div className="container cols">
          <div className="col-main stack" style={{ gap: 14 }}>
            <h2 className="section-title" style={{ fontSize: 26 }}>
              {tr('مراجعة المستندات والعقود')}</h2>
            <p className="text-2" style={{ lineHeight: 1.9 }}>
              {tr('ارفع المستند ليراجعه محامٍ مختص ويضيف ملاحظاته أو نسخة معدّلة عند الاتفاق. تُحفظ النسخة الأصلية والمعدّلة وتاريخ كل تعديل في ملفك.')}</p>
            <Bullets items={DOCUMENT_TYPES} icon="fileText" />
          </div>
          <aside className="col-side">
            <section className="card stack" style={{ gap: 8 }}>
              <h2 className="card-title">{tr('حدود المستند')}</h2>
              <p className="small text-2">
                {tr('حتى {0} صفحة وحجم {1} ميغابايت للمستند الواحد (PDF أو صورة أو Word).', { 0: settings.maxDocumentPages, 1: Math.min(settings.maxUploadMb, 20) })}</p>
            </section>
          </aside>
        </div>
      </section>
      <CtaBand />
    </>
  );
}

/* ---------------- المحامون ---------------- */

export function LawyersPublicPage() {
  return (
    <>
      <PageHero
        eyebrow={tr('المحامون المتخصصون')}
        title={tr('شبكة من المحامين الأردنيين المرخّصين')}
        lead={tr('محامون متخصصون في المسؤولية الطبية والقضايا الجزائية والمهنية، مستقلون مهنياً ويتولّون الدفاع وفق القانون ومصلحة موكّلهم.')}
      />
      <section className="section">
        <div className="container">
          <SpecialtyCards />
        </div>
      </section>
      <section className="section section-alt">
        <div className="container cards-2">
          <section className="card stack" style={{ gap: 10 }}>
            <h2 className="card-title">{tr('معايير الانضمام')}</h2>
            <Bullets
              items={[
                tr('عضوية سارية في نقابة المحامين الأردنيين، مع التحقق من الترخيص ومستنداته.'),
                tr('خبرة في المسؤولية الطبية أو القضايا الجزائية أو العقود الطبية.'),
                tr('الالتزام بالسرية وفحص تعارض المصالح قبل قبول أي توكيل.'),
                tr('استخدام لوحة المحامي لتوثيق كل إجراء وموعد على الملف.'),
              ]}
            />
          </section>
          <section className="card stack" style={{ gap: 10 }}>
            <h2 className="card-title">{tr('حماية بيانات الطبيب')}</h2>
            <Bullets
              items={[
                tr('لا يرى المحامي إلا الملفات المسندة إليه.'),
                tr('لا يُسند ملف الدفاع قبل اجتياز فحص تعارض المصالح.'),
                tr('كل فتح للمستندات وكل تعديل مسجّل في سجل تدقيق غير قابل للتعديل.'),
              ]}
            />
            <Link to="/contact?subject=lawyer" className="btn btn-outline" style={{ alignSelf: 'flex-start' }}>
              {tr('أنت محامٍ وتريد الانضمام؟ تواصل معنا')}</Link>
          </section>
        </div>
      </section>
      <CtaBand />
    </>
  );
}

/* ---------------- الأسئلة الشائعة ---------------- */

export function FaqPage() {
  return (
    <>
      <PageHero eyebrow={tr('الأسئلة الشائعة')} title={tr('إجابات واضحة قبل أن تسأل')} />
      <section className="section">
        <div className="container">
          <FaqList />
          <p className="small text-2" style={{ textAlign: 'center', marginTop: 24 }}>
            {tr('لم تجد إجابتك؟ ')}<Link to="/contact">{tr('تواصل معنا')}</Link>
          </p>
        </div>
      </section>
    </>
  );
}

/* ---------------- تواصل معنا ---------------- */

export function ContactPage() {
  const { settings } = useSettings();
  const { profile } = useAuth();
  const action = useAction();
  const [params] = useSearchParams();
  const preset = params.get('subject');
  const [sent, setSent] = useState(false);
  const [f, setF] = useState({
    name: profile?.fullName ?? '',
    email: profile?.email ?? '',
    phone: profile?.phone ?? '',
    subject: preset === 'lawyer' ? tr('انضمام محامٍ إلى الشبكة') : '',
    message: '',
    website: '', // honeypot
  });
  const set = (k: keyof typeof f, v: string) => setF((cur) => ({ ...cur, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (f.website) return setSent(true); // bots fill hidden fields
    if (!f.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) || f.message.trim().length < 10) {
      return action.setError(tr('أدخل اسمك وبريداً صحيحاً ورسالة لا تقل عن 10 أحرف.'));
    }
    const ok = await action.run(async () => {
      await submitMessage({ kind: 'contact', uid: profile?.uid ?? null, name: f.name, email: f.email, phone: f.phone, subject: f.subject.trim() || CONTACT_DEFAULT_SUBJECT, message: f.message });
      return true;
    });
    if (ok) setSent(true);
  };

  return (
    <>
      <PageHero eyebrow={tr('تواصل معنا')} title={tr('يسعدنا الرد على استفساراتك')} lead={tr('للاستفسارات العامة والعضويات المؤسسية وانضمام المحامين. للأسئلة القانونية الخاصة بك، اطلب استشارة من حسابك.')} />
      <section className="section">
        <div className="container cols">
          <div className="col-main">
            {sent ? (
              <Alert kind="success" title={tr('وصلتنا رسالتك')}>
                {tr('سنعود إليك عبر البريد أو الهاتف في أقرب وقت.')}</Alert>
            ) : (
              <form className="card stack" style={{ gap: 14 }} onSubmit={submit} noValidate>
                {action.error && <Alert kind="danger">{action.error}</Alert>}
                <div className="form-grid">
                  <Field label={tr('الاسم')} htmlFor="cname" required>
                    <input id="cname" className="input" value={f.name} onChange={(e) => set('name', e.target.value)} />
                  </Field>
                  <Field label={tr('البريد الإلكتروني')} htmlFor="cemail" required>
                    <input id="cemail" type="email" className="input ltr" value={f.email} onChange={(e) => set('email', e.target.value)} />
                  </Field>
                  <Field label={tr('الهاتف')} htmlFor="cphone">
                    <input id="cphone" className="input ltr" value={f.phone} onChange={(e) => set('phone', e.target.value)} />
                  </Field>
                  <Field label={tr('الموضوع')} htmlFor="csubject">
                    <input id="csubject" className="input" value={f.subject} onChange={(e) => set('subject', e.target.value)} />
                  </Field>
                  <Field label={tr('رسالتك')} htmlFor="cmsg" required className="span-all" hint={tr('لا ترسل معلومات طبية أو تفاصيل قضية عبر هذا النموذج.')}>
                    <textarea id="cmsg" className="textarea" value={f.message} onChange={(e) => set('message', e.target.value)} />
                  </Field>
                </div>
                <div className="hp" aria-hidden="true">
                  <label htmlFor="cweb">{tr('اترك هذا الحقل فارغاً')}</label>
                  <input id="cweb" tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => set('website', e.target.value)} />
                </div>
                <p className="xsmall muted">
                  {tr('بإرسال الرسالة توافق على معالجة بياناتك للرد عليك وفق ')}<Link to="/privacy">{tr('سياسة الخصوصية')}</Link>.
                </p>
                <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} disabled={action.busy}>
                  {action.busy ? tr('جارٍ الإرسال…') : tr('إرسال')}
                </button>
              </form>
            )}
          </div>
          <aside className="col-side">
            <section className="card stack" style={{ gap: 12 }}>
              <h2 className="card-title">{tr('بيانات التواصل')}</h2>
              {settings.contactPhone && (
                <a href={`tel:${settings.contactPhone.replace(/\s/g, '')}`} className="row" style={{ gap: 10 }}>
                  <Icon name="phone" size={18} />
                  <span className="ltr">{settings.contactPhone}</span>
                </a>
              )}
              {settings.contactEmail && (
                <a href={`mailto:${settings.contactEmail}`} className="row" style={{ gap: 10 }}>
                  <Icon name="mail" size={18} />
                  <span className="ltr">{settings.contactEmail}</span>
                </a>
              )}
              <span className="row" style={{ gap: 10 }}>
                <Icon name="pin" size={18} />
                {settings.address}
              </span>
            </section>
            <section className="card stack" style={{ gap: 8 }}>
              <h2 className="card-title">{tr('عضويات للمنشآت الطبية')}</h2>
              <p className="small text-2" style={{ lineHeight: 1.8 }}>
                {tr('نعمل على عضويات مؤسسية تتيح للعيادات والمراكز شراء عضويات لأطبائها وإدارة تجديداتهم، مع بقاء الملف القانوني لكل طبيب سرياً. راسلنا لتكون من أوائل المنضمين.')}</p>
            </section>
          </aside>
        </div>
      </section>
    </>
  );
}
