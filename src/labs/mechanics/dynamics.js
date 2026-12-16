/* ==========================================================================
   CIE AS Physics (9702, Topic 3.1–3.3) — Dynamics, Momentum & Terminal Velocity
   Precision Air-Track Collisions, Wind-Tunnel RK4 Terminal Velocity, &
   Dual-Lane Crash-Test Airbag Cushioning (Pure-Vector, Zero Blur)
   ========================================================================== */

import { MONO, TAU } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, SP, V, canvases, hooks } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { pal } from '../../render/palette.js';
import { drawGrid, fillGlowDot } from '../../render/instruments.js';
import { drawPlotAxes, drawAreaShade, drawCurve, mapX, mapY } from '../../render/graph-kit.js';
import {
  drawVectorArrow, drawSpringCoil, drawTagPill,
  drawAirTrackGlider, drawPhotogate, drawCrashSled,
  drawAirbagCushion, drawDropPod, drawParachuteCanopy, drawTurbineFan
} from '../../render/mechanics-kit.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { paintSlider } from '../../ui/sliders.js';
import { setDynPill, refreshDynDefault } from '../../ui/dyn-pill.js';
import { MECH_G } from './config.js';

export function calcCollision(mode, m1, u1, m2, u2) {
  const M1 = Math.max(0.5, m1);
  const M2 = Math.max(0.5, m2);
  let initU1 = u1, initU2 = u2, v1 = u1, v2 = u2;
  if (mode === 'c') {
    initU1 = 0;
    initU2 = 0;
    const J = 8.0;
    v1 = -J / M1;
    v2 = J / M2;
  } else if (mode === 'b') {
    const vc = (M1 * u1 + M2 * u2) / (M1 + M2);
    v1 = vc;
    v2 = vc;
  } else {
    v1 = ((M1 - M2) * u1 + 2 * M2 * u2) / (M1 + M2);
    v2 = ((M2 - M1) * u2 + 2 * M1 * u1) / (M1 + M2);
  }
  const pBefore = M1 * initU1 + M2 * initU2;
  const pAfter = M1 * v1 + M2 * v2;
  const ekBefore = 0.5 * M1 * initU1 * initU1 + 0.5 * M2 * initU2 * initU2;
  const ekAfter = 0.5 * M1 * v1 * v1 + 0.5 * M2 * v2 * v2;
  return {
    M1, M2, u1: initU1, u2: initU2, v1, v2,
    pBefore, pAfter, ekBefore, ekAfter,
    relApproach: initU1 - initU2,
    relSep: v2 - v1
  };
}

function smoothstep01(x) {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
}

export function sampleTerminalVelocity(mass, drag, deployChute = false) {
  const m = Math.max(0.5, mass);
  const k0 = Math.max(0.05, drag) * 0.14;
  const kChute = k0 * 6.2;
  const dt = 0.02;
  const steps = 800;
  const kAt = tt => (deployChute ? k0 + (kChute - k0) * smoothstep01((tt - 7.0) / 0.35) : k0);
  const acc = (tt, vv) => MECH_G - (kAt(tt) * vv * vv) / m;

  const pts = [];
  let v = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    pts.push([t, v, kAt(t) * v * v]);
    const r1 = acc(t, v);
    const r2 = acc(t + 0.5 * dt, Math.max(0, v + 0.5 * dt * r1));
    const r3 = acc(t + 0.5 * dt, Math.max(0, v + 0.5 * dt * r2));
    const r4 = acc(t + dt, Math.max(0, v + dt * r3));
    v = Math.max(0, v + (dt / 6) * (r1 + 2 * r2 + 2 * r3 + r4));
  }
  const kFinal = deployChute ? kChute : k0;
  const vt1 = Math.sqrt((m * MECH_G) / k0);
  const vtFinal = Math.sqrt((m * MECH_G) / kFinal);
  return { pts, dt, vt1, vtFinal, weight: m * MECH_G };
}

export function evalTerminalAt(sim, t) {
  const pts = sim?.pts;
  if (!pts || !pts.length) return [0, 0, 0];
  const dt = sim.dt || 0.02;
  const tc = Math.max(0, Math.min((pts.length - 1) * dt, t));
  const f = tc / dt;
  const i0 = Math.min(pts.length - 1, Math.floor(f));
  const i1 = Math.min(pts.length - 1, i0 + 1);
  const frac = f - i0;
  return [
    tc,
    pts[i0][1] + (pts[i1][1] - pts[i0][1]) * frac,
    pts[i0][2] + (pts[i1][2] - pts[i0][2]) * frac
  ];
}

let geomK2 = { plotRect: null, scrubRect: null, impStageRect: null };
let dragK2 = false;
let dragModeK2 = 'plot';
let lastTermSyncMs = 0;

function drawHatchRect(c, x, y, w, h, col) {
  if (w < 2 || h < 2) return;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = 'rgba(251,146,60,.22)';
  c.fillRect(x, y, w, h);
  c.strokeStyle = col;
  c.lineWidth = 1.1;
  c.beginPath();
  for (let sx = x - h; sx < x + w + h; sx += 7) {
    c.moveTo(sx, y + h);
    c.lineTo(sx + h, y);
  }
  c.stroke();
  c.restore();
}

