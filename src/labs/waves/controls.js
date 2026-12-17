/* ==========================================================================
   Waves Unit Controls, Telemetry Readouts, Equations & Spring Step
   ========================================================================== */

import { $, ICO } from '../../core/dom.js';
import { SFX } from '../../core/audio.js';
import { APP, M, S, stepSpring, hooks, drawActive } from '../../core/state.js';
import { T } from '../../core/i18n.js';
import { setBtnPlay, setBtnReset, syncPhysicsAccent } from '../../core/theme.js';
import { syncSegThumb } from '../../ui/liquid-pills.js';
import { setOdoVal, setPlainVal, eqKV } from '../../ui/odometer.js';
import { applyMagneticSnap, highlightLinkedHud, paintAllSliders, paintSlider, renderDetentPips } from '../../ui/sliders.js';
import { setDynPill } from '../../ui/dyn-pill.js';
import { ev, frac, op, fn, eqBlock } from '../../ui/equations.js';
import { bindDrag1 } from './progressive.js';
import { resetDopplerState } from './doppler.js';
import { bindDrag3, buildEMBar } from './polarisation.js';
import { bindDrag4, evalResonance, resetResSweep, recordResSweep, seedResSweepRange } from './stationary.js';
import { bindDrag5 } from './diffraction.js';
import { bindDrag6, d6Cache, d6Geom, evalSingleSlitAt, evalDoubleSlitAt, screenYmmAt, clampDoubleSlitB } from './double-slit.js';
import { bindDrag7 } from './grating.js';

export function syncM3Controls() {
  const isThree = S.m3Mode === 'three';
  $('c3bCtrl')?.classList.toggle('hidden', !isThree);
  if ($('l3aText')) $('l3aText').textContent = isThree ? T('m3LblA3') : T('m3LblA2');
}

export function syncM6Controls() {
  const isSng = S.m6Mode === 'single';
  const v = S.view6;
  if (!isSng) {
    const clampedB = clampDoubleSlitB(S.a6, S.b6);
    if (clampedB !== S.b6) {
      S.b6 = clampedB;
      if ($('s6b')) { $('s6b').value = clampedB.toFixed(2); paintSlider($('s6b')); }
    }
  }
  document.querySelectorAll('.m6-dbl').forEach(el => el.classList.toggle('hidden', isSng));
  document.querySelectorAll('.m6-b').forEach(el => el.classList.toggle('hidden', !isSng && v === 'super'));
  document.querySelectorAll('.m6-bench').forEach(el => el.classList.toggle('hidden', v !== 'bench'));
  document.querySelectorAll('.m6-super').forEach(el => el.classList.toggle('hidden', isSng || v !== 'super'));
}

export function syncM4Controls() {
  const isRes = S.view4 === 'res';
  document.querySelectorAll('.m4-harm').forEach(el => el.classList.toggle('hidden', isRes));
  document.querySelectorAll('.m4-res').forEach(el => el.classList.toggle('hidden', !isRes));
  if ($('s4lam')) { $('s4lam').value = String(S.lam4); paintSlider($('s4lam')); }
  if ($('s4lres')) { $('s4lres').value = String(S.l4Res); paintSlider($('s4lres')); }
}

export function syncM1Controls() {
  const isCro = S.m1Mode === 'cro';
  const isInt = !isCro && S.view1 === 'int';
  document.querySelectorAll('.m1-wave').forEach(el => el.classList.toggle('hidden', isCro || isInt));
  document.querySelectorAll('.m1-freq').forEach(el => el.classList.toggle('hidden', isInt));
  document.querySelectorAll('.m1-int').forEach(el => el.classList.toggle('hidden', !isInt));
  document.querySelectorAll('.m1-cro').forEach(el => el.classList.toggle('hidden', !isCro));
  $('v1WaveBar')?.classList.toggle('hidden', isCro);
  $('v1CroBar')?.classList.toggle('hidden', !isCro);
  requestAnimationFrame(() => syncSegThumb(isCro ? $('v1CroModes') : $('v1Modes'), true));
}

