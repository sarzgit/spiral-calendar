import type { BuiltInIcon } from '../types.ts';

interface ServiceIconProps {
  icon: BuiltInIcon;
  name: string;
  color: string;
  size?: number;
  className?: string;
}

export function ServiceIcon({ icon, name, color, size = 34, className }: ServiceIconProps) {
  const initial = (name.trim()[0] ?? '?').toUpperCase();
  const radius = Math.round(size * 0.25);

  return (
    <span
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        overflow: 'hidden',
        background: getTileBackground(icon, color),
        border: icon === 'notion' || icon === 'google-one' ? '1px solid rgba(0,0,0,0.08)' : 'none',
      }}
      aria-hidden="true"
    >
      {renderIconSvg(icon, initial, size)}
    </span>
  );
}

function getTileBackground(icon: BuiltInIcon, color: string): string {
  switch (icon) {
    case 'notion':
    case 'google-one':
      return '#ffffff';
    case 'spotify':
      return '#1ed760';
    case 'figma':
      return '#1e1e1e';
    case 'dropbox':
      return '#0061ff';
    case 'netflix':
      return '#0b0b0c';
    case 'icloud':
      return '#38bdf8';
    case 'openai':
      return '#18181b';
    case 'github':
      return '#1f2328';
    case 'youtube':
      return '#ef4444';
    case 'linear':
      return '#5e6ad2';
    case 'custom':
    default:
      return color || '#18181b';
  }
}

function renderIconSvg(icon: BuiltInIcon, initial: string, size: number) {
  const s = Math.round(size * 0.72);
  switch (icon) {
    case 'notion':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <path
            d="M4.6 5.2L14.4 4.3c.9-.1 1.4.2 2 .7l2.4 1.8c.3.2.4.4.4.8v11.1c0 .9-.4 1.4-1.3 1.5l-10.7.7c-.8.1-1.3-.2-1.8-.8L3.7 17.7c-.3-.4-.4-.8-.4-1.3V6.6c0-.8.5-1.3 1.3-1.4z"
            fill="#fff"
            stroke="#111"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M9.1 17.2v-7l5.2 6.8v-7.2" stroke="#111" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'google-one':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <path d="M12.2 4.5v15" stroke="#4285f4" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M12.2 4.5l-5.2 4.1" stroke="#ea4335" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M7 8.6l2.4-1.9" stroke="#fbbc04" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M12.2 13.6v5.9" stroke="#34a853" strokeWidth="3.8" strokeLinecap="round" />
        </svg>
      );
    case 'spotify':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <path d="M5.2 8.7c4.5-1.4 9.7-1.1 13.8 1.2" stroke="#0b0b0c" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M6.4 12.6c3.7-1.1 7.9-.8 11.2 1.1" stroke="#0b0b0c" strokeWidth="2" strokeLinecap="round" />
          <path d="M7.5 16.2c2.9-.8 6.1-.6 8.7.9" stroke="#0b0b0c" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'figma':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <path d="M8.5 3h3.5v6H8.5a3 3 0 0 1 0-6z" fill="#f24e1e" />
          <path d="M12 3h3.5a3 3 0 0 1 0 6H12V3z" fill="#ff7262" />
          <path d="M8.5 9H12v6H8.5a3 3 0 0 1 0-6z" fill="#a259ff" />
          <circle cx="15" cy="12" r="3" fill="#1abcfe" />
          <path d="M8.5 15H12v3a3 3 0 1 1-3.5-3z" fill="#0acf83" />
        </svg>
      );
    case 'dropbox':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <path d="M7.5 4.5L3 7.5l4.5 3 4.5-3-4.5-3z" fill="#fff" />
          <path d="M16.5 4.5L12 7.5l4.5 3 4.5-3-4.5-3z" fill="#fff" />
          <path d="M3 13.5l4.5 3 4.5-3-4.5-3-4.5 3z" fill="#fff" />
          <path d="M16.5 10.5l-4.5 3 4.5 3 4.5-3-4.5-3z" fill="#fff" />
          <path d="M7.5 17.6L12 14.6l4.5 3-4.5 3-4.5-3z" fill="#fff" />
        </svg>
      );
    case 'netflix':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <path d="M6.5 3.5h3.2v17H6.5z" fill="#b81d24" />
          <path d="M14.3 3.5h3.2v17h-3.2z" fill="#b81d24" />
          <path d="M6.5 3.5h3.4l7.6 17h-3.4z" fill="#e50914" />
        </svg>
      );
    case 'icloud':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <path
            d="M7.2 17.8h9.8a3.8 3.8 0 0 0 .4-7.6A5.2 5.2 0 0 0 7.4 9a4.4 4.4 0 0 0-.2 8.8z"
            fill="#fff"
          />
        </svg>
      );
    case 'openai':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="6.2" stroke="#fff" strokeWidth="1.9" strokeDasharray="3.2 2.2" />
          <circle cx="12" cy="12" r="2.8" fill="#fff" />
        </svg>
      );
    case 'github':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <path
            d="M12 3a9 9 0 0 0-2.8 17.5c.4.1.6-.2.6-.4v-1.6c-2.5.5-3-1-3-1-.4-1-1-1.3-1-1.3-.8-.6.1-.6.1-.6.9.1 1.4.9 1.4.9.8 1.4 2.1 1 2.6.8.1-.6.3-1 .6-1.2-2-.2-4.1-1-4.1-4.4 0-1 .3-1.8.9-2.4-.1-.2-.4-1.1.1-2.3 0 0 .8-.2 2.5.9a8.5 8.5 0 0 1 4.5 0c1.7-1.1 2.5-.9 2.5-.9.5 1.2.2 2.1.1 2.3.6.6.9 1.4.9 2.4 0 3.4-2.1 4.2-4.1 4.4.3.3.6.8.6 1.7v2.5c0 .2.2.5.6.4A9 9 0 0 0 12 3z"
            fill="#fff"
          />
        </svg>
      );
    case 'youtube':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <path d="M9.6 7.4l7.4 4.6-7.4 4.6V7.4z" fill="#fff" />
        </svg>
      );
    case 'linear':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <path d="M5 13.8L10.2 19a7.5 7.5 0 0 1-5.2-5.2zM5.6 10.7L13.3 18.4l-1.4.6L5 12.1l.6-1.4zM7.4 7.4l9.2 9.2-1.1 1.1-9.2-9.2 1.1-1.1zM10.4 5.2A7.5 7.5 0 0 1 18.8 13.6L10.4 5.2z" fill="#fff" />
        </svg>
      );
    case 'custom':
    default:
      return (
        <span
          style={{
            color: '#fff',
            fontWeight: 700,
            fontSize: Math.round(size * 0.46),
            lineHeight: 1,
            fontFamily: 'inherit',
          }}
        >
          {initial}
        </span>
      );
  }
}

