/* ==========================================================================
   Unit Registration: CIE AS Physics (9702, 2025–2027) Topic 9 & 10 — Electricity
   ========================================================================== */

import { registerUnit } from '../../core/registry.js';
import { registerUnitVisuals } from '../../core/theme.js';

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

registerUnitVisuals({
  accents: ACCENTS,
  chapters: CHAPTERS,
  brandPaths: { e1: GLYPH, e2: GLYPH, e3: GLYPH, e4: GLYPH, e5: GLYPH, e6: GLYPH }
});

export const electricityUnit = registerUnit({
  id: 'electricity',
  status: 'next',
  nameEn: 'Electricity & D.C. Circuits',
  nameZh: '电学与直流电路',
  brandEn: 'Circuits Studio',
  brandZh: '电学与电路实验室',
  codeLabelEn: 'CIE 9702 · T9–10',
  codeLabelZh: 'CIE 9702 · T9–10',
  subEn: 'Topic 9 & 10 · 6 Planned Labs',
  subZh: 'Topic 9–10 · 6 组规划实验',
  accentRGB: [234, 88, 12],
  glyphPath: GLYPH,
  tabs: [
    {
      id: 'e1', code: '9.1', labelEn: 'Current', labelZh: '电流与漂移',
      brandPath: GLYPH,
      summaryEn: 'Microscopic charge-carrier flow model connecting macroscopic current I with carrier density n, area A, drift speed v, and quantised charge q.',
      summaryZh: '微观载流子定向漂移模型：将宏观电流 I 与截面积 A、数密度 n、漂移速度 v 及量子化电荷 q 建立实时定量联动。',
      outcomesEn: [
        'Electric current as a flow of charge carriers; charge on carriers is quantised (multiples of e)',
        'Recall and use Q = It',
        'Use I = Anvq for a current-carrying conductor'
      ],
      outcomesZh: [
        '理解电流是电荷载流子的流动，且载流子电荷量是量子化的（元电荷 e 的整数倍）',
        '掌握并应用电荷量公式 Q = It',
        '运用微观漂移公式 I = Anvq 分析不同截面与材料导体'
      ],
      viewsEn: ['Charge Drift Tube', 'Step-Section Wire (A₁ → A₂)'],
      viewsZh: ['载流子漂移管模型', '变截面串联导体 (A₁ → A₂)'],
      equations: ['Q = It', 'I = A n v q']
    },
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
  ]
});
