/* ==========================================================================
   CIE AS Physics (9702, Topic 9.1) — Current of Electricity Configuration
   ========================================================================== */

export const ELEC_E = 1.60e-19;

export const ELEC_STATE_DEFAULTS = {
  e1Mode: 'electrons', // 'electrons' | 'ions'
  viewE1: 'tube',      // 'tube' | 'step' | 'charge'
  e1I: 2.0,            // Current I (A)
  e1A: 1.0,            // Area A or A1 (mm^2)
  e1LogN: 28.93,       // log10(n / m^-3) -> Cu ~ 8.51e28 m^-3
  e1Ratio: 0.50,       // Step area ratio A2 / A1
  e1T: 5.0             // Elapsed time t (s) for Q = It
};

export const ELEC_SPRING_SEEDS = [
  ['e1I', 2.0],
  ['e1A', 1.0],
  ['e1LogN', 28.93],
  ['e1Ratio', 0.50],
  ['e1T', 5.0]
];

export const ELEC_SLIDER_HUD_LINKS = {
  se1i: ['re1v', 're1q', 're1N'],
  se1a: ['re1v', 're1n'],
  se1n: ['re1v', 're1n'],
  se1r: ['re1v', 're1n'],
  se1t: ['re1q', 're1N']
};

export const ELEC_EQ_VAR_META = {
  se1i: { key: 'e1I', sens: 0.04, parse: v => Math.round(v * 5) / 5 },
  se1a: { key: 'e1A', sens: 0.015, parse: v => Math.round(v * 10) / 10 },
  se1n: { key: 'e1LogN', sens: 0.03, parse: v => Math.round(v * 20) / 20 },
  se1r: { key: 'e1Ratio', sens: 0.008, parse: v => Math.round(v * 20) / 20 },
  se1t: { key: 'e1T', sens: 0.04, parse: v => Math.round(v * 5) / 5 }
};

export const ELEC_I18N_EN = {
  e1BtnEl: 'Electrons (−e)',
  e1BtnIon: 'Positive Ions (+e)',
  vE1Tube: 'I = Anvq Drift Tube',
  vE1Step: 'Step Wire (A₁ → A₂)',
  vE1Charge: 'Q = It & Q = Ne',
  e1LblI: 'Current I',
  e1LblA: 'Area A',
  e1LblA1: 'Inlet Area A₁',
  e1LblN: 'Density n (10ˣ m⁻³)',
  e1LblR: 'Ratio A₂ / A₁',
  e1LblT: 'Time interval t',
  e1RoV: 'Drift speed v',
  e1RoV2: 'Outlet speed v₂',
  e1RoQ: 'Charge Q = It',
  e1RoN: 'Carriers N = Q/e',
  e1RoMat: 'Density n',
  e1RoRatio: 'Speed ratio v₂/v₁',
  e1DynTube: 'Drag tube wall to resize A · Compare Cu vs semiconductor',
  e1DynStep: 'Series wire: same I · Drag right wall to resize A₂',
  e1DynCharge: 'Q–t gradient = I · Charge comes in integer multiples of e',
  e1CvConv: 'Conventional Current I →',
  e1CvDriftEl: '← e⁻ drift opposite to I',
  e1CvDriftIon: '+q drift same dir as I →',
  e1CvGate: 'Gate A',
  e1CvSwept: 'ΔV = A v Δt',
  e1CvPacket: 'Quantised packets: Q = N × 1.60×10⁻¹⁹ C',
  e1CvGrad: 'gradient = ΔQ / Δt = I'
};

export const ELEC_I18N_ZH = {
  e1BtnEl: '自由电子 (−e)',
  e1BtnIon: '正离子 (+e)',
  vE1Tube: '微观漂移管 I = Anvq',
  vE1Step: '变截面串联 (A₁ → A₂)',
  vE1Charge: '电荷累加 Q = It = Ne',
  e1LblI: '电流大小 I',
  e1LblA: '横截面积 A',
  e1LblA1: '左段截面积 A₁',
  e1LblN: '载流子密度 n (10ˣ)',
  e1LblR: '截面比 A₂ / A₁',
  e1LblT: '通电时间 t',
  e1RoV: '平均漂移速度 v',
  e1RoV2: '右段漂移速度 v₂',
  e1RoQ: '电荷量 Q = It',
  e1RoN: '载流子数 N = Q/e',
  e1RoMat: '载流子数密度 n',
  e1RoRatio: '速度比 v₂ / v₁',
  e1DynTube: '拖动管壁调节截面积 A · 对比铜线与半导体漂移速率',
  e1DynStep: '串联电流处处相等 I₁ = I₂ · 拖动右段管壁调节 A₂',
  e1DynCharge: 'Q–t 图线斜率即电流 I · 电荷量是元电荷 e 的整数倍',
  e1CvConv: '习惯电流方向 I →',
  e1CvDriftEl: '← 电子定向漂移（逆 I）',
  e1CvDriftIon: '+q 正离子漂移（顺 I）→',
  e1CvGate: '截面闸门 A',
  e1CvSwept: '扫掠体积 ΔV = A v Δt',
  e1CvPacket: '电荷量子化：Q = N × 1.60×10⁻¹⁹ C',
  e1CvGrad: '斜率 = ΔQ / Δt = I'
};

export const ELEC_PRESETS = {
  e1: [
    {
      en: 'Copper Wire', zh: '标准铜导线',
      sub: 'n = 8.5×10²⁸ · Slow v', subZh: '高密度载流子 · 极慢漂移',
      modeBox: 'e1Modes', mode: 'electrons',
      viewBox: 'vE1Modes', view: 'tube',
      vals: { e1I: ['se1i', 2.0], e1A: ['se1a', 1.0], e1LogN: ['se1n', 28.93] }
    },
    {
      en: 'Doped Silicon', zh: '掺杂半导体',
      sub: 'Low n · Fast drift v', subZh: '低密度 n · 高漂移速率',
      modeBox: 'e1Modes', mode: 'electrons',
      viewBox: 'vE1Modes', view: 'tube',
      vals: { e1I: ['se1i', 2.0], e1A: ['se1a', 1.0], e1LogN: ['se1n', 22.50] }
    },
    {
      en: 'Half Diameter', zh: '线径减半 (d/2)',
      sub: 'A₂ = A₁/4 ⇒ v₂ = 4v₁', subZh: '截面减为 1/4 ⇒ 速率 ×4',
      modeBox: 'e1Modes', mode: 'electrons',
      viewBox: 'vE1Modes', view: 'step',
      vals: { e1I: ['se1i', 2.0], e1A: ['se1a', 2.0], e1LogN: ['se1n', 28.93], e1Ratio: ['se1r', 0.25] }
    },
    {
      en: '10 C Counter', zh: '10 C 电荷计数',
      sub: '2 A × 5 s · 6.25×10¹⁹ e', subZh: '2 A × 5 s · 电荷量子化',
      modeBox: 'e1Modes', mode: 'electrons',
      viewBox: 'vE1Modes', view: 'charge',
      vals: { e1I: ['se1i', 2.0], e1T: ['se1t', 5.0] }
    }
  ]
};
