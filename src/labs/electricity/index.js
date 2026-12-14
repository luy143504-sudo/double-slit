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
import { bindBlueprintReturns, renderBlueprintSectionHtml } from '../../ui/nav-switcher.js';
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
import {
  bindElecControls,
  refreshElecDynDefault,
  renderElecEquations,
  stepElecSprings,
  syncE1Controls,
  syncE2Controls,
  syncE3Controls,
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
drawers.e1 = de1;
drawers.e2 = de2;
drawers.e3 = de3;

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

const ELEC_TABS = [
  { id: 'e1', code: '9.1', labelEn: 'Current', labelZh: '电流与漂移', brandPath: GLYPH },
  { id: 'e2', code: '9.2', labelEn: 'Power & p.d.', labelZh: '电势差与功率', brandPath: GLYPH },
  { id: 'e3', code: '9.3', labelEn: 'I–V & ρL/A', labelZh: 'I–V 与电阻率', brandPath: GLYPH },
  {
    id: 'e4', code: '10.1', labelEn: 'e.m.f. & r', labelZh: '电动势与内阻',
    brandPath: GLYPH, sepBefore: true,
    summaryEn: 'Distinguish e.m.f. E from terminal p.d. V through energy conversion and trace the linear V–I graph to extract E and internal resistance r.',
    summaryZh: '从能量转化方向严格区分电动势 E 与端电压 V，拖动负载电阻实时绘出 V–I 直线并读取纵截距 E 与斜率 −r。',
    outcomesEn: [
      'Recall and use CIE 9702 standard circuit symbols and diagrams',
      'Distinguish e.m.f. vs p.d. via energy conversion direction',
      'Analyse internal resistance effect using E = V + Ir and E = I(R + r)'
    ],
    outcomesZh: [
      '识别并绘制 CIE 9702 标准电路符号与完整电路图',
      '从能量转化方向区分电动势（非电能→电能）与电势差（电能→其他能）',
      '结合 V–I 图像理解电池内阻对端电压的影响：E = V + Ir 与 V = E − Ir'
    ],
    viewsEn: ['Circuit & V–I Graph', 'CIE Symbol Reference'],
    viewsZh: ['内阻实验与 V–I 图像', 'CIE 9702 电路符号表'],
    equations: ['E = V + Ir', 'V = E − Ir', 'E = I(R + r)']
  },
  {
    id: 'e5', code: '10.2', labelEn: 'Kirchhoff', labelZh: '基尔霍夫定律',
    brandPath: GLYPH,
    summaryEn: 'Conservation of charge at circuit junctions and conservation of energy around closed loops, including step-by-step derivations of series and parallel resistance.',
    summaryZh: '直观可视化节点电荷守恒（第一定律）与闭合回路能量守恒（第二定律），并交互步进推导串联/并联等效电阻公式。',
    outcomesEn: [
      "Kirchhoff's 1st law (junction current sum = charge conservation)",
      "Kirchhoff's 2nd law (loop ΣE = ΣIR = energy conservation)",
      'Derive and use series R = ΣRᵢ and parallel 1/R = Σ(1/Rᵢ), plus simple multi-loop circuits'
    ],
    outcomesZh: [
      '掌握基尔霍夫第一定律（节点电流守恒，本质为电荷守恒）',
      '掌握基尔霍夫第二定律（闭合回路电动势之和等于电势降之和，本质为能量守恒）',
      '由基尔霍夫定律推导串/并联电阻公式，并求解简单多回路直流电路'
    ],
    viewsEn: ['Interactive Loop Solver', 'Series & Parallel Derivation'],
    viewsZh: ['双回路节点求解器', '串并联公式步进推导'],
    equations: ['Σ I_in = Σ I_out', 'Σ E = Σ V', '1/R = 1/R₁ + 1/R₂']
  },
  {
    id: 'e6', code: '10.3', labelEn: 'Dividers', labelZh: '分压与电位计',
    brandPath: GLYPH,
    summaryEn: 'Potential divider ratio control, automated LDR/NTC sensing output, and precision potentiometer wire balancing using a sensitive galvanometer null method.',
    summaryZh: '分压电路输出比例调节、LDR/NTC 环境传感控制输出，以及均匀电阻丝电位计配合灵敏电流计（Galvanometer）的零偏平衡比较实验。',
    outcomesEn: [
      'Understand the potential divider principle and ratio V_out = V_in · R₂ / (R₁ + R₂)',
      'Use thermistors (NTC) and LDRs in potential dividers for temperature/light control',
      'Use a potentiometer wire and galvanometer in null methods to compare potential differences'
    ],
    outcomesZh: [
      '掌握串联分压原理及公式 V_out = V_in · R₂ / (R₁ + R₂)',
      '解释热敏电阻（NTC）与光敏电阻（LDR）分压电路如何输出温控/光控信号电压',
      '理解均匀电阻丝电位计与灵敏电流计零偏法（Null Method）比较电势差的无分流优势'
    ],
    viewsEn: ['Potential Divider', 'LDR / NTC Sensor', 'Potentiometer Null Method'],
    viewsZh: ['基础分压电路', 'LDR / NTC 传感分压', '电位计与电流计零偏法'],
    equations: ['V_out = V_in · R₂ / (R₁ + R₂)', 'V₁ / V₂ = L₁ / L₂']
  }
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
  subEn: 'Topic 9 & 10 · 9.1–9.3 Live · 3 Planned',
  subZh: 'Topic 9–10 · 9.1–9.3 已上线 · 3 规划中',
  accentRGB: [234, 88, 12],
  glyphPath: GLYPH,
  tabs: ELEC_TABS,
  mount() {
    const host = document.createElement('div');
    host.className = 'unit-host';
    host.dataset.unitHost = 'electricity';
    host.innerHTML = buildLabSection(E1_LAB_DEF) + buildLabSection(E2_LAB_DEF) + buildLabSection(E3_LAB_DEF) + ELEC_TABS.slice(3).map(t => renderBlueprintSectionHtml(t, false)).join('');
    bindBlueprintReturns(host);
    return host;
  },
  init(host) {
    canvases.e1 = $('ce1');
    canvases.e2 = $('ce2');
    canvases.e3 = $('ce3');
    hydrateDeclaredHost(host);
    const lblA = host.querySelector('.e1-geom .ctrl-name');
    if (lblA) lblA.id = 'le1aText';
    bindElecControls();
    syncE1Controls();
    syncE2Controls();
    syncE3Controls();
  },
  upd: updElec,
  renderEquations: renderElecEquations,
  refreshDynDefault: refreshElecDynDefault,
  stepSprings: stepElecSprings,
  syncLang: syncElecLang
});
