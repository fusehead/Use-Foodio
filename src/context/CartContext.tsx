import { getPlatformPublic } from '../services/platformStore';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { CartItem, MenuItem, MenuItemVariant, Restaurant } from '../types';
import { getStoredRestaurants } from '../services/restaurantStorage';
import { trackEvent } from '../services/analytics';

interface CartContextType {
  cartItems: CartItem[];
  currentRestaurantId: string | null;
  currentRestaurantName: string | null;
  addToCart: (
    item: MenuItem,
    restaurant?: Partial<Restaurant>,
    quantity?: number,
    variant?: MenuItemVariant
  ) => boolean;
  updateQuantity: (itemId: string, delta: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  quickViewItem: MenuItem | null;
  setQuickViewItem: (item: MenuItem | null) => void;
  conflictItem: { item: MenuItem; restaurant?: Partial<Restaurant>; quantity: number } | null;
  resolveConflict: (proceed: boolean) => void;
  /**
   * Bring the cart in line with the restaurant's CURRENT menu: dish / size prices and the delivery fee are refreshed,
   * dishes that are no longer on the menu are removed. Fixes stale carts and "Order again" (old prices).
   * Returns what happened so the page can tell the customer. Does nothing while the menu is not loaded.
   */
  syncCartWithMenu: () => { changed: boolean; removed: number };
}

/** A chosen size becomes its own cart line: own id, name with the size, and the size's price. */
function applyVariant(item: MenuItem, variant?: MenuItemVariant): MenuItem {
  if (!variant) return item;
  const { variants: _ignored, ...rest } = item;
  return {
    ...rest,
    id: `${item.id}__${variant.id}`,
    name: `${item.name} (${variant.label})`,
    price: variant.price,
    baseItemId: item.id,
    variantLabel: variant.label,
  };
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('foodio_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewItem, setQuickViewItem] = useState<MenuItem | null>(null);
  const [conflictItem, setConflictItem] = useState<{
    item: MenuItem;
    restaurant?: Partial<Restaurant>;
    quantity: number;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('foodio_cart', JSON.stringify(cartItems));
    } catch {
      // storage unavailable
    }
  }, [cartItems]);

  const currentRestaurantId = cartItems.length > 0 ? cartItems[0].restaurantId : null;
  const currentRestaurantName = cartItems.length > 0 ? cartItems[0].restaurantName : null;
  const deliveryFee = cartItems.length > 0 ? cartItems[0].restaurantDeliveryFee : 0;

  const addToCart = (
    baseItem: MenuItem,
    restaurant?: Partial<Restaurant>,
    quantity: number = 1,
    variant?: MenuItemVariant
  ): boolean => {
    const item = applyVariant(baseItem, variant);
    const targetRestaurantId = restaurant?.id || item.restaurantId;
    const targetRestaurantName = restaurant?.name || item.restaurantName;
    const targetDeliveryFee = restaurant?.deliveryFee !== undefined ? restaurant.deliveryFee : getPlatformPublic().baseDeliveryFee;

    // Check restaurant conflict
    if (cartItems.length > 0 && currentRestaurantId && currentRestaurantId !== targetRestaurantId) {
      setConflictItem({ item, restaurant, quantity });
      return false;
    }

    trackEvent('add_to_cart', {
      currency: 'BDT',
      value: item.price * quantity,
      items: [{ item_id: item.id, item_name: item.name, price: item.price, quantity }],
      restaurant_id: targetRestaurantId,
    });

    setCartItems(prev => {
      const existingIndex = prev.findIndex(ci => ci.item.id === item.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
        };
        return updated;
      }
      return [
        ...prev,
        {
          item,
          restaurantId: targetRestaurantId,
          restaurantName: targetRestaurantName,
          restaurantDeliveryFee: targetDeliveryFee,
          quantity,
        },
      ];
    });

    return true;
  };

  const resolveConflict = (proceed: boolean) => {
    if (proceed && conflictItem) {
      const targetRestaurantId = conflictItem.restaurant?.id || conflictItem.item.restaurantId;
      const targetRestaurantName = conflictItem.restaurant?.name || conflictItem.item.restaurantName;
      const targetDeliveryFee =
        conflictItem.restaurant?.deliveryFee !== undefined ? conflictItem.restaurant.deliveryFee : getPlatformPublic().baseDeliveryFee;

      setCartItems([
        {
          item: conflictItem.item,
          restaurantId: targetRestaurantId,
          restaurantName: targetRestaurantName,
          restaurantDeliveryFee: targetDeliveryFee,
          quantity: conflictItem.quantity,
        },
      ]);
    }
    setConflictItem(null);
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCartItems(prev =>
      prev
        .map(ci => {
          if (ci.item.id === itemId) {
            const newQty = ci.quantity + delta;
            return newQty > 0 ? { ...ci, quantity: newQty } : null;
          }
          return ci;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (itemId: string) => {
    setCartItems(prev => prev.filter(ci => ci.item.id !== itemId));
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const syncCartWithMenu = (): { changed: boolean; removed: number } => {
    if (cartItems.length === 0) return { changed: false, removed: 0 };
    const rid = cartItems[0].restaurantId;
    const rest = getStoredRestaurants().find(r => r.id === rid || r.slug === rid);
    if (!rest || !Array.isArray(rest.menu) || rest.menu.length === 0) return { changed: false, removed: 0 };
    const liveFee = typeof rest.deliveryFee === 'number' ? rest.deliveryFee : getPlatformPublic().baseDeliveryFee;
    let changed = false;
    let removed = 0;
    const next: CartItem[] = [];
    for (const ci of cartItems) {
      const baseId = ci.item.baseItemId || ci.item.id;
      const menuItem = rest.menu.find(m => m.id === baseId);
      if (!menuItem || menuItem.available === false) {
        // deleted from the menu, or sold out right now
        removed++;
        changed = true;
        continue;
      }
      let price = menuItem.price;
      if (ci.item.variantLabel) {
        const v = (menuItem.variants || []).find(x => x.label === ci.item.variantLabel);
        if (!v) {
          removed++;
          changed = true;
          continue;
        }
        price = v.price;
      }
      if (price !== ci.item.price || liveFee !== ci.restaurantDeliveryFee) {
        changed = true;
        next.push({ ...ci, item: { ...ci.item, price }, restaurantDeliveryFee: liveFee });
      } else {
        next.push(ci);
      }
    }
    if (changed) setCartItems(next);
    return { changed, removed };
  };

  const itemCount = cartItems.reduce((acc, ci) => acc + ci.quantity, 0);
  const subtotal = cartItems.reduce((acc, ci) => acc + ci.item.price * ci.quantity, 0);
  const total = subtotal > 0 ? subtotal + deliveryFee : 0;

  return (
    <CartContext.Provider
      value={{
        cartItems,
        currentRestaurantId,
        currentRestaurantName,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        itemCount,
        subtotal,
        deliveryFee,
        total,
        isCartOpen,
        setIsCartOpen,
        quickViewItem,
        setQuickViewItem,
        conflictItem,
        resolveConflict,
        syncCartWithMenu,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
