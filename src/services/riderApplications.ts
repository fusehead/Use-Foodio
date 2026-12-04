/**
 * Rider applications (Firestore collection "riderApplications").
 *
 * - Anyone can SEND an application (create only, status must be "Pending") from the website / rider portal.
 * - Only the admin / staff can read and review them (see firestore.rules).
 * - Approving an application creates the rider's login (AdminContext.approveRiderApplication).
 */
import { collection, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { MultiStepRiderApplication, RiderApplication as QuickRiderApplication } from '../types';
import type { RiderApplication as AdminRiderApplication } from '../types/admin';

export const RIDER_APPLICATIONS_COLLECTION = 'riderApplications';

function newApplicationId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rnd = crypto.getRandomValues(new Uint32Array(6));
  return 'RD-' + Array.from(rnd, n => chars[n % chars.length]).join('');
}

const clip = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

/** The full application form of the rider portal (/rider/apply). Returns the application number. */
export async function submitRiderApplication(draft: MultiStepRiderApplication): Promise<string> {
  const id = newApplicationId();
  // Plate number and driving licence only exist for motor vehicles.
  const motor = draft.vehicleType === 'motorcycle' || draft.vehicleType === 'scooter';
  await setDoc(doc(db, RIDER_APPLICATIONS_COLLECTION, id), {
    id,
    status: 'Pending',
    source: 'rider-portal',
    submittedAtMs: Date.now(),
    name: clip(draft.fullName, 100),
    phone: clip(draft.phone, 30),
    email: clip(draft.email, 120),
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
  });
  return id;
}

/** The short "Become a rider" form on the website home page. Returns the reference number. */
export async function submitQuickRiderApplication(p: QuickRiderApplication): Promise<string> {
  const id = newApplicationId();
  const vehicleType = p.vehicleType === 'walking' ? 'other' : p.vehicleType;
  await setDoc(doc(db, RIDER_APPLICATIONS_COLLECTION, id), {
    id,
    status: 'Pending',
    source: 'website-form',
    submittedAtMs: Date.now(),
    name: clip(p.fullName, 100),
    phone: clip(p.phone, 30),
    nidOrBirthCert: clip(p.nidOrBirthCert, 40),
    area: clip(p.area, 60),
    serviceArea: p.area ? [clip(p.area, 40)] : [],
    vehicleType,
    hasDrivingLicense: !!p.hasDrivingLicense,
    availability: clip(p.availability, 20),
    experience: clip(p.experience, 500),
  });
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
