/* ==========================================================================
   CIE AS Physics (9702, Topic 9.3) — Resistance, I-V, Resistivity & LDR/NTC
   Fixed non-jumping axes & dual-stroke glow optics
   ========================================================================== */

import { MONO, TAU } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, V, canvases, hooks } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { pal } from '../../render/palette.js';
import { drawGrid, drawCaliper, strokeGlow, fillGlowDot } from '../../render/instruments.js';
import { drawResistorBox, drawFilamentLamp, drawDiodeSymbol, drawLDRSymbol, drawThermistorSymbol } from '../../render/circuit-kit.js';
import { drawPlotAxes, drawAreaShade, drawCurve, mapX, mapY } from '../../render/graph-kit.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { paintSlider } from '../../ui/sliders.js';
import { setDynPill, refreshDynDefault } from '../../ui/dyn-pill.js';

export function calcIV(mode, volt, r0 = 4.0) {
  const R = Math.max(0.5, r0);
  if (mode === 'ohmic') return volt / R;
  if (mode === 'lamp') return volt / (R * (1 + 0.18 * volt * volt));
  // Semiconductor diode: negligible reverse/sub-threshold I, steep forward rise above ~0.55 V
  if (volt <= 0.55) return 0;
  const dv = volt - 0.55;
  return (2.2 * dv * dv) / (1 + 0.25 * dv);
}

export function calcLDR(luxPct) {
  const x = Math.max(0, luxPct);
  return 0.4 + 9.2 / (1 + Math.pow(x / 18, 1.4)); // kOhm (0.4..9.6 kOhm)
}

export function calcNTC(tempC) {
  const t = Math.max(0, tempC);
  return 0.3 + 9.5 * Math.exp(-t / 28); // kOhm (0.57..9.8 kOhm)
}

let geomE3 = { ivRect: null, senLeft: null, senRight: null, wireCy: 215, wireLeft: 80, wireRight: 520 };

