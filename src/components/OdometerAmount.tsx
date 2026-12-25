import { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '../utils/calendar.ts';

interface OdometerAmountProps {
  value: number;
  label: string;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * Animated currency counter that rolls each digit column vertically with a soft
 * top/bottom fade mask and brief velocity-coupled motion blur.
 */
export function OdometerAmount({ value, label }: OdometerAmountProps) {
  const formatted = formatCurrency(value);
  const prevFormattedRef = useRef(formatted);
  const [rolling, setRolling] = useState(false);

  useEffect(() => {
    if (prevFormattedRef.current === formatted) return;
    prevFormattedRef.current = formatted;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    setRolling(true);
    const timer = window.setTimeout(() => setRolling(false), 520);
    return () => window.clearTimeout(timer);
  }, [formatted]);

  const chars = formatted.split('');
  let digitIndex = 0;

  return (
    <div className="hero-amount-wrap" aria-live="polite">
      <div className={`odometer-amount ${rolling ? 'is-rolling' : ''}`} aria-label={formatted}>
        {chars.map((char, idx) => {
          const isDigit = char >= '0' && char <= '9';
          if (!isDigit) {
            return (
              <span key={`sym-${idx}-${char}`} className="odometer-static" aria-hidden="true">
                {char}
              </span>
            );
          }

          const currentDigit = Number(char);
          const staggerMs = digitIndex * 34;
          digitIndex += 1;

          return (
            <span
              key={`slot-${chars.length - idx}`}
              className="odometer-slot"
              aria-hidden="true"
            >
              <span
                className="odometer-reel"
                style={{
                  transform: `translate3d(0, ${-currentDigit * 10}%, 0)`,
                  transitionDelay: `${staggerMs}ms`,
                }}
              >
                {DIGITS.map((d) => (
                  <span key={d} className="odometer-digit">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </div>

      <p key={label} className="hero-subtitle">
        {label}
      </p>
    </div>
  );
}