export function dk2(dt = 0) {
  const modState = M.k2 || (M.k2 = { run: true, t: 0, phase: 0, impTime: 0 });
  if (modState.phase === undefined) modState.phase = 0;
  if (modState.impTime === undefined) modState.impTime = 0;

  if (dt > 0 && modState.run && !dragK2) {
    modState.phase += dt * 0.42;
    if (S.viewK2 === 'impulse') {
      const impXMax = 1.2;
      const impT0 = 0.16;
      const impCurDt = S.k2Mode === 'a' ? Math.min(0.18, Math.max(0.05, S.k2Dt)) : Math.max(0.05, S.k2Dt);
      const slowWinEnd = impT0 + (S.k2Mode === 'c' ? Math.max(0.16, Math.min(impCurDt, 0.24)) : Math.min(impCurDt, 0.28));
      const inSlow = modState.impTime >= impT0 - 0.015 && modState.impTime <= slowWinEnd;
      const baseRate = 0.32;
      const scale = inSlow ? 0.28 : 1.0;
      modState.impTime = (modState.impTime + dt * baseRate * scale) % impXMax;
    }
    if (S.viewK2 === 'terminal' && !APP.presetBatching && !APP.presetChoreo) {
      const slEl = document.getElementById('sk2t');
      const slDragging = slEl?.closest('.ctrl')?.classList.contains('dragging');
      if (!slDragging) {
        const nextT = (S.k2T + dt * 1.65) % 16.0;
        S.k2T = nextT;
        if (SP.k2T) { SP.k2T.x = nextT; SP.k2T.v = 0; }
        const now = performance.now();
        if (now - lastTermSyncMs > 90) {
          lastTermSyncMs = now;
          if (slEl) {
            slEl.value = nextT.toFixed(1);
            paintSlider(slEl, nextT);
          }
          hooks.upd?.('k2');
        }
      }
    }
  }

  const m1 = Math.max(0.5, V('k2M1'));
  const u1 = V('k2U1');
  const m2 = Math.max(0.5, V('k2M2'));
  const u2 = V('k2U2');
  const drag = Math.max(0.1, V('k2Drag'));
  const dtImp = Math.max(0.05, V('k2Dt'));
  const tCur = Math.max(0, Math.min(16, V('k2T')));

  const v = ensureCanvas('k2');
  if (!v) return;
  const { ctx: c, w, h } = v;
  c.clearRect(0, 0, w, h);
  const p = pal('k2');
  drawGrid(c, w, h, p, 40);

  const compact = w < 460 || h < 260;
  const topPad = compact ? 50 : 66;
  const botPad = h - (compact ? 22 : 28);
  geomK2.plotRect = null;
  geomK2.scrubRect = null;
  geomK2.impStageRect = null;

  /* ==========================================================================
     VIEW 3: DUAL-LANE CRASH-TEST AIRBAG STAGE + SYNCED F = Δp / Δt GRAPH
     ========================================================================== */
  if (S.viewK2 === 'impulse') {
    const dp = Math.max(4, m1 * Math.abs(u1));
    const isCmp = S.k2Mode === 'c';
    const isHardOnly = S.k2Mode === 'a';
    const hardDt = 0.12;
    const curDt = isHardOnly ? Math.min(0.18, dtImp) : dtImp;
    const fAvg = dp / curDt;
    const xMax = 1.2;
    const yMax = 450;
    const t0 = 0.16;

    const makePulse = width => tt => {
      if (tt < t0 || tt > t0 + width) return 0;
      const u = (tt - t0) / width;
      return (dp / width) * (1 - Math.cos(TAU * u));
    };
    const activeFn = makePulse(curDt);
    const hardFn = makePulse(hardDt);

    const simTime = ((modState.impTime % xMax) + xMax) % xMax;
    const curF = activeFn(simTime);
    const hardF = hardFn(simTime);
    const inContact = simTime >= t0 && simTime <= t0 + curDt;
    const slowWinEnd = t0 + (isCmp ? Math.max(0.16, Math.min(curDt, 0.24)) : Math.min(curDt, 0.28));
    const inSlowMo = simTime >= t0 - 0.015 && simTime <= slowWinEnd;

    // Top Crash-Test Chamber (Dual-lane in Compare mode, spacious single lane otherwise)
    const availH = botPad - topPad;
    const stageH = compact
      ? (isCmp ? 74 : 58)
      : (isCmp
        ? Math.max(108, Math.min(168, Math.round(availH * 0.39)))
        : Math.max(84, Math.min(126, Math.round(availH * 0.30))));
    const stageRect = {
      x: compact ? 20 : 50,
      y: topPad + (compact ? 2 : 6),
      w: Math.max(190, w - (compact ? 40 : 88)),
      h: stageH
    };
    geomK2.impStageRect = stageRect;

    c.save();
    const stBg = c.createLinearGradient(0, stageRect.y, 0, stageRect.y + stageRect.h);
    stBg.addColorStop(0, 'rgba(15,23,42,.56)');
    stBg.addColorStop(1, 'rgba(10,14,22,.44)');
    c.fillStyle = stBg;
    c.strokeStyle = 'rgba(148,163,184,.18)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(stageRect.x, stageRect.y, stageRect.w, stageRect.h, 12);
    c.fill();
    c.stroke();

    const drawCrashLane = (laneY, laneH, laneDt, isHard, laneLabel, col, rgb, showDualTag) => {
      const railY = laneY + laneH - (compact ? 6 : 10);
      const wallX = stageRect.x + stageRect.w - (compact ? 22 : 28);
      const sledW = compact ? 38 : 56;
      const sledH = compact ? (isCmp ? 14 : 18) : (isCmp ? 20 : 24);
      const padW0 = isHard ? (compact ? 10 : 14) : ((compact ? 14 : 22) + Math.min(1.0, laneDt) * (compact ? 44 : 74));

      const fNow = (isHard ? hardFn : activeFn)(simTime);
      const laneIn = simTime >= t0 && simTime <= t0 + laneDt;
      const lanePost = simTime > t0 + laneDt;
      const laneAvg = dp / laneDt;

      let crush = 0;
      if (laneIn) {
        crush = Math.sin(Math.PI * smoothstep01((simTime - t0) / laneDt));
      } else if (lanePost) {
        crush = Math.max(0, 1 - (simTime - (t0 + laneDt)) / 0.14) * 0.12;
      }

      const curPadW = Math.max(isHard ? 7 : 10, padW0 * (1 - (isHard ? 0.42 : 0.64) * crush));
      const contactFaceX = wallX - padW0;
      const curFrontX = wallX - curPadW;
      const startX = stageRect.x + 36;
      const vibX = laneIn && isHard ? Math.sin(simTime * 210) * 1.6 * crush : 0;

      const sledX = simTime < t0
        ? startX + (contactFaceX - sledW * 0.5 - startX) * (simTime / t0)
        : lanePost
          ? Math.max(startX + 14, curFrontX - sledW * 0.5 - (simTime - (t0 + laneDt)) * (isHard ? 18 : 24))
          : curFrontX - sledW * 0.5 + vibX;

      // Recessed test track beam + distance ticks
      const railG = c.createLinearGradient(0, railY, 0, railY + 5);
      railG.addColorStop(0, 'rgba(148,163,184,.36)');
      railG.addColorStop(1, 'rgba(30,41,59,.85)');
      c.fillStyle = railG;
      c.beginPath();
      c.roundRect(stageRect.x + 12, railY, wallX - stageRect.x - 10, 4.5, 2);
      c.fill();

      c.strokeStyle = 'rgba(148,163,184,.18)';
      c.lineWidth = 1;
      for (let tx = stageRect.x + 28; tx < wallX - 24; tx += 36) {
        c.beginPath();
        c.moveTo(tx, railY + 4.5);
        c.lineTo(tx, railY + 7.5);
        c.stroke();
      }

      // Reinforced concrete/steel barrier block with hazard stripes
      const wallTop = laneY + 6;
      const wallH = railY + 4 - wallTop;
      c.fillStyle = 'rgba(51,65,85,.55)';
      c.fillRect(wallX, wallTop, 13, wallH);
      c.strokeStyle = isHard ? 'rgba(251,113,133,.65)' : 'rgba(52,211,153,.45)';
      c.lineWidth = 1.4;
      c.beginPath();
      for (let sy = wallTop + 4; sy < wallTop + wallH - 3; sy += 8) {
        c.moveTo(wallX + 2, sy + 4);
        c.lineTo(wallX + 11, sy);
      }
      c.stroke();

      // Deformable airbag or rigid bumper block
      const stress = Math.min(1, fNow / Math.max(120, yMax * 0.72));
      drawAirbagCushion(c, curFrontX, wallX, railY - sledH * 0.5 - 3, sledH + 4, crush, stress, isHard, col, rgb);

      // Impact shockwave arc on contact
      if (laneIn && fNow > 12) {
        c.save();
        c.strokeStyle = col;
        c.globalAlpha = 0.22 + stress * 0.52;
        c.lineWidth = isHard ? 2.2 : 1.5;
        c.beginPath();
        c.arc(curFrontX, railY - sledH * 0.5 - 3, 8 + crush * (isHard ? 22 : 14), Math.PI * 0.55, Math.PI * 1.45);
        c.stroke();
        c.restore();
      }

      // Motion blur ghost behind approaching sled
      if (simTime < t0) {
        c.save();
        c.globalAlpha = 0.14;
        drawCrashSled(c, sledX - 10, railY, sledW, sledH, col, rgb, '', 0);
        c.restore();
      }

      // Main crash sled with live onboard G-meter
      const gLoad = Math.min(1, fNow / 320);
      drawCrashSled(c, sledX, railY, sledW, sledH, col, rgb, `${m1.toFixed(1)}kg`, gLoad);

      // Velocity / Deceleration Horizontal Force Vector + Post-Impact Peak-Force Ghost Hold
      const vecY = railY - sledH * 0.5 - 4;
      const lanePeak = (2 * dp) / laneDt;
      const maxVecLen = compact ? 44 : 115;
      const laneBounds = { x: stageRect.x + 4, y: laneY + 2, w: stageRect.w - 8, h: laneH - 4 };
      const tailX = sledX - sledW * 0.5 - 3;

      if (laneIn && fNow > 4) {
        const fLen = (compact ? 14 : 20) + Math.min(maxVecLen, (fNow / yMax) * maxVecLen);
        const fLbl = compact ? `F=${fNow.toFixed(0)}N` : `${T('k2CvImpF')} = ${fNow.toFixed(0)} N`;
        fillGlowDot(c, tailX + 2, vecY, 3.0, col, 0.35, col, 1.8);
        drawVectorArrow(c, tailX, vecY, Math.max(stageRect.x + 14, tailX - fLen), vecY, col, fLbl, {
          lw: 2.8, head: 8.5, labelPos: 'left', pad: 8, bounds: laneBounds, border: `rgba(${rgb},.58)`
        });
      } else if (lanePost) {
        // Retain dashed Peak-Force ghost vector after impact so both lanes can be compared side by side!
        const fadeOut = simTime > xMax - 0.08 ? Math.max(0, (xMax - simTime) / 0.08) : 1;
        const pLen = (compact ? 14 : 20) + Math.min(maxVecLen, (lanePeak / yMax) * maxVecLen);
        const pLbl = compact ? `Peak ${lanePeak.toFixed(0)}N` : `${T('k2CvPeakF')} = ${lanePeak.toFixed(0)} N`;
        c.save();
        c.globalAlpha = 0.78 * fadeOut;
        drawVectorArrow(c, tailX, vecY, Math.max(stageRect.x + 14, tailX - pLen), vecY, col, pLbl, {
          lw: 2.2, dash: [5, 4], head: 7.5, labelPos: 'left', pad: 8, bounds: laneBounds, border: `rgba(${rgb},.42)`
        });
        c.restore();
      } else if (!lanePost) {
        drawVectorArrow(c, sledX + sledW * 0.5 + 3, vecY, sledX + sledW * 0.5 + (compact ? 18 : 26), vecY, p.wave, compact ? '' : `u = ${Math.abs(u1).toFixed(1)} m/s`, {
          lw: 1.9, labelPos: 'right', pad: 7, bounds: laneBounds
        });
      }

      // Lane header pill & safety badge
      drawTagPill(c, stageRect.x + 8, laneY + (compact ? 8 : 11), laneLabel, col, {
        anchor: 'left', fontSize: compact ? 7.5 : 8.5, h: compact ? 12 : 14, bg: 'rgba(13,15,20,.82)', border: `rgba(${rgb},.32)`
      });
      if (showDualTag && !compact) {
        const badgeTxt = laneAvg > 140 ? `${T('k2CvPeakWarn')} · F̄=${laneAvg.toFixed(0)}N` : `${T('k2CvSafe')} · F̄=${laneAvg.toFixed(0)}N`;
        drawTagPill(c, wallX - 10, laneY + 11, badgeTxt, col, {
          anchor: 'right', fontSize: 8.5, h: 14, bg: 'rgba(13,15,20,.84)', border: `rgba(${rgb},.32)`
        });
      }
    };

    if (isCmp) {
      const halfH = Math.floor(stageRect.h * 0.5);
      // Dashed lane separator
      c.strokeStyle = 'rgba(148,163,184,.16)';
      c.setLineDash([4, 4]);
      c.beginPath();
      c.moveTo(stageRect.x + 10, stageRect.y + halfH);
      c.lineTo(stageRect.x + stageRect.w - 10, stageRect.y + halfH);
      c.stroke();
      c.setLineDash([]);

      const hardLbl = compact ? (APP.lang === 'zh' ? '刚性 0.12s' : 'RIGID 0.12s') : T('k2CvHardLane');
      const softLbl = compact ? (APP.lang === 'zh' ? `气囊 ${curDt.toFixed(2)}s` : `AIRBAG ${curDt.toFixed(2)}s`) : `${T('k2CvSoftLane')} (Δt=${curDt.toFixed(2)}s)`;
      drawCrashLane(stageRect.y + 2, halfH - 3, hardDt, true, hardLbl, '#fb7185', '251,113,133', true);
      drawCrashLane(stageRect.y + halfH + 1, stageRect.h - halfH - 3, curDt, false, softLbl, p.green, '52,211,153', true);
    } else {
      const isHard = isHardOnly || curDt < 0.22;
      const laneCol = isHard ? '#fb7185' : p.green;
      const laneRgb = isHard ? '251,113,133' : '52,211,153';
      const lbl = isHard ? T('k2CvHardLane') : `${T('k2CvSoftLane')} (Δt = ${curDt.toFixed(2)} s)`;
      drawCrashLane(stageRect.y + 4, stageRect.h - 8, curDt, isHard, lbl, laneCol, laneRgb, true);
    }

    // Slow-Mo indicator badge during contact window
    if (inSlowMo && modState.run && !dragK2) {
      drawTagPill(c, stageRect.x + stageRect.w * 0.5, stageRect.y + (compact ? 9 : 12), T('k2CvSlowMo'), '#fbbf24', {
        anchor: 'center', fontSize: compact ? 7.5 : 8.5, h: compact ? 12 : 14, bg: 'rgba(13,15,20,.86)', border: 'rgba(251,191,36,.45)'
      });
    }
    c.restore();

    // Bottom Force-Time Graph (Fixed 0–450 N eliminates flat-top clipping in Compare!)
    const rectY = stageRect.y + stageRect.h + (compact ? 14 : 24);
    const rect = {
      x: compact ? 42 : 64,
      y: rectY,
      w: Math.max(120, w - (compact ? 60 : 100)),
      h: Math.max(compact ? 60 : 92, botPad - rectY - (compact ? 6 : 14))
    };
    geomK2.plotRect = rect;

    drawPlotAxes(c, rect, { min: 0, max: xMax, major: 0.3, unit: 's' }, { min: 0, max: yMax, major: 150 }, p, {
      title: `${T('k2CvFtTitle')} ${dp.toFixed(1)} N s]`
    });

    if (isCmp) {
      drawAreaShade(c, rect, 0, xMax, 0, yMax, hardFn, '251,113,133', 0.18, 0);
      drawCurve(c, rect, 0, xMax, 0, yMax, hardFn, { col: '#fb7185', lw: 2.1, dash: [5, 3], glow: false, clamp: true });
    }
    if (S.ghost.k2 && S.ghost.k2.k2Dt) {
      const gDp = Math.max(4, S.ghost.k2.k2M1 * Math.abs(S.ghost.k2.k2U1));
      const gFn = tt => {
        const w0 = S.ghost.k2.k2Dt;
        if (tt < t0 || tt > t0 + w0) return 0;
        return (gDp / w0) * (1 - Math.cos(TAU * ((tt - t0) / w0)));
      };
      drawCurve(c, rect, 0, xMax, 0, yMax, gFn, { col: 'rgba(242,230,208,.48)', lw: 1.7, dash: [5, 4], glow: false, clamp: true });
    }

    const activeCol = (isHardOnly || (!isCmp && curDt < 0.22)) ? '#fb7185' : p.green;
    const activeRgb = (isHardOnly || (!isCmp && curDt < 0.22)) ? '251,113,133' : '52,211,153';
    drawAreaShade(c, rect, 0, xMax, 0, yMax, activeFn, activeRgb, 0.24, 0);
    drawCurve(c, rect, 0, xMax, 0, yMax, activeFn, { col: activeCol, lw: 2.6, glow: true, clamp: true });

    // Average Force reference line
    const ay = mapY(rect, Math.min(yMax, fAvg), 0, yMax);
    c.strokeStyle = activeCol;
    c.setLineDash([4, 3]);
    c.beginPath();
    c.moveTo(mapX(rect, t0, 0, xMax), ay);
    c.lineTo(mapX(rect, Math.min(xMax, t0 + curDt), 0, xMax), ay);
    c.stroke();
    c.setLineDash([]);
    drawTagPill(c, Math.min(rect.x + rect.w - 4, mapX(rect, t0 + curDt, 0, xMax) + 8), Math.max(rect.y + 14, ay), `F̄ = ${fAvg.toFixed(1)} N`, activeCol, {
      anchor: 'left', fontSize: 9.5, h: 16, bounds: rect, border: `rgba(${activeRgb},.38)`
    });

    // Live vertical time sweep + synchronized curve cursors
    const dotX = mapX(rect, simTime, 0, xMax);
    const dotY = mapY(rect, Math.min(yMax, curF), 0, yMax);
    c.strokeStyle = 'rgba(255,255,255,.20)';
    c.setLineDash([2, 3]);
    c.beginPath();
    c.moveTo(dotX, rect.y);
    c.lineTo(dotX, rect.y + rect.h);
    c.stroke();
    c.setLineDash([]);

    if (isCmp) {
      const hardY = mapY(rect, Math.min(yMax, hardF), 0, yMax);
      fillGlowDot(c, dotX, hardY, 4.2, '#fb7185', 0.28, '#fb7185', 2.0);
      if (simTime >= t0 + hardDt * 0.5) {
        const pkX = mapX(rect, t0 + hardDt * 0.5, 0, xMax);
        const pkY = mapY(rect, Math.min(yMax, (2 * dp) / hardDt), 0, yMax);
        fillGlowDot(c, pkX, pkY, 3.2, '#fb7185', 0.22, '#fb7185', 1.6);
      }
    }
    if (simTime >= t0 + curDt * 0.5) {
      const pkX = mapX(rect, t0 + curDt * 0.5, 0, xMax);
      const pkY = mapY(rect, Math.min(yMax, (2 * dp) / curDt), 0, yMax);
      fillGlowDot(c, pkX, pkY, 3.2, activeCol, 0.22, activeCol, 1.6);
    }
    fillGlowDot(c, dotX, dotY, 4.6, inContact ? '#fbbf24' : activeCol, 0.30, inContact ? '#fbbf24' : activeCol, 2.0);
    return;
  }

  /* ==========================================================================
     VIEW 2: AERODYNAMIC WIND-TUNNEL CHAMBER + LIVE-PLAYING RK4 v–t CURVE
     ========================================================================== */
  if (S.viewK2 === 'terminal') {
    const deploy = S.k2Mode === 'b';
    const dFactor = S.k2Mode === 'c' ? drag * 2.2 : drag;
    const sim = sampleTerminalVelocity(m1, dFactor, deploy);
    const [, vCur, dCur] = evalTerminalAt(sim, tCur);
    const aCur = (sim.weight - dCur) / m1;
    const chuteOpen = deploy && tCur >= 7.0;
    const openFrac = chuteOpen ? smoothstep01((tCur - 7.0) / 0.45) : 0;

    const hasRight = w > 540;
    const splitX = hasRight ? Math.round(w * 0.39) : w;
    const chRect = {
      x: 18,
      y: topPad + 10,
      w: Math.max(176, splitX - 28),
      h: Math.max(172, botPad - topPad - 18)
    };

    c.save();
    // Wind tunnel chamber shell
    const chBg = c.createLinearGradient(chRect.x, chRect.y, chRect.x + chRect.w, chRect.y + chRect.h);
    chBg.addColorStop(0, 'rgba(15,23,42,.58)');
    chBg.addColorStop(1, 'rgba(9,13,22,.46)');
    c.fillStyle = chBg;
    c.strokeStyle = 'rgba(148,163,184,.20)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(chRect.x, chRect.y, chRect.w, chRect.h, 13);
    c.fill();
    c.stroke();

    // Dedicated right-hand Force Gauge column inside chamber (eliminates arrow-chute overlap!)
    const forceColW = compact ? 54 : 74;
    const tunnelW = chRect.w - forceColW;
    const divX = chRect.x + tunnelW;

    c.strokeStyle = 'rgba(148,163,184,.14)';
    c.setLineDash([3, 4]);
    c.beginPath();
    c.moveTo(divX, chRect.y + 24);
    c.lineTo(divX, chRect.y + chRect.h - 28);
    c.stroke();
    c.setLineDash([]);

    // Top intake louver grille inside tunnel section
    c.strokeStyle = 'rgba(148,163,184,.22)';
    c.lineWidth = 1.2;
    for (let lx = chRect.x + 14; lx < divX - 12; lx += 12) {
      c.beginPath();
      c.moveTo(lx, chRect.y + 5);
      c.lineTo(lx + 4, chRect.y + 11);
      c.stroke();
    }

    // Left altitude/velocity wall ticks
    c.strokeStyle = 'rgba(148,163,184,.16)';
    c.lineWidth = 1;
    for (let ty = chRect.y + 30; ty < chRect.y + chRect.h - 46; ty += 18) {
      const maj = Math.round((ty - chRect.y) / 18) % 3 === 0;
      c.beginPath();
      c.moveTo(chRect.x + 4, ty);
      c.lineTo(chRect.x + (maj ? 11 : 8), ty);
      c.stroke();
    }

    const podX = chRect.x + Math.round(tunnelW * 0.50);
    const accelOffset = Math.max(-18, Math.min(18, (aCur / MECH_G) * 18));
    const sway = chuteOpen ? Math.sin(modState.phase * 5.2) * 3.0 : Math.sin(modState.phase * 14) * (vCur > 4 ? 0.8 : 0.15);
    const podY = Math.round(chRect.y + chRect.h * (chuteOpen ? 0.58 : 0.50) + accelOffset);
    const canopyCenterY = podY - 46 - 24 * openFrac;

    // Clipped curved aerodynamic streamlines bending smoothly around pod & parachute!
    c.save();
    c.beginPath();
    c.roundRect(chRect.x + 2, chRect.y + 13, tunnelW - 4, chRect.h - 56, 8);
    c.clip();

    const flowScroll = modState.phase * (1.1 + vCur * 0.16);
    const segLen = Math.min(44, 14 + vCur * 0.85);
    const flowCol = chuteOpen ? 'rgba(52,211,153,.28)' : 'rgba(56,189,248,.26)';
    const flowColNear = chuteOpen ? 'rgba(52,211,153,.48)' : 'rgba(56,189,248,.46)';
    c.lineCap = 'round';

    for (let i = 0; i < 16; i++) {
      const uNorm = (i + 0.5) / 16;
      const baseX = chRect.x + 12 + uNorm * (tunnelW - 24);
      const yFrac = ((i * 0.31 - flowScroll) % 1 + 1) % 1;
      const y0 = chRect.y + 14 + yFrac * (chRect.h - 52);

      // Compute smooth deflection around pod & canopy
      const deflect = yy => {
        let dx = 0;
        const dyPod = yy - podY;
        const dxPod = baseX - podX;
        if (Math.abs(dyPod) < 42 && Math.abs(dxPod) < 38) {
          const push = Math.exp(-(dyPod * dyPod) / 520) * (1 - Math.abs(dxPod) / 42);
          dx += (dxPod >= 0 ? 1 : -1) * push * 22;
        }
        if (chuteOpen) {
          const dyCan = yy - canopyCenterY;
          const dxCan = baseX - (podX + sway);
          const radCan = 18 + 34 * openFrac;
          if (Math.abs(dyCan) < 48 && Math.abs(dxCan) < radCan + 18) {
            const push = Math.exp(-(dyCan * dyCan) / 760) * Math.max(0, 1 - Math.abs(dxCan) / (radCan + 22));
            dx += (dxCan >= 0 ? 1 : -1) * push * (radCan * 0.65);
          }
        }
        return baseX + dx;
      };

      const nearObj = Math.abs(baseX - podX) < 32;
      c.strokeStyle = nearObj ? flowColNear : flowCol;
      c.lineWidth = nearObj ? 1.5 : 1.05;
      c.beginPath();
      c.moveTo(deflect(y0), y0);
      c.quadraticCurveTo(deflect(y0 + segLen * 0.5), y0 + segLen * 0.5, deflect(y0 + segLen), y0 + segLen);
      c.stroke();
    }

    // Subtle wake swirl arcs trailing above pod when falling fast
    if (vCur > 6 && !chuteOpen) {
      c.strokeStyle = 'rgba(56,189,248,.18)';
      c.lineWidth = 1.2;
      for (let k = 0; k < 2; k++) {
        const wy = podY - 34 - ((modState.phase * 55 + k * 28) % 48);
        const side = k === 0 ? -1 : 1;
        c.beginPath();
        c.arc(podX + side * 8, wy, 6, 0, Math.PI * 1.25);
        c.stroke();
      }
    }
    c.restore();

    // Bottom rotating wind-tunnel turbine fan
    drawTurbineFan(c, podX, chRect.y + chRect.h - 33, Math.max(32, tunnelW * 0.36), modState.phase * (4.5 + vCur * 0.45));

    // Parachute canopy + streamlined aerodynamic drop pod
    if (chuteOpen) {
      drawParachuteCanopy(c, podX, podY, openFrac, p.green, '52,211,153', sway);
    }
    drawDropPod(c, podX, podY, m1, p.wave, '56,189,248');

    // Right-Hand Force Balance Gauge (Zero Overlap with Parachute!)
    const fAxisX = divX + Math.round(forceColW * 0.32);
    const fBaseY = Math.round(chRect.y + chRect.h * 0.50);
    const wPx = Math.min(62, Math.max(26, sim.weight * 1.05));
    const dPx = Math.min(92, (dCur / Math.max(1, sim.weight)) * wPx);

    // Reference balance crosshair
    c.strokeStyle = 'rgba(255,255,255,.22)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(fAxisX - 10, fBaseY);
    c.lineTo(fAxisX + 10, fBaseY);
    c.stroke();
    c.fillStyle = '#e2e8f0';
    c.beginPath();
    c.arc(fAxisX, fBaseY, 2.8, 0, TAU);
    c.fill();

    // Weight W (downward) & Drag D (upward) cleanly aligned on the gauge axis
    drawVectorArrow(c, fAxisX, fBaseY + 3, fAxisX, fBaseY + 3 + wPx, '#fb7185', `W=${sim.weight.toFixed(0)}N`, {
      lw: 2.4, labelPos: 'below', pad: 11, bounds: { x: divX + 2, y: chRect.y + 22, w: forceColW - 4, h: chRect.h - 48 }, border: 'rgba(251,113,133,.40)'
    });
    if (dPx > 4) {
      drawVectorArrow(c, fAxisX, fBaseY - 3, fAxisX, fBaseY - 3 - dPx, p.green, `D=${dCur.toFixed(0)}N`, {
        lw: 2.4, labelPos: 'above', pad: 11, bounds: { x: divX + 2, y: chRect.y + 22, w: forceColW - 4, h: chRect.h - 48 }, border: 'rgba(52,211,153,.40)'
      });
    } else {
      drawTagPill(c, fAxisX + 6, fBaseY - 14, 'D=0N', p.green, { anchor: 'center', fontSize: 9, h: 15, bounds: chRect });
    }

    // Chamber top labels & bottom live state pill
    drawTagPill(c, chRect.x + 8, chRect.y + 13, T('k2CvTunnel'), '#94a3b8', {
      anchor: 'left', fontSize: 8.5, h: 14, bg: 'rgba(13,15,20,.82)'
    });
    if (!compact) {
      drawTagPill(c, divX + forceColW * 0.5, chRect.y + 13, T('k2CvForceBal'), '#94a3b8', {
        anchor: 'center', fontSize: 8, h: 14, bg: 'rgba(13,15,20,.82)'
      });
    }
    const statusTxt = Math.abs(aCur) < 0.25 ? T('k2CvTermOk') : (aCur < 0 ? T('k2CvChuteDecel') : T('k2CvAccelDown'));
    const statusCol = Math.abs(aCur) < 0.25 ? p.green : (aCur < 0 ? '#fbbf24' : '#38bdf8');
    drawTagPill(c, chRect.x + chRect.w * 0.5, chRect.y + chRect.h - 13, statusTxt, statusCol, {
      anchor: 'center', fontSize: 9, h: 16, bounds: chRect, border: `rgba(255,255,255,.14)`
    });
    c.restore();

    // Right-hand Silky RK4 v-t Curve
    if (hasRight) {
      const rect = { x: splitX + 32, y: topPad + 16, w: w - splitX - 54, h: Math.max(100, botPad - topPad - 34) };
      geomK2.plotRect = rect;
      drawPlotAxes(c, rect, { min: 0, max: 16, major: 4, unit: 's' }, { min: 0, max: 55, major: 15 }, p, {
        title: `${T('k2CvVtTitle')} · vₜ = ${sim.vtFinal.toFixed(1)} m/s`
      });

      // Initial slope g = 9.81 m/s^2 reference tangent ray from origin
      const tRay = Math.min(4.2, 46 / MECH_G);
      c.save();
      c.strokeStyle = 'rgba(248,250,252,.18)';
      c.lineWidth = 1.2;
      c.setLineDash([3, 4]);
      c.beginPath();
      c.moveTo(mapX(rect, 0, 0, 16), mapY(rect, 0, 0, 55));
      c.lineTo(mapX(rect, tRay, 0, 16), mapY(rect, tRay * MECH_G, 0, 55));
      c.stroke();
      c.setLineDash([]);
      drawTagPill(c, mapX(rect, tRay * 0.72, 0, 16) + 4, mapY(rect, tRay * 0.72 * MECH_G, 0, 55) - 10, T('k2CvInitG'), '#94a3b8', {
        anchor: 'left', fontSize: 8.5, h: 14, bounds: rect, bg: 'rgba(13,15,20,.72)'
      });
      c.restore();

      if (tCur > 0.05) {
        const areaRect = { x: rect.x, y: rect.y, w: (tCur / 16) * rect.w, h: rect.h };
        drawAreaShade(c, areaRect, 0, tCur, 0, 55, tt => evalTerminalAt(sim, tt)[1], p.accRgb, 0.16, 0);
      }

      if (S.ghost.k2) {
        const gs = sampleTerminalVelocity(S.ghost.k2.k2M1, S.ghost.k2.k2Drag, S.ghost.k2.k2Mode === 'b');
        drawCurve(c, rect, 0, 16, 0, 55, tt => evalTerminalAt(gs, tt)[1], {
          col: 'rgba(242,230,208,.50)', lw: 1.8, dash: [5, 4], glow: false, clamp: true
        });
      }

      drawCurve(c, rect, 0, 16, 0, 55, tt => evalTerminalAt(sim, tt)[1], {
        col: p.wave, lw: 2.6, glow: true, clamp: true
      });

      // Terminal velocity horizontal asymptote(s)
      if (deploy && sim.vt1 <= 54) {
        const vt1Y = mapY(rect, sim.vt1, 0, 55);
        c.strokeStyle = 'rgba(56,189,248,.22)';
        c.setLineDash([3, 4]);
        c.beginPath();
        c.moveTo(rect.x, vt1Y);
        c.lineTo(mapX(rect, 7.0, 0, 16), vt1Y);
        c.stroke();
        c.setLineDash([]);
      }
      const vtY = mapY(rect, Math.min(55, sim.vtFinal), 0, 55);
      c.strokeStyle = 'rgba(255,255,255,.22)';
      c.setLineDash([4, 3]);
      c.beginPath();
      c.moveTo(rect.x, vtY);
      c.lineTo(rect.x + rect.w, vtY);
      c.stroke();
      c.setLineDash([]);
      drawTagPill(c, rect.x + rect.w - 6, vtY - 12, `vₜ = ${sim.vtFinal.toFixed(1)} m/s`, p.wave, {
        anchor: 'right', fontSize: 9, h: 15, bounds: rect
      });

      if (deploy) {
        const x7 = mapX(rect, 7.0, 0, 16);
        c.strokeStyle = 'rgba(251,191,36,.38)';
        c.setLineDash([3, 3]);
        c.beginPath();
        c.moveTo(x7, rect.y + 18);
        c.lineTo(x7, rect.y + rect.h);
        c.stroke();
        c.setLineDash([]);
        drawTagPill(c, x7, rect.y + 12, T('k2CvChuteOpen'), '#fbbf24', { anchor: 'center', fontSize: 9, h: 15, bounds: rect });
      }

      // Live tangent slope line & glowing time cursor
      const px = mapX(rect, tCur, 0, 16);
      const py = mapY(rect, Math.min(55, vCur), 0, 55);
      const dtTan = 1.4;
      const tL = Math.max(0, tCur - dtTan), tR = Math.min(16, tCur + dtTan);
      const vL = Math.max(0, Math.min(55, vCur + aCur * (tL - tCur)));
      const vR = Math.max(0, Math.min(55, vCur + aCur * (tR - tCur)));
      c.strokeStyle = '#fbbf24';
      c.lineWidth = 1.6;
      c.setLineDash([3, 3]);
      c.beginPath();
      c.moveTo(mapX(rect, tL, 0, 16), mapY(rect, vL, 0, 55));
      c.lineTo(mapX(rect, tR, 0, 16), mapY(rect, vR, 0, 55));
      c.stroke();
      c.setLineDash([]);

      fillGlowDot(c, px, py, 4.8, p.green, 0.30, p.green, 2.0);
      const aVal = Math.abs(aCur) < 0.05 ? 0 : aCur;
      const aTxt = `a = ${aVal < 0 ? '−' : ''}${Math.abs(aVal).toFixed(1)} m/s²`;
      drawTagPill(c, px + (tCur > 11.5 ? -10 : 10), py + (py > rect.y + 38 ? -16 : 16), aTxt, '#fbbf24', {
        anchor: tCur > 11.5 ? 'right' : 'left', fontSize: 9.5, h: 15, bounds: rect, border: 'rgba(251,191,36,.38)'
      });
    }
    return;
  }

  /* ==========================================================================
     VIEW 1: PRECISION AIR-TRACK BENCH + PHOTOGATES + 2-COL TELEMETRY
     ========================================================================== */
  const colRes = calcCollision(S.k2Mode, m1, u1, m2, u2);
  const availH = botPad - topPad;
  const stageX = compact ? 18 : 42;
  const stageW = Math.max(200, w - stageX * 2);
  const benchH = compact ? Math.max(106, Math.round(availH * 0.56)) : Math.max(206, Math.round(availH * 0.50));
  const benchRect = { x: stageX, y: topPad + 6, w: stageW, h: benchH };

  const trL = benchRect.x + (compact ? 14 : 26);
  const trR = benchRect.x + benchRect.w - (compact ? 14 : 26);
  const midX = (trL + trR) * 0.5;
  const trackY = benchRect.y + Math.round(benchRect.h * 0.54);

  // 3-phase kinematics timeline: [0..0.44] Before | [0.44..0.56] Contact/Compress | [0.56..1.0] After
  const uPhase = ((modState.phase % 1) + 1) % 1;
  const cStart = 0.44;
  const cEnd = 0.56;
  const pre = uPhase < cStart;
  const inContact = uPhase >= cStart && uPhase <= cEnd;
  const after = uPhase > cEnd;
  const cFrac = inContact ? (uPhase - cStart) / (cEnd - cStart) : 0;
  const tauPre = pre ? (cStart - uPhase) / cStart : 0;
  const tauAfter = after ? (uPhase - cEnd) / (1 - cEnd) : 0;

  const vel1 = pre ? colRes.u1 : (after ? colRes.v1 : (colRes.u1 + (colRes.v1 - colRes.u1) * smoothstep01(cFrac)));
  const vel2 = pre ? colRes.u2 : (after ? colRes.v2 : (colRes.u2 + (colRes.v2 - colRes.u2) * smoothstep01(cFrac)));

  // Precision Air-Track Housing
  c.save();
  const bBg = c.createLinearGradient(0, benchRect.y, 0, benchRect.y + benchRect.h);
  bBg.addColorStop(0, 'rgba(15,23,42,.52)');
  bBg.addColorStop(1, 'rgba(9,13,22,.42)');
  c.fillStyle = bBg;
  c.strokeStyle = 'rgba(148,163,184,.18)';
  c.lineWidth = 1;
  c.beginPath();
  c.roundRect(benchRect.x, benchRect.y, benchRect.w, benchRect.h, 13);
  c.fill();
  c.stroke();

  // Subtle center collision reference line
  c.strokeStyle = 'rgba(148,163,184,.15)';
  c.setLineDash([3, 4]);
  c.beginPath();
  c.moveTo(midX, benchRect.y + 22);
  c.lineTo(midX, trackY + 26);
  c.stroke();
  c.setLineDash([]);

  // Air-track support legs seated on base line
  const beamTop = trackY + 18;
  const beamH = 11;
  const footY = beamTop + beamH + 12;
  [trL + 46, trR - 46].forEach(lx => {
    c.fillStyle = 'rgba(51,65,85,.72)';
    c.beginPath();
    c.moveTo(lx - 8, beamTop + beamH);
    c.lineTo(lx + 8, beamTop + beamH);
    c.lineTo(lx + 14, footY);
    c.lineTo(lx - 14, footY);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(148,163,184,.36)';
    c.fillRect(lx - 16, footY, 32, 2.5);
  });

  // Brushed aluminum extruded air-track beam + millimeter scale
  const beamG = c.createLinearGradient(0, beamTop, 0, beamTop + beamH);
  beamG.addColorStop(0, 'rgba(148,163,184,.46)');
  beamG.addColorStop(0.45, 'rgba(51,65,85,.88)');
  beamG.addColorStop(1, 'rgba(15,23,42,.95)');
  c.fillStyle = beamG;
  c.beginPath();
  c.roundRect(trL, beamTop, trR - trL, beamH, 3);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,.30)';
  c.fillRect(trL + 4, beamTop, trR - trL - 8, 1.2);

  // Millimeter tick marks along rail front
  c.strokeStyle = 'rgba(226,232,240,.22)';
  c.lineWidth = 1;
  const railSpan = trR - trL - 20;
  for (let i = 0; i <= 32; i++) {
    const tx = trL + 10 + (i / 32) * railSpan;
    const maj = i % 4 === 0;
    c.beginPath();
    c.moveTo(tx, beamTop + 2);
    c.lineTo(tx, beamTop + (maj ? 8 : 5));
    c.stroke();
  }

  // Rubber end-bumpers
  c.fillStyle = '#fb7185';
  c.beginPath();
  c.roundRect(trL - 1, beamTop - 10, 7, 21, 2);
  c.roundRect(trR - 6, beamTop - 10, 7, 21, 2);
  c.fill();

  // 16 subtle upward micro air-cushion jets along rail
  for (let i = 0; i < 16; i++) {
    const px = trL + 18 + ((i + 0.5) / 16) * (trR - trL - 36);
    const puff = ((modState.phase * 3.8 + i * 0.19) % 1);
    c.fillStyle = `rgba(56,189,248,${(1 - puff) * 0.34})`;
    c.beginPath();
    c.arc(px, beamTop - 1 - puff * 6, 1.3, 0, TAU);
    c.fill();
  }

  // Compute glider dimensions & physical positions
  const w1 = Math.round(52 + Math.min(20, colRes.M1 * 3.2));
  const w2 = Math.round(52 + Math.min(20, colRes.M2 * 3.2));
  const springRest = S.k2Mode === 'a' ? 18 : (S.k2Mode === 'c' ? 14 : 3);
  const springComp = inContact
    ? (S.k2Mode === 'a' ? Math.sin(Math.PI * cFrac) * 11 : (S.k2Mode === 'c' ? (1 - smoothstep01(cFrac)) * 6 : 0))
    : 0;
  const touchHalf = (w1 + w2) * 0.5 + Math.max(2, springRest - springComp);
  const scalePx = compact ? 15 : 22;

  let x1, x2;
  if (S.k2Mode === 'c') {
    const jitter = (uPhase > 0.36 && uPhase < 0.48) ? Math.sin(uPhase * 280) * 1.2 : 0;
    x1 = after ? midX - touchHalf * 0.5 + colRes.v1 * scalePx * tauAfter : midX - touchHalf * 0.5 + jitter;
    x2 = after ? midX + touchHalf * 0.5 + colRes.v2 * scalePx * tauAfter : midX + touchHalf * 0.5 - jitter;
  } else if (inContact) {
    const shift = (colRes.u1 + colRes.v1 + colRes.u2 + colRes.v2) * 0.25 * (cFrac - 0.5) * 4;
    x1 = midX - touchHalf * 0.5 + shift;
    x2 = midX + touchHalf * 0.5 + shift;
  } else {
    x1 = pre ? midX - touchHalf * 0.5 - colRes.u1 * scalePx * tauPre : midX - touchHalf * 0.5 + colRes.v1 * scalePx * tauAfter;
    x2 = pre ? midX + touchHalf * 0.5 - colRes.u2 * scalePx * tauPre : midX + touchHalf * 0.5 + colRes.v2 * scalePx * tauAfter;
  }
  x1 = Math.max(trL + w1 * 0.5 + 10, Math.min(trR - w2 - w1 * 0.5 - 12, x1));
  x2 = Math.max(x1 + touchHalf, Math.min(trR - w2 * 0.5 - 10, x2));

  // Twin infrared photogates flashing when a glider flag interrupts the laser
  const gateL = midX - Math.round((trR - trL) * 0.23);
  const gateR = midX + Math.round((trR - trL) * 0.23);
  const trigL = Math.abs(x1 - gateL) < 12 || Math.abs(x2 - gateL) < 12;
  const trigR = Math.abs(x1 - gateR) < 12 || Math.abs(x2 - gateR) < 12;
  drawPhotogate(c, gateL, beamTop, trigL, '#38bdf8');
  drawPhotogate(c, gateR, beamTop, trigR, p.green);

  const c1 = '#38bdf8';
  const c2 = p.green;
  const glY = beamTop - 19;

  // Motion blur echoes behind moving gliders
  [1, 2].forEach(step => {
    const a = step === 1 ? 0.14 : 0.06;
    if (Math.abs(vel1) > 0.35) drawAirTrackGlider(c, x1 - vel1 * step * 2.2, glY, w1, 30, c1, '56,189,248', '', { hover: false, alpha: a });
    if (Math.abs(vel2) > 0.35) drawAirTrackGlider(c, x2 - vel2 * step * 2.2, glY, w2, 30, c2, '52,211,153', '', { hover: false, alpha: a });
  });

  // Mode-specific coupler / spring / dissipation FX
  const gapL = x1 + w1 * 0.5;
  const gapR = x2 - w2 * 0.5;
  const contactMidX = (gapL + gapR) * 0.5;
  if (S.k2Mode === 'a' && (gapR - gapL) < 38) {
    drawSpringCoil(c, gapL - 1, glY, gapR + 1, glY, 6, 6, inContact ? '#fbbf24' : '#94a3b8');
  } else if (S.k2Mode === 'b' && uPhase >= cStart + 0.04) {
    c.fillStyle = '#fb923c';
    c.beginPath();
    c.roundRect(Math.min(gapL, gapR) - 4, glY - 5, Math.abs(gapR - gapL) + 8, 10, 2);
    c.fill();
  } else if (S.k2Mode === 'c' && uPhase < cEnd + 0.06) {
    drawSpringCoil(c, gapL - 1, glY, gapR + 1, glY, 7, 6, '#fb7185');
  }

  // Impact ripple + inelastic heat/sound dissipation sparks
  if (uPhase >= cStart + 0.03 && uPhase <= cEnd + 0.16) {
    const rf = (uPhase - (cStart + 0.03)) / (cEnd - cStart + 0.13);
    const fxCol = S.k2Mode === 'a' ? '#fbbf24' : (S.k2Mode === 'b' ? '#fb923c' : '#fb7185');
    c.save();
    c.strokeStyle = fxCol;
    c.globalAlpha = Math.max(0, (1 - rf) * 0.68);
    c.lineWidth = 1.9;
    c.beginPath();
    c.arc(contactMidX, glY, 7 + rf * 30, 0, TAU);
    c.stroke();

    if (S.k2Mode === 'b' || S.k2Mode === 'c') {
      // Deterministic radiant energy/heat sparks
      for (let k = 0; k < 8; k++) {
        const ang = -Math.PI * 0.92 + (k / 7) * Math.PI * 0.84;
        const r0 = 8 + rf * 20;
        const r1 = r0 + (1 - rf) * 10;
        c.beginPath();
        c.moveTo(contactMidX + Math.cos(ang) * r0, glY + Math.sin(ang) * r0);
        c.lineTo(contactMidX + Math.cos(ang) * r1, glY + Math.sin(ang) * r1);
        c.stroke();
      }
    }
    c.restore();
  }

  // Draw metallic air-track gliders
  drawAirTrackGlider(c, x1, glY, w1, 30, c1, '56,189,248', `${colRes.M1.toFixed(1)}kg`, { massRatio: (colRes.M1 - 0.5) / 5.5 });
  drawAirTrackGlider(c, x2, glY, w2, 30, c2, '52,211,153', `${colRes.M2.toFixed(1)}kg`, { massRatio: (colRes.M2 - 0.5) / 5.5 });

  // Velocity vectors clamped cleanly inside benchRect
  const vecY = glY - 26;
  if (Math.abs(vel1) > 0.15) {
    drawVectorArrow(c, x1, vecY, x1 + Math.max(-56, Math.min(56, vel1 * 7.5)), vecY, c1, `${vel1.toFixed(1)} m/s`, {
      lw: 2.1, labelPos: 'above', pad: 8, bounds: benchRect, border: 'rgba(56,189,248,.38)'
    });
  }
  if (Math.abs(vel2) > 0.15) {
    drawVectorArrow(c, x2, vecY, x2 + Math.max(-56, Math.min(56, vel2 * 7.5)), vecY, c2, `${vel2.toFixed(1)} m/s`, {
      lw: 2.1, labelPos: 'above', pad: 8, bounds: benchRect, border: 'rgba(52,211,153,.38)'
    });
  }

  // Centre of Mass (COM) diamond indicator gliding smoothly along rail bottom
  const comX = (colRes.M1 * x1 + colRes.M2 * x2) / (colRes.M1 + colRes.M2);
  c.save();
  c.fillStyle = '#fbbf24';
  c.beginPath();
  c.moveTo(comX, beamTop + beamH + 2);
  c.lineTo(comX + 4.5, beamTop + beamH + 7);
  c.lineTo(comX, beamTop + beamH + 12);
  c.lineTo(comX - 4.5, beamTop + beamH + 7);
  c.closePath();
  c.fill();
  if (!compact) {
    c.fillStyle = 'rgba(251,191,36,.82)';
    c.font = `650 8.5px ${MONO}`;
    c.textAlign = 'center';
    c.fillText(T('k2CvCom'), comX, beamTop + beamH + 22);
  }
  c.restore();

  // Top-left bench title & Top-right live phase pill
  drawTagPill(c, benchRect.x + 10, benchRect.y + 13, T('k2CvAirTrack'), '#94a3b8', {
    anchor: 'left', fontSize: 8.5, h: 14, bg: 'rgba(13,15,20,.82)'
  });
  const phaseTxt = inContact ? (S.k2Mode === 'c' ? T('k2CvRecoil') : T('k2CvContact')) : (pre ? T('k2CvBefore') : T('k2CvAfter'));
  const phaseCol = inContact ? '#fbbf24' : (pre ? c1 : c2);
  drawTagPill(c, benchRect.x + benchRect.w - 10, benchRect.y + 13, phaseTxt, phaseCol, {
    anchor: 'right', fontSize: 8.8, h: 15, bg: 'rgba(13,15,20,.85)', border: 'rgba(255,255,255,.16)'
  });

  // Interactive Collision Timeline Scrubber along lower edge of bench
  const scW = Math.min(280, Math.round(benchRect.w * 0.48));
  const scX = midX - scW * 0.5;
  const scY = benchRect.y + benchRect.h - 15;
  geomK2.scrubRect = { x: scX - 8, y: scY - 12, w: scW + 16, h: 24, trackX: scX, trackW: scW };

  c.strokeStyle = 'rgba(148,163,184,.24)';
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(scX, scY);
  c.lineTo(scX + scW, scY);
  c.stroke();

  // Highlighted contact window on timeline
  c.strokeStyle = 'rgba(251,191,36,.52)';
  c.beginPath();
  c.moveTo(scX + scW * cStart, scY);
  c.lineTo(scX + scW * cEnd, scY);
  c.stroke();

  // Active progress fill & scrubber knob
  const knobX = scX + scW * uPhase;
  c.strokeStyle = phaseCol;
  c.beginPath();
  c.moveTo(scX, scY);
  c.lineTo(knobX, scY);
  c.stroke();
  fillGlowDot(c, knobX, scY, 4.2, phaseCol, 0.34, phaseCol, 1.8);

  if (!compact) {
    c.fillStyle = 'rgba(148,163,184,.68)';
    c.font = `600 8px ${MONO}`;
    c.textAlign = 'right';
    c.fillText(T('k2CvBefore'), scX - 10, scY + 3);
    c.textAlign = 'left';
    c.fillText(T('k2CvAfter'), scX + scW + 10, scY + 3);
  }
  c.restore();

  // Lower Compact 2-Column Conservation Telemetry (Zero Dead Space!)
  const cy = benchRect.y + benchRect.h + 10;
  const dashH = Math.max(106, botPad - cy);
  c.save();
  c.fillStyle = 'rgba(15,23,42,.44)';
  c.strokeStyle = 'rgba(148,163,184,.16)';
  c.lineWidth = 1;
  c.beginPath();
  c.roundRect(stageX, cy, stageW, dashH, 12);
  c.fill();
  c.stroke();

  const colGap = 22;
  const leftW = Math.round((stageW - 32 - colGap) * 0.5);
  const leftX = stageX + 16;
  const rightX = leftX + leftW + colGap;

  // Vertical column divider
  c.strokeStyle = 'rgba(148,163,184,.14)';
  c.beginPath();
  c.moveTo(leftX + leftW + colGap * 0.5, cy + 12);
  c.lineTo(leftX + leftW + colGap * 0.5, cy + dashH - 28);
  c.stroke();

  const rowGap = Math.min(46, Math.max(32, Math.round((dashH - 64) * 0.48)));
  const rowY1 = cy + 32;
  const rowY2 = rowY1 + rowGap;

  // Active phase soft highlight band on Before / After rows
  const hlRowY = pre ? rowY1 : rowY2;
  c.fillStyle = pre ? 'rgba(56,189,248,.07)' : 'rgba(52,211,153,.07)';
  c.beginPath();
  c.roundRect(stageX + 8, hlRowY - 5, stageW - 16, 28, 7);
  c.fill();

  // Left Column: Signed Momentum Conservation
  c.fillStyle = p.label;
  c.font = `650 9.5px ${MONO}`;
  c.textAlign = 'left';
  c.fillText(T('k2CvMomTitle'), leftX, cy + 19);

  const pScaleMax = Math.max(
    8,
    Math.abs(colRes.M1 * colRes.u1),
    Math.abs(colRes.M2 * colRes.u2),
    Math.abs(colRes.M1 * colRes.v1),
    Math.abs(colRes.M2 * colRes.v2),
    Math.abs(colRes.pBefore),
    12
  );
  const axisX = leftX + Math.round(leftW * 0.57);
  const barHalf = Math.max(32, leftW - (axisX - leftX) - 12);

  // Zero axis + Conserved Total Momentum dashed reference line
  c.strokeStyle = 'rgba(255,255,255,.24)';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(axisX, rowY1 - 4);
  c.lineTo(axisX, rowY2 + 22);
  c.stroke();

  const netX = axisX + Math.max(-barHalf, Math.min(barHalf, (colRes.pBefore / pScaleMax) * barHalf));
  c.strokeStyle = 'rgba(251,191,36,.52)';
  c.setLineDash([2, 3]);
  c.beginPath();
  c.moveTo(netX, rowY1 - 4);
  c.lineTo(netX, rowY2 + 22);
  c.stroke();
  c.setLineDash([]);

  const drawSignedRow = (ry, lbl, val1, val2, tot, isActive) => {
    c.fillStyle = isActive ? '#ffffff' : p.ink;
    c.font = `650 10px ${MONO}`;
    c.textAlign = 'left';
    c.fillText(lbl, leftX, ry + 7);
    c.fillStyle = isActive ? '#fbbf24' : p.muted;
    c.font = `600 9px ${MONO}`;
    c.fillText(`Σp = ${tot.toFixed(1)}`, leftX, ry + 19);
    const drawHalfBar = (val, rowY, col) => {
      const len = Math.max(2, Math.min(barHalf, (Math.abs(val) / pScaleMax) * barHalf));
      c.fillStyle = col;
      c.beginPath();
      c.roundRect(val >= 0 ? axisX : axisX - len, rowY, len, 7.5, 2);
      c.fill();
    };
    drawHalfBar(val1, ry, c1);
    drawHalfBar(val2, ry + 10, c2);
  };
  drawSignedRow(rowY1, T('k2CvBefore'), colRes.M1 * colRes.u1, colRes.M2 * colRes.u2, colRes.pBefore, pre);
  drawSignedRow(rowY2, T('k2CvAfter'), colRes.M1 * colRes.v1, colRes.M2 * colRes.v2, colRes.pAfter, !pre);

  // Right Column: Kinetic Energy Comparison
  c.fillStyle = p.label;
  c.font = `650 9.5px ${MONO}`;
  c.textAlign = 'left';
  c.fillText(T('k2CvKeTitle'), rightX, cy + 19);

  const ek1B = 0.5 * colRes.M1 * colRes.u1 * colRes.u1;
  const ek2B = 0.5 * colRes.M2 * colRes.u2 * colRes.u2;
  const ek1A = 0.5 * colRes.M1 * colRes.v1 * colRes.v1;
  const ek2A = 0.5 * colRes.M2 * colRes.v2 * colRes.v2;
  const ekMax = Math.max(12, colRes.ekBefore, colRes.ekAfter);
  const ekBarX = rightX + (compact ? 64 : 78);
  const ekBarW = Math.max(48, leftW - (ekBarX - rightX) - 6);

  const drawEkRow = (ry, lbl, e1, e2, loss, isActive) => {
    c.fillStyle = isActive ? '#ffffff' : p.ink;
    c.font = `650 10px ${MONO}`;
    c.textAlign = 'left';
    c.fillText(lbl, rightX, ry + 7);
    c.fillStyle = isActive ? p.wave : p.muted;
    c.font = `600 9px ${MONO}`;
    c.fillText(`${(e1 + e2).toFixed(1)} J`, rightX, ry + 19);

    c.fillStyle = 'rgba(255,255,255,.06)';
    c.beginPath();
    c.roundRect(ekBarX, ry + 2, ekBarW, 13, 3);
    c.fill();

    const wA = (e1 / ekMax) * ekBarW;
    const wB = (e2 / ekMax) * ekBarW;
    const wLoss = (Math.max(0, loss) / ekMax) * ekBarW;
    if (wA > 0.5) { c.fillStyle = c1; c.fillRect(ekBarX, ry + 2, wA, 13); }
    if (wB > 0.5) { c.fillStyle = c2; c.fillRect(ekBarX + wA, ry + 2, wB, 13); }
    if (wLoss > 1.5) {
      drawHatchRect(c, ekBarX + wA + wB, ry + 2, Math.min(ekBarW - wA - wB, wLoss), 13, 'rgba(251,146,60,.75)');
    }
  };
  drawEkRow(rowY1, 'Eₖ(i)', ek1B, ek2B, 0, pre);
  drawEkRow(rowY2, 'Eₖ(f)', ek1A, ek2A, Math.max(0, colRes.ekBefore - colRes.ekAfter), !pre);

  // Compact Legend Row (only when space allows)
  const legY = rowY2 + 30;
  if (legY < cy + dashH - 26) {
    c.fillStyle = c1; c.fillRect(leftX, legY, 9, 4);
    c.fillStyle = p.muted; c.font = `600 8.8px ${MONO}`; c.textAlign = 'left';
    c.fillText(T('k2CvCart1'), leftX + 13, legY + 4);
    c.fillStyle = c2; c.fillRect(leftX + 102, legY, 9, 4);
    c.fillStyle = p.muted;
    c.fillText(T('k2CvCart2'), leftX + 115, legY + 4);

    const dEk = colRes.ekAfter - colRes.ekBefore;
    const keNote = S.k2Mode === 'a' ? T('k2CvKeCons') : (S.k2Mode === 'b' ? T('k2CvKeLost') : T('k2CvKeGain'));
    c.fillStyle = S.k2Mode === 'b' ? '#fb923c' : p.muted;
    c.fillText(`ΔEₖ = ${dEk >= 0 ? '+' : ''}${dEk.toFixed(1)} J  (${keNote})`, rightX, legY + 4);
  }

  // Conservation Identity Footer
  let footerTxt = '';
  let footerCol = p.green;
  if (S.k2Mode === 'a') {
    footerTxt = APP.lang === 'zh'
      ? `完全弹性相对速度恒等式：u₁ − u₂ = ${colRes.relApproach.toFixed(2)} m/s   =   v₂ − v₁ = ${colRes.relSep.toFixed(2)} m/s`
      : `Elastic Relative Speed:  u₁ − u₂ = ${colRes.relApproach.toFixed(2)} m/s   =   v₂ − v₁ = ${colRes.relSep.toFixed(2)} m/s`;
  } else if (S.k2Mode === 'b') {
    const loss = Math.max(0, colRes.ekBefore - colRes.ekAfter);
    footerTxt = APP.lang === 'zh'
      ? `非弹性粘连：共同速度 v = ${colRes.v1.toFixed(2)} m/s  ·  损耗动能 ${loss.toFixed(1)} J 转化为热能与声能`
      : `Inelastic Coalesce: common v = ${colRes.v1.toFixed(2)} m/s  ·  ${loss.toFixed(1)} J converted to heat & sound`;
    footerCol = '#fb923c';
  } else {
    footerTxt = APP.lang === 'zh'
      ? `反冲动量守恒：m₁v₁ + m₂v₂ = ${(colRes.M1 * colRes.v1).toFixed(1)} + ${(colRes.M2 * colRes.v2).toFixed(1)} = 0.0 kg m/s`
      : `Recoil Identity:  m₁v₁ + m₂v₂ = ${(colRes.M1 * colRes.v1).toFixed(1)} + ${(colRes.M2 * colRes.v2).toFixed(1)} = 0.0 kg m/s`;
    footerCol = '#fb7185';
  }
  c.fillStyle = footerCol;
  c.font = `650 9.5px ${MONO}`;
  c.textAlign = 'center';
  c.fillText(footerTxt, midX, cy + dashH - 10);
  c.restore();
}

