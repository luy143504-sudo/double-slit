/* ==========================================================================
   Unit Registration: CIE AS Physics (9702, 2025–2027) Topic 11 — Particle Physics
   ========================================================================== */

import { $ } from '../../core/dom.js';
import { registerUnit } from '../../core/registry.js';
import { M, S, canvases, drawers, initSpring } from '../../core/state.js';
import { registerI18n } from '../../core/i18n.js';
import { registerUnitVisuals } from '../../core/theme.js';
import { registerSliderHudLinks } from '../../ui/sliders.js';
import { registerPresets } from '../../ui/presets.js';
import { registerEqVarMeta } from '../../ui/equations.js';
import { buildLabSection, hydrateDeclaredHost } from '../../ui/panel-builder.js';
import {
  PART_EQ_VAR_META,
  PART_I18N_EN,
  PART_I18N_ZH,
  PART_PRESETS,
  PART_SLIDER_HUD_LINKS,
  PART_SPRING_SEEDS,
  PART_STATE_DEFAULTS
} from './config.js';
import { dp1 } from './nuclei.js';
import { dp2 } from './quarks.js';
import {
  bindPartControls,
  refreshPartDynDefault,
  renderPartEquations,
  stepPartSprings,
  syncP1Controls,
  syncP2Controls,
  syncPartLang,
  updPart
} from './controls.js';

const GLYPH = 'M10 7a1 1 0 1 0 0 .01M3 7c0-2.5 3.1-4.5 7-4.5s7 2 7 4.5-3.1 4.5-7 4.5-7-2-7-4.5Z';

const ACCENTS = {
  p1: { light: [16, 185, 129], dark: [52, 211, 153] },
  p2: { light: [168, 85, 247], dark: [192, 132, 252] }
};

const CHAPTERS = {
  p1: { maj: '11', min: '1', en: 'Atoms, Nuclei & Radiation', enSub: 'α-Scattering & β Energy Spectra', zh: '原子核与放射衰变', zhSub: 'α 粒子散射 · 衰变方程与连续能谱' },
  p2: { maj: '11', min: '2', en: 'Fundamental Particles', enSub: 'Quarks, Hadrons & Beta Quark Flip', zh: '基本粒子与夸克模型', zhSub: 'u/d/s 电荷 · 质子中子夸克构成' }
};

registerI18n(PART_I18N_EN, PART_I18N_ZH);
registerUnitVisuals({
  accents: ACCENTS,
  chapters: CHAPTERS,
  brandPaths: { p1: GLYPH, p2: GLYPH }
});
registerSliderHudLinks(PART_SLIDER_HUD_LINKS);
registerPresets(PART_PRESETS);
registerEqVarMeta(PART_EQ_VAR_META);

Object.assign(S, PART_STATE_DEFAULTS);
PART_SPRING_SEEDS.forEach(([k, v]) => initSpring(k, v));
M.p1 = { run: true, t: 0, phase: 0 };
M.p2 = { run: true, t: 0, phase: 0 };
drawers.p1 = dp1;
drawers.p2 = dp2;

const P1_LAB_DEF = {
  id: 'p1',
  active: true,
  maj: '11',
  min: '1',
  title: 'Atoms, Nuclei & Radiation',
  sub: 'α-Scattering & β Energy Spectra',
  dynInit: 'Most α pass straight through; rare large deflections prove a small, dense + nucleus · Drag b',
  canvasId: 'cp1',
  actions: [
    { id: 'bp1g', aria: 'Pin reference trace' },
    { id: 'bp1p', aria: 'Play or Pause', primary: true },
    { id: 'bp1r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vP1Modes',
      items: [
        { val: 'scatter', i18n: 'vP1Scat', label: 'α-Scattering Gold Foil' },
        { val: 'decay', i18n: 'vP1Dec', label: 'Nuclide & Decay Balancer' },
        { val: 'spectrum', i18n: 'vP1Spec', label: 'α vs β Energy Spectrum' }
      ]
    }
  ],
  hud: [
    { labelId: 'lp1r1', label: 'Deflection θ', valId: 'rp1ang', initText: '43.4°', lead: true },
    { labelId: 'lp1r2', label: 'Closest r_min', valId: 'rp1rmin', initText: '56.1 fm' },
    { labelId: 'lp1r3', label: 'Nucleus Charge', valId: 'rp1z', initText: '+79e' },
    { labelId: 'lp1r4', label: 'Evidence', valId: 'rp1aux', initText: 'Empty Space' }
  ],
  modes: {
    id: 'p1Modes',
    items: [
      { val: 'a', i18n: 'p1BtnBeam', label: 'Beam Shower' },
      { val: 'b', i18n: 'p1BtnProbe', label: 'Single α Probe' },
      { val: 'c', i18n: 'p1BtnPlum', label: 'vs Plum Pudding' }
    ]
  },
  controls: [
    { className: 'p1-b', inputId: 'sp1b', valId: 'vp1b', i18n: 'p1LblB', label: 'Impact param b', min: 0, max: 80, step: 1, value: 18, detents: '6,18,40', initText: '18 fm' },
    { className: 'p1-e', inputId: 'sp1e', valId: 'vp1e', i18n: 'p1LblE', label: 'Kinetic energy E', min: 2.0, max: 9.0, step: 0.5, value: 5.5, detents: '3,5.5,8', initText: '5.5 MeV' },
    { className: 'p1-z', inputId: 'sp1z', valId: 'vp1z', i18n: 'p1LblZ', label: 'Proton number Z', min: 6, max: 92, step: 1, value: 79, detents: '29,47,79,88', initText: '79 (Au)' },
    { className: 'p1-a hidden', inputId: 'sp1a', valId: 'vp1a', i18n: 'p1LblA', label: 'Nucleon number A', min: 14, max: 238, step: 1, value: 197, detents: '60,197,226', initText: '197' },
    { className: 'p1-split hidden', inputId: 'sp1split', valId: 'vp1split', i18n: 'p1LblSplit', label: 'β share E_β / E_max', min: 0.05, max: 0.95, step: 0.05, value: 0.55, detents: '0.25,0.5,0.75', initText: '55%' }
  ],
  eqBoxId: 'fp1',
  eqResultId: 'fp1res'
};

