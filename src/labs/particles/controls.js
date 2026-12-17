/* ==========================================================================
   CIE AS Physics (9702, Topic 11) — Particle Physics Controls & Equations
   ========================================================================== */

import { $, ICO } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, stepSpring, hooks, drawActive } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { setBtnPlay, setBtnReset, syncPhysicsAccent } from '../../core/theme.js';
import { syncSegThumb } from '../../ui/liquid-pills.js';
import { setOdoVal, setPlainVal, eqKV } from '../../ui/odometer.js';
import { applyMagneticSnap, highlightLinkedHud, paintSlider } from '../../ui/sliders.js';
import { setDynPill } from '../../ui/dyn-pill.js';
import { ev, frac, op, fn, eqBlock, bindEqInteractions } from '../../ui/equations.js';
import { BUILDER_QUARKS, ELEMENTS } from './config.js';
import { bindDragP1, calcDecay, calcRutherford } from './nuclei.js';
import { bindDragP2, calcHadron } from './quarks.js';

export function syncP1Controls() {
  const isScat = S.viewP1 === 'scatter';
  const isDec = S.viewP1 === 'decay';
  const isSpec = S.viewP1 === 'spectrum';
  const modeBox = $('p1Modes');
  if (modeBox) {
    const btnA = modeBox.querySelector('button[data-mode="a"]');
    const btnB = modeBox.querySelector('button[data-mode="b"]');
    const btnC = modeBox.querySelector('button[data-mode="c"]');
    if (isScat) {
      if (btnA) btnA.textContent = T('p1BtnBeam');
      if (btnB) btnB.textContent = T('p1BtnProbe');
      if (btnC) btnC.textContent = T('p1BtnPlum');
    } else if (isDec) {
      if (btnA) btnA.textContent = T('p1BtnAlpha');
      if (btnB) btnB.textContent = T('p1BtnBetaM');
      if (btnC) btnC.textContent = T('p1BtnBetaP');
    } else {
      if (btnA) btnA.textContent = T('p1BtnBoth');
      if (btnB) btnB.textContent = T('p1BtnSpecA');
      if (btnC) btnC.textContent = T('p1BtnSpecB');
    }
    requestAnimationFrame(() => syncSegThumb(modeBox, true));
  }
  const lblE = $('lp1eText');
  if (lblE) lblE.textContent = T(isSpec ? 'p1LblEmax' : 'p1LblE');

  document.querySelectorAll('.p1-b').forEach(el => el.classList.toggle('hidden', !isScat));
  document.querySelectorAll('.p1-e').forEach(el => el.classList.toggle('hidden', isDec));
  document.querySelectorAll('.p1-z').forEach(el => el.classList.toggle('hidden', isSpec));
  document.querySelectorAll('.p1-a').forEach(el => el.classList.toggle('hidden', !isDec));
  document.querySelectorAll('.p1-split').forEach(el => el.classList.toggle('hidden', !isSpec));
}

export function syncP2Controls() {
  const isBuild = S.viewP2 === 'builder';
  const isBeta = S.viewP2 === 'beta';
  const isTable = S.viewP2 === 'table';
  const modeBox = $('p2Modes');
  if (modeBox) {
    const btnA = modeBox.querySelector('button[data-mode="a"]');
    const btnB = modeBox.querySelector('button[data-mode="b"]');
    if (isBuild) {
      if (btnA) btnA.textContent = T('p2BtnBar');
      if (btnB) btnB.textContent = T('p2BtnMes');
    } else if (isBeta) {
      if (btnA) btnA.textContent = T('p2BtnBm');
      if (btnB) btnB.textContent = T('p2BtnBp');
    } else {
      if (btnA) btnA.textContent = T('p2BtnQuarks');
      if (btnB) btnB.textContent = T('p2BtnClasses');
    }
    requestAnimationFrame(() => syncSegThumb(modeBox, true));
  }
  const lblQ2 = $('lp2q2Text');
  if (lblQ2) lblQ2.textContent = T(isBuild && S.p2Mode === 'b' ? 'p2LblQ2Anti' : 'p2LblQ2');

  document.querySelectorAll('.p2-q1, .p2-q2').forEach(el => el.classList.toggle('hidden', !isBuild));
  document.querySelectorAll('.p2-q3').forEach(el => el.classList.toggle('hidden', !isBuild || S.p2Mode === 'b'));
  document.querySelectorAll('.p2-prog').forEach(el => el.classList.toggle('hidden', !isBeta));
  document.querySelectorAll('#p2 .controls').forEach(el => el.classList.toggle('hidden', isTable));
}

