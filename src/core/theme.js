/* ==========================================================================
   Spectral & Physics-Driven Ambient Color Engine + Theme/Icon Controls
   ========================================================================== */

import { $, ICO, reducedMotion } from './dom.js';
import { APP, hooks } from './state.js';
import { I18N, T } from './i18n.js';
import { getUnit } from './registry.js';

export function nmRGB(n) {
  let r = 0, g = 0, b = 0;
  if (n < 440) { r = -(n - 440) / 60; b = 1; }
  else if (n < 490) { g = (n - 440) / 50; b = 1; }
  else if (n < 510) { g = 1; b = -(n - 510) / 20; }
  else if (n < 580) { r = (n - 510) / 70; g = 1; }
  else if (n < 645) { r = 1; g = -(n - 645) / 65; }
  else { r = 1; }
  let f = 1;
  if (n > 700) f = 0.3 + 0.7 * Math.max(0, (750 - n) / 50);
  else if (n < 420) f = 0.3 + 0.7 * Math.max(0, (n - 380) / 40);
  const c = v => Math.round(255 * Math.pow(Math.max(0, Math.min(1, v * f)), 0.8));
  return [c(r), c(g), c(b)];
}

export function nmColor(n) {
  const [r, g, b] = nmRGB(n);
  return `rgb(${r},${g},${b})`;
}

export function nmKey(n) {
  return n < 450 ? 'Violet'
    : n < 485 ? 'Blue'
      : n < 500 ? 'Cyan'
        : n < 565 ? 'Green'
          : n < 590 ? 'Yellow'
            : n < 625 ? 'Orange'
              : 'Red';
}

export function nmName(n) {
  return I18N[APP.lang].colors[nmKey(n)];
}

export const STUDIO_SKINS = [
  {
    id: 'light',
    theme: 'light',
    en: 'Ceramic',
    zh: '温润陶纸',
    subEn: 'Warm Ceramic Paper',
    subZh: '温润陶纸 · 默认浅色',
    swatch: 'linear-gradient(135deg, #fbfaf7 52%, #ddd8ce 52%)',
    accentRGB: null
  },
  {
    id: 'dark',
    theme: 'dark',
    en: 'Obsidian',
    zh: '深邃黑曜',
    subEn: 'Obsidian Darkroom',
    subZh: '深邃黑曜 · 默认暗色',
    swatch: 'linear-gradient(135deg, #1b1f2a 52%, #07080b 52%)',
    accentRGB: null
  },
  {
    id: 'braun',
    theme: 'light',
    en: 'Braun / TE',
    zh: '工业钛灰',
    subEn: 'Titanium & Signal Orange',
    subZh: '阳极钛灰 · 工业橙标',
    swatch: 'linear-gradient(135deg, #e5e7eb 52%, #ea4b17 52%)',
    accentRGB: [234, 75, 23],
    stageAccentRGB: [249, 115, 22]
  },
  {
    id: 'phosphor',
    theme: 'dark',
    en: 'Phosphor',
    zh: '示波荧绿',
    subEn: 'P31 CRT Oscilloscope',
    subZh: '经典示波器 · 荧光绿屏',
    swatch: 'linear-gradient(135deg, #071911 52%, #2ef295 52%)',
    accentRGB: [46, 242, 149],
    stageAccentRGB: [52, 245, 154]
  },
  {
    id: 'blueprint',
    theme: 'dark',
    en: 'Blueprint',
    zh: '工程蓝图',
    subEn: 'Cyanotype Drafting',
    subZh: '克莱因蓝 · 建筑制图',
    swatch: 'linear-gradient(135deg, #0a2344 52%, #7dd3fc 52%)',
    accentRGB: [56, 189, 248],
    stageAccentRGB: [125, 211, 252]
  }
];

export function getSkinMeta(skinId = APP.skin) {
  return STUDIO_SKINS.find(s => s.id === skinId) || STUDIO_SKINS[0];
}

export const MODULE_ACCENTS = {};
export const CHAPTER_META = {};
export const BRAND_PATHS = {};
export const CANVAS_THEME_CACHE = {};

