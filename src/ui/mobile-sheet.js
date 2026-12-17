/* ==========================================================================
   Mobile App-Shell Controller (<=640px)
   Single-screen zero-scroll studio: Compact 1-row header, Lab Picker Sheet,
   Concise View Labels, Canvas Focus Toggle & 3-Tab Bottom Work Dock
   ========================================================================== */

import { $, ICO, reducedMotion } from '../core/dom.js';
import { SFX } from '../core/audio.js';
import { APP, canvases, hooks, views, drawActive } from '../core/state.js';
import { T } from '../core/i18n.js';
import { getUnit, getUnits } from '../core/registry.js';
import { CHAPTER_META, MODULE_ACCENTS, STUDIO_SKINS, applySkin, getSkinMeta, setIconHTML } from '../core/theme.js';
import { ensureCanvas, getModOrder, switchTab } from './stage-shell.js';
import { attachLiquidDrop, requestGyroPermissionIfNeeded } from './liquid-optics.js';
import { bindLiquidSlideBar, syncSegThumb } from './liquid-pills.js';
import { triggerDynIsland } from './dyn-pill.js';

let mobInitialized = false;
let pickerOpen = false;
let settingsOpen = false;
let pickerUnitId = null;
let activeMobTab = 'controls'; // 'controls' | 'eq' | 'presets'
let mobFocus = false;

/* Concise zero-truncation mobile sub-view labels (all 62 syllabus views, EN + ZH) */
const MOB_VIEW_SHORT = {
  // Waves (T7-8)
  v1Yx: { en: 'y–x Wave', zh: 'y–x 波形' },
  v1Yt: { en: 'y–t Time', zh: 'y–t 振动' },
  v1Int: { en: 'Intensity', zh: '波强 I' },
  v1CroLive: { en: 'Live Trace', zh: '实时示波' },
  v1CroCal: { en: 'Calipers', zh: '网格游标' },
  v2Wave: { en: 'Wavefronts', zh: '多普勒波前' },
  v2Graph: { en: 'fₒ Graphs', zh: '频率图像' },
  v3Bench: { en: 'Opt. Bench', zh: '光具座' },
  v3Scope: { en: 'Vector', zh: '端面矢量' },
  v3Curve: { en: 'Malus', zh: '马吕斯' },
  v4Live: { en: 'Apparatus', zh: '装置' },
  v4Graph: { en: '0–3T/4', zh: '叠加' },
  v4Phase: { en: 'Phase', zh: '相位' },
  v4Res: { en: 'Fixed λ', zh: '定λ共振' },
  v5Gap: { en: 'Single Gap', zh: '单缝衍射' },
  v5Comp: { en: 'w≈λ vs ≫λ', zh: '缝宽对比' },
  v5Edge: { en: 'Edge', zh: '边缘绕射' },
  v6Bench: { en: 'Opt. Bench', zh: '光具座' },
  v6Super: { en: 'Point P', zh: 'P 点叠加' },
  v6Ripple: { en: 'Wavefronts', zh: '波前模型' },
  v7Angle: { en: 'Protractor', zh: '角度圆盘' },
  v7Screen: { en: 'Flat Screen', zh: '平面屏测距' },
  // Electricity (T9-10)
  vE1Tube: { en: 'Drift Tube', zh: '漂移导管' },
  vE1Step: { en: 'Step Area', zh: '变截面串联' },
  vE1Charge: { en: 'Q = Ne', zh: '电荷量子' },
  vE2Energy: { en: 'V = W/Q', zh: '电势能' },
  vE2Comp: { en: 'Ser vs Par', zh: '串并联功率' },
  vE2Curve: { en: 'P–V Curve', zh: '功率曲线' },
  vE3Iv: { en: 'I–V Curves', zh: 'I–V 曲线' },
  vE3Rho: { en: 'R = ρL/A', zh: '电阻率' },
  vE3Sen: { en: 'LDR / NTC', zh: '光热敏元件' },
  vE4Cir: { en: 'e.m.f. & r', zh: '内阻电路' },
  vE4Vi: { en: 'V–I Graph', zh: 'V–I 图像' },
  vE4Sym: { en: 'IEC Symbols', zh: 'IEC 符号' },
  vE5Loop: { en: '2-Loop', zh: '双回路解算' },
  vE5Derive: { en: 'Ser / Par', zh: '串并联推导' },
  vE5Pot: { en: 'ΣE = ΣV', zh: '电势阶梯' },
  vE6Div: { en: 'Divider', zh: '分压电路' },
  vE6Sen: { en: 'LDR / NTC', zh: '传感分压' },
  vE6Null: { en: 'Null Method', zh: '零偏电位计' },
  // Particles (T11)
  vP1Scat: { en: 'α-Scatter', zh: 'α 金箔散射' },
  vP1Dec: { en: 'Decay', zh: '核衰变配平' },
  vP1Spec: { en: 'α vs β Spec', zh: 'α/β 能谱' },
  vP2Build: { en: 'Builder', zh: '夸克拼装' },
  vP2Beta: { en: 'β Flip', zh: 'β 味变' },
  vP2Table: { en: 'Library', zh: '粒子图鉴' },
  // Mechanics (T1-6)
  vK1Graphs: { en: 's/v/a Graphs', zh: '三联图像' },
  vK1Proj: { en: 'Projectile', zh: '二维抛体' },
  vK1Drop: { en: 'Free Fall', zh: '竖直落抛' },
  vK2Col: { en: 'Air-Track', zh: '气垫碰撞' },
  vK2Term: { en: 'Terminal v', zh: '终端速度' },
  vK2Imp: { en: 'Impulse', zh: '气囊缓冲' },
  vK3Beam: { en: 'Beam', zh: '杠杆力矩' },
  vK3Couple: { en: 'Couple', zh: '力偶证明' },
  vK3Tri: { en: '3-Force', zh: '矢量三角' },
  vK4Hydro: { en: 'p = ρgh', zh: '静水压强' },
  vK4Up: { en: 'Upthrust', zh: '压差浮力' },
  vK4Float: { en: 'Float/Sink', zh: '浮沉视重' },
  vK5Work: { en: 'Work', zh: '斜拉做功' },
  vK5Ramp: { en: 'Energy Bars', zh: '能量柱' },
  vK5Power: { en: 'Power P=Fv', zh: '恒功率' },
  vK6Hooke: { en: 'Hooke ½Fx', zh: '胡克定律' },
  vK6Young: { en: 'Young E', zh: '杨氏模量' },
  vK6Curves: { en: 'Stress–Strain', zh: '三类曲线' }
};