/**
 * Draws the matching icon tile directly onto a 2D canvas context so the
 * cylindrical page-curl snapshot stays pixel-crisp without DOM serialization.
 */
export function drawServiceIconCanvas(
  ctx: CanvasRenderingContext2D,
  icon: BuiltInIcon,
  name: string,
  color: string,
  x: number,
  y: number,
  size: number,
) {
  const r = size * 0.25;
  ctx.save();
  roundRectPath(ctx, x, y, size, size, r);
  ctx.fillStyle = getTileBackground(icon, color);
  ctx.fill();

  if (icon === 'notion' || icon === 'google-one') {
    ctx.strokeStyle = 'rgba(0,0,0,0.09)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.clip();

  const scale = (size * 0.72) / 24;
  const ox = x + (size - size * 0.72) / 2;
  const oy = y + (size - size * 0.72) / 2;
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  switch (icon) {
    case 'notion': {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(4.6, 5.2);
      ctx.lineTo(15.2, 4.3);
      ctx.lineTo(18.9, 7.1);
      ctx.lineTo(18.9, 18.8);
      ctx.lineTo(7.4, 19.6);
      ctx.lineTo(4.2, 16.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(9.1, 17.2);
      ctx.lineTo(9.1, 10.2);
      ctx.lineTo(14.3, 17.0);
      ctx.lineTo(14.3, 9.8);
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.stroke();
      break;
    }
    case 'google-one': {
      ctx.lineCap = 'round';
      ctx.lineWidth = 3.8;
      ctx.strokeStyle = '#4285f4';
      ctx.beginPath();
      ctx.moveTo(12.2, 4.5);
      ctx.lineTo(12.2, 19.5);
      ctx.stroke();
      ctx.strokeStyle = '#ea4335';
      ctx.beginPath();
      ctx.moveTo(12.2, 4.5);
      ctx.lineTo(7, 8.6);
      ctx.stroke();
      ctx.strokeStyle = '#fbbc04';
      ctx.beginPath();
      ctx.moveTo(7, 8.6);
      ctx.lineTo(9.4, 6.7);
      ctx.stroke();
      ctx.strokeStyle = '#34a853';
      ctx.beginPath();
      ctx.moveTo(12.2, 13.6);
      ctx.lineTo(12.2, 19.5);
      ctx.stroke();
      break;
    }
    case 'spotify': {
      ctx.strokeStyle = '#0b0b0c';
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(5.2, 8.7);
      ctx.quadraticCurveTo(12, 6.8, 19, 9.9);
      ctx.stroke();
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(6.4, 12.6);
      ctx.quadraticCurveTo(12, 11.1, 17.6, 13.7);
      ctx.stroke();
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(7.5, 16.2);
      ctx.quadraticCurveTo(12, 15.1, 16.2, 17.1);
      ctx.stroke();
      break;
    }
    case 'figma': {
      ctx.fillStyle = '#f24e1e';
      roundRectPath(ctx, 5.5, 3, 6.5, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#ff7262';
      roundRectPath(ctx, 12, 3, 6.5, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#a259ff';
      roundRectPath(ctx, 5.5, 9, 6.5, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#1abcfe';
      ctx.beginPath();
      ctx.arc(15, 12, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0acf83';
      ctx.beginPath();
      ctx.arc(9, 18, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(9, 15, 3, 3);
      break;
    }
    case 'dropbox': {
      ctx.fillStyle = '#fff';
      const diamond = (cx: number, cy: number) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 3);
        ctx.lineTo(cx + 4.5, cy);
        ctx.lineTo(cx, cy + 3);
        ctx.lineTo(cx - 4.5, cy);
        ctx.closePath();
        ctx.fill();
      };
      diamond(7.5, 7.5);
      diamond(16.5, 7.5);
      diamond(7.5, 13.5);
      diamond(16.5, 13.5);
      diamond(12, 17.6);
      break;
    }
    case 'netflix': {
      ctx.fillStyle = '#b81d24';
      ctx.fillRect(6.5, 3.5, 3.2, 17);
      ctx.fillRect(14.3, 3.5, 3.2, 17);
      ctx.fillStyle = '#e50914';
      ctx.beginPath();
      ctx.moveTo(6.5, 3.5);
      ctx.lineTo(9.9, 3.5);
      ctx.lineTo(17.5, 20.5);
      ctx.lineTo(14.1, 20.5);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'icloud': {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(8.2, 14.2, 3.8, 0, Math.PI * 2);
      ctx.arc(12.2, 11.2, 4.8, 0, Math.PI * 2);
      ctx.arc(16.6, 14, 3.6, 0, Math.PI * 2);
      ctx.fillRect(8.2, 13.6, 8.4, 4.4);
      ctx.fill();
      break;
    }
    case 'openai': {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.setLineDash([3.2, 2.2]);
      ctx.beginPath();
      ctx.arc(12, 12, 6.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(12, 12, 2.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'github': {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(12, 12, 7.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f2328';
      ctx.beginPath();
      ctx.arc(12, 13.5, 4.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'youtube': {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(9.6, 7.4);
      ctx.lineTo(17, 12);
      ctx.lineTo(9.6, 16.6);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'linear': {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(5.5, 13.5);
      ctx.lineTo(10.5, 18.5);
      ctx.moveTo(6.5, 9.5);
      ctx.lineTo(14.5, 17.5);
      ctx.moveTo(9.5, 6.5);
      ctx.lineTo(17.5, 14.5);
      ctx.stroke();
      break;
    }
    case 'custom':
    default: {
      ctx.fillStyle = '#fff';
      ctx.font = '700 14px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((name.trim()[0] ?? '?').toUpperCase(), 12, 12.6);
      break;
    }
  }

  ctx.restore();
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
