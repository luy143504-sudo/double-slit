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
import {
  bindElecControls,
  refreshElecDynDefault,
  renderElecEquations,
  stepElecSprings,
  syncE1Controls,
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
drawers.e1 = de1;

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

const ELEC_TABS = [
  { id: 'e1', code: '9.1', labelEn: 'Current', labelZh: '电流与漂移', brandPath: GLYPH },
  {
    id: 'e2', code: '9.2', labelEn: 'Power & p.d.', labelZh: '电势差与功率',
    brandPath: GLYPH,
    summaryEn: 'Energy transfer per unit charge through a component and electrical power dissipation across series and parallel loads.',
    summaryZh: '从单位电荷能量转换角度对比电势差 V = W/Q，交互观察串并联支路的电功率分配差异。',
    outcomesEn: [
      'Define potential difference (p.d.) as energy transferred per unit charge (V = W / Q)',
      'Recall and use P = VI, P = I²R, and P = V² / R'
    ],
    outcomesZh: [
      '理解电势差（p.d.）为单位电荷通过元件时转化的电能（V = W / Q）',
      '掌握并选用功率公式 P = VI = I²R = V²/R 分析负载热耗散'
    ],
    viewsEn: ['Energy Transfer View', 'Series vs Parallel Power'],
    viewsZh: ['电能转换视图', '串联 / 并联功率对比'],
    equations: ['V = W / Q', 'P = VI = I²R = V² / R']
  },
  {
    id: 'e3', code: '9.3', labelEn: 'I–V & ρL/A', labelZh: 'I–V 与电阻率',
    brandPath: GLYPH,
    summaryEn: 'Real-time I–V characteristic tracer for metallic conductors, filament lamps, and semiconductor diodes alongside resistivity R = ρL/A and LDR/NTC sensors.',
    summaryZh: '交互测绘恒温金属、白炽灯丝（温度升高晶格振动加剧）与二极管 I–V 曲线，配合电阻率 R = ρL/A 及 LDR/NTC 特性实验。',
    outcomesEn: [
      "Sketch and explain I–V curves: ohmic metal, filament lamp (hot lattice ions), semiconductor diode",
      'State Ohm’s law and define resistance R = V / I',
      'Use R = ρL / A and describe LDR (light ↑ ⇒ R ↓) and NTC thermistor (temp ↑ ⇒ R ↓)'
    ],
    outcomesZh: [
      '绘制并解释恒温金属导体、白炽灯丝（升温导致离子振动阻碍电子）与二极管的 I–V 曲线',
      '陈述欧姆定律并理解电阻定义 R = V / I（注意并非仅指图像斜率）',
      '应用电阻率公式 R = ρL/A，并掌握光敏电阻（LDR）与 NTC 热敏电阻阻值变化规律'
    ],
    viewsEn: ['I–V Characteristic Curve', 'Resistivity Wire R = ρL/A', 'LDR & NTC Sensors'],
    viewsZh: ['I–V 特性曲线仪', '电阻率几何台 (R = ρL/A)', 'LDR 与 NTC 敏感元件'],
    equations: ['V = IR', 'R = ρL / A']
  },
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
  subEn: 'Topic 9 & 10 · 9.1 Live · 5 Planned',
  subZh: 'Topic 9–10 · 9.1 已上线 · 5 规划中',
  accentRGB: [234, 88, 12],
  glyphPath: GLYPH,
  tabs: ELEC_TABS,
  mount() {
    const host = document.createElement('div');
    host.className = 'unit-host';
    host.dataset.unitHost = 'electricity';
    host.innerHTML = buildLabSection(E1_LAB_DEF) + ELEC_TABS.slice(1).map(t => renderBlueprintSectionHtml(t, false)).join('');
    bindBlueprintReturns(host);
    return host;
  },
  init(host) {
    canvases.e1 = $('ce1');
    hydrateDeclaredHost(host);
    const lblA = host.querySelector('label[for="se1a"], .e1-geom .ctrl-name');
    if (lblA) lblA.id = 'le1aText';
    bindElecControls();
    syncE1Controls();
  },
  upd: updElec,
  renderEquations: renderElecEquations,
  refreshDynDefault: refreshElecDynDefault,
  stepSprings: stepElecSprings,
  syncLang: syncElecLang
});
