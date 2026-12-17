/* ==========================================================================
   CIE AS Physics (9702, Topic 11) — Particle Physics Configuration
   Strictly AS Level (no strangeness/lepton numbers, no half-life/E=mc^2)
   ========================================================================== */

export const ELEMENTS = [
  '?', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne',
  'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca',
  'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn',
  'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr', 'Rb', 'Sr', 'Y', 'Zr',
  'Nb', 'Mo', 'Tc', 'Ru', 'Rh', 'Pd', 'Ag', 'Cd', 'In', 'Sn',
  'Sb', 'Te', 'I', 'Xe', 'Cs', 'Ba', 'La', 'Ce', 'Pr', 'Nd',
  'Pm', 'Sm', 'Eu', 'Gd', 'Tb', 'Dy', 'Ho', 'Er', 'Tm', 'Yb',
  'Lu', 'Hf', 'Ta', 'W', 'Re', 'Os', 'Ir', 'Pt', 'Au', 'Hg',
  'Tl', 'Pb', 'Bi', 'Po', 'At', 'Rn', 'Fr', 'Ra', 'Ac', 'Th',
  'Pa', 'U', 'Np', 'Pu'
];

export const QUARK_FLAVOURS = [
  { sym: 'u', antiSym: 'ū', nameEn: 'Up', nameZh: '上夸克 (u)', qNum: 2, qStr: '+⅔ e', antiQStr: '−⅔ e', col: '#38bdf8' },
  { sym: 'd', antiSym: 'd̄', nameEn: 'Down', nameZh: '下夸克 (d)', qNum: -1, qStr: '−⅓ e', antiQStr: '+⅓ e', col: '#f59e0b' },
  { sym: 's', antiSym: 's̄', nameEn: 'Strange', nameZh: '奇夸克 (s)', qNum: -1, qStr: '−⅓ e', antiQStr: '+⅓ e', col: '#34d399' },
  { sym: 'c', antiSym: 'c̄', nameEn: 'Charm', nameZh: '粲夸克 (c)', qNum: 2, qStr: '+⅔ e', antiQStr: '−⅔ e', col: '#a78bfa' },
  { sym: 't', antiSym: 't̄', nameEn: 'Top', nameZh: '顶夸克 (t)', qNum: 2, qStr: '+⅔ e', antiQStr: '−⅔ e', col: '#fb7185' },
  { sym: 'b', antiSym: 'b̄', nameEn: 'Bottom', nameZh: '底夸克 (b)', qNum: -1, qStr: '−⅓ e', antiQStr: '+⅓ e', col: '#2dd4bf' }
];

export const BUILDER_QUARKS = QUARK_FLAVOURS.slice(0, 3);
export const BUILDER_ANTI = BUILDER_QUARKS.map(q => ({
  sym: q.antiSym,
  nameEn: `Anti-${q.nameEn.toLowerCase()}`,
  nameZh: `反${q.nameZh.replace(/\s*\(.+\)/, '')} (${q.antiSym})`,
  qNum: -q.qNum,
  qStr: q.antiQStr,
  col: q.col
}));

export const PART_STATE_DEFAULTS = {
  p1Mode: 'a',        // scatter: 'a'=Beam Shower, 'b'=Single Probe, 'c'=vs Plum Pudding | decay: 'a'=α, 'b'=β⁻, 'c'=β⁺ | spectrum: 'a'=Both, 'b'=α only, 'c'=β only
  viewP1: 'scatter',  // 'scatter' | 'decay' | 'spectrum'
  p1B: 18,            // Impact parameter b (0..80 fm)
  p1E: 5.5,           // Alpha kinetic energy or max decay E (2.0..9.0 MeV)
  p1Z: 79,            // Target/parent proton number Z (6..92)
  p1A: 197,           // Parent nucleon number A (12..238)
  p1Split: 0.55,      // Electron share E_beta / E_max (0.05..0.95)
  p2Mode: 'a',        // builder: 'a'=Baryon qqq, 'b'=Meson qq̄ | beta: 'a'=β⁻ (d→u), 'b'=β⁺ (u→d) | table: 'a'=6 Quarks, 'b'=Leptons vs Hadrons
  viewP2: 'builder',  // 'builder' | 'beta' | 'table'
  p2Q1: 0,            // Slot 1 quark idx (0=u, 1=d, 2=s)
  p2Q2: 0,            // Slot 2 quark idx (0=u, 1=d, 2=s) or antiquark in Meson
  p2Q3: 1,            // Slot 3 quark idx (0=u, 1=d, 2=s)
  p2Prog: 0.0         // Beta quark transition progress (0..1)
};

