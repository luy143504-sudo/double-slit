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
  e1T: 5.0,            // Elapsed time t (s) for Q = It
  e2Mode: 'series',    // 'series' | 'parallel'
  viewE2: 'energy',    // 'energy' | 'compare' | 'curve'
  e2V: 6.0,            // Supply p.d. V (V)
  e2R1: 3.0,           // Load resistor R1 (ohm)
  e2R2: 6.0,           // Second resistor R2 (ohm)
  e2T: 5.0,            // Transfer interval t (s)
  e3Mode: 'ohmic',     // 'ohmic' | 'lamp' | 'diode'
  viewE3: 'iv',        // 'iv' | 'rho' | 'sensor'
  e3V: 4.0,            // Voltage V (-6..+6 V)
  e3R0: 4.0,           // Nominal/cold resistance R0 (ohm)
  e3Rho: 11.0,         // Resistivity rho (10^-7 ohm m) -> Nichrome ~11e-7
  e3L: 2.0,            // Wire length L (m)
  e3A: 1.0,            // Cross-sectional area A (mm^2)
  e3Lux: 40,           // Illumination intensity (%)
  e3Tmp: 25,           // Temperature (deg C)
  e4Mode: 'closed',    // 'closed' | 'open'
  viewE4: 'circuit',   // 'circuit' | 'vi' | 'symbols'
  e4E: 9.0,            // e.m.f. E (V)
  e4r: 1.0,            // Internal resistance r (ohm)
  e4R: 5.0,            // External load R (ohm)
  e5Mode: 'a',         // 'a': Both +Up (loop) / Series (derive); 'b': Opposing E2 / Parallel
  viewE5: 'loop',      // 'loop' | 'derive' | 'potential'
  e5E1: 9.0,           // Left e.m.f. E1 (V)
  e5E2: 6.0,           // Right e.m.f. E2 (V)
  e5R1: 3.0,           // Left resistor R1 (ohm)
  e5R2: 6.0,           // Right resistor R2 (ohm)
  e5R3: 4.0,           // Centre resistor R3 (ohm)
  e6Mode: 'a',         // 'a': Fixed R1,R2 / LDR / Single Ex; 'b': Slide Wire / NTC / Compare V1/V2
  viewE6: 'divider',   // 'divider' | 'sensor' | 'null'
  e6Vin: 9.0,          // Supply V_in or Driver E_0 (V)
  e6R1: 3.0,           // Top resistor R1 or R_fix (kOhm)
  e6R2: 6.0,           // Bottom resistor R2 (kOhm)
  e6Lux: 40,           // Light intensity (%)
  e6Tmp: 25,           // Temperature (deg C)
  e6Ex: 4.5,           // Test cell e.m.f. E_X (V)
  e6L: 50.0,           // Slide wire / jockey position L (cm)
  e6Swap: false        // Sensor slot: false = sensor at bottom R2, true = sensor at top R1
};

export const ELEC_SPRING_SEEDS = [
  ['e1I', 2.0],
  ['e1A', 1.0],
  ['e1LogN', 28.93],
  ['e1Ratio', 0.50],
  ['e1T', 5.0],
  ['e2V', 6.0],
  ['e2R1', 3.0],
  ['e2R2', 6.0],
  ['e2T', 5.0],
  ['e3V', 4.0],
  ['e3R0', 4.0],
  ['e3Rho', 11.0],
  ['e3L', 2.0],
  ['e3A', 1.0],
  ['e3Lux', 40],
  ['e3Tmp', 25],
  ['e4E', 9.0],
  ['e4r', 1.0],
  ['e4R', 5.0],
  ['e5E1', 9.0],
  ['e5E2', 6.0],
  ['e5R1', 3.0],
  ['e5R2', 6.0],
  ['e5R3', 4.0],
  ['e6Vin', 9.0],
  ['e6R1', 3.0],
  ['e6R2', 6.0],
  ['e6Lux', 40],
  ['e6Tmp', 25],
  ['e6Ex', 4.5],
  ['e6L', 50.0]
];

