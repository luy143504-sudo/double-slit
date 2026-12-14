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
import { bindDragE4 } from './emf.js';
import { bindDragE5, solveKirchhoff } from './kirchhoff.js';
import { bindDragE6, calcDivider, calcPotentiometer } from './divider.js';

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

export function syncE4Controls() {
  const isSym = S.viewE4 === 'symbols';
  const modeBox = $('e4Modes');
  if (modeBox) {
    modeBox.classList.toggle('hidden', isSym);
    if (!isSym) requestAnimationFrame(() => syncSegThumb(modeBox, true));
  }
  document.querySelectorAll('.e4-sl').forEach(el => el.classList.toggle('hidden', isSym));
}

export function syncE5Controls() {
  const isLoop = S.viewE5 === 'loop';
  const isDer = S.viewE5 === 'derive';
  const isPot = S.viewE5 === 'potential';
  const modeBox = $('e5Modes');
  if (modeBox) {
    modeBox.classList.toggle('hidden', isPot);
    const btnA = modeBox.querySelector('button[data-mode="a"]');
    const btnB = modeBox.querySelector('button[data-mode="b"]');
    if (btnA) btnA.textContent = T(isDer ? 'e5BtnSer' : 'e5BtnSame');
    if (btnB) btnB.textContent = T(isDer ? 'e5BtnPar' : 'e5BtnOpp');
    if (!isPot) requestAnimationFrame(() => syncSegThumb(modeBox, true));
  }
  document.querySelectorAll('.e5-e1').forEach(el => el.classList.remove('hidden'));
  document.querySelectorAll('.e5-e2').forEach(el => el.classList.toggle('hidden', !isLoop));
  document.querySelectorAll('.e5-r1').forEach(el => el.classList.remove('hidden'));
  document.querySelectorAll('.e5-r2').forEach(el => el.classList.toggle('hidden', isPot));
  document.querySelectorAll('.e5-r3').forEach(el => el.classList.toggle('hidden', !isPot));
}

