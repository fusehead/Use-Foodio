/**
 * Weekly opening hours -> "is the restaurant open right now?" (Bangladesh time, Asia/Dhaka).
 * Times are stored as text like "10:00 AM" (older / typed values like "22:30" are understood too).
 * A slot that ends before it starts (e.g. 06:00 PM - 02:00 AM) runs past midnight into the next day.
 */
import type { WeeklyOpeningHours } from '../types';

const DAYS: WeeklyOpeningHours['day'][] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "10:30 PM" / "22:30" / "10 PM" -> minutes since midnight, or null if it can not be read */
export function parseTime(text: string): number | null {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*([AaPp][Mm])?\s*$/.exec(text || '');
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  const ap = m[3]?.toUpperCase();
  if (min > 59) return null;
  if (ap) {
    if (h < 1 || h > 12) return null;
    if (ap === 'AM') h = h === 12 ? 0 : h;
    else h = h === 12 ? 12 : h + 12;
  } else if (h > 23) return null;
  return h * 60 + min;
}

export const formatTime = (mins: number): string => {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const ap = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ap}`;
};

/** stored text -> value for <input type="time"> ("HH:MM") */
export function to24h(text: string): string {
  const t = parseTime(text);
  if (t === null) return '';
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}
/** value of <input type="time"> -> stored text ("10:30 PM") */
export function from24h(value: string): string {
  const t = parseTime(value);
  return t === null ? '' : formatTime(t);
}

/** Bangladesh day + minutes since midnight for a moment */
function dhakaParts(now: Date): { dayIndex: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Dhaka', weekday: 'long', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(now);
  const weekday = parts.find(p => p.type === 'weekday')?.value || 'Sunday';
  const hour = Number(parts.find(p => p.type === 'hour')?.value || 0) % 24;
  const minute = Number(parts.find(p => p.type === 'minute')?.value || 0);
  return { dayIndex: Math.max(0, DAYS.indexOf(weekday as WeeklyOpeningHours['day'])), minutes: hour * 60 + minute };
}

function slotsOf(weekly: WeeklyOpeningHours[], dayIndex: number): { open: number; close: number }[] {
  const day = weekly.find(d => d.day === DAYS[dayIndex]);
  if (!day || !day.isOpen) return [];
  return day.slots
    .map(s => ({ open: parseTime(s.open), close: parseTime(s.close) }))
    .filter((s): s is { open: number; close: number } => s.open !== null && s.close !== null && s.open !== s.close);
}

export interface ScheduleState {
  open: boolean;
  /** e.g. "Opens today at 11:00 AM" when closed */
  nextOpenText?: string;
}

export function scheduleState(weekly: WeeklyOpeningHours[] | undefined, now: Date = new Date()): ScheduleState {
  if (!weekly || weekly.length === 0) return { open: true };
  const { dayIndex, minutes } = dhakaParts(now);

  // open now? (today's slots, and yesterday's slots that run past midnight)
  for (const s of slotsOf(weekly, dayIndex)) {
    if (s.close > s.open ? minutes >= s.open && minutes < s.close : minutes >= s.open) return { open: true };
  }
  const yesterday = (dayIndex + 6) % 7;
  for (const s of slotsOf(weekly, yesterday)) {
    if (s.close < s.open && minutes < s.close) return { open: true };
  }

  // when does it open next? (look at the next 7 days)
  for (let add = 0; add < 8; add++) {
    const idx = (dayIndex + add) % 7;
    const starts = slotsOf(weekly, idx)
      .map(s => s.open)
      .filter(o => add > 0 || o > minutes)
      .sort((a, b) => a - b);
    if (starts.length > 0) {
      const when = add === 0 ? 'today' : add === 1 ? 'tomorrow' : DAYS[idx];
      return { open: false, nextOpenText: `Opens ${when} at ${formatTime(starts[0])}` };
    }
  }
  return { open: false, nextOpenText: 'Closed' };
}

/** Short text for the restaurant page, e.g. "10:00 AM - 10:30 PM (Daily)" */
export function summarizeHours(weekly: WeeklyOpeningHours[]): string {
  const openDays = weekly.filter(d => d.isOpen && d.slots.length > 0);
  if (openDays.length === 0) return 'Closed';
  const key = (d: WeeklyOpeningHours) => d.slots.map(s => `${s.open} - ${s.close}`).join(', ');
  const first = key(openDays[0]);
  if (openDays.every(d => key(d) === first)) {
    return `${first}${openDays.length === 7 ? ' (Daily)' : ` (${openDays.map(d => d.day.slice(0, 3)).join(', ')})`}`;
  }
  return 'Hours vary by day';
}

/** Problems with a schedule the owner is about to save (empty list = fine) */
export function validateHours(weekly: WeeklyOpeningHours[]): string[] {
  const problems: string[] = [];
  weekly.forEach(d => {
    if (!d.isOpen) return;
    d.slots.forEach(s => {
      const o = parseTime(s.open);
      const c = parseTime(s.close);
      if (o === null || c === null) problems.push(`${d.day}: please pick both an opening and a closing time.`);
      else if (o === c) problems.push(`${d.day}: opening and closing time can not be the same.`);
    });
  });
  return problems;
}