export function syncPartGhostBtn(btnId = 'bp1g', modKey = 'p1') {
  const el = $(btnId);
  if (!el) return;
  const active = !!S.ghost[modKey];
  if (!el.firstElementChild) el.innerHTML = ICO.ghost;
  const tip = T(active ? 'ghostClear' : 'ghostPin');
  el.title = tip;
  el.setAttribute('aria-label', tip);
  el.setAttribute('aria-pressed', active ? 'true' : 'false');
  el.classList.toggle('is-ghost-on', active);
}

export function updPart(targetMod = null) {
  const run = m => !targetMod || targetMod === m;

  if (run('p1') && $('vp1b')) {
    const bFm = Math.round(S.p1B), eMeV = S.p1E, Z = Math.round(S.p1Z), A = Math.round(S.p1A), split = S.p1Split;
    setOdoVal($('vp1b'), String(bFm), 'fm');
    setOdoVal($('vp1e'), eMeV.toFixed(1), 'MeV');
    setPlainVal($('vp1z'), `${Z} (${ELEMENTS[Z] || 'X'})`);
    setOdoVal($('vp1a'), String(A), '');
    setOdoVal($('vp1split'), (split * 100).toFixed(0), '%');

    if (S.viewP1 === 'decay') {
      const dec = calcDecay(S.p1Mode, A, Z);
      $('lp1r1').textContent = T('p1RoEmit'); setPlainVal($('rp1ang'), dec.emit);
      $('lp1r2').textContent = T('p1RoDau'); setPlainVal($('rp1rmin'), `${dec.dA}/${dec.dZ} ${dec.daughterSym}`);
      $('lp1r3').textContent = T('p1RoN'); setOdoVal($('rp1z'), String(dec.neutrons), '');
      $('lp1r4').textContent = T('p1RoCons'); setPlainVal($('rp1aux'), 'A & Z OK');
      if ($('fp1res')) $('fp1res').innerHTML = eqKV([['Parent', `${dec.safeA}/${dec.safeZ} ${dec.parentSym}`], ['Daughter', `${dec.dA}/${dec.dZ} ${dec.daughterSym}`]]);
    } else if (S.viewP1 === 'spectrum') {
      const eBeta = split * eMeV;
      const eNu = eMeV - eBeta;
      const isPos = S.p1Mode === 'c';
      const spdTxt = split < 0.34
        ? (APP.lang === 'zh' ? '较低速' : 'Slow')
        : split < 0.67
          ? (APP.lang === 'zh' ? '中速' : 'Medium')
          : (APP.lang === 'zh' ? '高速' : 'Fast');
      $('lp1r1').textContent = T(isPos ? 'p1RoEbetaP' : 'p1RoEbetaM'); setOdoVal($('rp1ang'), eBeta.toFixed(2), 'MeV');
      $('lp1r2').textContent = T(isPos ? 'p1RoEnuPos' : 'p1RoEnuAnti'); setOdoVal($('rp1rmin'), eNu.toFixed(2), 'MeV');
      $('lp1r3').textContent = T('p1RoPeak'); setOdoVal($('rp1z'), eMeV.toFixed(1), 'MeV');
      $('lp1r4').textContent = T('p1RoSpeed'); setPlainVal($('rp1aux'), spdTxt);
      if ($('fp1res')) $('fp1res').innerHTML = eqKV([['E<sub>β</sub>', `${eBeta.toFixed(2)} MeV`], [isPos ? 'E<sub>ν</sub>' : 'E<sub>ν̄</sub>', `${eNu.toFixed(2)} MeV`]]);
    } else {
      const ruth = calcRutherford(bFm, eMeV, Z);
      $('lp1r1').textContent = T('p1RoTheta'); setOdoVal($('rp1ang'), ruth.thetaDeg.toFixed(1), '°');
      $('lp1r2').textContent = T('p1RoRmin'); setOdoVal($('rp1rmin'), ruth.rMin.toFixed(1), 'fm');
      $('lp1r3').textContent = T('p1RoZ'); setPlainVal($('rp1z'), `+${Z}e`);
      $('lp1r4').textContent = T('p1RoVerdict'); setPlainVal($('rp1aux'), ruth.thetaDeg >= 90 ? '>90° Dense + Core' : 'Empty Space');
      if ($('fp1res')) $('fp1res').innerHTML = eqKV([['θ', `${ruth.thetaDeg.toFixed(1)}°`], ['r<sub>min</sub>', `${ruth.rMin.toFixed(1)} fm`]]);
    }
  }

  if (run('p2') && $('vp2q1')) {
    const isMeson = S.p2Mode === 'b';
    const q1 = BUILDER_QUARKS[Math.max(0, Math.min(2, Math.round(S.p2Q1)))];
    const q2 = BUILDER_QUARKS[Math.max(0, Math.min(2, Math.round(S.p2Q2)))];
    const q3 = BUILDER_QUARKS[Math.max(0, Math.min(2, Math.round(S.p2Q3)))];
    setPlainVal($('vp2q1'), `${q1.sym} (${q1.qStr})`);
    setPlainVal($('vp2q2'), isMeson ? `${q2.antiSym} (${q2.antiQStr})` : `${q2.sym} (${q2.qStr})`);
    setPlainVal($('vp2q3'), `${q3.sym} (${q3.qStr})`);
    setOdoVal($('vp2prog'), String(Math.round(S.p2Prog * 100)), '%');

    if (S.viewP2 === 'beta') {
      const isBp = S.p2Mode === 'b';
      const flipped = S.p2Prog >= 0.45;
      $('lp2r1').textContent = T('p2RoParent'); setPlainVal($('rp2q'), isBp ? 'p (uud +1e)' : 'n (udd 0)');
      $('lp2r2').textContent = T('p2RoDau'); setPlainVal($('rp2cls'), isBp ? 'n (udd 0)' : 'p (uud +1e)');
      $('lp2r3').textContent = T('p2RoLept'); setPlainVal($('rp2id'), isBp ? 'β⁺ + νₑ' : 'β⁻ + ν̄ₑ');
      $('lp2r4').textContent = T('p2RoFlip'); setPlainVal($('rp2aux'), flipped ? (isBp ? 'u → d ✓' : 'd → u ✓') : (isBp ? 'u → d' : 'd → u'));
      if ($('fp2res')) $('fp2res').innerHTML = eqKV([['Decay', isBp ? 'β⁺ (u→d)' : 'β⁻ (d→u)'], ['Charge', 'Conserved']]);
    } else if (S.viewP2 === 'table') {
      const isClasses = S.p2Mode === 'b';
      $('lp2r1').textContent = T('p2RoCount'); setPlainVal($('rp2q'), isClasses ? 'Leptons & Hadrons' : 'u d s c t b');
      $('lp2r2').textContent = T('p2RoRule'); setPlainVal($('rp2cls'), isClasses ? 'Hadrons only' : 'Quarks only');
      $('lp2r3').textContent = T('p2RoProps'); setPlainVal($('rp2id'), 'Charge only (9702)');
      $('lp2r4').textContent = T('p2RoFund'); setPlainVal($('rp2aux'), isClasses ? 'Leptons = Yes' : 'Quarks = Yes');
      if ($('fp2res')) $('fp2res').innerHTML = eqKV([['Quarks', '6 Flavours'], ['Leptons', 'e⁻, νₑ']]);
    } else {
      const had = calcHadron(isMeson, S.p2Q1, S.p2Q2, S.p2Q3);
      $('lp2r1').textContent = T('p2RoQ'); setPlainVal($('rp2q'), had.chargeStr);
      $('lp2r2').textContent = T('p2RoCls'); setPlainVal($('rp2cls'), isMeson ? 'Meson (qq̄)' : 'Baryon (qqq)');
      $('lp2r3').textContent = T('p2RoId'); setPlainVal($('rp2id'), APP.lang === 'zh' ? had.idZh : had.idEn);
      $('lp2r4').textContent = T('p2RoSum'); setPlainVal($('rp2aux'), `${had.exprStr} = ${had.chargeStr}`);
      if ($('fp2res')) $('fp2res').innerHTML = eqKV([['Quarks', had.formula], ['Q', had.chargeStr]]);
    }
  }
}