const EXPAND_ICO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="10 2.5 13.5 2.5 13.5 6"/><polyline points="6 13.5 2.5 13.5 2.5 10"/><line x1="13.2" y1="2.8" x2="9.4" y2="6.6"/><line x1="2.8" y1="13.2" x2="6.6" y2="9.4"/></svg>';
const RESTORE_ICO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9.5 6.5 9.5 3"/><polyline points="9.5 6.5 13 6.5"/><polyline points="6.5 9.5 6.5 13"/><polyline points="6.5 9.5 3 9.5"/><line x1="9.7" y1="6.3" x2="13.5" y2="2.5"/><line x1="6.3" y1="9.7" x2="2.5" y2="13.5"/></svg>';
const STUDIO_REPO_URL = 'https://github.com/ziangqwq/double-slit';
const GITHUB_ICO = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0.5a7.5 7.5 0 0 0-2.37 14.62c.38.07.52-.16.52-.36v-1.28c-2.1.46-2.54-.89-2.54-.89-.34-.87-.84-1.1-.84-1.1-.68-.47.05-.46.05-.46.76.05 1.16.78 1.16.78.67 1.15 1.76.82 2.19.63.07-.49.26-.82.48-1.01-1.68-.19-3.44-.84-3.44-3.73 0-.82.29-1.5.78-2.03-.08-.19-.34-.96.07-2 0 0 .64-.2 2.08.78a7.2 7.2 0 0 1 3.78 0c1.44-.98 2.08-.78 2.08-.78.41 1.04.15 1.81.07 2 .49.53.78 1.21.78 2.03 0 2.9-1.77 3.54-3.45 3.72.27.23.51.69.51 1.39v2.06c0 .2.14.43.52.36A7.5 7.5 0 0 0 8 .5Z"/></svg>';
const buildCreditLinkHTML = (extraClass = '') =>
  `<a class="studio-credit-link${extraClass ? ' ' + extraClass : ''}" href="${STUDIO_REPO_URL}" target="_blank" rel="noopener noreferrer" aria-label="Crafted by ziang & qwq — GitHub">${GITHUB_ICO}<span>Crafted by ziang &amp; qwq</span></a>`;

const isMobileViewport = () => window.innerWidth <= 640;

/* Cross-browser dynamic viewport height (--app-vh) for iOS Safari 14+, WeChat, Android Chrome */
export function syncAppViewportHeight() {
  const h = (window.visualViewport && window.visualViewport.height) || window.innerHeight || 844;
  document.documentElement.style.setProperty('--app-vh', `${(h * 0.01).toFixed(3)}px`);
}

function refitActiveCanvas() {
  if (!APP.activeMod || !canvases[APP.activeMod]) return;
  delete views[APP.activeMod];
  requestAnimationFrame(() => {
    if (canvases[APP.activeMod]) {
      ensureCanvas(APP.activeMod);
      drawActive(0);
    }
    const modEl = $(APP.activeMod);
    modEl?.querySelectorAll('.seg, .view-seg, .mob-dock-tabs').forEach(b => syncSegThumb(b, true));
  });
}

/* ---------- Mobile Concise View Labels ---------- */
export function syncMobileViewLabels() {
  const isMob = isMobileViewport();
  const isZh = APP.lang === 'zh';
  document.querySelectorAll('.view-seg button[data-i18n]').forEach(btn => {
    const key = btn.dataset.i18n;
    if (!key) return;
    if (isMob && MOB_VIEW_SHORT[key]) {
      btn.textContent = isZh ? MOB_VIEW_SHORT[key].zh : MOB_VIEW_SHORT[key].en;
    } else {
      const full = T(key);
      if (full && full !== key) btn.textContent = full;
    }
  });
  document.querySelectorAll('.view-seg').forEach(box => syncSegThumb(box, true));
  requestAnimationFrame(() => {
    document.querySelectorAll('.view-seg').forEach(box => syncSegThumb(box, true));
  });
}

