import type { Package, SiteSettings } from './types';

/**
 * Initial packages from the project brief (§4). These are only seed values: the admin
 * creates/edits packages, prices, quotas and features from the dashboard (§22-2).
 */
export const DEFAULT_PACKAGES: Package[] = [
  {
    id: 'basic',
    sector: 'healthcare',
    code: 'BASIC',
    tagline: 'الحماية الأساسية للطبيب',
    monthlyPrice: 10,
    annualPrice: 120,
    consultationsPerYear: 2,
    documentReviewsPerYear: 1,
    discountPercent: 10,
    priority: 'standard',
    features: [
      'إنشاء حساب وملف مهني للطبيب',
      'استشارتان قانونيتان سنوياً',
      'فتح ملف قانوني إلكتروني',
      'مراجعة مستند قانوني واحد سنوياً',
      'خصم 10% على الخدمات القانونية الإضافية غير المشمولة',
      'الإشعارات المتعلقة بالملفات والطلبات',
      'الوصول إلى المكتبة القانونية والتوعوية',
    ],
    coveredStages: [],
    cycles: ['monthly', 'annual'],
    en: {
      tagline: 'Essential protection for the physician',
      features: [
        'Account and professional profile',
        'Two legal consultations per year',
        'Electronic legal file',
        'Review of one legal document per year',
        '10% discount on additional legal services not covered',
        'Notifications about your files and requests',
        'Access to the legal and awareness library',
      ],
      coveredStages: [],
    },
    highlighted: false,
    active: true,
    order: 1,
    updatedAt: 0,
  },
  {
    id: 'plus',
    sector: 'healthcare',
    code: 'PLUS',
    tagline: 'للطبيب الذي يحتاج متابعة أكثر',
    monthlyPrice: 20,
    annualPrice: 240,
    consultationsPerYear: 4,
    documentReviewsPerYear: 3,
    discountPercent: 20,
    priority: 'medium',
    features: [
      'جميع مزايا BASIC',
      '4 استشارات قانونية سنوياً',
      'مراجعة 3 مستندات سنوياً',
      'خصم 20% على الخدمات القانونية الإضافية غير المشمولة',
      'أولوية متوسطة في معالجة الطلبات',
      'متابعة إدارية للملفات القانونية',
      'الوصول إلى النماذج والأدلة القانونية المتخصصة',
    ],
    coveredStages: [],
    cycles: ['monthly', 'annual'],
    en: {
      tagline: 'For physicians who need closer follow-up',
      features: [
        'Everything in BASIC',
        '4 legal consultations per year',
        'Review of 3 documents per year',
        '20% discount on additional legal services not covered',
        'Medium priority for your requests',
        'Administrative follow-up of your legal files',
        'Access to specialised legal templates and guides',
      ],
      coveredStages: [],
    },
    highlighted: true,
    active: true,
    order: 2,
    updatedAt: 0,
  },
  {
    id: 'premium',
    sector: 'healthcare',
    code: 'PREMIUM',
    tagline: 'حماية موسّعة وأولوية عالية',
    monthlyPrice: 35,
    annualPrice: 420,
    consultationsPerYear: 8,
    documentReviewsPerYear: 6,
    discountPercent: 30,
    priority: 'high',
    features: [
      'جميع مزايا PLUS',
      '8 استشارات قانونية سنوياً',
      'مراجعة 6 مستندات سنوياً',
      'خصم 30% على الخدمات القانونية الإضافية غير المشمولة',
      'أولوية عالية في استقبال الطلبات',
      'متابعة إدارية موسّعة للملفات',
      'جلسة استشارية متخصصة وفق ضوابط الباقة',
    ],
    coveredStages: [],
    cycles: ['monthly', 'annual'],
    en: {
      tagline: 'Extended protection with high priority',
      features: [
        'Everything in PLUS',
        '8 legal consultations per year',
        'Review of 6 documents per year',
        '30% discount on additional legal services not covered',
        'High priority when receiving requests',
        'Extended administrative follow-up of your files',
        'Specialised consultation session within the package rules',
      ],
      coveredStages: [],
    },
    highlighted: false,
    active: true,
    order: 3,
    updatedAt: 0,
  },
];

const DRAFT = 'مسودة أولية — يجب مراجعتها واعتمادها من محامٍ قبل الإطلاق.';
const DRAFT_EN = 'Initial draft — must be reviewed and approved by a lawyer before launch.';