export function renderPartEquations() {
  const lang = APP.lang;
  const f1 = $('fp1');
  if (f1) {
    if (S.viewP1 === 'decay') {
      f1.innerHTML = eqBlock(
        `<span class="eq-nuclide">${ev('A', 'A', 'sp1a')}${ev('Z', 'Z', 'sp1z')}</span>X${op('→')}Y${op('+')}emit`,
        [
          `α:${op('')}A−4, Z−2`,
          `β<sup>−</sup>:${op('')}A, Z+1`,
          `β<sup>+</sup>:${op('')}A, Z−1`,
          { html: lang === 'zh' ? 'γ：A、Z 均不变' : 'γ: A, Z unchanged', note: true }
        ]
      );
    } else if (S.viewP1 === 'spectrum') {
      const isPos = S.p1Mode === 'c';
      const betaSym = isPos ? 'E<sub>β⁺</sub>' : 'E<sub>β⁻</sub>';
      const nuSym = isPos ? 'E<sub>ν</sub>' : 'E<sub>ν̄</sub>';
      f1.innerHTML = eqBlock(
        `${ev('E<sub>total</sub>', 'E', 'sp1e')}${op('=')}${ev(betaSym, 'split', 'sp1split')}${op('+')}${nuSym}`,
        [
          { html: lang === 'zh' ? '总衰变能恒定' : 'E_total = constant', note: true },
          { html: lang === 'zh' ? 'E_β ↑ ⇒ β 速率越快' : 'E_β ↑ ⇒ faster β, E_ν ↓', note: true }
        ]
      );
    } else {
      f1.innerHTML = eqBlock(
        `θ${op('=')}2${fn('arctan')}(${frac(ev('Z', 'Z', 'sp1z') + 'k', ev('b', 'b', 'sp1b') + ev('E<sub>k</sub>', 'E', 'sp1e'))})`,
        [
          `${ev('b ↓', 'b', 'sp1b')}${op('⇒')}θ ↑`,
          `r<sub>min</sub>${op('∝')}${frac(ev('Z', 'Z', 'sp1z'), ev('E<sub>k</sub>', 'E', 'sp1e'))}`
        ],
        { compact: true }
      );
    }
  }

  const f2 = $('fp2');
  if (f2) {
    if (S.viewP2 === 'beta') {
      f2.innerHTML = S.p2Mode === 'b'
        ? eqBlock(
            `u${op('→')}d${op('+')}β<sup>+</sup>${op('+')}ν<sub>e</sub>`,
            [
              `p(uud)${op('→')}n(udd)`,
              `${ev(lang === 'zh' ? '演化进度' : 'Progress', 'prog', 'sp2prog')}`
            ]
          )
        : eqBlock(
            `d${op('→')}u${op('+')}β<sup>−</sup>${op('+')}ν̄<sub>e</sub>`,
            [
              `n(udd)${op('→')}p(uud)`,
              `${ev(lang === 'zh' ? '演化进度' : 'Progress', 'prog', 'sp2prog')}`
            ]
          );
    } else if (S.viewP2 === 'table') {
      f2.innerHTML = eqBlock(
        [
          `Q(u, c, t)${op('=')}+⅔e`,
          `Q(d, s, b)${op('=')}−⅓e`
        ],
        [
          `Baryon${op('=')}qqq`,
          `Meson${op('=')}qq̄`,
          { html: lang === 'zh' ? '轻子 (e⁻, νₑ) 为基本粒子' : 'Leptons (e⁻, νₑ) = fundamental', wide: true, note: true }
        ]
      );
    } else {
      f2.innerHTML = S.p2Mode === 'b'
        ? eqBlock(
            `Q${op('=')}${ev('q<sub>1</sub>', 'q1', 'sp2q1')}${op('+')}${ev('q̄<sub>2</sub>', 'q2', 'sp2q2')}`,
            [
              `u:${op('')}+⅔e`,
              `d, s:${op('')}−⅓e`
            ]
          )
        : eqBlock(
            `Q${op('=')}${ev('q<sub>1</sub>', 'q1', 'sp2q1')}${op('+')}${ev('q<sub>2</sub>', 'q2', 'sp2q2')}${op('+')}${ev('q<sub>3</sub>', 'q3', 'sp2q3')}`,
            [
              `p${op('=')}uud (+e)`,
              `n${op('=')}udd (0)`
            ]
          );
    }
  }
  bindEqInteractions();
}

