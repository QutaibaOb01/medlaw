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
import { CONTACT_METHOD, DOCUMENT_TYPES, LEGAL_AREAS, REQUEST_STATUS, STATUS_FLOW, URGENCY } from '../../lib/constants';
import { useAction } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';

function Bullets({ items, icon = 'check' }: { items: string[]; icon?: IconName }) {
  return (
    <ul className="feature-list">
      {items.map((t) => (
        <li key={t}>
          <span className="tick">
            <Icon name={icon} size={14} strokeWidth={3} />
          </span>
          {t}
        </li>
      ))}
    </ul>
  );
}

/* ---------------- من نحن ---------------- */

const GOALS = [
  'وسيلة إلكترونية سهلة وآمنة للحصول على خدمات قانونية متخصصة.',
  'وصول الطبيب إلى محامٍ متخصص عند مواجهة شكوى أو مساءلة أو قضية.',
  'استشارات قانونية وقائية تقلّل المخاطر المهنية.',
  'مراجعة المستندات والعقود والنماذج الطبية.',
  'تنظيم العلاقة بين الطبيب والمحامي عبر ملفات إلكترونية آمنة.',
  'باقات تناسب الأطباء المستقلين والعاملين في المؤسسات الطبية.',
  'شبكة من المحامين المتخصصين في المسؤولية الطبية والصحية.',
];

const AUDIENCE = [
  'الأطباء العامّون',
  'الأطباء الاختصاصيون والاستشاريون',
  'أطباء الأسنان',
  'أطباء الجراحة والتخصصات التداخلية',
  'أطباء العيادات الخاصة',
  'أصحاب العيادات والمراكز الطبية',
  'الأطباء العاملون في المستشفيات والمراكز الطبية',
  'المنشآت الطبية التي ترغب بعضويات لأطبائها (قريباً)',
];

