import type {
  CalendarDayCell,
  CalendarOccurrence,
  MonthKey,
  MonthSummary,
  SortMode,
  Subscription,
} from '../types.ts';
import { getBloodCore } from './bloodWasm.ts';

export const WEEKDAYS_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const FULL_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export function daysInMonth(year: number, month: number): number {
  const blood = getBloodCore();
  if (blood) return blood.sc_days_in_month(year, month);
  return new Date(year, month + 1, 0).getDate();
}

export function addMonths(base: MonthKey, delta: number): MonthKey {
  const blood = getBloodCore();
  const total = blood
    ? blood.sc_add_months_pack(base.year, base.month, delta)
    : base.year * 12 + base.month + delta;
  const year = Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12;
  return { year, month };
}

export function compareMonths(a: MonthKey, b: MonthKey): number {
  return a.year * 12 + a.month - (b.year * 12 + b.month);
}

export function monthKeyString(key: MonthKey): string {
  return `${key.year}-${String(key.month + 1).padStart(2, '0')}`;
}

export function paidOverrideKey(monthKey: MonthKey, subscriptionId: string): string {
  return `${monthKeyString(monthKey)}:${subscriptionId}`;
}

export function sameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isSameMonth(date: Date, year: number, month: number): boolean {
  return date.getFullYear() === year && date.getMonth() === month;
}

export function getEffectiveBillingDay(subscription: Subscription, year: number, month: number): number | null {
  const blood = getBloodCore();
  if (blood) {
    const day = blood.sc_effective_billing_day(
      Math.round(subscription.billingDay),
      subscription.cycle === 'yearly' ? 1 : 0,
      subscription.billingMonth ?? 0,
      year,
      month,
    );
    return day === 0 ? null : day;
  }
  if (subscription.cycle === 'yearly') {
    const targetMonth = subscription.billingMonth ?? 0;
    if (targetMonth !== month) return null;
  }
  const maxDay = daysInMonth(year, month);
  return Math.min(Math.max(1, Math.round(subscription.billingDay)), maxDay);
}

export function isOccurrencePaid(
  subscription: Subscription,
  occurrenceDate: Date,
  today: Date,
  paidOverrides: Record<string, boolean>,
): boolean {
  const key = paidOverrideKey(
    { year: occurrenceDate.getFullYear(), month: occurrenceDate.getMonth() },
    subscription.id,
  );
  if (key in paidOverrides) {
    return paidOverrides[key];
  }
  const occStart = new Date(
    occurrenceDate.getFullYear(),
    occurrenceDate.getMonth(),
    occurrenceDate.getDate(),
  ).getTime();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return occStart < todayStart;
}

export function getMonthOccurrences(
  subscriptions: Subscription[],
  year: number,
  month: number,
  today: Date,
  paidOverrides: Record<string, boolean> = {},
): CalendarOccurrence[] {
  const items: CalendarOccurrence[] = [];
  for (const subscription of subscriptions) {
    const day = getEffectiveBillingDay(subscription, year, month);
    if (day === null) continue;
    const date = new Date(year, month, day);
    items.push({
      subscription,
      date,
      day,
      isPaid: isOccurrencePaid(subscription, date, today, paidOverrides),
      isToday: sameCalendarDay(date, today),
    });
  }
  return items.sort((a, b) => a.day - b.day || a.subscription.name.localeCompare(b.subscription.name));
}

export function buildCalendarGrid(
  year: number,
  month: number,
  subscriptions: Subscription[],
  today: Date,
  paidOverrides: Record<string, boolean> = {},
): CalendarDayCell[] {
  const blood = getBloodCore();
  const startOffset = blood
    ? blood.sc_grid_start_offset(year, month)
    : (new Date(year, month, 1).getDay() + 6) % 7;
  const totalInMonth = daysInMonth(year, month);
  const totalCells = blood
    ? blood.sc_grid_cell_count(year, month)
    : Math.ceil((startOffset + totalInMonth) / 7) * 7;

  const monthOccurrences = getMonthOccurrences(subscriptions, year, month, today, paidOverrides);
  const byDay = new Map<number, CalendarOccurrence[]>();
  for (const occ of monthOccurrences) {
    const existing = byDay.get(occ.day);
    if (existing) {
      existing.push(occ);
    } else {
      byDay.set(occ.day, [occ]);
    }
  }

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const date = new Date(year, month, i - startOffset + 1);
    const inCurrentMonth = isSameMonth(date, year, month);
    const day = date.getDate();
    cells.push({
      date,
      year: date.getFullYear(),
      month: date.getMonth(),
      day,
      inCurrentMonth,
      isToday: sameCalendarDay(date, today),
      occurrences: inCurrentMonth ? (byDay.get(day) ?? []) : [],
    });
  }

  return cells;
}

