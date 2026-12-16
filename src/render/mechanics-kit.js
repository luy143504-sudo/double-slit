/* ==========================================================================
   CIE 9702 Mechanics & Materials Canvas Drawing Primitives (Topic 1–6)
   Crisp pure-vector renderer — vectors, air-track carts, coils, pivots & arcs
   ========================================================================== */

import { MONO } from '../core/dom.js';

export function drawTagPill(ctx, x, y, text, col, opts = {}) {
  const {
    anchor = 'center',
    fontSize = 10,
    bg = 'rgba(13,15,20,.88)',
    border = null,
    padX = 5,
    h = 16,
    bounds = null
  } = opts;
  ctx.save();
  ctx.font = `650 ${fontSize}px ${MONO}`;
  const tw = Math.ceil(ctx.measureText(text).width + padX * 2);
  let rx = anchor === 'left' ? x : anchor === 'right' ? x - tw : x - tw / 2;
  let ry = y - h / 2;
  if (bounds) {
    const maxX = bounds.x + Math.max(0, bounds.w - tw);
    const maxY = bounds.y + Math.max(0, bounds.h - h);
    rx = Math.max(bounds.x, Math.min(maxX, rx));
    ry = Math.max(bounds.y, Math.min(maxY, ry));
  }
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(rx, ry, tw, h, 5);
  ctx.fill();
  ctx.strokeStyle = border || 'rgba(255,255,255,.12)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, rx + tw / 2, ry + h / 2 + 0.5);
  ctx.restore();
  return { x: rx, y: ry, w: tw, h };
}

export function drawVectorArrow(ctx, x0, y0, x1, y1, col, label = '', opts = {}) {
  const {
    lw = 2.4,
    dash = null,
    head = 7.5,
    labelOff = 10,
    align = 'center',
    labelPos = 'normal',
    pad = 10,
    bounds = null,
    border = null
  } = opts;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const ang = Math.atan2(dy, dx);

  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - Math.cos(ang) * (head * 0.45), y1 - Math.sin(ang) * (head * 0.45));
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.translate(x1, y1);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(-head * 1.1, -head * 0.52);
  ctx.lineTo(-head * 0.85, 0);
  ctx.lineTo(-head * 1.1, head * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (label) {
    const mx = (x0 + x1) * 0.5;
    const my = (y0 + y1) * 0.5;
    if (labelPos === 'above') {
      drawTagPill(ctx, mx, Math.min(y0, y1) - pad, label, col, { anchor: 'center', bounds, border });
    } else if (labelPos === 'below') {
      drawTagPill(ctx, mx, Math.max(y0, y1) + pad, label, col, { anchor: 'center', bounds, border });
    } else if (labelPos === 'left') {
      drawTagPill(ctx, Math.min(x0, x1) - pad, my, label, col, { anchor: 'right', bounds, border });
    } else if (labelPos === 'right') {
      drawTagPill(ctx, Math.max(x0, x1) + pad, my, label, col, { anchor: 'left', bounds, border });
    } else if (labelPos === 'tip') {
      drawTagPill(ctx, x1 + (dx / len) * pad, y1 + (dy / len) * pad, label, col, { anchor: dx >= 0 ? 'left' : 'right', bounds, border });
    } else {
      const nx = -dy / len;
      const ny = dx / len;
      drawTagPill(ctx, mx + nx * labelOff, my + ny * labelOff, label, col, { anchor: align, bounds, border });
    }
  }
}

export function drawCartBlock(ctx, x, y, w = 64, h = 34, col = '#38bdf8', label = '', wheels = true) {
  ctx.save();
  ctx.fillStyle = 'rgba(15,23,42,.85)';
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, 8);
  ctx.fill();
  ctx.stroke();

  if (wheels) {
    const wy = y + h / 2 + 4;
    const wxOff = w * 0.28;
    [x - wxOff, x + wxOff].forEach(wx => {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  if (label) {
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 10.5px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 3.8);
  }
  ctx.restore();
}

export function drawSpringCoil(ctx, x0, y0, x1, y1, coils = 9, amp = 8, col = '#cbd5e1') {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 8) return;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const lead = Math.min(12, len * 0.14);
  const bodyLen = len - lead * 2;

  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x0 + ux * lead, y0 + uy * lead);
  const segs = coils * 2;
  for (let i = 1; i < segs; i++) {
    const s = lead + (i / segs) * bodyLen;
    const side = i % 2 === 1 ? amp : -amp;
    ctx.lineTo(x0 + ux * s + nx * side, y0 + uy * s + ny * side);
  }
  ctx.lineTo(x1 - ux * lead, y1 - uy * lead);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

