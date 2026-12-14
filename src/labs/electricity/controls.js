/* ==========================================================================
   CIE AS Physics (9702, Topic 9.1) — Controls, Readouts & Equations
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
import { ev, frac, bindEqInteractions } from '../../ui/equations.js';
import { ELEC_E } from './config.js';
import { bindDragE1, fmtSci, fmtSpeed } from './current.js';

export function syncE1Controls() {
  const isStep = S.viewE1 === 'step';
  const isCharge = S.viewE1 === 'charge';
  document.querySelectorAll('.e1-geom').forEach(el => el.classList.toggle('hidden', isCharge));
  document.querySelectorAll('.e1-step').forEach(el => el.classList.toggle('hidden', !isStep));
  document.querySelectorAll('.e1-time').forEach(el => el.classList.toggle('hidden', !isCharge));
  const lblA = $('le1aText');
  if (lblA) lblA.textContent = T(isStep ? 'e1LblA1' : 'e1LblA');
}

export function syncElecGhostBtn() {
  const el = $('be1g');
  if (!el) return;
  const active = !!S.ghost.e1;
  if (!el.firstElementChild) el.innerHTML = ICO.ghost;
  const tip = T(active ? 'ghostClear' : 'ghostPin');
  el.title = tip;
  el.setAttribute('aria-label', tip);
  el.setAttribute('aria-pressed', active ? 'true' : 'false');
  el.classList.toggle('is-ghost-on', active);
}

export function updElec(targetMod = null) {
  if (!$('ve1i') || (targetMod && targetMod !== 'e1')) return;
  const nVal = Math.pow(10, S.e1LogN);
  const A_m2 = S.e1A * 1e-6;
  const v1 = S.e1I / (A_m2 * nVal * ELEC_E);
  const v2 = v1 / S.e1Ratio;
  const Q = S.e1I * S.e1T;
  const N = Q / ELEC_E;

  setOdoVal($('ve1i'), S.e1I.toFixed(1), 'A');
  setOdoVal($('ve1a'), S.e1A.toFixed(1), 'mm²');
  setPlainVal($('ve1n'), `${fmtSci(nVal, 2)} m⁻³`);
  setOdoVal($('ve1r'), S.e1Ratio.toFixed(2), '×');
  setOdoVal($('ve1t'), S.e1T.toFixed(1), 's');

  setPlainVal($('re1v'), fmtSpeed(v1));
  if (S.viewE1 === 'step') {
    $('le1r2').textContent = T('e1RoV2');
    setPlainVal($('re1q'), fmtSpeed(v2));
    $('le1r3').textContent = T('e1RoRatio');
    setPlainVal($('re1N'), `${(1 / S.e1Ratio).toFixed(2)}×`);
  } else {
    $('le1r2').textContent = T('e1RoQ');
    setOdoVal($('re1q'), Q.toFixed(1), 'C');
    $('le1r3').textContent = T('e1RoN');
    setPlainVal($('re1N'), fmtSci(N, 2));
  }
  $('le1r4').textContent = T('e1RoMat');
  setPlainVal($('re1n'), `${fmtSci(nVal, 2)} m⁻³`);

  if ($('fe1res')) {
    $('fe1res').innerHTML = S.viewE1 === 'charge'
      ? eqKV([['Q', `${Q.toFixed(1)} C`], ['N', fmtSci(N, 2)]])
      : S.viewE1 === 'step'
        ? eqKV([['v₁', fmtSpeed(v1)], ['v₂', fmtSpeed(v2)]])
        : eqKV([['v', fmtSpeed(v1)], ['Q (5 s)', `${(S.e1I * 5).toFixed(1)} C`]]);
  }
}

export function renderElecEquations() {
  const f1 = $('fe1');
  if (!f1) return;
  if (S.viewE1 === 'charge') {
    f1.innerHTML = `<div class="eq-hero">${ev('Q', 'Q')} = ${ev('I', 'I', 'se1i')} ${ev('t', 't', 'se1t')}</div>
      <div class="eq-sub-row">
        <span class="eq-clause">${ev('Q', 'Q')} = ${ev('N', 'N')} ${ev('e', 'e')}</span>
        <span class="eq-sep-dot">·</span>
        <span class="eq-clause">${ev('I', 'I', 'se1i')} = ${frac(ev('ΔQ', 'Q'), ev('Δt', 't', 'se1t'))}</span>
      </div>`;
  } else if (S.viewE1 === 'step') {
    f1.innerHTML = `<div class="eq-hero">${ev('I', 'I', 'se1i')} = ${ev('A₁', 'A', 'se1a')}n${ev('v₁', 'v')}q = ${ev('A₂', 'r', 'se1r')}n${ev('v₂', 'v')}q</div>
      <div class="eq-sub-row">
        <span class="eq-clause">${frac(ev('v₂', 'v'), ev('v₁', 'v'))} = ${frac(ev('A₁', 'A', 'se1a'), ev('A₂', 'r', 'se1r'))}</span>
        <span class="eq-sep-dot">·</span>
        <span class="eq-clause">${ev('I₁', 'I', 'se1i')} = ${ev('I₂', 'I', 'se1i')}</span>
      </div>`;
  } else {
    f1.innerHTML = `<div class="eq-hero">${ev('I', 'I', 'se1i')} = ${ev('A', 'A', 'se1a')}${ev('n', 'n', 'se1n')}${ev('v', 'v')}${ev('q', 'q')}</div>
      <div class="eq-sub-row">
        <span class="eq-clause">${ev('v', 'v')} = ${frac(ev('I', 'I', 'se1i'), ev('A', 'A', 'se1a') + ev('n', 'n', 'se1n') + ev('e', 'q'))}</span>
        <span class="eq-sep-dot">·</span>
        <span class="eq-clause">${ev('Q', 'Q')} = ${ev('I', 'I', 'se1i')}${ev('t', 't')}</span>
      </div>`;
  }
  bindEqInteractions();
}

export function refreshElecDynDefault(mod) {
  if (mod !== 'e1') return;
  const key = S.viewE1 === 'step' ? 'e1DynStep' : (S.viewE1 === 'charge' ? 'e1DynCharge' : 'e1DynTube');
  setDynPill('e1', T(key), false);
}

export function stepElecSprings(dt) {
  stepSpring('e1I', S.e1I, dt, 16);
  stepSpring('e1A', S.e1A, dt, 16);
  stepSpring('e1LogN', S.e1LogN, dt, 14);
  stepSpring('e1Ratio', S.e1Ratio, dt, 15);
  stepSpring('e1T', S.e1T, dt, 16);
}

export function syncElecLang() {
  if (!$('be1p')) return;
  setBtnPlay('be1p', M.e1.run);
  setBtnReset('be1r');
  syncElecGhostBtn();
  syncE1Controls();
}

export function bindElecControls() {
  const modeBox = $('e1Modes');
  if (modeBox) {
    modeBox.querySelectorAll('button[data-mode]').forEach(btn => btn.onclick = () => {
      if (btn.classList.contains('active')) return;
      modeBox.querySelectorAll('button[data-mode]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      syncSegThumb(modeBox, false);
      S.e1Mode = btn.dataset.mode;
      if (APP.presetBatching) return;
      SFX.tick(920);
      hooks.renderLiveEquations?.();
      syncPhysicsAccent();
      updElec('e1');
      refreshElecDynDefault('e1');
      drawActive(0);
    });
  }

  const viewBox = $('vE1Modes');
  if (viewBox) {
    viewBox.querySelectorAll('button[data-view]').forEach(btn => btn.onclick = () => {
      if (btn.classList.contains('active')) return;
      viewBox.querySelectorAll('button[data-view]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      syncSegThumb(viewBox, false);
      S.viewE1 = btn.dataset.view;
      syncE1Controls();
      if (APP.presetBatching) return;
      SFX.tick(960);
      hooks.renderLiveEquations?.();
      syncPhysicsAccent();
      updElec('e1');
      refreshElecDynDefault('e1');
      drawActive(0);
      if (window.innerWidth <= 640) hooks.syncMobileSheetPosition?.(true);
    });
  }

  const bindSl = (id, key) => {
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
      hooks.clearPresetActive?.('e1');
      highlightLinkedHud(id, el.closest('.ctrl')?.classList.contains('dragging') ? 0 : 600);
      paintSlider(el);
      updElec('e1');
      refreshElecDynDefault('e1');
      drawActive(0);
    };
  };

  bindSl('se1i', 'e1I');
  bindSl('se1a', 'e1A');
  bindSl('se1n', 'e1LogN');
  bindSl('se1r', 'e1Ratio');
  bindSl('se1t', 'e1T');

  if ($('be1p')) {
    $('be1p').onclick = () => {
      M.e1.run = !M.e1.run;
      setBtnPlay('be1p', M.e1.run);
      SFX.tick(M.e1.run ? 960 : 640);
    };
  }
  if ($('be1r')) {
    $('be1r').onclick = () => {
      M.e1.t = 0;
      M.e1.phase = 0;
      SFX.tick(720);
      drawActive(0);
    };
  }
  if ($('be1g')) {
    syncElecGhostBtn();
    $('be1g').onclick = () => {
      S.ghost.e1 = S.ghost.e1 ? null : { e1I: S.e1I, e1A: S.e1A, e1LogN: S.e1LogN };
      syncElecGhostBtn();
      SFX.tick(S.ghost.e1 ? 1020 : 680);
      setDynPill('e1', T(S.ghost.e1 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }

  bindDragE1();
}
