/* ==========================================================================
   CIE AS Physics (9702, Topic 9.1) — Current, Drift Velocity & Charge Renderer
   Crisp dual-stroke glow & smooth dt-integrated flow
   ========================================================================== */

import { MONO, TAU } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, V, canvases, hooks } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { pal } from '../../render/palette.js';
import { drawGrid, drawCaliper, strokeGlow, fillGlowDot } from '../../render/instruments.js';
import { drawCurrentArrow } from '../../render/circuit-kit.js';
import { drawPlotAxes, drawAreaShade, drawCurve, drawSlopeTriangle, drawCrosshairPoint } from '../../render/graph-kit.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { paintSlider } from '../../ui/sliders.js';
import { setDynPill, refreshDynDefault } from '../../ui/dyn-pill.js';
import { ELEC_E } from './config.js';

export function fmtSci(val, sig = 2) {
  if (!Number.isFinite(val) || val === 0) return '0';
  const a = Math.abs(val);
  if (a >= 0.01 && a < 1000) return val.toFixed(sig);
  const exp = Math.floor(Math.log10(a));
  const man = (val / Math.pow(10, exp)).toFixed(sig);
  const supMap = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const expStr = String(exp).split('').map(ch => supMap[ch] || ch).join('');
  return `${man}×10${expStr}`;
}

export function fmtSpeed(vMs) {
  if (!Number.isFinite(vMs)) return '—';
  if (vMs < 0.1) return `${(vMs * 1000).toFixed(3)} mm/s`;
  if (vMs < 100) return `${vMs.toFixed(2)} m/s`;
  return `${fmtSci(vMs, 2)} m/s`;
}

// Smooth visual flow speed mapping across 8 orders of magnitude of physical v
function visFlowSpeed(vMs) {
  const safeV = Math.max(1e-7, vMs);
  const logTerm = Math.log10(safeV) + 5.2; // ~ 1.4 for Cu (1.5e-4 m/s), ~ 7.3 for doped Si
  return Math.max(14, Math.min(260, 22 + Math.max(0, logTerm) * 34));
}

let geomE1 = { left: 48, right: 580, cy: 215, halfH1: 60, halfH2: 40, xSplit: 300, chargeRect: null };

