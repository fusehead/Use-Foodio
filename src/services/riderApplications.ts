/**
 * Rider applications (Firestore collection "riderApplications").
 *
 * - Anyone can SEND an application (create only, status must be "Pending") from the website / rider portal.
 * - Only the admin / staff can read and review them (see firestore.rules).
 * - Approving an application creates the rider's login (AdminContext.approveRiderApplication).
 */
import { collection, doc, onSnapshot, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import type { MultiStepRiderApplication, RiderApplication as QuickRiderApplication } from '../types';
import type { RiderApplication as AdminRiderApplication } from '../types/admin';
import {
  RIDER_IDENTITY_COLLECTION,
  identityKeysFor,
  findDuplicateField,
  duplicateError,
  isValidNidNumber,
  normalizeNidValue,
  ApplicantIdentity,
} from './riderIdentity';

export const RIDER_APPLICATIONS_COLLECTION = 'riderApplications';

function newApplicationId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rnd = crypto.getRandomValues(new Uint32Array(6));
  return 'RD-' + Array.from(rnd, n => chars[n % chars.length]).join('');
}

const clip = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);


/**
 * Save the application AND its identity keys (e-mail / phone / NID) in one atomic batch. If any of them was used by an
 * earlier application, the database refuses the whole batch and the applicant gets a clear message.
 */
async function saveApplicationOnce(id: string, data: Record<string, unknown>, ident: ApplicantIdentity): Promise<void> {
  const keys = await identityKeysFor(ident);
  // Friendly pre-check (the rules below are what really enforces it).
  try {
    const dup = await findDuplicateField(keys);
    if (dup) throw duplicateError(dup);
  } catch (e: any) {
    if (e?.code === 'duplicate-applicant') throw e;
  }
  const batch = writeBatch(db);
  batch.set(doc(db, RIDER_APPLICATIONS_COLLECTION, id), data);
  keys.forEach(k =>
    batch.set(doc(db, RIDER_IDENTITY_COLLECTION, k.key), { appId: id, field: k.field, createdAt: Date.now() })
  );
  try {
    await batch.commit();
  } catch (e: any) {
    if (e?.code === 'permission-denied') {
      // Most likely a key already exists (someone applied first): find out which one.
      try {
        const dup = await findDuplicateField(keys);
        if (dup) throw duplicateError(dup);
      } catch (inner: any) {
        if (inner?.code === 'duplicate-applicant') throw inner;
      }
    }
    throw e;
  }
}

/** The full application form of the rider portal (/rider/apply). Returns the application number. */
export async function submitRiderApplication(draft: MultiStepRiderApplication): Promise<string> {
  const id = newApplicationId();
  // Plate number and driving licence only exist for motor vehicles.
  const motor = draft.vehicleType === 'motorcycle' || draft.vehicleType === 'scooter';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((draft.email || '').trim())) throw new Error('A valid e-mail address is required.');
  if (!isValidNidNumber(draft.nidNumber)) throw new Error('Please enter a valid NID number (10, 13 or 17 digits).');
  await saveApplicationOnce(id, {
    id,
    status: 'Pending',
    source: 'rider-portal',
    submittedAtMs: Date.now(),
    name: clip(draft.fullName, 100),
    phone: clip(draft.phone, 30),
    email: clip(draft.email, 120),
    nidNumber: normalizeNidValue(draft.nidNumber).slice(0, 20),
    dateOfBirth: clip(draft.dateOfBirth, 20),
    address: clip(draft.address, 300),
    area: clip(draft.area, 60),
    vehicleType: draft.vehicleType,
    vehicleModel: clip(draft.vehicleModel, 80),
    vehicleNumber: motor ? clip(draft.vehicleNumber, 40) : '',
    drivingLicenseNumber: motor ? clip(draft.drivingLicenseNumber, 40) : '',
    serviceArea: (draft.selectedAreas || []).slice(0, 10).map(a => clip(a, 40)),
    emergencyName: clip(draft.emergencyName, 100),
    emergencyRelationship: clip(draft.emergencyRelationship, 40),
    emergencyPhone: clip(draft.emergencyPhone, 30),
  }, { email: draft.email, phone: draft.phone, nid: draft.nidNumber });
  return id;
}

