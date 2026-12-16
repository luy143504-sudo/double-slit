/* ==========================================================================
   CIE AS Physics (9702, Topic 10.2) — Kirchhoff's Laws & D.C. Loops
   Two-loop solver, Series/Parallel derivations & Loop Potential Staircase
   ========================================================================== */

import { MONO } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, V, canvases, hooks } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { pal } from '../../render/palette.js';
import { drawGrid, fillGlowDot } from '../../render/instruments.js';
import { drawWire, drawNodeDot, drawCurrentArrow, drawCellSymbol, drawResistorBox } from '../../render/circuit-kit.js';
import { drawVRuler } from '../../render/instruments.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { paintSlider } from '../../ui/sliders.js';
import { setDynPill, refreshDynDefault } from '../../ui/dyn-pill.js';

export function solveKirchhoff(E1, E2, R1, R2, R3, opposing = false) {
  const s = opposing ? -1 : 1;
  const g1 = 1 / Math.max(0.2, R1);
  const g2 = 1 / Math.max(0.2, R2);
  const g3 = 1 / Math.max(0.2, R3);
  const VJ = (E1 * g1 + s * E2 * g2) / (g1 + g2 + g3);
  const I1 = (E1 - VJ) * g1;
  const I2 = (s * E2 - VJ) * g2;
  const I3 = VJ * g3;
  return { VJ, I1, I2, I3, s };
}

let geomE5 = { cy: 215, midX: 300 };