export function AboutPage() {
  const { settings } = useSettings();
  return (
    <>
      <PageHero
        eyebrow="من نحن"
        title="شريكك القانوني في الممارسة الطبية"
        lead="MedLaw منصة إلكترونية أردنية متخصصة في تقديم وإدارة خدمات الحماية القانونية للممارسين الصحيين، عبر نظام عضويات يتيح الاستشارات والخدمات الوقائية وفتح الملفات القانونية والوصول إلى محامين متخصصين."
      />
      <section className="section">
        <div className="container cols">
          <div className="col-main stack" style={{ gap: 16 }}>
            <h2 className="section-title" style={{ fontSize: 26 }}>
              كيف نعمل
            </h2>
            <p className="text-2" style={{ lineHeight: 1.9 }}>
              تدير {settings.companyName || 'MedLaw'} المنصة الإلكترونية والعضويات والطلبات وخدمة العملاء، بينما تُقدَّم الخدمات القانونية من خلال
              شبكة من المحامين الأردنيين المرخّصين المتخصصين في المسؤولية الطبية والقضايا الجزائية والمهنية، وفق الاتفاقيات والوكالات القانونية
              اللازمة. المحامي مستقل مهنياً ويتولى الدفاع وفق القانون ومصلحة موكّله.
            </p>
            <h3 style={{ fontSize: 19 }}>أهدافنا</h3>
            <Bullets items={GOALS} />
          </div>
          <aside className="col-side">
            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title">لمن صُمّمت MedLaw؟</h2>
              <Bullets items={AUDIENCE} icon="user" />
            </section>
            <section className="card stack" style={{ gap: 8 }}>
              <h2 className="card-title">التزاماتنا</h2>
              <p className="small text-2" style={{ lineHeight: 1.8 }}>
                السرية وفحص تعارض المصالح قبل أي مشاركة، وصلاحيات دقيقة، وسجل إجراءات غير قابل للتعديل، والالتزام بقانون حماية البيانات
                الشخصية الأردني رقم 24 لسنة 2023.
              </p>
              {settings.companyRegistration && <p className="xsmall muted">السجل التجاري: {settings.companyRegistration}</p>}
            </section>
          </aside>
        </div>
      </section>
      <section className="section section-alt">
        <div className="container">
          <SectionHead eyebrow="لماذا MedLaw" title="أكثر من موقع محاماة تقليدي" />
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
        eyebrow="خدماتنا"
        title="وقاية قبل المشكلة، ودفاع متخصص عند حدوثها"
        lead="استشارات قانونية، ومراجعة للعقود والمستندات الطبية، ودفاع قانوني عند الشكاوى والاستدعاءات والمساءلة الجزائية — من حساب واحد."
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
              ['shield', 'الدفاع القانوني', 'ملف قانوني برقم مرجعي مستقل، وفحص تعارض المصالح، وتكليف محامٍ مختص بعد قبول الملف.', '/legal-protection'],
              ['chat', 'الاستشارات القانونية', 'رد مكتوب أو جلسة مرئية حسب الباقة، مع تسجيل تاريخ الرد ومدة الاستشارة.', '/consultations'],
              ['fileText', 'مراجعة المستندات', 'ترفع المستند ويعيده المحامي بملاحظاته أو بنسخة معدّلة، مع حفظ كل نسخة وتاريخها.', '/consultations#documents'],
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
                التفاصيل <Icon name="arrowLeft" size={16} />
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
      <PageHero eyebrow="الباقات والاشتراكات" title="باقة لكل مرحلة من ممارستك" lead="اشتراك شهري أو سنوي، مع رصيد سنوي من الاستشارات ومراجعات المستندات، وخصم على الخدمات الإضافية غير المشمولة." />
      <section className="section">
        <div className="container stack" style={{ gap: 36 }}>
          <PackagesGrid showStages />
          <div className="cards-2">
            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title">ما الذي يشمله الاشتراك؟</h2>
              <Bullets
                items={[
                  'رصيد سنوي من الاستشارات ومراجعات المستندات يظهر في حسابك.',
                  'فتح ملفات الدفاع القانوني وفق ضوابط الخدمة ومراحل التقاضي المشمولة في باقتك.',
                  'خصم على الخدمات القانونية الإضافية غير المشمولة.',
                  'التنبيهات وسجل الإجراءات ومركز المعرفة.',
                ]}
              />
            </section>
            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title">ما الذي لا يشمله؟</h2>
              <Bullets
                icon="x"
                items={[
                  'ضمان نتيجة أي قضية.',
                  'التعويضات أو الغرامات.',
                  'الرسوم القضائية وأتعاب الخبراء والمصاريف غير المحددة صراحة في الباقة.',
                  'الوقائع السابقة للاشتراك إلا بموافقة خاصة واتفاق مستقل.',
                ]}
              />
            </section>
          </div>
          <p className="small text-2" style={{ textAlign: 'center' }}>
            الدفع عبر PayPal أو CliQ أو التحويل البنكي، وتصدر لك فاتورة إلكترونية. <Link to="/refund-policy">سياسة الاسترداد</Link>
          </p>
        </div>
      </section>
      <section className="section section-alt">
        <div className="container">
          <SectionHead eyebrow="أسئلة عن الاشتراك" title="قبل أن تشترك" center />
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
      <PageHero eyebrow="كيف تعمل MedLaw؟" title="من التسجيل إلى متابعة ملفك" lead="خطوات واضحة، وكل إجراء على ملفك مؤرّخ ومسجّل." />
      <section className="section">
        <div className="container">
          <StepsList />
        </div>
      </section>
      <section className="section section-alt">
        <div className="container cols">
          <div className="col-main stack" style={{ gap: 14 }}>
            <h2 className="section-title" style={{ fontSize: 26 }}>
              مسار طلب الدفاع القانوني
            </h2>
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
              <h2 className="card-title">بعد التسجيل</h2>
              <Bullets
                items={[
                  'نوثّق رقم هاتفك برمز تحقق.',
                  'تراجع الإدارة رقم مزاولة المهنة وبياناتك قبل الاعتماد.',
                  'تُفعَّل العضوية بعد تأكيد الدفع.',
                  'تصلك التنبيهات قبل انتهاء العضوية أو الترخيص أو التأمين.',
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
        eyebrow="الحماية القانونية للأطباء"
        title="عند الشكوى أو الاستدعاء أو المساءلة، لست وحدك"
        lead="خدمة الدفاع القانوني هي الخدمة الأساسية في MedLaw: ملف إلكتروني آمن، وفحص تعارض المصالح، ومحامٍ مختص يتابع قضيتك."
      >
        <Link to={links.request('defense')} className="btn btn-bright btn-lg" style={{ marginTop: 20 }}>
          اطلب دفاعاً قانونياً
        </Link>
      </PageHero>
      <section className="section">
        <div className="container cols">
          <div className="col-main stack" style={{ gap: 14 }}>
            <h2 className="section-title" style={{ fontSize: 26 }}>
              متى تطلب الدفاع القانوني؟
            </h2>
            <Bullets
              items={[
                ...DEFENSE_CASES,
                'مساءلة جزائية مرتبطة بالممارسة الطبية',
                'إجراء قانوني قد يؤدي إلى مساءلة الطبيب جزائياً',
              ]}
            />
            <h3 style={{ fontSize: 19, marginTop: 10 }}>كيف يُعالَج طلبك</h3>
            <ol className="numbered">
              <li>تحدد نوع الواقعة والجهة التي أصدرت الإشعار وتاريخ الاستلام والموعد النهائي.</li>
              <li>تستلم رقم ملف مستقلاً، ونجري فحص تعارض المصالح ببيانات الأطراف فقط.</li>
              <li>بعد اجتياز الفحص ترفع المستندات التفصيلية بأمان.</li>
              <li>نتحقق من سريان العضوية والأهلية، ومن وجود تأمين أو تغطية من صندوق التأمين وإجراءات الإخطار.</li>
              <li>نكلّف المحامي المختص، وتُوقَّع الوكالة واتفاقية التمثيل.</li>
              <li>تتابع حالة الملف والتحديثات والمواعيد والجلسات من حسابك.</li>
            </ol>
          </div>
          <aside className="col-side">
            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title">ضوابط الخدمة</h2>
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
      <PageHero eyebrow="الاستشارات القانونية" title="إجابة محامٍ مختص على سؤالك المهني" lead={settings.legal.consultationDefinition}>
        <Link to={links.consult} className="btn btn-bright btn-lg" style={{ marginTop: 20 }}>
          اطلب استشارة
        </Link>
      </PageHero>
      <section className="section">
        <div className="container cols">
          <div className="col-main stack" style={{ gap: 14 }}>
            <h2 className="section-title" style={{ fontSize: 26 }}>
              مجالات الاستشارات
            </h2>
            <Bullets items={LEGAL_AREAS} />
          </div>
          <aside className="col-side">
            <section className="card stack" style={{ gap: 10 }}>
              <h2 className="card-title">عند تقديم الاستشارة</h2>
              <Bullets
                items={[
                  'تحدد المجال القانوني وتكتب سؤالك.',
                  `درجة الاستعجال: ${Object.values(URGENCY).join(' / ')}.`,
                  `وسيلة الرد: ${Object.values(CONTACT_METHOD).join(' / ')} حسب الباقة.`,
                  'ترفق مستندات عند الحاجة.',
                  'يُسجَّل تاريخ التقديم والمحامي المكلّف وتاريخ الرد ومدة الاستشارة ورصيدك المتبقي.',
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
              مراجعة المستندات والعقود
            </h2>
            <p className="text-2" style={{ lineHeight: 1.9 }}>
              ارفع المستند ليراجعه محامٍ مختص ويضيف ملاحظاته أو نسخة معدّلة عند الاتفاق. تُحفظ النسخة الأصلية والمعدّلة وتاريخ كل تعديل في ملفك.
            </p>
            <Bullets items={DOCUMENT_TYPES} icon="fileText" />
          </div>
          <aside className="col-side">
            <section className="card stack" style={{ gap: 8 }}>
              <h2 className="card-title">حدود المستند</h2>
              <p className="small text-2">
                حتى {settings.maxDocumentPages} صفحة وحجم {Math.min(settings.maxUploadMb, 20)} ميغابايت للمستند الواحد (PDF أو صورة أو Word).
              </p>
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
        eyebrow="المحامون المتخصصون"
        title="شبكة من المحامين الأردنيين المرخّصين"
        lead="محامون متخصصون في المسؤولية الطبية والقضايا الجزائية والمهنية، مستقلون مهنياً ويتولّون الدفاع وفق القانون ومصلحة موكّلهم."
      />
      <section className="section">
        <div className="container">
          <SpecialtyCards />
        </div>
      </section>
      <section className="section section-alt">
        <div className="container cards-2">
          <section className="card stack" style={{ gap: 10 }}>
            <h2 className="card-title">معايير الانضمام</h2>
            <Bullets
              items={[
                'عضوية سارية في نقابة المحامين الأردنيين، مع التحقق من الترخيص ومستنداته.',
                'خبرة في المسؤولية الطبية أو القضايا الجزائية أو العقود الطبية.',
                'الالتزام بالسرية وفحص تعارض المصالح قبل قبول أي توكيل.',
                'استخدام لوحة المحامي لتوثيق كل إجراء وموعد على الملف.',
              ]}
            />
          </section>
          <section className="card stack" style={{ gap: 10 }}>
            <h2 className="card-title">حماية بيانات الطبيب</h2>
            <Bullets
              items={[
                'لا يرى المحامي إلا الملفات المسندة إليه.',
                'لا يُسند ملف الدفاع قبل اجتياز فحص تعارض المصالح.',
                'كل فتح للمستندات وكل تعديل مسجّل في سجل تدقيق غير قابل للتعديل.',
              ]}
            />
            <Link to="/contact?subject=lawyer" className="btn btn-outline" style={{ alignSelf: 'flex-start' }}>
              أنت محامٍ وتريد الانضمام؟ تواصل معنا
            </Link>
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
      <PageHero eyebrow="الأسئلة الشائعة" title="إجابات واضحة قبل أن تسأل" />
      <section className="section">
        <div className="container">
          <FaqList />
          <p className="small text-2" style={{ textAlign: 'center', marginTop: 24 }}>
            لم تجد إجابتك؟ <Link to="/contact">تواصل معنا</Link>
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
    subject: preset === 'lawyer' ? 'انضمام محامٍ إلى الشبكة' : '',
    message: '',
    website: '', // honeypot
  });
  const set = (k: keyof typeof f, v: string) => setF((cur) => ({ ...cur, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (f.website) return setSent(true); // bots fill hidden fields
    if (!f.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) || f.message.trim().length < 10) {
      return action.setError('أدخل اسمك وبريداً صحيحاً ورسالة لا تقل عن 10 أحرف.');
    }
    const ok = await action.run(async () => {
      await submitMessage({ kind: 'contact', uid: profile?.uid ?? null, name: f.name, email: f.email, phone: f.phone, subject: f.subject || 'استفسار عام', message: f.message });
      return true;
    });
    if (ok) setSent(true);
  };

  return (
    <>
      <PageHero eyebrow="تواصل معنا" title="يسعدنا الرد على استفساراتك" lead="للاستفسارات العامة والعضويات المؤسسية وانضمام المحامين. للأسئلة القانونية الخاصة بك، اطلب استشارة من حسابك." />
      <section className="section">
        <div className="container cols">
          <div className="col-main">
            {sent ? (
              <Alert kind="success" title="وصلتنا رسالتك">
                سنعود إليك عبر البريد أو الهاتف في أقرب وقت.
              </Alert>
            ) : (
              <form className="card stack" style={{ gap: 14 }} onSubmit={submit} noValidate>
                {action.error && <Alert kind="danger">{action.error}</Alert>}
                <div className="form-grid">
                  <Field label="الاسم" htmlFor="cname" required>
                    <input id="cname" className="input" value={f.name} onChange={(e) => set('name', e.target.value)} />
                  </Field>
                  <Field label="البريد الإلكتروني" htmlFor="cemail" required>
                    <input id="cemail" type="email" className="input ltr" value={f.email} onChange={(e) => set('email', e.target.value)} />
                  </Field>
                  <Field label="الهاتف" htmlFor="cphone">
                    <input id="cphone" className="input ltr" value={f.phone} onChange={(e) => set('phone', e.target.value)} />
                  </Field>
                  <Field label="الموضوع" htmlFor="csubject">
                    <input id="csubject" className="input" value={f.subject} onChange={(e) => set('subject', e.target.value)} />
                  </Field>
                  <Field label="رسالتك" htmlFor="cmsg" required className="span-all" hint="لا ترسل معلومات طبية أو تفاصيل قضية عبر هذا النموذج.">
                    <textarea id="cmsg" className="textarea" value={f.message} onChange={(e) => set('message', e.target.value)} />
                  </Field>
                </div>
                <div className="hp" aria-hidden="true">
                  <label htmlFor="cweb">اترك هذا الحقل فارغاً</label>
                  <input id="cweb" tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => set('website', e.target.value)} />
                </div>
                <p className="xsmall muted">
                  بإرسال الرسالة توافق على معالجة بياناتك للرد عليك وفق <Link to="/privacy">سياسة الخصوصية</Link>.
                </p>
                <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} disabled={action.busy}>
                  {action.busy ? 'جارٍ الإرسال…' : 'إرسال'}
                </button>
              </form>
            )}
          </div>
          <aside className="col-side">
            <section className="card stack" style={{ gap: 12 }}>
              <h2 className="card-title">بيانات التواصل</h2>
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
              <h2 className="card-title">عضويات للمنشآت الطبية</h2>
              <p className="small text-2" style={{ lineHeight: 1.8 }}>
                نعمل على عضويات مؤسسية تتيح للعيادات والمراكز شراء عضويات لأطبائها وإدارة تجديداتهم، مع بقاء الملف القانوني لكل طبيب سرياً. راسلنا
                لتكون من أوائل المنضمين.
              </p>
            </section>
          </aside>
        </div>
      </section>
    </>
  );
}
