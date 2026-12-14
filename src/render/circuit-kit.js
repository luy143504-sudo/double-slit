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

export function drawNodeDot(ctx, x, y, color = '#f2f1ee', r = 3.5) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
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
