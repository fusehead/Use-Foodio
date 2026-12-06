/**
 * Restaurant (partner) applications (Firestore collection "restaurantApplications").
 *
 * - Anyone can SEND an application (create only, status must be "Pending") from the website / partner portal.
 * - Only the admin / staff can read and review them (see firestore.rules).
 * - Approving an application creates the live restaurant (AdminContext.approveRestaurantApplication).
 */
import { collection, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { MultiStepPartnerApplication, PartnerApplication as QuickPartnerApplication } from '../types';
import type { RestaurantApplication as AdminRestaurantApplication } from '../types/admin';

export const RESTAURANT_APPLICATIONS_COLLECTION = 'restaurantApplications';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function newApplicationId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rnd = crypto.getRandomValues(new Uint32Array(6));
  return 'RA-' + Array.from(rnd, n => chars[n % chars.length]).join('');
}

const clip = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

function assertContact(name: string, owner: string, phone: string, email: string) {
  if (!name.trim() || !owner.trim()) throw new Error('Restaurant name and owner name are required.');
  if (phone.replace(/\D/g, '').length < 10) throw new Error('Please enter a valid phone number.');
  if (!EMAIL_RE.test(email.trim())) throw new Error('A valid e-mail address is required.');
}

/** The full application form of the partner portal (/partner/apply). Returns the application number. */
export async function submitRestaurantApplication(d: MultiStepPartnerApplication): Promise<string> {
  assertContact(d.restaurantName, d.ownerName, d.phone, d.email);
  const id = newApplicationId();
  await setDoc(doc(db, RESTAURANT_APPLICATIONS_COLLECTION, id), {
    id,
    status: 'Pending',
    source: 'partner-portal',
    submittedAtMs: Date.now(),
    restaurantName: clip(d.restaurantName, 100),
    ownerName: clip(d.ownerName, 100),
    phone: clip(d.phone, 30),
    email: clip(d.email, 120),
    area: clip(d.area, 60) || 'Dhaka',
    address: clip(d.address, 300),
    cuisine: (d.cuisines && d.cuisines.length ? d.cuisines : [d.category || 'Fast Food']).slice(0, 10).map(c => clip(c, 40)),
    category: clip(d.category, 60),
    businessType: clip(d.businessType, 60),
    tradeLicenseNumber: clip(d.tradeLicenseNumber, 60),
    businessDescription: clip(d.businessDescription, 500),
    employeeCount: clip(d.employeeCount, 20),
    yearsInOperation: clip(d.yearsInOperation, 30),
    description: clip(d.description, 500),
    openingHoursSummary: clip(d.openingHoursSummary, 60),
    averagePrepTime: clip(d.averagePrepTime, 30),
  });
  return id;
}

/** The short "Become a partner" form on the website home page. Returns the reference number. */
export async function submitQuickRestaurantApplication(p: QuickPartnerApplication): Promise<string> {
  assertContact(p.restaurantName, p.ownerName, p.phone, p.email);
  const id = newApplicationId();
  await setDoc(doc(db, RESTAURANT_APPLICATIONS_COLLECTION, id), {
    id,
    status: 'Pending',
    source: 'website-form',
    submittedAtMs: Date.now(),
    restaurantName: clip(p.restaurantName, 100),
    ownerName: clip(p.ownerName, 100),
    phone: clip(p.phone, 30),
    email: clip(p.email, 120),
    area: clip(p.area, 60) || 'Dhaka',
    cuisine: p.cuisineType ? [clip(p.cuisineType, 40)] : [],
    estimatedDailyOrders: clip(p.estimatedDailyOrders, 20),
    hasOwnDelivery: !!p.hasOwnDelivery,
    notes: clip(p.notes, 500),
  });
  return id;
}

function toAdminApplication(d: any): AdminRestaurantApplication {
  return {
    id: d.id,
    restaurantName: d.restaurantName || '',
    ownerName: d.ownerName || '',
    phone: d.phone || '',
    email: d.email || '',
    area: d.area || '',
    address: d.address || '',
    cuisine: Array.isArray(d.cuisine) ? d.cuisine : [],
    tradeLicenseNumber: d.tradeLicenseNumber || '',
    nidNumber: '',
    bankAccount: '',
    submittedAt: typeof d.submittedAtMs === 'number' ? new Date(d.submittedAtMs).toLocaleString() : '',
    // Documents are not uploaded on the form (the admin collects and checks them).
    documents: { tradeLicense: false, nid: false, menuCard: false, taxCertificate: false },
    status: d.status || 'Pending',
    notes: d.notes || d.businessDescription || undefined,
    rejectionReason: d.rejectionReason || undefined,
  };
}

/** Admin / staff only (needs their sign-in). Newest first. */
export function subscribeRestaurantApplications(onData: (apps: AdminRestaurantApplication[]) => void): () => void {
  try {
    return onSnapshot(
      collection(db, RESTAURANT_APPLICATIONS_COLLECTION),
      snap => {
        const rows = snap.docs.map(x => ({ ...x.data(), id: x.id } as any));
        rows.sort((a, b) => (b.submittedAtMs || 0) - (a.submittedAtMs || 0));
        onData(rows.map(toAdminApplication));
      },
      err => console.warn('Restaurant applications listener error:', err)
    );
  } catch (e) {
    console.warn('Could not start the restaurant applications listener:', e);
    return () => {};
  }
}

export async function setRestaurantApplicationStatus(
  id: string,
  status: AdminRestaurantApplication['status'],
  rejectionReason?: string
): Promise<void> {
  await updateDoc(doc(db, RESTAURANT_APPLICATIONS_COLLECTION, id), {
    status,
    rejectionReason: rejectionReason || '',
    reviewedAt: Date.now(),
  });
}