export function bindDragK2() {
  const cv = canvases.k2;
  if (!cv) return;

  const apply = x => {
    if (dragModeK2 === 'scrub' && geomK2.scrubRect) {
      const sr = geomK2.scrubRect;
      const frac = Math.max(0, Math.min(0.995, (x - sr.trackX) / Math.max(40, sr.trackW)));
      if (M.k2) M.k2.phase = frac;
      setDynPill('k2', `${Math.round(frac * 100)}%`, true);
      return;
    }
    if (dragModeK2 === 'impTime' && geomK2.impStageRect) {
      const sr = geomK2.impStageRect;
      const frac = Math.max(0, Math.min(0.995, (x - sr.x) / Math.max(60, sr.w)));
      const nextT = Math.round(frac * 120) / 100;
      if (M.k2) M.k2.impTime = nextT;
      setDynPill('k2', `t = ${nextT.toFixed(2)} s`, true);
      return;
    }
    if (!geomK2.plotRect) return;
    const pr = geomK2.plotRect;
    const frac = Math.max(0, Math.min(1, (x - pr.x) / Math.max(60, pr.w)));
    if (S.viewK2 === 'terminal') {
      const nextT = Math.round(frac * 32) / 2;
      if (nextT !== S.k2T) {
        S.k2T = nextT;
        if (SP.k2T) { SP.k2T.x = nextT; SP.k2T.v = 0; }
        const el = document.getElementById('sk2t');
        if (el) { el.value = nextT.toFixed(1); paintSlider(el); }
        SFX.tick(820 + frac * 220);
        hooks.upd?.('k2');
        setDynPill('k2', `t = ${nextT.toFixed(1)} s`, true);
      }
    } else if (S.viewK2 === 'impulse') {
      const nextDt = Math.max(0.05, Math.min(1.0, Math.round((0.05 + frac * 0.95) * 20) / 20));
      if (nextDt !== S.k2Dt) {
        S.k2Dt = nextDt;
        const el = document.getElementById('sk2dt');
        if (el) { el.value = nextDt.toFixed(2); paintSlider(el); }
        SFX.tick(820 + frac * 220);
        hooks.upd?.('k2');
        setDynPill('k2', `Δt = ${nextDt.toFixed(2)} s`, true);
      }
    }
  };

  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (S.viewK2 === 'collision' && geomK2.scrubRect) {
      const sr = geomK2.scrubRect;
      if (x >= sr.x && x <= sr.x + sr.w && y >= sr.y && y <= sr.y + sr.h) {
        dragK2 = true;
        dragModeK2 = 'scrub';
        cv.setPointerCapture(e.pointerId);
        apply(x);
      }
      return;
    }
    if (S.viewK2 === 'impulse' && geomK2.impStageRect) {
      const sr = geomK2.impStageRect;
      if (x >= sr.x && x <= sr.x + sr.w && y >= sr.y && y <= sr.y + sr.h) {
        dragK2 = true;
        dragModeK2 = 'impTime';
        cv.setPointerCapture(e.pointerId);
        apply(x);
        return;
      }
    }
    if (!geomK2.plotRect) return;
    dragK2 = true;
    dragModeK2 = 'plot';
    cv.setPointerCapture(e.pointerId);
    apply(x);
  });

  cv.addEventListener('pointermove', e => {
    if (APP.activeMod !== 'k2') return;
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (S.viewK2 === 'collision') {
      const sr = geomK2.scrubRect;
      const overScrub = sr && x >= sr.x && x <= sr.x + sr.w && y >= sr.y && y <= sr.y + sr.h;
      cv.style.cursor = (dragK2 || overScrub) ? 'ew-resize' : 'default';
    } else {
      cv.style.cursor = 'ew-resize';
    }
    if (!dragK2) return;
    apply(x);
  });

  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => {
    if (dragK2) {
      dragK2 = false;
      refreshDynDefault('k2');
    }
  }));
}
