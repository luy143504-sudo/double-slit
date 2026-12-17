/* ==========================================================================
   CIE AS Physics (9702, Topic 1.4 & 4.1–4.2) — Equilibrium, Moments & Couples
   Beam Balance Bench, Torque of a Couple (Pivot-Invariant), & 3-Force Vector Triangle
   ========================================================================== */

import { MONO, TAU } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, V, canvases, hooks } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { pal } from '../../render/palette.js';
import { drawGrid, fillGlowDot } from '../../render/instruments.js';
import { drawVectorArrow, drawPivot, drawAngleArc, drawTagPill } from '../../render/mechanics-kit.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { paintSlider } from '../../ui/sliders.js';
import { setDynPill, refreshDynDefault } from '../../ui/dyn-pill.js';

export function calcBeamMoments(f1, d1, f2, d2, angDeg = 90) {
  const rad = (angDeg * Math.PI) / 180;
  const sinT = Math.sin(rad);
  const dPerp2 = d2 * sinT;
  const mAcw = f1 * d1;
  const mCw = f2 * dPerp2;
  const netM = mCw - mAcw; // positive = clockwise tilt
  const reaction = f1 + f2 * sinT;
  const balanced = Math.abs(netM) <= 0.35;
  return { mAcw, mCw, netM, dPerp2, reaction, balanced, sinT };
}

export function calcThreeForces(W, th1Deg, th2Deg, perturb = 0) {
  const a1 = (th1Deg * Math.PI) / 180;
  const a2 = (th2Deg * Math.PI) / 180;
  const denom = Math.sin(a1 + a2);
  const safeDen = Math.max(0.12, denom);
  const T1 = (W * Math.cos(a2)) / safeDen;
  const T2eq = (W * Math.cos(a1)) / safeDen;
  const T2 = Math.max(1, T2eq * (1 + perturb));
  // Vector components (x right, y up): T1 = (-T1 cos a1, T1 sin a1), T2 = (T2 cos a2, T2 sin a2), W = (0, -W)
  const rx = T2 * Math.cos(a2) - T1 * Math.cos(a1);
  const ry = T1 * Math.sin(a1) + T2 * Math.sin(a2) - W;
  const R = Math.hypot(rx, ry);
  return { T1, T2, T2eq, rx, ry, R, balanced: R < 0.35, a1, a2 };
}

let geomK3 = {
  beamPivotX: 0, beamPivotY: 0, beamPxPerM: 120,
  f1X: 0, f2X: 0, beamRect: null,
  knotX: 0, knotY: 0, triLeftRect: null
};
let dragK3 = null;

