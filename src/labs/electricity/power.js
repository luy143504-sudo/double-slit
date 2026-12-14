/* ==========================================================================
   CIE AS Physics (9702, Topic 9.2) — Potential Difference & Power Renderer
   Dual-stroke glow & CIE/IEC standard circuit symbols
   ========================================================================== */

import { MONO, TAU } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, V, canvases, hooks } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { pal } from '../../render/palette.js';
import { drawGrid, strokeGlow, fillGlowDot } from '../../render/instruments.js';
import { drawWire, drawNodeDot, drawCurrentArrow, drawCellSymbol, drawResistorBox, drawMeterCircle } from '../../render/circuit-kit.js';
import { drawPlotAxes, drawAreaShade, drawCurve, mapX, mapY } from '../../render/graph-kit.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { paintSlider } from '../../ui/sliders.js';
import { setDynPill, refreshDynDefault } from '../../ui/dyn-pill.js';

let geomE2 = { cx: 300, cy: 215, rect: null, leftX: 90, rightX: 520, topY: 110, botY: 310 };

export function de2(dt = 0) {
  const modState = M.e2 || (M.e2 = { run: true, t: 0, phase: 0 });
  if (modState.phase === undefined) modState.phase = 0;

  const Vsup = Math.max(0.5, V('e2V'));
  const R1 = Math.max(0.5, V('e2R1'));
  const R2 = Math.max(0.5, V('e2R2'));
  const tSel = Math.max(0.5, V('e2T'));
  const isPar = S.e2Mode === 'parallel';

  const Iloop = S.viewE2 === 'energy'
    ? Vsup / R1
    : (isPar ? Vsup * (1 / R1 + 1 / R2) : Vsup / (R1 + R2));

  if (dt > 0 && modState.run) {
    modState.phase += dt * Math.min(2.2, 0.25 + Iloop * 0.16);
  }

  const v = ensureCanvas('e2');
  if (!v) return;
  const { ctx: c, w, h } = v;
  c.clearRect(0, 0, w, h);
  const p = pal('e2');
  const hv = S.hlVar;
  drawGrid(c, w, h, p, 40);

  const compact = w < 460 || h < 260;
  const topPad = compact ? 52 : 68;
  const botPad = h - (compact ? 24 : 34);

  /* --- VIEW 3: QUADRATIC POWER CURVE (P = V²/R or P = I²R) --- */
  if (S.viewE2 === 'curve') {
    const padL = compact ? 52 : 68;
    const padR = compact ? 22 : 36;
    const rect = { x: padL, y: topPad + 16, w: Math.max(120, w - padL - padR), h: Math.max(90, botPad - topPad - 24) };
    geomE2.rect = rect;

    const xMax = isPar ? 12 : 4.0;
    const yMax = isPar ? 150 : 80;
    const xVal = isPar ? Vsup : Vsup / (R1 + R2);
    const fn1 = isPar ? (vv => (vv * vv) / R1) : (ii => ii * ii * R1);
    const fn2 = isPar ? (vv => (vv * vv) / R2) : (ii => ii * ii * R2);

    drawPlotAxes(
      c, rect,
      isPar
        ? { min: 0, max: xMax, major: 3, minor: 3, unit: 'V' }
        : { min: 0, max: xMax, major: 1, minor: 2, unit: 'A' },
      isPar
        ? { min: 0, max: yMax, major: 30, minor: 3, alignRight: true }
        : { min: 0, max: yMax, major: 20, minor: 4, alignRight: true },
      p,
      { title: isPar ? 'P (W) vs V (V)  [P = V² / R]' : 'P (W) vs I (A)  [P = I²R]' }
    );

    c.save();
    c.beginPath();
    c.rect(rect.x, rect.y, rect.w + 1, rect.h + 1);
    c.clip();

    if (S.ghost.e2 && S.ghost.e2.e2R1) {
      const gR1 = S.ghost.e2.e2R1;
      const gFn = isPar ? (vv => (vv * vv) / gR1) : (ii => ii * ii * gR1);
      drawCurve(c, rect, 0, xMax, 0, yMax, gFn, {
        col: 'rgba(242,230,208,.48)', lw: 1.8, dash: [5, 4], glow: false, clamp: false
      });
    }
    drawAreaShade(c, rect, 0, xMax, 0, yMax, fn1, p.accRgb, 0.20, 0);
    drawCurve(c, rect, 0, xMax, 0, yMax, fn2, { col: p.sec, lw: 2.0, dash: [6, 4], glow: false, clamp: false });
    drawCurve(c, rect, 0, xMax, 0, yMax, fn1, { col: p.wave, lw: 2.8, glow: true, glowCol: p.waveGlow, clamp: false });
    c.restore();

    const P1 = fn1(xVal);
    const P2 = fn2(xVal);
    const pxCur = Math.min(rect.x + rect.w, Math.max(rect.x, mapX(rect, xVal, 0, xMax)));
    const py1 = Math.max(rect.y + 4, Math.min(rect.y + rect.h, mapY(rect, P1, 0, yMax)));
    const py2 = Math.max(rect.y + 4, Math.min(rect.y + rect.h, mapY(rect, P2, 0, yMax)));

    c.save();
    c.strokeStyle = 'rgba(255,255,255,.22)';
    c.lineWidth = 1;
    c.setLineDash([3, 3]);
    c.beginPath();
    c.moveTo(pxCur, rect.y);
    c.lineTo(pxCur, rect.y + rect.h);
    c.moveTo(rect.x, py1);
    c.lineTo(pxCur, py1);
    c.moveTo(rect.x, py2);
    c.lineTo(pxCur, py2);
    c.stroke();
    c.setLineDash([]);

    [
      { py: py2, col: p.sec, txt: `P₂ = ${P2.toFixed(1)} W` },
      { py: py1, col: p.wave, txt: `P₁ = ${P1.toFixed(1)} W` }
    ].forEach(pt => {
      fillGlowDot(c, pxCur, pt.py, 5.2, pt.col, 0.24, pt.col, 2.0);
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(pxCur, pt.py, 2.1, 0, TAU);
      c.fill();
    });

    const alignRight = pxCur > rect.x + rect.w * 0.72;
    const lblX = pxCur + (alignRight ? -10 : 10);
    c.font = `600 10px ${MONO}`;
    c.textAlign = alignRight ? 'right' : 'left';
    const closeY = Math.abs(py1 - py2) < 18;
    let y1Lbl = py1 - 8;
    let y2Lbl = py2 - 8;
    if (closeY) {
      if (py1 <= py2) {
        y1Lbl = Math.max(rect.y + 12, py1 - 10);
        y2Lbl = Math.min(rect.y + rect.h - 6, py2 + 14);
      } else {
        y2Lbl = Math.max(rect.y + 12, py2 - 10);
        y1Lbl = Math.min(rect.y + rect.h - 6, py1 + 14);
      }
    }
    c.fillStyle = p.sec;
    c.fillText(`P₂ = ${P2.toFixed(1)} W`, lblX, y2Lbl);
    c.fillStyle = p.wave;
    c.fillText(`P₁ = ${P1.toFixed(1)} W`, lblX, y1Lbl);
    c.restore();

    c.font = `600 10px ${MONO}`;
    c.textAlign = 'right';
    c.fillStyle = p.wave;
    c.fillText(`— R₁ = ${R1.toFixed(1)} Ω`, rect.x + rect.w - 8, rect.y + 16);
    c.fillStyle = p.sec;
    c.fillText(`-- R₂ = ${R2.toFixed(1)} Ω`, rect.x + rect.w - 8, rect.y + 32);
    return;
  }

  /* --- VIEW 2: SERIES vs PARALLEL POWER COMPARISON --- */
  if (S.viewE2 === 'compare') {
    const splitX = w > 540 ? Math.round(w * 0.57) : w;
    const lx0 = compact ? 36 : 54;
    const lx1 = (w > 540 ? splitX - 36 : w - 42);
    const ty = topPad + 28;
    const by = h > 300 ? botPad - 34 : botPad - 20;
    const midX = (lx0 + lx1) / 2;
    geomE2.rect = null;

    if (!isPar) {
      const I = Vsup / (R1 + R2);
      const V1 = I * R1, V2 = I * R2;
      const P1 = I * I * R1, P2 = I * I * R2;
      const r1x = lx0 + (lx1 - lx0) * 0.34;
      const r2x = lx0 + (lx1 - lx0) * 0.68;

      drawWire(c, [[lx0, ty], [lx1, ty], [lx1, by], [midX + 10, by]], 'rgba(242,241,238,.74)', 2.2);
      drawWire(c, [[midX - 10, by], [lx0, by], [lx0, ty]], 'rgba(242,241,238,.74)', 2.2);
      drawCellSymbol(c, midX, by, 30, '#f2f1ee', `${Vsup.toFixed(1)} V`);
      drawResistorBox(c, r1x, ty, 54, 22, p.wave, `R₁ ${R1.toFixed(1)}Ω`, P1 / 40);
      drawResistorBox(c, r2x, ty, 54, 22, p.green, `R₂ ${R2.toFixed(1)}Ω`, P2 / 40);

      // Voltmeter drops above R1 & R2
      drawWire(c, [[r1x - 28, ty], [r1x - 28, ty - 34], [r1x + 28, ty - 34], [r1x + 28, ty]], 'rgba(56,189,248,.48)', 1.3);
      drawMeterCircle(c, r1x, ty - 34, 11, 'V', '#38bdf8', `${V1.toFixed(1)}V`);
      drawWire(c, [[r2x - 28, ty], [r2x - 28, ty - 34], [r2x + 28, ty - 34], [r2x + 28, ty]], 'rgba(52,211,153,.48)', 1.3);
      drawMeterCircle(c, r2x, ty - 34, 11, 'V', p.green, `${V2.toFixed(1)}V`);
      drawMeterCircle(c, lx0, (ty + by) / 2, 12, 'A', p.amber, `${I.toFixed(2)}A`);

      // Moving current dots on loop
      for (let k = 0; k < 6; k++) {
        const u = ((modState.phase * 0.4 + k / 6) % 1 + 1) % 1;
        const px = lx0 + u * (lx1 - lx0);
        if (Math.abs(px - r1x) > 30 && Math.abs(px - r2x) > 30) {
          fillGlowDot(c, px, ty, 3.3, p.wave, 0.24, p.wave, 1.9);
        }
      }
      drawCurrentArrow(c, lx0 + 26, ty, 0, p.amber, 5.5);

      if (w > 540) {
        drawPowerBars(c, splitX + 20, topPad + 16, w - splitX - 42, by - topPad - 10, P1, P2, p, T('e2CvRuleSer'), S.ghost.e2);
      }
    } else {
      const I1 = Vsup / R1, I2 = Vsup / R2;
      const P1 = (Vsup * Vsup) / R1, P2 = (Vsup * Vsup) / R2;
      const y1 = ty - 10;
      const y2 = ty + 46;

      drawWire(c, [[lx0, y1], [lx1, y1], [lx1, by], [midX + 10, by]], 'rgba(242,241,238,.74)', 2.2);
      drawWire(c, [[midX - 10, by], [lx0, by], [lx0, y1]], 'rgba(242,241,238,.74)', 2.2);
      drawWire(c, [[lx0 + 36, y1], [lx0 + 36, y2], [lx1 - 36, y2], [lx1 - 36, y1]], 'rgba(242,241,238,.74)', 2.0);
      drawNodeDot(c, lx0 + 36, y1, '#f2f1ee', 3.4);
      drawNodeDot(c, lx1 - 36, y1, '#f2f1ee', 3.4);

      drawCellSymbol(c, midX, by, 30, '#f2f1ee', `${Vsup.toFixed(1)} V`);
      drawResistorBox(c, midX, y1, 58, 22, p.wave, `R₁ ${R1.toFixed(1)}Ω`, P1 / 48);
      drawResistorBox(c, midX, y2, 58, 22, p.green, `R₂ ${R2.toFixed(1)}Ω`, P2 / 48);
      drawMeterCircle(c, lx0, (y1 + by) / 2, 12, 'A', p.amber, `${(I1 + I2).toFixed(2)}A`);

      c.font = `600 9.5px ${MONO}`;
      c.textAlign = 'left';
      c.fillStyle = p.wave;
      c.fillText(`I₁ = ${I1.toFixed(2)} A`, lx0 + 48, y1 - 16);
      c.fillStyle = p.green;
      c.fillText(`I₂ = ${I2.toFixed(2)} A`, lx0 + 48, y2 - 14);

      // Branch current dots proportional to branch currents I1, I2
      for (let k = 0; k < 4; k++) {
        const u1 = ((modState.phase * 0.45 * (I1 / Math.max(0.5, I2)) + k / 4) % 1 + 1) % 1;
        const px1 = lx0 + 42 + u1 * (lx1 - lx0 - 84);
        if (Math.abs(px1 - midX) > 33) fillGlowDot(c, px1, y1, 3.2, p.wave, 0.24, p.wave, 1.8);
        const u2 = ((modState.phase * 0.45 + k / 4) % 1 + 1) % 1;
        const px2 = lx0 + 42 + u2 * (lx1 - lx0 - 84);
        if (Math.abs(px2 - midX) > 33) fillGlowDot(c, px2, y2, 3.2, p.green, 0.24, p.green, 1.8);
      }

      if (w > 540) {
        drawPowerBars(c, splitX + 20, topPad + 16, w - splitX - 42, by - topPad - 10, P1, P2, p, T('e2CvRulePar'), S.ghost.e2);
      }
    }
    return;
  }

  /* --- VIEW 1: UNIT-CHARGE ENERGY TRANSFER (V = W/Q & P = VI) --- */
  const leftX = compact ? 52 : Math.round(w * 0.16);
  const rightX = compact ? w - 52 : Math.round(w * 0.84);
  const topY = topPad + (compact ? 26 : 34);
  const botY = botPad - (compact ? 24 : 30);
  const midX = (leftX + rightX) / 2;
  const midY = (topY + botY) / 2;
  geomE2 = { cx: midX, cy: midY, rect: null, leftX, rightX, topY, botY };

  const I1 = Vsup / R1;
  const P1 = Vsup * I1;
  const Wtot = P1 * tSel;

  // Circuit loop with cell on left, resistor R1 at top, ammeter on right, voltmeter across R1
  drawWire(c, [[leftX, midY - 12], [leftX, topY], [rightX, topY], [rightX, botY], [leftX, botY], [leftX, midY + 12]], 'rgba(242,241,238,.78)', 2.4);
  c.save();
  c.translate(leftX, midY);
  c.rotate(-Math.PI / 2);
  drawCellSymbol(c, 0, 0, 34, hv === 'V' ? p.wave : '#f2f1ee', '');
  c.restore();

  c.fillStyle = p.wave;
  c.font = `650 10.5px ${MONO}`;
  c.textAlign = compact ? 'left' : 'right';
  c.fillText(`${T('e2CvCell')}: ${Vsup.toFixed(1)} V`, compact ? leftX + 22 : leftX - 24, midY + 4);

  // Voltmeter parallel branch above R1
  drawWire(c, [[midX - 52, topY], [midX - 52, topY - 34], [midX + 52, topY - 34], [midX + 52, topY]], 'rgba(56,189,248,.52)', 1.4);
  drawMeterCircle(c, midX, topY - 34, 12, 'V', '#38bdf8', `${Vsup.toFixed(1)} V`);

  // IEC Rectangular Load Resistor R1 (glows thermally with P1)
  drawResistorBox(c, midX, topY, 68, 24, hv === 'R' ? p.amber : p.wave, `R₁ = ${R1.toFixed(1)} Ω`, P1 / 55);
  drawMeterCircle(c, rightX, midY, 13, 'A', p.green, `${I1.toFixed(2)} A`);

  // Animated 1 C Charge Packets carrying vertical Energy Bars (V J/C -> 0 after R1!)
  const perim = (rightX - leftX) * 2 + (botY - topY) * 2;
  const packetCount = 7;
  const barMaxH = compact ? 18 : 26;
  const energyBarH = (Vsup / 12) * barMaxH;

  for (let k = 0; k < packetCount; k++) {
    const s = (((modState.phase * 0.22 + k / packetCount) % 1 + 1) % 1) * perim;
    const wTop = rightX - leftX;
    const hSide = botY - topY;
    let px = leftX, py = topY, fracEnergy = 0;

    // Walk clockwise from cell top (leftX, midY) -> top edge -> right -> bot -> cell bottom
    const d1 = midY - topY;
    if (s < d1) {
      px = leftX; py = midY - s; fracEnergy = 1;
    } else if (s < d1 + wTop) {
      const dx = s - d1;
      px = leftX + dx; py = topY;
      const rStart = midX - 34 - leftX;
      const rEnd = midX + 34 - leftX;
      if (dx <= rStart) fracEnergy = 1;
      else if (dx >= rEnd) fracEnergy = 0;
      else fracEnergy = 1 - (dx - rStart) / (rEnd - rStart);
    } else if (s < d1 + wTop + hSide) {
      px = rightX; py = topY + (s - d1 - wTop); fracEnergy = 0;
    } else if (s < d1 + wTop + hSide + wTop) {
      px = rightX - (s - d1 - wTop - hSide); py = botY; fracEnergy = 0;
    } else {
      px = leftX; py = botY - (s - d1 - wTop * 2 - hSide); fracEnergy = 0;
    }

    if (Math.abs(py - topY) < 2 && Math.abs(px - midX) < 35) continue; // inside resistor box
    const col = fracEnergy > 0.5 ? '#fbbf24' : '#38bdf8';
    fillGlowDot(c, px, py, 4.3, col, 0.24, col, 1.9);
    if (fracEnergy > 0.05) {
      const hBar = energyBarH * fracEnergy;
      c.fillStyle = 'rgba(251,191,36,.85)';
      c.fillRect(px - 2.5, py - 7 - hBar, 5, hBar);
    }
  }

  // Central Energy & Power Summary Badge inside the loop
  c.fillStyle = 'rgba(255,255,255,.04)';
  c.strokeStyle = `rgba(${p.accRgb},.24)`;
  c.lineWidth = 1;
  const boxW = Math.min(250, rightX - leftX - 48);
  c.beginPath();
  c.roundRect(midX - boxW / 2, midY - 28, boxW, 56, 12);
  c.fill();
  c.stroke();

  c.textAlign = 'center';
  c.fillStyle = p.wave;
  c.font = `700 11.5px ${MONO}`;
  c.fillText(`P = VI = ${P1.toFixed(1)} W`, midX, midY - 5);
  c.fillStyle = p.ink;
  c.font = `600 10px ${MONO}`;
  c.fillText(`W = Pt = ${Wtot.toFixed(1)} J (${tSel.toFixed(1)} s)`, midX, midY + 14);

  c.fillStyle = '#fbbf24';
  c.font = `600 9.5px ${MONO}`;
  c.textAlign = 'left';
  c.fillText(T('e2CvHighE'), leftX + 14, topY + 16);
  c.fillStyle = '#38bdf8';
  c.textAlign = 'right';
  c.fillText(T('e2CvZeroE'), rightX - 14, botY - 12);
}

