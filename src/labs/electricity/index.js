/* ==========================================================================
   Unit Registration: CIE AS Physics (9702, 2025–2027) Topic 9 & 10 — Electricity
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
  ELEC_EQ_VAR_META,
  ELEC_I18N_EN,
  ELEC_I18N_ZH,
  ELEC_PRESETS,
  ELEC_SLIDER_HUD_LINKS,
  ELEC_SPRING_SEEDS,
  ELEC_STATE_DEFAULTS
} from './config.js';
import { de1 } from './current.js';
import { de2 } from './power.js';
import { de3 } from './resistance.js';
import { de4 } from './emf.js';
import { de5 } from './kirchhoff.js';
import { de6 } from './divider.js';
import {
  bindElecControls,
  refreshElecDynDefault,
  renderElecEquations,
  stepElecSprings,
  syncE1Controls,
  syncE2Controls,
  syncE3Controls,
  syncE4Controls,
  syncE5Controls,
  syncE6Controls,
  syncElecLang,
  updElec
} from './controls.js';

const GLYPH = 'M1 7h4l1.8-5 2.4 10 2.4-10 1.8 5H19';

const ACCENTS = {
  e1: { light: [234, 88, 12], dark: [251, 146, 60] },
  e2: { light: [217, 119, 6], dark: [251, 191, 36] },
  e3: { light: [16, 185, 129], dark: [52, 211, 153] },
  e4: { light: [14, 165, 233], dark: [56, 189, 248] },
  e5: { light: [99, 102, 241], dark: [129, 140, 248] },
  e6: { light: [236, 72, 153], dark: [244, 114, 182] }
};

const CHAPTERS = {
  e1: { maj: '9', min: '1', en: 'Current & Drift Velocity', enSub: 'Quantised Charge & I = Anvq', zh: '电流与漂移速度', zhSub: '电荷量子化 · Q = It · I = Anvq' },
  e2: { maj: '9', min: '2', en: 'p.d. & Electrical Power', enSub: 'Energy per Unit Charge & Power', zh: '电势差与电功率', zhSub: 'V = W/Q · P = VI = I²R = V²/R' },
  e3: { maj: '9', min: '3', en: 'Resistance & Resistivity', enSub: 'I–V Curves, R = ρL/A, LDR & NTC', zh: '电阻、I–V 曲线与电阻率', zhSub: '欧姆/灯丝/二极管 · 敏感电阻' },
  e4: { maj: '10', min: '1', en: 'Practical Circuits & e.m.f.', enSub: 'Symbols & Internal Resistance', zh: '实用电路、电动势与内阻', zhSub: 'CIE 符号 · V = E − Ir 图像' },
  e5: { maj: '10', min: '2', en: "Kirchhoff's Laws & Loops", enSub: 'Charge & Energy Conservation', zh: '基尔霍夫定律与直流回路', zhSub: '第一/第二定律 · 串并联推导' },
  e6: { maj: '10', min: '3', en: 'Potential Dividers & Sensors', enSub: 'Potentiometer Null Method', zh: '分压器与电位计零偏法', zhSub: 'LDR/NTC 传感 · 电流计平衡' }
};

registerI18n(ELEC_I18N_EN, ELEC_I18N_ZH);
registerUnitVisuals({
  accents: ACCENTS,
  chapters: CHAPTERS,
  brandPaths: { e1: GLYPH, e2: GLYPH, e3: GLYPH, e4: GLYPH, e5: GLYPH, e6: GLYPH }
});
registerSliderHudLinks(ELEC_SLIDER_HUD_LINKS);
registerPresets(ELEC_PRESETS);
registerEqVarMeta(ELEC_EQ_VAR_META);

Object.assign(S, ELEC_STATE_DEFAULTS);
ELEC_SPRING_SEEDS.forEach(([k, v]) => initSpring(k, v));
M.e1 = { run: true, t: 0, phase: 0 };
M.e2 = { run: true, t: 0, phase: 0 };
M.e3 = { run: true, t: 0, phase: 0 };
M.e4 = { run: true, t: 0, phase: 0 };
M.e5 = { run: true, t: 0, phase: 0 };
M.e6 = { run: true, t: 0, phase: 0 };
drawers.e1 = de1;
drawers.e2 = de2;
drawers.e3 = de3;
drawers.e4 = de4;
drawers.e5 = de5;
drawers.e6 = de6;

const E1_LAB_DEF = {
  id: 'e1',
  active: true,
  maj: '9',
  min: '1',
  title: 'Current & Drift Velocity',
  sub: 'Quantised Charge & I = Anvq',
  dynInit: 'Drag tube wall to resize A',
  canvasId: 'ce1',
  actions: [
    { id: 'be1g', aria: 'Pin reference trace' },
    { id: 'be1p', aria: 'Play or Pause', primary: true },
    { id: 'be1r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vE1Modes',
      items: [
        { val: 'tube', i18n: 'vE1Tube', label: 'I = Anvq Drift Tube' },
        { val: 'step', i18n: 'vE1Step', label: 'Step Wire (A₁ → A₂)' },
        { val: 'charge', i18n: 'vE1Charge', label: 'Q = It & Q = Ne' }
      ]
    }
  ],
  hud: [
    { labelId: 'le1r1', i18n: 'e1RoV', label: 'Drift speed v', valId: 're1v', initText: '0.147 mm/s', lead: true },
    { labelId: 'le1r2', label: 'Charge Q = It', valId: 're1q', initText: '10.0 C' },
    { labelId: 'le1r3', label: 'Carriers N', valId: 're1N', initText: '6.25×10¹⁹' },
    { labelId: 'le1r4', label: 'Density n', valId: 're1n', initText: '8.51×10²⁸ m⁻³' }
  ],
  modes: {
    id: 'e1Modes',
    items: [
      { val: 'electrons', i18n: 'e1BtnEl', label: 'Electrons (−e)' },
      { val: 'ions', i18n: 'e1BtnIon', label: 'Positive Ions (+e)' }
    ]
  },
  controls: [
    { inputId: 'se1i', valId: 've1i', i18n: 'e1LblI', label: 'Current I', min: 0.2, max: 10.0, step: 0.2, value: 2.0, detents: '1,2,5,10', initText: '2.0 A' },
    { className: 'e1-geom', inputId: 'se1a', valId: 've1a', i18n: 'e1LblA', label: 'Area A', min: 0.2, max: 4.0, step: 0.1, value: 1.0, detents: '0.5,1,2,4', initText: '1.0 mm²' },
    { className: 'e1-geom', inputId: 'se1n', valId: 've1n', i18n: 'e1LblN', label: 'Density n', min: 21.0, max: 29.5, step: 0.05, value: 28.93, detents: '22.5,28.93', initText: '8.51×10²⁸ m⁻³' },
    { className: 'e1-step hidden', inputId: 'se1r', valId: 've1r', i18n: 'e1LblR', label: 'Ratio A₂ / A₁', min: 0.25, max: 2.0, step: 0.05, value: 0.50, detents: '0.25,0.5,1,2', initText: '0.50 ×' },
    { className: 'e1-time hidden', inputId: 'se1t', valId: 've1t', i18n: 'e1LblT', label: 'Time t', min: 1.0, max: 10.0, step: 0.2, value: 5.0, detents: '2,5,8,10', initText: '5.0 s' }
  ],
  eqBoxId: 'fe1',
  eqResultId: 'fe1res'
};

const E2_LAB_DEF = {
  id: 'e2',
  active: false,
  maj: '9',
  min: '2',
  title: 'p.d. & Electrical Power',
  sub: 'Energy per Unit Charge & Power',
  dynInit: '1 C carries V J into R₁ · Drag cell to adjust V',
  canvasId: 'ce2',
  actions: [
    { id: 'be2g', aria: 'Pin reference trace' },
    { id: 'be2p', aria: 'Play or Pause', primary: true },
    { id: 'be2r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vE2Modes',
      items: [
        { val: 'energy', i18n: 'vE2Energy', label: 'Energy V = W/Q' },
        { val: 'compare', i18n: 'vE2Comp', label: 'Series vs Parallel Power' },
        { val: 'curve', i18n: 'vE2Curve', label: 'Power P–V / P–I Curve' }
      ]
    }
  ],
  hud: [
    { labelId: 'le2r1', i18n: 'e2RoP', label: 'Total Power P', valId: 're2p', initText: '12.0 W', lead: true },
    { labelId: 'le2r2', i18n: 'e2RoI', label: 'Total Current I', valId: 're2i', initText: '2.00 A' },
    { labelId: 'le2r3', label: 'Energy W = Pt', valId: 're2w', initText: '60.0 J' },
    { labelId: 'le2r4', label: 'Charge Q = It', valId: 're2q', initText: '10.0 C' }
  ],
  modes: {
    id: 'e2Modes',
    items: [
      { val: 'series', i18n: 'e2BtnSer', label: 'Series (Same I)' },
      { val: 'parallel', i18n: 'e2BtnPar', label: 'Parallel (Same V)' }
    ]
  },
  controls: [
    { inputId: 'se2v', valId: 've2v', i18n: 'e2LblV', label: 'Supply p.d. V', min: 1.0, max: 12.0, step: 0.5, value: 6.0, detents: '3,6,9,12', initText: '6.0 V' },
    { inputId: 'se2r1', valId: 've2r1', i18n: 'e2LblR1', label: 'Resistor R₁', min: 1.0, max: 12.0, step: 0.5, value: 3.0, detents: '2,3,6,12', initText: '3.0 Ω' },
    { className: 'e2-r2 hidden', inputId: 'se2r2', valId: 've2r2', i18n: 'e2LblR2', label: 'Resistor R₂', min: 1.0, max: 12.0, step: 0.5, value: 6.0, detents: '2,4,6,12', initText: '6.0 Ω' },
    { className: 'e2-time', inputId: 'se2t', valId: 've2t', i18n: 'e2LblT', label: 'Time interval t', min: 1.0, max: 10.0, step: 0.2, value: 5.0, detents: '2,5,8,10', initText: '5.0 s' }
  ],
  eqBoxId: 'fe2',
  eqResultId: 'fe2res'
};

const E3_LAB_DEF = {
  id: 'e3',
  active: false,
  maj: '9',
  min: '3',
  title: 'Resistance & Resistivity',
  sub: 'I–V Curves, R = ρL/A, LDR & NTC',
  dynInit: 'Ohmic metal (const. T): I ∝ V · Straight line through origin',
  canvasId: 'ce3',
  actions: [
    { id: 'be3g', aria: 'Pin reference trace' },
    { id: 'be3r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vE3Modes',
      items: [
        { val: 'iv', i18n: 'vE3Iv', label: 'I–V Characteristic' },
        { val: 'rho', i18n: 'vE3Rho', label: 'Resistivity R = ρL/A' },
        { val: 'sensor', i18n: 'vE3Sen', label: 'LDR & NTC Sensors' }
      ]
    }
  ],
  hud: [
    { labelId: 'le3r1', label: 'Resistance V / I', valId: 're3r', initText: '4.00 Ω', lead: true },
    { labelId: 'le3r2', label: 'Current I', valId: 're3i', initText: '1.00 A' },
    { labelId: 'le3r3', label: 'Applied p.d. V', valId: 're3v', initText: '4.0 V' },
    { labelId: 'le3r4', label: 'Conductance I / V', valId: 're3g', initText: '0.25 S' }
  ],
  modes: {
    id: 'e3Modes',
    items: [
      { val: 'ohmic', i18n: 'e3BtnOhm', label: 'Ohmic Metal' },
      { val: 'lamp', i18n: 'e3BtnLamp', label: 'Filament Lamp' },
      { val: 'diode', i18n: 'e3BtnDiode', label: 'Diode' }
    ]
  },
  controls: [
    { className: 'e3-iv', inputId: 'se3v', valId: 've3v', i18n: 'e3LblV', label: 'Applied p.d. V', min: -6.0, max: 6.0, step: 0.2, value: 4.0, detents: '-4,0,0.6,4', initText: '4.0 V' },
    { className: 'e3-r0', inputId: 'se3r0', valId: 've3r0', i18n: 'e3LblR0', label: 'Base R₀ (T₀)', min: 1.0, max: 10.0, step: 0.5, value: 4.0, detents: '2,4,6,8', initText: '4.0 Ω' },
    { className: 'e3-rho hidden', inputId: 'se3rho', valId: 've3rho', i18n: 'e3LblRho', label: 'Resistivity ρ', min: 1.0, max: 20.0, step: 0.5, value: 11.0, detents: '1.7,11.0', initText: '11.0×10⁻⁷ Ωm' },
    { className: 'e3-rho hidden', inputId: 'se3l', valId: 've3l', i18n: 'e3LblL', label: 'Wire Length L', min: 0.5, max: 5.0, step: 0.1, value: 2.0, detents: '1,2,4', initText: '2.0 m' },
    { className: 'e3-rho hidden', inputId: 'se3a', valId: 've3a', i18n: 'e3LblA', label: 'Cross-Section A', min: 0.2, max: 4.0, step: 0.1, value: 1.0, detents: '0.5,1,2,4', initText: '1.0 mm²' },
    { className: 'e3-sen hidden', inputId: 'se3lux', valId: 've3lux', i18n: 'e3LblLux', label: 'Light Intensity', min: 0, max: 100, step: 2, value: 40, detents: '10,40,80', initText: '40 %' },
    { className: 'e3-sen hidden', inputId: 'se3tmp', valId: 've3tmp', i18n: 'e3LblTmp', label: 'Temperature T', min: 0, max: 100, step: 2, value: 25, detents: '20,50,80', initText: '25 °C' }
  ],
  eqBoxId: 'fe3',
  eqResultId: 'fe3res'
};

const E4_LAB_DEF = {
  id: 'e4',
  active: false,
  maj: '10',
  min: '1',
  title: 'Practical Circuits & e.m.f.',
  sub: 'Symbols & Internal Resistance',
  dynInit: 'e.m.f. (chem → elec) vs p.d. (elec → load)',
  canvasId: 'ce4',
  actions: [
    { id: 'be4g', aria: 'Pin reference trace' },
    { id: 'be4p', aria: 'Play or Pause', primary: true },
    { id: 'be4r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vE4Modes',
      items: [
        { val: 'circuit', i18n: 'vE4Cir', label: 'Internal Resistance Circuit' },
        { val: 'vi', i18n: 'vE4Vi', label: 'V–I Graph (E & −r)' },
        { val: 'symbols', i18n: 'vE4Sym', label: 'CIE 9702 Symbols' }
      ]
    }
  ],
  hud: [
    { labelId: 'le4r1', i18n: 'e4RoV', label: 'Terminal p.d. V', valId: 're4v', initText: '7.50 V', lead: true },
    { labelId: 'le4r2', i18n: 'e4RoI', label: 'Circuit Current I', valId: 're4i', initText: '1.50 A' },
    { labelId: 'le4r3', i18n: 'e4RoLv', label: 'Lost Volts Ir', valId: 're4lv', initText: '1.50 V' },
    { labelId: 'le4r4', i18n: 'e4RoEff', label: 'Efficiency V/E', valId: 're4e', initText: '83 %' }
  ],
  modes: {
    id: 'e4Modes',
    items: [
      { val: 'closed', i18n: 'e4BtnClosed', label: 'Switch Closed' },
      { val: 'open', i18n: 'e4BtnOpen', label: 'Open Circuit (I=0)' }
    ]
  },
  controls: [
    { className: 'e4-sl', inputId: 'se4E', valId: 've4E', i18n: 'e4LblE', label: 'Cell e.m.f. E', min: 1.5, max: 12.0, step: 0.5, value: 9.0, detents: '3,6,9,12', initText: '9.0 V' },
    { className: 'e4-sl', inputId: 'se4r', valId: 've4r', i18n: 'e4LblRint', label: 'Internal res. r', min: 0.2, max: 4.0, step: 0.2, value: 1.0, detents: '0.5,1,2,3', initText: '1.0 Ω' },
    { className: 'e4-sl', inputId: 'se4R', valId: 've4R', i18n: 'e4LblRext', label: 'External load R', min: 0.5, max: 20.0, step: 0.5, value: 5.0, detents: '1,5,10,15', initText: '5.0 Ω' }
  ],
  eqBoxId: 'fe4',
  eqResultId: 'fe4res'
};

const E5_LAB_DEF = {
  id: 'e5',
  active: false,
  maj: '10',
  min: '2',
  title: "Kirchhoff's Laws & Loops",
  sub: 'Charge & Energy Conservation',
  dynInit: '1st Law (charge at J) & 2nd Law (energy around loops)',
  canvasId: 'ce5',
  actions: [
    { id: 'be5g', aria: 'Pin reference trace' },
    { id: 'be5p', aria: 'Play or Pause', primary: true },
    { id: 'be5r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vE5Modes',
      items: [
        { val: 'loop', i18n: 'vE5Loop', label: 'Two-Loop Solver' },
        { val: 'derive', i18n: 'vE5Derive', label: 'Series / Parallel Derivation' },
        { val: 'potential', i18n: 'vE5Pot', label: 'Loop Potential ΣE = ΣV' }
      ]
    }
  ],
  hud: [
    { labelId: 'le5r1', label: 'Branch I₁', valId: 're5i1', initText: '1.33 A', lead: true },
    { labelId: 'le5r2', label: 'Branch I₂', valId: 're5i2', initText: '0.17 A' },
    { labelId: 'le5r3', label: 'Centre I₃', valId: 're5i3', initText: '1.50 A' },
    { labelId: 'le5r4', label: 'Junction p.d. V_J', valId: 're5eq', initText: '5.00 V' }
  ],
  modes: {
    id: 'e5Modes',
    items: [
      { val: 'a', i18n: 'e5BtnSame', label: 'Both +Up' },
      { val: 'b', i18n: 'e5BtnOpp', label: 'Opposing E₂' }
    ]
  },
  controls: [
    { className: 'e5-e1', inputId: 'se5e1', valId: 've5e1', i18n: 'e5LblE1', label: 'Left e.m.f. E₁', min: 2.0, max: 12.0, step: 0.5, value: 9.0, detents: '6,9,12', initText: '9.0 V' },
    { className: 'e5-e2', inputId: 'se5e2', valId: 've5e2', i18n: 'e5LblE2', label: 'Right e.m.f. E₂', min: 1.0, max: 12.0, step: 0.5, value: 6.0, detents: '3,6,9', initText: '6.0 V' },
    { className: 'e5-r1', inputId: 'se5r1', valId: 've5r1', i18n: 'e5LblR1', label: 'Resistor R₁', min: 1.0, max: 12.0, step: 0.5, value: 3.0, detents: '2,3,6', initText: '3.0 Ω' },
    { className: 'e5-r2', inputId: 'se5r2', valId: 've5r2', i18n: 'e5LblR2', label: 'Resistor R₂', min: 1.0, max: 12.0, step: 0.5, value: 6.0, detents: '3,6,9', initText: '6.0 Ω' },
    { className: 'e5-r3 hidden', inputId: 'se5r3', valId: 've5r3', i18n: 'e5LblR3', label: 'Centre load R₃', min: 1.0, max: 10.0, step: 0.5, value: 4.0, detents: '2,4,8', initText: '4.0 Ω' }
  ],
  eqBoxId: 'fe5',
  eqResultId: 'fe5res'
};

const E6_LAB_DEF = {
  id: 'e6',
  active: false,
  maj: '10',
  min: '3',
  title: 'Potential Dividers & Sensors',
  sub: 'Potentiometer Null Method',
  dynInit: 'V_out = V_in · R₂/(R₁+R₂) · Drag divider side or graph',
  canvasId: 'ce6',
  actions: [
    { id: 'be6g', aria: 'Pin reference trace' },
    { id: 'be6p', aria: 'Play or Pause', primary: true },
    { id: 'be6r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vE6Modes',
      items: [
        { val: 'divider', i18n: 'vE6Div', label: 'Potential Divider' },
        { val: 'sensor', i18n: 'vE6Sen', label: 'LDR / NTC Sensor' },
        { val: 'null', i18n: 'vE6Null', label: 'Potentiometer Null' }
      ]
    }
  ],
  hud: [
    { labelId: 'le6r1', label: 'Output V_out', valId: 're6vout', initText: '6.00 V', lead: true },
    { labelId: 'le6r2', label: 'Top p.d. V₁', valId: 're6v1', initText: '3.00 V' },
    { labelId: 'le6r3', label: 'Share V_out/V_in', valId: 're6ratio', initText: '66.7%' },
    { labelId: 'le6r4', label: 'Divider Current', valId: 're6aux', initText: '1.00 mA' }
  ],
  modes: {
    id: 'e6Modes',
    items: [
      { val: 'a', i18n: 'e6BtnFix', label: 'Fixed R₁, R₂' },
      { val: 'b', i18n: 'e6BtnWire', label: 'Slide Wire (0–100 cm)' }
    ]
  },
  controls: [
    { className: 'e6-vin', inputId: 'se6vin', valId: 've6vin', i18n: 'e6LblVin', label: 'Supply V_in', min: 2.0, max: 12.0, step: 0.5, value: 9.0, detents: '3,6,9,12', initText: '9.0 V' },
    { className: 'e6-r1', inputId: 'se6r1', valId: 've6r1', i18n: 'e6LblR1', label: 'Top resistor R₁', min: 0.5, max: 12.0, step: 0.5, value: 3.0, detents: '1,3,6,10', initText: '3.0 kΩ' },
    { className: 'e6-r2', inputId: 'se6r2', valId: 've6r2', i18n: 'e6LblR2', label: 'Output resistor R₂', min: 0.5, max: 12.0, step: 0.5, value: 6.0, detents: '1,3,6,10', initText: '6.0 kΩ' },
    { className: 'e6-lux hidden', inputId: 'se6lux', valId: 've6lux', i18n: 'e6LblLux', label: 'Light intensity', min: 0, max: 100, step: 1, value: 40, detents: '10,40,80', initText: '40%' },
    { className: 'e6-tmp hidden', inputId: 'se6tmp', valId: 've6tmp', i18n: 'e6LblTmp', label: 'Temperature T', min: 0, max: 80, step: 1, value: 25, detents: '10,25,60', initText: '25°C' },
    { className: 'e6-ex hidden', inputId: 'se6ex', valId: 've6ex', i18n: 'e6LblEx', label: 'Test cell E_X', min: 0.5, max: 9.0, step: 0.1, value: 4.5, detents: '1.5,3,4.5,6', initText: '4.5 V' },
    { className: 'e6-L hidden', inputId: 'se6L', valId: 've6L', i18n: 'e6LblL', label: 'Wire length L', min: 0.0, max: 100.0, step: 0.5, value: 50.0, detents: '25,50,75', initText: '50.0 cm' }
  ],
  eqBoxId: 'fe6',
  eqResultId: 'fe6res'
};

const ELEC_TABS = [
  { id: 'e1', code: '9.1', labelEn: 'Current', labelZh: '电流与漂移', brandPath: GLYPH },
  { id: 'e2', code: '9.2', labelEn: 'Power & p.d.', labelZh: '电势差与功率', brandPath: GLYPH },
  { id: 'e3', code: '9.3', labelEn: 'I–V & ρL/A', labelZh: 'I–V 与电阻率', brandPath: GLYPH },
  { id: 'e4', code: '10.1', labelEn: 'e.m.f. & r', labelZh: '电动势与内阻', brandPath: GLYPH, sepBefore: true },
  { id: 'e5', code: '10.2', labelEn: 'Kirchhoff', labelZh: '基尔霍夫定律', brandPath: GLYPH },
  { id: 'e6', code: '10.3', labelEn: 'Dividers', labelZh: '分压与电位计', brandPath: GLYPH }
];

export const electricityUnit = registerUnit({
  id: 'electricity',
  status: 'live',
  nameEn: 'Electricity & D.C. Circuits',
  nameZh: '电学与直流电路',
  brandEn: 'Circuits Studio',
  brandZh: '电学与电路实验室',
  codeLabelEn: 'CIE 9702 · T9–10',
  codeLabelZh: 'CIE 9702 · T9–10',
  subEn: 'Topic 9 & 10 · 6 Interactive Labs',
  subZh: 'Topic 9–10 · 6 组互动实验已上线',
  accentRGB: [234, 88, 12],
  glyphPath: GLYPH,
  tabs: ELEC_TABS,
  mount() {
    const host = document.createElement('div');
    host.className = 'unit-host';
    host.dataset.unitHost = 'electricity';
    host.innerHTML = buildLabSection(E1_LAB_DEF) + buildLabSection(E2_LAB_DEF) + buildLabSection(E3_LAB_DEF) + buildLabSection(E4_LAB_DEF) + buildLabSection(E5_LAB_DEF) + buildLabSection(E6_LAB_DEF);
    return host;
  },
  init(host) {
    canvases.e1 = $('ce1');
    canvases.e2 = $('ce2');
    canvases.e3 = $('ce3');
    canvases.e4 = $('ce4');
    canvases.e5 = $('ce5');
    canvases.e6 = $('ce6');
    hydrateDeclaredHost(host);
    const lblA = host.querySelector('.e1-geom .ctrl-name');
    if (lblA) lblA.id = 'le1aText';
    const lblVin = host.querySelector('.e6-vin .ctrl-name');
    if (lblVin) lblVin.id = 'le6vinText';
    const lblR1 = host.querySelector('.e6-r1 .ctrl-name');
    if (lblR1) lblR1.id = 'le6r1Text';
    bindElecControls();
    syncE1Controls();
    syncE2Controls();
    syncE3Controls();
    syncE4Controls();
    syncE5Controls();
    syncE6Controls();
  },
  upd: updElec,
  renderEquations: renderElecEquations,
  refreshDynDefault: refreshElecDynDefault,
  stepSprings: stepElecSprings,
  syncLang: syncElecLang
});
