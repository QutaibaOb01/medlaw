import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { DemoBar } from '../components/DemoBar';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { homeFor, useAuth } from '../lib/auth';
import { useSettings } from '../lib/settings';

/** Link to a section of the home page (works with both browser and hash routing). */
export function SectionLink({ section, className, children }: { section: string; className?: string; children: ReactNode }) {
  return (
    <Link to="/" state={{ section, at: Date.now() }} className={className}>
      {children}
    </Link>
  );
}

const NAV: Array<[string, string]> = [
  ['/services', 'خدماتنا'],
  ['/packages', 'الباقات'],
  ['/how-it-works', 'كيف تعمل'],
  ['/lawyers', 'المحامون'],
  ['/knowledge', 'مركز المعرفة'],
  ['/contact', 'تواصل معنا'],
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
        تخطَّ إلى المحتوى
      </a>
      <DemoBar />
      <header className={`site-header ${open ? 'open' : ''}`}>
        <div className="container">
          <Logo />
          <nav className="site-nav" aria-label="القائمة الرئيسية">
            <div className="nav-pill">
              <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
                الرئيسية
              </NavLink>
              {NAV.map(([to, label]) => (
                <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
                  {label}
                </NavLink>
              ))}
            </div>
          </nav>
          <div className="header-actions">
            {profile ? (
              <Link to={homeFor(profile.role)} className="btn btn-primary">
                <Icon name="home" size={18} />
                لوحتي
              </Link>
            ) : (
              <>
                <Link to="/login" className="header-link hide-sm">
                  تسجيل الدخول
                </Link>
                <Link to="/register" className="btn btn-primary">
                  اشترك الآن
                </Link>
              </>
            )}
            <button
              type="button"
              className="btn btn-ghost menu-toggle"
              aria-expanded={open}
              aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'}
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
                منصة إلكترونية متخصصة في خدمات الحماية القانونية للممارسين الصحيين في المملكة الأردنية الهاشمية.
              </p>
            </div>
            <nav className="footer-col" aria-label="روابط المنصة">
              <h3>المنصة</h3>
              <Link to="/about">من نحن</Link>
              <Link to="/services">خدماتنا</Link>
              <Link to="/packages">الباقات والاشتراكات</Link>
              <Link to="/how-it-works">كيف تعمل MedLaw؟</Link>
              <Link to="/legal-protection">الحماية القانونية للأطباء</Link>
              <Link to="/consultations">الاستشارات القانونية</Link>
              <Link to="/lawyers">المحامون المتخصصون</Link>
            </nav>
            <nav className="footer-col" aria-label="المعرفة والدعم">
              <h3>المعرفة والدعم</h3>
              <Link to="/knowledge">مركز المعرفة</Link>
              <Link to="/faq">الأسئلة الشائعة</Link>
              <Link to="/contact">تواصل معنا</Link>
              <Link to="/privacy">سياسة الخصوصية</Link>
              <Link to="/terms">الشروط والأحكام</Link>
              <Link to="/refund-policy">سياسة الاسترداد</Link>
            </nav>
            <div className="footer-col" style={{ flex: '1 1 220px', gap: 12 }}>
              <h3>تواصل معنا</h3>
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
                {settings.address || 'عمّان، الأردن'}
              </span>
              <Link to="/login" className="small">
                دخول المحامين والإدارة
              </Link>
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} {settings.companyName || 'MedLaw'}. جميع الحقوق محفوظة.
            </span>
            <span>{settings.legal.footerDisclaimer}</span>
          </div>
        </div>
      </footer>
    </>
  );
}