export function upd(targetMod = null) {
  if (!$('v1a')) return;
  const lang = APP.lang;
  const run = m => !targetMod || targetMod === m;

  // m1
  if (run('m1')) {
  setOdoVal($('v1a'), S.a1.toFixed(1), 'cm');
  setOdoVal($('v1l'), S.l1.toFixed(1), 'cm');
  setOdoVal($('v1f'), S.m1Mode === 'cro' ? (S.f1 * 100).toFixed(0) : S.f1.toFixed(1), 'Hz');
  setOdoVal($('v1dx'), S.dx1.toFixed(1), 'cm');
  setOdoVal($('v1P'), String(S.P1), 'W');
  setOdoVal($('v1r'), S.r1.toFixed(1), 'm');
  setOdoVal($('v1v0'), S.v01.toFixed(1), 'V');
  setOdoVal($('v1tb'), S.tb1.toFixed(1), lang === 'zh' ? 'ms/格' : 'ms/div');
  setOdoVal($('v1yg'), S.yg1.toFixed(1), lang === 'zh' ? 'V/格' : 'V/div');
  if (S.m1Mode === 'cro') {
    const fHz = S.f1 * 100;
    const Tms = 1000 / fHz;
    $('l1r1').textContent = T('m1RoCroF'); setOdoVal($('r1v'), fHz.toFixed(0), 'Hz');
    $('l1r2').textContent = T('m1RoCroT'); setOdoVal($('r1t'), Tms.toFixed(2), 'ms');
    $('l1r3').textContent = T('m1RoCroDiv'); setOdoVal($('r1i'), (Tms / S.tb1).toFixed(2), lang === 'zh' ? '格' : 'div');
    $('l1r4').textContent = T('m1RoCroPk'); setOdoVal($('r1ph'), (S.v01 / S.yg1).toFixed(2), lang === 'zh' ? '格' : 'div');
    $('f1res').innerHTML = eqKV([['T', `${Tms.toFixed(2)} ms`], ['f', `${fHz.toFixed(0)} Hz`]]);
  } else if (S.view1 === 'int') {
    const area = 4 * Math.PI * S.r1 * S.r1;
    const Ival = S.P1 / area;
    const relI = 1 / (S.r1 * S.r1);
    const relA = 1 / S.r1;
    $('l1r1').textContent = T('m1RoIntI'); setOdoVal($('r1v'), Ival.toFixed(2), 'W/m²');
    $('l1r2').textContent = T('m1RoIntA'); setOdoVal($('r1t'), area.toFixed(1), 'm²');
    $('l1r3').textContent = T('m1RoIntRel'); setOdoVal($('r1i'), relI.toFixed(2) + '×');
    $('l1r4').textContent = T('m1RoIntAmp'); setOdoVal($('r1ph'), relA.toFixed(2) + '×');
    $('f1res').innerHTML = eqKV([['I', `${Ival.toFixed(2)} W m⁻²`], ['A / A₁', `${relA.toFixed(2)}×`]]);
  } else {
    const v1 = S.l1 * S.f1;
    const relI = Math.pow(S.a1 / 2, 2);
    const deg = (S.dx1 / S.l1) * 360;
    const rad = (S.dx1 / S.l1) * 2;
    $('l1r1').textContent = T('m1RoV'); setOdoVal($('r1v'), v1.toFixed(1), 'cm/s');
    $('l1r2').textContent = T('m1RoT'); setOdoVal($('r1t'), (1 / S.f1).toFixed(2), 's');
    $('l1r3').textContent = T('m1RoI'); setOdoVal($('r1i'), relI.toFixed(2) + '×');
    $('l1r4').textContent = T('m1RoPh'); setOdoVal($('r1ph'), `${deg.toFixed(0)}°`, `(${rad.toFixed(2)}π)`);
    $('f1res').innerHTML = eqKV([['v', `${v1.toFixed(1)} cm/s`], ['Δφ', `${deg.toFixed(0)}°`]]);
  }
  }

  // m2
  if (run('m2')) {
  setOdoVal($('v2fs'), String(S.fs2), 'Hz');
  setOdoVal($('v2vs'), String(S.vs2), 'm/s');
  setOdoVal($('v2v'), String(S.v2), 'm/s');
  const fApp = S.fs2 * S.v2 / (S.v2 - S.vs2);
  const fRec = S.fs2 * S.v2 / (S.v2 + S.vs2);
  setOdoVal($('r2fa'), fApp.toFixed(1), 'Hz');
  setOdoVal($('r2fr'), fRec.toFixed(1), 'Hz');
  setOdoVal($('r2lf'), ((S.v2 - S.vs2) / S.v2).toFixed(2));
  setOdoVal($('r2lb'), ((S.v2 + S.vs2) / S.v2).toFixed(2));
  $('f2res').innerHTML = eqKV(lang === 'zh'
    ? [['靠近 fₒ', `${fApp.toFixed(1)} Hz`], ['远离 fₒ', `${fRec.toFixed(1)} Hz`]]
    : [['Towards fₒ', `${fApp.toFixed(1)} Hz`], ['Away fₒ', `${fRec.toFixed(1)} Hz`]]);
  }

  // m3
  if (run('m3')) {
  setOdoVal($('v3a'), String(S.a3), '°');
  setOdoVal($('v3b'), String(S.a32), '°');
  const th = S.a3 * Math.PI / 180, th2 = S.a32 * Math.PI / 180;
  const I3 = S.m3Mode === 'two' ? Math.pow(Math.cos(th), 2) : Math.pow(Math.cos(th) * Math.cos(th2 - th), 2);
  setOdoVal($('r3i'), I3.toFixed(3));
  setOdoVal($('r3amp'), Math.sqrt(I3).toFixed(3));
  setOdoVal($('r3t'), String(Math.round(I3 * 100)), '%');
  $('f3res').innerHTML = eqKV([['I / I₀', I3.toFixed(3)], ['A / A₀', Math.sqrt(I3).toFixed(3)]]);
  }

  // m4
  if (run('m4')) {
  if (S.resPresetSweep) {
    const [a, b] = S.resPresetSweep;
    S.resPresetSweep = null;
    seedResSweepRange(a, b, S.lam4, S.m4Mode, S.l4Res);
  }
  if (S.view4 === 'res') {
    setOdoVal($('v4lam'), String(S.lam4), 'cm');
    setOdoVal($('v4lres'), S.l4Res.toFixed(1), 'cm');
    recordResSweep(S.l4Res, S.lam4, S.m4Mode, true, false);
    const res4 = evalResonance(S.l4Res, S.lam4, S.m4Mode);
    if ($('l4r1')) $('l4r1').textContent = T('m4RoLRes');
    if ($('l4r2')) $('l4r2').textContent = T('m4RoLamFix');
    if ($('l4r3')) $('l4r3').textContent = T('m4RoState');
    if ($('l4r4')) $('l4r4').textContent = T('m4RoDl');
    setOdoVal($('r4l'), S.l4Res.toFixed(1), 'cm');
    setOdoVal($('r4ns'), String(S.lam4), 'cm');
    if (res4.isResonant) {
      const ordEn = res4.k === 1 ? '1st' : res4.k === 2 ? '2nd' : res4.k === 3 ? '3rd' : `${res4.k}th`;
      setPlainVal($('r4nd'), lang === 'zh' ? `第${res4.k}峰 (${res4.term})` : `${ordEn} (${res4.term})`);
      if ($('r4nd')) $('r4nd').style.color = '#34d399';
    } else {
      setPlainVal($('r4nd'), T('m4ResOff'));
      if ($('r4nd')) $('r4nd').style.color = '#94a3b8';
    }
    setOdoVal($('r4an'), (S.lam4 / 2).toFixed(1), 'cm');
    $('f4res').innerHTML = eqKV(lang === 'zh'
      ? [['L / λ', (S.l4Res / S.lam4).toFixed(2)], ['共振响度', `${Math.round(res4.R * 100)}%`]]
      : [['L / λ', (S.l4Res / S.lam4).toFixed(2)], ['Loudness', `${Math.round(res4.R * 100)}%`]]);
  } else {
    if ($('l4r1')) $('l4r1').textContent = T('m4RoL');
    if ($('l4r2')) $('l4r2').textContent = T('m4RoNs');
    if ($('l4r3')) $('l4r3').textContent = T('m4RoNd');
    if ($('l4r4')) $('l4r4').textContent = T('m4RoAn');
    if ($('r4nd')) $('r4nd').style.color = '';
    setOdoVal($('v4n'), String(S.n4));
    setOdoVal($('v4l'), String(S.l4), 'cm');
    let lam4, nd4, an4;
    if (S.m4Mode === 'closed') {
      const odd = 2 * S.n4 - 1;
      lam4 = 4 * S.l4 / odd;
      nd4 = S.n4;
      an4 = S.n4;
    } else if (S.m4Mode === 'open') {
      lam4 = 2 * S.l4 / S.n4;
      nd4 = S.n4;
      an4 = S.n4 + 1;
    } else {
      lam4 = 2 * S.l4 / S.n4;
      nd4 = S.n4 + 1;
      an4 = S.n4;
    }
    $('f4res').innerHTML = eqKV(lang === 'zh'
      ? [['波长 λ', `${lam4.toFixed(1)} cm`], ['波节距 (λ/2)', `${(lam4 / 2).toFixed(1)} cm`]]
      : [['λ', `${lam4.toFixed(1)} cm`], ['N–N (λ/2)', `${(lam4 / 2).toFixed(1)} cm`]]);
    setOdoVal($('r4l'), lam4.toFixed(1), 'cm');
    setOdoVal($('r4ns'), (lam4 / 2).toFixed(1), 'cm');
    setOdoVal($('r4nd'), String(nd4));
    setOdoVal($('r4an'), String(an4));
  }
  }

  // m5
  if (run('m5')) {
  setOdoVal($('v5w'), S.w5.toFixed(1), 'cm');
  setOdoVal($('v5l'), S.l5.toFixed(1), 'cm');
  const ctrl5w = $('ctrl5w');
  if (ctrl5w && ctrl5w.dataset.detents !== String(S.l5)) {
    ctrl5w.dataset.detents = String(S.l5);
    renderDetentPips(ctrl5w);
    paintSlider($('s5w'));
  }
  const ratio5 = S.w5 / S.l5;
  setOdoVal($('r5r'), ratio5.toFixed(2));
  setPlainVal($('r5d'), ratio5 <= 1.3 ? T('m5ExtMax') : ratio5 <= 2.5 ? T('m5ExtMod') : T('m5ExtMin'));
  $('f5res').innerHTML = eqKV([['w / λ', ratio5.toFixed(2)], [lang === 'zh' ? '衍射程度' : 'Spreading', ratio5 <= 1.3 ? T('m5ExtMax') : ratio5 <= 2.5 ? T('m5ExtMod') : T('m5ExtMin')]]);
  }

  // m6
  if (run('m6')) {
  setOdoVal($('v6l'), String(S.l6), 'nm');
  setOdoVal($('v6a'), S.a6.toFixed(2), 'mm');
  setOdoVal($('v6b'), S.b6.toFixed(2), 'mm');
  setOdoVal($('v6D'), S.D6.toFixed(1), 'm');
  setOdoVal($('v6ar'), S.ar6.toFixed(2));
  const py6 = d6Geom.topY + S.probeY6 * (d6Geom.botY - d6Geom.topY);
  const yMm6 = screenYmmAt(py6, d6Geom.topY, d6Geom.botY, S.m6Span);
  if (S.m6Mode === 'single') {
    if ($('l6r1')) $('l6r1').textContent = T('m6RoCw');
    if ($('l6r2')) $('l6r2').textContent = T('m6RoB');
    if ($('l6r3')) $('l6r3').textContent = T('m6RoPos');
    if ($('l6r4')) $('l6r4').textContent = T('m6RoRelI');
    const wCen_mm = 2 * S.l6 * 1e-9 * S.D6 / (S.b6 * 1e-3) * 1000;
    const { ratio, inten } = evalSingleSlitAt(yMm6, S.b6, S.D6, S.l6);
    setOdoVal($('r6x'), wCen_mm.toFixed(1), 'mm');
    setOdoVal($('r6s'), S.b6.toFixed(2), 'mm');
    setOdoVal($('r6dr'), ratio.toFixed(2), 'y₁');
    setOdoVal($('r6st'), Math.round(inten * 100).toString(), '%');
    $('r6st').style.color = inten > 0.65 ? '#34d399' : inten < 0.06 ? '#ff6b6b' : '#f2e6d0';
    $('f6res').innerHTML = eqKV(lang === 'zh'
      ? [['中央亮纹宽', `${wCen_mm.toFixed(1)} mm`], ['I / I₀', `${(inten * 100).toFixed(0)}%`]]
      : [['Central max', `${wCen_mm.toFixed(1)} mm`], ['I / I₀', `${(inten * 100).toFixed(0)}%`]]);
  } else {
    if ($('l6r1')) $('l6r1').textContent = T('m6RoX');
    if ($('l6r2')) $('l6r2').textContent = T('m6RoS');
    if ($('l6r3')) $('l6r3').textContent = T('m6RoDr');
    if ($('l6r4')) $('l6r4').textContent = T('m6RoSt');
    const x_mm = S.l6 * 1e-9 * S.D6 / (S.a6 * 1e-3) * 1000;
    setOdoVal($('r6x'), x_mm.toFixed(2), 'mm');
    setOdoVal($('r6s'), (4 * x_mm).toFixed(2), 'mm');
    $('f6res').innerHTML = eqKV([['x', `${x_mm.toFixed(2)} mm`], ['4x', `${(4 * x_mm).toFixed(2)} mm`]]);
    const { drLam } = evalDoubleSlitAt(yMm6, S.a6, S.b6, S.D6, S.l6);
    const frac6 = drLam - Math.floor(drLam);
    const distToInt = Math.min(frac6, 1 - frac6);
    const distToHalf = Math.abs(frac6 - 0.5);
    setOdoVal($('r6dr'), drLam.toFixed(2), `λ (${Math.round(drLam * 360)}°)`);
    if (!S.coh6 && S.view6 === 'super') {
      setPlainVal($('r6st'), T('m6StInc'));
      $('r6st').style.color = '#94a3b8';
    } else {
      setPlainVal($('r6st'), distToInt < 0.18 ? T('m6StC') : distToHalf < 0.18 ? T('m6StD') : T('m6StI'));
      $('r6st').style.color = distToInt < 0.18 ? '#34d399' : distToHalf < 0.18 ? '#ff6b6b' : '#f2e6d0';
    }
  }
  }

  // m7
  if (run('m7')) {
  setOdoVal($('v7N'), String(S.N7), lang === 'zh' ? '线/mm' : '/mm');
  setOdoVal($('v7l'), String(S.l7), 'nm');
  setOdoVal($('v7D'), S.D7.toFixed(2), 'm');
  const d_m = 1 / (S.N7 * 1000);
  const d_um = d_m * 1e6;
  const lam7 = S.l7 * 1e-9;
  const nMax = Math.floor(d_m / lam7);
  setOdoVal($('r7d'), d_um.toFixed(2), 'μm');
  if (S.view7 === 'screen' && S.m7Mode === 'mono') {
    const ord = Math.max(1, Math.min(nMax || 1, S.selOrd7));
    const sinO = Math.min(0.999, (ord * lam7) / d_m);
    const thO = Math.asin(sinO);
    const yO = S.D7 * Math.tan(thO);
    $('l7r2').textContent = T('m7RoYn');
    nMax >= 1 ? setOdoVal($('r7t1'), yO.toFixed(2), 'm') : setPlainVal($('r7t1'), T('m7None'));
    $('l7r3').textContent = T('m7Ro2y');
    nMax >= 1 ? setOdoVal($('r7nm'), (2 * yO).toFixed(2), 'm') : setPlainVal($('r7nm'), T('m7None'));
    $('l7r4').textContent = T('m7RoTot');
    setOdoVal($('r7tot'), String(2 * nMax + 1));
    $('f7res').innerHTML = nMax >= 1
      ? eqKV([[`y (n=${ord})`, `${yO.toFixed(2)} m`], [`θ (n=${ord})`, `${(thO * 180 / Math.PI).toFixed(1)}°`]])
      : eqKV([['d', `${d_um.toFixed(2)} μm`], ['nₘₐₓ', '0']]);
  } else if (S.m7Mode === 'mono') {
    $('l7r2').textContent = T('m7RoT1');
    nMax >= 1 ? setOdoVal($('r7t1'), (Math.asin(lam7 / d_m) * 180 / Math.PI).toFixed(1), '°') : setPlainVal($('r7t1'), T('m7None'));
    $('l7r3').textContent = T('m7RoNm');
    setOdoVal($('r7nm'), String(nMax));
    $('l7r4').textContent = T('m7RoTot');
    setOdoVal($('r7tot'), String(2 * nMax + 1));
    $('f7res').innerHTML = eqKV([['d', `${d_um.toFixed(2)} μm`], ['nₘₐₓ', String(nMax)]]);
  } else {
    const th1V = (Math.asin(Math.min(1, 400e-9 / d_m)) * 180 / Math.PI).toFixed(1);
    const th1R = (Math.asin(Math.min(1, 700e-9 / d_m)) * 180 / Math.PI).toFixed(1);
    const nMaxR = Math.floor(d_m / 700e-9);
    const nMaxV = Math.floor(d_m / 400e-9);
    $('l7r2').textContent = T('m7RoT1');
    setPlainVal($('r7t1'), `${th1V}°–${th1R}°`);
    $('l7r3').textContent = T('m7RoNm');
    setPlainVal($('r7nm'), lang === 'zh' ? `${nMaxR}(红)–${nMaxV}(紫)` : `${nMaxR}(R)–${nMaxV}(V)`);
    $('l7r4').textContent = T('m7RoTot');
    setPlainVal($('r7tot'), T('m7Cont'));
    $('f7res').innerHTML = eqKV(lang === 'zh'
      ? [['一级紫光', `${th1V}°`], ['一级红光', `${th1R}°`]]
      : [['1st violet', `${th1V}°`], ['1st red', `${th1R}°`]]);
  }
  }

  if (APP.activeMod === 'm6' || APP.activeMod === 'm7') syncPhysicsAccent(false);
}

