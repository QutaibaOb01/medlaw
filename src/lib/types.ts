import type { StoredText } from './stored';

export type Role = 'doctor' | 'lawyer' | 'admin';
export type AccountStatus = 'pending' | 'active' | 'rejected' | 'suspended';
export type PracticeType = 'hospital' | 'clinic' | 'medical_center' | 'independent';
export type InsuranceStatus = 'insured' | 'fund_member' | 'both' | 'none';
export type BillingCycle = 'monthly' | 'annual';
export type Priority = 'standard' | 'medium' | 'high';

/**
 * Professional sector. Phase 1 is healthcare only; new sectors (engineers, pharmacists, …)
 * can be added later without changing the data structure (brief §3, §22-9).
 */
export type Sector = string;

/** Timestamps are stored as epoch milliseconds so Security Rules can compare them with request.time. */
export type Millis = number;

export interface UserProfile {
  id: string; // = uid
  uid: string;
  role: Role;
  status: AccountStatus;
  sector: Sector;
  fullName: string;
  email: string;
  phone: string;
  phoneVerified: boolean;
  nationalId: string;
  specialty: string;
  licenseNumber: string;
  licenseExpiry: string; // yyyy-mm-dd
  workplace: string;
  practiceType: PracticeType;
  insuranceStatus: InsuranceStatus;
  insuranceExpiry: string; // yyyy-mm-dd or ''
  consentAt: Millis;
  reviewNote?: string;
  createdAt: Millis;
  updatedAt: Millis;
}

export interface Package {
  id: string;
  sector: Sector;
  code: string; // BASIC / PLUS / PREMIUM
  tagline: string;
  monthlyPrice: number; // JOD
  annualPrice: number; // JOD
  consultationsPerYear: number;
  documentReviewsPerYear: number;
  discountPercent: number;
  priority: Priority;
  features: string[];
  /** Litigation stages covered by the package (brief §5) — defined by the admin. */
  coveredStages: string[];
  /** Membership durations offered for this package (§10: تحديد مدة العضوية). */
  cycles: BillingCycle[];
  /** English texts for the bilingual interface (Arabic is the main copy). */
  en?: PackageTextsEn;
  highlighted: boolean;
  active: boolean;
  order: number;
  updatedAt: Millis;
}

export interface PackageTextsEn {
  tagline: string;
  features: string[];
  coveredStages: string[];
}

export type MembershipStatus = 'active' | 'expired' | 'cancelled';

export interface Membership {
  id: string; // = uid
  uid: string;
  packageId: string;
  packageCode: string;
  billingCycle: BillingCycle;
  status: MembershipStatus;
  startAt: Millis;
  endAt: Millis;
  quotaResetAt: Millis;
  consultationsLimit: number;
  consultationsUsed: number;
  documentReviewsLimit: number;
  documentReviewsUsed: number;
  discountPercent: number;
  priority: Priority;
  updatedAt: Millis;
}

export type PaymentMethod = 'paypal' | 'cliq' | 'bank_transfer' | 'cash';
export type PaymentStatus = 'pending_review' | 'confirmed' | 'rejected' | 'refunded';
export type RefundStatus = 'requested' | 'approved' | 'declined';

export interface Payment {
  id: string;
  uid: string;
  doctorName: string;
  doctorEmail: string;
  packageId: string;
  packageCode: string;
  billingCycle: BillingCycle;
  listPriceJod: number;
  couponCode: string;
  discountJod: number;
  amountJod: number;
  amountUsd: number;
  method: PaymentMethod;
  status: PaymentStatus;
  paypalOrderId: string;
  reference: string;
  invoiceNumber: string;
  note: string;
  createdAt: Millis;
  reviewedAt?: Millis;
  reviewedBy?: string;
  // refunds (§12: إدارة طلبات الاسترداد وفق سياسة واضحة)
  refundStatus?: RefundStatus;
  refundReason?: string;
  refundNote?: string;
  refundRequestedAt?: Millis;
  refundDecidedAt?: Millis;
}