export function summarizeMonth(
  occurrences: CalendarOccurrence[],
  viewMonth: MonthKey,
  today: Date,
): MonthSummary {
  const currentMonth: MonthKey = { year: today.getFullYear(), month: today.getMonth() };
  const relation = compareMonths(viewMonth, currentMonth);

  let total = 0;
  let paidTotal = 0;
  let remainingTotal = 0;
  let paidCount = 0;
  let remainingCount = 0;

  for (const occ of occurrences) {
    const price = occ.subscription.price;
    total += price;
    if (occ.isPaid) {
      paidTotal += price;
      paidCount += 1;
    } else {
      remainingTotal += price;
      remainingCount += 1;
    }
  }

  total = roundCurrency(total);
  paidTotal = roundCurrency(paidTotal);
  remainingTotal = roundCurrency(remainingTotal);

  if (relation === 0) {
    return {
      heroAmount: remainingTotal,
      heroLabel: 'Remaining this month',
      total,
      paidTotal,
      remainingTotal,
      count: occurrences.length,
      paidCount,
      remainingCount,
    };
  }

  if (relation > 0) {
    return {
      heroAmount: remainingTotal,
      heroLabel: `Due in ${MONTH_NAMES[viewMonth.month]}`,
      total,
      paidTotal,
      remainingTotal,
      count: occurrences.length,
      paidCount,
      remainingCount,
    };
  }

  return {
    heroAmount: paidTotal > 0 ? paidTotal : total,
    heroLabel: `Paid in ${MONTH_NAMES[viewMonth.month]}`,
    total,
    paidTotal,
    remainingTotal,
    count: occurrences.length,
    paidCount,
    remainingCount,
  };
}

export function roundCurrency(value: number): number {
  const blood = getBloodCore();
  if (blood) {
    return Number(blood.sc_round_cents(value)) / 100;
  }
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(roundCurrency(value));
}

export function formatOccurrenceDate(date: Date, today: Date): string {
  const targetStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const diffDays = Math.round((targetStart - todayStart) / 86_400_000);
  const shortLabel = `${SHORT_MONTH_NAMES[date.getMonth()]} ${date.getDate()}`;

  if (diffDays === 0) return `Today, ${shortLabel}`;
  if (diffDays === 1) return `Tomorrow, ${shortLabel}`;
  if (diffDays === -1) return `Yesterday, ${shortLabel}`;
  return `${FULL_WEEKDAYS[date.getDay()]}, ${shortLabel}`;
}

export function sortOccurrences(occurrences: CalendarOccurrence[], sort: SortMode): CalendarOccurrence[] {
  const copy = [...occurrences];
  switch (sort) {
    case 'price-desc':
      return copy.sort((a, b) => b.subscription.price - a.subscription.price || a.day - b.day);
    case 'price-asc':
      return copy.sort((a, b) => a.subscription.price - b.subscription.price || a.day - b.day);
    case 'name':
      return copy.sort((a, b) => a.subscription.name.localeCompare(b.subscription.name));
    case 'date':
    default:
      return copy.sort((a, b) => a.day - b.day || a.subscription.name.localeCompare(b.subscription.name));
  }
}

export function annualizedTotal(subscriptions: Subscription[]): number {
  const total = subscriptions.reduce((sum, sub) => {
    return sum + (sub.cycle === 'yearly' ? sub.price : sub.price * 12);
  }, 0);
  return roundCurrency(total);
}

/**
 * Computes cylinder geometry for the vertical page-curl animation at progress t in [0, 1].
 * Exposed separately so the core math is pure and unit-testable.
 */
export interface CurlFrameMetrics {
  /** Normalized fold edge position from bottom (0) to top (1) for forward, or top to bottom for reverse. */
  rollPos: number;
  /** Cylinder radius as a ratio of sheet height. */
  radiusRatio: number;
  /** Subtle page skew/tilt in degrees as the roll lifts off the pad. */
  tiltDeg: number;
  /** Opacity used when the rolled sheet tucks past the spiral rings near the end of a flip. */
  alpha: number;
  /** Shadow strength cast onto the revealed month beneath the roll. */
  shadowAlpha: number;
  /** Perspective horizontal expansion factor while lifting off the calendar pad. */
  widthExpand: number;
}

export function computeCurlMetrics(progress: number): CurlFrameMetrics {
  const blood = getBloodCore();
  if (blood) {
    return {
      rollPos: blood.sc_curl_roll_pos(progress),
      radiusRatio: blood.sc_curl_radius_ratio(progress),
      tiltDeg: blood.sc_curl_tilt_deg(progress),
      alpha: blood.sc_curl_alpha(progress),
      shadowAlpha: blood.sc_curl_shadow_alpha(progress),
      widthExpand: blood.sc_curl_width_expand(progress),
    };
  }

  const t = Math.max(0, Math.min(1, progress));
  // Smooth C1-continuous ease-in-out blended with a linear lift so motion starts decisively
  const quad = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const eased = quad * 0.76 + t * 0.24;
  const rollPos = Math.min(1.18, eased * 1.16);

  // Cylinder expands as it rolls more paper layers, peaking around mid-to-upper travel
  const bell = Math.sin(Math.min(1, t / 0.88) * Math.PI);
  const radiusRatio = 0.042 + 0.115 * Math.pow(t, 0.72) + 0.032 * bell;

  // Natural slight tilt (left side leads slightly during the peel, levels near the spiral rings)
  const tiltDeg = -2.8 * Math.sin(Math.min(1, t * 1.15) * Math.PI);

  // Fade out only as the roll clears and tucks over the top spiral rings
  const alpha = t >= 1 ? 0 : t < 0.8 ? 1 : Math.max(0, 1 - (t - 0.8) / 0.2);

  // Cast shadow strengthens quickly when lifting and softens once high past the sheet
  const shadowAlpha = Math.sin(Math.min(1, t * 1.05) * Math.PI) * 0.24;

  const widthExpand = 1 + Math.sin(t * Math.PI) * 0.046;

  return { rollPos, radiusRatio, tiltDeg, alpha, shadowAlpha, widthExpand };
}
