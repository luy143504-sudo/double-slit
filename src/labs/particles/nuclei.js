/* ==========================================================================
   CIE AS Physics (9702, Topic 11.1) — Atoms, Nuclei & Radiation
   α-Scattering Gold Foil, Nuclide Decay Balancer & Discrete α vs β+ν Spectrum
   ========================================================================== */

import { MONO, TAU } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, V, canvases, hooks } from '../../core/state.js';
import { pal } from '../../render/palette.js';
import { drawGrid, drawVRuler, drawCaliper, strokeGlow, fillGlowDot } from '../../render/instruments.js';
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

const BETA_HISTORY = [0.22, 0.58, 0.34, 0.78, 0.16, 0.48, 0.68];

function sampleBetaFraction() {
  for (let k = 0; k < 40; k++) {
    const u = 0.10 + Math.random() * 0.80;
    const w = (Math.sqrt(u) * Math.pow(1 - u, 2)) / 0.2862;
    if (Math.random() <= w) return Math.round(u * 100) / 100;
  }
  return 0.38;
}

function speedTierInfo(u) {
  if (u < 0.34) return { level: 1, chev: '›', en: 'Slow', zh: '低速' };
  if (u < 0.67) return { level: 2, chev: '››', en: 'Med', zh: '中速' };
  return { level: 3, chev: '›››', en: 'Fast', zh: '高速' };
}

