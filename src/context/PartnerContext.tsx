import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react';
import { doc, onSnapshot, setDoc, arrayUnion } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../services/firebase';
import { subscribeOwnPayouts, payoutNotificationText, PayoutRequest } from '../services/payouts';
import { subscribeRestaurantReviews, replyToRestaurantReview } from '../services/restaurantReviews';
import {
  subscribeRestaurantOrders,
  pushRestaurantStatus,
  docToRestaurantOrder,
} from '../services/orderSync';
import {
  PartnerRestaurant,
  PartnerMenuItem,
  RestaurantOrder,
  PartnerReview,
  PartnerNotification,
  WeeklyOpeningHours,
  PartnerDeliverySettings,
  PartnerRestaurantStatus,
  RestaurantOrderStatus,
  MultiStepPartnerApplication,
} from '../types';
import {
  initialPartnerRestaurant,
  initialPartnerMenuItems,
  initialPartnerCategories,
  initialPartnerOrders,
} from '../data/partnerData';
import {
  portalSignIn,
  portalSignOut,
  subscribePortalSession,
  setFirstPortalPassword,
  portalErrorMessage,
  MerchantProfile,
} from '../services/portalAuth';
import { submitRestaurantApplication } from '../services/restaurantApplications';
import { useRepeatingAlert } from '../services/alertSound';
import { getStoredRestaurants, updateRestaurant as updateStoreRestaurant } from '../services/restaurantStorage';
import { summarizeHours } from '../services/openingHours';
import { toPartnerItem, toPublicItem } from '../services/partnerMenu';

/** "30 min" / "1 hour" / "2 hours" -> milliseconds */
function pauseDurationMs(duration?: string): number {
  const n = parseFloat(duration || '30');
  const minutes = /h/i.test(duration || '') ? n * 60 : n;
  return (Number.isFinite(minutes) && minutes > 0 ? minutes : 30) * 60000;
}

export interface NotificationPrefs {
  /** show new-order / cancellation notifications in the portal bell */
  orderNotif: boolean;
}
const DEFAULT_PREFS: NotificationPrefs = { orderNotif: true };