const P2_LAB_DEF = {
  id: 'p2',
  active: false,
  maj: '11',
  min: '2',
  title: 'Fundamental Particles',
  sub: 'Quarks, Hadrons & Beta Quark Flip',
  dynInit: 'Click any quark orb on canvas or adjust sliders · Combine u, d, s & antiquarks',
  canvasId: 'cp2',
  actions: [
    { id: 'bp2g', aria: 'Pin reference trace' },
    { id: 'bp2p', aria: 'Play or Pause', primary: true },
    { id: 'bp2r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vP2Modes',
      items: [
        { val: 'builder', i18n: 'vP2Build', label: 'Quark Hadron Builder' },
        { val: 'beta', i18n: 'vP2Beta', label: 'β⁻ / β⁺ Quark Flip' },
        { val: 'table', i18n: 'vP2Table', label: 'Quarks & Leptons Library' }
      ]
    }
  ],
  hud: [
    { labelId: 'lp2r1', label: 'Total Charge', valId: 'rp2q', initText: '+1 e', lead: true },
    { labelId: 'lp2r2', label: 'Particle Class', valId: 'rp2cls', initText: 'Baryon (qqq)' },
    { labelId: 'lp2r3', label: 'Identification', valId: 'rp2id', initText: 'Proton (p)' },
    { labelId: 'lp2r4', label: 'Quark Sum', valId: 'rp2aux', initText: '+⅔ + ⅔ − ⅓ = +1 e' }
  ],
  modes: {
    id: 'p2Modes',
    items: [
      { val: 'a', i18n: 'p2BtnBar', label: 'Baryon (qqq)' },
      { val: 'b', i18n: 'p2BtnMes', label: 'Meson (q q̄)' }
    ]
  },
  controls: [
    { className: 'p2-q1', inputId: 'sp2q1', valId: 'vp2q1', i18n: 'p2LblQ1', label: 'Quark slot 1', min: 0, max: 2, step: 1, value: 0, detents: '0,1,2', initText: 'u (+⅔ e)' },
    { className: 'p2-q2', inputId: 'sp2q2', valId: 'vp2q2', i18n: 'p2LblQ2', label: 'Quark slot 2', min: 0, max: 2, step: 1, value: 0, detents: '0,1,2', initText: 'u (+⅔ e)' },
    { className: 'p2-q3', inputId: 'sp2q3', valId: 'vp2q3', i18n: 'p2LblQ3', label: 'Quark slot 3', min: 0, max: 2, step: 1, value: 1, detents: '0,1,2', initText: 'd (−⅓ e)' },
    { className: 'p2-prog hidden', inputId: 'sp2prog', valId: 'vp2prog', i18n: 'p2LblProg', label: 'Transition progress', min: 0, max: 1, step: 0.05, value: 0.0, detents: '0,0.45,1', initText: '0%' }
  ],
  eqBoxId: 'fp2',
  eqResultId: 'fp2res'
};

export const particlesUnit = registerUnit({
  id: 'particles',
  status: 'live',
  nameEn: 'Particle Physics',
  nameZh: '粒子与核物理',
  brandEn: 'Particles Studio',
  brandZh: '粒子与核物理实验室',
  codeLabelEn: 'CIE 9702 · T11',
  codeLabelZh: 'CIE 9702 · T11',
  subEn: 'Topic 11 · 2 Interactive Labs',
  subZh: 'Topic 11 · 2 组互动实验已上线',
  accentRGB: [16, 185, 129],
  glyphPath: GLYPH,
  tabs: [
    { id: 'p1', code: '11.1', labelEn: 'Nuclei & Decay', labelZh: '原子核与衰变', brandPath: GLYPH },
    { id: 'p2', code: '11.2', labelEn: 'Quark Model', labelZh: '夸克模型', brandPath: GLYPH }
  ],
  mount() {
    const host = document.createElement('div');
    host.className = 'unit-host';
    host.dataset.unitHost = 'particles';
    host.innerHTML = buildLabSection(P1_LAB_DEF) + buildLabSection(P2_LAB_DEF);
    return host;
  },
  init(host) {
    canvases.p1 = $('cp1');
    canvases.p2 = $('cp2');
    hydrateDeclaredHost(host);
    const lblE = host.querySelector('.p1-e .ctrl-name');
    if (lblE) lblE.id = 'lp1eText';
    const lblQ2 = host.querySelector('.p2-q2 .ctrl-name');
    if (lblQ2) lblQ2.id = 'lp2q2Text';
    bindPartControls();
    syncP1Controls();
    syncP2Controls();
  },
  upd: updPart,
  renderEquations: renderPartEquations,
  refreshDynDefault: refreshPartDynDefault,
  stepSprings: stepPartSprings,
  syncLang: syncPartLang
});
