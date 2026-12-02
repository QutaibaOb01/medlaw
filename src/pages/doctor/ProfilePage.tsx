import { useState, type FormEvent } from 'react';
import { features } from '../../config';
import { AccountStatusBadge, Alert, Field, useToast } from '../../components/ui';
import { updateOwnProfile, type ProfilePatch } from '../../lib/api/core';
import { useAuth } from '../../lib/auth';
import { INSURANCE_STATUS, PRACTICE_TYPE, SPECIALTIES } from '../../lib/constants';
import { formatDate, normaliseJordanPhone } from '../../lib/format';
import { useAction } from '../../lib/hooks';
import type { InsuranceStatus, PracticeType } from '../../lib/types';
import { tr } from '../../lib/i18n';

export function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const toast = useToast();
  const { busy, error, setError, run } = useAction();
  const [form, setForm] = useState<Required<ProfilePatch>>({
    fullName: profile?.fullName ?? '',
    phone: profile?.phone ?? '',
    nationalId: profile?.nationalId ?? '',
    specialty: profile?.specialty ?? '',
    licenseExpiry: profile?.licenseExpiry ?? '',
    workplace: profile?.workplace ?? '',
    practiceType: profile?.practiceType ?? 'clinic',
    insuranceStatus: profile?.insuranceStatus ?? 'none',
    insuranceExpiry: profile?.insuranceExpiry ?? '',
  });
  if (!profile) return null;
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const phone = normaliseJordanPhone(form.phone);
    if (!phone) return setError(tr('رقم الهاتف غير صحيح.'));
    if (form.fullName.trim().length < 5) return setError(tr('أدخل الاسم الكامل.'));
    const ok = await run(async () => {
      await updateOwnProfile(profile, { ...form, phone, fullName: form.fullName.trim() });
      await refreshProfile();
      return true;
    });
    if (ok) toast(tr('تم حفظ التعديلات.'));
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('ملفي المهني')}</h1>
          <p>
            {tr('حالة الحساب: ')}<AccountStatusBadge status={profile.status} /> {tr(' · عضو منذ {0}', { 0: formatDate(profile.createdAt) })}
          </p>
        </div>
      </div>

      <form className="card stack" style={{ gap: 20, maxWidth: 880 }} onSubmit={save} noValidate>
        {error && <Alert kind="danger">{error}</Alert>}
        <div className="form-grid">
          <Field label={tr('الاسم الكامل')} htmlFor="fullName" required>
            <input id="fullName" className="input" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />
          </Field>
          <Field
            label={tr('رقم الهاتف')}
            htmlFor="phone"
            required
            hint={profile.phoneVerified ? tr('موثّق ✓') : features.phoneOtp ? tr('غير موثّق') : tr('سيتم التحقق منه لاحقاً')}
          >
            <input id="phone" className="input ltr" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </Field>
          <Field label={tr('البريد الإلكتروني')} htmlFor="email" hint={tr('لا يمكن تغييره من هنا.')}>
            <input id="email" className="input ltr" value={profile.email} disabled />
          </Field>
          <Field label={tr('رقم مزاولة المهنة')} htmlFor="license" hint={tr('لتعديله تواصل مع الإدارة.')}>
            <input id="license" className="input ltr" value={profile.licenseNumber} disabled />
          </Field>
          <Field label={tr('تاريخ انتهاء الترخيص')} htmlFor="licenseExpiry">
            <input id="licenseExpiry" className="input" type="date" value={form.licenseExpiry} onChange={(e) => set('licenseExpiry', e.target.value)} />
          </Field>
          <Field label={tr('التخصص')} htmlFor="specialty">
            <select id="specialty" className="select" value={form.specialty} onChange={(e) => set('specialty', e.target.value)}>
              {!SPECIALTIES.includes(form.specialty) && form.specialty && <option>{form.specialty}</option>}
              {SPECIALTIES.map((s) => (
                <option key={s} value={s}>
                  {tr(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={tr('مكان العمل')} htmlFor="workplace">
            <input id="workplace" className="input" value={form.workplace} onChange={(e) => set('workplace', e.target.value)} />
          </Field>
          <Field label={tr('نوع الممارسة')} htmlFor="practiceType">
            <select id="practiceType" className="select" value={form.practiceType} onChange={(e) => set('practiceType', e.target.value as PracticeType)}>
              {(Object.keys(PRACTICE_TYPE) as PracticeType[]).map((p) => (
                <option key={p} value={p}>
                  {PRACTICE_TYPE[p]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={tr('حالة التأمين')} htmlFor="insuranceStatus">
            <select
              id="insuranceStatus"
              className="select"
              value={form.insuranceStatus}
              onChange={(e) => set('insuranceStatus', e.target.value as InsuranceStatus)}
            >
              {(Object.keys(INSURANCE_STATUS) as InsuranceStatus[]).map((s) => (
                <option key={s} value={s}>
                  {INSURANCE_STATUS[s]}
                </option>
              ))}
            </select>
          </Field>
          {form.insuranceStatus !== 'none' && (
            <Field label={tr('تاريخ انتهاء التأمين')} htmlFor="insuranceExpiry">
              <input id="insuranceExpiry" className="input" type="date" value={form.insuranceExpiry} onChange={(e) => set('insuranceExpiry', e.target.value)} />
            </Field>
          )}
          <Field label={tr('الرقم الوطني أو رقم تعريف مهني')} htmlFor="nationalId">
            <input id="nationalId" className="input ltr" value={form.nationalId} onChange={(e) => set('nationalId', e.target.value)} />
          </Field>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? tr('جارٍ الحفظ…') : tr('حفظ التعديلات')}
          </button>
        </div>
      </form>
    </>
  );
}
