/* ==========================================================================
   CIE 9702 Lab 6.1 (k6): Deformation of Solids & Young Modulus
   Views:
     1. hooke  — Hooke's Law F = kx, Single/Parallel/Series & Strain Energy ½Fx
     2. young  — Long-Wire Young Modulus Bench E = σ / ε & Magnified Vernier
     3. curves — Ductile / Brittle / Polymer Stress–Strain & Unloading Hysteresis
   ========================================================================== */

import { MONO, $ } from '../../core/dom.js';
import { M, S, V } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { pal } from '../../render/palette.js';
import { drawGrid, fillGlowDot } from '../../render/instruments.js';
import { drawCurve, drawPlotAxes, drawSlopeTriangle, mapX, mapY } from '../../render/graph-kit.js';
import { drawSpringCoil, drawTagPill, drawVectorArrow } from '../../render/mechanics-kit.js';
import { ensureCanvas } from '../../ui/stage-shell.js';

export const YOUNG_MATERIALS = {
  a: { id: 'steel', E_GPa: 200, col: '#fb7185', yieldMPa: 340, en: 'Steel (200 GPa)', zh: '钢丝 (200 GPa)' },
  b: { id: 'copper', E_GPa: 120, col: '#fbbf24', yieldMPa: 240, en: 'Copper (120 GPa)', zh: '铜丝 (120 GPa)' },
  c: { id: 'alum', E_GPa: 70, col: '#38bdf8', yieldMPa: 180, en: 'Aluminium (70 GPa)', zh: '铝丝 (70 GPa)' }
};

export const geomK6 = {
  view: 'hooke',
  rigRect: null,
  rigTopY: 0,
  rigBotY: 0,
  curvePlot: null,
  youngPlot: null
};

export function calcHooke(F, kSingle, mode) {
  const kEff = mode === 'b' ? kSingle * 2 : mode === 'c' ? kSingle * 0.5 : kSingle;
  const xM = F / Math.max(1, kEff);
  const xCm = xM * 100;
  const ep = 0.5 * F * xM;
  return { kEff, xM, xCm, ep };
}

export function calcYoung(loadN, lengthM, diamMm, mode) {
  const mat = YOUNG_MATERIALS[mode] || YOUNG_MATERIALS.a;
  const rM = (diamMm * 1e-3) * 0.5;
  const areaM2 = Math.PI * rM * rM;
  const areaMm2 = areaM2 * 1e6;
  const stressPa = loadN / Math.max(1e-12, areaM2);
  const stressMPa = stressPa / 1e6;
  const ePa = mat.E_GPa * 1e9;
  const strain = stressPa / ePa;
  const strainPct = strain * 100;
  const extM = strain * lengthM;
  const extMm = extM * 1000;
  const energyDensity = 0.5 * stressPa * strain;
  return { mat, areaMm2, stressMPa, strain, strainPct, extMm, energyDensity };
}

export function sampleMaterialCurve(mode, u01) {
  const u = Math.max(0, Math.min(1, u01));
  if (mode === 'b') {
    const maxEps = 0.30;
    const epsPct = u * 0.28;
    const stressMPa = (epsPct / 0.28) * 220;
    return { epsPct, stressMPa, maxEps, maxSig: 300, elasticU: 1.0, fractured: u >= 0.985 };
  }
  if (mode === 'c') {
    const maxEps = 400;
    const epsPct = u * 360;
    const sLoad = 24 * (0.48 * Math.pow(u, 0.55) + 0.52 * Math.pow(u, 2.7));
    const sUnload = sLoad * (0.64 + 0.36 * u * u);
    return { epsPct, stressMPa: sLoad, unloadMPa: sUnload, maxEps, maxSig: 30, elasticU: 1.0, fractured: false };
  }
  const maxEps = 25;
  const epsPct = u * 22;
  let stressMPa = 0;
  if (u <= 0.22) {
    stressMPa = (u / 0.22) * 220;
  } else if (u <= 0.32) {
    const t = (u - 0.22) / 0.10;
    stressMPa = 220 + 20 * Math.sin(t * Math.PI * 0.5);
  } else if (u <= 0.78) {
    const t = (u - 0.32) / 0.46;
    stressMPa = 240 + 92 * Math.sin(t * Math.PI * 0.5);
  } else {
    const t = (u - 0.78) / 0.22;
    stressMPa = 332 - 34 * t * t;
  }
  return { epsPct, stressMPa, maxEps, maxSig: 400, elasticU: 0.22, fractured: u >= 0.99 };
}

export function calcCurveState(mode, epsPctSlider) {
  const u = Math.max(0.02, Math.min(1.0, epsPctSlider / 100));
  const cur = sampleMaterialCurve(mode, u);
  let permSetPct = 0;
  let regime = 'elastic';
  if (mode === 'a') {
    if (u > cur.elasticU) {
      const slopeInit = 220 / (0.22 * 22);
      permSetPct = Math.max(0, cur.epsPct - cur.stressMPa / slopeInit);
      regime = u > 0.78 ? 'necking' : 'plastic';
    }
  } else if (mode === 'b') {
    regime = cur.fractured ? 'fracture' : 'elastic';
  } else {
    regime = 'hysteresis';
  }
  return { u, ...cur, permSetPct, regime };
}

