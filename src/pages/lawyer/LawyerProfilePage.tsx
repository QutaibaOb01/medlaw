import { Alert, Badge, LoadError, PageLoading, useToast } from '../../components/ui';
import { resetPassword } from '../../lib/api/account';
import { getMyLawyerRecord } from '../../lib/api/lawyers';
import { useAuth } from '../../lib/auth';
import { formatDate } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import { tr } from '../../lib/i18n';

export function LawyerProfilePage() {
  const { profile } = useAuth();
  const toast = useToast();
  const action = useAction();
  const { data, loading, error, reload } = useLoad(() => getMyLawyerRecord(profile!.uid), [profile?.uid]);

  if (loading && data === null && !error) return <PageLoading />;
  if (error) return <LoadError message={error} onRetry={reload} />;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{tr('بياناتي')}</h1>
          <p>{tr('بياناتك المهنية كما سجّلتها إدارة المنصة.')}</p>
        </div>
      </div>
      <div className="cols">
        <section className="card col-main">
          {!data ? (
            <Alert kind="warning">{tr('لم يتم ربط حسابك بسجل محامٍ بعد. تواصل مع الإدارة.')}</Alert>
          ) : (
            <dl className="kv">
              <dt>{tr('الاسم')}</dt>
              <dd>{data.fullName}</dd>
              <dt>{tr('رقم العضوية في النقابة')}</dt>
              <dd className="latin">{data.licenseNumber}</dd>
              <dt>{tr('حالة التحقق من الترخيص')}</dt>
              <dd>
                {data.licenseVerified ? (
                  <Badge tone="green">{tr('تم التحقق {0}', { 0: data.licenseVerifiedAt ? tr('في {0}', { 0: formatDate(data.licenseVerifiedAt) }) : '' })}</Badge>
                ) : (
                  <Badge tone="amber">{tr('بانتظار التحقق')}</Badge>
                )}
              </dd>
              <dt>{tr('التخصصات')}</dt>
              <dd>{data.specialties.map((s) => tr(s)).join(tr('، ')) || '—'}</dd>
              <dt>{tr('الهاتف')}</dt>
              <dd className="ltr align-page-start">
                {data.phone || '—'}
              </dd>
              <dt>{tr('البريد المهني')}</dt>
              <dd className="ltr align-page-start">
                {data.email}
              </dd>
              <dt>{tr('الحالة')}</dt>
              <dd>{data.active ? <Badge tone="green">{tr('نشط')}</Badge> : <Badge tone="gray">{tr('غير نشط')}</Badge>}</dd>
            </dl>
          )}
          <p className="hint" style={{ marginTop: 14 }}>
            {tr('لتعديل بياناتك أو تخصصاتك تواصل مع إدارة المنصة.')}</p>
        </section>
        <section className="card col-side stack" style={{ gap: 12 }}>
          <h2 className="card-title">{tr('الأمان')}</h2>
          <p className="small text-2" style={{ lineHeight: 1.8 }}>
            {tr('لتغيير كلمة المرور نرسل لك رابطاً إلى بريدك المهني. لا تشارك بيانات دخولك مع أي شخص.')}</p>
          {action.error && <Alert kind="danger">{action.error}</Alert>}
          <button
            type="button"
            className="btn btn-outline"
            disabled={action.busy}
            onClick={async () => {
              const ok = await action.run(async () => {
                await resetPassword(profile!.email);
                return true;
              });
              if (ok) toast(tr('أرسلنا رابط تغيير كلمة المرور إلى بريدك.'));
            }}
          >
            {tr('إرسال رابط تغيير كلمة المرور')}</button>
        </section>
      </div>
    </>
  );
}
