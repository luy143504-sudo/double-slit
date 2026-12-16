/* ==========================================================================
   Shared Scientific Plot & Calculus Helpers (I-V, v-t, N-t, E-x Graphs)
   Zero shadowBlur — crisp dual-stroke glow & CIE 9702 gradient triangles
   ========================================================================== */

import { MONO, TAU } from '../core/dom.js';
import { drawGrid, drawHRuler, drawVRuler, strokeGlow, fillGlowDot } from './instruments.js';

export function mapX(rect, xVal, xMin, xMax) {
  return rect.x + ((xVal - xMin) / ((xMax - xMin) || 1)) * rect.w;
}

export function mapY(rect, yVal, yMin, yMax) {
  return rect.y + rect.h - ((yVal - yMin) / ((yMax - yMin) || 1)) * rect.h;
}

export function drawPlotAxes(c, rect, xCfg, yCfg, p, opts = {}) {
  if (opts.gridStep) drawGrid(c, rect.x + rect.w, rect.y + rect.h, p, opts.gridStep);
  const yAxisX = xCfg.min <= 0 && xCfg.max >= 0 ? mapX(rect, 0, xCfg.min, xCfg.max) : rect.x;
  const xAxisY = yCfg.min <= 0 && yCfg.max >= 0 ? mapY(rect, 0, yCfg.min, yCfg.max) : rect.y + rect.h;

  drawVRuler(c, rect.x, rect.y, rect.y + rect.h, yCfg.min, yCfg.max, yCfg.major, yCfg.minor || 2, p, yCfg.alignRight !== false);
  drawHRuler(c, rect.x, rect.x + rect.w, xAxisY, xCfg.min, xCfg.max, xCfg.major, xCfg.minor || 2, p, xCfg.unit || '', !!xCfg.above);

  if (yAxisX !== rect.x) {
    c.strokeStyle = p.axis;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(yAxisX + 0.5, rect.y);
    c.lineTo(yAxisX + 0.5, rect.y + rect.h);
    c.stroke();
  }
  if (opts.title) {
    c.fillStyle = p.label;
    c.font = `600 10.5px ${MONO}`;
    c.textAlign = 'left';
    c.fillText(opts.title, rect.x + 6, rect.y - 10);
  }
}

export function drawAreaShade(c, rect, xMin, xMax, yMin, yMax, fn, colRgb, alphaTop = 0.24, baselineY = 0) {
  const basePy = Math.max(rect.y, Math.min(rect.y + rect.h, mapY(rect, baselineY, yMin, yMax)));
  const g = c.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
  g.addColorStop(0, `rgba(${colRgb},${alphaTop})`);
  g.addColorStop(1, `rgba(${colRgb},0.02)`);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(rect.x, basePy);
  for (let px = 0; px <= rect.w; px += 2) {
    const xv = xMin + (px / (rect.w || 1)) * (xMax - xMin);
    const yv = fn(xv);
    const py = Math.max(rect.y - 2, Math.min(rect.y + rect.h + 2, mapY(rect, yv, yMin, yMax)));
    c.lineTo(rect.x + px, py);
  }
  c.lineTo(rect.x + rect.w, basePy);
  c.closePath();
  c.fill();
}

export function drawCurve(c, rect, xMin, xMax, yMin, yMax, fn, opts = {}) {
  const {
    col = '#60a5fa',
    lw = 2.6,
    dash = null,
    glow = true,
    glowCol = col,
    clamp = false
  } = opts;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (dash) c.setLineDash(dash);
  c.beginPath();
  let started = false;
  for (let px = 0; px <= rect.w; px += 2) {
    const xv = xMin + (px / (rect.w || 1)) * (xMax - xMin);
    const yv = fn(xv);
    if (!Number.isFinite(yv)) {
      started = false;
      continue;
    }
    let py = mapY(rect, yv, yMin, yMax);
    if (clamp) py = Math.max(rect.y, Math.min(rect.y + rect.h, py));
    if (!started) {
      c.moveTo(rect.x + px, py);
      started = true;
    } else {
      c.lineTo(rect.x + px, py);
    }
  }
  if (glow) strokeGlow(c, lw, col, 0.22, 2.5, glowCol);
  else {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
  }
  c.setLineDash([]);
  c.restore();
}

export function drawSlopeTriangle(c, x1, y1, x2, y2, col, dxText = 'Δx', dyText = 'Δy', corner = 'br') {
  const cx = corner === 'br' ? x2 : x1;
  const cy = corner === 'br' ? y1 : y2;
  const hSide = cy >= (y1 + y2) / 2 ? 1 : -1; // horizontal leg below (+1) or above (-1)
  const vSide = cx >= (x1 + x2) / 2 ? 1 : -1; // vertical leg right (+1) or left (-1)

  c.save();
  c.strokeStyle = col;
  c.lineWidth = 1.4;
  c.setLineDash([4, 3]);
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(cx, cy);
  c.lineTo(x2, y2);
  c.stroke();
  c.setLineDash([]);

  c.font = `600 10px ${MONO}`;
  const drawPillLbl = (txt, lx, ly, align) => {
    if (!txt) return;
    const tw = c.measureText(txt).width + 10;
    const bx = align === 'center' ? lx - tw / 2 : (align === 'left' ? lx - 5 : lx - tw + 5);
    c.fillStyle = 'rgba(12,15,24,.84)';
    c.beginPath();
    c.roundRect(bx, ly - 11, tw, 15, 5);
    c.fill();
    c.fillStyle = col;
    c.textAlign = align;
    c.fillText(txt, lx, ly);
  };

  drawPillLbl(dxText, (x1 + x2) / 2, cy + (hSide > 0 ? 15 : -7), 'center');
  drawPillLbl(dyText, cx + (vSide > 0 ? 8 : -8), (y1 + y2) / 2 + 3, vSide > 0 ? 'left' : 'right');
  c.restore();
}

export function drawCrosshairPoint(c, rect, xVal, yVal, xMin, xMax, yMin, yMax, col, label = '') {
  const px = mapX(rect, xVal, xMin, xMax);
  const py = mapY(rect, yVal, yMin, yMax);
  c.save();
  c.strokeStyle = 'rgba(255,255,255,.22)';
  c.lineWidth = 1;
  c.setLineDash([3, 3]);
  c.beginPath();
  c.moveTo(px, rect.y);
  c.lineTo(px, rect.y + rect.h);
  c.moveTo(rect.x, py);
  c.lineTo(rect.x + rect.w, py);
  c.stroke();
  c.setLineDash([]);
  fillGlowDot(c, px, py, 5.5, col, 0.24, col, 2.0);
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(px, py, 2.2, 0, TAU);
  c.fill();
  if (label) {
    c.fillStyle = col;
    c.font = `600 10px ${MONO}`;
    c.textAlign = px > rect.x + rect.w * 0.72 ? 'right' : 'left';
    c.fillText(label, px + (px > rect.x + rect.w * 0.72 ? -10 : 10), py - 8);
  }
  c.restore();
}
