import { useEffect, type ReactNode } from 'react';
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
import { DoctorDashboard } from './pages/doctor/DoctorDashboard';
import { MembershipPage } from './pages/doctor/MembershipPage';
import { NewRequestPage } from './pages/doctor/NewRequestPage';
import { MyRequestsPage } from './pages/doctor/MyRequestsPage';
import { NotificationsPage } from './pages/doctor/NotificationsPage';
import { ProfilePage } from './pages/doctor/ProfilePage';
import { SupportPage } from './pages/doctor/SupportPage';
import { RequestDetailPage } from './pages/shared/RequestDetailPage';
import { CalendarPage } from './pages/shared/CalendarPage';
import { InvoicePage } from './pages/shared/InvoicePage';
import { LawyerDashboard } from './pages/lawyer/LawyerDashboard';
import { LawyerFilesPage } from './pages/lawyer/LawyerFilesPage';
import { LawyerTimePage } from './pages/lawyer/LawyerTimePage';
import { LawyerProfilePage } from './pages/lawyer/LawyerProfilePage';
import { AdminOverview } from './pages/admin/AdminOverview';
import { MembersPage } from './pages/admin/MembersPage';
import { MemberDetailPage } from './pages/admin/MemberDetailPage';
import { AdminRequestsPage } from './pages/admin/AdminRequestsPage';
import { PaymentsPage } from './pages/admin/PaymentsPage';
import { PackagesPage } from './pages/admin/PackagesPage';
import { CouponsPage } from './pages/admin/CouponsPage';
import { LawyersPage } from './pages/admin/LawyersPage';
import { KnowledgeAdminPage } from './pages/admin/KnowledgeAdminPage';
import { MessagesPage } from './pages/admin/MessagesPage';
import { ReportsPage } from './pages/admin/ReportsPage';
import { AuditPage } from './pages/admin/AuditPage';
import { SettingsPage } from './pages/admin/SettingsPage';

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
