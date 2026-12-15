/* ==========================================================================
   Unit Registration: CIE AS Physics (9702) Topic 7 & 8 — Waves & Superposition
   ========================================================================== */

import { $ } from '../../core/dom.js';
import { registerUnit } from '../../core/registry.js';
import { M, S, canvases, drawers, initSpring } from '../../core/state.js';
import { registerI18n } from '../../core/i18n.js';
import { nmRGB, registerUnitVisuals } from '../../core/theme.js';
import { attachLiquidDrop } from '../../ui/liquid-optics.js';
import { bindLiquidSlideBar } from '../../ui/liquid-pills.js';
import { registerSliderHudLinks } from '../../ui/sliders.js';
import { registerPresets } from '../../ui/presets.js';
import { registerEqVarMeta } from '../../ui/equations.js';
import { initMobileSheets } from '../../ui/mobile-sheet.js';
import { prewarmModules } from '../../ui/stage-shell.js';
import {
  BRAND_PATHS,
  CHAPTER_META,
  EM_BANDS,
  MODULE_ACCENTS,
  WAVES_EQ_VAR_META,
  WAVES_I18N_EN,
  WAVES_I18N_ZH,
  WAVES_PRESETS,
  WAVES_SLIDER_HUD_LINKS,
  WAVES_SPRING_SEEDS,
  WAVES_STATE_DEFAULTS
} from './config.js';
import { WAVES_HTML } from './template.js';
import { d1 } from './progressive.js';
import { d2 } from './doppler.js';
import { d3 } from './polarisation.js';
import { d4 } from './stationary.js';
import { d5 } from './diffraction.js';
import { d6 } from './double-slit.js';
import { d7 } from './grating.js';
import {
  bindWavesControls,
  refreshWavesDynDefault,
  renderWavesEquations,
  stepWavesSprings,
  syncWavesLang,
  upd
} from './controls.js';

registerI18n(WAVES_I18N_EN, WAVES_I18N_ZH);
registerUnitVisuals({
  accents: MODULE_ACCENTS,
  chapters: CHAPTER_META,
  brandPaths: BRAND_PATHS
});
registerSliderHudLinks(WAVES_SLIDER_HUD_LINKS);
registerPresets(WAVES_PRESETS);
registerEqVarMeta(WAVES_EQ_VAR_META);

Object.assign(S, WAVES_STATE_DEFAULTS);
WAVES_SPRING_SEEDS.forEach(([k, v]) => initSpring(k, v));
['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'].forEach(k => {
  M[k] = { run: true, t: 0 };
});
Object.assign(drawers, { m1: d1, m2: d2, m3: d3, m4: d4, m5: d5, m6: d6, m7: d7 });

