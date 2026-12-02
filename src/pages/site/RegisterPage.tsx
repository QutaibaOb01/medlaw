import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DEMO_OTP_CODE, features, isDemoMode } from '../../config';
import { Icon } from '../../components/Icon';
import { Alert, Field } from '../../components/ui';
import { markPhoneVerified, registerDoctor, startPhoneVerification, type RegistrationInput } from '../../lib/api/account';
import type { PhoneVerification } from '../../lib/backend/types';
import { homeFor, useAuth } from '../../lib/auth';
import { INSURANCE_STATUS, PRACTICE_TYPE, SPECIALTIES } from '../../lib/constants';
import { normaliseJordanPhone } from '../../lib/format';
import { useAction } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import type { InsuranceStatus, PracticeType } from '../../lib/types';
import { AuthShell } from './LoginPage';
import { tr } from '../../lib/i18n';

type Step = 'details' | 'phone' | 'done';

const EMPTY = {
  fullName: '',
  email: '',
  password: '',
  confirm: '',
  phone: '',
  nationalId: '',
  specialty: '',
  licenseNumber: '',
  licenseExpiry: '',
  workplace: '',
  practiceType: 'clinic' as PracticeType,
  insuranceStatus: 'fund_member' as InsuranceStatus,
  insuranceExpiry: '',
  consent: false,
};

type Form = typeof EMPTY;
type Errors = Partial<Record<keyof Form, string>>;

