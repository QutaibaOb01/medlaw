import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import heroPhoto from '../../assets/images/gavel-stethoscope.jpg';
import { listArticles } from '../../lib/api/content';
import { listPackages } from '../../lib/api/core';
import { homeFor, useAuth } from '../../lib/auth';
import { formatDate } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import type { BillingCycle, Package } from '../../lib/types';
import { Icon, type IconName } from '../Icon';

/** Where "subscribe" / "ask for a consultation" should lead, depending on who is looking. */
export function useCtaLinks() {
  const { profile } = useAuth();
  const subscribe = (pkg?: Package, cycle?: BillingCycle) => {
    const qs = pkg ? `?package=${pkg.id}&cycle=${cycle ?? 'monthly'}` : '';
    if (profile?.role === 'doctor') return `/doctor/membership${qs}`;
    if (profile) return homeFor(profile.role);
    return `/register${qs}`;
  };
  const consult = profile?.role === 'doctor' ? '/doctor/requests/new/consultation' : profile ? homeFor(profile.role) : '/register';
  const request = (type: 'defense' | 'urgent' | 'document_review') =>
    profile?.role === 'doctor' ? `/doctor/requests/new/${type}` : profile ? homeFor(profile.role) : type === 'urgent' ? '/login' : '/register';
  return { subscribe, consult, request };
}

export function PageHero({ eyebrow, title, lead, children }: { eyebrow: string; title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <section className="page-hero">
      <div className="container">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {lead && <p className="page-hero-lead">{lead}</p>}
        {children}
      </div>
    </section>
  );
}

