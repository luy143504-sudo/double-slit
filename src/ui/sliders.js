/* ==========================================================================
   Tactile Precision Ruler Sliders + Magnetic Detent Snapping + HUD Linking
   ========================================================================== */

import { $, reducedMotion } from '../core/dom.js';
import { SFX } from '../core/audio.js';

export const SLIDER_HUD_LINKS = {};

export function registerSliderHudLinks(links = {}) {
  Object.assign(SLIDER_HUD_LINKS, links);
}

let hudLinkTimer = null;

export function highlightLinkedHud(sliderId, autoClearMs = 0) {
  clearTimeout(hudLinkTimer);
  document.querySelectorAll('.hud-item.is-linked').forEach(el => el.classList.remove('is-linked'));
  const ids = SLIDER_HUD_LINKS[sliderId];
  if (ids) {
    ids.forEach(id => {
      const b = $(id);
      if (b) {
        const it = b.closest('.hud-item');
        if (it) it.classList.add('is-linked');
      }
    });
  }
  if (autoClearMs > 0) {
    hudLinkTimer = setTimeout(() => releaseLinkedHud(), autoClearMs);
  }
}

export function clearLinkedHud() {
  clearTimeout(hudLinkTimer);
  document.querySelectorAll('.hud-item.is-linked').forEach(el => el.classList.remove('is-linked'));
}

export function releaseLinkedHud() {
  clearTimeout(hudLinkTimer);
  hudLinkTimer = setTimeout(() => {
    document.querySelectorAll('.hud-item.is-linked').forEach(el => el.classList.remove('is-linked'));
  }, 600);
}

export function hydrateSliderCtrl(ctrl) {
  const track = ctrl.querySelector('.t-track');
  const inp = ctrl.querySelector('input[type=range]');
  if (!track || !inp) return;

  if (!track.querySelector('.t-bg')) {
    const bg = document.createElement('div'); bg.className = 't-bg';
    const fill = document.createElement('div'); fill.className = 't-fill';
    const pips = document.createElement('div'); pips.className = 't-pips';
    const dets = document.createElement('div'); dets.className = 't-detents';
    const thumb = document.createElement('div'); thumb.className = 't-thumb';
    track.insertBefore(thumb, inp);
    track.insertBefore(dets, thumb);
    track.insertBefore(pips, dets);
    track.insertBefore(fill, pips);
    track.insertBefore(bg, fill);
    for (let i = 0; i <= 10; i++) {
      const sp = document.createElement('span');
      if (i % 5 === 0) sp.className = 'maj';
      pips.appendChild(sp);
    }
    const endDrag = () => {
      ctrl.classList.remove('is-drag');
      thumb.classList.remove('pop');
      releaseLinkedHud();
      clearTimeout(ctrl._fadeTimer);
      ctrl._fadeTimer = setTimeout(() => ctrl.classList.remove('is-awake'), 400);
    };
    inp.addEventListener('pointerdown', () => {
      clearTimeout(ctrl._fadeTimer);
      ctrl.classList.add('is-drag', 'is-awake');
      thumb.classList.add('pop');
      highlightLinkedHud(inp.id);
      SFX.tick(760);
    });
    inp.addEventListener('pointerup', endDrag);
    inp.addEventListener('pointercancel', endDrag);
    inp.addEventListener('blur', endDrag);
    ctrl.addEventListener('pointerleave', () => {
      if (!ctrl.classList.contains('is-drag')) ctrl.classList.remove('is-awake');
    });
  }
  renderDetentPips(ctrl);
  paintSlider(inp);
}

export function renderDetentPips(ctrl) {
  const detsEl = ctrl.querySelector('.t-detents');
  const inp = ctrl.querySelector('input[type=range]');
  if (!detsEl || !inp) return;
  const raw = ctrl.dataset.detents || '';
  const vals = raw ? raw.split(',').map(Number).filter(n => !Number.isNaN(n)) : [];
  const mn = parseFloat(inp.min);
  const mx = parseFloat(inp.max);
  detsEl.innerHTML = '';
  vals.forEach(v => {
    if (v <= mn || v >= mx) return;
    const p = ((v - mn) / (mx - mn)) * 100;
    const pip = document.createElement('span');
    pip.className = 'det-pip';
    pip.dataset.v = v;
    pip.style.left = p + '%';
    detsEl.appendChild(pip);
  });
}

export function applyMagneticSnap(inp, rawVal) {
  const ctrl = inp.closest('.ctrl');
  if (!ctrl || !ctrl.dataset.detents) return { val: rawVal, snapped: false };
  const mn = parseFloat(inp.min);
  const mx = parseFloat(inp.max);
  const span = mx - mn;
  if (span <= 0) return { val: rawVal, snapped: false };
  const vals = ctrl.dataset.detents.split(',').map(Number).filter(n => !Number.isNaN(n));
  const tol = span * 0.017;
  for (const d of vals) {
    if (Math.abs(rawVal - d) <= tol) {
      inp.value = String(d);
      return { val: d, snapped: true };
    }
  }
  return { val: rawVal, snapped: false };
}

export function paintSlider(inp) {
  if (!inp) return;
  const ctrl = inp.closest('.ctrl');
  if (!ctrl) return;
  const mn = parseFloat(inp.min);
  const mx = parseFloat(inp.max);
  const v = parseFloat(inp.value);
  const p = mx > mn ? ((v - mn) / (mx - mn)) * 100 : 0;
  ctrl.style.setProperty('--p', Math.max(0, Math.min(100, p)) + '%');
  const step = parseFloat(inp.step) || 0.01;
  ctrl.querySelectorAll('.det-pip').forEach(pip => {
    const dv = parseFloat(pip.dataset.v);
    const active = Math.abs(v - dv) < step * 0.55;
    if (active && !pip.classList.contains('active')) {
      pip.classList.add('active');
      if (!reducedMotion.matches) {
        const th = ctrl.querySelector('.t-thumb');
        if (th) {
          th.classList.remove('snap-ring');
          void th.offsetWidth;
          th.classList.add('snap-ring');
        }
      }
    } else if (!active) {
      pip.classList.remove('active');
    }
  });
}

export function paintAllSliders() {
  document.querySelectorAll('.ctrl').forEach(hydrateSliderCtrl);
}
