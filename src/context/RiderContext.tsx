import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react';
import {
  subscribeAvailableDeliveries,
  claimDelivery,
  pushDeliveryStatus,
  releaseDelivery,
  docToRiderDelivery,
  docToDispatchRequest,
  subscribeOrderDoc,
  pushRiderLocation,
} from '../services/orderSync';
import { fetchOrderPhone } from '../services/orderContact';
import { subscribeRiderReviews, summarizeReviews } from '../services/riderReviews';
import { useRepeatingAlert } from '../services/alertSound';
import {
  RiderProfile,
  RiderDelivery,
  RiderEarningRecord,
  RiderNotification,
  RiderStatus,
  DeliveryStatus,
  MultiStepRiderApplication,
} from '../types';
import {
  initialRiderProfile,
  initialDeliveryRequests,
  initialActiveDelivery,
  initialDeliveryHistory,
  initialRiderEarningHistory,
  initialRiderNotifications,
  initial7DaysRiderAnalytics,
} from '../data/riderData';
import {
  portalSignIn,
  portalSignOut,
  subscribePortalSession,
  portalErrorMessage,
  setRiderPresence,
  setRiderLocation,
  changeOwnPortalPassword,
  saveOwnRiderDetails,
  setFirstRiderPassword,
  RiderProfile as RiderPortalAccount,
} from '../services/portalAuth';
import { auth } from '../services/firebase';
import { startRiderGps, GpsState } from '../services/riderGps';
import { checkOrderForRider, waitingSinceOf } from '../services/dispatch';
import { submitRiderApplication } from '../services/riderApplications';
import { LAUNCH_DISTRICTS } from '../data/bangladeshLocations';
import { haversineKm } from '../services/nearby';
import { subscribeOwnKyc, submitRiderKyc, saveRiderAvatar, RiderKyc } from '../services/riderKyc';
import {
  recordRiderEarning,
  flushPendingEarnings,
  subscribeRiderEarnings,
  buildWeeklyStats,
  localDateKey,
} from '../services/riderEarnings';
import {
  subscribeOwnPayouts,
  detectDecidedPayouts,
  payoutNotificationText,
  createPayoutRequest,
  summarizeBalance,
  PayoutRequest,
  PayoutInput,
  BalanceSummary,
} from '../services/payouts';

interface RiderContextType {
  // Auth & Profile
  isRiderLoggedIn: boolean;
  riderLogin: (identifier: string, password?: string) => Promise<boolean>;
  /** Returns false (and stays signed in) while a delivery is in progress. */
  riderLogout: () => boolean;
  /** true while the rider still uses the one-time password: they must choose their own before using the app. */
  mustChangePassword: boolean;
  /** First sign-in: choose the real password (the one-time password is not asked again unless Firebase needs it). */
  setFirstPassword: (newPassword: string, oneTimePassword?: string) => Promise<void>;
  /** Profile page: change the password (needs the current one). */
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  riderRegister: (data: {
    fullName: string;
    phone: string;
    email: string;
    area: string;
  }) => Promise<boolean>;
  profile: RiderProfile;
  /** Saves to the device AND to the cloud (the admin panel shows the same details). Throws if the cloud save fails. */
  updateProfile: (data: Partial<RiderProfile>) => Promise<void>;

  // Identity documents (uploaded by the rider, verified by admin)
  kyc: RiderKyc | null;
  kycLoaded: boolean;
  submitKyc: (data: { nidImage: string; nidBackImage: string; licenseImage?: string; drivingLicenseNumber?: string }) => Promise<void>;
  setOwnAvatar: (dataUrl: string) => Promise<void>;

  // Status
  riderStatus: RiderStatus;
  toggleOnlineStatus: () => void;
  setRiderStatus: (status: RiderStatus) => void;

  // Deliveries & State Machine
  availableRequests: RiderDelivery[];
  /** Rider's live position (null until GPS gives a fix) and GPS state: requests are shown only within 2 km of the restaurant. */
  riderPos: { lat: number; lng: number } | null;
  gpsState: GpsState;
  activeDelivery: RiderDelivery | null;
  deliveryHistory: RiderDelivery[];
  acceptDelivery: (id: string) => boolean;
  declineDelivery: (id: string) => void;
  advanceActiveDelivery: () => boolean;
  cancelActiveDelivery: (reason: string) => void;
  getDeliveryById: (id: string) => RiderDelivery | undefined;

  // Earnings
  earningsHistory: RiderEarningRecord[];
  weeklyAnalytics: typeof initial7DaysRiderAnalytics;
  payouts: PayoutRequest[];
  payoutSummary: BalanceSummary;
  requestPayout: (input: PayoutInput) => Promise<void>;

  // Notifications
  notifications: RiderNotification[];
  unreadNotificationCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Onboarding Application
  applicationDraft: MultiStepRiderApplication;
  updateApplicationDraft: (data: Partial<MultiStepRiderApplication>) => void;
  resetApplicationDraft: () => void;
  submittedApplicationId: string | null;
  submitApplication: () => Promise<string>;
  /** Short message shown at the top of the rider screens (auto-hides). */
  toast: string | null;
  showToast: (message: string) => void;
}

