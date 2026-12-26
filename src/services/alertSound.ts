/**
 * Alert sounds for the restaurant and rider portals (no sound files needed - generated with the Web Audio API).
 *  - Restaurant: loud "ding-dong" repeating every few seconds while an order is waiting to be accepted.
 *  - Rider: rising chime repeating while a delivery request is waiting; it stops by itself as soon as the request is
 *    accepted (by this rider or by any other rider), because the request leaves the list.
 * Phones/browsers only allow sound after the person has touched the screen once; <SoundGate/> asks for that tap if needed.
 */
import { useEffect } from 'react';

export type AlertKind = 'order' | 'dispatch';
export type SoundRole = 'partner' | 'rider' | 'admin';

const prefKey = (role: SoundRole) => `foodio_sound_${role}`;

export function isSoundOn(role: SoundRole): boolean {
  try {
    return localStorage.getItem(prefKey(role)) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundOn(role: SoundRole, on: boolean): void {
  try {
    localStorage.setItem(prefKey(role), on ? 'on' : 'off');
  } catch {
    // storage unavailable
  }
}

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    return ctx;
  } catch {
    return null;
  }
}

export function isAudioLocked(): boolean {
  const c = getCtx();
  return !c || c.state !== 'running';
}

/** Call from a tap/click. */
export async function unlockAudio(): Promise<void> {
  const c = getCtx();
  if (!c) return;
  try {
    if (c.state !== 'running') await c.resume();
    // tiny silent blip so iOS/Android mark the context as started
    const o = c.createOscillator();
    const g = c.createGain();
    g.gain.value = 0.0001;
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + 0.02);
  } catch {
    // ignore
  }
}

if (typeof window !== 'undefined') {
  const once = () => {
    unlockAudio();
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(e => window.removeEventListener(e, once));
  };
  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(e => window.addEventListener(e, once, { passive: true }));
}

function tone(c: AudioContext, freq: number, start: number, dur: number, vol: number, type: OscillatorType) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(c.destination);
  o.start(start);
  o.stop(start + dur + 0.05);
}

export function playAlert(kind: AlertKind): void {
  const c = getCtx();
  if (!c || c.state !== 'running') return;
  const t = c.currentTime + 0.02;
  if (kind === 'order') {
    // ding-dong x2 (restaurant kitchen)
    [0, 0.9].forEach(off => {
      tone(c, 988, t + off, 0.4, 0.55, 'triangle');
      tone(c, 740, t + off + 0.35, 0.5, 0.55, 'triangle');
    });
  } else {
    // rising 3-note chime (rider)
    [660, 880, 1175].forEach((f, i) => tone(c, f, t + i * 0.18, 0.35, 0.5, 'sine'));
  }
  try {
    navigator.vibrate?.(kind === 'order' ? [300, 150, 300] : [200, 100, 200]);
  } catch {
    // vibration not supported
  }
}

/** Rings now and every `intervalMs` while `active` is true; stops the moment it becomes false. */
export function useRepeatingAlert(active: boolean, kind: AlertKind, role: SoundRole, intervalMs = 6000, canRing?: () => boolean): void {
  useEffect(() => {
    if (!active) return;
    const ring = () => {
      if (canRing && !canRing()) return; // e.g. a request nobody took for a long time: stop ringing, keep it silent in the list
      if (isSoundOn(role)) playAlert(kind);
    };
    ring();
    const t = setInterval(ring, intervalMs);
    return () => clearInterval(t);
  }, [active, kind, role, intervalMs]);
}