export function renderWavesEquations() {
  if (!$('f1math')) return;
  const lang = APP.lang;

  if (S.m1Mode === 'cro') {
    $('f1math').innerHTML = eqBlock(
      `<span class="eq-sym">T</span>${op('=')}<span class="eq-sym">N<sub>x</sub></span>${op('·')}${ev('TB', 'tb', 's1tb')}`,
      [
        `<span class="eq-sym">V<sub>0</sub></span>${op('=')}<span class="eq-sym">N<sub>y</sub></span>${op('·')}${ev('YG', 'yg', 's1yg')}`,
        `<span class="eq-sym">f</span>${op('=')}${frac('1', '<span class="eq-sym">T</span>')}`
      ]
    );
  } else if (S.view1 === 'int') {
    $('f1math').innerHTML = eqBlock(
      `<span class="eq-sym">I</span>${op('=')}${frac(ev('P', 'P', 's1P'), '4π' + ev('r', 'r', 's1r') + '<sup>2</sup>')}`,
      [
        `<span class="eq-sym">I</span>${op('∝')}<span class="eq-sym">A</span><sup>2</sup>`,
        `<span class="eq-sym">A</span>${op('∝')}${frac('1', ev('r', 'r', 's1r'))}`
      ]
    );
  } else if (S.view1 === 'yt') {
    $('f1math').innerHTML = eqBlock(
      `<span class="eq-sym">T</span>${op('=')}${frac('1', ev('f', 'f', 's1f'))}`,
      [
        `<span class="eq-sym">Δφ</span>${op('=')}${frac('2πΔt', 'T')}`,
        `<span class="eq-sym">I</span>${op('∝')}${ev('A', 'amp', 's1a')}<sup>2</sup>`
      ]
    );
  } else {
    $('f1math').innerHTML = eqBlock(
      `<span class="eq-sym">v</span>${op('=')}${ev('f', 'f', 's1f')}${ev('λ', 'lam', 's1l')}`,
      [
        `<span class="eq-sym">I</span>${op('∝')}${ev('A', 'amp', 's1a')}<sup>2</sup>`,
        `<span class="eq-sym">Δφ</span>${op('=')}${frac('2π' + ev('Δx', 'dx', 's1dx'), ev('λ', 'lam', 's1l'))}`
      ]
    );
  }

  $('f2math').innerHTML = eqBlock(
    `<span class="eq-sym">f<sub>o</sub></span>${op('=')}${ev('f<sub>s</sub>', 'fs', 's2fs')}${frac(ev('v', 'v', 's2v'), ev('v', 'v', 's2v') + op('∓') + ev('v<sub>s</sub>', 'vs', 's2vs'))}`,
    [
      { html: lang === 'zh' ? `靠近：v − v<sub>s</sub>` : `Towards: v − v<sub>s</sub>`, note: true },
      { html: lang === 'zh' ? `远离：v + v<sub>s</sub>` : `Away: v + v<sub>s</sub>`, note: true }
    ]
  );

  $('f3math').innerHTML = S.m3Mode === 'two'
    ? eqBlock(
        `<span class="eq-sym">I</span>${op('=')}<span class="eq-sym">I<sub>0</sub></span>${fn('cos')}<sup>2</sup>${ev('θ', 'theta', 's3a')}`,
        [`<span class="eq-sym">A</span>${op('=')}<span class="eq-sym">A<sub>0</sub></span>|${fn('cos')}${ev('θ', 'theta', 's3a')}|`]
      )
    : eqBlock(
        `<span class="eq-sym">I</span>${op('=')}<span class="eq-sym">I<sub>0</sub></span>${fn('cos')}<sup>2</sup>${ev('θ<sub>1</sub>', 'theta', 's3a')}${fn('cos')}<sup>2</sup>(${ev('θ<sub>2</sub>', 'theta2', 's3b')}${op('−')}${ev('θ<sub>1</sub>', 'theta', 's3a')})`,
        [{ html: `0° → θ₁ → θ₂`, note: true }],
        { compact: true }
      );

  $('f4math').innerHTML = S.view4 === 'res'
    ? (S.m4Mode === 'closed'
        ? eqBlock(
            `${ev('L', 'L', 's4lres')}${op('=')}(2k${op('−')}1)${frac(ev('λ', 'lam', 's4lam'), '4')}`,
            [`ΔL${op('=')}${frac(ev('λ', 'lam', 's4lam'), '2')}`, { html: 'k = 1, 2, 3…', note: true }]
          )
        : eqBlock(
            `${ev('L', 'L', 's4lres')}${op('=')}k${frac(ev('λ', 'lam', 's4lam'), '2')}`,
            [`ΔL${op('=')}${frac(ev('λ', 'lam', 's4lam'), '2')}`, { html: 'k = 1, 2, 3…', note: true }]
          ))
    : (S.m4Mode === 'closed'
        ? eqBlock(
            `${ev('L', 'L', 's4l')}${op('=')}(2${ev('n', 'n', 's4n')}${op('−')}1)${frac('λ', '4')}`,
            [
              `N–N${op('=')}${frac('λ', '2')}`,
              `N–A${op('=')}${frac('λ', '4')}`
            ]
          )
        : eqBlock(
            `${ev('L', 'L', 's4l')}${op('=')}${ev('n', 'n', 's4n')}${frac('λ', '2')}`,
            [
              `N–N${op('=')}${frac('λ', '2')}`,
              `A–A${op('=')}${frac('λ', '2')}`
            ]
          ));

  $('f5math').innerHTML = eqBlock(
    `${frac(ev('w', 'w', 's5w'), ev('λ', 'lam', 's5l'))}${op('≈')}1`,
    [{ html: lang === 'zh' ? 'v, f, λ 保持不变' : 'v, f, λ unchanged', note: true }]
  );

  $('f6math').innerHTML = S.m6Mode === 'single'
    ? eqBlock(
        `<span class="eq-sym">w<sub>0</sub></span>${op('=')}${frac('2' + ev('λ', 'lam', 's6l') + ev('D', 'D', 's6D'), ev('b', 'b', 's6b'))}`,
        [
          { html: lang === 'zh' ? '拓展对比：中央亮纹 ≈ 2× 侧纹宽' : 'Extension: Central ≈ 2× side', note: true, wide: true }
        ]
      )
    : (S.view6 === 'super'
        ? eqBlock(
            `<span class="eq-sym">y</span>${op('=')}<span class="eq-sym">y<sub>1</sub></span>${op('+')}<span class="eq-sym">y<sub>2</sub></span>`,
            [`<span class="eq-sym">Δφ</span>${op('=')}${frac('2πΔr', ev('λ', 'lam', 's6l'))}`]
          )
        : eqBlock(
            `${ev('λ', 'lam', 's6l')}${op('=')}${frac(ev('a', 'a', 's6a') + ev('x', 'x', ''), ev('D', 'D', 's6D'))}`,
            [
              `<span class="eq-sym">Δr</span>${op('=')}nλ`,
              `<span class="eq-sym">Δr</span>${op('=')}(n + ½)λ`
            ]
          ));

  $('f7math').innerHTML = S.view7 === 'screen'
    ? eqBlock(
        `${ev('d', 'd', 's7N')}${fn('sin')}${ev('θ', 'th', '')}${op('=')}n${ev('λ', 'lam', 's7l')}`,
        [
          `${fn('tan')}${ev('θ', 'th', '')}${op('=')}${frac('y', ev('D', 'D7', 's7D'))}`,
          `<span class="eq-sym">d</span>${op('=')}${frac('1', 'N × 10<sup>3</sup>')}`
        ]
      )
    : eqBlock(
        `${ev('d', 'd', 's7N')}${fn('sin')}${ev('θ', 'th', '')}${op('=')}n${ev('λ', 'lam', 's7l')}`,
        [
          `<span class="eq-sym">d</span>${op('=')}${frac('1', 'N × 10<sup>3</sup>')}`,
          `<span class="eq-sym">n<sub>max</sub></span>${op('=')}⌊d / λ⌋`
        ]
      );
}