/* ---------- Mobile Top Header & Prev/Next Stepper ---------- */
export function syncMobileHeader() {
  const unit = getUnit(APP.activeUnitId);
  if (!unit) return;
  const isZh = APP.lang === 'zh';
  const tab = unit.tabs.find(t => t.id === APP.activeMod) || unit.tabs[0];
  const codeEl = $('mobLabCode');
  const nameEl = $('mobLabName');
  const waveEl = $('mobWavePath');
  const themeBtn = $('mobThemeBtn');
  const prevBtn = $('mobPrevLab');
  const nextBtn = $('mobNextLab');

  if (codeEl && tab) codeEl.textContent = tab.code;
  if (nameEl && tab) nameEl.textContent = isZh ? tab.labelZh : tab.labelEn;
  if (waveEl && tab) waveEl.setAttribute('d', tab.brandPath || unit.glyphPath || 'M1 7h18');
  if (themeBtn) {
    setIconHTML(themeBtn, APP.theme === 'light' ? ICO.moon : ICO.sun);
    themeBtn.setAttribute('aria-label', APP.theme === 'light'
      ? (isZh ? '切换深色模式' : 'Switch to Dark Studio')
      : (isZh ? '切换浅色模式' : 'Switch to Light Ceramic'));
  }

  const order = getModOrder();
  const idx = order.indexOf(APP.activeMod);
  if (prevBtn) prevBtn.disabled = order.length <= 1;
  if (nextBtn) nextBtn.disabled = order.length <= 1;
  if (prevBtn) prevBtn.setAttribute('aria-label', isZh ? '上一个实验' : 'Previous lab');
  if (nextBtn) nextBtn.setAttribute('aria-label', isZh ? '下一个实验' : 'Next lab');
  if (idx >= 0 && $('mobLabTrigger')) {
    $('mobLabTrigger').setAttribute('aria-label', `${tab.code} ${isZh ? tab.labelZh : tab.labelEn}`);
  }
  if (settingsOpen) renderMobSettingsPopover();
  if (pickerOpen) renderMobLabPicker();
}

/* ---------- Mobile Mini Equation Mirror (4-Way Linkage Inside Controls Tab) ---------- */
export function syncMobileMiniEq() {
  document.querySelectorAll('.module').forEach(mod => {
    const mini = mod.querySelector('.mob-mini-eq-math');
    const hero = mod.querySelector('.eq-math .eq-hero');
    if (!mini || !hero) return;
    // Clone hero formula inner HTML without duplicate IDs; preserves .eq-var[data-scrub] for live slider highlight!
    mini.innerHTML = hero.innerHTML.replace(/\sid="[^"]*"/g, '');
  });
}

/* ---------- Mobile 3-Tab Work Dock & Focus Canvas Mode ---------- */
function syncDockTabLabels() {
  const isZh = APP.lang === 'zh';
  const labels = {
    controls: isZh ? '调参' : 'Controls',
    eq: isZh ? '公式' : 'Formula',
    presets: isZh ? '预设' : 'Presets'
  };
  document.querySelectorAll('.mob-dock-tabs button[data-mob-tab]').forEach(btn => {
    const k = btn.dataset.mobTab;
    if (labels[k]) btn.textContent = labels[k];
  });
  document.querySelectorAll('.mob-mini-eq-tag').forEach(el => {
    el.textContent = isZh ? '公式 ›' : 'Eq ›';
  });
  document.querySelectorAll('.mob-focus-btn').forEach(btn => {
    btn.innerHTML = mobFocus ? RESTORE_ICO : EXPAND_ICO;
    btn.classList.toggle('is-active', mobFocus);
    btn.setAttribute('aria-label', mobFocus
      ? (isZh ? '退出专注画布' : 'Exit canvas focus')
      : (isZh ? '放大专注画布' : 'Focus canvas'));
  });
}

export function setMobileDockTab(tabName, opts = {}) {
  const { silent = false } = opts;
  const next = tabName === 'eq' || tabName === 'presets' ? tabName : 'controls';
  const prev = activeMobTab;
  const wasFocus = mobFocus;
  if (mobFocus) setMobileCanvasFocus(false, { silent: true });
  activeMobTab = next;

  document.querySelectorAll('.inspector:not(.bp-inspector)').forEach(ins => {
    ins.dataset.mobTab = activeMobTab;
    const bar = ins.querySelector('.mob-dock-tabs');
    if (bar) {
      bar.querySelectorAll('button[data-mob-tab]').forEach(b => {
        b.classList.toggle('active', b.dataset.mobTab === activeMobTab);
      });
      syncSegThumb(bar, wasFocus);
    }
    const body = ins.querySelector('.mob-dock-body');
    if (body) {
      body.scrollTop = 0;
      if (prev !== next && !reducedMotion.matches) {
        body.classList.remove('is-tab-pop');
        void body.offsetWidth;
        body.classList.add('is-tab-pop');
        body.addEventListener('animationend', () => body.classList.remove('is-tab-pop'), { once: true });
      }
    }
  });

  // Ensure active controls seg thumbs align when switching back to controls tab
  if (activeMobTab === 'controls') {
    requestAnimationFrame(() => {
      $(APP.activeMod)?.querySelectorAll('.inspector .seg').forEach(s => syncSegThumb(s, true));
    });
  }
  if (!silent) SFX.switchClick(activeMobTab !== 'controls');
}

