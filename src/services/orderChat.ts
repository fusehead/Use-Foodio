/**
 * Customer <-> rider chat for one order (Firestore).
 *
 * Messages live in `orders/{orderId}/messages/{autoId}`:
 *   { senderRole: 'customer' | 'rider', senderUid, senderName, text, createdAt }
 *
 * Chat opens as soon as a rider is assigned to the order (orders/{id}.riderId is set) and closes when the
 * order is delivered or cancelled. Firestore rules (firestore.rules) only let THIS order's customer and
 * THIS order's rider read / write the thread - nobody else, and messages can't be edited afterwards.
 */
import { addDoc, collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { auth, db, ORDERS_COLLECTION } from './firebase';

export type ChatRole = 'customer' | 'rider';

export interface ChatMessage {
  id: string;
  senderRole: ChatRole;
  senderUid: string;
  senderName: string;
  text: string;
  createdAt: number;
}

export const CHAT_MAX_LENGTH = 300;

export const CUSTOMER_QUICK_REPLIES = ['Where are you now?', 'Please call me when you arrive', 'I am coming out now', 'I am at the gate', 'Please leave it at the door'];
export const RIDER_QUICK_REPLIES = ['I am on my way 🛵', 'I am 5 minutes away', 'I have arrived', 'Please come outside', 'Can you share a landmark?', 'I cannot find the address, please call me'];

export function subscribeChat(orderId: string, onData: (m: ChatMessage[]) => void, onError?: (e: any) => void): () => void {
  try {
    const q = query(collection(db, ORDERS_COLLECTION, orderId, 'messages'), orderBy('createdAt', 'asc'));
    return onSnapshot(
      q,
      snap => onData(snap.docs.map(d => ({ ...(d.data() as any), id: d.id } as ChatMessage))),
      err => {
        console.warn('Chat listener error:', err);
        onError?.(err);
      }
    );
  } catch (e) {
    onError?.(e);
    return () => {};
  }
}

export async function sendChatMessage(orderId: string, role: ChatRole, senderName: string, text: string): Promise<void> {
  const user = auth.currentUser;
  const clean = text.trim().slice(0, CHAT_MAX_LENGTH);
  if (!clean) return;
  if (!user) throw Object.assign(new Error('Please sign in again to chat.'), { code: 'chat/not-signed-in' });
  await addDoc(collection(db, ORDERS_COLLECTION, orderId, 'messages'), {
    senderRole: role,
    senderUid: user.uid,
    senderName: (senderName || (role === 'rider' ? 'Rider' : 'Customer')).slice(0, 80),
    text: clean,
    createdAt: Date.now(),
  });
}

export function chatErrorMessage(e: any): string {
  if (e?.code === 'chat/not-signed-in') return e.message;
  if (e?.code === 'permission-denied') return 'Chat is not available for this order right now.';
  return 'Could not send. Check your internet connection and try again.';
}

/** Short buzz + soft beep when the other person writes (no sound file needed). */
function alertIncoming(playSound: boolean) {
  try { navigator.vibrate?.([120, 60, 120]); } catch { /* not supported */ }
  if (!playSound) return;
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
    setTimeout(() => ctx.close?.(), 600);
  } catch { /* audio blocked */ }
}

const seenKey = (role: ChatRole, orderId: string) => `foodio_chat_seen_${role}_${orderId}`;
const readSeen = (role: ChatRole, orderId: string): number => {
  try {
    return Number(localStorage.getItem(seenKey(role, orderId))) || 0;
  } catch {
    return 0;
  }
};

/**
 * Live thread + unread counter for one order.
 * `enabled` = start listening (a rider is assigned). `open` = the chat panel is on screen (messages count as read).
 */
export function useOrderChat(orderId: string | undefined, role: ChatRole, enabled: boolean, open: boolean) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [seenAt, setSeenAt] = useState(() => (orderId ? readSeen(role, orderId) : 0));
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (!orderId || !enabled) {
      setMessages([]);
      return;
    }
    setSeenAt(readSeen(role, orderId));
    let firstSnapshot = true;
    let knownIds = new Set<string>();
    return subscribeChat(
      orderId,
      m => {
        // buzz for messages that arrive after the first load and were written by the other person
        if (!firstSnapshot) {
          const fresh = m.filter(x => !knownIds.has(x.id) && x.senderRole !== role);
          if (fresh.length) alertIncoming(!openRef.current);
        }
        firstSnapshot = false;
        knownIds = new Set(m.map(x => x.id));
        setMessages(m);
        setError(null);
      },
      e => setError(e?.code === 'permission-denied' ? 'denied' : 'error')
    );
  }, [orderId, role, enabled]);

  const markSeen = useCallback(() => {
    if (!orderId) return;
    const t = Date.now();
    try {
      localStorage.setItem(seenKey(role, orderId), String(t));
    } catch {
      // storage unavailable
    }
    setSeenAt(t);
  }, [orderId, role]);

  // While the panel is open every incoming message is read straight away
  useEffect(() => {
    if (open && messages.length) markSeen();
  }, [open, messages.length, markSeen]);

  const unread = useMemo(
    () => (open ? 0 : messages.filter(m => m.senderRole !== role && m.createdAt > seenAt).length),
    [messages, role, seenAt, open]
  );

  return { messages, unread, error, markSeen };
}
