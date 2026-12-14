/* ==========================================================================
   Unit Registration: CIE AS Physics (9702, 2025–2027) Topic 11 — Particle Physics
   ========================================================================== */

import { registerUnit } from '../../core/registry.js';
import { registerUnitVisuals } from '../../core/theme.js';

const GLYPH = 'M10 7a1 1 0 1 0 0 .01M3 7c0-2.5 3.1-4.5 7-4.5s7 2 7 4.5-3.1 4.5-7 4.5-7-2-7-4.5Z';

const ACCENTS = {
  p1: { light: [16, 185, 129], dark: [52, 211, 153] },
  p2: { light: [168, 85, 247], dark: [192, 132, 252] }
};

const CHAPTERS = {
  p1: { maj: '11', min: '1', en: 'Atoms, Nuclei & Radiation', enSub: 'α-Scattering & β Energy Spectra', zh: '原子核与放射衰变', zhSub: 'α 粒子散射 · 衰变方程与连续能谱' },
  p2: { maj: '11', min: '2', en: 'Fundamental Particles', enSub: 'Quarks, Hadrons & Beta Quark Flip', zh: '基本粒子与夸克模型', zhSub: 'u/d/s 电荷 · 质子中子夸克构成' }
};

registerUnitVisuals({
  accents: ACCENTS,
  chapters: CHAPTERS,
  brandPaths: { p1: GLYPH, p2: GLYPH }
});

export const particlesUnit = registerUnit({
  id: 'particles',
  status: 'planned',
  nameEn: 'Particle Physics',
  nameZh: '粒子与核物理',
  brandEn: 'Particles Studio',
  brandZh: '粒子与核物理实验室',
  codeLabelEn: 'CIE 9702 · T11',
  codeLabelZh: 'CIE 9702 · T11',
  subEn: 'Topic 11 · 2 Planned Labs',
  subZh: 'Topic 11 · 2 组规划实验',
  accentRGB: [16, 185, 129],
  glyphPath: GLYPH,
  tabs: [
    {
      id: 'p1', code: '11.1', labelEn: 'Nuclei & Decay', labelZh: '原子核与衰变', brandPath: GLYPH,
      summaryEn: 'Geiger–Marsden α-particle scattering evidence for a tiny dense nucleus, nuclide notation, and discrete α vs continuous β energy spectra revealing neutrino emission.',
      summaryZh: '卢瑟福 α 粒子金箔散射推导致密带正电小原子核、核素符号与守恒律，以及由 β 连续能谱引出中微子/反中微子。',
      outcomesEn: [
        'Infer small, dense, positively charged nucleus from α-particle scattering results',
        'Use nuclide notation ᴬ_Z X, unified atomic mass unit u, and nucleon/charge conservation',
        'Compare discrete α energy vs continuous β spectrum requiring electron (anti)neutrinos'
      ],
      outcomesZh: [
        '由 α 粒子散射极小比例大角度偏转推导原子核小而致密且带正电',
        '掌握核素符号 ᴬ_Z X、原子质量单位 u 及 α/β⁻/β⁺/γ 衰变中的核子数与电荷守恒',
        '解释 α 离散能谱与 β 连续能谱差异，并据此说明中微子（νₑ）/ 反中微子（ν̄ₑ）的存在'
      ],
      viewsEn: ['α-Scattering Gold Foil', 'α / β Energy Spectrum'],
      viewsZh: ['α 粒子金箔散射仪', 'α 离散能谱 vs β 连续谱'],
      equations: ['ᴬ_Z X → ᴬ⁻⁴_{Z−2} Y + ⁴_2 α', 'n → p + e⁻ + ν̄ₑ']
    },
    {
      id: 'p2', code: '11.2', labelEn: 'Quark Model', labelZh: '夸克模型', brandPath: GLYPH, sepBefore: true,
      summaryEn: 'Interactive hadron builder with the six quark flavours, charges of u/d/s and antiquarks, proton (uud) and neutron (udd) structure, and quark changes in β decay.',
      summaryZh: '交互拼装质子（uud）与中子（udd）的夸克构成，理解六味夸克与反夸克电荷，以及 β 衰变中的夸克味变。',
      outcomesEn: [
        'Six quark flavours (u, d, s, c, t, b) and quark/antiquark charges (+⅔e, −⅓e, …)',
        'Proton = uud (+1e) and Neutron = udd (0); baryons (qqq) & mesons (qq̄)',
        'Quark changes in β⁻ (d → u) and β⁺ (u → d) decay'
      ],
      outcomesZh: [
        '识记六味夸克（u, d, s, c, t, b）及其反夸克相反电荷（u 为 +2/3 e，d 与 s 为 −1/3 e）',
        '用夸克解释质子（uud）与中子（udd），以及重子（三夸克）与介子（夸克–反夸克对）',
        '描述 β⁻ 衰变（d → u）与 β⁺ 衰变（u → d）中的夸克转化与轻子数/电荷守恒'
      ],
      viewsEn: ['Quark Hadron Builder', 'β⁻ & β⁺ Quark Transition'],
      viewsZh: ['强子夸克拼装器', 'β 衰变夸克转化视图'],
      equations: ['p = uud (+e)', 'n = udd (0)', 'd → u + e⁻ + ν̄ₑ']
    }
  ]
});
