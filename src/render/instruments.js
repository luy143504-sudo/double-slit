/* ==========================================================================
   Canvas Precision Grid, Rulers & Calipers
   ========================================================================== */

import { MONO } from '../core/dom.js';

export function drawGrid(c, w, h, p, step = 40) {
  c.strokeStyle = p.grid;
  c.lineWidth = 1;
  c.beginPath();
  for (let x = step; x < w; x += step) {
    c.moveTo(x + 0.5, 0);
    c.lineTo(x + 0.5, h);
  }
  for (let y = step; y < h; y += step) {
    c.moveTo(0, y + 0.5);
    c.lineTo(w, y + 0.5);
  }
  c.stroke();
}

export function drawHRuler(c, x0, x1, y, minV, maxV, majorStep, minorDiv, p, unit = '', above = false) {
  const len = x1 - x0;
  if (len <= 0) return;
  c.strokeStyle = p.ruler;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x0, y + 0.5);
  c.lineTo(x1, y + 0.5);
  const totalMinor = Math.round((maxV - minV) / (majorStep / minorDiv));
  const dir = above ? -1 : 1;
  for (let i = 0; i <= totalMinor; i++) {
    const val = minV + i * (majorStep / minorDiv);
    const px = x0 + ((val - minV) / (maxV - minV)) * len;
    const isMajor = i % minorDiv === 0;
    c.moveTo(px + 0.5, y);
    c.lineTo(px + 0.5, y + dir * (isMajor ? 6 : 3));
  }
  c.stroke();
  c.fillStyle = p.tickTxt;
  c.font = `500 10px ${MONO}`;
  c.textAlign = 'center';
  for (let v = minV; v <= maxV + 1e-6; v += majorStep) {
    const px = x0 + ((v - minV) / (maxV - minV)) * len;
    const lbl = (Math.abs(v - Math.round(v)) < 1e-3 ? Math.round(v) : v.toFixed(1)) +
      (Math.abs(v - maxV) < 1e-3 && unit ? ' ' + unit : '');
    c.fillText(lbl, px, y + dir * (above ? 10 : 15));
  }
}

export function drawVRuler(c, x, y0, y1, minV, maxV, majorStep, minorDiv, p, alignRight = false) {
  const len = y1 - y0;
  if (len <= 0) return;
  c.strokeStyle = p.ruler;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x + 0.5, y0);
  c.lineTo(x + 0.5, y1);
  const totalMinor = Math.round((maxV - minV) / (majorStep / minorDiv));
  const dir = alignRight ? -1 : 1;
  for (let i = 0; i <= totalMinor; i++) {
    const val = minV + i * (majorStep / minorDiv);
    const py = y1 - ((val - minV) / (maxV - minV)) * len;
    const isMajor = i % minorDiv === 0;
    c.moveTo(x, py + 0.5);
    c.lineTo(x + dir * (isMajor ? 6 : 3), py + 0.5);
  }
  c.stroke();
  c.fillStyle = p.tickTxt;
  c.font = `500 9.5px ${MONO}`;
  c.textAlign = alignRight ? 'right' : 'left';
  for (let v = minV; v <= maxV + 1e-6; v += majorStep) {
    const py = y1 - ((v - minV) / (maxV - minV)) * len;
    const lbl = Math.abs(v - Math.round(v)) < 1e-3 ? String(Math.round(v)) : v.toFixed(1);
    c.fillText(lbl, x + dir * 9, py + 3.5);
  }
}

export function drawCaliper(c, x1, y1, x2, y2, text, col, alpha = 1) {
  if (alpha < 0.02) return;
  c.save();
  c.globalAlpha = alpha;
  c.strokeStyle = col;
  c.fillStyle = col;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy) || 1;
  const nx = (-dy / L) * 5;
  const ny = (dx / L) * 5;
  c.moveTo(x1 - nx, y1 - ny);
  c.lineTo(x1 + nx, y1 + ny);
  c.moveTo(x2 - nx, y2 - ny);
  c.lineTo(x2 + nx, y2 + ny);
  c.stroke();
  if (text) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    c.font = `650 10.5px ${MONO}`;
    const tw = c.measureText(text).width + 12;
    const vertical = Math.abs(dy) > Math.abs(dx);
    const bx = vertical ? mx + 8 : mx - tw / 2;
    const by = vertical ? my - 10 : my - 23;
    c.fillStyle = 'rgba(12,15,24,.82)';
    c.beginPath();
    c.roundRect(bx, by, tw, 19, 6);
    c.fill();
    c.fillStyle = '#ffffff';
    c.textAlign = 'left';
    c.fillText(text, bx + 6, by + 13);
  }
  c.restore();
}

export function strokeGlow(c, lw, col, glowAlpha = 0.20, glowScale = 2.6, glowCol = col) {
  c.save();
  c.globalAlpha *= glowAlpha;
  c.strokeStyle = glowCol;
  c.lineWidth = lw * glowScale;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
  c.restore();
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.stroke();
}

export function fillGlowDot(c, x, y, r, col, glowAlpha = 0.22, glowCol = col, glowScale = 2.0) {
  c.save();
  c.globalAlpha *= glowAlpha;
  c.fillStyle = glowCol;
  c.beginPath();
  c.arc(x, y, r * glowScale, 0, Math.PI * 2);
  c.fill();
  c.restore();
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
