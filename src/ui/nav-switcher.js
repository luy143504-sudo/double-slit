/* ==========================================================================
   Brand Pill Popover Navigation & Multi-Unit Hash Router
   ========================================================================== */

import { $, isTouchOrNarrow, reducedMotion } from '../core/dom.js';
import { SFX } from '../core/audio.js';
import { APP, hooks } from '../core/state.js';
import { T } from '../core/i18n.js';
import { getUnit, getUnits } from '../core/registry.js';
import { STUDIO_SKINS, applySkin, getSkinMeta, morphBrandWave, syncChapterMeta, syncPhysicsAccent } from '../core/theme.js';
import { attachLiquidDrop, bindSurfaceSheen } from './liquid-optics.js';
import { bindLiquidSlideBar } from './liquid-pills.js';
import { switchTab, syncTabTarget } from './stage-shell.js';
import { setDynPill } from './dyn-pill.js';

let popOpen = false;
const unitHosts = new Map();
const UNIT_COACH_KEY = 'cie9702_unit_coach_seen';
let coachShowTimer = null;
let coachHideTimer = null;

function positionUnitCoach() {
  const trigger = $('brandTrigger');
  const coach = $('unitCoach');
  if (!trigger || !coach) return;
  const r = trigger.getBoundingClientRect();
  const margin = window.innerWidth <= 640 ? 10 : 20;
  const cw = coach.offsetWidth || 210;
  const left = Math.max(margin, Math.min(window.innerWidth - cw - margin, r.left));
  const arrowX = Math.max(18, Math.min(cw - 24, r.left + r.width * 0.48 - left - 4));
  coach.style.left = `${Math.round(left)}px`;
  coach.style.top = `${Math.round(r.bottom + 9)}px`;
  coach.style.setProperty('--arrow-x', `${Math.round(arrowX)}px`);
}

export function syncUnitCoachText() {
  const coach = $('unitCoach');
  if (!coach) return;
  const txt = isTouchOrNarrow() ? T('unitCoachTouch') : T('unitCoachDesktop');
  coach.innerHTML = `<span class="unit-coach-dot" aria-hidden="true"></span><span>${txt}</span>`;
  if (coach.classList.contains('is-show')) positionUnitCoach();
}

export function dismissUnitCoach(persist = true) {
  clearTimeout(coachShowTimer);
  clearTimeout(coachHideTimer);
  coachShowTimer = null;
  coachHideTimer = null;
  const coach = $('unitCoach');
  if (coach) {
    coach.classList.remove('is-show');
    coach.setAttribute('aria-hidden', 'true');
  }
  if (persist) {
    try { localStorage.setItem(UNIT_COACH_KEY, '1'); } catch {}
  }
}

export function scheduleUnitCoach() {
  if (reducedMotion.matches) return;
  try { if (localStorage.getItem(UNIT_COACH_KEY) === '1') return; } catch {}
  clearTimeout(coachShowTimer);
  coachShowTimer = setTimeout(() => {
    if (popOpen) return;
    const coach = $('unitCoach');
    if (!coach) return;
    syncUnitCoachText();
    positionUnitCoach();
    coach.classList.add('is-show');
    coach.setAttribute('aria-hidden', 'false');
    coachHideTimer = setTimeout(() => dismissUnitCoach(true), 4800);
  }, 1200);
}

function positionPopover() {
  const trigger = $('brandTrigger');
  const pop = $('unitPopover');
  if (!trigger || !pop) return;
  const r = trigger.getBoundingClientRect();
  const margin = window.innerWidth <= 640 ? 10 : 20;
  const popW = Math.min(338, window.innerWidth - margin * 2);
  const left = Math.max(margin, Math.min(window.innerWidth - popW - margin, r.left));
  const top = Math.round(r.bottom + 8);
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
}

export function setUnitPopoverOpen(open) {
  const trigger = $('brandTrigger');
  const pop = $('unitPopover');
  if (!trigger || !pop) return;
  popOpen = Boolean(open);
  if (popOpen) {
    dismissUnitCoach(true);
    renderUnitPopover();
    positionPopover();
  }
  trigger.classList.toggle('is-open', popOpen);
  trigger.setAttribute('aria-expanded', popOpen ? 'true' : 'false');
  pop.classList.toggle('is-open', popOpen);
  pop.setAttribute('aria-hidden', popOpen ? 'false' : 'true');
}

