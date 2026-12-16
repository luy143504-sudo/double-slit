/* ==========================================================================
   CIE AS Physics (9702, Topic 2.1 + 1.4) — Kinematics & 2D Projectiles
   Linked s–t/v–t/a–t (Geometric Area), Orthogonal Vector Projectile & Free Fall
   ========================================================================== */

import { MONO, TAU } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, V, canvases, hooks } from '../../core/state.js';
import { pal } from '../../render/palette.js';
import { drawGrid, drawVRuler, strokeGlow, fillGlowDot } from '../../render/instruments.js';
import { drawPlotAxes, drawAreaShade, drawCurve, mapX, mapY } from '../../render/graph-kit.js';
import { drawVectorArrow, drawAngleArc, drawTagPill } from '../../render/mechanics-kit.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { paintSlider } from '../../ui/sliders.js';
import { setDynPill, refreshDynDefault } from '../../ui/dyn-pill.js';
import { MECH_G } from './config.js';

export function calcSUVAT(u, a, t) {
  const v = u + a * t;
  const s = u * t + 0.5 * a * t * t;
  return { v, s };
}

export function calcProjectile(u, angDeg, t) {
  const rad = (angDeg * Math.PI) / 180;
  const speed = Math.max(0, u);
  const ux = speed * Math.cos(rad);
  const uy = speed * Math.sin(rad);
  const tFlight = uy > 0 ? (2 * uy) / MECH_G : 0;
  const range = ux * tFlight;
  const hMax = (uy * uy) / (2 * MECH_G);
  const tCur = Math.max(0, Math.min(t, Math.max(0.01, tFlight)));
  const x = ux * tCur;
  const y = Math.max(0, uy * tCur - 0.5 * MECH_G * tCur * tCur);
  const vx = ux;
  const vy = uy - MECH_G * tCur;
  return { ux, uy, tFlight, range, hMax, tCur, x, y, vx, vy, rad };
}

export function sampleDragProjectile(u, angDeg) {
  const rad = (angDeg * Math.PI) / 180;
  const speed = Math.max(0, u);
  let vx = speed * Math.cos(rad);
  let vy = speed * Math.sin(rad);
  let x = 0, y = 0;
  const dt = 0.025;
  const k = 0.042;
  const pts = [[0, 0]];
  for (let step = 0; step < 300; step++) {
    const sp = Math.hypot(vx, vy);
    vx -= k * sp * vx * dt * 0.14;
    vy -= (MECH_G + k * sp * vy * 0.14) * dt;
    x += vx * dt;
    y += vy * dt;
    if (y < 0 && step > 1) {
      pts.push([x, 0]);
      break;
    }
    pts.push([x, y]);
  }
  return pts;
}

let geomK1 = { plotRect: null, projRect: null, origin: null };

