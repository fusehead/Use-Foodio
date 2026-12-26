import React, { createContext, useContext, useState, useEffect } from 'react';
import { subscribeOrderDoc, docToCustomerPatch } from '../services/orderSync';
import { stageNotification } from '../services/orderTracking';
import { User, Address, Order, AppNotification } from '../types';
import {
  initialDemoUser,
  initialDemoAddresses,
  initialDemoOrders,
  initialDemoNotifications,
} from '../data/userData';
import { onAuthStateChanged, signInWithCustomToken } from 'firebase/auth';
import { auth } from '../services/firebase';
import { portalRoleOfUser } from '../services/portalAuth';
import { ADMIN_EMAIL } from '../services/adminAuth';
import { isStaffUser } from '../services/staffAuth';
import {
  loadOrCreateProfile,
  saveProfile,
  signUpWithEmail,
  signInWithIdentifier,
  signInWithGoogle,
  sendResetEmail,
  signOutCustomer,
  friendlyAuthError,
} from '../services/customerAuth';

interface AuthContextType {
  user: User | null;
  isLoggedIn: boolean;
  login: (identifier: string, password?: string) => Promise<boolean>;
  register: (name: string, email: string, phone: string, password?: string) => Promise<boolean>;
  loginWithGoogle: () => Promise<boolean>;
  /** Mobile-number login: sign in with the token the OTP server gave after the SMS code was right. */
  loginWithOtpToken: (token: string) => Promise<boolean>;
  /** After a signed-in account (Google ...) verified its mobile number by SMS: refresh the login so orders are allowed. */
  refreshAfterPhoneVerified: () => Promise<void>;
  sendPasswordReset: (identifier: string) => Promise<string>;
  authReady: boolean;
  logout: () => void;
  updateProfile: (updatedData: Partial<User>) => void;
  
