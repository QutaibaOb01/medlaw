import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { DemoBar } from '../components/DemoBar';
import { Icon, type IconName } from '../components/Icon';
import { Logo } from '../components/Logo';
import { signOut } from '../lib/api/account';
import { getMembership, isMembershipActive, listPayments } from '../lib/api/billing';
import { listMessages } from '../lib/api/content';
import { listMyNotifications, listUsers } from '../lib/api/core';
import { listLawyerRequests, listRequests } from '../lib/api/requests';
import { useAuth } from '../lib/auth';
import { BILLING_CYCLE } from '../lib/constants';
import { formatDate } from '../lib/format';
import { useLoad } from '../lib/hooks';
import type { Membership } from '../lib/types';
import { tr } from '../lib/i18n';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { PageLoading } from '../components/ui';

export type PortalKind = 'doctor' | 'lawyer' | 'admin';

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
  count?: number;
}

interface Counts {
  unread?: number;
  membership?: Membership | null;
  openFiles?: number;
  pendingUsers?: number;
  pendingPayments?: number;
  newRequests?: number;
  newMessages?: number;
}

const ROLE_TITLE: Record<PortalKind, string> = {
  doctor: tr('حساب الطبيب'),
  lawyer: tr('لوحة المحامي'),
  admin: tr('لوحة الإدارة'),
};

/**
 * One layout component, three separate portals (§22-3): each role gets its own routes, menu and
 * data queries — a doctor, lawyer and admin never share an interface.
 */
