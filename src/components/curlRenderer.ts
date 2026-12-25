import type { CalendarDayCell, ThemeMode } from '../types.ts';
import { computeCurlMetrics, MONTH_NAMES, WEEKDAYS_MON } from '../utils/calendar.ts';
import { drawServiceIconCanvas, roundRectPath } from './ServiceIcon.tsx';

export interface SheetSnapshotOptions {
  year: number;
  month: number;
  cells: CalendarDayCell[];
  width: number;
  height: number;
  dpr: number;
  theme: ThemeMode;
  headerHeight: number;
  weekdayHeight: number;
  gridPaddingX: number;
  gridPaddingBottom: number;
  cornerRadius: number;
}

export interface CurlDrawOptions {
  /** Offscreen canvas containing the outgoing month sheet rendered at sheetWidth x sheetHeight (scaled by dpr). */
  snapshot: HTMLCanvasElement;
  sheetWidth: number;
  sheetHeight: number;
  /** Extra vertical margin above the card top so the rolled cylinder passes visibly over the spiral rings. */
  topBleed: number;
  /** Horizontal bleed so perspective widening & soft drop shadows never clip. */
  sideBleed: number;
  /** 0 = flat outgoing sheet, 1 = completely peeled/tucked away. */
  progress: number;
  /** 1 = next month (curls bottom -> top), -1 = previous month (rolls top -> bottom). */
  direction: 1 | -1;
  theme: ThemeMode;
  cornerRadius: number;
}

function getPalette(theme: ThemeMode) {
  if (theme === 'dark') {
    return {
      paper: '#1b1c20',
      paperBorder: 'rgba(255,255,255,0.08)',
      monthText: '#f4f4f6',
      yearText: '#858894',
      arrow: '#a6a9b4',
      weekday: '#7c7f8a',
      dayText: '#e6e7ec',
      dayMuted: '#4e515a',
      todayBg: '#f4f4f6',
      todayText: '#111216',
      pillBg: '#27292f',
      pillBorder: 'rgba(255,255,255,0.12)',
      pillText: '#f1f2f5',
      check: '#34d399',
      curlBackDark: '#23242a',
      curlBackMid: '#3a3c45',
      curlBackLight: '#494b56',
      curlEdge: '#18191d',
      shadowBase: '0, 0, 0',
      shadowMultiplier: 1.45,
    };
  }
  return {
    paper: '#ffffff',
    paperBorder: 'rgba(0,0,0,0.055)',
    monthText: '#111113',
    yearText: '#a0a2aa',
    arrow: '#6c6e76',
    weekday: '#a2a4ac',
    dayText: '#1b1c20',
    dayMuted: '#c5c7cd',
    todayBg: '#121316',
    todayText: '#ffffff',
    pillBg: '#ffffff',
    pillBorder: 'rgba(0,0,0,0.09)',
    pillText: '#18191c',
    check: '#16a34a',
    curlBackDark: '#dadbe0',
    curlBackMid: '#f3f4f6',
    curlBackLight: '#fcfcfd',
    curlEdge: '#c9cbd2',
    shadowBase: '15, 23, 42',
    shadowMultiplier: 1.0,
  };
}

/**
 * Paints the exact calendar sheet layout to an offscreen high-DPI canvas.
 * Sharing layout geometry with the DOM calendar keeps the transition seamless.
 */
