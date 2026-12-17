/* ==========================================================================
   CIE AS Physics (9702, Topic 4.3) — Density, Hydrostatic Pressure & Upthrust
   p = ρgh Depth Column, Pressure-Difference Upthrust Derivation, & Floating/Sinking
   ========================================================================== */

import { MONO, TAU } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, V, canvases, hooks } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { pal } from '../../render/palette.js';
import { drawGrid, fillGlowDot } from '../../render/instruments.js';
import { drawPlotAxes, drawAreaShade, drawCurve, drawSlopeTriangle, mapX, mapY } from '../../render/graph-kit.js';
import { drawVectorArrow, drawTagPill } from '../../render/mechanics-kit.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { paintSlider } from '../../ui/sliders.js';
import { setDynPill, refreshDynDefault } from '../../ui/dyn-pill.js';
import { MECH_G } from './config.js';

export const P_ATM_KPA = 101.3;

export function calcHydroPressure(rho, h, includeAtm = false) {
  const dpPa = rho * MECH_G * h;
  const dpKpa = dpPa / 1000;
  const totalKpa = (includeAtm ? P_ATM_KPA : 0) + dpKpa;
  const gradKpaPerM = (rho * MECH_G) / 1000;
  return { dpPa, dpKpa, totalKpa, gradKpaPerM };
}

export function calcUpthrust(rhoFluid, hTop, blockH, area, rhoObj = 1800) {
  const h1 = Math.max(0.1, hTop);
  const h2 = h1 + blockH;
  const p1Kpa = (rhoFluid * MECH_G * h1) / 1000;
  const p2Kpa = (rhoFluid * MECH_G * h2) / 1000;
  const fTop = rhoFluid * MECH_G * h1 * area;
  const fBot = rhoFluid * MECH_G * h2 * area;
  const vol = area * blockH;
  const upthrust = fBot - fTop; // === rhoFluid * g * vol
  const weight = rhoObj * vol * MECH_G;
  const apparentW = Math.max(0, weight - upthrust);
  return { h1, h2, p1Kpa, p2Kpa, fTop, fBot, vol, upthrust, weight, apparentW };
}

export function calcBuoyancy(rhoFluid, rhoObj, blockH, area) {
  const vol = area * blockH;
  const weight = rhoObj * vol * MECH_G;
  const floats = rhoObj <= rhoFluid;
  const subFrac = floats ? Math.max(0.05, rhoObj / rhoFluid) : 1.0;
  const vDisp = vol * subFrac;
  const upthrust = rhoFluid * vDisp * MECH_G;
  const apparentW = Math.max(0, weight - upthrust);
  return { vol, weight, floats, subFrac, vDisp, upthrust, apparentW };
}

let geomK4 = { tankRect: null, plotRect: null, waterTopY: 0, waterBotY: 0 };
let dragK4 = null;

function fluidRgbByDensity(rho) {
  const stops = [
    [600, [251, 191, 36]],
    [800, [245, 158, 11]],
    [1000, [56, 189, 248]],
    [1250, [20, 184, 166]],
    [1600, [37, 99, 235]],
    [2000, [99, 102, 241]]
  ];
  const r = Math.max(600, Math.min(2000, rho));
  let rgb = stops[stops.length - 1][1];
  for (let i = 0; i < stops.length - 1; i++) {
    const [r0, c0] = stops[i], [r1, c1] = stops[i + 1];
    if (r <= r1) {
      const t = (r - r0) / (r1 - r0);
      rgb = [
        Math.round(c0[0] + (c1[0] - c0[0]) * t),
        Math.round(c0[1] + (c1[1] - c0[1]) * t),
        Math.round(c0[2] + (c1[2] - c0[2]) * t)
      ];
      break;
    }
  }
  const densT = (r - 600) / 1400;
  return { rC: rgb.join(','), densT };
}

