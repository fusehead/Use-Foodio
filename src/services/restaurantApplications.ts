/**
 * Restaurant (partner) applications (Firestore collection "restaurantApplications").
 *
 * - Anyone can SEND an application (create only, status must be "Pending") from the website / partner portal.
 * - Only the admin / staff can read and review them (see firestore.rules).
 * - Approving an application creates the live restaurant (AdminContext.approveRestaurantApplication).
 */
import { collection, doc, getDoc, onSnapshot, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import type { MultiStepPartnerApplication, PartnerApplication as QuickPartnerApplication } from '../types';
import type { RestaurantApplication as AdminRestaurantApplication } from '../types/admin';
import { compressImageFile } from '../utils/imageUpload';
import { isValidNidNumber, normalizeNidValue } from './riderIdentity';

export const RESTAURANT_APPLICATIONS_COLLECTION = 'restaurantApplications';
export const RESTAURANT_APPLICATION_DOCS_COLLECTION = 'restaurantApplicationDocs';

export type ApplicationDocKind = 'logo' | 'menu' | 'tradeLicense' | 'nidFront' | 'nidBack';
export const APPLICATION_DOC_LABELS: Record<ApplicationDocKind, string> = {
  tradeLicense: 'Trade license',
  nidFront: 'Owner NID (front)',
  nidBack: 'Owner NID (back)',
  menu: 'Menu card',
  logo: 'Logo',
};

const MAX_SOURCE_BYTES = 12 * 1024 * 1024;

/**
 * Make a document photo small enough to be stored (each photo is its own database document, max ~240 KB).
 * Text on a licence / NID stays readable at these sizes.
 */
export async function prepareApplicationPhoto(file: File, kind: ApplicationDocKind): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a photo (JPG, PNG or WebP). PDF files are not supported: take a clear photo or a screenshot.');
  }
  if (file.size > MAX_SOURCE_BYTES) throw new Error('Photo is too large (max 12 MB).');
  const tiers: [number, number][] =
    kind === 'logo'
      ? [[600, 0.8], [480, 0.7], [360, 0.6]]
      : [[1200, 0.72], [1000, 0.62], [850, 0.52], [700, 0.45]];
  for (const [size, quality] of tiers) {
    const r = await compressImageFile(file, size, size, quality);
    if (r.sizeKb <= 235) return r.dataUrl;
  }
  throw new Error('This photo is too detailed. Please take a clearer, closer photo and try again.');
}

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
  if (!isValidNidNumber(d.nidNumber)) throw new Error('Please enter the owner NID number (10, 13 or 17 digits).');
  if (!d.tradeLicenseImage) throw new Error('Please attach a photo of the trade license.');
  if (!d.nidFrontImage || !d.nidBackImage) throw new Error('Please attach the front and back photo of the owner NID.');
  if (clip(d.payoutAccount, 40).length < 5 || !clip(d.payoutHolder, 100)) {
    throw new Error('Please enter the account holder name and the payout account number.');
  }
  const photos: { kind: ApplicationDocKind; image: string }[] = (
    [
      ['tradeLicense', d.tradeLicenseImage],
      ['nidFront', d.nidFrontImage],
      ['nidBack', d.nidBackImage],
      ['menu', d.menuImage],
      ['logo', d.logoImage],
    ] as [ApplicationDocKind, string][]
  )
    .filter(([, image]) => !!image)
    .map(([kind, image]) => ({ kind, image }));

  const id = newApplicationId();
  // The application and its photos are saved together: either all of it arrives, or none of it.
  const batch = writeBatch(db);
  batch.set(doc(db, RESTAURANT_APPLICATIONS_COLLECTION, id), {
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
    nidNumber: normalizeNidValue(d.nidNumber).slice(0, 40),
    businessDescription: clip(d.businessDescription, 500),
    employeeCount: clip(d.employeeCount, 20),
    yearsInOperation: clip(d.yearsInOperation, 30),
    description: clip(d.description, 500),
    openingHoursSummary: clip(d.openingHoursSummary, 60),
    averagePrepTime: clip(d.averagePrepTime, 30),
    payoutMethod: ['bkash', 'nagad', 'rocket', 'bank'].includes(d.payoutMethod) ? d.payoutMethod : 'bkash',
    payoutHolder: clip(d.payoutHolder, 100),
    payoutAccount: clip(d.payoutAccount, 40),
    payoutBankName: clip(d.payoutBankName, 100),
    payoutBranch: clip(d.payoutBranch, 100),
    docsCount: photos.length,
  });
  const now = Date.now();
  photos.forEach(p =>
    batch.set(doc(db, RESTAURANT_APPLICATION_DOCS_COLLECTION, `${id}__${p.kind}`), {
      appId: id,
      kind: p.kind,
      image: p.image,
      createdAt: now,
    })
  );
  await batch.commit();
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

const PAYOUT_LABELS: Record<string, string> = { bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket', bank: 'Bank account' };

function toAdminApplication(d: any): AdminRestaurantApplication {
  const payoutMethod = PAYOUT_LABELS[d.payoutMethod] || '';
  const docsCount = typeof d.docsCount === 'number' ? d.docsCount : 0;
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
    nidNumber: d.nidNumber || '',
    bankAccount: d.payoutAccount ? `${payoutMethod} ${d.payoutAccount}` : '',
    submittedAt: typeof d.submittedAtMs === 'number' ? new Date(d.submittedAtMs).toLocaleString() : '',
    // The photos are loaded on demand (getRestaurantApplicationDocs); this only says whether any were sent.
    documents: { tradeLicense: docsCount > 0, nid: docsCount > 0, menuCard: false, taxCertificate: false },
    status: d.status || 'Pending',
    notes: d.notes || d.businessDescription || undefined,
    rejectionReason: d.rejectionReason || undefined,
    payoutMethod: d.payoutMethod || '',
    payoutHolder: d.payoutHolder || '',
    payoutAccount: d.payoutAccount || '',
    payoutBankName: d.payoutBankName || '',
    payoutBranch: d.payoutBranch || '',
    docsCount,
  };
}

/** Admin / staff only: the photos of one application (a kind that was not sent is simply missing). */
export async function getRestaurantApplicationDocs(appId: string): Promise<Partial<Record<ApplicationDocKind, string>>> {
  const kinds: ApplicationDocKind[] = ['tradeLicense', 'nidFront', 'nidBack', 'menu', 'logo'];
  const out: Partial<Record<ApplicationDocKind, string>> = {};
  await Promise.all(
    kinds.map(async kind => {
      try {
        const snap = await getDoc(doc(db, RESTAURANT_APPLICATION_DOCS_COLLECTION, `${appId}__${kind}`));
        if (snap.exists()) out[kind] = String((snap.data() as any).image || '');
      } catch (e) {
        console.warn('Could not read application photo', kind, e);
      }
    })
  );
  return out;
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
