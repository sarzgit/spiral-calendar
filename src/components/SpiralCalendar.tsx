import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CalendarOccurrence, MonthKey, Subscription, ThemeMode } from '../types.ts';
import { addMonths, buildCalendarGrid, MONTH_NAMES, WEEKDAYS_MON } from '../utils/calendar.ts';
import { drawCurlFrame, renderSheetSnapshot } from './curlRenderer.ts';
import { ServiceIcon } from './ServiceIcon.tsx';

export interface SpiralCalendarProps {
  viewMonth: MonthKey;
  subscriptions: Subscription[];
  today: Date;
  paidOverrides: Record<string, boolean>;
  theme: ThemeMode;
  cinemaZoom?: boolean;
  onChangeMonth: (next: MonthKey, direction: 1 | -1) => void;
  onSelectOccurrence: (occurrence: CalendarOccurrence) => void;
  onFlipActiveChange?: (active: boolean) => void;
}

const RING_COUNT = 12;
const HEADER_HEIGHT = 48;
const WEEKDAY_HEIGHT = 28;
const GRID_PADDING_X = 14;
const GRID_PADDING_BOTTOM = 16;
const CORNER_RADIUS = 22;
const TOP_BLEED = 126;
const SIDE_BLEED = 44;
const FLIP_DURATION_MS = 640;

interface ActiveCurl {
  direction: 1 | -1;
  progress: number;
  snapshot: HTMLCanvasElement;
  width: number;
  height: number;
}