function drawFluidTank(c, rect, surfaceY, rho, phase, colRgb) {
  // Continuous density-interpolated fluid colour (600 -> 2000 kg/m^3)
  const { rC, densT } = fluidRgbByDensity(rho);

  c.save();
  // Outer glass vessel
  c.fillStyle = 'rgba(15,23,42,.50)';
  c.strokeStyle = 'rgba(148,163,184,.28)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.roundRect(rect.x, rect.y, rect.w, rect.h, 11);
  c.fill();
  c.stroke();

  // Clipped liquid body with gentle meniscus surface wave
  c.save();
  c.beginPath();
  c.roundRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 9);
  c.clip();

  const fg = c.createLinearGradient(0, surfaceY, 0, rect.y + rect.h);
  fg.addColorStop(0, `rgba(${rC},${(0.25 + 0.12 * densT).toFixed(3)})`);
  fg.addColorStop(0.55, `rgba(${rC},${(0.16 + 0.08 * densT).toFixed(3)})`);
  fg.addColorStop(1, `rgba(${rC},${(0.30 + 0.16 * densT).toFixed(3)})`);
  c.fillStyle = fg;
  c.beginPath();
  c.moveTo(rect.x, rect.y + rect.h);
  c.lineTo(rect.x, surfaceY);
  const segs = 20;
  for (let i = 0; i <= segs; i++) {
    const sx = rect.x + (i / segs) * rect.w;
    const sy = surfaceY + Math.sin(phase * 2.8 + i * 0.55) * 1.8;
    c.lineTo(sx, sy);
  }
  c.lineTo(rect.x + rect.w, rect.y + rect.h);
  c.closePath();
  c.fill();

  // Bright meniscus highlight curve
  c.strokeStyle = `rgba(${rC},.82)`;
  c.lineWidth = 1.8;
  c.beginPath();
  for (let i = 0; i <= segs; i++) {
    const sx = rect.x + (i / segs) * rect.w;
    const sy = surfaceY + Math.sin(phase * 2.8 + i * 0.55) * 1.8;
    if (i === 0) c.moveTo(sx, sy); else c.lineTo(sx, sy);
  }
  c.stroke();

  // Specular vertical glass reflection streak
  c.fillStyle = 'rgba(255,255,255,.045)';
  c.fillRect(rect.x + 7, rect.y + 6, 8, rect.h - 12);
  c.restore();

  // Depth ruler ticks along left wall (0 to 5 m)
  const hSpan = rect.y + rect.h - 14 - surfaceY;
  c.strokeStyle = 'rgba(226,232,240,.30)';
  c.fillStyle = 'rgba(226,232,240,.58)';
  c.font = `600 8.5px ${MONO}`;
  c.textAlign = 'left';
  for (let m = 0; m <= 5; m++) {
    const ty = surfaceY + (m / 5) * hSpan;
    c.beginPath();
    c.moveTo(rect.x + 3, ty);
    c.lineTo(rect.x + 11, ty);
    c.stroke();
    if (m % 1 === 0 && hSpan > 90) {
      c.fillText(`${m}m`, rect.x + 14, ty + 3);
    }
  }
  c.restore();
  return { rC, hSpan };
}