const timeAgo = (ms: number): string => {
  const m = Math.floor((Date.now() - ms) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h > 1 ? 's' : ''} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d > 1 ? 's' : ''} ago`;
};

interface PartnerContextType {
  // Auth & Session
  isPartnerLoggedIn: boolean;
  partnerLogin: (identifier: string, password?: string) => Promise<boolean>;
  partnerLogout: () => void;
  mustChangePassword: boolean;
  setFirstPassword: (newPassword: string, oneTimePassword?: string) => Promise<void>;
  partnerRegister: (data: {
    restaurantName: string;
    ownerName: string;
    email: string;
    phone: string;
  }) => Promise<boolean>;

  // Restaurant Profile & Operations
  restaurant: PartnerRestaurant;
  updateRestaurant: (data: Partial<PartnerRestaurant>) => void;
  updateRestaurantStatus: (
    status: PartnerRestaurantStatus,
    duration?: string
  ) => void;
  updateWeeklyHours: (hours: WeeklyOpeningHours[]) => void;
  updateDeliverySettings: (settings: PartnerDeliverySettings) => void;

  // Order Management
  orders: RestaurantOrder[];
  getOrderById: (orderId: string) => RestaurantOrder | undefined;
  updateOrderStatus: (orderId: string, nextStatus: RestaurantOrderStatus) => boolean;
  rejectOrder: (orderId: string, reason: string) => boolean;
  newOrderAlert: RestaurantOrder | null;
  dismissNewOrderAlert: () => void;

  // Menu Management
  menuItems: PartnerMenuItem[];
  addMenuItem: (item: Omit<PartnerMenuItem, 'id' | 'restaurantId'>) => void;
  updateMenuItem: (id: string, item: Partial<PartnerMenuItem>) => void;
  deleteMenuItem: (id: string) => void;
  toggleItemAvailability: (id: string) => void;

  // Categories
  categories: string[];
  addCategory: (name: string) => boolean;
  renameCategory: (oldName: string, newName: string) => boolean;
  deleteCategory: (name: string) => boolean;
  reorderCategories: (fromIndex: number, toIndex: number) => void;

  // Reviews
  reviews: PartnerReview[];
  replyToReview: (reviewId: string, replyText: string) => Promise<void>;

  // Notifications
  notifications: PartnerNotification[];
  unreadNotificationCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  /** Saved in Firestore (partnerState/{restaurantId}), so every phone / browser of this restaurant shares it. */
  notificationPrefs: NotificationPrefs;
  updateNotificationPrefs: (patch: Partial<NotificationPrefs>) => Promise<void>;

  // Onboarding / Application
  applicationDraft: MultiStepPartnerApplication;
  updateApplicationDraft: (data: Partial<MultiStepPartnerApplication>) => void;
  resetApplicationDraft: () => void;
  submittedApplicationId: string | null;
  submitApplication: () => Promise<string>;
}

const initialApplicationDraft: MultiStepPartnerApplication = {
  restaurantName: '',
  ownerName: '',
  phone: '+880 17',
  email: '',
  category: 'Restaurant',
  address: '',
  area: 'Dhaka',
  city: 'Bangladesh',
  businessType: 'Sole Proprietorship',
  tradeLicenseNumber: '',
  businessDescription: '',
  employeeCount: '5-10',
  yearsInOperation: '2-5 years',
  description: '',
  cuisines: ['Burgers', 'Fast Food'],
  openingHoursSummary: '11:00 AM — 11:00 PM (Daily)',
  averagePrepTime: '20 mins',
  tradeLicenseUploaded: false,
  businessDocUploaded: false,
  supportingDocUploaded: false,
  nidNumber: '',
  logoImage: '',
  menuImage: '',
  tradeLicenseImage: '',
  nidFrontImage: '',
  nidBackImage: '',
  payoutMethod: 'bkash',
  payoutHolder: '',
  payoutAccount: '',
  payoutBankName: '',
  payoutBranch: '',
};

// Photos are far too big for localStorage: the saved draft keeps the text only.
const DRAFT_IMAGE_KEYS = ['logoImage', 'menuImage', 'tradeLicenseImage', 'nidFrontImage', 'nidBackImage'] as const;

const PartnerContext = createContext<PartnerContextType | undefined>(undefined);

export const PartnerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // Auth state - defaults to FALSE so restaurant owners must log in with their credentials
  const [isPartnerLoggedIn, setIsPartnerLoggedIn] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('foodio_partner_auth');
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  // One-time password still in use? (kept on the device so a reload cannot skip the "set new password" step)
  const [mustChangePassword, setMustChangePassword] = useState<boolean>(() => {
    try {
      return localStorage.getItem('foodio_partner_must_change') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      if (mustChangePassword) localStorage.setItem('foodio_partner_must_change', '1');
      else localStorage.removeItem('foodio_partner_must_change');
    } catch {}
  }, [mustChangePassword]);
  // The password typed at sign-in, kept only in memory (never saved) so the new one can be compared with it.
  const signInPasswordRef = useRef<string>('');

  // Restaurant profile
  const [restaurant, setRestaurant] = useState<PartnerRestaurant>(() => {
    try {
      const saved = localStorage.getItem('foodio_partner_restaurant');
      if (saved) return JSON.parse(saved);

      // Default to first registered restaurant if exists
      const stored = getStoredRestaurants();
      if (stored.length > 0) {
        const r = stored[0];
        return {
          id: r.id,
          name: r.name,
          ownerName: 'Merchant Partner',
          logo: r.logo || r.image,
          coverImage: r.image,
          description: r.about || `Welcome to ${r.name}`,
          cuisine: r.cuisine,
          category: 'Restaurant',
          address: r.address,
          area: r.area,
          city: 'Bangladesh',
          phone: r.phone,
          email: `${r.slug}@foodio.partner`,
          rating: r.rating,
          reviewCount: r.reviewCount,
          status: (r.manualOpen ?? r.isOpen) ? 'open' : 'closed',
          openingHours: r.weeklyHours && r.weeklyHours.length > 0 ? r.weeklyHours : initialPartnerRestaurant.openingHours,
          deliverySettings: initialPartnerRestaurant.deliverySettings,
          tradeLicenseNumber: '',
          yearsInOperation: 1,
          employeeCount: 6,
        };
      }
      return initialPartnerRestaurant;
    } catch {
      return initialPartnerRestaurant;
    }
  });

  // Menu, categories and orders are NOT kept in this browser: the menu and categories are part of the restaurant record in Firestore
  // (the same record the customers read), and the orders come live from Firestore. So every phone / tablet of the restaurant sees the same.
  const [menuItems, setMenuItems] = useState<PartnerMenuItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);

  // Reviews: customers' real reviews of this restaurant (Firestore `restaurantReviews`), replies are saved there too.
  const [reviews, setReviews] = useState<PartnerReview[]>([]);
  useEffect(() => {
    if (!isPartnerLoggedIn || !restaurant.id) {
      setReviews([]);
      return;
    }
    return subscribeRestaurantReviews(restaurant.id, rows =>
      setReviews(
        rows.map(r => ({
          id: r.orderId,
          restaurantId: r.restaurantId,
          customerName: r.customerName || 'Customer',
          rating: r.rating,
          comment: r.comment || '',
          foodItem: r.foodItem || '',
          createdAt: new Date(r.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
          reply: r.reply,
        }))
      )
    );
  }, [isPartnerLoggedIn, restaurant.id]);

  // Notification read marks + preferences: one Firestore doc per restaurant (partnerState/{restaurantId}).
  const [partnerState, setPartnerState] = useState<{ readIds: string[]; allReadAt: number; prefs: NotificationPrefs }>({
    readIds: [],
    allReadAt: 0,
    prefs: DEFAULT_PREFS,
  });
  const [payoutRows, setPayoutRows] = useState<PayoutRequest[]>([]);
  useEffect(() => {
    if (!isPartnerLoggedIn || !restaurant.id) return;
    return onSnapshot(
      doc(db, 'partnerState', restaurant.id),
      snap => {
        const d: any = snap.exists() ? snap.data() : {};
        setPartnerState({
          readIds: Array.isArray(d.readIds) ? d.readIds : [],
          allReadAt: Number(d.allReadAt) || 0,
          prefs: { ...DEFAULT_PREFS, ...(d.prefs || {}) },
        });
      },
      err => console.warn('Partner state listener failed:', err)
    );
  }, [isPartnerLoggedIn, restaurant.id]);

  // Incoming new order alert
  const [newOrderAlert, setNewOrderAlert] = useState<RestaurantOrder | null>(null);

  // Application onboarding draft
  const [applicationDraft, setApplicationDraft] = useState<MultiStepPartnerApplication>(() => {
    try {
      const saved = localStorage.getItem('foodio_partner_app_draft');
      return saved ? { ...initialApplicationDraft, ...JSON.parse(saved) } : initialApplicationDraft;
    } catch {
      return initialApplicationDraft;
    }
  });

  const [submittedApplicationId, setSubmittedApplicationId] = useState<string | null>(() => {
    try {
      return localStorage.getItem('foodio_partner_submitted_id') || null;
    } catch {
      return null;
    }
  });

  // Listen to new genuine customer orders placed
  useEffect(() => {
    const handleNewOrderPlaced = (e: any) => {
      const newOrder = e.detail;
      if (!newOrder) return;

      // Check if order belongs to this restaurant
      if (restaurant.id && newOrder.restaurantId && newOrder.restaurantId !== restaurant.id) {
        return;
      }

      const incomingOrder: RestaurantOrder = {
        id: newOrder.id,
        restaurantId: newOrder.restaurantId,
        customer: {
          name: newOrder.deliveryAddress?.customerName || 'Customer',
          phone: '', // restaurants never see the customer's number
          area: newOrder.deliveryAddress?.area || 'Dhaka',
          address: newOrder.deliveryAddress?.address || '',
          instructions: newOrder.deliveryAddress?.instructions,
        },
        items: newOrder.items?.map((it: any) => ({
          id: it.item?.id || it.id,
          name: it.item?.name || it.name,
          quantity: it.quantity,
          price: it.item?.price || it.price,
          image: it.item?.image || it.image,
        })) || [],
        subtotal: newOrder.subtotal,
        discount: newOrder.discount || 0,
        deliveryFee: newOrder.deliveryFee || 0,
        total: newOrder.total,
        paymentMethod: newOrder.paymentMethod === 'cod' ? 'cod' : 'online',
        status: 'new',
        createdAt: 'Just now',
        estimatedDeliveryTime: '25-35 min',
      };

      setOrders(prev => [incomingOrder, ...prev.filter(o => o.id !== incomingOrder.id)]);
      setNewOrderAlert(incomingOrder);

    };

    window.addEventListener('foodio_new_order_placed', handleNewOrderPlaced);
    return () => window.removeEventListener('foodio_new_order_placed', handleNewOrderPlaced);
  }, [restaurant.id]);

  // Realtime (Firestore): every order for this restaurant, across devices / the restaurant APK
  const ordersRef = useRef<RestaurantOrder[]>([]);
  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  useEffect(() => {
    if (!restaurant.id) return;
    const unsub = subscribeRestaurantOrders(restaurant.id, docs => {
      const mapped = docs.map(docToRestaurantOrder);
      const known = new Set(ordersRef.current.map(o => o.id));
      const brandNew = mapped.filter(m => m.status === 'new' && !known.has(m.id));

      setOrders(prevAll => {
        const prev = prevAll.filter(o => !o.restaurantId || o.restaurantId === restaurant.id);
        const remoteById = new Map(mapped.map(m => [m.id, m]));
        const updated = prev.map(o => (remoteById.has(o.id) ? { ...o, ...remoteById.get(o.id)! } : o));
        const prevIds = new Set(prev.map(o => o.id));
        const additions = mapped.filter(m => !prevIds.has(m.id));
        return [...additions, ...updated];
      });

      if (brandNew.length > 0) {
        const latest = brandNew[0];
        setNewOrderAlert(latest);
      }
    });
    return () => unsub();
  }, [restaurant.id]);

  // Payout requests of this restaurant (the admin's paid / rejected decisions show up as notifications below).
  useEffect(() => {
    if (!isPartnerLoggedIn) {
      setPayoutRows([]);
      return;
    }
    let unsubPayouts: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, u => {
      unsubPayouts?.();
      unsubPayouts = null;
      if (!u) return;
      unsubPayouts = subscribeOwnPayouts(u.uid, setPayoutRows);
    });
    return () => {
      unsubAuth();
      unsubPayouts?.();
    };
  }, [isPartnerLoggedIn]);

  // Notifications are worked out from real data (new orders of the last 7 days, payout decisions of the last 30 days);
  // only the "read" marks live in Firestore, so they are the same on every device.
  const notifications = useMemo<PartnerNotification[]>(() => {
    const now = Date.now();
    const list: (PartnerNotification & { at: number })[] = [];
    if (partnerState.prefs.orderNotif) {
      orders
        .filter(o => o.restaurantId === restaurant.id && o.createdAtMs && now - o.createdAtMs < 7 * 86400000)
        .forEach(o =>
          list.push({
            id: `order_${o.id}`,
            title: o.status === 'cancelled' ? `Order #${o.id} was cancelled` : `🔔 New Customer Order #${o.id}`,
            message:
              o.status === 'cancelled'
                ? `${o.customer.name}'s order of ৳${o.total} was cancelled.${o.cancelReason ? ` Reason: ${o.cancelReason}.` : ''}`
                : `Order for ৳${o.total} from ${o.customer.name}.`,
            type: o.status === 'cancelled' ? 'cancellation' : 'order',
            link: `/partner/orders/${o.id}`,
            time: '',
            read: false,
            at: o.createdAtMs as number,
          })
        );
    }
    payoutRows
      .filter(p => p.status !== 'pending' && p.processedAt && now - p.processedAt < 30 * 86400000)
      .forEach(p =>
        list.push({
          id: `payout_${p.id}`,
          ...payoutNotificationText(p),
          type: 'system',
          link: '/partner/earnings',
          time: '',
          read: false,
          at: p.processedAt as number,
        })
      );
    return list
      .sort((a, b) => b.at - a.at)
      .map(({ at, ...n }) => ({ ...n, time: timeAgo(at), read: at <= partnerState.allReadAt || partnerState.readIds.includes(n.id) }));
  }, [orders, payoutRows, partnerState, restaurant.id]);

  // Loud alert while at least one customer order is waiting for the restaurant to accept it
  useRepeatingAlert(isPartnerLoggedIn && orders.some(o => o.status === 'new'), 'order', 'partner', 6000);

  // Sync to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem('foodio_partner_auth', JSON.stringify(isPartnerLoggedIn));
    } catch {}
  }, [isPartnerLoggedIn]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_partner_restaurant', JSON.stringify(restaurant));
    } catch {}
  }, [restaurant]);

  useEffect(() => {
    try {
      const textOnly: Record<string, unknown> = { ...applicationDraft };
      DRAFT_IMAGE_KEYS.forEach(k => (textOnly[k] = ''));
      localStorage.setItem('foodio_partner_app_draft', JSON.stringify(textOnly));
    } catch {}
  }, [applicationDraft]);

  // Auth methods
  // Fill the portal with the restaurant that belongs to this partner account
  const passwordChosenRef = useRef(''); // account that chose its own password in this session
  const applyMerchantProfile = (merchant: MerchantProfile) => {
    // The profile kept by the session listener is from sign-in time, and is applied again on every catalog update:
    // once this account has chosen its own password, that old copy must not ask for it again.
    setMustChangePassword(!!merchant.mustChangePassword && passwordChosenRef.current !== merchant.uid);
    // Load their restaurant profile
    const stored = getStoredRestaurants();
    const targetRest = stored.find(r => r.id === merchant.restaurantId);
    if (targetRest) {
      setRestaurant(prev => ({
        ...prev,
        id: targetRest.id,
        name: targetRest.name,
        address: targetRest.address,
        area: targetRest.area,
        phone: targetRest.phone,
        cuisine: targetRest.cuisine,
        logo: targetRest.logo || targetRest.image,
        coverImage: targetRest.image,
        // The shared restaurant record is the truth for open / closed (the admin can change it too)
        // (the opening hours are not part of this: an owner who switched Open stays Open, the schedule only hides it from customers)
        openingHours: targetRest.weeklyHours && targetRest.weeklyHours.length > 0 ? targetRest.weeklyHours : prev.openingHours,
        deliverySettings: {
          isDeliveryAvailable: targetRest.deliveryAvailable !== false,
          preparationTimeMinutes: targetRest.prepTimeMinutes || prev.deliverySettings.preparationTimeMinutes,
          minimumOrderAmount: typeof targetRest.minimumOrder === 'number' ? targetRest.minimumOrder : prev.deliverySettings.minimumOrderAmount,
          deliveryRadiusKm: targetRest.deliveryRadiusKm || prev.deliverySettings.deliveryRadiusKm,
          specialInstructions: targetRest.riderNotes ?? prev.deliverySettings.specialInstructions,
        },
        status: (targetRest.manualOpen ?? targetRest.isOpen)
          ? 'open'
          : (targetRest.pausedUntil && targetRest.pausedUntil > Date.now()) || prev.status === 'temporarily_closed'
          ? 'temporarily_closed'
          : 'closed',
        pausedUntil: (targetRest.manualOpen ?? targetRest.isOpen) ? 0 : targetRest.pausedUntil || prev.pausedUntil || 0,
      }));
      // Menu and categories: the shared restaurant record is the truth (sold-out, sale price, prep time included)
      const menu = targetRest.menu || [];
      setMenuItems(menu.map(toPartnerItem));
      const cats = [...(targetRest.categories || [])];
      menu.forEach(m => {
        if (m.category && !cats.includes(m.category)) cats.push(m.category);
      });
      setCategories(cats);
    }
  };

  const partnerLogin = async (identifier: string, passwordAttempt?: string): Promise<boolean> => {
    let merchant: MerchantProfile;
    try {
      merchant = (await portalSignIn('partner', identifier, passwordAttempt || '')) as MerchantProfile;
    } catch (e: any) {
      throw new Error(portalErrorMessage(e));
    }
    signInPasswordRef.current = passwordAttempt || '';
    setIsPartnerLoggedIn(true);
    applyMerchantProfile(merchant);
    return true;
  };

  const setFirstPassword = async (newPassword: string, oneTimePassword?: string): Promise<void> => {
    const current = oneTimePassword || signInPasswordRef.current || undefined;
    try {
      await setFirstPortalPassword('partner', newPassword, current);
    } catch (e: any) {
      // Firebase wants a fresh sign-in (e.g. the page was reloaded): the page then asks for the one-time password.
      if (e?.code === 'auth/requires-recent-login') throw Object.assign(new Error('NEED_ONE_TIME_PASSWORD'), { code: 'need-current' });
      throw new Error(portalErrorMessage(e));
    }
    signInPasswordRef.current = '';
    passwordChosenRef.current = auth.currentUser?.uid || '';
    setMustChangePassword(false);
  };

  // Keep the portal in sync with Firebase Authentication (restores the session on reload,
  // and logs out if the account was suspended or the browser signed in as someone else).
  useEffect(() => {
    let current: MerchantProfile | null = null;
    const unsub = subscribePortalSession('partner', profile => {
      if (profile) {
        current = profile as MerchantProfile;
        setIsPartnerLoggedIn(true);
        applyMerchantProfile(current);
      } else {
        current = null;
        setIsPartnerLoggedIn(false);
      }
    });
    // The restaurant catalog arrives from Firestore a moment after the session is restored
    const onCatalog = () => {
      if (current) applyMerchantProfile(current);
    };
    window.addEventListener('foodio_restaurants_updated', onCatalog);
    return () => {
      unsub();
      window.removeEventListener('foodio_restaurants_updated', onCatalog);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const partnerLogout = () => {
    signInPasswordRef.current = '';
    setIsPartnerLoggedIn(false);
    portalSignOut('partner').catch(() => {});
  };

  const partnerRegister = async (data: {
    restaurantName: string;
    ownerName: string;
    email: string;
    phone: string;
  }): Promise<boolean> => {
    await new Promise(r => setTimeout(r, 400));
    setApplicationDraft(prev => ({
      ...prev,
      restaurantName: data.restaurantName,
      ownerName: data.ownerName,
      email: data.email,
      phone: data.phone,
    }));
    return true;
  };

  // Restaurant profile methods
  const updateRestaurant = (data: Partial<PartnerRestaurant>) => {
    setRestaurant(prev => ({ ...prev, ...data }));
  };

  const updateRestaurantStatus = (
    status: PartnerRestaurantStatus,
    duration?: string
  ) => {
    const pausedUntil = status === 'temporarily_closed' ? Date.now() + pauseDurationMs(duration) : 0;
    setRestaurant(prev => ({
      ...prev,
      status,
      temporaryCloseUntil: duration || undefined,
      pausedUntil,
    }));

    // Publish to the customer site (shared restaurant record -> Firestore -> every open browser)
    if (restaurant.id) {
      updateStoreRestaurant(restaurant.id, {
        isOpen: status === 'open',
        status: status === 'open' ? 'open' : 'closed',
        pausedUntil,
      });
    }

  };

  // A temporary pause ends by itself: reopen (and tell the customer site) when its time is up
  useEffect(() => {
    if (restaurant.status !== 'temporarily_closed') return;
    const wait = Math.max(0, (restaurant.pausedUntil || 0) - Date.now());
    if (!restaurant.pausedUntil) return;
    const t = setTimeout(() => updateRestaurantStatus('open'), Math.min(wait, 2147483000));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurant.status, restaurant.pausedUntil, restaurant.id]);

  // Published to the customer site (Firestore): outside these hours the restaurant shows Closed by itself, and opens again by itself.
  const updateWeeklyHours = (hours: WeeklyOpeningHours[]) => {
    setRestaurant(prev => ({ ...prev, openingHours: hours }));
    if (restaurant.id) {
      updateStoreRestaurant(restaurant.id, { weeklyHours: hours, openingHours: summarizeHours(hours) });
    }
  };

  // Published to the customer site: minimum order, delivery on / off, coverage radius, prep time (-> delivery estimate), rider note.
  const updateDeliverySettings = (settings: PartnerDeliverySettings) => {
    setRestaurant(prev => ({ ...prev, deliverySettings: settings }));
    if (!restaurant.id) return;
    const prep = Math.round(settings.preparationTimeMinutes);
    updateStoreRestaurant(restaurant.id, {
      minimumOrder: settings.minimumOrderAmount,
      deliveryRadiusKm: settings.deliveryRadiusKm,
      deliveryAvailable: settings.isDeliveryAvailable,
      prepTimeMinutes: prep,
      // customer estimate = kitchen prep + about 10-20 minutes on the road
      deliveryTimeMinutes: prep + 15,
      deliveryTime: `${prep + 10}-${prep + 20} min`,
      riderNotes: settings.specialInstructions.trim(),
    });
  };

  // Orders methods
  const getOrderById = (orderId: string): RestaurantOrder | undefined => {
    return orders.find(o => o.id.toLowerCase() === orderId.toLowerCase());
  };

  const updateOrderStatus = (
    orderId: string,
    nextStatus: RestaurantOrderStatus
  ): boolean => {
    let updated = false;
    setOrders(prev =>
      prev.map(o => {
        if (o.id.toLowerCase() === orderId.toLowerCase()) {
          updated = true;
          return { ...o, status: nextStatus };
        }
        return o;
      })
    );

    if (updated) {
      // Push to Firestore: customer + rider + admin see it in realtime
      pushRestaurantStatus(orderId, nextStatus).catch(err =>
        console.warn('Could not sync order status to Firestore:', err)
      );

      // Synchronize with customer order tracking
      const mappedCustomerStatus: any =
        nextStatus === 'accepted'
          ? 'received'
          : nextStatus === 'preparing'
          ? 'preparing'
          : nextStatus === 'ready'
          ? 'preparing'
          : nextStatus === 'picked_up'
          ? 'picked_up'
          : nextStatus === 'completed'
          ? 'delivered'
          : nextStatus === 'cancelled'
          ? 'cancelled'
          : 'received';

      try {
        const rawCust = localStorage.getItem('foodio_orders');
        if (rawCust) {
          const custOrders = JSON.parse(rawCust);
          const nextCust = custOrders.map((co: any) =>
            co.id.toLowerCase() === orderId.toLowerCase()
              ? { ...co, status: mappedCustomerStatus }
              : co
          );
          localStorage.setItem('foodio_orders', JSON.stringify(nextCust));
          window.dispatchEvent(new CustomEvent('foodio_orders_synced'));
        }
      } catch {}

    }
    return updated;
  };

  const rejectOrder = (orderId: string, reason: string): boolean => {
    let updated = false;
    setOrders(prev =>
      prev.map(o => {
        if (o.id.toLowerCase() === orderId.toLowerCase()) {
          updated = true;
          return { ...o, status: 'cancelled', cancelReason: reason };
        }
        return o;
      })
    );

    if (updated) {
      pushRestaurantStatus(orderId, 'cancelled', { cancelReason: reason }).catch(err =>
        console.warn('Could not sync rejection to Firestore:', err)
      );
      try {
        const rawCust = localStorage.getItem('foodio_orders');
        if (rawCust) {
          const custOrders = JSON.parse(rawCust);
          const nextCust = custOrders.map((co: any) =>
            co.id.toLowerCase() === orderId.toLowerCase()
              ? { ...co, status: 'cancelled' }
              : co
          );
          localStorage.setItem('foodio_orders', JSON.stringify(nextCust));
          window.dispatchEvent(new CustomEvent('foodio_orders_synced'));
        }
      } catch {}

    }
    return updated;
  };

  const dismissNewOrderAlert = () => {
    setNewOrderAlert(null);
  };

  // Menu items + categories: every change is published to the restaurant record in Firestore, so the customers see it
  // (new dish, price, sale, sold out ...) and every device of the restaurant shows the same menu.
  const publishMenu = (nextItems: PartnerMenuItem[], nextCategories: string[]) => {
    setMenuItems(nextItems);
    setCategories(nextCategories);
    if (!restaurant.id) return;
    const stored = getStoredRestaurants().find(r => r.id === restaurant.id);
    const existing = new Map((stored?.menu || []).map(m => [m.id, m]));
    const menu = nextItems.map(p => toPublicItem(p, existing.get(p.id), restaurant.id, restaurant.name));
    updateStoreRestaurant(restaurant.id, {
      menu,
      categories: nextCategories,
      popularDishes: menu.filter(m => m.popular).map(m => m.name),
    });
  };

  const addMenuItem = (item: Omit<PartnerMenuItem, 'id' | 'restaurantId'>) => {
    const newItem: PartnerMenuItem = {
      ...item,
      id: `item-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      restaurantId: restaurant.id,
    };
    const cats = categories.includes(newItem.category) || !newItem.category ? categories : [...categories, newItem.category];
    publishMenu([newItem, ...menuItems], cats);
  };

  const updateMenuItem = (id: string, updatedFields: Partial<PartnerMenuItem>) => {
    const next = menuItems.map(item => (item.id === id ? { ...item, ...updatedFields } : item));
    const cat = updatedFields.category;
    publishMenu(next, cat && !categories.includes(cat) ? [...categories, cat] : categories);
  };

  const deleteMenuItem = (id: string) => {
    publishMenu(
      menuItems.filter(item => item.id !== id),
      categories
    );
  };

  const toggleItemAvailability = (id: string) => {
    publishMenu(
      menuItems.map(item => (item.id === id ? { ...item, available: !item.available } : item)),
      categories
    );
  };

  // Categories methods
  const addCategory = (name: string): boolean => {
    const clean = name.trim();
    if (!clean || categories.includes(clean)) return false;
    publishMenu(menuItems, [...categories, clean]);
    return true;
  };

  const renameCategory = (oldName: string, newName: string): boolean => {
    const clean = newName.trim();
    if (!clean || categories.includes(clean)) return false;
    publishMenu(
      menuItems.map(item => (item.category === oldName ? { ...item, category: clean } : item)),
      categories.map(c => (c === oldName ? clean : c))
    );
    return true;
  };

  const deleteCategory = (name: string): boolean => {
    if (categories.length <= 1) return false;
    publishMenu(
      menuItems,
      categories.filter(c => c !== name)
    );
    return true;
  };

  const reorderCategories = (fromIndex: number, toIndex: number) => {
    if (fromIndex < 0 || fromIndex >= categories.length || toIndex < 0 || toIndex >= categories.length) return;
    const next = [...categories];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    publishMenu(menuItems, next);
  };

  // Reviews methods
  const replyToReview = async (reviewId: string, replyText: string) => {
    await replyToRestaurantReview(reviewId, replyText);
  };

  // Notifications methods
  const unreadNotificationCount = notifications.filter(n => !n.read).length;

  const stateRef = () => doc(db, 'partnerState', restaurant.id);

  const markNotificationRead = (id: string) => {
    if (!restaurant.id) return;
    setDoc(stateRef(), { readIds: arrayUnion(id), updatedAt: Date.now() }, { merge: true }).catch(e => console.warn('Could not save read mark:', e));
  };

  const markAllNotificationsRead = () => {
    if (!restaurant.id) return;
    setDoc(stateRef(), { allReadAt: Date.now(), readIds: [], updatedAt: Date.now() }, { merge: true }).catch(e =>
      console.warn('Could not save read marks:', e)
    );
  };

  const updateNotificationPrefs = async (patch: Partial<NotificationPrefs>) => {
    if (!restaurant.id) throw new Error('Not signed in.');
    await setDoc(stateRef(), { prefs: { ...partnerState.prefs, ...patch }, updatedAt: Date.now() }, { merge: true });
  };

  // Onboarding draft
  const updateApplicationDraft = (data: Partial<MultiStepPartnerApplication>) => {
    setApplicationDraft(prev => ({ ...prev, ...data }));
  };

  const resetApplicationDraft = () => {
    setApplicationDraft(initialApplicationDraft);
  };

  const submitApplication = async (): Promise<string> => {
    // Saved in Firestore (restaurantApplications) so the admin panel really receives it, from any device.
    const appId = await submitRestaurantApplication(applicationDraft);
    setSubmittedApplicationId(appId);
    try {
      localStorage.setItem('foodio_partner_submitted_id', appId);
    } catch {}
    return appId;
  };

  return (
    <PartnerContext.Provider
      value={{
        isPartnerLoggedIn,
        partnerLogin,
        partnerLogout,
        mustChangePassword,
        setFirstPassword,
        partnerRegister,
        restaurant,
        updateRestaurant,
        updateRestaurantStatus,
        updateWeeklyHours,
        updateDeliverySettings,
        orders,
        getOrderById,
        updateOrderStatus,
        rejectOrder,
        newOrderAlert,
        dismissNewOrderAlert,
        menuItems,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        toggleItemAvailability,
        categories,
        addCategory,
        renameCategory,
        deleteCategory,
        reorderCategories,
        reviews,
        replyToReview,
        notifications,
        unreadNotificationCount,
        markNotificationRead,
        markAllNotificationsRead,
        notificationPrefs: partnerState.prefs,
        updateNotificationPrefs,
        applicationDraft,
        updateApplicationDraft,
        resetApplicationDraft,
        submittedApplicationId,
        submitApplication,
      }}
    >
      {children}
    </PartnerContext.Provider>
  );
};

export const usePartner = () => {
  const context = useContext(PartnerContext);
  if (!context) {
    throw new Error('usePartner must be used within a PartnerProvider');
  }
  return context;
};
