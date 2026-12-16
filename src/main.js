/* ==========================================================================
   CIE AS Physics (9702) Interactive Studio — ES Module Bootstrap
   ========================================================================== */

import { $, isTouchOrNarrow } from './core/dom.js';
import { SFX } from './core/audio.js';
import { APP, M, S, canvases, views, hooks, drawActive, stepSpring } from './core/state.js';
import { I18N, T } from './core/i18n.js';
import { getUnit } from './core/registry.js';
import { applySkin, applySoundUI, applyTheme, syncChapterMeta, syncPhysicsAccent } from './core/theme.js';

import { attachLiquidDrop, initLiquidGlassOptics, stepLiquidDrops } from './ui/liquid-optics.js';
import { bindLiquidSlideBar, stepSegSprings, syncAllSegThumbs } from './ui/liquid-pills.js';
import { buildPresets, stepPresetChoreo } from './ui/presets.js';
import { renderLiveEquations, syncEqHints } from './ui/equations.js';
import { refreshDynDefault } from './ui/dyn-pill.js';
import { ensureCanvas, initKeyboardNav, syncTabTarget } from './ui/stage-shell.js';
import { initNavSwitcher, parseRouteFromHash, renderUnitPopover, switchUnit, syncBlueprintLabels, syncUnitBrandHeader, syncUnitCoachText, syncUnitJumpLabel } from './ui/nav-switcher.js';

// Register syllabus units (order here defines the Brand Pill Popover order)
import './labs/waves/index.js';
import './labs/electricity/index.js';
import './labs/mechanics/index.js';
import './labs/particles/index.js';

function syncHeaderTabLabels() {
  const unit = getUnit(APP.activeUnitId);
  if (!unit) return;
  const isZh = APP.lang === 'zh';
  document.querySelectorAll('#tabBar .tab').forEach(tabEl => {
    const def = unit.tabs.find(t => t.id === tabEl.dataset.m);
    const lbl = tabEl.querySelector('.tab-label');
    if (def && lbl) lbl.textContent = isZh ? def.labelZh : def.labelEn;
  });
}

function upd(targetMod = null) {
  const unit = getUnit(APP.activeUnitId);
  unit?.upd?.(targetMod);
}
hooks.upd = upd;
hooks.drawActive = drawActive;

function applyLang(fromUnitSwitch = false) {
  const lang = APP.lang;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = T('docTitle');
  $('langEn')?.classList.toggle('active', lang === 'en');
  $('langZh')?.classList.toggle('active', lang === 'zh');

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (key === 'eqHint') {
      el.innerHTML = isTouchOrNarrow() ? T('eqHintTouch') : T('eqHint');
      return;
    }
    if (I18N[lang][key] !== undefined) el.innerHTML = I18N[lang][key];
  });

  const unit = getUnit(APP.activeUnitId);
  syncUnitBrandHeader();
  syncHeaderTabLabels();
  syncUnitJumpLabel();
  unit?.syncLang?.();

  applyTheme();
  applySoundUI(SFX);
  syncChapterMeta();
  syncBlueprintLabels();
  syncUnitCoachText();
  hooks.syncMobileSheetLabels?.();
  buildPresets();
  renderLiveEquations();
  upd();
  refreshDynDefault(APP.activeMod);
  if (canvases[APP.activeMod]) drawActive(0);

  if ($('unitPopover')?.classList.contains('is-open')) {
    renderUnitPopover();
  }

  if (!fromUnitSwitch) {
    hooks.syncMobileViewLabels?.();
    syncTabTarget(false);
    requestAnimationFrame(() => {
      syncAllSegThumbs(false);
      hooks.syncMobileSheetPosition?.(true);
    });
  }
}
hooks.applyLang = applyLang;

// Header interactions
$('themeBtn')?.addEventListener('click', () => {
  const btn = $('themeBtn');
  btn.classList.add('spin');
  setTimeout(() => btn.classList.remove('spin'), 380);
  const nextSkin = APP.theme === 'light' ? 'dark' : 'light';
  SFX.tick(nextSkin === 'dark' ? 680 : 1080);
  applySkin(nextSkin);
  if ($('unitPopover')?.classList.contains('is-open')) renderUnitPopover();
  hooks.syncMobileHeader?.();
});

$('soundBtn')?.addEventListener('click', () => {
  SFX.on = !SFX.on;
  applySoundUI(SFX);
  if (SFX.on) SFX.detent();
});

document.querySelectorAll('.lang-btn').forEach(btn => {
  btn.onclick = () => {
    if (APP.lang === btn.dataset.lang) return;
    APP.lang = btn.dataset.lang;
    try { localStorage.setItem('cie9702_lang', APP.lang); } catch {}
    SFX.tick(960);
    applyLang();
  };
});

// Initialize Liquid Glass optics + Header controls + Multi-unit Nav Switcher
initLiquidGlassOptics();
document.querySelectorAll('.glass-icon').forEach(el => {
  attachLiquidDrop(el, { pull: 3.6, tilt: 4.8, hoverScale: 1.09, squashX: 1.18, squashY: 0.79, rim: true, k: 460, d: 7.6, kick: 1.3 });
});
document.querySelectorAll('.lang-btn').forEach(el => {
  attachLiquidDrop(el, { pull: 1.5, tilt: 1.8, hoverScale: 1.055, squashX: 1.08, squashY: 0.87, rim: false, skipWhenActive: true, k: 460, d: 8.0, kick: 0.95 });
});
bindLiquidSlideBar($('langSwitch'), 'button', false);

initNavSwitcher();
initKeyboardNav();

const initialRoute = parseRouteFromHash() || { unitId: 'waves', modOrCode: 'm1' };
switchUnit(initialRoute.unitId, initialRoute.modOrCode, { silent: true });

// Resize handler
let resizeRaf = 0;
window.onresize = () => {
  if (resizeRaf) return;
  resizeRaf = requestAnimationFrame(() => {
    resizeRaf = 0;
    hooks.syncMobileDockDOM?.();
    Object.keys(views).forEach(k => { delete views[k]; });
    hooks.onCanvasResized?.('m6');
    if (canvases[APP.activeMod]) {
      ensureCanvas(APP.activeMod);
      drawActive(0);
    }
    syncTabTarget(true);
    syncAllSegThumbs(true);
    hooks.syncMobileSheetPosition?.(true);
    syncEqHints();
    hooks.scheduleMobileSheetNudge?.();
  });
};

// 60FPS main physics + spring render loop
let prevTs = null;
function loop(ts) {
  if (prevTs === null) prevTs = ts;
  const dt = Math.min((ts - prevTs) / 1000, 0.05);
  prevTs = ts;

  const activeUnit = getUnit(APP.activeUnitId);
  activeUnit?.stepSprings?.(dt);
  stepSpring('hl', S.hlVar ? 1 : 0, dt, 16);
  stepSegSprings(dt);
  stepLiquidDrops(dt);
  stepPresetChoreo(ts);

  if (ts >= APP.switchFreezeUntil && canvases[APP.activeMod] && M[APP.activeMod]) {
    if (M[APP.activeMod].run) M[APP.activeMod].t += dt;
    drawActive(dt);
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(() => {
  syncTabTarget(true);
  syncAllSegThumbs(true);
  requestAnimationFrame(loop);
  hooks.scheduleMobileSheetNudge?.();
});