export function de3(dt = 0) {
  const modState = M.e3 || (M.e3 = { run: true, t: 0, phase: 0 });
  if (modState.phase === undefined) modState.phase = 0;

  const volt = V('e3V');
  const R0 = Math.max(1.0, V('e3R0'));
  const rho = V('e3Rho') * 1e-7;
  const lenM = Math.max(0.5, V('e3L'));
  const areaMm2 = Math.max(0.2, V('e3A'));
  const lux = Math.max(0, V('e3Lux'));
  const tmp = Math.max(0, V('e3Tmp'));

  if (dt > 0 && modState.run) {
    modState.phase += dt;
  }

  const v = ensureCanvas('e3');
  if (!v) return;
  const { ctx: c, w, h } = v;
  c.clearRect(0, 0, w, h);
  const p = pal('e3');
  const hv = S.hlVar;
  drawGrid(c, w, h, p, 40);

  const compact = w < 460 || h < 260;
  const topPad = compact ? 52 : 68;
  const botPad = h - (compact ? 24 : 34);

  /* --- VIEW 3: LDR & NTC THERMISTOR CHARACTERISTICS --- */
  if (S.viewE3 === 'sensor') {
    const twoCol = w > 540;
    const padL = compact ? 42 : 56;
    const padR = compact ? 18 : 26;
    const rectL = twoCol
      ? { x: padL, y: topPad + 16, w: Math.round((w - padL - padR - 54) / 2), h: Math.max(90, botPad - topPad - 26) }
      : { x: padL, y: topPad + 14, w: Math.max(120, w - padL - padR), h: Math.max(60, Math.round((botPad - topPad - 52) / 2)) };
    const rectR = twoCol
      ? { x: rectL.x + rectL.w + 54, y: rectL.y, w: w - (rectL.x + rectL.w + 54) - padR, h: rectL.h }
      : { x: padL, y: rectL.y + rectL.h + 36, w: rectL.w, h: rectL.h };
    geomE3.senLeft = rectL;
    geomE3.senRight = rectR;
    geomE3.ivRect = null;

    // Left: LDR R vs Light (%)
    drawPlotAxes(
      c, rectL,
      { min: 0, max: 100, major: 25, minor: 2, unit: '%' },
      { min: 0, max: 10, major: 5, minor: 5, alignRight: true },
      p,
      { title: T('e3CvLdrTitle') }
    );
    c.save();
    c.beginPath();
    c.rect(rectL.x, rectL.y, rectL.w + 1, rectL.h + 1);
    c.clip();
    if (S.ghost.e3 && Number.isFinite(S.ghost.e3.e3Lux)) {
      const gx = mapX(rectL, S.ghost.e3.e3Lux, 0, 100);
      const gy = mapY(rectL, calcLDR(S.ghost.e3.e3Lux), 0, 10);
      c.strokeStyle = 'rgba(242,230,208,.55)';
      c.lineWidth = 1.4;
      c.setLineDash([4, 3]);
      c.beginPath(); c.moveTo(gx, rectL.y); c.lineTo(gx, rectL.y + rectL.h); c.stroke();
      c.setLineDash([]);
      c.fillStyle = 'rgba(242,230,208,.85)';
      c.beginPath(); c.arc(gx, gy, 4, 0, TAU); c.fill();
    }
    drawAreaShade(c, rectL, 0, 100, 0, 10, calcLDR, '251,191,36', 0.16, 0);
    drawCurve(c, rectL, 0, 100, 0, 10, calcLDR, { col: '#fbbf24', lw: 2.6, glow: true });
    c.restore();

    const rLdr = calcLDR(lux);
    const lPx = mapX(rectL, lux, 0, 100);
    const lPy = mapY(rectL, rLdr, 0, 10);
    fillGlowDot(c, lPx, lPy, 5.2, '#fbbf24', 0.24, '#fbbf24', 2.0);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(lPx, lPy, 2.0, 0, TAU); c.fill();
    c.fillStyle = '#fbbf24'; c.font = `600 10px ${MONO}`;
    c.textAlign = lux > 65 ? 'right' : 'left';
    c.fillText(`${rLdr.toFixed(2)} kΩ`, lPx + (lux > 65 ? -8 : 8), lPy - 8);
    drawLDRSymbol(c, rectL.x + rectL.w - 30, rectL.y + 34, 24, 10, '#f8fafc', lux / 100);

    // Right: NTC Thermistor R vs Temperature (C)
    drawPlotAxes(
      c, rectR,
      { min: 0, max: 100, major: 25, minor: 2, unit: '°C' },
      { min: 0, max: 10, major: 5, minor: 5, alignRight: true },
      p,
      { title: T('e3CvNtcTitle') }
    );
    c.save();
    c.beginPath();
    c.rect(rectR.x, rectR.y, rectR.w + 1, rectR.h + 1);
    c.clip();
    if (S.ghost.e3 && Number.isFinite(S.ghost.e3.e3Tmp)) {
      const gx = mapX(rectR, S.ghost.e3.e3Tmp, 0, 100);
      const gy = mapY(rectR, calcNTC(S.ghost.e3.e3Tmp), 0, 10);
      c.strokeStyle = 'rgba(242,230,208,.55)';
      c.lineWidth = 1.4;
      c.setLineDash([4, 3]);
      c.beginPath(); c.moveTo(gx, rectR.y); c.lineTo(gx, rectR.y + rectR.h); c.stroke();
      c.setLineDash([]);
      c.fillStyle = 'rgba(242,230,208,.85)';
      c.beginPath(); c.arc(gx, gy, 4, 0, TAU); c.fill();
    }
    drawAreaShade(c, rectR, 0, 100, 0, 10, calcNTC, p.accRgb, 0.18, 0);
    drawCurve(c, rectR, 0, 100, 0, 10, calcNTC, { col: p.wave, lw: 2.6, glow: true, glowCol: p.waveGlow });
    c.restore();

    const rNtc = calcNTC(tmp);
    const nPx = mapX(rectR, tmp, 0, 100);
    const nPy = mapY(rectR, rNtc, 0, 10);
    fillGlowDot(c, nPx, nPy, 5.2, p.wave, 0.24, p.wave, 2.0);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(nPx, nPy, 2.0, 0, TAU); c.fill();
    c.fillStyle = p.wave; c.font = `600 10px ${MONO}`;
    c.textAlign = tmp > 65 ? 'right' : 'left';
    c.fillText(`${rNtc.toFixed(2)} kΩ`, nPx + (tmp > 65 ? -8 : 8), nPy - 8);
    drawThermistorSymbol(c, rectR.x + rectR.w - 30, rectR.y + 30, 26, 10, '#f8fafc', tmp / 100);
    return;
  }

  /* --- VIEW 2: RESISTIVITY WIRE BENCH (R = rho * L / A) --- */
  if (S.viewE3 === 'rho') {
    geomE3.ivRect = null;
    geomE3.senLeft = null;
    geomE3.senRight = null;
    const wireLeft = compact ? 42 : 76;
    const maxWireW = Math.max(140, w - wireLeft - (compact ? 42 : 76));
    const wireW = Math.round((lenM / 5.0) * maxWireW);
    const wireRight = wireLeft + wireW;
    const cy = Math.round((topPad + botPad) / 2);
    const maxHalf = Math.min(72, (botPad - topPad) * 0.34);
    const halfH = Math.max(12, Math.min(maxHalf, 12 + Math.sqrt(areaMm2 / 4.0) * (maxHalf - 12)));
    geomE3.wireLeft = wireLeft;
    geomE3.wireRight = wireRight;
    geomE3.wireCy = cy;

    const Rval = (rho * lenM) / (areaMm2 * 1e-6);

    // Optional Ghost reference wire outline
    if (S.ghost.e3 && S.ghost.e3.e3L && S.ghost.e3.e3A) {
      const gW = Math.round((S.ghost.e3.e3L / 5.0) * maxWireW);
      const gHalf = Math.max(12, Math.min(maxHalf, 12 + Math.sqrt(S.ghost.e3.e3A / 4.0) * (maxHalf - 12)));
      const gR = (S.ghost.e3.e3Rho * 1e-7 * S.ghost.e3.e3L) / (S.ghost.e3.e3A * 1e-6);
      c.save();
      c.strokeStyle = 'rgba(242,230,208,.48)';
      c.lineWidth = 1.6;
      c.setLineDash([5, 4]);
      c.strokeRect(wireLeft, cy - gHalf, gW, gHalf * 2);
      c.setLineDash([]);
      c.fillStyle = 'rgba(242,230,208,.76)';
      c.font = `600 9.5px ${MONO}`;
      c.textAlign = 'left';
      c.fillText(`Ref R = ${gR.toFixed(2)} Ω`, wireLeft + 6, cy - gHalf - 8);
      c.restore();
    }

    // Lead wires into ohmmeter terminals
    c.strokeStyle = 'rgba(242,241,238,.55)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(wireLeft - 24, cy); c.lineTo(wireLeft, cy);
    c.moveTo(wireRight, cy); c.lineTo(wireRight + 24, cy);
    c.stroke();

    // Metallic cylinder body
    const wg = c.createLinearGradient(0, cy - halfH, 0, cy + halfH);
    wg.addColorStop(0, `rgba(${p.accRgb},.42)`);
    wg.addColorStop(0.5, 'rgba(226,232,240,.18)');
    wg.addColorStop(1, `rgba(${p.accRgb},.36)`);
    c.fillStyle = wg;
    c.beginPath();
    c.roundRect(wireLeft, cy - halfH, wireW, halfH * 2, 6);
    c.fill();
    strokeGlow(c, (hv === 'L' || hv === 'A' || hv === 'rho') ? 2.6 : 1.9, p.wave, 0.20, 2.4);

    // Subtle grain texture representing resistivity rho
    const densityDots = Math.round(14 + (V('e3Rho') / 20) * 32);
    c.fillStyle = 'rgba(242,241,238,.22)';
    for (let i = 0; i < densityDots; i++) {
      const fx = ((i * 73) % 100) / 100;
      const fy = ((i * 41) % 100) / 100;
      const px = wireLeft + 8 + fx * Math.max(4, wireW - 16);
      const py = cy - halfH + 5 + fy * Math.max(4, halfH * 2 - 10);
      c.beginPath(); c.arc(px, py, 1.5, 0, TAU); c.fill();
    }

    // Calipers for Length L and Cross-section A
    drawCaliper(c, wireLeft, cy + halfH + 22, wireRight, cy + halfH + 22, `L = ${lenM.toFixed(1)} m`, '#38bdf8', hv === 'L' ? 1 : 0.85);
    const diaMm = 2 * Math.sqrt(areaMm2 / Math.PI);
    drawCaliper(c, wireLeft + 22, cy - halfH, wireLeft + 22, cy + halfH, `A = ${areaMm2.toFixed(1)} mm² (d=${diaMm.toFixed(2)}mm)`, '#fbbf24', hv === 'A' ? 1 : 0.85);

    // Resistance Readout Banner above wire
    c.textAlign = 'center';
    c.fillStyle = p.wave;
    c.font = `700 13px ${MONO}`;
    c.fillText(`R = ρL / A = ${Rval.toFixed(2)} Ω`, w / 2, Math.max(topPad + 14, cy - halfH - 28));
    c.fillStyle = p.label;
    c.font = `500 10px ${MONO}`;
    c.fillText(`ρ = ${V('e3Rho').toFixed(1)}×10⁻⁷ Ω m`, w / 2, Math.max(topPad + 30, cy - halfH - 12));
    return;
  }

  /* --- VIEW 1: I-V CHARACTERISTIC CURVE (-6..+6 V, -2..+2 A) --- */
  const padL = compact ? 48 : 66;
  const padR = compact ? 22 : 34;
  const rect = { x: padL, y: topPad + 16, w: Math.max(120, w - padL - padR), h: Math.max(90, botPad - topPad - 24) };
  geomE3.ivRect = rect;
  geomE3.senLeft = null;
  geomE3.senRight = null;

  const xMin = -6, xMax = 6;
  const yMin = -2.0, yMax = 2.0;

  drawPlotAxes(
    c, rect,
    { min: xMin, max: xMax, major: 2, minor: 2, unit: 'V' },
    { min: yMin, max: yMax, major: 1.0, minor: 2, alignRight: true },
    p,
    { title: 'I (A) vs V (V)' }
  );

  // Horizontal I=0 axis line clearly marked
  const xZero = mapX(rect, 0, xMin, xMax);
  const yZero = mapY(rect, 0, yMin, yMax);

  c.save();
  c.beginPath();
  c.rect(rect.x, rect.y, rect.w + 1, rect.h + 1);
  c.clip();

  if (S.ghost.e3 && S.ghost.e3.e3Mode) {
    const gm = S.ghost.e3.e3Mode;
    const gr = S.ghost.e3.e3R0 || 4.0;
    drawCurve(c, rect, xMin, xMax, yMin, yMax, vv => calcIV(gm, vv, gr), {
      col: 'rgba(242,230,208,.48)', lw: 1.8, dash: [5, 4], glow: false, clamp: false
    });
  }

  drawAreaShade(c, rect, xMin, xMax, yMin, yMax, vv => calcIV(S.e3Mode, vv, R0), p.accRgb, 0.16, 0);
  drawCurve(c, rect, xMin, xMax, yMin, yMax, vv => calcIV(S.e3Mode, vv, R0), {
    col: p.wave, lw: 2.9, glow: true, glowCol: p.waveGlow, clamp: false
  });
  c.restore();

  const curI = calcIV(S.e3Mode, volt, R0);
  const pxCur = mapX(rect, volt, xMin, xMax);
  const pyCur = Math.max(rect.y + 4, Math.min(rect.y + rect.h - 4, mapY(rect, curI, yMin, yMax)));

  // Origin Chord (0,0) -> (V, I) illustrating R = V / I (NOT 1/gradient!)
  if (Math.abs(volt) > 0.25 && Math.abs(curI) > 0.02) {
    c.save();
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 1.6;
    c.setLineDash([4, 3]);
    c.beginPath();
    c.moveTo(xZero, yZero);
    c.lineTo(pxCur, pyCur);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#fbbf24';
    c.font = `600 9.5px ${MONO}`;
    c.textAlign = 'left';
    c.fillText(T('e3CvChord'), (xZero + pxCur) / 2 + 8, (yZero + pyCur) / 2 + 12);
    c.restore();
  }

  // Live dot & readout
  fillGlowDot(c, pxCur, pyCur, 5.5, p.wave, 0.24, p.wave, 2.0);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(pxCur, pyCur, 2.1, 0, TAU); c.fill();
  const rPt = Math.abs(curI) > 1e-3 ? Math.abs(volt / curI).toFixed(2) + ' Ω' : '∞ (open)';
  c.fillStyle = p.wave;
  c.font = `600 10px ${MONO}`;
  c.textAlign = volt > 2.2 ? 'right' : 'left';
  c.fillText(`(${volt.toFixed(1)}V, ${curI.toFixed(2)}A) · R=${rPt}`, pxCur + (volt > 2.2 ? -10 : 10), pyCur - 10);

  // Component Symbol Card + Syllabus Explanation Note in Top-Left Quadrant
  const symX = rect.x + 56, symY = rect.y + 42;
  if (S.e3Mode === 'ohmic') {
    drawResistorBox(c, symX, symY, 44, 17, '#f8fafc', `${R0.toFixed(1)}Ω`, 0.08);
  } else if (S.e3Mode === 'lamp') {
    drawFilamentLamp(c, symX, symY, 15, '#f8fafc', Math.min(0.4, Math.abs(volt) / 6));
  } else {
    drawDiodeSymbol(c, symX, symY, 14, '#f8fafc');
  }
  c.fillStyle = p.green;
  c.font = `600 9.5px ${MONO}`;
  c.textAlign = 'left';
  const noteKey = S.e3Mode === 'ohmic' ? 'e3CvOhmicNote' : (S.e3Mode === 'lamp' ? 'e3CvLampNote' : 'e3CvDiodeNote');
  c.fillText(T(noteKey), rect.x + 16, symY + 32);
}

