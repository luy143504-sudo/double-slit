/* ==========================================================================
   Canvas Dark Obsidian Palette Cache
   ========================================================================== */

import { CANVAS_THEME_CACHE, getStageAccentRGB } from '../core/theme.js';

export function isLightCanvas() {
  return false;
}

export function pal(mod) {
  if (CANVAS_THEME_CACHE[mod]) return CANVAS_THEME_CACHE[mod];
  const rgb = getStageAccentRGB(mod);
  const acc = rgb.join(',');
  const themeObj = {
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
  CANVAS_THEME_CACHE[mod] = themeObj;
  return themeObj;
}
