/* ==========================================================================
   Unit Registration: CIE AS Physics (9702, 2025–2027) Topics 1–6 — Mechanics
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
  MECH_EQ_VAR_META,
  MECH_I18N_EN,
  MECH_I18N_ZH,
  MECH_PRESETS,
  MECH_SLIDER_HUD_LINKS,
  MECH_SPRING_SEEDS,
  MECH_STATE_DEFAULTS
} from './config.js';
import { dk1 } from './kinematics.js';
import { dk2 } from './dynamics.js';
import { dk3 } from './equilibrium.js';
import { dk4 } from './fluids.js';
import { dk5 } from './energy.js';
import { dk6 } from './materials.js';
import {
  bindMechControls,
  refreshMechDynDefault,
  renderMechEquations,
  stepMechSprings,
  syncK1Controls,
  syncK2Controls,
  syncK3Controls,
  syncK4Controls,
  syncK5Controls,
  syncK6Controls,
  syncMechLang,
  updMech
} from './controls.js';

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

registerI18n(MECH_I18N_EN, MECH_I18N_ZH);
registerUnitVisuals({
  accents: ACCENTS,
  chapters: CHAPTERS,
  brandPaths: { k1: GLYPH, k2: GLYPH, k3: GLYPH, k4: GLYPH, k5: GLYPH, k6: GLYPH }
});
registerSliderHudLinks(MECH_SLIDER_HUD_LINKS);
registerPresets(MECH_PRESETS);
registerEqVarMeta(MECH_EQ_VAR_META);

Object.assign(S, MECH_STATE_DEFAULTS);
MECH_SPRING_SEEDS.forEach(([k, v]) => initSpring(k, v));
M.k1 = { run: true, t: 0, phase: 0 };
M.k2 = { run: true, t: 0, phase: 0, impTime: 0 };
M.k3 = { run: true, t: 0, phase: 0, rot: 0, tilt: 0 };
M.k4 = { run: true, t: 0, phase: 0 };
M.k5 = { run: true, t: 0, phase: 0, rampProg: 0.5, roadScroll: 0 };
M.k6 = { run: true, t: 0, phase: 0 };
drawers.k1 = dk1;
drawers.k2 = dk2;
drawers.k3 = dk3;
drawers.k4 = dk4;
drawers.k5 = dk5;
drawers.k6 = dk6;

const K1_LAB_DEF = {
  id: 'k1',
  active: true,
  maj: '2',
  min: '1',
  title: 'Kinematics & Projectiles',
  sub: 'SUVAT Graphs & 2D Motion',
  dynInit: 'Gradient of s–t = v · Gradient of v–t = a · Shaded v–t area = s · Drag time cursor',
  canvasId: 'ck1',
  actions: [
    { id: 'bk1g', aria: 'Pin reference trace' },
    { id: 'bk1p', aria: 'Play or Pause', primary: true },
    { id: 'bk1r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vK1Modes',
      items: [
        { val: 'graphs', i18n: 'vK1Graphs', label: 's–t / v–t / a–t Linked' },
        { val: 'projectile', i18n: 'vK1Proj', label: '2D Projectile (Vectors)' },
        { val: 'drop', i18n: 'vK1Drop', label: 'Free Fall & Vertical Throw' }
      ]
    }
  ],
  hud: [
    { labelId: 'lk1r1', label: 'Displacement s', valId: 'rk1s', initText: '49.5 m', lead: true },
    { labelId: 'lk1r2', label: 'Velocity v', valId: 'rk1v', initText: '21.0 m/s' },
    { labelId: 'lk1r3', label: 'Acceleration a', valId: 'rk1a', initText: '3.0 m/s²' },
    { labelId: 'lk1r4', label: 'v–t Area = s', valId: 'rk1aux', initText: '49.5 m' }
  ],
  modes: {
    id: 'k1Modes',
    hidden: false,
    items: [
      { val: 'a', i18n: 'k1BtnIdeal', label: 'Ideal (No Drag)' },
      { val: 'b', i18n: 'k1BtnDrag', label: 'Air Drag Compare' }
    ]
  },
  controls: [
    { className: 'k1-u', inputId: 'sk1u', valId: 'vk1u', i18n: 'k1LblU', label: 'Initial velocity u', min: -15.0, max: 30.0, step: 0.5, value: 12.0, detents: '0,10,20', initText: '12.0 m/s' },
    { className: 'k1-a', inputId: 'sk1a', valId: 'vk1a', i18n: 'k1LblA', label: 'Acceleration a', min: -10.0, max: 10.0, step: 0.5, value: 3.0, detents: '-5,0,3,6', initText: '3.0 m/s²' },
    { className: 'k1-ang hidden', inputId: 'sk1ang', valId: 'vk1ang', i18n: 'k1LblAng', label: 'Launch angle θ', min: 5, max: 85, step: 1, value: 45, detents: '30,45,60', initText: '45°' },
    { className: 'k1-t', inputId: 'sk1t', valId: 'vk1t', i18n: 'k1LblT', label: 'Time t', min: 0.0, max: 6.0, step: 0.1, value: 3.0, detents: '1,2,4,6', initText: '3.0 s' }
  ],
  eqBoxId: 'fk1',
  eqResultId: 'fk1res'
};

const K2_LAB_DEF = {
  id: 'k2',
  active: false,
  maj: '3',
  min: '1',
  title: 'Momentum & Collisions',
  sub: 'Drag, Terminal Velocity & Impulse',
  dynInit: 'p conserved · Elastic: KE conserved & rel. speed u₁−u₂ = v₂−v₁',
  canvasId: 'ck2',
  actions: [
    { id: 'bk2g', aria: 'Pin reference trace' },
    { id: 'bk2p', aria: 'Play or Pause', primary: true },
    { id: 'bk2r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vK2Modes',
      items: [
        { val: 'collision', i18n: 'vK2Col', label: '1D Air-Track Collisions' },
        { val: 'terminal', i18n: 'vK2Term', label: 'Drag & Terminal Velocity' },
        { val: 'impulse', i18n: 'vK2Imp', label: 'F = Δp / Δt Cushioning' }
      ]
    }
  ],
  hud: [
    { labelId: 'lk2r1', label: 'Total Momentum p', valId: 'rk2p', initText: '2.0 kg m/s', lead: true },
    { labelId: 'lk2r2', label: 'Final v₁', valId: 'rk2v1', initText: '-3.20 m/s' },
    { labelId: 'lk2r3', label: 'Final v₂', valId: 'rk2v2', initText: '2.80 m/s' },
    { labelId: 'lk2r4', label: 'Total E_k Change', valId: 'rk2ek', initText: '+0.0 J' }
  ],
  modes: {
    id: 'k2Modes',
    items: [
      { val: 'a', i18n: 'k2BtnEl', label: 'Elastic' },
      { val: 'b', i18n: 'k2BtnInel', label: 'Inelastic (Stick)' },
      { val: 'c', i18n: 'k2BtnExp', label: 'Explosion Recoil' }
    ]
  },
  controls: [
    { className: 'k2-m1', inputId: 'sk2m1', valId: 'vk2m1', i18n: 'k2LblM1', label: 'Mass m₁', min: 0.5, max: 6.0, step: 0.5, value: 2.0, detents: '1,2,4', initText: '2.0 kg' },
    { className: 'k2-u1', inputId: 'sk2u1', valId: 'vk2u1', i18n: 'k2LblU1', label: 'Velocity u₁', min: -6.0, max: 8.0, step: 0.5, value: 4.0, detents: '0,4,6', initText: '4.0 m/s' },
    { className: 'k2-m2', inputId: 'sk2m2', valId: 'vk2m2', i18n: 'k2LblM2', label: 'Mass m₂', min: 0.5, max: 6.0, step: 0.5, value: 3.0, detents: '1,3,5', initText: '3.0 kg' },
    { className: 'k2-u2', inputId: 'sk2u2', valId: 'vk2u2', i18n: 'k2LblU2', label: 'Velocity u₂', min: -6.0, max: 6.0, step: 0.5, value: -2.0, detents: '-2,0,2', initText: '-2.0 m/s' },
    { className: 'k2-drag hidden', inputId: 'sk2drag', valId: 'vk2drag', i18n: 'k2LblDrag', label: 'Drag factor k', min: 0.1, max: 1.2, step: 0.05, value: 0.45, detents: '0.25,0.45,0.9', initText: '0.45' },
    { className: 'k2-dt hidden', inputId: 'sk2dt', valId: 'vk2dt', i18n: 'k2LblDt', label: 'Impact duration Δt', min: 0.05, max: 1.0, step: 0.05, value: 0.25, detents: '0.1,0.25,0.6', initText: '0.25 s' },
    { className: 'k2-t hidden', inputId: 'sk2t', valId: 'vk2t', i18n: 'k2LblT', label: 'Fall time t', min: 0.0, max: 16.0, step: 0.5, value: 6.0, detents: '3,7,12', initText: '6.0 s' }
  ],
  eqBoxId: 'fk2',
  eqResultId: 'fk2res'
};

const K3_LAB_DEF = {
  id: 'k3',
  active: false,
  maj: '4',
  min: '1',
  title: 'Equilibrium & Moments',
  sub: 'Torque of Couple & Vector Triangle',
  dynInit: 'ΣM_acw = ΣM_cw & ΣF = 0 for equilibrium · Drag collars along beam',
  canvasId: 'ck3',
  actions: [
    { id: 'bk3g', aria: 'Pin reference trace' },
    { id: 'bk3p', aria: 'Play or Pause', primary: true },
    { id: 'bk3r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vK3Modes',
      items: [
        { val: 'beam', i18n: 'vK3Beam', label: 'Beam & Moments' },
        { val: 'couple', i18n: 'vK3Couple', label: 'Torque of Couple' },
        { val: 'triangle', i18n: 'vK3Tri', label: '3-Force Triangle' }
      ]
    }
  ],
  hud: [
    { labelId: 'lk3r1', label: 'Anticlockwise M', valId: 'rk3m1', initText: '18.0 N m', lead: true },
    { labelId: 'lk3r2', label: 'Clockwise M', valId: 'rk3m2', initText: '18.0 N m' },
    { labelId: 'lk3r3', label: 'Net Moment ΣM', valId: 'rk3net', initText: '0.0 N m' },
    { labelId: 'lk3r4', label: 'Pivot Reaction R', valId: 'rk3aux', initText: '27.0 N' }
  ],
  modes: {
    id: 'k3Modes',
    items: [
      { val: 'a', i18n: 'k3BtnVert', label: 'Vertical (90°)' },
      { val: 'b', i18n: 'k3BtnAng', label: 'Angled (F d sin θ)' }
    ]
  },
  controls: [
    { className: 'k3-f1', inputId: 'sk3f1', valId: 'vk3f1', i18n: 'k3LblF1', label: 'Left force F₁', min: 4, max: 36, step: 1, value: 15, detents: '10,15,24', initText: '15 N' },
    { className: 'k3-d1', inputId: 'sk3d1', valId: 'vk3d1', i18n: 'k3LblD1', label: 'Left distance d₁', min: 0.2, max: 2.0, step: 0.05, value: 1.2, detents: '0.6,1.2,1.6', initText: '1.20 m' },
    { className: 'k3-f2', inputId: 'sk3f2', valId: 'vk3f2', i18n: 'k3LblF2', label: 'Right force F₂', min: 4, max: 36, step: 1, value: 12, detents: '12,20,30', initText: '12 N' },
    { className: 'k3-d2', inputId: 'sk3d2', valId: 'vk3d2', i18n: 'k3LblD2', label: 'Right distance d₂', min: 0.2, max: 2.0, step: 0.05, value: 1.5, detents: '0.8,1.5,2.0', initText: '1.50 m' },
    { className: 'k3-ang hidden', inputId: 'sk3ang', valId: 'vk3ang', i18n: 'k3LblAng', label: 'Force angle θ', min: 20, max: 90, step: 1, value: 60, detents: '30,45,60,90', initText: '60°' },
    { className: 'k3-off hidden', inputId: 'sk3off', valId: 'vk3off', i18n: 'k3LblOff', label: 'Pivot shift x', min: -0.6, max: 0.6, step: 0.05, value: 0.3, detents: '-0.4,0,0.4', initText: '0.30 m' },
    { className: 'k3-th1 hidden', inputId: 'sk3th1', valId: 'vk3th1', i18n: 'k3LblTh1', label: 'Left angle θ₁', min: 15, max: 75, step: 1, value: 35, detents: '30,35,45,60', initText: '35°' },
    { className: 'k3-th2 hidden', inputId: 'sk3th2', valId: 'vk3th2', i18n: 'k3LblTh2', label: 'Right angle θ₂', min: 15, max: 75, step: 1, value: 55, detents: '30,45,55,60', initText: '55°' }
  ],
  eqBoxId: 'fk3',
  eqResultId: 'fk3res'
};

const K4_LAB_DEF = {
  id: 'k4',
  active: false,
  maj: '4',
  min: '3',
  title: 'Pressure & Upthrust',
  sub: 'Hydrostatic p = ρgh & Buoyancy',
  dynInit: 'Δp = ρgh · Gradient of p–h graph = ρg · Drag probe or graph depth',
  canvasId: 'ck4',
  actions: [
    { id: 'bk4g', aria: 'Pin reference trace' },
    { id: 'bk4p', aria: 'Play or Pause', primary: true },
    { id: 'bk4r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vK4Modes',
      items: [
        { val: 'hydro', i18n: 'vK4Hydro', label: 'Hydrostatic p = ρgh' },
        { val: 'upthrust', i18n: 'vK4Up', label: 'Pressure-Diff Upthrust' },
        { val: 'float', i18n: 'vK4Float', label: 'Float, Sink & Apparent W' }
      ]
    }
  ],
  hud: [
    { labelId: 'lk4r1', label: 'Pressure p', valId: 'rk4p', initText: '29.4 kPa', lead: true },
    { labelId: 'lk4r2', label: 'Hydrostatic Δp', valId: 'rk4u', initText: '29.4 kPa' },
    { labelId: 'lk4r3', label: 'Gradient ρg', valId: 'rk4sub', initText: '9.81 kPa/m' },
    { labelId: 'lk4r4', label: 'Probe Depth h', valId: 'rk4aux', initText: '3.0 m' }
  ],
  modes: {
    id: 'k4Modes',
    items: [
      { val: 'a', i18n: 'k4BtnGauge', label: 'Gauge (Δp = ρgh)' },
      { val: 'b', i18n: 'k4BtnTotal', label: 'Total (p_atm + ρgh)' }
    ]
  },
  controls: [
    { className: 'k4-rho', inputId: 'sk4rho', valId: 'vk4rho', i18n: 'k4LblRho', label: 'Fluid density ρ', min: 600, max: 2000, step: 20, value: 1000, detents: '800,1000,1200,1600', initText: '1000 kg/m³' },
    { className: 'k4-h', inputId: 'sk4h', valId: 'vk4h', i18n: 'k4LblH', label: 'Depth h', min: 0.2, max: 5.0, step: 0.1, value: 3.0, detents: '1,2,3,4', initText: '3.0 m' },
    { className: 'k4-l hidden', inputId: 'sk4l', valId: 'vk4l', i18n: 'k4LblL', label: 'Block height L', min: 0.4, max: 2.0, step: 0.1, value: 1.0, detents: '0.5,1.0,1.5', initText: '1.0 m' },
    { className: 'k4-a hidden', inputId: 'sk4a', valId: 'vk4a', i18n: 'k4LblA', label: 'Base area A', min: 0.10, max: 0.60, step: 0.05, value: 0.25, detents: '0.2,0.25,0.5', initText: '0.25 m²' },
    { className: 'k4-obj hidden', inputId: 'sk4obj', valId: 'vk4obj', i18n: 'k4LblObj', label: 'Object density ρ_obj', min: 200, max: 2400, step: 20, value: 920, detents: '500,920,1000,1800', initText: '920 kg/m³' }
  ],
  eqBoxId: 'fk4',
  eqResultId: 'fk4res'
};

const K5_LAB_DEF = {
  id: 'k5',
  active: false,
  maj: '5',
  min: '1',
  title: 'Work, Energy & Power',
  sub: 'E_k, ΔE_p, P = Fv & Efficiency',
  dynInit: 'W = F s cos θ = Area under (F cos θ)–s graph · Drag sled horizontally',
  canvasId: 'ck5',
  actions: [
    { id: 'bk5g', aria: 'Pin reference trace' },
    { id: 'bk5p', aria: 'Play or Pause', primary: true },
    { id: 'bk5r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vK5Modes',
      items: [
        { val: 'work', i18n: 'vK5Work', label: 'Work W = Fs cos θ' },
        { val: 'ramp', i18n: 'vK5Ramp', label: 'Ramp Energy Bars' },
        { val: 'power', i18n: 'vK5Power', label: 'Motive Power P = Fv' }
      ]
    }
  ],
  hud: [
    { labelId: 'lk5r1', label: 'Work Done W', valId: 'rk5w', initText: '207.8 J', lead: true },
    { labelId: 'lk5r2', label: 'Parallel F cos θ', valId: 'rk5fp', initText: '26.0 N' },
    { labelId: 'lk5r3', label: 'Useful ΔE_k', valId: 'rk5ek', initText: '207.8 J' },
    { labelId: 'lk5r4', label: 'Efficiency η', valId: 'rk5aux', initText: '100 %' }
  ],
  modes: {
    id: 'k5Modes',
    items: [
      { val: 'a', i18n: 'k5BtnSmooth', label: 'Smooth Track' },
      { val: 'b', i18n: 'k5BtnRough', label: 'Rough (Friction)' }
    ]
  },
  controls: [
    { className: 'k5-f', inputId: 'sk5f', valId: 'vk5f', i18n: 'k5LblF', label: 'Pull force F', min: 5, max: 60, step: 1, value: 30, detents: '20,30,40', initText: '30 N' },
    { className: 'k5-ang', inputId: 'sk5ang', valId: 'vk5ang', i18n: 'k5LblAng', label: 'Pull angle θ', min: 0, max: 85, step: 1, value: 30, detents: '0,30,45,60', initText: '30°' },
    { className: 'k5-s', inputId: 'sk5s', valId: 'vk5s', i18n: 'k5LblS', label: 'Displacement s', min: 0.5, max: 12.0, step: 0.5, value: 8.0, detents: '4,8,10', initText: '8.0 m' },
    { className: 'k5-fr hidden', inputId: 'sk5fr', valId: 'vk5fr', i18n: 'k5LblFr', label: 'Friction force f', min: 0, max: 25, step: 1, value: 8, detents: '5,8,12', initText: '8 N' },
    { className: 'k5-m hidden', inputId: 'sk5m', valId: 'vk5m', i18n: 'k5LblM', label: 'Mass m', min: 0.5, max: 10.0, step: 0.5, value: 2.0, detents: '1,2,5', initText: '2.0 kg' },
    { className: 'k5-h hidden', inputId: 'sk5h', valId: 'vk5h', i18n: 'k5LblH', label: 'Start height h₀', min: 1.0, max: 10.0, step: 0.5, value: 6.0, detents: '4,6,8', initText: '6.0 m' },
    { className: 'k5-p hidden', inputId: 'sk5p', valId: 'vk5p', i18n: 'k5LblP', label: 'Engine power P', min: 10, max: 60, step: 1, value: 30, detents: '20,30,40', initText: '30 kW' },
    { className: 'k5-v hidden', inputId: 'sk5v', valId: 'vk5v', i18n: 'k5LblV', label: 'Speed v', min: 4, max: 36, step: 1, value: 15, detents: '10,15,25', initText: '15 m/s' },
    { className: 'k5-r hidden', inputId: 'sk5r', valId: 'vk5r', i18n: 'k5LblR', label: 'Resistive drag R₀', min: 200, max: 2000, step: 50, value: 800, detents: '500,800,1000', initText: '800 N' }
  ],
  eqBoxId: 'fk5',
  eqResultId: 'fk5res'
};

const K6_LAB_DEF = {
  id: 'k6',
  active: false,
  maj: '6',
  min: '1',
  title: 'Deformation of Solids',
  sub: 'Hooke, Young Modulus & Stress–Strain',
  dynInit: 'F = k x · Gradient = k_eff · Shaded triangular area = Elastic energy ½Fx · Drag mass',
  canvasId: 'ck6',
  actions: [
    { id: 'bk6g', aria: 'Pin reference trace' },
    { id: 'bk6p', aria: 'Play or Pause', primary: true },
    { id: 'bk6r', aria: 'Reset' }
  ],
  views: [
    {
      id: 'vK6Modes',
      items: [
        { val: 'hooke', i18n: 'vK6Hooke', label: "Hooke's Law & ½Fx" },
        { val: 'young', i18n: 'vK6Young', label: 'Wire Young Modulus' },
        { val: 'curves', i18n: 'vK6Curves', label: 'Stress–Strain Library' }
      ]
    }
  ],
  hud: [
    { labelId: 'lk6r1', label: 'Extension x', valId: 'rk6x', initText: '10.0 cm', lead: true },
    { labelId: 'lk6r2', label: 'Effective k_eff', valId: 'rk6k', initText: '160 N/m' },
    { labelId: 'lk6r3', label: 'Strain Energy ½Fx', valId: 'rk6ep', initText: '0.80 J' },
    { labelId: 'lk6r4', label: 'Load Force F', valId: 'rk6aux', initText: '16 N' }
  ],
  modes: {
    id: 'k6Modes',
    items: [
      { val: 'a', i18n: 'k6BtnSin', label: 'Single (k)' },
      { val: 'b', i18n: 'k6BtnPar', label: 'Parallel (2k)' },
      { val: 'c', i18n: 'k6BtnSer', label: 'Series (½k)' }
    ]
  },
  controls: [
    { className: 'k6-f', inputId: 'sk6f', valId: 'vk6f', i18n: 'k6LblF', label: 'Applied load F', min: 2, max: 32, step: 1, value: 16, detents: '10,16,24', initText: '16 N' },
    { className: 'k6-k', inputId: 'sk6k', valId: 'vk6k', i18n: 'k6LblK', label: 'Spring constant k', min: 80, max: 300, step: 10, value: 160, detents: '100,160,240', initText: '160 N/m' },
    { className: 'k6-load hidden', inputId: 'sk6load', valId: 'vk6load', i18n: 'k6LblLoad', label: 'Wire load F', min: 20, max: 300, step: 10, value: 120, detents: '80,120,200', initText: '120 N' },
    { className: 'k6-l hidden', inputId: 'sk6l', valId: 'vk6l', i18n: 'k6LblL', label: 'Wire length L', min: 1.0, max: 4.0, step: 0.1, value: 2.5, detents: '1.5,2.5,3.5', initText: '2.5 m' },
    { className: 'k6-d hidden', inputId: 'sk6d', valId: 'vk6d', i18n: 'k6LblD', label: 'Wire diameter d', min: 0.50, max: 1.60, step: 0.05, value: 0.80, detents: '0.6,0.8,1.2', initText: '0.80 mm' },
    { className: 'k6-eps hidden', inputId: 'sk6eps', valId: 'vk6eps', i18n: 'k6LblEps', label: 'Applied strain ε', min: 4, max: 100, step: 1, value: 68, detents: '20,50,72,100', initText: '68 %' }
  ],
  eqBoxId: 'fk6',
  eqResultId: 'fk6res'
};

const MECH_TABS = [
  { id: 'k1', code: '2.1', labelEn: 'Kinematics', labelZh: '运动与抛体', brandPath: GLYPH },
  { id: 'k2', code: '3.1', labelEn: 'Dynamics', labelZh: '动量与碰撞', brandPath: GLYPH },
  { id: 'k3', code: '4.1', labelEn: 'Equilibrium', labelZh: '力矩与平衡', brandPath: GLYPH },
  { id: 'k4', code: '4.3', labelEn: 'Fluids', labelZh: '压强与浮力', brandPath: GLYPH, sepBefore: true },
  { id: 'k5', code: '5.1', labelEn: 'Work & Power', labelZh: '功与能量', brandPath: GLYPH },
  { id: 'k6', code: '6.1', labelEn: 'Materials', labelZh: '固体与杨氏模量', brandPath: GLYPH }
];

export const mechanicsUnit = registerUnit({
  id: 'mechanics',
  status: 'live',
  nameEn: 'Mechanics & Materials',
  nameZh: '力学与固体材料',
  brandEn: 'Mechanics Studio',
  brandZh: 'AS 力学与材料实验室',
  codeLabelEn: 'CIE 9702 · T1–6',
  codeLabelZh: 'CIE 9702 · T1–6',
  subEn: 'Topic 1–6 · 6 Interactive Labs',
  subZh: 'Topic 1–6 · 6 组完整互动实验',
  accentRGB: [2, 132, 199],
  glyphPath: GLYPH,
  tabs: MECH_TABS,
  mount() {
    const host = document.createElement('div');
    host.className = 'unit-host';
    host.dataset.unitHost = 'mechanics';
    host.innerHTML =
      buildLabSection(K1_LAB_DEF) +
      buildLabSection(K2_LAB_DEF) +
      buildLabSection(K3_LAB_DEF) +
      buildLabSection(K4_LAB_DEF) +
      buildLabSection(K5_LAB_DEF) +
      buildLabSection(K6_LAB_DEF);
    return host;
  },
  init(host) {
    canvases.k1 = $('ck1');
    canvases.k2 = $('ck2');
    canvases.k3 = $('ck3');
    canvases.k4 = $('ck4');
    canvases.k5 = $('ck5');
    canvases.k6 = $('ck6');
    hydrateDeclaredHost(host);
    bindMechControls();
    syncK1Controls();
    syncK2Controls();
    syncK3Controls();
    syncK4Controls();
    syncK5Controls();
    syncK6Controls();
  },
  upd: updMech,
  renderEquations: renderMechEquations,
  refreshDynDefault: refreshMechDynDefault,
  stepSprings: stepMechSprings,
  syncLang: syncMechLang
});