export function refreshPartDynDefault(mod) {
  if (mod === 'p1') {
    const key = S.viewP1 === 'decay'
      ? 'p1DynDec'
      : S.viewP1 === 'spectrum'
        ? (S.p1Mode === 'c' ? 'p1DynSpecP' : 'p1DynSpec')
        : (S.p1Mode === 'c' ? 'p1DynPlum' : 'p1DynScat');
    setDynPill('p1', T(key), false);
  } else if (mod === 'p2') {
    const key = S.viewP2 === 'beta' ? (S.p2Mode === 'b' ? 'p2DynBetaP' : 'p2DynBetaM') : (S.viewP2 === 'table' ? 'p2DynTable' : 'p2DynBuild');
    setDynPill('p2', T(key), false);
  }
}

export function stepPartSprings(dt) {
  stepSpring('p1B', S.p1B, dt, 16);
  stepSpring('p1E', S.p1E, dt, 16);
  stepSpring('p1Z', S.p1Z, dt, 16);
  stepSpring('p1A', S.p1A, dt, 16);
  stepSpring('p1Split', S.p1Split, dt, 16);
  stepSpring('p2Prog', S.p2Prog, dt, 16);
}

export function syncPartLang() {
  if ($('bp1p')) {
    setBtnPlay('bp1p', M.p1.run);
    setBtnReset('bp1r');
    syncPartGhostBtn('bp1g', 'p1');
    syncP1Controls();
  }
  if ($('bp2p')) {
    setBtnPlay('bp2p', M.p2.run);
    setBtnReset('bp2r');
    syncPartGhostBtn('bp2g', 'p2');
    syncP2Controls();
  }
}