export interface Coupon {
  id: string; // = code (upper case)
  code: string;
  description: string;
  percentOff: number;
  packageIds: string[]; // empty = all packages
  cycles: BillingCycle[]; // empty = both
  maxUses: number; // 0 = unlimited
  usedCount: number;
  validFrom: string; // yyyy-mm-dd or ''
  validUntil: string; // yyyy-mm-dd or ''
  active: boolean;
  createdAt: Millis;
  updatedAt: Millis;
}

export type RequestType = 'consultation' | 'document_review' | 'defense' | 'urgent';

export type RequestStatus =
  | 'received'
  | 'awaiting_info'
  | 'conflict_review'
  | 'legal_evaluation'
  | 'insurance_check'
  | 'approved'
  | 'lawyer_assigned'
  | 'awaiting_poa'
  | 'in_proceedings'
  | 'awaiting_hearing'
  | 'in_progress'
  | 'answered'
  | 'in_review'
  | 'completed'
  | 'updated'
  | 'closed';

export type ConflictStatus = 'pending' | 'cleared' | 'conflict';

export interface ConflictCheck {
  parties: string;
  facility: string;
  status: ConflictStatus;
  reviewedAt?: Millis;
  reviewedBy?: string;
}

export interface LegalRequest {
  id: string;
  ref: string;
  sector: Sector;
  type: RequestType;
  /** Out of quota: requested as a paid additional service at the package discount (§4-7). */
  additional: boolean;
  doctorId: string;
  doctorName: string;
  doctorPhone: string;
  doctorEmail: string;
  doctorSpecialty: string;
  doctorLicense: string;
  doctorInsurance: InsuranceStatus;
  status: RequestStatus;
  priority: Priority;
  subject: string;
  description: string;
  // consultation
  legalArea?: string;
  urgency?: 'normal' | 'urgent' | 'very_urgent';
  contactMethod?: 'written' | 'video' | 'phone';
  durationMinutes?: number;
  // document review
  documentType?: string;
  pageCount?: number;
  // defense
  incidentType?: string;
  issuingAuthority?: string;
  incidentDate?: string;
  noticeDate?: string;
  deadline?: string;
  preMembershipIncident?: boolean;
  conflictCheck?: ConflictCheck;
  // assignment
  lawyerId: string | null;
  lawyerName: string | null;
  lawyerUid: string | null;
  // lifecycle
  createdAt: Millis;
  updatedAt: Millis;
  startedAt?: Millis;
  respondedAt?: Millis;
  closedAt?: Millis;
  closeReason?: string;
}

export type UpdateVisibility = 'doctor' | 'internal';

export interface RequestUpdate {
  id: string;
  text: string;
  visibility: UpdateVisibility;
  authorId: string;
  authorName: string;
  authorRole: Role;
  statusFrom?: RequestStatus;
  statusTo?: RequestStatus;
  /** Automatic notes are stored as a template so each reader sees their own language. */
  tpl?: StoredText;
  createdAt: Millis;
}

export interface RequestFile {
  id: string;
  name: string;
  path: string;
  size: number;
  contentType: string;
  version: 'original' | 'revised';
  uploadedBy: string;
  uploadedByName: string;
  uploadedByRole: Role;
  createdAt: Millis;
}

export type EventKind = 'hearing' | 'meeting' | 'call' | 'deadline' | 'other';

/** Hearings, meetings and deadlines on a legal file (§9, §14-ب). */
export interface CaseEvent {
  id: string;
  requestId: string;
  requestRef: string;
  doctorId: string;
  lawyerUid: string | null;
  kind: EventKind;
  title: string;
  at: Millis;
  location: string;
  notes: string;
  cancelled: boolean;
  createdBy: string;
  createdByName: string;
  createdAt: Millis;
}