export function renderUnitPopover() {
  const pop = $('unitPopover');
  if (!pop) return;
  const isZh = APP.lang === 'zh';
  const units = getUnits();
  const rowsHtml = units.map(u => {
    const active = u.id === APP.activeUnitId;
    const statusCls = u.status === 'live' ? 'is-live' : (u.status === 'next' ? 'is-next' : '');
    const statusTxt = u.status === 'live'
      ? T('statusLive')
      : (u.status === 'next' ? T('statusNext') : T('statusPlanned'));
    const subTxt = isZh ? u.subZh : u.subEn;
    const titleTxt = isZh ? u.nameZh : u.nameEn;
    const rgbStr = (u.accentRGB || [47, 91, 255]).join(',');
    return `
      <button type="button" class="unit-item${active ? ' active' : ''}" data-unit="${u.id}" role="menuitem" style="--unit-rgb:${rgbStr}">
        <span class="unit-ico" aria-hidden="true">
          <svg viewBox="0 0 20 14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <path d="${u.glyphPath || 'M1 7h18'}"/>
          </svg>
        </span>
        <span class="unit-meta">
          <span class="unit-name">${titleTxt}</span>
          <span class="unit-sub">${subTxt}</span>
        </span>
        <span class="unit-right">
          <span class="unit-badge ${statusCls}">${statusTxt}</span>
          <svg class="unit-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="3.5 8.5 6.8 11.6 12.8 4.8"/>
          </svg>
        </span>
      </button>`;
  }).join('');

  const activeSkin = getSkinMeta();
  const skinSwatchesHtml = STUDIO_SKINS.map(sk => {
    const isAct = sk.id === activeSkin.id;
    const lbl = isZh ? sk.zh : sk.en;
    const tip = isZh ? sk.subZh : sk.subEn;
    return `
      <button type="button" class="skin-swatch${isAct ? ' active' : ''}" data-skin-id="${sk.id}" title="${tip}" aria-label="${tip}" aria-pressed="${isAct ? 'true' : 'false'}">
        <span class="skin-dot" style="--sw-bg:${sk.swatch}" aria-hidden="true"></span>
        <span class="skin-lbl">${lbl}</span>
      </button>`;
  }).join('');

  pop.innerHTML = `
    <div class="unit-pop-head">
      <span class="unit-pop-kicker">${T('unitMenuTitle')}</span>
      <span class="unit-pop-kbd">⌘K</span>
    </div>
    <div class="unit-list">${rowsHtml}</div>
    <div class="skin-bar" role="group" aria-label="${isZh ? '工坊材质皮肤' : 'Studio Finish'}">
      <div class="skin-bar-head">
        <span class="skin-bar-kicker">${isZh ? '工坊材质' : 'Studio Finish'}</span>
        <span class="skin-bar-active">${isZh ? activeSkin.zh : activeSkin.en}</span>
      </div>
      <div class="skin-swatches">${skinSwatchesHtml}</div>
    </div>
  `;

  pop.querySelectorAll('.unit-item').forEach(btn => {
    attachLiquidDrop(btn, { pull: 0.9, tilt: 0.7, hoverScale: 1.015, squashX: 1.025, squashY: 0.975, rim: false, k: 420, d: 13.5, kick: 0.4 });
    btn.onclick = () => {
      const targetId = btn.dataset.unit;
      setUnitPopoverOpen(false);
      if (targetId && targetId !== APP.activeUnitId) {
        SFX.tick(940);
        switchUnit(targetId);
      }
    };
  });

  pop.querySelectorAll('.skin-swatch').forEach(btn => {
    attachLiquidDrop(btn, { pull: 1.1, tilt: 1.4, hoverScale: 1.04, squashX: 1.06, squashY: 0.92, rim: false, k: 440, d: 10.5, kick: 0.65 });
    btn.onclick = e => {
      e.stopPropagation();
      const sid = btn.dataset.skinId;
      if (!sid || sid === APP.skin) return;
      SFX.tick(sid === 'phosphor' ? 1120 : sid === 'blueprint' ? 980 : sid === 'braun' ? 860 : 920);
      applySkin(sid);
      renderUnitPopover();
    };
  });
}

