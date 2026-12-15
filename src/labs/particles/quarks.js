/* ==========================================================================
   CIE AS Physics (9702, Topic 11.2) — Fundamental Particles & Quarks
   Hadron Builder (qqq / qq̄), β⁻/β⁺ Quark Flip & 6 Quarks / Leptons Library
   ========================================================================== */

import { MONO, TAU } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, V, canvases, hooks } from '../../core/state.js';
import { pal } from '../../render/palette.js';
import { drawGrid, fillGlowDot } from '../../render/instruments.js';
import { ensureCanvas } from '../../ui/stage-shell.js';
import { paintSlider } from '../../ui/sliders.js';
import { setDynPill, refreshDynDefault } from '../../ui/dyn-pill.js';
import { BUILDER_ANTI, BUILDER_QUARKS, QUARK_FLAVOURS } from './config.js';

export function formatThirdsCharge(sum3) {
  if (sum3 === 0) return '0';
  if (sum3 % 3 === 0) {
    const whole = sum3 / 3;
    return whole > 0 ? `+${whole} e` : `−${Math.abs(whole)} e`;
  }
  const sign = sum3 > 0 ? '+' : '−';
  const absN = Math.abs(sum3);
  if (absN === 1) return `${sign}⅓ e`;
  if (absN === 2) return `${sign}⅔ e`;
  return `${sign}${absN}/3 e`;
}

export function calcHadron(isMeson, q1Idx, q2Idx, q3Idx) {
  const i1 = Math.max(0, Math.min(2, Math.round(q1Idx)));
  const i2 = Math.max(0, Math.min(2, Math.round(q2Idx)));
  const i3 = Math.max(0, Math.min(2, Math.round(q3Idx)));
  const q1 = BUILDER_QUARKS[i1];
  const q2 = isMeson ? BUILDER_ANTI[i2] : BUILDER_QUARKS[i2];
  const quarks = isMeson ? [q1, q2] : [q1, q2, BUILDER_QUARKS[i3]];
  const sum3 = quarks.reduce((acc, q) => acc + q.qNum, 0);
  const chargeStr = formatThirdsCharge(sum3);
  const formula = quarks.map(q => q.sym).join(isMeson ? ' ' : '');
  const exprStr = quarks.map(q => q.qStr.replace(/\s*e$/, '')).join(' + ').replace(/\+\s*−/g, '− ');

  let idEn = isMeson ? 'Composite Meson' : 'Composite Baryon';
  let idZh = isMeson ? '组合介子' : '组合重子';
  if (!isMeson) {
    const cnt = { u: 0, d: 0, s: 0 };
    quarks.forEach(q => { cnt[q.sym] = (cnt[q.sym] || 0) + 1; });
    if (cnt.u === 2 && cnt.d === 1) { idEn = 'Proton (p)'; idZh = '质子 (p)'; }
    else if (cnt.u === 1 && cnt.d === 2) { idEn = 'Neutron (n)'; idZh = '中子 (n)'; }
    else if (cnt.u === 3) { idEn = 'Delta⁺⁺ (uuu)'; idZh = 'Δ⁺⁺ 重子 (uuu)'; }
    else if (cnt.d === 3) { idEn = 'Delta⁻ (ddd)'; idZh = 'Δ⁻ 重子 (ddd)'; }
    else if (cnt.s === 1 && cnt.u === 1 && cnt.d === 1) { idEn = 'Lambda (Λ⁰)'; idZh = 'Λ⁰ 重子'; }
  } else {
    const aSym = BUILDER_QUARKS[i2].sym;
    if (q1.sym === 'u' && aSym === 'd') { idEn = 'Pion π⁺'; idZh = '正 π 介子 (π⁺)'; }
    else if (q1.sym === 'd' && aSym === 'u') { idEn = 'Pion π⁻'; idZh = '负 π 介子 (π⁻)'; }
    else if (q1.sym === aSym) { idEn = `Neutral Meson (${q1.sym}${q2.sym})`; idZh = `中性介子 (${q1.sym}${q2.sym})`; }
    else if (q1.sym === 'u' && aSym === 's') { idEn = 'Kaon K⁺'; idZh = '正 K 介子 (K⁺)'; }
    else if (q1.sym === 's' && aSym === 'u') { idEn = 'Kaon K⁻'; idZh = '负 K 介子 (K⁻)'; }
    else if (q1.sym === 'd' && aSym === 's') { idEn = 'Kaon K⁰'; idZh = '中性 K 介子 (K⁰)'; }
  }

  return { isMeson, quarks, sum3, chargeStr, formula, exprStr, idEn, idZh };
}

