/* ==========================================================================
   Unified Frosted Liquid Glass Pill Engine (1:1 Locked Pill + Label Physics)
   ========================================================================== */

import { reducedMotion } from '../core/dom.js';
import { SFX } from '../core/audio.js';
import { APP, hooks } from '../core/state.js';
import { stepHarmonic, spawnHoverWave, spawnLiquidWave, resetDropTransform } from './liquid-optics.js';

export const SEG_SPRINGS = new Map();

export function createPillState(box, thumb, isTabBar = false) {
  return {
    box, thumb, isTabBar, init: false, sliding: false, hovered: false, pressed: false,
    x: 0, vx: 0, y: 0, vy: 0, w: 60, h: 28,
    tx: 0, ty: 0, tw: 60, th: 28,
    px: 0, vpx: 0, tpx: 0, py: 0, vpy: 0, tpy: 0,
    sx: 1, vsx: 0, tsx: 1, sy: 1, vsy: 0, tsy: 1,
    rot: 0, vrot: 0, trot: 0, lastNx: 0,
    activeEl: null, active: false, draggingRef: () => false
  };
}

export function ensureSegSpring(box) {
  if (SEG_SPRINGS.has(box)) return SEG_SPRINGS.get(box);
  const thumb = box.querySelector('.seg-thumb') || box.querySelector('.tab-pill');
  if (!thumb) return null;
  const st = createPillState(box, thumb, box.id === 'tabBar');
  SEG_SPRINGS.set(box, st);
  return st;
}

export function renderPillState(st) {
  const speedX = Math.abs(st.vx);
  const speedY = Math.abs(st.vy);
  const stretchX = Math.min(0.24, speedX * 0.00028);
  const stretchY = Math.min(0.18, speedY * 0.00028);
  const glideRot = Math.max(-3.6, Math.min(3.6, st.vx * 0.0042));
  const totalRot = Math.max(-6, Math.min(6, st.rot + glideRot));
  const dynSx = Math.max(0.76, Math.min(1.34, st.sx * (1 + stretchX)));
  const dynSy = Math.max(0.72, Math.min(1.32, st.sy - stretchX * 0.36 + stretchY * 0.42));
  const drawX = st.x + st.px;
  const twoD = !st.isTabBar || window.innerWidth <= 640;
  const drawY = twoD ? (st.y + st.py) : st.py;
  st.thumb.style.transform = `translate3d(${drawX.toFixed(2)}px, ${drawY.toFixed(2)}px, 0) rotate(${totalRot.toFixed(2)}deg) scale(${dynSx.toFixed(4)}, ${dynSy.toFixed(4)})`;

  if (st.activeEl && !st.sliding) {
    const lSx = 1 + (dynSx - 1) * 0.55;
    const lSy = 1 + (dynSy - 1) * 0.55;
    st.activeEl.style.setProperty('--dtx', st.px.toFixed(2) + 'px');
    st.activeEl.style.setProperty('--dty', st.py.toFixed(2) + 'px');
    st.activeEl.style.setProperty('--drot', totalRot.toFixed(2) + 'deg');
    st.activeEl.style.setProperty('--dsx', lSx.toFixed(4));
    st.activeEl.style.setProperty('--dsy', lSy.toFixed(4));
  }
}