export function dk1(dt = 0) {
  const modState = M.k1 || (M.k1 = { run: true, t: 0, phase: 0 });
  if (modState.phase === undefined) modState.phase = 0;

  if (dt > 0 && modState.run) {
    modState.phase += dt * 0.45;
  }

  const u = V('k1U');
  const a = V('k1A');
  const ang = V('k1Ang');
  const t = Math.max(0, V('k1T'));

  const v = ensureCanvas('k1');
  if (!v) return;
  const { ctx: c, w, h } = v;
  c.clearRect(0, 0, w, h);
  const p = pal('k1');
  drawGrid(c, w, h, p, 40);

  const compact = w < 460 || h < 260;
  const topPad = compact ? 52 : 68;
  const botPad = h - (compact ? 24 : 32);
  geomK1.plotRect = null;
  geomK1.projRect = null;
  geomK1.origin = null;

  /* --- VIEW 3: FREE FALL & VERTICAL THROW --- */
  if (S.viewK1 === 'drop') {
    const splitX = w > 540 ? Math.round(w * 0.34) : w;
    const trX = compact ? 132 : Math.round(splitX * 0.58);
    const ty0 = topPad + 16;
    const ty1 = botPad - 18;
    const hScaleMax = 28.0;
    const mapAlt = yM => ty1 - Math.max(0, Math.min(1, yM / hScaleMax)) * (ty1 - ty0);

    drawVRuler(c, Math.max(46, trX - 78), ty0, ty1, 0, hScaleMax, 7, 2, p, true);
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(trX, ty0); c.lineTo(trX, ty1); c.stroke();
    c.fillStyle = p.ruler; c.fillRect(trX - 42, ty1, 84, 3);

    const uDrop = Math.max(0, u);
    const tEnd = uDrop > 0.5 ? (2 * uDrop) / MECH_G : Math.sqrt((2 * 25) / MECH_G);
    const tCur = Math.min(t, Math.max(0.2, tEnd));
    const yCur = uDrop > 0.5
      ? Math.max(0, uDrop * tCur - 0.5 * MECH_G * tCur * tCur)
      : Math.max(0, 25 - 0.5 * MECH_G * tCur * tCur);
    const vCur = uDrop > 0.5 ? uDrop - MECH_G * tCur : -MECH_G * tCur;

    // Strobe flashes every 0.4 s
    for (let ts = 0; ts <= tCur + 1e-4; ts += 0.4) {
      const ys = uDrop > 0.5
        ? Math.max(0, uDrop * ts - 0.5 * MECH_G * ts * ts)
        : Math.max(0, 25 - 0.5 * MECH_G * ts * ts);
      fillGlowDot(c, trX, mapAlt(ys), 3.0, 'rgba(242,241,238,.45)', 0.14, p.wave, 1.4);
    }

    const ballY = mapAlt(yCur);
    const dropBounds = { x: 6, y: topPad + 4, w: splitX - 12, h: botPad - topPad - 8 };
    fillGlowDot(c, trX, ballY, 7.2, p.wave, 0.30, p.wave, 2.2);
    drawVectorArrow(c, trX + 14, ballY, trX + 14, ballY + 26, '#fb7185', 'g = 9.81', {
      lw: 2.0, labelPos: 'right', pad: 8, bounds: dropBounds, border: 'rgba(251,113,133,.38)'
    });
    if (Math.abs(vCur) > 0.4) {
      const vLen = Math.max(-42, Math.min(42, -vCur * 1.8));
      const vTxt = `v = ${vCur < 0 ? '−' : ''}${Math.abs(vCur).toFixed(1)}`;
      drawVectorArrow(c, trX - 14, ballY, trX - 14, ballY + vLen, p.green, vTxt, {
        lw: 2.0, labelPos: 'left', pad: 8, bounds: dropBounds, border: 'rgba(52,211,153,.38)'
      });
    }

    if (w > 540) {
      const rect = { x: splitX + 36, y: topPad + 16, w: w - splitX - 64, h: Math.max(100, botPad - topPad - 38) };
      geomK1.plotRect = rect;
      drawPlotAxes(c, rect, { min: 0, max: 5.0, major: 1.0, unit: 's' }, { min: -25, max: 25, major: 10 }, p, {
        title: 'v–t Graph (Gradient = −9.81 m s⁻² · Zero v @ Apex)'
      });
      if (S.ghost.k1) {
        const gu = Math.max(0, S.ghost.k1.k1U);
        drawCurve(c, rect, 0, 5.0, -25, 25, tt => (gu > 0.5 ? gu - MECH_G * tt : -MECH_G * tt), {
          col: 'rgba(242,230,208,.5)', lw: 1.8, dash: [5, 4], glow: false, clamp: true
        });
      }
      drawCurve(c, rect, 0, 5.0, -25, 25, tt => (uDrop > 0.5 ? uDrop - MECH_G * tt : -MECH_G * tt), {
        col: p.wave, lw: 2.6, glow: true, clamp: true
      });
      const px = mapX(rect, Math.min(5.0, tCur), 0, 5.0);
      const py = mapY(rect, Math.max(-25, Math.min(25, vCur)), -25, 25);
      fillGlowDot(c, px, py, 4.8, p.green, 0.28, p.green, 2.0);
      if (uDrop > 0.5 && uDrop / MECH_G <= 5.0) {
        const ax = mapX(rect, uDrop / MECH_G, 0, 5.0);
        const ay = mapY(rect, 0, -25, 25);
        fillGlowDot(c, ax, ay, 4.2, '#fbbf24', 0.25, '#fbbf24', 1.8);
        c.fillStyle = '#fbbf24'; c.font = `650 9.5px ${MONO}`; c.textAlign = 'left';
        c.fillText('Apex: v=0, a=−g', Math.min(rect.x + rect.w - 92, ax + 6), ay - 8);
      }
    }
    return;
  }

  /* --- VIEW 2: 2D PROJECTILE & 1.4 VECTOR DECOMPOSITION --- */
  if (S.viewK1 === 'projectile') {
    const rect = { x: compact ? 46 : 64, y: topPad + 16, w: Math.max(120, w - (compact ? 68 : 96)), h: Math.max(100, botPad - topPad - 38) };
    geomK1.projRect = rect;
    const speed = Math.max(4, u);
    const pr = calcProjectile(speed, ang, t);
    const xMax = 100, yMax = 50;
    geomK1.origin = { x: rect.x, y: rect.y + rect.h };

    drawPlotAxes(c, rect, { min: 0, max: xMax, major: 20, unit: 'm' }, { min: 0, max: yMax, major: 10 }, p, {
      title: '2D Projectile (Topic 1.4 Orthogonal Velocity Components)'
    });

    if (S.ghost.k1) {
      const gSp = Math.max(4, S.ghost.k1.k1U);
      const gAng = S.ghost.k1.k1Ang;
      drawCurve(c, rect, 0, xMax, 0, yMax, xx => {
        const tt = xx / Math.max(0.5, gSp * Math.cos((gAng * Math.PI) / 180));
        const yy = gSp * Math.sin((gAng * Math.PI) / 180) * tt - 0.5 * MECH_G * tt * tt;
        return yy >= -0.2 ? Math.max(0, yy) : NaN;
      }, { col: 'rgba(242,230,208,.5)', lw: 1.8, dash: [5, 4], glow: false, clamp: true });
    }

    // Ideal parabolic curve
    drawCurve(c, rect, 0, xMax, 0, yMax, xx => {
      const tt = xx / Math.max(0.5, pr.ux);
      const yy = pr.uy * tt - 0.5 * MECH_G * tt * tt;
      return yy >= -0.2 ? Math.max(0, yy) : NaN;
    }, { col: p.wave, lw: 2.6, glow: true, clamp: true });

    // Qualitative Air Drag comparison (Mode b)
    if (S.k1Mode === 'b') {
      const dPts = sampleDragProjectile(speed, ang);
      c.save();
      c.strokeStyle = '#fb7185'; c.lineWidth = 2.0; c.setLineDash([5, 4]);
      c.beginPath();
      dPts.forEach(([dx, dy], idx) => {
        const px = mapX(rect, Math.min(xMax, dx), 0, xMax);
        const py = mapY(rect, Math.max(0, Math.min(yMax, dy)), 0, yMax);
        if (idx === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      });
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#fb7185'; c.font = `600 9.5px ${MONO}`; c.textAlign = 'right';
      c.fillText('--- With Air Drag (Shorter R, Asymmetric)', rect.x + rect.w - 6, rect.y + 14);
      c.restore();
    }

    drawAngleArc(c, rect.x, rect.y + rect.h, 30, 0, -pr.rad, '#fbbf24', `${Math.round(ang)}°`);

    if (pr.tFlight > 0.1) {
      const animT = ((modState.phase % 1) + 1) % 1 * pr.tFlight;
      const ax = mapX(rect, Math.min(xMax, pr.ux * animT), 0, xMax);
      const ay = mapY(rect, Math.max(0, Math.min(yMax, pr.uy * animT - 0.5 * MECH_G * animT * animT)), 0, yMax);
      fillGlowDot(c, ax, ay, 3.2, p.wave, 0.22, p.wave, 1.6);
    }

    const px = mapX(rect, Math.min(xMax, pr.x), 0, xMax);
    const py = mapY(rect, Math.max(0, Math.min(yMax, pr.y)), 0, yMax);
    const maxArrowPx = Math.min(rect.w * 0.28, rect.h * 0.36);
    const vScale = Math.min(2.2, maxArrowPx / Math.max(Math.abs(pr.vx), Math.abs(pr.vy), 1));
    const vxPx = pr.vx * vScale;
    const vyPx = pr.vy * vScale;
    const tipX = px + vxPx;
    const tipY = py - vyPx;

    if (Math.abs(vyPx) > 4) {
      c.save();
      c.strokeStyle = 'rgba(148,163,184,.28)';
      c.lineWidth = 1.1;
      c.setLineDash([2, 3]);
      c.beginPath();
      c.moveTo(tipX, py);
      c.lineTo(tipX, tipY);
      c.lineTo(px, tipY);
      c.stroke();
      c.restore();
    }

    drawVectorArrow(c, px, py, tipX, py, '#38bdf8', '', { lw: 2.0, dash: [4, 3] });
    if (Math.abs(pr.vy) > 0.4) {
      drawVectorArrow(c, px, py, px, tipY, '#fbbf24', '', { lw: 2.0, dash: [4, 3] });
    }
    drawVectorArrow(c, px, py, tipX, tipY, p.green, '', { lw: 2.5 });
    fillGlowDot(c, px, py, 5.0, '#ffffff', 0.28, p.wave, 2.2);

    const bounds = { x: rect.x + 4, y: rect.y + 18, w: rect.w - 8, h: rect.h - 22 };
    const goingDown = pr.vy < 0;
    const clampRect = r => ({
      ...r,
      x: Math.max(bounds.x, Math.min(bounds.x + Math.max(0, bounds.w - r.w), r.x)),
      y: Math.max(bounds.y, Math.min(bounds.y + Math.max(0, bounds.h - r.h), r.y))
    });
    const makeSpec = (x, y, text, col, anchor, border) => {
      c.save();
      c.font = `650 10px ${MONO}`;
      const tw = Math.ceil(c.measureText(text).width + 10);
      c.restore();
      const hPill = 16;
      const rx = anchor === 'left' ? x : anchor === 'right' ? x - tw : x - tw / 2;
      return clampRect({ x: rx, y: y - hPill / 2, w: tw, h: hPill, text, col, border });
    };

    const pills = [
      makeSpec(px + vxPx * 0.55, goingDown ? py - 18 : py + 18, `vₓ = ${pr.vx.toFixed(1)}`, '#38bdf8', 'center', 'rgba(56,189,248,.42)')
    ];
    if (Math.abs(pr.vy) > 0.4) {
      const vyLabel = `vᵧ = ${pr.vy < 0 ? '−' : ''}${Math.abs(pr.vy).toFixed(1)}`;
      if (px - rect.x < 86) {
        pills.push(makeSpec(px + 10, tipY - 10, vyLabel, '#fbbf24', 'left', 'rgba(251,191,36,.42)'));
      } else {
        const yOff = Math.abs(vyPx) < 22 ? (goingDown ? 12 : -12) : 0;
        pills.push(makeSpec(px - 12, py - vyPx * 0.5 + yOff, vyLabel, '#fbbf24', 'right', 'rgba(251,191,36,.42)'));
      }
    }
    if (Math.abs(pr.vy) > 1.2) {
      const vMag = Math.hypot(pr.vx, pr.vy);
      pills.push(makeSpec(tipX + 8, tipY + (goingDown ? 10 : -10), `v = ${vMag.toFixed(1)}`, p.green, 'left', 'rgba(52,211,153,.45)'));
    }

    const keepOut = { x: px - 11, y: py - 11, w: 22, h: 22 };
    const overlaps = (a, b, gap = 3) => !(a.x + a.w + gap <= b.x || b.x + b.w + gap <= a.x || a.y + a.h + gap <= b.y || b.y + b.h + gap <= a.y);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < pills.length; i++) {
        if (overlaps(pills[i], keepOut, 2)) {
          const upY = keepOut.y - pills[i].h - 3;
          const dnY = keepOut.y + keepOut.h + 3;
          const moveUp = Math.abs(upY - pills[i].y) <= Math.abs(dnY - pills[i].y) && upY >= bounds.y;
          pills[i] = clampRect({ ...pills[i], y: moveUp ? upY : dnY });
        }
        for (let j = 0; j < i; j++) {
          if (overlaps(pills[i], pills[j], 3)) {
            const dnY = pills[j].y + pills[j].h + 4;
            const upY = pills[j].y - pills[i].h - 4;
            const canDn = dnY + pills[i].h <= bounds.y + bounds.h;
            const canUp = upY >= bounds.y;
            const targetY = (pills[i].y >= pills[j].y && canDn) || !canUp ? dnY : upY;
            pills[i] = clampRect({ ...pills[i], y: targetY });
          }
        }
      }
    }

    pills.forEach(item => {
      drawTagPill(c, item.x + item.w / 2, item.y + item.h / 2, item.text, item.col, {
        anchor: 'center', fontSize: 10, border: item.border, bounds
      });
    });
    return;
  }

  /* --- VIEW 1: LINKED s-t, v-t, a-t TRIPLE GRAPHS (FIXED AXES) --- */
  const padL = compact ? 48 : 66;
  const padR = compact ? 20 : 34;
  const gw = Math.max(120, w - padL - padR);
  const gapY = compact ? 18 : 24;
  const totalH = Math.max(180, botPad - topPad - 12);
  const gh = Math.floor((totalH - gapY * 2) / 3);
  const tMax = 6.0;
  geomK1.plotRect = { x: padL, y: topPad + 6, w: gw, h: totalH };

  const specs = [
    { title: 's (m)  [Gradient = v]', yMin: -60, yMax: 140, maj: 60, fn: (uu, aa, tt) => uu * tt + 0.5 * aa * tt * tt, col: p.wave, shade: false },
    { title: 'v (m s⁻¹)  [Gradient = a · Shaded Area = s]', yMin: -25, yMax: 45, maj: 20, fn: (uu, aa, tt) => uu + aa * tt, col: p.green, shade: true },
    { title: 'a (m s⁻²)  [Constant Uniform Acceleration]', yMin: -12, yMax: 12, maj: 6, fn: (uu, aa) => aa, col: '#fbbf24', shade: false }
  ];

  specs.forEach((sp, idx) => {
    const rect = { x: padL, y: topPad + 6 + idx * (gh + gapY), w: gw, h: gh };
    drawPlotAxes(c, rect, { min: 0, max: tMax, major: 1.5, unit: idx === 2 ? 's' : '' }, { min: sp.yMin, max: sp.yMax, major: sp.maj }, p, {
      title: sp.title
    });

    if (sp.shade && t > 0.05) {
      const areaRect = { x: rect.x, y: rect.y, w: (Math.min(tMax, t) / tMax) * rect.w, h: rect.h };
      drawAreaShade(c, areaRect, 0, Math.min(tMax, t), sp.yMin, sp.yMax, tt => sp.fn(u, a, tt), '52,211,153', 0.24, 0);
    }

    if (S.ghost.k1) {
      drawCurve(c, rect, 0, tMax, sp.yMin, sp.yMax, tt => sp.fn(S.ghost.k1.k1U, S.ghost.k1.k1A, tt), {
        col: 'rgba(242,230,208,.48)', lw: 1.6, dash: [4, 4], glow: false, clamp: true
      });
    }

    drawCurve(c, rect, 0, tMax, sp.yMin, sp.yMax, tt => sp.fn(u, a, tt), {
      col: sp.col, lw: 2.4, glow: true, clamp: true
    });

    const curT = Math.min(tMax, t);
    const valY = sp.fn(u, a, curT);
    const px = mapX(rect, curT, 0, tMax);
    const py = mapY(rect, Math.max(sp.yMin, Math.min(sp.yMax, valY)), sp.yMin, sp.yMax);

    c.strokeStyle = 'rgba(255,255,255,.24)'; c.setLineDash([3, 3]);
    c.beginPath(); c.moveTo(px, rect.y); c.lineTo(px, rect.y + rect.h); c.stroke();
    c.setLineDash([]);
    fillGlowDot(c, px, py, 4.2, sp.col, 0.28, sp.col, 2.0);
    const valTxt = `${valY < 0 ? '−' : ''}${Math.abs(valY).toFixed(1)}`;
    drawTagPill(c, px + 8, py - 10, valTxt, sp.col, {
      anchor: 'left',
      fontSize: 9.5,
      h: 15,
      bounds: { x: rect.x + 4, y: rect.y + 14, w: rect.w - 8, h: rect.h - 16 },
      border: 'rgba(255,255,255,.14)'
    });
  });
}