const LIB_CLASSES = [
  { sym: 'e⁻', titleEn: 'Electron (Lepton)', titleZh: '电子 e⁻（轻子）', lineEn: 'Charge −1e · Fundamental point particle', lineZh: '电荷 −1e · 基本粒子（无夸克结构）', col: '#38bdf8' },
  { sym: 'e⁺', titleEn: 'Positron (Antilepton)', titleZh: '正电子 e⁺（反轻子）', lineEn: 'Charge +1e · Antiparticle of electron', lineZh: '电荷 +1e · 电子的反粒子，属轻子', col: '#fb7185' },
  { sym: 'νₑ', titleEn: 'Electron Neutrino', titleZh: '电子中微子 νₑ（轻子）', lineEn: 'Charge 0 · Fundamental · Emitted in β⁺', lineZh: '电荷 0 · 基本粒子 · β⁺ 衰变放出', col: '#c084fc' },
  { sym: 'ν̄ₑ', titleEn: 'Antineutrino', titleZh: '电子反中微子 ν̄ₑ（轻子）', lineEn: 'Charge 0 · Fundamental · Emitted in β⁻', lineZh: '电荷 0 · 基本粒子 · β⁻ 衰变放出', col: '#a78bfa' },
  { sym: 'qqq', titleEn: 'Baryon (Hadron)', titleZh: '重子 Baryon（强子）', lineEn: '3 quarks · Experiences strong force', lineZh: '3 个夸克组成 · 受强核力（如质子/中子）', col: '#34d399' },
  { sym: 'qq̄', titleEn: 'Meson (Hadron)', titleZh: '介子 Meson（强子）', lineEn: '1 quark + 1 antiquark · Unstable hadron', lineZh: '1 夸克 + 1 反夸克 · 不稳定强子（如 π 介子）', col: '#f59e0b' }
];

let geomP2 = { orbs: [], cards: [], selCard: 0, betaRect: null };
let dragP2Beta = false;

function drawQuarkOrb(c, x, y, r, sym, qStr, col, labelTop = '') {
  c.save();
  c.fillStyle = col;
  c.globalAlpha = 0.20;
  c.beginPath(); c.arc(x, y, r + 5, 0, TAU); c.fill();
  c.globalAlpha = 1;
  c.fillStyle = 'rgba(15,23,42,.88)';
  c.strokeStyle = col;
  c.lineWidth = 2.4;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();

  c.fillStyle = '#ffffff';
  c.font = `700 ${Math.round(r * 0.72)}px ${MONO}`;
  c.textAlign = 'center';
  c.fillText(sym, x, y + r * 0.16);

  c.fillStyle = col;
  c.font = `650 ${Math.max(8.5, Math.round(r * 0.34))}px ${MONO}`;
  c.fillText(qStr, x, y + r + 14);
  if (labelTop) {
    c.fillStyle = 'rgba(242,241,238,.58)';
    c.font = `600 8.5px ${MONO}`;
    c.fillText(labelTop, x, y - r - 8);
  }
  c.restore();
}

