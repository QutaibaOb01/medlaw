import { Alert, Badge, LoadError, PageLoading, useToast } from '../../components/ui';
import { resetPassword } from '../../lib/api/account';
import { getMyLawyerRecord } from '../../lib/api/lawyers';
import { useAuth } from '../../lib/auth';
import { formatDate } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';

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
          <h1>بياناتي</h1>
          <p>بياناتك المهنية كما سجّلتها إدارة المنصة.</p>
        </div>
      </div>
      <div className="cols">
        <section className="card col-main">
          {!data ? (
            <Alert kind="warning">لم يتم ربط حسابك بسجل محامٍ بعد. تواصل مع الإدارة.</Alert>
          ) : (
            <dl className="kv">
              <dt>الاسم</dt>
              <dd>{data.fullName}</dd>
              <dt>رقم العضوية في النقابة</dt>
              <dd className="latin">{data.licenseNumber}</dd>
              <dt>حالة التحقق من الترخيص</dt>
              <dd>
                {data.licenseVerified ? (
                  <Badge tone="green">تم التحقق {data.licenseVerifiedAt ? `في ${formatDate(data.licenseVerifiedAt)}` : ''}</Badge>
                ) : (
                  <Badge tone="amber">بانتظار التحقق</Badge>
                )}
              </dd>
              <dt>التخصصات</dt>
              <dd>{data.specialties.join('، ') || '—'}</dd>
              <dt>الهاتف</dt>
              <dd className="ltr" style={{ textAlign: 'right' }}>
                {data.phone || '—'}
              </dd>
              <dt>البريد المهني</dt>
              <dd className="ltr" style={{ textAlign: 'right' }}>
                {data.email}
              </dd>
              <dt>الحالة</dt>
              <dd>{data.active ? <Badge tone="green">نشط</Badge> : <Badge tone="gray">غير نشط</Badge>}</dd>
            </dl>
          )}
          <p className="hint" style={{ marginTop: 14 }}>
            لتعديل بياناتك أو تخصصاتك تواصل مع إدارة المنصة.
          </p>
        </section>
        <section className="card col-side stack" style={{ gap: 12 }}>
          <h2 className="card-title">الأمان</h2>
          <p className="small text-2" style={{ lineHeight: 1.8 }}>
            لتغيير كلمة المرور نرسل لك رابطاً إلى بريدك المهني. لا تشارك بيانات دخولك مع أي شخص.
          </p>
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
              if (ok) toast('أرسلنا رابط تغيير كلمة المرور إلى بريدك.');
            }}
          >
            إرسال رابط تغيير كلمة المرور
          </button>
        </section>
      </div>
    </>
  );
}
