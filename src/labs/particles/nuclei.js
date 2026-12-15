/* ==========================================================================
   CIE AS Physics (9702, Topic 11.1) — Atoms, Nuclei & Radiation
   α-Scattering Gold Foil, Nuclide Decay Balancer & Discrete α vs β+ν Spectrum
   ========================================================================== */

import { MONO, TAU } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, V, canvases, hooks } from '../../core/state.js';
import { pal } from '../../render/palette.js';
import { drawGrid, drawCaliper, strokeGlow, fillGlowDot } from '../../render/instruments.js';
import { drawPlotAxes, drawAreaShade, drawCurve, mapX, mapY } from '../../render/graph-kit.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { paintSlider } from '../../ui/sliders.js';
import { setDynPill, refreshDynDefault } from '../../ui/dyn-pill.js';
import { ELEMENTS } from './config.js';

export function calcRutherford(bFm, eMeV, Z) {
  const D = (2 * Math.max(6, Z) * 1.44) / Math.max(1.0, eMeV);
  const absB = Math.abs(bFm);
  const thetaRad = absB <= 0.2 ? Math.PI : 2 * Math.atan(D / (2 * absB));
  const thetaDeg = (thetaRad * 180) / Math.PI;
  const rMin = (D / 2) * (1 + (absB <= 0.2 ? 1 : 1 / Math.sin(thetaRad / 2)));
  return { D, thetaRad, thetaDeg, rMin };
}

export function calcDecay(mode, A, Z) {
  const safeZ = Math.max(6, Math.min(92, Math.round(Z)));
  const safeA = Math.max(safeZ + 2, Math.min(244, Math.round(A)));
  let dA = safeA, dZ = safeZ, emit = 'γ', Aemit = 0, Zemit = 0;
  if (mode === 'a') {
    dA = safeA - 4;
    dZ = safeZ - 2;
    emit = '⁴₂α';
    Aemit = 4;
    Zemit = 2;
  } else if (mode === 'b') {
    dA = safeA;
    dZ = safeZ + 1;
    emit = '⁰₋₁β⁻ + ν̄ₑ';
    Aemit = 0;
    Zemit = -1;
  } else {
    dA = safeA;
    dZ = safeZ - 1;
    emit = '⁰₊₁β⁺ + νₑ';
    Aemit = 0;
    Zemit = 1;
  }
  const parentSym = ELEMENTS[safeZ] || 'X';
  const daughterSym = ELEMENTS[dZ] || 'Y';
  return {
    safeA, safeZ, dA, dZ, emit, Aemit, Zemit,
    parentSym, daughterSym,
    neutrons: Math.max(0, safeA - safeZ),
    daughterN: Math.max(0, dA - dZ)
  };
}

