/* ==========================================================================
   CIE AS Physics (9702, Topic 10.3) — Potential Dividers & Potentiometer
   Divider Ratio, LDR/NTC Sensing & Galvanometer Null Method
   ========================================================================== */

import { MONO, TAU } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, V, canvases, hooks } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { pal } from '../../render/palette.js';
import { drawGrid, drawHRuler, fillGlowDot } from '../../render/instruments.js';
import {
  drawWire, drawNodeDot, drawCurrentArrow, drawCellSymbol,
  drawResistorBox, drawMeterCircle, drawLDRSymbol, drawThermistorSymbol
} from '../../render/circuit-kit.js';
import { drawPlotAxes, drawAreaShade, drawCurve, mapX, mapY } from '../../render/graph-kit.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { paintSlider } from '../../ui/sliders.js';
import { setDynPill, refreshDynDefault } from '../../ui/dyn-pill.js';
import { calcLDR, calcNTC } from './resistance.js';

export function calcDivider(Vin, R1, R2) {
  const r1 = Math.max(0.2, R1);
  const r2 = Math.max(0.2, R2);
  const I_mA = Vin / (r1 + r2);
  const ratio = r2 / (r1 + r2);
  const Vout = Vin * ratio;
  const V1 = Vin - Vout;
  return { Vout, V1, ratio, I_mA };
}

export function calcPotentiometer(Vin, Ex, L) {
  const safeVin = Math.max(0.5, Vin);
  const Vaj = safeVin * (Math.max(0, Math.min(100, L)) / 100);
  const L0 = (Ex / safeVin) * 100;
  const dV = Vaj - Ex;
  const Ig_mA = (dV / 20) * 1000;
  const outOfRange = Ex > safeVin + 1e-6;
  const isBalanced = !outOfRange && Math.abs(L - L0) <= 0.8;
  return { Vaj, L0, dV, Ig_mA, isBalanced, outOfRange };
}

let geomE6 = {
  swapRect: null,
  wireRect: null,
  graphRect: null,
  cirRect: null,
  wasBalanced: false
};

function drawGalvanometerDial(c, x, y, r, Ig_mA, isBalanced, p) {
  c.save();
  const ringCol = isBalanced ? p.green : (Math.abs(Ig_mA) > 120 ? '#fb7185' : p.wave);
  c.fillStyle = 'rgba(15,23,42,.88)';
  c.strokeStyle = ringCol;
  c.lineWidth = 2.2;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.stroke();

  // Scale arc and centre-zero mark
  const a0 = -Math.PI * 0.80;
  const a1 = -Math.PI * 0.20;
  c.strokeStyle = 'rgba(255,255,255,.22)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(x, y + 4, r * 0.68, a0, a1);
  c.stroke();

  c.fillStyle = p.green;
  c.fillRect(x - 1, y + 4 - r * 0.72, 2, 5);

  c.fillStyle = p.tickTxt;
  c.font = `600 8.5px ${MONO}`;
  c.textAlign = 'center';
  c.fillText('−', x - r * 0.56, y - 2);
  c.fillText('0', x, y - r * 0.55);
  c.fillText('+', x + r * 0.56, y - 2);

  // Needle angle proportional to clamped Ig
  const norm = Math.max(-1, Math.min(1, Ig_mA / 150));
  const ang = -Math.PI / 2 + norm * (Math.PI * 0.30);
  const nx = x + Math.cos(ang) * (r * 0.66);
  const ny = (y + 5) + Math.sin(ang) * (r * 0.66);
  c.strokeStyle = isBalanced ? p.green : '#fbbf24';
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(x, y + 5);
  c.lineTo(nx, ny);
  c.stroke();

  c.fillStyle = ringCol;
  c.beginPath();
  c.arc(x, y + 5, 3, 0, TAU);
  c.fill();

  c.fillStyle = p.ink;
  c.font = `700 9.5px ${MONO}`;
  c.fillText('G', x, y + r * 0.64);
  c.restore();
}

