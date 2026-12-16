/* ==========================================================================
   CIE AS Physics (9702, Topics 1–6) — Mechanics Controls & Equations
   ========================================================================== */

import { $, ICO } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, SP, stepSpring, hooks, drawActive } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { setBtnPlay, setBtnReset, syncPhysicsAccent } from '../../core/theme.js';
import { syncSegThumb } from '../../ui/liquid-pills.js';
import { setOdoVal, setPlainVal, eqKV } from '../../ui/odometer.js';
import { applyMagneticSnap, highlightLinkedHud, paintSlider } from '../../ui/sliders.js';
import { setDynPill } from '../../ui/dyn-pill.js';
import { ev, frac, op, fn, eqBlock, bindEqInteractions } from '../../ui/equations.js';
import { MECH_G } from './config.js';
import { bindDragK1, calcProjectile, calcSUVAT } from './kinematics.js';
import { bindDragK2, calcCollision, sampleTerminalVelocity, evalTerminalAt } from './dynamics.js';
import { bindDragK3, calcBeamMoments, calcThreeForces } from './equilibrium.js';
import { bindDragK4, calcHydroPressure, calcUpthrust, calcBuoyancy } from './fluids.js';
import { bindK5CanvasInteraction, calcPower, calcRamp, calcWork } from './energy.js';
import { bindK6CanvasInteraction, calcCurveState, calcHooke, calcYoung } from './materials.js';

export function syncK1Controls() {
  const isGraphs = S.viewK1 === 'graphs';
  const isProj = S.viewK1 === 'projectile';
  const isDrop = S.viewK1 === 'drop';
  const modeBox = $('k1Modes');
  if (modeBox) {
    modeBox.classList.toggle('hidden', !isProj);
    if (isProj) requestAnimationFrame(() => syncSegThumb(modeBox, true));
  }
  document.querySelectorAll('.k1-u, .k1-t').forEach(el => el.classList.remove('hidden'));
  document.querySelectorAll('.k1-a').forEach(el => el.classList.toggle('hidden', !isGraphs));
  document.querySelectorAll('.k1-ang').forEach(el => el.classList.toggle('hidden', !isProj));
}

export function syncK2Controls() {
  const isCol = S.viewK2 === 'collision';
  const isTerm = S.viewK2 === 'terminal';
  const isImp = S.viewK2 === 'impulse';
  const modeBox = $('k2Modes');
  if (modeBox) {
    const btnA = modeBox.querySelector('button[data-mode="a"]');
    const btnB = modeBox.querySelector('button[data-mode="b"]');
    const btnC = modeBox.querySelector('button[data-mode="c"]');
    if (isCol) {
      if (btnA) btnA.textContent = T('k2BtnEl');
      if (btnB) btnB.textContent = T('k2BtnInel');
      if (btnC) btnC.textContent = T('k2BtnExp');
    } else if (isTerm) {
      if (btnA) btnA.textContent = T('k2BtnFree');
      if (btnB) btnB.textContent = T('k2BtnChute');
      if (btnC) btnC.textContent = T('k2BtnHighD');
    } else {
      if (btnA) btnA.textContent = T('k2BtnHard');
      if (btnB) btnB.textContent = T('k2BtnSoft');
      if (btnC) btnC.textContent = T('k2BtnCmp');
    }
    requestAnimationFrame(() => syncSegThumb(modeBox, true));
  }
  const isExp = isCol && S.k2Mode === 'c';
  document.querySelectorAll('.k2-m1').forEach(el => el.classList.remove('hidden'));
  document.querySelectorAll('.k2-u1').forEach(el => el.classList.toggle('hidden', isTerm || isExp));
  document.querySelectorAll('.k2-m2').forEach(el => el.classList.toggle('hidden', !isCol));
  document.querySelectorAll('.k2-u2').forEach(el => el.classList.toggle('hidden', !isCol || isExp));
  document.querySelectorAll('.k2-drag, .k2-t').forEach(el => el.classList.toggle('hidden', !isTerm));
  document.querySelectorAll('.k2-dt').forEach(el => el.classList.toggle('hidden', !isImp));
}

export function syncK3Controls() {
  const isBeam = S.viewK3 === 'beam';
  const isCpl = S.viewK3 === 'couple';
  const isTri = S.viewK3 === 'triangle';
  const modeBox = $('k3Modes');
  if (modeBox) {
    const btnA = modeBox.querySelector('button[data-mode="a"]');
    const btnB = modeBox.querySelector('button[data-mode="b"]');
    if (isBeam) {
      if (btnA) btnA.textContent = T('k3BtnVert');
      if (btnB) btnB.textContent = T('k3BtnAng');
    } else if (isCpl) {
      if (btnA) btnA.textContent = T('k3BtnCen');
      if (btnB) btnB.textContent = T('k3BtnOff');
    } else {
      if (btnA) btnA.textContent = T('k3BtnEq');
      if (btnB) btnB.textContent = T('k3BtnUnb');
    }
    requestAnimationFrame(() => syncSegThumb(modeBox, true));
  }
  const f1Name = document.querySelector('#k3 .k3-f1 .ctrl-name');
  if (f1Name) f1Name.textContent = T(isTri ? 'k3LblF1W' : (isCpl ? 'k3LblF1Cpl' : 'k3LblF1'));
  const d1Name = document.querySelector('#k3 .k3-d1 .ctrl-name');
  if (d1Name) d1Name.textContent = T(isCpl ? 'k3LblD1Cpl' : 'k3LblD1');

  document.querySelectorAll('.k3-f1').forEach(el => el.classList.remove('hidden'));
  document.querySelectorAll('.k3-d1').forEach(el => el.classList.toggle('hidden', isTri));
  document.querySelectorAll('.k3-f2, .k3-d2').forEach(el => el.classList.toggle('hidden', !isBeam));
  document.querySelectorAll('.k3-ang').forEach(el => el.classList.toggle('hidden', !(isBeam && S.k3Mode === 'b')));
  document.querySelectorAll('.k3-off').forEach(el => el.classList.toggle('hidden', !(isCpl && S.k3Mode === 'b')));
  document.querySelectorAll('.k3-th1, .k3-th2').forEach(el => el.classList.toggle('hidden', !isTri));
}

export function syncK4Controls() {
  const isHydro = S.viewK4 === 'hydro';
  const isUp = S.viewK4 === 'upthrust';
  const isFloat = S.viewK4 === 'float';
  const modeBox = $('k4Modes');
  if (modeBox) {
    modeBox.classList.toggle('hidden', isUp);
    const btnA = modeBox.querySelector('button[data-mode="a"]');
    const btnB = modeBox.querySelector('button[data-mode="b"]');
    if (isHydro) {
      if (btnA) btnA.textContent = T('k4BtnGauge');
      if (btnB) btnB.textContent = T('k4BtnTotal');
    } else if (isFloat) {
      if (btnA) btnA.textContent = T('k4BtnFree');
      if (btnB) btnB.textContent = T('k4BtnScale');
    }
    if (!isUp) requestAnimationFrame(() => syncSegThumb(modeBox, true));
  }
  const hName = document.querySelector('#k4 .k4-h .ctrl-name');
  if (hName) hName.textContent = T(isUp ? 'k4LblH1' : 'k4LblH');

  document.querySelectorAll('.k4-rho').forEach(el => el.classList.remove('hidden'));
  document.querySelectorAll('.k4-h').forEach(el => el.classList.toggle('hidden', isFloat));
  document.querySelectorAll('.k4-l, .k4-a').forEach(el => el.classList.toggle('hidden', isHydro));
  document.querySelectorAll('.k4-obj').forEach(el => el.classList.toggle('hidden', !isFloat));
}