  // Addresses
  addresses: Address[];
  addAddress: (address: Omit<Address, 'id'>) => void;
  updateAddress: (id: string, address: Partial<Address>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  // Orders
  orders: Order[];
  addOrder: (order: Order) => void;
  updateOrderStatusInCustomer: (orderId: string, status: Order['status'], riderInfo?: Order['rider']) => void;
  getOrderById: (orderId: string) => Order | undefined;
  saveRiderReview: (orderId: string, review: NonNullable<Order['riderReview']>) => void;
  activeOrder: Order | undefined;

  // Notifications
  notifications: AppNotification[];
  unreadNotificationCount: number;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // User state - defaults to null for authentic, non-sample customer experience
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('foodio_user');
      if (saved) return JSON.parse(saved);
      return initialDemoUser;
    } catch {
      return null;
    }
  });

  // Addresses state
  const [addresses, setAddresses] = useState<Address[]>(() => {
    try {
      const saved = localStorage.getItem('foodio_addresses');
      return saved ? JSON.parse(saved) : initialDemoAddresses;
    } catch {
      return [];
    }
  });

  // Orders state
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('foodio_orders');
      return saved ? JSON.parse(saved) : initialDemoOrders;
    } catch {
      return [];
    }
  });

  // Notifications state
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = localStorage.getItem('foodio_notifications');
      return saved ? JSON.parse(saved) : initialDemoNotifications;
    } catch {
      return [];
    }
  });

  // Listen to cross-system real-time order updates
  useEffect(() => {
    const handleOrderSync = (e: any) => {
      try {
        const saved = localStorage.getItem('foodio_orders');
        if (saved) {
          setOrders(JSON.parse(saved));
        }
      } catch {}
    };

    window.addEventListener('foodio_orders_synced', handleOrderSync);
    window.addEventListener('storage', handleOrderSync);
    return () => {
      window.removeEventListener('foodio_orders_synced', handleOrderSync);
      window.removeEventListener('storage', handleOrderSync);
    };
  }, []);

  // Realtime (Firestore): follow every active order so tracking updates live
  const activeOrderIds = orders
    .filter(o => o.status === 'received' || o.status === 'preparing' || o.status === 'picked_up' || o.status === 'on_the_way')
    .map(o => o.id)
    .join(',');

  // Latest orders, readable inside the Firestore callbacks without re-subscribing
  const ordersRef = React.useRef<Order[]>(orders);
  ordersRef.current = orders;

  useEffect(() => {
    if (!activeOrderIds) return;
    const unsubs = activeOrderIds.split(',').map(id =>
      subscribeOrderDoc(id, d => {
        if (!d) return;
        const patch = docToCustomerPatch(d);
        const prevOrder = ordersRef.current.find(o => o.id === id);
        if (!prevOrder) return;

        // Tell the customer when the order moves to a new step (not on the first load of an unchanged order)
        const prevStage = prevOrder.stage ?? 0;
        const moved = patch.stage !== prevStage || (patch.status === 'cancelled' && prevOrder.status !== 'cancelled');
        if (moved) {
          const n = stageNotification(patch.stage, patch.status, id, prevOrder.restaurantName);
          if (n) {
            setNotifications(prev => [
              {
                id: `notif_${id}_${patch.status === 'cancelled' ? 'x' : patch.stage}`,
                title: n.title,
                message: n.message,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                read: false,
                type: 'order' as const,
                link: `/account/orders/${id}/track`,
              },
              ...prev.filter(x => x.id !== `notif_${id}_${patch.status === 'cancelled' ? 'x' : patch.stage}`),
            ]);
          }
        }

        setOrders(prev =>
          prev.map(o => {
            if (o.id !== id) return o;
            const next: Order = {
              ...o,
              status: patch.status as Order['status'],
              stage: patch.stage,
              riderLocation: patch.riderLocation,
              timeline: patch.timeline ?? o.timeline,
              createdAtMs: patch.createdAtMs ?? o.createdAtMs,
              cancelReason: patch.cancelReason ?? o.cancelReason,
              restaurantLoc: patch.restaurantLoc ?? o.restaurantLoc,
              customerLoc: patch.customerLoc ?? o.customerLoc,
              restaurantArea: patch.restaurantArea ?? o.restaurantArea,
              restaurantAddress: patch.restaurantAddress ?? o.restaurantAddress,
              restaurantPhone: patch.restaurantPhone ?? o.restaurantPhone,
              ...(patch.rider ? { rider: patch.rider as Order['rider'] } : {}),
            };
            // Skip the re-render when nothing the customer can see has changed
            return JSON.stringify(next) === JSON.stringify(o) ? o : next;
          })
        );
      })
    );
    return () => unsubs.forEach(u => u());
  }, [activeOrderIds]);

  // Sync to local storage
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem('foodio_user', JSON.stringify(user));
      } else {
        localStorage.removeItem('foodio_user');
      }
    } catch {
      // storage unavailable
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_addresses', JSON.stringify(addresses));
    } catch {
      // storage unavailable
    }
  }, [addresses]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_orders', JSON.stringify(orders));
    } catch {
      // storage unavailable
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_notifications', JSON.stringify(notifications));
    } catch {
      // storage unavailable
    }
  }, [notifications]);

  // Push received while the app is open / tapped from the notification tray -> also show in the bell
  useEffect(() => {
    const onPush = (e: Event) => {
      const d = (e as CustomEvent).detail || {};
      const id = d.id ? `push_${d.id}` : `push_${Date.now()}`;
      const type: AppNotification['type'] = d.type === 'promotional' ? 'promo' : 'system';
      setNotifications(prev =>
        prev.some(n => n.id === id)
          ? prev
          : [{ id, title: d.title || 'Foodio', message: d.body || '', time: 'Just now', read: false, type }, ...prev]
      );
    };
    window.addEventListener('foodio_push', onPush);
    return () => window.removeEventListener('foodio_push', onPush);
  }, []);

  // Firebase keeps the session; this restores it on reload and clears stale demo data
  const [authReady, setAuthReady] = useState(false);
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async fbUser => {
      if (fbUser && (fbUser.email || '').toLowerCase() === ADMIN_EMAIL) {
        // The admin account is not a customer; never create/load a customer profile for it.
        setUser(null);
      } else if (fbUser && (portalRoleOfUser(fbUser) || isStaffUser(fbUser))) {
        // Partner / rider logins are not customers either.
        setUser(null);
      } else if (fbUser) {
        try {
          const profile = await loadOrCreateProfile(fbUser);
          setUser(prev => (prev && prev.id === profile.id ? { ...prev, ...profile } : profile));
        } catch (e) {
          console.warn('Customer sign-in blocked:', e);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const login = async (identifier: string, passwordAttempt?: string): Promise<boolean> => {
    try {
      const u = await signInWithIdentifier(identifier, passwordAttempt || '');
      setUser(u);
      return true;
    } catch (e: any) {
      throw new Error(e?.code ? friendlyAuthError(e) : e?.message || friendlyAuthError(e));
    }
  };

  const register = async (name: string, email: string, phone: string, passwordAttempt?: string): Promise<boolean> => {
    try {
      const u = await signUpWithEmail(name, email, phone, passwordAttempt || '');
      setUser(u);
      return true;
    } catch (e: any) {
      throw new Error(e?.code ? friendlyAuthError(e) : e?.message || friendlyAuthError(e));
    }
  };

  const loginWithOtpToken = async (token: string): Promise<boolean> => {
    try {
      const cred = await signInWithCustomToken(auth, token);
      const u = await loadOrCreateProfile(cred.user);
      setUser(u);
      return true;
    } catch (e: any) {
      throw new Error(e?.code ? friendlyAuthError(e) : e?.message || friendlyAuthError(e));
    }
  };

  const refreshAfterPhoneVerified = async (): Promise<void> => {
    const fb = auth.currentUser;
    if (!fb) return;
    await fb.getIdToken(true); // pick up the new `phone` claim
    setUser(await loadOrCreateProfile(fb));
  };

  const loginWithGoogle = async (): Promise<boolean> => {
    try {
      const u = await signInWithGoogle();
      if (u) setUser(u);
      return !!u;
    } catch (e: any) {
      throw new Error(friendlyAuthError(e));
    }
  };

  const sendPasswordReset = async (identifier: string): Promise<string> => {
    try {
      return await sendResetEmail(identifier);
    } catch (e: any) {
      throw new Error(e?.code ? friendlyAuthError(e) : e?.message || friendlyAuthError(e));
    }
  };

  const logout = () => {
    signOutCustomer().catch(() => {});
    setUser(null);
  };

  const updateProfile = (updatedData: Partial<User>) => {
    if (!user) return;
    setUser(prev => (prev ? { ...prev, ...updatedData } : null));
    saveProfile(user.id, updatedData).catch(err => console.warn('Could not save profile:', err));
  };

  // Address methods (saved in the browser AND copied to the customer's cloud profile so the admin can see them)
  const persistAddresses = (next: Address[]) => {
    setAddresses(next);
    if (!user) return;
    const def = next.find(a => a.isDefault) || next[0];
    saveProfile(user.id, {
      addresses: next.map(a => ({
        label: a.label,
        name: a.name,
        phone: a.phone,
        area: a.area,
        address: a.address,
        isDefault: !!a.isDefault,
        ...(typeof a.lat === 'number' && typeof a.lng === 'number' ? { lat: a.lat, lng: a.lng } : {}),
      })),
      savedAddressesCount: next.length,
      area: def?.area || '',
      address: def?.address || '',
    } as any).catch(err => console.warn('Could not save addresses:', err));
  };

  const addAddress = (newAddr: Omit<Address, 'id'>) => {
    const addressWithId: Address = { ...newAddr, id: `addr_${Date.now()}` };
    persistAddresses(
      newAddr.isDefault ? [addressWithId, ...addresses.map(a => ({ ...a, isDefault: false }))] : [addressWithId, ...addresses]
    );
  };

  const updateAddress = (id: string, updated: Partial<Address>) => {
    persistAddresses(
      addresses.map(a => {
        if (a.id === id) return { ...a, ...updated };
        if (updated.isDefault) return { ...a, isDefault: false };
        return a;
      })
    );
  };

  const deleteAddress = (id: string) => {
    persistAddresses(addresses.filter(a => a.id !== id));
  };

  const setDefaultAddress = (id: string) => {
    persistAddresses(addresses.map(a => ({ ...a, isDefault: a.id === id })));
  };

  // Order methods
  const addOrder = (newOrder: Order) => {
    setOrders(prev => {
      const updated = [newOrder, ...prev];
      try {
        localStorage.setItem('foodio_orders', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    // Notify customer
    const newNotif: AppNotification = {
      id: `notif_${Date.now()}`,
      title: 'Order Placed Successfully 🎉',
      message: `Order #${newOrder.id} placed at ${newOrder.restaurantName} for ৳${newOrder.total}. Kitchen is reviewing it.`,
      time: 'Just now',
      read: false,
      type: 'order',
      link: `/account/orders/${newOrder.id}/track`,
    };
    setNotifications(prev => [newNotif, ...prev]);

    // Dispatch global event for real-time restaurant/admin sync
    window.dispatchEvent(new CustomEvent('foodio_new_order_placed', { detail: newOrder }));
  };

  const updateOrderStatusInCustomer = (orderId: string, status: Order['status'], riderInfo?: Order['rider']) => {
    setOrders(prev => {
      const updated = prev.map(o => {
        if (o.id.toLowerCase() === orderId.toLowerCase()) {
          return {
            ...o,
            status,
            ...(riderInfo ? { rider: riderInfo } : {}),
          };
        }
        return o;
      });
      try {
        localStorage.setItem('foodio_orders', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const saveRiderReview = (orderId: string, review: NonNullable<Order['riderReview']>) => {
    setOrders(prev => prev.map(o => (o.id.toLowerCase() === orderId.toLowerCase() ? { ...o, riderReview: review } : o)));
  };

  const getOrderById = (orderId: string) => {
    return orders.find(o => o.id.toLowerCase() === orderId.toLowerCase());
  };

  const activeOrder = orders.find(
    o => o.status === 'received' || o.status === 'preparing' || o.status === 'picked_up' || o.status === 'on_the_way'
  );

  // Notification methods
  const unreadNotificationCount = notifications.filter(n => !n.read).length;

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const markNotificationRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: !!user,
        login,
        register,
        loginWithGoogle,
        loginWithOtpToken,
        refreshAfterPhoneVerified,
        sendPasswordReset,
        authReady,
        logout,
        updateProfile,
        addresses,
        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,
        orders,
        addOrder,
        updateOrderStatusInCustomer,
        getOrderById,
        saveRiderReview,
        activeOrder,
        notifications,
        unreadNotificationCount,
        markAllNotificationsRead,
        markNotificationRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
