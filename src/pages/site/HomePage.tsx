import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Icon, type IconName } from '../../components/Icon';
import {
  BenefitsGrid,
  CtaBand,
  FaqList,
  LatestArticles,
  PackagesGrid,
  SectionHead,
  ServicesBento,
  SpecialtyCards,
  StepsList,
  UrgentStrip,
  useCtaLinks,
} from '../../components/site/Sections';
import { listPackages } from '../../lib/api/core';
import { useLoad } from '../../lib/hooks';
import { tr } from '../../lib/i18n';

function Ring({ value, max, color, track }: { value: number; max: number; color: string; track: string }) {
  const c = 2 * Math.PI * 26;
  const dash = max > 0 ? (value / max) * c : 0;
  return (
    <div className="ring">
      <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
        <circle cx="32" cy="32" r="26" fill="none" stroke={track} strokeWidth="7" />
        <circle
          cx="32"
          cy="32"
          r="26"
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          transform="rotate(-90 32 32)"
        />
      </svg>
      <span>{value}</span>
    </div>
  );
}

const TRUST: Array<[IconName, string]> = [
  ['user', tr('محامون أردنيون مرخّصون')],
  ['userCheck', tr('فحص تعارض المصالح قبل أي مشاركة')],
  ['lock', tr('تشفير الملفات وصلاحيات دقيقة')],
  ['clock', tr('متابعة حالة ملفك أولاً بأول')],
];