export function SectionHead({ eyebrow, title, lead, center }: { eyebrow: string; title: string; lead?: ReactNode; center?: boolean }) {
  return (
    <div className={`section-head ${center ? 'center' : ''}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="section-title">{title}</h2>
      {lead && <p className="section-lead">{lead}</p>}
    </div>
  );
}

/* ---------------- Services ---------------- */

export const DEFENSE_CASES = ['شكوى مرتبطة بممارسة المهنة', 'بلاغ أو ادعاء بخطأ طبي', 'استدعاء من جهة تحقيق أو رسمية', 'دعوى جزائية أمام المحاكم النظامية'];

export function ServicesBento() {
  const links = useCtaLinks();
  return (
    <div className="bento">
      <article className="bento-feature" id="defense">
        <img src={heroPhoto} alt="مطرقة قاضٍ وسماعة طبيب على خلفية زرقاء" />
        <div className="inner">
          <div className="stack" style={{ gap: 14 }}>
            <p style={{ color: 'var(--teal-light)', fontWeight: 600, fontSize: 14 }}>الخدمة الأساسية</p>
            <h3 style={{ fontSize: 30, lineHeight: 1.35 }}>الدفاع القانوني</h3>
            <p style={{ color: 'var(--on-dark)', fontSize: 17, lineHeight: 1.8, maxWidth: 540 }}>
              عند تلقيك شكوى أو استدعاء أو مواجهتك مساءلة جزائية مرتبطة بممارستك، نفتح لك ملفاً ونكلّف محامياً مختصاً بعد قبول الطلب.
            </p>
          </div>
          <ul className="check-list" style={{ color: '#E3EAF3' }}>
            {DEFENSE_CASES.map((t) => (
              <li key={t}>
                <Icon name="check" size={18} strokeWidth={2.4} className="teal-icon" />
                {t}
              </li>
            ))}
          </ul>
          <Link to={links.request('defense')} className="btn btn-bright" style={{ alignSelf: 'flex-start', minHeight: 52 }}>
            اطلب دفاعاً قانونياً
          </Link>
        </div>
      </article>
      <div className="bento-side">
        <article className="bento-tile wide">
          <span className="tile-icon">
            <Icon name="chat" size={24} />
          </span>
          <h3 style={{ fontSize: 21 }}>الاستشارات القانونية</h3>
          <p className="text-2">حدّد المجال القانوني ودرجة الاستعجال، واحصل على رد محامٍ مختص كتابياً أو عبر جلسة مرئية حسب باقتك.</p>
          <Link to="/consultations" className="link-arrow" style={{ alignSelf: 'flex-start' }}>
            تعرّف على الاستشارات <Icon name="arrowLeft" size={18} />
          </Link>
        </article>
        <article className="bento-tile tint">
          <span className="tile-icon">
            <Icon name="fileText" size={24} />
          </span>
          <h3 style={{ fontSize: 20 }}>مراجعة المستندات</h3>
          <p className="text-2 small">عقود العمل والشراكة، ونماذج الموافقة المستنيرة وسياسات العيادة — مع حفظ النسخة الأصلية والمعدّلة.</p>
        </article>
        <article className="bento-tile">
          <span className="tile-icon">
            <Icon name="book" size={24} />
          </span>
          <h3 style={{ fontSize: 20 }}>مركز المعرفة</h3>
          <p className="text-2 small">أدلة ومقالات ونماذج وقوائم تحقق قابلة للتحميل.</p>
          <Link to="/knowledge" className="link-arrow small" style={{ alignSelf: 'flex-start' }}>
            تصفّح <Icon name="arrowLeft" size={16} />
          </Link>
        </article>
      </div>
    </div>
  );
}

/* ---------------- How it works ---------------- */

export const STEPS: Array<[string, string]> = [
  ['أنشئ حسابك', 'سجّل بياناتك المهنية ورقم مزاولة المهنة، وأكّد رقم هاتفك برمز تحقق.'],
  ['اختر باقتك', 'ادفع إلكترونياً أو عبر CliQ أو التحويل البنكي، وتُفعَّل عضويتك بعد مراجعة بياناتك.'],
  ['قدّم طلبك', 'استشارة أو مراجعة مستند أو طلب دفاع، بعد فحص تعارض المصالح.'],
  ['تابع ملفك', 'حالة الملف والمواعيد وتحديثات المحامي، كلها في حسابك مع تنبيهات فورية.'],
];

export function StepsList() {
  return (
    <ol className="steps">
      {STEPS.map(([title, text], i) => (
        <li key={title}>
          <span className="step-num latin">{String(i + 1).padStart(2, '0')}</span>
          <h3 style={{ fontSize: 19 }}>{title}</h3>
          <p className="text-2" style={{ fontSize: 15, lineHeight: 1.8 }}>
            {text}
          </p>
        </li>
      ))}
    </ol>
  );
}

/* ---------------- Packages ---------------- */

export function PackagesGrid({ showStages = false }: { showStages?: boolean }) {
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const packages = useLoad(() => listPackages({ fallback: true }), []);
  const { settings } = useSettings();
  const links = useCtaLinks();
  const list = (packages.data ?? []).filter((p) => p.cycles.includes(cycle));

  return (
    <div className="stack" style={{ gap: 28 }}>
      <div className="center-row">
        <div className="segmented" role="group" aria-label="مدة الاشتراك">
          <button type="button" aria-pressed={cycle === 'monthly'} onClick={() => setCycle('monthly')}>
            شهري
          </button>
          <button type="button" aria-pressed={cycle === 'annual'} onClick={() => setCycle('annual')}>
            سنوي
          </button>
        </div>
      </div>
      <div className="pricing">
        {list.map((pkg) => (
          <article key={pkg.id} className={`price-card ${pkg.highlighted ? 'featured' : ''}`}>
            <div>
              <div className="row row-between">
                <h3 className="latin" style={{ fontSize: 18, letterSpacing: '0.06em' }}>
                  {pkg.code}
                </h3>
                {pkg.highlighted && <span className="badge badge-teal">موصى بها</span>}
              </div>
              <p className="muted small">{pkg.tagline}</p>
            </div>
            <p className="price">
              <strong>{cycle === 'monthly' ? pkg.monthlyPrice : pkg.annualPrice}</strong>
              <span className="text-2">دينار / {cycle === 'monthly' ? 'شهرياً' : 'سنوياً'}</span>
            </p>
            <ul className="feature-list">
              {pkg.features.map((f) => (
                <li key={f}>
                  <span className="tick">
                    <Icon name="check" size={14} strokeWidth={3} />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
            {showStages && pkg.coveredStages.length > 0 && (
              <div className="stages">
                <p className="xsmall bold">مراحل التقاضي المشمولة</p>
                <ul>
                  {pkg.coveredStages.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            <Link to={links.subscribe(pkg, cycle)} className={`btn btn-block ${pkg.highlighted ? 'btn-primary' : 'btn-outline'}`} style={{ minHeight: 52 }}>
              اشترك في {pkg.code}
            </Link>
          </article>
        ))}
      </div>
      <p className="muted small" style={{ textAlign: 'center' }}>
        {settings.legal.packagesNote}
      </p>
    </div>
  );
}

export function UrgentStrip() {
  const { settings } = useSettings();
  const links = useCtaLinks();
  return (
    <div className="urgent-strip">
      <span className="urgent-icon">
        <Icon name="alert" size={26} />
      </span>
      <div className="grow" style={{ flex: '1 1 420px' }}>
        <h3 style={{ fontSize: 19 }}>طلب مساعدة قانونية عاجلة</h3>
        <p className="text-2" style={{ fontSize: 15 }}>
          بلاغ أولي سريع من حسابك ليتواصل معك الفريق القانوني. {settings.legal.urgentDisclaimer}
        </p>
      </div>
      <Link to={links.request('urgent')} className="btn btn-danger" style={{ minHeight: 52 }}>
        إرسال بلاغ عاجل
      </Link>
    </div>
  );
}

/* ---------------- Benefits ---------------- */

export const BENEFITS: Array<[IconName, string, string]> = [
  ['folder', 'الملف القانوني الموحّد', 'استشاراتك ومستنداتك وقضاياك وسجل التواصل والمواعيد في مكان واحد.'],
  ['bell', 'التنبيه المبكر', 'قبل انتهاء العضوية أو الترخيص أو التأمين، وعند الجلسات والمستندات الناقصة.'],
  ['clock', 'سجل إجراءات موثّق', 'كل إجراء على ملفك مؤرّخ ومسجّل باسم من قام به، ولا يمكن تعديله.'],
  ['chart', 'رصيد خدمات واضح', 'عدد الاستشارات والمراجعات المستخدمة والمتبقية أمامك دائماً.'],
  ['userCheck', 'فحص تعارض المصالح', 'قبل مشاركة أي تفاصيل سرية أو مستندات قضية.'],
  ['lock', 'خصوصية وأمان', 'تشفير وصلاحيات دقيقة والتزام بقانون حماية البيانات الشخصية الأردني.'],
];

export function BenefitsGrid() {
  return (
    <div className="cards-3">
      {BENEFITS.map(([icon, title, text]) => (
        <div key={title} className="benefit">
          <span className="icon-circle">
            <Icon name={icon} size={22} />
          </span>
          <h3 style={{ fontSize: 18 }}>{title}</h3>
          <p className="text-2" style={{ fontSize: 15, lineHeight: 1.8 }}>
            {text}
          </p>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Lawyers ---------------- */

export const SPECIALTY_CARDS: Array<[IconName, string, string]> = [
  ['shield', 'المسؤولية الطبية', 'الشكاوى وادعاءات الخطأ الطبي أمام اللجان والجهات المختصة.'],
  ['briefcase', 'القضايا الجزائية والتحقيقات', 'الاستدعاءات والمساءلة الجزائية والدعاوى أمام المحاكم النظامية.'],
  ['fileText', 'العقود والامتثال', 'عقود العمل والشراكة والتراخيص ونماذج الموافقة المستنيرة.'],
];

export function SpecialtyCards() {
  return (
    <div className="cards-3">
      {SPECIALTY_CARDS.map(([icon, title, text]) => (
        <div key={title} className="lawyer-card">
          <span className="avatar">
            <Icon name={icon} size={32} strokeWidth={1.6} />
          </span>
          <h3 style={{ fontSize: 18 }}>{title}</h3>
          <p className="text-2 small" style={{ lineHeight: 1.8 }}>
            {text}
          </p>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Knowledge ---------------- */

export function LatestArticles({ limit = 3 }: { limit?: number }) {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const scope = profile?.status === 'active' ? 'members' : 'public';
  const articles = useLoad(() => listArticles({ scope }), [scope]);
  const items = (articles.data ?? []).slice(0, limit);
  return (
    <>
      {items.length === 0 ? (
        <p className="muted">{articles.loading ? 'جارٍ التحميل…' : 'تُنشر الأدلة والمقالات قريباً.'}</p>
      ) : (
        <div className="cards-3">
          {items.map((a) => (
            <Link key={a.id} to={`/knowledge/${a.id}`} className="article-card" style={{ color: 'inherit', textDecoration: 'none' }}>
              <span className="badge badge-blue" style={{ alignSelf: 'flex-start' }}>
                {a.category}
              </span>
              <h3 style={{ fontSize: 19, lineHeight: 1.55 }}>{a.title}</h3>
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
      <p className="muted small" style={{ marginTop: 20 }}>
        {settings.legal.educationalDisclaimer}
      </p>
    </>
  );
}

/* ---------------- FAQ ---------------- */

export function FaqList({ limit }: { limit?: number }) {
  const { settings } = useSettings();
  const items = limit ? settings.faq.slice(0, limit) : settings.faq;
  return (
    <div className="faq">
      {items.map(({ q, a }, i) => (
        <details key={q} open={i === 0}>
          <summary>
            {q}
            <span className="faq-icon" aria-hidden="true">
              <Icon name="plus" size={16} strokeWidth={2.4} />
            </span>
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}

/* ---------------- CTA ---------------- */

export function CtaBand() {
  const links = useCtaLinks();
  const packages = useLoad(() => listPackages({ fallback: true }), []);
  const from = Math.min(...(packages.data ?? []).filter((p) => p.cycles.includes('monthly')).map((p) => p.monthlyPrice));
  return (
    <section style={{ paddingBottom: 80 }}>
      <div className="container">
        <div className="cta-band">
          <div className="grow" style={{ flex: '1 1 420px' }}>
            <h2 style={{ fontSize: 'clamp(24px, 2.6vw, 34px)', lineHeight: 1.4 }}>
              {Number.isFinite(from) ? `ابدأ عضويتك اليوم بـ ${from} دنانير شهرياً` : 'ابدأ عضويتك اليوم'}
            </h2>
            <p style={{ color: '#E0F4F3', fontSize: 17 }}>وتعامل مع أي تحدٍّ قانوني في ممارستك بثقة.</p>
          </div>
          <div className="row">
            <Link to={links.subscribe()} className="btn btn-white btn-lg">
              اشترك الآن
            </Link>
            <Link to={links.consult} className="btn btn-outline-light btn-lg">
              اطلب استشارة
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
