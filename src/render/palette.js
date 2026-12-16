/* ==========================================================================
   Canvas Skin-Aware Palette Cache (5 Master Studio Skins)
   ========================================================================== */

import { APP } from '../core/state.js';
import { CANVAS_THEME_CACHE, getStageAccentRGB } from '../core/theme.js';

export function isLightCanvas() {
  return false;
}

const SKIN_CANVAS_OVERRIDES = {
  braun: {
    grid: 'rgba(232,235,240,.048)',
    axis: 'rgba(232,235,240,.20)',
    ruler: 'rgba(232,235,240,.22)',
    tickTxt: 'rgba(236,238,242,.52)',
    label: 'rgba(236,238,242,.66)',
    ink: '#f3f4f6',
    sec: '#fb923c',
    amber: '#fb923c',
    wall: '#2c2f36',
    wallLight: '#6b7280',
    pillBg: 'rgba(18,20,24,.92)',
    pillBorder: 'rgba(255,255,255,.15)'
  },
  phosphor: {
    grid: 'rgba(46,242,149,.072)',
    axis: 'rgba(46,242,149,.26)',
    ruler: 'rgba(46,242,149,.25)',
    tickTxt: 'rgba(134,239,172,.58)',
    label: 'rgba(167,243,208,.74)',
    ink: '#dcfce7',
    sec: '#86efac',
    green: '#2ef295',
    amber: '#a7f3d0',
    rose: '#fb7185',
    wall: '#123124',
    wallLight: '#34d399',
    dotCenter: '#ecfdf5',
    pillBg: 'rgba(5,18,12,.92)',
    pillBorder: 'rgba(46,242,149,.24)'
  },
  blueprint: {
    grid: 'rgba(186,230,253,.092)',
    axis: 'rgba(186,230,253,.30)',
    ruler: 'rgba(186,230,253,.28)',
    tickTxt: 'rgba(186,230,253,.62)',
    label: 'rgba(224,242,254,.78)',
    ink: '#f0f7ff',
    sec: '#fde047',
    green: '#5eead4',
    amber: '#fde047',
    rose: '#fda4af',
    wall: '#163d6e',
    wallLight: '#7dd3fc',
    dotCenter: '#ffffff',
    pillBg: 'rgba(7,26,51,.92)',
    pillBorder: 'rgba(186,230,253,.24)'
  }
};

export function pal(mod) {
  const skin = APP.skin || APP.theme || 'light';
  const cacheKey = `${skin}:${mod}`;
  if (CANVAS_THEME_CACHE[cacheKey]) return CANVAS_THEME_CACHE[cacheKey];
  const rgb = getStageAccentRGB(mod);
  const acc = rgb.join(',');
  const base = {
    light: false,
    accRgb: acc,
    grid: 'rgba(255,255,255,.036)',
    axis: 'rgba(255,255,255,.16)',
    ruler: 'rgba(255,255,255,.18)',
    tickTxt: 'rgba(242,241,238,.45)',
    label: 'rgba(242,241,238,.58)',
    ink: '#f2f1ee',
    sec: '#f2e6d0',
    wave: `rgb(${acc})`,
    waveGlow: `rgba(${acc},.65)`,
    waveFillTop: `rgba(${acc},.20)`,
    waveFillBot: `rgba(${acc},.06)`,
    green: '#34d399',
    amber: '#f2e6d0',
    rose: '#ff6b6b',
    indigo: `rgb(${acc})`,
    wall: '#2a2d36',
    wallLight: '#606675',
    dotCenter: '#ffffff',
    pillBg: 'rgba(20,22,28,.90)',
    pillBorder: 'rgba(255,255,255,.12)'
  };
  const over = SKIN_CANVAS_OVERRIDES[skin];
  const themeObj = over ? { ...base, ...over } : base;
  CANVAS_THEME_CACHE[cacheKey] = themeObj;
  return themeObj;
}
