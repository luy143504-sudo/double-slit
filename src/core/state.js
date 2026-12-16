/* ==========================================================================
   Global Application State, Critically-Damped Spring Engine & Shared Registries
   ========================================================================== */

const VALID_SKINS = new Set(['light', 'dark', 'braun', 'phosphor', 'blueprint']);
let initLang = 'en';
let initTheme = 'light';
let initSkin = 'light';
try {
  initLang = localStorage.getItem('cie9702_lang') === 'zh' ? 'zh' : 'en';
  const savedTheme = localStorage.getItem('cie9702_theme');
  const savedSkin = localStorage.getItem('cie9702_skin');
  if (savedSkin && VALID_SKINS.has(savedSkin)) {
    initSkin = savedSkin;
    initTheme = (savedSkin === 'light' || savedSkin === 'braun') ? 'light' : 'dark';
  } else {
    initTheme = savedTheme === 'dark' ? 'dark' : 'light';
    initSkin = initTheme;
  }
} catch {}

export const APP = {
  lang: initLang,
  theme: initTheme,
  skin: initSkin,
  activeUnitId: 'waves',
  activeMod: 'm1',
  transitionToken: 0,
  enterTimer: null,
  switchFreezeUntil: 0,
  presetChoreo: null,
  presetBatching: false,
  activeScrub: null,
  mobileSheetState: 'open',
  mountedUnits: new Set()
};

export const S = {
  hlVar: null,
  hoverOrder7: null,
  ghost: {}
};

export const SP = {};

export function initSpring(key, val) {
  SP[key] = { x: val, v: 0 };
}

export function stepSpring(key, target, dt, omega = 15) {
  const s = SP[key];
  if (!s || dt <= 0) return s ? s.x : target;
  const x0 = s.x - target;
  const b = s.v + omega * x0;
  const e = Math.exp(-omega * dt);
  s.x = target + e * (x0 + b * dt);
  s.v = e * (s.v - omega * b * dt);
  if (Math.abs(target - s.x) < 1e-3 && Math.abs(s.v) < 1e-3) {
    s.x = target;
    s.v = 0;
  }
  return s.x;
}

export const V = key => (SP[key] ? SP[key].x : 0);

// Shared tab pill springs
initSpring('hl', 0);
initSpring('tabX', 0);
initSpring('tabW', 100);
initSpring('tabSy', 1);

// Playback clocks & Canvas drawer registries
export const M = {};
export const canvases = {};
export const views = {};
export const drawers = {};

export function drawActive(dt) {
  const fn = drawers[APP.activeMod];
  if (fn) fn(dt);
}

// Late-bound UI/unit hooks to prevent circular module imports
export const hooks = {
  syncPhysicsAccent: null,
  applyLang: null,
  upd: null,
  renderLiveEquations: null,
  refreshDynDefault: null,
  switchTab: null,
  switchUnit: null,
  syncTabTarget: null,
  syncMobileSheetPosition: null,
  syncMobileDockDOM: null,
  scheduleMobileSheetNudge: null,
  syncMobileSheetLabels: null,
  clearLinkedHud: null,
  cancelPresetChoreo: null,
  clearPresetActive: null,
  paintSlider: null,
  invalidateAllCanvases: null,
  onOrderHover7: null
};