export function renderBlueprintSectionHtml(tab, isActive = false) {
  const parts = String(tab.code).split('.');
  const maj = parts[0] || '';
  const min = parts[1] || '';
  return `
    <section class="module${isActive ? ' active' : ''}" id="${tab.id}" data-bp-mod="${tab.id}">
      <div class="studio-grid">
        <div class="stage-chamber is-darkroom">
          <div class="stage-overlay-top">
            <div class="stage-chapter" data-ch="${tab.id}"><div class="ch-num"><em class="ch-maj">${maj}</em><span class="ch-dot">.</span><span class="ch-min">${min}</span></div><div class="ch-meta"><span class="ch-title"></span><span class="ch-sub"></span></div></div>
            <div class="dyn-slot"><div class="dyn-pill" id="dp_${tab.id}"><span class="dyn-dot"></span><span class="dyn-txt"></span></div></div>
            <div class="overlay-spacer" aria-hidden="true"></div>
          </div>
          <div class="bp-stage">
            <div class="bp-hero">
              <div class="bp-pill-row">
                <span class="bp-chip is-acc">${tab.code} · CIE 9702 AS</span>
                <span class="bp-chip" data-bp-status="${tab.id}"></span>
              </div>
              <p class="bp-lead" data-bp-lead="${tab.id}"></p>
            </div>
            <div class="bp-grid">
              <div class="bp-card">
                <div class="bp-card-title" data-i18n="bpOutcomes">${T('bpOutcomes')}</div>
                <ul class="bp-list" data-bp-outcomes="${tab.id}"></ul>
              </div>
              <div class="bp-card">
                <div class="bp-card-title" data-i18n="bpViews">${T('bpViews')}</div>
                <div class="bp-tags" data-bp-views="${tab.id}"></div>
              </div>
            </div>
          </div>
        </div>
        <aside class="inspector bp-inspector">
          <div class="bp-eq-box">
            <div class="eq-head">
              <span class="eq-kicker" data-i18n="bpEquations">${T('bpEquations')}</span>
            </div>
            <div data-bp-eqs="${tab.id}"></div>
          </div>
          <div>
            <p class="bp-note" data-i18n="bpNoteText">${T('bpNoteText')}</p>
          </div>
          <button type="button" class="bp-cta" data-bp-return>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M10.5 3.5L5.5 8l5 4.5"/>
            </svg>
            <span data-i18n="bpReturnWaves">${T('bpReturnWaves')}</span>
          </button>
        </aside>
      </div>
    </section>`;
}

export function bindBlueprintReturns(host) {
  if (!host) return;
  host.querySelectorAll('[data-bp-return]').forEach(btn => {
    btn.onclick = () => {
      SFX.tick(880);
      switchUnit('waves');
    };
  });
}

function renderBlueprintUnitHost(unit) {
  const host = document.createElement('div');
  host.className = 'unit-host';
  host.dataset.unitHost = unit.id;
  host.innerHTML = unit.tabs.map((tab, idx) => renderBlueprintSectionHtml(tab, idx === 0)).join('');
  bindBlueprintReturns(host);
  return host;
}

export function syncBlueprintLabels() {
  const isZh = APP.lang === 'zh';
  getUnits().forEach(unit => {
    const host = unitHosts.get(unit.id);
    if (!host) return;
    unit.tabs.forEach(tab => {
      if (!host.querySelector(`[data-bp-mod="${tab.id}"]`)) return;
      const stEl = host.querySelector(`[data-bp-status="${tab.id}"]`);
      const leadEl = host.querySelector(`[data-bp-lead="${tab.id}"]`);
      const outEl = host.querySelector(`[data-bp-outcomes="${tab.id}"]`);
      const viewsEl = host.querySelector(`[data-bp-views="${tab.id}"]`);
      const eqsEl = host.querySelector(`[data-bp-eqs="${tab.id}"]`);
      if (stEl) {
        stEl.textContent = unit.status === 'next' ? T('statusNext') : T('statusPlanned');
      }
      if (leadEl) leadEl.textContent = isZh ? tab.summaryZh : tab.summaryEn;
      if (outEl) {
        const list = isZh ? tab.outcomesZh : tab.outcomesEn;
        outEl.innerHTML = (list || []).map(item => `<li>${item}</li>`).join('');
      }
      if (viewsEl) {
        const list = isZh ? tab.viewsZh : tab.viewsEn;
        viewsEl.innerHTML = (list || []).map(v => `<span class="bp-tag">${v}</span>`).join('');
      }
      if (eqsEl) {
        eqsEl.innerHTML = (tab.equations || []).map(eq => `<div class="bp-eq-line">${eq}</div>`).join('');
      }
      if (APP.activeUnitId === unit.id && APP.activeMod === tab.id) {
        setDynPill(tab.id, T('bpTabHint'), false);
      }
    });
  });
}