function drawAlphaHyperbola(c, nx, cy, maxR, scalePx, bFm, D, col, lw, dash = null, beadPhase = null) {
  const absB = Math.abs(bFm);
  const signY = bFm >= 0 ? -1 : 1; // positive b is above center (-y on canvas)
  const pts = [];

  if (absB < 0.8) {
    // Head-on rebound along horizontal axis
    const rMinPx = Math.max(12, D * scalePx);
    const leftX = nx - maxR;
    const turnX = nx - rMinPx;
    c.save();
    if (dash) c.setLineDash(dash);
    c.beginPath();
    c.moveTo(leftX, cy);
    c.lineTo(turnX, cy);
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
    c.setLineDash([]);
    c.restore();
    if (beadPhase !== null) {
      const u = ((beadPhase % 1) + 1) % 1;
      const dist = u < 0.5 ? u * 2 : (1 - u) * 2;
      const px = leftX + dist * (turnX - leftX);
      fillGlowDot(c, px, cy, 3.6, col, 0.28, col, 2.0);
    }
    return;
  }

  const a = D / 2;
  const eps = Math.hypot(1, absB / a);
  const theta = 2 * Math.atan(a / absB);
  const phi0 = (Math.PI + theta) / 2;
  const pLat = (absB * absB) / a;
  const halfAng = Math.acos(1 / eps); // pi/2 - theta/2
  const span = halfAng * 0.965;
  const steps = 46;

  for (let i = 0; i <= steps; i++) {
    // From incoming (phi0 + span) through closest approach (phi0) to outgoing (phi0 - span)
    const phi = phi0 + span - (i / steps) * (2 * span);
    const rFm = pLat / Math.max(0.015, eps * Math.cos(phi - phi0) - 1);
    const rPx = Math.min(maxR * 1.45, rFm * scalePx);
    const px = nx + rPx * Math.cos(phi);
    const py = cy + signY * rPx * Math.sin(phi);
    pts.push([px, py]);
  }

  c.save();
  if (dash) c.setLineDash(dash);
  c.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? c.moveTo(px, py) : c.lineTo(px, py)));
  if (!dash && lw >= 2.2) strokeGlow(c, lw, col, 0.22, 2.5, col);
  else {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
  }
  c.setLineDash([]);
  c.restore();

  if (beadPhase !== null && pts.length > 2) {
    const u = ((beadPhase % 1) + 1) % 1;
    const fIdx = u * (pts.length - 1);
    const idx = Math.min(pts.length - 2, Math.floor(fIdx));
    const frac = fIdx - idx;
    const bx = pts[idx][0] + (pts[idx + 1][0] - pts[idx][0]) * frac;
    const by = pts[idx][1] + (pts[idx + 1][1] - pts[idx][1]) * frac;
    fillGlowDot(c, bx, by, 3.6, col, 0.28, col, 2.0);
  }
}

function drawNucleusCluster(c, cx, cy, A, Z, radiusPx, phase, p) {
  const totalDots = Math.min(24, Math.max(4, Math.round(A / 10)));
  const protDots = Math.max(1, Math.round((Z / Math.max(1, A)) * totalDots));
  c.save();
  // Soft binding aura
  c.fillStyle = `rgba(${p.accRgb}, .12)`;
  c.strokeStyle = `rgba(${p.accRgb}, .42)`;
  c.lineWidth = 1.5;
  c.beginPath(); c.arc(cx, cy, radiusPx, 0, TAU); c.fill(); c.stroke();

  for (let i = 0; i < totalDots; i++) {
    const ring = i === 0 ? 0 : (i < 7 ? 1 : 2);
    const angle = i * 2.39996 + phase * 0.12;
    const rad = ring === 0 ? 0 : Math.min(radiusPx - 6, Math.sqrt(i / totalDots) * (radiusPx - 5));
    const dx = cx + Math.cos(angle) * rad;
    const dy = cy + Math.sin(angle) * rad;
    const isProton = i < protDots;
    c.fillStyle = isProton ? '#fb7185' : '#94a3b8';
    c.strokeStyle = 'rgba(15,23,42,.55)';
    c.lineWidth = 1;
    c.beginPath(); c.arc(dx, dy, 4.4, 0, TAU); c.fill(); c.stroke();
  }
  c.restore();
}

let geomP1 = { scatCy: 215, scatH: 320, specRect: null };

