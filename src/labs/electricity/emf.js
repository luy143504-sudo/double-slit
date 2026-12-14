/* ==========================================================================
   CIE AS Physics (9702, Topic 10.1) — Practical Circuits, e.m.f. & r
   Fixed-range V-I graph, Real Cell bench & Official CIE Symbol Grid
   ========================================================================== */

import { MONO, TAU } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, V, canvases, hooks } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { pal } from '../../render/palette.js';
import { drawGrid, drawCaliper, strokeGlow, fillGlowDot } from '../../render/instruments.js';
import {
  drawWire,
  drawNodeDot,
  drawCurrentArrow,
  drawCellSymbol,
  drawBatterySymbol,
  drawResistorBox,
  drawVariableResistor,
  drawSwitchSymbol,
  drawFilamentLamp,
  drawDiodeSymbol,
  drawLDRSymbol,
  drawThermistorSymbol,
  drawMeterCircle
} from '../../render/circuit-kit.js';
import { drawPlotAxes, drawCurve, drawSlopeTriangle, mapX, mapY } from '../../render/graph-kit.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { paintSlider } from '../../ui/sliders.js';
import { setDynPill, refreshDynDefault } from '../../ui/dyn-pill.js';

const CIE_SYMBOLS = [
  { key: 'cell', en: 'Cell', zh: '单节电池', descEn: 'Single d.c. cell (chemical → electrical)', descZh: '单节直流电源（非电能→电能）', draw: (c, x, y, col) => drawCellSymbol(c, x, y, 26, col) },
  { key: 'bat', en: 'Battery', zh: '电池组', descEn: 'Cells connected in series', descZh: '串联电池组（总电动势相加）', draw: (c, x, y, col) => drawBatterySymbol(c, x, y, 26, col) },
  { key: 'sw', en: 'Switch', zh: '开关', descEn: 'Makes or breaks closed circuit loop', descZh: '控制闭合回路通断', draw: (c, x, y, col) => drawSwitchSymbol(c, x, y, 32, false, col) },
  { key: 'res', en: 'Resistor', zh: '定值电阻', descEn: 'IEC fixed resistor (ohmic at const. T)', descZh: 'IEC 矩形定值电阻箱', draw: (c, x, y, col) => drawResistorBox(c, x, y, 42, 16, col, 'R', 0.08) },
  { key: 'var', en: 'Var. Resistor', zh: '滑动变阻器', descEn: 'Adjustable external load resistance R', descZh: '连续可调负载电阻 R', draw: (c, x, y, col) => drawVariableResistor(c, x, y, 42, 16, col, '', 0.08) },
  { key: 'lamp', en: 'Lamp', zh: '白炽灯泡', descEn: 'Filament lamp (R rises with temperature)', descZh: '灯丝随温度升温，电阻增大', draw: (c, x, y, col) => drawFilamentLamp(c, x, y, 14, col, 0.24) },
  { key: 'diode', en: 'Diode', zh: '二极管', descEn: 'Allows one-way current above ~0.6 V', descZh: '单向导电半导体器件', draw: (c, x, y, col) => drawDiodeSymbol(c, x, y, 14, col) },
  { key: 'ldr', en: 'LDR', zh: '光敏电阻 LDR', descEn: 'Light intensity ↑ ⇒ Resistance ↓', descZh: '光照增强 ⇒ 阻值减小', draw: (c, x, y, col) => drawLDRSymbol(c, x, y, 24, 10, col, 0.45) },
  { key: 'ntc', en: 'Thermistor', zh: 'NTC 热敏电阻', descEn: 'Temperature ↑ ⇒ Resistance ↓', descZh: '温度升高 ⇒ 阻值减小', draw: (c, x, y, col) => drawThermistorSymbol(c, x, y, 26, 10, col, 0.4) },
  { key: 'amm', en: 'Ammeter', zh: '电流表 A', descEn: 'Connected in series (very low r)', descZh: '串联接入测电流（理想内阻为零）', draw: (c, x, y, col) => drawMeterCircle(c, x, y, 13, 'A', '#34d399') },
  { key: 'volt', en: 'Voltmeter', zh: '电压表 V', descEn: 'Connected in parallel (infinite r ideal)', descZh: '并联接入测电势差（理想内阻无穷）', draw: (c, x, y, col) => drawMeterCircle(c, x, y, 13, 'V', col) },
  { key: 'galv', en: 'Galvanometer', zh: '灵敏电流计 G', descEn: 'Centre-zero null balance detector (10.3)', descZh: '零偏平衡法检测零电流（10.3）', draw: (c, x, y, col) => drawMeterCircle(c, x, y, 13, 'G', '#fbbf24') }
];