export function refreshWavesDynDefault(mod) {
  const lang = APP.lang;
  if (mod === 'm1') {
    if (S.m1Mode === 'cro') { setDynPill('m1', T('m1HintCro'), false); return; }
    if (S.view1 === 'int') { setDynPill('m1', T('m1HintInt'), false); return; }
    const deg = (S.dx1 / S.l1) * 360;
    const mod360 = ((deg % 360) + 360) % 360;
    if (Math.abs(mod360 - 180) < 4) setDynPill('m1', lang === 'zh' ? 'Δφ = 180° · 完全反相' : 'Δφ = 180° · Exact Antiphase', true);
    else if (deg > 10 && (mod360 < 4 || mod360 > 356)) setDynPill('m1', lang === 'zh' ? 'Δφ = 360° · 完全同相' : 'Δφ = 360° · Exact In Phase', true);
    else if (Math.abs(mod360 - 90) < 4) setDynPill('m1', lang === 'zh' ? 'Δφ = 90° · 正交相位 (π/2)' : 'Δφ = 90° · Quadrature (π/2)', true);
    else setDynPill('m1', S.view1 === 'yt' ? T('m1HintYt') : T('m1Hint'), false);
  } else if (mod === 'm2') {
    setDynPill('m2', S.view2 === 'graph' ? T('m2HintG') : T('m2Hint'), false);
  } else if (mod === 'm3') {
    if (S.m3Mode === 'two') {
      if (S.a3 === 0 || S.a3 === 180) setDynPill('m3', T('m3Max'), true);
      else if (S.a3 === 45 || S.a3 === 135) setDynPill('m3', T('m3Half'), true);
      else if (S.a3 === 90) setDynPill('m3', T('m3Ext'), true);
      else setDynPill('m3', S.view3 === 'curve' ? T('m3HintC') : S.view3 === 'scope' ? T('m3HintS') : T('m3Hint'), false);
    } else {
      const diff3 = Math.abs(S.a32 - S.a3);
      if (S.a32 === 90 && (S.a3 === 45 || S.a3 === 135)) setDynPill('m3', T('m3Peak3'), true);
      else if (S.a3 === 90 || diff3 === 90) setDynPill('m3', T('m3Ext'), true);
      else setDynPill('m3', S.view3 === 'curve' ? T('m3HintC') : S.view3 === 'scope' ? T('m3HintS') : T('m3Hint'), false);
    }
  } else if (mod === 'm4') {
    if (S.view4 === 'res') {
      const res4 = evalResonance(S.l4Res, S.lam4, S.m4Mode);
      if (res4.isResonant) {
        const ordEn = res4.k === 1 ? '1st' : res4.k === 2 ? '2nd' : res4.k === 3 ? '3rd' : `${res4.k}th`;
        setDynPill('m4', lang === 'zh'
          ? `共振锁定 · 第 ${res4.k} 共振 (${res4.term}) · L = ${res4.Lnear.toFixed(1)} cm`
          : `Resonance locked · ${ordEn} (${res4.term}) · L = ${res4.Lnear.toFixed(1)} cm`,
          true, false, 0, { tone: 'resonance', badge: lang === 'zh' ? '稳态' : 'LOCK' });
      } else {
        setDynPill('m4', T('m4HintRes'), false, false, 0, { tone: null, badge: '' });
      }
    } else {
      setDynPill('m4', S.view4 === 'graph' ? T('m4HintG') : S.view4 === 'phase' ? T('m4HintP') : T('m4Hint'), false);
    }
  } else if (mod === 'm5') {
    if (S.view5 === 'compare') { setDynPill('m5', T('m5HintC'), false); return; }
    if (S.view5 === 'edge') { setDynPill('m5', T('m5HintE'), false); return; }
    const r = S.w5 / S.l5;
    if (Math.abs(r - 1) < 0.12) setDynPill('m5', T('m5Snap'), true);
    else setDynPill('m5', T('m5Hint'), false);
  } else if (mod === 'm6') {
    if (S.m6Mode === 'single') {
      setDynPill('m6', S.view6 === 'super' ? T('m6HintSupSng') : S.view6 === 'ripple' ? T('m6HintRipSng') : T('m6HintSng'), false);
    } else {
      setDynPill('m6', S.view6 === 'super' ? T('m6HintS') : S.view6 === 'ripple' ? T('m6HintR') : T('m6Hint'), false);
    }
  } else if (mod === 'm7') {
    setDynPill('m7', S.view7 === 'screen' ? T('m7HintS') : T('m7Hint'), false);
  }
}