function strokePolyline(c, pts, col, lw = 2.4, dash = null) {
  if (pts.length < 2) return;
  c.save();
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (dash) c.setLineDash(dash);
  c.beginPath();
  pts.forEach(([x, y], i) => {
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  });
  c.stroke();
  c.restore();
}

export function dk6(dt = 0) {
  const v = ensureCanvas('k6');
  if (!v) return;
  const { ctx: c, w, h } = v;
  const p = pal('k6');
  const compact = w < 520 || h < 260;
  const modState = M.k6 || (M.k6 = { run: true, t: 0, phase: 0 });
  const view = S.viewK6 || 'hooke';
  geomK6.view = view;

  c.clearRect(0, 0, w, h);
  drawGrid(c, w, h, p, compact ? 24 : 32);

  if (modState.run && dt > 0) {
    modState.phase = (modState.phase + dt * 1.6) % (Math.PI * 200);
  }

  const topPad = compact ? 52 : 66;
  const botPad = h - (compact ? 18 : 26);
  const availH = botPad - topPad;

  const k6F = V('k6F');
  const k6K = V('k6K');
  const k6Load = V('k6Load');
  const k6L = V('k6L');
  const k6D = V('k6D');
  const k6Eps = V('k6Eps');

  /* ==========================================================================
     VIEW 3: DUCTILE / BRITTLE / POLYMER STRESS–STRAIN LIBRARY
     ========================================================================== */
  if (view === 'curves') {
    const mode = S.k6Mode || 'a';
    const cs = calcCurveState(mode, k6Eps);
    const hasRight = w >= 660;
    const stageX = compact ? 14 : 36;
    const splitX = hasRight ? Math.round(w * 0.63) : w - 14;
    const plotW = Math.max(180, splitX - stageX - (hasRight ? 20 : 12));
    const plotRect = {
      x: stageX + (compact ? 38 : 48),
      y: topPad + 24,
      w: plotW - (compact ? 46 : 58),
      h: Math.max(116, availH - 52)
    };
    geomK6.curvePlot = plotRect;

    const xMaj = mode === 'a' ? 5 : mode === 'b' ? 0.1 : 100;
    const yMaj = mode === 'a' ? 200 : mode === 'b' ? 150 : 15;
    const colMain = mode === 'a' ? '#fb7185' : mode === 'b' ? '#38bdf8' : '#fbbf24';
    const modeLabel = mode === 'a' ? T('k6CvDuctile') : mode === 'b' ? T('k6CvBrittle') : T('k6CvPolymer');

    drawPlotAxes(
      c,
      plotRect,
      { min: 0, max: cs.maxEps, major: xMaj, minor: 2, unit: '%' },
      { min: 0, max: cs.maxSig, major: yMaj, minor: 2 },
      p,
      { title: `${T('k6CvCurveTitle')} · ${modeLabel} (σ MPa)` }
    );

    const pxX = ep => mapX(plotRect, ep, 0, cs.maxEps);
    const pxY = sg => mapY(plotRect, sg, 0, cs.maxSig);

    // Ghost curve if pinned
    if (S.ghost.k6 && S.ghost.k6.k6Mode) {
      const gm = S.ghost.k6.k6Mode;
      const gPts = [];
      for (let i = 0; i <= 70; i++) {
        const s0 = sampleMaterialCurve(gm, i / 70);
        const gx = gm === mode ? s0.epsPct : (s0.epsPct / s0.maxEps) * cs.maxEps;
        const gy = gm === mode ? s0.stressMPa : (s0.stressMPa / s0.maxSig) * cs.maxSig;
        gPts.push([pxX(gx), pxY(gy)]);
      }
      strokePolyline(c, gPts, 'rgba(242,230,208,.42)', 1.7, [5, 4]);
    }

    // Background faint full material curve
    const fullPts = [];
    for (let i = 0; i <= 90; i++) {
      const s0 = sampleMaterialCurve(mode, i / 90);
      fullPts.push([pxX(s0.epsPct), pxY(s0.stressMPa)]);
    }
    strokePolyline(c, fullPts, 'rgba(148,163,184,.28)', 1.6, [3, 3]);

    // Active loaded curve up to cs.u
    const loadPts = [];
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const s0 = sampleMaterialCurve(mode, (i / steps) * cs.u);
      loadPts.push([pxX(s0.epsPct), pxY(s0.stressMPa)]);
    }

    // Mode C Polymer: Shaded hysteresis loop seamlessly closed at turnaround point
    if (mode === 'c' && cs.u > 0.08) {
      const unPts = [];
      for (let i = steps; i >= 0; i--) {
        const ratio = i / steps;
        const s0 = sampleMaterialCurve('c', ratio * cs.u);
        const unSig = s0.stressMPa * (0.62 + 0.38 * ratio * ratio);
        unPts.push([pxX(s0.epsPct), pxY(unSig)]);
      }
      c.save();
      c.fillStyle = 'rgba(251,191,36,.16)';
      c.beginPath();
      loadPts.forEach(([ex, sy], idx) => {
        if (idx === 0) c.moveTo(ex, sy); else c.lineTo(ex, sy);
      });
      unPts.forEach(([ex, sy]) => c.lineTo(ex, sy));
      c.closePath();
      c.fill();
      c.restore();
      strokePolyline(c, unPts, '#38bdf8', 2.0, [5, 3]);

      const midRatio = 0.56;
      const midPt = sampleMaterialCurve('c', cs.u * midRatio);
      const midUn = midPt.stressMPa * (0.62 + 0.38 * midRatio * midRatio);
      if (!compact) {
        drawTagPill(c, pxX(midPt.epsPct), pxY((midPt.stressMPa + midUn) * 0.5), T('k6CvHyst'), '#fbbf24', {
          anchor: 'center', fontSize: 8.5, h: 15, bounds: plotRect
        });
      }
    }

    strokePolyline(c, loadPts, colMain, 2.7);

    // Mode A Ductile: Key landmarks + Parallel Elastic Unloading
    if (mode === 'a') {
      const pPt = sampleMaterialCurve('a', 0.22);
      const utsPt = sampleMaterialCurve('a', 0.78);
      fillGlowDot(c, pxX(pPt.epsPct), pxY(pPt.stressMPa), 3.4, p.green, 0.24, p.green, 1.4);
      drawTagPill(c, pxX(pPt.epsPct) - 6, pxY(pPt.stressMPa) - 12, 'P', p.green, { anchor: 'right', fontSize: 8.5, h: 14, bounds: plotRect });
      fillGlowDot(c, pxX(utsPt.epsPct), pxY(utsPt.stressMPa), 3.4, '#fbbf24', 0.24, '#fbbf24', 1.4);
      drawTagPill(c, pxX(utsPt.epsPct), pxY(utsPt.stressMPa) - 14, 'UTS', '#fbbf24', { anchor: 'center', fontSize: 8.5, h: 14, bounds: plotRect });

      if (cs.permSetPct > 0.1) {
        const ux0 = pxX(cs.epsPct);
        const uy0 = pxY(cs.stressMPa);
        const ux1 = pxX(cs.permSetPct);
        const uy1 = pxY(0);
        c.save();
        c.strokeStyle = '#38bdf8';
        c.lineWidth = 2.0;
        c.setLineDash([5, 3]);
        c.beginPath();
        c.moveTo(ux0, uy0);
        c.lineTo(ux1, uy1);
        c.stroke();
        c.setLineDash([]);
        c.strokeStyle = '#fbbf24';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(pxX(0), uy1 - 1);
        c.lineTo(ux1, uy1 - 1);
        c.stroke();
        c.restore();
        fillGlowDot(c, ux1, uy1, 3.8, '#fbbf24', 0.25, '#fbbf24', 1.5);
        drawTagPill(c, (pxX(0) + ux1) * 0.5, uy1 - 14, `${T('k6CvPermSet')} ${cs.permSetPct.toFixed(1)}%`, '#fbbf24', {
          anchor: 'center', fontSize: 8.5, h: 14, bounds: plotRect
        });
      }
    } else if (mode === 'b') {
      const fPt = sampleMaterialCurve('b', 1.0);
      const fx = pxX(fPt.epsPct);
      const fy = pxY(fPt.stressMPa);
      c.save();
      c.strokeStyle = '#fb7185';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(fx - 5, fy - 5); c.lineTo(fx + 5, fy + 5);
      c.moveTo(fx + 5, fy - 5); c.lineTo(fx - 5, fy + 5);
      c.stroke();
      c.restore();
      drawTagPill(c, fx - 6, fy - 14, T('k6CvFracture'), '#fb7185', { anchor: 'right', fontSize: 8.5, h: 14, bounds: plotRect });
    }

    const curX = pxX(cs.epsPct);
    const curY = pxY(cs.stressMPa);
    fillGlowDot(c, curX, curY, 5, colMain, 0.34, '#f8fafc', 2.0);

    // Right Specimen Chamber
    if (hasRight) {
      const cardRect = {
        x: splitX + 6,
        y: topPad + 8,
        w: Math.max(180, w - splitX - 36),
        h: Math.max(180, availH - 16)
      };
      c.save();
      c.fillStyle = 'rgba(15,23,42,.54)';
      c.strokeStyle = 'rgba(148,163,184,.18)';
      c.lineWidth = 1;
      c.beginPath();
      c.roundRect(cardRect.x, cardRect.y, cardRect.w, cardRect.h, 13);
      c.fill();
      c.stroke();

      const lx = cardRect.x + 14;
      const rw = cardRect.w - 28;
      drawTagPill(c, lx, cardRect.y + 18, T('k6CvSpecimen'), colMain, { anchor: 'left', fontSize: 8.5, h: 15 });

      const specY = cardRect.y + 84;
      const baseLen = rw * 0.56;
      const stretchPx = baseLen * (mode === 'b' ? cs.u * 0.08 : mode === 'c' ? cs.u * 0.55 : cs.u * 0.42);
      const curLen = Math.min(rw - 34, baseLen + stretchPx);
      const sx0 = cardRect.x + cardRect.w * 0.5 - curLen * 0.5;
      const sx1 = sx0 + curLen;
      const barH = 18;
      const neck = mode === 'a' && cs.u > 0.78 ? ((cs.u - 0.78) / 0.22) * 5.5 : 0;

      c.fillStyle = '#334155';
      c.strokeStyle = 'rgba(148,163,184,.55)';
      c.lineWidth = 1.4;
      c.fillRect(sx0 - 12, specY - 15, 12, 30);
      c.strokeRect(sx0 - 12, specY - 15, 12, 30);
      c.fillRect(sx1, specY - 15, 12, 30);
      c.strokeRect(sx1, specY - 15, 12, 30);

      if (mode === 'b' && cs.fractured) {
        const midX = (sx0 + sx1) * 0.5;
        c.fillStyle = 'rgba(56,189,248,.34)';
        c.strokeStyle = '#38bdf8';
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(sx0, specY - barH * 0.45);
        c.lineTo(midX - 6, specY - barH * 0.45);
        c.lineTo(midX - 2, specY);
        c.lineTo(midX - 7, specY + barH * 0.45);
        c.lineTo(sx0, specY + barH * 0.45);
        c.closePath();
        c.fill(); c.stroke();

        c.beginPath();
        c.moveTo(sx1, specY - barH * 0.45);
        c.lineTo(midX + 6, specY - barH * 0.45);
        c.lineTo(midX + 9, specY);
        c.lineTo(midX + 5, specY + barH * 0.45);
        c.lineTo(sx1, specY + barH * 0.45);
        c.closePath();
        c.fill(); c.stroke();
      } else {
        const midX = (sx0 + sx1) * 0.5;
        c.fillStyle = mode === 'a' ? 'rgba(251,113,133,.28)' : mode === 'b' ? 'rgba(56,189,248,.26)' : 'rgba(251,191,36,.26)';
        c.strokeStyle = colMain;
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(sx0, specY - barH * 0.45);
        c.quadraticCurveTo(midX, specY - barH * 0.45 + neck, sx1, specY - barH * 0.45);
        c.lineTo(sx1, specY + barH * 0.45);
        c.quadraticCurveTo(midX, specY + barH * 0.45 - neck, sx0, specY + barH * 0.45);
        c.closePath();
        c.fill();
        c.stroke();

        if (mode === 'c') {
          c.strokeStyle = 'rgba(251,191,36,.68)';
          c.lineWidth = 1.2;
          c.beginPath();
          const waves = 10;
          const amp = (1 - cs.u * 0.72) * 5.2;
          for (let i = 0; i <= 40; i++) {
            const px = sx0 + 4 + (i / 40) * (curLen - 8);
            const py = specY + Math.sin((i / 40) * waves * Math.PI) * amp;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
          }
          c.stroke();
        }
      }

      const infoRows = [
        { k: T('k6CvRegime'), v: cs.regime === 'elastic' ? T('k6CvElast') : cs.regime === 'plastic' ? T('k6CvPlast') : cs.regime === 'necking' ? T('k6CvNeck') : cs.regime === 'fracture' ? T('k6CvFrac') : T('k6CvHystMode'), col: colMain },
        { k: T('k6CvPermLbl'), v: mode === 'a' ? `${cs.permSetPct.toFixed(1)} %` : '0.0 %', col: cs.permSetPct > 0.1 ? '#fbbf24' : p.green },
        { k: T('k6CvStressLbl'), v: `${cs.stressMPa.toFixed(1)} MPa`, col: '#f8fafc' }
      ];
      let iy = cardRect.y + 142;
      infoRows.forEach(r => {
        c.fillStyle = 'rgba(148,163,184,.90)';
        c.font = `600 9.5px ${MONO}`;
        c.textAlign = 'left';
        c.fillText(r.k, lx, iy);
        c.fillStyle = r.col;
        c.font = `700 11px ${MONO}`;
        c.fillText(r.v, lx, iy + 16);
        iy += 42;
      });

      const note = mode === 'a' ? T('k6CvNoteDuct') : mode === 'b' ? T('k6CvNoteBrit') : T('k6CvNotePoly');
      c.fillStyle = 'rgba(255,255,255,.04)';
      c.strokeStyle = 'rgba(148,163,184,.24)';
      c.beginPath();
      c.roundRect(lx, cardRect.y + cardRect.h - 46, rw, 34, 8);
      c.fill();
      c.stroke();
      c.fillStyle = colMain;
      c.font = `600 9px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(note, cardRect.x + cardRect.w * 0.5, cardRect.y + cardRect.h - 26);
      c.restore();
    }
    return;
  }

  /* ==========================================================================
     VIEW 2: SEARLE'S LONG-WIRE YOUNG MODULUS BENCH (E = σ / ε)
     ========================================================================== */
  if (view === 'young') {
    const mode = S.k6Mode || 'a';
    const ym = calcYoung(k6Load, k6L, k6D, mode);
    const stageX = compact ? 14 : 36;
    const stageW = Math.max(200, w - stageX * 2);
    const benchH = compact ? Math.max(92, Math.round(availH * 0.42)) : Math.max(148, Math.round(availH * 0.39));
    const benchRect = { x: stageX, y: topPad + 6, w: stageW, h: benchH };

    c.save();
    const bBg = c.createLinearGradient(0, benchRect.y, 0, benchRect.y + benchRect.h);
    bBg.addColorStop(0, 'rgba(15,23,42,.54)');
    bBg.addColorStop(1, 'rgba(9,13,22,.44)');
    c.fillStyle = bBg;
    c.strokeStyle = 'rgba(148,163,184,.18)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(benchRect.x, benchRect.y, benchRect.w, benchRect.h, 13);
    c.fill();
    c.stroke();

    const wireY = benchRect.y + Math.round(benchRect.h * 0.48);
    const clampX = benchRect.x + (compact ? 22 : 42);
    const pulleyX = benchRect.x + benchRect.w - (compact ? 42 : 74);
    const pulleyR = compact ? 10 : 14;

    c.fillStyle = 'rgba(30,41,59,.88)';
    c.fillRect(clampX - 10, wireY + pulleyR, (pulleyX - clampX) + 14, 14);
    c.strokeStyle = 'rgba(148,163,184,.36)';
    c.lineWidth = 1.2;
    c.strokeRect(clampX - 10, wireY + pulleyR, (pulleyX - clampX) + 14, 14);

    c.fillStyle = '#475569';
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 1.6;
    c.beginPath();
    c.roundRect(clampX - 12, wireY - 12, 16, 26, 4);
    c.fill();
    c.stroke();

    const wireLw = Math.max(1.5, Math.min(4.2, k6D * 2.4));
    c.strokeStyle = ym.mat.col;
    c.lineWidth = wireLw;
    c.beginPath();
    c.moveTo(clampX + 4, wireY);
    c.lineTo(pulleyX, wireY);
    c.stroke();

    const dimY = wireY + pulleyR + 24;
    if (!compact && dimY < benchRect.y + benchRect.h - 6) {
      c.strokeStyle = 'rgba(148,163,184,.40)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(clampX + 4, dimY);
      c.lineTo(pulleyX - 6, dimY);
      c.stroke();
      drawTagPill(c, (clampX + pulleyX) * 0.42, dimY, `L = ${k6L.toFixed(1)} m  ·  d = ${k6D.toFixed(2)} mm`, '#cbd5e1', {
        anchor: 'center', fontSize: 8.5, h: 14, bounds: benchRect
      });
    }

    // Magnified Vernier Loupe
    const loupeR = compact ? 24 : 36;
    const loupeX = clampX + (pulleyX - clampX) * 0.68;
    const loupeY = wireY - (compact ? 4 : 6);
    c.save();
    c.beginPath();
    c.arc(loupeX, loupeY, loupeR, 0, Math.PI * 2);
    c.fillStyle = 'rgba(9,13,22,.96)';
    c.fill();
    c.clip();

    c.strokeStyle = ym.mat.col;
    c.lineWidth = wireLw + 1.5;
    c.beginPath();
    c.moveTo(loupeX - loupeR, loupeY);
    c.lineTo(loupeX + loupeR, loupeY);
    c.stroke();

    const zeroX = loupeX - loupeR * 0.62;
    const pxPerMm = (loupeR * 1.24) / 10.0;
    c.strokeStyle = 'rgba(148,163,184,.52)';
    c.lineWidth = 1;
    for (let mm = 0; mm <= 10; mm++) {
      const tx = zeroX + mm * pxPerMm;
      c.beginPath();
      c.moveTo(tx, loupeY + 6);
      c.lineTo(tx, loupeY + (mm % 5 === 0 ? 15 : 11));
      c.stroke();
    }
    c.strokeStyle = 'rgba(148,163,184,.36)';
    c.setLineDash([2, 2]);
    c.beginPath();
    c.moveTo(zeroX, loupeY - 12);
    c.lineTo(zeroX, loupeY + 14);
    c.stroke();
    c.setLineDash([]);

    const ptrX = Math.min(loupeX + loupeR - 4, zeroX + ym.extMm * pxPerMm);
    c.fillStyle = '#fbbf24';
    c.beginPath();
    c.moveTo(ptrX, loupeY + 1);
    c.lineTo(ptrX - 4, loupeY - 12);
    c.lineTo(ptrX + 4, loupeY - 12);
    c.closePath();
    c.fill();
    c.fillStyle = '#fbbf24';
    c.font = `700 ${compact ? 7.5 : 8.5}px ${MONO}`;
    c.textAlign = 'center';
    c.fillText(`x=${ym.extMm.toFixed(2)}mm`, loupeX, loupeY + loupeR - 10);
    c.restore();

    c.strokeStyle = '#fbbf24';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(loupeX, loupeY, loupeR, 0, Math.PI * 2);
    c.stroke();

    // Right bench pulley + vertical cord + load hanger F
    c.fillStyle = '#1e293b';
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(pulleyX, wireY + pulleyR, pulleyR, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    fillGlowDot(c, pulleyX, wireY + pulleyR, 3, '#cbd5e1', 0.2, '#cbd5e1', 1);

    const dropX = pulleyX + pulleyR;
    const massY = Math.min(benchRect.y + benchRect.h - 24, wireY + pulleyR + 24);
    c.strokeStyle = ym.mat.col;
    c.lineWidth = wireLw;
    c.beginPath();
    c.moveTo(dropX, wireY + pulleyR);
    c.lineTo(dropX, massY - 10);
    c.stroke();

    c.fillStyle = '#334155';
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 1.6;
    c.beginPath();
    c.roundRect(dropX - 18, massY - 10, 36, 20, 5);
    c.fill();
    c.stroke();
    c.fillStyle = '#f8fafc';
    c.font = `700 8.5px ${MONO}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(`${Math.round(k6Load)}N`, dropX, massY);

    drawTagPill(c, benchRect.x + 12, benchRect.y + 14, T('k6CvWireBench'), ym.mat.col, { anchor: 'left', fontSize: 8.5, h: 15 });
    drawTagPill(c, benchRect.x + benchRect.w - 12, benchRect.y + 14,
      `E = ${ym.mat.E_GPa} GPa`, ym.mat.col, { anchor: 'right', fontSize: 8.5, h: 15 });
    c.restore();

    // Lower Fixed-Axis Stress–Strain Graph (ε: 0..0.40 %, σ: 0..400 MPa)
    const graphTop = benchRect.y + benchRect.h + (compact ? 12 : 16);
    const graphH = Math.max(92, botPad - graphTop - 4);
    const plotRect = {
      x: stageX + (compact ? 38 : 52),
      y: graphTop + 18,
      w: stageW - (compact ? 48 : 72),
      h: Math.max(62, graphH - 36)
    };
    geomK6.youngPlot = plotRect;

    const xMax = 0.40;
    const yMax = 400;
    drawPlotAxes(
      c,
      plotRect,
      { min: 0, max: xMax, major: 0.1, minor: 2, unit: '%' },
      { min: 0, max: yMax, major: 200, minor: 2 },
      p,
      { title: `${T('k6CvYoungTitle')}  (Gradient E = ${ym.mat.E_GPa} GPa)` }
    );

    const pxX = ep => mapX(plotRect, Math.min(xMax, ep), 0, xMax);
    const pxY = sg => mapY(plotRect, Math.min(yMax, sg), 0, yMax);

    // Ghost material comparison line
    if (S.ghost.k6 && S.ghost.k6.k6Mode) {
      const gMat = YOUNG_MATERIALS[S.ghost.k6.k6Mode] || YOUNG_MATERIALS.a;
      const gEndEps = Math.min(xMax, yMax / (gMat.E_GPa * 10));
      const gEndSig = Math.min(yMax, gMat.E_GPa * 10 * gEndEps);
      strokePolyline(c, [[pxX(0), pxY(0)], [pxX(gEndEps), pxY(gEndSig)]], 'rgba(242,230,208,.45)', 1.7, [5, 4]);
    }

    const maxLineEps = Math.min(xMax, yMax / (ym.mat.E_GPa * 10));
    const maxLineSig = Math.min(yMax, ym.mat.E_GPa * 10 * maxLineEps);
    strokePolyline(c, [[pxX(0), pxY(0)], [pxX(maxLineEps), pxY(maxLineSig)]], 'rgba(148,163,184,.30)', 1.5, [3, 3]);

    const clEps = Math.min(xMax, ym.strainPct);
    const clSig = Math.min(yMax, ym.stressMPa);
    const px = pxX(clEps);
    const py = pxY(clSig);
    c.save();
    c.fillStyle = 'rgba(251,113,133,.16)';
    c.beginPath();
    c.moveTo(pxX(0), pxY(0));
    c.lineTo(px, py);
    c.lineTo(px, pxY(0));
    c.closePath();
    c.fill();
    c.restore();

    strokePolyline(c, [[pxX(0), pxY(0)], [px, py]], ym.mat.col, 2.7);

    if (!compact && maxLineEps >= 0.14) {
      const e1 = maxLineEps * 0.28;
      const e2 = maxLineEps * 0.76;
      drawSlopeTriangle(
        c,
        pxX(e1), pxY(ym.mat.E_GPa * 10 * e1),
        pxX(e2), pxY(ym.mat.E_GPa * 10 * e2),
        '#fbbf24', 'Δε', `E=${ym.mat.E_GPa}GPa`, 'br'
      );
    }

    fillGlowDot(c, px, py, 4.8, ym.mat.col, 0.34, '#f8fafc', 1.8);
    drawTagPill(c, px, Math.max(plotRect.y + 14, py - 16), `(${ym.strainPct.toFixed(2)}%, ${ym.stressMPa.toFixed(0)}MPa)`, ym.mat.col, {
      anchor: 'center', fontSize: 8.5, h: 15, bounds: plotRect
    });
    return;
  }

  /* ==========================================================================
     VIEW 1: HOOKE'S LAW F = kx, SPRING COMBINATIONS & STRAIN ENERGY ½Fx
     ========================================================================== */
  const mode = S.k6Mode || 'a';
  const hk = calcHooke(k6F, k6K, mode);
  const hasRight = w >= 640;
  const stageX = compact ? 14 : 36;
  const splitX = hasRight ? Math.round(w * 0.44) : w - 14;
  const rigRect = {
    x: stageX,
    y: topPad + 8,
    w: Math.max(180, splitX - stageX - (hasRight ? 10 : 0)),
    h: hasRight ? Math.max(180, availH - 16) : Math.max(122, Math.round(availH * 0.56))
  };
  geomK6.rigRect = rigRect;

  c.save();
  const rBg = c.createLinearGradient(0, rigRect.y, 0, rigRect.y + rigRect.h);
  rBg.addColorStop(0, 'rgba(15,23,42,.54)');
  rBg.addColorStop(1, 'rgba(9,13,22,.44)');
  c.fillStyle = rBg;
  c.strokeStyle = 'rgba(148,163,184,.18)';
  c.lineWidth = 1;
  c.beginPath();
  c.roundRect(rigRect.x, rigRect.y, rigRect.w, rigRect.h, 13);
  c.fill();
  c.stroke();

  const beamY = rigRect.y + (compact ? 26 : 36);
  const sprX = rigRect.x + Math.round(rigRect.w * 0.46);
  const unstretchedY = beamY + (compact ? 28 : 54);
  const maxExtPx = rigRect.h - (compact ? 82 : 136);
  const extFrac = Math.min(1.0, hk.xM / 0.25);
  const curBotY = unstretchedY + extFrac * maxExtPx;
  geomK6.rigTopY = unstretchedY;
  geomK6.rigBotY = unstretchedY + maxExtPx;

  c.fillStyle = '#334155';
  c.fillRect(sprX - 48, beamY - 6, 96, 7);
  c.strokeStyle = '#94a3b8';
  c.lineWidth = 1.4;
  c.strokeRect(sprX - 48, beamY - 6, 96, 7);

  const rulX = rigRect.x + rigRect.w - (compact ? 42 : 52);
  c.strokeStyle = 'rgba(148,163,184,.36)';
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(rulX, unstretchedY);
  c.lineTo(rulX, unstretchedY + maxExtPx);
  c.stroke();
  c.fillStyle = 'rgba(148,163,184,.84)';
  c.font = `600 8px ${MONO}`;
  c.textAlign = 'left';
  for (let cm = 0; cm <= 25; cm += 5) {
    const ty = unstretchedY + (cm / 25) * maxExtPx;
    c.beginPath(); c.moveTo(rulX - 4, ty); c.lineTo(rulX + 2, ty); c.stroke();
    c.fillText(`${cm}cm`, rulX + 5, ty + 2.5);
  }

  c.strokeStyle = 'rgba(148,163,184,.30)';
  c.setLineDash([3, 3]);
  c.beginPath();
  c.moveTo(sprX - 38, unstretchedY);
  c.lineTo(rulX, unstretchedY);
  c.stroke();
  c.setLineDash([]);

  if (S.ghost.k6 && S.ghost.k6.k6F !== undefined) {
    const gHk = calcHooke(S.ghost.k6.k6F, S.ghost.k6.k6K, S.ghost.k6.k6Mode || 'a');
    const gY = unstretchedY + Math.min(1, gHk.xM / 0.25) * maxExtPx;
    c.save();
    c.strokeStyle = 'rgba(242,230,208,.48)';
    c.setLineDash([4, 3]);
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(sprX - 30, gY);
    c.lineTo(rulX, gY);
    c.stroke();
    c.restore();
  }

  const sprCol = mode === 'b' ? p.green : mode === 'c' ? '#38bdf8' : '#fb7185';
  if (mode === 'b') {
    drawSpringCoil(c, sprX - 18, beamY + 1, sprX - 18, curBotY, 8, 7, sprCol);
    drawSpringCoil(c, sprX + 18, beamY + 1, sprX + 18, curBotY, 8, 7, sprCol);
    c.strokeStyle = '#cbd5e1';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(sprX - 24, curBotY);
    c.lineTo(sprX + 24, curBotY);
    c.stroke();
  } else if (mode === 'c') {
    const midY = (beamY + 1 + curBotY) * 0.5;
    drawSpringCoil(c, sprX, beamY + 1, sprX, midY - 2, 6, 8, sprCol);
    fillGlowDot(c, sprX, midY, 3, '#fbbf24', 0.25, '#fbbf24', 1.4);
    drawSpringCoil(c, sprX, midY + 2, sprX, curBotY, 6, 8, sprCol);
  } else {
    drawSpringCoil(c, sprX, beamY + 1, sprX, curBotY, 9, 9, sprCol);
  }

  c.strokeStyle = '#fbbf24';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(sprX + 8, curBotY);
  c.lineTo(rulX - 4, curBotY);
  c.stroke();

  const mH = compact ? 20 : 28;
  const mW = compact ? 38 : 48;
  const mG = c.createLinearGradient(sprX, curBotY + 4, sprX, curBotY + 4 + mH);
  mG.addColorStop(0, 'rgba(71,85,105,.96)');
  mG.addColorStop(1, 'rgba(15,23,42,.98)');
  c.fillStyle = mG;
  c.strokeStyle = '#fbbf24';
  c.lineWidth = 1.8;
  c.beginPath();
  c.roundRect(sprX - mW * 0.5, curBotY + 4, mW, mH, 6);
  c.fill();
  c.stroke();
  c.fillStyle = '#f8fafc';
  c.font = `700 ${compact ? 8.5 : 9.5}px ${MONO}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(`${Math.round(k6F)} N`, sprX, curBotY + 4 + mH * 0.5);

  const fArrLen = Math.min(26, Math.max(12, rigRect.y + rigRect.h - (curBotY + 4 + mH) - 10));
  if (fArrLen >= 12) {
    drawVectorArrow(c, sprX, curBotY + 5 + mH, sprX, curBotY + 5 + mH + fArrLen, '#fb7185', '', { lw: 2.2 });
  }

  const rigTitle = mode === 'b' ? T('k6CvParRig') : mode === 'c' ? T('k6CvSerRig') : T('k6CvSinRig');
  drawTagPill(c, rigRect.x + 10, rigRect.y + 14, rigTitle, sprCol, { anchor: 'left', fontSize: 8.5, h: 15 });
  c.restore();

  // Right / Bottom Fixed-Axis F–x Graph (x: 0..25 cm, F: 0..40 N)
  const gRect = hasRight
    ? { x: splitX + 12, y: topPad + 8, w: Math.max(180, w - splitX - 38), h: rigRect.h }
    : { x: stageX, y: rigRect.y + rigRect.h + 10, w: rigRect.w, h: Math.max(82, botPad - (rigRect.y + rigRect.h + 12)) };

  const plotRect = {
    x: gRect.x + (compact ? 36 : 48),
    y: gRect.y + 22,
    w: gRect.w - (compact ? 44 : 62),
    h: Math.max(52, gRect.h - 42)
  };
  const xMaxCm = 25;
  const yMax = 40;
  drawPlotAxes(
    c,
    plotRect,
    { min: 0, max: xMaxCm, major: 5, minor: 2, unit: ' cm' },
    { min: 0, max: yMax, major: 20, minor: 2 },
    p,
    { title: `${T('k6CvFxTitle')}  (Area E_p = ${hk.ep.toFixed(2)} J)` }
  );

  const pxX = xcm => mapX(plotRect, Math.min(xMaxCm, xcm), 0, xMaxCm);
  const pxY = fv => mapY(plotRect, Math.min(yMax, fv), 0, yMax);

  if (S.ghost.k6 && S.ghost.k6.k6K !== undefined) {
    const gHk = calcHooke(S.ghost.k6.k6F, S.ghost.k6.k6K, S.ghost.k6.k6Mode || 'a');
    const gXendCm = Math.min(xMaxCm, (yMax / Math.max(1, gHk.kEff)) * 100);
    const gYend = Math.min(yMax, gHk.kEff * (gXendCm / 100));
    strokePolyline(c, [[pxX(0), pxY(0)], [pxX(gXendCm), pxY(gYend)]], 'rgba(242,230,208,.46)', 1.8, [5, 4]);
  }

  const cx = pxX(hk.xCm);
  const cy = pxY(k6F);
  c.save();
  c.fillStyle = mode === 'b' ? 'rgba(52,211,153,.18)' : mode === 'c' ? 'rgba(56,189,248,.18)' : 'rgba(251,113,133,.18)';
  c.beginPath();
  c.moveTo(pxX(0), pxY(0));
  c.lineTo(cx, cy);
  c.lineTo(cx, pxY(0));
  c.closePath();
  c.fill();
  c.restore();

  const maxXLineCm = Math.min(xMaxCm, (yMax / Math.max(1, hk.kEff)) * 100);
  const maxYLine = Math.min(yMax, hk.kEff * (maxXLineCm / 100));
  strokePolyline(c, [[pxX(0), pxY(0)], [pxX(maxXLineCm), pxY(maxYLine)]], 'rgba(148,163,184,.28)', 1.5, [3, 3]);
  strokePolyline(c, [[pxX(0), pxY(0)], [cx, cy]], sprCol, 2.7);

  if (!compact && maxXLineCm >= 8) {
    const x1Cm = maxXLineCm * 0.28;
    const x2Cm = maxXLineCm * 0.76;
    drawSlopeTriangle(
      c,
      pxX(x1Cm), pxY(hk.kEff * (x1Cm / 100)),
      pxX(x2Cm), pxY(hk.kEff * (x2Cm / 100)),
      '#fbbf24', 'Δx', `k=${Math.round(hk.kEff)}`, 'br'
    );
  }

  fillGlowDot(c, cx, cy, 4.8, sprCol, 0.34, '#f8fafc', 1.8);
  drawTagPill(c, cx, Math.max(plotRect.y + 14, cy - 16), `E_p = ${hk.ep.toFixed(2)} J`, sprCol, {
    anchor: 'center', fontSize: 8.5, h: 15, bounds: plotRect
  });
}

export function bindK6CanvasInteraction(onChange) {
  const cv = $('ck6');
  if (!cv) return;
  let drag = false;
  const pt = e => {
    const r = cv.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const apply = (mx, my) => {
    if (geomK6.view === 'hooke' && geomK6.rigRect && geomK6.rigBotY > geomK6.rigTopY) {
      if (mx <= geomK6.rigRect.x + geomK6.rigRect.w + 20) {
        const f = Math.max(0, Math.min(1, (my - geomK6.rigTopY) / (geomK6.rigBotY - geomK6.rigTopY)));
        const kEff = S.k6Mode === 'b' ? S.k6K * 2 : S.k6Mode === 'c' ? S.k6K * 0.5 : S.k6K;
        const loadN = Math.max(2, Math.min(32, Math.round(f * 0.25 * kEff)));
        S.k6F = loadN;
        if ($('sk6f')) $('sk6f').value = String(loadN);
        onChange();
      }
    } else if (geomK6.view === 'young' && geomK6.youngPlot) {
      const pr = geomK6.youngPlot;
      if (my >= pr.y - 24 && my <= pr.y + pr.h + 24) {
        const f = Math.max(0, Math.min(1, (mx - pr.x) / pr.w));
        const loadN = Math.max(20, Math.min(300, Math.round((20 + f * 280) / 10) * 10));
        S.k6Load = loadN;
        if ($('sk6load')) $('sk6load').value = String(loadN);
        onChange();
      }
    } else if (geomK6.view === 'curves' && geomK6.curvePlot) {
      const pr = geomK6.curvePlot;
      if (mx >= pr.x - 16 && mx <= pr.x + pr.w + 16) {
        const f = Math.max(0.04, Math.min(1, (mx - pr.x) / pr.w));
        const epsVal = Math.max(4, Math.min(100, Math.round(f * 100)));
        S.k6Eps = epsVal;
        if ($('sk6eps')) $('sk6eps').value = String(epsVal);
        onChange();
      }
    }
  };
  cv.addEventListener('pointerdown', e => {
    const [mx, my] = pt(e);
    drag = true;
    cv.setPointerCapture(e.pointerId);
    apply(mx, my);
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const [mx, my] = pt(e);
    apply(mx, my);
  });
  const end = () => { drag = false; };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
}