export function syncSegThumb(box, snap = false) {
  if (!box) return;
  const st = ensureSegSpring(box);
  const sel = st && st.isTabBar ? '.tab.active' : 'button.active';
  const active = box.querySelector(sel);
  if (!st || !active || active.offsetWidth <= 0) return;
  if (st.activeEl && st.activeEl !== active) {
    resetDropTransform(st.activeEl);
  }
  st.activeEl = active;
  const twoD = !st.isTabBar || window.innerWidth <= 640;
  if (twoD && st.baseTop === undefined) st.baseTop = parseFloat(getComputedStyle(st.thumb).top) || 3;
  const nx = active.offsetLeft;
  const ny = twoD ? (active.offsetTop - st.baseTop) : 0;
  const nw = active.offsetWidth;
  const nh = active.offsetHeight;
  const moved = Math.abs(nx - st.tx) > 1 || Math.abs(ny - st.ty) > 1;
  st.tx = nx;
  st.ty = ny;
  st.tw = nw;
  st.th = nh;
  if (Math.abs(st.w - nw) > 0.5 || !st.init) {
    st.w = nw;
    st.thumb.style.width = nw.toFixed(1) + 'px';
  }
  if (twoD) {
    if (Math.abs(st.h - nh) > 0.5 || !st.init) {
      st.h = nh;
      st.thumb.style.height = nh.toFixed(1) + 'px';
    }
  } else if (st.thumb.style.height) {
    st.thumb.style.height = '';
  }
  if (snap || !st.init || reducedMotion.matches) {
    st.x = nx; st.vx = 0; st.y = ny; st.vy = 0;
    st.px = 0; st.vpx = 0; st.tpx = 0; st.py = 0; st.vpy = 0; st.tpy = 0;
    st.sx = 1; st.vsx = 0; st.tsx = 1; st.sy = 1; st.vsy = 0; st.tsy = 1;
    st.rot = 0; st.vrot = 0; st.trot = 0;
    st.init = true;
    st.active = false;
    renderPillState(st);
    if (st.isTabBar) box.classList.add('ready');
  } else {
    if (moved) {
      st.vsx += 3.2;
      st.vsy -= 4.2;
      st.tpx = 0;
      st.tpy = 0;
      st.trot = 0;
      st.tsx = st.hovered ? 1.07 : 1;
      st.tsy = st.hovered ? 1.07 : 1;
      spawnLiquidWave(st.thumb, nw * 0.5, nh * 0.5, 0.92);
      if (box.classList.contains('view-seg')) {
        const cw = box.closest('.stage-chamber')?.querySelector('.canvas-wrap');
        if (cw) {
          cw.classList.remove('is-view-pop');
          void cw.offsetWidth;
          cw.classList.add('is-view-pop');
          cw.addEventListener('animationend', () => cw.classList.remove('is-view-pop'), { once: true });
        }
      }
    }
    st.active = true;
  }
}

export function stepSegSprings(dt) {
  if (dt <= 0) return;
  SEG_SPRINGS.forEach(st => {
    if (!st.active && !st.sliding && !st.hovered && !st.pressed) return;
    let alive = false;
    const kPos = st.sliding ? 380 : 310;
    const dPos = st.sliding ? 21 : 14.8;
    alive = stepHarmonic(st, 'x', 'vx', st.tx, dt, kPos, dPos) || alive;
    if (!st.isTabBar || window.innerWidth <= 640) {
      alive = stepHarmonic(st, 'y', 'vy', st.ty, dt, kPos, dPos) || alive;
    }
    alive = stepHarmonic(st, 'sx', 'vsx', st.tsx, dt, 460, 7.8) || alive;
    alive = stepHarmonic(st, 'sy', 'vsy', st.tsy, dt, 460, 7.8) || alive;
    alive = stepHarmonic(st, 'px', 'vpx', st.tpx, dt, 340, 10.5) || alive;
    alive = stepHarmonic(st, 'py', 'vpy', st.tpy, dt, 340, 10.5) || alive;
    alive = stepHarmonic(st, 'rot', 'vrot', st.trot, dt, 360, 9.0) || alive;
    renderPillState(st);
    if (!alive && !st.sliding && !st.hovered && !st.pressed) {
      st.active = false;
      if (st.activeEl) resetDropTransform(st.activeEl);
    }
  });
}

export function syncAllSegThumbs(snap = false) {
  document.querySelectorAll('.seg, .view-seg, .lang-switch').forEach(b => syncSegThumb(b, snap));
}

