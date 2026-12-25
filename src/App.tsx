import { useEffect, useMemo, useRef, useState } from 'react';
import { InfoSheet } from './components/InfoSheet.tsx';
import { OdometerAmount } from './components/OdometerAmount.tsx';
import { ServiceIcon } from './components/ServiceIcon.tsx';
import { SpiralCalendar } from './components/SpiralCalendar.tsx';
import { SubscriptionSheet } from './components/SubscriptionSheet.tsx';
import { DEFAULT_SUBSCRIPTIONS } from './data/subscriptions.ts';
import type { CalendarOccurrence, MonthKey, SortMode, Subscription, ThemeMode } from './types.ts';
import {
  compareMonths,
  formatCurrency,
  formatOccurrenceDate,
  getMonthOccurrences,
  sortOccurrences,
  summarizeMonth,
} from './utils/calendar.ts';

const STORAGE_SUBS = 'spiral-calendar:subscriptions:v1';
const STORAGE_PAID = 'spiral-calendar:paid-overrides:v1';
const STORAGE_THEME = 'spiral-calendar:theme:v1';
const STORAGE_ZOOM = 'spiral-calendar:cinema-zoom:v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const today = useMemo(() => new Date(), []);
  const currentMonth = useMemo<MonthKey>(
    () => ({ year: today.getFullYear(), month: today.getMonth() }),
    [today],
  );

  const [subscriptions, setSubscriptions] = useState<Subscription[]>(() =>
    loadJson<Subscription[]>(STORAGE_SUBS, DEFAULT_SUBSCRIPTIONS),
  );
  const [paidOverrides, setPaidOverrides] = useState<Record<string, boolean>>(() =>
    loadJson<Record<string, boolean>>(STORAGE_PAID, {}),
  );
  const [theme, setTheme] = useState<ThemeMode>(() =>
    loadJson<ThemeMode>(STORAGE_THEME, 'light'),
  );
  const [cinemaZoom, setCinemaZoom] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_ZOOM, false),
  );

  const [viewMonth, setViewMonth] = useState<MonthKey>(currentMonth);
  const [displayMonth, setDisplayMonth] = useState<MonthKey>(currentMonth);
  const [sortMode, setSortMode] = useState<SortMode>('date');
  const [isFlipping, setIsFlipping] = useState(false);

  const [infoOpen, setInfoOpen] = useState(false);
  const [sheetState, setSheetState] = useState<{
    open: boolean;
    mode: 'add' | 'edit';
    occurrence: CalendarOccurrence | null;
  }>({ open: false, mode: 'add', occurrence: null });

  const summaryTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SUBS, JSON.stringify(subscriptions));
    } catch {
      // Ignore storage quota errors
    }
  }, [subscriptions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PAID, JSON.stringify(paidOverrides));
    } catch {
      // Ignore storage quota errors
    }
  }, [paidOverrides]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0e0f12' : '#f5f5f4');
    }
    try {
      localStorage.setItem(STORAGE_THEME, JSON.stringify(theme));
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ZOOM, JSON.stringify(cinemaZoom));
    } catch {
      // Ignore
    }
  }, [cinemaZoom]);

  useEffect(() => {
    return () => {
      if (summaryTimerRef.current !== null) {
        window.clearTimeout(summaryTimerRef.current);
      }
    };
  }, []);

  const handleChangeMonth = (next: MonthKey) => {
    setViewMonth(next);
    if (summaryTimerRef.current !== null) {
      window.clearTimeout(summaryTimerRef.current);
    }
    // Choreograph the odometer roll right after the curling sheet clears the spiral rings
    summaryTimerRef.current = window.setTimeout(() => {
      setDisplayMonth(next);
      summaryTimerRef.current = null;
    }, 460);
  };

  const viewOccurrences = useMemo(
    () => getMonthOccurrences(subscriptions, viewMonth.year, viewMonth.month, today, paidOverrides),
    [subscriptions, viewMonth, today, paidOverrides],
  );

  const displayOccurrences = useMemo(
    () => getMonthOccurrences(subscriptions, displayMonth.year, displayMonth.month, today, paidOverrides),
    [subscriptions, displayMonth, today, paidOverrides],
  );

  const summary = useMemo(
    () => summarizeMonth(displayOccurrences, displayMonth, today),
    [displayOccurrences, displayMonth, today],
  );

  const activeMonthRelation = compareMonths(displayMonth, currentMonth);
  const upcomingItems = useMemo(() => {
    const base =
      activeMonthRelation === 0
        ? displayOccurrences.filter((o) => !o.isPaid)
        : displayOccurrences;
    return sortOccurrences(base, sortMode);
  }, [displayOccurrences, activeMonthRelation, sortMode]);

  const listHeading =
    activeMonthRelation < 0 ? 'Paid' : 'Upcoming';

  const handleSaveSubscription = (sub: Subscription) => {
    setSubscriptions((prev) => {
      const exists = prev.some((s) => s.id === sub.id);
      if (exists) {
        return prev.map((s) => (s.id === sub.id ? sub : s));
      }
      return [...prev, sub];
    });
  };

  const handleDeleteSubscription = (id: string) => {
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleTogglePaid = (key: string, nextPaid: boolean) => {
    setPaidOverrides((prev) => ({ ...prev, [key]: nextPaid }));
  };

  const handleResetDemo = () => {
    setSubscriptions(DEFAULT_SUBSCRIPTIONS);
    setPaidOverrides({});
    setViewMonth(currentMonth);
    setDisplayMonth(currentMonth);
  };

  const jumpToCurrentMonth = () => {
    if (compareMonths(viewMonth, currentMonth) === 0) return;
    setViewMonth(currentMonth);
    setDisplayMonth(currentMonth);
  };

  const nowTime = `${today.getHours() % 12 || 12}:${String(today.getMinutes()).padStart(2, '0')}`;

  return (
    <div className="app-viewport">
      <div className={`device-frame ${cinemaZoom && isFlipping ? 'is-cinema-active' : ''}`}>
        {/* Subtle phone status bar shown only on framed desktop layout */}
        <div className="status-bar" aria-hidden="true">
          <span className="status-time">{nowTime}</span>
          <div className="status-icons">
            <svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor">
              <rect x="0" y="7" width="2.8" height="4" rx="0.8" />
              <rect x="4.2" y="4.8" width="2.8" height="6.2" rx="0.8" />
              <rect x="8.4" y="2.4" width="2.8" height="8.6" rx="0.8" />
              <rect x="12.6" y="0" width="2.8" height="11" rx="0.8" />
            </svg>
            <svg width="15" height="11" viewBox="0 0 16 12" fill="none">
              <path d="M1 4.2C4.8 0.8 11.2 0.8 15 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M3.6 7C6 4.8 10 4.8 12.4 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="8" cy="10" r="1.4" fill="currentColor" />
            </svg>
            <svg width="24" height="11" viewBox="0 0 24 11" fill="none">
              <rect x="0.6" y="0.8" width="20" height="9.4" rx="2.6" stroke="currentColor" strokeOpacity="0.4" />
              <rect x="2.2" y="2.4" width="16.8" height="6.2" rx="1.4" fill="currentColor" />
              <path d="M22 3.8v3.4c.7-.2 1.2-.9 1.2-1.7s-.5-1.5-1.2-1.7z" fill="currentColor" fillOpacity="0.45" />
            </svg>
          </div>
        </div>

        <header className="top-nav">
          <button
            type="button"
            className="nav-icon-btn"
            onClick={jumpToCurrentMonth}
            aria-label="Back to current month"
            title={compareMonths(viewMonth, currentMonth) === 0 ? 'Current month' : 'Jump to current month'}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M11.2 4L6.2 9l5 5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <h1 className="top-nav-title">Subscriptions</h1>
          <button
            type="button"
            className="nav-icon-btn"
            onClick={() => setInfoOpen(true)}
            aria-label="Summary and settings"
          >
            <svg width="19" height="19" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.45" />
              <path d="M10 9.1v4.2" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
              <circle cx="10" cy="6.6" r="0.95" fill="currentColor" />
            </svg>
          </button>
        </header>

        <main className="screen-content">
          <OdometerAmount value={summary.heroAmount} label={summary.heroLabel} />

          <SpiralCalendar
            viewMonth={viewMonth}
            subscriptions={subscriptions}
            today={today}
            paidOverrides={paidOverrides}
            theme={theme}
            cinemaZoom={cinemaZoom}
            onChangeMonth={(next) => handleChangeMonth(next)}
            onSelectOccurrence={(occ) =>
              setSheetState({ open: true, mode: 'edit', occurrence: occ })
            }
            onFlipActiveChange={setIsFlipping}
          />

          <section className="upcoming-section" aria-label={listHeading}>
            <div className="upcoming-header">
              <h2>{listHeading}</h2>
              <div className="upcoming-controls">
                <div className="sort-select-wrap">
                  <select
                    className="sort-select"
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    aria-label="Sort subscriptions"
                  >
                    <option value="date">By date</option>
                    <option value="price-desc">Highest</option>
                    <option value="price-asc">Lowest</option>
                    <option value="name">Name</option>
                  </select>
                  <svg className="sort-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <button
                  type="button"
                  className="add-pill-btn"
                  onClick={() => setSheetState({ open: true, mode: 'add', occurrence: null })}
                  aria-label="Add subscription"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M7 2.5v9M2.5 7h9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="upcoming-list" key={`${displayMonth.year}-${displayMonth.month}-${sortMode}`}>
              {upcomingItems.length === 0 ? (
                <div className="empty-list">
                  <span>{viewOccurrences.length > 0 && activeMonthRelation === 0 ? 'All paid for this month.' : 'No subscriptions.'}</span>
                </div>
              ) : (
                upcomingItems.map((occ) => (
                  <button
                    key={`${occ.subscription.id}-${occ.day}`}
                    type="button"
                    className="sub-row"
                    onClick={() =>
                      setSheetState({ open: true, mode: 'edit', occurrence: occ })
                    }
                  >
                    <ServiceIcon
                      icon={occ.subscription.icon}
                      name={occ.subscription.name}
                      color={occ.subscription.color}
                      size={36}
                    />
                    <div className="sub-row-text">
                      <span className="sub-name">{occ.subscription.name}</span>
                      <span className="sub-date">
                        {formatOccurrenceDate(occ.date, today)}
                      </span>
                    </div>
                    <span className="sub-price">{formatCurrency(occ.subscription.price)}</span>
                  </button>
                ))
              )}
            </div>
          </section>
        </main>

        <div className="home-indicator" aria-hidden="true" />
      </div>

      {/* Desktop quick theme switch outside the phone frame */}
      <div className="stage-controls">
        <button
          type="button"
          className="stage-chip"
          onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
        >
          {theme === 'light' ? 'Dark mode' : 'Light mode'}
        </button>
        <button
          type="button"
          className="stage-chip"
          onClick={() => setCinemaZoom((prev) => !prev)}
          aria-pressed={cinemaZoom}
        >
          Flip zoom: {cinemaZoom ? 'On' : 'Off'}
        </button>
      </div>

      <SubscriptionSheet
        open={sheetState.open}
        mode={sheetState.mode}
        occurrence={sheetState.occurrence}
        viewMonth={viewMonth}
        paidOverrides={paidOverrides}
        onClose={() => setSheetState((prev) => ({ ...prev, open: false }))}
        onSave={handleSaveSubscription}
        onDelete={handleDeleteSubscription}
        onTogglePaid={handleTogglePaid}
      />

      <InfoSheet
        open={infoOpen}
        viewMonth={displayMonth}
        summary={summary}
        subscriptions={subscriptions}
        theme={theme}
        cinemaZoom={cinemaZoom}
        onClose={() => setInfoOpen(false)}
        onChangeTheme={setTheme}
        onToggleCinemaZoom={() => setCinemaZoom((prev) => !prev)}
        onResetDemo={handleResetDemo}
      />
    </div>
  );
}
