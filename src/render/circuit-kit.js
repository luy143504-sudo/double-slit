/* ==========================================================================
   CIE 9702 Standard Circuit Drawing Primitives (Foundation for Topic 9 & 10)
   ========================================================================== */

export const CIRCUIT_SYMBOLS_META = [
  'cell', 'battery', 'switch', 'resistor', 'variable-resistor',
  'filament-lamp', 'diode', 'thermistor-ntc', 'ldr',
  'ammeter', 'voltmeter', 'galvanometer', 'potentiometer'
];

export function drawWire(ctx, pts, color = 'rgba(242,241,238,.78)', width = 2) {
  if (!pts || pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.restore();
}

export function drawNodeDot(ctx, x, y, color = '#f2f1ee', r = 3.8) {
  ctx.save();
  // Machined terminal binding post (outer housing + metallic rim + inner bore)
  ctx.fillStyle = 'rgba(15,23,42,.88)';
  ctx.beginPath();
  ctx.arc(x, y, r + 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.25, Math.max(1, r * 0.34), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCurrentArrow(ctx, x, y, angleRad, color = '#60a5fa', size = 6) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.65, -size * 0.55);
  ctx.lineTo(-size * 0.65, size * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawCellSymbol(ctx, x, y, h = 34, color = '#f2f1ee', label = '') {
  const half = h / 2;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  // Long thin positive plate (left by default: -gap..+gap)
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 4, y - half);
  ctx.lineTo(x - 4, y + half);
  ctx.stroke();
  // Short thick negative plate
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 5, y - half * 0.55);
  ctx.lineTo(x + 5, y + half * 0.55);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = '600 9.5px "SF Mono",ui-monospace,monospace';
  ctx.textAlign = 'center';
  ctx.fillText('+', x - 11, y - half + 4);
  ctx.fillText('−', x + 13, y - half + 4);
  if (label) ctx.fillText(label, x, y + half + 14);
  ctx.restore();
}

export function drawResistorBox(ctx, x, y, w = 52, h = 20, color = '#f2f1ee', label = '', heatAlpha = 0) {
  const rx = x - w / 2;
  const ry = y - h / 2;
  ctx.save();
  // Strict CIE 9702 IEC Rectangular Resistor with satin ceramic body & machined end caps
  const bodyGrad = ctx.createLinearGradient(rx, ry, rx, ry + h);
  if (heatAlpha > 0.01) {
    const a = Math.min(0.68, heatAlpha);
    bodyGrad.addColorStop(0, `rgba(251,146,60,${(a * 0.92).toFixed(3)})`);
    bodyGrad.addColorStop(0.5, `rgba(234,88,12,${(a * 0.72).toFixed(3)})`);
    bodyGrad.addColorStop(1, `rgba(124,45,18,${(a * 0.85).toFixed(3)})`);
  } else {
    bodyGrad.addColorStop(0, 'rgba(42,50,68,.92)');
    bodyGrad.addColorStop(0.5, 'rgba(22,27,38,.94)');
    bodyGrad.addColorStop(1, 'rgba(13,16,24,.96)');
  }
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(rx, ry, w, h);

  // Subtle machined metallic end-cap bands (strictly inside IEC rectangle)
  const capW = Math.max(2.5, Math.min(4.5, w * 0.085));
  ctx.fillStyle = 'rgba(255,255,255,.11)';
  ctx.fillRect(rx + 1, ry + 1, capW, h - 2);
  ctx.fillRect(rx + w - capW - 1, ry + 1, capW, h - 2);

  // Top satin bevel highlight
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  ctx.fillRect(rx + 1, ry + 1, w - 2, 1.5);

  // Crisp IEC rectangular outline
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(rx, ry, w, h);

  if (label) {
    ctx.fillStyle = '#f8fafc';
    ctx.font = '650 10px "SF Mono",ui-monospace,monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 3.5);
  }
  ctx.restore();
}

export function drawMeterCircle(ctx, x, y, r = 13, letter = 'V', color = '#38bdf8', reading = '') {
  ctx.save();
  // Recessed analog/digital meter dial housing with double metallic bezel
  const bg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  bg.addColorStop(0, 'rgba(30,41,59,.96)');
  bg.addColorStop(1, 'rgba(10,14,24,.98)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Inner dial hairline
  ctx.strokeStyle = 'rgba(255,255,255,.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(2, r - 2.6), 0, Math.PI * 2);
  ctx.stroke();

  // Outer color-coded instrument bezel
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = '700 10.5px "SF Mono",ui-monospace,monospace';
  ctx.textAlign = 'center';
  ctx.fillText(letter, x, y + 3.8);
  if (reading) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 9.5px "SF Mono",ui-monospace,monospace';
    ctx.fillText(reading, x, y + r + 13);
  }
  ctx.restore();
}

export function drawFilamentLamp(ctx, x, y, r = 15, color = '#f2f1ee', glowAlpha = 0) {
  ctx.save();
  if (glowAlpha > 0.01) {
    ctx.fillStyle = `rgba(251,191,36,${Math.min(0.42, glowAlpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  const d = r * 0.68;
  ctx.beginPath();
  ctx.moveTo(x - d, y - d);
  ctx.lineTo(x + d, y + d);
  ctx.moveTo(x + d, y - d);
  ctx.lineTo(x - d, y + d);
  ctx.stroke();
  ctx.restore();
}

export function drawDiodeSymbol(ctx, x, y, size = 14, color = '#f2f1ee') {
  const s = size * 0.85;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = `rgba(52,211,153,.18)`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - s, y - s * 0.85);
  ctx.lineTo(x + s * 0.75, y);
  ctx.lineTo(x - s, y + s * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + s * 0.75, y - s * 0.9);
  ctx.lineTo(x + s * 0.75, y + s * 0.9);
  ctx.stroke();
  ctx.restore();
}

export function drawLDRSymbol(ctx, x, y, w = 28, h = 11, color = '#f2f1ee', lightFrac = 0.4) {
  ctx.save();
  const rad = Math.max(w, h) * 0.76;
  ctx.strokeStyle = 'rgba(242,241,238,.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.stroke();
  drawResistorBox(ctx, x, y, w, h, color, '', lightFrac * 0.35);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 2; i++) {
    const ox = x - rad * 0.95 + i * 8;
    const oy = y - rad - 10 + i * 2;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + 9, oy + 9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ox + 9, oy + 9);
    ctx.lineTo(ox + 5, oy + 8);
    ctx.moveTo(ox + 9, oy + 9);
    ctx.lineTo(ox + 8, oy + 5);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawThermistorSymbol(ctx, x, y, w = 32, h = 12, color = '#f2f1ee', tempFrac = 0.25) {
  ctx.save();
  drawResistorBox(ctx, x, y, w, h, color, '', tempFrac * 0.45);
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y + h * 0.95);
  ctx.lineTo(x - w * 0.36, y + h * 0.95);
  ctx.lineTo(x + w * 0.58, y - h * 0.95);
  ctx.stroke();
  ctx.restore();
}

export function drawBatterySymbol(ctx, x, y, h = 32, color = '#f2f1ee', label = '') {
  const half = h / 2;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  // Left cell
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 14, y - half); ctx.lineTo(x - 14, y + half); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 7, y - half * 0.55); ctx.lineTo(x - 7, y + half * 0.55); ctx.stroke();
  // Dashed bridge
  ctx.lineWidth = 1.5; ctx.setLineDash([2, 3]);
  ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.stroke();
  ctx.setLineDash([]);
  // Right cell
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 7, y - half); ctx.lineTo(x + 7, y + half); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 14, y - half * 0.55); ctx.lineTo(x + 14, y + half * 0.55); ctx.stroke();
  if (label) {
    ctx.fillStyle = color;
    ctx.font = '600 9.5px "SF Mono",ui-monospace,monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + half + 14);
  }
  ctx.restore();
}

export function drawVariableResistor(ctx, x, y, w = 54, h = 20, color = '#f2f1ee', label = '', heatAlpha = 0) {
  ctx.save();
  drawResistorBox(ctx, x, y, w, h, color, label, heatAlpha);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  const x0 = x - w * 0.42, y0 = y + h * 0.95;
  const x1 = x + w * 0.42, y1 = y - h * 0.95;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x1 - 7, y1 + 1);
  ctx.moveTo(x1, y1); ctx.lineTo(x1 - 1, y1 + 7);
  ctx.stroke();
  ctx.restore();
}

export function drawSwitchSymbol(ctx, x, y, w = 34, isClosed = true, color = '#f2f1ee') {
  const lx = x - w / 2, rx = x + w / 2;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lx, y);
  if (isClosed) {
    ctx.lineTo(rx, y);
  } else {
    const ang = -32 * (Math.PI / 180);
    ctx.lineTo(lx + w * Math.cos(ang), y + w * Math.sin(ang));
  }
  ctx.stroke();
  [lx, rx].forEach(tx => {
    ctx.beginPath();
    ctx.arc(tx, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}