export function de5(dt = 0) {
  const modState = M.e5 || (M.e5 = { run: true, t: 0, phase: 0 });
  if (modState.phase === undefined) modState.phase = 0;

  const E1 = Math.max(1.0, V('e5E1'));
  const E2 = Math.max(0.5, V('e5E2'));
  const R1 = Math.max(0.5, V('e5R1'));
  const R2 = Math.max(0.5, V('e5R2'));
  const R3 = Math.max(0.5, V('e5R3'));
  const opposing = S.e5Mode === 'b';
  const sol = solveKirchhoff(E1, E2, R1, R2, R3, opposing);

  if (dt > 0 && modState.run) {
    modState.phase += dt * 0.55;
  }

  const v = ensureCanvas('e5');
  if (!v) return;
  const { ctx: c, w, h } = v;
  c.clearRect(0, 0, w, h);
  const p = pal('e5');
  drawGrid(c, w, h, p, 40);

  const compact = w < 460 || h < 260;
  const topPad = compact ? 52 : 68;
  const botPad = h - (compact ? 24 : 32);

  /* --- VIEW 3: LOOP 1 POTENTIAL STAIRCASE (ΣE = ΣIR) --- */
  if (S.viewE5 === 'potential') {
    const padL = compact ? 48 : 66;
    const padR = compact ? 22 : 38;
    const gy = topPad + 14;
    const gw = Math.max(120, w - padL - padR);
    const gh = Math.max(90, botPad - gy - 26);

    const yMax = 12.0;
    const mapV = vv => gy + gh - Math.max(0, Math.min(1, vv / yMax)) * gh;
    drawVRuler(c, padL, gy, gy + gh, 0, yMax, 3, 3, p, true);

    c.strokeStyle = p.ruler;
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(padL, gy + gh + 0.5); c.lineTo(padL + gw, gy + gh + 0.5); c.stroke();

    // Fixed Loop 1 voltage levels: 0 -> +E1 -> V_J (drop I1*R1) -> 0 (drop I3*R3)
    const drop1 = E1 - sol.VJ;
    const pts = [
      { lbl: 'B (0V)', v: 0 },
      { lbl: '+E₁', v: E1 },
      { lbl: `J (${sol.VJ.toFixed(2)}V)`, v: Math.max(0, sol.VJ) },
      { lbl: 'R₃ → 0V', v: 0 }
    ];
    const segW = gw / 4;

    if (S.ghost.e5 && S.ghost.e5.e5E1) {
      const gs = solveKirchhoff(S.ghost.e5.e5E1, S.ghost.e5.e5E2, S.ghost.e5.e5R1, S.ghost.e5.e5R2, S.ghost.e5.e5R3, S.ghost.e5.e5Mode === 'b');
      c.save();
      c.strokeStyle = 'rgba(242,230,208,.48)';
      c.lineWidth = 1.6;
      c.setLineDash([5, 4]);
      c.beginPath();
      [0, S.ghost.e5.e5E1, Math.max(0, gs.VJ), 0].forEach((vv, idx) => {
        const x0 = padL + idx * segW + 10, x1 = padL + (idx + 1) * segW - 10;
        if (idx === 0) c.moveTo(x0, mapV(vv));
        else c.lineTo(x0, mapV(vv));
        c.lineTo(x1, mapV(vv));
      });
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }

    // Draw staircase segments & vertical gain/drop steps
    const stepCols = [p.label, p.green, p.wave, '#fbbf24'];
    let prevX = null, prevY = null;
    pts.forEach((pt, idx) => {
      const x0 = padL + idx * segW + 10;
      const x1 = padL + (idx + 1) * segW - 10;
      const yy = mapV(pt.v);

      c.fillStyle = idx === 1 ? 'rgba(52,211,153,.14)' : `rgba(${p.accRgb},.12)`;
      c.fillRect(x0, yy, x1 - x0, gy + gh - yy);

      if (prevX !== null) {
        c.strokeStyle = idx === 1 ? p.green : '#fb7185';
        c.lineWidth = 2.0;
        c.setLineDash([3, 3]);
        c.beginPath(); c.moveTo(prevX, prevY); c.lineTo(x0, yy); c.stroke();
        c.setLineDash([]);
      }

      c.strokeStyle = stepCols[idx];
      c.lineWidth = 3.0;
      c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke();

      c.fillStyle = stepCols[idx];
      c.font = `650 10px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(pt.lbl, (x0 + x1) / 2, gy + gh + 16);
      c.fillText(`${pt.v.toFixed(2)}V`, (x0 + x1) / 2, yy - 8);

      prevX = x1;
      prevY = yy;
    });

    c.textAlign = 'right';
    c.font = `600 10px ${MONO}`;
    c.fillStyle = p.green;
    c.fillText(`+E₁ = +${E1.toFixed(1)} V`, padL + gw - 6, gy + 14);
    c.fillStyle = '#fb7185';
    c.fillText(`ΣIR = ${drop1.toFixed(2)} + ${sol.VJ.toFixed(2)} = ${E1.toFixed(2)} V`, padL + gw - 6, gy + 30);
    return;
  }

  /* --- VIEW 2: SERIES & PARALLEL DERIVATION --- */
  if (S.viewE5 === 'derive') {
    const isPar = S.e5Mode === 'b';
    const splitX = w > 540 ? Math.round(w * 0.50) : w;
    const lx0 = compact ? 34 : 50;
    const lx1 = (w > 540 ? splitX - 28 : w - 40);
    const ty = topPad + 28;
    const by = botPad - 26;
    const midX = (lx0 + lx1) / 2;

    if (!isPar) {
      const Rtot = R1 + R2;
      const I = E1 / Rtot;
      const V1 = I * R1, V2 = I * R2;
      drawWire(c, [[lx0, ty], [lx1, ty], [lx1, by], [midX + 10, by]], 'rgba(242,241,238,.74)', 2.2);
      drawWire(c, [[midX - 10, by], [lx0, by], [lx0, ty]], 'rgba(242,241,238,.74)', 2.2);
      drawCellSymbol(c, midX, by, 30, '#f2f1ee', `${E1.toFixed(1)}V`);
      drawResistorBox(c, lx0 + (lx1 - lx0) * 0.34, ty, 50, 20, p.wave, `R₁ ${R1.toFixed(1)}Ω`, 0.14);
      drawResistorBox(c, lx0 + (lx1 - lx0) * 0.68, ty, 50, 20, p.green, `R₂ ${R2.toFixed(1)}Ω`, 0.14);

      c.font = `600 9.5px ${MONO}`;
      c.textAlign = 'center';
      c.fillStyle = p.wave; c.fillText(`V₁ = ${V1.toFixed(2)}V`, lx0 + (lx1 - lx0) * 0.34, ty - 18);
      c.fillStyle = p.green; c.fillText(`V₂ = ${V2.toFixed(2)}V`, lx0 + (lx1 - lx0) * 0.68, ty - 18);
      drawCurrentArrow(c, lx0 + 22, ty, 0, '#fbbf24', 5.5);

      if (w > 540) {
        drawDerivationCard(c, splitX + 16, topPad + 8, w - splitX - 36, by - topPad, p, [
          { ttl: '1. Kirchhoff 1st Law (Series)', eq: `Same current: I = I₁ = I₂ = ${I.toFixed(2)} A`, col: '#fbbf24' },
          { ttl: '2. Kirchhoff 2nd Law (Energy)', eq: `E = V₁ + V₂ = ${V1.toFixed(2)} + ${V2.toFixed(2)} = ${E1.toFixed(1)} V`, col: p.wave },
          { ttl: '3. Divide by I', eq: `I·R_tot = I·R₁ + I·R₂ ⇒ R_tot = ${Rtot.toFixed(1)} Ω`, col: p.green }
        ]);
      }
    } else {
      const Rtot = (R1 * R2) / (R1 + R2);
      const I1 = E1 / R1, I2 = E1 / R2, Itot = I1 + I2;
      const y1 = ty - 8, y2 = ty + 46;
      drawWire(c, [[lx0, y1], [lx1, y1], [lx1, by], [midX + 10, by]], 'rgba(242,241,238,.74)', 2.2);
      drawWire(c, [[midX - 10, by], [lx0, by], [lx0, y1]], 'rgba(242,241,238,.74)', 2.2);
      drawWire(c, [[lx0 + 34, y1], [lx0 + 34, y2], [lx1 - 34, y2], [lx1 - 34, y1]], 'rgba(242,241,238,.74)', 2.0);
      drawNodeDot(c, lx0 + 34, y1, '#fbbf24', 3.8);
      drawNodeDot(c, lx1 - 34, y1, '#fbbf24', 3.8);
      drawCellSymbol(c, midX, by, 30, '#f2f1ee', `${E1.toFixed(1)}V`);
      drawResistorBox(c, midX, y1, 54, 20, p.wave, `R₁ ${R1.toFixed(1)}Ω`, 0.14);
      drawResistorBox(c, midX, y2, 54, 20, p.green, `R₂ ${R2.toFixed(1)}Ω`, 0.14);

      c.font = `600 9.5px ${MONO}`;
      c.textAlign = 'left';
      c.fillStyle = p.wave; c.fillText(`I₁=${I1.toFixed(2)}A`, lx0 + 44, y1 - 15);
      c.fillStyle = p.green; c.fillText(`I₂=${I2.toFixed(2)}A`, lx0 + 44, y2 - 14);
      c.fillStyle = '#fbbf24'; c.fillText(`I=${Itot.toFixed(2)}A`, lx0 + 8, y1 - 15);

      if (w > 540) {
        drawDerivationCard(c, splitX + 16, topPad + 8, w - splitX - 36, by - topPad, p, [
          { ttl: '1. Kirchhoff 1st Law (Junction)', eq: `I = I₁ + I₂ = ${I1.toFixed(2)} + ${I2.toFixed(2)} = ${Itot.toFixed(2)} A`, col: '#fbbf24' },
          { ttl: '2. Kirchhoff 2nd Law (Same V)', eq: `Each branch has p.d. E = ${E1.toFixed(1)} V`, col: p.wave },
          { ttl: '3. Divide by E (I = E/R)', eq: `1/R_tot = 1/R₁ + 1/R₂ ⇒ R_tot = ${Rtot.toFixed(2)} Ω`, col: p.green }
        ]);
      }
    }
    return;
  }

  /* --- VIEW 1: TWO-LOOP KIRCHHOFF SOLVER --- */
  const lx0 = compact ? 38 : Math.round(w * 0.14);
  const rx1 = compact ? w - 38 : Math.round(w * 0.86);
  const midX = Math.round((lx0 + rx1) / 2);
  const topY = topPad + (compact ? 26 : 36);
  const botY = botPad - (compact ? 42 : 54);
  const midY = Math.round((topY + botY) / 2);
  geomE5 = { cy: midY, midX };

  // Wires: Outer rectangle + centre branch
  drawWire(c, [[lx0, midY - 12], [lx0, topY], [rx1, topY], [rx1, midY - 12]], 'rgba(242,241,238,.74)', 2.2);
  drawWire(c, [[lx0, midY + 12], [lx0, botY], [rx1, botY], [rx1, midY + 12]], 'rgba(242,241,238,.74)', 2.2);
  drawWire(c, [[midX, topY], [midX, botY]], 'rgba(242,241,238,.74)', 2.2);
  drawNodeDot(c, midX, topY, '#fbbf24', 4.4);
  drawNodeDot(c, midX, botY, 'rgba(242,241,238,.8)', 3.6);

  // Left cell E1 (+up) & top resistor R1
  c.save();
  c.translate(lx0, midY);
  c.rotate(-Math.PI / 2);
  drawCellSymbol(c, 0, 0, 32, '#f2f1ee', '');
  c.restore();
  c.fillStyle = p.wave; c.font = `650 10px ${MONO}`; c.textAlign = compact ? 'left' : 'right';
  c.fillText(`E₁=${E1.toFixed(1)}V`, compact ? lx0 + 20 : lx0 - 22, midY + 4);
  drawResistorBox(c, (lx0 + midX) / 2, topY, 50, 19, p.wave, `R₁ ${R1.toFixed(1)}Ω`, Math.abs(sol.I1) * 0.12);

  // Right cell E2 (+up if same, -up if opposing) & top resistor R2
  c.save();
  c.translate(rx1, midY);
  c.rotate(opposing ? Math.PI / 2 : -Math.PI / 2);
  drawCellSymbol(c, 0, 0, 32, opposing ? '#fb7185' : '#f2f1ee', '');
  c.restore();
  c.fillStyle = opposing ? '#fb7185' : p.green;
  c.font = `650 10px ${MONO}`; c.textAlign = compact ? 'right' : 'left';
  c.fillText(`E₂=${E2.toFixed(1)}V`, compact ? rx1 - 20 : rx1 + 22, midY + 4);
  drawResistorBox(c, (midX + rx1) / 2, topY, 50, 19, p.green, `R₂ ${R2.toFixed(1)}Ω`, Math.abs(sol.I2) * 0.12);

  // Centre resistor R3
  drawResistorBox(c, midX, midY, 22, 48, '#fbbf24', '', Math.abs(sol.I3) * 0.12);
  c.fillStyle = '#fbbf24'; c.font = `650 10px ${MONO}`; c.textAlign = 'left';
  c.fillText(`R₃=${R3.toFixed(1)}Ω`, midX + 16, midY + 4);
  c.textAlign = 'center';
  c.fillText(`J (${sol.VJ.toFixed(2)}V)`, midX, topY - 12);

  // Directional branch current arrows + animated beads (automatically reverse if I < 0!)
  const d1 = sol.I1 >= 0 ? 1 : -1;
  const d2 = sol.I2 >= 0 ? 1 : -1;
  const d3 = sol.I3 >= 0 ? 1 : -1;

  if (Math.abs(sol.I1) > 0.02) {
    drawCurrentArrow(c, lx0 + 24, topY, d1 > 0 ? 0 : Math.PI, p.wave, 5.5);
    c.fillStyle = p.wave; c.font = `650 9.5px ${MONO}`; c.textAlign = 'center';
    c.fillText(`I₁=${sol.I1.toFixed(2)}A`, (lx0 + midX) / 2, topY - 16);
    for (let k = 0; k < 3; k++) {
      const u = ((modState.phase * Math.max(0.25, Math.abs(sol.I1)) * 0.45 * d1 + k / 3) % 1 + 1) % 1;
      const px = lx0 + 10 + u * (midX - lx0 - 20);
      if (Math.abs(px - (lx0 + midX) / 2) > 28) fillGlowDot(c, px, topY, 3.2, p.wave, 0.24, p.wave, 1.8);
    }
  }
  if (Math.abs(sol.I2) > 0.02) {
    drawCurrentArrow(c, rx1 - 24, topY, d2 > 0 ? Math.PI : 0, sol.I2 >= 0 ? p.green : '#fb7185', 5.5);
    c.fillStyle = sol.I2 >= 0 ? p.green : '#fb7185'; c.font = `650 9.5px ${MONO}`; c.textAlign = 'center';
    c.fillText(`I₂=${sol.I2.toFixed(2)}A`, (midX + rx1) / 2, topY - 16);
    for (let k = 0; k < 3; k++) {
      const u = ((modState.phase * Math.max(0.25, Math.abs(sol.I2)) * 0.45 * d2 + k / 3) % 1 + 1) % 1;
      const px = rx1 - 10 - u * (rx1 - midX - 20);
      if (Math.abs(px - (midX + rx1) / 2) > 28) {
        const col2 = sol.I2 >= 0 ? p.green : '#fb7185';
        fillGlowDot(c, px, topY, 3.2, col2, 0.24, col2, 1.8);
      }
    }
  }
  if (Math.abs(sol.I3) > 0.02) {
    drawCurrentArrow(c, midX, topY + 26, d3 > 0 ? Math.PI / 2 : -Math.PI / 2, '#fbbf24', 5.5);
    c.fillStyle = '#fbbf24'; c.font = `650 9.5px ${MONO}`; c.textAlign = 'right';
    c.fillText(`I₃=${sol.I3.toFixed(2)}A`, midX - 10, topY + 34);
  }

  // Bottom Kirchhoff Conservation Summary Strip (responsive anti-truncation on compact screens)
  const lawTxt = compact
    ? `J: ${sol.I1.toFixed(2)}+(${sol.I2.toFixed(2)})=${sol.I3.toFixed(2)}A · ΣIR=${(sol.I1 * R1 + sol.I3 * R3).toFixed(1)}V`
    : `1st Law @ J: ${sol.I1.toFixed(2)} + (${sol.I2.toFixed(2)}) = ${sol.I3.toFixed(2)} A   ·   Loop 1: ${(sol.I1 * R1 + sol.I3 * R3).toFixed(2)} V = E₁`;
  const stripX = compact ? Math.max(12, lx0 - 16) : lx0;
  const stripW = compact ? Math.min(w - 24, (rx1 - lx0) + 32) : (rx1 - lx0);
  c.fillStyle = 'rgba(255,255,255,.045)';
  c.strokeStyle = 'rgba(255,255,255,.13)';
  c.lineWidth = 1;
  c.beginPath(); c.roundRect(stripX, botY + 12, stripW, 24, 8); c.fill(); c.stroke();
  c.fillStyle = p.ink;
  c.font = `600 ${compact ? 8.2 : 9.5}px ${MONO}`;
  c.textAlign = 'center';
  c.fillText(lawTxt, stripX + stripW / 2, botY + 27.5);
}

function drawDerivationCard(c, x, y, w, h, p, steps) {
  c.save();
  c.strokeStyle = p.axis;
  c.lineWidth = 1;
  c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x - 10, y + h); c.stroke();

  const cardH = Math.min(72, Math.floor((h - 24) / steps.length));
  steps.forEach((st, i) => {
    const sy = y + 8 + i * (cardH + 10);
    c.fillStyle = 'rgba(255,255,255,.03)';
    c.strokeStyle = 'rgba(255,255,255,.11)';
    c.lineWidth = 1;
    c.beginPath(); c.roundRect(x, sy, w, cardH, 10); c.fill(); c.stroke();

    c.fillStyle = st.col;
    c.font = `650 10px ${MONO}`;
    c.textAlign = 'left';
    c.fillText(st.ttl, x + 12, sy + 20);
    c.fillStyle = p.ink;
    c.font = `600 10.5px ${MONO}`;
    c.fillText(st.eq, x + 12, sy + 42);
  });
  c.restore();
}

let dragE5 = false;
export function bindDragE5() {
  const cv = canvases.e5;
  if (!cv) return;
  const apply = y => {
    const r = cv.getBoundingClientRect();
    const norm = Math.max(0, Math.min(1, 1 - (y - 48) / Math.max(80, r.height - 96)));
    const nextR3 = Math.round((1.0 + norm * 9.0) * 2) / 2;
    if (nextR3 !== S.e5R3) {
      S.e5R3 = nextR3;
      const el = document.getElementById('se5r3');
      if (el) { el.value = nextR3.toFixed(1); paintSlider(el); }
      SFX.tick(860);
      hooks.upd?.('e5');
      setDynPill('e5', `R₃ = ${nextR3.toFixed(1)} Ω`, true);
    }
  };
  cv.addEventListener('pointerdown', e => {
    if (S.viewE5 !== 'loop') return;
    dragE5 = true;
    cv.setPointerCapture(e.pointerId);
    const r = cv.getBoundingClientRect();
    apply(e.clientY - r.top);
  });
  cv.addEventListener('pointermove', e => {
    if (APP.activeMod !== 'e5') return;
    cv.style.cursor = S.viewE5 === 'loop' ? 'ns-resize' : 'default';
    if (!dragE5) return;
    const r = cv.getBoundingClientRect();
    apply(e.clientY - r.top);
  });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => {
    if (dragE5) { dragE5 = false; refreshDynDefault('e5'); }
  }));
}
