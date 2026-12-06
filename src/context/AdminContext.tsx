import { queuePush } from '../services/pushBroadcast';
import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import { saveSiteContact, useRemoteSiteContact } from '../services/siteSettings';
import { ADMIN_EMAIL, isAdminUser, adminSignIn, adminSignOut, adminAuthErrorMessage } from '../services/adminAuth';
import { isStaffUser, loadStaffProfile, staffRoleToAdminRole, staffCanSeeFinance, StaffProfile } from '../services/staffAuth';
import {
  AdminUser,
  AdminRole,
  AdminOrder,
  OrderLifecycleStatus,
  AdminRestaurant,
  RestaurantApplication,
  AdminRider,
  RiderApplication,
  AdminCustomer,
  AdminDelivery,
  AdminPayment,
  AdminSettlement,
  AdminReview,
  AdminOffer,
  AdminCategory,
  AdminServiceArea,
  AdminPlatformNotification,
  AdminActivityLog,
  AdminPlatformSettings,
} from '../types/admin';
import { MenuItem } from '../types';
import { subscribeAllRiderReviews, summarizeReviews } from '../services/riderReviews';
import { randomPassword } from '../services/randomPassword';
import { queueRiderWelcomeEmail, isValidEmail } from '../services/mailQueue';
import { subscribeAvailableDeliveries } from '../services/orderSync';
import { ADMIN_ALERT_AFTER_MIN, waitingSinceOf } from '../services/dispatch';
import { subscribeRiderApplications, setRiderApplicationStatus } from '../services/riderApplications';
import { subscribeRestaurantApplications, setRestaurantApplicationStatus } from '../services/restaurantApplications';
import { releaseApplicantKeys, backfillApplicantKeys } from '../services/riderIdentity';
import { docToAdminOrder } from '../services/adminStats';
import { useCityStates, saveCityOpen } from '../services/serviceAreas';
import { districtOf } from '../data/bangladeshLocations';
import { saveCommissionRate } from '../services/commissionRates';
import { subscribeCustomers, setCustomerStatus, CustomerRecord } from '../services/customerDirectory';
import { subscribeAllKyc, setRiderKycStatus, RiderKyc } from '../services/riderKyc';
import { normalizePhone } from '../services/customerAuth';
import { publishOffer, unpublishOffer, subscribePromoUsageCounts, promoKey, PromoDef, BUILTIN_PROMOS } from '../services/promos';
import {
  getStoredRestaurants,
  addRestaurant as addRestaurantToStore,
  updateRestaurant as updateRestaurantInStore,
  deleteRestaurant as deleteRestaurantFromStore,
  addMenuItemToStore,
  addMenuItemsBulkToStore,
  mergeMenuSizesInStore,
  updateMenuItemInStore,
  deleteMenuItemFromStore,
  clearAllRestaurantsFromStore,
  loadSampleDemoRestaurant,
  toAdminRestaurant,
} from '../services/restaurantStorage';
import {
  provisionMerchant,
  provisionRider,
  listRiderAccounts,
  subscribeRiderAccounts,
  RiderAccountLive,
  portalErrorMessage,
  migrateLegacyPortalAccounts,
} from '../services/portalAuth';
import {
  initialAdminUser,
  initialOrders,
  initialRestaurants,
  initialRestaurantApplications,
  initialRiders,
  initialRiderApplications,
  initialCustomers,
  initialDeliveries,
  initialSettlements,
  initialReviews,
  initialOffers,
  initialCategories,
  initialServiceAreas,
  initialPlatformNotifications,
  initialActivityLogs,
  initialPlatformSettings,
} from '../data/adminData';

export interface StuckOrder {
  orderId: string;
  restaurantName: string;
  area: string;
  total: number;
  waitingMinutes: number;
}

interface AdminContextType {
  isAdminAuthenticated: boolean;
  currentAdmin: AdminUser;
  login: (email: string, pass: string) => Promise<boolean>;
  verifyOtp: (code: string) => Promise<boolean>;
  logout: () => void;
  adminAuthReady: boolean;
  /** true = the Super Admin; false = a staff employee (limited access). */
  isSuperAdmin: boolean;
  /** Staff may see Payments / Payouts / Revenue / Settlements only if Finance or Operations Manager. */
  canSeeFinance: boolean;
  switchRole: (role: AdminRole) => void;

  orders: AdminOrder[];
  restaurants: AdminRestaurant[];
  restaurantApplications: RestaurantApplication[];
  riders: AdminRider[];
  riderApplications: RiderApplication[];
  /** Orders the restaurant accepted that no rider has taken for a long time (longest wait first). */
  stuckOrders: StuckOrder[];
  customers: AdminCustomer[];
  deliveries: AdminDelivery[];
  settlements: AdminSettlement[];
  reviews: AdminReview[];
  offers: AdminOffer[];
  categories: AdminCategory[];
  serviceAreas: AdminServiceArea[];
  notifications: AdminPlatformNotification[];
  activityLogs: AdminActivityLog[];
  settings: AdminPlatformSettings;

  // Actions
  updateOrderStatus: (orderId: string, newStatus: OrderLifecycleStatus, reason?: string) => void;
  assignRiderToOrder: (orderId: string, riderId: string) => void;
  approveRestaurantApplication: (appId: string) => void;
  rejectRestaurantApplication: (appId: string, reason: string) => void;
  updateRestaurantStatus: (restaurantId: string, status: AdminRestaurant['status'], reason?: string) => void;
  addRestaurant: (input: {
    name: string;
    ownerName?: string;
    phone: string;
    email?: string;
    area: string;
    address: string;
    cuisine: string[];
    image?: string;
    openingHours?: string;
    commissionRate?: number;
    deliveryFee?: number;
    minimumOrder?: number;
    menu?: MenuItem[];
  }) => AdminRestaurant;
  updateRestaurant: (id: string, updates: Partial<AdminRestaurant>) => void;
  deleteRestaurant: (id: string) => void;
  addMenuItemToRestaurant: (restaurantId: string, item: Omit<MenuItem, 'id' | 'restaurantId' | 'restaurantName'>) => MenuItem | null;
  mergeMenuSizes: (restaurantId: string) => number;
  addMenuItemsBulk: (restaurantId: string, items: Omit<MenuItem, 'id' | 'restaurantId' | 'restaurantName'>[]) => number;
  updateMenuItem: (restaurantId: string, itemId: string, updates: Partial<MenuItem>) => void;
  deleteMenuItem: (restaurantId: string, itemId: string) => void;
  getRestaurantMenu: (restaurantId: string) => MenuItem[];
  clearAllRestaurants: () => void;
  loadSampleRestaurant: () => void;
  approveRiderApplication: (appId: string) => void;
  rejectRiderApplication: (appId: string, reason: string) => void;
  updateRiderStatus: (riderId: string, status: AdminRider['status'], reason?: string) => void;
  updateCustomerStatus: (customerId: string, status: AdminCustomer['status']) => void;
  processSettlement: (settlementId: string) => void;
  moderateReview: (reviewId: string, status: AdminReview['status']) => void;
  createOffer: (offer: Omit<AdminOffer, 'id' | 'usageCount'>) => void;
  /** Adds the built-in launch codes (WELCOME20, FREEDEL, STUDENT15, FEAST100) that are not in the list yet. Returns how many were added. */
  addLaunchOffers: () => number;
  updateOfferStatus: (offerId: string, status: AdminOffer['status']) => void;
  deleteOffer: (offerId: string) => void;
  addCategory: (category: Omit<AdminCategory, 'id'>) => void;
  updateCategory: (categoryId: string, updates: Partial<AdminCategory>) => void;
  deleteCategory: (categoryId: string) => void;
  updateServiceArea: (areaId: string, status: AdminServiceArea['status'], deliveryAvailable: boolean) => void;
  sendPlatformNotification: (notif: Omit<AdminPlatformNotification, 'id' | 'sentAt' | 'status'>) => void;
  updateSettings: (newSettings: AdminPlatformSettings) => void;

  // Simulation & Reset
  simulateNewOrder: () => void;
  simulateAdvanceWorkflow: (orderId: string) => void;
  simulateResetDemo: () => void;

  // Finders
  getOrderById: (id: string) => AdminOrder | undefined;
  getRestaurantById: (id: string) => AdminRestaurant | undefined;
  getRiderById: (id: string) => AdminRider | undefined;
  getRiderKyc: (riderId: string) => RiderKyc | undefined;
  verifyRiderDocuments: (riderId: string, status: 'verified' | 'rejected', reason?: string) => Promise<void>;
  addRider: (rider: AdminRider) => void;
  refreshRidersFromCloud: () => Promise<number>;
  getCustomerById: (id: string) => AdminCustomer | undefined;
  getDeliveryById: (id: string) => AdminDelivery | undefined;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Auth comes ONLY from Firebase Authentication (never from localStorage), so it cannot be forged in the browser.
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [adminAuthReady, setAdminAuthReady] = useState<boolean>(false);
  const legacyMigrationStarted = React.useRef(false);

  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(false);
  const [staffProfile, setStaffProfile] = useState<StaffProfile | null>(null);

