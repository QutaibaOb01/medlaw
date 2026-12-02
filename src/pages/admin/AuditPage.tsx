import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Badge, Empty, LoadError, PageLoading } from '../../components/ui';
import { listAudit } from '../../lib/api/core';
import { ROLE_LABEL } from '../../lib/constants';
import { downloadCsv, isoDate } from '../../lib/csv';
import { formatDateTime } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import type { AuditEntry, Role } from '../../lib/types';

/** Human labels for audit actions; unknown actions are shown as-is. */
const ACTION_LABEL: Record<string, string> = {
  'auth.login': 'تسجيل دخول',
  'account.registered': 'تسجيل حساب جديد',
  'account.phone_verified': 'توثيق رقم الهاتف',
  'account.created_by_admin': 'إنشاء حساب من الإدارة',
  'user.active': 'اعتماد حساب',
  'user.rejected': 'رفض حساب',
  'user.suspended': 'إيقاف حساب',
  'user.pending': 'إعادة حساب للمراجعة',
  'user.profile_updated': 'تعديل الملف المهني',
  'user.updated_by_admin': 'تعديل بيانات عضو من الإدارة',
  'request.created': 'إنشاء طلب',
  'request.updated': 'تحديث ملف (إدارة)',
  'request.lawyer_updated': 'تحديث ملف (محامٍ)',
  'request.note_added': 'إضافة ملاحظة / رسالة',
  'request.conflict_cleared': 'اجتياز فحص التعارض',
  'request.conflict_conflict': 'رفض لوجود تعارض',
  'request.file_uploaded': 'رفع مستند',
  'request.file_opened': 'فتح / تحميل مستند',
  'event.created': 'إضافة موعد',
  'event.cancelled': 'إلغاء موعد',
  'time.logged': 'تسجيل وقت عمل',
  'payment.submitted': 'تقديم دفعة',
  'payment.confirmed': 'تأكيد دفعة',
  'payment.rejected': 'رفض دفعة',
  'payment.recorded': 'تسجيل دفعة يدوياً',
  'payment.refund_requested': 'طلب استرداد',
  'payment.refunded': 'موافقة على استرداد',
  'payment.refund_declined': 'رفض استرداد',
  'membership.cancelled': 'إيقاف عضوية',
  'package.saved': 'تعديل باقة',
  'package.created': 'إنشاء باقة',
  'package.seeded': 'إنشاء الباقات الافتراضية',
  'coupon.created': 'إنشاء كوبون',
  'coupon.updated': 'تعديل كوبون',
  'lawyer.created': 'إضافة محامٍ',
  'lawyer.updated': 'تعديل بيانات محامٍ',
  'lawyer.login_created': 'إنشاء حساب دخول لمحامٍ',
  'lawyer.license_verified': 'تأكيد ترخيص محامٍ',
  'lawyer.license_unverified': 'إلغاء تأكيد ترخيص',
  'lawyer.document_uploaded': 'رفع مستند تحقق لمحامٍ',
  'article.created': 'إضافة مقال',
  'article.updated': 'تعديل مقال',
  'support.message_sent': 'رسالة دعم',
  'support.replied': 'رد على رسالة',
  'support.closed': 'إغلاق رسالة',
  'settings.updated': 'تعديل الإعدادات أو النصوص',
};

const TARGET_LINK: Record<string, (id: string) => string> = {
  request: (id) => `/admin/requests/${id}`,
  user: (id) => `/admin/members/${id}`,
  payment: (id) => `/admin/payments/${id}/invoice`,
  membership: (id) => `/admin/members/${id}`,
};

const label = (e: AuditEntry) => ACTION_LABEL[e.action] ?? e.action;

/** Append-only audit trail (§14-هـ, §17): nobody can edit or delete entries — enforced by the rules. */
export function AuditPage() {
  const { data, loading, error, reload } = useLoad(() => listAudit(1000), []);
  const [role, setRole] = useState<Role | 'system' | ''>('');
  const [q, setQ] = useState('');

  if (loading && !data) return <PageLoading />;
  if (error || !data) return <LoadError message={error ?? ''} onRetry={reload} />;

  const term = q.trim().toLowerCase();
  const rows = data.filter(
    (e) => (!role || e.actorRole === role) && (!term || [e.actorName, label(e), e.details, e.targetId].some((v) => v?.toLowerCase().includes(term))),
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>سجل الإجراءات</h1>
          <p>كل عملية دخول وتعديل ورفع وتحميل مسجّلة بالتاريخ والوقت واسم المستخدم. السجل غير قابل للتعديل أو الحذف.</p>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          disabled={!rows.length}
          onClick={() =>
            downloadCsv(`medlaw-audit-${isoDate(Date.now())}`, rows, [
              { label: 'التاريخ والوقت', value: (e) => new Date(e.createdAt).toISOString() },
              { label: 'المستخدم', value: (e) => e.actorName },
              { label: 'الدور', value: (e) => (e.actorRole === 'system' ? 'النظام' : ROLE_LABEL[e.actorRole]) },
              { label: 'الإجراء', value: (e) => label(e) },
              { label: 'النوع', value: (e) => e.targetType },
              { label: 'المعرّف', value: (e) => e.targetId },
              { label: 'التفاصيل', value: (e) => e.details },
            ])
          }
        >
          <Icon name="download" size={18} />
          تصدير CSV
        </button>
      </div>
      <div className="toolbar">
        <div className="pills" role="group" aria-label="الدور">
          {([['', 'الكل'], ['admin', 'الإدارة'], ['lawyer', 'المحامون'], ['doctor', 'الأطباء']] as const).map(([r, l]) => (
            <button key={r} type="button" className="pill" aria-pressed={role === r} onClick={() => setRole(r)}>
              {l}
            </button>
          ))}
        </div>
        <label htmlFor="asearch" className="sr-only">
          بحث
        </label>
        <input id="asearch" className="input" placeholder="بحث بالاسم أو الإجراء أو التفاصيل…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <section className="card">
        {rows.length === 0 ? (
          <Empty icon="list">لا توجد إجراءات مطابقة.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 860 }}>
              <thead>
                <tr>
                  <th>التاريخ والوقت</th>
                  <th>المستخدم</th>
                  <th>الإجراء</th>
                  <th>التفاصيل</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => {
                  const link = TARGET_LINK[e.targetType]?.(e.targetId);
                  return (
                    <tr key={e.id}>
                      <td className="nowrap small">{formatDateTime(e.createdAt)}</td>
                      <td className="nowrap">
                        {e.actorName} <Badge tone={e.actorRole === 'admin' ? 'navy' : e.actorRole === 'lawyer' ? 'teal' : 'gray'}>{e.actorRole === 'system' ? 'النظام' : ROLE_LABEL[e.actorRole]}</Badge>
                      </td>
                      <td className="nowrap">{label(e)}</td>
                      <td className="small">
                        {link && e.targetId !== '*' ? <Link to={link}>{e.details || e.targetId}</Link> : e.details || e.targetId}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