export function HomePage() {
  const location = useLocation();
  const links = useCtaLinks();
  const packages = useLoad(() => listPackages({ fallback: true }), []);
  const from = Math.min(...(packages.data ?? []).filter((p) => p.cycles.includes('monthly')).map((p) => p.monthlyPrice));

  useEffect(() => {
    const section = (location.state as { section?: string } | null)?.section;
    if (section) document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.state]);

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="container">
          <div className="hero-copy">
            <p className="hero-eyebrow">{tr('MedLaw — شريكك القانوني في الممارسة الطبية')}</p>
            <h1>
              {tr('مارس مهنتك بثقة،')}<br />
              {tr('وحمايتك القانونية معنا')}</h1>
            <p className="hero-lead">
              {tr('استشارات قانونية، ومراجعة للعقود والمستندات، ودفاع متخصص عند الشكاوى والمساءلات — عبر شبكة من المحامين الأردنيين المرخّصين، ومن حساب واحد.')}</p>
            <div className="row">
              <Link to={links.subscribe()} className="btn btn-bright btn-lg">
                {tr('اشترك الآن')}</Link>
              <Link to={links.consult} className="btn btn-outline-light btn-lg">
                {tr('اطلب استشارة')}</Link>
            </div>
            <p className="hero-note">{tr('{0}ترقية في أي وقت من حسابك', { 0: Number.isFinite(from) ? tr('باقات تبدأ من {0} دنانير شهرياً · ', { 0: from }) : '' })}</p>
          </div>

          <div className="hero-card" aria-label={tr('معاينة من حساب الطبيب')}>
            <div className="row row-between">
              <div className="row" style={{ gap: 12 }}>
                <span className="icon-circle" style={{ background: 'var(--sky-2)', color: 'var(--navy)', fontWeight: 700 }}>
                  {tr('د')}</span>
                <div>
                  <p className="xsmall muted">{tr('معاينة من حساب الطبيب')}</p>
                  <p style={{ fontWeight: 600 }}>{tr('رصيدك من الخدمات')}</p>
                </div>
              </div>
              <span className="badge badge-teal">{tr('باقة PLUS')}</span>
            </div>
            <div className="row" style={{ gap: 12 }}>
              <div className="ring-card">
                <Ring value={3} max={4} color="#14A7A0" track="#E3F6F5" />
                <div>
                  <p className="small bold">{tr('الاستشارات')}</p>
                  <p className="xsmall muted">{tr('3 متبقية من 4')}</p>
                </div>
              </div>
              <div className="ring-card">
                <Ring value={2} max={3} color="#2D7DD2" track="#DCEFFC" />
                <div>
                  <p className="small bold">{tr('مراجعة المستندات')}</p>
                  <p className="xsmall muted">{tr('2 متبقية من 3')}</p>
                </div>
              </div>
            </div>
            <span className="btn btn-danger btn-block" style={{ borderRadius: 14, minHeight: 52, pointerEvents: 'none' }} aria-hidden="true">
              <Icon name="alert" />
              {tr('طلب مساعدة قانونية عاجلة')}</span>
            <div className="row" style={{ gap: 10 }} aria-hidden="true">
              <span className="mini-action">
                <Icon name="chat" />
                {tr('استشارة جديدة')}</span>
              <span className="mini-action">
                <Icon name="file" />
                {tr('مراجعة مستند')}</span>
              <span className="mini-action">
                <Icon name="shield" />
                {tr('طلب دفاع')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Trust strip ---------- */}
      <section className="trust" aria-label={tr('لماذا يثق بنا الأطباء')}>
        <ul className="container">
          {TRUST.map(([icon, text]) => (
            <li key={text}>
              <span className="icon-circle" style={{ width: 40, height: 40 }}>
                <Icon name={icon} />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Services ---------- */}
      <section className="section" id="services">
        <div className="container">
          <SectionHead eyebrow={tr('خدماتنا')} title={tr('وقاية قبل المشكلة، ودفاع متخصص عند حدوثها')} />
          <ServicesBento />
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="section section-alt" id="how">
        <div className="container">
          <SectionHead eyebrow={tr('كيف تعمل MedLaw؟')} title={tr('من التسجيل إلى متابعة ملفك في أربع خطوات')} />
          <StepsList />
        </div>
      </section>

      {/* ---------- Packages ---------- */}
      <section className="section" id="packages">
        <div className="container stack" style={{ gap: 36 }}>
          <SectionHead eyebrow={tr('الباقات والاشتراكات')} title={tr('باقة لكل مرحلة من ممارستك')} center />
          <PackagesGrid />
          <UrgentStrip />
        </div>
      </section>

      {/* ---------- Benefits ---------- */}
      <section className="section section-alt">
        <div className="container">
          <SectionHead eyebrow={tr('مزايا العضوية')} title={tr('مصمّمة حول احتياجات الطبيب')} />
          <BenefitsGrid />
        </div>
      </section>

      {/* ---------- Lawyers ---------- */}
      <section className="section" id="lawyers">
        <div className="container">
          <SectionHead
            eyebrow={tr('شبكة المحامين')}
            title={tr('محامون أردنيون متخصصون في القضايا الطبية')}
            lead={tr('محامون مرخّصون متخصصون في المسؤولية الطبية والقضايا الجزائية والمهنية، يتولّون الدفاع باستقلال مهني تام ووفق مصلحة موكّلهم، ويُكلَّفون بعد فحص تعارض المصالح وتوقيع الوكالة.')}
          />
          <SpecialtyCards />
          <Link to="/lawyers" className="link-arrow" style={{ marginTop: 20 }}>
            {tr('تعرّف على شبكة المحامين ')}<Icon name="arrowLeft" size={18} />
          </Link>
        </div>
      </section>

      {/* ---------- Knowledge ---------- */}
      <section className="section section-alt" id="knowledge">
        <div className="container">
          <SectionHead eyebrow={tr('مركز المعرفة')} title={tr('اعرف حقوقك قبل أن تحتاجها')} />
          <LatestArticles />
          <Link to="/knowledge" className="link-arrow" style={{ marginTop: 8 }}>
            {tr('كل الأدلة والمقالات ')}<Icon name="arrowLeft" size={18} />
          </Link>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="section" id="faq">
        <div className="container">
          <SectionHead eyebrow={tr('الأسئلة الشائعة')} title={tr('أسئلة يطرحها الأطباء قبل الاشتراك')} center />
          <FaqList limit={6} />
          <p style={{ textAlign: 'center', marginTop: 20 }}>
            <Link to="/faq" className="link-arrow">
              {tr('كل الأسئلة ')}<Icon name="arrowLeft" size={18} />
            </Link>
          </p>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