export function registerUnitVisuals({ accents = {}, chapters = {}, brandPaths = {} }) {
  Object.assign(MODULE_ACCENTS, accents);
  Object.assign(CHAPTER_META, chapters);
  Object.assign(BRAND_PATHS, brandPaths);
}

export function syncChapterMeta() {
  document.querySelectorAll('.stage-chapter[data-ch]').forEach(el => {
    const m = CHAPTER_META[el.dataset.ch];
    if (!m) return;
    const tEl = el.querySelector('.ch-title');
    const sEl = el.querySelector('.ch-sub');
    if (tEl) tEl.textContent = APP.lang === 'zh' ? m.zh : m.en;
    if (sEl) sEl.textContent = APP.lang === 'zh' ? m.zhSub : m.enSub;
  });
}

export function getStageAccentRGB(mod) {
  const skinMeta = getSkinMeta();
  if (skinMeta.stageAccentRGB) return skinMeta.stageAccentRGB;
  const unit = getUnit(APP.activeUnitId);
  if (unit && unit.getStageAccentRGB) {
    return unit.getStageAccentRGB(mod);
  }
  const acc = MODULE_ACCENTS[mod];
  if (acc) return acc.dark;
  return unit?.accentRGB || [47, 91, 255];
}

let brandMorphTimer = null;
export function morphBrandWave(modOrPath, instant = false) {
  const path = $('brandWavePath');
  const glyph = $('brandGlyph');
  const d = BRAND_PATHS[modOrPath] || modOrPath;
  if (!path || !glyph || !d || !String(d).startsWith('M')) return;
  clearTimeout(brandMorphTimer);
  if (instant || reducedMotion.matches) {
    glyph.classList.remove('morphing');
    path.setAttribute('d', d);
    return;
  }
  if (path.getAttribute('d') === d) {
    glyph.classList.remove('morphing');
    return;
  }
  glyph.classList.add('morphing');
  brandMorphTimer = setTimeout(() => {
    path.setAttribute('d', d);
    glyph.classList.remove('morphing');
  }, 70);
}

let ambActiveLayer = 'a';
let lastAmbRgb = '';
let lastAccentKey = '';
let accentRaf = 0;

export function crossfadeAmbient(rgbStr) {
  if (lastAmbRgb === rgbStr) return;
  lastAmbRgb = rgbStr;
  const a = $('ambA');
  const b = $('ambB');
  if (!a || !b) return;
  if (reducedMotion.matches) {
    a.style.setProperty('--wash-rgb', rgbStr);
    a.classList.add('is-on');
    b.classList.remove('is-on');
    return;
  }
  const next = ambActiveLayer === 'a' ? b : a;
  const prev = ambActiveLayer === 'a' ? a : b;
  next.style.setProperty('--wash-rgb', rgbStr);
  next.classList.add('is-on');
  prev.classList.remove('is-on');
  ambActiveLayer = ambActiveLayer === 'a' ? 'b' : 'a';
}