export const ELEC_SLIDER_HUD_LINKS = {
  se1i: ['re1v', 're1q', 're1N'],
  se1a: ['re1v', 're1n'],
  se1n: ['re1v', 're1n'],
  se1r: ['re1v', 're1n'],
  se1t: ['re1q', 're1N'],
  se2v: ['re2p', 're2i', 're2w', 're2q'],
  se2r1: ['re2p', 're2i', 're2w', 're2q'],
  se2r2: ['re2p', 're2i', 're2w', 're2q'],
  se2t: ['re2w', 're2q'],
  se3v: ['re3r', 're3i', 're3v', 're3g'],
  se3r0: ['re3r', 're3i', 're3g'],
  se3rho: ['re3r', 're3v'],
  se3l: ['re3r', 're3v'],
  se3a: ['re3r', 're3i', 're3v'],
  se3lux: ['re3r', 're3i'],
  se3tmp: ['re3v', 're3g'],
  se4E: ['re4v', 're4i', 're4lv', 're4e'],
  se4r: ['re4v', 're4i', 're4lv', 're4e'],
  se4R: ['re4v', 're4i', 're4lv', 're4e'],
  se5e1: ['re5i1', 're5i2', 're5i3', 're5eq'],
  se5e2: ['re5i1', 're5i2', 're5i3', 're5eq'],
  se5r1: ['re5i1', 're5i3', 're5eq'],
  se5r2: ['re5i2', 're5i3', 're5eq'],
  se5r3: ['re5i3', 're5eq'],
  se6vin: ['re6vout', 're6v1', 're6aux'],
  se6r1: ['re6vout', 're6v1', 're6ratio', 're6aux'],
  se6r2: ['re6vout', 're6v1', 're6ratio', 're6aux'],
  se6lux: ['re6vout', 're6v1', 're6ratio', 're6aux'],
  se6tmp: ['re6vout', 're6v1', 're6ratio', 're6aux'],
  se6ex: ['re6vout', 're6ratio', 're6aux'],
  se6L: ['re6vout', 're6v1', 're6ratio', 're6aux']
};