export const DEFAULT_SETTINGS: SiteSettings = {
  id: 'site',
  companyName: 'MedLaw',
  companyRegistration: '',
  contactPhone: '',
  contactEmail: 'info@pioneersint.com',
  address: 'عمّان، الأردن',
  usdRate: 1.41,
  maxUploadMb: 20,
  maxDocumentPages: 30,
  renewalReminderDays: 7,
  bankTransferInfo: '',
  cliqAlias: '',
  privacyPolicy: `${DRAFT}

1. البيانات التي نجمعها: بيانات الحساب والملف المهني، وبيانات الطلبات والمستندات التي ترفعها.
2. الغرض: تقديم خدمات العضوية والخدمات القانونية وإدارة الملفات والتواصل معك.
3. الحساسية: نتعامل مع البيانات الصحية والقانونية باعتبارها بيانات حساسة وفق قانون حماية البيانات الشخصية الأردني رقم 24 لسنة 2023.
4. الوصول: لا يطّلع على ملفك إلا أنت والإدارة المخوّلة والمحامي المكلّف بعد فحص تعارض المصالح.
5. لا نستخدم بيانات المرضى أو الملفات الطبية في التسويق أو التدريب أو أي غرض غير مصرّح به.
6. الاحتفاظ: نحتفظ بالبيانات للمدة اللازمة للغرض وللالتزامات القانونية.
7. الاختراقات: نتبع إجراءات للتعامل مع أي اختراق أو تسرب ونُخطر المتأثرين والجهات المختصة وفق القانون.
8. حقوقك: يمكنك طلب الاطلاع على بياناتك أو تصحيحها عبر التواصل معنا.`,
  terms: `${DRAFT}

1. MedLaw منصة لإدارة العضويات والخدمات القانونية، وتُقدَّم الخدمات القانونية من خلال محامين أردنيين مرخّصين مستقلين وفق الاتفاقيات والوكالات اللازمة.
2. لا تضمن المنصة نتيجة أي قضية.
3. لا تشمل العضوية التعويضات أو الغرامات أو الرسوم القضائية أو أتعاب الخبراء أو المصاريف غير المحددة صراحة في الباقة.
4. لا تشمل العضوية الوقائع السابقة للاشتراك إلا بموافقة خاصة واتفاق مستقل.
5. تُحدَّد مراحل التقاضي المشمولة في كل باقة ضمن صفحة الباقات واتفاقية العضوية.
6. لا يجوز تأخير إخطار شركة التأمين أو الصندوق أو أي جهة مختصة بسبب إجراءات المنصة.
7. يُطبّق خصم الباقة على الخدمات الإضافية غير المشمولة فقط.
8. تُفعَّل العضوية بعد مراجعة بيانات الطبيب وتأكيد الدفع، وتتوقف مزاياها عند انتهاء الاشتراك.
9. رسوم العضوية التي تحصّلها المنصة منفصلة عن أتعاب المحاماة والرسوم والمصاريف الخاصة بالقضية.`,
  legal: {
    registrationConsent:
      'أوافق على سياسة الخصوصية والشروط والأحكام، وعلى معالجة بياناتي المهنية لغرض تقديم الخدمة وفق قانون حماية البيانات الشخصية الأردني.',
    consultationDefinition:
      'الاستشارة: إجابة قانونية على سؤال أو مشكلة محددة واحدة، تُقدَّم كتابياً أو عبر جلسة حتى 30 دقيقة حسب الباقة، ولا تشمل صياغة العقود أو التمثيل أمام أي جهة.',
    defenseTerms:
      'أفهم أن المنصة لا تضمن نتيجة القضية، وأن العضوية لا تشمل التعويضات أو الغرامات أو الرسوم القضائية أو أتعاب الخبراء، وأن قبول الملف يتم بعد فحص تعارض المصالح والتحقق من سريان العضوية.',
    insuranceNotice:
      'إذا كان لديك تأمين مسؤولية مهنية أو اشتراك في صندوق التأمين، فلا تؤخر إخطارهم أو أي جهة مختصة بسبب إجراءات المنصة.',
    urgentDisclaimer:
      'هذا البلاغ ليس بديلاً عن الاتصال بالطوارئ أو الجهات الرسمية، ولا يوقف أي موعد قانوني. التزم بالمواعيد المحددة في أي إشعار وصلك.',
    paymentTerms:
      'بالدفع أنت توافق على الشروط والأحكام. لا تشمل العضوية التعويضات أو الغرامات أو الرسوم القضائية، والخصم يطبق على الخدمات الإضافية غير المشمولة فقط.',
    refundPolicy: `${DRAFT}\nيمكن طلب استرداد رسوم العضوية خلال 14 يوماً من الدفع إذا لم تُستخدم أي خدمة، ولا تُسترد الرسوم بعد استخدام أي استشارة أو مراجعة أو فتح ملف دفاع.`,
    educationalDisclaimer: 'المحتوى التثقيفي في مركز المعرفة لا يُعد استشارة قانونية شخصية.',
    footerDisclaimer: 'تُقدَّم الخدمات القانونية من خلال محامين مرخّصين مستقلين، والمحتوى التثقيفي لا يُعد استشارة قانونية.',
    invoiceNote: 'هذه الفاتورة تخص رسوم عضوية المنصة فقط، ولا تشمل أتعاب المحاماة أو الرسوم والمصاريف الخاصة بأي قضية.',
    packagesNote:
      'الخصم على الخدمات الإضافية غير المشمولة فقط. لا تشمل العضوية التعويضات أو الغرامات أو الرسوم القضائية، ولا تضمن نتيجة أي قضية.',
  },
  faq: [
    {
      q: 'هل تضمن MedLaw نتيجة القضية؟',
      a: 'لا. يتولى محامٍ مرخّص ومتخصص الدفاع عنك وفق القانون ومصلحتك، لكن لا يمكن لأي جهة أن تضمن نتيجة قضية.',
    },
    {
      q: 'هل تشمل العضوية التعويضات أو الغرامات أو الرسوم القضائية؟',
      a: 'لا. لا تشمل العضوية التعويضات أو الغرامات أو الرسوم القضائية أو أتعاب الخبراء أو المصاريف غير المحددة صراحة في الباقة.',
    },
    {
      q: 'هل تُغطّى الوقائع التي حدثت قبل اشتراكي؟',
      a: 'لا تشمل العضوية الوقائع السابقة للاشتراك إلا بموافقة خاصة واتفاق مستقل.',
    },
    {
      q: 'ما الفرق بين الاستشارة ومراجعة المستند؟',
      a: 'الاستشارة إجابة قانونية على سؤال أو مشكلة محددة، كتابياً أو بجلسة مرئية حسب الباقة. أما المراجعة فهي فحص مستند ترفعه (عقد، نموذج موافقة، سياسة عيادة) وإعادته مع الملاحظات أو نسخة معدّلة.',
    },
    {
      q: 'من يستطيع الاطلاع على ملفي ومستنداتي؟',
      a: 'أنت والإدارة المخوّلة والمحامي المكلّف بملفك فقط، وذلك بعد فحص تعارض المصالح وتوقيع الوكالة عند الحاجة.',
    },
    {
      q: 'كيف أدفع الاشتراك؟',
      a: 'إلكترونياً عبر PayPal، أو عبر CliQ أو التحويل البنكي، وتُفعَّل العضوية بعد مراجعة بياناتك وتأكيد الدفع.',
    },
    {
      q: 'ماذا يحدث إذا استنفدت رصيد الاستشارات؟',
      a: 'يمكنك طلب الخدمة كخدمة إضافية بخصم باقتك، أو ترقية باقتك في أي وقت من حسابك.',
    },
    {
      q: 'هل يمكنني إلغاء الاشتراك واسترداد الرسوم؟',
      a: 'نعم وفق سياسة الاسترداد المنشورة في المنصة، ويُقدَّم الطلب من صفحة العضوية في حسابك.',
    },
  ],
  en: {
    companyName: 'MedLaw',
    address: 'Amman, Jordan',
    bankTransferInfo: '',
    privacyPolicy: `${DRAFT_EN}

1. Data we collect: your account and professional profile, and the requests and documents you upload.
2. Purpose: providing membership and legal services, managing files and communicating with you.
3. Sensitivity: health and legal data are treated as sensitive personal data under the Jordanian Personal Data Protection Law No. 24 of 2023.
4. Access: only you, authorised administrators and the assigned lawyer (after the conflict-of-interest check) can see your file.
5. We never use patient data or medical files for marketing, training or any other unauthorised purpose.
6. Retention: data is kept only as long as needed for its purpose and our legal obligations.
7. Breaches: we follow a procedure to handle any breach or leak and notify those affected and the competent authorities as required by law.
8. Your rights: you can ask to access or correct your data by contacting us.`,
    terms: `${DRAFT_EN}

1. MedLaw is a platform for managing memberships and legal services; legal services are provided by independent licensed Jordanian lawyers under the required agreements and powers of attorney.
2. The platform does not guarantee the outcome of any case.
3. Membership does not cover compensation, fines, court fees, expert fees or expenses not expressly included in the package.
4. Membership does not cover incidents that occurred before subscribing, except with special approval and a separate agreement.
5. The litigation stages covered by each package are set out on the packages page and in the membership agreement.
6. Notifying an insurer, the insurance fund or any competent authority must not be delayed because of the platform's procedures.
7. The package discount applies only to additional services not already covered.
8. Membership is activated after the physician's data is reviewed and payment is confirmed, and its benefits stop when the subscription ends.
9. Membership fees collected by the platform are separate from lawyers' fees and from case fees and expenses.`,
    legal: {
      registrationConsent:
        'I agree to the Privacy Policy and the Terms & Conditions, and to the processing of my professional data to provide the service under the Jordanian Personal Data Protection Law.',
      consultationDefinition:
        'A consultation is a legal answer to one specific question or problem, given in writing or in a session of up to 30 minutes depending on the package. It does not include drafting contracts or representation before any authority.',
      defenseTerms:
        'I understand that the platform does not guarantee the outcome of the case, that membership does not cover compensation, fines, court fees or expert fees, and that the file is accepted only after the conflict-of-interest check and confirmation that the membership is valid.',
      insuranceNotice:
        'If you have professional liability insurance or a medical insurance fund subscription, do not delay notifying them or any competent authority because of the platform\'s procedures.',
      urgentDisclaimer:
        'This report is not a substitute for calling emergency services or the official authorities, and it does not stop any legal deadline. Keep to the deadlines in any notice you received.',
      paymentTerms:
        'By paying you agree to the Terms & Conditions. Membership does not cover compensation, fines or court fees, and the discount applies only to additional services not covered.',
      refundPolicy: `${DRAFT_EN}\nMembership fees can be refunded within 14 days of payment if no service has been used. Fees are not refunded once a consultation, a review or a defense file has been used.`,
      educationalDisclaimer: 'Educational content in the Knowledge Center is not personal legal advice.',
      footerDisclaimer: 'Legal services are provided by independent licensed lawyers; educational content is not legal advice.',
      invoiceNote: 'This invoice covers platform membership fees only and does not include lawyers\' fees or any case fees and expenses.',
      packagesNote:
        'The discount applies only to additional services not covered. Membership does not cover compensation, fines or court fees, and does not guarantee the outcome of any case.',
    },
    faq: [
      {
        q: 'Does MedLaw guarantee the outcome of a case?',
        a: 'No. A licensed, specialised lawyer defends you in line with the law and your interests, but no one can guarantee the outcome of a case.',
      },
      {
        q: 'Does membership cover compensation, fines or court fees?',
        a: 'No. Membership does not cover compensation, fines, court fees, expert fees or expenses not expressly included in the package.',
      },
      {
        q: 'Are incidents that happened before I subscribed covered?',
        a: 'Membership does not cover incidents before subscribing, except with special approval and a separate agreement.',
      },
      {
        q: 'What is the difference between a consultation and a document review?',
        a: 'A consultation is a legal answer to a specific question or problem, in writing or by video session depending on your package. A review is the examination of a document you upload (a contract, consent form or clinic policy), returned with comments or a revised version.',
      },
      {
        q: 'Who can see my file and documents?',
        a: 'Only you, authorised administrators and the lawyer assigned to your file — after the conflict-of-interest check and, where needed, the signing of the power of attorney.',
      },
      {
        q: 'How do I pay?',
        a: 'Online with PayPal, or by CliQ or bank transfer. Membership is activated after your data is reviewed and the payment is confirmed.',
      },
      {
        q: 'What if I use up my consultations?',
        a: 'You can request the service as an additional service at your package discount, or upgrade your package at any time from your account.',
      },
      {
        q: 'Can I cancel and get a refund?',
        a: 'Yes, according to the refund policy published on the platform; you can submit the request from the membership page in your account.',
      },
    ],
  },
  updatedAt: 0,
};
