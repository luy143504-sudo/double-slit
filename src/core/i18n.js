/* ==========================================================================
   Bilingual Dictionary Core (EN / 中文) + Unit Dictionary Merger
   ========================================================================== */

import { APP } from './state.js';

export const I18N = {
  en: {
    docTitle: 'CIE AS Physics (9702) · Interactive Studio',
    unitMenuTitle: 'AS Physics Units',
    unitMenuHint: 'Switch Topic',
    unitCoachDesktop: 'Switch AS Physics units · ⌘K',
    unitCoachTouch: 'Tap to switch AS Physics units',
    statusLive: 'Live',
    statusNext: 'Next Up',
    statusPlanned: 'Planned',
    bpOutcomes: 'CIE 9702 (2025–2027) Learning Outcomes',
    bpViews: 'Planned Interactive Views',
    bpEquations: 'Core Syllabus Equations',
    bpStatusTitle: 'Modular Blueprint',
    bpNoteText: 'This lab slot is routed and aligned with the CIE AS Physics (9702) 2025–2027 syllabus. Interactive Canvas simulation will be added next inside <code>src/labs/</code> without altering the Waves engine.',
    bpReturnWaves: 'Return to Waves Studio (T7–8)',
    bpTabHint: 'Switch modules in top bar or open unit menu',
    pause: 'Pause',
    play: 'Play',
    reset: 'Reset',
    formulaTag: 'Official Equation',
    eqHint: 'Hover or drag symbols',
    eqHintTouch: 'Drag equation symbols',
    presetTag: 'Quick Presets',
    sheetExpand: 'Expand',
    sheetCollapse: 'Collapse',
    ghostPin: 'Pin reference trace',
    ghostClear: 'Clear reference trace',
    ghostPinnedMsg: 'Reference trace pinned — adjust controls to compare',
    ghostClearedMsg: 'Reference trace cleared',
    ghostLegend: 'Ref'
  },
  zh: {
    docTitle: 'CIE AS Physics (9702) · 互动物理实验室',
    unitMenuTitle: 'AS 物理学科单元',
    unitMenuHint: '切换章节',
    unitCoachDesktop: '点击切换 AS 物理单元 · ⌘K',
    unitCoachTouch: '点按切换 AS 物理单元',
    statusLive: '已上线',
    statusNext: '下一阶段',
    statusPlanned: '规划中',
    bpOutcomes: 'CIE 9702 (2025–2027) 考纲核心要求',
    bpViews: '规划交互视图',
    bpEquations: '考纲官方核心公式',
    bpStatusTitle: '模块化实验蓝图',
    bpNoteText: '该实验模块已完成考纲校对与路由注册（严格对标 9702 2025–2027）。交互式 Canvas 实验将在下一步直接在 <code>src/labs/</code> 内实现，与波动引擎完全隔离互不干扰。',
    bpReturnWaves: '返回波动与叠加实验室 (T7–8)',
    bpTabHint: '点击顶栏切换考点，或点击左上角切换学科单元',
    pause: '暂停',
    play: '播放',
    reset: '重置',
    formulaTag: '考纲官方公式',
    eqHint: '悬停高亮 · 拖动调参',
    eqHintTouch: '左右拖动符号可调参',
    presetTag: '快速预设',
    sheetExpand: '展开参数',
    sheetCollapse: '收起参数',
    ghostPin: '锁定参考对比曲线',
    ghostClear: '清除参考对比曲线',
    ghostPinnedMsg: '已锁定参考曲线 — 调节参数即可虚线对比',
    ghostClearedMsg: '已清除参考曲线',
    ghostLegend: '参考'
  }
};

export function registerI18n(enDict = {}, zhDict = {}) {
  Object.assign(I18N.en, enDict);
  Object.assign(I18N.zh, zhDict);
}

export const T = key => I18N[APP.lang][key];