export function de1(dt = 0) {
  const modState = M.e1 || (M.e1 = { run: true, t: 0, phase: 0 });
  if (modState.phase === undefined) modState.phase = 0;

  const I = Math.max(0.05, V('e1I'));
  const A_mm2 = Math.max(0.1, V('e1A'));
  const A_m2 = A_mm2 * 1e-6;
  const n = Math.pow(10, V('e1LogN'));
  const ratio = Math.max(0.2, V('e1Ratio'));
  const tSel = Math.max(0.2, V('e1T'));
  const v1 = I / (A_m2 * n * ELEC_E);
  const v2 = v1 / ratio;

  if (dt > 0 && modState.run) {
    modState.phase += dt * visFlowSpeed(v1) * 0.008;
  }

  const v = ensureCanvas('e1');
  if (!v) return;
  const { ctx: c, w, h } = v;
  c.clearRect(0, 0, w, h);

  const p = pal('e1');
  const hl = V('hl');
  const hv = S.hlVar;
  drawGrid(c, w, h, p, 40);

  const compact = w < 460 || h < 260;
  const topY = compact ? 52 : 68;
  const botY = h - (compact ? 26 : 34);
  const cy = Math.round((topY + botY) / 2);
  const isIon = S.e1Mode === 'ions';
  const carrierDir = isIon ? 1 : -1;
  const carrierCol = isIon ? '#fb7185' : '#38bdf8';
  const carrierSign = isIon ? '+' : '−';

  /* --- VIEW 3: QUANTISED CHARGE Q = It & Q = Ne --- */
  if (S.viewE1 === 'charge') {
    const padL = compact ? 48 : 66;
    const padR = compact ? 22 : 34;
    const gTop = topY + 14;
    const packetH = compact ? 44 : 54;
    const gBot = botY - packetH - 18;
    const rect = { x: padL, y: gTop, w: Math.max(120, w - padL - padR), h: Math.max(90, gBot - gTop) };
    geomE1.chargeRect = rect;

    const maxQ = 100; // 10 A * 10 s
    drawPlotAxes(
      c,
      rect,
      { min: 0, max: 10, major: 2, minor: 2, unit: 's' },
      { min: 0, max: maxQ, major: 25, minor: 5, alignRight: true },
      p,
      { title: 'Q (C) vs t (s)' }
    );

    // Optional Ghost reference line Q = I_ref * t
    if (S.ghost.e1 && S.ghost.e1.e1I) {
      const gI = S.ghost.e1.e1I;
      drawCurve(c, rect, 0, 10, 0, maxQ, tt => gI * tt, {
        col: 'rgba(242,230,208,.52)',
        lw: 1.9,
        dash: [5, 4],
        glow: false,
        clamp: true
      });
    }

    drawAreaShade(c, rect, 0, 10, 0, maxQ, tt => I * tt, p.accRgb, 0.20, 0);
    drawCurve(c, rect, 0, 10, 0, maxQ, tt => I * tt, {
      col: p.wave,
      lw: 2.8,
      glow: true,
      glowCol: p.waveGlow,
      clamp: true
    });

    // Slope triangle showing gradient = I
    const tx1 = 2.0, tx2 = 7.0;
    const px1 = rect.x + (tx1 / 10) * rect.w;
    const py1 = rect.y + rect.h - ((I * tx1) / maxQ) * rect.h;
    const px2 = rect.x + (tx2 / 10) * rect.w;
    const py2 = rect.y + rect.h - ((I * tx2) / maxQ) * rect.h;
    if (py2 >= rect.y + 4) {
      drawSlopeTriangle(
        c, px1, py1, px2, py2,
        p.green,
        `Δt = 5.0 s`,
        `ΔQ = ${(I * 5).toFixed(1)} C (I = ${I.toFixed(1)} A)`,
        'br'
      );
    }

    // Active t marker
    const curQ = I * tSel;
    drawCrosshairPoint(c, rect, tSel, curQ, 0, 10, 0, maxQ, '#fbbf24', `Q = ${curQ.toFixed(1)} C`);

    // Quantised Charge Packet Counter Strip along bottom
    const stripY = botY - packetH;
    c.fillStyle = 'rgba(255,255,255,.03)';
    c.strokeStyle = 'rgba(255,255,255,.11)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(padL, stripY, rect.w, packetH, 12);
    c.fill();
    c.stroke();

    const N = curQ / ELEC_E;
    const numBeads = Math.max(4, Math.min(28, Math.round(curQ * 0.35 + 3)));
    const beadAreaW = rect.w - 24;
    const beadStep = Math.min(20, beadAreaW / (numBeads + 1));
    const animShift = modState.run ? (modState.t * 18) % beadStep : 0;
    c.save();
    c.beginPath();
    c.rect(padL + 10, stripY + 18, rect.w - 20, packetH - 22);
    c.clip();
    for (let i = -1; i <= numBeads; i++) {
      const bx = padL + 20 + i * beadStep + animShift;
      const by = stripY + packetH - 15;
      fillGlowDot(c, bx, by, 4.4, carrierCol, 0.22, carrierCol, 1.9);
      c.fillStyle = '#0f172a';
      c.font = `700 8px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(carrierSign, bx, by + 2.8);
    }
    c.restore();

    c.fillStyle = p.ink;
    c.font = `600 10px ${MONO}`;
    c.textAlign = 'left';
    c.fillText(`${T('e1CvPacket')} · N = ${fmtSci(N, 2)}`, padL + 12, stripY + 14);
    c.fillStyle = p.green;
    c.textAlign = 'right';
    c.fillText(T('e1CvGrad'), rect.x + rect.w - 6, rect.y + 14);
    return;
  }

  /* --- SHARED CONDUCTOR CHAMBER GEOMETRY (VIEW 1 & VIEW 2) --- */
  const left = compact ? 30 : 54;
  const right = w - (compact ? 30 : 54);
  const tubeW = right - left;
  const maxHalfH = Math.min(82, (botY - topY) * 0.36);
  const halfH1 = Math.max(22, Math.min(maxHalfH, 24 + Math.sqrt(A_mm2 / 4.0) * (maxHalfH - 24)));
  const isStep = S.viewE1 === 'step';
  const halfH2 = isStep ? Math.max(14, Math.min(maxHalfH, halfH1 * Math.sqrt(ratio))) : halfH1;
  const xSplit = left + Math.round(tubeW * 0.46);
  const taperW = Math.min(34, tubeW * 0.08);
  geomE1 = { left, right, cy, halfH1, halfH2, xSplit, chargeRect: null };

  // Conventional Current Banner I ->
  c.fillStyle = p.wave;
  c.font = `650 10.5px ${MONO}`;
  c.textAlign = 'center';
  const iBannerY = Math.max(topY + 6, cy - Math.max(halfH1, halfH2) - 24);
  c.fillText(`${T('e1CvConv')} (${I.toFixed(1)} A)`, (left + right) / 2, iBannerY);
  drawCurrentArrow(c, (left + right) / 2 + (compact ? 92 : 114), iBannerY - 3.5, 0, p.wave, 6.5);

  // Outer Glass Conductor Shell
  const drawTubePath = (yOff = 0) => {
    c.beginPath();
    if (!isStep) {
      c.moveTo(left, cy - halfH1 - yOff);
      c.lineTo(right, cy - halfH1 - yOff);
      c.lineTo(right, cy + halfH1 + yOff);
      c.lineTo(left, cy + halfH1 + yOff);
    } else {
      const t0 = xSplit - taperW * 0.5;
      const t1 = xSplit + taperW * 0.5;
      c.moveTo(left, cy - halfH1 - yOff);
      c.lineTo(t0, cy - halfH1 - yOff);
      c.lineTo(t1, cy - halfH2 - yOff);
      c.lineTo(right, cy - halfH2 - yOff);
      c.lineTo(right, cy + halfH2 + yOff);
      c.lineTo(t1, cy + halfH2 + yOff);
      c.lineTo(t0, cy + halfH1 + yOff);
      c.lineTo(left, cy + halfH1 + yOff);
    }
    c.closePath();
  };

  // Optional Ghost Reference Tube Outline in View 1
  if (!isStep && S.ghost.e1 && S.ghost.e1.e1A) {
    const gHalf = Math.max(22, Math.min(maxHalfH, 24 + Math.sqrt(S.ghost.e1.e1A / 4.0) * (maxHalfH - 24)));
    const gV = S.ghost.e1.e1I / (S.ghost.e1.e1A * 1e-6 * Math.pow(10, S.ghost.e1.e1LogN) * ELEC_E);
    c.save();
    c.strokeStyle = 'rgba(242,230,208,.48)';
    c.lineWidth = 1.6;
    c.setLineDash([5, 4]);
    c.strokeRect(left, cy - gHalf, tubeW, gHalf * 2);
    c.setLineDash([]);
    c.fillStyle = 'rgba(242,230,208,.78)';
    c.font = `600 9.5px ${MONO}`;
    c.textAlign = 'left';
    c.fillText(`Ref A=${S.ghost.e1.e1A.toFixed(1)} mm², v=${fmtSpeed(gV)}`, left + 8, cy - gHalf - 7);
    c.restore();
  }

  const tg = c.createLinearGradient(0, cy - Math.max(halfH1, halfH2), 0, cy + Math.max(halfH1, halfH2));
  tg.addColorStop(0, `rgba(${p.accRgb},.15)`);
  tg.addColorStop(0.5, 'rgba(15,23,42,.38)');
  tg.addColorStop(1, `rgba(${p.accRgb},.15)`);
  drawTubePath();
  c.fillStyle = tg;
  c.fill();
  strokeGlow(c, hv === 'A' || hv === 'r' ? 2.5 : 1.7, `rgba(${p.accRgb},.88)`, 0.16, 2.4);

  // Clip interior to draw lattice ions + mobile charge carriers
  c.save();
  drawTubePath(-1.5);
  c.clip();

  // Subtle fixed positive metal lattice ions in electrons mode
  if (!isIon) {
    const latStepX = 42;
    const latStepY = 26;
    c.fillStyle = 'rgba(242,241,238,.11)';
    for (let x = left + 20; x < right - 10; x += latStepX) {
      for (let ry = -3; ry <= 3; ry++) {
        const yy = cy + ry * latStepY;
        const jx = Math.sin(modState.t * 9 + x + ry) * 0.9;
        const jy = Math.cos(modState.t * 11 + x * 0.5 + ry) * 0.9;
        c.beginPath();
        c.arc(x + jx, yy + jy, 3.0, 0, TAU);
        c.fill();
      }
    }
  }

  // Carrier density density visualization (columns mapped mildly to log10(n))
  const nNorm = Math.max(0, Math.min(1, (V('e1LogN') - 21) / 8.5));
  const rowCount = Math.round(3 + nNorm * 2); // 3..5 rows
  const colSpacing1 = Math.max(26, 46 - nNorm * 16);
  const cols1 = Math.ceil(tubeW / colSpacing1) + 2;

  const halfHeightAt = x => {
    if (!isStep) return halfH1;
    const t0 = xSplit - taperW * 0.5;
    const t1 = xSplit + taperW * 0.5;
    if (x <= t0) return halfH1;
    if (x >= t1) return halfH2;
    const u = (x - t0) / (t1 - t0);
    return halfH1 + (halfH2 - halfH1) * u;
  };

  for (let r = 0; r < rowCount; r++) {
    const fracY = rowCount === 1 ? 0 : (r / (rowCount - 1)) * 2 - 1; // -1..1
    const phShift = ((modState.phase * carrierDir + (r * 0.37)) % 1 + 1) % 1;
    for (let i = -1; i <= cols1; i++) {
      // Non-uniform mapping so narrow A2 side stretches speed & preserves flux!
      const uRaw = (i + phShift) / cols1;
      let px;
      if (!isStep) {
        px = left + uRaw * tubeW;
      } else {
        // Equal particle travel time ratio across A1 vs A2
        const splitU = (xSplit - left) / tubeW;
        const tLeft = splitU;
        const tRight = (1 - splitU) * ratio;
        const tTot = tLeft + tRight;
        const tau = uRaw * tTot;
        if (tau <= tLeft) px = left + (tau / (tLeft || 1)) * (xSplit - left);
        else px = xSplit + ((tau - tLeft) / (tRight || 1)) * (right - xSplit);
      }
      if (px < left - 10 || px > right + 10) continue;
      const localHalf = halfHeightAt(px);
      const yy = cy + fracY * (localHalf - 9);
      const localSlow = !isStep ? 1 : (px < xSplit ? 1 : 1 / ratio);
      const thermal = Math.sin(modState.t * 14 + r * 2.1 + i * 1.7) * 1.1;

      fillGlowDot(c, px, yy + thermal, 4.6, carrierCol, 0.22, carrierCol, 1.9);
      c.fillStyle = '#0b1220';
      c.font = `700 8.5px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(carrierSign, px, yy + thermal + 2.8);

      // Local mini drift arrow on middle row
      if (r === Math.floor(rowCount / 2) && i % 2 === 0) {
        const aLen = Math.max(8, Math.min(26, 11 * Math.sqrt(localSlow)));
        const ax0 = px + carrierDir * 7;
        const ax1 = ax0 + carrierDir * aLen;
        c.strokeStyle = carrierCol;
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(ax0, yy + thermal);
        c.lineTo(ax1, yy + thermal);
        c.stroke();
        drawCurrentArrow(c, ax1, yy + thermal, carrierDir > 0 ? 0 : Math.PI, carrierCol, 4.2);
      }
    }
  }
  c.restore();

  if (!isStep) {
    // Swept Volume Gate Band (ΔV = A v Δt)
    const gateX = Math.round(left + tubeW * 0.56);
    const sweptW = Math.max(20, Math.min(tubeW * 0.26, 22 + Math.log10(Math.max(1e-6, v1) * 1e6) * 10));
    const bx = carrierDir > 0 ? gateX : gateX - sweptW;
    c.fillStyle = `rgba(${p.accRgb},.12)`;
    c.fillRect(bx, cy - halfH1 + 1, sweptW, halfH1 * 2 - 2);
    c.strokeStyle = p.amber;
    c.lineWidth = 1.6;
    c.setLineDash([4, 3]);
    c.beginPath();
    c.moveTo(gateX, cy - halfH1 - 6);
    c.lineTo(gateX, cy + halfH1 + 6);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = p.amber;
    c.font = `600 9.5px ${MONO}`;
    c.textAlign = 'center';
    c.fillText(T('e1CvGate'), gateX, cy + halfH1 + 18);
    drawCaliper(c, bx, cy - halfH1 - 6, bx + sweptW, cy - halfH1 - 6, T('e1CvSwept'), p.green, hv === 'v' ? 1 : 0.72);
    drawCaliper(c, left + 26, cy - halfH1, left + 26, cy + halfH1, `A = ${A_mm2.toFixed(1)} mm²`, '#fbbf24', hv === 'A' ? 1 : 0.78);
  } else {
    // Step section calipers & Series Conservation Callout
    c.strokeStyle = 'rgba(255,255,255,.22)';
    c.lineWidth = 1.2;
    c.setLineDash([4, 4]);
    c.beginPath();
    c.moveTo(xSplit, cy - Math.max(halfH1, halfH2) - 8);
    c.lineTo(xSplit, cy + Math.max(halfH1, halfH2) + 8);
    c.stroke();
    c.setLineDash([]);
    drawCaliper(c, left + 24, cy - halfH1, left + 24, cy + halfH1, `A₁ = ${A_mm2.toFixed(1)} mm²`, '#fbbf24', hv === 'A' ? 1 : 0.84);
    drawCaliper(c, right - 24, cy - halfH2, right - 24, cy + halfH2, `A₂ = ${(A_mm2 * ratio).toFixed(2)} mm²`, p.green, hv === 'r' ? 1 : 0.88);
    c.fillStyle = p.ink;
    c.font = `600 10px ${MONO}`;
    c.textAlign = 'center';
    c.fillText(`v₁ = ${fmtSpeed(v1)}`, (left + xSplit) / 2, cy + halfH1 + 18);
    c.fillStyle = p.green;
    c.fillText(`v₂ = ${fmtSpeed(v2)} (${(1 / ratio).toFixed(2)}×)`, (xSplit + right) / 2, cy + halfH2 + 18);
  }

  // Bottom Drift Velocity Vector Direction Indicator
  c.fillStyle = carrierCol;
  c.font = `600 10px ${MONO}`;
  c.textAlign = 'left';
  c.fillText(isIon ? T('e1CvDriftIon') : T('e1CvDriftEl'), left + 6, botY);
  c.fillStyle = p.ink;
  c.textAlign = 'right';
  c.fillText(`v = ${fmtSpeed(v1)}`, right - 6, botY);
}