export function dk3(dt = 0) {
  const modState = M.k3 || (M.k3 = { run: true, t: 0, phase: 0, rot: 0, tilt: 0 });
  if (modState.rot === undefined) modState.rot = 0;
  if (modState.tilt === undefined) modState.tilt = 0;

  const f1 = V('k3F1');
  const d1 = V('k3D1');
  const f2 = V('k3F2');
  const d2 = V('k3D2');
  const ang = V('k3Ang');
  const offPivot = V('k3Off');
  const th1 = V('k3Th1');
  const th2 = V('k3Th2');

  const v = ensureCanvas('k3');
  if (!v) return;
  const { ctx: c, w, h } = v;
  c.clearRect(0, 0, w, h);
  const p = pal('k3');
  drawGrid(c, w, h, p, 40);

  const compact = w < 460 || h < 260;
  const topPad = compact ? 50 : 66;
  const botPad = h - (compact ? 22 : 28);

  /* ==========================================================================
     VIEW 3: THREE COPLANAR FORCES & CLOSED VECTOR TRIANGLE (Topic 1.4 + 4.2)
     ========================================================================== */
  if (S.viewK3 === 'triangle') {
    const perturb = S.k3Mode === 'b' ? 0.38 : 0;
    const tf = calcThreeForces(f1, th1, th2, perturb);

    const hasRight = w > 520;
    const splitX = hasRight ? Math.round(w * 0.50) : w;
    const leftRect = {
      x: compact ? 14 : 26,
      y: topPad + 8,
      w: Math.max(180, splitX - (compact ? 28 : 36)),
      h: Math.max(160, botPad - topPad - 16)
    };
    geomK3.triLeftRect = leftRect;

    // Left Chamber: Suspended Mass Rig with Ceiling Anchors & Spring Scales
    c.save();
    const bgL = c.createLinearGradient(0, leftRect.y, 0, leftRect.y + leftRect.h);
    bgL.addColorStop(0, 'rgba(15,23,42,.52)');
    bgL.addColorStop(1, 'rgba(9,13,22,.42)');
    c.fillStyle = bgL;
    c.strokeStyle = 'rgba(148,163,184,.18)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(leftRect.x, leftRect.y, leftRect.w, leftRect.h, 13);
    c.fill();
    c.stroke();

    const ceilY = leftRect.y + 30;
    // Ceiling structural beam with hatching
    c.fillStyle = 'rgba(51,65,85,.65)';
    c.fillRect(leftRect.x + 14, ceilY - 8, leftRect.w - 28, 8);
    c.strokeStyle = 'rgba(148,163,184,.36)';
    c.lineWidth = 1.2;
    c.beginPath();
    for (let sx = leftRect.x + 18; sx < leftRect.x + leftRect.w - 16; sx += 11) {
      c.moveTo(sx, ceilY - 8);
      c.lineTo(sx - 5, ceilY - 14);
    }
    c.stroke();

    const knotX = leftRect.x + Math.round(leftRect.w * 0.50);
    const knotY = leftRect.y + Math.round(leftRect.h * (compact ? 0.45 : 0.52));
    geomK3.knotX = knotX;
    geomK3.knotY = knotY;

    // Cable anchors on ceiling along exact angles th1 (from horizontal) and th2
    const dyCeil = knotY - ceilY;
    const dx1 = Math.min(leftRect.w * 0.43, dyCeil / Math.max(0.28, Math.tan(tf.a1)));
    const dx2 = Math.min(leftRect.w * 0.43, dyCeil / Math.max(0.28, Math.tan(tf.a2)));
    const anc1X = knotX - dx1;
    const anc2X = knotX + dx2;

    // Horizontal reference dashed line through knot
    c.strokeStyle = 'rgba(148,163,184,.22)';
    c.setLineDash([3, 4]);
    c.beginPath();
    c.moveTo(leftRect.x + 20, knotY);
    c.lineTo(leftRect.x + leftRect.w - 20, knotY);
    c.stroke();
    c.setLineDash([]);

    // Cables
    c.strokeStyle = 'rgba(226,232,240,.42)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(anc1X, ceilY);
    c.lineTo(knotX, knotY);
    c.lineTo(anc2X, ceilY);
    c.stroke();

    // Anchor bolts
    [anc1X, anc2X].forEach(ax => {
      c.fillStyle = '#94a3b8';
      c.beginPath();
      c.arc(ax, ceilY, 3.8, 0, TAU);
      c.fill();
    });

    // Angle arcs at knot
    const arcR = compact ? 20 : 28;
    drawAngleArc(c, knotX, knotY, arcR, Math.PI, Math.PI + tf.a1, '#38bdf8', `${Math.round(th1)}°`);
    drawAngleArc(c, knotX, knotY, arcR, -tf.a2, 0, p.green, `${Math.round(th2)}°`);

    // Suspended mass block hanging cleanly below knot
    const blkH = compact ? 20 : 26;
    const blkW = compact ? 42 : 48;
    const massY = compact
      ? Math.min(leftRect.y + leftRect.h - 46, knotY + 26)
      : Math.min(leftRect.y + leftRect.h - 72, knotY + 42);
    c.strokeStyle = 'rgba(226,232,240,.52)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(knotX, knotY);
    c.lineTo(knotX, massY - blkH * 0.5);
    c.stroke();

    const mG = c.createLinearGradient(knotX, massY - blkH * 0.5, knotX, massY + blkH * 0.5);
    mG.addColorStop(0, 'rgba(51,65,85,.95)');
    mG.addColorStop(1, 'rgba(15,23,42,.98)');
    c.fillStyle = mG;
    c.strokeStyle = '#fb7185';
    c.lineWidth = 1.9;
    c.beginPath();
    c.roundRect(knotX - blkW * 0.5, massY - blkH * 0.5, blkW, blkH, 6);
    c.fill();
    c.stroke();
    c.fillStyle = '#f8fafc';
    c.font = `700 ${compact ? 8.5 : 9.5}px ${MONO}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(`${f1.toFixed(0)} N`, knotX, massY);

    // Force vectors originating from knot (W starts cleanly below hanging mass!)
    const maxF = Math.max(30, f1, tf.T1, tf.T2);
    const fScale = Math.min(leftRect.w, leftRect.h) * (compact ? 0.34 : 0.28) / maxF;
    const t1Len = Math.max(compact ? 32 : 26, tf.T1 * fScale);
    const t2Len = Math.max(compact ? 32 : 26, tf.T2 * fScale);
    const wStartY = massY + blkH * 0.5 + 2;
    const wLen = Math.max(18, Math.min(leftRect.y + leftRect.h - 24 - wStartY, f1 * fScale * 0.72));

    drawVectorArrow(c, knotX, knotY, knotX - Math.cos(tf.a1) * t1Len, knotY - Math.sin(tf.a1) * t1Len, '#38bdf8', `T₁=${tf.T1.toFixed(1)}N`, {
      lw: 2.4, labelPos: 'left', pad: compact ? 14 : 8, bounds: leftRect, border: 'rgba(56,189,248,.45)'
    });
    drawVectorArrow(c, knotX, knotY, knotX + Math.cos(tf.a2) * t2Len, knotY - Math.sin(tf.a2) * t2Len, p.green, `T₂=${tf.T2.toFixed(1)}N`, {
      lw: 2.4, labelPos: 'right', pad: compact ? 14 : 8, bounds: leftRect, border: 'rgba(52,211,153,.45)'
    });
    drawVectorArrow(c, knotX, wStartY, knotX, wStartY + wLen, '#fb7185', `W=${f1.toFixed(0)}N`, {
      lw: 2.4, labelPos: 'right', pad: 10, bounds: leftRect, border: 'rgba(251,113,133,.45)'
    });

    // Knot ring
    fillGlowDot(c, knotX, knotY, 4.5, '#fbbf24', 0.30, '#fbbf24', 2.0);

    drawTagPill(c, leftRect.x + 10, leftRect.y + 13, T('k3CvSpaceDiag'), '#94a3b8', {
      anchor: 'left', fontSize: 8.5, h: 14, bg: 'rgba(13,15,20,.84)'
    });
    drawTagPill(c, leftRect.x + leftRect.w * 0.5, leftRect.y + leftRect.h - 14,
      tf.balanced ? T('k3CvTriClosed') : `${T('k3CvTriOpen')} (R = ${tf.R.toFixed(1)} N)`,
      tf.balanced ? p.green : '#fb7185', {
        anchor: 'center', fontSize: 9, h: 16, bounds: leftRect
      });
    c.restore();

    // Right Chamber: Live Head-to-Tail Vector Triangle
    if (hasRight) {
      const rightRect = {
        x: splitX + 10,
        y: topPad + 8,
        w: Math.max(180, w - splitX - 36),
        h: Math.max(160, botPad - topPad - 16)
      };
      c.save();
      const bgR = c.createLinearGradient(0, rightRect.y, 0, rightRect.y + rightRect.h);
      bgR.addColorStop(0, 'rgba(15,23,42,.52)');
      bgR.addColorStop(1, 'rgba(9,13,22,.42)');
      c.fillStyle = bgR;
      c.strokeStyle = 'rgba(148,163,184,.18)';
      c.lineWidth = 1;
      c.beginPath();
      c.roundRect(rightRect.x, rightRect.y, rightRect.w, rightRect.h, 13);
      c.fill();
      c.stroke();

      // Compute head-to-tail vertices in force coordinates (origin O at start of W):
      // O = (0, 0) -> P1 = (0, +W down) -> P2 = P1 + (T2 cos a2, -T2 sin a2) -> P3 = P2 + (-T1 cos a1, -T1 sin a1)
      const calcPts = (W0, res) => {
        const p0 = [0, 0];
        const p1 = [0, W0];
        const p2 = [res.T2 * Math.cos(res.a2), W0 - res.T2 * Math.sin(res.a2)];
        const p3 = [p2[0] - res.T1 * Math.cos(res.a1), p2[1] - res.T1 * Math.sin(res.a1)];
        return [p0, p1, p2, p3];
      };
      const pts = calcPts(f1, tf);
      const xs = pts.map(pt => pt[0]);
      const ys = pts.map(pt => pt[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs);
      const minY = Math.min(...ys), maxY = Math.max(...ys);
      const spanX = Math.max(12, maxX - minX);
      const spanY = Math.max(12, maxY - minY);
      const padIn = 52;
      const sc = Math.min((rightRect.w - padIn * 2) / spanX, (rightRect.h - padIn * 2 - 22) / spanY);
      const ox = rightRect.x + rightRect.w * 0.5 - ((minX + maxX) * 0.5) * sc;
      const oy = rightRect.y + rightRect.h * 0.5 - ((minY + maxY) * 0.5) * sc + 4;
      const toC = pt => [ox + pt[0] * sc, oy + pt[1] * sc];

      // Ghost triangle if pinned
      if (S.ghost.k3 && S.ghost.k3.k3Th1 !== undefined) {
        const gTf = calcThreeForces(S.ghost.k3.k3F1, S.ghost.k3.k3Th1, S.ghost.k3.k3Th2, 0);
        const gPts = calcPts(S.ghost.k3.k3F1, gTf).map(toC);
        c.save();
        c.strokeStyle = 'rgba(242,230,208,.38)';
        c.lineWidth = 1.6;
        c.setLineDash([5, 4]);
        c.beginPath();
        c.moveTo(gPts[0][0], gPts[0][1]);
        c.lineTo(gPts[1][0], gPts[1][1]);
        c.lineTo(gPts[2][0], gPts[2][1]);
        c.closePath();
        c.stroke();
        c.restore();
      }

      const [c0, c1, c2, c3] = pts.map(toC);

      // Subtle translucent triangle interior wash when closed
      if (tf.balanced) {
        c.fillStyle = 'rgba(52,211,153,.07)';
        c.beginPath();
        c.moveTo(c0[0], c0[1]);
        c.lineTo(c1[0], c1[1]);
        c.lineTo(c2[0], c2[1]);
        c.closePath();
        c.fill();
      }

      // Draw head-to-tail vectors: W -> T2 -> T1
      drawVectorArrow(c, c0[0], c0[1], c1[0], c1[1], '#fb7185', `W=${f1.toFixed(0)}N`, {
        lw: 2.6, labelPos: 'left', pad: 9, bounds: rightRect, border: 'rgba(251,113,133,.45)'
      });
      drawVectorArrow(c, c1[0], c1[1], c2[0], c2[1], p.green, `T₂=${tf.T2.toFixed(1)}N`, {
        lw: 2.6, labelPos: 'right', pad: 9, bounds: rightRect, border: 'rgba(52,211,153,.45)'
      });
      drawVectorArrow(c, c2[0], c2[1], c3[0], c3[1], '#38bdf8', `T₁=${tf.T1.toFixed(1)}N`, {
        lw: 2.6, labelPos: 'above', pad: 10, bounds: rightRect, border: 'rgba(56,189,248,.45)'
      });

      // If unbalanced, draw Resultant gap vector R from O to P3!
      if (!tf.balanced) {
        drawVectorArrow(c, c0[0], c0[1], c3[0], c3[1], '#fbbf24', `R=${tf.R.toFixed(1)}N`, {
          lw: 2.4, dash: [5, 3], labelPos: 'below', pad: 10, bounds: rightRect, border: 'rgba(251,191,36,.52)'
        });
      }

      // Vertex dots
      fillGlowDot(c, c0[0], c0[1], 4.2, tf.balanced ? p.green : '#fbbf24', 0.30, tf.balanced ? p.green : '#fbbf24', 1.8);
      fillGlowDot(c, c1[0], c1[1], 3.4, '#e2e8f0', 0.20, '#e2e8f0', 1.4);
      fillGlowDot(c, c2[0], c2[1], 3.4, '#e2e8f0', 0.20, '#e2e8f0', 1.4);

      drawTagPill(c, rightRect.x + 10, rightRect.y + 13, T('k3CvVecTri'), '#fbbf24', {
        anchor: 'left', fontSize: 8.5, h: 14, bg: 'rgba(13,15,20,.84)'
      });
      drawTagPill(c, rightRect.x + rightRect.w * 0.5, rightRect.y + rightRect.h - 14,
        tf.balanced ? T('k3CvHeadTailOk') : T('k3CvHeadTailNo'),
        tf.balanced ? p.green : '#fbbf24', {
          anchor: 'center', fontSize: 9, h: 16, bounds: rightRect
        });
      c.restore();
    }
    return;
  }

  /* ==========================================================================
     VIEW 2: TORQUE OF A COUPLE (Machined Wheel + Pivot-Invariance Proof)
     ========================================================================== */
  if (S.viewK3 === 'couple') {
    const torque = f1 * d1;
    const isOff = S.k3Mode === 'b';
    const xOff = isOff ? Math.min(d1 * 0.42, Math.max(-d1 * 0.42, offPivot)) : 0;
    const rArm = d1 * 0.5;
    const dA = rArm + xOff;
    const dB = rArm - xOff;

    if (dt > 0 && modState.run) {
      modState.rot = (modState.rot + dt * Math.min(2.6, 0.25 + torque * 0.045)) % TAU;
    }

    const hasRight = w > 540;
    const splitX = hasRight ? Math.round(w * 0.56) : w;
    const wheelRect = {
      x: compact ? 16 : 28,
      y: topPad + 8,
      w: Math.max(190, splitX - (compact ? 32 : 38)),
      h: Math.max(166, botPad - topPad - 16)
    };

    c.save();
    const bgW = c.createLinearGradient(0, wheelRect.y, 0, wheelRect.y + wheelRect.h);
    bgW.addColorStop(0, 'rgba(15,23,42,.52)');
    bgW.addColorStop(1, 'rgba(9,13,22,.42)');
    c.fillStyle = bgW;
    c.strokeStyle = 'rgba(148,163,184,.18)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(wheelRect.x, wheelRect.y, wheelRect.w, wheelRect.h, 13);
    c.fill();
    c.stroke();

    const cx = wheelRect.x + Math.round(wheelRect.w * 0.50);
    const cy = wheelRect.y + Math.round(wheelRect.h * 0.52);
    const pxPerM = Math.min(wheelRect.w, wheelRect.h) * 0.25;
    const radPx = Math.max(36, Math.min(Math.min(wheelRect.w, wheelRect.h) * 0.34, rArm * pxPerM));

    // Rotating machined rotor wheel
    c.save();
    c.translate(cx, cy);
    c.rotate(modState.rot);

    // Outer metallic rim
    c.strokeStyle = 'rgba(148,163,184,.48)';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(0, 0, radPx, 0, TAU);
    c.stroke();
    c.strokeStyle = 'rgba(251,191,36,.65)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, 0, radPx + 3.5, 0, TAU);
    c.stroke();

    // 4 spokes with graduation markings
    c.strokeStyle = 'rgba(148,163,184,.38)';
    c.lineWidth = 3.5;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      c.beginPath();
      c.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      c.lineTo(Math.cos(a) * (radPx - 3), Math.sin(a) * (radPx - 3));
      c.stroke();
    }
    // Center bearing hub
    c.fillStyle = '#1e293b';
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(0, 0, 10, 0, TAU);
    c.fill();
    c.stroke();
    c.restore();

    // Horizontal diameter line of action separation d
    const leftRimX = cx - radPx;
    const rightRimX = cx + radPx;
    const pivX = cx + (xOff / Math.max(0.2, rArm)) * radPx;

    c.strokeStyle = 'rgba(255,255,255,.32)';
    c.setLineDash([4, 3]);
    c.beginPath();
    c.moveTo(leftRimX, cy);
    c.lineTo(rightRimX, cy);
    c.stroke();
    c.setLineDash([]);

    // Reference pivot marker (moves off-centre in mode b!)
    fillGlowDot(c, pivX, cy, 4.5, '#fbbf24', 0.36, '#fbbf24', 2.0);
    drawTagPill(c, pivX, cy + 16, isOff ? `P (${xOff >= 0 ? '+' : ''}${xOff.toFixed(2)}m)` : 'P', '#fbbf24', {
      anchor: 'center', fontSize: 8.5, h: 14, bounds: wheelRect
    });

    // Perpendicular separation caliper d
    const calY = cy + radPx + 18;
    if (calY < wheelRect.y + wheelRect.h - 22) {
      c.strokeStyle = 'rgba(148,163,184,.55)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(leftRimX, cy + 6); c.lineTo(leftRimX, calY + 4);
      c.moveTo(rightRimX, cy + 6); c.lineTo(rightRimX, calY + 4);
      c.moveTo(leftRimX, calY); c.lineTo(rightRimX, calY);
      c.stroke();
      drawTagPill(c, cx, calY, `d = ${d1.toFixed(2)} m`, '#e2e8f0', { anchor: 'center', fontSize: 9, h: 15, bounds: wheelRect });
    }

    // Equal & opposite tangential forces forming a pure couple (clockwise)
    const fLen = Math.max(30, Math.min(72, 22 + f1 * 1.9));
    drawVectorArrow(c, leftRimX, cy, leftRimX, cy - fLen, '#38bdf8', `F = ${f1.toFixed(1)} N`, {
      lw: 2.7, labelPos: 'left', pad: 8, bounds: wheelRect, border: 'rgba(56,189,248,.45)'
    });
    drawVectorArrow(c, rightRimX, cy, rightRimX, cy + fLen, p.green, `F = ${f1.toFixed(1)} N`, {
      lw: 2.7, labelPos: 'right', pad: 8, bounds: wheelRect, border: 'rgba(52,211,153,.45)'
    });

    // Curved clockwise rotation sense arc
    drawAngleArc(c, cx, cy, radPx * 0.56, -Math.PI * 0.72, -Math.PI * 0.25, '#fbbf24', 'τ');

    drawTagPill(c, wheelRect.x + 10, wheelRect.y + 13, T('k3CvCoupleRig'), '#fbbf24', {
      anchor: 'left', fontSize: 8.5, h: 14, bg: 'rgba(13,15,20,.84)'
    });
    drawTagPill(c, wheelRect.x + wheelRect.w - 10, wheelRect.y + 13, T('k3CvZeroNetF'), p.green, {
      anchor: 'right', fontSize: 8.5, h: 14, bg: 'rgba(13,15,20,.84)', border: 'rgba(52,211,153,.35)'
    });
    c.restore();

    // Right Proof Card: Step-by-Step Pivot-Invariance Derivation
    if (hasRight) {
      const cardRect = {
        x: splitX + 10,
        y: topPad + 8,
        w: Math.max(170, w - splitX - 36),
        h: Math.max(166, botPad - topPad - 16)
      };
      c.save();
      c.fillStyle = 'rgba(15,23,42,.50)';
      c.strokeStyle = 'rgba(148,163,184,.18)';
      c.lineWidth = 1;
      c.beginPath();
      c.roundRect(cardRect.x, cardRect.y, cardRect.w, cardRect.h, 13);
      c.fill();
      c.stroke();

      const lx = cardRect.x + 16;
      const rw = cardRect.w - 32;
      drawTagPill(c, lx, cardRect.y + 18, T('k3CvPivotProof'), '#fbbf24', { anchor: 'left', fontSize: 8.5, h: 15 });

      const m1Val = f1 * dA;
      const m2Val = f1 * dB;
      const steps = [
        { k: T('k3CvStep1'), v: `${f1.toFixed(1)} × ${dA.toFixed(2)} = ${m1Val.toFixed(2)} N m`, col: '#38bdf8', frac: dA / Math.max(0.1, d1) },
        { k: T('k3CvStep2'), v: `${f1.toFixed(1)} × ${dB.toFixed(2)} = ${m2Val.toFixed(2)} N m`, col: p.green, frac: dB / Math.max(0.1, d1) },
        { k: T('k3CvStep3'), v: `${m1Val.toFixed(2)} + ${m2Val.toFixed(2)} = ${torque.toFixed(2)} N m`, col: '#fbbf24', frac: 1.0 }
      ];

      let sy = cardRect.y + 48;
      steps.forEach(st => {
        c.fillStyle = 'rgba(148,163,184,.90)';
        c.font = `600 9.5px ${MONO}`;
        c.textAlign = 'left';
        c.fillText(st.k, lx, sy);
        c.fillStyle = st.col;
        c.font = `700 11px ${MONO}`;
        c.fillText(st.v, lx, sy + 16);
        // Proportional visual bar
        c.fillStyle = 'rgba(255,255,255,.07)';
        c.beginPath(); c.roundRect(lx, sy + 23, rw, 7, 3); c.fill();
        c.fillStyle = st.col;
        c.beginPath(); c.roundRect(lx, sy + 23, Math.max(4, rw * st.frac), 7, 3); c.fill();
        sy += 52;
      });

      // Conclusion callout
      c.fillStyle = 'rgba(251,191,36,.09)';
      c.strokeStyle = 'rgba(251,191,36,.32)';
      c.beginPath();
      c.roundRect(lx, cardRect.y + cardRect.h - 54, rw, 38, 9);
      c.fill();
      c.stroke();
      c.fillStyle = '#fbbf24';
      c.font = `650 9.5px ${MONO}`;
      c.textAlign = 'center';
      c.fillText(T('k3CvCoupleNote1'), cardRect.x + cardRect.w * 0.5, cardRect.y + cardRect.h - 38);
      c.fillStyle = p.ink;
      c.font = `600 9px ${MONO}`;
      c.fillText(`τ = F d = ${torque.toFixed(2)} N m`, cardRect.x + cardRect.w * 0.5, cardRect.y + cardRect.h - 23);
      c.restore();
    }
    return;
  }

  /* ==========================================================================
     VIEW 1: PRECISION BEAM BALANCE & MOMENTS BENCH (M = F d sin θ)
     ========================================================================== */
  const useAng = S.k3Mode === 'b';
  const curAng = useAng ? ang : 90;
  const bm = calcBeamMoments(f1, d1, f2, d2, curAng);

  // Smooth spring tilt towards net moment
  const targetTilt = bm.balanced ? 0 : Math.max(-0.24, Math.min(0.24, bm.netM * 0.011));
  if (dt > 0) {
    modState.tilt += (targetTilt - modState.tilt) * Math.min(1, dt * 8.5);
  } else {
    modState.tilt = targetTilt;
  }

  const availH = botPad - topPad;
  const stageX = compact ? 16 : 36;
  const stageW = Math.max(200, w - stageX * 2);
  const benchH = compact ? Math.max(114, Math.round(availH * 0.62)) : Math.max(216, Math.round(availH * 0.58));
  const benchRect = { x: stageX, y: topPad + 6, w: stageW, h: benchH };
  geomK3.beamRect = benchRect;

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

  const pivX = benchRect.x + Math.round(benchRect.w * 0.50);
  const pivY = benchRect.y + Math.round(benchRect.h * 0.54);
  const halfBeamPx = Math.min(benchRect.w * 0.42, 320);
  const pxPerM = halfBeamPx / 2.0; // beam spans -2.0 m to +2.0 m
  geomK3.beamPivotX = pivX;
  geomK3.beamPivotY = pivY;
  geomK3.beamPxPerM = pxPerM;

  // Horizontal level reference guide
  c.strokeStyle = bm.balanced ? 'rgba(52,211,153,.28)' : 'rgba(148,163,184,.16)';
  c.setLineDash([4, 4]);
  c.beginPath();
  c.moveTo(pivX - halfBeamPx - 14, pivY);
  c.lineTo(pivX + halfBeamPx + 14, pivY);
  c.stroke();
  c.setLineDash([]);

  // Machined triangular fulcrum + base plate
  drawPivot(c, pivX, pivY + 5, compact ? 15 : 21, bm.balanced ? p.green : '#fbbf24');
  c.fillStyle = 'rgba(148,163,184,.32)';
  c.fillRect(pivX - 28, pivY + (compact ? 22 : 29), 56, 3.5);

  // Upward reaction force R at pivot
  const rLen = Math.min(46, 18 + bm.reaction * 0.65);
  drawVectorArrow(c, pivX, pivY - 6, pivX, pivY - 6 - rLen, p.green, `R=${bm.reaction.toFixed(1)}N`, {
    lw: 2.2, labelPos: 'above', pad: 8, bounds: benchRect, border: 'rgba(52,211,153,.38)'
  });

  // Ghost beam forces if pinned
  if (S.ghost.k3 && S.ghost.k3.k3D1 !== undefined) {
    const gx1 = pivX - S.ghost.k3.k3D1 * pxPerM;
    const gx2 = pivX + S.ghost.k3.k3D2 * pxPerM;
    c.save();
    c.strokeStyle = 'rgba(242,230,208,.40)';
    c.lineWidth = 1.6;
    c.setLineDash([4, 3]);
    c.beginPath();
    c.moveTo(gx1, pivY); c.lineTo(gx1, pivY + 34);
    c.moveTo(gx2, pivY); c.lineTo(gx2, pivY + 34);
    c.stroke();
    c.restore();
  }

  // Rotated Graduated Metallic Balance Beam
  const cosT = Math.cos(modState.tilt);
  const sinT = Math.sin(modState.tilt);
  const onBeam = distM => [pivX + distM * pxPerM * cosT, pivY + distM * pxPerM * sinT];

  c.save();
  c.translate(pivX, pivY);
  c.rotate(modState.tilt);
  const bmG = c.createLinearGradient(0, -6, 0, 6);
  bmG.addColorStop(0, 'rgba(226,232,240,.52)');
  bmG.addColorStop(0.5, 'rgba(71,85,105,.92)');
  bmG.addColorStop(1, 'rgba(15,23,42,.96)');
  c.fillStyle = bmG;
  c.strokeStyle = bm.balanced ? p.green : '#fbbf24';
  c.lineWidth = 1.4;
  c.beginPath();
  c.roundRect(-halfBeamPx, -5.5, halfBeamPx * 2, 11, 3);
  c.fill();
  c.stroke();

  // Graduated 0.2 m ruler ticks along beam
  c.strokeStyle = 'rgba(248,250,252,.36)';
  c.lineWidth = 1;
  for (let m = -20; m <= 20; m += 2) {
    const tx = (m / 10) * pxPerM;
    const maj = m % 10 === 0;
    c.beginPath();
    c.moveTo(tx, -5);
    c.lineTo(tx, maj ? 3 : 0);
    c.stroke();
  }
  c.restore();

  // Left Force F1 (Anticlockwise) — draggable collar
  const [p1x, p1y] = onBeam(-d1);
  geomK3.f1X = p1x;
  const f1Len = Math.max(26, Math.min(68, 18 + f1 * 1.55));
  fillGlowDot(c, p1x, p1y, 4.4, '#38bdf8', 0.30, '#38bdf8', 1.8);
  drawVectorArrow(c, p1x, p1y + 4, p1x, p1y + 4 + f1Len, '#38bdf8', `F₁=${f1.toFixed(0)}N`, {
    lw: 2.6, labelPos: 'left', pad: 8, bounds: benchRect, border: 'rgba(56,189,248,.45)'
  });
  drawTagPill(c, (pivX + p1x) * 0.5, (pivY + p1y) * 0.5 - 15, `d₁=${d1.toFixed(2)}m`, '#38bdf8', {
    anchor: 'center', fontSize: 8.8, h: 14, bounds: benchRect
  });

  // Right Force F2 (Clockwise, vertical or angled θ with perpendicular lever arm d⊥ = d2 sin θ!)
  const [p2x, p2y] = onBeam(d2);
  geomK3.f2X = p2x;
  const f2Len = Math.max(26, Math.min(68, 18 + f2 * 1.55));
  const fRad = (curAng * Math.PI) / 180;
  // Vertical mode (90°): always strictly straight down; Angled mode: angle θ measured from beam
  const dirAng = useAng ? (modState.tilt + fRad) : Math.PI * 0.5;
  const f2StartY = useAng ? (p2y + 2) : (p2y + 4);
  const f2EndX = p2x + Math.cos(dirAng) * f2Len;
  const f2EndY = f2StartY + Math.sin(dirAng) * f2Len;

  fillGlowDot(c, p2x, p2y, 4.4, '#fbbf24', 0.30, '#fbbf24', 1.8);

  if (useAng && Math.abs(curAng - 90) > 2) {
    // Draw line of action of F2 + perpendicular lever arm from pivot!
    const ux = Math.cos(dirAng), uy = Math.sin(dirAng);
    const vx = pivX - p2x, vy = pivY - p2y;
    const proj = vx * ux + vy * uy;
    const footX = p2x + ux * proj;
    const footY = p2y + uy * proj;
    const backLen = Math.max(76, Math.abs(proj) + 28);

    c.save();
    c.strokeStyle = 'rgba(251,191,36,.34)';
    c.setLineDash([3, 3]);
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(p2x - ux * backLen, p2y - uy * backLen);
    c.lineTo(p2x + ux * 82, p2y + uy * 82);
    c.stroke();

    c.strokeStyle = '#fb7185';
    c.lineWidth = 1.6;
    c.setLineDash([4, 3]);
    c.beginPath();
    c.moveTo(pivX, pivY);
    c.lineTo(footX, footY);
    c.stroke();
    c.setLineDash([]);
    // Crisp right-angle marker at foot of perpendicular
    const fdx = pivX - footX, fdy = pivY - footY;
    const fl = Math.hypot(fdx, fdy) || 1;
    const nx = (fdx / fl) * 7, ny = (fdy / fl) * 7;
    const tx = ux * 7, ty = uy * 7;
    c.strokeStyle = 'rgba(251,113,133,.82)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(footX + nx, footY + ny);
    c.lineTo(footX + nx + tx, footY + ny + ty);
    c.lineTo(footX + tx, footY + ty);
    c.stroke();

    drawTagPill(c, (pivX + footX) * 0.5 + 14, (pivY + footY) * 0.5 - 6, `d⊥=${bm.dPerp2.toFixed(2)}m`, '#fb7185', {
      anchor: 'left', fontSize: 8.5, h: 14, bounds: benchRect
    });
    drawAngleArc(c, p2x, p2y, 20, modState.tilt, dirAng, '#fbbf24', `${Math.round(curAng)}°`);
    c.restore();
  }

  drawVectorArrow(c, p2x, f2StartY, f2EndX, f2EndY, '#fbbf24', `F₂=${f2.toFixed(0)}N`, {
    lw: 2.6, labelPos: 'right', pad: 8, bounds: benchRect, border: 'rgba(251,191,36,.45)'
  });
  drawTagPill(c, (pivX + p2x) * 0.5, (pivY + p2y) * 0.5 - 15, `d₂=${d2.toFixed(2)}m`, '#fbbf24', {
    anchor: 'center', fontSize: 8.8, h: 14, bounds: benchRect
  });

  // Top-left & Top-right status badges
  drawTagPill(c, benchRect.x + 10, benchRect.y + 13, T('k3CvBeamBench'), '#94a3b8', {
    anchor: 'left', fontSize: 8.5, h: 14, bg: 'rgba(13,15,20,.84)'
  });
  const eqBadge = bm.balanced
    ? T('k3CvBalanced')
    : (bm.netM > 0 ? `${T('k3CvTiltCw')} (+${bm.netM.toFixed(1)} N m)` : `${T('k3CvTiltAcw')} (${bm.netM.toFixed(1)} N m)`);
  drawTagPill(c, benchRect.x + benchRect.w - 10, benchRect.y + 13, eqBadge, bm.balanced ? p.green : '#fb7185', {
    anchor: 'right', fontSize: 8.8, h: 15, bg: 'rgba(13,15,20,.86)', border: bm.balanced ? 'rgba(52,211,153,.45)' : 'rgba(251,113,133,.45)'
  });
  c.restore();

  // Lower Compact Moment Balance Comparison Dashboard
  if (!compact) {
    const cy = benchRect.y + benchRect.h + 10;
    const dashH = Math.max(96, botPad - cy);
    c.save();
    c.fillStyle = 'rgba(15,23,42,.44)';
    c.strokeStyle = 'rgba(148,163,184,.16)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(stageX, cy, stageW, dashH, 12);
    c.fill();
    c.stroke();

    const lx = stageX + 18;
    const rx = stageX + stageW - 18;
    const barMax = Math.max(25, bm.mAcw, bm.mCw, 35);
    const midBarX = stageX + stageW * 0.5;
    const halfBarW = Math.max(80, (stageW - 220) * 0.5);

    c.fillStyle = p.label;
    c.font = `650 9.5px ${MONO}`;
    c.textAlign = 'left';
    c.fillText(T('k3CvMomDash'), lx, cy + 19);

    // Center symmetry axis
    c.strokeStyle = 'rgba(255,255,255,.24)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(midBarX, cy + 28);
    c.lineTo(midBarX, cy + dashH - 28);
    c.stroke();

    const by = cy + Math.round((dashH - 12) * 0.48);
    const acwW = Math.max(4, (bm.mAcw / barMax) * halfBarW);
    const cwW = Math.max(4, (bm.mCw / barMax) * halfBarW);

    // ACW bar extending left
    c.fillStyle = '#38bdf8';
    c.beginPath();
    c.roundRect(midBarX - acwW, by - 9, acwW, 18, [4, 0, 0, 4]);
    c.fill();
    c.fillStyle = '#38bdf8';
    c.font = `700 10.5px ${MONO}`;
    c.textAlign = 'left';
    c.fillText(`↺ ${T('k3CvAcw')}: ${bm.mAcw.toFixed(1)} N m`, lx, by + 3.5);

    // CW bar extending right
    c.fillStyle = '#fbbf24';
    c.beginPath();
    c.roundRect(midBarX, by - 9, cwW, 18, [0, 4, 4, 0]);
    c.fill();
    c.fillStyle = '#fbbf24';
    c.textAlign = 'right';
    c.fillText(`↻ ${T('k3CvCw')}: ${bm.mCw.toFixed(1)} N m`, rx, by + 3.5);

    // Equilibrium footer check
    const footTxt = bm.balanced
      ? `${T('k3CvEqCheckOk')}  ·  ΣM_acw = ${bm.mAcw.toFixed(1)} N m = ΣM_cw  ·  R = ${bm.reaction.toFixed(1)} N`
      : `ΣM = ${bm.netM >= 0 ? '+' : ''}${bm.netM.toFixed(1)} N m  (${T('k3CvEqCheckNo')})`;
    c.fillStyle = bm.balanced ? p.green : '#fb923c';
    c.font = `650 9.5px ${MONO}`;
    c.textAlign = 'center';
    c.fillText(footTxt, midBarX, cy + dashH - 11);
    c.restore();
  }
}

export function bindDragK3() {
  const cv = canvases.k3;
  if (!cv) return;

  const apply = (x, y) => {
    if (S.viewK3 === 'beam' && dragK3) {
      const distM = Math.max(0.2, Math.min(2.0, Math.round((Math.abs(x - geomK3.beamPivotX) / Math.max(40, geomK3.beamPxPerM)) * 20) / 20));
      if (dragK3 === 'd1' && distM !== S.k3D1) {
        S.k3D1 = distM;
        const el = document.getElementById('sk3d1');
        if (el) { el.value = distM.toFixed(2); paintSlider(el); }
        SFX.tick(820 + distM * 110);
        hooks.upd?.('k3');
        setDynPill('k3', `d₁ = ${distM.toFixed(2)} m`, true);
      } else if (dragK3 === 'd2' && distM !== S.k3D2) {
        S.k3D2 = distM;
        const el = document.getElementById('sk3d2');
        if (el) { el.value = distM.toFixed(2); paintSlider(el); }
        SFX.tick(820 + distM * 110);
        hooks.upd?.('k3');
        setDynPill('k3', `d₂ = ${distM.toFixed(2)} m`, true);
      }
    } else if (S.viewK3 === 'triangle' && dragK3) {
      const dx = x - geomK3.knotX;
      const dy = geomK3.knotY - y;
      const ang = Math.max(15, Math.min(75, Math.round((Math.atan2(Math.max(10, dy), Math.max(10, Math.abs(dx))) * 180) / Math.PI)));
      if (dragK3 === 'th1' && ang !== S.k3Th1) {
        S.k3Th1 = ang;
        const el = document.getElementById('sk3th1');
        if (el) { el.value = String(ang); paintSlider(el); }
        SFX.tick(780 + ang * 4);
        hooks.upd?.('k3');
        setDynPill('k3', `θ₁ = ${ang}°`, true);
      } else if (dragK3 === 'th2' && ang !== S.k3Th2) {
        S.k3Th2 = ang;
        const el = document.getElementById('sk3th2');
        if (el) { el.value = String(ang); paintSlider(el); }
        SFX.tick(780 + ang * 4);
        hooks.upd?.('k3');
        setDynPill('k3', `θ₂ = ${ang}°`, true);
      }
    }
  };

  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (S.viewK3 === 'beam' && geomK3.beamRect) {
      const br = geomK3.beamRect;
      if (y < br.y || y > br.y + br.h) return;
      dragK3 = x < geomK3.beamPivotX ? 'd1' : 'd2';
      cv.setPointerCapture(e.pointerId);
      apply(x, y);
    } else if (S.viewK3 === 'triangle' && geomK3.triLeftRect) {
      const lr = geomK3.triLeftRect;
      if (x < lr.x || x > lr.x + lr.w || y < lr.y || y > lr.y + lr.h) return;
      dragK3 = x < geomK3.knotX ? 'th1' : 'th2';
      cv.setPointerCapture(e.pointerId);
      apply(x, y);
    }
  });

  cv.addEventListener('pointermove', e => {
    if (APP.activeMod !== 'k3') return;
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (S.viewK3 === 'beam') {
      const br = geomK3.beamRect;
      cv.style.cursor = (dragK3 || (br && y >= br.y && y <= br.y + br.h)) ? 'ew-resize' : 'default';
    } else if (S.viewK3 === 'triangle') {
      const lr = geomK3.triLeftRect;
      cv.style.cursor = (dragK3 || (lr && x >= lr.x && x <= lr.x + lr.w && y >= lr.y && y <= lr.y + lr.h)) ? 'grab' : 'default';
    } else {
      cv.style.cursor = 'default';
    }
    if (!dragK3) return;
    apply(x, y);
  });

  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => {
    if (dragK3) {
      dragK3 = null;
      refreshDynDefault('k3');
    }
  }));
}