const LIGHTNING_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 1.5L3.5 9h4.5l-1 5.5L12.5 7H8l1-5.5z"/></svg>';
const WAVE_SVG = '<svg viewBox="0 0 20 14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 7c2.2-6 4.4-6 6.6 0s4.4 6 6.6 0 3.3-4.5 4.8-3"/></svg>';
const ATOM_SVG = '<svg viewBox="0 0 20 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="7" r="1.4" fill="currentColor"/><ellipse cx="10" cy="7" rx="7" ry="4"/></svg>';
const MECH_SVG = '<svg viewBox="0 0 20 14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M2 11.5C6.5 2 12 2 18 11.5"/></svg>';

export function syncUnitJumpLabel() {
  const prevBtn = $('unitJumpPrev');
  const btn = $('unitJumpBtn');
  const nextBtn = $('unitJumpNext');
  const isZh = APP.lang === 'zh';
  if (prevBtn && APP.activeUnitId === 'waves') {
    const label = isZh ? '力学' : 'Mech';
    prevBtn.innerHTML = `<span class="jump-arrow is-back" aria-hidden="true">←</span>${MECH_SVG}<span>${label}</span>`;
    const tip = isZh ? '前往力学与固体材料 (Topic 1–6)' : 'Jump to Mechanics & Materials (Topic 1–6)';
    prevBtn.title = tip;
    prevBtn.setAttribute('aria-label', tip);
  }
  if (btn) {
    if (APP.activeUnitId === 'mechanics') {
      const label = isZh ? '波动' : 'Waves';
      btn.innerHTML = `${WAVE_SVG}<span>${label}</span><span class="jump-arrow" aria-hidden="true">→</span>`;
      const tip = isZh ? '前往波动与叠加 (Topic 7–8)' : 'Jump to Waves & Superposition (Topic 7–8)';
      btn.title = tip;
      btn.setAttribute('aria-label', tip);
    } else if (APP.activeUnitId === 'waves') {
      const label = isZh ? '电学' : 'Electricity';
      btn.innerHTML = `${LIGHTNING_SVG}<span>${label}</span><span class="jump-arrow" aria-hidden="true">→</span>`;
      const tip = isZh ? '前往电学与直流电路 (Topic 9–10)' : 'Jump to Electricity & D.C. Circuits (Topic 9–10)';
      btn.title = tip;
      btn.setAttribute('aria-label', tip);
    } else if (APP.activeUnitId === 'electricity') {
      const label = isZh ? '波动' : 'Waves';
      btn.innerHTML = `<span class="jump-arrow is-back" aria-hidden="true">←</span>${WAVE_SVG}<span>${label}</span>`;
      const tip = isZh ? '返回波动与叠加 (Topic 7–8)' : 'Back to Waves & Superposition (Topic 7–8)';
      btn.title = tip;
      btn.setAttribute('aria-label', tip);
    } else if (APP.activeUnitId === 'particles') {
      const label = isZh ? '电学' : 'Electricity';
      btn.innerHTML = `<span class="jump-arrow is-back" aria-hidden="true">←</span>${LIGHTNING_SVG}<span>${label}</span>`;
      const tip = isZh ? '返回电学与直流电路 (Topic 9–10)' : 'Back to Electricity & D.C. Circuits (Topic 9–10)';
      btn.title = tip;
      btn.setAttribute('aria-label', tip);
    }
  }
  if (nextBtn && APP.activeUnitId === 'electricity') {
    const label = isZh ? '粒子' : 'Particles';
    nextBtn.innerHTML = `${ATOM_SVG}<span>${label}</span><span class="jump-arrow" aria-hidden="true">→</span>`;
    const tip = isZh ? '前往粒子与核物理 (Topic 11)' : 'Jump to Particle Physics (Topic 11)';
    nextBtn.title = tip;
    nextBtn.setAttribute('aria-label', tip);
  }
}

