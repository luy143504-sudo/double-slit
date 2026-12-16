/* ==========================================================================
   Stage Shell: Canvas Fitting, Plan C 140ms Tab Transitions, Prewarm & Hash Sync
   ========================================================================== */

import { $, reducedMotion } from '../core/dom.js';
import { SFX } from '../core/audio.js';
import { APP, S, canvases, views, hooks, drawActive } from '../core/state.js';
import { getUnit } from '../core/registry.js';
import { CHAPTER_META, morphBrandWave, syncPhysicsAccent } from '../core/theme.js';
import { syncSegThumb } from './liquid-pills.js';
import { clearLinkedHud } from './sliders.js';
import { refreshDynDefault } from './dyn-pill.js';
import { cancelPresetChoreo } from './presets.js';

export function fitCanvas(c) {
  const d = devicePixelRatio || 1;
  const box = c.parentElement || c;
  const r = box.getBoundingClientRect();
  const w = Math.max(1, Math.round(box.clientWidth || r.width));
  const minH = window.innerWidth <= 640 ? 156 : 240;
  const h = Math.max(minH, Math.round(box.clientHeight || r.height || parseInt(c.dataset.h || c.getAttribute('height'), 10) || 430));
  c.dataset.h = String(h);
  c.width = Math.round(w * d);
  c.height = Math.round(h * d);
  const x = c.getContext('2d');
  x.setTransform(d, 0, 0, d, 0, 0);
  return { ctx: x, w, h };
}

export function ensureCanvas(mod) {
  const c = canvases[mod];
  if (!c) return null;
  const box = c.parentElement || c;
  const cw = Math.round(box.clientWidth);
  const ch = Math.round(box.clientHeight);
  if (cw <= 0 || ch <= 0) return null;
  if (!views[mod] || Math.abs(views[mod].w - cw) > 1 || Math.abs(views[mod].h - ch) > 1) {
    views[mod] = fitCanvas(c);
    hooks.onCanvasResized?.(mod);
  }
  return views[mod];
}

export function getTabBar() {
  return $('tabBar');
}

export function getTabList() {
  const bar = getTabBar();
  return bar ? Array.from(bar.querySelectorAll('.tab')) : [];
}

export function getModOrder() {
  return getTabList().map(t => t.dataset.m);
}

export function updateTabBarScrollHints(bar = getTabBar()) {
  if (!bar) return false;
  const maxScroll = bar.scrollWidth - bar.clientWidth;
  const isOverflowing = maxScroll > 2;
  bar.classList.toggle('is-overflowing', isOverflowing);
  if (!isOverflowing) {
    bar.classList.remove('has-fade-left', 'has-fade-right');
    if (bar.scrollLeft !== 0) bar.scrollLeft = 0;
    return false;
  }
  bar.classList.toggle('has-fade-left', bar.scrollLeft > 4);
  bar.classList.toggle('has-fade-right', bar.scrollLeft < maxScroll - 4);
  return true;
}

export function bindTabBarScrollListeners(bar = getTabBar()) {
  if (!bar || bar.dataset.scrollHintBound === '1') return;
  bar.dataset.scrollHintBound = '1';
  bar.addEventListener('scroll', () => updateTabBarScrollHints(bar), { passive: true });
  bar.addEventListener('wheel', e => {
    if (bar.scrollWidth <= bar.clientWidth + 2) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      bar.scrollLeft += e.deltaY;
      updateTabBarScrollHints(bar);
    }
  }, { passive: false });
}

