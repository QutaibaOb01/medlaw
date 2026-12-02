import { DEFAULT_PACKAGES, DEFAULT_SETTINGS } from '../defaults';
import type { DocData } from './types';
import { localStamp } from '../format';

export const SEED_VERSION = 4;

export interface DemoStore {
  version: number;
  collections: Record<string, Record<string, DocData>>;
  accounts: Record<string, { uid: string; password: string; phoneNumber: string | null }>;
  session: string | null;
}

export const DEMO_PASSWORD = 'Demo@1234';

export const DEMO_ACCOUNTS = {
  doctor: { email: 'doctor@medlaw.demo', password: DEMO_PASSWORD },
  lawyer: { email: 'lawyer@medlaw.demo', password: DEMO_PASSWORD },
  admin: { email: 'admin@medlaw.demo', password: DEMO_PASSWORD },
};

const DAY = 86400000;

/** Fictional sample data for the demo mode. Dates are relative to "now" so it always looks current. */
export function buildSeed(): DemoStore {
  const now = Date.now();
  const ago = (days: number, hours = 0) => now - days * DAY - hours * 3600000;
  const inDays = (days: number, hour = 10) => {
    const d = new Date(now + days * DAY);
    d.setHours(hour, 0, 0, 0);
    return d.getTime();
  };
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const year = new Date().getFullYear();

  const baseUser = {
    sector: 'healthcare',
    phoneVerified: true,
    nationalId: '',
    insuranceExpiry: '',
    reviewNote: '',
  };

  const doctor = {
    ...baseUser,
    uid: 'demo-doctor',
    role: 'doctor',
    status: 'active',
    fullName: 'د. ليان حدّاد',
    email: DEMO_ACCOUNTS.doctor.email,
    phone: '+962791234567',
    specialty: 'النسائية والتوليد',
    licenseNumber: 'JMC-48213',
    licenseExpiry: iso(inDays(45)),
    workplace: 'عيادة خاصة — عمّان',
    practiceType: 'clinic',
    insuranceStatus: 'fund_member',
    insuranceExpiry: iso(inDays(200)),
    consentAt: ago(260),
    createdAt: ago(260),
    updatedAt: ago(3),
  };

  const users: Record<string, DocData> = {
    'demo-doctor': doctor,
    'demo-admin': {
      ...baseUser,
      uid: 'demo-admin',
      role: 'admin',
      status: 'active',
      fullName: 'إدارة MedLaw',
      email: DEMO_ACCOUNTS.admin.email,
      phone: '+962790000000',
      specialty: '',
      licenseNumber: '',
      licenseExpiry: '',
      workplace: 'MedLaw',
      practiceType: 'independent',
      insuranceStatus: 'none',
      consentAt: ago(300),
      createdAt: ago(300),
      updatedAt: ago(300),
    },
    'demo-lawyer': {
      ...baseUser,
      uid: 'demo-lawyer',
      role: 'lawyer',
      status: 'active',
      fullName: 'أ. رامي خليل',
      email: DEMO_ACCOUNTS.lawyer.email,
      phone: '+962795550101',
      specialty: 'المسؤولية الطبية',
      licenseNumber: 'JBA-7731',
      licenseExpiry: '',
      workplace: 'مكتب محاماة — عمّان',
      practiceType: 'independent',
      insuranceStatus: 'none',
      consentAt: ago(200),
      createdAt: ago(200),
      updatedAt: ago(200),
    },
    'demo-doctor-2': {
      ...doctor,
      uid: 'demo-doctor-2',
      fullName: 'د. سامر العلي',
      email: 'samer@medlaw.demo',
      phone: '+962781112233',
      specialty: 'جراحة العظام',
      licenseNumber: 'JMC-30577',
      licenseExpiry: iso(inDays(300)),
      workplace: 'مستشفى خاص — إربد',
      practiceType: 'hospital',
      insuranceStatus: 'insured',
      createdAt: ago(120),
      consentAt: ago(120),
      updatedAt: ago(10),
    },
    'demo-pending': {
      ...doctor,
      uid: 'demo-pending',
      status: 'pending',
      fullName: 'د. هبة منصور',
      email: 'heba@medlaw.demo',
      phone: '+962771234000',
      phoneVerified: false,
      specialty: 'طب الأسنان',
      licenseNumber: 'JDA-11902',
      licenseExpiry: iso(inDays(400)),
      workplace: 'مركز طبي — الزرقاء',
      practiceType: 'medical_center',
      insuranceStatus: 'none',
      insuranceExpiry: '',
      createdAt: ago(1, 5),
      consentAt: ago(1, 5),
      updatedAt: ago(1, 5),
    },
  };

  const packages: Record<string, DocData> = {};
  for (const p of DEFAULT_PACKAGES) {
    const { id, ...rest } = p;
    packages[id] = {
      ...rest,
      coveredStages:
        id === 'basic'
          ? ['استشارة أولية حول الشكوى']
          : ['التمثيل أمام لجان الشكاوى المهنية', 'مرحلة التحقيق الأولي'],
      en: {
        ...rest.en!,
        coveredStages:
          id === 'basic'
            ? ['Initial consultation on the complaint']
            : ['Representation before professional complaint committees', 'Initial investigation stage'],
      },
      updatedAt: ago(30),
    };
  }

  const memberships: Record<string, DocData> = {
    'demo-doctor': {
      uid: 'demo-doctor',
      packageId: 'plus',
      packageCode: 'PLUS',
      billingCycle: 'monthly',
      status: 'active',
      startAt: ago(260),
      endAt: inDays(5),
      quotaResetAt: inDays(105),
      consultationsLimit: 4,
      consultationsUsed: 1,
      documentReviewsLimit: 3,
      documentReviewsUsed: 1,
      discountPercent: 20,
      priority: 'medium',
      updatedAt: ago(25),
    },
    'demo-doctor-2': {
      uid: 'demo-doctor-2',
      packageId: 'premium',
      packageCode: 'PREMIUM',
      billingCycle: 'annual',
      status: 'active',
      startAt: ago(120),
      endAt: inDays(245),
      quotaResetAt: inDays(245),
      consultationsLimit: 8,
      consultationsUsed: 3,
      documentReviewsLimit: 6,
      documentReviewsUsed: 0,
      discountPercent: 30,
      priority: 'high',
      updatedAt: ago(120),
    },
  };

  const pay = (o: DocData) => ({
    couponCode: '',
    discountJod: 0,
    reference: '',
    note: '',
    ...o,
  });

  const payments: Record<string, DocData> = {
    'pay-1': pay({
      uid: 'demo-doctor',
      doctorName: doctor.fullName,
      doctorEmail: doctor.email,
      packageId: 'plus',
      packageCode: 'PLUS',
      billingCycle: 'monthly',
      listPriceJod: 20,
      amountJod: 20,
      amountUsd: 28.2,
      method: 'paypal',
      status: 'confirmed',
      paypalOrderId: '5UX02069M9686893E',
      invoiceNumber: `INV-${year}-00001`,
      createdAt: ago(55),
      reviewedAt: ago(55),
      reviewedBy: 'demo-admin',
    }),
    'pay-2': pay({
      uid: 'demo-doctor',
      doctorName: doctor.fullName,
      doctorEmail: doctor.email,
      packageId: 'plus',
      packageCode: 'PLUS',
      billingCycle: 'monthly',
      listPriceJod: 20,
      amountJod: 20,
      amountUsd: 28.2,
      method: 'cliq',
      status: 'confirmed',
      paypalOrderId: '',
      reference: 'CLIQ-77120',
      invoiceNumber: `INV-${year}-00002`,
      createdAt: ago(25),
      reviewedAt: ago(25),
      reviewedBy: 'demo-admin',
    }),
    'pay-3': pay({
      uid: 'demo-doctor-2',
      doctorName: 'د. سامر العلي',
      doctorEmail: 'samer@medlaw.demo',
      packageId: 'premium',
      packageCode: 'PREMIUM',
      billingCycle: 'annual',
      listPriceJod: 420,
      couponCode: 'WELCOME10',
      discountJod: 42,
      amountJod: 378,
      amountUsd: 532.98,
      method: 'bank_transfer',
      status: 'confirmed',
      paypalOrderId: '',
      reference: 'TRX-55102',
      invoiceNumber: `INV-${year}-00003`,
      createdAt: ago(120),
      reviewedAt: ago(120),
      reviewedBy: 'demo-admin',
    }),
    'pay-4': pay({
      uid: 'demo-pending',
      doctorName: 'د. هبة منصور',
      doctorEmail: 'heba@medlaw.demo',
      packageId: 'basic',
      packageCode: 'BASIC',
      billingCycle: 'annual',
      listPriceJod: 120,
      amountJod: 120,
      amountUsd: 169.2,
      method: 'paypal',
      status: 'pending_review',
      paypalOrderId: '2GG279541U471931P',
      invoiceNumber: `INV-${year}-00004`,
      createdAt: ago(1, 4),
    }),
  };

  const lawyers: Record<string, DocData> = {
    'lawyer-1': {
      fullName: 'أ. رامي خليل',
      licenseNumber: 'JBA-7731',
      specialties: ['المسؤولية الطبية', 'القضايا الجزائية'],
      phone: '+962795550101',
      email: DEMO_ACCOUNTS.lawyer.email,
      active: true,
      linkedUid: 'demo-lawyer',
      licenseVerified: true,
      licenseVerifiedAt: ago(199),
      documents: [],
      notes: '',
      createdAt: ago(200),
      updatedAt: ago(200),
    },
    'lawyer-2': {
      fullName: 'أ. دينا صالح',
      licenseNumber: 'JBA-8120',
      specialties: ['العقود الطبية', 'التراخيص والامتثال'],
      phone: '+962795550202',
      email: 'dina@lawyers.demo',
      active: true,
      linkedUid: null,
      licenseVerified: true,
      licenseVerifiedAt: ago(189),
      documents: [],
      notes: '',
      createdAt: ago(190),
      updatedAt: ago(190),
    },
    'lawyer-3': {
      fullName: 'أ. مازن يوسف',
      licenseNumber: 'JBA-6604',
      specialties: ['الشكاوى المهنية', 'التحقيقات'],
      phone: '+962795550303',
      email: 'mazen@lawyers.demo',
      active: true,
      linkedUid: null,
      licenseVerified: false,
      documents: [],
      notes: 'بانتظار نسخة مصدّقة من بطاقة النقابة.',
      createdAt: ago(150),
      updatedAt: ago(150),
    },
  };

  const base = {
    sector: 'healthcare',
    additional: false,
    doctorId: 'demo-doctor',
    doctorName: doctor.fullName,
    doctorPhone: doctor.phone,
    doctorEmail: doctor.email,
    doctorSpecialty: doctor.specialty,
    doctorLicense: doctor.licenseNumber,
    doctorInsurance: doctor.insuranceStatus,
    lawyerId: null,
    lawyerName: null,
    lawyerUid: null,
  };
  const doctor2 = {
    doctorId: 'demo-doctor-2',
    doctorName: 'د. سامر العلي',
    doctorPhone: '+962781112233',
    doctorEmail: 'samer@medlaw.demo',
    doctorSpecialty: 'جراحة العظام',
    doctorLicense: 'JMC-30577',
    doctorInsurance: 'insured',
  };
  const rami = { lawyerId: 'lawyer-1', lawyerName: 'أ. رامي خليل', lawyerUid: 'demo-lawyer' };
  const dina = { lawyerId: 'lawyer-2', lawyerName: 'أ. دينا صالح', lawyerUid: null };

  const requests: Record<string, DocData> = {
    'req-def-1': {
      ...base,
      ...rami,
      ref: `DEF-${year}-K7Q2M`,
      type: 'defense',
      status: 'awaiting_poa',
      priority: 'medium',
      subject: 'شكوى مقدّمة من مريضة بعد عملية قيصرية',
      description:
        'وصلني إشعار من الجهة المختصة بوجود شكوى من مريضة تدّعي حدوث مضاعفات بعد عملية قيصرية أجريتها. أحتاج تقييماً قانونياً وتمثيلاً إن لزم.',
      incidentType: 'شكوى مرتبطة بممارسة المهنة',
      issuingAuthority: 'لجنة الشكاوى المختصة',
      incidentDate: iso(ago(40)),
      noticeDate: iso(ago(4)),
      deadline: iso(inDays(8)),
      preMembershipIncident: false,
      conflictCheck: {
        parties: 'المشتكية وذووها كما وردوا في الإشعار',
        facility: 'مستشفى خاص — عمّان',
        status: 'cleared',
        reviewedAt: ago(3),
        reviewedBy: 'demo-admin',
      },
      createdAt: ago(4),
      updatedAt: ago(1),
      startedAt: ago(3),
    },
    'req-cns-1': {
      ...base,
      ...dina,
      ref: `CNS-${year}-P4H8T`,
      type: 'consultation',
      status: 'answered',
      priority: 'medium',
      subject: 'بند عدم المنافسة في عقد العمل الجديد',
      description: 'هل بند عدم المنافسة لمدة سنتين ضمن 20 كم قابل للتطبيق؟ وما الذي يمكنني التفاوض عليه؟',
      legalArea: 'عقود العمل الطبية',
      urgency: 'normal',
      contactMethod: 'written',
      durationMinutes: 40,
      createdAt: ago(9),
      updatedAt: ago(1),
      startedAt: ago(8),
      respondedAt: ago(1),
    },
    'req-doc-1': {
      ...base,
      ...dina,
      ref: `DOC-${year}-W3N6R`,
      type: 'document_review',
      status: 'in_review',
      priority: 'medium',
      subject: 'مراجعة نموذج الموافقة المستنيرة للعيادة',
      description: 'نموذج الموافقة المستخدم حالياً في العيادة للعمليات الصغرى. أرغب بالتأكد من شموليته.',
      documentType: 'نموذج موافقة مستنيرة',
      pageCount: 2,
      createdAt: ago(6),
      updatedAt: ago(5),
      startedAt: ago(5),
    },
    'req-def-2': {
      ...base,
      ...doctor2,
      ref: `DEF-${year}-B9T4X`,
      type: 'defense',
      status: 'conflict_review',
      priority: 'high',
      subject: 'استدعاء من مدعي عام للإدلاء بإفادة',
      description: 'تم استدعائي للإدلاء بإفادة بخصوص مريض أُجريت له عملية تثبيت كسر.',
      incidentType: 'استدعاء من جهة تحقيق أو جهة رسمية',
      issuingAuthority: 'النيابة العامة',
      incidentDate: iso(ago(25)),
      noticeDate: iso(ago(1)),
      deadline: iso(inDays(5)),
      preMembershipIncident: false,
      conflictCheck: {
        parties: 'المريض وذووه كما وردوا في الاستدعاء',
        facility: 'مستشفى خاص — إربد',
        status: 'pending',
      },
      createdAt: ago(0, 6),
      updatedAt: ago(0, 6),
    },
    'req-cns-2': {
      ...base,
      ...doctor2,
      ...rami,
      ref: `CNS-${year}-M2R8A`,
      type: 'consultation',
      status: 'in_progress',
      priority: 'high',
      subject: 'توثيق رفض المريض لإجراء علاجي',
      description: 'مريض رفض إجراء موصى به. ما الطريقة الصحيحة لتوثيق الرفض لحماية الطبيب؟',
      legalArea: 'الموافقات المستنيرة والتوثيق الطبي',
      urgency: 'urgent',
      contactMethod: 'phone',
      createdAt: ago(2),
      updatedAt: ago(1),
      startedAt: ago(1),
    },
  };

  const note = (o: DocData) => ({ visibility: 'doctor', authorRole: 'admin', authorId: 'demo-admin', authorName: 'إدارة MedLaw', ...o });

  const sub: Record<string, Record<string, DocData>> = {
    'requests/req-def-1/updates': {
      u1: note({
        text: 'تم فحص تعارض المصالح ولا يوجد تعارض. يمكنك الآن رفع المستندات التفصيلية للملف.',
        tpl: { k: 'تم فحص تعارض المصالح ولا يوجد تعارض. يمكنك الآن رفع المستندات التفصيلية للملف.' },
        statusFrom: 'conflict_review',
        statusTo: 'legal_evaluation',
        createdAt: ago(3),
      }),
      u2: note({
        text: 'الطبيبة مشتركة في صندوق التأمين — تم التأكد من عدم وجود محامٍ معيّن من الصندوق قبل التكليف.',
        visibility: 'internal',
        createdAt: ago(2, 6),
      }),
      u3: note({
        text: 'تم تحديث حالة الملف إلى: تم تعيين المحامي',
        tpl: { k: 'تم تحديث حالة الملف إلى: {status}{reason}', p: { status: 'تم تعيين المحامي', reason: '' } },
        statusFrom: 'legal_evaluation',
        statusTo: 'lawyer_assigned',
        createdAt: ago(2),
      }),
      u4: note({
        text: 'مرحباً د. ليان، سأتابع ملفك. حدّدنا موعداً لتوقيع الوكالة، ويرجى إحضار نسخة الإشعار الأصلية.',
        authorRole: 'lawyer',
        authorId: 'demo-lawyer',
        authorName: 'أ. رامي خليل',
        statusFrom: 'lawyer_assigned',
        statusTo: 'awaiting_poa',
        createdAt: ago(1),
      }),
    },
    'requests/req-cns-1/updates': {
      u1: note({
        text: 'بند عدم المنافسة قابل للتطبيق بشروط، ومن الأفضل التفاوض على تقليص المدة وحصر النطاق الجغرافي. التفاصيل الكاملة في الرد المرفق.',
        authorRole: 'lawyer',
        authorName: 'أ. دينا صالح',
        statusFrom: 'in_progress',
        statusTo: 'answered',
        createdAt: ago(1),
      }),
    },
    'requests/req-doc-1/files': {
      f1: {
        name: 'نموذج-الموافقة-الحالي.pdf',
        path: 'requests/req-doc-1/demo-consent.pdf',
        size: 182000,
        contentType: 'application/pdf',
        version: 'original',
        uploadedBy: 'demo-doctor',
        uploadedByName: doctor.fullName,
        uploadedByRole: 'doctor',
        createdAt: ago(6),
      },
    },
  };

  const events: Record<string, DocData> = {
    e1: {
      requestId: 'req-def-1',
      requestRef: `DEF-${year}-K7Q2M`,
      doctorId: 'demo-doctor',
      lawyerUid: 'demo-lawyer',
      kind: 'meeting',
      title: 'توقيع الوكالة واتفاقية التمثيل',
      at: inDays(2, 11),
      location: 'مكتب المحامي — عمّان',
      notes: 'إحضار الهوية ونسخة الإشعار.',
      cancelled: false,
      createdBy: 'demo-lawyer',
      createdByName: 'أ. رامي خليل',
      createdAt: ago(1),
    },
    e2: {
      requestId: 'req-def-1',
      requestRef: `DEF-${year}-K7Q2M`,
      doctorId: 'demo-doctor',
      lawyerUid: 'demo-lawyer',
      kind: 'hearing',
      title: 'جلسة أمام لجنة الشكاوى',
      at: inDays(9, 10),
      location: 'مقر اللجنة',
      notes: '',
      cancelled: false,
      createdBy: 'demo-lawyer',
      createdByName: 'أ. رامي خليل',
      createdAt: ago(1),
    },
  };

  const timeEntries: Record<string, DocData> = {
    t1: {
      requestId: 'req-def-1',
      requestRef: `DEF-${year}-K7Q2M`,
      lawyerUid: 'demo-lawyer',
      lawyerName: 'أ. رامي خليل',
      minutes: 90,
      task: 'دراسة الإشعار والملف الأولي',
      date: iso(ago(2)),
      createdAt: ago(2),
    },
    t2: {
      requestId: 'req-cns-2',
      requestRef: `CNS-${year}-M2R8A`,
      lawyerUid: 'demo-lawyer',
      lawyerName: 'أ. رامي خليل',
      minutes: 30,
      task: 'اتصال أولي مع الطبيب',
      date: iso(ago(1)),
      createdAt: ago(1),
    },
  };

  const coupons: Record<string, DocData> = {
    WELCOME10: {
      code: 'WELCOME10',
      description: 'خصم ترحيبي للأعضاء الجدد',
      percentOff: 10,
      packageIds: [],
      cycles: [],
      maxUses: 100,
      usedCount: 1,
      validFrom: '',
      validUntil: iso(inDays(60)),
      active: true,
      createdAt: ago(150),
      updatedAt: ago(150),
    },
  };

  const article = (o: DocData) => ({
    source: '[يُحدَّد مصدر المعلومة القانونية عند النشر]',
    lastReviewedAt: iso(ago(10)),
    audience: 'public',
    published: true,
    authorName: 'الفريق القانوني',
    attachmentUrl: '',
    attachmentName: '',
    createdAt: ago(30),
    updatedAt: ago(10),
    ...o,
  });

  const articles: Record<string, DocData> = {
    a1: article({
      en: {
        title: 'Handling medical complaints: the first steps',
        summary: 'What to do when you receive a complaint, and how to protect your rights and records from the start.',
        body: 'Sample content for the demo version.\n\n1. Read the notice carefully and record the date you received it and any deadline.\n2. Do not reply in writing before consulting a specialised lawyer.\n3. Keep a complete, unaltered copy of the medical record.\n4. Notify your insurer or the insurance fund, if any.\n5. Open a defense request from your account so we can start the conflict-of-interest check.',
        source: '[The legal source is specified on publication]',
        author: 'MedLaw legal team',
      },
      title: 'دليل التعامل مع الشكاوى الطبية: الخطوات الأولى',
      category: 'الشكاوى الطبية',
      summary: 'ما الذي تفعله عند استلام شكوى، وكيف تحفظ حقوقك ووثائقك من اللحظة الأولى.',
      body: 'محتوى توضيحي للنسخة التجريبية.\n\n1. اقرأ الإشعار بعناية وسجّل تاريخ استلامه وأي موعد نهائي.\n2. لا ترد كتابياً قبل استشارة محامٍ مختص.\n3. احتفظ بنسخة كاملة من الملف الطبي دون أي تعديل.\n4. أخطر جهة التأمين أو الصندوق إن وجد.\n5. افتح طلب دفاع من حسابك لنبدأ فحص تعارض المصالح.',
    }),
    a2: article({
      en: {
        title: 'Summoned by an investigating authority? Here is what to do',
        summary: 'Practical steps before you attend, and what to watch out for.',
        body: 'Sample content for the demo version.\n\nAttend on the date in the summons, contact a lawyer before attending, and never hand over original documents without keeping copies.',
        source: '[The legal source is specified on publication]',
        author: 'MedLaw legal team',
      },
      title: 'استلمت استدعاءً من جهة تحقيق؟ هذا ما يجب فعله',
      category: 'الاستدعاءات والتحقيقات',
      summary: 'خطوات عملية قبل الحضور، وما يجب الانتباه إليه.',
      body: 'محتوى توضيحي للنسخة التجريبية.\n\nالتزم بالموعد المحدد في الاستدعاء، وتواصل مع محامٍ قبل الحضور، ولا تقدّم مستندات أصلية دون الاحتفاظ بنسخ.',
    }),
    a3: article({
      en: {
        title: 'Informed consent: what to document in the medical record',
        summary: 'The elements of valid consent and how it protects you against a later claim.',
        body: 'Sample content for the demo version — for members.\n\nDocument the explanation of the procedure, the alternatives and the possible risks, the patient’s signature and date, and any questions the patient asked.',
        source: '[The legal source is specified on publication]',
        author: 'MedLaw legal team',
      },
      title: 'الموافقة المستنيرة: ما الذي يجب توثيقه في الملف الطبي',
      category: 'الموافقة المستنيرة',
      summary: 'عناصر الموافقة السليمة وكيف تحميك عند أي ادعاء لاحق.',
      audience: 'members',
      body: 'محتوى توضيحي للنسخة التجريبية — متاح للأعضاء.\n\nوثّق شرح الإجراء والبدائل والمخاطر المحتملة، وتوقيع المريض وتاريخه، وأي أسئلة طرحها المريض.',
    }),
  };

  const contactMessages: Record<string, DocData> = {
    m1: {
      kind: 'contact',
      uid: null,
      name: 'د. أحمد',
      email: 'ahmad@example.com',
      phone: '+962790001122',
      subject: 'عضويات لمركز طبي',
      message: 'نحن مركز طبي فيه 12 طبيباً، هل تتوفر عضويات جماعية؟',
      status: 'new',
      reply: '',
      createdAt: ago(0, 20),
    },
    m2: {
      kind: 'support',
      uid: 'demo-doctor',
      name: doctor.fullName,
      email: doctor.email,
      phone: doctor.phone,
      subject: 'الحساب والتسجيل',
      message: 'أدخلت رقم الترخيص بشكل خاطئ عند التسجيل، كيف أعدّله؟',
      status: 'replied',
      reply: 'تم تعديل الرقم من قبل الإدارة بعد مطابقته مع الترخيص.',
      repliedAt: ago(5),
      createdAt: ago(6),
    },
  };

  const notifications: Record<string, DocData> = {
    n1: {
      uid: 'demo-doctor',
      title: `اجتماع جديد على ملف DEF-${year}-K7Q2M`,
      body: 'توقيع الوكالة واتفاقية التمثيل',
      tpl: {
        t: { k: '{kind} جديد على ملف {ref}', p: { kind: 'اجتماع', ref: `DEF-${year}-K7Q2M` } },
        b: { k: '{title} — {at}{place}', p: { title: 'توقيع الوكالة واتفاقية التمثيل', at: `@dt:${inDays(2, 11)}`, place: ' — مكتب المحامي — عمّان' } },
      },
      link: '/doctor/requests/req-def-1',
      read: false,
      createdAt: ago(1),
    },
    n2: {
      uid: 'demo-doctor',
      title: `تحديث على ملف CNS-${year}-P4H8T`,
      body: 'تم الرد',
      tpl: { t: { k: 'تحديث على ملف {ref}', p: { ref: `CNS-${year}-P4H8T` } }, b: { k: 'تم الرد' } },
      link: '/doctor/requests/req-cns-1',
      read: false,
      createdAt: ago(1, 2),
    },
    n3: {
      uid: 'demo-doctor',
      title: 'رخصة مزاولة المهنة تنتهي قريباً',
      body: 'حدّث بيانات الترخيص من ملفك المهني.',
      tpl: {
        t: { k: '{label} تنتهي قريباً', p: { label: 'رخصة مزاولة المهنة' } },
        b: { k: 'تاريخ الانتهاء المسجّل: {date}. حدّث بياناتك من ملفك المهني.', p: { date: `@d:${iso(inDays(45))}` } },
      },
      link: '/doctor/profile',
      read: true,
      createdAt: ago(3),
    },
    n4: {
      uid: 'demo-lawyer',
      title: 'تم إسناد ملف جديد إليك',
      tpl: { t: { k: 'تم إسناد ملف جديد إليك' } },
      body: `CNS-${year}-M2R8A — توثيق رفض المريض لإجراء علاجي`,
      link: '/lawyer/files/req-cns-2',
      read: false,
      createdAt: ago(1, 3),
    },
  };

  const audit = (o: DocData) => ({ details: '', ...o });
  const auditLogs: Record<string, DocData> = {
    a1: audit({ actorId: 'demo-lawyer', actorName: 'أ. رامي خليل', actorRole: 'lawyer', action: 'event.created', targetType: 'request', targetId: 'req-def-1', details: `DEF-${year}-K7Q2M: توقيع الوكالة واتفاقية التمثيل @ ${localStamp(inDays(2, 11))}`, createdAt: ago(1) }),
    a2: audit({ actorId: 'demo-admin', actorName: 'إدارة MedLaw', actorRole: 'admin', action: 'request.updated', targetType: 'request', targetId: 'req-def-1', details: `DEF-${year}-K7Q2M — lawyer: أ. رامي خليل`, createdAt: ago(2) }),
    a3: audit({ actorId: 'demo-admin', actorName: 'إدارة MedLaw', actorRole: 'admin', action: 'request.conflict_cleared', targetType: 'request', targetId: 'req-def-1', details: `DEF-${year}-K7Q2M`, createdAt: ago(3) }),
    a4: audit({ actorId: 'demo-doctor', actorName: doctor.fullName, actorRole: 'doctor', action: 'request.created', targetType: 'request', targetId: 'req-def-1', details: `DEF-${year}-K7Q2M`, createdAt: ago(4) }),
    a5: audit({ actorId: 'demo-pending', actorName: 'د. هبة منصور', actorRole: 'doctor', action: 'payment.submitted', targetType: 'payment', targetId: 'pay-4', details: 'BASIC — annual — paypal', createdAt: ago(1, 4) }),
  };

  const { id: _settingsId, ...settings } = DEFAULT_SETTINGS;
  void _settingsId;

  return {
    version: SEED_VERSION,
    session: null,
    accounts: {
      [DEMO_ACCOUNTS.doctor.email]: { uid: 'demo-doctor', password: DEMO_PASSWORD, phoneNumber: doctor.phone },
      [DEMO_ACCOUNTS.lawyer.email]: { uid: 'demo-lawyer', password: DEMO_PASSWORD, phoneNumber: null },
      [DEMO_ACCOUNTS.admin.email]: { uid: 'demo-admin', password: DEMO_PASSWORD, phoneNumber: null },
      'samer@medlaw.demo': { uid: 'demo-doctor-2', password: DEMO_PASSWORD, phoneNumber: '+962781112233' },
      'heba@medlaw.demo': { uid: 'demo-pending', password: DEMO_PASSWORD, phoneNumber: null },
    },
    collections: {
      users,
      packages,
      settings: {
        site: {
          ...settings,
          contactPhone: '+962 6 000 0000',
          cliqAlias: 'MEDLAW',
          bankTransferInfo: 'البنك: [اسم البنك]\nاسم الحساب: [اسم الشركة]\nIBAN: [رقم الحساب]',
          updatedAt: ago(30),
        },
      },
      memberships,
      payments,
      coupons,
      lawyers,
      requests,
      events,
      timeEntries,
      articles,
      contactMessages,
      notifications,
      auditLogs,
      ...sub,
    },
  };
}