function bindLiquidSlideItem(item, st) {
  if (!item || item.dataset.lgPillItem === '1') return;
  item.dataset.lgPillItem = '1';

  item.addEventListener('pointerenter', e => {
    if (reducedMotion.matches || st.draggingRef()) return;
    const r = item.getBoundingClientRect();
    const rx = e.clientX - r.left;
    const ry = e.clientY - r.top;
    const nx = r.width > 0 ? Math.max(-1, Math.min(1, (rx / r.width - 0.5) * 2)) : 0;
    if (item.classList.contains('active')) {
      st.hovered = true;
      st.active = true;
      st.lastNx = nx;
      st.thumb.classList.add('is-hover');
      st.thumb.style.setProperty('--lx', rx.toFixed(1) + 'px');
      st.thumb.style.setProperty('--ly', ry.toFixed(1) + 'px');
      st.tsx = 1.075;
      st.tsy = 1.075;
      st.vsx += 2.9;
      st.vsy -= 2.5;
      st.vrot += nx * 24;
      spawnHoverWave(st.thumb, rx, ry);
    } else {
      const dir = item.offsetLeft > st.x ? 1 : -1;
      st.tpx = dir * 3.2;
      st.vpx += dir * 34;
      st.vsx += 1.15;
      st.vsy -= 0.95;
      st.active = true;
    }
  });

  item.addEventListener('pointermove', e => {
    if (reducedMotion.matches || st.draggingRef()) return;
    if (!item.classList.contains('active')) return;
    const r = item.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const rx = e.clientX - r.left;
    const ry = e.clientY - r.top;
    const nx = Math.max(-1, Math.min(1, (rx / r.width - 0.5) * 2));
    const ny = Math.max(-1, Math.min(1, (ry / r.height - 0.5) * 2));
    st.lastNx = nx;
    st.thumb.style.setProperty('--lx', rx.toFixed(1) + 'px');
    st.thumb.style.setProperty('--ly', ry.toFixed(1) + 'px');
    st.tpx = nx * 3.2;
    st.tpy = ny * 2.4 + (st.pressed ? 1.2 : 0);
    st.trot = nx * 3.0;
    st.active = true;
  }, { passive: true });

  item.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const r = item.getBoundingClientRect();
    const rx = e.clientX - r.left;
    const ry = e.clientY - r.top;
    const nx = r.width > 0 ? Math.max(-1, Math.min(1, (rx / r.width - 0.5) * 2)) : 0;
    const ny = r.height > 0 ? Math.max(-1, Math.min(1, (ry / r.height - 0.5) * 2)) : 0;
    if (item.classList.contains('active')) {
      st.pressed = true;
      st.active = true;
      st.lastNx = nx;
      st.thumb.classList.add('is-press');
      st.thumb.style.setProperty('--lx', rx.toFixed(1) + 'px');
      st.thumb.style.setProperty('--ly', ry.toFixed(1) + 'px');
      spawnLiquidWave(st.thumb, rx, ry, 1);
      if (!reducedMotion.matches) {
        st.tsx = 1.15;
        st.tsy = 0.80;
        st.tpx = nx * 3.6;
        st.tpy = ny * 2.6 + 1.2;
        st.trot = nx * 3.8;
        st.vsx += 2.8;
        st.vsy -= 4.0;
        st.vrot += nx * 34;
      }
    }
  });

  const endActivePress = (rebound = true) => {
    if (!st.pressed) return;
    st.pressed = false;
    st.thumb.classList.remove('is-press');
    if (reducedMotion.matches || st.draggingRef()) return;
    st.tsx = st.hovered ? 1.075 : 1;
    st.tsy = st.hovered ? 1.075 : 1;
    if (!st.hovered) {
      st.tpx = 0;
      st.tpy = 0;
      st.trot = 0;
    }
    if (rebound) {
      st.vsx -= 3.6;
      st.vsy += 4.8;
      st.vrot -= st.lastNx * 26;
    }
    st.active = true;
  };
  item.addEventListener('pointerup', () => endActivePress(true));
  item.addEventListener('pointercancel', () => endActivePress(false));
  item.addEventListener('pointerleave', () => {
    if (st.draggingRef()) return;
    if (item.classList.contains('active')) {
      const wasP = st.pressed;
      st.hovered = false;
      st.pressed = false;
      st.thumb.classList.remove('is-hover', 'is-press');
      st.tsx = 1;
      st.tsy = 1;
      st.tpx = 0;
      st.tpy = 0;
      st.trot = 0;
      if (wasP) {
        st.vsx -= 2.2;
        st.vsy += 3.0;
      }
      st.active = true;
    } else {
      st.tpx = 0;
      st.active = true;
    }
  });
}

export function refreshLiquidSlideItems(bar, itemSelector) {
  if (!bar) return;
  const st = ensureSegSpring(bar);
  if (!st) return;
  bar.querySelectorAll(itemSelector).forEach(item => bindLiquidSlideItem(item, st));
}