export function dp2(dt = 0) {
  const modState = M.p2 || (M.p2 = { run: true, t: 0, phase: 0 });
  if (modState.phase === undefined) modState.phase = 0;

  if (dt > 0 && modState.run) {
    modState.phase += dt * 1.4;
    if (S.viewP2 === 'beta' && !dragP2Beta) {
      S.p2Prog = (S.p2Prog + dt * 0.24) % 1.0;
      const el = document.getElementById('sp2prog');
      if (el) {
        el.value = S.p2Prog.toFixed(2);
        paintSlider(el);
      }
    }
  }

  const v = ensureCanvas('p2');
  if (!v) return;
  const { ctx: c, w, h } = v;
  c.clearRect(0, 0, w, h);
  const p = pal('p2');
  drawGrid(c, w, h, p, 40);

  const compact = w < 460 || h < 260;
  const topPad = compact ? 52 : 68;
  const botPad = h - (compact ? 24 : 32);
  geomP2.orbs = [];
  geomP2.cards = [];
  geomP2.betaRect = null;

  /* --- VIEW 3: 6 QUARK FLAVOURS & LEPTONS/HADRONS LIBRARY --- */
  if (S.viewP2 === 'table') {
    const isClasses = S.p2Mode === 'b';
    const items = isClasses ? LIB_CLASSES : QUARK_FLAVOURS;
    const cols = 3;
    const rows = 2;
    const padX = compact ? 18 : 34;
    const gap = compact ? 8 : 14;
    const cw = Math.floor((w - padX * 2 - gap * (cols - 1)) / cols);
    const ch = Math.floor((botPad - topPad - 12 - gap * (rows - 1)) / rows);

    items.forEach((it, idx) => {
      const colIdx = idx % cols;
      const rowIdx = Math.floor(idx / cols);
      const x = padX + colIdx * (cw + gap);
      const y = topPad + 6 + rowIdx * (ch + gap);
      const isSel = geomP2.selCard === idx;
      geomP2.cards.push({ x, y, w: cw, h: ch, idx, item: it });

      c.save();
      c.fillStyle = isSel ? `rgba(${p.accRgb}, .16)` : 'rgba(255,255,255,.035)';
      c.strokeStyle = isSel ? it.col : 'rgba(255,255,255,.12)';
      c.lineWidth = isSel ? 1.8 : 1;
      c.beginPath(); c.roundRect(x, y, cw, ch, 12); c.fill(); c.stroke();

      c.fillStyle = it.col;
      c.font = `700 ${compact ? 17 : 22}px ${MONO}`;
      c.textAlign = 'left';
      c.fillText(it.sym, x + 14, y + (compact ? 26 : 32));

      if (!isClasses) {
        c.fillStyle = 'rgba(242,241,238,.54)';
        c.font = `650 ${compact ? 10 : 12}px ${MONO}`;
        c.textAlign = 'right';
        c.fillText(`${it.antiSym} (${it.antiQStr})`, x + cw - 12, y + (compact ? 24 : 30));
      }

      c.textAlign = 'left';
      c.fillStyle = p.ink;
      c.font = `650 ${compact ? 10 : 11.5}px ${MONO}`;
      const title = isClasses
        ? (APP.lang === 'zh' ? it.titleZh : it.titleEn)
        : (APP.lang === 'zh' ? it.nameZh : `${it.nameEn} quark`);
      c.fillText(title, x + 14, y + ch * 0.56);

      c.fillStyle = it.col;
      c.font = `600 ${compact ? 9 : 10}px ${MONO}`;
      const sub = isClasses
        ? (APP.lang === 'zh' ? it.lineZh : it.lineEn)
        : (APP.lang === 'zh' ? `夸克电荷 ${it.qStr} · 反夸克 ${it.antiQStr}` : `Charge ${it.qStr} · Antiquark ${it.antiQStr}`);
      c.fillText(sub, x + 14, y + ch * 0.79, cw - 24);
      c.restore();
    });
    return;
  }

  /* --- VIEW 2: β⁻ & β⁺ QUARK FLAVOUR TRANSITION --- */
  if (S.viewP2 === 'beta') {
    const isBp = S.p2Mode === 'b';
    const prog = Math.max(0, Math.min(1, V('p2Prog')));
    const cy = (topPad + botPad - 28) / 2;
    const hX = Math.round(w * (compact ? 0.34 : 0.36));
    const rightX = Math.round(w * (compact ? 0.78 : 0.76));
    geomP2.betaRect = { x: 24, y: topPad, w: w - 48, h: botPad - topPad - 34 };

    // Parent -> Daughter Hadron Confinement Halo
    c.save();
    c.fillStyle = `rgba(${p.accRgb}, .07)`;
    c.strokeStyle = prog > 0.65 ? p.green : p.wave;
    c.lineWidth = 2;
    c.beginPath(); c.arc(hX, cy, compact ? 54 : 74, 0, TAU); c.fill(); c.stroke();

    const rOrb = compact ? 16 : 21;
    // Spectator 1: u (+2/3)
    drawQuarkOrb(c, hX - (compact ? 22 : 30), cy - (compact ? 20 : 28), rOrb, 'u', '+⅔ e', '#38bdf8');
    // Spectator 2: u (for beta+) or d (for beta-)
    const spec2 = isBp ? BUILDER_QUARKS[0] : BUILDER_QUARKS[1];
    drawQuarkOrb(c, hX + (compact ? 22 : 30), cy - (compact ? 20 : 28), rOrb, spec2.sym, spec2.qStr, spec2.col);

    // Transforming bottom quark: d <-> u at prog >= 0.45
    const flipped = prog >= 0.45;
    const fromQ = isBp ? BUILDER_QUARKS[0] : BUILDER_QUARKS[1];
    const toQ = isBp ? BUILDER_QUARKS[1] : BUILDER_QUARKS[0];
    const activeQ = flipped ? toQ : fromQ;
    const pulseR = rOrb + Math.sin(prog * Math.PI) * 4;
    drawQuarkOrb(c, hX, cy + (compact ? 24 : 32), pulseR, activeQ.sym, activeQ.qStr, activeQ.col, flipped ? 'FLIPPED!' : `${fromQ.sym} → ${toQ.sym}`);

    c.fillStyle = p.ink; c.font = `700 11.5px ${MONO}`; c.textAlign = 'center';
    const baryonLbl = isBp
      ? (flipped ? 'Neutron (udd · 0)' : 'Proton (uud · +1e)')
      : (flipped ? 'Proton (uud · +1e)' : 'Neutron (udd · 0)');
    c.fillText(baryonLbl, hX, cy - (compact ? 64 : 84));

    // Emitted Leptons flying out as prog advances from 0.35 -> 1.0
    const fly = Math.max(0, Math.min(1, (prog - 0.35) / 0.65));
    if (fly > 0.02) {
      const lx = hX + 42 + fly * (rightX - hX - 30);
      const lyBeta = cy - 18 * fly;
      const lyNu = cy + 28 * fly;
      const bCol = isBp ? '#fb7185' : '#38bdf8';
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.setLineDash([4, 3]);
      c.beginPath(); c.moveTo(hX + 18, cy + 24); c.lineTo(lx, lyBeta); c.stroke();
      c.beginPath(); c.moveTo(hX + 18, cy + 24); c.lineTo(lx, lyNu); c.stroke();
      c.setLineDash([]);

      fillGlowDot(c, lx, lyBeta, 7, bCol, 0.30, bCol, 2.2);
      c.fillStyle = bCol; c.font = `700 11px ${MONO}`; c.textAlign = 'left';
      c.fillText(isBp ? 'β⁺ (e⁺, +1e)' : 'β⁻ (e⁻, −1e)', lx + 12, lyBeta + 4);

      fillGlowDot(c, lx, lyNu, 5, '#c084fc', 0.28, '#c084fc', 1.8);
      c.fillStyle = '#c084fc'; c.font = `650 10.5px ${MONO}`;
      c.fillText(isBp ? 'νₑ (0)' : 'ν̄ₑ (0)', lx + 12, lyNu + 4);
    }

    // Bottom conservation verification strip
    const boxY = botPad - 26;
    const boxX = compact ? 18 : 54;
    const boxW = w - boxX * 2;
    c.fillStyle = 'rgba(52,211,153,.10)';
    c.strokeStyle = 'rgba(52,211,153,.35)';
    c.lineWidth = 1;
    c.beginPath(); c.roundRect(boxX, boxY, boxW, 26, 8); c.fill(); c.stroke();
    c.fillStyle = p.ink; c.font = `650 ${compact ? 8.5 : 10}px ${MONO}`; c.textAlign = 'center';
    const sumTxt = isBp
      ? 'u → d + β⁺ + νₑ   ·   Charge: +⅔ e = (−⅓ e) + (+1 e) + 0   (No strong force for leptons)'
      : 'd → u + β⁻ + ν̄ₑ   ·   Charge: −⅓ e = (+⅔ e) + (−1 e) + 0   (No strong force for leptons)';
    c.fillText(sumTxt, w / 2, boxY + 16.5);
    c.restore();
    return;
  }

  /* --- VIEW 1: INTERACTIVE QUARK HADRON BUILDER (qqq / qq̄) --- */
  const isMeson = S.p2Mode === 'b';
  const had = calcHadron(isMeson, S.p2Q1, S.p2Q2, S.p2Q3);
  const hasRight = w > 540;
  const cx = hasRight ? Math.round(w * 0.34) : Math.round(w * 0.5);
  const cy = Math.round((topPad + botPad) / 2);
  const bagR = compact ? 56 : 76;

  // Confinement halo circle
  c.save();
  c.fillStyle = had.sum3 % 3 === 0 ? 'rgba(52,211,153,.09)' : `rgba(${p.accRgb}, .08)`;
  c.strokeStyle = had.sum3 % 3 === 0 ? p.green : p.wave;
  c.lineWidth = 2;
  c.beginPath(); c.arc(cx, cy, bagR, 0, TAU); c.fill(); c.stroke();

  const orbR = compact ? 18 : 23;
  const wob = Math.sin(modState.phase) * 2.5;
  const positions = isMeson
    ? [
        [cx - (compact ? 26 : 34), cy + wob, 'q₁', 'p2Q1', 'sp2q1'],
        [cx + (compact ? 26 : 34), cy - wob, 'q̄₂', 'p2Q2', 'sp2q2']
      ]
    : [
        [cx, cy - (compact ? 26 : 36) + wob, 'q₁', 'p2Q1', 'sp2q1'],
        [cx - (compact ? 28 : 38), cy + (compact ? 20 : 26) - wob, 'q₂', 'p2Q2', 'sp2q2'],
        [cx + (compact ? 28 : 38), cy + (compact ? 20 : 26) + wob, 'q₃', 'p2Q3', 'sp2q3']
      ];

  positions.forEach(([ox, oy, tag, sk, slId], idx) => {
    const q = had.quarks[idx];
    geomP2.orbs.push({ x: ox, y: oy, r: orbR + 6, sk, slId });
    drawQuarkOrb(c, ox, oy, orbR, q.sym, q.qStr, q.col, tag);
  });

  // Top-of-bag hadron title
  c.fillStyle = p.ink; c.font = `700 12px ${MONO}`; c.textAlign = 'center';
  c.fillText(`${APP.lang === 'zh' ? had.idZh : had.idEn}  (${had.formula})`, cx, cy - bagR - 14);
  c.restore();

  // Right Charge Balance & Ghost Comparison Card
  if (hasRight) {
    const rx = Math.round(w * 0.56);
    const rw = w - rx - 30;
    const ry = topPad + 16;
    const rh = Math.max(120, botPad - topPad - 32);
    c.save();
    c.fillStyle = 'rgba(255,255,255,.035)';
    c.strokeStyle = 'rgba(255,255,255,.12)';
    c.lineWidth = 1;
    c.beginPath(); c.roundRect(rx, ry, rw, rh, 14); c.fill(); c.stroke();

    c.fillStyle = p.label; c.font = `650 10px ${MONO}`; c.textAlign = 'left';
    c.fillText(APP.lang === 'zh' ? '9702 夸克电荷叠加校验' : 'QUARK CHARGE ADDITION', rx + 18, ry + 26);

    c.fillStyle = p.ink; c.font = `700 18px ${MONO}`;
    c.fillText(`${had.exprStr} = ${had.chargeStr}`, rx + 18, ry + 58);

    c.fillStyle = p.green; c.font = `650 12px ${MONO}`;
    const clsTxt = isMeson
      ? (APP.lang === 'zh' ? '分类：强子 → 介子 (1 夸克 + 1 反夸克)' : 'Class: Hadron → Meson (q q̄)')
      : (APP.lang === 'zh' ? '分类：强子 → 重子 (3 夸克)' : 'Class: Hadron → Baryon (3 quarks)');
    c.fillText(clsTxt, rx + 18, ry + 92);

    c.fillStyle = 'rgba(242,241,238,.66)'; c.font = `550 10px ${MONO}`;
    const tipTxt = APP.lang === 'zh' ? '点击左侧任意夸克球循环切换 u / d / s' : 'Click any quark orb on left to cycle u / d / s';
    c.fillText(tipTxt, rx + 18, ry + 120);

    if (S.ghost.p2) {
      const gh = calcHadron(S.ghost.p2.p2Mode === 'b', S.ghost.p2.p2Q1, S.ghost.p2.p2Q2, S.ghost.p2.p2Q3);
      c.strokeStyle = 'rgba(242,230,208,.28)';
      c.setLineDash([4, 3]);
      c.beginPath(); c.moveTo(rx + 16, ry + 142); c.lineTo(rx + rw - 16, ry + 142); c.stroke();
      c.setLineDash([]);
      c.fillStyle = p.sec; c.font = `600 10.5px ${MONO}`;
      c.fillText(`Ghost: ${gh.formula} (${gh.chargeStr}) · ${APP.lang === 'zh' ? gh.idZh : gh.idEn}`, rx + 18, ry + 166);
    }
    c.restore();
  }
}