export function syncK5Controls() {
  const isWork = S.viewK5 === 'work';
  const isRamp = S.viewK5 === 'ramp';
  const isPower = S.viewK5 === 'power';
  const modeBox = $('k5Modes');
  if (modeBox) {
    const btnA = modeBox.querySelector('button[data-mode="a"]');
    const btnB = modeBox.querySelector('button[data-mode="b"]');
    if (isWork) {
      if (btnA) btnA.textContent = T('k5BtnSmooth');
      if (btnB) btnB.textContent = T('k5BtnRough');
    } else if (isRamp) {
      if (btnA) btnA.textContent = T('k5BtnIdeal');
      if (btnB) btnB.textContent = T('k5BtnLoss');
    } else {
      if (btnA) btnA.textContent = T('k5BtnLevel');
      if (btnB) btnB.textContent = T('k5BtnHill');
    }
    requestAnimationFrame(() => syncSegThumb(modeBox, true));
  }
  document.querySelectorAll('.k5-f, .k5-ang, .k5-s').forEach(el => el.classList.toggle('hidden', !isWork));
  document.querySelectorAll('.k5-fr').forEach(el => el.classList.toggle('hidden', !((isWork || isRamp) && S.k5Mode === 'b')));
  document.querySelectorAll('.k5-m, .k5-h').forEach(el => el.classList.toggle('hidden', !isRamp));
  document.querySelectorAll('.k5-p, .k5-v, .k5-r').forEach(el => el.classList.toggle('hidden', !isPower));
}

export function syncK6Controls() {
  const isHooke = S.viewK6 === 'hooke';
  const isYoung = S.viewK6 === 'young';
  const isCurves = S.viewK6 === 'curves';
  const modeBox = $('k6Modes');
  if (modeBox) {
    const btnA = modeBox.querySelector('button[data-mode="a"]');
    const btnB = modeBox.querySelector('button[data-mode="b"]');
    const btnC = modeBox.querySelector('button[data-mode="c"]');
    if (isHooke) {
      if (btnA) btnA.textContent = T('k6BtnSin');
      if (btnB) btnB.textContent = T('k6BtnPar');
      if (btnC) btnC.textContent = T('k6BtnSer');
    } else if (isYoung) {
      if (btnA) btnA.textContent = T('k6BtnSteel');
      if (btnB) btnB.textContent = T('k6BtnCopper');
      if (btnC) btnC.textContent = T('k6BtnAlum');
    } else {
      if (btnA) btnA.textContent = T('k6BtnDuct');
      if (btnB) btnB.textContent = T('k6BtnBrit');
      if (btnC) btnC.textContent = T('k6BtnPoly');
    }
    requestAnimationFrame(() => syncSegThumb(modeBox, true));
  }
  document.querySelectorAll('.k6-f, .k6-k').forEach(el => el.classList.toggle('hidden', !isHooke));
  document.querySelectorAll('.k6-load, .k6-l, .k6-d').forEach(el => el.classList.toggle('hidden', !isYoung));
  document.querySelectorAll('.k6-eps').forEach(el => el.classList.toggle('hidden', !isCurves));
}