export function de6(dt = 0) {
  const modState = M.e6 || (M.e6 = { run: true, t: 0, phase: 0 });
  if (modState.phase === undefined) modState.phase = 0;

  const Vin = Math.max(1.0, V('e6Vin'));
  const R1 = Math.max(0.5, V('e6R1'));
  const R2 = Math.max(0.5, V('e6R2'));
  const lux = Math.max(0, Math.min(100, V('e6Lux')));
  const tmp = Math.max(0, Math.min(80, V('e6Tmp')));
  const Ex = Math.max(0.5, V('e6Ex'));
  const L = Math.max(0, Math.min(100, V('e6L')));

  if (dt > 0 && modState.run) {
    modState.phase += dt * 0.55;
  }

  const v = ensureCanvas('e6');
  if (!v) return;
  const { ctx: c, w, h } = v;
  c.clearRect(0, 0, w, h);
  const p = pal('e6');
  drawGrid(c, w, h, p, 40);

  const compact = w < 460 || h < 260;
  const topPad = compact ? 52 : 68;
  const botPad = h - (compact ? 24 : 32);
  geomE6.swapRect = null;
  geomE6.wireRect = null;
  geomE6.graphRect = null;
  geomE6.cirRect = null;

  /* --- VIEW 3: POTENTIOMETER & GALVANOMETER NULL METHOD --- */
  if (S.viewE6 === 'null') {
    const pot = calcPotentiometer(Vin, Ex, L);
    const padL = compact ? 36 : 74;
    const padR = compact ? 36 : 74;
    const wx0 = padL;
    const wx1 = w - padR;
    const ww = Math.max(120, wx1 - wx0);
    const driverY = topPad + (compact ? 26 : 38);
    const wireY = driverY + (compact ? 58 : 74);
    const testY = wireY + (compact ? 74 : 92);
    geomE6.wireRect = { x: wx0, y: wireY - 22, w: ww, h: 48 };

    // Driver loop wires: E0 across A..B
    drawWire(c, [[wx0, wireY], [wx0, driverY], [wx0 + ww * 0.44, driverY]], 'rgba(242,241,238,.74)', 2.2);
    drawWire(c, [[wx0 + ww * 0.56, driverY], [wx1, driverY], [wx1, wireY]], 'rgba(242,241,238,.74)', 2.2);
    drawCellSymbol(c, (wx0 + wx1) / 2, driverY, 32, '#f2f1ee', `E₀ = ${Vin.toFixed(1)} V`);

    // Animated current beads on driver top wire
    for (let k = 0; k < 4; k++) {
      const u = ((modState.phase * 0.35 + k / 4) % 1 + 1) % 1;
      const px = wx0 + 8 + u * (ww - 16);
      if (Math.abs(px - (wx0 + wx1) / 2) > 28) {
        fillGlowDot(c, px, driverY, 3.0, p.wave, 0.22, p.wave, 1.8);
      }
    }

    // Uniform 100 cm Resistance Wire A—B
    const wireGrad = c.createLinearGradient(wx0, 0, wx1, 0);
    wireGrad.addColorStop(0, '#fbbf24');
    wireGrad.addColorStop(1, p.wave);
    c.strokeStyle = wireGrad;
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(wx0, wireY); c.lineTo(wx1, wireY); c.stroke();
    drawHRuler(c, wx0, wx1, wireY + 11, 0, 100, 20, 2, p, 'cm', false);
    drawNodeDot(c, wx0, wireY, '#fbbf24', 4.5);
    drawNodeDot(c, wx1, wireY, p.wave, 4.5);

    c.font = `700 10px ${MONO}`;
    c.fillStyle = '#fbbf24'; c.textAlign = 'center'; c.fillText('A (0 V)', wx0, wireY - 12);
    c.fillStyle = p.wave; c.fillText(`B (+${Vin.toFixed(1)} V)`, wx1, wireY - 12);

    // Optional reference length L1 marker in Compare mode or Ghost
    if (S.e6Mode === 'b' || S.ghost.e6) {
      const refL1 = S.ghost.e6
        ? Math.max(0, Math.min(100, (S.ghost.e6.e6Ex / Math.max(0.5, S.ghost.e6.e6Vin)) * 100))
        : Math.max(0, Math.min(100, (1.5 / Vin) * 100));
      const rx = wx0 + (refL1 / 100) * ww;
      c.save();
      c.strokeStyle = 'rgba(242,230,208,.75)';
      c.lineWidth = 1.6;
      c.setLineDash([4, 3]);
      c.beginPath(); c.moveTo(rx, wireY - 18); c.lineTo(rx, wireY + 26); c.stroke();
      c.setLineDash([]);
      c.fillStyle = p.sec;
      c.font = `600 9px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(`L₁=${refL1.toFixed(1)}cm`, rx, wireY - 22);
      c.restore();
    }

    // Jockey contact J at L cm
    const jx = wx0 + (L / 100) * ww;
    const gX = wx0 + ww * 0.60;
    const cellX = wx0 + ww * 0.25;
    const galvCol = pot.isBalanced ? p.green : (pot.outOfRange ? '#fb7185' : '#fbbf24');

    // Test branch: A -> Ex cell -> Galvanometer G -> Jockey J
    drawWire(c, [[wx0, wireY], [wx0, testY], [cellX - 16, testY]], galvCol, 2.0);
    drawWire(c, [[cellX + 16, testY], [gX - 24, testY]], galvCol, 2.0);
    drawWire(c, [[gX + 24, testY], [jx, testY], [jx, wireY + 5]], galvCol, 2.0);

    // Jockey arrow touching wire at J
    c.fillStyle = galvCol;
    c.beginPath();
    c.moveTo(jx, wireY + 3);
    c.lineTo(jx - 6, wireY + 13);
    c.lineTo(jx + 6, wireY + 13);
    c.closePath();
    c.fill();
    c.font = `700 10px ${MONO}`;
    c.textAlign = 'center';
    c.fillText(`J (${L.toFixed(1)} cm · ${pot.Vaj.toFixed(2)} V)`, jx, wireY - 12);

    // Test cell E_X & Galvanometer dial
    drawCellSymbol(c, cellX, testY, 28, '#f2f1ee', `E_X = ${Ex.toFixed(1)} V`);
    drawGalvanometerDial(c, gX, testY, compact ? 18 : 22, pot.Ig_mA, pot.isBalanced, p);

    // Deflection current direction arrow on test wire if unbalanced
    if (!pot.isBalanced && Math.abs(pot.dV) > 0.05) {
      drawCurrentArrow(c, (gX + jx) / 2, testY, pot.dV > 0 ? Math.PI : 0, '#fbbf24', 5.0);
    }

    // Bottom status summary strip
    const boxY = Math.min(botPad - 28, testY + (compact ? 30 : 38));
    let sumTxt = pot.outOfRange
      ? `NO NULL POINT: E_X (${Ex.toFixed(1)} V) > Driver E₀ (${Vin.toFixed(1)} V)`
      : pot.isBalanced
        ? `NULL BALANCE @ L₀ = ${pot.L0.toFixed(1)} cm  ·  I_G = 0.0 mA  ·  V_AJ = E_X = ${Ex.toFixed(2)} V`
        : `V_AJ = ${pot.Vaj.toFixed(2)} V vs E_X = ${Ex.toFixed(1)} V  ·  Balance point L₀ = ${pot.L0.toFixed(1)} cm`;
    if (S.e6Mode === 'b' && !pot.outOfRange) {
      const refE = S.ghost.e6 ? S.ghost.e6.e6Ex : 1.5;
      const refL1 = S.ghost.e6 ? (S.ghost.e6.e6Ex / Math.max(0.5, S.ghost.e6.e6Vin)) * 100 : (1.5 / Vin) * 100;
      sumTxt = `Ratio: E_X / E_ref = ${Ex.toFixed(1)} / ${refE.toFixed(1)} = ${(Ex / refE).toFixed(2)}  ·  L₀ / L₁ = ${pot.L0.toFixed(1)} / ${refL1.toFixed(1)}`;
    }
    c.fillStyle = pot.isBalanced ? 'rgba(52,211,153,.12)' : (pot.outOfRange ? 'rgba(251,113,133,.12)' : 'rgba(255,255,255,.04)');
    c.strokeStyle = pot.isBalanced ? 'rgba(52,211,153,.45)' : (pot.outOfRange ? 'rgba(251,113,133,.45)' : 'rgba(255,255,255,.12)');
    c.lineWidth = 1;
    c.beginPath(); c.roundRect(wx0, boxY, ww, 26, 8); c.fill(); c.stroke();
    c.fillStyle = pot.isBalanced ? p.green : (pot.outOfRange ? '#fb7185' : p.ink);
    c.font = `650 ${compact ? 8.5 : 9.5}px ${MONO}`;
    c.textAlign = 'center';
    c.fillText(sumTxt, (wx0 + wx1) / 2, boxY + 16.5);
    return;
  }

  /* --- VIEWS 1 & 2: POTENTIAL DIVIDER & LDR/NTC SENSING --- */
  const hasRightPane = w > 540;
  const splitX = hasRightPane ? Math.round(w * 0.47) : w;
  const cx0 = compact ? 36 : 54;
  const cx1 = (hasRightPane ? splitX - 24 : w - 42);
  const cy0 = topPad + 16;
  const cy1 = botPad - (S.viewE6 === 'sensor' ? 40 : 18);
  geomE6.cirRect = { x: cx0 - 16, y: cy0 - 10, w: cx1 - cx0 + 32, h: cy1 - cy0 + 20 };

  if (S.viewE6 === 'divider' && S.e6Mode === 'b') {
    // Slide-wire smooth potential divider (0..100 cm)
    const Vout = Vin * (L / 100);
    const wy = (cy0 + cy1) / 2;
    const wireL = cx0 + 18, wireR = cx1 - 18;
    geomE6.wireRect = { x: wireL, y: wy - 24, w: wireR - wireL, h: 52 };

    drawWire(c, [[wireL, wy], [wireL, cy0], [(wireL + wireR) / 2 - 12, cy0]], 'rgba(242,241,238,.74)', 2.2);
    drawWire(c, [[(wireL + wireR) / 2 + 12, cy0], [wireR, cy0], [wireR, wy]], 'rgba(242,241,238,.74)', 2.2);
    drawCellSymbol(c, (wireL + wireR) / 2, cy0, 28, '#f2f1ee', `V_in ${Vin.toFixed(1)}V`);

    const g = c.createLinearGradient(wireL, 0, wireR, 0);
    g.addColorStop(0, '#fbbf24');
    g.addColorStop(1, p.wave);
    c.strokeStyle = g; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(wireL, wy); c.lineTo(wireR, wy); c.stroke();
    drawHRuler(c, wireL, wireR, wy + 10, 0, 100, 25, 2, p, 'cm', false);

    const jx = wireL + (L / 100) * (wireR - wireL);
    const vmY = cy1 - 24;
    drawWire(c, [[wireL, wy], [wireL, vmY], [(wireL + jx) / 2 - 13, vmY]], p.green, 2.0);
    drawWire(c, [[(wireL + jx) / 2 + 13, vmY], [jx, vmY], [jx, wy + 5]], p.green, 2.0);
    drawMeterCircle(c, (wireL + jx) / 2, vmY, 14, 'V', p.green, `${Vout.toFixed(2)}V`);
    c.fillStyle = p.green;
    c.beginPath(); c.moveTo(jx, wy + 3); c.lineTo(jx - 5, wy + 12); c.lineTo(jx + 5, wy + 12); c.closePath(); c.fill();
    c.font = `650 9.5px ${MONO}`; c.textAlign = 'center';
    c.fillText(`J (${L.toFixed(0)} cm)`, jx, wy - 12);

    if (hasRightPane) {
      const rect = { x: splitX + 46, y: topPad + 16, w: w - splitX - 72, h: Math.max(100, botPad - topPad - 38) };
      geomE6.graphRect = rect;
      drawPlotAxes(c, rect, { min: 0, max: 100, major: 25, unit: 'cm' }, { min: 0, max: 12, major: 3 }, p, {
        title: 'V_out (V) vs L (cm)'
      });
      if (S.ghost.e6) {
        const gV = S.ghost.e6.e6Vin;
        drawCurve(c, rect, 0, 100, 0, 12, ll => gV * (ll / 100), { col: 'rgba(242,230,208,.5)', lw: 1.8, dash: [5, 4], glow: false });
      }
      drawAreaShade(c, rect, 0, 100, 0, 12, ll => Vin * (ll / 100), p.accRgb, 0.20, 0);
      drawCurve(c, rect, 0, 100, 0, 12, ll => Vin * (ll / 100), { col: p.wave, lw: 2.6, glow: true });
      const px = mapX(rect, L, 0, 100), py = mapY(rect, Vout, 0, 12);
      fillGlowDot(c, px, py, 4.8, p.green, 0.28, p.green, 2.2);
      c.fillStyle = p.green; c.font = `650 10px ${MONO}`; c.textAlign = 'left';
      c.fillText(`${Vout.toFixed(2)} V`, Math.min(rect.x + rect.w - 48, px + 8), Math.max(rect.y + 14, py - 8));
    }
    return;
  }

  // Two-resistor vertical divider schematic (Fixed R1/R2 or LDR/NTC Sensing)
  const isSen = S.viewE6 === 'sensor';
  const rSen = isSen ? (S.e6Mode === 'b' ? calcNTC(tmp) : calcLDR(lux)) : R2;
  const topR = isSen && S.e6Swap ? rSen : R1;
  const botR = isSen ? (S.e6Swap ? R1 : rSen) : R2;
  const div = calcDivider(Vin, topR, botR);

  const cellX = cx0 + 18;
  const brX = Math.round((cx0 + cx1) * 0.50);
  const outX = Math.min(cx1 - 14, brX + 76);
  const topR_Y = cy0 + (cy1 - cy0) * 0.30;
  const tapY = (cy0 + cy1) * 0.50;
  const botR_Y = cy0 + (cy1 - cy0) * 0.70;
  const midY = (cy0 + cy1) * 0.50;

  // Main series loop: V_in cell -> Top component -> Tap -> Bottom component -> Return
  drawWire(c, [[cellX, midY - 12], [cellX, cy0], [brX, cy0], [brX, topR_Y - 24]], 'rgba(242,241,238,.74)', 2.2);
  drawWire(c, [[brX, topR_Y + 24], [brX, botR_Y - 24]], 'rgba(242,241,238,.74)', 2.2);
  drawWire(c, [[brX, botR_Y + 24], [brX, cy1], [cellX, cy1], [cellX, midY + 12]], 'rgba(242,241,238,.74)', 2.2);

  // V_out tap + voltmeter
  drawNodeDot(c, brX, tapY, p.green, 4.2);
  drawNodeDot(c, brX, cy1, p.green, 3.8);
  drawWire(c, [[brX, tapY], [outX, tapY], [outX, botR_Y - 14]], p.green, 2.0);
  drawWire(c, [[outX, botR_Y + 14], [outX, cy1], [brX, cy1]], p.green, 2.0);
  drawMeterCircle(c, outX, botR_Y, 14, 'V', p.green, `${div.Vout.toFixed(2)}V`);

  // Left V_in cell
  c.save();
  c.translate(cellX, midY);
  c.rotate(-Math.PI / 2);
  drawCellSymbol(c, 0, 0, 30, '#f2f1ee', '');
  c.restore();
  c.fillStyle = '#f2f1ee'; c.font = `650 9.5px ${MONO}`; c.textAlign = 'center';
  c.fillText(`${Vin.toFixed(1)}V`, cellX, midY - 26);

  // Animated series current beads along top rail
  for (let k = 0; k < 3; k++) {
    const u = ((modState.phase * Math.max(0.25, div.I_mA) * 0.35 + k / 3) % 1 + 1) % 1;
    const px = cellX + 8 + u * (brX - cellX - 14);
    fillGlowDot(c, px, cy0, 2.8, p.wave, 0.22, p.wave, 1.6);
  }

  // Draw top component & bottom component
  const drawComp = (isSensorSlot, cyPos, rVal, col, tag) => {
    if (isSensorSlot) {
      if (S.e6Mode === 'b') drawThermistorSymbol(c, brX, cyPos, 38, 16, col, tmp / 80);
      else drawLDRSymbol(c, brX, cyPos, 34, 15, col, lux / 100);
    } else {
      drawResistorBox(c, brX, cyPos, 24, 46, col, '', 0.14);
    }
    c.fillStyle = col; c.font = `650 9.5px ${MONO}`; c.textAlign = 'right';
    c.fillText(`${tag} ${rVal.toFixed(1)}kΩ`, brX - 20, cyPos + 4);
  };

  drawComp(isSen && S.e6Swap, topR_Y, topR, p.wave, isSen && S.e6Swap ? (S.e6Mode === 'b' ? 'NTC' : 'LDR') : 'R₁');
  drawComp(isSen && !S.e6Swap, botR_Y, botR, p.green, isSen && !S.e6Swap ? (S.e6Mode === 'b' ? 'NTC' : 'LDR') : 'R₂');

  // Clickable Sensor Swap button in Sensor view
  if (isSen) {
    const sw = Math.min(cx1 - cx0 + 18, 232);
    const sx = Math.round((cx0 + cx1 - sw) / 2);
    const sy = cy1 + 10;
    geomE6.swapRect = { x: sx, y: sy, w: sw, h: 24 };
    c.fillStyle = `rgba(${p.accRgb},.15)`;
    c.strokeStyle = p.wave;
    c.lineWidth = 1.2;
    c.beginPath(); c.roundRect(sx, sy, sw, 24, 999); c.fill(); c.stroke();
    c.fillStyle = p.ink; c.font = `650 9px ${MONO}`; c.textAlign = 'center';
    c.fillText(T(S.e6Swap ? 'e6CvSwapTop' : 'e6CvSwapBot'), sx + sw / 2, sy + 15);
  }

  // Right pane: fixed-axis V_out response curve + Ghost overlay
  if (hasRightPane) {
    const rect = { x: splitX + 46, y: topPad + 16, w: w - splitX - 72, h: Math.max(100, botPad - topPad - 38) };
    geomE6.graphRect = rect;
    const xMax = isSen ? (S.e6Mode === 'b' ? 80 : 100) : 12;
    const xMaj = isSen ? 20 : 3;
    const xUnit = isSen ? (S.e6Mode === 'b' ? '°C' : '%') : 'kΩ';
    const evalCurve = (xx, vinVal, r1Val, swapVal, modeVal) => {
      if (!isSen) return calcDivider(vinVal, r1Val, Math.max(0.5, xx)).Vout;
      const rs = modeVal === 'b' ? calcNTC(xx) : calcLDR(xx);
      return swapVal ? calcDivider(vinVal, rs, r1Val).Vout : calcDivider(vinVal, r1Val, rs).Vout;
    };

    drawPlotAxes(c, rect, { min: 0, max: xMax, major: xMaj, unit: xUnit }, { min: 0, max: 12, major: 3 }, p, {
      title: isSen ? (S.e6Mode === 'b' ? 'V_out (V) vs Temp (°C)' : 'V_out (V) vs Light (%)') : 'V_out (V) vs R₂ (kΩ)'
    });

    if (S.ghost.e6) {
      const g = S.ghost.e6;
      drawCurve(c, rect, 0, xMax, 0, 12, xx => evalCurve(xx, g.e6Vin, g.e6R1, g.e6Swap, g.e6Mode), {
        col: 'rgba(242,230,208,.50)', lw: 1.8, dash: [5, 4], glow: false
      });
    }

    drawAreaShade(c, rect, 0, xMax, 0, 12, xx => evalCurve(xx, Vin, R1, S.e6Swap, S.e6Mode), p.accRgb, 0.20, 0);
    drawCurve(c, rect, 0, xMax, 0, 12, xx => evalCurve(xx, Vin, R1, S.e6Swap, S.e6Mode), {
      col: p.wave, lw: 2.6, glow: true
    });

    // Midpoint 0.5*Vin guide line
    const halfY = mapY(rect, Vin * 0.5, 0, 12);
    c.strokeStyle = 'rgba(255,255,255,.16)';
    c.setLineDash([3, 3]);
    c.beginPath(); c.moveTo(rect.x, halfY); c.lineTo(rect.x + rect.w, halfY); c.stroke();
    c.setLineDash([]);

    const curX = isSen ? (S.e6Mode === 'b' ? tmp : lux) : R2;
    const px = mapX(rect, curX, 0, xMax);
    const py = mapY(rect, div.Vout, 0, 12);
    fillGlowDot(c, px, py, 4.8, p.green, 0.28, p.green, 2.2);
    c.fillStyle = p.green; c.font = `650 10px ${MONO}`; c.textAlign = 'left';
    c.fillText(`V_out=${div.Vout.toFixed(2)}V`, Math.min(rect.x + rect.w - 86, px + 8), Math.max(rect.y + 14, py - 8));
  }
}

let dragE6 = false;
export function bindDragE6() {
  const cv = canvases.e6;
  if (!cv) return;

  const applyAt = (x, y) => {
    const r = cv.getBoundingClientRect();
    // 1. Wire jockey L drag (null view or divider slide-wire mode b)
    if ((S.viewE6 === 'null' || (S.viewE6 === 'divider' && S.e6Mode === 'b')) && geomE6.wireRect) {
      const wr = geomE6.wireRect;
      const frac = Math.max(0, Math.min(1, (x - wr.x) / Math.max(60, wr.w)));
      const nextL = Math.round(frac * 200) / 2;
      if (nextL !== S.e6L) {
        S.e6L = nextL;
        const el = document.getElementById('se6L');
        if (el) { el.value = nextL.toFixed(1); paintSlider(el); }
        const pot = calcPotentiometer(V('e6Vin'), V('e6Ex'), nextL);
        if (pot.isBalanced && !geomE6.wasBalanced) SFX.detent();
        else SFX.tick(820 + frac * 220);
        geomE6.wasBalanced = pot.isBalanced;
        hooks.upd?.('e6');
        setDynPill('e6', S.viewE6 === 'null' && pot.isBalanced ? T('e6DynNullBal') : `L = ${nextL.toFixed(1)} cm`, true);
      }
      return;
    }

    // 2. Sensor view: drag on right graph for lux / temperature
    if (S.viewE6 === 'sensor' && geomE6.graphRect && x >= geomE6.graphRect.x - 16) {
      const gr = geomE6.graphRect;
      const frac = Math.max(0, Math.min(1, (x - gr.x) / Math.max(60, gr.w)));
      if (S.e6Mode === 'b') {
        const nextTmp = Math.round(frac * 80);
        if (nextTmp !== S.e6Tmp) {
          S.e6Tmp = nextTmp;
          const el = document.getElementById('se6tmp');
          if (el) { el.value = String(nextTmp); paintSlider(el); }
          SFX.tick(820 + frac * 220);
          hooks.upd?.('e6');
          setDynPill('e6', `T = ${nextTmp} °C`, true);
        }
      } else {
        const nextLux = Math.round(frac * 100);
        if (nextLux !== S.e6Lux) {
          S.e6Lux = nextLux;
          const el = document.getElementById('se6lux');
          if (el) { el.value = String(nextLux); paintSlider(el); }
          SFX.tick(820 + frac * 220);
          hooks.upd?.('e6');
          setDynPill('e6', `Light = ${nextLux} %`, true);
        }
      }
      return;
    }

    // 3. Divider fixed R1/R2 view: vertical drag on circuit pane adjusts R2
    if (S.viewE6 === 'divider' && S.e6Mode === 'a') {
      const norm = Math.max(0, Math.min(1, 1 - (y - 48) / Math.max(80, r.height - 96)));
      const nextR2 = Math.round((0.5 + norm * 11.5) * 2) / 2;
      if (nextR2 !== S.e6R2) {
        S.e6R2 = nextR2;
        const el = document.getElementById('se6r2');
        if (el) { el.value = nextR2.toFixed(1); paintSlider(el); }
        SFX.tick(840 + norm * 200);
        hooks.upd?.('e6');
        setDynPill('e6', `R₂ = ${nextR2.toFixed(1)} kΩ`, true);
      }
    }
  };

  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (S.viewE6 === 'sensor' && geomE6.swapRect) {
      const sr = geomE6.swapRect;
      if (x >= sr.x && x <= sr.x + sr.w && y >= sr.y && y <= sr.y + sr.h) {
        S.e6Swap = !S.e6Swap;
        SFX.tick(960);
        hooks.renderLiveEquations?.();
        hooks.upd?.('e6');
        refreshDynDefault('e6');
        hooks.drawActive?.(0);
        return;
      }
    }
    dragE6 = true;
    cv.setPointerCapture(e.pointerId);
    applyAt(x, y);
  });

  cv.addEventListener('pointermove', e => {
    if (APP.activeMod !== 'e6') return;
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (S.viewE6 === 'sensor' && geomE6.swapRect) {
      const sr = geomE6.swapRect;
      const onSwap = x >= sr.x && x <= sr.x + sr.w && y >= sr.y && y <= sr.y + sr.h;
      cv.style.cursor = onSwap ? 'pointer' : (geomE6.graphRect && x >= geomE6.graphRect.x - 16 ? 'ew-resize' : 'default');
    } else if (S.viewE6 === 'null' || (S.viewE6 === 'divider' && S.e6Mode === 'b')) {
      cv.style.cursor = 'ew-resize';
    } else {
      cv.style.cursor = 'ns-resize';
    }
    if (!dragE6) return;
    applyAt(x, y);
  });

  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => {
    if (dragE6) { dragE6 = false; refreshDynDefault('e6'); }
  }));
}
