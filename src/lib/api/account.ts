import { backend } from '../backend';
import type { PhoneVerification } from '../backend/types';
import { DEFAULT_SECTOR } from '../constants';
import type { AccountStatus, InsuranceStatus, PracticeType, Role, UserProfile } from '../types';
import { logAction } from './core';

export interface RegistrationInput {
  fullName: string;
  email: string;
  phone: string; // E.164
  nationalId: string;
  specialty: string;
  licenseNumber: string;
  licenseExpiry: string;
  workplace: string;
  practiceType: PracticeType;
  insuranceStatus: InsuranceStatus;
  insuranceExpiry: string;
}

/** Creates the Firebase Auth account and the doctor's profile (status "pending" until reviewed). */
export async function registerDoctor(input: RegistrationInput, password: string) {
  const { auth, db } = backend();
  const user = await auth.signUp(input.email, password);
  const now = Date.now();
  const profile: Omit<UserProfile, 'id'> = {
    ...input,
    uid: user.uid,
    email: user.email,
    role: 'doctor',
    status: 'pending',
    sector: DEFAULT_SECTOR,
    phoneVerified: false,
    consentAt: now,
    createdAt: now,
    updatedAt: now,
  };
  await db.set('users', user.uid, profile);
  await logAction('account.registered', 'user', user.uid, input.licenseNumber, {
    uid: user.uid,
    name: input.fullName,
    role: 'doctor',
  });
  return user;
}

/** Signs in and records the login in the audit log (§17: تسجيل عمليات الدخول). */
export async function signIn(email: string, password: string) {
  const { auth, db } = backend();
  await auth.signIn(email, password);
  const u = auth.current();
  if (!u) return;
  try {
    const profile = await db.get<UserProfile>('users', u.uid);
    if (profile) {
      await logAction('auth.login', 'user', u.uid, '', { uid: u.uid, name: profile.fullName, role: profile.role });
    }
  } catch {
    /* the login itself succeeded; logging is best-effort */
  }
}

export function signOut() {
  return backend().auth.signOut();
}

export function resetPassword(email: string) {
  return backend().auth.resetPassword(email);
}

export function startPhoneVerification(phone: string, containerId: string): Promise<PhoneVerification> {
  return backend().auth.startPhoneVerification(phone, containerId);
}

export async function markPhoneVerified(uid: string) {
  await backend().db.update('users', uid, { phoneVerified: true, updatedAt: Date.now() });
  await logAction('account.phone_verified', 'user', uid);
}

export interface StaffAccountInput {
  role: Role;
  status: AccountStatus;
  fullName: string;
  email: string;
  phone: string;
  specialty?: string;
  licenseNumber?: string;
  licenseExpiry?: string;
  workplace?: string;
  practiceType?: PracticeType;
  insuranceStatus?: InsuranceStatus;
  insuranceExpiry?: string;
  nationalId?: string;
}

/**
 * Admin creates a login for someone else (a lawyer, or a doctor registered offline).
 * The person receives an email to choose their own password; the admin never knows it.
 */
export async function createAccountFor(input: StaffAccountInput) {
  const { auth, db } = backend();
  const { uid, tempPassword } = await auth.createAccountForOther(input.email);
  const now = Date.now();
  const profile: Omit<UserProfile, 'id'> = {
    uid,
    role: input.role,
    status: input.status,
    sector: DEFAULT_SECTOR,
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone,
    phoneVerified: false,
    nationalId: input.nationalId ?? '',
    specialty: input.specialty ?? '',
    licenseNumber: input.licenseNumber ?? '',
    licenseExpiry: input.licenseExpiry ?? '',
    workplace: input.workplace ?? '',
    practiceType: input.practiceType ?? 'independent',
    insuranceStatus: input.insuranceStatus ?? 'none',
    insuranceExpiry: input.insuranceExpiry ?? '',
    consentAt: 0,
    reviewNote: '',
    createdAt: now,
    updatedAt: now,
  };
  await db.set('users', uid, profile);
  await logAction('account.created_by_admin', 'user', uid, `${input.role}: ${input.fullName}`);
  return { uid, tempPassword };
}