  const applyStaffProfile = (profile: StaffProfile | null): boolean => {
    const ok = !!profile && profile.status === 'Active';
    setStaffProfile(ok ? profile : null);
    setIsSuperAdmin(false);
    setIsAdminAuthenticated(ok);
    if (ok && profile) {
      setCurrentAdmin(prev => ({
        ...prev,
        id: profile.uid,
        name: profile.name,
        email: profile.email || profile.authEmail,
        phone: profile.phone,
        role: staffRoleToAdminRole(profile.role),
      }));
    }
    return ok;
  };

  useEffect(() => {
    let cancelled = false;
    const unsub = onAuthStateChanged(auth, async fbUser => {
      if (isAdminUser(fbUser) && fbUser) {
        setStaffProfile(null);
        setIsSuperAdmin(true);
        setIsAdminAuthenticated(true);
        // Super Admin is always shown as "Foodio" (replaces any old name saved in this browser)
        setCurrentAdmin(prev => ({ ...prev, id: fbUser.uid, name: 'Foodio', email: fbUser.email || ADMIN_EMAIL, role: 'Super Admin' as AdminRole }));
        // One-time: move partner/rider accounts saved by the OLD browser-based system into Firebase.
        if (!legacyMigrationStarted.current) {
          legacyMigrationStarted.current = true;
          migrateLegacyPortalAccounts()
            .then(r => {
              if (r.migrated > 0) console.info(`[Foodio] Migrated ${r.migrated} partner/rider account(s) to Firebase.`);
              if (r.skipped.length > 0) console.warn('[Foodio] Some old accounts were not migrated:', r.skipped);
            })
            .catch(err => console.warn('[Foodio] Portal account migration failed:', err));
        }
      } else if (isStaffUser(fbUser) && fbUser) {
        // Staff: allowed in only while their profile in Firestore (staff/{uid}) exists and is Active.
        let profile: StaffProfile | null = null;
        try {
          profile = await loadStaffProfile(fbUser.uid);
        } catch {
          profile = null;
        }
        if (cancelled) return;
        applyStaffProfile(profile);
      } else {
        setStaffProfile(null);
        setIsSuperAdmin(false);
        setIsAdminAuthenticated(false);
      }
      if (!cancelled) setAdminAuthReady(true);
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const [currentAdmin, setCurrentAdmin] = useState<AdminUser>(() => {
    const saved = localStorage.getItem('foodio_admin_profile');
    return saved ? JSON.parse(saved) : initialAdminUser;
  });

  // Orders come ONLY from Firestore (real customer orders). Nothing is cached in the browser.
  const [orders, setOrders] = useState<AdminOrder[]>(initialOrders);

  const [restaurants, setRestaurants] = useState<AdminRestaurant[]>(() => {
    const stored = getStoredRestaurants();
    return stored.map(r => toAdminRestaurant(r));
  });

  // Sync state when storage changes and Firestore broadcasts
  useEffect(() => {
    const handleStoreUpdate = () => {
      setRestaurants(getStoredRestaurants().map(r => toAdminRestaurant(r)));
    };
    window.addEventListener('foodio_restaurants_updated', handleStoreUpdate);
    return () => {
      window.removeEventListener('foodio_restaurants_updated', handleStoreUpdate);
    };
  }, []);

  // Real-time orders straight from Firestore. The snapshot is the single source of truth, so the list
  // always matches the database (including when it is empty). The listener starts only AFTER the admin /
  // staff sign-in is ready: a listener started earlier (before Firebase restores the session) is refused
  // by the rules and stays dead until a page reload, which showed 0 orders.
  useEffect(() => {
    if (!isAdminAuthenticated) return;
    let unsubscribeOrders: (() => void) | undefined;
    let knownOrderIds: Set<string> | null = null;
    let stopped = false;
    import('../services/firebase').then(({ subscribeToOrders }) => {
      if (stopped) return;
      unsubscribeOrders = subscribeToOrders(
        remoteOrders => {
          const mapped = (remoteOrders || [])
            .filter(ro => ro && (ro.id || ro.orderId))
            .map(docToAdminOrder)
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
          setOrders(mapped);

          // Activity log entry only for orders that arrive after the first load
          if (knownOrderIds) {
            mapped.forEach(o => {
              if (!knownOrderIds!.has(o.id)) {
                addLog('New Order Received', 'Order', o.id, o.orderNumber, `Customer ${o.customer.name} placed order for ৳${o.total}.`);
              }
            });
          }
          knownOrderIds = new Set(mapped.map(o => o.id));
        },
        err => console.error('[Foodio] Orders listener failed:', err?.code, err?.message)
      );
    });
    return () => {
      stopped = true;
      if (unsubscribeOrders) unsubscribeOrders();
    };
  }, [isAdminAuthenticated]);

  // Restaurant applications are sent from the website / partner portal and live in Firestore (restaurantApplications).
  const [restaurantApplications, setRestaurantApplications] = useState<RestaurantApplication[]>([]);

  const [riders, setRiders] = useState<AdminRider[]>(() => {
    const saved = localStorage.getItem('foodio_admin_riders');
    return saved ? JSON.parse(saved) : initialRiders;
  });

  // Rider applications are sent by riders from the website / rider portal and live in Firestore (riderApplications).
  // They are loaded below once the admin / staff member is signed in (the rules only let them read the list).
  const [riderApplications, setRiderApplications] = useState<RiderApplication[]>([]);

  // Customers are real sign-ups stored in Firebase (see `cloudCustomers` below). Older versions kept demo customers
  // in this browser: they are wiped here so no demo person ever shows up in the admin panel again.
  const [customers, setCustomers] = useState<AdminCustomer[]>(() => {
    try {
      localStorage.removeItem('foodio_admin_customers');
    } catch {
      /* ignore */
    }
    return [];
  });

  const [cloudCustomers, setCloudCustomers] = useState<CustomerRecord[]>([]);
  // Listing customers needs the admin sign-in, so (re)start the listener once the admin is signed in
  // (a listener started on the login page is refused by the rules and would stay dead until a page reload).
  useEffect(() => {
    if (!isAdminAuthenticated) {
      setCloudCustomers([]);
      return;
    }
    const unsub = subscribeCustomers(setCloudCustomers);
    return () => unsub();
  }, [isAdminAuthenticated]);

  // Orders waiting for a rider (the riders' dispatch board). If nobody takes one for ADMIN_ALERT_AFTER_MIN minutes
  // the admin panel raises an alert (banner + sound) so the order can be handled by phone.
  const [waitingJobs, setWaitingJobs] = useState<any[]>([]);
  const [clockNow, setClockNow] = useState(() => Date.now());
  useEffect(() => {
    if (!isAdminAuthenticated) {
      setWaitingJobs([]);
      return;
    }
    const unsub = subscribeAvailableDeliveries(setWaitingJobs);
    const t = setInterval(() => setClockNow(Date.now()), 30000);
    return () => {
      unsub();
      clearInterval(t);
    };
  }, [isAdminAuthenticated]);
  const stuckOrders: StuckOrder[] = useMemo(
    () =>
      waitingJobs
        .map(j => {
          const since = waitingSinceOf(j);
          return {
            orderId: j.id as string,
            restaurantName: (j.restaurantName as string) || 'Restaurant',
            area: (j.area as string) || (j.restaurantArea as string) || '',
            total: Number(j.total) || 0,
            waitingMinutes: since ? Math.floor((clockNow - since) / 60000) : 0,
          };
        })
        .filter(o => o.waitingMinutes >= ADMIN_ALERT_AFTER_MIN)
        .sort((a, b) => b.waitingMinutes - a.waitingMinutes),
    [waitingJobs, clockNow]
  );

  useEffect(() => {
    if (!isAdminAuthenticated) {
      setRiderApplications([]);
      return;
    }
    const unsub = subscribeRiderApplications(setRiderApplications);
    return () => unsub();
  }, [isAdminAuthenticated]);

  useEffect(() => {
    if (!isAdminAuthenticated) {
      setRestaurantApplications([]);
      return;
    }
    const unsub = subscribeRestaurantApplications(setRestaurantApplications);
    return () => unsub();
  }, [isAdminAuthenticated]);

  // Applications sent before the "one application per e-mail / phone / NID" system get their keys once.
  const identityBackfillRan = React.useRef(false);
  useEffect(() => {
    if (!isAdminAuthenticated || identityBackfillRan.current || riderApplications.length === 0) return;
    identityBackfillRan.current = true;
    backfillApplicantKeys(riderApplications).catch(() => {});
  }, [isAdminAuthenticated, riderApplications]);

  const [deliveries, setDeliveries] = useState<AdminDelivery[]>(() => {
    const saved = localStorage.getItem('foodio_admin_deliveries');
    return saved ? JSON.parse(saved) : initialDeliveries;
  });

  const [settlements, setSettlements] = useState<AdminSettlement[]>(() => {
    const saved = localStorage.getItem('foodio_admin_settlements');
    return saved ? JSON.parse(saved) : initialSettlements;
  });

  const [reviews, setReviews] = useState<AdminReview[]>(() => {
    const saved = localStorage.getItem('foodio_admin_reviews');
    return saved ? JSON.parse(saved) : initialReviews;
  });

  const [offers, setOffers] = useState<AdminOffer[]>(() => {
    const saved = localStorage.getItem('foodio_admin_offers');
    return saved ? JSON.parse(saved) : initialOffers;
  });

  const [categories, setCategories] = useState<AdminCategory[]>(() => {
    const saved = localStorage.getItem('foodio_admin_categories');
    return saved ? JSON.parse(saved) : initialCategories;
  });

  // Service areas: one zone per launch city. The on/off switch lives in Firestore (settings/serviceAreas)
  // so customers see it too; counts are worked out live from restaurants / riders / orders below.
  const cityStates = useCityStates();

  const [notifications, setNotifications] = useState<AdminPlatformNotification[]>(() => {
    const saved = localStorage.getItem('foodio_admin_notifications');
    return saved ? JSON.parse(saved) : initialPlatformNotifications;
  });

  const [activityLogs, setActivityLogs] = useState<AdminActivityLog[]>(() => {
    const saved = localStorage.getItem('foodio_admin_activity_logs');
    return saved ? JSON.parse(saved) : initialActivityLogs;
  });

  const [settings, setSettings] = useState<AdminPlatformSettings>(() => {
    const saved = localStorage.getItem('foodio_admin_settings');
    return saved ? JSON.parse(saved) : initialPlatformSettings;
  });

  // Published website details (Firestore) are the source of truth for the general/contact fields
  const publishedContact = useRemoteSiteContact();
  useEffect(() => {
    if (!publishedContact) return;
    setSettings(prev => ({ ...prev, general: { ...prev.general, ...publishedContact } }));
  }, [publishedContact]);

  // Sync to local storage for persistence across reloads

  useEffect(() => {
    localStorage.setItem('foodio_admin_profile', JSON.stringify(currentAdmin));
  }, [currentAdmin]);


  useEffect(() => {
    localStorage.setItem('foodio_admin_restaurants', JSON.stringify(restaurants));
  }, [restaurants]);

  useEffect(() => {
    localStorage.setItem('foodio_admin_riders', JSON.stringify(riders));
  }, [riders]);

  useEffect(() => {
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('foodio_admin_deliveries', JSON.stringify(deliveries));
  }, [deliveries]);

  useEffect(() => {
    localStorage.setItem('foodio_admin_settlements', JSON.stringify(settlements));
  }, [settlements]);

  useEffect(() => {
    localStorage.setItem('foodio_admin_reviews', JSON.stringify(reviews));
  }, [reviews]);

  useEffect(() => {
    localStorage.setItem('foodio_admin_offers', JSON.stringify(offers));
  }, [offers]);

  useEffect(() => {
    localStorage.setItem('foodio_admin_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('foodio_admin_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('foodio_admin_activity_logs', JSON.stringify(activityLogs));
  }, [activityLogs]);

  useEffect(() => {
    localStorage.setItem('foodio_admin_settings', JSON.stringify(settings));
  }, [settings]);

  // Log activity helper
  const addLog = (
    action: string,
    entityType: AdminActivityLog['entityType'],
    entityId: string,
    entityName: string,
    details: string
  ) => {
    const newLog: AdminActivityLog = {
      id: `LOG-${Date.now()}`,
      timestamp: 'Just now',
      adminName: currentAdmin.name,
      adminRole: currentAdmin.role,
      action,
      entityType,
      entityId,
      entityName,
      details,
      ipAddress: '103.114.92.12 (DHAKA/BDIX)',
    };
    setActivityLogs(prev => [newLog, ...prev]);
  };

  // Auth methods
  const login = async (emailOrId: string, pass: string): Promise<boolean> => {
    try {
      const user = await adminSignIn(emailOrId, pass);
      if (isStaffUser(user)) {
        // Load the staff profile right away so the portal opens without a flicker back to the login page.
        applyStaffProfile(await loadStaffProfile(user.uid));
      }
      return true;
    } catch (e: any) {
      if (e?.code === 'auth/too-many-requests' || e?.code === 'auth/network-request-failed' || e?.code === 'permission-denied') {
        throw new Error(adminAuthErrorMessage(e));
      }
      // A readable message with no Firebase code (e.g. "staff account is suspended") is shown as it is.
      if (e?.message && !e?.code && e.message !== 'Invalid') throw new Error(e.message);
      return false;
    }
  };

  // The old demo OTP step accepted any 6-digit code. It is disabled: only the password sign-in grants access.
  const verifyOtp = async (_code: string): Promise<boolean> => false;

  const logout = () => {
    adminSignOut().catch(() => {});
    setIsAdminAuthenticated(false);
    setIsSuperAdmin(false);
    setStaffProfile(null);
  };

  const switchRole = (role: AdminRole) => {
    if (!isSuperAdmin) return; // staff cannot change their own role
    setCurrentAdmin(prev => ({
      ...prev,
      role,
    }));
    addLog('Role Switched', 'Settings', currentAdmin.id, currentAdmin.name, `Active role switched to ${role} for demo inspection.`);
  };

  // Order Operations
  const updateOrderStatus = (orderId: string, newStatus: OrderLifecycleStatus, reason?: string) => {
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const timelinePatch: Record<string, string> = {
      ...(newStatus === 'CONFIRMED' ? { accepted: nowStr } : {}),
      ...(newStatus === 'PREPARING' ? { preparing: nowStr } : {}),
      ...(newStatus === 'READY_FOR_PICKUP' ? { ready: nowStr } : {}),
      ...(newStatus === 'ASSIGNED' ? { assigned: nowStr } : {}),
      ...(newStatus === 'PICKED_UP' ? { pickedUp: nowStr } : {}),
      ...(newStatus === 'DELIVERED' ? { delivered: nowStr } : {}),
      ...(newStatus === 'CANCELLED' ? { cancelled: nowStr, cancellationReason: reason || 'Cancelled by Admin' } : {}),
    };

    setOrders(prev =>
      prev.map(ord => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          status: newStatus,
          timeline: {
            ...ord.timeline,
            ...timelinePatch,
          },
        };
      })
    );

    // Sync to Firestore cloud database
    import('../services/firebase').then(({ updateOrderStatusInFirestore }) => {
      updateOrderStatusInFirestore(orderId, newStatus, timelinePatch).catch(err => {
        console.warn('Could not update order status in Firestore:', err);
      });
    });

    // Sync delivery status if order is linked
    if (newStatus === 'DELIVERED' || newStatus === 'CANCELLED') {
      setDeliveries(prev =>
        prev.map(del =>
          del.orderId === orderId
            ? { ...del, status: newStatus as any, healthStatus: newStatus === 'DELIVERED' ? 'On Time' : 'Problem' }
            : del
        )
      );
    }

    addLog('Updated Order Status', 'Order', orderId, `Order #${orderId}`, `Status changed to ${newStatus}${reason ? ` (${reason})` : ''}`);
  };

  const assignRiderToOrder = (orderId: string, riderId: string) => {
    const targetRider = allRiders.find(r => r.id === riderId);
    if (!targetRider) return;

    const riderObj = {
      id: targetRider.id,
      name: targetRider.name,
      phone: targetRider.phone,
      vehicleType: targetRider.vehicleType,
      vehicleNumber: targetRider.vehicleNumber,
      rating: targetRider.rating,
      ...(targetRider.avatar ? { photo: targetRider.avatar } : {}),
    };

    const assignedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setOrders(prev =>
      prev.map(ord => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          rider: riderObj,
          status: 'ASSIGNED',
          timeline: {
            ...ord.timeline,
            assigned: assignedTime,
          },
        };
      })
    );

    // Sync to Firestore
    import('../services/firebase').then(({ updateOrderStatusInFirestore }) => {
      updateOrderStatusInFirestore(orderId, 'ASSIGNED', { assigned: assignedTime }, riderObj).catch(err => {
        console.warn('Could not sync rider assignment to Firestore:', err);
      });
    });

    // Update rider state to On Delivery
    setRiders(prev =>
      prev.map(r => (r.id === riderId ? { ...r, status: 'On Delivery' } : r))
    );

    // Update or create delivery record
    setDeliveries(prev =>
      prev.map(del => {
        if (del.orderId === orderId) {
          return {
            ...del,
            riderId: targetRider.id,
            riderName: targetRider.name,
            riderPhone: targetRider.phone,
            status: 'ASSIGNED',
            healthStatus: 'On Time',
          };
        }
        return del;
      })
    );

    addLog('Assigned Rider', 'Order', orderId, `Order #${orderId}`, `Assigned fleet partner ${targetRider.name} (${targetRider.vehicleType}).`);
  };

  // Restaurant Operations
  const approveRestaurantApplication = (appId: string) => {
    const app = restaurantApplications.find(a => a.id === appId);
    if (!app) return;

    // Create the live restaurant. The location is set automatically from the
    // district chosen at sign-up, so it appears under that district right away.
    addRestaurant({
      name: app.restaurantName,
      ownerName: app.ownerName,
      phone: app.phone,
      email: app.email,
      area: app.area,
      address: app.address,
      cuisine: app.cuisine,
      commissionRate: 15,
    });

    setRestaurantApplications(prev =>
      prev.map(a => (a.id === appId ? { ...a, status: 'Approved' } : a))
    );
    setRestaurantApplicationStatus(appId, 'Approved').catch(err => {
      console.warn('Could not save the approval:', err);
      addLog('Approval NOT saved', 'Restaurant', appId, app.restaurantName, 'The application status could not be saved to the cloud. Check your internet and approve again.');
    });

    addLog('Approved Restaurant Application', 'Restaurant', appId, app.restaurantName, `Trade license and NID verified. Restaurant is now Live on Foodio.`);
  };

  const rejectRestaurantApplication = (appId: string, reason: string) => {
    const app = restaurantApplications.find(a => a.id === appId);
    if (!app) return;

    setRestaurantApplications(prev =>
      prev.map(a => (a.id === appId ? { ...a, status: 'Rejected', rejectionReason: reason } : a))
    );
    setRestaurantApplicationStatus(appId, 'Rejected', reason).catch(err => {
      console.warn('Could not save the rejection:', err);
      addLog('Rejection NOT saved', 'Restaurant', appId, app.restaurantName, 'The application status could not be saved to the cloud. Check your internet and reject again.');
    });

    addLog('Rejected Restaurant Application', 'Restaurant', appId, app.restaurantName, `Reason: ${reason}`);
  };

  const updateRestaurantStatus = (restaurantId: string, status: AdminRestaurant['status'], reason?: string) => {
    setRestaurants(prev =>
      prev.map(r => (r.id === restaurantId ? { ...r, status, rejectionReason: reason } : r))
    );
    // pausedUntil: 0 clears any old "closed for 30 min" timer, otherwise it could re-open the restaurant by itself
    updateRestaurantInStore(restaurantId, { isOpen: status === 'Active', status: status === 'Active' ? 'open' : 'closed', pausedUntil: 0 });
    const rest = restaurants.find(r => r.id === restaurantId);
    addLog(`Changed Restaurant Status to ${status}`, 'Restaurant', restaurantId, rest?.name || restaurantId, reason || 'Admin status override');
  };

  const addRestaurant = (input: Parameters<typeof addRestaurantToStore>[0]): AdminRestaurant => {
    const created = addRestaurantToStore(input);
    const adminRest = toAdminRestaurant(created, {
      ownerName: input.ownerName || 'Merchant Partner',
      email: input.email || `${created.slug}@foodio.partner`,
      commissionRate: input.commissionRate ?? 15,
      payoutMethod: 'bKash Merchant',
      payoutAccount: input.phone,
    });
    setRestaurants(prev => [adminRest, ...prev.filter(r => r.id !== adminRest.id)]);
    // Commission % lives in an admin-only collection so the restaurant's portal shows the same number
    saveCommissionRate(created.id, input.commissionRate ?? 15).catch(err =>
      console.warn('Could not save the commission rate:', err)
    );
    
    // Provision Merchant Portal login account (Firebase Authentication + Firestore profile)
    provisionMerchant({
      id: `REST-${created.id}`,
      restaurantId: created.id,
      restaurantName: created.name,
      loginId: input.phone || created.slug,
      ownerName: input.ownerName || 'Merchant Partner',
      phone: input.phone,
      email: input.email || `${created.slug}@foodio.partner`,
      password: (input as any).password || randomPassword(10),
      status: 'Active',
    }).catch(err => {
      console.warn('Could not create the partner login:', err);
      addLog(
        'Partner login NOT created',
        'Restaurant',
        created.id,
        created.name,
        `${portalErrorMessage(err)} Open Restaurants -> Credentials to set the password again.`
      );
    });

    addLog('Added Restaurant', 'Restaurant', adminRest.id, adminRest.name, `New restaurant added in ${adminRest.area}`);
    return adminRest;
  };

  const updateRestaurant = (id: string, updates: Partial<AdminRestaurant>) => {
    setRestaurants(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
    const patch: Record<string, any> = {
      name: updates.name,
      area: updates.area,
      address: updates.address,
      phone: updates.phone,
      cuisine: updates.cuisine,
      image: updates.image,
      logo: updates.logo,
      openingHours: updates.openingHours,
      isOpen: updates.status ? updates.status === 'Active' : undefined,
      status: updates.status ? (updates.status === 'Active' ? 'open' : 'closed') : undefined,
      pausedUntil: updates.status ? 0 : undefined,
    };
    // Only send fields that actually changed so nothing else gets wiped
    Object.keys(patch).forEach(k => patch[k] === undefined && delete patch[k]);
    updateRestaurantInStore(id, patch);
    addLog('Updated Restaurant', 'Restaurant', id, updates.name || id, 'Restaurant profile & commission updated');
  };

  const deleteRestaurant = (id: string) => {
    deleteRestaurantFromStore(id);
    setRestaurants(prev => prev.filter(r => r.id !== id));
    addLog('Deleted Restaurant', 'Restaurant', id, id, 'Restaurant removed from platform');
  };

  const addMenuItemToRestaurant = (restaurantId: string, item: Omit<MenuItem, 'id' | 'restaurantId' | 'restaurantName'>) => {
    const newItem = addMenuItemToStore(restaurantId, item);
    addLog('Added Menu Item', 'Restaurant', restaurantId, item.name, `Added dish ৳${item.price}`);
    return newItem;
  };

  const mergeMenuSizes = (restaurantId: string) => {
    const merged = mergeMenuSizesInStore(restaurantId);
    if (merged > 0) {
      addLog('Grouped Menu Sizes', 'Restaurant', restaurantId, `${merged} rows`, `Merged ${merged} size rows into dishes with sizes`);
    }
    return merged;
  };

  const addMenuItemsBulk = (restaurantId: string, items: Omit<MenuItem, 'id' | 'restaurantId' | 'restaurantName'>[]) => {
    if (items.length === 0) return 0;
    const created = addMenuItemsBulkToStore(restaurantId, items);
    const count = created ? created.length : 0;
    if (count > 0) {
      addLog('Imported Menu (CSV)', 'Restaurant', restaurantId, `${count} dishes`, `Imported ${count} dishes from a CSV file`);
    }
    return count;
  };

  const updateMenuItem = (restaurantId: string, itemId: string, updates: Partial<MenuItem>) => {
    updateMenuItemInStore(restaurantId, itemId, updates);
    addLog('Updated Menu Item', 'Restaurant', restaurantId, itemId, 'Dish updated');
  };

  const deleteMenuItem = (restaurantId: string, itemId: string) => {
    deleteMenuItemFromStore(restaurantId, itemId);
    addLog('Deleted Menu Item', 'Restaurant', restaurantId, itemId, 'Dish removed');
  };

  const getRestaurantMenu = (restaurantId: string): MenuItem[] => {
    const list = getStoredRestaurants();
    const r = list.find(item => item.id === restaurantId || item.slug === restaurantId);
    return r?.menu || [];
  };

  const clearAllRestaurants = () => {
    clearAllRestaurantsFromStore();
    setRestaurants([]);
    addLog('Cleared All Restaurants', 'Restaurant', 'ALL', 'Catalog Reset', 'All restaurants wiped for clean launch state');
  };

  const loadSampleRestaurant = () => {
    const sample = loadSampleDemoRestaurant();
    const adminRest = toAdminRestaurant(sample);
    setRestaurants(prev => [adminRest, ...prev.filter(r => r.id !== adminRest.id)]);
    addLog('Loaded Sample Restaurant', 'Restaurant', sample.id, sample.name, 'Sample demo restaurant loaded');
  };

  // Rider Operations
  const approveRiderApplication = (appId: string) => {
    const app = riderApplications.find(a => a.id === appId);
    if (!app) return;

    // "other" (e.g. on foot) is handled like a bicycle: no plate number, no driving licence.
    const approvedVehicle = ((app.vehicleType as string) === 'other' ? 'bicycle' : app.vehicleType) as AdminRider['vehicleType'];
    const isMotor = approvedVehicle === 'motorcycle' || approvedVehicle === 'scooter';

    const newRider: AdminRider = {
      id: `rider-${Date.now().toString().slice(-4)}`,
      name: app.name,
      phone: app.phone,
      email: app.email,
      vehicleType: approvedVehicle,
      vehicleModel: app.vehicleModel,
      vehicleNumber: isMotor ? app.vehicleNumber : '',
      drivingLicenseNumber: isMotor ? app.drivingLicenseNumber : '',
      serviceArea: app.serviceArea,
      rating: 0,
      completedDeliveries: 0,
      status: 'Online',
      verificationStatus: 'Pending',
      walletBalance: 0,
      totalEarned: 0,
      joinedDate: 'Today',
      emergencyContact: { name: app.emergencyName || '', relationship: app.emergencyRelationship || '', phone: app.emergencyPhone || '' },
    };

    setRiders(prev => [newRider, ...prev]);
    setRiderApplications(prev =>
      prev.map(a => (a.id === appId ? { ...a, status: 'Approved' } : a))
    );
    setRiderApplicationStatus(appId, 'Approved').catch(err => {
      console.warn('Could not save the approval:', err);
      addLog('Approval NOT saved', 'Rider', appId, app.name, 'The application status could not be saved to the cloud. Check your internet and approve again.');
    });

    // Provision Rider Portal login account (Firebase Authentication + Firestore profile).
    // SECURITY: a random one-time password per rider (never a shared default); it is shown to the admin once.
    const tempPassword = randomPassword(10);
    provisionRider({
      id: newRider.id,
      riderId: newRider.id,
      name: newRider.name,
      phone: newRider.phone,
      password: tempPassword,
      vehicleType: newRider.vehicleType,
      vehicleNumber: newRider.vehicleNumber || '',
      area: newRider.serviceArea.join(', '),
      status: 'Active',
      // what the rider wrote on the application: their profile is pre-filled with it (no need to type it again)
      email: (app.email || '').trim(),
      vehicleModel: newRider.vehicleModel || '',
      address: app.address || '',
      emergencyName: app.emergencyName || '',
      emergencyRelationship: app.emergencyRelationship || '',
      emergencyPhone: app.emergencyPhone || '',
    }).then(async ({ created }) => {
      // Welcome e-mail with the Rider ID + one-time password (sent by push-worker/mail-worker.js on the VPS).
      // Only when a NEW login was created: for an existing account the password above was not applied.
      let mailNote = 'No e-mail was sent (this application has no e-mail address).';
      const riderEmail = (app.email || '').trim();
      if (created && isValidEmail(riderEmail)) {
        try {
          await queueRiderWelcomeEmail({ to: riderEmail, name: newRider.name, riderId: newRider.id, phone: newRider.phone, password: tempPassword });
          mailNote = `A welcome e-mail with the login details is being sent to ${riderEmail}.`;
          addLog('Welcome e-mail queued', 'Rider', newRider.id, newRider.name, `Welcome e-mail with Rider ID and login queued for ${riderEmail}.`);
        } catch (mailErr) {
          console.warn('Could not queue the welcome e-mail:', mailErr);
          mailNote = 'The welcome e-mail could NOT be queued. Please give the details to the rider yourself.';
        }
      } else if (!created) {
        mailNote = 'This rider already had a login, so the password above was not changed and no e-mail was sent.';
      }
      window.alert(`Rider login created for ${newRider.name}.\n\nRider ID: ${newRider.id}\nLogin: ${newRider.phone}\nPassword: ${tempPassword}\n\n${mailNote}\nThis is a ONE-TIME password: the rider is asked to set their own new password at the first sign-in. It is not shown again.`);
    }).catch(err => {
      console.warn('Could not create the rider login:', err);
      addLog('Rider login NOT created', 'Rider', newRider.id, newRider.name, `${portalErrorMessage(err)} Open Riders -> Set password to create it.`);
    });

    addLog('Approved Rider Application', 'Rider', appId, app.name, `Vehicle documentation and BRTA license verified. Rider approved for dispatch.`);
  };

  const rejectRiderApplication = (appId: string, reason: string) => {
    const app = riderApplications.find(a => a.id === appId);
    if (!app) return;

    setRiderApplications(prev =>
      prev.map(a => (a.id === appId ? { ...a, status: 'Rejected', rejectionReason: reason } : a))
    );
    // A rejected applicant may apply again: free their e-mail / phone / NID.
    releaseApplicantKeys({ email: app.email, phone: app.phone, nid: app.nidNumber }).catch(() => {});
    setRiderApplicationStatus(appId, 'Rejected', reason).catch(err => {
      console.warn('Could not save the rejection:', err);
      addLog('Rejection NOT saved', 'Rider', appId, app.name, 'The application status could not be saved to the cloud. Check your internet and reject again.');
    });

    addLog('Rejected Rider Application', 'Rider', appId, app.name, `Reason: ${reason}`);
  };

  const updateRiderStatus = (riderId: string, status: AdminRider['status'], reason?: string) => {
    setRiders(prev =>
      prev.map(r => (r.id === riderId ? { ...r, status, rejectionReason: reason } : r))
    );
    const r = riders.find(x => x.id === riderId);
    addLog(`Changed Rider Status to ${status}`, 'Rider', riderId, r?.name || riderId, reason || 'Admin fleet status change');
  };

  // Customer Operations
  const updateCustomerStatus = (customerId: string, status: AdminCustomer['status']) => {
    setCustomers(prev =>
      prev.map(c => (c.id === customerId ? { ...c, status } : c))
    );
    if (cloudCustomers.some(u => u.id === customerId)) {
      setCustomerStatus(customerId, status).catch(err => alert('Could not save the account status to the cloud: ' + (err?.message || err)));
    }
    const c = allCustomers.find(x => x.id === customerId);
    addLog(`Changed Customer Status to ${status}`, 'Customer', customerId, c?.name || customerId, `Account status updated to ${status}.`);
  };

  // Settlement Operations
  const processSettlement = (settlementId: string) => {
    setSettlements(prev =>
      prev.map(s =>
        s.id === settlementId
          ? {
              ...s,
              status: 'Completed',
              processedAt: 'Just now',
              referenceNumber: `TXN-${Math.floor(1000000 + Math.random() * 9000000)}`,
            }
          : s
      )
    );
    const s = settlements.find(x => x.id === settlementId);
    addLog('Settlement Disbursed', 'Settlement', settlementId, s?.settlementNumber || settlementId, `Disbursed ৳${s?.netAmount.toLocaleString()} to ${s?.entityName}.`);
  };

  // Review Moderation
  const moderateReview = (reviewId: string, status: AdminReview['status']) => {
    setReviews(prev =>
      prev.map(r => (r.id === reviewId ? { ...r, status } : r))
    );
    addLog(`Moderated Review`, 'Order', reviewId, `Review #${reviewId}`, `Status changed to ${status}.`);
  };

  // Offers: also published to Firestore (offers/{CODE}) so the checkout can use them.
  const toPromoDef = (o: AdminOffer): PromoDef => ({
    code: o.code,
    title: o.title,
    discountType: o.discountType,
    discountAmount: o.discountAmount,
    minOrder: o.minOrder,
    maxDiscount: o.maxDiscount,
    restaurantId: o.restaurantName ? restaurants.find(r => r.name === o.restaurantName)?.id : undefined,
    restaurantName: o.restaurantName,
    startDate: o.startDate,
    endDate: o.endDate,
    status: o.status,
    usageLimit: o.usageLimit,
    listed: true,
  });
  const pushOffer = (o: AdminOffer, warn = false) => {
    publishOffer(toPromoDef(o)).catch(err => {
      console.warn('Could not publish offer:', err);
      if (warn) alert('The promo was saved here but could NOT be published for customers (' + (err?.message || err) + '). Make sure you are logged in as admin and the Firestore rules are published.');
    });
  };

  // Make sure every offer in the admin list is live for customers (covers offers created before this version).
  useEffect(() => {
    if (!isAdminAuthenticated) return;
    offers.forEach(o => pushOffer(o));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminAuthenticated]);

  // How many customers have used each code (live)
  const [promoUsage, setPromoUsage] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!isAdminAuthenticated) return;
    const unsub = subscribePromoUsageCounts(setPromoUsage);
    return () => unsub();
  }, [isAdminAuthenticated]);
  const offersView = useMemo(
    () => offers.map(o => ({ ...o, usageCount: promoUsage[promoKey(o.code)] ?? o.usageCount })),
    [offers, promoUsage]
  );

  const createOffer = (offerData: Omit<AdminOffer, 'id' | 'usageCount'>) => {
    const newOffer: AdminOffer = {
      ...offerData,
      id: `OFFER-${Date.now().toString().slice(-4)}`,
      usageCount: 0,
    };
    newOffer.code = promoKey(newOffer.code) || newOffer.code;
    setOffers(prev => [newOffer, ...prev]);
    pushOffer(newOffer, true);
    addLog('Created Promotion Offer', 'Offer', newOffer.id, newOffer.code, `Campaign '${newOffer.title}' created with code ${newOffer.code}.`);
  };

  // The built-in launch codes already work when typed; adding them here puts them in the admin list AND on the
  // customers' Offers screen (the built-ins only show there while no admin offer exists).
  const addLaunchOffers = (): number => {
    const have = new Set(offers.map(o => promoKey(o.code)));
    const stamp = Date.now().toString().slice(-4);
    const made: AdminOffer[] = Object.values(BUILTIN_PROMOS)
      .filter(p => !have.has(promoKey(p.code)))
      .map((p, i) => ({
        id: `OFFER-${stamp}${i}${Math.random().toString(36).slice(2, 5)}`,
        title: p.title,
        code: p.code,
        discountType: p.discountType,
        discountAmount: p.discountAmount,
        minOrder: p.minOrder,
        maxDiscount: p.maxDiscount,
        startDate: p.startDate,
        endDate: p.endDate,
        usageCount: 0,
        usageLimit: p.usageLimit ?? 0,
        status: 'Active' as const,
      }));
    if (made.length === 0) return 0;
    setOffers(prev => [...made, ...prev]);
    made.forEach(o => pushOffer(o, true));
    addLog('Added Launch Promo Codes', 'Offer', 'launch-codes', 'launch-codes', `Added ${made.map(o => o.code).join(', ')}.`);
    return made.length;
  };

  const updateOfferStatus = (offerId: string, status: AdminOffer['status']) => {
    setOffers(prev =>
      prev.map(o => (o.id === offerId ? { ...o, status } : o))
    );
    const o = offers.find(x => x.id === offerId);
    if (o) pushOffer({ ...o, status }, true);
    addLog(`Updated Offer Status`, 'Offer', offerId, o?.code || offerId, `Changed status to ${status}.`);
  };

  const deleteOffer = (offerId: string) => {
    const o = offers.find(x => x.id === offerId);
    setOffers(prev => prev.filter(x => x.id !== offerId));
    if (o) unpublishOffer(o.code).catch(err => console.warn('Could not unpublish offer:', err));
    addLog('Deleted Promo Offer', 'Offer', offerId, o?.code || offerId, `Offer removed from platform.`);
  };

  // Categories
  const addCategory = (cat: Omit<AdminCategory, 'id'>) => {
    const newCat: AdminCategory = {
      ...cat,
      id: `CAT-${Date.now().toString().slice(-4)}`,
    };
    setCategories(prev => [...prev, newCat]);
    addLog('Created Food Category', 'Category', newCat.id, newCat.name, `Category added with Bangla name: ${newCat.banglaName}`);
  };

  const updateCategory = (categoryId: string, updates: Partial<AdminCategory>) => {
    setCategories(prev =>
      prev.map(c => (c.id === categoryId ? { ...c, ...updates } : c))
    );
    addLog('Updated Food Category', 'Category', categoryId, updates.name || categoryId, `Updated attributes.`);
  };

  const deleteCategory = (categoryId: string) => {
    const c = categories.find(x => x.id === categoryId);
    setCategories(prev => prev.filter(x => x.id !== categoryId));
    addLog('Deleted Category', 'Category', categoryId, c?.name || categoryId, `Category deleted.`);
  };

  // Service Areas: the switch is saved to Firestore so it reaches every customer (not just this browser).
  const updateServiceArea = (areaId: string, status: AdminServiceArea['status'], deliveryAvailable: boolean) => {
    const a = initialServiceAreas.find(x => x.id === areaId);
    if (!a) return;
    const open = status === 'Operational' && deliveryAvailable;
    saveCityOpen(a.name, open).catch(err => {
      console.warn('Could not save city switch:', err);
      alert('Could NOT save the city switch to the cloud, so customers still see the old setting. Check the internet connection and that you are signed in as admin, then try again.');
    });
    addLog('Updated Service Area', 'Settings', areaId, a.name, `Ordering: ${open ? 'ON' : 'PAUSED'} for customers`);
  };

  // Notifications
  const sendPlatformNotification = (notif: Omit<AdminPlatformNotification, 'id' | 'sentAt' | 'status'>) => {
    const isScheduled = notif.scheduledFor !== 'Immediate';
    const newNotif: AdminPlatformNotification = {
      ...notif,
      id: `NOTIF-${Date.now().toString().slice(-4)}`,
      sentAt: isScheduled ? undefined : 'Just now',
      status: isScheduled ? 'Scheduled' : 'Sent',
    };
    setNotifications(prev => [newNotif, ...prev]);

    // Real push notification on the phones (queued in Firestore, sent by push-worker)
    const t = notif.recipientType;
    const app = t.includes('Customer') ? 'customer' : t.includes('Restaurant') ? 'restaurant' : 'rider';
    const isOne = t.startsWith('Specific');
    if (isOne && !notif.recipientId) {
      window.alert('Please choose who should receive this notification.');
    } else {
      const sendAt = isScheduled ? new Date(notif.scheduledFor).getTime() || Date.now() : Date.now();
      queuePush({
        title: notif.title,
        message: notif.message,
        type: notif.type,
        app,
        audience: isOne ? 'one' : 'all',
        targetId: isOne ? notif.recipientId : undefined,
        targetName: notif.recipientName,
        link: notif.link,
        sendAt,
        createdBy: currentAdmin.name,
      }).catch(err => {
        console.warn('Could not queue push notification:', err);
        window.alert('The push notification could not be queued. Make sure you are signed in as admin and the new firestore.rules are published.');
      });
    }
    addLog('Sent Broadcast Notification', 'Settings', newNotif.id, newNotif.title, `Target: ${newNotif.recipientType} (${newNotif.type})`);
  };

  // Settings
  const updateSettings = (newSettings: AdminPlatformSettings) => {
    setSettings(newSettings);
    // Publish footer / contact details so the public website updates for every visitor
    saveSiteContact({
      platformName: newSettings.general.platformName,
      supportPhone: newSettings.general.supportPhone,
      supportEmail: newSettings.general.supportEmail,
      supportAddress: newSettings.general.supportAddress,
      emergencyHotline: newSettings.general.emergencyHotline,
      maintenanceMode: !!newSettings.general.maintenanceMode,
    }).catch(err => {
      console.warn('Could not publish site contact details:', err);
      window.alert('Saved on this device, but publishing to the website failed. Make sure you are signed in as admin and the Firestore rules are published.');
    });
    addLog('Updated Platform Settings', 'Settings', 'PLATFORM-CONFIG', 'Platform Configuration', `General parameters, commission, and delivery rules updated.`);
  };

  // Simulation Methods for Demo Mode
  const simulateNewOrder = () => {
    // Demo order injection is disabled: the admin panel only shows real orders from Firebase.
    if (customers.length === 0 || restaurants.length === 0) return;
    const orderNum = `FD-${Math.floor(1030 + Math.random() * 500)}`;
    const randomRest = restaurants[Math.floor(Math.random() * Math.min(restaurants.length, 5))];
    const randomCust = customers[Math.floor(Math.random() * Math.min(customers.length, 5))];

    const newOrd: AdminOrder = {
      id: `ord-${Date.now()}`,
      orderNumber: orderNum,
      customer: {
        id: randomCust.id,
        name: randomCust.name,
        phone: randomCust.phone,
        email: randomCust.email,
        address: randomCust.address,
        area: randomCust.area,
      },
      restaurant: {
        id: randomRest.id,
        name: randomRest.name,
        phone: randomRest.phone,
        address: randomRest.address,
        area: randomRest.area,
      },
      items: [
        { id: 'it-sim-1', name: 'Special Mixed Chef Platter', quantity: 2, price: 320, total: 640 },
        { id: 'it-sim-2', name: 'Fresh Mint Lemonade', quantity: 2, price: 80, total: 160 },
      ],
      subtotal: 800,
      deliveryFee: 30,
      discount: 50,
      total: 780,
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      status: 'PENDING',
      createdAt: 'Just now',
      estimatedDeliveryTime: '35 mins from now',
      deliveryAddress: `${randomCust.address}, ${randomCust.area}`,
      timeline: {
        placed: 'Just now',
      },
    };

    setOrders(prev => [newOrd, ...prev]);
    addLog('Simulated New Customer Order', 'Order', newOrd.id, newOrd.orderNumber, `Customer ${randomCust.name} ordered from ${randomRest.name} for ৳780.`);
  };

  const simulateAdvanceWorkflow = (orderId: string) => {
    const ord = orders.find(o => o.id === orderId);
    if (!ord) return;

    const sequence: OrderLifecycleStatus[] = [
      'PENDING',
      'CONFIRMED',
      'PREPARING',
      'READY_FOR_PICKUP',
      'ASSIGNED',
      'PICKED_UP',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
    ];

    const currentIndex = sequence.indexOf(ord.status);
    if (currentIndex >= 0 && currentIndex < sequence.length - 1) {
      const nextStatus = sequence[currentIndex + 1];
      updateOrderStatus(orderId, nextStatus);

      // Auto-assign first online rider if stepping to ASSIGNED
      if (nextStatus === 'ASSIGNED' && !ord.rider) {
        const availableRider = riders.find(r => r.status === 'Online') || riders[0];
        if (availableRider) {
          assignRiderToOrder(orderId, availableRider.id);
        }
      }
    }
  };

  const simulateResetDemo = () => {
    localStorage.removeItem('foodio_admin_orders');
    localStorage.removeItem('foodio_admin_restaurants');
    localStorage.removeItem('foodio_admin_rest_apps');
    localStorage.removeItem('foodio_admin_riders');
    localStorage.removeItem('foodio_admin_rider_apps');
    localStorage.removeItem('foodio_admin_customers');
    localStorage.removeItem('foodio_admin_deliveries');
    localStorage.removeItem('foodio_admin_settlements');
    localStorage.removeItem('foodio_admin_reviews');
    localStorage.removeItem('foodio_admin_offers');
    localStorage.removeItem('foodio_admin_categories');
    localStorage.removeItem('foodio_admin_notifications');
    localStorage.removeItem('foodio_admin_activity_logs');
    localStorage.removeItem('foodio_admin_settings');

    setOrders(initialOrders);
    setRestaurants(initialRestaurants);
    setRestaurantApplications(initialRestaurantApplications);
    setRiders(initialRiders);
    setRiderApplications(initialRiderApplications);
    setCustomers(initialCustomers);
    setDeliveries(initialDeliveries);
    setSettlements(initialSettlements);
    setReviews(initialReviews);
    setOffers(initialOffers);
    setCategories(initialCategories);
    setNotifications(initialPlatformNotifications);
    setActivityLogs(initialActivityLogs);
    setSettings(initialPlatformSettings);
    addLog('Reset Demo State', 'Settings', 'SYS-RESET', 'Platform Sandbox', 'Demo datasets restored to default baseline.');
  };

  // Finders
  const getOrderById = (id: string) => orders.find(o => o.id === id || o.orderNumber === id);
  const getRestaurantById = (id: string) => restaurants.find(r => r.id === id);
  const getRiderById = (id: string) => allRiders.find(r => r.id === id);

  const getRiderKyc = (riderId: string) => kycList.find(k => (k.riderId || '').toLowerCase() === riderId.toLowerCase());

  // Admin checked the uploaded NID / driving licence: mark them Verified or Rejected (shows live on the rider's profile).
  const verifyRiderDocuments = async (riderId: string, status: 'verified' | 'rejected', reason?: string) => {
    const k = getRiderKyc(riderId);
    if (!k) throw new Error('This rider has not uploaded documents yet.');
    await setRiderKycStatus(k.uid, status, reason);
    addLog(
      status === 'verified' ? 'Verified Rider Documents' : 'Rejected Rider Documents',
      'Rider',
      riderId,
      k.name || riderId,
      status === 'verified' ? 'NID and driving licence checked and verified.' : `Reason: ${reason || 'Documents were not clear or did not match.'}`
    );
  };

  // A rider the admin just enrolled must show up in the Riders list straight away
  const addRider = (rider: AdminRider) => {
    const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
    setRiders(prev =>
      prev.some(r => same(r.id, rider.id))
        ? prev.map(r => (same(r.id, rider.id) ? { ...r, ...rider } : r))
        : [rider, ...prev]
    );
    addLog('Enrolled Rider', 'Rider', rider.id, rider.name, 'Rider portal login created by admin');
  };

  // Rider ratings = average of the customers' reviews (live). 0 until a rider gets a first review.
  useEffect(() => {
    const unsub = subscribeAllRiderReviews(reviews => {
      const byRider = new Map<string, number[]>();
      reviews.forEach(r => {
        const k = (r.riderId || '').toLowerCase();
        if (!k) return;
        byRider.set(k, [...(byRider.get(k) || []), r.rating]);
      });
      setRiders(prev =>
        prev.map(r => {
          const s = summarizeReviews((byRider.get(r.id.toLowerCase()) || []).map(rating => ({ rating })));
          return r.rating === s.rating && r.ratingCount === s.count ? r : { ...r, rating: s.rating, ratingCount: s.count };
        })
      );
    });
    return () => unsub();
  }, []);

  // Rider logins live in the cloud (Firebase). Bring in any that are missing from this browser's Riders list.
  const refreshRidersFromCloud = async (): Promise<number> => {
    const accounts = await listRiderAccounts();
    const known = new Set(riders.map(r => r.id.toLowerCase()));
    const missing = accounts.filter(a => !known.has((a.riderId || a.id).toLowerCase()));
    if (missing.length === 0) return 0;
    setRiders(prev => {
      const have = new Set(prev.map(r => r.id.toLowerCase()));
      const fresh: AdminRider[] = missing
        .filter(a => !have.has((a.riderId || a.id).toLowerCase()))
        .map(a => ({
          id: a.riderId || a.id,
          name: a.name,
          phone: a.phone,
          email: a.email || '',
          vehicleType: a.vehicleType,
          vehicleModel: a.vehicleModel || '',
          vehicleNumber: a.vehicleNumber,
          drivingLicenseNumber: '',
          serviceArea: (a.area || '').split(',').map(x => x.trim()).filter(Boolean),
          rating: 0,
          completedDeliveries: 0,
          status: a.status === 'Suspended' ? ('Suspended' as const) : ('Offline' as const),
          verificationStatus: 'Pending' as const,
          walletBalance: 0,
          totalEarned: 0,
          joinedDate: a.createdAt || 'Today',
          emergencyContact: { name: a.emergencyName || '', relationship: a.emergencyRelationship || '', phone: a.emergencyPhone || '' },
        }));
      return [...fresh, ...prev];
    });
    return missing.length;
  };
  // Live riders from Firebase: who exists, who is online right now, who is on a delivery.
  const [riderAccounts, setRiderAccounts] = useState<RiderAccountLive[] | null>(null);
  const [presenceTick, setPresenceTick] = useState(0);
  useEffect(() => {
    // Listing riders needs the admin sign-in (see the customers listener above): start it only once signed in.
    if (!isAdminAuthenticated) {
      setRiderAccounts(null);
      return;
    }
    const unsub = subscribeRiderAccounts(setRiderAccounts);
    const t = setInterval(() => setPresenceTick(n => n + 1), 30 * 1000); // re-check "last seen" freshness
    return () => {
      unsub();
      clearInterval(t);
    };
  }, [isAdminAuthenticated]);

  useEffect(() => {
    if (!riderAccounts) return;
    const FRESH_MS = 3 * 60 * 1000; // heartbeat is every 60s; 3 min without one = offline
    const now = Date.now();
    const busy = new Set<string>();
    const delivered = new Map<string, number>();
    orders.forEach(o => {
      const rid = (o.rider?.id || '').toLowerCase();
      if (!rid) return;
      if (o.status === 'ASSIGNED' || o.status === 'PICKED_UP' || o.status === 'OUT_FOR_DELIVERY') busy.add(rid);
      if (o.status === 'DELIVERED') delivered.set(rid, (delivered.get(rid) || 0) + 1);
    });

    setRiders(prev => {
      const byId = new Map(riderAccounts.map(a => [(a.riderId || a.id).toLowerCase(), a]));
      let changed = false;

      const next = prev.map(r => {
        const key = r.id.toLowerCase();
        const acc = byId.get(key);
        if (!acc) return r;
        if (r.status === 'Pending Verification') return r;
        const live = acc.online === true && typeof acc.lastSeen === 'number' && now - acc.lastSeen < FRESH_MS;
        const status: AdminRider['status'] =
          acc.status === 'Suspended' ? 'Suspended' : busy.has(key) ? 'On Delivery' : live ? 'Online' : 'Offline';
        const completed = delivered.get(key) || 0;
        if (status === r.status && completed === r.completedDeliveries) return r;
        changed = true;
        return { ...r, status, completedDeliveries: completed };
      });

      // Accounts that exist in Firebase but not in this browser's list yet
      const have = new Set(next.map(r => r.id.toLowerCase()));
      const fresh: AdminRider[] = riderAccounts
        .filter(a => !have.has((a.riderId || a.id).toLowerCase()))
        .map(a => {
          const key = (a.riderId || a.id).toLowerCase();
          const live = a.online === true && typeof a.lastSeen === 'number' && now - a.lastSeen < FRESH_MS;
          return {
            id: a.riderId || a.id,
            name: a.name,
            phone: a.phone,
            email: a.email || '',
            vehicleType: a.vehicleType,
            vehicleModel: a.vehicleModel || '',
            vehicleNumber: a.vehicleNumber,
            drivingLicenseNumber: '',
            serviceArea: (a.area || '').split(',').map(x => x.trim()).filter(Boolean),
            rating: 0,
            completedDeliveries: delivered.get(key) || 0,
            status: a.status === 'Suspended' ? ('Suspended' as const) : busy.has(key) ? ('On Delivery' as const) : live ? ('Online' as const) : ('Offline' as const),
            verificationStatus: 'Pending' as const,
            walletBalance: 0,
            totalEarned: 0,
            joinedDate: a.createdAt || 'Today',
            emergencyContact: { name: a.emergencyName || '', relationship: a.emergencyRelationship || '', phone: a.emergencyPhone || '' },
          };
        });

      return changed || fresh.length > 0 ? [...fresh, ...next] : prev;
    });
  }, [riderAccounts, orders, presenceTick]);

  // Rider identity documents uploaded from the rider portal (admin only).
  const [kycList, setKycList] = useState<RiderKyc[]>([]);
  // Listing the documents needs the admin sign-in: a listener started before sign-in is refused by the rules
  // and stays dead, so start it only once the admin is signed in (same as customers / applications above).
  useEffect(() => {
    if (!isAdminAuthenticated) {
      setKycList([]);
      return;
    }
    const unsub = subscribeAllKyc(setKycList);
    return () => unsub();
  }, [isAdminAuthenticated]);

  // Riders as the admin sees them: live verification status + the rider's own photo from the cloud.
  // A rider is "Verified" only after the admin verified the uploaded documents.
  const allRiders = useMemo<AdminRider[]>(() => {
    const kycBy = new Map<string, RiderKyc>(kycList.map(k => [(k.riderId || '').toLowerCase(), k] as [string, RiderKyc]));
    const accBy = new Map<string, RiderAccountLive>((riderAccounts || []).map(a => [(a.riderId || a.id).toLowerCase(), a] as [string, RiderAccountLive]));
    return riders.map(r => {
      const key = r.id.toLowerCase();
      const acc = accBy.get(key);
      if (!acc) return r; // not a cloud login (older browser-only record)
      const k = kycBy.get(key);
      const str = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() ? v : fallback);
      const motor = r.vehicleType === 'motorcycle' || r.vehicleType === 'scooter';
      return {
        ...r,
        // the rider's own profile edits (saved in the cloud) are what the admin sees
        name: str(acc.name, r.name),
        email: str(acc.email, r.email),
        vehicleModel: str(acc.vehicleModel, r.vehicleModel),
        vehicleNumber: motor ? str(acc.vehicleNumber, r.vehicleNumber) : r.vehicleNumber,
        emergencyContact: {
          name: str(acc.emergencyName, r.emergencyContact?.name || ''),
          relationship: str(acc.emergencyRelationship, r.emergencyContact?.relationship || ''),
          phone: str(acc.emergencyPhone, r.emergencyContact?.phone || ''),
        },
        avatar: acc.avatar || '',
        verificationStatus: k ? (k.status === 'verified' ? 'Verified' : k.status === 'rejected' ? 'Rejected' : 'Pending') : 'Pending',
        drivingLicenseNumber: k?.drivingLicenseNumber || r.drivingLicenseNumber,
      } as AdminRider;
    });
  }, [riders, riderAccounts, kycList]);

  // Service areas as shown in the admin panel: switch from Firestore + live counts per city.
  const serviceAreas = useMemo<AdminServiceArea[]>(() => {
    const done = new Set(['DELIVERED', 'CANCELLED']);
    return initialServiceAreas.map(z => {
      const open = cityStates[z.name]?.open ?? true;
      return {
        ...z,
        restaurantsCount: restaurants.filter(r => districtOf(r.area) === z.name).length,
        ridersCount: allRiders.filter(r => r.serviceArea.some(a => districtOf(a) === z.name)).length,
        activeOrders: orders.filter(o => !done.has(o.status) && (o.cityId || districtOf(o.customer.area)) === z.name).length,
        deliveryAvailable: open,
        status: open ? ('Operational' as const) : ('Suspended' as const),
      };
    });
  }, [cityStates, restaurants, allRiders, orders]);

  // Cloud customers + order totals (matched by phone number). Older browser-only records are kept below them.
  const allCustomers = useMemo<AdminCustomer[]>(() => {
    const fmt = (ms?: number) =>
      ms ? new Date(ms).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Unknown';
    const stats = new Map<string, { count: number; spend: number }>();
    orders.forEach(o => {
      const k = normalizePhone(o.customer?.phone || '');
      if (!k || o.status === 'CANCELLED') return;
      const s = stats.get(k) || { count: 0, spend: 0 };
      s.count += 1;
      if (o.status === 'DELIVERED') s.spend += o.total || 0;
      stats.set(k, s);
    });
    const fromCloud: AdminCustomer[] = cloudCustomers
      .map(u => {
        const s = stats.get(normalizePhone(u.phone || '')) || { count: 0, spend: 0 };
        return {
          id: u.id,
          name: u.name || 'Customer',
          phone: u.phone || '',
          email: u.email || '',
          area: u.area || '-',
          address: u.address || 'No saved address yet',
          totalOrders: s.count,
          totalSpend: s.spend,
          joinedDate: fmt(u.createdAt),
          status: u.status || 'Active',
          rating: 0,
          favoriteRestaurantsCount: 0,
          savedAddressesCount: u.savedAddressesCount ?? u.addresses?.length ?? 0,
          signupMethod: u.signupMethod,
          lastLoginAt: u.lastLoginAt,
          savedAddresses: u.addresses,
          _createdAt: u.createdAt || 0,
        } as AdminCustomer & { _createdAt: number };
      })
      .sort((a: any, b: any) => b._createdAt - a._createdAt);
    const cloudIds = new Set(fromCloud.map(c => c.id));
    void cloudIds;
    return fromCloud; // real customers only
  }, [cloudCustomers, orders]);

  const getCustomerById = (id: string) => allCustomers.find(c => c.id === id);
  const getDeliveryById = (id: string) => deliveries.find(d => d.id === id || d.deliveryNumber === id);

  return (
    <AdminContext.Provider
      value={{
        isAdminAuthenticated,
        currentAdmin,
        login,
        verifyOtp,
        logout,
        adminAuthReady,
        isSuperAdmin,
        canSeeFinance: isSuperAdmin || staffCanSeeFinance(staffProfile?.role),
        switchRole,

        orders,
        restaurants,
        restaurantApplications,
        riders: allRiders,
        riderApplications,
        stuckOrders,
        customers: allCustomers,
        deliveries,
        settlements,
        reviews,
        offers: offersView,
        categories,
        serviceAreas,
        notifications,
        activityLogs,
        settings,

        updateOrderStatus,
        assignRiderToOrder,
        approveRestaurantApplication,
        rejectRestaurantApplication,
        updateRestaurantStatus,
        addRestaurant,
        updateRestaurant,
        deleteRestaurant,
        addMenuItemToRestaurant,
        addMenuItemsBulk,
        mergeMenuSizes,
        updateMenuItem,
        deleteMenuItem,
        getRestaurantMenu,
        clearAllRestaurants,
        loadSampleRestaurant,
        approveRiderApplication,
        rejectRiderApplication,
        updateRiderStatus,
        updateCustomerStatus,
        processSettlement,
        moderateReview,
        createOffer,
        addLaunchOffers,
        updateOfferStatus,
        deleteOffer,
        addCategory,
        updateCategory,
        deleteCategory,
        updateServiceArea,
        sendPlatformNotification,
        updateSettings,

        simulateNewOrder,
        simulateAdvanceWorkflow,
        simulateResetDemo,

        getOrderById,
        getRestaurantById,
        getRiderById,
        getRiderKyc,
        verifyRiderDocuments,
        addRider,
        refreshRidersFromCloud,
        getCustomerById,
        getDeliveryById,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
};

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};
