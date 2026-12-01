import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react';
import {
  subscribeAvailableDeliveries,
  claimDelivery,
  pushDeliveryStatus,
  releaseDelivery,
  docToRiderDelivery,
  subscribeOrderDoc,
} from '../services/orderSync';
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
  RiderProfile as RiderPortalAccount,
} from '../services/portalAuth';
import { auth } from '../services/firebase';
import { startRiderGps, GpsState } from '../services/riderGps';
import { checkOrderForRider } from '../services/dispatch';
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
  riderLogout: () => void;
  riderRegister: (data: {
    fullName: string;
    phone: string;
    email: string;
    area: string;
  }) => Promise<boolean>;
  profile: RiderProfile;
  updateProfile: (data: Partial<RiderProfile>) => void;

  // Identity documents (uploaded by the rider, verified by admin)
  kyc: RiderKyc | null;
  kycLoaded: boolean;
  submitKyc: (data: { nidImage: string; licenseImage?: string; drivingLicenseNumber?: string }) => Promise<void>;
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
}

const initialRiderAppDraft: MultiStepRiderApplication = {
  fullName: '',
  phone: '018',
  email: '',
  dateOfBirth: '2000-01-01',
  address: 'Dhaka',
  area: 'Dhaka',
  vehicleType: 'motorcycle',
  vehicleModel: '',
  vehicleNumber: '',
  drivingLicenseNumber: '',
  selectedAreas: ['Dhaka'],
  nidUploaded: false,
  licenseUploaded: false,
  regUploaded: false,
  emergencyName: '',
  emergencyRelationship: '',
  emergencyPhone: '',
};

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

  // Active Delivery
  const [activeDelivery, setActiveDelivery] = useState<RiderDelivery | null>(() => {
    try {
      const saved = localStorage.getItem('foodio_rider_active_del');
      return saved ? JSON.parse(saved) : initialActiveDelivery;
    } catch {
      return null;
    }
  });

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
      return saved ? JSON.parse(saved) : initialRiderNotifications;
    } catch {
      return [];
    }
  });

  // Application Draft
  const [applicationDraft, setApplicationDraft] = useState<MultiStepRiderApplication>(() => {
    try {
      const saved = localStorage.getItem('foodio_rider_app_draft');
      return saved ? JSON.parse(saved) : initialRiderAppDraft;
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
  const applyRiderProfile = (riderAcc: RiderPortalAccount) => {
    setProfile(prev => ({
      ...prev,
      id: riderAcc.id,
      name: riderAcc.name,
      phone: riderAcc.phone,
      vehicleType: riderAcc.vehicleType,
      vehicleNumber: riderAcc.vehicleNumber,
      avatar: riderAcc.avatar || '',
      assignedAreas: [riderAcc.area || 'Dhaka'],
    }));
  };

  const riderLogin = async (identifier: string, passwordAttempt?: string): Promise<boolean> => {
    let riderAcc: RiderPortalAccount;
    try {
      riderAcc = (await portalSignIn('rider', identifier, passwordAttempt || '')) as RiderPortalAccount;
    } catch (e: any) {
      throw new Error(portalErrorMessage(e));
    }
    setIsRiderLoggedIn(true);
    setRiderStatusState('online');
    applyRiderProfile(riderAcc);
    return true;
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

  const submitKyc = async (data: { nidImage: string; licenseImage?: string; drivingLicenseNumber?: string }) => {
    const uid = auth.currentUser?.uid || authUid;
    if (!uid) throw new Error('Please sign in again.');
    await submitRiderKyc(uid, {
      riderId: profile.id,
      name: profile.name,
      nidImage: data.nidImage,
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
        setRiderStatusState('offline');
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const riderLogout = () => {
    setIsRiderLoggedIn(false);
    setRiderStatusState('offline');
    portalSignOut('rider').catch(() => {});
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

  const updateProfile = (data: Partial<RiderProfile>) => {
    setProfile(prev => ({ ...prev, ...data }));
  };

  // Status controls
  const setRiderStatus = (status: RiderStatus) => {
    setRiderStatusState(status);
    setProfile(prev => ({ ...prev, status }));
  };

  const toggleOnlineStatus = () => {
    if (activeDelivery) {
      alert('You have an active delivery in progress. Complete delivery before going offline.');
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

    // Claim in Firestore (transaction: first rider wins)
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
        if (ok) return;
        setActiveDelivery(null);
        setRiderStatus('online');
        setNotifications(prev => [
          {
            id: `rnotif_${Date.now()}`,
            title: 'Order already taken',
            message: `Another rider accepted #${request.orderId} first.`,
            time: 'Just now',
            read: false,
            type: 'system',
          } as RiderNotification,
          ...prev,
        ]);
      })
      .catch(err => console.warn('Could not claim delivery in Firestore:', err));

    const notif: RiderNotification = {
      id: `rnotif_${Date.now()}`,
      title: `Delivery Accepted #${accepted.orderId}`,
      message: `Pickup order at ${accepted.restaurant.name}. Head to restaurant now.`,
      time: 'Just now',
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

      // Synchronize with Customer tracking & Admin
      try {
        const rawCust = localStorage.getItem('foodio_orders');
        if (rawCust) {
          const custOrders = JSON.parse(rawCust);
          const nextCust = custOrders.map((co: any) =>
            co.id.toLowerCase() === completed.orderId.toLowerCase()
              ? { ...co, status: 'delivered' }
              : co
          );
          localStorage.setItem('foodio_orders', JSON.stringify(nextCust));
          window.dispatchEvent(new CustomEvent('foodio_orders_synced'));
        }
      } catch {}

      setActiveDelivery(null);
      setRiderStatus('online');

      const notif: RiderNotification = {
        id: `rnotif_${Date.now()}`,
        title: `🎉 Delivery Completed #${completed.orderId}`,
        message: `৳${completed.earning.total} has been credited to your rider balance. Great job!`,
        time: 'Just now',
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

    // Sync Customer status
    const mappedCustomerStatus =
      nextStatus === 'HEADING_TO_CUSTOMER' || nextStatus === 'ARRIVED_AT_CUSTOMER'
        ? 'on_the_way'
        : 'preparing';

    try {
      const rawCust = localStorage.getItem('foodio_orders');
      if (rawCust) {
        const custOrders = JSON.parse(rawCust);
        const nextCust = custOrders.map((co: any) =>
          co.id.toLowerCase() === activeDelivery.orderId.toLowerCase()
            ? {
                ...co,
                status: mappedCustomerStatus,
                rider: {
                  name: profile.name,
                  phone: profile.phone,
                  rating: profile.rating,
                  vehicle: `${profile.vehicleType} (${profile.vehicleNumber || 'Dhaka Metro'})`,
                  photo: profile.avatar,
                },
              }
            : co
        );
        localStorage.setItem('foodio_orders', JSON.stringify(nextCust));
        window.dispatchEvent(new CustomEvent('foodio_orders_synced'));
      }
    } catch {}

    return true;
  };

  const cancelActiveDelivery = (reason: string) => {
    if (!activeDelivery) return;

    releaseDelivery(activeDelivery.orderId).catch(err =>
      console.warn('Could not release delivery in Firestore:', err)
    );
    setActiveDelivery(null);
    setRiderStatus('online');

    const notif: RiderNotification = {
      id: `rnotif_${Date.now()}`,
      title: `Delivery Cancelled #${activeDelivery.orderId}`,
      message: `Cancellation logged: "${reason}". Dispatch notified.`,
      time: 'Just now',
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

  // Rider GPS while online and free: needed to find requests within 2 km of a restaurant.
  const [riderPos, setRiderPos] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsState, setGpsState] = useState<GpsState>('idle');
  const lastSentRef = useRef<{ lat: number; lng: number; t: number } | null>(null);
  useEffect(() => {
    if (!isRiderLoggedIn || riderStatus !== 'online' || activeDelivery) return;
    const stop = startRiderGps(
      fix => {
        const p = { lat: fix.lat, lng: fix.lng };
        setRiderPos(p);
        // Share the position with Foodio at most every 30 s (or after moving ~100 m).
        const uid = auth.currentUser?.uid;
        const last = lastSentRef.current;
        const now = Date.now();
        if (uid && (!last || now - last.t > 30000 || haversineKm(last, p) > 0.1)) {
          lastSentRef.current = { ...p, t: now };
          setRiderLocation(uid, p.lat, p.lng).catch(() => {});
        }
      },
      setGpsState,
      { title: 'Foodio rider is online', message: 'Finding delivery requests near you' }
    );
    return stop;
  }, [isRiderLoggedIn, riderStatus, activeDelivery]);

  // Realtime (Firestore): restaurant-accepted orders waiting for a rider.
  const [requestDocs, setRequestDocs] = useState<any[]>([]);
  const knownRequestIds = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!isRiderLoggedIn || riderStatus !== 'online' || activeDelivery) return;
    const unsub = subscribeAvailableDeliveries(setRequestDocs);
    return () => unsub();
  }, [isRiderLoggedIn, riderStatus, activeDelivery]);

  // Only requests within 2 km of the restaurant are "called" to this rider.
  useEffect(() => {
    if (!isRiderLoggedIn || riderStatus !== 'online' || activeDelivery) return;
    const mapped = requestDocs
      .filter(d => checkOrderForRider(d, riderPos).visible)
      .map(docToRiderDelivery)
      .filter(m => !declinedIds.current.has(m.id));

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
          read: false,
          type: 'request',
          link: '/rider/deliveries',
        } as RiderNotification,
        ...prev,
      ]);
    }
  }, [requestDocs, riderPos, isRiderLoggedIn, riderStatus, activeDelivery]);

  // Realtime (Firestore): follow the rider's own active order. If the restaurant hands the food over
  // (or cancels) from its side, the rider's screen moves forward / clears instead of staying stuck.
  const activeOrderId = activeDelivery?.orderId;
  const activeStatusRef = useRef<string | undefined>(undefined);
  activeStatusRef.current = activeDelivery?.status;
  useEffect(() => {
    if (!activeOrderId) return;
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
            read: false,
            type: 'system',
          } as RiderNotification,
          ...prev,
        ]);
        return;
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
          read: false,
          type: 'request',
          link: '/rider/active-delivery',
        } as RiderNotification,
        ...n,
      ]);
    });
    return () => unsub();
  }, [activeOrderId]);

  // Chime on the rider's device while a delivery request is waiting. It stops as soon as the order is taken
  // (the request disappears from the list for every other rider too).
  useRepeatingAlert(
    isRiderLoggedIn && riderStatus === 'online' && !activeDelivery && availableRequests.length > 0,
    'dispatch',
    'rider',
    5000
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
  };

  const submitApplication = async (): Promise<string> => {
    await new Promise(r => setTimeout(r, 600));
    const appId = `RD-${Date.now().toString().slice(-4)}`;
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
