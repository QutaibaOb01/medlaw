import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { DemoBar } from '../components/DemoBar';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { homeFor, useAuth } from '../lib/auth';
import { useSettings } from '../lib/settings';
import { tr } from '../lib/i18n';
import { LanguageSwitch } from '../components/LanguageSwitch';

/** Link to a section of the home page (works with both browser and hash routing). */
export function SectionLink({ section, className, children }: { section: string; className?: string; children: ReactNode }) {
  return (
    <Link to="/" state={{ section, at: Date.now() }} className={className}>
      {children}
    </Link>
  );
}

const NAV: Array<[string, string]> = [
  ['/services', tr('خدماتنا')],
  ['/packages', tr('الباقات')],
  ['/how-it-works', tr('كيف تعمل')],
  ['/lawyers', tr('المحامون')],
  ['/knowledge', tr('مركز المعرفة')],
  ['/contact', tr('تواصل معنا')],
];

export function SiteLayout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { profile } = useAuth();
  const { settings } = useSettings();

  useEffect(() => setOpen(false), [location]);

  return (
    <>
      <a href="#main" className="skip-link">
        {tr('تخطَّ إلى المحتوى')}</a>
      <DemoBar />
      <header className={`site-header ${open ? 'open' : ''}`}>
        <div className="container">
          <Logo />
          <nav className="site-nav" aria-label={tr('القائمة الرئيسية')}>
            <div className="nav-pill">
              <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
                {tr('الرئيسية')}</NavLink>
              {NAV.map(([to, label]) => (
                <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
                  {label}
                </NavLink>
              ))}
            </div>
            {/* On phones the account buttons move into the menu so the header stays on one row. */}
            <div className="nav-mobile-actions">
              {profile ? (
                <Link to={homeFor(profile.role)} className="btn btn-primary">
                  <Icon name="home" size={18} />
                  {tr('لوحتي')}</Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary">
                    {tr('اشترك الآن')}</Link>
                  <Link to="/login" className="btn btn-outline">
                    {tr('تسجيل الدخول')}</Link>
                </>
              )}
            </div>
          </nav>
          <div className="header-actions">
            <LanguageSwitch />
            {profile ? (
              <Link to={homeFor(profile.role)} className="btn btn-primary hide-sm">
                <Icon name="home" size={18} />
                {tr('لوحتي')}</Link>
            ) : (
              <>
                <Link to="/login" className="header-link hide-sm">
                  {tr('تسجيل الدخول')}</Link>
                <Link to="/register" className="btn btn-primary hide-sm">
                  {tr('اشترك الآن')}</Link>
              </>
            )}
            <button
              type="button"
              className="btn btn-ghost menu-toggle"
              aria-expanded={open}
              aria-label={open ? tr('إغلاق القائمة') : tr('فتح القائمة')}
              onClick={() => setOpen((o) => !o)}
            >
              <Icon name={open ? 'x' : 'menu'} />
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        <Outlet />
      </main>

      <footer className="site-footer" id="contact">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-col" style={{ flex: '2 1 300px', gap: 14 }}>
              <Logo size={32} />
              <p style={{ maxWidth: 360, lineHeight: 1.8 }}>
                {tr('منصة إلكترونية متخصصة في خدمات الحماية القانونية للممارسين الصحيين في المملكة الأردنية الهاشمية.')}</p>
            </div>
            <nav className="footer-col" aria-label={tr('روابط المنصة')}>
              <h3>{tr('المنصة')}</h3>
              <Link to="/about">{tr('من نحن')}</Link>
              <Link to="/services">{tr('خدماتنا')}</Link>
              <Link to="/packages">{tr('الباقات والاشتراكات')}</Link>
              <Link to="/how-it-works">{tr('كيف تعمل MedLaw؟')}</Link>
              <Link to="/legal-protection">{tr('الحماية القانونية للأطباء')}</Link>
              <Link to="/consultations">{tr('الاستشارات القانونية')}</Link>
              <Link to="/lawyers">{tr('المحامون المتخصصون')}</Link>
            </nav>
            <nav className="footer-col" aria-label={tr('المعرفة والدعم')}>
              <h3>{tr('المعرفة والدعم')}</h3>
              <Link to="/knowledge">{tr('مركز المعرفة')}</Link>
              <Link to="/faq">{tr('الأسئلة الشائعة')}</Link>
              <Link to="/contact">{tr('تواصل معنا')}</Link>
              <Link to="/privacy">{tr('سياسة الخصوصية')}</Link>
              <Link to="/terms">{tr('الشروط والأحكام')}</Link>
              <Link to="/refund-policy">{tr('سياسة الاسترداد')}</Link>
            </nav>
            <div className="footer-col" style={{ flex: '1 1 220px', gap: 12 }}>
              <h3>{tr('تواصل معنا')}</h3>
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
                {settings.address || tr('عمّان، الأردن')}
              </span>
              <Link to="/login" className="small">
                {tr('دخول المحامين والإدارة')}</Link>
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              {tr('© {0} {1}. جميع الحقوق محفوظة.', { 0: new Date().getFullYear(), 1: settings.companyName || 'MedLaw' })}</span>
            <span>{settings.legal.footerDisclaimer}</span>
          </div>
        </div>
      </footer>
    </>
  );
}