export function centerActiveTabIfOverflow(instant = false) {
  const bar = getTabBar();
  if (!bar) return;
  bindTabBarScrollListeners(bar);
  const isOverflowing = updateTabBarScrollHints(bar);
  if (!isOverflowing) return;
  const activeTab = bar.querySelector('.tab.active');
  if (!activeTab) return;
  const maxScroll = Math.max(0, bar.scrollWidth - bar.clientWidth);
  const idealLeft = activeTab.offsetLeft - (bar.clientWidth - activeTab.offsetWidth) * 0.5;
  const targetLeft = Math.max(0, Math.min(maxScroll, Math.round(idealLeft)));
  const useInstant = instant || reducedMotion.matches;
  if (Math.abs(bar.scrollLeft - targetLeft) > 1) {
    if (typeof bar.scrollTo === 'function') {
      bar.scrollTo({ left: targetLeft, behavior: useInstant ? 'auto' : 'smooth' });
    } else {
      bar.scrollLeft = targetLeft;
    }
  }
  updateTabBarScrollHints(bar);
  if (!useInstant) {
    setTimeout(() => updateTabBarScrollHints(bar), 240);
  }
}

export function syncTabTarget(snap = false) {
  syncSegThumb(getTabBar(), snap);
  centerActiveTabIfOverflow(snap);
}

export function rollChapterNumeral(oldMod, newMod) {
  if (reducedMotion.matches) return;
  const oldMeta = CHAPTER_META[oldMod];
  const newMeta = CHAPTER_META[newMod];
  const chEl = $(newMod)?.querySelector('.stage-chapter');
  if (!oldMeta || !newMeta || !chEl) return;
  const modOrder = getModOrder();
  const oldIdx = modOrder.indexOf(oldMod);
  const newIdx = modOrder.indexOf(newMod);
  const cls = newIdx >= oldIdx ? 'ch-roll-up' : 'ch-roll-down';
  const majEl = chEl.querySelector('.ch-maj');
  const minEl = chEl.querySelector('.ch-min');
  if (majEl) {
    majEl.classList.remove('ch-roll-up', 'ch-roll-down');
    if (oldMeta.maj !== newMeta.maj) {
      void majEl.offsetWidth;
      majEl.classList.add(cls);
    }
  }
  if (minEl) {
    minEl.classList.remove('ch-roll-up', 'ch-roll-down', 'ch-roll-delay');
    if (oldMeta.min !== newMeta.min) {
      void minEl.offsetWidth;
      minEl.classList.add(cls);
      if (oldMeta.maj !== newMeta.maj) minEl.classList.add('ch-roll-delay');
    }
  }
}

export function updateUrlHash(unitId, modId) {
  const unit = getUnit(unitId);
  const tab = unit?.tabs.find(t => t.id === modId);
  const slug = tab ? tab.code : modId;
  const nextHash = `#${unitId}/${slug}`;
  if (window.location.hash !== nextHash) {
    try {
      history.replaceState(null, '', nextHash);
    } catch {}
  }
}