export function bindLiquidSlideBar(bar, itemSelector, isTabBar = false) {
  if (!bar) return;
  const st = ensureSegSpring(bar);
  if (!st) return;

  if (bar.dataset.slideBound) {
    refreshLiquidSlideItems(bar, itemSelector);
    return;
  }
  bar.dataset.slideBound = '1';

  let down = false;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let curItem = null;
  let suppressClick = false;
  st.draggingRef = () => dragging;

  const getItems = () => Array.from(bar.querySelectorAll(itemSelector));
  const hitItem = (clientX, clientY) => {
    const items = getItems();
    const padY = isTabBar && window.innerWidth <= 640 ? 2 : 26;
    let best = null;
    let bestD = Infinity;
    for (const it of items) {
      const r = it.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top - padY && clientY <= r.bottom + padY) {
        return it;
      }
      const cx = (r.left + r.right) / 2;
      const cy = (r.top + r.bottom) / 2;
      const d = Math.hypot(clientX - cx, (clientY - cy) * 1.8);
      if (d < bestD) {
        bestD = d;
        best = it;
      }
    }
    return best;
  };

  refreshLiquidSlideItems(bar, itemSelector);

  bar.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    // On overflowing tablet tab bars, allow native horizontal swipe scrolling instead of pill-capture drag
    if (isTabBar && bar.scrollWidth > bar.clientWidth + 2) return;
    const item = e.target.closest(itemSelector);
    if (!item) return;
    down = true;
    dragging = false;
    startX = e.clientX;
    startY = e.clientY;
    curItem = item;
  });

  bar.addEventListener('pointermove', e => {
    if (!down || reducedMotion.matches) return;
    if (!dragging) {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) < 6) return;
      dragging = true;
      try { bar.setPointerCapture(e.pointerId); } catch {}
      st.sliding = true;
      st.active = true;
      st.pressed = false;
      st.tsx = 1.08;
      st.tsy = 1.20;
      st.tpx = 0;
      st.tpy = 0;
      st.trot = 0;
      if (st.activeEl) resetDropTransform(st.activeEl);
      st.thumb.classList.remove('is-press');
      st.thumb.classList.add('is-sliding');
    }
    const hit = hitItem(e.clientX, e.clientY);
    if (!hit) return;
    const hr = hit.getBoundingClientRect();
    const pullOff = Math.max(-10, Math.min(10, (e.clientX - (hr.left + hr.width / 2)) * 0.20));

    const twoD = !isTabBar || window.innerWidth <= 640;
    if (twoD && st.baseTop === undefined) st.baseTop = parseFloat(getComputedStyle(st.thumb).top) || 3;
    st.tx = hit.offsetLeft + pullOff;
    st.ty = twoD ? (hit.offsetTop - st.baseTop) : 0;
    if (Math.abs(st.w - hit.offsetWidth) > 0.5) {
      st.w = hit.offsetWidth;
      st.thumb.style.width = st.w.toFixed(1) + 'px';
    }
    if (twoD && Math.abs(st.h - hit.offsetHeight) > 0.5) {
      st.h = hit.offsetHeight;
      st.thumb.style.height = st.h.toFixed(1) + 'px';
    }
    st.thumb.style.setProperty('--lx', Math.max(4, Math.min(hr.width - 4, e.clientX - hr.left)).toFixed(1) + 'px');
    st.thumb.style.setProperty('--ly', (hr.height * 0.5).toFixed(1) + 'px');
    st.active = true;

    if (hit !== curItem) {
      curItem = hit;
      SFX.tick(900);
      spawnLiquidWave(st.thumb, Math.max(4, Math.min(hr.width - 4, e.clientX - hr.left)), hr.height * 0.5, 0.8);
      st.vsx += 1.8;
      st.vsy -= 2.2;
    }
  });

  const endSlide = () => {
    if (!down) return;
    const wasDragging = dragging;
    const target = curItem;
    down = false;
    dragging = false;
    if (wasDragging) {
      st.sliding = false;
      st.tsx = 1;
      st.tsy = 1;
      st.tpx = 0;
      st.tpy = 0;
      st.trot = 0;
      st.vsx += 3.0;
      st.vsy -= 4.2;
      st.active = true;
      st.thumb.classList.remove('is-sliding');
      if (isTabBar) {
        if (target && target.dataset.m && target.dataset.m !== APP.activeMod) {
          hooks.switchTab?.(target.dataset.m);
        } else {
          hooks.syncTabTarget?.(false);
        }
      } else if (target && !target.classList.contains('active')) {
        target.click();
      } else {
        syncSegThumb(bar, false);
      }
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 60);
    }
    curItem = null;
  };
  bar.addEventListener('pointerup', endSlide);
  bar.addEventListener('pointercancel', endSlide);
  bar.addEventListener('click', e => {
    if (suppressClick) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  }, true);
}