export function dp1(dt = 0) {
  const modState = M.p1 || (M.p1 = { run: true, t: 0, phase: 0 });
  if (modState.phase === undefined) modState.phase = 0;

  const bFm = Math.max(0, Math.min(80, V('p1B')));
  const eMeV = Math.max(2.0, Math.min(9.0, V('p1E')));
  const Z = Math.round(V('p1Z'));
  const A = Math.round(V('p1A'));
  const split = Math.max(0.05, Math.min(0.95, V('p1Split')));

  if (dt > 0 && modState.run) {
    modState.phase += dt * 0.65;
  }

  const v = ensureCanvas('p1');
  if (!v) return;
  const { ctx: c, w, h } = v;
  c.clearRect(0, 0, w, h);
  const p = pal('p1');
  drawGrid(c, w, h, p, 40);

  const compact = w < 460 || h < 260;
  const topPad = compact ? 52 : 68;
  const botPad = h - (compact ? 24 : 32);
  geomP1.specRect = null;

  /* --- VIEW 3: DISCRETE α VS CONTINUOUS β (+ ν) ENERGY SPECTRUM --- */
  if (S.viewP1 === 'spectrum') {
    const rect = { x: compact ? 48 : 66, y: topPad + 16, w: Math.max(120, w - (compact ? 70 : 104)), h: Math.max(100, botPad - topPad - 40) };
    geomP1.specRect = rect;
    const xMax = 10.0;
    const betaDist = ee => {
      if (ee <= 0 || ee >= eMeV) return 0;
      const u = ee / eMeV;
      const raw = Math.sqrt(u) * Math.pow(1 - u, 2);
      return Math.min(1.0, raw / 0.172); // normalized peak ~0.85
    };

    drawPlotAxes(c, rect, { min: 0, max: xMax, major: 2, unit: 'MeV' }, { min: 0, max: 1.0, major: 0.25 }, p, {
      title: S.p1Mode === 'b' ? 'Discrete α Particle Kinetic Energy' : (S.p1Mode === 'c' ? 'Continuous β Particle Energy Distribution' : 'α Discrete Line vs β Continuous Spectrum')
    });

    if (S.ghost.p1 && S.ghost.p1.p1E) {
      const gE = S.ghost.p1.p1E;
      if (S.p1Mode !== 'b') {
        drawCurve(c, rect, 0, xMax, 0, 1.0, ee => {
          if (ee <= 0 || ee >= gE) return 0;
          const u = ee / gE;
          return Math.min(1.0, (Math.sqrt(u) * Math.pow(1 - u, 2)) / 0.172);
        }, { col: 'rgba(242,230,208,.50)', lw: 1.8, dash: [5, 4], glow: false });
      }
      if (S.p1Mode !== 'c') {
        const gx = mapX(rect, gE, 0, xMax);
        c.save();
        c.strokeStyle = 'rgba(242,230,208,.50)'; c.lineWidth = 2; c.setLineDash([5, 4]);
        c.beginPath(); c.moveTo(gx, rect.y + rect.h); c.lineTo(gx, mapY(rect, 0.92, 0, 1.0)); c.stroke();
        c.setLineDash([]);
        c.restore();
      }
    }

    if (S.p1Mode !== 'b') {
      drawAreaShade(c, rect, 0, xMax, 0, 1.0, betaDist, p.accRgb, 0.20, 0);
      drawCurve(c, rect, 0, xMax, 0, 1.0, betaDist, { col: p.wave, lw: 2.6, glow: true });
    }

    if (S.p1Mode !== 'c') {
      const ax = mapX(rect, eMeV, 0, xMax);
      const ay = mapY(rect, 0.94, 0, 1.0);
      c.save();
      c.beginPath(); c.moveTo(ax, rect.y + rect.h); c.lineTo(ax, ay);
      strokeGlow(c, 3.0, '#fbbf24', 0.26, 2.5, '#fbbf24');
      fillGlowDot(c, ax, ay, 4.4, '#fbbf24', 0.28, '#fbbf24', 2.0);
      c.fillStyle = '#fbbf24'; c.font = `650 9.5px ${MONO}`; c.textAlign = 'center';
      c.fillText(`α = ${eMeV.toFixed(1)} MeV`, Math.min(rect.x + rect.w - 42, ax), ay - 10);
      c.restore();
    }

    if (S.p1Mode !== 'b') {
      const eBeta = split * eMeV;
      const eNu = eMeV - eBeta;
      const px = mapX(rect, eBeta, 0, xMax);
      const py = mapY(rect, betaDist(eBeta), 0, 1.0);
      c.save();
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.setLineDash([3, 3]);
      c.beginPath(); c.moveTo(px, rect.y + rect.h); c.lineTo(px, py); c.stroke();
      c.setLineDash([]);
      fillGlowDot(c, px, py, 5.0, '#38bdf8', 0.30, '#38bdf8', 2.2);

      // Complementary Energy Split Bar (top-right inside plot)
      const bw = compact ? 136 : 186;
      const bx = rect.x + rect.w - bw - 8;
      const by = rect.y + 8;
      c.fillStyle = 'rgba(15,23,42,.82)';
      c.strokeStyle = 'rgba(255,255,255,.16)';
      c.lineWidth = 1;
      c.beginPath(); c.roundRect(bx, by, bw, 42, 8); c.fill(); c.stroke();
      c.fillStyle = p.ink; c.font = `600 9px ${MONO}`; c.textAlign = 'left';
      c.fillText(`E_β=${eBeta.toFixed(2)} + E_ν=${eNu.toFixed(2)} = ${eMeV.toFixed(1)}`, bx + 8, by + 16);
      const barW = bw - 16;
      c.fillStyle = '#38bdf8'; c.fillRect(bx + 8, by + 24, barW * split, 8);
      c.fillStyle = '#c084fc'; c.fillRect(bx + 8 + barW * split, by + 24, barW * (1 - split), 8);
      c.restore();
    }
    return;
  }

  /* --- VIEW 2: NUCLIDE & DECAY EQUATION BALANCER --- */
  if (S.viewP1 === 'decay') {
    const dec = calcDecay(S.p1Mode, A, Z);
    const cy = (topPad + botPad - 24) / 2;
    const leftX = compact ? w * 0.22 : w * 0.24;
    const midX = compact ? w * 0.50 : w * 0.52;
    const rightX = compact ? w * 0.78 : w * 0.76;

    // Parent cluster
    drawNucleusCluster(c, leftX, cy, dec.safeA, dec.safeZ, compact ? 28 : 38, modState.phase, p);
    c.fillStyle = p.ink; c.font = `700 ${compact ? 14 : 17}px ${MONO}`; c.textAlign = 'center';
    c.fillText(`${dec.safeA}`, leftX - 24, cy + (compact ? 48 : 58));
    c.fillText(`${dec.safeZ}`, leftX - 24, cy + (compact ? 64 : 74));
    c.font = `700 ${compact ? 20 : 24}px ${MONO}`;
    c.fillText(dec.parentSym, leftX + 6, cy + (compact ? 60 : 70));

    // Decay transition arrow & emitted particles
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(leftX + (compact ? 42 : 56), cy); c.lineTo(rightX - (compact ? 48 : 64), cy); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.65)';
    c.beginPath();
    const tipX = rightX - (compact ? 48 : 64);
    c.moveTo(tipX + 6, cy); c.lineTo(tipX - 5, cy - 5); c.lineTo(tipX - 5, cy + 5); c.closePath(); c.fill();

    // Animated emitted particle moving along upper arc
    const u = ((modState.phase * 0.55) % 1 + 1) % 1;
    const emX = midX - 24 + u * 86;
    const emY = cy - 42 - Math.sin(u * Math.PI) * 14;
    if (S.p1Mode === 'a') {
      drawNucleusCluster(c, emX, emY, 16, 8, 12, modState.phase * 2, p);
    } else {
      const col = S.p1Mode === 'b' ? '#38bdf8' : '#fb7185';
      fillGlowDot(c, emX, emY, 5.2, col, 0.30, col, 2.2);
      fillGlowDot(c, emX - 18, emY + 8, 3.2, '#c084fc', 0.24, '#c084fc', 1.6);
    }
    c.fillStyle = p.green; c.font = `700 12px ${MONO}`; c.textAlign = 'center';
    c.fillText(`+ ${dec.emit}`, midX, cy - 16);

    // Daughter cluster
    drawNucleusCluster(c, rightX, cy, dec.dA, dec.dZ, compact ? 27 : 36, modState.phase + 1.2, p);
    c.fillStyle = p.green; c.font = `700 ${compact ? 14 : 17}px ${MONO}`;
    c.fillText(`${dec.dA}`, rightX - 24, cy + (compact ? 48 : 58));
    c.fillText(`${dec.dZ}`, rightX - 24, cy + (compact ? 64 : 74));
    c.font = `700 ${compact ? 20 : 24}px ${MONO}`;
    c.fillText(dec.daughterSym, rightX + 6, cy + (compact ? 60 : 70));

    // Bottom A & Z conservation bar
    const boxY = botPad - 26;
    const boxX = compact ? 18 : 56;
    const boxW = w - boxX * 2;
    c.fillStyle = 'rgba(52,211,153,.10)';
    c.strokeStyle = 'rgba(52,211,153,.35)';
    c.lineWidth = 1;
    c.beginPath(); c.roundRect(boxX, boxY, boxW, 26, 8); c.fill(); c.stroke();
    c.fillStyle = p.ink; c.font = `650 ${compact ? 8.5 : 10}px ${MONO}`; c.textAlign = 'center';
    const eqTxt = `Nucleon A: ${dec.safeA} = ${dec.dA} + (${dec.Aemit})   ·   Charge Z: ${dec.safeZ} = ${dec.dZ} + (${dec.Zemit})   ·   γ: ΔA=0, ΔZ=0`;
    c.fillText(eqTxt, w / 2, boxY + 16.5);
    return;
  }

  /* --- VIEW 1: RUTHERFORD α-PARTICLE GOLD FOIL SCATTERING --- */
  const cy = Math.round((topPad + botPad) / 2);
  const nx = Math.round(w * (compact ? 0.56 : 0.62));
  const scalePx = compact ? 1.85 : 2.35;
  const maxR = Math.max(nx - 24, w - nx + 40);
  geomP1.scatCy = cy;
  geomP1.scatH = Math.max(120, botPad - topPad);

  const ruth = calcRutherford(bFm, eMeV, Z);

  // Dashed atomic radius circle illustrating "mostly empty space"
  const atomR = Math.min(cy - topPad + 12, botPad - cy - 12, 168);
  c.save();
  c.strokeStyle = 'rgba(255,255,255,.10)';
  c.lineWidth = 1.2;
  c.setLineDash([4, 5]);
  c.beginPath(); c.arc(nx, cy, atomR, 0, TAU); c.stroke();
  c.setLineDash([]);
  c.fillStyle = 'rgba(242,241,238,.42)';
  c.font = `550 9px ${MONO}`; c.textAlign = 'center';
  c.fillText('Atom ~ 10⁻¹⁰ m (empty space) · Nucleus ~ 10⁻¹⁴ m', nx, cy + atomR - 8);
  c.restore();

  // Plum-Pudding mode overlay: dashed straight tracks
  if (S.p1Mode === 'c') {
    [-58, -34, -14, 14, 34, 58].forEach(bb => {
      const py = cy - bb * scalePx;
      c.save();
      c.strokeStyle = 'rgba(148,163,184,.42)';
      c.lineWidth = 1.4;
      c.setLineDash([5, 4]);
      c.beginPath(); c.moveTo(24, py); c.lineTo(w - 24, py); c.stroke();
      c.setLineDash([]);
      c.restore();
    });
    c.fillStyle = 'rgba(148,163,184,.82)'; c.font = `600 9.5px ${MONO}`; c.textAlign = 'left';
    c.fillText('--- Thomson Plum Pudding (< 1°)', 30, topPad + 18);
  }

  // Beam shower in modes 'a' and 'c'
  if (S.p1Mode !== 'b') {
    [-64, -44, -26, -12, 12, 26, 44, 64].forEach((bb, idx) => {
      const col = Math.abs(bb) <= 14 ? 'rgba(251,191,36,.62)' : 'rgba(52,211,153,.42)';
      drawAlphaHyperbola(c, nx, cy, maxR, scalePx, bb, ruth.D, col, 1.5, null, modState.phase + idx * 0.14);
    });
  }

  // Ghost reference trajectory
  if (S.ghost.p1 && S.ghost.p1.p1B !== undefined) {
    const gRuth = calcRutherford(S.ghost.p1.p1B, S.ghost.p1.p1E, S.ghost.p1.p1Z);
    drawAlphaHyperbola(c, nx, cy, maxR, scalePx, S.ghost.p1.p1B, gRuth.D, 'rgba(242,230,208,.52)', 1.8, [5, 4], null);
  }

  // User probe hyperbola
  drawAlphaHyperbola(c, nx, cy, maxR, scalePx, bFm, ruth.D, p.wave, 2.8, null, modState.phase);

  // Target Nucleus (+Ze)
  fillGlowDot(c, nx, cy, 8.5, '#fbbf24', 0.34, '#fb7185', 2.4);
  c.fillStyle = '#fbbf24'; c.font = `700 9.5px ${MONO}`; c.textAlign = 'left';
  c.fillText(`+${Z}e (${ELEMENTS[Z] || 'X'})`, nx + 13, cy + 4);

  // Impact parameter caliper in Single Probe or when b > 2
  const probeY = cy - bFm * scalePx;
  if (bFm >= 2 && probeY >= topPad) {
    c.save();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.setLineDash([3, 3]);
    c.beginPath(); c.moveTo(26, cy); c.lineTo(nx, cy); c.stroke();
    c.setLineDash([]);
    drawCaliper(c, 58, cy, 58, probeY, `b=${bFm}fm`, '#fbbf24', 0.9);
    c.restore();
  }

  // Top-right angle summary badge
  c.fillStyle = ruth.thetaDeg >= 90 ? '#fb7185' : p.green;
  c.font = `650 10px ${MONO}`; c.textAlign = 'right';
  c.fillText(`θ = ${ruth.thetaDeg.toFixed(1)}°  ·  r_min = ${ruth.rMin.toFixed(1)} fm`, w - 22, topPad + 16);
}

