/* ==========================================================================
   Declarative Lab Panel Builder & Shared Hydration Pipeline
   (For upcoming 9.1+ Electricity / Mechanics / Particles interactive labs)
   ========================================================================== */

import { $ } from '../core/dom.js';
import { registerSliderHudLinks, paintAllSliders } from './sliders.js';
import { registerPresets } from './presets.js';
import { registerEqVarMeta } from './equations.js';
import { attachLiquidDrop } from './liquid-optics.js';
import { bindLiquidSlideBar, syncSegThumb } from './liquid-pills.js';
import { initMobileSheets } from './mobile-sheet.js';

function escAttr(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

export function buildSegHtml({ id, className = 'seg', attr = 'data-mode', items = [] }) {
  const btns = items.map((it, idx) =>
    `<button${idx === 0 ? ' class="active"' : ''} ${attr}="${escAttr(it.val)}" data-i18n="${escAttr(it.i18n)}">${escAttr(it.label || it.val)}</button>`
  ).join('');
  return `<div class="${escAttr(className)}" id="${escAttr(id)}"><span class="seg-thumb" aria-hidden="true"></span>${btns}</div>`;
}

export function buildSliderCtrlHtml(ctrl) {
  const det = ctrl.detents ? ` data-detents="${escAttr(ctrl.detents)}"` : '';
  const cls = ctrl.className ? `ctrl ${ctrl.className}` : 'ctrl';
  return `<div class="${escAttr(cls)}"${det}>
    <div class="ctrl-head"><span class="ctrl-name" data-i18n="${escAttr(ctrl.i18n)}">${escAttr(ctrl.label || '')}</span><span class="ctrl-val" id="${escAttr(ctrl.valId)}">${escAttr(ctrl.initText || '')}</span></div>
    <div class="t-track"><input type="range" id="${escAttr(ctrl.inputId)}" min="${escAttr(ctrl.min)}" max="${escAttr(ctrl.max)}" step="${escAttr(ctrl.step)}" value="${escAttr(ctrl.value)}"></div>
  </div>`;
}

export function buildHudHtml(items = []) {
  return `<div class="hud-strip">${items.map((it, idx) =>
    `<div class="hud-item${idx === 0 || it.lead ? ' lead' : ''}"><div class="hud-label"${it.labelId ? ` id="${escAttr(it.labelId)}"` : ''}${it.i18n ? ` data-i18n="${escAttr(it.i18n)}"` : ''}>${escAttr(it.label || '')}</div><b id="${escAttr(it.valId)}">${escAttr(it.initText || '—')}</b></div>`
  ).join('')}</div>`;
}

export function buildLabSection(def) {
  const actBtns = (def.actions || []).map(a =>
    `<button class="act${a.primary ? ' primary' : ''}" id="${escAttr(a.id)}" aria-label="${escAttr(a.aria || a.id)}"></button>`
  ).join('');

  const viewBars = (def.views || []).map(vb =>
    `<div class="view-bar${vb.hidden ? ' hidden' : ''}"${vb.barId ? ` id="${escAttr(vb.barId)}"` : ''}>${buildSegHtml({ id: vb.id, className: 'view-seg', attr: 'data-view', items: vb.items })}</div>`
  ).join('');

  const modeSeg = def.modes
    ? buildSegHtml({ id: def.modes.id, className: 'seg', attr: 'data-mode', items: def.modes.items })
    : '';

  const controlsHtml = (def.controls || []).map(c =>
    c.rawHtml ? c.rawHtml : buildSliderCtrlHtml(c)
  ).join('');

  const presetsHtml = (def.presets !== false)
    ? `<div class="preset-box" id="${escAttr(def.presetBoxId || `pre_${def.id}`)}">
        <div class="preset-head"><span class="preset-kicker" data-i18n="presetTag">Quick Presets</span>${def.presetRange ? `<span class="preset-range">${escAttr(def.presetRange)}</span>` : ''}</div>
        <div class="preset-grid${def.presetCols === 3 ? ' cols-3' : ''}"${def.presetGridId ? ` id="${escAttr(def.presetGridId)}"` : ''}></div>
      </div>`
    : '';

  return `<section class="module${def.active ? ' active' : ''}" id="${escAttr(def.id)}">
    <div class="studio-grid">
      <div class="stage-chamber${def.darkroom === false ? '' : ' is-darkroom'}" id="${escAttr(def.chamberId || `ch_${def.id}`)}">
        <div class="stage-overlay-top">
          <div class="stage-chapter" data-ch="${escAttr(def.id)}"><div class="ch-num"><em class="ch-maj">${escAttr(def.maj || '')}</em><span class="ch-dot">.</span><span class="ch-min">${escAttr(def.min || '')}</span></div><div class="ch-meta"><span class="ch-title">${escAttr(def.title || '')}</span><span class="ch-sub">${escAttr(def.sub || '')}</span></div></div>
          <div class="dyn-slot"><div class="dyn-pill" id="${escAttr(def.dynId || `dp_${def.id}`)}"><span class="dyn-dot"></span><span class="dyn-txt">${escAttr(def.dynInit || '')}</span></div></div>
          <div class="float-actions">${actBtns}</div>
        </div>
        <div class="canvas-wrap"><canvas id="${escAttr(def.canvasId)}" height="${def.canvasHeight || 430}"></canvas></div>
        ${viewBars}
        ${buildHudHtml(def.hud || [])}
      </div>
      <aside class="inspector">
        ${modeSeg}
        <div class="controls">${controlsHtml}</div>
        <div class="eq-section">
          <div class="eq-head"><span class="eq-kicker" data-i18n="formulaTag">Official Equation</span><span class="eq-hint" data-i18n="eqHint">Hover or drag symbols</span></div>
          <div class="eq-math" id="${escAttr(def.eqBoxId)}"></div>
          <div class="eq-result" id="${escAttr(def.eqResultId)}"></div>
        </div>
        ${presetsHtml}
      </aside>
    </div>
    ${def.extraHtml || ''}
  </section>`;
}

export function hydrateDeclaredHost(host, opts = {}) {
  if (!host) return;
  if (opts.sliderHudLinks) registerSliderHudLinks(opts.sliderHudLinks);
  if (opts.eqVarMeta) registerEqVarMeta(opts.eqVarMeta);
  if (opts.presets) registerPresets(opts.presets);

  host.querySelectorAll('button.act').forEach(el => {
    attachLiquidDrop(el, { pull: 3.6, tilt: 4.8, hoverScale: 1.09, squashX: 1.18, squashY: 0.79, rim: true, k: 460, d: 7.6, kick: 1.3 });
  });
  host.querySelectorAll('.seg button, .view-seg button').forEach(el => {
    attachLiquidDrop(el, { pull: 2.0, tilt: 2.0, hoverScale: 1.03, squashX: 1.06, squashY: 0.90, rim: false, k: 440, d: 8.4, kick: 0.95 });
  });
  host.querySelectorAll('.seg, .view-seg').forEach(box => {
    bindLiquidSlideBar(box, 'button');
    syncSegThumb(box, true);
  });
  paintAllSliders();
  initMobileSheets();
  return id => $(id);
}
