/* ==========================================================================
   Mobile Below-Stage Equation/Presets & Collapsible Controls Drawer (<=640px)
   ========================================================================== */

import { $, reducedMotion } from '../core/dom.js';
import { SFX } from '../core/audio.js';
import { APP, hooks } from '../core/state.js';

const MOB_HINT_KEY = 'cie9702_mob_sheet_hint';
let mobNudgeTimers = [];
let mobNudgeStarted = false;
let lastMobScrollY = 0;
let mobScrolledDown = false;
let mobScrollLockUntil = 0;

export function markMobileSheetHintSeen() {
  mobNudgeTimers.forEach(clearTimeout);
  mobNudgeTimers = [];
  document.querySelectorAll('.inspector:not(.bp-inspector)').forEach(ins => ins.classList.remove('sheet-nudge'));
  try { localStorage.setItem(MOB_HINT_KEY, '1'); } catch {}
}

export function scheduleMobileSheetNudge() {
  if (mobNudgeStarted || window.innerWidth > 640 || reducedMotion.matches || APP.mobileSheetState !== 'open') return;
  try { if (localStorage.getItem(MOB_HINT_KEY) === '1') return; } catch {}
  mobNudgeStarted = true;
  const t1 = setTimeout(() => {
    if (window.innerWidth > 640 || APP.mobileSheetState !== 'open') return;
    const activeIns = $(APP.activeMod)?.querySelector('.inspector:not(.bp-inspector)');
    if (!activeIns || activeIns.classList.contains('sheet-dragging')) return;
    document.querySelectorAll('.inspector:not(.bp-inspector)').forEach(ins => {
      ins.classList.add('sheet-nudge');
      ins.style.setProperty('--sheet-y', '18px');
    });
    const t2 = setTimeout(() => {
      document.querySelectorAll('.inspector:not(.bp-inspector)').forEach(ins => {
        if (APP.mobileSheetState === 'open' && !ins.classList.contains('sheet-dragging')) {
          ins.style.setProperty('--sheet-y', '0px');
        }
      });
      const t3 = setTimeout(() => markMobileSheetHintSeen(), 320);
      mobNudgeTimers.push(t3);
    }, 360);
    mobNudgeTimers.push(t2);
  }, 900);
  mobNudgeTimers.push(t1);
}

export function syncMobileSheetLabels() {
  const isPeek = APP.mobileSheetState === 'peek';
  const hintTxt = isPeek
    ? (APP.lang === 'zh' ? '上滑或点按调参数' : 'Swipe up for controls')
    : (APP.lang === 'zh' ? '参数 · 下滑看公式' : 'Swipe down for equations');
  const btnTxt = isPeek ? (APP.lang === 'zh' ? '展开' : 'Adjust') : (APP.lang === 'zh' ? '收起' : 'Hide');
  document.querySelectorAll('.inspector:not(.bp-inspector)').forEach(ins => ins.classList.toggle('is-peek', isPeek));
  document.querySelectorAll('.sheet-handle').forEach(h => {
    const ht = h.querySelector('.sheet-hint');
    const bt = h.querySelector('.sheet-btn-txt');
    if (ht) ht.textContent = hintTxt;
    if (bt) bt.textContent = btnTxt;
  });
}

function getSheetOffsets(ins) {
  const vh = window.innerHeight || 844;
  const sheetH = (ins && ins.offsetHeight) || Math.round(vh * 0.44);
  return { open: 0, peek: Math.max(0, sheetH - 52) };
}