export function setMobileCanvasFocus(on, opts = {}) {
  const { silent = false } = opts;
  mobFocus = Boolean(on) && isMobileViewport();
  document.body.classList.toggle('is-mob-focus', mobFocus);
  syncDockTabLabels();
  if (!silent) {
    SFX.switchClick(mobFocus);
    if (APP.activeMod) {
      const isZh = APP.lang === 'zh';
      triggerDynIsland(APP.activeMod, {
        badge: isZh ? '专注' : 'FOCUS',
        text: mobFocus
          ? (isZh ? '专注大画布 · 双击画布退出' : 'Canvas Focus · Double-tap to exit')
          : (isZh ? '已恢复标准双栏工作台' : 'Standard workspace restored'),
        tone: 'focus',
        durationMs: 1700,
        sound: false
      });
    }
  }
  refitActiveCanvas();
}

/* ---------- Mobile Lab Picker Bottom Sheet (All 4 Units · 21 Labs · Grouped by CIE Topic) ---------- */
const UNIT_TOPIC_GROUPS = {
  waves: [
    { en: 'Topic 7 · Waves', zh: 'Topic 7 · 机械波与电磁波', ids: ['m1', 'm2', 'm3'] },
    { en: 'Topic 8 · Superposition', zh: 'Topic 8 · 波的叠加与干涉', ids: ['m4', 'm5', 'm6', 'm7'] }
  ],
  electricity: [
    { en: 'Topic 9 · Electricity', zh: 'Topic 9 · 电流、电势与电阻', ids: ['e1', 'e2', 'e3'] },
    { en: 'Topic 10 · D.C. Circuits', zh: 'Topic 10 · 直流电路与分压', ids: ['e4', 'e5', 'e6'] }
  ],
  mechanics: [
    { en: 'Topics 1–4 · Motion, Forces & Fluids', zh: 'Topics 1–4 · 运动、力矩与流体', ids: ['k1', 'k2', 'k3', 'k4'] },
    { en: 'Topics 5–6 · Energy & Solids', zh: 'Topics 5–6 · 功与能量 · 固体材料', ids: ['k5', 'k6'] }
  ],
  particles: [
    { en: 'Topic 11 · Particle Physics', zh: 'Topic 11 · 原子核与夸克模型', ids: ['p1', 'p2'] }
  ]
};

function getLabAccentRGB(modId, fallbackRgb = [47, 91, 255]) {
  const acc = MODULE_ACCENTS[modId];
  if (!acc) return fallbackRgb;
  if (Array.isArray(acc)) return acc;
  return (APP.theme === 'dark' ? acc.dark : acc.light) || acc.light || fallbackRgb;
}

function bindPickerPullToClose(sheet) {
  const zone = sheet.querySelector('.mob-pk-drag-zone');
  const scrim = $('mobLabScrim');
  if (!zone || zone.dataset.dragBound) return;
  zone.dataset.dragBound = '1';
  let startY = 0;
  let curDy = 0;
  let lastY = 0;
  let lastT = 0;
  let vel = 0;
  let dragging = false;

  zone.addEventListener('pointerdown', e => {
    if (e.target.closest('button') || e.button !== 0) return;
    dragging = true;
    startY = e.clientY;
    lastY = e.clientY;
    lastT = performance.now();
    curDy = 0;
    vel = 0;
    sheet.classList.add('is-dragging');
    zone.setPointerCapture(e.pointerId);
  });
  zone.addEventListener('pointermove', e => {
    if (!dragging) return;
    const now = performance.now();
    const dt = Math.max(8, now - lastT);
    vel = (e.clientY - lastY) / dt;
    lastY = e.clientY;
    lastT = now;
    const raw = e.clientY - startY;
    curDy = raw >= 0 ? raw : raw * 0.16; // rubber-band resistance upward
    sheet.style.transform = `translate3d(0, ${curDy.toFixed(1)}px, 0)`;
    if (scrim && curDy > 0) {
      scrim.style.opacity = String(Math.max(0, 1 - curDy / 280));
    }
  });
  const finish = () => {
    if (!dragging) return;
    dragging = false;
    sheet.classList.remove('is-dragging');
    sheet.style.transform = '';
    if (scrim) scrim.style.opacity = '';
    if (curDy > 72 || vel > 0.45) {
      SFX.tick(720);
      setMobLabPickerOpen(false);
    }
  };
  zone.addEventListener('pointerup', finish);
  zone.addEventListener('pointercancel', finish);
}

