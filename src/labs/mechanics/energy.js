/* ==========================================================================
   CIE 9702 Lab 5.1 (k5): Work, Energy & Power
   Views:
     1. work  — Work Done W = F s cos θ, Component Split, Friction & Efficiency
     2. ramp  — Inclined / Curved Track Energy Exchange (ΔE_p ↔ E_k ↔ Thermal)
     3. power — Motive Power P = F v, Constant-Power Hyperbola & Max Speed v_max
   ========================================================================== */

import { MONO, $ } from '../../core/dom.js';
import { M, S, V } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { pal } from '../../render/palette.js';
import { drawGrid, fillGlowDot } from '../../render/instruments.js';
import { drawCurve, drawPlotAxes, mapX, mapY } from '../../render/graph-kit.js';
import { drawTagPill, drawVectorArrow } from '../../render/mechanics-kit.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { setOdoVal } from '../../ui/odometer.js';

export const G_ACCEL = 9.81;

export const geomK5 = {
  view: 'work',
  trackRect: null,
  trackX0: 0,
  trackX1: 0,
  trackY: 0,
  sledX: 0,
  rampRect: null,
  rampX0: 0,
  rampX1: 0,
  fvPlot: null
};

export function calcWork(F, angDeg, s, friction, rough) {
  const rad = (angDeg * Math.PI) / 180;
  const fPar = F * Math.cos(rad);
  const fPerp = F * Math.sin(rad);
  const workIn = fPar * s;
  const fDrag = rough ? Math.min(friction, Math.max(0, fPar)) : 0;
  const heat = fDrag * s;
  const usefulKe = Math.max(0, workIn - heat);
  const eff = workIn > 1e-6 ? (usefulKe / workIn) * 100 : 0;
  return { fPar, fPerp, workIn, fDrag, heat, usefulKe, eff };
}

export function calcRamp(m, h0, prog, friction, rough) {
  const p01 = Math.max(0, Math.min(1, prog));
  const h = h0 * 0.5 * (1 + Math.cos(Math.PI * p01));
  const eTot = m * G_ACCEL * h0;
  const ePot = m * G_ACCEL * h;
  const pathLen = 12.0;
  const rawHeat = rough ? friction * pathLen * p01 : 0;
  const dropE = Math.max(0, eTot - ePot);
  const heat = Math.min(dropE, rawHeat);
  const eKin = Math.max(0, dropE - heat);
  const v = Math.sqrt((2 * eKin) / Math.max(0.1, m));
  const vMax = Math.sqrt(Math.max(0, (2 * Math.max(0, eTot - (rough ? friction * pathLen : 0))) / Math.max(0.1, m)));
  return { h, eTot, ePot, eKin, heat, v, vMax, p01 };
}

export function calcPower(pKw, v, rBase, uphill) {
  const pW = pKw * 1000;
  const safeV = Math.max(2.0, v);
  const fDrive = pW / safeV;
  const hillExtra = uphill ? 900 : 0;
  const rLoad = rBase + hillExtra + 18 * safeV;
  const fNet = fDrive - rLoad;
  const r0 = rBase + hillExtra;
  const vMax = (-r0 + Math.sqrt(r0 * r0 + 72 * pW)) / 36;
  const mCar = 1200;
  const accel = fNet / mCar;
  return { pW, fDrive, rLoad, fNet, vMax, accel, r0 };
}

