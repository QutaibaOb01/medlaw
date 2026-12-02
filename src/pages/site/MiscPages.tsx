import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { signOut } from '../../lib/api/account';

function CenteredCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="auth-page">
      <div className="auth-top">
        <Logo />
      </div>
      <div className="auth-main">
        <div className="auth-card stack" style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: 24 }}>{title}</h1>
          {children}
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <CenteredCard title="الصفحة غير موجودة">
      <p className="muted">ربما تم نقل الصفحة أو أن الرابط غير صحيح.</p>
      <Link to="/" className="btn btn-primary">
        العودة إلى الرئيسية
      </Link>
    </CenteredCard>
  );
}

export function MissingProfile() {
  const navigate = useNavigate();
  return (
    <CenteredCard title="لم نجد ملف حسابك">
      <p className="muted">تم تسجيل الدخول لكن بيانات الحساب غير مكتملة. سجّل الخروج ثم أنشئ حساباً جديداً أو تواصل معنا.</p>
      <button
        type="button"
        className="btn btn-primary"
        onClick={async () => {
          await signOut();
          navigate('/register');
        }}
      >
        تسجيل الخروج
      </button>
    </CenteredCard>
  );
}

/** Shown to lawyer / admin accounts that are suspended — they keep no access to their portal. */
export function AccountBlocked() {
  const navigate = useNavigate();
  return (
    <CenteredCard title="الحساب موقوف">
      <p className="muted">تم إيقاف هذا الحساب. تواصل مع إدارة المنصة لمزيد من التفاصيل.</p>
      <button
        type="button"
        className="btn btn-outline"
        onClick={async () => {
          await signOut();
          navigate('/');
        }}
      >
        تسجيل الخروج
      </button>
    </CenteredCard>
  );
}