export const ELEC_EQ_VAR_META = {
  se1i: { key: 'e1I', sens: 0.04, parse: v => Math.round(v * 5) / 5 },
  se1a: { key: 'e1A', sens: 0.015, parse: v => Math.round(v * 10) / 10 },
  se1n: { key: 'e1LogN', sens: 0.03, parse: v => Math.round(v * 20) / 20 },
  se1r: { key: 'e1Ratio', sens: 0.008, parse: v => Math.round(v * 20) / 20 },
  se1t: { key: 'e1T', sens: 0.04, parse: v => Math.round(v * 5) / 5 },
  se2v: { key: 'e2V', sens: 0.05, parse: v => Math.round(v * 2) / 2 },
  se2r1: { key: 'e2R1', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  se2r2: { key: 'e2R2', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  se2t: { key: 'e2T', sens: 0.04, parse: v => Math.round(v * 5) / 5 },
  se3v: { key: 'e3V', sens: 0.05, parse: v => Math.round(v * 5) / 5 },
  se3r0: { key: 'e3R0', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  se3rho: { key: 'e3Rho', sens: 0.08, parse: v => Math.round(v * 2) / 2 },
  se3l: { key: 'e3L', sens: 0.025, parse: v => Math.round(v * 10) / 10 },
  se3a: { key: 'e3A', sens: 0.02, parse: v => Math.round(v * 10) / 10 },
  se3lux: { key: 'e3Lux', sens: 0.4, parse: v => Math.round(v) },
  se3tmp: { key: 'e3Tmp', sens: 0.4, parse: v => Math.round(v) },
  se4E: { key: 'e4E', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  se4r: { key: 'e4r', sens: 0.02, parse: v => Math.round(v * 10) / 10 },
  se4R: { key: 'e4R', sens: 0.05, parse: v => Math.round(v * 2) / 2 },
  se5e1: { key: 'e5E1', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  se5e2: { key: 'e5E2', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  se5r1: { key: 'e5R1', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  se5r2: { key: 'e5R2', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  se5r3: { key: 'e5R3', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  se6vin: { key: 'e6Vin', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  se6r1: { key: 'e6R1', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  se6r2: { key: 'e6R2', sens: 0.04, parse: v => Math.round(v * 2) / 2 },
  se6lux: { key: 'e6Lux', sens: 0.4, parse: v => Math.round(v) },
  se6tmp: { key: 'e6Tmp', sens: 0.4, parse: v => Math.round(v) },
  se6ex: { key: 'e6Ex', sens: 0.03, parse: v => Math.round(v * 10) / 10 },
  se6L: { key: 'e6L', sens: 0.4, parse: v => Math.round(v * 2) / 2 }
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
  e1CvGrad: 'gradient = ΔQ / Δt = I',
  e2BtnSer: 'Series (Same I)',
  e2BtnPar: 'Parallel (Same V)',
  vE2Energy: 'Energy V = W/Q',
  vE2Comp: 'Series vs Parallel Power',
  vE2Curve: 'Power P–V / P–I Curve',
  e2LblV: 'Supply p.d. V',
  e2LblR1: 'Resistor R₁',
  e2LblR2: 'Resistor R₂',
  e2LblT: 'Time interval t',
  e2RoP: 'Total Power P',
  e2RoI: 'Total Current I',
  e2RoW: 'Energy W = Pt',
  e2RoQ: 'Charge Q = It',
  e2RoP1: 'Power P₁',
  e2RoP2: 'Power P₂',
  e2DynEnergy: '1 C carries V J into R₁ · Drag cell height to adjust V',
  e2DynCompSer: 'Series (same I): P = I²R ∝ R — larger resistor runs hotter',
  e2DynCompPar: 'Parallel (same V): P = V²/R ∝ 1/R — smaller resistor runs hotter',
  e2DynCurve: 'Quadratic law: doubling V or I yields 4× electrical power P',
  e2CvCell: 'Supply V',
  e2CvHighE: 'High E/Q = V J/C',
  e2CvZeroE: '0 J/C (returned)',
  e2CvRuleSer: 'Series: I equal ⇒ P = I²R ∝ R',
  e2CvRulePar: 'Parallel: V equal ⇒ P = V²/R ∝ 1/R',
  e3BtnOhm: 'Ohmic Metal',
  e3BtnLamp: 'Filament Lamp',
  e3BtnDiode: 'Diode',
  vE3Iv: 'I–V Characteristic',
  vE3Rho: 'Resistivity R = ρL/A',
  vE3Sen: 'LDR & NTC Sensors',
  e3LblV: 'Applied p.d. V',
  e3LblR0: 'Base R₀ (T₀)',
  e3LblRho: 'Resistivity ρ (×10⁻⁷)',
  e3LblL: 'Wire Length L',
  e3LblA: 'Cross-Section A',
  e3LblLux: 'Light Intensity',
  e3LblTmp: 'Temperature T',
  e3RoR: 'Resistance V / I',
  e3RoI: 'Current I',
  e3RoV: 'Applied p.d. V',
  e3RoG: 'Conductance I / V',
  e3RoDia: 'Wire Diameter d',
  e3RoRho: 'Resistivity ρ',
  e3RoLdr: 'LDR Resistance',
  e3RoNtc: 'NTC Resistance',
  e3DynIvOhmic: 'Ohmic metal (const. T): I ∝ V · Straight line through origin',
  e3DynIvLamp: 'Hot filament lamp: lattice ions vibrate ↑ ⇒ R = V/I rises with |V|',
  e3DynIvDiode: 'Semiconductor diode: one-way conduction above ~0.6 V threshold',
  e3DynRho: 'R = ρL/A · Drag right end to change L, top wall to resize A',
  e3DynSen: 'Drag across LDR or NTC graph: Light ↑ ⇒ R ↓  ·  Temp ↑ ⇒ R ↓',
  e3CvChord: 'Origin chord R = V/I',
  e3CvOhmicNote: 'Constant T ⇒ R = V/I const.',
  e3CvLampNote: 'Hotter ⇒ lattice ↑ ⇒ R = V/I ↑',
  e3CvDiodeNote: 'Forward > 0.6 V · Reverse ≈ 0',
  e3CvLdrTitle: 'LDR: Light ↑ ⇒ R ↓',
  e3CvNtcTitle: 'NTC: Temp ↑ ⇒ R ↓',
  e4BtnClosed: 'Switch Closed',
  e4BtnOpen: 'Open Circuit (I=0)',
  vE4Cir: 'Internal Resistance Circuit',
  vE4Vi: 'V–I Graph (E & −r)',
  vE4Sym: 'CIE 9702 Symbols',
  e4LblE: 'Cell e.m.f. E',
  e4LblRint: 'Internal res. r',
  e4LblRext: 'External load R',
  e4RoV: 'Terminal p.d. V',
  e4RoI: 'Circuit Current I',
  e4RoLv: 'Lost Volts Ir',
  e4RoEff: 'Efficiency V/E',
  e4DynCir: 'e.m.f. (chem → elec) vs p.d. (elec → load) · Drag R to test drop',
  e4DynOpen: 'Open circuit (I = 0): Lost volts Ir = 0 ⇒ Terminal V equals E',
  e4DynVi: 'V = E − Ir · y-intercept = E, gradient = −r · Drag horizontally',
  e4DynSym: 'Official CIE 9702 AS Circuit Symbols · Click any card for role',
  e4CvCellBox: 'Real Cell (E, r)',
  e4CvEmfRule: 'E: other → elec',
  e4CvPdRule: 'V: elec → thermal',
  e5BtnSame: 'Both +Up',
  e5BtnOpp: 'Opposing E₂',
  e5BtnSer: 'Series (R₁+R₂)',
  e5BtnPar: 'Parallel (R₁∥R₂)',
  vE5Loop: 'Two-Loop Solver',
  vE5Derive: 'Series / Parallel Derivation',
  vE5Pot: 'Loop Potential ΣE = ΣV',
  e5LblE1: 'Left e.m.f. E₁',
  e5LblE2: 'Right e.m.f. E₂',
  e5LblR1: 'Resistor R₁',
  e5LblR2: 'Resistor R₂',
  e5LblR3: 'Centre load R₃',
  e5RoI1: 'Branch I₁',
  e5RoI2: 'Branch I₂',
  e5RoI3: 'Centre I₃ = I₁+I₂',
  e5RoJunc: 'Junction p.d. V_J',
  e5RoRtot: 'Combined R_tot',
  e5RoItot: 'Supply Current I',
  e5RoV1: 'Drop V₁',
  e5RoV2: 'Drop V₂ / I₂',
  e5DynLoop: '1st Law (charge at J) & 2nd Law (energy around loops) · Drag R₃',
  e5DynDerive: 'Deriving equivalent resistance directly from Kirchhoff 1st & 2nd Laws',
  e5DynPot: 'Round closed Loop 1: total potential gain +E₁ equals total drops ΣIR',
  e6BtnFix: 'Fixed R₁, R₂',
  e6BtnWire: 'Slide Wire (0–100 cm)',
  e6BtnLdr: 'LDR Light Sensor',
  e6BtnNtc: 'NTC Thermistor',
  e6BtnSingle: 'Measure E_X',
  e6BtnCmp: 'Compare V₁ / V₂',
  vE6Div: 'Potential Divider',
  vE6Sen: 'LDR / NTC Sensor',
  vE6Null: 'Potentiometer Null',
  e6LblVin: 'Supply V_in',
  e6LblE0: 'Driver e.m.f. E₀',
  e6LblR1: 'Top resistor R₁',
  e6LblRfix: 'Fixed resistor R_fix',
  e6LblR2: 'Output resistor R₂',
  e6LblLux: 'Light intensity',
  e6LblTmp: 'Temperature T',
  e6LblEx: 'Test cell E_X',
  e6LblL: 'Wire length L',
  e6RoVout: 'Output V_out',
  e6RoV1: 'Top p.d. V₁',
  e6RoRatio: 'Share V_out/V_in',
  e6RoI: 'Divider Current',
  e6RoRsen: 'Sensor R',
  e6RoVaj: 'Tap p.d. V_AJ',
  e6RoIg: 'Galvanometer I_G',
  e6RoL0: 'Null Length L₀',
  e6RoCmp: 'Null Ratio L / L₁',
  e6DynDivFix: 'V_out = V_in · R₂/(R₁+R₂) · Drag divider side or graph',
  e6DynDivWire: 'Uniform wire divides p.d. smoothly from 0 to V_in · Drag jockey J',
  e6DynSenLdr: 'Click sensor pill on circuit to swap Top ↔ Bottom · Drag curve',
  e6DynSenNtc: 'Click sensor pill on circuit to swap Top ↔ Bottom · Drag curve',
  e6DynNull: 'Slide jockey J to L₀ until Galvanometer I_G = 0 (zero current drawn)',
  e6DynNullBal: 'NULL BALANCE · I_G = 0 A ⇒ E_X = V_AJ = E₀ · L₀ / 100',
  e6DynNullOver: 'No null point on wire: E_X must be less than driver e.m.f. E₀',
  e6CvSwapBot: 'Swap Slot: Sensor Bottom (V_out drops ↑)',
  e6CvSwapTop: 'Swap Slot: Sensor Top (V_out rises ↑)'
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
  e1CvGrad: '斜率 = ΔQ / Δt = I',
  e2BtnSer: '串联（同电流 I）',
  e2BtnPar: '并联（同电压 V）',
  vE2Energy: '能量转换 V = W/Q',
  vE2Comp: '串并联功率分配',
  vE2Curve: '功率平方关系图',
  e2LblV: '电源电压 V',
  e2LblR1: '负载电阻 R₁',
  e2LblR2: '对比电阻 R₂',
  e2LblT: '通电时间 t',
  e2RoP: '总功率 P',
  e2RoI: '总电流 I',
  e2RoW: '转换电能 W = Pt',
  e2RoQ: '电荷量 Q = It',
  e2RoP1: '电阻 R₁ 功率 P₁',
  e2RoP2: '电阻 R₂ 功率 P₂',
  e2DynEnergy: '每库仑电荷携带 V 焦耳进入 R₁ · 上下拖电源可调 V',
  e2DynCompSer: '串联同电流 I：P = I²R ∝ R，电阻越大耗散功率越大',
  e2DynCompPar: '并联同电压 V：P = V²/R ∝ 1/R，电阻越小耗散功率越大',
  e2DynCurve: '平方定标：V 或 I 翻倍时电功率 P 增至 4 倍',
  e2CvCell: '电源 V',
  e2CvHighE: '高电势能 V J/C',
  e2CvZeroE: '释放完毕 0 J/C',
  e2CvRuleSer: '串联 I 相同 ⇒ P = I²R ∝ R',
  e2CvRulePar: '并联 V 相同 ⇒ P = V²/R ∝ 1/R',
  e3BtnOhm: '定温金属导体',
  e3BtnLamp: '白炽灯丝',
  e3BtnDiode: '半导体二极管',
  vE3Iv: 'I–V 特性曲线仪',
  vE3Rho: '电阻率台 R = ρL/A',
  vE3Sen: 'LDR 与 NTC 传感器',
  e3LblV: '外加电压 V',
  e3LblR0: '冷态基础阻值 R₀',
  e3LblRho: '电阻率 ρ (×10⁻⁷)',
  e3LblL: '导线长度 L',
  e3LblA: '横截面积 A',
  e3LblLux: '光照强度',
  e3LblTmp: '环境温度 T',
  e3RoR: '定义电阻 R = V/I',
  e3RoI: '当前电流 I',
  e3RoV: '当前电压 V',
  e3RoG: '导通电导 I/V',
  e3RoDia: '导线直径 d',
  e3RoRho: '材料电阻率 ρ',
  e3RoLdr: '光敏 LDR 阻值',
  e3RoNtc: '热敏 NTC 阻值',
  e3DynIvOhmic: '恒温金属导体：I ∝ V · 过原点直线，电阻 R = V/I 保持不变',
  e3DynIvLamp: '白炽灯丝升温：晶格离子振动加剧 ⇒ R = V/I 随 |V| 增大而升高',
  e3DynIvDiode: '半导体二极管：单向导电 · 正向约 0.6 V 后急剧导通，反向截止',
  e3DynRho: 'R = ρL/A · 拖动右端改长度 L，拖动管壁改截面积 A',
  e3DynSen: '在曲线上左右拖动：光照越强 LDR 阻值越低 · 温度越高 NTC 阻值越低',
  e3CvChord: '原点割线 R = V/I',
  e3CvOhmicNote: '恒温 ⇒ R = V/I 恒定',
  e3CvLampNote: '升温振动加剧 ⇒ R 增大',
  e3CvDiodeNote: '正向 > 0.6 V · 反向近零',
  e3CvLdrTitle: 'LDR：光照 ↑ ⇒ R ↓',
  e3CvNtcTitle: 'NTC：温度 ↑ ⇒ R ↓',
  e4BtnClosed: '闭合开关接负载',
  e4BtnOpen: '断开电路 (I = 0)',
  vE4Cir: '内阻电路与电势分配',
  vE4Vi: '端电压 V–I 直线',
  vE4Sym: 'CIE 9702 电路符号表',
  e4LblE: '电源电动势 E',
  e4LblRint: '电池内阻 r',
  e4LblRext: '外负载电阻 R',
  e4RoV: '端电压 V',
  e4RoI: '回路电流 I',
  e4RoLv: '内阻分压 Ir',
  e4RoEff: '外电路效率 V/E',
  e4DynCir: '电动势 (非电能→电能) vs 端电压 (电能→热能) · 左右拖外电阻调载',
  e4DynOpen: '断路 I = 0 时：内电压 Ir = 0，故电压表直测电源电动势 V = E',
  e4DynVi: 'V = E − Ir · 纵截距为 E，斜率为 −r · 左右拖动可改负载电阻 R',
  e4DynSym: 'CIE 9702 AS 官方电路符号总览 · 点击任意卡片查看考纲定位',
  e4CvCellBox: '实际电源 (E, r)',
  e4CvEmfRule: 'E: 非电能 → 电能',
  e4CvPdRule: 'V: 电能 → 外负载',
  e5BtnSame: '两电源同向',
  e5BtnOpp: '右电源反向',
  e5BtnSer: '串联公式推导',
  e5BtnPar: '并联公式推导',
  vE5Loop: '双回路节点求解',
  vE5Derive: '串并联官方推导',
  vE5Pot: '回路电势台阶图',
  e5LblE1: '左侧电动势 E₁',
  e5LblE2: '右侧电动势 E₂',
  e5LblR1: '左侧电阻 R₁',
  e5LblR2: '右侧电阻 R₂',
  e5LblR3: '中间负载 R₃',
  e5RoI1: '左支电流 I₁',
  e5RoI2: '右支电流 I₂',
  e5RoI3: '中支电流 I₃',
  e5RoJunc: '节点电势 V_J',
  e5RoRtot: '等效总电阻 R',
  e5RoItot: '总干路电流 I',
  e5RoV1: '电阻 R₁ 读数',
  e5RoV2: '电阻 R₂ 读数',
  e5DynLoop: '节点电荷守恒 I₁+I₂=I₃ · 回路能量守恒 ΣE=ΣIR · 上下拖调 R₃',
  e5DynDerive: '用基尔霍夫第一、第二定律严格推导串/并联等效电阻公式',
  e5DynPot: '绕闭合回路一圈：电动势升压 +E₁ 严格等于各电阻总降压 I₁R₁ + I₃R₃',
  e6BtnFix: '定值 R₁ / R₂ 分压',
  e6BtnWire: '滑线连续分压 (0–100 cm)',
  e6BtnLdr: '光敏 LDR 传感',
  e6BtnNtc: '热敏 NTC 传感',
  e6BtnSingle: '单电动势测 E_X',
  e6BtnCmp: '比值法 V₁/V₂ = L₁/L₂',
  vE6Div: '分压原理电路',
  vE6Sen: 'LDR / NTC 传感分压',
  vE6Null: '电位计与电流计零偏法',
  e6LblVin: '输入电源 V_in',
  e6LblE0: '工作电源 E₀',
  e6LblR1: '上端电阻 R₁',
  e6LblRfix: '定值保护电阻 R_fix',
  e6LblR2: '输出端电阻 R₂',
  e6LblLux: '光照强度',
  e6LblTmp: '环境温度 T',
  e6LblEx: '待测电动势 E_X',
  e6LblL: '滑片位置 L',
  e6RoVout: '输出电压 V_out',
  e6RoV1: '上端分压 V₁',
  e6RoRatio: '分压比例 V_out/V_in',
  e6RoI: '串联电流 I',
  e6RoRsen: '传感器阻值',
  e6RoVaj: '滑线电势差 V_AJ',
  e6RoIg: '检流计电流 I_G',
  e6RoL0: '零偏平衡长度 L₀',
  e6RoCmp: '长度比 L / L₁',
  e6DynDivFix: 'V_out = V_in · R₂/(R₁+R₂) · 可直接拖动画布调节电阻',
  e6DynDivWire: '均匀电阻丝可从 0 到 V_in 连续光滑分压 · 左右拖动滑片 J',
  e6DynSenLdr: '点击电路图上胶囊对调传感器位置（上端↔下端）· 拖动右侧曲线',
  e6DynSenNtc: '点击电路图上胶囊对调传感器位置（上端↔下端）· 拖动右侧曲线',
  e6DynNull: '左右拖动滑片 J 寻找零偏点 L₀，使检流计读数归零 I_G = 0',
  e6DynNullBal: '零偏平衡成立！I_G = 0 ⇒ 不消耗待测电源电流，E_X = E₀·L₀/100',
  e6DynNullOver: '无法在电阻丝上找到零偏点：工作电源 E₀ 必须大于待测 E_X',
  e6CvSwapBot: '点击切换位置：传感器在下端（受激发 V_out ↓）',
  e6CvSwapTop: '点击切换位置：传感器在上端（受激发 V_out ↑）'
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
  ],
  e2: [
    {
      en: '6 V Load (12 W)', zh: '6 V 负载电能转换',
      sub: 'R₁ = 3 Ω · 6 J per C', subZh: '6 J/C · W = 60 J (5 s)',
      modeBox: 'e2Modes', mode: 'series',
      viewBox: 'vE2Modes', view: 'energy',
      vals: { e2V: ['se2v', 6.0], e2R1: ['se2r1', 3.0], e2T: ['se2t', 5.0] }
    },
    {
      en: 'Series P ∝ R', zh: '串联分功 P ∝ R',
      sub: '2 Ω + 6 Ω ⇒ P₂ = 3 P₁', subZh: '同电流 I ⇒ 6 Ω 功率 3 倍',
      modeBox: 'e2Modes', mode: 'series',
      viewBox: 'vE2Modes', view: 'compare',
      vals: { e2V: ['se2v', 8.0], e2R1: ['se2r1', 2.0], e2R2: ['se2r2', 6.0] }
    },
    {
      en: 'Parallel P ∝ 1/R', zh: '并联分功 P ∝ 1/R',
      sub: '2 Ω ∥ 6 Ω ⇒ P₁ = 3 P₂', subZh: '同电压 V ⇒ 2 Ω 功率 3 倍',
      modeBox: 'e2Modes', mode: 'parallel',
      viewBox: 'vE2Modes', view: 'compare',
      vals: { e2V: ['se2v', 6.0], e2R1: ['se2r1', 2.0], e2R2: ['se2r2', 6.0] }
    },
    {
      en: '2× Voltage ⇒ 4× P', zh: '电压翻倍功率 4 倍',
      sub: '12 V, 4 Ω ⇒ 36 W (V²/R)', subZh: '12 V, 4 Ω · 36 W 平方律',
      modeBox: 'e2Modes', mode: 'parallel',
      viewBox: 'vE2Modes', view: 'curve',
      vals: { e2V: ['se2v', 12.0], e2R1: ['se2r1', 4.0], e2R2: ['se2r2', 8.0] }
    }
  ],
  e3: [
    {
      en: 'Ohmic Metal (4 Ω)', zh: '恒温金属导体 (4 Ω)',
      sub: 'Linear I ∝ V · R = 4.0 Ω', subZh: '线性正比 · R 恒等于 4.0 Ω',
      modeBox: 'e3Modes', mode: 'ohmic',
      viewBox: 'vE3Modes', view: 'iv',
      vals: { e3V: ['se3v', 4.0], e3R0: ['se3r0', 4.0] }
    },
    {
      en: 'Hot Filament Lamp', zh: '高温白炽灯丝',
      sub: 'Lattice ↑ ⇒ R rises 4.3×', subZh: '晶格振动加剧 · 曲线变平缓',
      modeBox: 'e3Modes', mode: 'lamp',
      viewBox: 'vE3Modes', view: 'iv',
      vals: { e3V: ['se3v', 5.0], e3R0: ['se3r0', 3.0] }
    },
    {
      en: 'Forward Diode (0.7 V)', zh: '正向导通二极管',
      sub: 'Threshold ~0.6 V turn-on', subZh: '跨越 0.6 V 门槛陡升',
      modeBox: 'e3Modes', mode: 'diode',
      viewBox: 'vE3Modes', view: 'iv',
      vals: { e3V: ['se3v', 1.2] }
    },
    {
      en: 'Nichrome ρL / A', zh: '镍铬电阻丝 (ρL/A)',
      sub: '11×10⁻⁷ · 2 m / 1 mm² = 2.2 Ω', subZh: '2 m · 1 mm² ⇒ R = 2.20 Ω',
      viewBox: 'vE3Modes', view: 'rho',
      vals: { e3Rho: ['se3rho', 11.0], e3L: ['se3l', 2.0], e3A: ['se3a', 1.0] }
    }
  ],
  e4: [
    {
      en: '9 V Cell Load', zh: '9 V 带载测内阻',
      sub: 'r = 1 Ω, R = 5 Ω ⇒ V = 7.5 V', subZh: 'Ir = 1.5 V · 端电压 7.5 V',
      modeBox: 'e4Modes', mode: 'closed',
      viewBox: 'vE4Modes', view: 'circuit',
      vals: { e4E: ['se4E', 9.0], e4r: ['se4r', 1.0], e4R: ['se4R', 5.0] }
    },
    {
      en: 'Open Circuit (V = E)', zh: '断路测量 V = E',
      sub: 'I = 0 ⇒ Zero lost volts', subZh: '无电流则内压降 Ir = 0',
      modeBox: 'e4Modes', mode: 'open',
      viewBox: 'vE4Modes', view: 'circuit',
      vals: { e4E: ['se4E', 9.0], e4r: ['se4r', 1.5] }
    },
    {
      en: 'V–I Graph (E & −r)', zh: 'V–I 图像求 E 与 −r',
      sub: 'Intercept E = 12 V, slope −2 Ω', subZh: '纵截距 12 V · 斜率 −2.0 Ω',
      modeBox: 'e4Modes', mode: 'closed',
      viewBox: 'vE4Modes', view: 'vi',
      vals: { e4E: ['se4E', 12.0], e4r: ['se4r', 2.0], e4R: ['se4R', 4.0] }
    },
    {
      en: 'Aged Battery', zh: '高内阻老化电池',
      sub: 'High r = 3 Ω · Heavy drop Ir', subZh: '内阻达 3 Ω · 端电压骤降',
      modeBox: 'e4Modes', mode: 'closed',
      viewBox: 'vE4Modes', view: 'circuit',
      vals: { e4E: ['se4E', 9.0], e4r: ['se4r', 3.0], e4R: ['se4R', 3.0] }
    }
  ],
  e5: [
    {
      en: 'Dual Cell Loop', zh: '双电源协同供电',
      sub: '9 V & 6 V ⇒ I₁ + I₂ = I₃', subZh: '节点汇聚 · 电荷与能量守恒',
      modeBox: 'e5Modes', mode: 'a',
      viewBox: 'vE5Modes', view: 'loop',
      vals: { e5E1: ['se5e1', 9.0], e5E2: ['se5e2', 6.0], e5R1: ['se5r1', 3.0], e5R2: ['se5r2', 6.0] }
    },
    {
      en: 'Reverse Current (I₂<0)', zh: '反向电流倒灌 (I₂ < 0)',
      sub: '12 V vs 3 V ⇒ current enters E₂', subZh: '强电源压迫下 I₂ 方向反转',
      modeBox: 'e5Modes', mode: 'a',
      viewBox: 'vE5Modes', view: 'loop',
      vals: { e5E1: ['se5e1', 12.0], e5E2: ['se5e2', 3.0], e5R1: ['se5r1', 2.0], e5R2: ['se5r2', 4.0] }
    },
    {
      en: 'Series Derivation', zh: '串联公式 R₁+R₂ 推导',
      sub: 'Same I ⇒ R = R₁ + R₂ = 9 Ω', subZh: '电流相等 + 电压相加 ⇒ R 相加',
      modeBox: 'e5Modes', mode: 'a',
      viewBox: 'vE5Modes', view: 'derive',
      vals: { e5E1: ['se5e1', 9.0], e5R1: ['se5r1', 3.0], e5R2: ['se5r2', 6.0] }
    },
    {
      en: 'Parallel Derivation', zh: '并联公式 1/R 推导',
      sub: '3 Ω ∥ 6 Ω ⇒ R = 2.0 Ω', subZh: '电压相等 + 电流分流 ⇒ 总阻 2 Ω',
      modeBox: 'e5Modes', mode: 'b',
      viewBox: 'vE5Modes', view: 'derive',
      vals: { e5E1: ['se5e1', 6.0], e5R1: ['se5r1', 3.0], e5R2: ['se5r2', 6.0] }
    }
  ],
  e6: [
    {
      en: '2:1 Divider (6 V)', zh: '2:1 经典分压 (6 V)',
      sub: 'R₁ = 3 kΩ, R₂ = 6 kΩ ⇒ 6.0 V', subZh: '9 V 输入分出 3 V 与 6 V',
      modeBox: 'e6Modes', mode: 'a',
      viewBox: 'vE6Modes', view: 'divider',
      vals: { e6Vin: ['se6vin', 9.0], e6R1: ['se6r1', 3.0], e6R2: ['se6r2', 6.0] }
    },
    {
      en: 'Darkness Streetlight', zh: '黑夜路灯自动控制',
      sub: 'LDR at bottom · Low light ⇒ High V_out', subZh: '光敏在下端 · 变暗阻值升则输出高',
      modeBox: 'e6Modes', mode: 'a',
      viewBox: 'vE6Modes', view: 'sensor',
      extra: s => { s.e6Swap = false; },
      vals: { e6Vin: ['se6vin', 9.0], e6R1: ['se6r1', 4.0], e6Lux: ['se6lux', 10] }
    },
    {
      en: 'Overheat Alarm (NTC)', zh: '高温报警电路 (NTC)',
      sub: 'NTC on top · High T ⇒ High V_out', subZh: '热敏在上端 · 升温输出逼近电源',
      modeBox: 'e6Modes', mode: 'b',
      viewBox: 'vE6Modes', view: 'sensor',
      extra: s => { s.e6Swap = true; },
      vals: { e6Vin: ['se6vin', 9.0], e6R1: ['se6r1', 4.0], e6Tmp: ['se6tmp', 65] }
    },
    {
      en: 'Potentiometer Null', zh: '电位计精准零偏点',
      sub: 'E₀ = 6 V, E_X = 3.6 V ⇒ L₀ = 60 cm', subZh: 'L₀ = 60.0 cm 处检流计归零',
      modeBox: 'e6Modes', mode: 'a',
      viewBox: 'vE6Modes', view: 'null',
      vals: { e6Vin: ['se6vin', 6.0], e6Ex: ['se6ex', 3.6], e6L: ['se6L', 60.0] }
    }
  ]
};