export function switchTab(newMod, opts = {}) {
  const { force = false, snapPill = false, silent = false } = opts;
  if (!force && newMod === APP.activeMod) return;
  const oldMod = APP.activeMod;
  const oldEl = $(oldMod);
  const newEl = $(newMod);
  if (!newEl) return;

  S.hlVar = null;
  S.hoverOrder7 = null;
  clearLinkedHud();

  const tabBar = getTabBar();
  const tabList = getTabList();
  tabList.forEach(x => x.classList.toggle('active', x.dataset.m === newMod));
  syncTabTarget(snapPill);

  const unit = getUnit(APP.activeUnitId);
  const unitTab = unit?.tabs.find(t => t.id === newMod);
  morphBrandWave(unitTab?.brandPath || newMod, snapPill);
  if (!silent) SFX.tick(820);

  APP.transitionToken++;
  const myToken = APP.transitionToken;
  if (APP.enterTimer) {
    clearTimeout(APP.enterTimer);
    APP.enterTimer = null;
  }

  cancelPresetChoreo();
  APP.activeMod = newMod;
  document.body.classList.toggle('is-blueprint-unit', newEl.hasAttribute('data-bp-mod'));
  syncPhysicsAccent(true);
  refreshDynDefault(APP.activeMod);
  updateUrlHash(APP.activeUnitId, APP.activeMod);

  const host = newEl.closest('.unit-host');
  if (host) {
    host.querySelectorAll('.module.active').forEach(m => {
      if (m !== newEl) m.classList.remove('active', 'is-entering');
    });
  }
  if (oldEl && oldEl !== newEl) oldEl.classList.remove('active', 'is-entering');
  newEl.classList.remove('is-entering');
  newEl.classList.add('active');
  rollChapterNumeral(oldMod, newMod);

  if (canvases[APP.activeMod]) {
    ensureCanvas(APP.activeMod);
    drawActive(0);
  }
  newEl.querySelectorAll('.seg, .view-seg').forEach(b => syncSegThumb(b, true));
  hooks.syncMobileHeader?.();
  if (window.innerWidth <= 640) hooks.syncMobileSheetPosition?.(true);

  if (!reducedMotion.matches) {
    newEl.querySelectorAll('.view-bar:not(.hidden) .view-seg').forEach(vs => {
      vs.classList.remove('is-cue');
      void vs.offsetWidth;
      vs.classList.add('is-cue');
      vs.addEventListener('animationend', () => vs.classList.remove('is-cue'), { once: true });
    });
    APP.switchFreezeUntil = performance.now() + 145;
    newEl.classList.add('is-entering');
    APP.enterTimer = setTimeout(() => {
      if (myToken !== APP.transitionToken) return;
      newEl.classList.remove('is-entering');
    }, 235);
  }
}

export function initKeyboardNav() {
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if ($('unitPopover')?.classList.contains('is-open')) return;
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const modOrder = getModOrder();
    if (!modOrder.length) return;
    const idx = Math.max(0, modOrder.indexOf(APP.activeMod));
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      switchTab(modOrder[(idx + 1) % modOrder.length]);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      switchTab(modOrder[(idx - 1 + modOrder.length) % modOrder.length]);
    } else if (e.key === ' ' || e.code === 'Space') {
      const modEl = $(APP.activeMod);
      const playBtn = modEl?.querySelector('.float-actions button.act.primary');
      if (playBtn) {
        e.preventDefault();
        playBtn.click();
      }
    } else if (e.key === 'r' || e.key === 'R') {
      const modEl = $(APP.activeMod);
      const resetBtn = modEl?.querySelector('.float-actions button.act[id$="r"]');
      if (resetBtn) {
        e.preventDefault();
        resetBtn.click();
      }
    } else if (e.key >= '1' && e.key <= '9') {
      const targetIdx = parseInt(e.key, 10) - 1;
      if (targetIdx < modOrder.length) switchTab(modOrder[targetIdx]);
    }
  });
}

export function prewarmModules(modIds = []) {
  const queue = modIds.slice();
  const step = () => {
    if (!queue.length) return;
    const mod = queue.shift();
    if (mod !== APP.activeMod && !views[mod]) {
      const cv = canvases[mod];
      const ref = views[APP.activeMod];
      if (cv && ref) {
        const d = devicePixelRatio || 1;
        const h = mod === 'm3' ? (window.innerWidth <= 640 ? 196 : Math.max(260, ref.h - 104)) : ref.h;
        cv.dataset.h = String(h);
        cv.width = Math.round(ref.w * d);
        cv.height = Math.round(h * d);
        const ctx = cv.getContext('2d');
        ctx.setTransform(d, 0, 0, d, 0, 0);
        views[mod] = { ctx, w: ref.w, h };
      }
    }
    if (queue.length) {
      if (window.requestIdleCallback) requestIdleCallback(step, { timeout: 300 });
      else setTimeout(step, 60);
    }
  };
  if (window.requestIdleCallback) requestIdleCallback(step, { timeout: 500 });
  else setTimeout(step, 280);
}

hooks.switchTab = switchTab;
hooks.syncTabTarget = syncTabTarget;
