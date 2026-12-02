import { isDemoMode } from '../config';
import { backend } from '../lib/backend';
import { DEMO_ACCOUNTS } from '../lib/backend/seed';
import { tr } from '../lib/i18n';

export function DemoBar() {
  if (!isDemoMode) return null;
  const reset = () => {
    backend().resetDemo?.();
    window.location.reload();
  };
  return (
    <div className="demo-bar" role="note">
      <strong>{tr('نسخة تجريبية:')}</strong> {tr(' البيانات أمثلة وهمية محفوظة في متصفحك فقط. للتجربة: طبيب ')}
      <span className="ltr">{DEMO_ACCOUNTS.doctor.email}</span> {tr(' · محامٍ ')}<span className="ltr">{DEMO_ACCOUNTS.lawyer.email}</span> {tr(' · إدارة ')}
      <span className="ltr">{DEMO_ACCOUNTS.admin.email}</span> {tr(' · كلمة المرور ')}<span className="ltr">{DEMO_ACCOUNTS.doctor.password}</span> ·{' '}
      <button type="button" className="link-arrow" style={{ minHeight: 0, color: 'inherit', textDecoration: 'underline' }} onClick={reset}>
        {tr('إعادة ضبط البيانات')}</button>
    </div>
  );
}
