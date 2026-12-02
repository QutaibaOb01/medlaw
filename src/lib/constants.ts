import type {
  AccountStatus,
  BillingCycle,
  InsuranceStatus,
  PaymentMethod,
  PaymentStatus,
  PracticeType,
  Priority,
  RequestStatus,
  RequestType,
  Role,
} from './types';
import { tr } from './i18n';

export type Tone = 'amber' | 'green' | 'blue' | 'red' | 'gray' | 'teal' | 'navy';

export const ROLE_LABEL: Record<Role, string> = {
  doctor: tr('طبيب'),
  lawyer: tr('محامٍ'),
  admin: tr('إدارة'),
};

export const ACCOUNT_STATUS: Record<AccountStatus, { label: string; tone: Tone }> = {
  pending: { label: tr('قيد المراجعة'), tone: 'amber' },
  active: { label: tr('مفعّل'), tone: 'green' },
  rejected: { label: tr('مرفوض'), tone: 'red' },
  suspended: { label: tr('موقوف'), tone: 'gray' },
};

export const PRACTICE_TYPE: Record<PracticeType, string> = {
  hospital: tr('مستشفى'),
  clinic: tr('عيادة'),
  medical_center: tr('مركز طبي'),
  independent: tr('ممارسة مستقلة'),
};

export const INSURANCE_STATUS: Record<InsuranceStatus, string> = {
  insured: tr('لدي تأمين مسؤولية مهنية'),
  fund_member: tr('مشترك في صندوق التأمين'),
  both: tr('تأمين مهني واشتراك في الصندوق'),
  none: tr('لا يوجد'),
};

/** Arabic labels kept for the canonical (Arabic) copy of stored messages. */
export const BILLING_CYCLE_AR: Record<BillingCycle, string> = {
  monthly: 'شهري',
  annual: 'سنوي',
};

export const BILLING_CYCLE: Record<BillingCycle, string> = {
  monthly: tr(BILLING_CYCLE_AR.monthly),
  annual: tr(BILLING_CYCLE_AR.annual),
};

export const PRIORITY: Record<Priority, { label: string; tone: Tone }> = {
  standard: { label: tr('عادية'), tone: 'gray' },
  medium: { label: tr('متوسطة'), tone: 'blue' },
  high: { label: tr('عالية'), tone: 'red' },
};

export const REQUEST_TYPE: Record<RequestType, { label: string; short: string; prefix: string }> = {
  consultation: { label: tr('استشارة قانونية'), short: tr('استشارة'), prefix: 'CNS' },
  document_review: { label: tr('مراجعة مستند'), short: tr('مراجعة مستند'), prefix: 'DOC' },
  defense: { label: tr('طلب دفاع قانوني'), short: tr('دفاع قانوني'), prefix: 'DEF' },
  urgent: { label: tr('مساعدة قانونية عاجلة'), short: tr('مساعدة عاجلة'), prefix: 'URG' },
};

export const REQUEST_STATUS_AR: Record<RequestStatus, string> = {
  received: 'تم استلام الطلب',
  awaiting_info: 'بانتظار استكمال المعلومات',
  conflict_review: 'قيد مراجعة تعارض المصالح',
  legal_evaluation: 'قيد التقييم القانوني',
  insurance_check: 'بانتظار التحقق من التغطية التأمينية',
  approved: 'تمت الموافقة على الطلب',
  lawyer_assigned: 'تم تعيين المحامي',
  awaiting_poa: 'بانتظار توقيع الوكالة',
  in_proceedings: 'قيد الإجراءات القانونية',
  awaiting_hearing: 'بانتظار جلسة المحكمة',
  in_progress: 'قيد المعالجة',
  answered: 'تم الرد',
  in_review: 'قيد المراجعة',
  completed: 'مكتملة',
  updated: 'تم تحديث الملف',
  closed: 'تم إغلاق الملف',
};