export const wavesUnit = registerUnit({
  id: 'waves',
  status: 'live',
  nameEn: 'Waves & Superposition',
  nameZh: '机械波、光波与叠加',
  brandEn: 'Waves Studio',
  brandZh: '物理波动实验室',
  codeLabelEn: 'CIE 9702 · T7–8',
  codeLabelZh: 'CIE 9702 · T7–8',
  subEn: 'Topic 7 & 8 · 7 Interactive Labs',
  subZh: 'Topic 7–8 · 7 组完整互动实验',
  accentRGB: [47, 91, 255],
  glyphPath: BRAND_PATHS.m1,
  tabs: [
    { id: 'm1', code: '7.1', labelEn: 'Progressive', labelZh: '行波与示波器', brandPath: BRAND_PATHS.m1 },
    { id: 'm2', code: '7.3', labelEn: 'Doppler', labelZh: '多普勒效应', brandPath: BRAND_PATHS.m2 },
    { id: 'm3', code: '7.5', labelEn: 'Polarisation', labelZh: '电磁波与偏振', brandPath: BRAND_PATHS.m3 },
    { id: 'm4', code: '8.1', labelEn: 'Stationary', labelZh: '驻波', brandPath: BRAND_PATHS.m4, sepBefore: true },
    { id: 'm5', code: '8.2', labelEn: 'Diffraction', labelZh: '波的衍射', brandPath: BRAND_PATHS.m5 },
    { id: 'm6', code: '8.3', labelEn: 'Double-Slit', labelZh: '双缝干涉', brandPath: BRAND_PATHS.m6 },
    { id: 'm7', code: '8.4', labelEn: 'Grating', labelZh: '衍射光栅', brandPath: BRAND_PATHS.m7 }
  ],
  mount() {
    const host = document.createElement('div');
    host.className = 'unit-host';
    host.dataset.unitHost = 'waves';
    host.innerHTML = WAVES_HTML;
    return host;
  },
  init(host) {
    Object.assign(canvases, {
      m1: $('c1'), m2: $('c2'), m3: $('c3'), m4: $('c4'), m5: $('c5'), m6: $('c6'), m7: $('c7')
    });
    host.querySelectorAll('button.act').forEach(el => {
      attachLiquidDrop(el, { pull: 3.6, tilt: 4.8, hoverScale: 1.09, squashX: 1.18, squashY: 0.79, rim: true, k: 460, d: 7.6, kick: 1.3 });
    });
    host.querySelectorAll('.seg button, .view-seg button').forEach(el => {
      attachLiquidDrop(el, { pull: 1.5, tilt: 1.8, hoverScale: 1.055, squashX: 1.08, squashY: 0.87, rim: false, skipWhenActive: true, k: 460, d: 8.0, kick: 0.95 });
    });
    host.querySelectorAll('.seg, .view-seg').forEach(bar => {
      bindLiquidSlideBar(bar, 'button', false);
    });
    bindWavesControls();
    initMobileSheets();
    prewarmModules(['m2', 'm3', 'm4', 'm5', 'm6', 'm7']);
  },
  upd,
  renderEquations: renderWavesEquations,
  refreshDynDefault: refreshWavesDynDefault,
  stepSprings: stepWavesSprings,
  syncLang: syncWavesLang,
  getAccentRGB(mod, isDark) {
    if (mod === 'm1') return S.m1Mode === 'cro' ? [57, 255, 136] : (isDark ? MODULE_ACCENTS.m1.dark : MODULE_ACCENTS.m1.light);
    if (mod === 'm2') return isDark ? MODULE_ACCENTS.m2.dark : MODULE_ACCENTS.m2.light;
    if (mod === 'm3') return S.emCustom ? EM_BANDS[S.emIdx].rgb.split(',').map(Number) : (isDark ? MODULE_ACCENTS.m3.dark : MODULE_ACCENTS.m3.light);
    if (mod === 'm4') return isDark ? MODULE_ACCENTS.m4.dark : MODULE_ACCENTS.m4.light;
    if (mod === 'm5') return isDark ? MODULE_ACCENTS.m5.dark : MODULE_ACCENTS.m5.light;
    if (mod === 'm6') return nmRGB(S.l6);
    if (mod === 'm7') return S.m7Mode === 'white' ? (isDark ? [160, 139, 255] : [122, 77, 255]) : nmRGB(S.l7);
    return null;
  },
  getStageAccentRGB(mod) {
    if (mod === 'm1') return S.m1Mode === 'cro' ? [57, 255, 136] : MODULE_ACCENTS.m1.dark;
    if (mod === 'm2') return MODULE_ACCENTS.m2.dark;
    if (mod === 'm3') return S.emCustom ? EM_BANDS[S.emIdx].rgb.split(',').map(Number) : MODULE_ACCENTS.m3.dark;
    if (mod === 'm4') return MODULE_ACCENTS.m4.dark;
    if (mod === 'm5') return MODULE_ACCENTS.m5.dark;
    if (mod === 'm6') return nmRGB(S.l6);
    if (mod === 'm7') return S.m7Mode === 'white' ? MODULE_ACCENTS.m3.dark : nmRGB(S.l7);
    return MODULE_ACCENTS.m1.dark;
  }
});
