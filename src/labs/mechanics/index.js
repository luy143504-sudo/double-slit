/* ==========================================================================
   Unit Registration: CIE AS Physics (9702, 2025–2027) Topics 1–6 — Mechanics
   ========================================================================== */

import { registerUnit } from '../../core/registry.js';
import { registerUnitVisuals } from '../../core/theme.js';

const GLYPH = 'M2 11.5C6.5 2 12 2 18 11.5';

const ACCENTS = {
  k1: { light: [2, 132, 199], dark: [56, 189, 248] },
  k2: { light: [16, 185, 129], dark: [52, 211, 153] },
  k3: { light: [245, 158, 11], dark: [251, 191, 36] },
  k4: { light: [14, 165, 233], dark: [56, 189, 248] },
  k5: { light: [139, 92, 246], dark: [167, 139, 250] },
  k6: { light: [244, 63, 94], dark: [251, 113, 133] }
};

const CHAPTERS = {
  k1: { maj: '2', min: '1', en: 'Kinematics & Projectiles', enSub: 'SUVAT Graphs & 2D Motion', zh: '运动学图像与抛体', zhSub: 's–t/v–t 图 · SUVAT · 平抛斜抛' },
  k2: { maj: '3', min: '1', en: 'Momentum & Collisions', enSub: 'Drag, Terminal Velocity & Impulse', zh: '动量守恒与碰撞', zhSub: '流体阻力 · 终端速度 · 弹性碰撞' },
  k3: { maj: '4', min: '1', en: 'Equilibrium & Moments', enSub: 'Torque of Couple & Vector Triangle', zh: '力矩与共面力平衡', zhSub: '力偶矩 · 力平衡三角形' },
  k4: { maj: '4', min: '3', en: 'Pressure & Upthrust', enSub: 'Hydrostatic p = ρgh & Buoyancy', zh: '流体压强与浮力', zhSub: 'p = ρgh 推导液体浮力' },
  k5: { maj: '5', min: '1', en: 'Work, Energy & Power', enSub: 'E_k, ΔE_p, P = Fv & Efficiency', zh: '功、机械能与功率', zhSub: '动能重力势能 · P = Fv · 效率' },
  k6: { maj: '6', min: '1', en: 'Deformation of Solids', enSub: 'Hooke, Young Modulus & Stress–Strain', zh: '固体形变与杨氏模量', zhSub: '胡克定律 · 韧性/脆性/高分子曲线' }
};

registerUnitVisuals({
  accents: ACCENTS,
  chapters: CHAPTERS,
  brandPaths: { k1: GLYPH, k2: GLYPH, k3: GLYPH, k4: GLYPH, k5: GLYPH, k6: GLYPH }
});

