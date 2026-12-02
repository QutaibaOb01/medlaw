import { isDemoMode } from '../config';
import { backend } from '../lib/backend';
import { DEMO_ACCOUNTS } from '../lib/backend/seed';

export function DemoBar() {
  if (!isDemoMode) return null;
  const reset = () => {
    backend().resetDemo?.();
    window.location.reload();
  };
  return (
    <div className="demo-bar" role="note">
      <strong>نسخة تجريبية:</strong> البيانات أمثلة وهمية محفوظة في متصفحك فقط. للتجربة: طبيب{' '}
      <span className="ltr">{DEMO_ACCOUNTS.doctor.email}</span> · محامٍ <span className="ltr">{DEMO_ACCOUNTS.lawyer.email}</span> · إدارة{' '}
      <span className="ltr">{DEMO_ACCOUNTS.admin.email}</span> · كلمة
      المرور <span className="ltr">{DEMO_ACCOUNTS.doctor.password}</span> ·{' '}
      <button type="button" className="link-arrow" style={{ minHeight: 0, color: 'inherit', textDecoration: 'underline' }} onClick={reset}>
        إعادة ضبط البيانات
      </button>
    </div>
  );
}