const initialRiderAppDraft: MultiStepRiderApplication = {
  fullName: '',
  phone: '018',
  email: '',
  nidNumber: '',
  dateOfBirth: '',
  address: '',
  area: '',
  vehicleType: 'motorcycle',
  vehicleModel: '',
  vehicleNumber: '',
  drivingLicenseNumber: '',
  selectedAreas: [],
  nidUploaded: false,
  licenseUploaded: false,
  regUploaded: false,
  emergencyName: '',
  emergencyRelationship: '',
  emergencyPhone: '',
};

const MAX_NOTIFICATIONS = 50;

const RiderContext = createContext<RiderContextType | undefined>(undefined);

export const RiderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Session - defaults to FALSE so riders must authenticate
  const [isRiderLoggedIn, setIsRiderLoggedIn] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('foodio_rider_auth');
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  // Profile
  const [profile, setProfile] = useState<RiderProfile>(() => {
    try {
      const saved = localStorage.getItem('foodio_rider_profile');
      if (!saved) return initialRiderProfile;
      const parsed = JSON.parse(saved);
      // Drop any stock/placeholder photo saved by older versions; only a rider-uploaded photo (data URL) is kept.
      if (typeof parsed.avatar !== 'string' || !parsed.avatar.startsWith('data:image/')) parsed.avatar = '';
      return parsed;
    } catch {
      return initialRiderProfile;
    }
  });

  // One-time password still in use? (kept on the device so a reload cannot skip the "set new password" step)
  const [mustChangePassword, setMustChangePassword] = useState<boolean>(() => {
    try {
      return localStorage.getItem('foodio_rider_must_change') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      if (mustChangePassword) localStorage.setItem('foodio_rider_must_change', '1');
      else localStorage.removeItem('foodio_rider_must_change');
    } catch {}
  }, [mustChangePassword]);
  // The password typed at sign-in, kept only in memory (never saved) so the new one can be compared with it.
  const signInPasswordRef = useRef<string>('');

  // Which rider the data saved on this device belongs to (so another rider never sees it).
  const profileIdRef = useRef<string>(profile.id || '');

  // Rider Online Status
  const [riderStatus, setRiderStatusState] = useState<RiderStatus>(() => {
    try {
      const saved = localStorage.getItem('foodio_rider_status');
      return (saved as RiderStatus) || 'offline';
    } catch {
      return 'offline';
    }
  });

  // Available Delivery Requests
  const [availableRequests, setAvailableRequests] = useState<RiderDelivery[]>(() => {
    try {
      const saved = localStorage.getItem('foodio_rider_requests');
      return saved ? JSON.parse(saved) : initialDeliveryRequests;
    } catch {
      return [];
    }
  });
  const declinedIds = useRef<Set<string>>(new Set());
  const phoneFetchedFor = useRef<string>(''); // order id whose private customer phone was already loaded

  // Active Delivery
  const [activeDelivery, setActiveDelivery] = useState<RiderDelivery | null>(() => {
    try {
      const saved = localStorage.getItem('foodio_rider_active_del');
      return saved ? JSON.parse(saved) : initialActiveDelivery;
    } catch {
      return null;
    }
  });

  const activeIdRef = useRef<string | undefined>(activeDelivery?.id);
  activeIdRef.current = activeDelivery?.id;
  // The order the rider has really taken in Firestore (the claim went through). Only then can the rider read the
  // order (customer name / phone / exact address), so the live order listener starts after this.
  const [claimedOrderId, setClaimedOrderId] = useState<string | undefined>(() => activeDelivery?.orderId);
  useEffect(() => {
    if (!activeDelivery) setClaimedOrderId(undefined);
  }, [activeDelivery]);

  // Delivery History
  const [deliveryHistory, setDeliveryHistory] = useState<RiderDelivery[]>(() => {
    try {
      const saved = localStorage.getItem('foodio_rider_history');
      return saved ? JSON.parse(saved) : initialDeliveryHistory;
    } catch {
      return [];
    }
  });

  // Earnings: real records from Firestore (riderEarnings), filled by the live listener below. Starts empty.
  const [earningsHistory, setEarningsHistory] = useState<RiderEarningRecord[]>(initialRiderEarningHistory);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);

  // Notifications
  const [notifications, setNotifications] = useState<RiderNotification[]>(() => {
    try {
      const saved = localStorage.getItem('foodio_rider_notifications');
      return saved ? (JSON.parse(saved) as RiderNotification[]).slice(0, MAX_NOTIFICATIONS) : initialRiderNotifications;
    } catch {
      return [];
    }
  });

  // Toast (short message at the top of the rider screens)
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  };
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  // Application Draft
  const [applicationDraft, setApplicationDraft] = useState<MultiStepRiderApplication>(() => {
    try {
      const saved = localStorage.getItem('foodio_rider_app_draft');
      if (!saved) return initialRiderAppDraft;
      const d = { ...initialRiderAppDraft, ...JSON.parse(saved) } as MultiStepRiderApplication;
      // Drafts saved by older versions carried "Dhaka" defaults: only launch cities are valid now.
      d.selectedAreas = (d.selectedAreas || []).filter(a => LAUNCH_DISTRICTS.includes(a));
      if (d.area === 'Dhaka') d.area = '';
      if (d.address === 'Dhaka') d.address = '';
      if (d.dateOfBirth === '2000-01-01') d.dateOfBirth = '';
      return d;
    } catch {
      return initialRiderAppDraft;
    }
  });

  const [submittedApplicationId, setSubmittedApplicationId] = useState<string | null>(() => {
    try {
      return localStorage.getItem('foodio_rider_submitted_id') || null;
    } catch {
      return null;
    }
  });

  // Persistence
  useEffect(() => {
    try {
      localStorage.setItem('foodio_rider_auth', JSON.stringify(isRiderLoggedIn));
    } catch {}
  }, [isRiderLoggedIn]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_rider_profile', JSON.stringify(profile));
    } catch {}
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_rider_status', riderStatus);
    } catch {}
  }, [riderStatus]);

  // Live presence for the admin dashboard: online while logged in and not offline; refreshed every minute.
  useEffect(() => {
    if (!isRiderLoggedIn) return;
    const publish = () => {
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      setRiderPresence(uid, riderStatus !== 'offline').catch(() => {});
    };
    publish();
    if (riderStatus === 'offline') return;
    const t = setInterval(publish, 60 * 1000);
    return () => clearInterval(t);
  }, [isRiderLoggedIn, riderStatus]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_rider_requests', JSON.stringify(availableRequests));
    } catch {}
  }, [availableRequests]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_rider_active_del', JSON.stringify(activeDelivery));
    } catch {}
  }, [activeDelivery]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_rider_history', JSON.stringify(deliveryHistory));
    } catch {}
  }, [deliveryHistory]);

  useEffect(() => {
    // Keep only the newest notifications so the list (and the saved copy) never grows forever.
    if (notifications.length > MAX_NOTIFICATIONS) {
      setNotifications(prev => prev.slice(0, MAX_NOTIFICATIONS));
      return;
    }
    try {
      localStorage.setItem('foodio_rider_notifications', JSON.stringify(notifications));
    } catch {}
  }, [notifications]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_rider_app_draft', JSON.stringify(applicationDraft));
    } catch {}
  }, [applicationDraft]);

  // Auth methods

  // Wipe everything on this device that belongs to the previous rider (profile, trip in progress, history, notifications).
  // Unsent earnings (foodio_rider_earnings_pending) are kept on purpose: they are money the rider has still to be credited.
  const clearRiderLocalData = () => {
    ['foodio_rider_profile', 'foodio_rider_status', 'foodio_rider_requests', 'foodio_rider_active_del', 'foodio_rider_history', 'foodio_rider_notifications'].forEach(k => {
      try { localStorage.removeItem(k); } catch {}
    });
    declinedIds.current.clear();
    knownRequestIds.current.clear();
    setProfile(initialRiderProfile);
    setActiveDelivery(null);
    setDeliveryHistory([]);
    setAvailableRequests([]);
    setRequestDocs([]);
    setNotifications([]);
    setRiderPos(null);
    setRiderStatusState('offline');
  };

  const applyRiderProfile = (riderAcc: RiderPortalAccount) => {
    // A different rider signed in on this device: drop the previous rider's saved data first.
    if (profileIdRef.current && riderAcc.id && profileIdRef.current !== riderAcc.id) clearRiderLocalData();
    if (riderAcc.id) profileIdRef.current = riderAcc.id;
    setMustChangePassword(!!riderAcc.mustChangePassword);
    setProfile(prev => ({
      ...prev,
      id: riderAcc.id,
      name: riderAcc.name,
      phone: riderAcc.phone,
      vehicleType: riderAcc.vehicleType,
      vehicleNumber: riderAcc.vehicleNumber,
      avatar: riderAcc.avatar || '',
      // details from the application / the rider's earlier edits, so nothing has to be typed again
      email: riderAcc.email ?? prev.email ?? '',
      vehicleModel: riderAcc.vehicleModel ?? prev.vehicleModel ?? '',
      address: riderAcc.address ?? prev.address ?? '',
      emergencyContact: {
        name: riderAcc.emergencyName ?? prev.emergencyContact?.name ?? '',
        relationship: riderAcc.emergencyRelationship ?? prev.emergencyContact?.relationship ?? '',
        phone: riderAcc.emergencyPhone ?? prev.emergencyContact?.phone ?? '',
      },
      area: riderAcc.area || '',
      serviceArea: riderAcc.area ? riderAcc.area.split(',').map(a => a.trim()).filter(Boolean) : [],
    }));
  };

  const riderLogin = async (identifier: string, passwordAttempt?: string): Promise<boolean> => {
    let riderAcc: RiderPortalAccount;
    try {
      riderAcc = (await portalSignIn('rider', identifier, passwordAttempt || '')) as RiderPortalAccount;
    } catch (e: any) {
      throw new Error(portalErrorMessage(e));
    }
    signInPasswordRef.current = passwordAttempt || '';
    applyRiderProfile(riderAcc);
    setIsRiderLoggedIn(true);
    setRiderStatusState('online');
    return true;
  };

  const setFirstPassword = async (newPassword: string, oneTimePassword?: string): Promise<void> => {
    const current = oneTimePassword || signInPasswordRef.current || undefined;
    try {
      await setFirstRiderPassword(newPassword, current);
    } catch (e: any) {
      // Firebase wants a fresh sign-in (e.g. the page was reloaded): the page then asks for the one-time password.
      if (e?.code === 'auth/requires-recent-login') throw Object.assign(new Error('NEED_ONE_TIME_PASSWORD'), { code: 'need-current' });
      throw new Error(portalErrorMessage(e));
    }
    signInPasswordRef.current = '';
    setMustChangePassword(false);
    showToast('Your new password is saved. Use it the next time you sign in.');
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<void> => {
    try {
      await changeOwnPortalPassword(currentPassword, newPassword);
    } catch (e: any) {
      throw new Error(portalErrorMessage(e));
    }
    signInPasswordRef.current = '';
    setMustChangePassword(false);
    showToast('Password changed successfully.');
  };

  // Identity documents: live status of what this rider uploaded (null = nothing uploaded yet).
  const [kyc, setKyc] = useState<RiderKyc | null>(null);
  const [kycLoaded, setKycLoaded] = useState(false);
  const [authUid, setAuthUid] = useState<string>('');

  useEffect(() => {
    if (!isRiderLoggedIn) {
      setKyc(null);
      setKycLoaded(false);
      setAuthUid('');
      return;
    }
    const uid = auth.currentUser?.uid || '';
    setAuthUid(uid);
    if (!uid) return;
    const unsub = subscribeOwnKyc(uid, k => {
      setKyc(k);
      setKycLoaded(true);
    });
    return () => unsub();
  }, [isRiderLoggedIn, profile.id]);

  // Earnings + payout requests: live from Firestore (this rider only). Also retries any trip that could not be saved offline.
  useEffect(() => {
    if (!isRiderLoggedIn) {
      setEarningsHistory([]);
      setPayouts([]);
      return;
    }
    const uid = auth.currentUser?.uid || '';
    if (!uid) return;
    try { localStorage.removeItem('foodio_rider_earnings'); } catch {} // old device-only copy, replaced by Firestore
    flushPendingEarnings(uid).catch(() => {});
    const unsubE = subscribeRiderEarnings(uid, setEarningsHistory);
    const unsubP = subscribeOwnPayouts(uid, rows => {
      setPayouts(rows);
      // Tell the rider when the admin pays or rejects a request.
      const decided = detectDecidedPayouts(uid, rows);
      if (decided.length > 0) {
        setNotifications(prev => {
          const have = new Set(prev.map(n => n.id));
          const fresh = decided
            .filter(p => !have.has(`rnotif_payout_${p.id}`))
            .map(p => ({
              id: `rnotif_payout_${p.id}`,
              ...payoutNotificationText(p),
              time: 'Just now',
              at: Date.now(),
              read: false,
              type: 'earnings' as const,
              link: '/rider/earnings',
            }));
          return [...fresh, ...prev];
        });
      }
    });
    return () => {
      unsubE();
      unsubP();
    };
  }, [isRiderLoggedIn, profile.id]);

  const weeklyAnalytics = useMemo(() => buildWeeklyStats(earningsHistory), [earningsHistory]);

  const payoutSummary = useMemo(
    () => summarizeBalance(earningsHistory.reduce((sum, e) => sum + (Number(e.total) || 0), 0), payouts),
    [earningsHistory, payouts]
  );

  const requestPayout = async (input: PayoutInput) => {
    const uid = auth.currentUser?.uid || authUid;
    await createPayoutRequest(
      { entityType: 'rider', ownerUid: uid, entityId: profile.id, entityName: profile.name },
      input
    );
  };

  // Show the real document status / licence number on the rider's profile.
  useEffect(() => {
    const toStatus = (): 'pending' | 'uploaded' | 'verified' => (!kyc ? 'pending' : kyc.status === 'verified' ? 'verified' : 'uploaded');
    setProfile(prev => {
      const nextStatus = toStatus();
      const lic = kyc?.drivingLicenseNumber || '';
      if (prev.documents?.nidStatus === nextStatus && prev.documents?.drivingLicenseStatus === nextStatus && prev.drivingLicenseNumber === lic) return prev;
      return {
        ...prev,
        drivingLicenseNumber: lic,
        documents: { ...prev.documents, nidStatus: nextStatus, drivingLicenseStatus: nextStatus },
      };
    });
  }, [kyc]);

  const submitKyc = async (data: { nidImage: string; nidBackImage: string; licenseImage?: string; drivingLicenseNumber?: string }) => {
    const uid = auth.currentUser?.uid || authUid;
    if (!uid) throw new Error('Please sign in again.');
    await submitRiderKyc(uid, {
      riderId: profile.id,
      name: profile.name,
      nidImage: data.nidImage,
      nidBackImage: data.nidBackImage,
      licenseImage: data.licenseImage || '',
      drivingLicenseNumber: data.drivingLicenseNumber || '',
    });
  };

  const setOwnAvatar = async (dataUrl: string) => {
    const uid = auth.currentUser?.uid || authUid;
    if (!uid) throw new Error('Please sign in again.');
    await saveRiderAvatar(uid, dataUrl);
    setProfile(prev => ({ ...prev, avatar: dataUrl }));
  };

  // Rating = average of the customers' reviews for this rider (live). 0 until the first review.
  useEffect(() => {
    if (!isRiderLoggedIn || !profile.id) return;
    const unsub = subscribeRiderReviews(profile.id, reviews => {
      const s = summarizeReviews(reviews);
      setProfile(prev => (prev.rating === s.rating && prev.ratingCount === s.count ? prev : { ...prev, rating: s.rating, ratingCount: s.count }));
    });
    return () => unsub();
  }, [isRiderLoggedIn, profile.id]);

  // Keep the portal in sync with Firebase Authentication (restores the session on reload,
  // and logs out if the account was suspended or the browser signed in as someone else).
  useEffect(() => {
    const unsub = subscribePortalSession('rider', acc => {
      if (acc) {
        setIsRiderLoggedIn(true);
        applyRiderProfile(acc as RiderPortalAccount);
      } else {
        setIsRiderLoggedIn(false);
        setMustChangePassword(false);
        setRiderStatusState('offline');
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const riderLogout = (): boolean => {
    // An accepted delivery belongs to this rider: it must be finished or cancelled first.
    if (activeDelivery) {
      showToast('You have an active delivery in progress. Complete or cancel it before logging out.');
      return false;
    }
    clearRiderLocalData();
    profileIdRef.current = '';
    signInPasswordRef.current = '';
    setMustChangePassword(false);
    setIsRiderLoggedIn(false);
    portalSignOut('rider').catch(() => {});
    return true;
  };

  const riderRegister = async (data: {
    fullName: string;
    phone: string;
    email: string;
    area: string;
  }): Promise<boolean> => {
    await new Promise(r => setTimeout(r, 400));
    setApplicationDraft(prev => ({
      ...prev,
      fullName: data.fullName,
      phone: data.phone,
      email: data.email,
      area: data.area,
    }));
    return true;
  };

  const updateProfile = async (data: Partial<RiderProfile>): Promise<void> => {
    setProfile(prev => ({ ...prev, ...data }));
    const uid = auth.currentUser?.uid || authUid;
    if (!uid) return;
    const motor = (data.vehicleType || profile.vehicleType) !== 'bicycle';
    try {
      await saveOwnRiderDetails(uid, {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.vehicleModel !== undefined ? { vehicleModel: data.vehicleModel } : {}),
        ...(data.vehicleNumber !== undefined && motor ? { vehicleNumber: data.vehicleNumber } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.emergencyContact
          ? {
              emergencyName: data.emergencyContact.name,
              emergencyRelationship: data.emergencyContact.relationship,
              emergencyPhone: data.emergencyContact.phone,
            }
          : {}),
      });
    } catch (e: any) {
      console.warn('Could not save the profile to the cloud:', e);
      throw new Error(
        e?.code === 'permission-denied'
          ? 'Could not save: Foodio has not published the latest security rules yet. Contact Admin.'
          : 'Could not save your changes. Check your internet and try again.'
      );
    }
  };

  // Status controls
  const setRiderStatus = (status: RiderStatus) => {
    setRiderStatusState(status);
    setProfile(prev => ({ ...prev, status }));
  };

  const toggleOnlineStatus = () => {
    if (activeDelivery) {
      showToast('You have an active delivery in progress. Complete the delivery before going offline.');
      return;
    }
    const nextStatus = riderStatus === 'online' ? 'offline' : 'online';
    setRiderStatus(nextStatus);

    const notif: RiderNotification = {
      id: `rnotif_${Date.now()}`,
      title: nextStatus === 'online' ? "You're Online 🟢" : "You're Offline 🔴",
      message:
        nextStatus === 'online'
          ? 'You are now ready to receive nearby delivery requests in Bangladesh.'
          : 'You are now offline. Dispatch has stopped sending you delivery requests.',
      time: 'Just now',
      at: Date.now(),
      read: false,
      type: 'system',
    };
    setNotifications(prev => [notif, ...prev]);
  };

  // Deliveries Operations
  const acceptDelivery = (id: string): boolean => {
    const request = availableRequests.find(r => r.id === id);
    if (!request) return false;

    const accepted: RiderDelivery = {
      ...request,
      status: 'ACCEPTED',
      acceptedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setActiveDelivery(accepted);
    setAvailableRequests(prev => prev.filter(r => r.id !== id));
    setRiderStatus('on_delivery');

    // Claim in Firestore (transaction: first rider wins).
    // If it fails (another rider was faster OR no internet / permission error) the rider's screen is put back,
    // otherwise the app would show a trip that is not assigned to this rider.
    const undoAccept = (title: string, message: string) => {
      if (activeIdRef.current !== id) return; // already moved on / cancelled
      setActiveDelivery(null);
      setRiderStatus('online');
      setNotifications(prev => [
        { id: `rnotif_${Date.now()}`, title, message, time: 'Just now', at: Date.now(), read: false, type: 'system' } as RiderNotification,
        ...prev,
      ]);
    };
    claimDelivery(id, {
      id: profile.id,
      name: profile.name,
      phone: profile.phone,
      rating: profile.rating,
      vehicleType: profile.vehicleType,
      vehicleNumber: profile.vehicleNumber,
      vehicle: `${profile.vehicleType} (${profile.vehicleNumber || 'Bangladesh'})`,
      photo: profile.avatar,
    })
      .then(ok => {
        if (ok) {
          setClaimedOrderId(request.orderId);
          return;
        }
        undoAccept('Order already taken', `Another rider accepted #${request.orderId} first.`);
      })
      .catch(err => {
        console.warn('Could not claim delivery in Firestore:', err);
        undoAccept('Could not accept the order', `#${request.orderId} was not assigned to you. Check your internet and try again.`);
      });

    const notif: RiderNotification = {
      id: `rnotif_${Date.now()}`,
      title: `Delivery Accepted #${accepted.orderId}`,
      message: `Pickup order at ${accepted.restaurant.name}. Head to restaurant now.`,
      time: 'Just now',
      at: Date.now(),
      read: false,
      type: 'request',
      link: '/rider/active-delivery',
    };
    setNotifications(prev => [notif, ...prev]);
    return true;
  };

  const declineDelivery = (id: string) => {
    declinedIds.current.add(id);
    setAvailableRequests(prev => prev.filter(r => r.id !== id));
  };

  const advanceActiveDelivery = (): boolean => {
    if (!activeDelivery) return false;

    let nextStatus: DeliveryStatus = activeDelivery.status;

    // Each tap moves exactly one visible step forward (matches the 4-step bar on the
    // active delivery page). Older saved states (HEADING_TO_PICKUP / PICKED_UP) are
    // handled too so a rider with a trip in progress never gets stuck.
    if (activeDelivery.status === 'ACCEPTED' || activeDelivery.status === 'HEADING_TO_PICKUP') {
      nextStatus = 'ARRIVED_AT_RESTAURANT';
    } else if (activeDelivery.status === 'ARRIVED_AT_RESTAURANT') {
      // Food picked up -> start transit to the customer
      nextStatus = 'HEADING_TO_CUSTOMER';
    } else if (
      activeDelivery.status === 'PICKED_UP' ||
      activeDelivery.status === 'HEADING_TO_CUSTOMER'
    ) {
      nextStatus = 'ARRIVED_AT_CUSTOMER';
    } else if (activeDelivery.status === 'ARRIVED_AT_CUSTOMER') {
      // Completed!
      const completed: RiderDelivery = {
        ...activeDelivery,
        status: 'DELIVERED',
        deliveredAt: 'Just now',
      };

      setDeliveryHistory(prev => [completed, ...prev]);
      pushDeliveryStatus(completed.orderId, 'DELIVERED').catch(err =>
        console.warn('Could not sync delivery to Firestore:', err)
      );

      // Credit the rider in Firestore (doc id = order id, so it can never be counted twice).
      const earnUid = auth.currentUser?.uid || authUid;
      if (earnUid) {
        recordRiderEarning(earnUid, profile.id, {
          deliveryId: completed.id,
          orderId: completed.orderId,
          restaurantName: completed.restaurant.name,
          customerArea: completed.customer.area,
          base: completed.earning.base,
          distance: completed.earning.distance,
          bonus: completed.earning.bonus,
          total: completed.earning.total,
          date: localDateKey(),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }).catch(err => console.warn('Could not record earning:', err));
      }

      setProfile(prev => ({
        ...prev,
        completedDeliveries: prev.completedDeliveries + 1,
      }));

      setActiveDelivery(null);
      setRiderStatus('online');

      const notif: RiderNotification = {
        id: `rnotif_${Date.now()}`,
        title: `🎉 Delivery Completed #${completed.orderId}`,
        message: `৳${completed.earning.total} has been credited to your rider balance. Great job!`,
        time: 'Just now',
        at: Date.now(),
        read: false,
        type: 'earnings',
        link: '/rider/earnings',
      };
      setNotifications(prev => [notif, ...prev]);
      return true;
    }

    // Intermediate status progression
    const updated: RiderDelivery = {
      ...activeDelivery,
      status: nextStatus,
    };
    setActiveDelivery(updated);
    pushDeliveryStatus(activeDelivery.orderId, nextStatus).catch(err =>
      console.warn('Could not sync delivery step to Firestore:', err)
    );

    return true;
  };

  const cancelActiveDelivery = (reason: string) => {
    if (!activeDelivery) return;

    releaseDelivery(activeDelivery.orderId).catch(err =>
      console.warn('Could not release delivery in Firestore:', err)
    );
    // The order goes back to the other riders; this rider must not be called for it again.
    declinedIds.current.add(activeDelivery.id);
    setActiveDelivery(null);
    setRiderStatus('online');

    const notif: RiderNotification = {
      id: `rnotif_${Date.now()}`,
      title: `Delivery Cancelled #${activeDelivery.orderId}`,
      message: `Cancellation logged: "${reason}". Dispatch notified.`,
      time: 'Just now',
      at: Date.now(),
      read: false,
      type: 'system',
    };
    setNotifications(prev => [notif, ...prev]);
  };

  const getDeliveryById = (id: string) => {
    if (activeDelivery && activeDelivery.id === id) return activeDelivery;
    const fromRequests = availableRequests.find(r => r.id === id);
    if (fromRequests) return fromRequests;
    return deliveryHistory.find(d => d.id === id);
  };

  // Rider GPS. Runs (1) while online and free: to find requests within 2 km of a restaurant, and
  // (2) for the whole trip once a delivery is accepted: the customer's live tracking map follows it.
  // It lives here (not in a page) so it keeps working when the rider opens another screen.
  const [riderPos, setRiderPos] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsState, setGpsState] = useState<GpsState>('idle');
  const lastSentRef = useRef<{ lat: number; lng: number; t: number } | null>(null);
  const gpsOrderId = activeDelivery?.orderId;
  useEffect(() => {
    if (!isRiderLoggedIn) return;
    if (!gpsOrderId && riderStatus !== 'online') return;
    let lastShown = 0;
    let lastOrderPush = 0;
    const stop = startRiderGps(
      fix => {
        const p = { lat: fix.lat, lng: fix.lng };
        const now = Date.now();
        if (now - lastShown > 1500) {
          lastShown = now;
          setRiderPos(p);
        }
        // Live position for the customer's tracking map: at most one write every 6 s.
        if (gpsOrderId && now - lastOrderPush >= 6000) {
          lastOrderPush = now;
          pushRiderLocation(gpsOrderId, p.lat, p.lng).catch(() => {});
        }
        // Share the position with Foodio at most every 30 s (or after moving ~100 m).
        const uid = auth.currentUser?.uid;
        const last = lastSentRef.current;
        if (uid && (!last || now - last.t > 30000 || haversineKm(last, p) > 0.1)) {
          lastSentRef.current = { ...p, t: now };
          setRiderLocation(uid, p.lat, p.lng).catch(() => {});
        }
      },
      setGpsState,
      gpsOrderId
        ? { title: 'Foodio delivery in progress', message: 'Sharing your live location with the customer' }
        : { title: 'Foodio rider is online', message: 'Finding delivery requests near you' }
    );
    return stop;
  }, [isRiderLoggedIn, riderStatus === 'online', gpsOrderId]);

  // Realtime (Firestore): restaurant-accepted orders waiting for a rider.
  const [requestDocs, setRequestDocs] = useState<any[]>([]);
  const knownRequestIds = useRef<Set<string>>(new Set());
  const ringSinceRef = useRef<number[]>([]);
  useEffect(() => {
    if (!isRiderLoggedIn || riderStatus !== 'online' || activeDelivery) return;
    const unsub = subscribeAvailableDeliveries(setRequestDocs);
    return () => unsub();
  }, [isRiderLoggedIn, riderStatus, activeDelivery]);

  // An order nobody has taken is shown to riders further and further away as it waits (see dispatch.ts):
  // re-check every 15 s so the wider range applies even when no new data arrives.
  const [dispatchTick, setDispatchTick] = useState(0);
  const hasWaitingRequests = requestDocs.length > 0;
  useEffect(() => {
    if (!isRiderLoggedIn || riderStatus !== 'online' || activeDelivery || !hasWaitingRequests) return;
    const t = setInterval(() => setDispatchTick(n => n + 1), 15000);
    return () => clearInterval(t);
  }, [isRiderLoggedIn, riderStatus, activeDelivery, hasWaitingRequests]);

  // Requests are "called" to riders close to the restaurant (2 km first, wider the longer nobody takes it).
  useEffect(() => {
    if (!isRiderLoggedIn || riderStatus !== 'online' || activeDelivery) return;
    const now = Date.now();
    const mapped = requestDocs
      .filter(d => checkOrderForRider(d, riderPos, now).visible)
      .map(docToDispatchRequest)
      .filter(m => !declinedIds.current.has(m.id));

    // When did each request start waiting? Used so the bell never rings for a request that has been open for ages.
    const sinceById = new Map(requestDocs.map(d => [String(d.id), waitingSinceOf(d)]));
    ringSinceRef.current = mapped.map(m => sinceById.get(String(m.id)) || 0);

    const known = knownRequestIds.current;
    const fresh = mapped.filter(m => !known.has(m.id));
    mapped.forEach(m => known.add(m.id));

    setAvailableRequests(mapped);

    if (fresh.length > 0) {
      const f = fresh[0];
      setNotifications(prev => [
        {
          id: `rnotif_${Date.now()}`,
          title: `🛵 New Delivery Request #${f.orderId}`,
          message: `Pickup from ${f.restaurant.name} (${f.restaurant.area}). Earn ৳${f.earning.total}.`,
          time: 'Just now',
          at: Date.now(),
          read: false,
          type: 'request',
          link: '/rider/deliveries',
        } as RiderNotification,
        ...prev,
      ]);
    }
  }, [requestDocs, riderPos, isRiderLoggedIn, riderStatus, activeDelivery, dispatchTick]);

  // Realtime (Firestore): follow the rider's own active order. If the restaurant hands the food over
  // (or cancels) from its side, the rider's screen moves forward / clears instead of staying stuck.
  const activeOrderId = activeDelivery?.orderId;
  const activeStatusRef = useRef<string | undefined>(undefined);
  activeStatusRef.current = activeDelivery?.status;
  useEffect(() => {
    if (!activeOrderId || claimedOrderId !== activeOrderId) return;
    const rank: Record<string, number> = {
      ACCEPTED: 1,
      HEADING_TO_PICKUP: 2,
      ARRIVED_AT_RESTAURANT: 3,
      PICKED_UP: 4,
      HEADING_TO_CUSTOMER: 5,
      ARRIVED_AT_CUSTOMER: 6,
    };
    const unsub = subscribeOrderDoc(activeOrderId, d => {
      if (!d) return;
      if (d.restaurantStatus === 'cancelled') {
        setActiveDelivery(null);
        setRiderStatus('online');
        setNotifications(prev => [
          {
            id: `rnotif_${Date.now()}`,
            title: `Order Cancelled #${activeOrderId}`,
            message: 'The restaurant cancelled this order.',
            time: 'Just now',
            at: Date.now(),
            read: false,
            type: 'system',
          } as RiderNotification,
          ...prev,
        ]);
        return;
      }
      // Now that the order is this rider's, fill in what riders cannot see before taking it:
      // the customer's name, phone, exact address and drop-off pin (and the final item list).
      if (d.customerName || d.phone || d.address) {
        const full = docToRiderDelivery(d);
        // The customer's phone is NOT on the order (it is in the private document the taking rider may read): keep what we already loaded.
        setActiveDelivery(prev => {
          if (!prev || prev.orderId !== activeOrderId) return prev;
          const customer = { ...full.customer, phone: full.customer.phone || prev.customer.phone };
          const changed =
            prev.customer.phone !== customer.phone ||
            prev.customer.name !== customer.name ||
            prev.customer.address !== customer.address;
          return changed
            ? { ...prev, customer, dropoff: full.dropoff, items: full.items, subtotal: full.subtotal, total: full.total }
            : prev;
        });
        if (!full.customer.phone && phoneFetchedFor.current !== activeOrderId) {
          phoneFetchedFor.current = activeOrderId;
          fetchOrderPhone(activeOrderId).then(phone => {
            if (!phone) {
              phoneFetchedFor.current = ''; // try again on the next update (e.g. the assignment was not final yet)
              return;
            }
            setActiveDelivery(prev =>
              prev && prev.orderId === activeOrderId ? { ...prev, customer: { ...prev.customer, phone } } : prev
            );
          });
        }
      }
      const remote: string | undefined = d.deliveryStatus;
      if (!remote || !rank[remote]) return;
      if ((rank[remote] || 0) <= (rank[activeStatusRef.current || ''] || 0)) return; // never move backwards
      activeStatusRef.current = remote;
      setActiveDelivery(prev =>
        prev && prev.orderId === activeOrderId ? { ...prev, status: remote as DeliveryStatus } : prev
      );
      setNotifications(n => [
        {
          id: `rnotif_${Date.now()}`,
          title: `Food handed over #${activeOrderId}`,
          message: 'Restaurant marked the food as picked up. Head to the customer now.',
          time: 'Just now',
          at: Date.now(),
          read: false,
          type: 'request',
          link: '/rider/active-delivery',
        } as RiderNotification,
        ...n,
      ]);
    });
    return () => unsub();
  }, [activeOrderId, claimedOrderId]);

  // Chime on the rider's device while a delivery request is waiting. It stops as soon as the order is taken
  // (the request disappears from the list for every other rider too).
  useRepeatingAlert(
    // silent while the rider is still held at the password or document screen (same test as RiderLayout)
    isRiderLoggedIn && !mustChangePassword && kyc?.status === 'verified' && riderStatus === 'online' && !activeDelivery && availableRequests.length > 0,
    'dispatch',
    'rider',
    5000,
    // Ring only for a request that started waiting in the last 20 minutes. A request nobody took (or an abandoned one that was
    // never closed) used to keep every online rider's phone ringing for ever; it still shows in the list, just silently.
    () => ringSinceRef.current.some(t => t > 0 && Date.now() - t < 20 * 60 * 1000)
  );

  const unreadNotificationCount = notifications.filter(n => !n.read).length;

  const markNotificationRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  // Onboarding
  const updateApplicationDraft = (data: Partial<MultiStepRiderApplication>) => {
    setApplicationDraft(prev => ({ ...prev, ...data }));
  };

  const resetApplicationDraft = () => {
    setApplicationDraft(initialRiderAppDraft);
    // also forget the last submitted application so a new one can be filled on this device
    setSubmittedApplicationId(null);
    try {
      localStorage.removeItem('foodio_rider_submitted_id');
    } catch {}
  };

  // Saved in Firestore (riderApplications): the admin panel receives it. Throws if it could not be sent.
  const submitApplication = async (): Promise<string> => {
    const appId = await submitRiderApplication(applicationDraft);
    setSubmittedApplicationId(appId);
    try {
      localStorage.setItem('foodio_rider_submitted_id', appId);
    } catch {}
    return appId;
  };

  return (
    <RiderContext.Provider
      value={{
        isRiderLoggedIn,
        riderLogin,
        riderLogout,
        mustChangePassword,
        setFirstPassword,
        changePassword,
        riderRegister,
        profile,
        updateProfile,
        kyc,
        kycLoaded,
        submitKyc,
        setOwnAvatar,
        riderStatus,
        toggleOnlineStatus,
        setRiderStatus,
        availableRequests,
        riderPos,
        gpsState,
        activeDelivery,
        deliveryHistory,
        acceptDelivery,
        declineDelivery,
        advanceActiveDelivery,
        cancelActiveDelivery,
        getDeliveryById,
        earningsHistory,
        weeklyAnalytics,
        payouts,
        payoutSummary,
        requestPayout,
        notifications,
        unreadNotificationCount,
        markNotificationRead,
        markAllNotificationsRead,
        applicationDraft,
        updateApplicationDraft,
        resetApplicationDraft,
        submittedApplicationId,
        submitApplication,
        toast,
        showToast,
      }}
    >
      {children}
    </RiderContext.Provider>
  );
};

export const useRider = () => {
  const context = useContext(RiderContext);
  if (!context) {
    throw new Error('useRider must be used within a RiderProvider');
  }
  return context;
};