let geomE4 = { viRect: null, cards: [], hoverSym: null };

export function de4(dt = 0) {
  const modState = M.e4 || (M.e4 = { run: true, t: 0, phase: 0 });
  if (modState.phase === undefined) modState.phase = 0;

  const E = Math.max(1.5, V('e4E'));
  const rInt = Math.max(0.1, V('e4r'));
  const Rext = Math.max(0.5, V('e4R'));
  const isClosed = S.e4Mode === 'closed';
  const Icur = isClosed ? E / (Rext + rInt) : 0;
  const Vterm = isClosed ? Icur * Rext : E;
  const lostV = E - Vterm;

  if (dt > 0 && modState.run && isClosed) {
    modState.phase += dt * Math.min(2.2, 0.25 + Icur * 0.22);
  }

  const v = ensureCanvas('e4');
  if (!v) return;
  const { ctx: c, w, h } = v;
  c.clearRect(0, 0, w, h);
  const p = pal('e4');
  const hv = S.hlVar;
  drawGrid(c, w, h, p, 40);

  const compact = w < 460 || h < 260;
  const topPad = compact ? 52 : 68;
  const botPad = h - (compact ? 22 : 30);

  /* --- VIEW 3: OFFICIAL CIE 9702 CIRCUIT SYMBOLS GRID --- */
  if (S.viewE4 === 'symbols') {
    const cols = w < 520 ? 3 : 4;
    const rows = Math.ceil(CIE_SYMBOLS.length / cols);
    const padX = compact ? 18 : 34;
    const gap = compact ? 8 : 12;
    const cw = Math.floor((w - padX * 2 - gap * (cols - 1)) / cols);
    const ch = Math.floor((botPad - topPad - gap * (rows - 1)) / rows);
    geomE4.cards = [];
    geomE4.viRect = null;

    CIE_SYMBOLS.forEach((sym, i) => {
      const colIdx = i % cols;
      const rowIdx = Math.floor(i / cols);
      const x = padX + colIdx * (cw + gap);
      const y = topPad + rowIdx * (ch + gap);
      const isHov = geomE4.hoverSym === sym.key;
      geomE4.cards.push({ x, y, w: cw, h: ch, sym });

      c.save();
      c.fillStyle = isHov ? `rgba(${p.accRgb},.14)` : 'rgba(255,255,255,.03)';
      c.strokeStyle = isHov ? p.wave : 'rgba(255,255,255,.11)';
      c.lineWidth = isHov ? 1.8 : 1;
      c.beginPath();
      c.roundRect(x, y, cw, ch, 12);
      c.fill();
      c.stroke();

      sym.draw(c, x + cw / 2, y + Math.round(ch * 0.44), isHov ? p.wave : '#f8fafc');
      c.fillStyle = isHov ? '#ffffff' : p.ink;
      c.font = `600 ${compact ? 9 : 10}px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(APP.lang === 'zh' ? sym.zh : sym.en, x + cw / 2, y + ch - (compact ? 7 : 10));
      c.restore();
    });
    return;
  }

  /* --- VIEW 2: TERMINAL P.D. vs CURRENT GRAPH (V = E - Ir) --- */
  if (S.viewE4 === 'vi') {
    geomE4.cards = [];
    const padL = compact ? 48 : 66;
    const padR = compact ? 22 : 36;
    const rect = { x: padL, y: topPad + 16, w: Math.max(120, w - padL - padR), h: Math.max(90, botPad - topPad - 24) };
    geomE4.viRect = rect;

    const xMax = 6.0;
    const yMax = 12.0;
    drawPlotAxes(
      c, rect,
      { min: 0, max: xMax, major: 1, minor: 2, unit: 'A' },
      { min: 0, max: yMax, major: 3, minor: 3, alignRight: true },
      p,
      { title: 'Terminal V (V) vs Current I (A)  [V = E − Ir]' }
    );

    c.save();
    c.beginPath();
    c.rect(rect.x, rect.y, rect.w + 1, rect.h + 1);
    c.clip();

    if (S.ghost.e4 && S.ghost.e4.e4E) {
      const gE = S.ghost.e4.e4E, gr = S.ghost.e4.e4r;
      drawCurve(c, rect, 0, xMax, 0, yMax, ii => gE - ii * gr, {
        col: 'rgba(242,230,208,.48)', lw: 1.8, dash: [5, 4], glow: false, clamp: false
      });
    }

    // Ideal zero-internal-resistance dashed horizontal V = E reference
    const yE = mapY(rect, E, 0, yMax);
    c.strokeStyle = 'rgba(251,191,36,.32)';
    c.lineWidth = 1.2;
    c.setLineDash([4, 4]);
    c.beginPath(); c.moveTo(rect.x, yE); c.lineTo(rect.x + rect.w, yE); c.stroke();
    c.setLineDash([]);

    drawCurve(c, rect, 0, xMax, 0, yMax, ii => E - ii * rInt, {
      col: p.wave, lw: 2.9, glow: true, glowCol: p.waveGlow, clamp: false
    });
    c.restore();

    // Y-intercept marker (I=0, V=E)
    const pyInt = mapY(rect, E, 0, yMax);
    fillGlowDot(c, rect.x, pyInt, 5.2, '#fbbf24', 0.24, '#fbbf24', 2.0);
    c.fillStyle = '#fbbf24';
    c.font = `650 10px ${MONO}`;
    c.textAlign = 'left';
    c.fillText(`E = ${E.toFixed(1)} V`, rect.x + 10, pyInt - 6);

    // Gradient triangle illustrating slope = -r
    const gi1 = Math.min(2.5, (E / rInt) * 0.32);
    const gi2 = Math.min(xMax - 0.4, gi1 + Math.min(2.0, (E / rInt) * 0.42));
    if (gi2 > gi1 + 0.3 && (E - gi2 * rInt) > 0.4) {
      const dI = gi2 - gi1;
      const dV = dI * rInt;
      drawSlopeTriangle(
        c,
        mapX(rect, gi1, 0, xMax), mapY(rect, E - gi1 * rInt, 0, yMax),
        mapX(rect, gi2, 0, xMax), mapY(rect, E - gi2 * rInt, 0, yMax),
        p.green,
        `ΔI = ${dI.toFixed(1)} A`,
        `ΔV = −${dV.toFixed(1)} V`,
        'bl'
      );
    }
    c.fillStyle = p.green;
    c.font = `600 10px ${MONO}`;
    c.textAlign = 'right';
    c.fillText(`gradient = −r = −${rInt.toFixed(1)} Ω`, rect.x + rect.w - 8, rect.y + 16);

    // Active operating point (Icur, Vterm) + vertical Lost Volts Ir caliper
    const pxCur = Math.min(rect.x + rect.w, mapX(rect, Icur, 0, xMax));
    const pyCur = mapY(rect, Vterm, 0, yMax);
    if (isClosed && lostV > 0.12) {
      drawCaliper(c, pxCur, pyInt, pxCur, pyCur, `Ir = ${lostV.toFixed(2)} V`, p.rose, 0.92);
    }
    fillGlowDot(c, pxCur, pyCur, 5.6, p.wave, 0.25, p.wave, 2.0);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(pxCur, pyCur, 2.1, 0, TAU); c.fill();
    c.fillStyle = p.ink; c.font = `600 10px ${MONO}`;
    c.textAlign = Icur > 4.2 ? 'right' : 'left';
    c.fillText(`(${Icur.toFixed(2)}A, ${Vterm.toFixed(2)}V)`, pxCur + (Icur > 4.2 ? -10 : 10), Math.min(rect.y + rect.h - 10, pyCur + 16));
    return;
  }

  /* --- VIEW 1: REAL CELL BENCH (E = V + Ir) --- */
  geomE4.viRect = null;
  geomE4.cards = [];
  const splitX = w > 540 ? Math.round(w * 0.62) : w;
  const lx0 = compact ? 34 : 52;
  const lx1 = (w > 540 ? splitX - 30 : w - 38);
  const topY = topPad + (compact ? 22 : 28);
  const botY = botPad - (compact ? 26 : 36);
  const midX = (lx0 + lx1) / 2;

  // Real Cell Dashed Box (containing ideal cell E and internal resistance r)
  const cellBoxW = Math.min(180, (lx1 - lx0) * 0.68);
  const cellBx0 = midX - cellBoxW / 2;
  c.save();
  c.fillStyle = `rgba(${p.accRgb},.06)`;
  c.strokeStyle = `rgba(${p.accRgb},.55)`;
  c.lineWidth = 1.4;
  c.setLineDash([5, 4]);
  c.beginPath();
  c.roundRect(cellBx0, topY - 26, cellBoxW, 54, 12);
  c.fill();
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = p.wave;
  c.font = `600 9.5px ${MONO}`;
  c.textAlign = 'center';
  c.fillText(T('e4CvCellBox'), midX, topY - 32);
  c.restore();

  // Main Loop Wires
  drawWire(c, [[cellBx0, topY], [lx0, topY], [lx0, botY], [midX - 66, botY]], 'rgba(242,241,238,.76)', 2.2);
  drawWire(c, [[midX - 24, botY], [midX + 18, botY]], 'rgba(242,241,238,.76)', 2.2);
  drawWire(c, [[midX + 72, botY], [lx1, botY], [lx1, topY], [cellBx0 + cellBoxW, topY]], 'rgba(242,241,238,.76)', 2.2);
  drawWire(c, [[cellBx0 + 52, topY], [cellBx0 + cellBoxW - 72, topY]], 'rgba(242,241,238,.76)', 2.0);
  drawNodeDot(c, cellBx0, topY, p.wave, 3.6);
  drawNodeDot(c, cellBx0 + cellBoxW, topY, p.wave, 3.6);

  // Ideal cell E + Internal resistor r inside cell boundary
  drawCellSymbol(c, cellBx0 + 40, topY, 28, hv === 'E' ? '#fbbf24' : '#f2f1ee', `E=${E.toFixed(1)}V`);
  drawResistorBox(c, cellBx0 + cellBoxW - 44, topY, 44, 18, hv === 'r' ? p.rose : '#fb7185', `r=${rInt.toFixed(1)}Ω`, (Icur * Icur * rInt) / 20);

  // Switch, Ammeter & Variable Load R along bottom/side
  drawSwitchSymbol(c, midX - 45, botY, 34, isClosed, isClosed ? '#34d399' : '#fb7185');
  drawVariableResistor(c, midX + 46, botY, 56, 20, hv === 'R' ? '#fbbf24' : p.wave, `R=${Rext.toFixed(1)}Ω`, (Icur * Vterm) / 35);
  drawMeterCircle(c, lx0, (topY + botY) / 2, 12, 'A', p.green, `${Icur.toFixed(2)} A`);

  // Voltmeter directly across Real Cell terminals (below top branch)
  const vBranchY = topY + 52;
  drawWire(c, [[cellBx0, topY], [cellBx0, vBranchY], [cellBx0 + cellBoxW, vBranchY], [cellBx0 + cellBoxW, topY]], 'rgba(56,189,248,.48)', 1.4);
  drawMeterCircle(c, midX, vBranchY, 13, 'V', p.wave, `V = ${Vterm.toFixed(2)} V`);

  // Animated current dots when closed
  if (isClosed) {
    for (let k = 0; k < 5; k++) {
      const u = ((modState.phase * 0.4 + k / 5) % 1 + 1) % 1;
      const py = topY + u * (botY - topY);
      fillGlowDot(c, lx1, py, 3.4, p.green, 0.24, p.green, 1.8);
    }
    drawCurrentArrow(c, lx1, (topY + botY) / 2, Math.PI / 2, p.green, 5.5);
  }

  // Right Panel: Potential Split Stacked Bar (0..12 V fixed scale)
  if (w > 540) {
    const px = splitX + 18;
    const pw = w - splitX - 38;
    const base = botY;
    const barMaxH = Math.max(80, base - topY - 40);
    const barX = px + Math.round(pw * 0.28);
    const barW = Math.min(54, Math.round(pw * 0.34));

    c.strokeStyle = p.axis;
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(splitX - 6, topY - 22); c.lineTo(splitX - 6, botY + 12); c.stroke();
    c.strokeStyle = p.ruler;
    c.beginPath(); c.moveTo(px + 8, base + 0.5); c.lineTo(px + pw - 8, base + 0.5); c.stroke();

    const hV = (Vterm / 12) * barMaxH;
    const hIr = (lostV / 12) * barMaxH;

    // Terminal V bottom block
    c.fillStyle = `rgba(${p.accRgb},.26)`;
    c.strokeStyle = p.wave;
    c.lineWidth = 1.8;
    c.beginPath(); c.roundRect(barX, base - hV, barW, Math.max(2, hV), 4); c.fill(); c.stroke();

    // Lost Volts Ir stacked block
    if (hIr > 1.5) {
      c.fillStyle = 'rgba(251,113,133,.32)';
      c.strokeStyle = '#fb7185';
      c.lineWidth = 1.8;
      c.beginPath(); c.roundRect(barX, base - hV - hIr, barW, hIr, 4); c.fill(); c.stroke();
    }

    if (S.ghost.e4 && S.ghost.e4.e4E) {
      const gH = (S.ghost.e4.e4E / 12) * barMaxH;
      c.strokeStyle = 'rgba(242,230,208,.65)';
      c.lineWidth = 1.5;
      c.setLineDash([4, 3]);
      c.beginPath(); c.moveTo(barX - 8, base - gH); c.lineTo(barX + barW + 8, base - gH); c.stroke();
      c.setLineDash([]);
    }

    c.font = `600 9.5px ${MONO}`;
    c.textAlign = 'left';
    c.fillStyle = p.wave;
    c.fillText(`V = ${Vterm.toFixed(2)}V`, barX + barW + 10, base - hV / 2 + 3);
    if (lostV > 0.05) {
      c.fillStyle = '#fb7185';
      c.fillText(`Ir = ${lostV.toFixed(2)}V`, barX + barW + 10, base - hV - Math.max(8, hIr / 2));
    }
    c.textAlign = 'center';
    c.fillStyle = '#fbbf24';
    c.fillText(`E = ${E.toFixed(1)} V`, barX + barW / 2, base - hV - hIr - 10);

    c.textAlign = 'left';
    c.fillStyle = p.green;
    c.fillText(T('e4CvEmfRule'), px + 6, topY - 12);
    c.fillStyle = p.label;
    c.fillText(T('e4CvPdRule'), px + 6, topY + 4);
  }
}

let dragE4 = false;
export function bindDragE4() {
  const cv = canvases.e4;
  if (!cv) return;
  const apply = x => {
    if (S.viewE4 === 'symbols') return;
    let nextR = S.e4R;
    if (S.viewE4 === 'vi' && geomE4.viRect) {
      const r = geomE4.viRect;
      const targetI = Math.max(0.25, Math.min(5.5, ((x - r.x) / (r.w || 1)) * 6.0));
      nextR = Math.round(Math.max(0.5, Math.min(20.0, S.e4E / targetI - S.e4r)) * 2) / 2;
    } else {
      const w = cv.getBoundingClientRect().width || 500;
      nextR = Math.round(Math.max(0.5, Math.min(20.0, (x / w) * 19.5 + 0.5)) * 2) / 2;
    }
    if (nextR !== S.e4R) {
      S.e4R = nextR;
      const el = document.getElementById('se4R');
      if (el) { el.value = nextR.toFixed(1); paintSlider(el); }
      SFX.tick(860);
      hooks.upd?.('e4');
      setDynPill('e4', `R = ${nextR.toFixed(1)} Ω`, true);
    }
  };
  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (S.viewE4 === 'symbols') {
      const hit = geomE4.cards.find(k => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h);
      if (hit) {
        geomE4.hoverSym = hit.sym.key;
        SFX.tick(920);
        setDynPill('e4', `${APP.lang === 'zh' ? hit.sym.zh : hit.sym.en}: ${APP.lang === 'zh' ? hit.sym.descZh : hit.sym.descEn}`, true);
        hooks.drawActive?.(0);
      }
      return;
    }
    dragE4 = true;
    cv.setPointerCapture(e.pointerId);
    apply(x);
  });
  cv.addEventListener('pointermove', e => {
    if (APP.activeMod !== 'e4') return;
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (S.viewE4 === 'symbols') {
      const hit = geomE4.cards.find(k => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h);
      const next = hit ? hit.sym.key : null;
      cv.style.cursor = hit ? 'pointer' : 'default';
      if (next !== geomE4.hoverSym) {
        geomE4.hoverSym = next;
        hooks.drawActive?.(0);
      }
      return;
    }
    cv.style.cursor = 'ew-resize';
    if (dragE4) apply(x);
  });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => {
    if (dragE4) { dragE4 = false; refreshDynDefault('e4'); }
  }));
}
