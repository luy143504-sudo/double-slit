/* ==========================================================================
   Live Interactive Equations (Hover Highlight + Horizontal Variable Scrubbing)
   ========================================================================== */

import { $, isTouchOrNarrow } from '../core/dom.js';
import { SFX } from '../core/audio.js';
import { APP, S, hooks, drawActive } from '../core/state.js';
import { T } from '../core/i18n.js';
import { getUnit } from '../core/registry.js';
import { attachLiquidDrop } from './liquid-optics.js';
import { highlightLinkedHud, releaseLinkedHud, paintSlider } from './sliders.js';
import { setDynPill, refreshDynDefault } from './dyn-pill.js';
import { clearPresetActive } from './presets.js';

export const eqVarMeta = {};

export function registerEqVarMeta(meta = {}) {
  Object.assign(eqVarMeta, meta);
}

export function ev(sym, varKey, scrubId = '') {
  const sc = scrubId ? ` data-scrub="${scrubId}"` : '';
  return `<span class="eq-var" data-var="${varKey}"${sc}>${sym}</span>`;
}

export function frac(numHtml, denHtml) {
  return `<span class="eq-frac"><span class="num">${numHtml}</span><span class="den">${denHtml}</span></span>`;
}

export function op(sym) {
  return `<span class="eq-op">${sym}</span>`;
}

export function fn(name) {
  return `<span class="eq-fn">${name}</span>`;
}

export function eqBlock(heroHtml, subItems = [], opts = {}) {
  const lines = Array.isArray(heroHtml) ? heroHtml : [heroHtml];
  const heroCls = `eq-hero${opts.compact ? ' is-compact' : ''}${lines.length > 1 ? ' is-stacked' : ''}`;
  const heroInner = lines.map(line => `<div class="eq-hero-line">${line}</div>`).join('');
  let html = `<div class="${heroCls}">${heroInner}</div>`;
  const cleanSubs = (subItems || []).filter(Boolean);
  if (cleanSubs.length) {
    const single = cleanSubs.length === 1 || opts.singleCol;
    const itemsHtml = cleanSubs.map(item => {
      const obj = typeof item === 'string' ? { html: item } : item;
      const cls = `eq-sub-item${obj.wide ? ' is-wide' : ''}${obj.note ? ' is-note' : ''}`;
      return `<div class="${cls}">${obj.html}</div>`;
    }).join('');
    html += `<div class="eq-sub-grid${single ? ' is-single' : ''}">${itemsHtml}</div>`;
  }
  return html;
}

export function syncEqHints() {
  const txt = isTouchOrNarrow() ? T('eqHintTouch') : T('eqHint');
  document.querySelectorAll('[data-i18n="eqHint"]').forEach(el => { el.innerHTML = txt; });
}

export function renderLiveEquations() {
  const unit = getUnit(APP.activeUnitId);
  if (unit && unit.renderEquations) {
    unit.renderEquations();
  }
  bindEqInteractions();
  hooks.syncMobileMiniEq?.();
}

export function bindEqInteractions() {
  document.querySelectorAll('.eq-var').forEach(el => {
    attachLiquidDrop(el, { pull: 1.2, hoverScale: 1.05, squashX: 1.08, squashY: 0.90, rim: false });
    el.onpointerenter = () => { if (!APP.activeScrub) S.hlVar = el.dataset.var; };
    el.onpointerleave = () => { if (!APP.activeScrub) S.hlVar = null; };
    const sid = el.dataset.scrub;
    if (!sid) return;
    el.onpointerdown = e => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const inp = $(sid);
      const meta = eqVarMeta[sid];
      if (!inp || !meta) return;
      APP.activeScrub = { el, inp, meta, startX: e.clientX, startVal: parseFloat(inp.value), lastVal: parseFloat(inp.value) };
      S.hlVar = el.dataset.var;
      el.classList.add('active');
      highlightLinkedHud(sid);
      SFX.tick(1040);
    };
    el.onpointermove = e => {
      if (!APP.activeScrub || APP.activeScrub.el !== el) return;
      const dx = e.clientX - APP.activeScrub.startX;
      const min = parseFloat(APP.activeScrub.inp.min);
      const max = parseFloat(APP.activeScrub.inp.max);
      let next = Math.max(min, Math.min(max, APP.activeScrub.startVal + dx * APP.activeScrub.meta.sens));
      next = APP.activeScrub.meta.parse(next);
      if (next !== APP.activeScrub.lastVal) {
        APP.activeScrub.lastVal = next;
        APP.activeScrub.inp.value = String(next);
        S[APP.activeScrub.meta.key] = next;
        clearPresetActive(APP.activeMod);
        paintSlider(APP.activeScrub.inp);
        SFX.tick(860);
        hooks.upd?.(APP.activeMod);
        setDynPill(APP.activeMod, `${el.textContent} = ${next}`, true);
        drawActive(0);
      }
    };
    const endScrub = () => {
      if (APP.activeScrub && APP.activeScrub.el === el) {
        el.classList.remove('active');
        APP.activeScrub = null;
        S.hlVar = null;
        releaseLinkedHud();
        refreshDynDefault(APP.activeMod);
      }
    };
    el.onpointerup = endScrub;
    el.onpointercancel = endScrub;
  });
}

hooks.renderLiveEquations = renderLiveEquations;
