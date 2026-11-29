import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from './AuthContext';

interface FavoritesContextType {
  favorites: string[];
  toggleFavorite: (restaurantId: string) => void;
  isFavorite: (restaurantId: string) => boolean;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

// Two demo restaurants that older versions of the app added to everybody's favourites. Nobody chose them.
const OLD_DEMO_DEFAULTS = ['narsingdi-burger-house', 'sultans-kitchen'];

// Each customer account keeps its own favourites (a shared phone no longer mixes them up)
const keyFor = (uid?: string | null) => (uid ? `foodio_favorites_${uid}` : 'foodio_favorites_guest');

const clean = (arr: unknown): string[] =>
  Array.isArray(arr) ? arr.filter((id: unknown): id is string => typeof id === 'string' && !OLD_DEMO_DEFAULTS.includes(id)) : [];

const load = (key: string): string[] => {
  try {
    const raw = localStorage.getItem(key);
    return clean(raw ? JSON.parse(raw) : []);
  } catch {
    return [];
  }
};

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const key = keyFor(user?.id);

  const [state, setState] = useState<{ key: string; list: string[] }>(() => ({ key, list: load(key) }));
  // Another account logged in on this phone: switch to that account's own list
  if (state.key !== key) setState({ key, list: load(key) });
  const favorites = state.key === key ? state.list : [];

  // ---- Firebase sync: favourites live on the customer's account, so every phone/browser shows the same list ----
  const syncedUid = useRef<string | null>(null);
  const lastRemote = useRef<string>('');

  useEffect(() => {
    const uid = user?.id;
    syncedUid.current = null;
    lastRemote.current = '';
    if (!uid) return;
    const ref = doc(db, 'users', uid);
    let first = true;
    const unsub = onSnapshot(
      ref,
      snap => {
        if (snap.metadata.hasPendingWrites) return; // our own change, already applied
        const remote = clean(snap.data()?.favorites);
        if (first) {
          first = false;
          // first load after login: keep what this phone already had AND what the account has saved
          const merged = Array.from(new Set([...remote, ...load(keyFor(uid))]));
          lastRemote.current = JSON.stringify(remote);
          syncedUid.current = uid;
          if (JSON.stringify(merged) !== lastRemote.current) {
            lastRemote.current = JSON.stringify(merged);
            setDoc(ref, { favorites: merged }, { merge: true }).catch(() => {});
          }
          setState({ key: keyFor(uid), list: merged });
          return;
        }
        // changed from another device
        const json = JSON.stringify(remote);
        if (json !== lastRemote.current) {
          lastRemote.current = json;
          setState({ key: keyFor(uid), list: remote });
        }
      },
      err => console.warn('Favorites sync:', err)
    );
    return unsub;
  }, [user?.id]);

  useEffect(() => {
    try {
      localStorage.setItem(state.key, JSON.stringify(state.list));
    } catch {
      // storage unavailable
    }
    // push local changes (heart tapped) to the account
    const uid = user?.id;
    if (!uid || syncedUid.current !== uid || state.key !== keyFor(uid)) return;
    const json = JSON.stringify(state.list);
    if (json === lastRemote.current) return;
    lastRemote.current = json;
    setDoc(doc(db, 'users', uid), { favorites: state.list }, { merge: true }).catch(err => console.warn('Could not save favourites:', err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const toggleFavorite = (restaurantId: string) => {
    setState(prev => ({
      key: prev.key,
      list: prev.list.includes(restaurantId) ? prev.list.filter(id => id !== restaurantId) : [...prev.list, restaurantId],
    }));
  };

  const isFavorite = (restaurantId: string) => favorites.includes(restaurantId);

  return (
    <FavoritesContext.Provider value={{ favorites, toggleFavorite, isFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
};