export function dk4(dt = 0) {
  const modState = M.k4 || (M.k4 = { run: true, t: 0, phase: 0 });
  if (modState.phase === undefined) modState.phase = 0;
  if (dt > 0 && modState.run) {
    modState.phase += dt * 0.9;
  }

  const rho = V('k4Rho');
  const hDepth = V('k4H');
  const blockL = V('k4L');
  const area = V('k4A');
  const rhoObj = V('k4RhoObj');

  const v = ensureCanvas('k4');
  if (!v) return;
  const { ctx: c, w, h } = v;
  c.clearRect(0, 0, w, h);
  const p = pal('k4');
  drawGrid(c, w, h, p, 40);

  const compact = w < 460 || h < 260;
  const topPad = compact ? 50 : 66;
  const botPad = h - (compact ? 22 : 28);
  geomK4.tankRect = null;
  geomK4.plotRect = null;

  /* ==========================================================================
     VIEW 3: FLOATING, SINKING & APPARENT WEIGHT (Archimedes' Principle)
     ========================================================================== */
  if (S.viewK4 === 'float') {
    const buoy = calcBuoyancy(rho, rhoObj, blockL, area);
    const hasRight = w > 520;
    const splitX = hasRight ? Math.round(w * 0.52) : w;
    const tankRect = {
      x: compact ? 18 : 30,
      y: topPad + 14,
      w: Math.max(180, splitX - (compact ? 36 : 42)),
      h: Math.max(166, botPad - topPad - 22)
    };
    geomK4.tankRect = tankRect;

    // Slight water-level rise proportional to displaced volume
    const surfBaseY = tankRect.y + Math.round(tankRect.h * 0.30);
    const risePx = Math.min(18, buoy.vDisp * 32);
    const surfaceY = surfBaseY - risePx;
    const { rC } = drawFluidTank(c, tankRect, surfaceY, rho, modState.phase, p.accRgb);

    // Original waterline reference dashed marker
    c.save();
    c.strokeStyle = 'rgba(248,250,252,.22)';
    c.setLineDash([3, 3]);
    c.beginPath();
    c.moveTo(tankRect.x + 36, surfBaseY);
    c.lineTo(tankRect.x + tankRect.w - 10, surfBaseY);
    c.stroke();
    c.setLineDash([]);

    const bx = tankRect.x + Math.round(tankRect.w * 0.54);
    const bw = Math.max(46, Math.min(92, 40 + area * 88));
    const bh = Math.max(38, Math.min(82, 26 + blockL * 36));
    const bob = buoy.floats ? Math.sin(modState.phase * 2.2) * 2.2 : 0;

    // Position: if floats, exact submerged fraction below surfaceY; if sinks, rests near tank bottom or hangs from spring scale
    const useScale = S.k4Mode === 'b';
    let topY;
    if (buoy.floats) {
      topY = surfaceY - bh * (1 - buoy.subFrac) + bob;
    } else if (useScale) {
      topY = Math.min(tankRect.y + tankRect.h - bh - 30, surfaceY + (tankRect.y + tankRect.h - surfaceY) * 0.34);
    } else {
      topY = tankRect.y + tankRect.h - bh - 12;
    }
    const centerY = topY + bh * 0.5;

    // Top Spring Balance cord when mode === 'b'
    if (useScale) {
      c.strokeStyle = 'rgba(226,232,240,.58)';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(bx, tankRect.y - 4);
      c.lineTo(bx, topY);
      c.stroke();
      drawTagPill(c, bx, tankRect.y + 12, `T = ${buoy.apparentW.toFixed(0)} N`, '#fbbf24', {
        anchor: 'center', fontSize: 9, h: 15, bounds: tankRect, border: 'rgba(251,191,36,.45)'
      });
    }

    // Object block with metallic/wood/ice density-tinted body
    const objCol = buoy.floats ? '#38bdf8' : '#fb7185';
    const bgObj = c.createLinearGradient(bx - bw / 2, topY, bx + bw / 2, topY + bh);
    bgObj.addColorStop(0, 'rgba(51,65,85,.94)');
    bgObj.addColorStop(1, 'rgba(15,23,42,.96)');
    c.fillStyle = bgObj;
    c.strokeStyle = objCol;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(bx - bw / 2, topY, bw, bh, 7);
    c.fill();
    c.stroke();

    // Subtle submerged tint overlay inside block below waterline
    const subTopY = Math.max(topY, surfaceY);
    if (subTopY < topY + bh) {
      c.fillStyle = `rgba(${rC},.22)`;
      c.fillRect(bx - bw / 2 + 1.5, subTopY, bw - 3, topY + bh - subTopY - 1.5);
    }

    c.fillStyle = '#f8fafc';
    c.font = `700 9.5px ${MONO}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(`${Math.round(rhoObj)} kg/m³`, bx, centerY);

    // Force vectors: Weight W downward (coral), Upthrust F_u upward (emerald)
    const fMax = Math.max(2000, buoy.weight, buoy.upthrust);
    const wLen = Math.max(24, Math.min(64, (buoy.weight / fMax) * 62));
    const uLen = Math.max(24, Math.min(64, (buoy.upthrust / fMax) * 62));
    drawVectorArrow(c, bx - bw * 0.22, centerY, bx - bw * 0.22, centerY + wLen, '#fb7185', `W=${buoy.weight.toFixed(0)}N`, {
      lw: 2.5, labelPos: 'left', pad: 8, bounds: tankRect, border: 'rgba(251,113,133,.45)'
    });
    drawVectorArrow(c, bx + bw * 0.22, centerY, bx + bw * 0.22, centerY - uLen, p.green, `Fᵤ=${buoy.upthrust.toFixed(0)}N`, {
      lw: 2.5, labelPos: 'right', pad: 8, bounds: tankRect, border: 'rgba(52,211,153,.45)'
    });

    // Status pill at bottom of tank
    const stTxt = buoy.floats
      ? `${T('k4CvFloats')} (${(buoy.subFrac * 100).toFixed(0)}% ${T('k4CvSubmerged')})`
      : `${T('k4CvSinks')} (W > Fᵤ · T = ${buoy.apparentW.toFixed(0)} N)`;
    drawTagPill(c, tankRect.x + tankRect.w * 0.5, tankRect.y + tankRect.h - 13, stTxt, buoy.floats ? p.green : '#fb7185', {
      anchor: 'center', fontSize: 9, h: 16, bounds: tankRect
    });
    c.restore();

    // Right Chamber: Buoyancy Force Balance & Displaced Volume Gauge
    if (hasRight) {
      const cardRect = {
        x: splitX + 10,
        y: topPad + 14,
        w: Math.max(170, w - splitX - 38),
        h: Math.max(166, botPad - topPad - 22)
      };
      c.save();
      c.fillStyle = 'rgba(15,23,42,.50)';
      c.strokeStyle = 'rgba(148,163,184,.18)';
      c.lineWidth = 1;
      c.beginPath();
      c.roundRect(cardRect.x, cardRect.y, cardRect.w, cardRect.h, 13);
      c.fill();
      c.stroke();

      const lx = cardRect.x + 16;
      const rw = cardRect.w - 32;
      drawTagPill(c, lx, cardRect.y + 18, T('k4CvArchTitle'), '#38bdf8', { anchor: 'left', fontSize: 8.5, h: 15 });

      const fRef = Math.max(1000, buoy.weight, buoy.upthrust);
      const bars = [
        { lbl: T('k4CvWeightBar'), val: `${buoy.weight.toFixed(0)} N`, frac: buoy.weight / fRef, col: '#fb7185' },
        { lbl: T('k4CvUpBar'), val: `${buoy.upthrust.toFixed(0)} N`, frac: buoy.upthrust / fRef, col: p.green },
        { lbl: T('k4CvAppBar'), val: `${buoy.apparentW.toFixed(0)} N`, frac: buoy.apparentW / fRef, col: '#fbbf24' }
      ];
      let sy = cardRect.y + 52;
      bars.forEach(b => {
        c.fillStyle = 'rgba(148,163,184,.90)'; c.font = `600 9.5px ${MONO}`; c.textAlign = 'left';
        c.fillText(b.lbl, lx, sy);
        c.fillStyle = b.col; c.font = `700 10.5px ${MONO}`; c.textAlign = 'right';
        c.fillText(b.val, lx + rw, sy);
        c.fillStyle = 'rgba(255,255,255,.07)';
        c.beginPath(); c.roundRect(lx, sy + 7, rw, 9, 3); c.fill();
        c.fillStyle = b.col;
        c.beginPath(); c.roundRect(lx, sy + 7, Math.max(3, rw * Math.min(1, b.frac)), 9, 3); c.fill();
        sy += 44;
      });

      // Submerged fraction summary box
      c.fillStyle = 'rgba(56,189,248,.08)';
      c.strokeStyle = 'rgba(56,189,248,.30)';
      c.beginPath();
      c.roundRect(lx, cardRect.y + cardRect.h - 62, rw, 46, 9);
      c.fill();
      c.stroke();
      c.fillStyle = '#38bdf8';
      c.font = `650 9.5px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(`ρ_obj / ρ_fluid = ${(rhoObj / rho).toFixed(2)}`, cardRect.x + cardRect.w * 0.5, cardRect.y + cardRect.h - 44);
      c.fillStyle = p.ink;
      c.font = `600 9px ${MONO}`;
      c.fillText(`V_disp = ${buoy.vDisp.toFixed(3)} m³ (${(buoy.subFrac * 100).toFixed(0)}%)`, cardRect.x + cardRect.w * 0.5, cardRect.y + cardRect.h - 27);
      c.restore();
    }
    return;
  }

  /* ==========================================================================
     VIEW 2: PRESSURE-DIFFERENCE UPTHRUST DERIVATION (Fᵤ = (p₂ − p₁)A = ρgV)
     ========================================================================== */
  if (S.viewK4 === 'upthrust') {
    const safeH1 = Math.min(Math.max(0.2, hDepth), 5.0 - blockL - 0.1);
    const up = calcUpthrust(rho, safeH1, blockL, area, rhoObj);
    const hasRight = w > 520;
    const splitX = hasRight ? Math.round(w * 0.50) : w;
    const tankRect = {
      x: compact ? 18 : 30,
      y: topPad + 10,
      w: Math.max(180, splitX - (compact ? 36 : 42)),
      h: Math.max(166, botPad - topPad - 18)
    };
    geomK4.tankRect = tankRect;

    const surfaceY = tankRect.y + 28;
    const { hSpan, rC } = drawFluidTank(c, tankRect, surfaceY, rho, modState.phase, p.accRgb);
    geomK4.waterTopY = surfaceY;
    geomK4.waterBotY = surfaceY + hSpan;

    const y1 = surfaceY + (up.h1 / 5.0) * hSpan;
    const y2 = surfaceY + (up.h2 / 5.0) * hSpan;
    const bx = tankRect.x + Math.round(tankRect.w * 0.56);
    const bw = Math.max(54, Math.min(98, 42 + area * 92));
    const bh = Math.max(26, y2 - y1);

    c.save();
    // Suspension rod to top balance
    c.strokeStyle = 'rgba(226,232,240,.52)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(bx, tankRect.y);
    c.lineTo(bx, y1);
    c.stroke();

    // Submerged cylinder/prism block
    const blkG = c.createLinearGradient(bx - bw / 2, y1, bx + bw / 2, y2);
    blkG.addColorStop(0, 'rgba(51,65,85,.94)');
    blkG.addColorStop(1, 'rgba(15,23,42,.98)');
    c.fillStyle = blkG;
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(bx - bw / 2, y1, bw, bh, 6);
    c.fill();
    c.stroke();

    c.fillStyle = '#f8fafc';
    c.font = `700 9.5px ${MONO}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(`V = ${up.vol.toFixed(2)} m³`, bx, (y1 + y2) * 0.5);

    // Top pressure arrows pushing DOWN (smaller: p₁ = ρgh₁)
    const pScale = 34 / Math.max(40, up.p2Kpa);
    const topArrLen = Math.max(10, Math.min(34, up.p1Kpa * pScale));
    const botArrLen = Math.max(16, Math.min(48, up.p2Kpa * pScale));
    [-0.30, 0, 0.30].forEach(u => {
      drawVectorArrow(c, bx + u * bw, y1 - topArrLen - 2, bx + u * bw, y1 - 2, '#38bdf8', '', { lw: 1.9, head: 6 });
      drawVectorArrow(c, bx + u * bw, y2 + botArrLen + 2, bx + u * bw, y2 + 2, p.green, '', { lw: 2.2, head: 6.5 });
    });

    // Equal & opposite lateral pressure arrows canceling horizontally
    const midY = (y1 + y2) * 0.5;
    drawVectorArrow(c, bx - bw / 2 - 20, midY, bx - bw / 2 - 3, midY, 'rgba(148,163,184,.58)', '', { lw: 1.4, head: 5 });
    drawVectorArrow(c, bx + bw / 2 + 20, midY, bx + bw / 2 + 3, midY, 'rgba(148,163,184,.58)', '', { lw: 1.4, head: 5 });

    // Top & bottom force pills
    drawTagPill(c, bx + bw * 0.5 + 10, y1 - 10, `F₁ = ${up.fTop.toFixed(0)} N`, '#38bdf8', {
      anchor: 'left', fontSize: 8.8, h: 15, bounds: tankRect, border: 'rgba(56,189,248,.42)'
    });
    drawTagPill(c, bx + bw * 0.5 + 10, y2 + 12, `F₂ = ${up.fBot.toFixed(0)} N`, p.green, {
      anchor: 'left', fontSize: 8.8, h: 15, bounds: tankRect, border: 'rgba(52,211,153,.45)'
    });

    drawTagPill(c, tankRect.x + tankRect.w - 10, tankRect.y + 13, T('k4CvDragDepth'), '#94a3b8', {
      anchor: 'right', fontSize: 8.2, h: 14, bg: 'rgba(13,15,20,.82)'
    });
    c.restore();

    // Right Chamber: Live Step-by-Step CIE 9702 Derivation Card
    if (hasRight) {
      const cardRect = {
        x: splitX + 10,
        y: topPad + 10,
        w: Math.max(170, w - splitX - 38),
        h: Math.max(166, botPad - topPad - 18)
      };
      c.save();
      c.fillStyle = 'rgba(15,23,42,.50)';
      c.strokeStyle = 'rgba(148,163,184,.18)';
      c.lineWidth = 1;
      c.beginPath();
      c.roundRect(cardRect.x, cardRect.y, cardRect.w, cardRect.h, 13);
      c.fill();
      c.stroke();

      const lx = cardRect.x + 16;
      const rw = cardRect.w - 32;
      drawTagPill(c, lx, cardRect.y + 18, T('k4CvDerivTitle'), p.green, { anchor: 'left', fontSize: 8.5, h: 15 });

      const rows = [
        { k: `1. ${T('k4CvTopF')} (h₁ = ${up.h1.toFixed(2)} m)`, v: `F₁ = p₁A = ${up.fTop.toFixed(0)} N ↓`, col: '#38bdf8' },
        { k: `2. ${T('k4CvBotF')} (h₂ = ${up.h2.toFixed(2)} m)`, v: `F₂ = p₂A = ${up.fBot.toFixed(0)} N ↑`, col: p.green },
        { k: `3. ${T('k4CvDiffF')} (Δh = L = ${blockL.toFixed(2)} m)`, v: `Fᵤ = F₂ − F₁ = ${up.upthrust.toFixed(0)} N ↑`, col: '#fbbf24' }
      ];
      let sy = cardRect.y + 52;
      rows.forEach(rwItem => {
        c.fillStyle = 'rgba(148,163,184,.90)'; c.font = `600 9px ${MONO}`; c.textAlign = 'left';
        c.fillText(rwItem.k, lx, sy);
        c.fillStyle = rwItem.col; c.font = `700 11px ${MONO}`;
        c.fillText(rwItem.v, lx, sy + 17);
        c.strokeStyle = 'rgba(148,163,184,.12)';
        c.beginPath(); c.moveTo(lx, sy + 28); c.lineTo(lx + rw, sy + 28); c.stroke();
        sy += 44;
      });

      // Depth-invariance exam key callout
      c.fillStyle = 'rgba(52,211,153,.09)';
      c.strokeStyle = 'rgba(52,211,153,.34)';
      c.beginPath();
      c.roundRect(lx, cardRect.y + cardRect.h - 62, rw, 46, 9);
      c.fill();
      c.stroke();
      c.fillStyle = p.green;
      c.font = `650 9.5px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(`Fᵤ = ρgΔhA = ρgV = ${up.upthrust.toFixed(0)} N`, cardRect.x + cardRect.w * 0.5, cardRect.y + cardRect.h - 44);
      c.fillStyle = p.ink;
      c.font = `600 8.8px ${MONO}`;
      c.fillText(T('k4CvDepthConst'), cardRect.x + cardRect.w * 0.5, cardRect.y + cardRect.h - 27);
      c.restore();
    }
    return;
  }

  /* ==========================================================================
     VIEW 1: HYDROSTATIC PRESSURE COLUMN + FIXED-AXIS p–h GRAPH (Δp = ρgh)
     ========================================================================== */
  const incAtm = S.k4Mode === 'b';
  const hp = calcHydroPressure(rho, hDepth, incAtm);
  const hasRight = w > 520;
  const splitX = hasRight ? Math.round(w * 0.42) : w;
  const tankRect = {
    x: compact ? 18 : 26,
    y: topPad + 10,
    w: Math.max(166, splitX - (compact ? 36 : 36)),
    h: Math.max(166, botPad - topPad - 18)
  };
  geomK4.tankRect = tankRect;

  const surfaceY = tankRect.y + 28;
  const { hSpan, rC } = drawFluidTank(c, tankRect, surfaceY, rho, modState.phase, p.accRgb);
  geomK4.waterTopY = surfaceY;
  geomK4.waterBotY = surfaceY + hSpan;

  const probeX = tankRect.x + Math.round(tankRect.w * 0.56);
  const probeY = surfaceY + (hDepth / 5.0) * hSpan;

  c.save();
  // Atmospheric pressure arrows above surface when Total mode active
  if (incAtm) {
    [-22, 0, 22].forEach(dx => {
      drawVectorArrow(c, probeX + dx, tankRect.y + 6, probeX + dx, surfaceY - 3, '#fbbf24', '', { lw: 1.5, head: 5 });
    });
    drawTagPill(c, tankRect.x + tankRect.w - 8, tankRect.y + 13, 'p_atm = 101.3 kPa', '#fbbf24', {
      anchor: 'right', fontSize: 8.2, h: 14, bg: 'rgba(13,15,20,.82)'
    });
  } else {
    drawTagPill(c, tankRect.x + tankRect.w - 8, tankRect.y + 13, `ρ = ${Math.round(rho)} kg/m³`, `rgb(${rC})`, {
      anchor: 'right', fontSize: 8.5, h: 14, bg: 'rgba(13,15,20,.82)'
    });
  }

  // Depth caliper vertical line
  c.strokeStyle = 'rgba(251,191,36,.48)';
  c.setLineDash([3, 3]);
  c.beginPath();
  c.moveTo(probeX, surfaceY);
  c.lineTo(probeX, probeY);
  c.stroke();
  c.setLineDash([]);

  // Isotropic fluid pressure arrows converging on probe (length grows with h!)
  const arrLen = Math.max(10, Math.min(34, 8 + (hp.dpKpa / 98) * 26));
  drawVectorArrow(c, probeX - arrLen - 9, probeY, probeX - 9, probeY, '#38bdf8', '', { lw: 1.9, head: 5.5 });
  drawVectorArrow(c, probeX + arrLen + 9, probeY, probeX + 9, probeY, '#38bdf8', '', { lw: 1.9, head: 5.5 });
  drawVectorArrow(c, probeX, probeY + arrLen + 9, probeX, probeY + 9, p.green, '', { lw: 1.9, head: 5.5 });

  // Submersible pressure sensor capsule
  c.fillStyle = '#0f172a';
  c.strokeStyle = '#fbbf24';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(probeX, probeY, 7.5, 0, TAU);
  c.fill();
  c.stroke();
  fillGlowDot(c, probeX, probeY, 3.0, '#fbbf24', 0.35, '#fbbf24', 1.6);

  drawTagPill(c, probeX, Math.min(tankRect.y + tankRect.h - 16, probeY + arrLen + 22),
    `h=${hDepth.toFixed(1)}m · ${hp.totalKpa.toFixed(1)} kPa`, '#fbbf24', {
      anchor: 'center', fontSize: 8.8, h: 15, bounds: tankRect, border: 'rgba(251,191,36,.40)'
    });
  c.restore();

  // Right-hand Fixed-Axis p–h Linear Graph (0–5 m × 0–220 kPa)
  if (hasRight) {
    const rect = { x: splitX + 34, y: topPad + 16, w: w - splitX - 58, h: Math.max(110, botPad - topPad - 34) };
    geomK4.plotRect = rect;
    const pMax = 220;
    const pFn = hh => (incAtm ? P_ATM_KPA : 0) + (rho * MECH_G * hh) / 1000;

    drawPlotAxes(c, rect, { min: 0, max: 5, major: 1, unit: 'm' }, { min: 0, max: pMax, major: 55 }, p, {
      title: `${T('k4CvPhTitle')}  (${T('k4CvSlope')} = ρg = ${hp.gradKpaPerM.toFixed(2)} kPa/m)`
    });

    if (S.ghost.k4) {
      const gFn = hh => (S.ghost.k4.k4Mode === 'b' ? P_ATM_KPA : 0) + (S.ghost.k4.k4Rho * MECH_G * hh) / 1000;
      drawCurve(c, rect, 0, 5, 0, pMax, gFn, { col: 'rgba(242,230,208,.50)', lw: 1.8, dash: [5, 4], glow: false, clamp: true });
    }

    drawAreaShade(c, rect, 0, hDepth, 0, pMax, pFn, p.accRgb, 0.16, 0);
    drawCurve(c, rect, 0, 5, 0, pMax, pFn, { col: p.wave, lw: 2.6, glow: true, clamp: true });

    // Gradient triangle between h = 1 m and h = 3.5 m
    drawSlopeTriangle(
      c,
      mapX(rect, 1.0, 0, 5), mapY(rect, pFn(1.0), 0, pMax),
      mapX(rect, 3.5, 0, 5), mapY(rect, pFn(3.5), 0, pMax),
      '#fbbf24', 'Δh = 2.5 m', `Δp = ${(pFn(3.5) - pFn(1.0)).toFixed(1)} kPa`, 'br'
    );

    // Live cursor dot
    const px = mapX(rect, hDepth, 0, 5);
    const py = mapY(rect, Math.min(pMax, hp.totalKpa), 0, pMax);
    fillGlowDot(c, px, py, 5.0, '#fbbf24', 0.30, '#fbbf24', 2.0);
    drawTagPill(c, px + (hDepth > 3.6 ? -10 : 10), py - 14, `p = ${hp.totalKpa.toFixed(1)} kPa`, '#fbbf24', {
      anchor: hDepth > 3.6 ? 'right' : 'left', fontSize: 9.2, h: 15, bounds: rect, border: 'rgba(251,191,36,.42)'
    });
  }
}