export function syncMobileSheetPosition(instant = false) {
  const inspectors = document.querySelectorAll('.inspector:not(.bp-inspector)');
  if (window.innerWidth > 640) {
    document.documentElement.style.removeProperty('--mob-sheet-pad');
    inspectors.forEach(ins => {
      ins.classList.remove('sheet-dragging', 'sheet-nudge', 'is-peek');
      ins.style.removeProperty('--sheet-y');
      ins.style.removeProperty('--sheet-max-h');
    });
    return;
  }
  const activeIns = $(APP.activeMod)?.querySelector('.inspector:not(.bp-inspector)');
  if (!activeIns) {
    document.documentElement.style.removeProperty('--mob-sheet-pad');
    return;
  }

  const vh = window.innerHeight || 844;
  const stageEl = $(APP.activeMod)?.querySelector('.stage-chamber');
  const stageBot = stageEl ? Math.round(stageEl.getBoundingClientRect().bottom) : Math.round(vh * 0.52);
  const maxCap = Math.round(vh * 0.48);
  const baseMaxH = Math.max(185, Math.min(maxCap, Math.round(vh - stageBot - 8)));
  activeIns.classList.add('sheet-dragging');
  activeIns.style.setProperty('--sheet-max-h', `${baseMaxH}px`);
  void activeIns.offsetHeight;

  let maxH = baseMaxH;
  const ov = activeIns.scrollHeight - baseMaxH;
  if (ov > 0 && ov <= 36 && activeIns.scrollHeight <= maxCap) maxH = activeIns.scrollHeight;

  inspectors.forEach(ins => {
    if (instant) ins.classList.add('sheet-dragging');
    else ins.classList.remove('sheet-dragging');
    ins.style.setProperty('--sheet-max-h', `${maxH}px`);
  });
  const offsets = getSheetOffsets(activeIns);
  const y = APP.mobileSheetState === 'peek' ? offsets.peek : offsets.open;
  inspectors.forEach(ins => {
    ins.style.setProperty('--sheet-y', `${y}px`);
    if (APP.mobileSheetState === 'peek') ins.scrollTop = 0;
  });
  const sheetH = Math.ceil(activeIns.offsetHeight || maxH);
  const padPx = APP.mobileSheetState === 'peek' ? 70 : sheetH + 18;
  document.documentElement.style.setProperty('--mob-sheet-pad', `${padPx}px`);
  if (instant) {
    void activeIns.offsetHeight;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      inspectors.forEach(ins => ins.classList.remove('sheet-dragging'));
    }));
  }
}

export function setMobileSheetDetent(state) {
  mobScrollLockUntil = performance.now() + 420;
  lastMobScrollY = window.scrollY || document.documentElement.scrollTop || 0;
  APP.mobileSheetState = state === 'peek' ? 'peek' : 'open';
  syncMobileSheetPosition(false);
  syncMobileSheetLabels();
}

export function syncMobileDockDOM() {
  const isMob = window.innerWidth <= 640;
  document.querySelectorAll('.module').forEach(mod => {
    const grid = mod.querySelector('.studio-grid');
    const stage = mod.querySelector('.stage-chamber');
    const ins = mod.querySelector('.inspector:not(.bp-inspector)');
    const eq = mod.querySelector('.eq-section');
    const pre = mod.querySelector('.preset-box');
    if (!grid || !stage || !ins || !eq || !pre) return;
    let dock = mod.querySelector('.mobile-below-stage');
    if (isMob) {
      if (!dock) {
        dock = document.createElement('div');
        dock.className = 'mobile-below-stage';
        stage.insertAdjacentElement('afterend', dock);
      }
      if (eq.parentElement !== dock) dock.appendChild(eq);
      if (pre.parentElement !== dock) dock.appendChild(pre);
      if (!dock.dataset.swipeBound) {
        dock.dataset.swipeBound = '1';
        let sx = 0;
        let sy = 0;
        let track = false;
        dock.addEventListener('touchstart', e => {
          if (window.innerWidth > 640 || e.target.closest('.eq-var')) { track = false; return; }
          const t = e.touches[0];
          if (!t) return;
          sx = t.clientX;
          sy = t.clientY;
          track = true;
        }, { passive: true });
        dock.addEventListener('touchend', e => {
          if (!track || window.innerWidth > 640 || performance.now() < mobScrollLockUntil) { track = false; return; }
          track = false;
          const t = e.changedTouches[0];
          if (!t) return;
          const dx = t.clientX - sx;
          const dy = t.clientY - sy;
          if (Math.abs(dy) > 26 && Math.abs(dy) > Math.abs(dx) * 1.4) {
            if (dy < -26 && APP.mobileSheetState === 'open') {
              markMobileSheetHintSeen();
              mobScrolledDown = true;
              setMobileSheetDetent('peek');
            } else if (dy > 32 && (window.scrollY || 0) <= 6 && APP.mobileSheetState === 'peek') {
              mobScrolledDown = false;
              setMobileSheetDetent('open');
            }
          }
        }, { passive: true });
      }
    } else {
      if (eq.parentElement !== ins) ins.appendChild(eq);
      if (pre.parentElement !== ins) ins.appendChild(pre);
    }
  });
}