function drawEmitterLane(c, x, y, w, h, eMeV, flight, isPos, showAlpha, compact, p) {
  c.save();
  // Recessed dark emitter chamber
  c.fillStyle = 'rgba(15,23,42,.62)';
  c.strokeStyle = 'rgba(255,255,255,.12)';
  c.lineWidth = 1;
  c.beginPath(); c.roundRect(x, y, w, h, 9); c.fill(); c.stroke();

  const cy = y + h * 0.5;
  const nucX = x + (compact ? 22 : 28);
  const badgeW = compact ? 106 : 158;
  const trackStart = nucX + 16;
  const trackEnd = x + w - badgeW - 14;
  const trackLen = Math.max(60, trackEnd - trackStart);

  // Parent -> daughter emitter node
  c.fillStyle = 'rgba(251,191,36,.18)';
  c.strokeStyle = '#fbbf24';
  c.lineWidth = 1.4;
  c.beginPath(); c.arc(nucX, cy, compact ? 9 : 11, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#fbbf24';
  c.font = `700 ${compact ? 8 : 9}px ${MONO}`;
  c.textAlign = 'center';
  c.fillText(showAlpha ? 'α/β' : (isPos ? 'β⁺' : 'β⁻'), nucX, cy + 3);

  // Dashed flight track centerline
  c.strokeStyle = 'rgba(255,255,255,.11)';
  c.lineWidth = 1;
  c.setLineDash([3, 4]);
  c.beginPath(); c.moveTo(trackStart, cy); c.lineTo(trackEnd, cy); c.stroke();
  c.setLineDash([]);

  const u = Math.max(0.08, Math.min(0.92, flight.u));
  const prog = Math.max(0, Math.min(1, flight.prog));
  const betaCol = isPos ? '#fb7185' : '#38bdf8';
  const nuCol = '#c084fc';
  const nuSym = isPos ? 'νₑ' : 'ν̄ₑ';
  const betaSym = isPos ? 'β⁺' : 'β⁻';
  const tier = speedTierInfo(u);

  // Beta particle flying forward along upper lane (trail length & velocity scale with E_β)
  const bx = trackStart + prog * trackLen;
  const by = cy - (compact ? 4.5 : 6.5);
  const trailLen = Math.min(bx - trackStart, (10 + u * 44) * Math.min(1, prog * 3));
  if (trailLen > 2) {
    const tg = c.createLinearGradient(bx - trailLen, by, bx, by);
    tg.addColorStop(0, 'rgba(56,189,248,0)');
    tg.addColorStop(1, isPos ? 'rgba(251,113,133,.65)' : 'rgba(56,189,248,.65)');
    c.strokeStyle = tg;
    c.lineWidth = 2.2 + u * 1.4;
    c.beginPath(); c.moveTo(bx - trailLen, by); c.lineTo(bx, by); c.stroke();
  }
  fillGlowDot(c, bx, by, compact ? 3.8 : 4.4, betaCol, 0.28, betaCol, 1.8);

  // Companion neutrino flying along lower dashed path carrying (1 - u) * E_total
  const nx = trackStart + prog * trackLen * 0.94;
  const ny = cy + (compact ? 5.5 : 7.5);
  c.strokeStyle = 'rgba(192,132,252,.42)';
  c.lineWidth = 1.3;
  c.setLineDash([2, 3]);
  c.beginPath(); c.moveTo(Math.max(trackStart, nx - 26), ny); c.lineTo(nx, ny); c.stroke();
  c.setLineDash([]);
  fillGlowDot(c, nx, ny, 2.8, nuCol, 0.24, nuCol, 1.4);

  if (!compact) {
    const lblX = Math.min(trackEnd - 8, Math.max(trackStart + 36, bx + 10));
    c.fillStyle = betaCol;
    c.font = `650 8.5px ${MONO}`;
    c.textAlign = bx > trackEnd - 78 ? 'right' : 'left';
    const bTxt = `${betaSym} ${(u * eMeV).toFixed(1)} MeV · ${APP.lang === 'zh' ? tier.zh : tier.en}`;
    c.fillText(bTxt, bx > trackEnd - 78 ? bx - 10 : lblX, by + 3);

    c.fillStyle = nuCol;
    c.textAlign = nx > trackEnd - 64 ? 'right' : 'left';
    c.fillText(`${nuSym} ${((1 - u) * eMeV).toFixed(1)} MeV`, nx > trackEnd - 64 ? nx - 8 : nx + 8, ny + 3);
  } else {
    c.fillStyle = betaCol;
    c.font = `650 8px ${MONO}`;
    c.textAlign = 'right';
    c.fillText(`${betaSym} ${APP.lang === 'zh' ? tier.zh : tier.en} ${tier.chev}`, trackEnd - 4, by - 1);
  }

  // Right-side E_total constant badge
  const bx0 = x + w - badgeW - 6;
  c.fillStyle = 'rgba(251,191,36,.10)';
  c.strokeStyle = 'rgba(251,191,36,.34)';
  c.lineWidth = 1;
  c.beginPath(); c.roundRect(bx0, y + 5, badgeW, h - 10, 6); c.fill(); c.stroke();
  c.fillStyle = '#fbbf24';
  c.font = `650 ${compact ? 8.2 : 9}px ${MONO}`;
  c.textAlign = 'center';
  const totTxt = compact
    ? `E_tot = ${eMeV.toFixed(1)} MeV`
    : (APP.lang === 'zh' ? `总能恒定 ${eMeV.toFixed(1)} MeV` : `E_total = ${eMeV.toFixed(1)} MeV`);
  c.fillText(totTxt, bx0 + badgeW * 0.5, cy + 3);
  c.restore();
}

function drawSpectrumPlot(c, rect, eMeV, split, showAlpha, betaCol, betaRgb, nuCol, betaSym, nuSym, compact, p) {
  const xMax = 10.0;
  const betaDist = ee => {
    if (ee <= 0 || ee >= eMeV) return 0;
    const u = ee / eMeV;
    return Math.min(1.0, (Math.sqrt(u) * Math.pow(1 - u, 2)) / 0.315);
  };
  const nuDist = ee => betaDist(eMeV - ee);

  const title = showAlpha
    ? (APP.lang === 'zh' ? 'α 离散能谱 vs β 连续能谱' : 'α Discrete Line vs β+ν Continuous')
    : (APP.lang === 'zh' ? `${betaSym} 与 ${nuSym} 连续能量分布` : `${betaSym} & ${nuSym} Energy Distribution`);
  drawPlotAxes(c, rect, { min: 0, max: xMax, major: 2, unit: 'MeV' }, { min: 0, max: 1.0, major: 0.25 }, p, { title });

  // Complementary neutrino spectrum (dashed violet)
  drawCurve(c, rect, 0, xMax, 0, 1.0, nuDist, { col: nuCol, lw: 1.8, dash: [5, 4], glow: false });

  // Beta kinetic energy spectrum
  drawAreaShade(c, rect, 0, xMax, 0, 1.0, betaDist, betaRgb, 0.22, 0);
  drawCurve(c, rect, 0, xMax, 0, 1.0, betaDist, { col: betaCol, lw: 2.5, glow: true });

  // Constant total energy boundary at E_total
  const ex = mapX(rect, eMeV, 0, xMax);
  const ay = mapY(rect, 0.94, 0, 1.0);
  c.save();
  if (showAlpha) {
    c.beginPath(); c.moveTo(ex, rect.y + rect.h); c.lineTo(ex, ay);
    strokeGlow(c, 3.0, '#fbbf24', 0.26, 2.5, '#fbbf24');
    fillGlowDot(c, ex, ay, 4.2, '#fbbf24', 0.28, '#fbbf24', 2.0);
    c.fillStyle = '#fbbf24'; c.font = `650 9px ${MONO}`; c.textAlign = 'center';
    c.fillText(`α = ${eMeV.toFixed(1)}`, Math.min(rect.x + rect.w - 26, ex), ay - 8);
  } else {
    c.strokeStyle = 'rgba(251,191,36,.65)'; c.lineWidth = 1.6; c.setLineDash([4, 4]);
    c.beginPath(); c.moveTo(ex, rect.y + rect.h); c.lineTo(ex, rect.y + 8); c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#fbbf24'; c.font = `650 8.8px ${MONO}`; c.textAlign = ex > rect.x + rect.w - 58 ? 'right' : 'left';
    c.fillText(`E_total=${eMeV.toFixed(1)}`, ex > rect.x + rect.w - 58 ? ex - 5 : ex + 5, rect.y + 16);
  }

  // On-axis complementary split bar (0 -> E_beta cyan/rose, E_beta -> E_total violet)
  const eBeta = split * eMeV;
  const x0 = mapX(rect, 0, 0, xMax);
  const px = mapX(rect, eBeta, 0, xMax);
  const py = mapY(rect, betaDist(eBeta), 0, 1.0);
  const pyNu = mapY(rect, nuDist(eMeV - eBeta), 0, 1.0);

  c.fillStyle = betaCol;
  c.fillRect(x0, rect.y + rect.h - 5.5, Math.max(1, px - x0), 5);
  c.fillStyle = nuCol;
  c.fillRect(px, rect.y + rect.h - 5.5, Math.max(1, ex - px), 5);

  c.strokeStyle = 'rgba(255,255,255,.26)'; c.setLineDash([3, 3]);
  c.beginPath(); c.moveTo(px, rect.y + rect.h); c.lineTo(px, Math.min(py, pyNu)); c.stroke();
  c.setLineDash([]);
  fillGlowDot(c, px, py, 4.8, betaCol, 0.30, betaCol, 2.0);

  // Compact top-right legend
  c.font = `600 ${compact ? 8.2 : 9}px ${MONO}`;
  c.textAlign = 'right';
  const lx = rect.x + rect.w - 6;
  c.fillStyle = betaCol;
  c.fillText(`— ${betaSym} (${eBeta.toFixed(2)} MeV)`, lx, rect.y + 28);
  c.fillStyle = nuCol;
  c.fillText(`-- ${nuSym} (${(eMeV - eBeta).toFixed(2)} MeV)`, lx, rect.y + 42);
  c.restore();
}

function drawStackedBarsPanel(c, rect, eMeV, split, history, showAlpha, isPos, betaCol, nuCol, betaSym, nuSym, compact, p) {
  const yMax = 10.0;
  drawVRuler(c, rect.x, rect.y, rect.y + rect.h, 0, yMax, 2, 2, p, true);
  c.strokeStyle = p.ruler; c.lineWidth = 1;
  c.beginPath(); c.moveTo(rect.x, rect.y + rect.h + 0.5); c.lineTo(rect.x + rect.w, rect.y + rect.h + 0.5); c.stroke();

  const title = APP.lang === 'zh'
    ? '单次衰变能量分配（总能恒定）'
    : 'Energy Shared per Decay (E_total = const)';
  c.fillStyle = p.label; c.font = `600 ${compact ? 9.5 : 10.5}px ${MONO}`; c.textAlign = 'left';
  c.fillText(title, rect.x + 6, rect.y - 10);

  // Constant total energy ceiling across all decay events
  const ceilY = mapY(rect, eMeV, 0, yMax);
  c.save();
  c.strokeStyle = '#fbbf24';
  c.lineWidth = 1.6;
  c.setLineDash([5, 4]);
  c.beginPath(); c.moveTo(rect.x, ceilY); c.lineTo(rect.x + rect.w, ceilY); c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#fbbf24';
  c.font = `650 ${compact ? 8.2 : 9}px ${MONO}`;
  c.textAlign = 'right';
  const ceilLbl = `E_total = ${eMeV.toFixed(1)} MeV`;
  const lblY = ceilY < rect.y + 18 ? ceilY + 13 : ceilY - 6;
  c.fillText(ceilLbl, rect.x + rect.w - 4, lblY);

  // Build 8 columns (#1..#7 random/sampled decays + Now, or α + #1..#6 + Now)
  const cols = showAlpha
    ? [{ kind: 'alpha', u: 1.0, lbl: 'α' }, ...history.slice(0, 6).map((u, i) => ({ kind: 'beta', u, lbl: `#${i + 1}` })), { kind: 'now', u: split, lbl: APP.lang === 'zh' ? '当前' : 'Now' }]
    : [...history.map((u, i) => ({ kind: 'beta', u, lbl: `#${i + 1}` })), { kind: 'now', u: split, lbl: APP.lang === 'zh' ? '当前' : 'Now' }];

  const nCols = cols.length;
  const padSide = compact ? 10 : 14;
  const slotW = (rect.w - padSide * 2) / nCols;
  const barW = Math.max(12, Math.min(34, slotW * 0.62));
  const baseY = rect.y + rect.h;

  cols.forEach((colItem, idx) => {
    const cx = rect.x + padSide + (idx + 0.5) * slotW;
    const xL = cx - barW * 0.5;
    const isNow = colItem.kind === 'now';

    if (colItem.kind === 'alpha') {
      const hTot = baseY - ceilY;
      c.fillStyle = 'rgba(251,191,36,.72)';
      c.fillRect(xL, ceilY, barW, hTot);
      c.strokeStyle = '#fbbf24'; c.lineWidth = 1.4;
      c.strokeRect(xL, ceilY, barW, hTot);
    } else {
      const eB = colItem.u * eMeV;
      const splitY = mapY(rect, eB, 0, yMax);
      const hBeta = Math.max(1, baseY - splitY);
      const hNu = Math.max(1, splitY - ceilY);

      // Top shared neutrino/antineutrino block (E_nu)
      c.fillStyle = isNow ? 'rgba(192,132,252,.78)' : 'rgba(192,132,252,.42)';
      c.fillRect(xL, ceilY, barW, hNu);
      // Bottom beta KE block (E_beta)
      const bFillNow = isPos ? 'rgba(251,113,133,.90)' : 'rgba(56,189,248,.90)';
      const bFillPast = isPos ? 'rgba(251,113,133,.54)' : 'rgba(56,189,248,.52)';
      c.fillStyle = isNow ? bFillNow : bFillPast;
      c.fillRect(xL, splitY, barW, hBeta);

      // Crisp split divider line
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.fillRect(xL, splitY - 0.6, barW, 1.2);

      // Highlight outline for active Now bar
      c.strokeStyle = isNow ? '#f8fafc' : 'rgba(255,255,255,.16)';
      c.lineWidth = isNow ? 1.5 : 1;
      c.strokeRect(xL, ceilY, barW, baseY - ceilY);

      // Mini speed chevron cue inside or below bar
      const tier = speedTierInfo(colItem.u);
      c.fillStyle = isNow ? '#ffffff' : betaCol;
      c.font = `700 ${compact ? 7.5 : 8.5}px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(tier.chev, cx, baseY + 23);
    }

    // Event index / Now label
    c.fillStyle = isNow ? '#f8fafc' : p.tickTxt;
    c.font = `${isNow ? 700 : 550} ${compact ? 8 : 9}px ${MONO}`;
    c.textAlign = 'center';
    c.fillText(colItem.lbl, cx, baseY + 12);
  });

  // Compact top-left color key inside stacked chart
  const nuLbl = isPos ? 'E_ν' : 'E_ν̄';
  c.font = `600 ${compact ? 8 : 8.8}px ${MONO}`;
  c.textAlign = 'left';
  c.fillStyle = betaCol;
  c.fillText(`■ ${betaSym} KE`, rect.x + 8, rect.y + 12);
  c.fillStyle = nuCol;
  c.fillText(`■ ${nuSym} (${nuLbl})`, rect.x + (compact ? 64 : 76), rect.y + 12);
  c.restore();
}

let geomP1 = { scatCy: 215, scatH: 320, specRect: null, specDragMode: 'spectrum' };

export function dp1(dt = 0) {
  const modState = M.p1 || (M.p1 = { run: true, t: 0, phase: 0 });
  if (modState.phase === undefined) modState.phase = 0;
  if (!modState.history) modState.history = [...BETA_HISTORY];
  if (!modState.flight) modState.flight = { u: 0.64, prog: 0.42 };

  const bFm = Math.max(0, Math.min(80, V('p1B')));
  const eMeV = Math.max(2.0, Math.min(9.0, V('p1E')));
  const Z = Math.round(V('p1Z'));
  const A = Math.round(V('p1A'));
  const split = Math.max(0.05, Math.min(0.95, V('p1Split')));

  if (dt > 0 && modState.run) {
    modState.phase += dt * 0.65;
    if (S.viewP1 === 'spectrum') {
      const spdFactor = 0.42 + 0.72 * Math.sqrt(modState.flight.u);
      modState.flight.prog += dt * spdFactor;
      if (modState.flight.prog >= 1) {
        modState.history.push(modState.flight.u);
        if (modState.history.length > 7) modState.history.shift();
        modState.flight = { u: sampleBetaFraction(), prog: 0 };
      }
    }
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

  /* --- VIEW 3: CONSTANT-TOTAL β + (ANTI)NEUTRINO ENERGY SHARING & SPEED --- */
  if (S.viewP1 === 'spectrum') {
    const isPos = S.p1Mode === 'c';
    const showAlpha = S.p1Mode === 'a';
    const betaCol = isPos ? '#fb7185' : '#38bdf8';
    const betaRgb = isPos ? '251,113,133' : '56,189,248';
    const nuCol = '#c084fc';
    const betaSym = isPos ? 'β⁺' : 'β⁻';
    const nuSym = isPos ? 'νₑ' : 'ν̄ₑ';

    const sideL = compact ? 12 : 26;
    const sideR = compact ? 12 : 26;
    const laneY = compact ? (topPad + 20) : (topPad + 2);
    const laneH = compact ? 30 : 40;
    drawEmitterLane(c, sideL, laneY, w - sideL - sideR, laneH, eMeV, modState.flight, isPos, showAlpha, compact, p);

    const plotTop = laneY + laneH + (compact ? 20 : 28);
    const plotBot = h - (compact ? 24 : 34);
    const plotH = Math.max(92, plotBot - plotTop);

    if (w >= 540) {
      const gap = 54;
      const leftX = 56;
      const availW = Math.max(260, w - leftX - 24 - gap);
      const leftW = Math.round(availW * 0.52);
      const rightW = availW - leftW;
      const leftRect = { x: leftX, y: plotTop, w: leftW, h: plotH };
      const rightRect = { x: leftX + leftW + gap, y: plotTop, w: rightW, h: plotH };
      geomP1.specRect = leftRect;
      geomP1.specDragMode = 'spectrum';

      drawSpectrumPlot(c, leftRect, eMeV, split, showAlpha, betaCol, betaRgb, nuCol, betaSym, nuSym, false, p);
      drawStackedBarsPanel(c, rightRect, eMeV, split, modState.history, showAlpha, isPos, betaCol, nuCol, betaSym, nuSym, false, p);
    } else if (showAlpha) {
      const mRect = { x: 42, y: plotTop, w: Math.max(120, w - 58), h: plotH };
      geomP1.specRect = mRect;
      geomP1.specDragMode = 'spectrum';
      drawSpectrumPlot(c, mRect, eMeV, split, true, betaCol, betaRgb, nuCol, betaSym, nuSym, true, p);
    } else {
      const mRect = { x: 42, y: plotTop, w: Math.max(120, w - 58), h: plotH };
      geomP1.specRect = mRect;
      geomP1.specDragMode = 'bars';
      drawStackedBarsPanel(c, mRect, eMeV, split, modState.history.slice(-6), false, isPos, betaCol, nuCol, betaSym, nuSym, true, p);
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
      const eMax = Math.max(2.0, V('p1E'));
      const rawFrac = geomP1.specDragMode === 'spectrum'
        ? (x - sr.x) / Math.max(20, (eMax / 10.0) * sr.w)
        : (x - sr.x) / Math.max(40, sr.w);
      const nextSplit = Math.max(0.05, Math.min(0.95, Math.round(rawFrac * 20) / 20));
      if (nextSplit !== S.p1Split) {
        S.p1Split = nextSplit;
        const el = document.getElementById('sp1split');
        if (el) { el.value = nextSplit.toFixed(2); paintSlider(el); }
        SFX.tick(820 + nextSplit * 220);
        hooks.upd?.('p1');
        setDynPill('p1', `E_β = ${(nextSplit * eMax).toFixed(2)} MeV`, true);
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