let dragK1 = false;
export function bindDragK1() {
  const cv = canvases.k1;
  if (!cv) return;
  const apply = (x, y) => {
    if (S.viewK1 === 'projectile' && geomK1.origin && geomK1.projRect) {
      const dx = x - geomK1.origin.x;
      const dy = geomK1.origin.y - y;
      if (Math.hypot(dx, dy) < 110 && dx > 4 && dy > 4) {
        const nextAng = Math.max(5, Math.min(85, Math.round((Math.atan2(dy, dx) * 180) / Math.PI)));
        const nextU = Math.max(6, Math.min(30, Math.round((Math.hypot(dx, dy) / 3.8) * 2) / 2));
        S.k1Ang = nextAng;
        S.k1U = nextU;
        const eA = document.getElementById('sk1ang');
        const eU = document.getElementById('sk1u');
        if (eA) { eA.value = String(nextAng); paintSlider(eA); }
        if (eU) { eU.value = nextU.toFixed(1); paintSlider(eU); }
        SFX.tick(880);
        hooks.upd?.('k1');
        setDynPill('k1', `u = ${nextU.toFixed(1)} m/s @ ${nextAng}°`, true);
        return;
      }
      const pr = geomK1.projRect;
      const tFlight = Math.max(0.5, calcProjectile(Math.max(4, V('k1U')), V('k1Ang'), 0).tFlight);
      const frac = Math.max(0, Math.min(1, (x - pr.x) / Math.max(60, pr.w)));
      const nextT = Math.round(frac * tFlight * 10) / 10;
      S.k1T = nextT;
      const eT = document.getElementById('sk1t');
      if (eT) { eT.value = nextT.toFixed(1); paintSlider(eT); }
      SFX.tick(820 + frac * 220);
      hooks.upd?.('k1');
      setDynPill('k1', `t = ${nextT.toFixed(1)} s`, true);
      return;
    }

    if (geomK1.plotRect) {
      const r = geomK1.plotRect;
      const tMax = S.viewK1 === 'drop' ? 4.4 : 6.0;
      const frac = Math.max(0, Math.min(1, (x - r.x) / Math.max(60, r.w)));
      const nextT = Math.round(frac * tMax * 10) / 10;
      if (nextT !== S.k1T) {
        S.k1T = nextT;
        const eT = document.getElementById('sk1t');
        if (eT) { eT.value = nextT.toFixed(1); paintSlider(eT); }
        SFX.tick(820 + frac * 220);
        hooks.upd?.('k1');
        setDynPill('k1', `t = ${nextT.toFixed(1)} s`, true);
      }
    }
  };
  cv.addEventListener('pointerdown', e => {
    dragK1 = true;
    cv.setPointerCapture(e.pointerId);
    const r = cv.getBoundingClientRect();
    apply(e.clientX - r.left, e.clientY - r.top);
  });
  cv.addEventListener('pointermove', e => {
    if (APP.activeMod !== 'k1') return;
    cv.style.cursor = S.viewK1 === 'projectile' ? 'crosshair' : 'ew-resize';
    if (!dragK1) return;
    const r = cv.getBoundingClientRect();
    apply(e.clientX - r.left, e.clientY - r.top);
  });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => {
    if (dragK1) { dragK1 = false; refreshDynDefault('k1'); }
  }));
}
