import { tr } from './i18n';

export class AppError extends Error {
  code: string;
  constructor(code: string, message?: string) {
    super(message ?? code);
    this.code = code;
  }
}

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  'auth/invalid-login-credentials': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  'auth/user-not-found': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  'auth/wrong-password': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  'auth/invalid-email': 'صيغة البريد الإلكتروني غير صحيحة.',
  'auth/email-already-in-use': 'هذا البريد الإلكتروني مسجّل مسبقاً. جرّب تسجيل الدخول.',
  'auth/weak-password': 'كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل.',
  'auth/too-many-requests': 'محاولات كثيرة متتالية. انتظر قليلاً ثم حاول مجدداً.',
  'auth/network-request-failed': 'تعذّر الاتصال بالخادم. تحقق من اتصالك بالإنترنت.',
  'auth/invalid-verification-code': 'رمز التحقق غير صحيح.',
  'auth/code-expired': 'انتهت صلاحية الرمز. اطلب رمزاً جديداً.',
  'auth/invalid-phone-number': 'رقم الهاتف غير صحيح.',
  'auth/provider-already-linked': 'رقم الهاتف موثّق مسبقاً لهذا الحساب.',
  'auth/credential-already-in-use': 'رقم الهاتف هذا مرتبط بحساب آخر.',
  'auth/account-exists-with-different-credential': 'رقم الهاتف هذا مرتبط بحساب آخر.',
  'auth/operation-not-allowed': 'طريقة التحقق هذه غير مفعّلة بعد في إعدادات Firebase.',
  'auth/billing-not-enabled': 'رسائل التحقق SMS تحتاج تفعيل خطة Blaze في Firebase.',
  'auth/not-signed-in': 'يجب تسجيل الدخول أولاً.',
  'permission-denied': 'لا تملك صلاحية تنفيذ هذا الإجراء.',
  unavailable: 'الخدمة غير متاحة حالياً. حاول بعد قليل.',
  'storage/unauthorized': 'لا تملك صلاحية رفع هذا الملف أو عرضه.',
  'storage/canceled': 'تم إلغاء رفع الملف.',
  'storage/unknown': 'تعذّر رفع الملف. حاول مجدداً.',
  'app/quota-exceeded': 'لقد استنفدت رصيدك من هذه الخدمة ضمن باقتك الحالية.',
  'app/membership-inactive': 'تحتاج عضوية فعّالة لتقديم الطلبات.',
  'app/account-pending': 'حسابك قيد المراجعة من الإدارة، وستتمكن من تقديم الطلبات بعد اعتماده.',
  'app/file-too-large': 'حجم الملف أكبر من الحد المسموح.',
  'app/file-type': 'نوع الملف غير مدعوم. المسموح: PDF أو صورة أو Word.',
  'app/uploads-disabled': 'رفع الملفات غير مفعّل بعد على الخادم.',
  'demo/file-unavailable': 'هذا الملف غير متاح للمعاينة في الوضع التجريبي.',
  'not-found': 'العنصر غير موجود أو تم حذفه.',
  'app/coupon-invalid': 'كود الخصم غير صحيح.',
  'app/coupon-expired': 'انتهت صلاحية كود الخصم أو لم يبدأ بعد.',
  'app/coupon-used-up': 'تم استنفاد عدد مرات استخدام كود الخصم.',
  'app/coupon-not-applicable': 'كود الخصم لا ينطبق على هذه الباقة أو مدة الاشتراك.',
  'app/conflict-pending': 'لا يمكن تعيين محامٍ لملف دفاع قبل اجتياز فحص تعارض المصالح.',
  'app/lawyer-no-email': 'أدخل البريد الإلكتروني المهني للمحامي أولاً.',
  'app/lawyer-has-login': 'لهذا المحامي حساب دخول مسبقاً.',
  'app/refund-window': 'انتهت المدة المسموحة لطلب الاسترداد وفق السياسة.',
  'app/not-assigned': 'هذا الملف غير مسند إليك.',
  'app/conflict-uploads': 'لا تُرفع مستندات ملف الدفاع قبل اجتياز فحص تعارض المصالح.',
  'app/request-closed': 'هذا الملف مغلق ولا يقبل مستندات جديدة.',
};

export function errorCode(e: unknown): string {
  if (e && typeof e === 'object' && 'code' in e && typeof (e as { code: unknown }).code === 'string') {
    return (e as { code: string }).code;
  }
  return '';
}

export function errorMessage(e: unknown): string {
  const code = errorCode(e);
  if (code && MESSAGES[code]) return tr(MESSAGES[code]);
  if (import.meta.env.DEV) console.error(e);
  return tr('حدث خطأ غير متوقع. حاول مرة أخرى.');
}