function drawPowerBars(c, x, y, w, h, P1, P2, p, ruleTxt, ghost) {
  c.save();
  c.strokeStyle = p.axis;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x - 10, y);
  c.lineTo(x - 10, y + h);
  c.stroke();

  const pTot = P1 + P2;
  const maxP = Math.max(20, pTot * 1.15);
  const barW = Math.max(30, Math.min(48, w * 0.22));
  const gx = [x + w * 0.16, x + w * 0.46, x + w * 0.76];
  const baseY = y + h - 34;
  const maxBarH = Math.max(60, h - 78);

  const items = [
    { x: gx[0], val: P1, col: p.wave, lbl: 'P₁' },
    { x: gx[1], val: P2, col: p.green, lbl: 'P₂' },
    { x: gx[2], val: pTot, col: '#fbbf24', lbl: 'P_tot' }
  ];

  c.strokeStyle = p.ruler;
  c.beginPath();
  c.moveTo(x + 4, baseY + 0.5);
  c.lineTo(x + w - 4, baseY + 0.5);
  c.stroke();

  items.forEach(it => {
    const bh = Math.max(3, (it.val / maxP) * maxBarH);
    const rx = it.x - barW / 2;
    const ry = baseY - bh;
    c.fillStyle = it.col;
    c.globalAlpha = 0.22;
    c.beginPath();
    c.roundRect(rx, ry, barW, bh, 6);
    c.fill();
    c.globalAlpha = 1;
    c.beginPath();
    c.roundRect(rx, ry, barW, bh, 6);
    strokeGlow(c, 2.0, it.col, 0.18, 2.2);

    c.fillStyle = it.col;
    c.font = `650 10px ${MONO}`;
    c.textAlign = 'center';
    c.fillText(`${it.val.toFixed(1)}W`, it.x, ry - 7);
    c.fillStyle = p.ink;
    c.fillText(it.lbl, it.x, baseY + 15);
  });

  if (ghost && ghost.e2V && ghost.e2R1 && ghost.e2R2) {
    const gIsPar = ghost.e2Mode === 'parallel';
    const gP1 = gIsPar ? (ghost.e2V * ghost.e2V) / ghost.e2R1 : Math.pow(ghost.e2V / (ghost.e2R1 + ghost.e2R2), 2) * ghost.e2R1;
    const gY = baseY - Math.min(maxBarH, (gP1 / maxP) * maxBarH);
    c.strokeStyle = 'rgba(242,230,208,.65)';
    c.lineWidth = 1.6;
    c.setLineDash([4, 3]);
    c.beginPath();
    c.moveTo(gx[0] - barW * 0.7, gY);
    c.lineTo(gx[0] + barW * 0.7, gY);
    c.stroke();
    c.setLineDash([]);
  }

  c.fillStyle = p.green;
  c.font = `600 10px ${MONO}`;
  c.textAlign = 'left';
  c.fillText(ruleTxt, x + 4, y + 12);
  c.restore();
}

