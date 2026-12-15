/* ==========================================================================
   Tactile Precision Ruler Sliders with Magnetic Detent Snapping
   ========================================================================== */

import { $ } from '../core/dom.js';
import { S } from '../core/state.js';

export const SLIDER_HUD_LINKS = {};

export function registerSliderHudLinks(links = {}) {
  Object.assign(SLIDER_HUD_LINKS, links);
}

let hudLinkTimer = null;

export function highlightLinkedHud(sliderId, autoClearMs = 0) {
  clearTimeout(hudLinkTimer);
  document.querySelectorAll('.hud-item.is-linked').forEach(el => el.classList.remove('is-linked'));
  document.querySelectorAll('.eq-var.is-slider-linked').forEach(el => el.classList.remove('is-slider-linked'));
  if (sliderId) {
    document.querySelectorAll(`.eq-var[data-scrub="${sliderId}"]`).forEach(el => el.classList.add('is-slider-linked'));
  }
  const ids = sliderId === 's1f' && S.m1Mode === 'cro'
    ? ['r1v', 'r1t', 'r1i']
    : SLIDER_HUD_LINKS[sliderId];
  if (ids) {
    ids.forEach(rid => {
      const item = $(rid)?.closest('.hud-item');
      if (item) item.classList.add('is-linked');
    });
  }
  if (autoClearMs > 0) {
    hudLinkTimer = setTimeout(clearLinkedHud, autoClearMs);
  }
}

export function clearLinkedHud() {
  clearTimeout(hudLinkTimer);
  document.querySelectorAll('.hud-item.is-linked').forEach(el => el.classList.remove('is-linked'));
  document.querySelectorAll('.eq-var.is-slider-linked').forEach(el => el.classList.remove('is-slider-linked'));
}

export function releaseLinkedHud() {
  clearTimeout(hudLinkTimer);
  hudLinkTimer = setTimeout(clearLinkedHud, 600);
}

export function hydrateSliderCtrl(ctrl) {
  const track = ctrl.querySelector('.t-track');
  const inp = track?.querySelector('input[type=range]');
  if (!track || !inp) return;

  if (!track.querySelector('.t-ticks')) {
    const ticks = document.createElement('div');
    ticks.className = 't-ticks';
    for (let i = 0; i <= 20; i++) {
      const ic = document.createElement('i');
      if (i % 5 === 0) ic.className = 'maj';
      ticks.appendChild(ic);
    }
    const fill = document.createElement('div'); fill.className = 't-fill';
    const dets = document.createElement('div'); dets.className = 't-detents';
    const thumb = document.createElement('div'); thumb.className = 't-thumb';
    track.insertBefore(ticks, inp);
    track.insertBefore(fill, inp);
    track.insertBefore(dets, inp);
    track.insertBefore(thumb, inp);
  }

  renderDetentPips(ctrl);
  paintSlider(inp);

  if (!inp.dataset.sliderBound) {
    inp.dataset.sliderBound = '1';
    let lastSlX = 0;
    let lastSlT = 0;
    let stretchTimer = null;
    let tickFadeTimer = null;

    inp.addEventListener('pointerenter', () => {
      if (!ctrl.classList.contains('dragging')) highlightLinkedHud(inp.id);
    });
    inp.addEventListener('pointerleave', () => {
      if (!ctrl.classList.contains('dragging')) clearLinkedHud();
    });
    inp.addEventListener('pointerdown', e => {
      clearTimeout(tickFadeTimer);
      ctrl.classList.add('dragging', 'reveal-ticks');
      highlightLinkedHud(inp.id);
      lastSlX = e.clientX;
      lastSlT = performance.now();
    });
    inp.addEventListener('pointermove', e => {
      if (!ctrl.classList.contains('dragging')) return;
      const now = performance.now();
      const dtMs = Math.max(8, now - lastSlT);
      const vel = Math.abs(e.clientX - lastSlX) / (dtMs / 1000);
      lastSlX = e.clientX;
      lastSlT = now;
      const stretch = Math.min(0.20, vel * 0.00028);
      ctrl.style.setProperty('--thumb-sx', (1.06 + stretch).toFixed(3));
      ctrl.style.setProperty('--thumb-sy', (1.04 - stretch * 0.42).toFixed(3));
      clearTimeout(stretchTimer);
      stretchTimer = setTimeout(() => {
        ctrl.style.setProperty('--thumb-sx', '1.06');
        ctrl.style.setProperty('--thumb-sy', '1.04');
      }, 75);
    });
    const end = () => {
      if (!ctrl.classList.contains('dragging')) return;
      ctrl.classList.remove('dragging');
      releaseLinkedHud();
      clearTimeout(stretchTimer);
      ctrl.style.setProperty('--thumb-sx', '1');
      ctrl.style.setProperty('--thumb-sy', '1');
      clearTimeout(tickFadeTimer);
      tickFadeTimer = setTimeout(() => ctrl.classList.remove('reveal-ticks'), 400);
    };
    inp.addEventListener('pointerup', end);
    inp.addEventListener('pointercancel', end);
    inp.addEventListener('blur', end);
  }
}

export function renderDetentPips(ctrl) {
  const detsEl = ctrl.querySelector('.t-detents');
  const inp = ctrl.querySelector('input[type=range]');
  if (!detsEl || !inp) return;
  const min = parseFloat(inp.min);
  const max = parseFloat(inp.max);
  const raw = (ctrl.dataset.detents || '').split(',').map(Number).filter(v => !Number.isNaN(v) && v >= min && v <= max);
  detsEl.innerHTML = '';
  raw.forEach(v => {
    const pip = document.createElement('span');
    pip.className = 't-detent-pip';
    pip.dataset.val = String(v);
    pip.style.left = (((v - min) / (max - min)) * 100).toFixed(2) + '%';
    detsEl.appendChild(pip);
  });
}

export function applyMagneticSnap(inp, rawVal) {
  const ctrl = inp.closest('.ctrl');
  if (!ctrl || !ctrl.dataset.detents) return { val: rawVal, snapped: false };
  const min = parseFloat(inp.min);
  const max = parseFloat(inp.max);
  const span = max - min;
  const dets = ctrl.dataset.detents.split(',').map(Number).filter(v => !Number.isNaN(v));
  const thresh = span * 0.022;
  for (const d of dets) {
    if (Math.abs(rawVal - d) <= thresh) {
      return { val: d, snapped: true };
    }
  }
  return { val: rawVal, snapped: false };
}

export function paintSlider(inp, overrideVal = null) {
  if (!inp) return;
  const ctrl = inp.closest('.ctrl');
  if (!ctrl) return;
  const min = parseFloat(inp.min) || 0;
  const max = parseFloat(inp.max) || 100;
  const val = overrideVal !== null ? overrideVal : (parseFloat(inp.value) || 0);
  const f = max > min ? Math.max(0, Math.min(1, (val - min) / (max - min))) : 0;
  ctrl.style.setProperty('--pct', (f * 100).toFixed(2) + '%');
  ctrl.style.setProperty('--pct-f', f.toFixed(4));
  ctrl.querySelectorAll('.t-detent-pip').forEach(p => {
    p.classList.toggle('hit', Math.abs(parseFloat(p.dataset.val) - val) < 1e-3);
  });
}

export function paintAllSliders() {
  document.querySelectorAll('.ctrl').forEach(hydrateSliderCtrl);
}
