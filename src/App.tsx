import { lazy, useEffect, type ComponentType, type ReactNode } from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { routerMode } from './config';
import { PageLoading, ToastProvider } from './components/ui';
import { AuthProvider, homeFor, useAuth } from './lib/auth';
import { SettingsProvider } from './lib/settings';
import type { Role } from './lib/types';
import { PortalLayout } from './layouts/PortalLayout';
import { SiteLayout } from './layouts/SiteLayout';
import { HomePage } from './pages/site/HomePage';
import { LegalPage } from './pages/site/LegalPage';
import { LoginPage } from './pages/site/LoginPage';
import { RegisterPage } from './pages/site/RegisterPage';
import { AccountBlocked, MissingProfile, NotFoundPage } from './pages/site/MiscPages';
import {
  AboutPage,
  ConsultationsPage,
  ContactPage,
  FaqPage,
  HowItWorksPage,
  LawyersPublicPage,
  LegalProtectionPage,
  PackagesPage as PublicPackagesPage,
  ServicesPage,
} from './pages/site/PublicPages';
import { ArticlePage, KnowledgeListPage } from './pages/site/KnowledgePages';
/** Portal pages are loaded on demand, so visitors of the public website don't download them. */
function lazyNamed<M, K extends keyof M>(load: () => Promise<M>, key: K): M[K] {
  return lazy(async () => ({ default: (await load())[key] as unknown as ComponentType })) as unknown as M[K];
}

const DoctorDashboard = lazyNamed(() => import('./pages/doctor/DoctorDashboard'), 'DoctorDashboard');
const MembershipPage = lazyNamed(() => import('./pages/doctor/MembershipPage'), 'MembershipPage');
const NewRequestPage = lazyNamed(() => import('./pages/doctor/NewRequestPage'), 'NewRequestPage');
const MyRequestsPage = lazyNamed(() => import('./pages/doctor/MyRequestsPage'), 'MyRequestsPage');
const NotificationsPage = lazyNamed(() => import('./pages/doctor/NotificationsPage'), 'NotificationsPage');
const ProfilePage = lazyNamed(() => import('./pages/doctor/ProfilePage'), 'ProfilePage');
const SupportPage = lazyNamed(() => import('./pages/doctor/SupportPage'), 'SupportPage');
const RequestDetailPage = lazyNamed(() => import('./pages/shared/RequestDetailPage'), 'RequestDetailPage');
const CalendarPage = lazyNamed(() => import('./pages/shared/CalendarPage'), 'CalendarPage');
const InvoicePage = lazyNamed(() => import('./pages/shared/InvoicePage'), 'InvoicePage');
const LawyerDashboard = lazyNamed(() => import('./pages/lawyer/LawyerDashboard'), 'LawyerDashboard');
const LawyerFilesPage = lazyNamed(() => import('./pages/lawyer/LawyerFilesPage'), 'LawyerFilesPage');
const LawyerTimePage = lazyNamed(() => import('./pages/lawyer/LawyerTimePage'), 'LawyerTimePage');
const LawyerProfilePage = lazyNamed(() => import('./pages/lawyer/LawyerProfilePage'), 'LawyerProfilePage');
const AdminOverview = lazyNamed(() => import('./pages/admin/AdminOverview'), 'AdminOverview');
const MembersPage = lazyNamed(() => import('./pages/admin/MembersPage'), 'MembersPage');
const MemberDetailPage = lazyNamed(() => import('./pages/admin/MemberDetailPage'), 'MemberDetailPage');
const AdminRequestsPage = lazyNamed(() => import('./pages/admin/AdminRequestsPage'), 'AdminRequestsPage');
const PaymentsPage = lazyNamed(() => import('./pages/admin/PaymentsPage'), 'PaymentsPage');
const PackagesPage = lazyNamed(() => import('./pages/admin/PackagesPage'), 'PackagesPage');
const CouponsPage = lazyNamed(() => import('./pages/admin/CouponsPage'), 'CouponsPage');
const LawyersPage = lazyNamed(() => import('./pages/admin/LawyersPage'), 'LawyersPage');
const KnowledgeAdminPage = lazyNamed(() => import('./pages/admin/KnowledgeAdminPage'), 'KnowledgeAdminPage');
const MessagesPage = lazyNamed(() => import('./pages/admin/MessagesPage'), 'MessagesPage');
const ReportsPage = lazyNamed(() => import('./pages/admin/ReportsPage'), 'ReportsPage');
const AuditPage = lazyNamed(() => import('./pages/admin/AuditPage'), 'AuditPage');
const SettingsPage = lazyNamed(() => import('./pages/admin/SettingsPage'), 'SettingsPage');

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/**
 * Each portal is reachable by its own role only (§22-3). This is a UX guard: the actual
 * protection is enforced server-side by the Firestore / Storage Security Rules.
 */