function makeJumpPill(id, cls, targetId, insertBeforeEl, parent) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = id;
  btn.className = `unit-jump-pill ${cls}`;
  btn.onclick = () => {
    SFX.tick(960);
    switchUnit(targetId);
  };
  if (insertBeforeEl) parent.insertBefore(btn, insertBeforeEl);
  else parent.appendChild(btn);
  attachLiquidDrop(btn, { pull: 1.8, tilt: 2.2, hoverScale: 1.05, squashX: 1.09, squashY: 0.87, rim: true, k: 460, d: 8.0, kick: 1.0 });
}

function renderUnitJumpPill(unit) {
  const tabBar = $('tabBar');
  const wrap = tabBar?.parentElement;
  if (!wrap) return;
  wrap.querySelector('#unitJumpPrev')?.remove();
  wrap.querySelector('#unitJumpBtn')?.remove();
  wrap.querySelector('#unitJumpNext')?.remove();
  if (unit.id === 'mechanics') {
    makeJumpPill('unitJumpBtn', 'is-waves', 'waves', null, wrap);
  } else if (unit.id === 'waves') {
    makeJumpPill('unitJumpPrev', 'is-mech', 'mechanics', tabBar, wrap);
    makeJumpPill('unitJumpBtn', 'is-elec', 'electricity', null, wrap);
  } else if (unit.id === 'electricity') {
    makeJumpPill('unitJumpBtn', 'is-waves', 'waves', tabBar, wrap);
    makeJumpPill('unitJumpNext', 'is-part', 'particles', null, wrap);
  } else if (unit.id === 'particles') {
    makeJumpPill('unitJumpBtn', 'is-elec', 'electricity', tabBar, wrap);
  }
  syncUnitJumpLabel();
}

function rebuildTabBar(unit, activeModId) {
  const tabBar = $('tabBar');
  if (!tabBar) return;
  const isZh = APP.lang === 'zh';

  let pill = $('tabPill');
  if (!pill) {
    pill = document.createElement('div');
    pill.className = 'tab-pill';
    pill.id = 'tabPill';
    pill.setAttribute('aria-hidden', 'true');
  }
  tabBar.innerHTML = '';
  tabBar.appendChild(pill);

  unit.tabs.forEach(tab => {
    if (tab.sepBefore) {
      const sep = document.createElement('span');
      sep.className = 'tab-sep';
      sep.setAttribute('aria-hidden', 'true');
      tabBar.appendChild(sep);
    }
    const el = document.createElement('div');
    el.className = `tab${tab.id === activeModId ? ' active' : ''}`;
    el.dataset.m = tab.id;
    el.dataset.code = tab.code;
    el.innerHTML = `<span class="code">${tab.code}</span><span class="tab-label">${isZh ? tab.labelZh : tab.labelEn}</span>`;
    el.onclick = () => switchTab(tab.id);
    attachLiquidDrop(el, { pull: 1.5, tilt: 1.8, hoverScale: 1.055, squashX: 1.08, squashY: 0.87, rim: false, skipWhenActive: true, k: 460, d: 8.0, kick: 0.95 });
    tabBar.appendChild(el);
  });

  bindLiquidSlideBar(tabBar, '.tab', true);
  syncTabTarget(true);
  renderUnitJumpPill(unit);
}

export function syncUnitBrandHeader() {
  const unit = getUnit(APP.activeUnitId);
  if (!unit) return;
  const isZh = APP.lang === 'zh';
  const titleEl = $('brandTitle');
  const codeEl = $('brandCode');
  if (titleEl) titleEl.textContent = isZh ? unit.brandZh : unit.brandEn;
  if (codeEl) codeEl.textContent = isZh ? unit.codeLabelZh : unit.codeLabelEn;
}