export function syncPhysicsAccent(immediate = true) {
  if (!immediate) {
    if (accentRaf) return;
    accentRaf = requestAnimationFrame(() => {
      accentRaf = 0;
      syncPhysicsAccent(true);
    });
    return;
  }
  const isDark = APP.theme === 'dark';
  const skinMeta = getSkinMeta();
  const unit = getUnit(APP.activeUnitId);
  let rgb = skinMeta.accentRGB
    ? skinMeta.accentRGB
    : (unit && unit.getAccentRGB
      ? unit.getAccentRGB(APP.activeMod, isDark)
      : null);
  if (!rgb) {
    const acc = MODULE_ACCENTS[APP.activeMod];
    rgb = acc ? (isDark ? acc.dark : acc.light) : (unit?.accentRGB || [47, 91, 255]);
  }

  const stageRgb = getStageAccentRGB(APP.activeMod);
  const key = `${APP.skin}|${APP.theme}|${rgb.join(',')}|${stageRgb.join(',')}`;
  if (lastAccentKey === key) return;
  lastAccentKey = key;

  // Ensure crisp readable accent text on all 5 skins
  const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  const textRgb = !isDark && lum > 0.50
    ? rgb.map(v => Math.round(v * (lum > 0.68 ? 0.46 : 0.56)))
    : isDark && lum < 0.48
      ? rgb.map(v => Math.round(v + (255 - v) * 0.36))
      : rgb;

  // Brand glyph mark sits on var(--ink): dark square in light skins, bright square in dark skins
  const markRgb = APP.skin === 'phosphor'
    ? [6, 95, 70]
    : APP.skin === 'blueprint'
      ? [3, 105, 161]
      : !isDark && lum < 0.42
        ? rgb.map(v => Math.round(v + (255 - v) * 0.32))
        : isDark && lum > 0.56
          ? rgb.map(v => Math.round(v * 0.58))
          : rgb;

  const rgbStr = rgb.join(',');
  const root = document.documentElement.style;
  root.setProperty('--phys-rgb', rgbStr);
  root.setProperty('--phys-text', `rgb(${textRgb.join(',')})`);
  root.setProperty('--phys-mark', `rgb(${markRgb.join(',')})`);
  root.setProperty('--stage-acc-rgb', stageRgb.join(','));
  crossfadeAmbient(rgbStr);
  for (const k in CANVAS_THEME_CACHE) delete CANVAS_THEME_CACHE[k];
}

export function setIconHTML(btn, svg) {
  if (!btn) return;
  let slot = btn.querySelector('.ico-slot');
  if (!slot) {
    slot = document.createElement('span');
    slot.className = 'ico-slot';
    btn.appendChild(slot);
  }
  slot.innerHTML = svg;
}

export function setBtnPlay(id, run) {
  const b = $(id);
  if (!b) return;
  setIconHTML(b, run ? ICO.pause : ICO.play);
  b.title = run ? T('pause') : T('play');
  b.setAttribute('aria-label', b.title);
}

export function setBtnReset(id) {
  const b = $(id);
  if (!b) return;
  setIconHTML(b, ICO.reset);
  b.title = T('reset');
}

export function applySkin(skinId, opts = {}) {
  const { persist = true } = opts;
  const meta = getSkinMeta(skinId);
  APP.skin = meta.id;
  APP.theme = meta.theme;
  if (persist) {
    try {
      localStorage.setItem('cie9702_skin', APP.skin);
      localStorage.setItem('cie9702_theme', APP.theme);
    } catch {}
  }
  applyTheme();
}

export function applyTheme() {
  document.documentElement.setAttribute('data-theme', APP.theme);
  document.documentElement.setAttribute('data-skin', APP.skin || APP.theme);
  const ico = APP.theme === 'light' ? ICO.moon : ICO.sun;
  const title = APP.theme === 'light'
    ? (APP.lang === 'zh' ? '切换深色模式' : 'Switch to Dark Studio')
    : (APP.lang === 'zh' ? '切换浅色模式' : 'Switch to Light Ceramic');
  const btn = $('themeBtn');
  if (btn) {
    setIconHTML(btn, ico);
    btn.title = title;
  }
  const mobBtn = $('mobThemeBtn');
  if (mobBtn) {
    setIconHTML(mobBtn, ico);
    mobBtn.title = title;
    mobBtn.setAttribute('aria-label', title);
  }
  for (const k in CANVAS_THEME_CACHE) delete CANVAS_THEME_CACHE[k];
  syncPhysicsAccent();
  hooks.drawActive?.(0);
}

export function applySoundUI(sfx) {
  const btn = $('soundBtn');
  if (!btn) return;
  setIconHTML(btn, sfx.on ? ICO.soundOn : ICO.soundOff);
  btn.classList.toggle('on', sfx.on);
  btn.title = sfx.on
    ? (APP.lang === 'zh' ? '关闭交互音效' : 'Mute tactile sound')
    : (APP.lang === 'zh' ? '开启交互音效' : 'Enable tactile sound');
}
