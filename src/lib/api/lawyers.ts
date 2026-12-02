import { features } from '../../config';
import { backend } from '../backend';
import { AppError } from '../errors';
import { requireActor } from '../session';
import type { Lawyer, LawyerDocument } from '../types';
import { createAccountFor } from './account';
import { logAction, withoutId } from './core';
import { validateFile } from './requests';

const db = () => backend().db;

export async function listLawyers() {
  const items = await db().list<Lawyer>('lawyers');
  return items
    .map((l) => ({ ...l, documents: l.documents ?? [], licenseVerified: Boolean(l.licenseVerified) }))
    .sort((a, b) => Number(b.active) - Number(a.active) || a.fullName.localeCompare(b.fullName, 'ar'));
}

export async function saveLawyer(lawyer: Lawyer) {
  requireActor();
  const id = lawyer.id || db().newId('lawyers');
  const now = Date.now();
  await db().set('lawyers', id, { ...withoutId(lawyer), createdAt: lawyer.createdAt || now, updatedAt: now });
  await logAction(lawyer.id ? 'lawyer.updated' : 'lawyer.created', 'lawyer', id, lawyer.fullName);
  return id;
}

/** The lawyer's own directory record (readable by them through `linkedUid`). */
export async function getMyLawyerRecord(uid: string) {
  const items = await db().list<Lawyer>('lawyers', { where: [['linkedUid', '==', uid]] });
  return items[0] ?? null;
}

/**
 * Creates the lawyer's own login (role "lawyer") and links it to the directory record.
 * The lawyer receives an email to set their password. Lawyers can never self-register.
 */
export async function createLawyerLogin(lawyer: Lawyer) {
  requireActor();
  if (!lawyer.email.trim()) throw new AppError('app/lawyer-no-email');
  if (lawyer.linkedUid) throw new AppError('app/lawyer-has-login');
  const { uid, tempPassword } = await createAccountFor({
    role: 'lawyer',
    status: 'active',
    fullName: lawyer.fullName,
    email: lawyer.email,
    phone: lawyer.phone,
    specialty: lawyer.specialties.join('، '),
    licenseNumber: lawyer.licenseNumber,
  });
  await db().update('lawyers', lawyer.id, { linkedUid: uid, updatedAt: Date.now() });
  await logAction('lawyer.login_created', 'lawyer', lawyer.id, lawyer.email);
  return { uid, tempPassword };
}

export async function uploadLawyerDocument(lawyer: Lawyer, file: File, maxMb: number) {
  requireActor();
  if (!features.uploads) throw new AppError('app/uploads-disabled');
  validateFile(file, Math.min(maxMb, 20));
  const safeName = file.name.replace(/[^\p{L}\p{N}._-]+/gu, '-').slice(-80);
  const path = `lawyers/${lawyer.id}/${Date.now()}-${safeName}`;
  await backend().storage.upload(path, file);
  const doc: LawyerDocument = { name: file.name, path, size: file.size, uploadedAt: Date.now() };
  await db().update('lawyers', lawyer.id, { documents: [...(lawyer.documents ?? []), doc], updatedAt: Date.now() });
  await logAction('lawyer.document_uploaded', 'lawyer', lawyer.id, file.name);
}

export async function setLicenseVerified(lawyer: Lawyer, verified: boolean) {
  requireActor();
  await db().update('lawyers', lawyer.id, {
    licenseVerified: verified,
    licenseVerifiedAt: verified ? Date.now() : 0,
    updatedAt: Date.now(),
  });
  await logAction(verified ? 'lawyer.license_verified' : 'lawyer.license_unverified', 'lawyer', lawyer.id, lawyer.licenseNumber);
}

export function lawyerDocumentUrl(path: string) {
  return backend().storage.url(path);
}