function renderMobLabPicker(instantThumb = false) {
  const sheet = $('mobLabPicker');
  if (!sheet) return;
  const isZh = APP.lang === 'zh';
  const units = getUnits();
  if (!pickerUnitId || !getUnit(pickerUnitId)) pickerUnitId = APP.activeUnitId;
  const curUnit = getUnit(pickerUnitId) || units[0];
  const curUnitRgb = (curUnit.accentRGB || [47, 91, 255]).join(',');
  sheet.style.setProperty('--pk-unit-rgb', curUnitRgb);

  const unitBtns = units.map(u => {
    const active = u.id === curUnit.id;
    const rgb = (u.accentRGB || [47, 91, 255]).join(',');
    const shortName = isZh
      ? (u.id === 'mechanics' ? '力学' : u.id === 'waves' ? '波动' : u.id === 'electricity' ? '电学' : '粒子')
      : (u.id === 'mechanics' ? 'Mech' : u.id === 'waves' ? 'Waves' : u.id === 'electricity' ? 'Elec' : 'Part');
    return `<button type="button" class="mob-pk-unit${active ? ' active' : ''}" data-pk-unit="${u.id}" style="--u-rgb:${rgb}">
      <span class="mob-pk-dot" aria-hidden="true"></span>
      <span>${shortName}</span>
      <span class="mob-pk-cnt">${u.tabs.length}</span>
    </button>`;
  }).join('');

  const groupsDef = UNIT_TOPIC_GROUPS[curUnit.id] || [{ en: curUnit.nameEn, zh: curUnit.nameZh, ids: curUnit.tabs.map(t => t.id) }];
  const tabMap = new Map(curUnit.tabs.map(t => [t.id, t]));
  const groupsHtml = groupsDef.map(g => {
    const rows = g.ids.map(id => tabMap.get(id)).filter(Boolean).map(t => {
      const active = curUnit.id === APP.activeUnitId && t.id === APP.activeMod;
      const meta = CHAPTER_META[t.id];
      const title = isZh ? (meta?.zh || t.labelZh) : (meta?.en || t.labelEn);
      const sub = isZh ? (meta?.zhSub || '') : (meta?.enSub || '');
      const labRgb = getLabAccentRGB(t.id, curUnit.accentRGB).join(',');
      return `<button type="button" class="mob-pk-lab${active ? ' active' : ''}" data-pk-unit="${curUnit.id}" data-pk-mod="${t.id}" style="--lab-rgb:${labRgb}">
        <span class="mob-pk-code">${t.code}</span>
        <span class="mob-pk-meta">
          <span class="mob-pk-title">${title}</span>
          ${sub ? `<span class="mob-pk-sub">${sub}</span>` : ''}
        </span>
        ${active
          ? `<span class="mob-pk-live">${isZh ? '当前' : 'Active'}</span>`
          : `<span class="mob-pk-arrow" aria-hidden="true"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="4.5 2.5 8 6 4.5 9.5"/></svg></span>`}
      </button>`;
    }).join('');
    return `<div class="mob-pk-sec">
      <div class="mob-pk-sec-head">${isZh ? g.zh : g.en}</div>
      <div class="mob-pk-group">${rows}</div>
    </div>`;
  }).join('');

  const unitFull = isZh ? curUnit.nameZh : curUnit.nameEn;
  const unitSub = isZh ? curUnit.subZh : curUnit.subEn;

  sheet.innerHTML = `
    <div class="mob-pk-drag-zone">
      <div class="mob-pk-pill" aria-hidden="true"></div>
      <div class="mob-pk-head">
        <div class="mob-pk-head-txt">
          <span class="mob-pk-kicker">${isZh ? 'CIE 9702 AS 全考纲目录' : 'CIE 9702 AS Lab Directory'}</span>
          <strong class="mob-pk-unit-title">${unitFull}</strong>
          <span class="mob-pk-unit-sub">${unitSub}</span>
        </div>
        <button type="button" class="mob-pk-close" id="mobPkClose" aria-label="${isZh ? '关闭目录' : 'Close directory'}">
          <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="3" x2="11" y2="11"/><line x1="11" y1="3" x2="3" y2="11"/></svg>
        </button>
      </div>
    </div>
    <div class="mob-pk-units" id="mobPkUnits" role="tablist">
      <span class="seg-thumb" aria-hidden="true"></span>
      ${unitBtns}
    </div>
    <div class="mob-pk-list">${groupsHtml}</div>
    <div class="mob-pk-credit">${buildCreditLinkHTML()}</div>
  `;

  bindPickerPullToClose(sheet);
  const unitsBar = sheet.querySelector('#mobPkUnits');
  if (unitsBar) {
    syncSegThumb(unitsBar, instantThumb);
    requestAnimationFrame(() => syncSegThumb(unitsBar, true));
  }

  sheet.querySelector('#mobPkClose')?.addEventListener('click', () => setMobLabPickerOpen(false));
  sheet.querySelectorAll('.mob-pk-unit').forEach(btn => {
    btn.addEventListener('click', () => {
      const uid = btn.dataset.pkUnit;
      if (uid && uid !== pickerUnitId) {
        pickerUnitId = uid;
        SFX.tick(900);
        renderMobLabPicker(false);
      }
    });
  });
  sheet.querySelectorAll('.mob-pk-lab').forEach(btn => {
    btn.addEventListener('click', () => {
      const uid = btn.dataset.pkUnit;
      const mid = btn.dataset.pkMod;
      setMobLabPickerOpen(false);
      SFX.tick(960);
      if (uid && uid !== APP.activeUnitId) {
        hooks.switchUnit?.(uid, mid);
      } else if (mid && mid !== APP.activeMod) {
        switchTab(mid);
      }
    });
  });
}

export function setMobLabPickerOpen(open) {
  const sheet = $('mobLabPicker');
  const scrim = $('mobLabScrim');
  const trigger = $('mobLabTrigger');
  if (!sheet || !scrim) return;
  if (open && settingsOpen) setMobSettingsOpen(false);
  pickerOpen = Boolean(open);
  if (pickerOpen) {
    pickerUnitId = APP.activeUnitId;
    renderMobLabPicker(true);
  }
  sheet.classList.toggle('is-open', pickerOpen);
  sheet.setAttribute('aria-hidden', pickerOpen ? 'false' : 'true');
  scrim.classList.toggle('is-open', pickerOpen);
  scrim.setAttribute('aria-hidden', pickerOpen ? 'false' : 'true');
  if (trigger) {
    trigger.classList.toggle('is-open', pickerOpen);
    trigger.setAttribute('aria-expanded', pickerOpen ? 'true' : 'false');
  }
}