export function stepWavesSprings(dt) {
  stepSpring('a1', S.a1, dt, 16); stepSpring('l1', S.l1, dt, 15); stepSpring('f1', S.f1, dt, 15); stepSpring('dx1', S.dx1, dt, 18);
  stepSpring('P1', S.P1, dt, 14); stepSpring('r1', S.r1, dt, 15);
  stepSpring('v01', S.v01, dt, 16); stepSpring('tb1', S.tb1, dt, 15); stepSpring('yg1', S.yg1, dt, 15);
  stepSpring('fs2', S.fs2, dt, 14); stepSpring('vs2', S.vs2, dt, 14); stepSpring('v2', S.v2, dt, 14);
  stepSpring('a3', S.a3, dt, 13); stepSpring('a32', S.a32, dt, 13); stepSpring('m3Three', S.m3Mode === 'three' ? 1 : 0, dt, 12);
  stepSpring('n4', S.n4, dt, 11); stepSpring('l4', S.l4, dt, 14); stepSpring('lam4', S.lam4, dt, 15); stepSpring('l4Res', S.l4Res, dt, 18); stepSpring('pluck4', 0, dt, 5.5);
  stepSpring('x4', S.x4, dt, 18); stepSpring('y4', S.y4, dt, 18);
  stepSpring('w5', S.w5, dt, 14); stepSpring('l5', S.l5, dt, 14);
  stepSpring('l6', S.l6, dt, 16); stepSpring('a6', S.a6, dt, 15); stepSpring('b6', S.b6, dt, 15); stepSpring('D6', S.D6, dt, 15);
  stepSpring('probeY6', S.probeY6, dt, 24); stepSpring('m6Span', S.m6Span, dt, 14); stepSpring('ar6', S.ar6, dt, 16);
  stepSpring('N7', S.N7, dt, 13); stepSpring('l7', S.l7, dt, 15); stepSpring('D7', S.D7, dt, 15);
}