export const REQUEST_STATUS: Record<RequestStatus, { label: string; tone: Tone }> = {
  received: { label: tr(REQUEST_STATUS_AR.received), tone: 'blue' },
  awaiting_info: { label: tr(REQUEST_STATUS_AR.awaiting_info), tone: 'amber' },
  conflict_review: { label: tr(REQUEST_STATUS_AR.conflict_review), tone: 'amber' },
  legal_evaluation: { label: tr(REQUEST_STATUS_AR.legal_evaluation), tone: 'amber' },
  insurance_check: { label: tr(REQUEST_STATUS_AR.insurance_check), tone: 'amber' },
  approved: { label: tr(REQUEST_STATUS_AR.approved), tone: 'teal' },
  lawyer_assigned: { label: tr(REQUEST_STATUS_AR.lawyer_assigned), tone: 'teal' },
  awaiting_poa: { label: tr(REQUEST_STATUS_AR.awaiting_poa), tone: 'amber' },
  in_proceedings: { label: tr(REQUEST_STATUS_AR.in_proceedings), tone: 'blue' },
  awaiting_hearing: { label: tr(REQUEST_STATUS_AR.awaiting_hearing), tone: 'blue' },
  in_progress: { label: tr(REQUEST_STATUS_AR.in_progress), tone: 'blue' },
  answered: { label: tr(REQUEST_STATUS_AR.answered), tone: 'green' },
  in_review: { label: tr(REQUEST_STATUS_AR.in_review), tone: 'blue' },
  completed: { label: tr(REQUEST_STATUS_AR.completed), tone: 'green' },
  updated: { label: tr(REQUEST_STATUS_AR.updated), tone: 'blue' },
  closed: { label: tr(REQUEST_STATUS_AR.closed), tone: 'gray' },
};

/** The status path shown to the doctor for each request type (spec §5 for defense). */
export const STATUS_FLOW: Record<RequestType, RequestStatus[]> = {
  defense: [
    'received',
    'conflict_review',
    'legal_evaluation',
    'insurance_check',
    'approved',
    'lawyer_assigned',
    'awaiting_poa',
    'in_proceedings',
    'awaiting_hearing',
    'closed',
  ],
  urgent: ['received', 'in_progress', 'lawyer_assigned', 'closed'],
  consultation: ['received', 'in_progress', 'answered', 'closed'],
  document_review: ['received', 'in_review', 'completed', 'closed'],
};

/** Statuses an admin may set for each type (awaiting_info is always available). */
export const ADMIN_STATUSES: Record<RequestType, RequestStatus[]> = {
  defense: [...STATUS_FLOW.defense.slice(0, -1), 'updated', 'awaiting_info', 'closed'],
  urgent: ['received', 'in_progress', 'lawyer_assigned', 'updated', 'awaiting_info', 'closed'],
  consultation: ['received', 'in_progress', 'answered', 'awaiting_info', 'closed'],
  document_review: ['received', 'in_review', 'completed', 'awaiting_info', 'closed'],
};

/** Statuses the assigned lawyer may set (assignment itself stays with the admin). */
export const LAWYER_STATUSES: Record<RequestType, RequestStatus[]> = {
  defense: ['awaiting_poa', 'in_proceedings', 'awaiting_hearing', 'updated', 'awaiting_info', 'closed'],
  urgent: ['in_progress', 'updated', 'awaiting_info', 'closed'],
  consultation: ['in_progress', 'answered', 'awaiting_info', 'closed'],
  document_review: ['in_review', 'completed', 'awaiting_info', 'closed'],
};

export const SECTORS: Record<string, string> = {
  healthcare: tr('الممارسون الصحيون'),
};

export const DEFAULT_SECTOR = 'healthcare';

export const EVENT_KIND_AR: Record<import('./types').EventKind, string> = {
  hearing: 'جلسة محكمة',
  meeting: 'اجتماع',
  call: 'اتصال / جلسة مرئية',
  deadline: 'موعد نهائي',
  other: 'موعد آخر',
};

export const EVENT_KIND: Record<import('./types').EventKind, { label: string; tone: Tone }> = {
  hearing: { label: tr(EVENT_KIND_AR.hearing), tone: 'red' },
  meeting: { label: tr(EVENT_KIND_AR.meeting), tone: 'blue' },
  call: { label: tr(EVENT_KIND_AR.call), tone: 'teal' },
  deadline: { label: tr(EVENT_KIND_AR.deadline), tone: 'amber' },
  other: { label: tr(EVENT_KIND_AR.other), tone: 'gray' },
};