let dragE2 = false;
export function bindDragE2() {
  const cv = canvases.e2;
  if (!cv) return;
  const apply = (x, y) => {
    let nextV = S.e2V;
    if (S.viewE2 === 'curve' && geomE2.rect && S.e2Mode === 'parallel') {
      const u = Math.max(0.08, Math.min(1, (x - geomE2.rect.x) / (geomE2.rect.w || 1)));
      nextV = Math.round(Math.max(1.0, Math.min(12.0, u * 12)) * 2) / 2;
    } else {
      const r = cv.getBoundingClientRect();
      const normY = 1 - Math.max(0, Math.min(1, (y - 48) / Math.max(80, r.height - 96)));
      nextV = Math.round((1.0 + normY * 11.0) * 2) / 2;
    }
    if (nextV !== S.e2V) {
      S.e2V = nextV;
      const el = document.getElementById('se2v');
      if (el) { el.value = nextV.toFixed(1); paintSlider(el); }
      SFX.tick(860);
      hooks.upd?.('e2');
      setDynPill('e2', `V = ${nextV.toFixed(1)} V`, true);
    }
  };
  cv.addEventListener('pointerdown', e => {
    dragE2 = true;
    cv.setPointerCapture(e.pointerId);
    const r = cv.getBoundingClientRect();
    apply(e.clientX - r.left, e.clientY - r.top);
  });
  cv.addEventListener('pointermove', e => {
    if (APP.activeMod !== 'e2') return;
    cv.style.cursor = S.viewE2 === 'curve' ? 'ew-resize' : 'ns-resize';
    if (!dragE2) return;
    const r = cv.getBoundingClientRect();
    apply(e.clientX - r.left, e.clientY - r.top);
  });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => {
    if (dragE2) { dragE2 = false; refreshDynDefault('e2'); }
  }));
}