export function drawPivot(ctx, x, y, size = 16, col = '#94a3b8') {
  ctx.save();
  ctx.fillStyle = 'rgba(148,163,184,.22)';
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - size * 0.72, y + size * 1.1);
  ctx.lineTo(x + size * 0.72, y + size * 1.1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawAngleArc(ctx, cx, cy, r, a0, a1, col = '#fbbf24', label = '') {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, a0, a1, a1 < a0);
  ctx.stroke();
  if (label) {
    const am = (a0 + a1) * 0.5;
    ctx.fillStyle = col;
    ctx.font = `650 10px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(label, cx + Math.cos(am) * (r + 14), cy + Math.sin(am) * (r + 14) + 3);
  }
  ctx.restore();
}

/* ---------- Precision 3.1 Dynamics Instrument Primitives (Zero Blur) ---------- */

export function drawAirTrackGlider(ctx, x, y, w = 64, h = 30, col = '#38bdf8', rgb = '56,189,248', label = '', opts = {}) {
  const { hover = true, alpha = 1, massRatio = 0.5 } = opts;
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cham = 7;

  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;

  // Air-cushion hover film beneath glider
  if (hover) {
    const hg = ctx.createLinearGradient(0, y + hh, 0, y + hh + 5);
    hg.addColorStop(0, `rgba(${rgb},.42)`);
    hg.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = hg;
    ctx.fillRect(x - hw + 5, y + hh, w - 10, 4.5);
  }

  // Beveled trapezoidal glider chassis
  ctx.beginPath();
  ctx.moveTo(x - hw + cham, y - hh);
  ctx.lineTo(x + hw - cham, y - hh);
  ctx.lineTo(x + hw, y - hh + cham);
  ctx.lineTo(x + hw, y + hh - 2);
  ctx.quadraticCurveTo(x + hw, y + hh, x + hw - 2, y + hh);
  ctx.lineTo(x - hw + 2, y + hh);
  ctx.quadraticCurveTo(x - hw, y + hh, x - hw, y + hh - 2);
  ctx.lineTo(x - hw, y - hh + cham);
  ctx.closePath();

  const bodyG = ctx.createLinearGradient(x, y - hh, x, y + hh);
  bodyG.addColorStop(0, 'rgba(36,47,66,.96)');
  bodyG.addColorStop(0.45, 'rgba(18,25,38,.98)');
  bodyG.addColorStop(1, 'rgba(10,14,22,.98)');
  ctx.fillStyle = bodyG;
  ctx.fill();

  // Subtle colored inner wash + outer metallic stroke
  ctx.fillStyle = `rgba(${rgb},.10)`;
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Top specular bevel highlight + flag sensor fin
  ctx.strokeStyle = 'rgba(255,255,255,.36)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - hw + cham + 1, y - hh + 1.2);
  ctx.lineTo(x + hw - cham - 1, y - hh + 1.2);
  ctx.stroke();

  // Vertical mass-plate accent notches along lower skirt
  const bars = Math.max(1, Math.min(4, Math.round(1 + massRatio * 3)));
  ctx.fillStyle = `rgba(${rgb},.48)`;
  const barW = 4;
  const totalBarW = bars * barW + (bars - 1) * 3;
  for (let i = 0; i < bars; i++) {
    ctx.fillRect(x - totalBarW / 2 + i * (barW + 3), y + hh - 4.5, barW, 2.5);
  }

  // Top interrupt flag (triggers photogate visually)
  ctx.fillStyle = col;
  ctx.fillRect(x - 1.5, y - hh - 6, 3, 6);

  if (label) {
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 10.5px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y - 0.5);
  }
  ctx.restore();
}

export function drawPhotogate(ctx, x, trackTopY, triggered = false, col = '#38bdf8') {
  ctx.save();
  const topY = trackTopY - 46;
  // Vertical laser beam
  ctx.strokeStyle = triggered ? col : 'rgba(251,113,133,.28)';
  ctx.lineWidth = triggered ? 2.0 : 1.1;
  if (!triggered) ctx.setLineDash([2, 3]);
  ctx.beginPath();
  ctx.moveTo(x, topY + 6);
  ctx.lineTo(x, trackTopY + 1);
  ctx.stroke();
  ctx.setLineDash([]);

  // Sleek gate top bridge & side stanchion
  ctx.strokeStyle = triggered ? col : 'rgba(148,163,184,.36)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 8, topY + 6);
  ctx.lineTo(x - 8, topY);
  ctx.lineTo(x + 8, topY);
  ctx.lineTo(x + 8, topY + 6);
  ctx.stroke();

  // Status LED
  ctx.fillStyle = triggered ? col : 'rgba(148,163,184,.45)';
  ctx.beginPath();
  ctx.arc(x, topY, triggered ? 3.2 : 2.1, 0, Math.PI * 2);
  ctx.fill();
  if (triggered) {
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.36;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, topY, 6.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCrashSled(ctx, x, railY, w = 56, h = 24, col = '#38bdf8', rgb = '56,189,248', label = '', gLoad = 0) {
  const hw = w * 0.5;
  const topY = railY - h - 4;
  ctx.save();

  // Recessed bogie wheels seated strictly on railY (never piercing rail!)
  const wheelY = railY - 3.5;
  [x - hw + 11, x + hw - 11].forEach(wx => {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = 'rgba(148,163,184,.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(wx, wheelY, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(wx, wheelY, 1.1, 0, Math.PI * 2);
    ctx.fill();
  });

  // Sled body with sloped aerodynamic front nose
  ctx.beginPath();
  ctx.moveTo(x - hw, topY + 4);
  ctx.quadraticCurveTo(x - hw, topY, x - hw + 4, topY);
  ctx.lineTo(x + hw - 8, topY);
  ctx.lineTo(x + hw, topY + 6);
  ctx.lineTo(x + hw, topY + h);
  ctx.lineTo(x - hw, topY + h);
  ctx.closePath();

  const sg = ctx.createLinearGradient(x, topY, x, topY + h);
  sg.addColorStop(0, 'rgba(36,48,68,.97)');
  sg.addColorStop(1, 'rgba(13,18,28,.98)');
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.fillStyle = `rgba(${rgb},.11)`;
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.7;
  ctx.stroke();

  // Front impact bumper plate
  ctx.fillStyle = gLoad > 0.55 ? '#fb7185' : 'rgba(226,232,240,.85)';
  ctx.fillRect(x + hw - 1, topY + 5, 3, h - 7);

  // Onboard G-load telemetry bar along top edge
  const barW = w - 16;
  const bx = x - hw + 6;
  const by = topY + 3.2;
  ctx.fillStyle = 'rgba(255,255,255,.10)';
  ctx.fillRect(bx, by, barW, 2.5);
  const gClamp = Math.max(0, Math.min(1, gLoad));
  if (gClamp > 0.02) {
    ctx.fillStyle = gClamp > 0.65 ? '#fb7185' : (gClamp > 0.35 ? '#fbbf24' : '#34d399');
    ctx.fillRect(bx, by, barW * gClamp, 2.5);
  }

  if (label) {
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 9.5px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x - 1, topY + h * 0.60);
  }
  ctx.restore();
}

export function drawAirbagCushion(ctx, frontX, wallX, centerY, baseH, crush, stress, isHard, col, rgb) {
  const padW = Math.max(6, wallX - frontX);
  const bulge = isHard ? crush * 2 : crush * (baseH * 0.28);
  const halfH = baseH * 0.5 + bulge;

  ctx.save();
  if (isHard) {
    // High-durometer compact impact block
    ctx.fillStyle = `rgba(${rgb},${0.22 + stress * 0.25})`;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(frontX, centerY - halfH, padW, halfH * 2, 3);
    ctx.fill();
    ctx.stroke();
    // Diagonal stiffening ribs
    ctx.strokeStyle = `rgba(${rgb},.48)`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(frontX + 2, centerY - halfH + 3);
    ctx.lineTo(wallX - 2, centerY + halfH - 3);
    ctx.moveTo(frontX + 2, centerY + halfH - 3);
    ctx.lineTo(wallX - 2, centerY - halfH + 3);
    ctx.stroke();
  } else {
    // Multi-lobed deformable airbag bladder (bulges vertically while compressing)
    const ag = ctx.createRadialGradient(
      frontX + padW * 0.42, centerY, 2,
      frontX + padW * 0.5, centerY, Math.max(padW, halfH) * 1.15
    );
    ag.addColorStop(0, `rgba(${rgb},${0.28 + stress * 0.16})`);
    ag.addColorStop(1, `rgba(${rgb},0.07)`);
    ctx.fillStyle = ag;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(wallX, centerY - baseH * 0.48);
    ctx.bezierCurveTo(
      frontX + padW * 0.35, centerY - halfH - 2,
      frontX - 2, centerY - halfH * 0.85,
      frontX, centerY
    );
    ctx.bezierCurveTo(
      frontX - 2, centerY + halfH * 0.85,
      frontX + padW * 0.35, centerY + halfH + 2,
      wallX, centerY + baseH * 0.48
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner specular fabric highlight + damping coil
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(frontX + 5, centerY - halfH * 0.52);
    ctx.quadraticCurveTo(frontX + padW * 0.5, centerY - halfH * 0.72, wallX - 4, centerY - baseH * 0.32);
    ctx.stroke();

    if (padW > 14) {
      drawSpringCoil(ctx, frontX + 4, centerY, wallX - 2, centerY, 5, Math.min(6, baseH * 0.2), `rgba(${rgb},.65)`);
    }

    // Vent exhaust gas wisps when compressing
    if (crush > 0.12) {
      ctx.strokeStyle = `rgba(226,232,240,${Math.min(0.55, crush * 0.65)})`;
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      [-1, 1].forEach(dir => {
        const vx = frontX + padW * 0.62;
        const vy = centerY + dir * (halfH + 1);
        for (let k = 0; k < 3; k++) {
          const drift = (k - 1) * 5;
          ctx.beginPath();
          ctx.moveTo(vx + drift, vy);
          ctx.lineTo(vx + drift + dir * 2, vy + dir * (5 + crush * 9));
          ctx.stroke();
        }
      });
    }
  }
  ctx.restore();
}

export function drawDropPod(ctx, x, y, massKg, col = '#38bdf8', rgb = '56,189,248') {
  ctx.save();
  // Streamlined aerodynamic capsule (rounded nose down, tapered tail up)
  ctx.beginPath();
  ctx.moveTo(x, y - 22);
  ctx.bezierCurveTo(x + 15, y - 16, x + 21, y - 4, x + 19, y + 8);
  ctx.bezierCurveTo(x + 17, y + 18, x + 9, y + 22, x, y + 22);
  ctx.bezierCurveTo(x - 9, y + 22, x - 17, y + 18, x - 19, y + 8);
  ctx.bezierCurveTo(x - 21, y - 4, x - 15, y - 16, x, y - 22);
  ctx.closePath();

  const pg = ctx.createLinearGradient(x - 19, y - 14, x + 19, y + 18);
  pg.addColorStop(0, 'rgba(51,65,85,.98)');
  pg.addColorStop(0.5, 'rgba(20,28,42,.98)');
  pg.addColorStop(1, 'rgba(10,14,22,.98)');
  ctx.fillStyle = pg;
  ctx.fill();
  ctx.fillStyle = `rgba(${rgb},.10)`;
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // Left specular contour sheen
  ctx.strokeStyle = 'rgba(255,255,255,.34)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 10);
  ctx.quadraticCurveTo(x - 15, y + 2, x - 10, y + 13);
  ctx.stroke();

  // Nose heat-shield cap
  ctx.strokeStyle = 'rgba(251,113,133,.58)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(x, y + 7, 14, Math.PI * 0.22, Math.PI * 0.78);
  ctx.stroke();

  // Harness loop on top
  ctx.strokeStyle = 'rgba(226,232,240,.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y - 23, 3, Math.PI, 0);
  ctx.stroke();

  // Mass label inside capsule
  ctx.fillStyle = '#f8fafc';
  ctx.font = `700 9.5px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${massKg.toFixed(1)}kg`, x, y + 2);
  ctx.restore();
}

export function drawParachuteCanopy(ctx, podX, podY, openFrac, col = '#34d399', rgb = '52,211,153', sway = 0) {
  const f = Math.max(0.05, Math.min(1, openFrac));
  const rx = 14 + 34 * f;
  const ry = 10 + 20 * f;
  const cx = podX + sway;
  const rimY = podY - 36 - 24 * f;

  ctx.save();
  // Taut suspension lines from harness ring to canopy gore nodes
  const harnessY = podY - 24;
  ctx.strokeStyle = 'rgba(226,232,240,.46)';
  ctx.lineWidth = 1.05;
  [-0.95, -0.52, 0, 0.52, 0.95].forEach(u => {
    ctx.beginPath();
    ctx.moveTo(podX, harnessY);
    ctx.lineTo(cx + u * rx, rimY + (1 - Math.abs(u)) * 2.5);
    ctx.stroke();
  });

  // Main dome canopy fill with radial translucent gradient
  const cg = ctx.createRadialGradient(cx, rimY - ry * 0.45, 2, cx, rimY, rx * 1.15);
  cg.addColorStop(0, `rgba(${rgb},.42)`);
  cg.addColorStop(0.65, `rgba(${rgb},.20)`);
  cg.addColorStop(1, `rgba(${rgb},.08)`);
  ctx.fillStyle = cg;
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.ellipse(cx, rimY, rx, ry, 0, Math.PI, 0);
  // Scalloped bottom skirt
  const panels = 4;
  for (let i = panels; i > 0; i--) {
    const xR = cx - rx + (i / panels) * (2 * rx);
    const xL = cx - rx + ((i - 1) / panels) * (2 * rx);
    ctx.quadraticCurveTo((xL + xR) * 0.5, rimY - 4.5 * f, xL, rimY);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Internal gore seam ribs
  ctx.strokeStyle = `rgba(${rgb},.52)`;
  ctx.lineWidth = 1.05;
  [-0.5, 0, 0.5].forEach(u => {
    ctx.beginPath();
    ctx.moveTo(cx, rimY - ry);
    ctx.quadraticCurveTo(cx + u * rx * 0.72, rimY - ry * 0.48, cx + u * rx, rimY - 1);
    ctx.stroke();
  });

  // Specular top highlight + apex vent ring
  ctx.strokeStyle = 'rgba(255,255,255,.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(cx, rimY - ry + 3, rx * 0.22, 2.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawTurbineFan(ctx, cx, cy, halfW, angle) {
  ctx.save();
  // Duct housing
  ctx.fillStyle = 'rgba(15,23,42,.82)';
  ctx.strokeStyle = 'rgba(148,163,184,.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(cx - halfW, cy - 6, halfW * 2, 12, 5);
  ctx.fill();
  ctx.stroke();

  // Rotating fan blades in foreshortened horizontal perspective
  const bladeCount = 5;
  for (let i = 0; i < bladeCount; i++) {
    const a = angle + (i / bladeCount) * Math.PI * 2;
    const bx = cx + Math.sin(a) * (halfW - 10);
    const bw = Math.max(3, Math.abs(Math.cos(a)) * 13);
    const front = Math.cos(a) >= 0;
    ctx.fillStyle = front ? 'rgba(56,189,248,.48)' : 'rgba(148,163,184,.22)';
    ctx.beginPath();
    ctx.roundRect(bx - bw * 0.5, cy - 3.5, bw, 7, 2);
    ctx.fill();
  }
  // Center spinner hub
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.roundRect(cx - 5, cy - 4, 10, 8, 3);
  ctx.fill();
  ctx.restore();
}