let dragP1 = false;
export function bindDragP1() {
  const cv = canvases.p1;
  if (!cv) return;
  const apply = (x, y) => {
    const r = cv.getBoundingClientRect();
    if (S.viewP1 === 'spectrum' && geomP1.specRect) {
      const sr = geomP1.specRect;
      const nextSplit = Math.max(0.05, Math.min(0.95, Math.round(((x - sr.x) / Math.max(40, sr.w)) * 20) / 20));
      if (nextSplit !== S.p1Split) {
        S.p1Split = nextSplit;
        const el = document.getElementById('sp1split');
        if (el) { el.value = nextSplit.toFixed(2); paintSlider(el); }
        SFX.tick(820 + nextSplit * 220);
        hooks.upd?.('p1');
        setDynPill('p1', `E_β = ${(nextSplit * V('p1E')).toFixed(2)} MeV`, true);
      }
      return;
    }
    if (S.viewP1 === 'scatter') {
      const scalePx = r.width < 460 || r.height < 260 ? 1.85 : 2.35;
      const nextB = Math.max(0, Math.min(80, Math.round((geomP1.scatCy - y) / scalePx)));
      if (nextB !== S.p1B) {
        S.p1B = nextB;
        const el = document.getElementById('sp1b');
        if (el) { el.value = String(nextB); paintSlider(el); }
        SFX.tick(820 + (1 - nextB / 80) * 240);
        hooks.upd?.('p1');
        setDynPill('p1', `b = ${nextB} fm`, true);
      }
    }
  };
  cv.addEventListener('pointerdown', e => {
    if (S.viewP1 === 'decay') return;
    dragP1 = true;
    cv.setPointerCapture(e.pointerId);
    const r = cv.getBoundingClientRect();
    apply(e.clientX - r.left, e.clientY - r.top);
  });
  cv.addEventListener('pointermove', e => {
    if (APP.activeMod !== 'p1') return;
    cv.style.cursor = S.viewP1 === 'spectrum' ? 'ew-resize' : (S.viewP1 === 'scatter' ? 'ns-resize' : 'default');
    if (!dragP1) return;
    const r = cv.getBoundingClientRect();
    apply(e.clientX - r.left, e.clientY - r.top);
  });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => {
    if (dragP1) { dragP1 = false; refreshDynDefault('p1'); }
  }));
}