export function syncMechGhostBtn(btnId = 'bk1g', modKey = 'k1') {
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

export function updMech(targetMod = null) {
  const run = m => !targetMod || targetMod === m;

  if (run('k1') && $('vk1u')) {
    const u = S.k1U, a = S.k1A, ang = S.k1Ang, t = S.k1T;
    setOdoVal($('vk1u'), u.toFixed(1), 'm/s');
    setOdoVal($('vk1a'), a.toFixed(1), 'm/s²');
    setOdoVal($('vk1ang'), String(ang), '°');
    setOdoVal($('vk1t'), t.toFixed(1), 's');

    if (S.viewK1 === 'projectile') {
      const pr = calcProjectile(Math.max(4, u), ang, t);
      $('lk1r1').textContent = T('k1RoRange'); setOdoVal($('rk1s'), pr.range.toFixed(1), 'm');
      $('lk1r2').textContent = T('k1RoHmax'); setOdoVal($('rk1v'), pr.hMax.toFixed(1), 'm');
      $('lk1r3').textContent = T('k1RoUx'); setOdoVal($('rk1a'), pr.ux.toFixed(1), 'm/s');
      $('lk1r4').textContent = T('k1RoVy'); setOdoVal($('rk1aux'), pr.vy.toFixed(1), 'm/s');
      if ($('fk1res')) $('fk1res').innerHTML = eqKV([['Range', `${pr.range.toFixed(1)} m`], ['H<sub>max</sub>', `${pr.hMax.toFixed(1)} m`]]);
    } else if (S.viewK1 === 'drop') {
      const uDrop = Math.max(0, u);
      const tEnd = uDrop > 0.5 ? (2 * uDrop) / MECH_G : Math.sqrt(50 / MECH_G);
      const tC = Math.min(t, tEnd);
      const yCur = uDrop > 0.5 ? Math.max(0, uDrop * tC - 0.5 * MECH_G * tC * tC) : Math.max(0, 25 - 0.5 * MECH_G * tC * tC);
      const vCur = uDrop > 0.5 ? uDrop - MECH_G * tC : -MECH_G * tC;
      $('lk1r1').textContent = T('k1RoY'); setOdoVal($('rk1s'), yCur.toFixed(1), 'm');
      $('lk1r2').textContent = T('k1RoV'); setOdoVal($('rk1v'), vCur.toFixed(1), 'm/s');
      $('lk1r3').textContent = T('k1RoG'); setOdoVal($('rk1a'), `−${MECH_G.toFixed(2)}`, 'm/s²');
      $('lk1r4').textContent = T('k1RoApex'); setOdoVal($('rk1aux'), uDrop > 0.5 ? (uDrop / MECH_G).toFixed(2) : '0.00', 's');
      if ($('fk1res')) $('fk1res').innerHTML = eqKV([['y(t)', `${yCur.toFixed(1)} m`], ['v(t)', `${vCur.toFixed(1)} m/s`]]);
    } else {
      const su = calcSUVAT(u, a, t);
      $('lk1r1').textContent = T('k1RoS'); setOdoVal($('rk1s'), su.s.toFixed(1), 'm');
      $('lk1r2').textContent = T('k1RoV'); setOdoVal($('rk1v'), su.v.toFixed(1), 'm/s');
      $('lk1r3').textContent = T('k1RoA'); setOdoVal($('rk1a'), a.toFixed(1), 'm/s²');
      $('lk1r4').textContent = T('k1RoAvg'); setOdoVal($('rk1aux'), su.s.toFixed(1), 'm');
      if ($('fk1res')) $('fk1res').innerHTML = eqKV([['v', `${su.v.toFixed(1)} m/s`], ['s (Area)', `${su.s.toFixed(1)} m`]]);
    }
  }

  if (run('k2') && $('vk2m1')) {
    const m1 = S.k2M1, u1 = S.k2U1, m2 = S.k2M2, u2 = S.k2U2, drag = S.k2Drag, dtImp = S.k2Dt, tCur = S.k2T;
    setOdoVal($('vk2m1'), m1.toFixed(1), 'kg');
    setOdoVal($('vk2u1'), u1.toFixed(1), 'm/s');
    setOdoVal($('vk2m2'), m2.toFixed(1), 'kg');
    setOdoVal($('vk2u2'), u2.toFixed(1), 'm/s');
    setOdoVal($('vk2drag'), drag.toFixed(2), '');
    setOdoVal($('vk2dt'), dtImp.toFixed(2), 's');
    setOdoVal($('vk2t'), tCur.toFixed(1), 's');

    if (S.viewK2 === 'terminal') {
      const deploy = S.k2Mode === 'b';
      const dFactor = S.k2Mode === 'c' ? drag * 2.2 : drag;
      const sim = sampleTerminalVelocity(m1, dFactor, deploy);
      const pt = evalTerminalAt(sim, tCur);
      $('lk2r1').textContent = T('k2RoV'); setOdoVal($('rk2p'), pt[1].toFixed(1), 'm/s');
      $('lk2r2').textContent = T('k2RoW'); setOdoVal($('rk2v1'), sim.weight.toFixed(1), 'N');
      $('lk2r3').textContent = T('k2RoD'); setOdoVal($('rk2v2'), pt[2].toFixed(1), 'N');
      $('lk2r4').textContent = T('k2RoVt'); setOdoVal($('rk2ek'), sim.vtFinal.toFixed(1), 'm/s');
      if ($('fk2res')) $('fk2res').innerHTML = eqKV([['v(t)', `${pt[1].toFixed(1)} m/s`], ['v<sub>T</sub>', `${sim.vtFinal.toFixed(1)} m/s`]]);
    } else if (S.viewK2 === 'impulse') {
      const dp = Math.max(4, m1 * Math.abs(u1));
      const curDt = S.k2Mode === 'a' ? Math.min(0.18, dtImp) : dtImp;
      const fAvg = dp / curDt;
      $('lk2r1').textContent = T('k2RoFavg'); setOdoVal($('rk2p'), fAvg.toFixed(1), 'N');
      $('lk2r2').textContent = T('k2RoDp'); setOdoVal($('rk2v1'), dp.toFixed(1), 'N s');
      $('lk2r3').textContent = T('k2RoDt'); setOdoVal($('rk2v2'), curDt.toFixed(2), 's');
      $('lk2r4').textContent = T('k2RoFpeak'); setOdoVal($('rk2ek'), (fAvg * 2).toFixed(1), 'N');
      if ($('fk2res')) $('fk2res').innerHTML = eqKV([['F<sub>avg</sub>', `${fAvg.toFixed(1)} N`], ['Δp', `${dp.toFixed(1)} N s`]]);
    } else {
      const cr = calcCollision(S.k2Mode, m1, u1, m2, u2);
      const dEk = cr.ekAfter - cr.ekBefore;
      $('lk2r1').textContent = T('k2RoP'); setOdoVal($('rk2p'), cr.pBefore.toFixed(1), 'kg m/s');
      $('lk2r2').textContent = T('k2RoV1'); setOdoVal($('rk2v1'), cr.v1.toFixed(2), 'm/s');
      $('lk2r3').textContent = T('k2RoV2'); setOdoVal($('rk2v2'), cr.v2.toFixed(2), 'm/s');
      $('lk2r4').textContent = T('k2RoEk'); setPlainVal($('rk2ek'), `${dEk >= 0 ? '+' : ''}${dEk.toFixed(1)} J`);
      if ($('fk2res')) $('fk2res').innerHTML = eqKV([['p<sub>tot</sub>', `${cr.pAfter.toFixed(1)} kg m/s`], ['ΔKE', `${dEk.toFixed(1)} J`]]);
    }
  }

  if (run('k3') && $('vk3f1')) {
    const f1 = S.k3F1, d1 = S.k3D1, f2 = S.k3F2, d2 = S.k3D2, ang = S.k3Ang, off = S.k3Off, th1 = S.k3Th1, th2 = S.k3Th2;
    setOdoVal($('vk3f1'), f1.toFixed(0), 'N');
    setOdoVal($('vk3d1'), d1.toFixed(2), 'm');
    setOdoVal($('vk3f2'), f2.toFixed(0), 'N');
    setOdoVal($('vk3d2'), d2.toFixed(2), 'm');
    setOdoVal($('vk3ang'), String(ang), '°');
    setOdoVal($('vk3off'), off.toFixed(2), 'm');
    setOdoVal($('vk3th1'), String(th1), '°');
    setOdoVal($('vk3th2'), String(th2), '°');

    if (S.viewK3 === 'couple') {
      const xO = S.k3Mode === 'b' ? Math.min(d1 * 0.42, Math.max(-d1 * 0.42, off)) : 0;
      const m1 = f1 * (d1 * 0.5 + xO);
      const m2 = f1 * (d1 * 0.5 - xO);
      const tau = f1 * d1;
      $('lk3r1').textContent = T('k3RoTau'); setOdoVal($('rk3m1'), tau.toFixed(1), 'N m');
      $('lk3r2').textContent = T('k3RoM1'); setOdoVal($('rk3m2'), m1.toFixed(1), 'N m');
      $('lk3r3').textContent = T('k3RoM2'); setOdoVal($('rk3net'), m2.toFixed(1), 'N m');
      $('lk3r4').textContent = T('k3RoSumF'); setPlainVal($('rk3aux'), '0.0 N');
      if ($('fk3res')) $('fk3res').innerHTML = eqKV([['τ = Fd', `${tau.toFixed(1)} N m`], ['ΣF', '0.0 N']]);
    } else if (S.viewK3 === 'triangle') {
      const tf = calcThreeForces(f1, th1, th2, S.k3Mode === 'b' ? 0.38 : 0);
      $('lk3r1').textContent = T('k3RoT1'); setOdoVal($('rk3m1'), tf.T1.toFixed(1), 'N');
      $('lk3r2').textContent = T('k3RoT2'); setOdoVal($('rk3m2'), tf.T2.toFixed(1), 'N');
      $('lk3r3').textContent = T('k3RoRes'); setOdoVal($('rk3net'), tf.R.toFixed(1), 'N');
      $('lk3r4').textContent = T('k3RoState'); setPlainVal($('rk3aux'), tf.balanced ? (APP.lang === 'zh' ? '闭合' : 'Closed') : (APP.lang === 'zh' ? '缺口' : 'Open'));
      if ($('fk3res')) $('fk3res').innerHTML = eqKV([['T<sub>1</sub>', `${tf.T1.toFixed(1)} N`], ['T<sub>2</sub>', `${tf.T2.toFixed(1)} N`]]);
    } else {
      const bm = calcBeamMoments(f1, d1, f2, d2, S.k3Mode === 'b' ? ang : 90);
      $('lk3r1').textContent = T('k3RoAcw'); setOdoVal($('rk3m1'), bm.mAcw.toFixed(1), 'N m');
      $('lk3r2').textContent = T('k3RoCw'); setOdoVal($('rk3m2'), bm.mCw.toFixed(1), 'N m');
      $('lk3r3').textContent = T('k3RoNet'); setOdoVal($('rk3net'), bm.netM.toFixed(1), 'N m');
      $('lk3r4').textContent = T('k3RoR'); setOdoVal($('rk3aux'), bm.reaction.toFixed(1), 'N');
      if ($('fk3res')) $('fk3res').innerHTML = eqKV([['M<sub>acw</sub>', `${bm.mAcw.toFixed(1)} N m`], ['M<sub>cw</sub>', `${bm.mCw.toFixed(1)} N m`]]);
    }
  }

  if (run('k4') && $('vk4rho')) {
    const rho = S.k4Rho, hD = S.k4H, L = S.k4L, A = S.k4A, rhoObj = S.k4RhoObj;
    setOdoVal($('vk4rho'), String(rho), 'kg/m³');
    setOdoVal($('vk4h'), hD.toFixed(1), 'm');
    setOdoVal($('vk4l'), L.toFixed(1), 'm');
    setOdoVal($('vk4a'), A.toFixed(2), 'm²');
    setOdoVal($('vk4obj'), String(rhoObj), 'kg/m³');

    if (S.viewK4 === 'upthrust') {
      const safeH1 = Math.min(Math.max(0.2, hD), 5.0 - L - 0.1);
      const up = calcUpthrust(rho, safeH1, L, A, rhoObj);
      $('lk4r1').textContent = T('k4RoFu'); setOdoVal($('rk4p'), up.upthrust.toFixed(0), 'N');
      $('lk4r2').textContent = T('k4RoFtop'); setOdoVal($('rk4u'), up.fTop.toFixed(0), 'N');
      $('lk4r3').textContent = T('k4RoFbot'); setOdoVal($('rk4sub'), up.fBot.toFixed(0), 'N');
      $('lk4r4').textContent = T('k4RoVol'); setOdoVal($('rk4aux'), up.vol.toFixed(2), 'm³');
      if ($('fk4res')) $('fk4res').innerHTML = eqKV([['F<sub>u</sub>', `${up.upthrust.toFixed(0)} N`], ['F<sub>2</sub> − F<sub>1</sub>', `${(up.fBot - up.fTop).toFixed(0)} N`]]);
    } else if (S.viewK4 === 'float') {
      const b = calcBuoyancy(rho, rhoObj, L, A);
      $('lk4r1').textContent = T('k4RoFu'); setOdoVal($('rk4p'), b.upthrust.toFixed(0), 'N');
      $('lk4r2').textContent = T('k4RoW'); setOdoVal($('rk4u'), b.weight.toFixed(0), 'N');
      $('lk4r3').textContent = T('k4RoSub'); setOdoVal($('rk4sub'), (b.subFrac * 100).toFixed(0), '%');
      $('lk4r4').textContent = T('k4RoApp'); setOdoVal($('rk4aux'), b.apparentW.toFixed(0), 'N');
      if ($('fk4res')) $('fk4res').innerHTML = eqKV([['W', `${b.weight.toFixed(0)} N`], ['F<sub>u</sub>', `${b.upthrust.toFixed(0)} N`]]);
    } else {
      const hp = calcHydroPressure(rho, hD, S.k4Mode === 'b');
      $('lk4r1').textContent = T('k4RoP'); setOdoVal($('rk4p'), hp.totalKpa.toFixed(1), 'kPa');
      $('lk4r2').textContent = T('k4RoDp'); setOdoVal($('rk4u'), hp.dpKpa.toFixed(1), 'kPa');
      $('lk4r3').textContent = T('k4RoGrad'); setOdoVal($('rk4sub'), hp.gradKpaPerM.toFixed(2), 'kPa/m');
      $('lk4r4').textContent = T('k4RoDepth'); setOdoVal($('rk4aux'), hD.toFixed(1), 'm');
      if ($('fk4res')) $('fk4res').innerHTML = eqKV([['Δp', `${hp.dpKpa.toFixed(1)} kPa`], ['ρg', `${hp.gradKpaPerM.toFixed(2)} kPa/m`]]);
    }
  }

  if (run('k5') && $('vk5f')) {
    setOdoVal($('vk5f'), S.k5F.toFixed(0), 'N');
    setOdoVal($('vk5ang'), String(S.k5Ang), '°');
    setOdoVal($('vk5s'), S.k5S.toFixed(1), 'm');
    setOdoVal($('vk5fr'), S.k5Fr.toFixed(0), 'N');
    setOdoVal($('vk5m'), S.k5M.toFixed(1), 'kg');
    setOdoVal($('vk5h'), S.k5H.toFixed(1), 'm');
    setOdoVal($('vk5p'), S.k5P.toFixed(0), 'kW');
    setOdoVal($('vk5v'), S.k5V.toFixed(0), 'm/s');
    setOdoVal($('vk5r'), S.k5R.toFixed(0), 'N');

    if (S.viewK5 === 'ramp') {
      const rm = calcRamp(S.k5M, S.k5H, M.k5?.rampProg ?? 0.5, S.k5Fr, S.k5Mode === 'b');
      $('lk5r1').textContent = T('k5RoEp'); setOdoVal($('rk5w'), rm.ePot.toFixed(0), 'J');
      $('lk5r2').textContent = T('k5RoEk'); setOdoVal($('rk5fp'), rm.eKin.toFixed(0), 'J');
      $('lk5r3').textContent = T('k5RoV'); setOdoVal($('rk5ek'), rm.v.toFixed(1), 'm/s');
      $('lk5r4').textContent = T('k5RoEtot'); setOdoVal($('rk5aux'), rm.eTot.toFixed(0), 'J');
      if ($('fk5res')) $('fk5res').innerHTML = eqKV([['E<sub>0</sub>', `${rm.eTot.toFixed(0)} J`], ['v<sub>max</sub>', `${rm.vMax.toFixed(1)} m/s`]]);
    } else if (S.viewK5 === 'power') {
      const pw = calcPower(S.k5P, S.k5V, S.k5R, S.k5Mode === 'b');
      $('lk5r1').textContent = T('k5RoFdrv'); setOdoVal($('rk5w'), pw.fDrive.toFixed(0), 'N');
      $('lk5r2').textContent = T('k5RoRld'); setOdoVal($('rk5fp'), pw.rLoad.toFixed(0), 'N');
      $('lk5r3').textContent = T('k5RoVmax'); setOdoVal($('rk5ek'), pw.vMax.toFixed(1), 'm/s');
      $('lk5r4').textContent = T('k5RoAcc'); setOdoVal($('rk5aux'), (pw.accel >= 0 ? '+' : '') + pw.accel.toFixed(2), 'm/s²');
      if ($('fk5res')) $('fk5res').innerHTML = eqKV([['F = P/v', `${pw.fDrive.toFixed(0)} N`], ['v<sub>max</sub>', `${pw.vMax.toFixed(1)} m/s`]]);
    } else {
      const wk = calcWork(S.k5F, S.k5Ang, S.k5S, S.k5Fr, S.k5Mode === 'b');
      $('lk5r1').textContent = T('k5RoW'); setOdoVal($('rk5w'), wk.workIn.toFixed(1), 'J');
      $('lk5r2').textContent = T('k5RoFpar'); setOdoVal($('rk5fp'), wk.fPar.toFixed(1), 'N');
      $('lk5r3').textContent = T('k5RoKe'); setOdoVal($('rk5ek'), wk.usefulKe.toFixed(1), 'J');
      $('lk5r4').textContent = T('k5RoEff'); setOdoVal($('rk5aux'), wk.eff.toFixed(0), '%');
      if ($('fk5res')) $('fk5res').innerHTML = eqKV([['W', `${wk.workIn.toFixed(1)} J`], ['η', `${wk.eff.toFixed(0)} %`]]);
    }
  }

  if (run('k6') && $('vk6f')) {
    setOdoVal($('vk6f'), S.k6F.toFixed(0), 'N');
    setOdoVal($('vk6k'), S.k6K.toFixed(0), 'N/m');
    setOdoVal($('vk6load'), S.k6Load.toFixed(0), 'N');
    setOdoVal($('vk6l'), S.k6L.toFixed(1), 'm');
    setOdoVal($('vk6d'), S.k6D.toFixed(2), 'mm');
    setOdoVal($('vk6eps'), String(S.k6Eps), '%');

    if (S.viewK6 === 'young') {
      const ym = calcYoung(S.k6Load, S.k6L, S.k6D, S.k6Mode || 'a');
      $('lk6r1').textContent = T('k6RoSig'); setOdoVal($('rk6x'), ym.stressMPa.toFixed(1), 'MPa');
      $('lk6r2').textContent = T('k6RoEps'); setOdoVal($('rk6k'), ym.strainPct.toFixed(3), '%');
      $('lk6r3').textContent = T('k6RoExtMm'); setOdoVal($('rk6ep'), ym.extMm.toFixed(2), 'mm');
      $('lk6r4').textContent = T('k6RoE'); setOdoVal($('rk6aux'), String(ym.mat.E_GPa), 'GPa');
      if ($('fk6res')) $('fk6res').innerHTML = eqKV([['A', `${ym.areaMm2.toFixed(2)} mm²`], ['x', `${ym.extMm.toFixed(2)} mm`]]);
    } else if (S.viewK6 === 'curves') {
      const cs = calcCurveState(S.k6Mode || 'a', S.k6Eps);
      $('lk6r1').textContent = T('k6RoSig'); setOdoVal($('rk6x'), cs.stressMPa.toFixed(1), 'MPa');
      $('lk6r2').textContent = T('k6RoEps'); setOdoVal($('rk6k'), cs.epsPct.toFixed(cs.maxEps < 1 ? 2 : 1), '%');
      $('lk6r3').textContent = T('k6RoPerm'); setOdoVal($('rk6ep'), cs.permSetPct.toFixed(1), '%');
      const regText = cs.regime === 'elastic' ? (APP.lang === 'zh' ? '弹性' : 'Elastic')
        : cs.regime === 'plastic' ? (APP.lang === 'zh' ? '塑性' : 'Plastic')
        : cs.regime === 'necking' ? (APP.lang === 'zh' ? '颈缩' : 'Necking')
        : cs.regime === 'fracture' ? (APP.lang === 'zh' ? '断裂' : 'Fracture')
        : (APP.lang === 'zh' ? '滞回' : 'Hysteresis');
      $('lk6r4').textContent = T('k6RoReg'); setPlainVal($('rk6aux'), regText);
      if ($('fk6res')) $('fk6res').innerHTML = eqKV([['σ', `${cs.stressMPa.toFixed(1)} MPa`], ['ε', `${cs.epsPct.toFixed(cs.maxEps < 1 ? 2 : 1)} %`]]);
    } else {
      const hk = calcHooke(S.k6F, S.k6K, S.k6Mode || 'a');
      $('lk6r1').textContent = T('k6RoX'); setOdoVal($('rk6x'), hk.xCm.toFixed(1), 'cm');
      $('lk6r2').textContent = T('k6RoKeff'); setOdoVal($('rk6k'), hk.kEff.toFixed(0), 'N/m');
      $('lk6r3').textContent = T('k6RoEp'); setOdoVal($('rk6ep'), hk.ep.toFixed(2), 'J');
      $('lk6r4').textContent = T('k6RoLoad'); setOdoVal($('rk6aux'), S.k6F.toFixed(0), 'N');
      if ($('fk6res')) $('fk6res').innerHTML = eqKV([['k<sub>eff</sub>', `${hk.kEff.toFixed(0)} N/m`], ['E<sub>p</sub>', `${hk.ep.toFixed(2)} J`]]);
    }
  }
}

export function renderMechEquations() {
  const lang = APP.lang;
  const f1 = $('fk1');
  if (f1) {
    if (S.viewK1 === 'projectile') {
      f1.innerHTML = eqBlock(
        [
          `<span class="eq-sym">u<sub>x</sub></span>${op('=')}${ev('u', 'u', 'sk1u')}${fn('cos')}${ev('θ', 'ang', 'sk1ang')}`,
          `<span class="eq-sym">u<sub>y</sub></span>${op('=')}${ev('u', 'u', 'sk1u')}${fn('sin')}${ev('θ', 'ang', 'sk1ang')}`
        ],
        [
          `x${op('=')}u<sub>x</sub>${ev('t', 't', 'sk1t')}`,
          `y${op('=')}u<sub>y</sub>${ev('t', 't', 'sk1t')}${op('−')}½g${ev('t', 't', 'sk1t')}<sup>2</sup>`
        ]
      );
    } else if (S.viewK1 === 'drop') {
      f1.innerHTML = eqBlock(
        `${ev('v', 'v')}${op('=')}${ev('u', 'u', 'sk1u')}${op('−')}g${ev('t', 't', 'sk1t')}`,
        [
          `y${op('=')}${ev('u', 'u', 'sk1u')}${ev('t', 't', 'sk1t')}${op('−')}½g${ev('t', 't', 'sk1t')}<sup>2</sup>`,
          `v<sup>2</sup>${op('=')}u<sup>2</sup>${op('−')}2gs`
        ]
      );
    } else {
      f1.innerHTML = eqBlock(
        `${ev('s', 's')}${op('=')}${ev('u', 'u', 'sk1u')}${ev('t', 't', 'sk1t')}${op('+')}½${ev('a', 'a', 'sk1a')}${ev('t', 't', 'sk1t')}<sup>2</sup>`,
        [
          `${ev('v', 'v')}${op('=')}${ev('u', 'u', 'sk1u')}${op('+')}${ev('a', 'a', 'sk1a')}${ev('t', 't', 'sk1t')}`,
          `v<sup>2</sup>${op('=')}u<sup>2</sup>${op('+')}2as`,
          `s${op('=')}½(u + v)t`
        ]
      );
    }
  }

  const f2 = $('fk2');
  if (f2) {
    if (S.viewK2 === 'terminal') {
      f2.innerHTML = eqBlock(
        `F<sub>net</sub>${op('=')}${ev('m<sub>1</sub>', 'm1', 'sk2m1')}g${op('−')}D${op('=')}${ev('m<sub>1</sub>', 'm1', 'sk2m1')}a`,
        [
          `D${op('=')}mg${op('⇒')}a${op('=')}0`,
          `${lang === 'zh' ? '阻力系数' : 'Drag'}:${op('')}${ev('k', 'drag', 'sk2drag')}`
        ],
        { compact: true }
      );
    } else if (S.viewK2 === 'impulse') {
      f2.innerHTML = eqBlock(
        `F${op('=')}${frac('Δp', ev('Δt', 'dt', 'sk2dt'))}${op('=')}${frac(ev('m<sub>1</sub>', 'm1', 'sk2m1') + ev('Δv', 'u1', 'sk2u1'), ev('Δt', 'dt', 'sk2dt'))}`,
        [
          { html: lang === 'zh' ? 'F–t 阴影面积 = Δp' : 'Area(F–t) = Δp', note: true },
          `${ev('Δt ↑', 'dt', 'sk2dt')}${op('⇒')}F ↓`
        ],
        { compact: true }
      );
    } else {
      f2.innerHTML = eqBlock(
        `${ev('m<sub>1</sub>', 'm1', 'sk2m1')}${ev('u<sub>1</sub>', 'u1', 'sk2u1')}${op('+')}${ev('m<sub>2</sub>', 'm2', 'sk2m2')}${ev('u<sub>2</sub>', 'u2', 'sk2u2')}${op('=')}${ev('m<sub>1</sub>', 'm1', 'sk2m1')}v<sub>1</sub>${op('+')}${ev('m<sub>2</sub>', 'm2', 'sk2m2')}v<sub>2</sub>`,
        [
          S.k2Mode === 'a'
            ? `u<sub>1</sub>${op('−')}u<sub>2</sub>${op('=')}v<sub>2</sub>${op('−')}v<sub>1</sub>`
            : `p<sub>before</sub>${op('=')}p<sub>after</sub>`
        ],
        { compact: true }
      );
    }
  }

  const f3 = $('fk3');
  if (f3) {
    if (S.viewK3 === 'couple') {
      f3.innerHTML = eqBlock(
        `τ${op('=')}${ev('F', 'f1', 'sk3f1')}${ev('d', 'd1', 'sk3d1')}`,
        [
          `ΣF${op('=')}0`,
          { html: lang === 'zh' ? '力偶矩与转轴无关' : 'Independent of pivot', note: true }
        ]
      );
    } else if (S.viewK3 === 'triangle') {
      f3.innerHTML = eqBlock(
        `T<sub>1</sub>${fn('cos')}${ev('θ<sub>1</sub>', 'th1', 'sk3th1')}${op('=')}T<sub>2</sub>${fn('cos')}${ev('θ<sub>2</sub>', 'th2', 'sk3th2')}`,
        [
          { html: `T<sub>1</sub>${fn('sin')}${ev('θ<sub>1</sub>', 'th1', 'sk3th1')}${op('+')}T<sub>2</sub>${fn('sin')}${ev('θ<sub>2</sub>', 'th2', 'sk3th2')}${op('=')}${ev('W', 'f1', 'sk3f1')}`, wide: true },
          { html: lang === 'zh' ? '三力平衡 ⇒ 闭合矢量三角形' : 'Closed vector triangle ⇒ ΣF = 0', wide: true, note: true }
        ],
        { compact: true }
      );
    } else {
      f3.innerHTML = S.k3Mode === 'b'
        ? eqBlock(
            `M${op('=')}${ev('F<sub>2</sub>', 'f2', 'sk3f2')}${ev('d<sub>2</sub>', 'd2', 'sk3d2')}${fn('sin')}${ev('θ', 'ang', 'sk3ang')}`,
            [
              `${ev('F<sub>1</sub>', 'f1', 'sk3f1')}${ev('d<sub>1</sub>', 'd1', 'sk3d1')}${op('=')}M<sub>cw</sub>`,
              `ΣF${op('=')}0`
            ]
          )
        : eqBlock(
            `${ev('F<sub>1</sub>', 'f1', 'sk3f1')}${ev('d<sub>1</sub>', 'd1', 'sk3d1')}${op('=')}${ev('F<sub>2</sub>', 'f2', 'sk3f2')}${ev('d<sub>2</sub>', 'd2', 'sk3d2')}`,
            [
              `ΣM<sub>acw</sub>${op('=')}ΣM<sub>cw</sub>`,
              `R${op('=')}${ev('F<sub>1</sub>', 'f1', 'sk3f1')}${op('+')}${ev('F<sub>2</sub>', 'f2', 'sk3f2')}`
            ]
          );
    }
  }

  const f4 = $('fk4');
  if (f4) {
    if (S.viewK4 === 'upthrust') {
      f4.innerHTML = eqBlock(
        `F<sub>u</sub>${op('=')}${ev('ρ', 'rho', 'sk4rho')}g${ev('L', 'L', 'sk4l')}${ev('A', 'A', 'sk4a')}`,
        [
          `F<sub>u</sub>${op('=')}(p<sub>2</sub>${op('−')}p<sub>1</sub>)${ev('A', 'A', 'sk4a')}`,
          `F<sub>u</sub>${op('=')}${ev('ρ', 'rho', 'sk4rho')}gV`
        ]
      );
    } else if (S.viewK4 === 'float') {
      f4.innerHTML = eqBlock(
        `F<sub>u</sub>${op('=')}${ev('ρ', 'rho', 'sk4rho')}gV<sub>disp</sub>`,
        [
          `${frac('V<sub>disp</sub>', 'V')}${op('=')}${frac(ev('ρ<sub>obj</sub>', 'obj', 'sk4obj'), ev('ρ', 'rho', 'sk4rho'))}`,
          `T${op('=')}W${op('−')}F<sub>u</sub>`
        ]
      );
    } else {
      f4.innerHTML = S.k4Mode === 'b'
        ? eqBlock(
            `p${op('=')}p<sub>atm</sub>${op('+')}${ev('ρ', 'rho', 'sk4rho')}g${ev('h', 'h', 'sk4h')}`,
            [
              `Δp${op('=')}${ev('ρ', 'rho', 'sk4rho')}g${ev('h', 'h', 'sk4h')}`,
              `p${op('=')}${frac('F', 'A')}`
            ],
            { compact: true }
          )
        : eqBlock(
            `Δp${op('=')}${ev('ρ', 'rho', 'sk4rho')}g${ev('h', 'h', 'sk4h')}`,
            [
              `ρ${op('=')}${frac('m', 'V')}`,
              `p${op('=')}${frac('F', 'A')}`
            ]
          );
    }
  }

  const f5 = $('fk5');
  if (f5) {
    if (S.viewK5 === 'ramp') {
      f5.innerHTML = eqBlock(
        `ΔE<sub>p</sub>${op('=')}${ev('m', 'm', 'sk5m')}g${ev('h<sub>0</sub>', 'h', 'sk5h')}`,
        [
          `E<sub>k</sub>${op('=')}½${ev('m', 'm', 'sk5m')}v<sup>2</sup>`,
          S.k5Mode === 'b'
            ? `E<sub>0</sub>${op('=')}E<sub>p</sub>${op('+')}E<sub>k</sub>${op('+')}Q`
            : `E<sub>p</sub>${op('+')}E<sub>k</sub>${op('=')}E<sub>0</sub>`
        ]
      );
    } else if (S.viewK5 === 'power') {
      f5.innerHTML = eqBlock(
        `${ev('P', 'p', 'sk5p')}${op('=')}F${ev('v', 'v', 'sk5v')}`,
        [
          `P${op('=')}${frac('W', 't')}`,
          `F${op('=')}${frac(ev('P', 'p', 'sk5p'), ev('v', 'v', 'sk5v'))}`
        ]
      );
    } else {
      f5.innerHTML = eqBlock(
        `W${op('=')}${ev('F', 'f', 'sk5f')}${ev('s', 's', 'sk5s')}${fn('cos')}${ev('θ', 'ang', 'sk5ang')}`,
        [
          `η${op('=')}${frac('E<sub>useful</sub>', 'E<sub>input</sub>')}`,
          S.k5Mode === 'b'
            ? `W<sub>f</sub>${op('=')}${ev('f', 'fr', 'sk5fr')}${ev('s', 's', 'sk5s')}`
            : { html: lang === 'zh' ? 'F–s 阴影面积 = W' : 'Area(F–s) = W', note: true }
        ]
      );
    }
  }

  const f6 = $('fk6');
  if (f6) {
    if (S.viewK6 === 'young') {
      f6.innerHTML = eqBlock(
        `E${op('=')}${frac('σ', 'ε')}${op('=')}${frac(ev('F', 'load', 'sk6load') + ev('L', 'l', 'sk6l'), 'Ax')}`,
        [
          `σ${op('=')}${frac(ev('F', 'load', 'sk6load'), 'A')}`,
          `ε${op('=')}${frac('x', ev('L', 'l', 'sk6l'))}`
        ],
        { compact: true }
      );
    } else if (S.viewK6 === 'curves') {
      f6.innerHTML = eqBlock(
        `σ${op('=')}E${ev('ε', 'eps', 'sk6eps')}`,
        [
          { html: lang === 'zh' ? '线性斜率 = E' : 'Linear gradient = E', note: true },
          { html: lang === 'zh' ? '面积 = 单位体积弹性能' : 'Area = Energy / Vol', note: true }
        ]
      );
    } else {
      f6.innerHTML = eqBlock(
        `${ev('F', 'f', 'sk6f')}${op('=')}${ev('k', 'k', 'sk6k')}x`,
        [
          `E<sub>p</sub>${op('=')}½${ev('F', 'f', 'sk6f')}x${op('=')}½${ev('k', 'k', 'sk6k')}x<sup>2</sup>`,
          S.k6Mode === 'b' ? `k<sub>eff</sub>${op('=')}2${ev('k', 'k', 'sk6k')}` : S.k6Mode === 'c' ? `k<sub>eff</sub>${op('=')}½${ev('k', 'k', 'sk6k')}` : { html: lang === 'zh' ? 'F–x 面积 = ½Fx' : 'Area(F–x) = ½Fx', note: true }
        ]
      );
    }
  }
  bindEqInteractions();
}

export function refreshMechDynDefault(mod) {
  if (mod === 'k1') {
    const key = S.viewK1 === 'projectile' ? 'k1DynProj' : (S.viewK1 === 'drop' ? 'k1DynDrop' : 'k1DynGraphs');
    setDynPill('k1', T(key), false);
  } else if (mod === 'k2') {
    const key = S.viewK2 === 'terminal' ? 'k2DynTerm' : (S.viewK2 === 'impulse' ? 'k2DynImp' : (S.k2Mode === 'b' ? 'k2DynColInel' : (S.k2Mode === 'c' ? 'k2DynColExp' : 'k2DynColEl')));
    setDynPill('k2', T(key), false);
  } else if (mod === 'k3') {
    const key = S.viewK3 === 'couple' ? 'k3DynCouple' : (S.viewK3 === 'triangle' ? 'k3DynTri' : 'k3DynBeam');
    setDynPill('k3', T(key), false);
  } else if (mod === 'k4') {
    const key = S.viewK4 === 'upthrust' ? 'k4DynUp' : (S.viewK4 === 'float' ? 'k4DynFloat' : 'k4DynHydro');
    setDynPill('k4', T(key), false);
  } else if (mod === 'k5') {
    const key = S.viewK5 === 'ramp' ? 'k5DynRamp' : (S.viewK5 === 'power' ? 'k5DynPower' : 'k5DynWork');
    setDynPill('k5', T(key), false);
  } else if (mod === 'k6') {
    const key = S.viewK6 === 'young' ? 'k6DynYoung' : (S.viewK6 === 'curves' ? 'k6DynCurves' : 'k6DynHooke');
    setDynPill('k6', T(key), false);
  }
}

export function stepMechSprings(dt) {
  stepSpring('k1U', S.k1U, dt, 16);
  stepSpring('k1A', S.k1A, dt, 16);
  stepSpring('k1Ang', S.k1Ang, dt, 16);
  stepSpring('k1T', S.k1T, dt, 16);
  stepSpring('k2M1', S.k2M1, dt, 16);
  stepSpring('k2U1', S.k2U1, dt, 16);
  stepSpring('k2M2', S.k2M2, dt, 16);
  stepSpring('k2U2', S.k2U2, dt, 16);
  stepSpring('k2Drag', S.k2Drag, dt, 16);
  stepSpring('k2Dt', S.k2Dt, dt, 16);
  stepSpring('k2T', S.k2T, dt, 16);
  stepSpring('k3F1', S.k3F1, dt, 16);
  stepSpring('k3D1', S.k3D1, dt, 16);
  stepSpring('k3F2', S.k3F2, dt, 16);
  stepSpring('k3D2', S.k3D2, dt, 16);
  stepSpring('k3Ang', S.k3Ang, dt, 16);
  stepSpring('k3Off', S.k3Off, dt, 16);
  stepSpring('k3Th1', S.k3Th1, dt, 16);
  stepSpring('k3Th2', S.k3Th2, dt, 16);
  stepSpring('k4Rho', S.k4Rho, dt, 14);
  stepSpring('k4H', S.k4H, dt, 16);
  stepSpring('k4L', S.k4L, dt, 16);
  stepSpring('k4A', S.k4A, dt, 16);
  stepSpring('k4RhoObj', S.k4RhoObj, dt, 14);
  stepSpring('k5F', S.k5F, dt, 16);
  stepSpring('k5Ang', S.k5Ang, dt, 16);
  stepSpring('k5S', S.k5S, dt, 16);
  stepSpring('k5Fr', S.k5Fr, dt, 16);
  stepSpring('k5M', S.k5M, dt, 16);
  stepSpring('k5H', S.k5H, dt, 16);
  stepSpring('k5P', S.k5P, dt, 16);
  stepSpring('k5V', S.k5V, dt, 16);
  stepSpring('k5R', S.k5R, dt, 14);
  stepSpring('k6F', S.k6F, dt, 16);
  stepSpring('k6K', S.k6K, dt, 16);
  stepSpring('k6Load', S.k6Load, dt, 16);
  stepSpring('k6L', S.k6L, dt, 16);
  stepSpring('k6D', S.k6D, dt, 16);
  stepSpring('k6Eps', S.k6Eps, dt, 16);
}

export function syncMechLang() {
  if ($('bk1p')) {
    setBtnPlay('bk1p', M.k1.run);
    setBtnReset('bk1r');
    syncMechGhostBtn('bk1g', 'k1');
    syncK1Controls();
  }
  if ($('bk2p')) {
    setBtnPlay('bk2p', M.k2.run);
    setBtnReset('bk2r');
    syncMechGhostBtn('bk2g', 'k2');
    syncK2Controls();
  }
  if ($('bk3p')) {
    setBtnPlay('bk3p', M.k3.run);
    setBtnReset('bk3r');
    syncMechGhostBtn('bk3g', 'k3');
    syncK3Controls();
  }
  if ($('bk4p')) {
    setBtnPlay('bk4p', M.k4.run);
    setBtnReset('bk4r');
    syncMechGhostBtn('bk4g', 'k4');
    syncK4Controls();
  }
  if ($('bk5p')) {
    setBtnPlay('bk5p', M.k5.run);
    setBtnReset('bk5r');
    syncMechGhostBtn('bk5g', 'k5');
    syncK5Controls();
  }
  if ($('bk6p')) {
    setBtnPlay('bk6p', M.k6.run);
    setBtnReset('bk6r');
    syncMechGhostBtn('bk6g', 'k6');
    syncK6Controls();
  }
}

export function bindMechControls() {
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
      updMech(modKey);
      refreshMechDynDefault(modKey);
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
      updMech(modKey);
      refreshMechDynDefault(modKey);
      drawActive(0);
      if (window.innerWidth <= 640) hooks.syncMobileSheetPosition?.(true);
    });
  }

  bindModeSeg('k1Modes', 'k1', 'k1Mode', syncK1Controls);
  bindViewSeg('vK1Modes', 'k1', 'viewK1', syncK1Controls);
  bindModeSeg('k2Modes', 'k2', 'k2Mode', syncK2Controls);
  bindViewSeg('vK2Modes', 'k2', 'viewK2', syncK2Controls);
  bindModeSeg('k3Modes', 'k3', 'k3Mode', syncK3Controls);
  bindViewSeg('vK3Modes', 'k3', 'viewK3', syncK3Controls);
  bindModeSeg('k4Modes', 'k4', 'k4Mode', syncK4Controls);
  bindViewSeg('vK4Modes', 'k4', 'viewK4', syncK4Controls);
  bindModeSeg('k5Modes', 'k5', 'k5Mode', syncK5Controls);
  bindViewSeg('vK5Modes', 'k5', 'viewK5', syncK5Controls);
  bindModeSeg('k6Modes', 'k6', 'k6Mode', syncK6Controls);
  bindViewSeg('vK6Modes', 'k6', 'viewK6', syncK6Controls);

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
      updMech(modKey);
      refreshMechDynDefault(modKey);
      drawActive(0);
    };
  };

  bindSl('sk1u', 'k1U', 'k1');
  bindSl('sk1a', 'k1A', 'k1');
  bindSl('sk1ang', 'k1Ang', 'k1');
  bindSl('sk1t', 'k1T', 'k1');

  bindSl('sk2m1', 'k2M1', 'k2');
  bindSl('sk2u1', 'k2U1', 'k2');
  bindSl('sk2m2', 'k2M2', 'k2');
  bindSl('sk2u2', 'k2U2', 'k2');
  bindSl('sk2drag', 'k2Drag', 'k2');
  bindSl('sk2dt', 'k2Dt', 'k2');
  bindSl('sk2t', 'k2T', 'k2');

  bindSl('sk3f1', 'k3F1', 'k3');
  bindSl('sk3d1', 'k3D1', 'k3');
  bindSl('sk3f2', 'k3F2', 'k3');
  bindSl('sk3d2', 'k3D2', 'k3');
  bindSl('sk3ang', 'k3Ang', 'k3');
  bindSl('sk3off', 'k3Off', 'k3');
  bindSl('sk3th1', 'k3Th1', 'k3');
  bindSl('sk3th2', 'k3Th2', 'k3');

  bindSl('sk4rho', 'k4Rho', 'k4');
  bindSl('sk4h', 'k4H', 'k4');
  bindSl('sk4l', 'k4L', 'k4');
  bindSl('sk4a', 'k4A', 'k4');
  bindSl('sk4obj', 'k4RhoObj', 'k4');

  bindSl('sk5f', 'k5F', 'k5');
  bindSl('sk5ang', 'k5Ang', 'k5');
  bindSl('sk5s', 'k5S', 'k5');
  bindSl('sk5fr', 'k5Fr', 'k5');
  bindSl('sk5m', 'k5M', 'k5');
  bindSl('sk5h', 'k5H', 'k5');
  bindSl('sk5p', 'k5P', 'k5');
  bindSl('sk5v', 'k5V', 'k5');
  bindSl('sk5r', 'k5R', 'k5');

  bindSl('sk6f', 'k6F', 'k6');
  bindSl('sk6k', 'k6K', 'k6');
  bindSl('sk6load', 'k6Load', 'k6');
  bindSl('sk6l', 'k6L', 'k6');
  bindSl('sk6d', 'k6D', 'k6');
  bindSl('sk6eps', 'k6Eps', 'k6');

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
        if (modKey === 'k2') M[modKey].impTime = 0;
        if (modKey === 'k2' && S.viewK2 === 'terminal') {
          S.k2T = 0;
          if (SP.k2T) { SP.k2T.x = 0; SP.k2T.v = 0; }
          const sl = $('sk2t');
          if (sl) { sl.value = '0.0'; paintSlider(sl); }
          updMech('k2');
        }
        SFX.tick(720);
        drawActive(0);
      };
    }
  };

  bindPlayReset('bk1p', 'bk1r', 'k1');
  bindPlayReset('bk2p', 'bk2r', 'k2');
  bindPlayReset('bk3p', 'bk3r', 'k3');
  bindPlayReset('bk4p', 'bk4r', 'k4');
  bindPlayReset('bk5p', 'bk5r', 'k5');
  bindPlayReset('bk6p', 'bk6r', 'k6');

  if ($('bk1g')) {
    syncMechGhostBtn('bk1g', 'k1');
    $('bk1g').onclick = () => {
      S.ghost.k1 = S.ghost.k1 ? null : { k1U: S.k1U, k1A: S.k1A, k1Ang: S.k1Ang };
      syncMechGhostBtn('bk1g', 'k1');
      SFX.tick(S.ghost.k1 ? 1020 : 680);
      setDynPill('k1', T(S.ghost.k1 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }
  if ($('bk2g')) {
    syncMechGhostBtn('bk2g', 'k2');
    $('bk2g').onclick = () => {
      S.ghost.k2 = S.ghost.k2 ? null : { k2Mode: S.k2Mode, k2M1: S.k2M1, k2U1: S.k2U1, k2Drag: S.k2Drag, k2Dt: S.k2Dt };
      syncMechGhostBtn('bk2g', 'k2');
      SFX.tick(S.ghost.k2 ? 1020 : 680);
      setDynPill('k2', T(S.ghost.k2 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }
  if ($('bk3g')) {
    syncMechGhostBtn('bk3g', 'k3');
    $('bk3g').onclick = () => {
      S.ghost.k3 = S.ghost.k3 ? null : { k3F1: S.k3F1, k3D1: S.k3D1, k3F2: S.k3F2, k3D2: S.k3D2, k3Th1: S.k3Th1, k3Th2: S.k3Th2 };
      syncMechGhostBtn('bk3g', 'k3');
      SFX.tick(S.ghost.k3 ? 1020 : 680);
      setDynPill('k3', T(S.ghost.k3 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }
  if ($('bk4g')) {
    syncMechGhostBtn('bk4g', 'k4');
    $('bk4g').onclick = () => {
      S.ghost.k4 = S.ghost.k4 ? null : { k4Mode: S.k4Mode, k4Rho: S.k4Rho, k4H: S.k4H };
      syncMechGhostBtn('bk4g', 'k4');
      SFX.tick(S.ghost.k4 ? 1020 : 680);
      setDynPill('k4', T(S.ghost.k4 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }
  if ($('bk5g')) {
    syncMechGhostBtn('bk5g', 'k5');
    $('bk5g').onclick = () => {
      S.ghost.k5 = S.ghost.k5 ? null : { k5F: S.k5F, k5Ang: S.k5Ang, k5S: S.k5S, k5H: S.k5H, k5P: S.k5P };
      syncMechGhostBtn('bk5g', 'k5');
      SFX.tick(S.ghost.k5 ? 1020 : 680);
      setDynPill('k5', T(S.ghost.k5 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }
  if ($('bk6g')) {
    syncMechGhostBtn('bk6g', 'k6');
    $('bk6g').onclick = () => {
      S.ghost.k6 = S.ghost.k6 ? null : { k6Mode: S.k6Mode, k6F: S.k6F, k6K: S.k6K, k6Eps: S.k6Eps };
      syncMechGhostBtn('bk6g', 'k6');
      SFX.tick(S.ghost.k6 ? 1020 : 680);
      setDynPill('k6', T(S.ghost.k6 ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  }

  bindDragK1();
  bindDragK2();
  bindDragK3();
  bindDragK4();
  bindK5CanvasInteraction(() => {
    ['sk5s', 'sk5v'].forEach(id => { if ($(id)) paintSlider($(id)); });
    setBtnPlay('bk5p', M.k5.run);
    updMech('k5');
    drawActive(0);
  });
  bindK6CanvasInteraction(() => {
    ['sk6f', 'sk6load', 'sk6eps'].forEach(id => { if ($(id)) paintSlider($(id)); });
    updMech('k6');
    drawActive(0);
  });
}