export const mechanicsUnit = registerUnit({
  id: 'mechanics',
  status: 'planned',
  nameEn: 'Mechanics & Materials',
  nameZh: '力学与固体材料',
  brandEn: 'Mechanics Studio',
  brandZh: 'AS 力学与材料实验室',
  codeLabelEn: 'CIE 9702 · T1–6',
  codeLabelZh: 'CIE 9702 · T1–6',
  subEn: 'Topic 1–6 · 6 Planned Labs',
  subZh: 'Topic 1–6 · 6 组规划实验',
  accentRGB: [2, 132, 199],
  glyphPath: GLYPH,
  tabs: [
    {
      id: 'k1', code: '2.1', labelEn: 'Kinematics', labelZh: '运动与抛体', brandPath: GLYPH,
      summaryEn: 'Displacement–time and velocity–time graph slopes/areas, uniform acceleration SUVAT equations, and 2D projectile component decomposition.',
      summaryZh: 's–t / v–t 运动图像斜率与面积含义、SUVAT 匀加速直线运动与斜抛运动水平/竖直分量独立分解。',
      outcomesEn: ['Gradient of s–t & v–t graphs; area under v–t graph', 'Derive and apply SUVAT equations', 'Resolve projectile motion into horizontal and vertical components'],
      outcomesZh: ['由 s–t 与 v–t 图像斜率及面积求速度、加速度与位移', '推导并运用 SUVAT 匀加速运动公式', '将抛体运动正交分解为匀速水平分量与自由落体竖直分量'],
      viewsEn: ['s–t / v–t / a–t Linked', 'Projectile Trajectory'],
      viewsZh: ['三联运动图像', '二维抛体轨迹仪'],
      equations: ['v = u + at', 's = ut + ½at²', 'v² = u² + 2as']
    },
    {
      id: 'k2', code: '3.1', labelEn: 'Dynamics', labelZh: '动量与碰撞', brandPath: GLYPH,
      summaryEn: 'Newton’s laws via rate of change of momentum, motion with fluid drag reaching terminal velocity, and 1D elastic/inelastic collisions.',
      summaryZh: '从动量变化率理解牛顿第二定律、流体阻力下落达到终端速度的过程，以及一维弹性/非弹性碰撞守恒分析。',
      outcomesEn: ['Define p = mv and F = Δp / Δt', 'Explain terminal velocity with air/fluid drag', 'Conservation of momentum; distinguish elastic vs inelastic collisions'],
      outcomesZh: ['理解动量 p = mv 与 F = Δp/Δt', '分析物体在流体阻力作用下趋近终端速度的受力演变', '运用动量守恒区分一维弹性碰撞与非弹性碰撞'],
      viewsEn: ['1D Collision Bench', 'Terminal Velocity Fall'],
      viewsZh: ['一维气垫导轨碰撞台', '流体阻力与终端速度'],
      equations: ['p = mv', 'F = Δp / Δt', 'm₁u₁ + m₂u₂ = m₁v₁ + m₂v₂']
    },
    {
      id: 'k3', code: '4.1', labelEn: 'Equilibrium', labelZh: '力矩与平衡', brandPath: GLYPH,
      summaryEn: 'Principle of moments, torque of a couple, centre of gravity, and closed vector triangle verification for three coplanar forces.',
      summaryZh: '力矩平衡原理、力偶矩、重心与三共面力闭合矢量三角形实时验证。',
      outcomesEn: ['Moment of a force and torque of a couple', 'Conditions for equilibrium (ΣF = 0 and ΣM = 0)', 'Represent three coplanar forces in equilibrium using a closed vector triangle'],
      outcomesZh: ['掌握单力力矩与力偶矩定义（F × d）', '理解刚体静力平衡双条件：合力为零且合力矩为零', '使用闭合矢量三角形作图分析三共面力平衡'],
      viewsEn: ['Beam Balance Bench', '3-Force Vector Triangle'],
      viewsZh: ['杠杆与力偶平衡台', '三力平衡矢量三角形'],
      equations: ['M = F d', 'Σ M_cw = Σ M_acw']
    },
    {
      id: 'k4', code: '4.3', labelEn: 'Fluids', labelZh: '压强与浮力', brandPath: GLYPH, sepBefore: true,
      summaryEn: 'Density and hydrostatic pressure p = ρgh derivation, directly showing how bottom-minus-top pressure difference creates upthrust.',
      summaryZh: '密度、液体静压强公式 p = ρgh 推导，并直观展示柱体上下表面压强差如何产生向上的浮力（Upthrust）。',
      outcomesEn: ['Define ρ = m / V and p = F / A', 'Derive and apply Δp = ρgΔh', 'Understand upthrust from hydrostatic pressure difference across submerged object'],
      outcomesZh: ['定义密度与压强，并推导液体静压强公式 Δp = ρgΔh', '从浸没物体上下表面的静水压强差推导并计算浮力（Upthrust）'],
      viewsEn: ['Hydrostatic Pressure Column', 'Pressure-Diff Upthrust'],
      viewsZh: ['静水压强深度计', '上下压差浮力模型'],
      equations: ['Δp = ρ g Δh', 'F_u = ρ g V_disp']
    },
    {
      id: 'k5', code: '5.1', labelEn: 'Work & Power', labelZh: '功与能量', brandPath: GLYPH,
      summaryEn: 'Mechanical work done W = Fs cos θ, kinetic and gravitational potential energy bar exchange, motive power P = Fv, and efficiency.',
      summaryZh: '斜拉力做功 W = Fs cos θ、动能与重力势能实时能量柱转换、机车牵引功率 P = Fv 与系统效率。',
      outcomesEn: ['Work done W = Fs cos θ; E_k = ½mv² and ΔE_p = mgΔh', 'Derive and apply P = W / t = Fv', 'Efficiency = useful output / total input'],
      outcomesZh: ['应用做功公式 W = Fs cos θ 及机械能转化 ΔE_p = mgΔh、E_k = ½mv²', '理解并应用瞬时功率公式 P = Fv 与能量转化效率'],
      viewsEn: ['Inclined Plane Energy Bar', 'Power P = Fv'],
      viewsZh: ['斜面能量柱转换', '恒功率加速 (P = Fv)'],
      equations: ['W = F s cos θ', 'E_k = ½mv², ΔE_p = mgΔh', 'P = F v']
    },
    {
      id: 'k6', code: '6.1', labelEn: 'Materials', labelZh: '固体与杨氏模量', brandPath: GLYPH,
      summaryEn: 'Hooke’s law F = kx, elastic strain energy under the F–x graph, Young modulus E = σ/ε wire experiment, and ductile/brittle/polymer curves.',
      summaryZh: '胡克定律与弹性势能面积、长金属丝杨氏模量测定，以及韧性金属、脆性玻璃与聚合物应力–应变曲线对比。',
      outcomesEn: ["Hooke's law F = kx and elastic potential energy E = ½Fx = ½kx²", 'Tensile stress σ = F/A, strain ε = x/L, Young modulus E = σ/ε', 'Compare ductile, brittle, and polymeric stress–strain behaviour'],
      outcomesZh: ['掌握胡克定律 F = kx 与 F–x 图像下面积等于弹性势能 ½Fx', '计算拉应力、拉应变与杨氏模量 E = σ/ε，并理解金属丝测量实验', '辨识韧性（Ductile）、脆性（Brittle）与高分子材料的曲线特征'],
      viewsEn: ['Wire Young Modulus Bench', 'Stress–Strain Library'],
      viewsZh: ['金属丝杨氏模量台', '三类材料应力–应变图谱'],
      equations: ['F = k x, E_p = ½ F x', 'E = σ / ε = (FL) / (Ax)']
    }
  ]
});
