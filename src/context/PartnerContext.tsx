import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import { subscribeOwnPayouts, detectDecidedPayouts, payoutNotificationText } from '../services/payouts';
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
  DailyAnalytics,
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
  initialPartnerReviews,
  initialPartnerNotifications,
  initialDailyAnalytics,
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

/** "30 min" / "1 hour" / "2 hours" -> milliseconds */
function pauseDurationMs(duration?: string): number {
  const n = parseFloat(duration || '30');
  const minutes = /h/i.test(duration || '') ? n * 60 : n;
  return (Number.isFinite(minutes) && minutes > 0 ? minutes : 30) * 60000;
}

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
  replyToReview: (reviewId: string, replyText: string) => void;

  // Notifications
  notifications: PartnerNotification[];
  unreadNotificationCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Analytics
  analytics: DailyAnalytics[];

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
          status: r.isOpen ? 'open' : 'closed',
          openingHours: initialPartnerRestaurant.openingHours,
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

  // Menu items
  const [menuItems, setMenuItems] = useState<PartnerMenuItem[]>(() => {
    try {
      const saved = localStorage.getItem('foodio_partner_menu');
      return saved ? JSON.parse(saved) : initialPartnerMenuItems;
    } catch {
      return initialPartnerMenuItems;
    }
  });

  // Categories
  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('foodio_partner_categories');
      return saved ? JSON.parse(saved) : initialPartnerCategories;
    } catch {
      return initialPartnerCategories;
    }
  });

  // Orders
  const [orders, setOrders] = useState<RestaurantOrder[]>(() => {
    try {
      const saved = localStorage.getItem('foodio_partner_orders');
      return saved ? JSON.parse(saved) : initialPartnerOrders;
    } catch {
      return initialPartnerOrders;
    }
  });

  // Reviews
  const [reviews, setReviews] = useState<PartnerReview[]>(() => {
    try {
      const saved = localStorage.getItem('foodio_partner_reviews');
      return saved ? JSON.parse(saved) : initialPartnerReviews;
    } catch {
      return initialPartnerReviews;
    }
  });

  // Notifications
  const [notifications, setNotifications] = useState<PartnerNotification[]>(() => {
    try {
      const saved = localStorage.getItem('foodio_partner_notifications');
      return saved ? JSON.parse(saved) : initialPartnerNotifications;
    } catch {
      return initialPartnerNotifications;
    }
  });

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
          phone: newOrder.deliveryAddress?.phone || '',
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

      const notif: PartnerNotification = {
        id: `notif_${Date.now()}`,
        title: `🔔 New Customer Order #${incomingOrder.id}`,
        message: `Order for ৳${incomingOrder.total} received. Review and accept for kitchen preparation.`,
        time: 'Just now',
        read: false,
        type: 'order',
        link: `/partner/orders/${incomingOrder.id}`,
      };
      setNotifications(prev => [notif, ...prev]);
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

      setOrders(prev => {
        const remoteById = new Map(mapped.map(m => [m.id, m]));
        const updated = prev.map(o => (remoteById.has(o.id) ? { ...o, ...remoteById.get(o.id)! } : o));
        const prevIds = new Set(prev.map(o => o.id));
        const additions = mapped.filter(m => !prevIds.has(m.id));
        return [...additions, ...updated];
      });

      if (brandNew.length > 0) {
        const latest = brandNew[0];
        setNewOrderAlert(latest);
        setNotifications(prev => [
          {
            id: `notif_${Date.now()}`,
            title: `🔔 New Customer Order #${latest.id}`,
            message: `Order for ৳${latest.total} received. Review and accept for kitchen preparation.`,
            time: 'Just now',
            read: false,
            type: 'order',
            link: `/partner/orders/${latest.id}`,
          } as PartnerNotification,
          ...prev,
        ]);
      }
    });
    return () => unsub();
  }, [restaurant.id]);

  // Notify the restaurant when the admin pays or rejects one of its payout requests.
  useEffect(() => {
    if (!isPartnerLoggedIn) return;
    let unsubPayouts: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, u => {
      unsubPayouts?.();
      unsubPayouts = null;
      if (!u) return;
      unsubPayouts = subscribeOwnPayouts(u.uid, rows => {
        const decided = detectDecidedPayouts(u.uid, rows);
        if (decided.length === 0) return;
        setNotifications(prev => {
          const have = new Set(prev.map(n => n.id));
          const fresh = decided
            .filter(p => !have.has(`notif_payout_${p.id}`))
            .map(
              p =>
                ({
                  id: `notif_payout_${p.id}`,
                  ...payoutNotificationText(p),
                  time: 'Just now',
                  read: false,
                  type: 'system',
                  link: '/partner/earnings',
                } as PartnerNotification)
            );
          return [...fresh, ...prev];
        });
      });
    });
    return () => {
      unsubAuth();
      unsubPayouts?.();
    };
  }, [isPartnerLoggedIn]);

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
      localStorage.setItem('foodio_partner_menu', JSON.stringify(menuItems));
    } catch {}
  }, [menuItems]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_partner_categories', JSON.stringify(categories));
    } catch {}
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_partner_orders', JSON.stringify(orders));
    } catch {}
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_partner_reviews', JSON.stringify(reviews));
    } catch {}
  }, [reviews]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_partner_notifications', JSON.stringify(notifications));
    } catch {}
  }, [notifications]);

  useEffect(() => {
    try {
      const textOnly: Record<string, unknown> = { ...applicationDraft };
      DRAFT_IMAGE_KEYS.forEach(k => (textOnly[k] = ''));
      localStorage.setItem('foodio_partner_app_draft', JSON.stringify(textOnly));
    } catch {}
  }, [applicationDraft]);

  // Auth methods
  // Fill the portal with the restaurant that belongs to this partner account
  const applyMerchantProfile = (merchant: MerchantProfile) => {
    setMustChangePassword(!!merchant.mustChangePassword);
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
        status: targetRest.isOpen
          ? 'open'
          : (targetRest.pausedUntil && targetRest.pausedUntil > Date.now()) || prev.status === 'temporarily_closed'
          ? 'temporarily_closed'
          : 'closed',
        pausedUntil: targetRest.isOpen ? 0 : targetRest.pausedUntil || prev.pausedUntil || 0,
      }));
      if (targetRest.menu && targetRest.menu.length > 0) {
        setMenuItems(
          targetRest.menu.map(m => ({
            id: m.id,
            restaurantId: targetRest.id,
            name: m.name,
            description: m.description,
            category: m.category,
            image: m.image,
            price: m.price,
            discountPrice: undefined,
            preparationTime: 20,
            available: true,
            featured: Boolean(m.popular),
          }))
        );
      }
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

    const newNotif: PartnerNotification = {
      id: `notif_${Date.now()}`,
      title: `Kitchen Status: ${status.toUpperCase().replace('_', ' ')}`,
      message:
        status === 'temporarily_closed'
          ? `Temporarily paused online orders for ${duration || '30 minutes'}.`
          : status === 'open'
          ? 'Your kitchen is open and accepting new customer orders across Bangladesh.'
          : 'Your restaurant is marked closed.',
      time: 'Just now',
      read: false,
      type: 'system',
    };
    setNotifications(prev => [newNotif, ...prev]);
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

  const updateWeeklyHours = (hours: WeeklyOpeningHours[]) => {
    setRestaurant(prev => ({ ...prev, openingHours: hours }));
  };

  const updateDeliverySettings = (settings: PartnerDeliverySettings) => {
    setRestaurant(prev => ({ ...prev, deliverySettings: settings }));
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

      const notif: PartnerNotification = {
        id: `notif_${Date.now()}`,
        title: `Order #${orderId} marked as ${nextStatus.toUpperCase()}`,
        message: `Status updated to ${nextStatus}. Customer notified in real-time.`,
        time: 'Just now',
        read: false,
        type: 'order',
        link: `/partner/orders/${orderId}`,
      };
      setNotifications(prev => [notif, ...prev]);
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

      const notif: PartnerNotification = {
        id: `notif_${Date.now()}`,
        title: `Order #${orderId} Rejected`,
        message: `Reason: ${reason}. Order marked cancelled.`,
        time: 'Just now',
        read: false,
        type: 'cancellation',
        link: `/partner/orders/${orderId}`,
      };
      setNotifications(prev => [notif, ...prev]);
    }
    return updated;
  };

  const dismissNewOrderAlert = () => {
    setNewOrderAlert(null);
  };

  // Menu items methods
  const addMenuItem = (item: Omit<PartnerMenuItem, 'id' | 'restaurantId'>) => {
    const newItem: PartnerMenuItem = {
      ...item,
      id: `dish_${Date.now()}`,
      restaurantId: restaurant.id,
    };
    setMenuItems(prev => [newItem, ...prev]);

    const notif: PartnerNotification = {
      id: `notif_${Date.now()}`,
      title: 'Menu Item Added',
      message: `"${item.name}" has been published to your Foodio restaurant menu.`,
      time: 'Just now',
      read: false,
      type: 'menu',
      link: '/partner/menu',
    };
    setNotifications(prev => [notif, ...prev]);
  };

  const updateMenuItem = (id: string, updatedFields: Partial<PartnerMenuItem>) => {
    setMenuItems(prev =>
      prev.map(item => (item.id === id ? { ...item, ...updatedFields } : item))
    );
  };

  const deleteMenuItem = (id: string) => {
    setMenuItems(prev => prev.filter(item => item.id !== id));
  };

  const toggleItemAvailability = (id: string) => {
    setMenuItems(prev =>
      prev.map(item => {
        if (item.id === id) {
          const nextState = !item.available;
          return { ...item, available: nextState };
        }
        return item;
      })
    );
  };

  // Categories methods
  const addCategory = (name: string): boolean => {
    const clean = name.trim();
    if (!clean || categories.includes(clean)) return false;
    setCategories(prev => [...prev, clean]);
    return true;
  };

  const renameCategory = (oldName: string, newName: string): boolean => {
    const clean = newName.trim();
    if (!clean || categories.includes(clean)) return false;
    setCategories(prev => prev.map(c => (c === oldName ? clean : c)));
    setMenuItems(prev =>
      prev.map(item => (item.category === oldName ? { ...item, category: clean } : item))
    );
    return true;
  };

  const deleteCategory = (name: string): boolean => {
    if (categories.length <= 1) return false;
    setCategories(prev => prev.filter(c => c !== name));
    return true;
  };

  const reorderCategories = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex < 0 ||
      fromIndex >= categories.length ||
      toIndex < 0 ||
      toIndex >= categories.length
    )
      return;
    const next = [...categories];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setCategories(next);
  };

  // Reviews methods
  const replyToReview = (reviewId: string, replyText: string) => {
    setReviews(prev =>
      prev.map(r => (r.id === reviewId ? { ...r, reply: replyText } : r))
    );
  };

  // Notifications methods
  const unreadNotificationCount = notifications.filter(n => !n.read).length;

  const markNotificationRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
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
        analytics: initialDailyAnalytics,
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