let dragE1Mode = null;
export function bindDragE1() {
  const cv = canvases.e1;
  if (!cv) return;
  const pickMode = (x, y) => {
    if (S.viewE1 === 'charge') return 'chargeT';
    if (S.viewE1 === 'step' && x > geomE1.xSplit + 10) return 'ratio';
    return 'area';
  };
  const apply = (x, y) => {
    if (dragE1Mode === 'area') {
      const dy = Math.abs(y - geomE1.cy);
      const A = Math.round(Math.max(0.2, Math.min(4.0, ((dy - 20) / 58) * 3.8 + 0.2)) * 10) / 10;
      if (A !== S.e1A) {
        S.e1A = A;
        const el = document.getElementById('se1a');
        if (el) { el.value = A.toFixed(1); paintSlider(el); }
        SFX.tick(860);
        hooks.upd?.('e1');
        setDynPill('e1', `A = ${A.toFixed(1)} mm²`, true);
      }
    } else if (dragE1Mode === 'ratio') {
      const dy = Math.abs(y - geomE1.cy);
      const rVal = Math.round(Math.max(0.25, Math.min(2.0, Math.pow(dy / (geomE1.halfH1 || 50), 2))) * 20) / 20;
      if (rVal !== S.e1Ratio) {
        S.e1Ratio = rVal;
        const el = document.getElementById('se1r');
        if (el) { el.value = rVal.toFixed(2); paintSlider(el); }
        SFX.tick(900);
        hooks.upd?.('e1');
        setDynPill('e1', `A₂/A₁ = ${rVal.toFixed(2)} · v₂ = ${(1 / rVal).toFixed(2)}v₁`, true);
      }
    } else if (dragE1Mode === 'chargeT' && geomE1.chargeRect) {
      const r = geomE1.chargeRect;
      const tVal = Math.round(Math.max(0.4, Math.min(10.0, ((x - r.x) / (r.w || 1)) * 10)) * 5) / 5;
      if (tVal !== S.e1T) {
        S.e1T = tVal;
        const el = document.getElementById('se1t');
        if (el) { el.value = tVal.toFixed(1); paintSlider(el); }
        SFX.tick(820);
        hooks.upd?.('e1');
        setDynPill('e1', `t = ${tVal.toFixed(1)} s · Q = ${(S.e1I * tVal).toFixed(1)} C`, true);
      }
    }
  };
  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    dragE1Mode = pickMode(x, y);
    cv.setPointerCapture(e.pointerId);
    apply(x, y);
  });
  cv.addEventListener('pointermove', e => {
    if (APP.activeMod !== 'e1') return;
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (dragE1Mode) { apply(x, y); return; }
    cv.style.cursor = S.viewE1 === 'charge' ? 'ew-resize' : 'ns-resize';
  });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => {
    if (dragE1Mode) { dragE1Mode = null; refreshDynDefault('e1'); }
  }));
}