/* Canonical data values (stored in Arabic, translated only for display with tr()). */
export const ARTICLE_CATEGORIES = [
  'الشكاوى الطبية',
  'الاستدعاءات والتحقيقات',
  'التوثيق الطبي',
  'الموافقة المستنيرة',
  'حقوق الطبيب وواجباته',
  'قانون المسؤولية الطبية والصحية',
  'العقود الطبية',
  'تحديثات التشريعات',
  'نماذج وقوائم تحقق',
];

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  pending_review: { label: tr('بانتظار التأكيد'), tone: 'amber' },
  confirmed: { label: tr('مؤكدة'), tone: 'green' },
  rejected: { label: tr('مرفوضة'), tone: 'red' },
  refunded: { label: tr('مستردة'), tone: 'gray' },
};

export const PAYMENT_METHOD_AR: Record<PaymentMethod, string> = {
  paypal: 'PayPal',
  cliq: 'CliQ',
  bank_transfer: 'تحويل بنكي',
  cash: 'نقداً',
};

export const PAYMENT_METHOD: Record<PaymentMethod, string> = {
  paypal: tr(PAYMENT_METHOD_AR.paypal),
  cliq: tr(PAYMENT_METHOD_AR.cliq),
  bank_transfer: tr(PAYMENT_METHOD_AR.bank_transfer),
  cash: tr(PAYMENT_METHOD_AR.cash),
};

export const LEGAL_AREAS = [
  'المسؤولية الطبية',
  'الشكاوى والمساءلات المهنية',
  'القضايا الجزائية',
  'حقوق الطبيب والتزاماته',
  'عقود العمل الطبية',
  'عقود الشراكة والتشغيل الطبي',
  'التراخيص والامتثال المهني',
  'الموافقات المستنيرة والتوثيق الطبي',
  'العلاقة القانونية بين الطبيب والمنشأة الطبية',
];

export const DOCUMENT_TYPES = [
  'عقد عمل',
  'عقد تقديم خدمات طبية',
  'عقد شراكة',
  'نموذج موافقة مستنيرة',
  'نموذج إقرار طبي',
  'سياسة عيادة أو مركز طبي',
  'نموذج التعامل مع الشكاوى',
  'مستند قانوني أو إداري آخر',
];

export const INCIDENT_TYPES = [
  'شكوى مرتبطة بممارسة المهنة',
  'بلاغ أو ادعاء بوقوع خطأ طبي',
  'استدعاء من جهة تحقيق أو جهة رسمية',
  'مساءلة جزائية مرتبطة بالممارسة الطبية',
  'دعوى جزائية أمام المحاكم النظامية',
  'إجراء قانوني قد يؤدي إلى مساءلة جزائية',
];

export const SPECIALTIES = [
  'طب عام',
  'طب الأسنان',
  'جراحة عامة',
  'جراحة العظام',
  'النسائية والتوليد',
  'طب الأطفال',
  'الباطنية',
  'التخدير',
  'الأشعة',
  'الطوارئ',
  'الجلدية والتجميل',
  'العيون',
  'الأنف والأذن والحنجرة',
  'القلب',
  'الطب النفسي',
  'تخصص آخر',
];

/** Support-message topics. Stored in Arabic (canonical) and translated when displayed. */
export const SUPPORT_TOPICS = ['الحساب والتسجيل', 'العضوية والدفع', 'الفواتير والاسترداد', 'مشكلة تقنية في المنصة', 'اقتراح أو ملاحظة'];

/** Subject stored for a contact-form message sent without one. */
export const CONTACT_DEFAULT_SUBJECT = 'استفسار عام';

/** Default author shown on knowledge-center articles. */
export const DEFAULT_ARTICLE_AUTHOR = 'الفريق القانوني';

export const URGENCY: Record<'normal' | 'urgent' | 'very_urgent', string> = {
  normal: tr('عادي'),
  urgent: tr('مستعجل'),
  very_urgent: tr('مستعجل جداً'),
};

export const CONTACT_METHOD: Record<'written' | 'video' | 'phone', string> = {
  written: tr('رد كتابي'),
  video: tr('جلسة مرئية'),
  phone: tr('اتصال هاتفي'),
};

export const ACCEPTED_FILE_TYPES =
  'application/pdf,image/png,image/jpeg,image/webp,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