export function dk5(dt = 0) {
  const v = ensureCanvas('k5');
  if (!v) return;
  const { ctx: c, w, h } = v;
  const p = pal('k5');
  const compact = w < 520 || h < 260;
  const modState = M.k5 || (M.k5 = { run: true, t: 0, phase: 0, rampProg: 0.5, roadScroll: 0 });
  const view = S.viewK5 || 'work';
  geomK5.view = view;

  c.clearRect(0, 0, w, h);
  drawGrid(c, w, h, p, compact ? 24 : 32);

  const topPad = compact ? 52 : 66;
  const botPad = h - (compact ? 18 : 26);
  const F = V('k5F');
  const ang = V('k5Ang');
  const sDist = V('k5S');
  const mMass = V('k5M');
  const h0 = V('k5H');
  const fric = V('k5Fr');
  const pKw = V('k5P');
  const spd = V('k5V');
  const rBase = V('k5R');

  if (modState.run && dt > 0) {
    modState.phase = (modState.phase + dt * 1.4) % (Math.PI * 200);
    if (view === 'ramp') {
      modState.t = (modState.t + dt * 0.42) % 2.0;
      const cyc = modState.t;
      modState.rampProg = cyc <= 1.2 ? Math.min(1, cyc / 1.05) : Math.max(0, 1 - (cyc - 1.2) / 0.8);
    } else if (view === 'power') {
      modState.roadScroll = (modState.roadScroll + dt * spd * 14) % 48;
    }
  }

  /* ==========================================================================
     VIEW 3: MOTIVE POWER P = Fv & CONSTANT-POWER HYPERBOLA
     ========================================================================== */
  if (view === 'power') {
    const uphill = S.k5Mode === 'b';
    const pw = calcPower(pKw, spd, rBase, uphill);
    const stageX = compact ? 14 : 36;
    const stageW = Math.max(200, w - stageX * 2);
    const availH = botPad - topPad;
    const roadH = compact ? Math.max(70, Math.round(availH * 0.35)) : Math.max(134, Math.round(availH * 0.36));
    const roadRect = { x: stageX, y: topPad + 6, w: stageW, h: roadH };

    c.save();
    const rBg = c.createLinearGradient(0, roadRect.y, 0, roadRect.y + roadRect.h);
    rBg.addColorStop(0, 'rgba(15,23,42,.54)');
    rBg.addColorStop(1, 'rgba(9,13,22,.44)');
    c.fillStyle = rBg;
    c.strokeStyle = 'rgba(148,163,184,.18)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(roadRect.x, roadRect.y, roadRect.w, roadRect.h, 13);
    c.fill();
    c.stroke();

    c.beginPath();
    c.roundRect(roadRect.x + 1, roadRect.y + 1, roadRect.w - 2, roadRect.h - 2, 12);
    c.clip();

    const slopeRad = uphill ? -0.095 : 0;
    const cx = roadRect.x + roadRect.w * 0.48;
    const roadBaseY = roadRect.y + roadRect.h * (uphill ? 0.72 : 0.76);

    c.save();
    c.translate(cx, roadBaseY);
    c.rotate(slopeRad);

    c.fillStyle = 'rgba(30,41,59,.92)';
    c.fillRect(-roadRect.w * 0.65, 0, roadRect.w * 1.3, 18);
    c.strokeStyle = 'rgba(148,163,184,.48)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-roadRect.w * 0.65, 0);
    c.lineTo(roadRect.w * 0.65, 0);
    c.stroke();

    c.strokeStyle = 'rgba(251,191,36,.45)';
    c.lineWidth = 2;
    const scrollOff = modState.roadScroll || 0;
    for (let dx = -roadRect.w * 0.65 - scrollOff; dx < roadRect.w * 0.65; dx += 48) {
      c.beginPath();
      c.moveTo(dx, 9);
      c.lineTo(dx + 22, 9);
      c.stroke();
    }

    // Sleek EV test chassis
    const carW = compact ? 74 : 96;
    const carH = compact ? 24 : 30;
    const wheelR = compact ? 7 : 8.5;
    const bodyY = -wheelR - carH;

    const cg = c.createLinearGradient(0, bodyY, 0, -wheelR);
    cg.addColorStop(0, 'rgba(139,92,246,.32)');
    cg.addColorStop(0.5, 'rgba(30,41,59,.96)');
    cg.addColorStop(1, 'rgba(15,23,42,.98)');
    c.fillStyle = cg;
    c.strokeStyle = '#a78bfa';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-carW * 0.5, -wheelR);
    c.lineTo(-carW * 0.5, bodyY + 10);
    c.lineTo(-carW * 0.30, bodyY);
    c.lineTo(carW * 0.22, bodyY);
    c.lineTo(carW * 0.48, bodyY + 11);
    c.lineTo(carW * 0.5, -wheelR);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = 'rgba(56,189,248,.24)';
    c.beginPath();
    c.moveTo(-carW * 0.24, bodyY + 3);
    c.lineTo(carW * 0.18, bodyY + 3);
    c.lineTo(carW * 0.34, bodyY + 11);
    c.lineTo(-carW * 0.28, bodyY + 11);
    c.closePath();
    c.fill();

    const wSpin = (scrollOff / 48) * Math.PI * 2;
    [-carW * 0.30, carW * 0.30].forEach(wx => {
      c.fillStyle = '#0f172a';
      c.strokeStyle = '#cbd5e1';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(wx, -wheelR, wheelR, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.strokeStyle = '#a78bfa';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(wx + Math.cos(wSpin) * (wheelR - 2), -wheelR + Math.sin(wSpin) * (wheelR - 2));
      c.lineTo(wx - Math.cos(wSpin) * (wheelR - 2), -wheelR - Math.sin(wSpin) * (wheelR - 2));
      c.stroke();
    });

    const maxArrow = compact ? 64 : 138;
    const fDriveLen = Math.max(20, Math.min(maxArrow, (pw.fDrive / 5000) * maxArrow));
    const rLoadLen = Math.max(20, Math.min(maxArrow, (pw.rLoad / 5000) * maxArrow));
    const midCarY = -wheelR - carH * 0.45;

    drawVectorArrow(c, carW * 0.5 + 3, midCarY, carW * 0.5 + 3 + fDriveLen, midCarY, '#a78bfa',
      `F=${Math.round(pw.fDrive)}N`, { lw: 2.6, labelPos: 'above', pad: 10, border: 'rgba(167,139,250,.50)' });
    drawVectorArrow(c, -carW * 0.5 - 3, midCarY, -carW * 0.5 - 3 - rLoadLen, midCarY, '#fb7185',
      `R=${Math.round(pw.rLoad)}N`, { lw: 2.6, labelPos: 'above', pad: 10, border: 'rgba(251,113,133,.50)' });

    c.restore();

    drawTagPill(c, roadRect.x + 12, roadRect.y + 14,
      uphill ? T('k5CvUphillRig') : T('k5CvLevelRig'), '#a78bfa', { anchor: 'left', fontSize: 8.5, h: 15 });
    const atTop = Math.abs(pw.fNet) < 85;
    const statusTxt = atTop
      ? `${T('k5CvTopSpeed')} (${pw.vMax.toFixed(1)} m/s)`
      : pw.fNet > 0
        ? `${T('k5CvAccel')} (a = +${pw.accel.toFixed(2)} m/s²)`
        : `${T('k5CvDecel')} (a = ${pw.accel.toFixed(2)} m/s²)`;
    drawTagPill(c, roadRect.x + roadRect.w - 12, roadRect.y + 14, statusTxt,
      atTop ? p.green : pw.fNet > 0 ? '#38bdf8' : '#fb7185',
      { anchor: 'right', fontSize: 8.5, h: 15, bounds: roadRect });
    c.restore();

    // Lower Fixed-Axis F–v Characteristic Graph (v: 0..40 m/s, F: 0..5000 N)
    const graphTop = roadRect.y + roadRect.h + (compact ? 10 : 20);
    const graphH = Math.max(84, botPad - graphTop - (compact ? 10 : 4));
    const plotRect = {
      x: stageX + (compact ? 42 : 56),
      y: graphTop + (compact ? 14 : 18),
      w: stageW - (compact ? 52 : 76),
      h: Math.max(54, graphH - (compact ? 32 : 36))
    };
    geomK5.fvPlot = plotRect;

    const xMax = 40;
    const yMax = 5000;
    drawPlotAxes(
      c,
      plotRect,
      { min: 0, max: xMax, major: 10, minor: 2, unit: ' m/s' },
      { min: 0, max: yMax, major: 2500, minor: 2 },
      p,
      { title: `${T('k5CvFvTitle')}  (P = F × v = ${pKw.toFixed(0)} kW)` }
    );

    // Ghost hyperbola if pinned
    if (S.ghost.k5 && S.ghost.k5.k5P !== undefined) {
      const gPw = S.ghost.k5.k5P * 1000;
      drawCurve(c, plotRect, 0, xMax, 0, yMax, vx => (vx < 2 ? NaN : gPw / vx), {
        col: 'rgba(242,230,208,.44)', lw: 1.7, dash: [5, 4], glow: false, clamp: true
      });
    }

    // Shaded Constant-Power Rectangle Area = F × v = P
    const curX = mapX(plotRect, spd, 0, xMax);
    const curY = mapY(plotRect, Math.min(yMax, pw.fDrive), 0, yMax);
    c.save();
    c.beginPath();
    c.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
    c.clip();
    c.fillStyle = 'rgba(167,139,250,.15)';
    c.fillRect(plotRect.x, curY, curX - plotRect.x, plotRect.y + plotRect.h - curY);
    c.strokeStyle = 'rgba(167,139,250,.50)';
    c.setLineDash([3, 3]);
    c.lineWidth = 1.2;
    c.strokeRect(plotRect.x, curY, curX - plotRect.x, plotRect.y + plotRect.h - curY);
    c.setLineDash([]);
    if (!compact && curX - plotRect.x > 70 && plotRect.y + plotRect.h - curY > 22) {
      c.fillStyle = '#c4b5fd';
      c.font = `650 9.5px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(`Area = F·v = ${pKw.toFixed(0)} kW`, (plotRect.x + curX) * 0.5, (curY + plotRect.y + plotRect.h) * 0.5 + 3);
    }
    c.restore();

    // Curve 1: F_drive = P / v hyperbola (violet)
    drawCurve(c, plotRect, 0, xMax, 0, yMax, vx => (vx < 2.2 ? NaN : pw.pW / vx), {
      col: '#a78bfa', lw: 2.5, clamp: true
    });

    // Curve 2: Resistive load R(v) (coral)
    drawCurve(c, plotRect, 0, xMax, 0, yMax, vx => pw.r0 + 18 * vx, {
      col: '#fb7185', lw: 2.1, glow: false, clamp: true
    });

    // Intersection marker at v_max
    if (pw.vMax <= xMax) {
      const fAtMax = pw.pW / pw.vMax;
      const mx = mapX(plotRect, pw.vMax, 0, xMax);
      const my = mapY(plotRect, fAtMax, 0, yMax);
      c.save();
      c.strokeStyle = 'rgba(52,211,153,.45)';
      c.setLineDash([3, 3]);
      c.beginPath();
      c.moveTo(mx, my);
      c.lineTo(mx, plotRect.y + plotRect.h);
      c.stroke();
      c.restore();
      fillGlowDot(c, mx, my, 4.5, p.green, 0.30, p.green, 1.8);
      drawTagPill(c, mx, Math.max(plotRect.y + 14, my - 16), `v_max=${pw.vMax.toFixed(1)}m/s`, p.green, {
        anchor: 'center', fontSize: 8.5, h: 15, bounds: plotRect
      });
    }

    fillGlowDot(c, curX, curY, 4.8, '#a78bfa', 0.32, '#f8fafc', 1.8);
    return;
  }

  /* ==========================================================================
     VIEW 2: RAMP ENERGY EXCHANGE (ΔE_p ↔ E_k ↔ Thermal)
     ========================================================================== */
  if (view === 'ramp') {
    const rough = S.k5Mode === 'b';
    const prog = modState.rampProg ?? 0.5;
    const rm = calcRamp(mMass, h0, prog, fric, rough);
    if (modState.run && dt > 0 && $('rk5w')) {
      setOdoVal($('rk5w'), rm.ePot.toFixed(0), 'J');
      setOdoVal($('rk5fp'), rm.eKin.toFixed(0), 'J');
      setOdoVal($('rk5ek'), rm.v.toFixed(1), 'm/s');
    }

    const hasRight = w >= 660;
    const splitX = hasRight ? Math.round(w * 0.59) : w - 14;
    const rampRect = {
      x: compact ? 14 : 36,
      y: topPad + 8,
      w: Math.max(200, splitX - (compact ? 28 : 48)),
      h: hasRight ? Math.max(180, botPad - topPad - 16) : Math.max(115, Math.round((botPad - topPad) * 0.55))
    };
    geomK5.rampRect = rampRect;

    c.save();
    const tBg = c.createLinearGradient(0, rampRect.y, 0, rampRect.y + rampRect.h);
    tBg.addColorStop(0, 'rgba(15,23,42,.54)');
    tBg.addColorStop(1, 'rgba(9,13,22,.44)');
    c.fillStyle = tBg;
    c.strokeStyle = 'rgba(148,163,184,.18)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(rampRect.x, rampRect.y, rampRect.w, rampRect.h, 13);
    c.fill();
    c.stroke();

    const rX0 = rampRect.x + (compact ? 36 : 54);
    const rX1 = rampRect.x + rampRect.w - (compact ? 22 : 34);
    const rYBot = rampRect.y + rampRect.h - (compact ? 24 : 34);
    const rYTop = rampRect.y + (compact ? 30 : 42);
    const hMaxScale = 10.0;
    const mapH = hm => rYBot - (hm / hMaxScale) * (rYBot - rYTop);
    const trackPt = pr => {
      const tx = rX0 + pr * (rX1 - rX0);
      const th = h0 * 0.5 * (1 + Math.cos(Math.PI * pr));
      return [tx, mapH(th)];
    };
    geomK5.rampX0 = rX0;
    geomK5.rampX1 = rX1;

    // Height ruler (0..10 m)
    c.strokeStyle = 'rgba(148,163,184,.32)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(rX0 - 12, rYTop);
    c.lineTo(rX0 - 12, rYBot);
    c.stroke();
    c.fillStyle = 'rgba(148,163,184,.82)';
    c.font = `600 8.5px ${MONO}`;
    c.textAlign = 'right';
    [0, 5, 10].forEach(hv => {
      const hy = mapH(hv);
      c.beginPath(); c.moveTo(rX0 - 16, hy); c.lineTo(rX0 - 12, hy); c.stroke();
      c.fillText(`${hv}m`, rX0 - 19, hy + 3);
    });

    // Ghost start height
    if (S.ghost.k5 && S.ghost.k5.k5H !== undefined) {
      const gy = mapH(S.ghost.k5.k5H);
      c.save();
      c.strokeStyle = 'rgba(242,230,208,.44)';
      c.setLineDash([5, 4]);
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(rX0, gy);
      c.lineTo(rX1, gy);
      c.stroke();
      c.restore();
    }

    // Track structural fill & rail
    c.beginPath();
    for (let i = 0; i <= 60; i++) {
      const [px, py] = trackPt(i / 60);
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.lineTo(rX1, rYBot);
    c.lineTo(rX0, rYBot);
    c.closePath();
    const fillG = c.createLinearGradient(0, rYTop, 0, rYBot);
    fillG.addColorStop(0, rough ? 'rgba(251,113,133,.14)' : 'rgba(56,189,248,.12)');
    fillG.addColorStop(1, 'rgba(15,23,42,.22)');
    c.fillStyle = fillG;
    c.fill();

    c.strokeStyle = rough ? '#fb7185' : '#38bdf8';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i <= 60; i++) {
      const [px, py] = trackPt(i / 60);
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();

    c.strokeStyle = 'rgba(148,163,184,.36)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(rX0 - 10, rYBot);
    c.lineTo(rX1 + 10, rYBot);
    c.stroke();

    const [bx, by] = trackPt(prog);
    const [bx2, by2] = trackPt(Math.min(1, prog + 0.02));
    const slopeA = Math.atan2(by2 - by, bx2 - bx);

    c.save();
    c.strokeStyle = 'rgba(56,189,248,.48)';
    c.setLineDash([3, 3]);
    c.beginPath();
    c.moveTo(bx, by);
    c.lineTo(bx, rYBot);
    c.stroke();
    c.restore();
    if (rYBot - by > 24) {
      drawTagPill(c, bx, (by + rYBot) * 0.5, `h=${rm.h.toFixed(1)}m`, '#38bdf8', {
        anchor: 'center', fontSize: 8.5, h: 14, bounds: rampRect
      });
    }

    const ballR = compact ? 9 : 11.5;
    const cxBall = bx + Math.sin(slopeA) * ballR;
    const cyBall = by - Math.cos(slopeA) * ballR;

    const bg = c.createRadialGradient(cxBall - 3, cyBall - 3, 1, cxBall, cyBall, ballR);
    bg.addColorStop(0, '#f8fafc');
    bg.addColorStop(0.35, '#a78bfa');
    bg.addColorStop(1, '#4c1d95');
    c.fillStyle = bg;
    c.strokeStyle = '#ddd6fe';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(cxBall, cyBall, ballR, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    if (rm.v > 0.3) {
      const vLen = Math.min(72, 18 + rm.v * 3.6);
      drawVectorArrow(c, cxBall, cyBall, cxBall + Math.cos(slopeA) * vLen, cyBall + Math.sin(slopeA) * vLen, '#a78bfa',
        `v=${rm.v.toFixed(1)}m/s`, { lw: 2.3, labelPos: 'above', pad: 10, bounds: rampRect, border: 'rgba(167,139,250,.48)' });
    }

    drawTagPill(c, rampRect.x + 12, rampRect.y + 14, T('k5CvRampStage'), '#a78bfa', { anchor: 'left', fontSize: 8.5, h: 15 });
    drawTagPill(c, rampRect.x + rampRect.w - 12, rampRect.y + 14,
      rough ? T('k5CvRampRough') : T('k5CvRampIdeal'),
      rough ? '#fb7185' : p.green, { anchor: 'right', fontSize: 8.5, h: 15 });
    c.restore();

    // Energy Conservation Bars Chamber
    const barRect = hasRight
      ? { x: splitX + 10, y: topPad + 8, w: Math.max(180, w - splitX - 36), h: rampRect.h }
      : { x: rampRect.x, y: rampRect.y + rampRect.h + 10, w: rampRect.w, h: Math.max(76, botPad - (rampRect.y + rampRect.h + 12)) };

    c.save();
    c.fillStyle = 'rgba(15,23,42,.54)';
    c.strokeStyle = 'rgba(148,163,184,.18)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(barRect.x, barRect.y, barRect.w, barRect.h, 13);
    c.fill();
    c.stroke();

    drawTagPill(c, barRect.x + 12, barRect.y + 16, T('k5CvEnergyBars'), '#fbbf24', { anchor: 'left', fontSize: 8.5, h: 15 });

    const eCeil = Math.max(200, Math.ceil(rm.eTot / 100) * 100);
    const bars = [
      { lbl: 'E_p', val: rm.ePot, col: '#38bdf8' },
      { lbl: 'E_k', val: rm.eKin, col: '#a78bfa' },
      { lbl: 'Q', val: rm.heat, col: '#fb7185' },
      { lbl: 'E_tot', val: rm.eTot, col: '#fbbf24' }
    ];

    if (hasRight) {
      const innerX = barRect.x + 22;
      const innerW = barRect.w - 44;
      const bTop = barRect.y + 52;
      const bBot = barRect.y + barRect.h - 46;
      const bH = Math.max(60, bBot - bTop);
      const colW = Math.min(44, (innerW - 30) / 4);
      const gap = (innerW - colW * 4) / 3;

      const totY = bBot - (rm.eTot / eCeil) * bH;
      c.strokeStyle = 'rgba(251,191,36,.42)';
      c.setLineDash([4, 3]);
      c.beginPath();
      c.moveTo(innerX - 6, totY);
      c.lineTo(innerX + innerW + 6, totY);
      c.stroke();
      c.setLineDash([]);

      bars.forEach((b, idx) => {
        const bx0 = innerX + idx * (colW + gap);
        const bh = Math.max(2, (b.val / eCeil) * bH);
        c.fillStyle = 'rgba(255,255,255,.05)';
        c.beginPath(); c.roundRect(bx0, bTop, colW, bH, 6); c.fill();
        c.fillStyle = b.col;
        c.beginPath(); c.roundRect(bx0, bBot - bh, colW, bh, 6); c.fill();
        c.fillStyle = b.col;
        c.font = `700 9.5px ${MONO}`;
        c.textAlign = 'center';
        c.fillText(`${b.val.toFixed(0)}J`, bx0 + colW * 0.5, Math.max(bTop - 6, bBot - bh - 7));
        c.fillStyle = '#e2e8f0';
        c.font = `650 10px ${MONO}`;
        c.fillText(b.lbl, bx0 + colW * 0.5, bBot + 16);
      });

      c.fillStyle = 'rgba(148,163,184,.90)';
      c.font = `600 9px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(
        `E_p + E_k + Q = ${(rm.ePot + rm.eKin + rm.heat).toFixed(0)} J = E₀`,
        barRect.x + barRect.w * 0.5, barRect.y + barRect.h - 12
      );
    } else {
      let by0 = barRect.y + 30;
      const lblW = 40;
      const bwMax = barRect.w - 110;
      bars.slice(0, 3).forEach(b => {
        c.fillStyle = '#e2e8f0';
        c.font = `650 9px ${MONO}`;
        c.textAlign = 'left';
        c.fillText(b.lbl, barRect.x + 12, by0 + 8);
        c.fillStyle = 'rgba(255,255,255,.06)';
        c.beginPath(); c.roundRect(barRect.x + 12 + lblW, by0, bwMax, 10, 4); c.fill();
        c.fillStyle = b.col;
        c.beginPath(); c.roundRect(barRect.x + 12 + lblW, by0, Math.max(3, (b.val / eCeil) * bwMax), 10, 4); c.fill();
        c.fillStyle = b.col;
        c.textAlign = 'right';
        c.fillText(`${b.val.toFixed(0)} J`, barRect.x + barRect.w - 12, by0 + 8);
        by0 += 15;
      });
    }
    c.restore();
    return;
  }

  /* ==========================================================================
     VIEW 1: WORK DONE W = F s cos θ & FRICTION EFFICIENCY
     ========================================================================== */
  const rough = S.k5Mode === 'b';
  const wk = calcWork(F, ang, sDist, fric, rough);

  const stageX = compact ? 14 : 36;
  const stageW = Math.max(200, w - stageX * 2);
  const availH = botPad - topPad;
  const benchH = compact ? Math.max(106, Math.round(availH * 0.54)) : Math.max(180, Math.round(availH * 0.50));
  const benchRect = { x: stageX, y: topPad + 6, w: stageW, h: benchH };
  geomK5.trackRect = benchRect;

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

  const trX0 = benchRect.x + (compact ? 26 : 56);
  const trX1 = benchRect.x + benchRect.w - (compact ? 42 : 96);
  const trY = benchRect.y + Math.round(benchRect.h * 0.74);
  const sMax = 12.0;
  const mapS = sv => trX0 + (sv / sMax) * (trX1 - trX0);
  geomK5.trackX0 = trX0;
  geomK5.trackX1 = trX1;
  geomK5.trackY = trY;

  c.fillStyle = 'rgba(30,41,59,.88)';
  c.fillRect(trX0 - 12, trY, (trX1 - trX0) + 52, 12);
  c.strokeStyle = rough ? 'rgba(251,113,133,.52)' : 'rgba(148,163,184,.48)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(trX0 - 12, trY);
  c.lineTo(trX1 + 40, trY);
  c.stroke();

  if (rough) {
    c.strokeStyle = 'rgba(251,113,133,.32)';
    c.lineWidth = 1;
    c.beginPath();
    for (let hx = trX0 - 8; hx <= trX1 + 34; hx += 10) {
      c.moveTo(hx, trY);
      c.lineTo(hx - 4, trY + 6);
    }
    c.stroke();
  }

  c.fillStyle = 'rgba(148,163,184,.82)';
  c.font = `600 8.5px ${MONO}`;
  c.textAlign = 'center';
  for (let m = 0; m <= 12; m += 2) {
    const mx = mapS(m);
    c.strokeStyle = 'rgba(148,163,184,.42)';
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(mx, trY); c.lineTo(mx, trY + 5); c.stroke();
    c.fillText(`${m}m`, mx, trY + 21);
  }

  const sledX = mapS(sDist);
  geomK5.sledX = sledX;
  c.fillStyle = 'rgba(167,139,250,.14)';
  c.fillRect(trX0, trY - 10, sledX - trX0, 10);
  c.strokeStyle = 'rgba(167,139,250,.55)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(trX0, trY - 5);
  c.lineTo(sledX, trY - 5);
  c.stroke();
  if (sledX - trX0 > 42) {
    drawTagPill(c, (trX0 + sledX) * 0.5, trY - 14, `s = ${sDist.toFixed(1)} m`, '#c4b5fd', {
      anchor: 'center', fontSize: 8.5, h: 14, bounds: benchRect
    });
  }

  const boxW = compact ? 38 : 50;
  const boxH = compact ? 24 : 32;
  c.strokeStyle = 'rgba(148,163,184,.36)';
  c.setLineDash([4, 3]);
  c.lineWidth = 1.4;
  c.beginPath();
  c.roundRect(trX0 - boxW * 0.5, trY - boxH, boxW, boxH, 6);
  c.stroke();
  c.setLineDash([]);

  const sG = c.createLinearGradient(sledX, trY - boxH, sledX, trY);
  sG.addColorStop(0, 'rgba(51,65,85,.95)');
  sG.addColorStop(1, 'rgba(15,23,42,.98)');
  c.fillStyle = sG;
  c.strokeStyle = '#a78bfa';
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(sledX - boxW * 0.5, trY - boxH, boxW, boxH, 7);
  c.fill();
  c.stroke();
  c.fillStyle = '#f8fafc';
  c.font = `700 ${compact ? 9 : 10}px ${MONO}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(`${mMass.toFixed(0)}kg`, sledX, trY - boxH * 0.5);

  const rad = (ang * Math.PI) / 180;
  const fPx = Math.max(36, Math.min(compact ? 64 : 108, (F / 60) * (compact ? 66 : 110)));
  const origX = sledX + boxW * 0.5;
  const origY = trY - boxH * 0.55;
  const tipX = origX + Math.cos(rad) * fPx;
  const tipY = origY - Math.sin(rad) * fPx;

  if (ang > 4 && ang < 88) {
    c.save();
    c.strokeStyle = 'rgba(56,189,248,.40)';
    c.setLineDash([3, 3]);
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(tipX, tipY);
    c.lineTo(tipX, origY);
    c.stroke();
    c.restore();
  }

  if (wk.fPar > 0.5) {
    drawVectorArrow(c, origX, origY, tipX, origY, '#38bdf8', `Fcosθ=${wk.fPar.toFixed(1)}N`, {
      lw: 2.2, dash: [4, 2], labelPos: 'below', pad: 9, bounds: benchRect, border: 'rgba(56,189,248,.42)'
    });
  }
  drawVectorArrow(c, origX, origY, tipX, tipY, '#a78bfa', `F=${F.toFixed(0)}N`, {
    lw: 2.7, labelPos: 'above', pad: 9, bounds: benchRect, border: 'rgba(167,139,250,.50)'
  });

  if (rough && wk.fDrag > 0.2) {
    const frLen = Math.max(22, (wk.fDrag / 60) * (compact ? 64 : 108));
    drawVectorArrow(c, sledX - boxW * 0.5, trY - 6, sledX - boxW * 0.5 - frLen, trY - 6, '#fb7185',
      `f=${wk.fDrag.toFixed(0)}N`, { lw: 2.4, labelPos: 'above', pad: 10, bounds: benchRect, border: 'rgba(251,113,133,.48)' });
  }

  drawTagPill(c, benchRect.x + 12, benchRect.y + 14, T('k5CvWorkBench'), '#a78bfa', { anchor: 'left', fontSize: 8.5, h: 15 });
  drawTagPill(c, benchRect.x + benchRect.w - 12, benchRect.y + 14,
    `W = ${wk.workIn.toFixed(1)} J · η = ${wk.eff.toFixed(0)}%`,
    wk.eff >= 99 ? p.green : '#fbbf24', { anchor: 'right', fontSize: 8.5, h: 15, bounds: benchRect });
  c.restore();

  // Lower Section: Fixed-Axis F_∥–s Graph (Area = Work Done) + Efficiency Breakdown
  const lowTop = benchRect.y + benchRect.h + (compact ? 12 : 16);
  const lowH = Math.max(84, botPad - lowTop - 4);
  const hasSplit = w >= 660;
  const gW = hasSplit ? Math.round(stageW * 0.56) : stageW;

  const fsPlot = {
    x: stageX + (compact ? 36 : 48),
    y: lowTop + 18,
    w: gW - (compact ? 44 : 62),
    h: Math.max(52, lowH - 34)
  };
  drawPlotAxes(
    c,
    fsPlot,
    { min: 0, max: 12, major: 4, minor: 2, unit: ' m' },
    { min: 0, max: 60, major: 30, minor: 2 },
    p,
    { title: `${T('k5CvAreaTitle')} = ${wk.workIn.toFixed(0)} J` }
  );

  // Ghost Work rectangle if pinned
  if (S.ghost.k5 && S.ghost.k5.k5F !== undefined) {
    const gFpar = S.ghost.k5.k5F * Math.cos((S.ghost.k5.k5Ang * Math.PI) / 180);
    const gx1 = mapX(fsPlot, S.ghost.k5.k5S, 0, 12);
    const gy1 = mapY(fsPlot, gFpar, 0, 60);
    c.save();
    c.strokeStyle = 'rgba(242,230,208,.45)';
    c.setLineDash([5, 4]);
    c.lineWidth = 1.6;
    c.strokeRect(fsPlot.x, gy1, gx1 - fsPlot.x, fsPlot.y + fsPlot.h - gy1);
    c.restore();
  }

  const fx1 = mapX(fsPlot, sDist, 0, 12);
  const fyTotal = mapY(fsPlot, wk.fPar, 0, 60);
  const fyDrag = mapY(fsPlot, wk.fDrag, 0, 60);
  if (wk.fPar > 0.2) {
    c.fillStyle = 'rgba(167,139,250,.22)';
    c.fillRect(fsPlot.x, fyTotal, fx1 - fsPlot.x, fyDrag - fyTotal);
    if (rough && wk.fDrag > 0.2) {
      c.fillStyle = 'rgba(251,113,133,.24)';
      c.fillRect(fsPlot.x, fyDrag, fx1 - fsPlot.x, fsPlot.y + fsPlot.h - fyDrag);
    }
    c.strokeStyle = '#a78bfa';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(fsPlot.x, fyTotal);
    c.lineTo(fx1, fyTotal);
    c.lineTo(fx1, fsPlot.y + fsPlot.h);
    c.stroke();
    fillGlowDot(c, fx1, fyTotal, 4, '#a78bfa', 0.28, '#f8fafc', 1.6);
  }

  if (hasSplit) {
    const cardRect = { x: stageX + gW + 14, y: lowTop, w: stageW - gW - 14, h: lowH };
    c.save();
    c.fillStyle = 'rgba(15,23,42,.52)';
    c.strokeStyle = 'rgba(148,163,184,.18)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(cardRect.x, cardRect.y, cardRect.w, cardRect.h, 12);
    c.fill();
    c.stroke();

    const lx = cardRect.x + 14;
    const rw = cardRect.w - 28;
    drawTagPill(c, lx, cardRect.y + 16, T('k5CvBudget'), '#fbbf24', { anchor: 'left', fontSize: 8.5, h: 15 });

    const rows = [
      { k: T('k5CvInWork'), v: `${wk.workIn.toFixed(1)} J`, frac: Math.min(1, wk.workIn / 720), col: '#38bdf8' },
      { k: T('k5CvUsefulKe'), v: `${wk.usefulKe.toFixed(1)} J`, frac: Math.min(1, wk.usefulKe / 720), col: '#a78bfa' },
      { k: T('k5CvThermal'), v: `${wk.heat.toFixed(1)} J`, frac: Math.min(1, wk.heat / 720), col: '#fb7185' }
    ];
    let ry = cardRect.y + 38;
    const rowStep = Math.max(30, Math.floor((cardRect.h - 52) / 3));
    rows.forEach(r => {
      c.fillStyle = 'rgba(148,163,184,.90)';
      c.font = `600 9px ${MONO}`;
      c.textAlign = 'left';
      c.fillText(r.k, lx, ry);
      c.fillStyle = r.col;
      c.font = `700 10px ${MONO}`;
      c.textAlign = 'right';
      c.fillText(r.v, lx + rw, ry);
      c.fillStyle = 'rgba(255,255,255,.07)';
      c.beginPath(); c.roundRect(lx, ry + 6, rw, 7, 3); c.fill();
      c.fillStyle = r.col;
      c.beginPath(); c.roundRect(lx, ry + 6, Math.max(3, rw * r.frac), 7, 3); c.fill();
      ry += rowStep;
    });
    c.restore();
  }
}

export function bindK5CanvasInteraction(onChange) {
  const cv = $('ck5');
  if (!cv) return;
  let drag = false;
  const pt = e => {
    const r = cv.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const apply = (mx, my) => {
    if (geomK5.view === 'work' && geomK5.trackRect && geomK5.trackX1 > geomK5.trackX0) {
      const f = Math.max(0, Math.min(1, (mx - geomK5.trackX0) / (geomK5.trackX1 - geomK5.trackX0)));
      const sVal = Math.max(0.5, Math.min(12.0, Math.round(f * 24) / 2));
      S.k5S = sVal;
      if ($('sk5s')) $('sk5s').value = String(sVal);
      onChange();
    } else if (geomK5.view === 'ramp' && geomK5.rampRect && geomK5.rampX1 > geomK5.rampX0) {
      const pr = Math.max(0, Math.min(1, (mx - geomK5.rampX0) / (geomK5.rampX1 - geomK5.rampX0)));
      M.k5.run = false;
      M.k5.rampProg = pr;
      onChange();
    } else if (geomK5.view === 'power' && geomK5.fvPlot) {
      const pr = geomK5.fvPlot;
      if (my >= pr.y - 20 && my <= pr.y + pr.h + 20) {
        const f = Math.max(0, Math.min(1, (mx - pr.x) / pr.w));
        const vVal = Math.max(4, Math.min(36, Math.round(f * 40)));
        S.k5V = vVal;
        if ($('sk5v')) $('sk5v').value = String(vVal);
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