let dragE3Mode = null;
export function bindDragE3() {
  const cv = canvases.e3;
  if (!cv) return;
  const apply = (x, y) => {
    if (S.viewE3 === 'iv' && geomE3.ivRect) {
      const r = geomE3.ivRect;
      const vVal = Math.round(Math.max(-6.0, Math.min(6.0, ((x - r.x) / (r.w || 1)) * 12 - 6)) * 5) / 5;
      if (vVal !== S.e3V) {
        S.e3V = vVal;
        const el = document.getElementById('se3v');
        if (el) { el.value = vVal.toFixed(1); paintSlider(el); }
        SFX.tick(860);
        hooks.upd?.('e3');
        setDynPill('e3', `V = ${vVal.toFixed(1)} V`, true);
      }
    } else if (S.viewE3 === 'rho') {
      if (dragE3Mode === 'len') {
        const L = Math.round(Math.max(0.5, Math.min(5.0, ((x - geomE3.wireLeft) / 360) * 5)) * 10) / 10;
        if (L !== S.e3L) {
          S.e3L = L;
          const el = document.getElementById('se3l');
          if (el) { el.value = L.toFixed(1); paintSlider(el); }
          SFX.tick(860); hooks.upd?.('e3');
          setDynPill('e3', `L = ${L.toFixed(1)} m`, true);
        }
      } else {
        const dy = Math.abs(y - geomE3.wireCy);
        const A = Math.round(Math.max(0.2, Math.min(4.0, ((dy - 10) / 54) * 3.8 + 0.2)) * 10) / 10;
        if (A !== S.e3A) {
          S.e3A = A;
          const el = document.getElementById('se3a');
          if (el) { el.value = A.toFixed(1); paintSlider(el); }
          SFX.tick(900); hooks.upd?.('e3');
          setDynPill('e3', `A = ${A.toFixed(1)} mm²`, true);
        }
      }
    } else if (S.viewE3 === 'sensor') {
      if (dragE3Mode === 'lux' && geomE3.senLeft) {
        const r = geomE3.senLeft;
        const lux = Math.round(Math.max(0, Math.min(100, ((x - r.x) / (r.w || 1)) * 100)));
        if (lux !== S.e3Lux) {
          S.e3Lux = lux;
          const el = document.getElementById('se3lux');
          if (el) { el.value = String(lux); paintSlider(el); }
          SFX.tick(840); hooks.upd?.('e3');
          setDynPill('e3', `Light = ${lux}% · LDR = ${calcLDR(lux).toFixed(2)} kΩ`, true);
        }
      } else if (dragE3Mode === 'tmp' && geomE3.senRight) {
        const r = geomE3.senRight;
        const tmp = Math.round(Math.max(0, Math.min(100, ((x - r.x) / (r.w || 1)) * 100)));
        if (tmp !== S.e3Tmp) {
          S.e3Tmp = tmp;
          const el = document.getElementById('se3tmp');
          if (el) { el.value = String(tmp); paintSlider(el); }
          SFX.tick(840); hooks.upd?.('e3');
          setDynPill('e3', `Temp = ${tmp} °C · NTC = ${calcNTC(tmp).toFixed(2)} kΩ`, true);
        }
      }
    }
  };
  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (S.viewE3 === 'rho') {
      dragE3Mode = Math.abs(x - geomE3.wireRight) < 36 ? 'len' : 'area';
    } else if (S.viewE3 === 'sensor' && geomE3.senRight) {
      dragE3Mode = (geomE3.senRight.x <= x || y > geomE3.senLeft.y + geomE3.senLeft.h + 10) ? 'tmp' : 'lux';
    } else {
      dragE3Mode = 'iv';
    }
    cv.setPointerCapture(e.pointerId);
    apply(x, y);
  });
  cv.addEventListener('pointermove', e => {
    if (APP.activeMod !== 'e3') return;
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (dragE3Mode) { apply(x, y); return; }
    if (S.viewE3 === 'rho') {
      cv.style.cursor = Math.abs(x - geomE3.wireRight) < 36 ? 'ew-resize' : 'ns-resize';
    } else {
      cv.style.cursor = 'ew-resize';
    }
  });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => {
    if (dragE3Mode) { dragE3Mode = null; refreshDynDefault('e3'); }
  }));
}
