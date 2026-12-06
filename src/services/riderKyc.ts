/**
 * Rider identity documents (NID + driving licence) and profile photo.
 *
 * Flow
 *  1. Admin creates the rider login (portalAuth.provisionRider).
 *  2. On the FIRST login the rider uploads their own profile photo, NID photo and driving-licence photo
 *     from the rider portal. Photos are compressed in the browser and stored in Firestore
 *     `riderKyc/{uid}` (documents) and `riders/{uid}.avatar` (profile photo).
 *  3. Admin opens the rider in the admin panel, looks at the uploaded documents and clicks Verify or Reject.
 *     Only the admin can set `status` to "verified" / "rejected" (see firestore.rules).
 *  4. The rider's own profile shows the live status.
 *
 * Nothing here is demo data: if a rider has not uploaded anything, there is simply no document.
 */
import { collection, doc, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';
import { compressImageFile } from '../utils/imageUpload';

export const RIDER_KYC_COLLECTION = 'riderKyc';
export const RIDERS_COLLECTION_NAME = 'riders';

export type RiderKycStatus = 'submitted' | 'verified' | 'rejected';

export interface RiderKyc {
  uid: string; // Firebase uid of the rider (= document id)
  riderId: string; // e.g. RIDER-101
  name: string;
  nidImage: string; // NID FRONT side, data URL (jpeg)
  nidBackImage?: string; // NID BACK side, data URL (jpeg); missing on documents uploaded before the back side was required
  licenseImage: string; // data URL (jpeg); '' when the rider has no motor vehicle (licence not required)
  drivingLicenseNumber: string; // '' when not required
  status: RiderKycStatus;
  submittedAt: number;
  verifiedAt?: number;
  rejectionReason?: string;
}

const MAX_SOURCE_BYTES = 12 * 1024 * 1024;

function assertImage(file: File) {
  if (!/^image\/(png|jpe?g|webp|heic|heif)$/i.test(file.type) && !file.type.startsWith('image/')) {
    throw new Error('Please choose a photo (JPG, PNG or WebP).');
  }
  if (file.size > MAX_SOURCE_BYTES) throw new Error('Photo is too large (max 12 MB).');
}

/** Small square-ish profile photo (about 20-40 KB). */
export async function prepareAvatar(file: File): Promise<string> {
  assertImage(file);
  const r = await compressImageFile(file, 360, 360, 0.82);
  return r.dataUrl;
}

/**
 * Readable document photo. Each rider sends up to 3 photos (NID front, NID back, driving licence) that all live in ONE
 * Firestore document (max 1 MB), so every photo is kept under about 240 KB.
 */
export async function prepareDocumentPhoto(file: File): Promise<string> {
  assertImage(file);
  const tiers: [number, number, number][] = [
    [1100, 0.72, 200],
    [900, 0.6, 225],
    [800, 0.5, 240],
  ];
  for (const [size, quality, maxKb] of tiers) {
    const r = await compressImageFile(file, size, size, quality);
    if (r.sizeKb <= maxKb) return r.dataUrl;
  }
  throw new Error('This photo is too detailed. Please take a clearer, closer photo and try again.');
}

// ----------------------------------------------------------------- rider side

/** Rider: live view of my own submission (null = nothing uploaded yet). */
export function subscribeOwnKyc(uid: string, cb: (k: RiderKyc | null) => void): Unsubscribe {
  try {
    return onSnapshot(
      doc(db, RIDER_KYC_COLLECTION, uid),
      snap => cb(snap.exists() ? ({ ...(snap.data() as any), uid } as RiderKyc) : null),
      err => {
        console.warn('Could not read rider documents:', err);
        cb(null);
      }
    );
  } catch (e) {
    console.warn('Could not start rider documents listener:', e);
    cb(null);
    return () => {};
  }
}

/** Rider: send (or re-send after a rejection) the documents for admin review. */
export async function submitRiderKyc(
  uid: string,
  data: { riderId: string; name: string; nidImage: string; nidBackImage: string; licenseImage: string; drivingLicenseNumber: string }
): Promise<void> {
  // Full replace (no merge) so a previous rejection reason is cleared and status is always "submitted".
  await setDoc(doc(db, RIDER_KYC_COLLECTION, uid), {
    riderId: data.riderId,
    name: data.name,
    nidImage: data.nidImage,
    nidBackImage: data.nidBackImage,
    licenseImage: data.licenseImage || '',
    drivingLicenseNumber: (data.drivingLicenseNumber || '').trim(),
    status: 'submitted',
    submittedAt: Date.now(),
  });
}

/** Rider: set / change my own profile photo. */
export async function saveRiderAvatar(uid: string, dataUrl: string): Promise<void> {
  await setDoc(doc(db, RIDERS_COLLECTION_NAME, uid), { avatar: dataUrl }, { merge: true });
}

// ----------------------------------------------------------------- admin side

/** Admin: live list of every submission. */
export function subscribeAllKyc(cb: (list: RiderKyc[]) => void): Unsubscribe {
  try {
    return onSnapshot(
      collection(db, RIDER_KYC_COLLECTION),
      snap => cb(snap.docs.map(d => ({ ...(d.data() as any), uid: d.id } as RiderKyc))),
      err => console.warn('Rider documents listener error (admin sign-in needed):', err)
    );
  } catch (e) {
    console.warn('Could not start rider documents listener:', e);
    return () => {};
  }
}

/** Admin: mark a rider's documents verified or rejected. */
export async function setRiderKycStatus(uid: string, status: 'verified' | 'rejected', reason?: string): Promise<void> {
  const patch: Record<string, unknown> =
    status === 'verified'
      ? { status, verifiedAt: Date.now(), rejectionReason: '' }
      : { status, verifiedAt: 0, rejectionReason: (reason || '').trim() || 'Documents were not clear or did not match.' };
  await setDoc(doc(db, RIDER_KYC_COLLECTION, uid), patch, { merge: true });
}