function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoading />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (!profile) return <MissingProfile />;
  if (profile.role !== role) return <Navigate to={homeFor(profile.role)} replace />;
  if (role !== 'doctor' && profile.status !== 'active') return <AccountBlocked />;
  return <>{children}</>;
}

export default function App() {
  const Router = routerMode === 'hash' ? HashRouter : BrowserRouter;
  return (
    <Router>
      <ScrollToTop />
      <SettingsProvider>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route element={<SiteLayout />}>
                <Route index element={<HomePage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="services" element={<ServicesPage />} />
                <Route path="packages" element={<PublicPackagesPage />} />
                <Route path="how-it-works" element={<HowItWorksPage />} />
                <Route path="legal-protection" element={<LegalProtectionPage />} />
                <Route path="consultations" element={<ConsultationsPage />} />
                <Route path="lawyers" element={<LawyersPublicPage />} />
                <Route path="knowledge" element={<KnowledgeListPage />} />
                <Route path="knowledge/:id" element={<ArticlePage />} />
                <Route path="faq" element={<FaqPage />} />
                <Route path="contact" element={<ContactPage />} />
                <Route path="privacy" element={<LegalPage kind="privacy" />} />
                <Route path="terms" element={<LegalPage kind="terms" />} />
                <Route path="refund-policy" element={<LegalPage kind="refund" />} />
              </Route>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />

              <Route
                path="doctor"
                element={
                  <RequireRole role="doctor">
                    <PortalLayout kind="doctor" />
                  </RequireRole>
                }
              >
                <Route index element={<DoctorDashboard />} />
                <Route path="requests" element={<MyRequestsPage />} />
                <Route path="requests/new/:type" element={<NewRequestPage />} />
                <Route path="requests/:id" element={<RequestDetailPage viewer="doctor" />} />
                <Route path="calendar" element={<CalendarPage viewer="doctor" />} />
                <Route path="membership" element={<MembershipPage />} />
                <Route path="invoices/:id" element={<InvoicePage viewer="doctor" />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="support" element={<SupportPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              <Route
                path="lawyer"
                element={
                  <RequireRole role="lawyer">
                    <PortalLayout kind="lawyer" />
                  </RequireRole>
                }
              >
                <Route index element={<LawyerDashboard />} />
                <Route path="files" element={<LawyerFilesPage />} />
                <Route path="files/:id" element={<RequestDetailPage viewer="lawyer" />} />
                <Route path="calendar" element={<CalendarPage viewer="lawyer" />} />
                <Route path="time" element={<LawyerTimePage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<LawyerProfilePage />} />
              </Route>

              <Route
                path="admin"
                element={
                  <RequireRole role="admin">
                    <PortalLayout kind="admin" />
                  </RequireRole>
                }
              >
                <Route index element={<AdminOverview />} />
                <Route path="members" element={<MembersPage />} />
                <Route path="members/:uid" element={<MemberDetailPage />} />
                <Route path="requests" element={<AdminRequestsPage />} />
                <Route path="requests/:id" element={<RequestDetailPage viewer="admin" />} />
                <Route path="calendar" element={<CalendarPage viewer="admin" />} />
                <Route path="payments" element={<PaymentsPage />} />
                <Route path="payments/:id/invoice" element={<InvoicePage viewer="admin" />} />
                <Route path="packages" element={<PackagesPage />} />
                <Route path="coupons" element={<CouponsPage />} />
                <Route path="lawyers" element={<LawyersPage />} />
                <Route path="knowledge" element={<KnowledgeAdminPage />} />
                <Route path="messages" element={<MessagesPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="audit" element={<AuditPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </SettingsProvider>
    </Router>
  );
}