let scrollBound = false;
export function initMobileSheets() {
  syncMobileDockDOM();

  if (!scrollBound) {
    scrollBound = true;
    window.addEventListener('scroll', () => {
      if (window.innerWidth > 640 || performance.now() < mobScrollLockUntil) return;
      const sy = window.scrollY || document.documentElement.scrollTop || 0;
      const dy = sy - lastMobScrollY;
      lastMobScrollY = sy;
      if (dy > 4 && sy > 18 && APP.mobileSheetState === 'open') {
        markMobileSheetHintSeen();
        mobScrolledDown = true;
        setMobileSheetDetent('peek');
      } else if (sy <= 6 && mobScrolledDown && APP.mobileSheetState === 'peek') {
        mobScrolledDown = false;
        setMobileSheetDetent('open');
      }
    }, { passive: true });
  }

  document.querySelectorAll('.inspector:not(.bp-inspector)').forEach(ins => {
    if (ins.querySelector('.sheet-handle')) return;
    const handle = document.createElement('div');
    handle.className = 'sheet-handle';
    handle.innerHTML = '<span class="sheet-pill" aria-hidden="true"></span><span class="sheet-hint"></span><button type="button" class="sheet-detent-btn"><span class="sheet-btn-txt"></span><svg class="sheet-chev" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></button>';
    ins.insertBefore(handle, ins.firstChild);

    const detBtn = handle.querySelector('.sheet-detent-btn');
    if (detBtn) {
      detBtn.addEventListener('pointerdown', e => e.stopPropagation());
      detBtn.addEventListener('click', e => {
        e.stopPropagation();
        markMobileSheetHintSeen();
        SFX.tick(880);
        mobScrolledDown = false;
        setMobileSheetDetent(APP.mobileSheetState === 'peek' ? 'open' : 'peek');
      });
    }

    let dragY0 = 0;
    let baseOffset = 0;
    let curPx = 0;
    let vel = 0;
    let lastY = 0;
    let lastT = 0;
    let dragging = false;

    handle.addEventListener('pointerdown', e => {
      if (window.innerWidth > 640 || e.button !== 0 || e.target.closest('.sheet-detent-btn')) return;
      e.preventDefault();
      markMobileSheetHintSeen();
      dragging = true;
      dragY0 = e.clientY;
      lastY = e.clientY;
      lastT = performance.now();
      vel = 0;
      const offsets = getSheetOffsets(ins);
      baseOffset = APP.mobileSheetState === 'peek' ? offsets.peek : offsets.open;
      curPx = baseOffset;
      ins.classList.add('sheet-dragging');
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', e => {
      if (!dragging) return;
      const now = performance.now();
      const dt = Math.max(4, now - lastT);
      vel = (e.clientY - lastY) / dt;
      lastY = e.clientY;
      lastT = now;
      const offsets = getSheetOffsets(ins);
      const raw = baseOffset + (e.clientY - dragY0);
      curPx = raw < 0 ? raw * 0.25 : (raw > offsets.peek ? offsets.peek + (raw - offsets.peek) * 0.25 : raw);
      ins.style.setProperty('--sheet-y', `${curPx.toFixed(1)}px`);
    });
    const endDrag = e => {
      if (!dragging) return;
      dragging = false;
      ins.classList.remove('sheet-dragging');
      if (Math.abs(e.clientY - dragY0) < 8) {
        SFX.tick(880);
        mobScrolledDown = false;
        setMobileSheetDetent(APP.mobileSheetState === 'peek' ? 'open' : 'peek');
        return;
      }
      const offsets = getSheetOffsets(ins);
      let target = 'open';
      if (vel < -0.28) target = 'open';
      else if (vel > 0.28) target = 'peek';
      else target = curPx > offsets.peek * 0.45 ? 'peek' : 'open';
      SFX.tick(860);
      setMobileSheetDetent(target);
    };
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);
  });
  setMobileSheetDetent('open');
}

hooks.syncMobileDockDOM = syncMobileDockDOM;
hooks.syncMobileSheetPosition = syncMobileSheetPosition;
hooks.syncMobileSheetLabels = syncMobileSheetLabels;
hooks.scheduleMobileSheetNudge = scheduleMobileSheetNudge;
