import { useEffect } from 'react';
import type { MonthKey, MonthSummary, Subscription, ThemeMode } from '../types.ts';
import { isBloodWasmActive } from '../utils/bloodWasm.ts';
import { annualizedTotal, formatCurrency, MONTH_NAMES } from '../utils/calendar.ts';

interface InfoSheetProps {
  open: boolean;
  viewMonth: MonthKey;
  summary: MonthSummary;
  subscriptions: Subscription[];
  theme: ThemeMode;
  cinemaZoom: boolean;
  onClose: () => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onToggleCinemaZoom: () => void;
  onResetDemo: () => void;
}

export function InfoSheet({
  open,
  viewMonth,
  summary,
  subscriptions,
  theme,
  cinemaZoom,
  onClose,
  onChangeTheme,
  onToggleCinemaZoom,
  onResetDemo,
}: InfoSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div
        className="sheet-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Summary and settings"
      >
        <div className="sheet-grabber" aria-hidden="true" />
        <div className="sheet-header">
          <h3>
            {MONTH_NAMES[viewMonth.month]} {viewMonth.year}
          </h3>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Month total</span>
            <strong className="stat-value">{formatCurrency(summary.total)}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Paid</span>
            <strong className="stat-value">{formatCurrency(summary.paidTotal)}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Remaining</span>
            <strong className="stat-value">{formatCurrency(summary.remainingTotal)}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Yearly run rate</span>
            <strong className="stat-value">{formatCurrency(annualizedTotal(subscriptions))}</strong>
          </div>
        </div>

        <div className="settings-list">
          <div className="settings-row">
            <span>Appearance</span>
            <div className="segmented">
              <button
                type="button"
                className={theme === 'light' ? 'is-active' : ''}
                onClick={() => onChangeTheme('light')}
              >
                Light
              </button>
              <button
                type="button"
                className={theme === 'dark' ? 'is-active' : ''}
                onClick={() => onChangeTheme('dark')}
              >
                Dark
              </button>
            </div>
          </div>

          <div className="settings-row">
            <span>Flip zoom</span>
            <button
              type="button"
              className={`toggle-switch ${cinemaZoom ? 'is-on' : ''}`}
              role="switch"
              aria-checked={cinemaZoom}
              onClick={onToggleCinemaZoom}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="settings-row">
            <span>Core engine</span>
            <span className="engine-badge">{isBloodWasmActive() ? 'Blood WASM' : 'TypeScript'}</span>
          </div>
        </div>

        <div className="sheet-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              onResetDemo();
              onClose();
            }}
          >
            Reset sample data
          </button>
          <button type="button" className="btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
