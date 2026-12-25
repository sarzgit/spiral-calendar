export type BillingCycle = 'monthly' | 'yearly';

export type BuiltInIcon =
  | 'notion'
  | 'google-one'
  | 'spotify'
  | 'figma'
  | 'dropbox'
  | 'netflix'
  | 'icloud'
  | 'openai'
  | 'github'
  | 'youtube'
  | 'linear'
  | 'custom';

export type SortMode = 'date' | 'price-desc' | 'price-asc' | 'name';

export type ThemeMode = 'light' | 'dark';

export interface Subscription {
  id: string;
  name: string;
  price: number;
  billingDay: number; // 1-31, clamped to the month length
  billingMonth?: number; // 0-11, used for yearly subscriptions
  cycle: BillingCycle;
  icon: BuiltInIcon;
  color: string;
  rotation: number; // sticker tilt in degrees
  category?: string;
}

export interface MonthKey {
  year: number;
  month: number; // 0-11
}

export interface CalendarOccurrence {
  subscription: Subscription;
  date: Date;
  day: number;
  isPaid: boolean;
  isToday: boolean;
}

export interface CalendarDayCell {
  date: Date;
  year: number;
  month: number;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  occurrences: CalendarOccurrence[];
}

export interface MonthSummary {
  heroAmount: number;
  heroLabel: string;
  total: number;
  paidTotal: number;
  remainingTotal: number;
  count: number;
  paidCount: number;
  remainingCount: number;
}