export const PART_SPRING_SEEDS = [
  ['p1B', 18],
  ['p1E', 5.5],
  ['p1Z', 79],
  ['p1A', 197],
  ['p1Split', 0.55],
  ['p2Prog', 0.0]
];

export const PART_SLIDER_HUD_LINKS = {
  sp1b: ['rp1ang', 'rp1rmin', 'rp1aux'],
  sp1e: ['rp1ang', 'rp1rmin', 'rp1aux'],
  sp1z: ['rp1ang', 'rp1rmin', 'rp1z', 'rp1aux'],
  sp1a: ['rp1ang', 'rp1rmin', 'rp1z', 'rp1aux'],
  sp1split: ['rp1ang', 'rp1rmin', 'rp1z', 'rp1aux'],
  sp2q1: ['rp2q', 'rp2cls', 'rp2id', 'rp2aux'],
  sp2q2: ['rp2q', 'rp2cls', 'rp2id', 'rp2aux'],
  sp2q3: ['rp2q', 'rp2cls', 'rp2id', 'rp2aux'],
  sp2prog: ['rp2q', 'rp2cls', 'rp2id', 'rp2aux']
};

export const PART_EQ_VAR_META = {
  sp1b: { key: 'p1B', sens: 0.35, parse: v => Math.round(v) },
  sp1e: { key: 'p1E', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  sp1z: { key: 'p1Z', sens: 0.3, parse: v => Math.round(v) },
  sp1a: { key: 'p1A', sens: 0.5, parse: v => Math.round(v) },
  sp1split: { key: 'p1Split', sens: 0.005, parse: v => Math.round(v * 20) / 20 },
  sp2q1: { key: 'p2Q1', sens: 0.02, parse: v => Math.max(0, Math.min(2, Math.round(v))) },
  sp2q2: { key: 'p2Q2', sens: 0.02, parse: v => Math.max(0, Math.min(2, Math.round(v))) },
  sp2q3: { key: 'p2Q3', sens: 0.02, parse: v => Math.max(0, Math.min(2, Math.round(v))) },
  sp2prog: { key: 'p2Prog', sens: 0.006, parse: v => Math.round(v * 20) / 20 }
};

export const PART_I18N_EN = {
  p1BtnBeam: 'Beam Shower',
  p1BtnProbe: 'Single α Probe',
  p1BtnPlum: 'vs Plum Pudding',
  p1BtnAlpha: 'α Decay',
  p1BtnBetaM: 'β⁻ Decay',
  p1BtnBetaP: 'β⁺ Decay',
  p1BtnBoth: 'α vs β',
  p1BtnSpecA: 'β⁻ + ν̄ₑ',
  p1BtnSpecB: 'β⁺ + νₑ',
  vP1Scat: 'α-Scattering Gold Foil',
  vP1Dec: 'Nuclide & Decay Balancer',
  vP1Spec: 'α vs β Energy Spectrum',
  p1LblB: 'Impact param b',
  p1LblE: 'Kinetic energy E',
  p1LblEmax: 'Total decay E_total',
  p1LblZ: 'Proton number Z',
  p1LblA: 'Nucleon number A',
  p1LblSplit: 'β share E_β / E_total',
  p1RoTheta: 'Deflection θ',
  p1RoRmin: 'Closest r_min',
  p1RoZ: 'Nucleus Charge',
  p1RoVerdict: 'Evidence',
  p1RoEmit: 'Emitted Particle',
  p1RoDau: 'Daughter Nuclide',
  p1RoN: 'Neutrons N = A−Z',
  p1RoCons: 'A & Z Balance',
  p1RoEbeta: 'Electron E_β',
  p1RoEbetaM: 'β⁻ Energy E_β',
  p1RoEbetaP: 'β⁺ Energy E_β',
  p1RoEnu: 'Neutrino E_ν',
  p1RoEnuAnti: 'Antineutrino E_ν̄',
  p1RoEnuPos: 'Neutrino E_ν',
  p1RoPeak: 'Total Energy',
  p1RoSpeed: 'β Speed',
  p1RoSpecType: 'Distribution',
  p1DynScat: 'Most α pass straight through; rare large deflections prove a small, dense + nucleus · Drag b',
  p1DynPlum: 'Plum pudding model predicted < 1° deflection — Rutherford backscattering > 90° disproved it',
  p1DynDec: 'Nucleon number A & proton number/charge Z are strictly conserved · γ changes neither',
  p1DynSpec: 'Constant E_total shared by β⁻ & ν̄ₑ — varying β⁻ speeds · Drag plot',
  p1DynSpecP: 'Constant E_total shared by β⁺ & νₑ — varying β⁺ speeds · Drag plot',
  p2BtnBar: 'Baryon (qqq)',
  p2BtnMes: 'Meson (q q̄)',
  p2BtnBm: 'β⁻ (d → u)',
  p2BtnBp: 'β⁺ (u → d)',
  p2BtnQuarks: '6 Quark Flavours',
  p2BtnClasses: 'Leptons vs Hadrons',
  vP2Build: 'Quark Hadron Builder',
  vP2Beta: 'β⁻ / β⁺ Quark Flip',
  vP2Table: 'Quarks & Leptons Library',
  p2LblQ1: 'Quark slot 1',
  p2LblQ2: 'Quark slot 2',
  p2LblQ2Anti: 'Antiquark slot q̄',
  p2LblQ3: 'Quark slot 3',
  p2LblProg: 'Transition progress',
  p2RoQ: 'Total Charge',
  p2RoCls: 'Particle Class',
  p2RoId: 'Identification',
  p2RoSum: 'Quark Sum',
  p2RoParent: 'Initial Baryon',
  p2RoDau: 'Final Baryon',
  p2RoLept: 'Emitted Leptons',
  p2RoFlip: 'Quark Change',
  p2RoCount: 'Catalogue',
  p2RoRule: 'Strong Force',
  p2RoProps: 'Syllabus Scope',
  p2RoFund: 'Fundamental?',
  p2DynBuild: 'Click any quark orb on canvas or adjust sliders · Combine u, d, s & antiquarks',
  p2DynBetaM: 'β⁻ decay: neutron (udd) → proton (uud) via d → u + β⁻ + ν̄ₑ · Charge conserved',
  p2DynBetaP: 'β⁺ decay: proton (uud) → neutron (udd) via u → d + β⁺ + νₑ · Charge conserved',
  p2DynTable: 'Click any card to inspect quark charges or lepton/hadron rules'
};

export const PART_I18N_ZH = {
  p1BtnBeam: '平行 α 束散射',
  p1BtnProbe: '单粒子偏转角',
  p1BtnPlum: '对比枣糕模型',
  p1BtnAlpha: 'α 衰变',
  p1BtnBetaM: 'β⁻ 衰变',
  p1BtnBetaP: 'β⁺ 衰变',
  p1BtnBoth: 'α 与 β 对比',
  p1BtnSpecA: 'β⁻ + 反中微子',
  p1BtnSpecB: 'β⁺ + 中微子',
  vP1Scat: 'α 粒子金箔散射仪',
  vP1Dec: '核素符号与衰变配平',
  vP1Spec: 'α 离散 vs β 连续能谱',
  p1LblB: '瞄准距 b',
  p1LblE: '入射动能 E',
  p1LblEmax: '衰变总能 E_total',
  p1LblZ: '质子数 Z',
  p1LblA: '核子数 A',
  p1LblSplit: 'β 能量分配 E_β/E_total',
  p1RoTheta: '散射偏转角 θ',
  p1RoRmin: '最近接近距离 r_min',
  p1RoZ: '靶核电荷',
  p1RoVerdict: '实验结论',
  p1RoEmit: '释放粒子',
  p1RoDau: '子核符号',
  p1RoN: '中子数 N = A−Z',
  p1RoCons: '守恒校验',
  p1RoEbeta: 'β 粒子动能 E_β',
  p1RoEbetaM: 'β⁻ 动能 E_β',
  p1RoEbetaP: 'β⁺ 动能 E_β',
  p1RoEnu: '中微子带走 E_ν',
  p1RoEnuAnti: '反中微子 E_ν̄',
  p1RoEnuPos: '中微子 E_ν',
  p1RoPeak: '释放总能量',
  p1RoSpeed: 'β 相对速率',
  p1RoSpecType: '能谱类型',
  p1DynScat: '绝大多数直穿（原子极空旷），极少数大角度弹回（小而致密的正电核）· 可上下拖动 b',
  p1DynPlum: '汤姆孙枣糕模型预言偏转角 < 1°，卢瑟福 > 90° 大角度反散射彻底推翻了它',
  p1DynDec: '任何核衰变前后核子数 A 与质子/电荷数 Z 严格守恒 · γ 辐射不改变 A 与 Z',
  p1DynSpec: '每次衰变释放总能恒定，β⁻ 与反中微子 ν̄ₑ 随机分摊能量导致速率各异 · 可拖动图像',
  p1DynSpecP: 'β⁺ 衰变总能恒定，由 β⁺ 与中微子 νₑ 共同分摊：E_β 越高，速率越快、E_ν 越小',
  p2BtnBar: '重子 (qqq)',
  p2BtnMes: '介子 (q q̄)',
  p2BtnBm: 'β⁻ (d → u)',
  p2BtnBp: 'β⁺ (u → d)',
  p2BtnQuarks: '六味夸克与反夸克',
  p2BtnClasses: '轻子 vs 强子分类',
  vP2Build: '强子夸克拼装器',
  vP2Beta: 'β 衰变夸克味变',
  vP2Table: '基本粒子考纲图鉴',
  p2LblQ1: '夸克槽位 1',
  p2LblQ2: '夸克槽位 2',
  p2LblQ2Anti: '反夸克槽位 q̄',
  p2LblQ3: '夸克槽位 3',
  p2LblProg: '衰变演化进度',
  p2RoQ: '强子总电荷',
  p2RoCls: '强子类别',
  p2RoId: '识别粒子',
  p2RoSum: '电荷累加式',
  p2RoParent: '衰变前重子',
  p2RoDau: '衰变后重子',
  p2RoLept: '释放轻子',
  p2RoFlip: '夸克变化',
  p2RoCount: '考纲分类',
  p2RoRule: '强相互作用',
  p2RoProps: '9702 考纲范围',
  p2RoFund: '是否基本粒子',
  p2DynBuild: '点击画布中任意夸克球或拖动滑块切换 u / d / s，实时验证分数电荷叠加',
  p2DynBetaM: 'β⁻ 衰变本质：中子(udd) 中一个 d → u，变为质子(uud) 并放出 β⁻ 与反中微子 ν̄ₑ',
  p2DynBetaP: 'β⁺ 衰变本质：质子(uud) 中一个 u → d，变为中子(udd) 并放出 β⁺ 与中微子 νₑ',
  p2DynTable: '点击任意粒子卡片查看 9702 AS 夸克电荷或轻子/强子考点属性'
};

export const PART_PRESETS = {
  p1: [
    {
      en: 'Gold Foil Backscatter', zh: '金箔大角度反散射',
      sub: 'Z = 79, b = 6 fm ⇒ θ > 130°', subZh: '小瞄准距触发强库仑弹回',
      modeBox: 'p1Modes', mode: 'b',
      viewBox: 'vP1Modes', view: 'scatter',
      vals: { p1B: ['sp1b', 6], p1E: ['sp1e', 5.5], p1Z: ['sp1z', 79] }
    },
    {
      en: 'Plum Pudding vs Nuclear', zh: '枣糕模型 vs 核式结构',
      sub: 'Compare < 1° vs > 90° tracks', subZh: '虚线直穿对比真实双曲线弹回',
      modeBox: 'p1Modes', mode: 'c',
      viewBox: 'vP1Modes', view: 'scatter',
      vals: { p1B: ['sp1b', 16], p1E: ['sp1e', 5.5], p1Z: ['sp1z', 79] }
    },
    {
      en: 'Radium-226 α Decay', zh: '镭-226 α 衰变配平',
      sub: '²²⁶₈₈Ra → ²²²₈₆Rn + ⁴₂α', subZh: '核子数减 4 · 质子数减 2',
      modeBox: 'p1Modes', mode: 'a',
      viewBox: 'vP1Modes', view: 'decay',
      vals: { p1A: ['sp1a', 226], p1Z: ['sp1z', 88] }
    },
    {
      en: 'Continuous β + ν Spectrum', zh: 'β 连续能谱与中微子',
      sub: 'E_β + E_ν = E_total constant', subZh: 'β 与反中微子共享总衰变能',
      modeBox: 'p1Modes', mode: 'b',
      viewBox: 'vP1Modes', view: 'spectrum',
      vals: { p1E: ['sp1e', 6.0], p1Split: ['sp1split', 0.40] }
    }
  ],
  p2: [
    {
      en: 'Proton (uud · +1e)', zh: '质子构成 (uud · +1e)',
      sub: '+⅔ + ⅔ − ⅓ = +1e · Baryon', subZh: '两上一下夸克合成 +1e 重子',
      modeBox: 'p2Modes', mode: 'a',
      viewBox: 'vP2Modes', view: 'builder',
      vals: { p2Q1: ['sp2q1', 0], p2Q2: ['sp2q2', 0], p2Q3: ['sp2q3', 1] }
    },
    {
      en: 'Neutron (udd · 0)', zh: '中子构成 (udd · 电中性)',
      sub: '+⅔ − ⅓ − ⅓ = 0 · Baryon', subZh: '一上两下夸克净电荷为零',
      modeBox: 'p2Modes', mode: 'a',
      viewBox: 'vP2Modes', view: 'builder',
      vals: { p2Q1: ['sp2q1', 0], p2Q2: ['sp2q2', 1], p2Q3: ['sp2q3', 1] }
    },
    {
      en: 'Pion π⁺ (u d̄ · +1e)', zh: '正 π 介子 (u d̄ · +1e)',
      sub: 'Meson = quark + antiquark', subZh: '介子由 1 个夸克 + 1 个反夸克组成',
      modeBox: 'p2Modes', mode: 'b',
      viewBox: 'vP2Modes', view: 'builder',
      vals: { p2Q1: ['sp2q1', 0], p2Q2: ['sp2q2', 1] }
    },
    {
      en: 'β⁻ Quark Flip (d → u)', zh: 'β⁻ 衰变夸克味变 (d→u)',
      sub: 'udd → uud + β⁻ + ν̄ₑ', subZh: '中子内下夸克转化为上夸克',
      modeBox: 'p2Modes', mode: 'a',
      viewBox: 'vP2Modes', view: 'beta',
      vals: { p2Prog: ['sp2prog', 0.65] }
    }
  ]
};