export function syncGhostBtn(btnId, modKey) {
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

export function syncWavesLang() {
  if (!$('b1p')) return;
  [['b1p', 'm1'], ['b2p', 'm2'], ['b3p', 'm3'], ['b4p', 'm4'], ['b5p', 'm5']].forEach(([id, mod]) => setBtnPlay(id, M[mod].run));
  ['b1r', 'b2r', 'b3r', 'b4r', 'b5r', 'b6r'].forEach(setBtnReset);
  [['b1g', 'm1'], ['b3g', 'm3'], ['b6g', 'm6']].forEach(([id, mod]) => syncGhostBtn(id, mod));
  syncM3Controls();
  if ($('r3w')) $('r3w').textContent = T('m3WaveType');
  if ($('r5v')) $('r5v').textContent = T('m5Unchanged');
  buildEMBar();
}

export function bindWavesControls() {
  const lastSnapped = {};

  function bindModes(containerId, stateKey, onChange) {
    const box = $(containerId);
    if (!box) return;
    box.querySelectorAll('button[data-mode]').forEach(btn => btn.onclick = () => {
      if (btn.classList.contains('active')) return;
      box.querySelectorAll('button[data-mode]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      syncSegThumb(box, false);
      S[stateKey] = btn.dataset.mode;
      if (onChange) onChange(S[stateKey]);
      if (APP.presetBatching) return;
      SFX.tick(920);
      hooks.renderLiveEquations?.();
      syncPhysicsAccent();
      upd(APP.activeMod);
      refreshWavesDynDefault(APP.activeMod);
      drawActive(0);
      if (window.innerWidth <= 640) hooks.syncMobileSheetPosition?.(true);
    });
  }

  function bindViews(containerId, stateKey, onChange) {
    const box = $(containerId);
    if (!box) return;
    box.querySelectorAll('button[data-view]').forEach(btn => btn.onclick = () => {
      if (btn.classList.contains('active')) return;
      box.querySelectorAll('button[data-view]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      syncSegThumb(box, false);
      S[stateKey] = btn.dataset.view;
      if (onChange) onChange(S[stateKey]);
      if (APP.presetBatching) return;
      SFX.tick(960);
      hooks.renderLiveEquations?.();
      syncPhysicsAccent();
      upd(APP.activeMod);
      refreshWavesDynDefault(APP.activeMod);
      drawActive(0);
      if (window.innerWidth <= 640) hooks.syncMobileSheetPosition?.(true);
    });
  }

  bindModes('m1Modes', 'm1Mode', () => syncM1Controls());
  bindViews('v1Modes', 'view1', () => syncM1Controls());
  bindViews('v1CroModes', 'view1Cro');
  bindModes('m2Modes', 'm2Mode', mode => resetDopplerState(mode));
  bindViews('v2Modes', 'view2');
  bindModes('m3Modes', 'm3Mode', () => syncM3Controls());
  bindViews('v3Modes', 'view3');
  let m4ResVisited = false;
  bindModes('m4Modes', 'm4Mode', mode => {
    if (S.view4 === 'res' && !APP.presetBatching) resetResSweep(S.l4Res, S.lam4, mode);
  });
  bindViews('v4Modes', 'view4', v => {
    if (v === 'res') {
      if (!APP.presetBatching && !m4ResVisited) {
        if (S.m4Mode === 'string') {
          const closedBtn = $('m4Modes')?.querySelector('button[data-mode="closed"]');
          if (closedBtn) {
            $('m4Modes').querySelectorAll('button[data-mode]').forEach(b => b.classList.remove('active'));
            closedBtn.classList.add('active');
            S.m4Mode = 'closed';
            syncSegThumb($('m4Modes'), false);
          }
        }
        S.sup4 = false;
        if ($('chk4sup')) $('chk4sup').checked = false;
      }
      m4ResVisited = true;
      if (!APP.presetBatching) resetResSweep(S.l4Res, S.lam4, S.m4Mode);
    }
    syncM4Controls();
  });
  bindViews('v5Modes', 'view5');
  bindModes('m6Modes', 'm6Mode', () => syncM6Controls());
  bindViews('v6Modes', 'view6', () => syncM6Controls());
  bindModes('m7Modes', 'm7Mode', mode => { $('c7wlCtrl')?.classList.toggle('hidden', mode === 'white'); });
  bindViews('v7Modes', 'view7', v => {
    document.querySelectorAll('.m7-scr').forEach(el => el.classList.toggle('hidden', v !== 'screen'));
  });

  if ($('chk4sup')) $('chk4sup').onchange = e => { S.sup4 = e.target.checked; SFX.tick(840); drawActive(0); };
  if ($('chk6coh')) $('chk6coh').onchange = e => { S.coh6 = e.target.checked; SFX.tick(840); upd('m6'); drawActive(0); };

  function bind(id, key, parse = parseFloat, onAfter = null) {
    const el = $(id);
    if (!el) return;
    el.oninput = () => {
      const raw = parse(el.value);
      const { val, snapped } = applyMagneticSnap(el, raw);
      if (snapped) {
        el.value = String(val);
        if (lastSnapped[id] !== val) {
          lastSnapped[id] = val;
          const ctrl = el.closest('.ctrl');
          if (ctrl) {
            ctrl.classList.remove('snapped');
            void ctrl.offsetWidth;
            ctrl.classList.add('snapped');
          }
          SFX.detent();
        }
      } else {
        lastSnapped[id] = null;
        SFX.tick(780 + ((val - parseFloat(el.min)) / (parseFloat(el.max) - parseFloat(el.min) || 1)) * 260);
      }
      S[key] = val;
      if (onAfter) onAfter(val);
      hooks.clearPresetActive?.(APP.activeMod);
      highlightLinkedHud(id, el.closest('.ctrl')?.classList.contains('dragging') ? 0 : 600);
      paintSlider(el);
      upd(APP.activeMod);
      refreshWavesDynDefault(APP.activeMod);
      drawActive(0);
    };
  }

  bind('s1a', 'a1'); bind('s1l', 'l1'); bind('s1f', 'f1'); bind('s1dx', 'dx1'); bind('s1P', 'P1', parseInt); bind('s1r', 'r1');
  bind('s1v0', 'v01'); bind('s1tb', 'tb1'); bind('s1yg', 'yg1');
  bind('s2fs', 'fs2', parseInt); bind('s2vs', 'vs2', parseInt); bind('s2v', 'v2', parseInt);
  bind('s3a', 'a3', parseInt); bind('s3b', 'a32', parseInt);
  bind('s4n', 'n4', parseInt); bind('s4l', 'l4', parseInt);
  bind('s4lam', 'lam4', parseInt, () => { if (S.view4 === 'res') resetResSweep(S.l4Res, S.lam4, S.m4Mode); });
  bind('s4lres', 'l4Res', parseFloat, () => { if (S.view4 === 'res') recordResSweep(S.l4Res, S.lam4, S.m4Mode, true, true); });
  bind('s5w', 'w5'); bind('s5l', 'l5');
  bind('s6l', 'l6', parseInt);
  bind('s6a', 'a6', parseFloat, val => {
    if (S.m6Mode === 'double') {
      const clampedB = clampDoubleSlitB(val, S.b6);
      if (clampedB !== S.b6) {
        S.b6 = clampedB;
        if ($('s6b')) { $('s6b').value = clampedB.toFixed(2); paintSlider($('s6b')); }
      }
    }
  });
  bind('s6b', 'b6', parseFloat, val => {
    if (S.m6Mode === 'double') {
      const clampedB = clampDoubleSlitB(S.a6, val);
      if (clampedB !== val) {
        S.b6 = clampedB;
        if ($('s6b')) { $('s6b').value = clampedB.toFixed(2); paintSlider($('s6b')); }
      }
    }
  });
  bind('s6D', 'D6'); bind('s6ar', 'ar6');
  bind('s7N', 'N7', parseInt); bind('s7l', 'l7', parseInt); bind('s7D', 'D7');

  const toggle = (btn, mod) => {
    const el = $(btn);
    if (el) el.onclick = () => {
      M[mod].run = !M[mod].run;
      setBtnPlay(btn, M[mod].run);
      SFX.tick(M[mod].run ? 960 : 640);
    };
  };
  toggle('b1p', 'm1'); toggle('b2p', 'm2'); toggle('b3p', 'm3'); toggle('b4p', 'm4'); toggle('b5p', 'm5');

  const resetMod = (btn, mod) => {
    const el = $(btn);
    if (el) el.onclick = () => {
      M[mod].t = 0;
      if (mod === 'm1') M.m1.phase = 0;
      if (mod === 'm4' && S.view4 === 'res') resetResSweep(S.l4Res, S.lam4, S.m4Mode);
      SFX.tick(720);
      if (mod === 'm2') resetDopplerState(S.m2Mode);
      drawActive(0);
    };
  };
  resetMod('b1r', 'm1'); resetMod('b2r', 'm2'); resetMod('b3r', 'm3'); resetMod('b4r', 'm4'); resetMod('b5r', 'm5');
  if ($('b6r')) $('b6r').onclick = () => { S.probeY6 = 0.5; S.m6Span = 30; SFX.tick(720); upd('m6'); refreshWavesDynDefault('m6'); drawActive(0); };

  const bindGhost = (btnId, modKey, captureFn) => {
    const el = $(btnId);
    if (!el) return;
    syncGhostBtn(btnId, modKey);
    el.onclick = () => {
      S.ghost[modKey] = S.ghost[modKey] ? null : captureFn();
      syncGhostBtn(btnId, modKey);
      SFX.tick(S.ghost[modKey] ? 1020 : 680);
      setDynPill(modKey, T(S.ghost[modKey] ? 'ghostPinnedMsg' : 'ghostClearedMsg'), true);
      drawActive(0);
    };
  };
  bindGhost('b1g', 'm1', () => ({ a1: S.a1, l1: S.l1, f1: S.f1, v01: S.v01, tb1: S.tb1, yg1: S.yg1, m1Mode: S.m1Mode, view1: S.view1, ph: M.m1.phase || 0, t: M.m1.t || 0 }));
  bindGhost('b3g', 'm3', () => ({ a3: S.a3, m3Mode: S.m3Mode }));
  bindGhost('b6g', 'm6', () => ({ l6: S.l6, a6: S.a6, D6: S.D6, ar6: S.ar6, probeY6: S.probeY6 }));

  if ($('s3a')) $('s3a').value = String(S.a3);
  if ($('s3b')) $('s3b').value = String(S.a32);
  syncM3Controls();
  syncM4Controls();
  syncM6Controls();
  paintAllSliders();

  bindDrag1();
  bindDrag3();
  bindDrag4();
  bindDrag5();
  bindDrag6();
  bindDrag7();

  hooks.onCanvasResized = mod => {
    if (mod === 'm6') d6Cache.key = '';
  };
}
