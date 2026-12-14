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
import { bindDragE2 } from './power.js';
import { bindDragE3, calcIV, calcLDR, calcNTC } from './resistance.js';

export function syncE1Controls() {
  const isStep = S.viewE1 === 'step';
  const isCharge = S.viewE1 === 'charge';
  document.querySelectorAll('.e1-geom').forEach(el => el.classList.toggle('hidden', isCharge));
  document.querySelectorAll('.e1-step').forEach(el => el.classList.toggle('hidden', !isStep));
  document.querySelectorAll('.e1-time').forEach(el => el.classList.toggle('hidden', !isCharge));
  const lblA = $('le1aText');
  if (lblA) lblA.textContent = T(isStep ? 'e1LblA1' : 'e1LblA');
}

export function syncE2Controls() {
  const isEnergy = S.viewE2 === 'energy';
  document.querySelectorAll('.e2-r2').forEach(el => el.classList.toggle('hidden', isEnergy));
  document.querySelectorAll('.e2-time').forEach(el => el.classList.toggle('hidden', !isEnergy));
}

export function syncE3Controls() {
  const isIv = S.viewE3 === 'iv';
  const isRho = S.viewE3 === 'rho';
  const isSen = S.viewE3 === 'sensor';
  const modeBox = $('e3Modes');
  if (modeBox) {
    modeBox.classList.toggle('hidden', !isIv);
    if (isIv) requestAnimationFrame(() => syncSegThumb(modeBox, true));
  }
  document.querySelectorAll('.e3-iv').forEach(el => el.classList.toggle('hidden', !isIv));
  document.querySelectorAll('.e3-r0').forEach(el => el.classList.toggle('hidden', !isIv || S.e3Mode === 'diode'));
  document.querySelectorAll('.e3-rho').forEach(el => el.classList.toggle('hidden', !isRho));
  document.querySelectorAll('.e3-sen').forEach(el => el.classList.toggle('hidden', !isSen));
}

