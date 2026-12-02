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
import { tr } from '../../lib/i18n';

/** Human labels for audit actions; unknown actions are shown as-is. */
const ACTION_LABEL: Record<string, string> = {
  'auth.login': tr('تسجيل دخول'),
  'account.registered': tr('تسجيل حساب جديد'),
  'account.phone_verified': tr('توثيق رقم الهاتف'),
  'account.created_by_admin': tr('إنشاء حساب من الإدارة'),
  'user.active': tr('اعتماد حساب'),
  'user.rejected': tr('رفض حساب'),
  'user.suspended': tr('إيقاف حساب'),
  'user.pending': tr('إعادة حساب للمراجعة'),
  'user.profile_updated': tr('تعديل الملف المهني'),
  'user.updated_by_admin': tr('تعديل بيانات عضو من الإدارة'),
  'request.created': tr('إنشاء طلب'),
  'request.updated': tr('تحديث ملف (إدارة)'),
  'request.lawyer_updated': tr('تحديث ملف (محامٍ)'),
  'request.note_added': tr('إضافة ملاحظة / رسالة'),
  'request.conflict_cleared': tr('اجتياز فحص التعارض'),
  'request.conflict_conflict': tr('رفض لوجود تعارض'),
  'request.file_uploaded': tr('رفع مستند'),
  'request.file_opened': tr('فتح / تحميل مستند'),
  'event.created': tr('إضافة موعد'),
  'event.cancelled': tr('إلغاء موعد'),
  'time.logged': tr('تسجيل وقت عمل'),
  'payment.submitted': tr('تقديم دفعة'),
  'payment.confirmed': tr('تأكيد دفعة'),
  'payment.rejected': tr('رفض دفعة'),
  'payment.recorded': tr('تسجيل دفعة يدوياً'),
  'payment.refund_requested': tr('تقديم طلب استرداد'),
  'payment.refunded': tr('موافقة على استرداد'),
  'payment.refund_declined': tr('رفض استرداد'),
  'membership.cancelled': tr('إيقاف عضوية'),
  'package.saved': tr('تعديل باقة'),
  'package.created': tr('إنشاء باقة'),
  'package.seeded': tr('إنشاء الباقات الافتراضية'),
  'coupon.created': tr('إنشاء كوبون'),
  'coupon.updated': tr('تعديل كوبون'),
  'lawyer.created': tr('تمت إضافة محامٍ'),
  'lawyer.updated': tr('تعديل بيانات محامٍ'),
  'lawyer.login_created': tr('إنشاء حساب دخول لمحامٍ'),
  'lawyer.license_verified': tr('تأكيد ترخيص محامٍ'),
  'lawyer.license_unverified': tr('إلغاء تأكيد ترخيص'),
  'lawyer.document_uploaded': tr('رفع مستند تحقق لمحامٍ'),
  'article.created': tr('إضافة مقال'),
  'article.updated': tr('تعديل مقال'),
  'support.message_sent': tr('إرسال رسالة دعم'),
  'support.replied': tr('رد على رسالة'),
  'support.closed': tr('إغلاق رسالة'),
  'settings.updated': tr('تعديل الإعدادات أو النصوص'),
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
          <h1>{tr('سجل الإجراءات')}</h1>
          <p>{tr('كل عملية دخول وتعديل ورفع وتحميل مسجّلة بالتاريخ والوقت واسم المستخدم. السجل غير قابل للتعديل أو الحذف.')}</p>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          disabled={!rows.length}
          onClick={() =>
            downloadCsv(`medlaw-audit-${isoDate(Date.now())}`, rows, [
              { label: tr('التاريخ والوقت'), value: (e) => new Date(e.createdAt).toISOString() },
              { label: tr('المستخدم'), value: (e) => e.actorName },
              { label: tr('الدور'), value: (e) => (e.actorRole === 'system' ? tr('النظام') : ROLE_LABEL[e.actorRole]) },
              { label: tr('الإجراء'), value: (e) => label(e) },
              { label: tr('النوع'), value: (e) => e.targetType },
              { label: tr('المعرّف'), value: (e) => e.targetId },
              { label: tr('التفاصيل'), value: (e) => e.details },
            ])
          }
        >
          <Icon name="download" size={18} />
          {tr('تصدير CSV')}</button>
      </div>
      <div className="toolbar">
        <div className="pills" role="group" aria-label={tr('الدور')}>
          {([['', tr('الكل')], ['admin', tr('الإدارة')], ['lawyer', tr('المحامون')], ['doctor', tr('الأطباء')]] as const).map(([r, l]) => (
            <button key={r} type="button" className="pill" aria-pressed={role === r} onClick={() => setRole(r)}>
              {l}
            </button>
          ))}
        </div>
        <label htmlFor="asearch" className="sr-only">
          {tr('بحث')}</label>
        <input id="asearch" className="input" placeholder={tr('بحث بالاسم أو الإجراء أو التفاصيل…')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <section className="card">
        {rows.length === 0 ? (
          <Empty icon="list">{tr('لا توجد إجراءات مطابقة.')}</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 860 }}>
              <thead>
                <tr>
                  <th>{tr('التاريخ والوقت')}</th>
                  <th>{tr('المستخدم')}</th>
                  <th>{tr('الإجراء')}</th>
                  <th>{tr('التفاصيل')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => {
                  const link = TARGET_LINK[e.targetType]?.(e.targetId);
                  return (
                    <tr key={e.id}>
                      <td className="nowrap small">{formatDateTime(e.createdAt)}</td>
                      <td className="nowrap">
                        {e.actorName} <Badge tone={e.actorRole === 'admin' ? 'navy' : e.actorRole === 'lawyer' ? 'teal' : 'gray'}>{e.actorRole === 'system' ? tr('النظام') : ROLE_LABEL[e.actorRole]}</Badge>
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