export function bindPartControls() {
  function bindModeSeg(boxId, modKey, stateKey, extraFn) {
    const box = $(boxId);
    if (!box) return;
    box.querySelectorAll('button[data-mode]').forEach(btn => btn.onclick = () => {
      if (btn.classList.contains('active')) return;
      box.querySelectorAll('button[data-mode]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      syncSegThumb(box, false);
      S[stateKey] = btn.dataset.mode;
      extraFn?.();
      if (APP.presetBatching) return;
      SFX.tick(920);
      hooks.renderLiveEquations?.();
      syncPhysicsAccent();
      updPart(modKey);
      refreshPartDynDefault(modKey);
      drawActive(0);
    });
  }

  function bindViewSeg(boxId, modKey, stateKey, extraFn) {
    const box = $(boxId);
    if (!box) return;
    box.querySelectorAll('button[data-view]').forEach(btn => btn.onclick = () => {
      if (btn.classList.contains('active')) return;
      box.querySelectorAll('button[data-view]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      syncSegThumb(box, false);
      S[stateKey] = btn.dataset.view;
      extraFn?.();
      if (APP.presetBatching) return;
      SFX.tick(960);
      hooks.renderLiveEquations?.();
      syncPhysicsAccent();
      updPart(modKey);
      refreshPartDynDefault(modKey);
      drawActive(0);
      if (window.innerWidth <= 640) hooks.syncMobileSheetPosition?.(true);
    });
  }

  bindModeSeg('p1Modes', 'p1', 'p1Mode', syncP1Controls);
  bindViewSeg('vP1Modes', 'p1', 'viewP1', syncP1Controls);
  bindModeSeg('p2Modes', 'p2', 'p2Mode', syncP2Controls);
  bindViewSeg('vP2Modes', 'p2', 'viewP2', syncP2Controls);

  const bindSl = (id, key, modKey) => {
    const el = $(id);
    if (!el) return;
    el.oninput = () => {
      const raw = parseFloat(el.value);
      const { val, snapped } = applyMagneticSnap(el, raw);
      if (snapped) {
        el.value = String(val);
        SFX.detent();
      } else {
        SFX.tick(780 + ((val - parseFloat(el.min)) / (parseFloat(el.max) - parseFloat(el.min) || 1)) * 240);
      }
      S[key] = val;
      hooks.clearPresetActive?.(modKey);
      highlightLinkedHud(id, el.closest('.ctrl')?.classList.contains('dragging') ? 0 : 600);
      paintSlider(el);
      updPart(modKey);
      refreshPartDynDefault(modKey);
      drawActive(0);
    };
  };

  bindSl('sp1b', 'p1B', 'p1');
  bindSl('sp1e', 'p1E', 'p1');
  bindSl('sp1z', 'p1Z', 'p1');
  bindSl('sp1a', 'p1A', 'p1');
  bindSl('sp1split', 'p1Split', 'p1');
  bindSl('sp2q1', 'p2Q1', 'p2');
  bindSl('sp2q2', 'p2Q2', 'p2');
  bindSl('sp2q3', 'p2Q3', 'p2');
  bindSl('sp2prog', 'p2Prog', 'p2');

  const bindPlayReset = (playId, resetId, modKey) => {
    if ($(playId)) {
      $(playId).onclick = () => {
        M[modKey].run = !M[modKey].run;
        setBtnPlay(playId, M[modKey].run);
        SFX.tick(M[modKey].run ? 960 : 640);
      };
    }
    if ($(resetId)) {
      $(resetId).onclick = () => {
        M[modKey].t = 0;
        M[modKey].phase = 0;
        if (modKey === 'p2') S.p2Prog = 0;
        SFX.tick(720);
        updPart(modKey);
        drawActive(0);
      };
    }
  };

  bindPlayReset('bp1p', 'bp1r', 'p1');
  bindPlayReset('bp2p', 'bp2r', 'p2');

  if ($('bp1g')) {
    syncPartGhostBtn('bp1g', 'p1');
    $('bp1g').onclick = () => {
      S.ghost.p1 = S.ghost.p1 ? null : { p1B: S.p1B, p1E: S.p1E, p1Z: S.p1Z };
      syncPartGhostBtn('bp1g', 'p1');
      SFX.tick(S.ghost.p1 ? 1020 : 680);
      setDynPill('p1', T(S.ghost.p1 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }
  if ($('bp2g')) {
    syncPartGhostBtn('bp2g', 'p2');
    $('bp2g').onclick = () => {
      S.ghost.p2 = S.ghost.p2 ? null : { p2Mode: S.p2Mode, p2Q1: S.p2Q1, p2Q2: S.p2Q2, p2Q3: S.p2Q3 };
      syncPartGhostBtn('bp2g', 'p2');
      SFX.tick(S.ghost.p2 ? 1020 : 680);
      setDynPill('p2', T(S.ghost.p2 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }

  bindDragP1();
  bindDragP2();
}
