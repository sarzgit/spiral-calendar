import { useEffect, useState } from 'react';
import { COLOR_SWATCHES, ICON_OPTIONS } from '../data/subscriptions.ts';
import type { BillingCycle, BuiltInIcon, CalendarOccurrence, MonthKey, Subscription } from '../types.ts';
import { formatCurrency, MONTH_NAMES, paidOverrideKey } from '../utils/calendar.ts';
import { ServiceIcon } from './ServiceIcon.tsx';

interface SubscriptionSheetProps {
  open: boolean;
  mode: 'add' | 'edit';
  occurrence?: CalendarOccurrence | null;
  viewMonth: MonthKey;
  paidOverrides: Record<string, boolean>;
  onClose: () => void;
  onSave: (sub: Subscription) => void;
  onDelete?: (id: string) => void;
  onTogglePaid?: (key: string, nextPaid: boolean) => void;
}

export function SubscriptionSheet({
  open,
  mode,
  occurrence,
  viewMonth,
  paidOverrides,
  onClose,
  onSave,
  onDelete,
  onTogglePaid,
}: SubscriptionSheetProps) {
  const existing = mode === 'edit' ? occurrence?.subscription : null;

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [billingDay, setBillingDay] = useState('15');
  const [billingMonth, setBillingMonth] = useState(viewMonth.month);
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [icon, setIcon] = useState<BuiltInIcon>('custom');
  const [color, setColor] = useState<string>(COLOR_SWATCHES[0]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setName(existing.name);
      setPrice(existing.price.toFixed(2));
      setBillingDay(String(existing.billingDay));
      setBillingMonth(existing.billingMonth ?? viewMonth.month);
      setCycle(existing.cycle);
      setIcon(existing.icon);
      setColor(existing.color);
    } else {
      setName('');
      setPrice('');
      setBillingDay('15');
      setBillingMonth(viewMonth.month);
      setCycle('monthly');
      setIcon('custom');
      setColor(COLOR_SWATCHES[2]);
    }
    setError('');
  }, [open, existing, viewMonth.month]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const overrideKey = existing ? paidOverrideKey(viewMonth, existing.id) : null;
  const isPaid = existing
    ? overrideKey && overrideKey in paidOverrides
      ? paidOverrides[overrideKey]
      : Boolean(occurrence?.isPaid)
    : false;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const parsedPrice = Number.parseFloat(price);
    const parsedDay = Number.parseInt(billingDay, 10);

    if (!trimmed) {
      setError('Enter a name.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError('Enter a valid price.');
      return;
    }
    if (!Number.isFinite(parsedDay) || parsedDay < 1 || parsedDay > 31) {
      setError('Day must be between 1 and 31.');
      return;
    }

    const rotation = existing
      ? existing.rotation
      : Math.round((Math.random() * 12 - 6) * 10) / 10;

    const id = existing
      ? existing.id
      : `${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;

    onSave({
      id,
      name: trimmed,
      price: Math.round(parsedPrice * 100) / 100,
      billingDay: parsedDay,
      billingMonth: cycle === 'yearly' ? billingMonth : undefined,
      cycle,
      icon,
      color,
      rotation,
    });
    onClose();
  };

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div
        className="sheet-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'edit' ? `Edit ${existing?.name ?? 'subscription'}` : 'Add subscription'}
      >
        <div className="sheet-grabber" aria-hidden="true" />
        <div className="sheet-header">
          <div className="sheet-title-row">
            <ServiceIcon
              icon={icon}
              name={name || 'S'}
              color={color}
              size={30}
            />
            <h3>{mode === 'edit' ? existing?.name ?? 'Edit' : 'New subscription'}</h3>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {mode === 'edit' && existing && overrideKey && onTogglePaid && (
          <div className="paid-toggle-bar">
            <div>
              <div className="paid-toggle-title">
                {MONTH_NAMES[viewMonth.month]} {viewMonth.year}
              </div>
              <div className="paid-toggle-meta">
                {formatCurrency(existing.price)} &middot; {isPaid ? 'Marked paid' : 'Upcoming'}
              </div>
            </div>
            <button
              type="button"
              className={`status-pill-btn ${isPaid ? 'is-paid' : ''}`}
              onClick={() => onTogglePaid(overrideKey, !isPaid)}
            >
              {isPaid ? 'Paid' : 'Mark paid'}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="sheet-form">
          <label className="field">
            <span>Name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Spotify"
              autoFocus={mode === 'add'}
            />
          </label>

          <div className="field-row">
            <label className="field">
              <span>Price (USD)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="12.99"
              />
            </label>
            <label className="field">
              <span>Billing day</span>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                max="31"
                value={billingDay}
                onChange={(e) => setBillingDay(e.target.value)}
              />
            </label>
          </div>

          <div className="field-row">
            <label className="field">
              <span>Cycle</span>
              <select
                value={cycle}
                onChange={(e) => setCycle(e.target.value as BillingCycle)}
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </label>

            {cycle === 'yearly' && (
              <label className="field">
                <span>Month</span>
                <select
                  value={billingMonth}
                  onChange={(e) => setBillingMonth(Number(e.target.value))}
                >
                  {MONTH_NAMES.map((m, i) => (
                    <option key={m} value={i}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="field">
            <span>Icon</span>
            <div className="icon-picker-grid">
              {ICON_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`icon-choice ${icon === opt.id ? 'is-selected' : ''}`}
                  onClick={() => {
                    setIcon(opt.id);
                    if (opt.id !== 'custom') {
                      setColor(opt.color);
                    }
                  }}
                  title={opt.label}
                  aria-label={opt.label}
                >
                  <ServiceIcon icon={opt.id} name={name || 'S'} color={color} size={26} />
                </button>
              ))}
            </div>
          </div>

          {icon === 'custom' && (
            <div className="field">
              <span>Color</span>
              <div className="swatch-row">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`swatch-btn ${color === hex ? 'is-selected' : ''}`}
                    style={{ backgroundColor: hex }}
                    onClick={() => setColor(hex)}
                    aria-label={`Color ${hex}`}
                  />
                ))}
              </div>
            </div>
          )}

          {error && <p className="form-error">{error}</p>}

          <div className="sheet-actions">
            {mode === 'edit' && existing && onDelete && (
              <button
                type="button"
                className="btn-destructive"
                onClick={() => {
                  onDelete(existing.id);
                  onClose();
                }}
              >
                Delete
              </button>
            )}
            <button type="submit" className="btn-primary">
              {mode === 'edit' ? 'Save' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