/* ---------- Mobile Settings Popover (5 Studio Skins + Language + Sound + Focus) ---------- */
function renderMobSettingsPopover() {
  const pop = $('mobSettingsPop');
  if (!pop) return;
  const isZh = APP.lang === 'zh';
  const soundOn = Boolean(SFX.on);
  const activeSkin = getSkinMeta();
  const skinBtns = STUDIO_SKINS.map(sk => {
    const isAct = sk.id === activeSkin.id;
    const lbl = isZh ? sk.zh.slice(-2) : (sk.id === 'braun' ? 'Braun' : sk.id === 'blueprint' ? 'Blue' : sk.id === 'phosphor' ? 'CRT' : sk.id === 'dark' ? 'Dark' : 'Light');
    return `<button type="button" class="mob-skin-btn${isAct ? ' active' : ''}" data-mob-skin="${sk.id}" aria-label="${isZh ? sk.subZh : sk.subEn}" aria-pressed="${isAct ? 'true' : 'false'}">
      <span class="mob-skin-dot" style="--sw-bg:${sk.swatch}" aria-hidden="true"></span>
      <span class="mob-skin-lbl">${lbl}</span>
    </button>`;
  }).join('');

  pop.innerHTML = `
    <div class="mob-skin-sec" role="group" aria-label="${isZh ? '工坊材质皮肤' : 'Studio Finish'}">
      <div class="mob-skin-head">
        <span class="mob-skin-kicker">${isZh ? '工坊材质' : 'Studio Finish'}</span>
        <span class="mob-skin-cur">${isZh ? activeSkin.zh : activeSkin.en}</span>
      </div>
      <div class="mob-skin-row">${skinBtns}</div>
    </div>
    <button type="button" class="mob-set-row" id="mobSetLang" role="menuitem">
      <span class="mob-set-lbl">${isZh ? '界面语言' : 'Language'}</span>
      <span class="mob-set-val">${isZh ? '中文 → EN' : 'EN → 中文'}</span>
    </button>
    <button type="button" class="mob-set-row" id="mobSetSound" role="menuitem">
      <span class="mob-set-lbl">${isZh ? '触感音效' : 'Tactile Sound'}</span>
      <span class="mob-set-val">${soundOn ? (isZh ? '已开启' : 'On') : (isZh ? '已静音' : 'Muted')}</span>
    </button>
    <button type="button" class="mob-set-row" id="mobSetFocus" role="menuitem">
      <span class="mob-set-lbl">${isZh ? '专注大画布' : 'Canvas Focus'}</span>
      <span class="mob-set-val">${mobFocus ? (isZh ? '退出' : 'Exit') : (isZh ? '开启' : 'Expand')}</span>
    </button>
    <div class="mob-set-credit">${buildCreditLinkHTML()}</div>
  `;

  pop.querySelectorAll('.mob-skin-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const sid = btn.dataset.mobSkin;
      if (!sid || sid === APP.skin) return;
      SFX.tick(sid === 'phosphor' ? 1120 : sid === 'blueprint' ? 980 : 900);
      applySkin(sid);
      syncMobileHeader();
      renderMobSettingsPopover();
    });
  });
  pop.querySelector('#mobSetLang')?.addEventListener('click', () => {
    const nextBtn = APP.lang === 'zh' ? $('langEn') : $('langZh');
    nextBtn?.click();
    renderMobSettingsPopover();
  });
  pop.querySelector('#mobSetSound')?.addEventListener('click', () => {
    $('soundBtn')?.click();
    renderMobSettingsPopover();
  });
  pop.querySelector('#mobSetFocus')?.addEventListener('click', () => {
    setMobSettingsOpen(false);
    setMobileCanvasFocus(!mobFocus);
  });
}

export function setMobSettingsOpen(open) {
  const pop = $('mobSettingsPop');
  const btn = $('mobMoreBtn');
  if (!pop || !btn) return;
  if (open && pickerOpen) setMobLabPickerOpen(false);
  settingsOpen = Boolean(open);
  if (settingsOpen) renderMobSettingsPopover();
  pop.classList.toggle('is-open', settingsOpen);
  pop.setAttribute('aria-hidden', settingsOpen ? 'false' : 'true');
  btn.classList.toggle('is-open', settingsOpen);
  btn.setAttribute('aria-expanded', settingsOpen ? 'true' : 'false');
}