export function syncElecGhostBtn(btnId = 'be1g', modKey = 'e1') {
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

export function updElec(targetMod = null) {
  const run = m => !targetMod || targetMod === m;

  if (run('e1') && $('ve1i')) {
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

  if (run('e2') && $('ve2v')) {
    const Vsup = S.e2V, R1 = S.e2R1, R2 = S.e2R2, tSel = S.e2T;
    const isPar = S.e2Mode === 'parallel';
    setOdoVal($('ve2v'), Vsup.toFixed(1), 'V');
    setOdoVal($('ve2r1'), R1.toFixed(1), 'Ω');
    setOdoVal($('ve2r2'), R2.toFixed(1), 'Ω');
    setOdoVal($('ve2t'), tSel.toFixed(1), 's');

    if (S.viewE2 === 'energy') {
      const I = Vsup / R1;
      const P = Vsup * I;
      const Q = I * tSel;
      const W = P * tSel;
      setOdoVal($('re2p'), P.toFixed(1), 'W');
      setOdoVal($('re2i'), I.toFixed(2), 'A');
      $('le2r3').textContent = T('e2RoW');
      setOdoVal($('re2w'), W.toFixed(1), 'J');
      $('le2r4').textContent = T('e2RoQ');
      setOdoVal($('re2q'), Q.toFixed(1), 'C');
      if ($('fe2res')) $('fe2res').innerHTML = eqKV([['P', `${P.toFixed(1)} W`], ['W', `${W.toFixed(1)} J`]]);
    } else {
      const I = isPar ? Vsup * (1 / R1 + 1 / R2) : Vsup / (R1 + R2);
      const P1 = isPar ? (Vsup * Vsup) / R1 : I * I * R1;
      const P2 = isPar ? (Vsup * Vsup) / R2 : I * I * R2;
      const Ptot = P1 + P2;
      setOdoVal($('re2p'), Ptot.toFixed(1), 'W');
      setOdoVal($('re2i'), I.toFixed(2), 'A');
      $('le2r3').textContent = T('e2RoP1');
      setOdoVal($('re2w'), P1.toFixed(1), 'W');
      $('le2r4').textContent = T('e2RoP2');
      setOdoVal($('re2q'), P2.toFixed(1), 'W');
      if ($('fe2res')) $('fe2res').innerHTML = eqKV([['P₁', `${P1.toFixed(1)} W`], ['P₂', `${P2.toFixed(1)} W`]]);
    }
  }

  if (run('e3') && $('ve3v')) {
    setOdoVal($('ve3v'), S.e3V.toFixed(1), 'V');
    setOdoVal($('ve3r0'), S.e3R0.toFixed(1), 'Ω');
    setPlainVal($('ve3rho'), `${S.e3Rho.toFixed(1)}×10⁻⁷ Ωm`);
    setOdoVal($('ve3l'), S.e3L.toFixed(1), 'm');
    setOdoVal($('ve3a'), S.e3A.toFixed(1), 'mm²');
    setOdoVal($('ve3lux'), String(S.e3Lux), '%');
    setOdoVal($('ve3tmp'), String(S.e3Tmp), '°C');

    if (S.viewE3 === 'rho') {
      const Rrho = (S.e3Rho * 1e-7 * S.e3L) / (S.e3A * 1e-6);
      const dia = 2 * Math.sqrt(S.e3A / Math.PI);
      $('le3r1').textContent = T('e3RoR'); setOdoVal($('re3r'), Rrho.toFixed(2), 'Ω');
      $('le3r2').textContent = T('e3RoDia'); setOdoVal($('re3i'), dia.toFixed(2), 'mm');
      $('le3r3').textContent = T('e3RoRho'); setPlainVal($('re3v'), `${S.e3Rho.toFixed(1)}×10⁻⁷`);
      $('le3r4').textContent = T('e3LblL'); setOdoVal($('re3g'), S.e3L.toFixed(1), 'm');
      if ($('fe3res')) $('fe3res').innerHTML = eqKV([['R', `${Rrho.toFixed(2)} Ω`], ['d', `${dia.toFixed(2)} mm`]]);
    } else if (S.viewE3 === 'sensor') {
      const rLdr = calcLDR(S.e3Lux);
      const rNtc = calcNTC(S.e3Tmp);
      $('le3r1').textContent = T('e3RoLdr'); setOdoVal($('re3r'), rLdr.toFixed(2), 'kΩ');
      $('le3r2').textContent = T('e3LblLux'); setOdoVal($('re3i'), String(S.e3Lux), '%');
      $('le3r3').textContent = T('e3RoNtc'); setOdoVal($('re3v'), rNtc.toFixed(2), 'kΩ');
      $('le3r4').textContent = T('e3LblTmp'); setOdoVal($('re3g'), String(S.e3Tmp), '°C');
      if ($('fe3res')) $('fe3res').innerHTML = eqKV([['LDR', `${rLdr.toFixed(2)} kΩ`], ['NTC', `${rNtc.toFixed(2)} kΩ`]]);
    } else {
      const I3 = calcIV(S.e3Mode, S.e3V, S.e3R0);
      const Rpt = Math.abs(I3) > 1e-3 ? Math.abs(S.e3V / I3) : Infinity;
      const Gpt = Math.abs(S.e3V) > 1e-3 ? Math.abs(I3 / S.e3V) : 0;
      $('le3r1').textContent = T('e3RoR'); setPlainVal($('re3r'), Number.isFinite(Rpt) ? `${Rpt.toFixed(2)} Ω` : '∞ Ω');
      $('le3r2').textContent = T('e3RoI'); setOdoVal($('re3i'), I3.toFixed(2), 'A');
      $('le3r3').textContent = T('e3RoV'); setOdoVal($('re3v'), S.e3V.toFixed(1), 'V');
      $('le3r4').textContent = T('e3RoG'); setOdoVal($('re3g'), Gpt.toFixed(2), 'S');
      if ($('fe3res')) $('fe3res').innerHTML = eqKV([['I', `${I3.toFixed(2)} A`], ['R = V/I', Number.isFinite(Rpt) ? `${Rpt.toFixed(2)} Ω` : '∞']]);
    }
  }
}

export function renderElecEquations() {
  const f1 = $('fe1');
  if (f1) {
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
  }

  const f2 = $('fe2');
  if (f2) {
    if (S.viewE2 === 'energy') {
      f2.innerHTML = `<div class="eq-hero">${ev('V', 'V', 'se2v')} = ${frac(ev('W', 'W'), ev('Q', 'Q'))}</div>
        <div class="eq-sub-row">
          <span class="eq-clause">${ev('P', 'P')} = ${ev('V', 'V', 'se2v')}${ev('I', 'I')} = ${frac(ev('V', 'V', 'se2v') + '²', ev('R₁', 'R', 'se2r1'))}</span>
          <span class="eq-sep-dot">·</span>
          <span class="eq-clause">${ev('W', 'W')} = ${ev('P', 'P')}${ev('t', 't', 'se2t')}</span>
        </div>`;
    } else if (S.e2Mode === 'parallel') {
      f2.innerHTML = `<div class="eq-hero">${ev('P', 'P')} = ${frac(ev('V', 'V', 'se2v') + '²', ev('R', 'R', 'se2r1'))}</div>
        <div class="eq-sub-row">
          <span class="eq-clause">${ev('P', 'P')} = ${ev('V', 'V', 'se2v')}${ev('I', 'I')}</span>
          <span class="eq-sep-dot">·</span>
          <span class="eq-clause">${ev('P₁', 'P')} : ${ev('P₂', 'P')} = ${frac('1', ev('R₁', 'R', 'se2r1'))} : ${frac('1', ev('R₂', 'R', 'se2r2'))}</span>
        </div>`;
    } else {
      f2.innerHTML = `<div class="eq-hero">${ev('P', 'P')} = ${ev('I', 'I')}²${ev('R', 'R', 'se2r1')}</div>
        <div class="eq-sub-row">
          <span class="eq-clause">${ev('P', 'P')} = ${ev('V', 'V', 'se2v')}${ev('I', 'I')}</span>
          <span class="eq-sep-dot">·</span>
          <span class="eq-clause">${ev('P₁', 'P')} : ${ev('P₂', 'P')} = ${ev('R₁', 'R', 'se2r1')} : ${ev('R₂', 'R', 'se2r2')}</span>
        </div>`;
    }
  }

  const f3 = $('fe3');
  if (f3) {
    if (S.viewE3 === 'rho') {
      f3.innerHTML = `<div class="eq-hero">${ev('R', 'R')} = ${frac(ev('ρ', 'rho', 'se3rho') + ' ' + ev('L', 'L', 'se3l'), ev('A', 'A', 'se3a'))}</div>
        <div class="eq-sub-row">
          <span class="eq-clause">${ev('A', 'A', 'se3a')} = ${frac('πd²', '4')}</span>
          <span class="eq-sep-dot">·</span>
          <span class="eq-clause">${ev('ρ', 'rho', 'se3rho')} = ${frac(ev('R', 'R') + ev('A', 'A', 'se3a'), ev('L', 'L', 'se3l'))}</span>
        </div>`;
    } else if (S.viewE3 === 'sensor') {
      f3.innerHTML = `<div class="eq-hero">${ev('Light ↑', 'lux', 'se3lux')} ⇒ R<sub>LDR</sub> ↓</div>
        <div class="eq-sub-row">
          <span class="eq-clause">${ev('Temp ↑', 'tmp', 'se3tmp')} ⇒ R<sub>NTC</sub> ↓</span>
          <span class="eq-sep-dot">·</span>
          <span class="eq-clause">R = ${frac('V', 'I')}</span>
        </div>`;
    } else {
      f3.innerHTML = `<div class="eq-hero">${ev('V', 'V', 'se3v')} = ${ev('I', 'I')}${ev('R', 'R', S.e3Mode === 'diode' ? '' : 'se3r0')}</div>
        <div class="eq-sub-row">
          <span class="eq-clause">${ev('R', 'R', S.e3Mode === 'diode' ? '' : 'se3r0')} = ${frac(ev('V', 'V', 'se3v'), ev('I', 'I'))}</span>
          <span class="eq-sep-dot">·</span>
          <span class="eq-clause">${S.e3Mode === 'ohmic' ? 'I ∝ V (const. T)' : (S.e3Mode === 'lamp' ? 'T ↑ ⇒ R ↑' : 'V > 0.6 V')}</span>
        </div>`;
    }
  }
  bindEqInteractions();
}

export function refreshElecDynDefault(mod) {
  if (mod === 'e1') {
    const key = S.viewE1 === 'step' ? 'e1DynStep' : (S.viewE1 === 'charge' ? 'e1DynCharge' : 'e1DynTube');
    setDynPill('e1', T(key), false);
  } else if (mod === 'e2') {
    const key = S.viewE2 === 'curve'
      ? 'e2DynCurve'
      : (S.viewE2 === 'compare' ? (S.e2Mode === 'parallel' ? 'e2DynCompPar' : 'e2DynCompSer') : 'e2DynEnergy');
    setDynPill('e2', T(key), false);
  } else if (mod === 'e3') {
    const key = S.viewE3 === 'rho'
      ? 'e3DynRho'
      : (S.viewE3 === 'sensor' ? 'e3DynSen' : (S.e3Mode === 'lamp' ? 'e3DynIvLamp' : (S.e3Mode === 'diode' ? 'e3DynIvDiode' : 'e3DynIvOhmic')));
    setDynPill('e3', T(key), false);
  }
}

export function stepElecSprings(dt) {
  stepSpring('e1I', S.e1I, dt, 16);
  stepSpring('e1A', S.e1A, dt, 16);
  stepSpring('e1LogN', S.e1LogN, dt, 14);
  stepSpring('e1Ratio', S.e1Ratio, dt, 15);
  stepSpring('e1T', S.e1T, dt, 16);
  stepSpring('e2V', S.e2V, dt, 16);
  stepSpring('e2R1', S.e2R1, dt, 16);
  stepSpring('e2R2', S.e2R2, dt, 16);
  stepSpring('e2T', S.e2T, dt, 16);
  stepSpring('e3V', S.e3V, dt, 18);
  stepSpring('e3R0', S.e3R0, dt, 16);
  stepSpring('e3Rho', S.e3Rho, dt, 15);
  stepSpring('e3L', S.e3L, dt, 16);
  stepSpring('e3A', S.e3A, dt, 16);
  stepSpring('e3Lux', S.e3Lux, dt, 16);
  stepSpring('e3Tmp', S.e3Tmp, dt, 16);
}

export function syncElecLang() {
  if ($('be1p')) {
    setBtnPlay('be1p', M.e1.run);
    setBtnReset('be1r');
    syncElecGhostBtn('be1g', 'e1');
    syncE1Controls();
  }
  if ($('be2p')) {
    setBtnPlay('be2p', M.e2.run);
    setBtnReset('be2r');
    syncElecGhostBtn('be2g', 'e2');
    syncE2Controls();
  }
  if ($('be3r')) {
    setBtnReset('be3r');
    syncElecGhostBtn('be3g', 'e3');
    syncE3Controls();
  }
}

export function bindElecControls() {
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
      updElec(modKey);
      refreshElecDynDefault(modKey);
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
      updElec(modKey);
      refreshElecDynDefault(modKey);
      drawActive(0);
      if (window.innerWidth <= 640) hooks.syncMobileSheetPosition?.(true);
    });
  }

  bindModeSeg('e1Modes', 'e1', 'e1Mode');
  bindViewSeg('vE1Modes', 'e1', 'viewE1', syncE1Controls);
  bindModeSeg('e2Modes', 'e2', 'e2Mode');
  bindViewSeg('vE2Modes', 'e2', 'viewE2', syncE2Controls);
  bindModeSeg('e3Modes', 'e3', 'e3Mode', syncE3Controls);
  bindViewSeg('vE3Modes', 'e3', 'viewE3', syncE3Controls);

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
      updElec(modKey);
      refreshElecDynDefault(modKey);
      drawActive(0);
    };
  };

  bindSl('se1i', 'e1I', 'e1');
  bindSl('se1a', 'e1A', 'e1');
  bindSl('se1n', 'e1LogN', 'e1');
  bindSl('se1r', 'e1Ratio', 'e1');
  bindSl('se1t', 'e1T', 'e1');

  bindSl('se2v', 'e2V', 'e2');
  bindSl('se2r1', 'e2R1', 'e2');
  bindSl('se2r2', 'e2R2', 'e2');
  bindSl('se2t', 'e2T', 'e2');

  bindSl('se3v', 'e3V', 'e3');
  bindSl('se3r0', 'e3R0', 'e3');
  bindSl('se3rho', 'e3Rho', 'e3');
  bindSl('se3l', 'e3L', 'e3');
  bindSl('se3a', 'e3A', 'e3');
  bindSl('se3lux', 'e3Lux', 'e3');
  bindSl('se3tmp', 'e3Tmp', 'e3');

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
        SFX.tick(720);
        drawActive(0);
      };
    }
  };

  bindPlayReset('be1p', 'be1r', 'e1');
  bindPlayReset('be2p', 'be2r', 'e2');
  if ($('be3r')) {
    $('be3r').onclick = () => {
      S.e3V = 4.0;
      if ($('se3v')) { $('se3v').value = '4.0'; paintSlider($('se3v')); }
      S.e3L = 2.0;
      if ($('se3l')) { $('se3l').value = '2.0'; paintSlider($('se3l')); }
      S.e3A = 1.0;
      if ($('se3a')) { $('se3a').value = '1.0'; paintSlider($('se3a')); }
      S.e3Lux = 40;
      if ($('se3lux')) { $('se3lux').value = '40'; paintSlider($('se3lux')); }
      S.e3Tmp = 25;
      if ($('se3tmp')) { $('se3tmp').value = '25'; paintSlider($('se3tmp')); }
      SFX.tick(720);
      updElec('e3');
      refreshElecDynDefault('e3');
      drawActive(0);
    };
  }

  if ($('be1g')) {
    syncElecGhostBtn('be1g', 'e1');
    $('be1g').onclick = () => {
      S.ghost.e1 = S.ghost.e1 ? null : { e1I: S.e1I, e1A: S.e1A, e1LogN: S.e1LogN };
      syncElecGhostBtn('be1g', 'e1');
      SFX.tick(S.ghost.e1 ? 1020 : 680);
      setDynPill('e1', T(S.ghost.e1 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }
  if ($('be2g')) {
    syncElecGhostBtn('be2g', 'e2');
    $('be2g').onclick = () => {
      S.ghost.e2 = S.ghost.e2 ? null : { e2Mode: S.e2Mode, e2V: S.e2V, e2R1: S.e2R1, e2R2: S.e2R2 };
      syncElecGhostBtn('be2g', 'e2');
      SFX.tick(S.ghost.e2 ? 1020 : 680);
      setDynPill('e2', T(S.ghost.e2 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }
  if ($('be3g')) {
    syncElecGhostBtn('be3g', 'e3');
    $('be3g').onclick = () => {
      S.ghost.e3 = S.ghost.e3 ? null : { e3Mode: S.e3Mode, e3R0: S.e3R0, e3Rho: S.e3Rho, e3L: S.e3L, e3A: S.e3A, e3Lux: S.e3Lux, e3Tmp: S.e3Tmp };
      syncElecGhostBtn('be3g', 'e3');
      SFX.tick(S.ghost.e3 ? 1020 : 680);
      setDynPill('e3', T(S.ghost.e3 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }

  bindDragE1();
  bindDragE2();
  bindDragE3();
}
