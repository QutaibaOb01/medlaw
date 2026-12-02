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

export type Tone = 'amber' | 'green' | 'blue' | 'red' | 'gray' | 'teal' | 'navy';

export const ROLE_LABEL: Record<Role, string> = {
  doctor: 'طبيب',
  lawyer: 'محامٍ',
  admin: 'إدارة',
};

export const ACCOUNT_STATUS: Record<AccountStatus, { label: string; tone: Tone }> = {
  pending: { label: 'قيد المراجعة', tone: 'amber' },
  active: { label: 'مفعّل', tone: 'green' },
  rejected: { label: 'مرفوض', tone: 'red' },
  suspended: { label: 'موقوف', tone: 'gray' },
};

export const PRACTICE_TYPE: Record<PracticeType, string> = {
  hospital: 'مستشفى',
  clinic: 'عيادة',
  medical_center: 'مركز طبي',
  independent: 'ممارسة مستقلة',
};

export const INSURANCE_STATUS: Record<InsuranceStatus, string> = {
  insured: 'لدي تأمين مسؤولية مهنية',
  fund_member: 'مشترك في صندوق التأمين',
  both: 'تأمين مهني واشتراك في الصندوق',
  none: 'لا يوجد',
};

export const BILLING_CYCLE: Record<BillingCycle, string> = {
  monthly: 'شهري',
  annual: 'سنوي',
};

export const PRIORITY: Record<Priority, { label: string; tone: Tone }> = {
  standard: { label: 'عادية', tone: 'gray' },
  medium: { label: 'متوسطة', tone: 'blue' },
  high: { label: 'عالية', tone: 'red' },
};

export const REQUEST_TYPE: Record<RequestType, { label: string; short: string; prefix: string }> = {
  consultation: { label: 'استشارة قانونية', short: 'استشارة', prefix: 'CNS' },
  document_review: { label: 'مراجعة مستند', short: 'مراجعة مستند', prefix: 'DOC' },
  defense: { label: 'طلب دفاع قانوني', short: 'دفاع قانوني', prefix: 'DEF' },
  urgent: { label: 'مساعدة قانونية عاجلة', short: 'مساعدة عاجلة', prefix: 'URG' },
};

export const REQUEST_STATUS: Record<RequestStatus, { label: string; tone: Tone }> = {
  received: { label: 'تم استلام الطلب', tone: 'blue' },
  awaiting_info: { label: 'بانتظار استكمال المعلومات', tone: 'amber' },
  conflict_review: { label: 'قيد مراجعة تعارض المصالح', tone: 'amber' },
  legal_evaluation: { label: 'قيد التقييم القانوني', tone: 'amber' },
  insurance_check: { label: 'بانتظار التحقق من التغطية التأمينية', tone: 'amber' },
  approved: { label: 'تمت الموافقة على الطلب', tone: 'teal' },
  lawyer_assigned: { label: 'تم تعيين المحامي', tone: 'teal' },
  awaiting_poa: { label: 'بانتظار توقيع الوكالة', tone: 'amber' },
  in_proceedings: { label: 'قيد الإجراءات القانونية', tone: 'blue' },
  awaiting_hearing: { label: 'بانتظار جلسة المحكمة', tone: 'blue' },
  in_progress: { label: 'قيد المعالجة', tone: 'blue' },
  answered: { label: 'تم الرد', tone: 'green' },
  in_review: { label: 'قيد المراجعة', tone: 'blue' },
  completed: { label: 'مكتملة', tone: 'green' },
  updated: { label: 'تم تحديث الملف', tone: 'blue' },
  closed: { label: 'تم إغلاق الملف', tone: 'gray' },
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
  healthcare: 'الممارسون الصحيون',
};

export const DEFAULT_SECTOR = 'healthcare';

export const EVENT_KIND: Record<import('./types').EventKind, { label: string; tone: Tone }> = {
  hearing: { label: 'جلسة محكمة', tone: 'red' },
  meeting: { label: 'اجتماع', tone: 'blue' },
  call: { label: 'اتصال / جلسة مرئية', tone: 'teal' },
  deadline: { label: 'موعد نهائي', tone: 'amber' },
  other: { label: 'موعد آخر', tone: 'gray' },
};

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
  pending_review: { label: 'بانتظار التأكيد', tone: 'amber' },
  confirmed: { label: 'مؤكدة', tone: 'green' },
  rejected: { label: 'مرفوضة', tone: 'red' },
  refunded: { label: 'مستردة', tone: 'gray' },
};

export const PAYMENT_METHOD: Record<PaymentMethod, string> = {
  paypal: 'PayPal',
  cliq: 'CliQ',
  bank_transfer: 'تحويل بنكي',
  cash: 'نقداً',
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

export const URGENCY: Record<'normal' | 'urgent' | 'very_urgent', string> = {
  normal: 'عادي',
  urgent: 'مستعجل',
  very_urgent: 'مستعجل جداً',
};

export const CONTACT_METHOD: Record<'written' | 'video' | 'phone', string> = {
  written: 'رد كتابي',
  video: 'جلسة مرئية',
  phone: 'اتصال هاتفي',
};

export const ACCEPTED_FILE_TYPES =
  'application/pdf,image/png,image/jpeg,image/webp,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