export function switchUnit(unitId, targetModOrCode = null, opts = {}) {
  const unit = getUnit(unitId);
  if (!unit) return;
  const { silent = false } = opts;
  const viewport = $('stageViewport');
  if (!viewport) return;

  // Hide all currently mounted hosts
  unitHosts.forEach((host, id) => {
    host.classList.toggle('is-unit-hidden', id !== unitId);
  });

  // Mount target unit host if first visit
  if (!unitHosts.has(unitId)) {
    const host = unit.mount ? unit.mount() : renderBlueprintUnitHost(unit);
    viewport.appendChild(host);
    unitHosts.set(unitId, host);
    bindSurfaceSheen(host);
    if (unit.init) unit.init(host);
    APP.mountedUnits.add(unitId);
  } else {
    unitHosts.get(unitId).classList.remove('is-unit-hidden');
  }

  APP.activeUnitId = unitId;
  document.body.classList.toggle('is-blueprint-unit', unit.status !== 'live');

  // Resolve target tab id by exact id or code (e.g. '8.3' or 'm6')
  let resolvedMod = unit.tabs[0]?.id || '';
  if (targetModOrCode) {
    const found = unit.tabs.find(t => t.id === targetModOrCode || t.code === targetModOrCode);
    if (found) resolvedMod = found.id;
  }

  syncUnitBrandHeader();
  syncBlueprintLabels();
  syncChapterMeta();
  rebuildTabBar(unit, resolvedMod);
  hooks.applyLang?.(true);
  switchTab(resolvedMod, { force: true, snapPill: true, silent });
  document.body.classList.toggle('is-blueprint-unit', !!$(APP.activeMod)?.hasAttribute('data-bp-mod'));
  morphBrandWave(unit.tabs.find(t => t.id === resolvedMod)?.brandPath || unit.glyphPath || resolvedMod, true);
  hooks.syncMobileDockDOM?.();
  syncPhysicsAccent(true);
  requestAnimationFrame(() => {
    syncTabTarget(true);
    hooks.syncMobileSheetPosition?.(true);
  });
}

export function parseRouteFromHash() {
  const raw = (window.location.hash || '').replace(/^#/, '').trim();
  if (!raw) return null;
  const [unitPart, modPart] = raw.split('/');
  if (!unitPart) return null;
  const unit = getUnit(unitPart);
  if (!unit) return null;
  return { unitId: unit.id, modOrCode: modPart || null };
}

export function initNavSwitcher() {
  const trigger = $('brandTrigger');
  const pop = $('unitPopover');
  const coach = $('unitCoach');
  if (trigger && pop) {
    bindSurfaceSheen(pop);
    trigger.addEventListener('pointerenter', () => dismissUnitCoach(true), { passive: true });
    trigger.addEventListener('click', e => {
      e.stopPropagation();
      dismissUnitCoach(true);
      SFX.tick(popOpen ? 760 : 940);
      setUnitPopoverOpen(!popOpen);
    });
    if (coach) {
      coach.addEventListener('click', e => {
        e.stopPropagation();
        dismissUnitCoach(true);
        SFX.tick(940);
        setUnitPopoverOpen(true);
      });
    }
    document.addEventListener('click', e => {
      if (!popOpen) return;
      if (!pop.contains(e.target) && !trigger.contains(e.target)) {
        setUnitPopoverOpen(false);
      }
    });
    window.addEventListener('resize', () => {
      if (popOpen) positionPopover();
      if (coach && coach.classList.contains('is-show')) positionUnitCoach();
    }, { passive: true });
  }

  scheduleUnitCoach();

  window.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      setUnitPopoverOpen(!popOpen);
      return;
    }
    if (!popOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      setUnitPopoverOpen(false);
      $('brandTrigger')?.focus();
      return;
    }
    const items = Array.from(document.querySelectorAll('#unitPopover .unit-item'));
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const curIdx = items.indexOf(document.activeElement);
      const baseIdx = curIdx >= 0 ? curIdx : Math.max(0, items.findIndex(x => x.classList.contains('active')));
      const dir = e.key === 'ArrowDown' ? 1 : -1;
      const nextIdx = (baseIdx + dir + items.length) % items.length;
      items[nextIdx].focus();
    } else if (e.key === 'Enter' && items.includes(document.activeElement)) {
      e.preventDefault();
      document.activeElement.click();
    }
  });

  window.addEventListener('hashchange', () => {
    const route = parseRouteFromHash();
    if (!route) return;
    if (route.unitId !== APP.activeUnitId) {
      switchUnit(route.unitId, route.modOrCode, { silent: true });
    } else if (route.modOrCode) {
      const unit = getUnit(route.unitId);
      const found = unit?.tabs.find(t => t.id === route.modOrCode || t.code === route.modOrCode);
      if (found && found.id !== APP.activeMod) {
        switchTab(found.id, { silent: true });
      }
    }
  });
}

hooks.switchUnit = switchUnit;
