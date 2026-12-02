import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { isDemoMode } from '../../config';
import { DemoBar } from '../../components/DemoBar';
import { Icon } from '../../components/Icon';
import { Logo } from '../../components/Logo';
import { Alert, Field } from '../../components/ui';
import { resetPassword, signIn } from '../../lib/api/account';
import { homeFor, useAuth } from '../../lib/auth';
import { DEMO_ACCOUNTS } from '../../lib/backend/seed';
import { useAction } from '../../lib/hooks';
import { tr } from '../../lib/i18n';
import { LanguageSwitch } from '../../components/LanguageSwitch';

export function AuthShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="auth-page">
      <DemoBar />
      <div className="auth-top">
        <Logo />
        <div className="row" style={{ gap: 12 }}>
          <LanguageSwitch />
          <Link to="/" className="header-link row" style={{ gap: 6 }}>
            {tr('العودة إلى الموقع')}
            <Icon name="arrowLeft" size={18} />
          </Link>
        </div>
      </div>
      <main className="auth-main" id="main">
        <div className={`auth-card ${wide ? 'wide' : ''}`}>{children}</div>
      </main>
    </div>
  );
}

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [resetSent, setResetSent] = useState(false);
  const { busy, error, run } = useAction();
  const { profile, loading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  useEffect(() => {
    if (!loading && profile) {
      const next = params.get('next');
      navigate(next && next.startsWith(homeFor(profile.role)) ? next : homeFor(profile.role), { replace: true });
    }
  }, [loading, profile, navigate, params]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'login') await run(() => signIn(email, password));
    else {
      const ok = await run(async () => {
        await resetPassword(email);
        return true;
      });
      if (ok) setResetSent(true);
    }
  };

  const quick = (acc: { email: string; password: string }) => run(() => signIn(acc.email, acc.password));

  return (
    <AuthShell>
      <form className="stack" onSubmit={submit} noValidate>
        <div>
          <h1 style={{ fontSize: 26 }}>{mode === 'login' ? tr('تسجيل الدخول') : tr('استعادة كلمة المرور')}</h1>
          <p className="muted">
            {mode === 'login' ? tr('ادخل إلى حسابك في MedLaw.') : tr('أدخل بريدك الإلكتروني وسنرسل لك رابطاً لتعيين كلمة مرور جديدة.')}
          </p>
        </div>

        {error && <Alert kind="danger">{error}</Alert>}
        {resetSent && <Alert kind="success">{tr('إذا كان البريد مسجّلاً لدينا فستصلك رسالة خلال دقائق.')}</Alert>}

        <Field label={tr('البريد الإلكتروني')} htmlFor="email" required>
          <input
            id="email"
            className="input ltr"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>

        {mode === 'login' && (
          <Field label={tr('كلمة المرور')} htmlFor="password" required>
            <input
              id="password"
              className="input ltr"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
        )}

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy || !email || (mode === 'login' && !password)}>
          {busy ? tr('لحظة…') : mode === 'login' ? tr('دخول') : tr('إرسال رابط الاستعادة')}
        </button>

        <div className="row row-between small">
          <button
            type="button"
            className="link-arrow"
            onClick={() => {
              setMode(mode === 'login' ? 'reset' : 'login');
              setResetSent(false);
            }}
          >
            {mode === 'login' ? tr('نسيت كلمة المرور؟') : tr('العودة لتسجيل الدخول')}
          </button>
          <span>
            {tr('ليس لديك حساب؟ ')}<Link to="/register">{tr('أنشئ حساباً')}</Link>
          </span>
        </div>

        {isDemoMode && mode === 'login' && (
          <div className="stack" style={{ gap: 10, paddingTop: 16, borderTop: '1px solid var(--line-2)' }}>
            <p className="small muted">{tr('دخول سريع للتجربة:')}</p>
            <div className="row">
              <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => quick(DEMO_ACCOUNTS.doctor)}>
                <Icon name="user" size={18} />
                {tr('كطبيب تجريبي')}</button>
              <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => quick(DEMO_ACCOUNTS.lawyer)}>
                <Icon name="briefcase" size={18} />
                {tr('كمحامٍ')}</button>
              <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => quick(DEMO_ACCOUNTS.admin)}>
                <Icon name="settings" size={18} />
                {tr('كإدارة')}</button>
            </div>
          </div>
        )}
      </form>
    </AuthShell>
  );
}