export function renderSheetSnapshot(options: SheetSnapshotOptions): HTMLCanvasElement {
  const {
    year,
    month,
    cells,
    width,
    height,
    dpr,
    theme,
    headerHeight,
    weekdayHeight,
    gridPaddingX,
    gridPaddingBottom,
    cornerRadius,
  } = options;

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const p = getPalette(theme);
  ctx.scale(dpr, dpr);

  // Paper body with rounded corners matching the card
  roundRectPath(ctx, 0, 0, width, height, cornerRadius);
  ctx.fillStyle = p.paper;
  ctx.fill();
  ctx.save();
  ctx.clip();

  // Subtle top matte inner highlight
  const topSheen = ctx.createLinearGradient(0, 0, 0, 48);
  if (theme === 'dark') {
    topSheen.addColorStop(0, 'rgba(255,255,255,0.04)');
    topSheen.addColorStop(1, 'rgba(255,255,255,0)');
  } else {
    topSheen.addColorStop(0, 'rgba(0,0,0,0.035)');
    topSheen.addColorStop(0.35, 'rgba(0,0,0,0.008)');
    topSheen.addColorStop(1, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = topSheen;
  ctx.fillRect(0, 0, width, 48);

  // Month header
  const fontStack = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", system-ui, sans-serif';
  const monthLabel = MONTH_NAMES[month];
  const yearLabel = String(year);
  const headerBaseline = headerHeight - 11;

  ctx.font = `650 18.5px ${fontStack}`;
  ctx.fillStyle = p.monthText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(monthLabel, gridPaddingX + 2, headerBaseline);
  const monthWidth = ctx.measureText(monthLabel).width;

  ctx.font = `500 18.5px ${fontStack}`;
  ctx.fillStyle = p.yearText;
  ctx.fillText(yearLabel, gridPaddingX + 2 + monthWidth + 7, headerBaseline);

  // Month chevrons on the right (visual continuity during curl)
  const rightX = width - gridPaddingX - 10;
  const arrowY = headerBaseline - 6;
  ctx.strokeStyle = p.arrow;
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Right chevron (>)
  ctx.beginPath();
  ctx.moveTo(rightX - 4, arrowY - 5);
  ctx.lineTo(rightX + 1, arrowY);
  ctx.lineTo(rightX - 4, arrowY + 5);
  ctx.stroke();

  // Left chevron (<)
  const leftArrowX = rightX - 30;
  ctx.beginPath();
  ctx.moveTo(leftArrowX + 1, arrowY - 5);
  ctx.lineTo(leftArrowX - 4, arrowY);
  ctx.lineTo(leftArrowX + 1, arrowY + 5);
  ctx.stroke();

  // Weekday labels
  const gridWidth = width - gridPaddingX * 2;
  const colW = gridWidth / 7;
  const weekdayY = headerHeight + weekdayHeight * 0.56;
  ctx.font = `500 11.5px ${fontStack}`;
  ctx.fillStyle = p.weekday;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  WEEKDAYS_MON.forEach((wd, i) => {
    ctx.fillText(wd, gridPaddingX + colW * (i + 0.5), weekdayY);
  });

  // Day grid
  const rows = Math.max(5, Math.ceil(cells.length / 7));
  const gridTop = headerHeight + weekdayHeight;
  const gridHeight = height - gridTop - gridPaddingBottom;
  const rowH = gridHeight / rows;

  cells.forEach((cell, idx) => {
    const col = idx % 7;
    const row = Math.floor(idx / 7);
    const cx = gridPaddingX + colW * (col + 0.5);
    const cy = gridTop + rowH * (row + 0.5);

    if (cell.occurrences.length > 0) {
      const occ = cell.occurrences[0];
      const iconSize = Math.min(35, Math.min(colW, rowH) * 0.78);
      const rad = (occ.subscription.rotation * Math.PI) / 180;

      ctx.save();
      ctx.translate(cx, cy - 1);
      ctx.rotate(rad);
      if (occ.isPaid) {
        ctx.globalAlpha = 0.72;
      }

      // Soft sticker lift shadow
      ctx.save();
      ctx.shadowColor = theme === 'dark' ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.16)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 3;
      roundRectPath(ctx, -iconSize / 2, -iconSize / 2, iconSize, iconSize, iconSize * 0.25);
      ctx.fillStyle = '#000';
      ctx.fill();
      ctx.restore();

      drawServiceIconCanvas(
        ctx,
        occ.subscription.icon,
        occ.subscription.name,
        occ.subscription.color,
        -iconSize / 2,
        -iconSize / 2,
        iconSize,
      );

      // Extra subtle badge count if multiple subs share one day
      if (cell.occurrences.length > 1) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = theme === 'dark' ? '#f4f4f6' : '#111113';
        ctx.beginPath();
        ctx.arc(iconSize / 2 - 2, -iconSize / 2 + 2, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme === 'dark' ? '#111113' : '#fff';
        ctx.font = `700 9px ${fontStack}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(cell.occurrences.length), iconSize / 2 - 2, -iconSize / 2 + 2.5);
      }

      ctx.restore();

      // Tiny white day/check pill bottom-right (unrotated for crisp legibility)
      const label = String(cell.day);
      ctx.font = `650 9.5px ${fontStack}`;
      const textW = ctx.measureText(label).width;
      const checkW = occ.isPaid ? 9 : 0;
      const pillW = Math.max(17, textW + checkW + 8);
      const pillH = 14.5;
      const px = cx + iconSize / 2 - pillW + 7;
      const py = cy + iconSize / 2 - pillH + 5.5;

      ctx.save();
      ctx.shadowColor = theme === 'dark' ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.14)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1.5;
      roundRectPath(ctx, px, py, pillW, pillH, pillH / 2);
      ctx.fillStyle = p.pillBg;
      ctx.fill();
      ctx.restore();

      roundRectPath(ctx, px, py, pillW, pillH, pillH / 2);
      ctx.strokeStyle = p.pillBorder;
      ctx.lineWidth = 0.75;
      ctx.stroke();

      if (occ.isPaid) {
        ctx.strokeStyle = p.check;
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(px + 4.3, py + pillH * 0.54);
        ctx.lineTo(px + 6.2, py + pillH * 0.7);
        ctx.lineTo(px + 9.4, py + pillH * 0.34);
        ctx.stroke();
        ctx.fillStyle = p.pillText;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, px + 11.2, py + pillH * 0.54);
      } else {
        ctx.fillStyle = p.pillText;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, px + pillW / 2, py + pillH * 0.54);
      }
      return;
    }

    if (cell.isToday && cell.inCurrentMonth) {
      ctx.fillStyle = p.todayBg;
      ctx.beginPath();
      ctx.arc(cx, cy, 13.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.todayText;
      ctx.font = `650 13px ${fontStack}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(cell.day), cx, cy + 0.5);
      return;
    }

    ctx.fillStyle = cell.inCurrentMonth ? p.dayText : p.dayMuted;
    ctx.font = `500 13.5px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(cell.day), cx, cy + 0.5);
  });

  ctx.restore();

  // Crisp subtle paper border
  roundRectPath(ctx, 0.5, 0.5, width - 1, height - 1, cornerRadius);
  ctx.strokeStyle = p.paperBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  return canvas;
}

/**
 * Renders the physical cylindrical paper curl overlay for a single animation frame.
 * Pure Canvas 2D with zero runtime dependencies.
 */
export function drawCurlFrame(
  ctx: CanvasRenderingContext2D,
  options: CurlDrawOptions,
) {
  const {
    snapshot,
    sheetWidth: w,
    sheetHeight: h,
    topBleed,
    sideBleed,
    progress,
    direction,
    theme,
    cornerRadius,
  } = options;

  const totalW = w + sideBleed * 2;
  const totalH = h + topBleed + sideBleed;
  ctx.clearRect(0, 0, totalW, totalH);

  const metrics = computeCurlMetrics(progress);
  if (metrics.alpha <= 0.004) return;

  const p = getPalette(theme);
  const srcScaleX = snapshot.width / w;
  const srcScaleY = snapshot.height / h;

  ctx.save();
  ctx.translate(sideBleed, topBleed);
  ctx.globalAlpha = metrics.alpha;

  const R = Math.max(10, h * metrics.radiusRatio);
  const foldY =
    direction === 1
      ? h * (1 - metrics.rollPos) // rises from bottom (h) up past top (0)
      : h * metrics.rollPos; // rolls from top (0) down past bottom (h)

  // 1. Flat remaining outgoing sheet behind the rising curl (with curved front lip tuck)
  if (direction === 1) {
    if (foldY > 0) {
      ctx.save();
      roundRectPath(ctx, 0, 0, w, h, cornerRadius);
      ctx.clip();
      const flatH = Math.min(h, foldY + 2);
      ctx.drawImage(
        snapshot,
        0,
        0,
        snapshot.width,
        flatH * srcScaleY,
        0,
        0,
        w,
        flatH,
      );

      // Soft ambient shade along the outgoing sheet right above the lifted roll edge
      const crease = ctx.createLinearGradient(0, Math.max(0, foldY - 34), 0, foldY + 2);
      crease.addColorStop(0, `rgba(${p.shadowBase}, 0)`);
      crease.addColorStop(1, `rgba(${p.shadowBase}, ${0.08 * p.shadowMultiplier})`);
      ctx.fillStyle = crease;
      ctx.fillRect(0, Math.max(0, foldY - 34), w, 36);
      ctx.restore();
    }
  } else {
    if (foldY < h) {
      ctx.save();
      roundRectPath(ctx, 0, 0, w, h, cornerRadius);
      ctx.clip();
      const startY = Math.max(0, foldY - 2);
      const flatH = h - startY;
      ctx.drawImage(
        snapshot,
        0,
        startY * srcScaleY,
        snapshot.width,
        flatH * srcScaleY,
        0,
        startY,
        w,
        flatH,
      );

      const crease = ctx.createLinearGradient(0, startY, 0, startY + 34);
      crease.addColorStop(0, `rgba(${p.shadowBase}, ${0.08 * p.shadowMultiplier})`);
      crease.addColorStop(1, `rgba(${p.shadowBase}, 0)`);
      ctx.fillStyle = crease;
      ctx.fillRect(0, startY, w, 34);
      ctx.restore();
    }
  }

  // 2. Soft cast shadow dropped onto the revealed incoming month beneath the rolling tube
  const shadowStrength = metrics.shadowAlpha * p.shadowMultiplier;
  if (shadowStrength > 0.004) {
    ctx.save();
    roundRectPath(ctx, 0, 0, w, h, cornerRadius);
    ctx.clip();

    const spread = Math.max(24, R * 1.25);
    if (direction === 1) {
      const sy = Math.max(-spread, foldY - 4);
      const sg = ctx.createLinearGradient(0, sy, 0, sy + spread);
      sg.addColorStop(0, `rgba(${p.shadowBase}, ${shadowStrength * 1.05})`);
      sg.addColorStop(0.24, `rgba(${p.shadowBase}, ${shadowStrength * 0.52})`);
      sg.addColorStop(0.65, `rgba(${p.shadowBase}, ${shadowStrength * 0.14})`);
      sg.addColorStop(1, `rgba(${p.shadowBase}, 0)`);
      ctx.fillStyle = sg;
      ctx.fillRect(-10, sy, w + 20, spread);
    } else {
      const sg = ctx.createLinearGradient(0, foldY + 4, 0, foldY - spread);
      sg.addColorStop(0, `rgba(${p.shadowBase}, ${shadowStrength * 1.05})`);
      sg.addColorStop(0.24, `rgba(${p.shadowBase}, ${shadowStrength * 0.52})`);
      sg.addColorStop(0.65, `rgba(${p.shadowBase}, ${shadowStrength * 0.14})`);
      sg.addColorStop(1, `rgba(${p.shadowBase}, 0)`);
      ctx.fillStyle = sg;
      ctx.fillRect(-10, foldY - spread, w + 20, spread + 6);
    }
    ctx.restore();
  }

  // 3. Transform into subtly tilted, perspective-widened cylinder frame
  const rollCenterY = direction === 1 ? foldY - R * 0.92 : foldY + R * 0.92;
  const tiltRad = ((direction === 1 ? metrics.tiltDeg : -metrics.tiltDeg) * Math.PI) / 180;
  const widthExpand = metrics.widthExpand;
  const cylW = w * widthExpand;
  const cylH = Math.max(18, R * 1.96);
  const cylX = -cylW / 2;
  const cylY = -cylH / 2;
  const cylRadius = Math.min(15, cylH * 0.18);

  ctx.save();
  ctx.translate(w / 2, rollCenterY);
  ctx.rotate(tiltRad);

  // Subtle compressed front-face strip wrapping right beneath the lower lip (no ghosting on paper back!)
  const lipStripH = Math.min(20, cylH * 0.24);
  if (progress < 0.72) {
    ctx.save();
    roundRectPath(ctx, cylX + 2, cylY + 1, cylW - 4, cylH - 2, cylRadius);
    ctx.clip();

    const sampleSpan = Math.min(34, R * 0.68);
    const srcStart = direction === 1 ? foldY - sampleSpan * 0.12 : foldY - sampleSpan * 0.88;
    const clampedStart = Math.max(0, Math.min(h - 2, srcStart));
    const clampedSpan = Math.max(2, Math.min(h - clampedStart, sampleSpan));
    const drawY = direction === 1 ? cylY + cylH - lipStripH : cylY;

    ctx.globalAlpha = Math.max(0, 1 - progress / 0.75) * 0.85;
    ctx.drawImage(
      snapshot,
      0,
      clampedStart * srcScaleY,
      w * srcScaleX,
      clampedSpan * srcScaleY,
      cylX + 4,
      drawY,
      cylW - 8,
      lipStripH,
    );
    ctx.restore();
  }

  // Drop shadow directly behind the floating paper cylinder (visible even when over the spiral rings!)
  ctx.save();
  ctx.shadowColor = `rgba(${p.shadowBase}, ${Math.min(0.3, shadowStrength * 0.82)})`;
  ctx.shadowBlur = Math.max(12, R * 0.62);
  ctx.shadowOffsetY = direction === 1 ? 8 : -8;
  roundRectPath(ctx, cylX + 1, cylY + 1, cylW - 2, cylH - 2, cylRadius);
  ctx.fillStyle = p.curlBackMid;
  ctx.fill();
  ctx.restore();

  // Clean, velvety matte-paper backside cylinder body
  roundRectPath(ctx, cylX, cylY, cylW, cylH, cylRadius);
  ctx.save();
  ctx.clip();

  const cylGrad = ctx.createLinearGradient(0, cylY, 0, cylY + cylH);
  if (direction === 1) {
    cylGrad.addColorStop(0, p.curlBackDark);
    cylGrad.addColorStop(0.11, p.curlBackMid);
    cylGrad.addColorStop(0.38, p.curlBackLight);
    cylGrad.addColorStop(0.72, p.curlBackMid);
    cylGrad.addColorStop(0.91, p.curlBackDark);
    cylGrad.addColorStop(1, p.curlEdge);
  } else {
    cylGrad.addColorStop(0, p.curlEdge);
    cylGrad.addColorStop(0.09, p.curlBackDark);
    cylGrad.addColorStop(0.28, p.curlBackMid);
    cylGrad.addColorStop(0.62, p.curlBackLight);
    cylGrad.addColorStop(0.89, p.curlBackMid);
    cylGrad.addColorStop(1, p.curlBackDark);
  }
  ctx.fillStyle = cylGrad;
  ctx.fillRect(cylX, cylY, cylW, cylH);

  // Subtle horizontal side shading to convey cylindrical curvature toward the left/right edges
  const sideGrad = ctx.createLinearGradient(cylX, 0, cylX + cylW, 0);
  sideGrad.addColorStop(0, theme === 'dark' ? 'rgba(0,0,0,0.26)' : 'rgba(15,23,42,0.075)');
  sideGrad.addColorStop(0.055, 'rgba(0,0,0,0)');
  sideGrad.addColorStop(0.945, 'rgba(0,0,0,0)');
  sideGrad.addColorStop(1, theme === 'dark' ? 'rgba(0,0,0,0.26)' : 'rgba(15,23,42,0.075)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(cylX, cylY, cylW, cylH);

  // Very subtle ghost hint of printed ink showing through thin paper near the turning edge only
  if (progress < 0.78) {
    const showSpan = Math.min(28, R * 0.55);
    const sStart = direction === 1 ? foldY : Math.max(0, foldY - showSpan);
    const sH = Math.max(2, Math.min(h - sStart, showSpan));
    if (sH > 2) {
      const bandH = Math.min(18, cylH * 0.22);
      const dy = direction === 1 ? cylY + cylH - bandH : cylY;
      ctx.save();
      ctx.globalAlpha = theme === 'dark' ? 0.14 : 0.18;
      ctx.drawImage(
        snapshot,
        0,
        sStart * srcScaleY,
        w * srcScaleX,
        sH * srcScaleY,
        cylX + 4,
        dy,
        cylW - 8,
        bandH,
      );
      ctx.restore();
    }
  }

  // Glossy matte paper specular ribbon across the crest
  const sheenY = direction === 1 ? cylY + cylH * 0.34 : cylY + cylH * 0.66;
  const sheen = ctx.createLinearGradient(0, sheenY - cylH * 0.18, 0, sheenY + cylH * 0.18);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, theme === 'dark' ? 'rgba(255,255,255,0.065)' : 'rgba(255,255,255,0.58)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(cylX, sheenY - cylH * 0.18, cylW, cylH * 0.36);

  // Tight ambient lip shadow right along the bottom/top turning tangent
  const lipH = Math.max(7, cylH * 0.12);
  if (direction === 1) {
    const lip = ctx.createLinearGradient(0, cylY + cylH - lipH, 0, cylY + cylH);
    lip.addColorStop(0, `rgba(${p.shadowBase}, 0)`);
    lip.addColorStop(1, `rgba(${p.shadowBase}, ${0.16 * p.shadowMultiplier})`);
    ctx.fillStyle = lip;
    ctx.fillRect(cylX, cylY + cylH - lipH, cylW, lipH);
  } else {
    const lip = ctx.createLinearGradient(0, cylY, 0, cylY + lipH);
    lip.addColorStop(0, `rgba(${p.shadowBase}, ${0.16 * p.shadowMultiplier})`);
    lip.addColorStop(1, `rgba(${p.shadowBase}, 0)`);
    ctx.fillStyle = lip;
    ctx.fillRect(cylX, cylY, cylW, lipH);
  }

  ctx.restore();

  // Crisp subtle paper cylinder outline
  roundRectPath(ctx, cylX, cylY, cylW, cylH, cylRadius);
  ctx.strokeStyle = theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.065)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}