export function syncE6Controls() {
  const isDiv = S.viewE6 === 'divider';
  const isSen = S.viewE6 === 'sensor';
  const isNull = S.viewE6 === 'null';
  const modeBox = $('e6Modes');
  if (modeBox) {
    const btnA = modeBox.querySelector('button[data-mode="a"]');
    const btnB = modeBox.querySelector('button[data-mode="b"]');
    if (btnA) btnA.textContent = T(isNull ? 'e6BtnSingle' : (isSen ? 'e6BtnLdr' : 'e6BtnFix'));
    if (btnB) btnB.textContent = T(isNull ? 'e6BtnCmp' : (isSen ? 'e6BtnNtc' : 'e6BtnWire'));
    requestAnimationFrame(() => syncSegThumb(modeBox, true));
  }
  const lblVin = $('le6vinText');
  if (lblVin) lblVin.textContent = T(isNull ? 'e6LblE0' : 'e6LblVin');
  const lblR1 = $('le6r1Text');
  if (lblR1) lblR1.textContent = T(isSen ? 'e6LblRfix' : 'e6LblR1');

  document.querySelectorAll('.e6-vin').forEach(el => el.classList.remove('hidden'));
  document.querySelectorAll('.e6-r1').forEach(el => el.classList.toggle('hidden', isNull || (isDiv && S.e6Mode === 'b')));
  document.querySelectorAll('.e6-r2').forEach(el => el.classList.toggle('hidden', !(isDiv && S.e6Mode === 'a')));
  document.querySelectorAll('.e6-lux').forEach(el => el.classList.toggle('hidden', !(isSen && S.e6Mode === 'a')));
  document.querySelectorAll('.e6-tmp').forEach(el => el.classList.toggle('hidden', !(isSen && S.e6Mode === 'b')));
  document.querySelectorAll('.e6-ex').forEach(el => el.classList.toggle('hidden', !isNull));
  document.querySelectorAll('.e6-L').forEach(el => el.classList.toggle('hidden', !isNull && !(isDiv && S.e6Mode === 'b')));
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

  if (run('e4') && $('ve4E')) {
    const E = S.e4E, rInt = S.e4r, Rext = S.e4R;
    const closed = S.e4Mode === 'closed';
    const I4 = closed ? E / (Rext + rInt) : 0;
    const V4 = closed ? I4 * Rext : E;
    const Ir4 = E - V4;
    const eff = (V4 / E) * 100;
    setOdoVal($('ve4E'), E.toFixed(1), 'V');
    setOdoVal($('ve4r'), rInt.toFixed(1), 'Ω');
    setOdoVal($('ve4R'), Rext.toFixed(1), 'Ω');
    setOdoVal($('re4v'), V4.toFixed(2), 'V');
    setOdoVal($('re4i'), I4.toFixed(2), 'A');
    setOdoVal($('re4lv'), Ir4.toFixed(2), 'V');
    setOdoVal($('re4e'), eff.toFixed(0), '%');
    if ($('fe4res')) $('fe4res').innerHTML = eqKV([['V', `${V4.toFixed(2)} V`], ['Ir', `${Ir4.toFixed(2)} V`]]);
  }

  if (run('e5') && $('ve5e1')) {
    const E1 = S.e5E1, E2 = S.e5E2, R1 = S.e5R1, R2 = S.e5R2, R3 = S.e5R3;
    setOdoVal($('ve5e1'), E1.toFixed(1), 'V');
    setOdoVal($('ve5e2'), E2.toFixed(1), 'V');
    setOdoVal($('ve5r1'), R1.toFixed(1), 'Ω');
    setOdoVal($('ve5r2'), R2.toFixed(1), 'Ω');
    setOdoVal($('ve5r3'), R3.toFixed(1), 'Ω');

    if (S.viewE5 === 'derive') {
      const isPar = S.e5Mode === 'b';
      const Rtot = isPar ? (R1 * R2) / (R1 + R2) : R1 + R2;
      const I = E1 / Rtot;
      $('le5r1').textContent = T('e5RoRtot'); setOdoVal($('re5i1'), Rtot.toFixed(2), 'Ω');
      $('le5r2').textContent = T('e5RoItot'); setOdoVal($('re5i2'), I.toFixed(2), 'A');
      $('le5r3').textContent = T('e5RoV1'); setPlainVal($('re5i3'), isPar ? `${(E1 / R1).toFixed(2)} A` : `${(I * R1).toFixed(2)} V`);
      $('le5r4').textContent = T('e5RoV2'); setPlainVal($('re5eq'), isPar ? `${(E1 / R2).toFixed(2)} A` : `${(I * R2).toFixed(2)} V`);
      if ($('fe5res')) $('fe5res').innerHTML = eqKV([['R_tot', `${Rtot.toFixed(2)} Ω`], ['I', `${I.toFixed(2)} A`]]);
    } else {
      const sol = solveKirchhoff(E1, E2, R1, R2, R3, S.e5Mode === 'b');
      $('le5r1').textContent = T('e5RoI1'); setOdoVal($('re5i1'), sol.I1.toFixed(2), 'A');
      $('le5r2').textContent = T('e5RoI2'); setOdoVal($('re5i2'), sol.I2.toFixed(2), 'A');
      $('le5r3').textContent = T('e5RoI3'); setOdoVal($('re5i3'), sol.I3.toFixed(2), 'A');
      $('le5r4').textContent = T('e5RoJunc'); setOdoVal($('re5eq'), sol.VJ.toFixed(2), 'V');
      if ($('fe5res')) $('fe5res').innerHTML = eqKV([['I₁+I₂', `${sol.I3.toFixed(2)} A`], ['V_J', `${sol.VJ.toFixed(2)} V`]]);
    }
  }

  if (run('e6') && $('ve6vin')) {
    const Vin = S.e6Vin, R1 = S.e6R1, R2 = S.e6R2, lux = S.e6Lux, tmp = S.e6Tmp, Ex = S.e6Ex, L = S.e6L;
    setOdoVal($('ve6vin'), Vin.toFixed(1), 'V');
    setOdoVal($('ve6r1'), R1.toFixed(1), 'kΩ');
    setOdoVal($('ve6r2'), R2.toFixed(1), 'kΩ');
    setOdoVal($('ve6lux'), String(lux), '%');
    setOdoVal($('ve6tmp'), String(tmp), '°C');
    setOdoVal($('ve6ex'), Ex.toFixed(1), 'V');
    setOdoVal($('ve6L'), L.toFixed(1), 'cm');

    if (S.viewE6 === 'null') {
      const pot = calcPotentiometer(Vin, Ex, L);
      $('le6r1').textContent = T('e6RoVaj'); setOdoVal($('re6vout'), pot.Vaj.toFixed(2), 'V');
      $('le6r2').textContent = T('e6RoIg'); setOdoVal($('re6v1'), pot.Ig_mA.toFixed(0), 'mA');
      if (S.e6Mode === 'b') {
        const refL1 = S.ghost.e6 ? (S.ghost.e6.e6Ex / Math.max(0.5, S.ghost.e6.e6Vin)) * 100 : (1.5 / Vin) * 100;
        $('le6r3').textContent = T('e6RoCmp');
        setPlainVal($('re6ratio'), pot.outOfRange ? '—' : `${(pot.L0 / Math.max(1, refL1)).toFixed(2)}×`);
      } else {
        $('le6r3').textContent = T('e6RoL0');
        setPlainVal($('re6ratio'), pot.outOfRange ? '— (> E₀)' : `${pot.L0.toFixed(1)} cm`);
      }
      $('le6r4').textContent = 'V_AJ / E₀'; setOdoVal($('re6aux'), L.toFixed(1), '%');
      if ($('fe6res')) $('fe6res').innerHTML = eqKV([['V_AJ', `${pot.Vaj.toFixed(2)} V`], ['L₀', pot.outOfRange ? '—' : `${pot.L0.toFixed(1)} cm`]]);
    } else if (S.viewE6 === 'divider' && S.e6Mode === 'b') {
      const Vout = Vin * (L / 100);
      const V1 = Vin - Vout;
      $('le6r1').textContent = T('e6RoVout'); setOdoVal($('re6vout'), Vout.toFixed(2), 'V');
      $('le6r2').textContent = T('e6RoV1'); setOdoVal($('re6v1'), V1.toFixed(2), 'V');
      $('le6r3').textContent = T('e6RoRatio'); setOdoVal($('re6ratio'), L.toFixed(1), '%');
      $('le6r4').textContent = T('e6LblL'); setOdoVal($('re6aux'), L.toFixed(1), 'cm');
      if ($('fe6res')) $('fe6res').innerHTML = eqKV([['V_out', `${Vout.toFixed(2)} V`], ['L/L_tot', `${L.toFixed(0)}%`]]);
    } else {
      const isSen = S.viewE6 === 'sensor';
      const rSen = isSen ? (S.e6Mode === 'b' ? calcNTC(tmp) : calcLDR(lux)) : R2;
      const topR = isSen && S.e6Swap ? rSen : R1;
      const botR = isSen ? (S.e6Swap ? R1 : rSen) : R2;
      const div = calcDivider(Vin, topR, botR);
      $('le6r1').textContent = T('e6RoVout'); setOdoVal($('re6vout'), div.Vout.toFixed(2), 'V');
      $('le6r2').textContent = T('e6RoV1'); setOdoVal($('re6v1'), div.V1.toFixed(2), 'V');
      $('le6r3').textContent = T('e6RoRatio'); setOdoVal($('re6ratio'), (div.ratio * 100).toFixed(1), '%');
      if (isSen) {
        $('le6r4').textContent = T('e6RoRsen'); setOdoVal($('re6aux'), rSen.toFixed(2), 'kΩ');
        if ($('fe6res')) $('fe6res').innerHTML = eqKV([['V_out', `${div.Vout.toFixed(2)} V`], ['R_sen', `${rSen.toFixed(2)} kΩ`]]);
      } else {
        $('le6r4').textContent = T('e6RoI'); setOdoVal($('re6aux'), div.I_mA.toFixed(2), 'mA');
        if ($('fe6res')) $('fe6res').innerHTML = eqKV([['V_out', `${div.Vout.toFixed(2)} V`], ['V₁:V₂', `${topR.toFixed(1)}:${botR.toFixed(1)}`]]);
      }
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

  const f4 = $('fe4');
  if (f4) {
    f4.innerHTML = `<div class="eq-hero">${ev('E', 'E', 'se4E')} = ${ev('V', 'V')} + ${ev('I', 'I')}${ev('r', 'r', 'se4r')}</div>
      <div class="eq-sub-row">
        <span class="eq-clause">${ev('V', 'V')} = ${ev('E', 'E', 'se4E')} − ${ev('I', 'I')}${ev('r', 'r', 'se4r')}</span>
        <span class="eq-sep-dot">·</span>
        <span class="eq-clause">${ev('I', 'I')} = ${frac(ev('E', 'E', 'se4E'), ev('R', 'R', 'se4R') + ' + ' + ev('r', 'r', 'se4r'))}</span>
      </div>`;
  }

  const f5 = $('fe5');
  if (f5) {
    if (S.viewE5 === 'derive') {
      f5.innerHTML = S.e5Mode === 'b'
        ? `<div class="eq-hero">${frac('1', ev('R', 'R'))} = ${frac('1', ev('R₁', 'R1', 'se5r1'))} + ${frac('1', ev('R₂', 'R2', 'se5r2'))}</div>
           <div class="eq-sub-row"><span class="eq-clause">I = I₁ + I₂</span><span class="eq-sep-dot">·</span><span class="eq-clause">V = ${ev('E₁', 'E1', 'se5e1')}</span></div>`
        : `<div class="eq-hero">${ev('R', 'R')} = ${ev('R₁', 'R1', 'se5r1')} + ${ev('R₂', 'R2', 'se5r2')}</div>
           <div class="eq-sub-row"><span class="eq-clause">${ev('E₁', 'E1', 'se5e1')} = V₁ + V₂</span><span class="eq-sep-dot">·</span><span class="eq-clause">I = I₁ = I₂</span></div>`;
    } else {
      f5.innerHTML = `<div class="eq-hero">ΣI<sub>in</sub> = ΣI<sub>out</sub></div>
        <div class="eq-sub-row">
          <span class="eq-clause">I₁ + I₂ = I₃</span>
          <span class="eq-sep-dot">·</span>
          <span class="eq-clause">${ev('E₁', 'E1', 'se5e1')} = I₁${ev('R₁', 'R1', 'se5r1')} + I₃${ev('R₃', 'R3', 'se5r3')}</span>
        </div>`;
    }
  }

  const f6 = $('fe6');
  if (f6) {
    if (S.viewE6 === 'null') {
      f6.innerHTML = `<div class="eq-hero">${ev('V_AJ', 'Vaj')} = ${ev('E₀', 'Vin', 'se6vin')} · ${frac(ev('L', 'L', 'se6L'), '100 cm')}</div>
        <div class="eq-sub-row">
          <span class="eq-clause">${S.e6Mode === 'b' ? `${frac('V₁', 'V₂')} = ${frac('L₁', 'L₂')}` : `Null I_G = 0 ⇒ ${ev('E_X', 'Ex', 'se6ex')} = V_AJ`}</span>
          <span class="eq-sep-dot">·</span>
          <span class="eq-clause">${ev('E_X', 'Ex', 'se6ex')} &lt; ${ev('E₀', 'Vin', 'se6vin')}</span>
        </div>`;
    } else if (S.viewE6 === 'divider' && S.e6Mode === 'b') {
      f6.innerHTML = `<div class="eq-hero">${ev('V_out', 'Vout')} = ${ev('V_in', 'Vin', 'se6vin')} · ${frac(ev('L', 'L', 'se6L'), 'L_tot')}</div>
        <div class="eq-sub-row">
          <span class="eq-clause">0 ≤ V_out ≤ ${ev('V_in', 'Vin', 'se6vin')}</span>
          <span class="eq-sep-dot">·</span>
          <span class="eq-clause">V₁ + V_out = ${ev('V_in', 'Vin', 'se6vin')}</span>
        </div>`;
    } else if (S.viewE6 === 'sensor') {
      const senSl = S.e6Mode === 'b' ? 'se6tmp' : 'se6lux';
      const senSym = S.e6Mode === 'b' ? 'R_NTC' : 'R_LDR';
      const botSym = S.e6Swap ? ev('R_fix', 'R1', 'se6r1') : ev(senSym, 'R2', senSl);
      f6.innerHTML = `<div class="eq-hero">${ev('V_out', 'Vout')} = ${ev('V_in', 'Vin', 'se6vin')} · ${frac(botSym, ev('R_fix', 'R1', 'se6r1') + ' + ' + ev(senSym, 'R2', senSl))}</div>
        <div class="eq-sub-row">
          <span class="eq-clause">${S.e6Mode === 'b' ? `${ev('Temp ↑', 'tmp', 'se6tmp')} ⇒ R_NTC ↓` : `${ev('Light ↑', 'lux', 'se6lux')} ⇒ R_LDR ↓`}</span>
          <span class="eq-sep-dot">·</span>
          <span class="eq-clause">V₁ / V₂ = R₁ / R₂</span>
        </div>`;
    } else {
      f6.innerHTML = `<div class="eq-hero">${ev('V_out', 'Vout')} = ${ev('V_in', 'Vin', 'se6vin')} · ${frac(ev('R₂', 'R2', 'se6r2'), ev('R₁', 'R1', 'se6r1') + ' + ' + ev('R₂', 'R2', 'se6r2'))}</div>
        <div class="eq-sub-row">
          <span class="eq-clause">${frac('V₁', ev('V_out', 'Vout'))} = ${frac(ev('R₁', 'R1', 'se6r1'), ev('R₂', 'R2', 'se6r2'))}</span>
          <span class="eq-sep-dot">·</span>
          <span class="eq-clause">V₁ + V_out = ${ev('V_in', 'Vin', 'se6vin')}</span>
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
  } else if (mod === 'e4') {
    const key = S.viewE4 === 'symbols'
      ? 'e4DynSym'
      : (S.viewE4 === 'vi' ? 'e4DynVi' : (S.e4Mode === 'open' ? 'e4DynOpen' : 'e4DynCir'));
    setDynPill('e4', T(key), false);
  } else if (mod === 'e5') {
    const key = S.viewE5 === 'derive' ? 'e5DynDerive' : (S.viewE5 === 'potential' ? 'e5DynPot' : 'e5DynLoop');
    setDynPill('e5', T(key), false);
  } else if (mod === 'e6') {
    let key = 'e6DynDivFix';
    if (S.viewE6 === 'null') {
      const pot = calcPotentiometer(S.e6Vin, S.e6Ex, S.e6L);
      key = pot.outOfRange ? 'e6DynNullOver' : (pot.isBalanced ? 'e6DynNullBal' : 'e6DynNull');
    } else if (S.viewE6 === 'sensor') {
      key = S.e6Mode === 'b' ? 'e6DynSenNtc' : 'e6DynSenLdr';
    } else if (S.e6Mode === 'b') {
      key = 'e6DynDivWire';
    }
    setDynPill('e6', T(key), false);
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
  stepSpring('e4E', S.e4E, dt, 16);
  stepSpring('e4r', S.e4r, dt, 16);
  stepSpring('e4R', S.e4R, dt, 16);
  stepSpring('e5E1', S.e5E1, dt, 16);
  stepSpring('e5E2', S.e5E2, dt, 16);
  stepSpring('e5R1', S.e5R1, dt, 16);
  stepSpring('e5R2', S.e5R2, dt, 16);
  stepSpring('e5R3', S.e5R3, dt, 16);
  stepSpring('e6Vin', S.e6Vin, dt, 16);
  stepSpring('e6R1', S.e6R1, dt, 16);
  stepSpring('e6R2', S.e6R2, dt, 16);
  stepSpring('e6Lux', S.e6Lux, dt, 16);
  stepSpring('e6Tmp', S.e6Tmp, dt, 16);
  stepSpring('e6Ex', S.e6Ex, dt, 16);
  stepSpring('e6L', S.e6L, dt, 16);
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
  if ($('be4p')) {
    setBtnPlay('be4p', M.e4.run);
    setBtnReset('be4r');
    syncElecGhostBtn('be4g', 'e4');
    syncE4Controls();
  }
  if ($('be5p')) {
    setBtnPlay('be5p', M.e5.run);
    setBtnReset('be5r');
    syncElecGhostBtn('be5g', 'e5');
    syncE5Controls();
  }
  if ($('be6p')) {
    setBtnPlay('be6p', M.e6.run);
    setBtnReset('be6r');
    syncElecGhostBtn('be6g', 'e6');
    syncE6Controls();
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
  bindModeSeg('e4Modes', 'e4', 'e4Mode', syncE4Controls);
  bindViewSeg('vE4Modes', 'e4', 'viewE4', syncE4Controls);
  bindModeSeg('e5Modes', 'e5', 'e5Mode', syncE5Controls);
  bindViewSeg('vE5Modes', 'e5', 'viewE5', syncE5Controls);
  bindModeSeg('e6Modes', 'e6', 'e6Mode', syncE6Controls);
  bindViewSeg('vE6Modes', 'e6', 'viewE6', syncE6Controls);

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

  bindSl('se4E', 'e4E', 'e4');
  bindSl('se4r', 'e4r', 'e4');
  bindSl('se4R', 'e4R', 'e4');

  bindSl('se5e1', 'e5E1', 'e5');
  bindSl('se5e2', 'e5E2', 'e5');
  bindSl('se5r1', 'e5R1', 'e5');
  bindSl('se5r2', 'e5R2', 'e5');
  bindSl('se5r3', 'e5R3', 'e5');

  bindSl('se6vin', 'e6Vin', 'e6');
  bindSl('se6r1', 'e6R1', 'e6');
  bindSl('se6r2', 'e6R2', 'e6');
  bindSl('se6lux', 'e6Lux', 'e6');
  bindSl('se6tmp', 'e6Tmp', 'e6');
  bindSl('se6ex', 'e6Ex', 'e6');
  bindSl('se6L', 'e6L', 'e6');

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
  bindPlayReset('be4p', 'be4r', 'e4');
  bindPlayReset('be5p', 'be5r', 'e5');
  bindPlayReset('be6p', 'be6r', 'e6');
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
  if ($('be4g')) {
    syncElecGhostBtn('be4g', 'e4');
    $('be4g').onclick = () => {
      S.ghost.e4 = S.ghost.e4 ? null : { e4E: S.e4E, e4r: S.e4r, e4R: S.e4R };
      syncElecGhostBtn('be4g', 'e4');
      SFX.tick(S.ghost.e4 ? 1020 : 680);
      setDynPill('e4', T(S.ghost.e4 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }
  if ($('be5g')) {
    syncElecGhostBtn('be5g', 'e5');
    $('be5g').onclick = () => {
      S.ghost.e5 = S.ghost.e5 ? null : { e5Mode: S.e5Mode, e5E1: S.e5E1, e5E2: S.e5E2, e5R1: S.e5R1, e5R2: S.e5R2, e5R3: S.e5R3 };
      syncElecGhostBtn('be5g', 'e5');
      SFX.tick(S.ghost.e5 ? 1020 : 680);
      setDynPill('e5', T(S.ghost.e5 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }
  if ($('be6g')) {
    syncElecGhostBtn('be6g', 'e6');
    $('be6g').onclick = () => {
      S.ghost.e6 = S.ghost.e6 ? null : { e6Mode: S.e6Mode, e6Vin: S.e6Vin, e6R1: S.e6R1, e6R2: S.e6R2, e6Swap: S.e6Swap, e6Ex: S.e6Ex, e6L: S.e6L };
      syncElecGhostBtn('be6g', 'e6');
      SFX.tick(S.ghost.e6 ? 1020 : 680);
      setDynPill('e6', T(S.ghost.e6 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }

  bindDragE1();
  bindDragE2();
  bindDragE3();
  bindDragE4();
  bindDragE5();
  bindDragE6();
}