export function SpiralCalendar({
  viewMonth,
  subscriptions,
  today,
  paidOverrides,
  theme,
  cinemaZoom = false,
  onChangeMonth,
  onSelectOccurrence,
  onFlipActiveChange,
}: SpiralCalendarProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const curlRef = useRef<ActiveCurl | null>(null);
  const rafRef = useRef<number | null>(null);
  const [isPeeling, setIsPeeling] = useState(false);

  const dragStateRef = useRef<{
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velocity: number;
    active: boolean;
    direction: 1 | -1 | null;
    progress: number;
  } | null>(null);

  const cells = useMemo(
    () => buildCalendarGrid(viewMonth.year, viewMonth.month, subscriptions, today, paidOverrides),
    [viewMonth.year, viewMonth.month, subscriptions, today, paidOverrides],
  );

  const rows = Math.max(5, Math.ceil(cells.length / 7));

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const syncOverlayCanvas = useCallback((width: number, height: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const totalW = width + SIDE_BLEED * 2;
    const totalH = height + TOP_BLEED + SIDE_BLEED;
    canvas.width = Math.max(1, Math.round(totalW * dpr));
    canvas.height = Math.max(1, Math.round(totalH * dpr));
    canvas.style.width = `${totalW}px`;
    canvas.style.height = `${totalH}px`;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return ctx;
  }, []);

  const captureOutgoingSnapshot = useCallback(
    (sourceMonth: MonthKey) => {
      const sheet = sheetRef.current;
      if (!sheet) return null;
      const rect = sheet.getBoundingClientRect();
      const width = Math.max(260, rect.width);
      const height = Math.max(240, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const sourceCells = buildCalendarGrid(
        sourceMonth.year,
        sourceMonth.month,
        subscriptions,
        today,
        paidOverrides,
      );
      const snapshot = renderSheetSnapshot({
        year: sourceMonth.year,
        month: sourceMonth.month,
        cells: sourceCells,
        width,
        height,
        dpr,
        theme,
        headerHeight: HEADER_HEIGHT,
        weekdayHeight: WEEKDAY_HEIGHT,
        gridPaddingX: GRID_PADDING_X,
        gridPaddingBottom: GRID_PADDING_BOTTOM,
        cornerRadius: CORNER_RADIUS,
      });
      return { snapshot, width, height };
    },
    [subscriptions, today, paidOverrides, theme],
  );

  const animateCurlTo = useCallback(
    (from: number, to: number, durationMs: number, onComplete?: () => void) => {
      stopAnimation();
      const curl = curlRef.current;
      if (!curl) {
        onComplete?.();
        return;
      }

      const ctx = syncOverlayCanvas(curl.width, curl.height);
      if (!ctx) {
        onComplete?.();
        return;
      }

      const startTime = performance.now();
      const tick = (now: number) => {
        const elapsed = now - startTime;
        const raw = Math.min(1, elapsed / durationMs);
        // Smooth physical ease out for both snap-forward and spring-back
        const eased = to > from ? raw : 1 - Math.pow(1 - raw, 3);
        const progress = from + (to - from) * eased;
        curl.progress = progress;

        drawCurlFrame(ctx, {
          snapshot: curl.snapshot,
          sheetWidth: curl.width,
          sheetHeight: curl.height,
          topBleed: TOP_BLEED,
          sideBleed: SIDE_BLEED,
          progress,
          direction: curl.direction,
          theme,
          cornerRadius: CORNER_RADIUS,
        });

        if (raw < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          const totalW = curl.width + SIDE_BLEED * 2;
          const totalH = curl.height + TOP_BLEED + SIDE_BLEED;
          ctx.clearRect(0, 0, totalW, totalH);
          curlRef.current = null;
          setIsPeeling(false);
          onFlipActiveChange?.(false);
          onComplete?.();
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [stopAnimation, syncOverlayCanvas, theme, onFlipActiveChange],
  );

  const triggerFlip = useCallback(
    (direction: 1 | -1) => {
      const next = addMonths(viewMonth, direction);
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced) {
        onChangeMonth(next, direction);
        return;
      }

      const captured = captureOutgoingSnapshot(viewMonth);
      if (!captured) {
        onChangeMonth(next, direction);
        return;
      }

      stopAnimation();
      const ctx = syncOverlayCanvas(captured.width, captured.height);
      if (!ctx) {
        onChangeMonth(next, direction);
        return;
      }

      const curl: ActiveCurl = {
        direction,
        progress: 0,
        snapshot: captured.snapshot,
        width: captured.width,
        height: captured.height,
      };
      curlRef.current = curl;

      // Draw frame 0 synchronously BEFORE swapping the underlying DOM month so there is zero flash
      drawCurlFrame(ctx, {
        snapshot: curl.snapshot,
        sheetWidth: curl.width,
        sheetHeight: curl.height,
        topBleed: TOP_BLEED,
        sideBleed: SIDE_BLEED,
        progress: 0,
        direction,
        theme,
        cornerRadius: CORNER_RADIUS,
      });

      setIsPeeling(true);
      onFlipActiveChange?.(true);
      onChangeMonth(next, direction);
      animateCurlTo(0, 1, FLIP_DURATION_MS);
    },
    [viewMonth, captureOutgoingSnapshot, stopAnimation, syncOverlayCanvas, theme, onChangeMonth, onFlipActiveChange, animateCurlTo],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        triggerFlip(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        triggerFlip(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerFlip]);

  useEffect(() => {
    return () => stopAnimation();
  }, [stopAnimation]);

  // Interactive vertical drag-to-peel gesture
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest('button')) return;
    if (curlRef.current) return;

    dragStateRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: performance.now(),
      velocity: 0,
      active: false,
      direction: null,
      progress: 0,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dy = event.clientY - drag.startY;
    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    drag.velocity = (event.clientY - drag.lastY) / dt;
    drag.lastY = event.clientY;
    drag.lastTime = now;

    if (!drag.active) {
      if (Math.abs(dy) < 10) return;
      const direction: 1 | -1 = dy < 0 ? 1 : -1;
      const captured = captureOutgoingSnapshot(viewMonth);
      if (!captured) return;
      const ctx = syncOverlayCanvas(captured.width, captured.height);
      if (!ctx) return;

      drag.active = true;
      drag.direction = direction;
      curlRef.current = {
        direction,
        progress: 0,
        snapshot: captured.snapshot,
        width: captured.width,
        height: captured.height,
      };
      setIsPeeling(true);
      onFlipActiveChange?.(true);
      // Swap underlying DOM month immediately so dragging reveals the real adjacent month
      onChangeMonth(addMonths(viewMonth, direction), direction);
    }

    const curl = curlRef.current;
    if (!curl || !drag.direction) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const travel = Math.max(200, curl.height * 0.85);
    const signed = drag.direction === 1 ? -dy : dy;
    const progress = Math.max(0, Math.min(0.95, signed / travel));
    drag.progress = progress;
    curl.progress = progress;

    drawCurlFrame(ctx, {
      snapshot: curl.snapshot,
      sheetWidth: curl.width,
      sheetHeight: curl.height,
      topBleed: TOP_BLEED,
      sideBleed: SIDE_BLEED,
      progress,
      direction: drag.direction,
      theme,
      cornerRadius: CORNER_RADIUS,
    });
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragStateRef.current = null;

    if (!drag.active || !drag.direction || !curlRef.current) return;

    const flickCommit =
      (drag.direction === 1 && drag.velocity < -0.55) ||
      (drag.direction === -1 && drag.velocity > 0.55);
    const shouldCommit = drag.progress > 0.28 || flickCommit;

    if (shouldCommit) {
      const remaining = Math.max(180, (1 - drag.progress) * FLIP_DURATION_MS * 0.82);
      animateCurlTo(drag.progress, 1, remaining);
    } else {
      const previousMonth = addMonths(viewMonth, -drag.direction);
      const revertDuration = Math.max(180, drag.progress * 420);
      const reverseDir: 1 | -1 = drag.direction === 1 ? -1 : 1;
      animateCurlTo(drag.progress, 0, revertDuration, () => {
        onChangeMonth(previousMonth, reverseDir);
      });
    }
  };

  return (
    <div
      className={`spiral-stage ${cinemaZoom && isPeeling ? 'is-zoomed' : ''}`}
      data-peeling={isPeeling ? 'true' : 'false'}
    >
      <div className="spiral-card-wrap">
        {/* Stacked paper edges underneath for pad thickness */}
        <div className="paper-stack-layer stack-2" aria-hidden="true" />
        <div className="paper-stack-layer stack-1" aria-hidden="true" />

        {/* Metallic dual-loop spiral binding */}
        <div className="spiral-rings" aria-hidden="true">
          {Array.from({ length: RING_COUNT }).map((_, i) => (
            <div key={i} className="spiral-ring-slot">
              <div className="punch-hole" />
              <div className="wire-coil" />
            </div>
          ))}
        </div>

        {/* Live interactive calendar sheet */}
        <div
          ref={sheetRef}
          className="calendar-sheet"
          style={{ minHeight: HEADER_HEIGHT + WEEKDAY_HEIGHT + rows * 44 + GRID_PADDING_BOTTOM }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="region"
          aria-label={`${MONTH_NAMES[viewMonth.month]} ${viewMonth.year} subscription calendar`}
        >
          <div className="calendar-header" style={{ height: HEADER_HEIGHT }}>
            <h2 className="calendar-title">
              <span>{MONTH_NAMES[viewMonth.month]}</span>{' '}
              <span className="calendar-year">{viewMonth.year}</span>
            </h2>
            <div className="calendar-nav">
              <button
                type="button"
                className="cal-arrow-btn"
                onClick={() => triggerFlip(-1)}
                aria-label="Previous month"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                className="cal-arrow-btn"
                onClick={() => triggerFlip(1)}
                aria-label="Next month"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>

          <div
            className="calendar-weekdays"
            style={{
              height: WEEKDAY_HEIGHT,
              paddingInline: GRID_PADDING_X,
            }}
          >
            {WEEKDAYS_MON.map((day) => (
              <span key={day} className="weekday-label">
                {day}
              </span>
            ))}
          </div>

          <div
            className="calendar-grid"
            style={{
              gridTemplateRows: `repeat(${rows}, 44px)`,
              paddingInline: GRID_PADDING_X,
              paddingBottom: GRID_PADDING_BOTTOM,
            }}
          >
            {cells.map((cell) => {
              const key = `${cell.year}-${cell.month}-${cell.day}`;
              if (cell.occurrences.length > 0) {
                const occ = cell.occurrences[0];
                return (
                  <div key={key} className="day-cell">
                    <button
                      type="button"
                      className={`sticker-btn ${occ.isPaid ? 'is-paid' : ''}`}
                      onClick={() => onSelectOccurrence(occ)}
                      aria-label={`${occ.subscription.name}, day ${cell.day}, ${occ.isPaid ? 'paid' : 'upcoming'}`}
                    >
                      <span
                        className="sticker-icon-wrap"
                        style={{ transform: `rotate(${occ.subscription.rotation}deg)` }}
                      >
                        <ServiceIcon
                          icon={occ.subscription.icon}
                          name={occ.subscription.name}
                          color={occ.subscription.color}
                          size={34}
                        />
                        {cell.occurrences.length > 1 && (
                          <span className="sticker-count" aria-hidden="true">
                            {cell.occurrences.length}
                          </span>
                        )}
                      </span>
                      <span className="sticker-pill">
                        {occ.isPaid && (
                          <svg className="pill-check" width="8" height="8" viewBox="0 0 10 10" fill="none">
                            <path
                              d="M1.8 5.4L4 7.4L8.4 2.8"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                        <span>{cell.day}</span>
                      </span>
                    </button>
                  </div>
                );
              }

              return (
                <div key={key} className="day-cell">
                  <span
                    className={[
                      'day-number',
                      cell.inCurrentMonth ? 'is-current' : 'is-adjacent',
                      cell.isToday && cell.inCurrentMonth ? 'is-today' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-current={cell.isToday && cell.inCurrentMonth ? 'date' : undefined}
                  >
                    {cell.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* High-DPI cylindrical page-curl overlay (bleeds above spiral rings during peel) */}
        <canvas
          ref={canvasRef}
          className="curl-overlay-canvas"
          style={{
            top: -TOP_BLEED,
            left: -SIDE_BLEED,
          }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