function validate(f: Form): Errors {
  const e: Errors = {};
  if (f.fullName.trim().length < 5) e.fullName = tr('أدخل الاسم الكامل كما في الترخيص.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = tr('أدخل بريداً إلكترونياً صحيحاً.');
  if (f.password.length < 8) e.password = tr('كلمة المرور 8 أحرف على الأقل.');
  if (f.confirm !== f.password) e.confirm = tr('كلمتا المرور غير متطابقتين.');
  if (!normaliseJordanPhone(f.phone)) e.phone = tr('أدخل رقم هاتف أردنياً صحيحاً، مثل 0791234567.');
  if (!f.specialty) e.specialty = tr('اختر التخصص.');
  if (f.licenseNumber.trim().length < 3) e.licenseNumber = tr('أدخل رقم مزاولة المهنة.');
  if (!f.workplace.trim()) e.workplace = tr('أدخل مكان العمل.');
  if (!f.consent) e.consent = tr('يجب الموافقة على سياسة الخصوصية والشروط للمتابعة.');
  return e;
}

export function RegisterPage() {
  const { settings } = useSettings();
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState<Step>('details');
  const [code, setCode] = useState('');
  const [verification, setVerification] = useState<PhoneVerification | null>(null);
  const { busy, error, setError, run } = useAction();
  const { profile, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [submitted, setSubmitted] = useState(false);

  // Already signed in → go to the dashboard (unless this page just created the account).
  useEffect(() => {
    if (!loading && profile && step === 'details' && !submitted) navigate(homeFor(profile.role), { replace: true });
  }, [loading, profile, step, submitted, navigate]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const phoneE164 = useMemo(() => normaliseJordanPhone(form.phone), [form.phone]);
  const membershipLink = `/doctor/membership${params.get('package') ? `?${params.toString()}` : ''}`;

  const submitDetails = async (e: FormEvent) => {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) {
      setError(tr('يرجى تصحيح الحقول المظللة.'));
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    const input: RegistrationInput = {
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      phone: phoneE164,
      nationalId: form.nationalId.trim(),
      specialty: form.specialty,
      licenseNumber: form.licenseNumber.trim(),
      licenseExpiry: form.licenseExpiry,
      workplace: form.workplace.trim(),
      practiceType: form.practiceType,
      insuranceStatus: form.insuranceStatus,
      insuranceExpiry: form.insuranceStatus === 'none' ? '' : form.insuranceExpiry,
    };
    setSubmitted(true);
    const ok = await run(async () => {
      await registerDoctor(input, form.password);
      await refreshProfile();
      return true;
    });
    if (ok) setStep(features.phoneOtp ? 'phone' : 'done');
    else setSubmitted(false);
  };

  const sendCode = () =>
    run(async () => {
      setVerification(await startPhoneVerification(phoneE164, 'recaptcha-container'));
    });

  const confirmCode = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await run(async () => {
      await verification!.confirm(code);
      const uid = profile?.uid;
      if (uid) await markPhoneVerified(uid);
      await refreshProfile();
      return true;
    });
    if (ok) setStep('done');
  };

  const invalid = (k: keyof Form) => (errors[k] ? { 'aria-invalid': true as const, 'aria-describedby': `${k}-error` } : {});

  return (
    <AuthShell wide={step === 'details'}>
      <ol className="stepper" aria-label={tr('خطوات التسجيل')} style={{ marginBottom: 20 }}>
        <li className={step === 'details' ? 'active' : 'done'}>{tr('1 · البيانات المهنية')}</li>
        {features.phoneOtp && <li className={step === 'phone' ? 'active' : step === 'done' ? 'done' : ''}>{tr('2 · تأكيد الهاتف')}</li>}
        <li className={step === 'done' ? 'active' : ''}>{tr('{0} · المراجعة والاشتراك', { 0: features.phoneOtp ? 3 : 2 })}</li>
      </ol>

      {step === 'details' && (
        <form className="stack" style={{ gap: 20 }} onSubmit={submitDetails} noValidate>
          <div>
            <h1 style={{ fontSize: 26 }}>{tr('إنشاء حساب طبيب')}</h1>
            <p className="muted">
              {tr('تُراجع الإدارة بياناتك قبل تفعيل العضوية. لديك حساب؟ ')}<Link to="/login">{tr('تسجيل الدخول')}</Link>
            </p>
          </div>
          {error && <Alert kind="danger">{error}</Alert>}

          <div className="form-grid">
            <Field label={tr('الاسم الكامل')} htmlFor="fullName" required error={errors.fullName}>
              <input id="fullName" className="input" autoComplete="name" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} {...invalid('fullName')} />
            </Field>
            <Field label={tr('رقم الهاتف')} htmlFor="phone" required error={errors.phone} hint={tr('سنرسل رمز تحقق لهذا الرقم.')}>
              <input id="phone" className="input ltr" type="tel" inputMode="tel" autoComplete="tel" placeholder="07X XXX XXXX" value={form.phone} onChange={(e) => set('phone', e.target.value)} {...invalid('phone')} />
            </Field>
            <Field label={tr('البريد الإلكتروني')} htmlFor="email" required error={errors.email}>
              <input id="email" className="input ltr" type="email" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} {...invalid('email')} />
            </Field>
            <Field label={tr('الرقم الوطني أو رقم تعريف مهني')} htmlFor="nationalId" hint={tr('اختياري — يُطلب عند الضرورة.')}>
              <input id="nationalId" className="input ltr" inputMode="numeric" value={form.nationalId} onChange={(e) => set('nationalId', e.target.value)} />
            </Field>
            <Field label={tr('كلمة المرور')} htmlFor="password" required error={errors.password} hint={tr('8 أحرف على الأقل.')}>
              <input id="password" className="input ltr" type="password" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} {...invalid('password')} />
            </Field>
            <Field label={tr('تأكيد كلمة المرور')} htmlFor="confirm" required error={errors.confirm}>
              <input id="confirm" className="input ltr" type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} {...invalid('confirm')} />
            </Field>
          </div>

          <hr className="divider" />
          <h2 style={{ fontSize: 18 }}>{tr('البيانات المهنية')}</h2>
          <div className="form-grid">
            <Field label={tr('التخصص الطبي')} htmlFor="specialty" required error={errors.specialty}>
              <select id="specialty" className="select" value={form.specialty} onChange={(e) => set('specialty', e.target.value)} {...invalid('specialty')}>
                <option value="">{tr('اختر التخصص')}</option>
                {SPECIALTIES.map((s) => (
                  <option key={s} value={s}>
                    {tr(s)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={tr('رقم مزاولة المهنة أو الترخيص')} htmlFor="licenseNumber" required error={errors.licenseNumber}>
              <input id="licenseNumber" className="input ltr" value={form.licenseNumber} onChange={(e) => set('licenseNumber', e.target.value)} {...invalid('licenseNumber')} />
            </Field>
            <Field label={tr('تاريخ انتهاء الترخيص')} htmlFor="licenseExpiry" hint={tr('نذكّرك قبل انتهائه.')}>
              <input id="licenseExpiry" className="input" type="date" value={form.licenseExpiry} onChange={(e) => set('licenseExpiry', e.target.value)} />
            </Field>
            <Field label={tr('مكان العمل')} htmlFor="workplace" required error={errors.workplace}>
              <input id="workplace" className="input" placeholder={tr('اسم المستشفى أو العيادة أو المركز')} value={form.workplace} onChange={(e) => set('workplace', e.target.value)} {...invalid('workplace')} />
            </Field>
          </div>

          <fieldset className="stack" style={{ border: 0, padding: 0, margin: 0, gap: 10 }}>
            <legend className="field-label" style={{ marginBottom: 10 }}>
              {tr('نوع الممارسة')}</legend>
            <div className="radio-cards">
              {(Object.keys(PRACTICE_TYPE) as PracticeType[]).map((p) => (
                <label key={p} className="radio-card">
                  <input type="radio" name="practiceType" value={p} checked={form.practiceType === p} onChange={() => set('practiceType', p)} />
                  {PRACTICE_TYPE[p]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="form-grid">
            <Field label={tr('حالة التأمين المهني أو صندوق التأمين')} htmlFor="insuranceStatus">
              <select id="insuranceStatus" className="select" value={form.insuranceStatus} onChange={(e) => set('insuranceStatus', e.target.value as InsuranceStatus)}>
                {(Object.keys(INSURANCE_STATUS) as InsuranceStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {INSURANCE_STATUS[s]}
                  </option>
                ))}
              </select>
            </Field>
            {form.insuranceStatus !== 'none' && (
              <Field label={tr('تاريخ انتهاء التأمين')} htmlFor="insuranceExpiry" hint={tr('عند انطباقه.')}>
                <input id="insuranceExpiry" className="input" type="date" value={form.insuranceExpiry} onChange={(e) => set('insuranceExpiry', e.target.value)} />
              </Field>
            )}
          </div>

          <div className="field">
            <label className="check">
              <input type="checkbox" checked={form.consent} onChange={(e) => set('consent', e.target.checked)} {...invalid('consent')} />
              <span>
                {settings.legal.registrationConsent}{' '}
                <Link to="/privacy" target="_blank">
                  {tr('سياسة الخصوصية')}</Link>{' '}
                ·{' '}
                <Link to="/terms" target="_blank">
                  {tr('الشروط والأحكام')}</Link>
              </span>
            </label>
            {errors.consent && (
              <p className="error-text" id="consent-error">
                {errors.consent}
              </p>
            )}
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
              {busy ? tr('جارٍ إنشاء الحساب…') : tr('إنشاء الحساب')}
            </button>
          </div>
        </form>
      )}

      {step === 'phone' && (
        <div className="stack">
          <div>
            <h1 style={{ fontSize: 24 }}>{tr('تأكيد رقم الهاتف')}</h1>
            <p className="muted">
              {tr('سنرسل رمز تحقق إلى ')}<span className="ltr">{phoneE164}</span>
            </p>
          </div>
          {error && <Alert kind="danger">{error}</Alert>}
          {isDemoMode && <Alert kind="info">{tr('في النسخة التجريبية استخدم الرمز {0}.', { 0: DEMO_OTP_CODE })}</Alert>}
          {!verification ? (
            <button type="button" className="btn btn-primary btn-lg" onClick={sendCode} disabled={busy}>
              {busy ? tr('جارٍ الإرسال…') : tr('إرسال رمز التحقق')}
            </button>
          ) : (
            <form className="stack" onSubmit={confirmCode}>
              <Field label={tr('رمز التحقق')} htmlFor="otp" required>
                <input
                  id="otp"
                  className="input ltr"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  style={{ letterSpacing: '0.4em', fontSize: 22, textAlign: 'center' }}
                />
              </Field>
              <button type="submit" className="btn btn-primary btn-lg" disabled={busy || code.length !== 6}>
                {busy ? tr('جارٍ التحقق…') : tr('تأكيد')}
              </button>
            </form>
          )}
          <button type="button" className="link-arrow" onClick={() => setStep('done')}>
            {tr('تأكيد الهاتف لاحقاً')}</button>
          <div id="recaptcha-container" />
        </div>
      )}

      {step === 'done' && (
        <div className="stack" style={{ textAlign: 'center', alignItems: 'center' }}>
          <span className="icon-circle" style={{ width: 64, height: 64, background: 'var(--green-bg)', color: 'var(--green-text)' }}>
            <Icon name="check" size={32} strokeWidth={2.4} />
          </span>
          <h1 style={{ fontSize: 24 }}>{tr('تم إنشاء حسابك')}</h1>
          <p className="muted" style={{ maxWidth: 380 }}>
            {tr('حسابك الآن قيد المراجعة. الخطوة التالية: اختر باقتك وأكمل الدفع، وستُفعَّل عضويتك بعد مراجعة بياناتك وتأكيد الدفع.')}</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <Link to={membershipLink} className="btn btn-primary btn-lg">
              {tr('اختيار الباقة والدفع')}</Link>
            <Link to="/doctor" className="btn btn-outline btn-lg">
              {tr('الذهاب إلى حسابي')}</Link>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