/* ---------- Hydrate Per-Module Inspector into 3-Tab Bottom Work Dock ---------- */
function hydrateInspectorMobileDock(ins) {
  if (!ins || ins.dataset.mobDockReady) return;
  ins.dataset.mobDockReady = '1';
  ins.dataset.mobTab = activeMobTab;

  // Wrap existing inspector children inside .mob-dock-body (transparent on desktop via display:contents!)
  const body = document.createElement('div');
  body.className = 'mob-dock-body';
  while (ins.firstChild) {
    body.appendChild(ins.firstChild);
  }

  // Insert 1-line mini equation mirror inside .mob-dock-body at top of Controls tab
  const miniEq = document.createElement('button');
  miniEq.type = 'button';
  miniEq.className = 'mob-mini-eq';
  miniEq.innerHTML = '<span class="mob-mini-eq-math"></span><span class="mob-mini-eq-tag">Eq ›</span>';
  miniEq.addEventListener('click', () => setMobileDockTab('eq'));
  body.insertBefore(miniEq, body.firstChild);

  // Append untruncated interaction tip inside .eq-section (visible on Formula tab)
  const eqSec = body.querySelector('.eq-section');
  if (eqSec && !eqSec.querySelector('.mob-eq-tip')) {
    const tip = document.createElement('div');
    tip.className = 'mob-eq-tip';
    const modEl = ins.closest('.module');
    const curDyn = modEl?.querySelector('.dyn-txt')?.textContent || '';
    tip.innerHTML = `<span class="mob-eq-tip-dot" aria-hidden="true"></span><span class="mob-eq-tip-txt">${curDyn}</span>`;
    eqSec.appendChild(tip);
  }

  // Create 3-tab segmented dock bar at top of .inspector
  const tabBar = document.createElement('div');
  tabBar.className = 'mob-dock-tabs';
  tabBar.setAttribute('role', 'tablist');
  tabBar.innerHTML = `
    <span class="seg-thumb" aria-hidden="true"></span>
    <button type="button" role="tab" class="${activeMobTab === 'controls' ? 'active' : ''}" data-mob-tab="controls">Controls</button>
    <button type="button" role="tab" class="${activeMobTab === 'eq' ? 'active' : ''}" data-mob-tab="eq">Formula</button>
    <button type="button" role="tab" class="${activeMobTab === 'presets' ? 'active' : ''}" data-mob-tab="presets">Presets</button>
  `;
  tabBar.querySelectorAll('button[data-mob-tab]').forEach(btn => {
    attachLiquidDrop(btn, { pull: 1.5, tilt: 1.6, hoverScale: 1.03, squashX: 1.06, squashY: 0.90, rim: false, skipWhenActive: true, k: 450, d: 8.4, kick: 0.85 });
    btn.addEventListener('click', () => setMobileDockTab(btn.dataset.mobTab));
  });
  bindLiquidSlideBar(tabBar, 'button', false);

  ins.appendChild(tabBar);
  ins.appendChild(body);
  if (!ins.querySelector('.studio-credit')) {
    const credit = document.createElement('div');
    credit.className = 'studio-credit';
    credit.innerHTML = buildCreditLinkHTML();
    ins.appendChild(credit);
  }

  // Horizontal swipe gesture on .mob-dock-body -> switch Controls <-> Formula <-> Presets
  // Strictly ignores interactions starting on sliders, seg pills, EM bar, or scrubbable equations!
  const DOCK_ORDER = ['controls', 'eq', 'presets'];
  let swStartX = 0;
  let swStartY = 0;
  let swStartT = 0;
  let swTrack = false;
  body.addEventListener('pointerdown', e => {
    if (!isMobileViewport() || e.button !== 0) return;
    if (e.target.closest('input, .t-slider, .t-track, .seg, .em-bar, .eq-var[data-scrub]')) {
      swTrack = false;
      return;
    }
    swTrack = true;
    swStartX = e.clientX;
    swStartY = e.clientY;
    swStartT = performance.now();
  }, { passive: true });
  body.addEventListener('pointerup', e => {
    if (!swTrack) return;
    swTrack = false;
    const dx = e.clientX - swStartX;
    const dy = e.clientY - swStartY;
    const dt = performance.now() - swStartT;
    if (dt < 420 && Math.abs(dx) >= 54 && Math.abs(dx) > Math.abs(dy) * 1.65) {
      const idx = DOCK_ORDER.indexOf(activeMobTab);
      const nextIdx = dx < 0 ? Math.min(DOCK_ORDER.length - 1, idx + 1) : Math.max(0, idx - 1);
      if (nextIdx !== idx) {
        setMobileDockTab(DOCK_ORDER[nextIdx]);
      }
    }
  }, { passive: true });
  body.addEventListener('pointercancel', () => { swTrack = false; }, { passive: true });

  // Inject Focus Canvas toggle button inside the sibling stage's .float-actions + double-tap canvas gesture
  const modEl = ins.closest('.module');
  const floatActs = modEl?.querySelector('.float-actions');
  if (floatActs && !floatActs.querySelector('.mob-focus-btn')) {
    const fBtn = document.createElement('button');
    fBtn.type = 'button';
    fBtn.className = 'act mob-focus-btn';
    fBtn.innerHTML = EXPAND_ICO;
    fBtn.setAttribute('aria-label', 'Focus canvas');
    fBtn.addEventListener('click', () => setMobileCanvasFocus(!mobFocus));
    floatActs.appendChild(fBtn);
  }
  const cWrap = modEl?.querySelector('.canvas-wrap');
  if (cWrap && !cWrap.dataset.dblTapBound) {
    cWrap.dataset.dblTapBound = '1';
    let tapX = 0;
    let tapY = 0;
    let tapDownT = 0;
    let lastTapT = 0;
    let lastTapX = 0;
    let lastTapY = 0;
    cWrap.addEventListener('pointerdown', e => {
      if (!isMobileViewport() || e.target.closest('button')) return;
      tapX = e.clientX;
      tapY = e.clientY;
      tapDownT = performance.now();
    }, { passive: true });
    cWrap.addEventListener('pointerup', e => {
      if (!isMobileViewport() || !tapDownT || e.target.closest('button')) return;
      const now = performance.now();
      const move = Math.hypot(e.clientX - tapX, e.clientY - tapY);
      const held = now - tapDownT;
      tapDownT = 0;
      if (move > 10 || held > 240) {
        lastTapT = 0;
        return;
      }
      if (lastTapT && (now - lastTapT) < 320 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 30) {
        lastTapT = 0;
        setMobileCanvasFocus(!mobFocus);
      } else {
        lastTapT = now;
        lastTapX = e.clientX;
        lastTapY = e.clientY;
      }
    }, { passive: true });
  }
}

