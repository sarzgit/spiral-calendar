import assert from 'node:assert/strict';
import test from 'node:test';
import type { Subscription } from '../types.ts';
import {
  addMonths,
  annualizedTotal,
  buildCalendarGrid,
  computeCurlMetrics,
  formatCurrency,
  getEffectiveBillingDay,
  getMonthOccurrences,
  sortOccurrences,
  summarizeMonth,
} from './calendar.ts';

const SAMPLE: Subscription[] = [
  { id: 'notion', name: 'Notion', price: 12, billingDay: 2, cycle: 'monthly', icon: 'notion', color: '#111111', rotation: -7 },
  { id: 'google-one', name: 'Google One', price: 2.99, billingDay: 6, cycle: 'monthly', icon: 'google-one', color: '#ffffff', rotation: 7 },
  { id: 'spotify', name: 'Spotify', price: 12.99, billingDay: 26, cycle: 'monthly', icon: 'spotify', color: '#1ed760', rotation: -6 },
  { id: 'figma', name: 'Figma', price: 16, billingDay: 27, cycle: 'monthly', icon: 'figma', color: '#1e1e1e', rotation: 6 },
  { id: 'dropbox', name: 'Dropbox', price: 11.99, billingDay: 29, cycle: 'monthly', icon: 'dropbox', color: '#0061ff', rotation: -5 },
  { id: 'netflix', name: 'Netflix', price: 17.99, billingDay: 31, cycle: 'monthly', icon: 'netflix', color: '#000000', rotation: 5 },
];

test('December 2026 to January 2027 matches expected totals', () => {
  const today = new Date(2026, 11, 25); // Dec 25, 2026
  const decOccurrences = getMonthOccurrences(SAMPLE, 2026, 11, today);
  const decSummary = summarizeMonth(decOccurrences, { year: 2026, month: 11 }, today);

  assert.equal(decSummary.paidCount, 2);
  assert.equal(decSummary.remainingCount, 4);
  assert.equal(formatCurrency(decSummary.heroAmount), '$58.97');
  assert.equal(decSummary.heroLabel, 'Remaining this month');

  const janOccurrences = getMonthOccurrences(SAMPLE, 2027, 0, today);
  const janSummary = summarizeMonth(janOccurrences, { year: 2027, month: 0 }, today);

  assert.equal(janSummary.count, 6);
  assert.equal(formatCurrency(janSummary.heroAmount), '$73.96');
  assert.equal(janSummary.heroLabel, 'Due in January');
});

test('Month-end billing days clamp cleanly in February', () => {
  const sub = SAMPLE.find((s) => s.id === 'netflix')!;
  assert.equal(getEffectiveBillingDay(sub, 2027, 1), 28);
  assert.equal(getEffectiveBillingDay(sub, 2028, 1), 29);
});

test('Calendar grid uses Monday-first rows and aligns December 2026', () => {
  const today = new Date(2026, 11, 25);
  const grid = buildCalendarGrid(2026, 11, SAMPLE, today);
  assert.equal(grid.length, 35);
  assert.equal(grid[0].day, 30);
  assert.equal(grid[0].inCurrentMonth, false);
  assert.equal(grid[1].day, 1);
  assert.equal(grid[1].inCurrentMonth, true);
  assert.equal(grid[25].isToday, true);
  assert.equal(grid[25].day, 25);
});

test('addMonths wraps cleanly across year boundaries', () => {
  assert.deepEqual(addMonths({ year: 2026, month: 11 }, 1), { year: 2027, month: 0 });
  assert.deepEqual(addMonths({ year: 2027, month: 0 }, -1), { year: 2026, month: 11 });
});

test('Sorting and paid overrides behave deterministically', () => {
  const today = new Date(2026, 11, 25);
  const occurrences = getMonthOccurrences(SAMPLE, 2026, 11, today, { '2026-12:spotify': true });
  const spotify = occurrences.find((o) => o.subscription.id === 'spotify')!;
  assert.equal(spotify.isPaid, true);

  const byPrice = sortOccurrences(occurrences, 'price-desc');
  assert.equal(byPrice[0].subscription.id, 'netflix');
  assert.equal(byPrice[byPrice.length - 1].subscription.id, 'google-one');
});

test('Yearly subscriptions count only in their billing month and once annually', () => {
  const subs: Subscription[] = [
    ...SAMPLE,
    {
      id: 'github',
      name: 'GitHub Pro',
      price: 48,
      billingDay: 10,
      billingMonth: 3,
      cycle: 'yearly',
      icon: 'github',
      color: '#18181b',
      rotation: 0,
    },
  ];
  assert.equal(getEffectiveBillingDay(subs[6], 2027, 0), null);
  assert.equal(getEffectiveBillingDay(subs[6], 2027, 3), 10);
  assert.equal(annualizedTotal(subs), 73.96 * 12 + 48);
});

test('Curl metrics stay bounded across animation progress', () => {
  const start = computeCurlMetrics(0);
  const mid = computeCurlMetrics(0.5);
  const end = computeCurlMetrics(1);

  assert.equal(start.rollPos, 0);
  assert.equal(start.alpha, 1);
  assert.ok(mid.rollPos > 0.4 && mid.rollPos < 0.9);
  assert.ok(mid.radiusRatio > start.radiusRatio);
  assert.ok(mid.shadowAlpha > 0);
  assert.equal(end.alpha, 0);

  // Guard against midpoint discontinuities across the entire travel range
  let prev = computeCurlMetrics(0);
  for (let i = 1; i <= 100; i++) {
    const curr = computeCurlMetrics(i / 100);
    assert.ok(curr.rollPos >= prev.rollPos, `rollPos regressed at ${i}`);
    assert.ok(curr.rollPos - prev.rollPos < 0.05, `rollPos jumped at ${i}`);
    prev = curr;
  }
});