/** The short "Become a rider" form on the website home page. Returns the reference number. */
export async function submitQuickRiderApplication(p: QuickRiderApplication): Promise<string> {
  const id = newApplicationId();
  const vehicleType = p.vehicleType === 'walking' ? 'other' : p.vehicleType;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((p.email || '').trim())) throw new Error('A valid e-mail address is required.');
  if (!isValidNidNumber(p.nidOrBirthCert)) throw new Error('Please enter a valid NID number (10, 13 or 17 digits).');
  await saveApplicationOnce(id, {
    id,
    status: 'Pending',
    source: 'website-form',
    submittedAtMs: Date.now(),
    name: clip(p.fullName, 100),
    phone: clip(p.phone, 30),
    email: clip(p.email, 120),
    nidOrBirthCert: normalizeNidValue(p.nidOrBirthCert).slice(0, 20),
    area: clip(p.area, 60),
    serviceArea: p.area ? [clip(p.area, 40)] : [],
    vehicleType,
    hasDrivingLicense: !!p.hasDrivingLicense,
    availability: clip(p.availability, 20),
    experience: clip(p.experience, 500),
  }, { email: p.email, phone: p.phone, nid: p.nidOrBirthCert });
  return id;
}

function toAdminApplication(d: any): AdminRiderApplication {
  return {
    id: d.id,
    name: d.name || '',
    phone: d.phone || '',
    email: d.email || '',
    vehicleType: (d.vehicleType || 'motorcycle') as AdminRiderApplication['vehicleType'],
    vehicleModel: d.vehicleModel || '',
    vehicleNumber: d.vehicleNumber || '',
    drivingLicenseNumber: d.drivingLicenseNumber || '',
    serviceArea: Array.isArray(d.serviceArea) ? d.serviceArea : [],
    submittedAt: typeof d.submittedAtMs === 'number' ? new Date(d.submittedAtMs).toLocaleString() : '',
    // Documents are uploaded by the rider after approval (first login), not on this form.
    documents: { nid: false, license: false, vehicleRegistration: false },
    status: d.status || 'Pending',
    rejectionReason: d.rejectionReason || undefined,
    area: d.area || '',
    address: d.address || '',
    dateOfBirth: d.dateOfBirth || '',
    emergencyName: d.emergencyName || '',
    emergencyRelationship: d.emergencyRelationship || '',
    emergencyPhone: d.emergencyPhone || '',
    nidNumber: d.nidNumber || d.nidOrBirthCert || '',
    availability: d.availability || '',
    source: d.source || '',
  };
}

/** Admin / staff only (needs their sign-in). Newest first. */
export function subscribeRiderApplications(onData: (apps: AdminRiderApplication[]) => void): () => void {
  try {
    return onSnapshot(
      collection(db, RIDER_APPLICATIONS_COLLECTION),
      snap => {
        const rows = snap.docs.map(x => ({ ...x.data(), id: x.id } as any));
        rows.sort((a, b) => (b.submittedAtMs || 0) - (a.submittedAtMs || 0));
        onData(rows.map(toAdminApplication));
      },
      err => console.warn('Rider applications listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start the rider applications listener:', e);
    return () => {};
  }
}

export async function setRiderApplicationStatus(
  id: string,
  status: AdminRiderApplication['status'],
  rejectionReason?: string
): Promise<void> {
  await updateDoc(doc(db, RIDER_APPLICATIONS_COLLECTION, id), {
    status,
    rejectionReason: rejectionReason || '',
    reviewedAt: Date.now(),
  });
}