export function bindDragK4() {
  const cv = canvases.k4;
  if (!cv) return;

  const apply = (x, y) => {
    if (dragK4 === 'tank' && geomK4.waterBotY > geomK4.waterTopY) {
      const frac = Math.max(0.04, Math.min(0.96, (y - geomK4.waterTopY) / (geomK4.waterBotY - geomK4.waterTopY)));
      const maxH = S.viewK4 === 'upthrust' ? Math.max(0.5, 4.9 - S.k4L) : 5.0;
      const nextH = Math.max(0.2, Math.min(maxH, Math.round(frac * 5.0 * 10) / 10));
      if (nextH !== S.k4H) {
        S.k4H = nextH;
        const el = document.getElementById('sk4h');
        if (el) { el.value = nextH.toFixed(1); paintSlider(el); }
        SFX.tick(780 + frac * 240);
        hooks.upd?.('k4');
        setDynPill('k4', `h = ${nextH.toFixed(1)} m`, true);
      }
    } else if (dragK4 === 'plot' && geomK4.plotRect) {
      const pr = geomK4.plotRect;
      const frac = Math.max(0, Math.min(1, (x - pr.x) / Math.max(60, pr.w)));
      const nextH = Math.max(0.1, Math.min(5.0, Math.round(frac * 50) / 10));
      if (nextH !== S.k4H) {
        S.k4H = nextH;
        const el = document.getElementById('sk4h');
        if (el) { el.value = nextH.toFixed(1); paintSlider(el); }
        SFX.tick(780 + frac * 240);
        hooks.upd?.('k4');
        setDynPill('k4', `h = ${nextH.toFixed(1)} m`, true);
      }
    }
  };

  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (S.viewK4 !== 'float' && geomK4.tankRect) {
      const tr = geomK4.tankRect;
      if (x >= tr.x && x <= tr.x + tr.w && y >= tr.y && y <= tr.y + tr.h) {
        dragK4 = 'tank';
        cv.setPointerCapture(e.pointerId);
        apply(x, y);
        return;
      }
    }
    if (S.viewK4 === 'hydro' && geomK4.plotRect) {
      const pr = geomK4.plotRect;
      if (x >= pr.x && x <= pr.x + pr.w && y >= pr.y && y <= pr.y + pr.h) {
        dragK4 = 'plot';
        cv.setPointerCapture(e.pointerId);
        apply(x, y);
      }
    }
  });

  cv.addEventListener('pointermove', e => {
    if (APP.activeMod !== 'k4') return;
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (S.viewK4 === 'float') {
      cv.style.cursor = 'default';
    } else if (geomK4.tankRect && x >= geomK4.tankRect.x && x <= geomK4.tankRect.x + geomK4.tankRect.w) {
      cv.style.cursor = 'ns-resize';
    } else if (S.viewK4 === 'hydro' && geomK4.plotRect && x >= geomK4.plotRect.x) {
      cv.style.cursor = 'ew-resize';
    } else {
      cv.style.cursor = 'default';
    }
    if (!dragK4) return;
    apply(x, y);
  });

  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => {
    if (dragK4) {
      dragK4 = null;
      refreshDynDefault('k4');
    }
  }));
}