export function bindDragP2() {
  const cv = canvases.p2;
  if (!cv) return;

  const scrubBeta = x => {
    if (!geomP2.betaRect) return;
    const br = geomP2.betaRect;
    const nextProg = Math.max(0, Math.min(1, Math.round(((x - br.x) / Math.max(60, br.w)) * 20) / 20));
    if (nextProg !== S.p2Prog) {
      S.p2Prog = nextProg;
      const el = document.getElementById('sp2prog');
      if (el) { el.value = nextProg.toFixed(2); paintSlider(el); }
      SFX.tick(820 + nextProg * 220);
      hooks.upd?.('p2');
      setDynPill('p2', `${S.p2Mode === 'b' ? 'β⁺' : 'β⁻'} · ${Math.round(nextProg * 100)}%`, true);
    }
  };

  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;

    if (S.viewP2 === 'builder') {
      for (const orb of geomP2.orbs) {
        if (Math.hypot(x - orb.x, y - orb.y) <= orb.r) {
          const nextIdx = (Math.round(S[orb.sk]) + 1) % 3;
          S[orb.sk] = nextIdx;
          const el = document.getElementById(orb.slId);
          if (el) { el.value = String(nextIdx); paintSlider(el); }
          SFX.tick(940);
          hooks.renderLiveEquations?.();
          hooks.upd?.('p2');
          refreshDynDefault('p2');
          hooks.drawActive?.(0);
          return;
        }
      }
    } else if (S.viewP2 === 'table') {
      for (const card of geomP2.cards) {
        if (x >= card.x && x <= card.x + card.w && y >= card.y && y <= card.y + card.h) {
          geomP2.selCard = card.idx;
          SFX.tick(920);
          const it = card.item;
          const msg = S.p2Mode === 'b'
            ? `${APP.lang === 'zh' ? it.titleZh : it.titleEn} · ${APP.lang === 'zh' ? it.lineZh : it.lineEn}`
            : `${APP.lang === 'zh' ? it.nameZh : it.nameEn} (${it.qStr}) ↔ ${it.antiSym} (${it.antiQStr})`;
          setDynPill('p2', msg, true);
          hooks.drawActive?.(0);
          return;
        }
      }
    } else if (S.viewP2 === 'beta') {
      dragP2Beta = true;
      cv.setPointerCapture(e.pointerId);
      scrubBeta(x);
    }
  });

  cv.addEventListener('pointermove', e => {
    if (APP.activeMod !== 'p2') return;
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (S.viewP2 === 'builder') {
      cv.style.cursor = geomP2.orbs.some(o => Math.hypot(x - o.x, y - o.y) <= o.r) ? 'pointer' : 'default';
    } else if (S.viewP2 === 'table') {
      cv.style.cursor = geomP2.cards.some(c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) ? 'pointer' : 'default';
    } else if (S.viewP2 === 'beta') {
      cv.style.cursor = 'ew-resize';
      if (dragP2Beta) scrubBeta(x);
    }
  });

  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => {
    if (dragP2Beta) { dragP2Beta = false; refreshDynDefault('p2'); }
  }));
}