export function PortalLayout({ kind }: { kind: PortalKind }) {
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => setOpen(false), [location.pathname]);

  const counts = useLoad(async (): Promise<Counts> => {
    if (!profile) return {};
    if (kind === 'doctor') {
      const [notes, membership] = await Promise.all([listMyNotifications(profile.uid), getMembership(profile.uid)]);
      return { unread: notes.filter((n) => !n.read).length, membership };
    }
    if (kind === 'lawyer') {
      const [notes, files] = await Promise.all([listMyNotifications(profile.uid), listLawyerRequests(profile.uid)]);
      return { unread: notes.filter((n) => !n.read).length, openFiles: files.filter((f) => f.status !== 'closed').length };
    }
    const [pendingUsers, payments, requests, messages] = await Promise.all([
      listUsers({ role: 'doctor', status: 'pending' }),
      listPayments(),
      listRequests(),
      listMessages(),
    ]);
    return {
      pendingUsers: pendingUsers.length,
      pendingPayments: payments.filter((p) => p.status === 'pending_review' || p.refundStatus === 'requested').length,
      newRequests: requests.filter((r) => r.status === 'received' || r.status === 'conflict_review').length,
      newMessages: messages.filter((m) => m.status === 'new').length,
    };
  }, [location.pathname, profile?.uid]);

  const c = counts.data ?? {};
  const items: NavItem[] =
    kind === 'doctor'
      ? [
          { to: '/doctor', label: tr('الرئيسية'), icon: 'home', end: true },
          { to: '/doctor/requests', label: tr('ملفي القانوني'), icon: 'folder' },
          { to: '/doctor/requests/new/consultation', label: tr('استشارة جديدة'), icon: 'chatPlus' },
          { to: '/doctor/requests/new/document_review', label: tr('مراجعة مستند'), icon: 'filePlus' },
          { to: '/doctor/requests/new/defense', label: tr('طلب دفاع قانوني'), icon: 'shield' },
          { to: '/doctor/calendar', label: tr('المواعيد والجلسات'), icon: 'calendar' },
          { to: '/doctor/membership', label: tr('العضوية والفواتير'), icon: 'card' },
          { to: '/doctor/notifications', label: tr('الإشعارات'), icon: 'bell', count: c.unread },
          { to: '/doctor/support', label: tr('الدعم والتواصل'), icon: 'help' },
          { to: '/doctor/profile', label: tr('ملفي المهني'), icon: 'user' },
        ]
      : kind === 'lawyer'
        ? [
            { to: '/lawyer', label: tr('الرئيسية'), icon: 'home', end: true },
            { to: '/lawyer/files', label: tr('الملفات المسندة إليّ'), icon: 'folder', count: c.openFiles },
            { to: '/lawyer/calendar', label: tr('المواعيد والجلسات'), icon: 'calendar' },
            { to: '/lawyer/time', label: tr('سجل العمل'), icon: 'timer' },
            { to: '/lawyer/notifications', label: tr('الإشعارات'), icon: 'bell', count: c.unread },
            { to: '/lawyer/profile', label: tr('بياناتي'), icon: 'user' },
          ]
        : [
            { to: '/admin', label: tr('نظرة عامة'), icon: 'chart', end: true },
            { to: '/admin/members', label: tr('الأعضاء'), icon: 'users', count: c.pendingUsers },
            { to: '/admin/requests', label: tr('الطلبات والملفات'), icon: 'folder', count: c.newRequests },
            { to: '/admin/calendar', label: tr('المواعيد والجلسات'), icon: 'calendar' },
            { to: '/admin/payments', label: tr('المدفوعات والفواتير'), icon: 'card', count: c.pendingPayments },
            { to: '/admin/packages', label: tr('الباقات والأسعار'), icon: 'receipt' },
            { to: '/admin/coupons', label: tr('الكوبونات والعروض'), icon: 'tag' },
            { to: '/admin/lawyers', label: tr('المحامون'), icon: 'briefcase' },
            { to: '/admin/knowledge', label: tr('مركز المعرفة'), icon: 'book' },
            { to: '/admin/messages', label: tr('الرسائل والدعم'), icon: 'inbox', count: c.newMessages },
            { to: '/admin/reports', label: tr('التقارير'), icon: 'chart' },
            { to: '/admin/audit', label: tr('سجل الإجراءات'), icon: 'list' },
            { to: '/admin/settings', label: tr('الإعدادات والنصوص'), icon: 'settings' },
          ];

  const membership = c.membership ?? null;

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <>
      <DemoBar />
      <div className={`portal portal-${kind}`}>
        <aside className={`sidebar ${open ? 'open' : ''}`}>
          <div className="sidebar-top">
            <Logo onDark size={32} />
            <span className="sidebar-role">{ROLE_TITLE[kind]}</span>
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
          <nav className="sidebar-nav" aria-label={tr('قائمة {0}', { 0: ROLE_TITLE[kind] })}>
            {items.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
                <Icon name={item.icon} />
                {item.label}
                {item.count ? (
                  <span className="count" aria-label={tr('{0} جديد', { 0: item.count })}>
                    {item.count}
                  </span>
                ) : null}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-footer">
            {kind === 'doctor' && (
              <>
                <Link to="/doctor/requests/new/urgent" className="btn btn-danger btn-block btn-sm">
                  <Icon name="alert" size={18} />
                  {tr('طلب مساعدة قانونية عاجلة')}</Link>
                <div className="side-card">
                  <span>{tr('باقتك الحالية')}</span>
                  {isMembershipActive(membership) ? (
                    <>
                      <strong className="latin">{membership.packageCode}</strong>
                      <span>
                        {tr('{0} · حتى {1}', { 0: BILLING_CYCLE[membership.billingCycle], 1: formatDate(membership.endAt) })}
                      </span>
                    </>
                  ) : (
                    <>
                      <strong>{tr('لا توجد عضوية فعّالة')}</strong>
                      <NavLink to="/doctor/membership" className="btn btn-bright btn-sm" style={{ marginTop: 6 }}>
                        {tr('اختر باقتك')}</NavLink>
                    </>
                  )}
                </div>
              </>
            )}
            <div className="side-card">
              <span>{profile?.fullName}</span>
              <span className="ltr align-page-start" style={{ color: 'var(--on-dark-2)' }}>
                {profile?.email}
              </span>
            </div>
            <LanguageSwitch onDark />
            <button type="button" className="btn signout" onClick={handleSignOut}>
              <Icon name="logout" />
              {tr('تسجيل الخروج')}</button>
          </div>
        </aside>
        <main className="portal-main" id="main">
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </>
  );
}