/** Lawyer work log (§9: تسجيل وقت العمل والمهام المنجزة). */
export interface TimeEntry {
  id: string;
  requestId: string;
  requestRef: string;
  lawyerUid: string;
  lawyerName: string;
  minutes: number;
  task: string;
  date: string; // yyyy-mm-dd
  createdAt: Millis;
}

export interface Lawyer {
  id: string;
  fullName: string;
  licenseNumber: string;
  specialties: string[];
  phone: string;
  email: string;
  active: boolean;
  linkedUid: string | null;
  /** Licence verification (§10: المستندات اللازمة للتحقق من الترخيص). */
  licenseVerified: boolean;
  licenseVerifiedAt?: Millis;
  documents: LawyerDocument[];
  notes: string;
  createdAt: Millis;
  updatedAt: Millis;
}

export interface LawyerDocument {
  name: string;
  path: string;
  size: number;
  uploadedAt: Millis;
}

export interface AppNotification {
  id: string;
  uid: string;
  title: string;
  body: string;
  link: string;
  read: boolean;
  /** Set when a doctor notifies the lawyer assigned to one of their files (checked by the rules). */
  requestId?: string;
  /** Title / body templates rendered in the reader's language (title/body keep the Arabic copy). */
  tpl?: { t?: StoredText; b?: StoredText };
  createdAt: Millis;
}

export interface AuditEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: Role | 'system';
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: Millis;
}

export type ArticleAudience = 'public' | 'members';

/** Knowledge center article (§13): source and last review date are mandatory. */
export interface Article {
  id: string;
  title: string;
  category: string;
  summary: string;
  body: string;
  source: string;
  lastReviewedAt: string; // yyyy-mm-dd
  /** Downloadable template / checklist (§13). */
  attachmentUrl: string;
  attachmentName: string;
  /** Optional English version of the article. */
  en?: ArticleTextsEn;
  audience: ArticleAudience;
  published: boolean;
  authorName: string;
  createdAt: Millis;
  updatedAt: Millis;
}

export interface ArticleTextsEn {
  title: string;
  summary: string;
  body: string;
  source: string;
  /** Author / reviewer as shown in the English interface. */
  author?: string;
}

export type MessageKind = 'contact' | 'support';
export type MessageStatus = 'new' | 'replied' | 'closed';

export interface ContactMessage {
  id: string;
  kind: MessageKind;
  uid: string | null;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: MessageStatus;
  reply: string;
  repliedAt?: Millis;
  createdAt: Millis;
}

/** Every legal / contractual text shown in the platform — editable by the admin (§22-10). */
export interface LegalTexts {
  registrationConsent: string;
  consultationDefinition: string;
  defenseTerms: string;
  insuranceNotice: string;
  urgentDisclaimer: string;
  paymentTerms: string;
  refundPolicy: string;
  educationalDisclaimer: string;
  footerDisclaimer: string;
  invoiceNote: string;
  packagesNote: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface SiteTextsEn {
  companyName: string;
  address: string;
  bankTransferInfo: string;
  privacyPolicy: string;
  terms: string;
  legal: LegalTexts;
  faq: FaqItem[];
}

export interface SiteSettings {
  id: string;
  companyName: string;
  companyRegistration: string;
  contactPhone: string;
  contactEmail: string;
  address: string;
  usdRate: number; // USD per 1 JOD, for PayPal (PayPal does not process JOD)
  maxUploadMb: number;
  maxDocumentPages: number;
  renewalReminderDays: number;
  bankTransferInfo: string;
  cliqAlias: string;
  privacyPolicy: string;
  terms: string;
  legal: LegalTexts;
  /** FAQ answers contain legal statements, so they are editable too (§22-10). */
  faq: FaqItem[];
  /** English versions of every editable text, for the English interface. */
  en: SiteTextsEn;
  updatedAt: Millis;
}