function bindGlobalMobileBarOnce() {
  if (mobInitialized) return;
  mobInitialized = true;
  syncAppViewportHeight();

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      syncAppViewportHeight();
      if (isMobileViewport()) refitActiveCanvas();
    }, { passive: true });
  }
  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      syncAppViewportHeight();
      syncMobileSheetPosition(true);
      refitActiveCanvas();
    }, 180);
  }, { passive: true });

  // Attach Apple iOS 26 Liquid Glass droplet physics to mobile header chapter pill & action controls
  if ($('mobLabTrigger')) {
    attachLiquidDrop($('mobLabTrigger'), {
      pull: 2.2, tilt: 2.4, hoverScale: 1.022, squashX: 1.055, squashY: 0.91, rim: true, k: 450, d: 8.2, kick: 1.05
    });
  }
  ['mobPrevLab', 'mobNextLab', 'mobThemeBtn', 'mobMoreBtn'].forEach(id => {
    const el = $(id);
    if (el) {
      attachLiquidDrop(el, {
        pull: 3.0, tilt: 3.6, hoverScale: 1.07, squashX: 1.14, squashY: 0.83, rim: true, k: 460, d: 7.8, kick: 1.15
      });
    }
  });

  $('mobLabTrigger')?.addEventListener('click', e => {
    e.stopPropagation();
    requestGyroPermissionIfNeeded();
    SFX.tick(pickerOpen ? 760 : 940);
    setMobLabPickerOpen(!pickerOpen);
  });
  $('mobLabScrim')?.addEventListener('click', () => setMobLabPickerOpen(false));

  $('mobPrevLab')?.addEventListener('click', () => {
    const order = getModOrder();
    if (order.length <= 1) return;
    const idx = Math.max(0, order.indexOf(APP.activeMod));
    switchTab(order[(idx - 1 + order.length) % order.length]);
  });
  $('mobNextLab')?.addEventListener('click', () => {
    const order = getModOrder();
    if (order.length <= 1) return;
    const idx = Math.max(0, order.indexOf(APP.activeMod));
    switchTab(order[(idx + 1) % order.length]);
  });

  $('mobThemeBtn')?.addEventListener('click', () => {
    const btn = $('mobThemeBtn');
    btn.classList.add('spin');
    setTimeout(() => btn.classList.remove('spin'), 380);
    $('themeBtn')?.click();
  });

  $('mobMoreBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    requestGyroPermissionIfNeeded();
    SFX.tick(settingsOpen ? 760 : 920);
    setMobSettingsOpen(!settingsOpen);
  });

  document.addEventListener('click', e => {
    if (settingsOpen) {
      const pop = $('mobSettingsPop');
      const btn = $('mobMoreBtn');
      if (pop && btn && !pop.contains(e.target) && !btn.contains(e.target)) {
        setMobSettingsOpen(false);
      }
    }
  });
}

/* ---------- Public Lifecycle Hooks ---------- */
export function syncMobileDockDOM() {
  document.querySelectorAll('.inspector:not(.bp-inspector)').forEach(hydrateInspectorMobileDock);
  if (!isMobileViewport()) {
    if (mobFocus) {
      mobFocus = false;
      document.body.classList.remove('is-mob-focus');
    }
    if (pickerOpen) setMobLabPickerOpen(false);
    if (settingsOpen) setMobSettingsOpen(false);
  }
}

export function syncMobileSheetPosition(instant = false) {
  syncAppViewportHeight();
  syncMobileViewLabels();
  syncMobileHeader();
  syncDockTabLabels();
  syncMobileMiniEq();
  if (isMobileViewport()) {
    const activeIns = $(APP.activeMod)?.querySelector('.inspector:not(.bp-inspector)');
    const bar = activeIns?.querySelector('.mob-dock-tabs');
    if (bar) syncSegThumb(bar, instant);
    activeIns?.querySelectorAll('.seg').forEach(s => syncSegThumb(s, instant));
  }
}

export function scheduleMobileSheetNudge() {
  // No legacy bottom-sheet nudge needed under the zero-occlusion 3-tab App Shell
}

export function initMobileSheets() {
  bindGlobalMobileBarOnce();
  syncMobileDockDOM();
  syncMobileSheetPosition(true);
}

hooks.syncMobileDockDOM = syncMobileDockDOM;
hooks.syncMobileSheetPosition = syncMobileSheetPosition;
hooks.scheduleMobileSheetNudge = scheduleMobileSheetNudge;
hooks.syncMobileHeader = syncMobileHeader;
hooks.syncMobileMiniEq = syncMobileMiniEq;
hooks.syncMobileViewLabels = syncMobileViewLabels;
