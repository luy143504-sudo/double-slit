/* ==========================================================================
   Apple iOS 26 Liquid Glass Optics (Snell's Law Bezel Map) & Viscous Droplet Physics
   ========================================================================== */

import { $, reducedMotion } from '../core/dom.js';

export function buildSnellLensMap(w, h, bezelFrac = 0.56) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const R = Math.min(w, h) * 0.5;
  const halfSegX = Math.max(0, w * 0.5 - R);
  const halfSegY = Math.max(0, h * 0.5 - R);
  const bezel = Math.max(2, R * bezelFrac);
  const n2 = 1.5;

  for (let py = 0; py < h; py++) {
    const y = py + 0.5 - h * 0.5;
    const ay = Math.abs(y);
    const qy = Math.max(0, ay - halfSegY);
    for (let px = 0; px < w; px++) {
      const x = px + 0.5 - w * 0.5;
      const ax = Math.abs(x);
      const qx = Math.max(0, ax - halfSegX);
      const distCore = Math.hypot(qx, qy);
      const dIn = R - distCore;
      let rCh = 128;
      let gCh = 128;
      if (dIn > 0 && dIn < bezel) {
        const t = dIn / bezel;
        const u = 1 - t;
        const s = Math.pow(u, 3) / Math.pow(Math.max(0.002, 1 - Math.pow(u, 4)), 0.75);
        const th1 = Math.atan(Math.min(4.2, s * 1.55));
        const th2 = Math.asin(Math.min(0.99, Math.sin(th1) / n2));
        const mag = Math.tan(th1 - th2) * (1 - t * 0.85);

        const gx = ax > halfSegX ? Math.sign(x) * qx : 0;
        const gy = ay > halfSegY ? Math.sign(y) * qy : 0;
        const gl = Math.hypot(gx, gy) || 1;
        const nx = gx / gl;
        const ny = gy / gl;

        rCh = Math.max(0, Math.min(255, Math.round(128 - nx * mag * 126)));
        gCh = Math.max(0, Math.min(255, Math.round(128 - ny * mag * 126)));
      }
      const idx = (py * w + px) * 4;
      d[idx] = rCh;
      d[idx + 1] = gCh;
      d[idx + 2] = 128;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv.toDataURL('image/png');
}

export function bindSurfaceSheen(root = document) {
  root.querySelectorAll('.lg-surface').forEach(el => {
    if (el.dataset.lgSheen === '1') return;
    el.dataset.lgSheen = '1';
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left).toFixed(1) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top).toFixed(1) + 'px');
    }, { passive: true });
  });
}

let gyroFieldBound = false;
let gyroPermRequested = false;

export function initGyroLightField() {
  if (gyroFieldBound || reducedMotion.matches) return;
  gyroFieldBound = true;
  const root = document.documentElement.style;
  let gx = 0;
  let gy = 0;
  let tx = 0;
  let ty = 0;
  let rafId = 0;

  const flush = () => {
    rafId = 0;
    const dx = tx - gx;
    const dy = ty - gy;
    gx += dx * 0.14;
    gy += dy * 0.14;
    if (Math.abs(dx) < 0.004 && Math.abs(dy) < 0.004) {
      gx = tx;
      gy = ty;
    } else {
      rafId = requestAnimationFrame(flush);
    }
    const ang = 135 + gx * 26 - gy * 10;
    root.setProperty('--gx', gx.toFixed(3));
    root.setProperty('--gy', gy.toFixed(3));
    root.setProperty('--light-ang', `${ang.toFixed(1)}deg`);
    root.setProperty('--orb-x', `${(gx * 14).toFixed(1)}px`);
    root.setProperty('--orb-y', `${(gy * 10).toFixed(1)}px`);
  };

  const schedule = (nx, ny) => {
    tx = Math.max(-1, Math.min(1, nx));
    ty = Math.max(-1, Math.min(1, ny));
    if (!rafId && !document.hidden) {
      rafId = requestAnimationFrame(flush);
    }
  };

  // Desktop subtle global pointer light-field tracking
  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    schedule((e.clientX / w - 0.5) * 2, (e.clientY / h - 0.5) * 2);
  }, { passive: true });

  // Mobile gyroscope specular tilt field (gracefully silent where unavailable)
  const onOrient = e => {
    if (document.hidden || e.gamma == null || e.beta == null) return;
    const nx = e.gamma / 34;
    const ny = (e.beta - 46) / 34;
    schedule(nx, ny);
  };
  if (typeof window.DeviceOrientationEvent !== 'undefined') {
    window.addEventListener('deviceorientation', onOrient, { passive: true });
  }
}

export function requestGyroPermissionIfNeeded() {
  if (gyroPermRequested || reducedMotion.matches) return;
  gyroPermRequested = true;
  try {
    const DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') {
      DOE.requestPermission().catch(() => {});
    }
  } catch {}
}

export function initLiquidGlassOptics() {
  bindSurfaceSheen(document);
  initGyroLightField();
  const ua = navigator.userAgent || '';
  const isBlink = /Chrome|Chromium|Edg|OPR/.test(ua) && !/Firefox/.test(ua);
  if (!isBlink || reducedMotion.matches) return;
  try {
    const pillUrl = buildSnellLensMap(160, 64, 0.56);
    const dropUrl = buildSnellLensMap(96, 96, 0.74);
    ['lgPillMapImg', 'lgSlideMapImg'].forEach(id => {
      const el = $(id);
      if (el) {
        el.setAttribute('href', pillUrl);
        el.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', pillUrl);
      }
    });
    const dEl = $('lgDropMapImg');
    if (dEl) {
      dEl.setAttribute('href', dropUrl);
      dEl.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', dropUrl);
    }
    document.documentElement.classList.add('lg-refract');
  } catch {}
}

export function stepHarmonic(st, keyX, keyV, target, dt, k, d) {
  const steps = dt > 0.02 ? 2 : 1;
  const h = dt / steps;
  let x = st[keyX];
  let v = st[keyV];
  for (let i = 0; i < steps; i++) {
    const a = k * (target - x) - d * v;
    v += a * h;
    x += v * h;
  }
  if (Math.abs(target - x) < 0.0005 && Math.abs(v) < 0.0025) {
    x = target;
    v = 0;
  }
  st[keyX] = x;
  st[keyV] = v;
  return Math.abs(target - x) > 0.0005 || Math.abs(v) > 0.0025;
}

export function spawnHoverWave(el, localX, localY) {
  if (!el || reducedMotion.matches) return;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return;
  const wx = localX !== undefined ? localX : r.width * 0.5;
  const wy = localY !== undefined ? localY : r.height * 0.5;
  const wr = Math.max(48, Math.max(r.width, r.height) * 1.85);
  const layer = document.createElement('span');
  layer.className = 'lg-wave-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.setProperty('--wx', wx.toFixed(1) + 'px');
  layer.style.setProperty('--wy', wy.toFixed(1) + 'px');
  layer.style.setProperty('--wr', wr.toFixed(1) + 'px');
  layer.innerHTML = '<span class="lg-wave-hover"></span>';
  el.appendChild(layer);
  const waves = el.querySelectorAll('.lg-wave-layer');
  if (waves.length > 3) waves[0].remove();
  setTimeout(() => { if (layer.parentNode) layer.remove(); }, 560);
}

export function spawnLiquidWave(el, localX, localY, intensity = 1) {
  if (!el || reducedMotion.matches) return;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return;
  const wx = localX !== undefined ? localX : r.width * 0.5;
  const wy = localY !== undefined ? localY : r.height * 0.5;
  const maxDist = Math.max(
    Math.hypot(wx, wy),
    Math.hypot(r.width - wx, wy),
    Math.hypot(wx, r.height - wy),
    Math.hypot(r.width - wx, r.height - wy)
  );
  const wr = Math.max(54, maxDist * 2.15);

  const layer = document.createElement('span');
  layer.className = 'lg-wave-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.setProperty('--wx', wx.toFixed(1) + 'px');
  layer.style.setProperty('--wy', wy.toFixed(1) + 'px');
  layer.style.setProperty('--wr', wr.toFixed(1) + 'px');
  if (intensity < 1) layer.style.opacity = String(intensity);
  layer.innerHTML = '<span class="lg-wave-core"></span><span class="lg-wave-ring"></span><span class="lg-wave-ring2"></span><span class="lg-wave-flow"></span>';
  el.appendChild(layer);

  const waves = el.querySelectorAll('.lg-wave-layer');
  if (waves.length > 3) waves[0].remove();
  setTimeout(() => { if (layer.parentNode) layer.remove(); }, 820);
}

export const DROP_MAP = new WeakMap();
export const ACTIVE_DROPS = new Set();

export function resetDropTransform(el) {
  if (!el) return;
  el.style.setProperty('--dsx', '1');
  el.style.setProperty('--dsy', '1');
  el.style.setProperty('--dtx', '0px');
  el.style.setProperty('--dty', '0px');
  el.style.setProperty('--drot', '0deg');
}

export function attachLiquidDrop(el, opts = {}) {
  if (!el || DROP_MAP.has(el)) return;
  const cfg = {
    pull: opts.pull ?? 2.4,
    tilt: opts.tilt ?? 2.4,
    hoverScale: opts.hoverScale ?? 1.06,
    squashX: opts.squashX ?? 1.12,
    squashY: opts.squashY ?? 0.83,
    rim: opts.rim ?? false,
    skipWhenActive: opts.skipWhenActive ?? false,
    noWave: opts.noWave ?? false,
    k: opts.k ?? 460,
    d: opts.d ?? 7.8,
    kick: opts.kick ?? 1.0
  };
  el.classList.add('lg-drop');
  if (cfg.rim) el.classList.add('lg-rim');

  const st = {
    el, cfg,
    sx: 1, vsx: 0, sy: 1, vsy: 0,
    tx: 0, vtx: 0, ty: 0, vty: 0,
    rot: 0, vrot: 0, trot: 0,
    lx: 0, tlx: 0, ly: 0, tly: 0, hasLight: false,
    tsx: 1, tsy: 1, ttx: 0, tty: 0,
    lastNx: 0,
    hovered: false, pressed: false
  };
  DROP_MAP.set(el, st);

  const wake = () => ACTIVE_DROPS.add(st);
  const skip = () => cfg.skipWhenActive && el.classList.contains('active');

  el.addEventListener('pointerenter', e => {
    if (reducedMotion.matches || skip()) return;
    st.hovered = true;
    el.classList.add('is-hover');
    const r = el.getBoundingClientRect();
    const rx = e.clientX - r.left;
    const ry = e.clientY - r.top;
    const nx = r.width > 0 ? Math.max(-1, Math.min(1, (rx / r.width - 0.5) * 2)) : 0;
    st.lastNx = nx;
    st.lx = st.tlx = rx;
    st.ly = st.tly = ry;
    st.hasLight = true;
    el.style.setProperty('--lx', rx.toFixed(1) + 'px');
    el.style.setProperty('--ly', ry.toFixed(1) + 'px');
    if (!cfg.skipWhenActive && !cfg.noWave) spawnHoverWave(el, rx, ry);
    if (!st.pressed) {
      st.tsx = cfg.hoverScale;
      st.tsy = cfg.hoverScale;
      st.vsx += 2.55 * cfg.kick;
      st.vsy -= 2.15 * cfg.kick;
      st.vrot += nx * 24 * cfg.kick;
    }
    wake();
  });

  el.addEventListener('pointermove', e => {
    if (skip()) return;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const rx = e.clientX - r.left;
    const ry = e.clientY - r.top;
    const nx = Math.max(-1, Math.min(1, (rx / r.width - 0.5) * 2));
    const ny = Math.max(-1, Math.min(1, (ry / r.height - 0.5) * 2));
    st.lastNx = nx;
    st.tlx = rx;
    st.tly = ry;
    st.hasLight = true;
    const ang = (Math.atan2(ny, nx) * 180 / Math.PI + 90).toFixed(1);
    el.style.setProperty('--spec-ang', ang + 'deg');
    if (reducedMotion.matches) return;

    st.ttx = nx * cfg.pull;
    st.tty = ny * cfg.pull + (st.pressed ? 1.2 : 0);
    st.trot = nx * cfg.tilt;
    wake();
  }, { passive: true });

  el.addEventListener('pointerdown', e => {
    if (skip()) return;
    const r = el.getBoundingClientRect();
    const rx = e.clientX - r.left;
    const ry = e.clientY - r.top;
    st.lx = st.tlx = rx;
    st.ly = st.tly = ry;
    st.hasLight = true;
    el.style.setProperty('--lx', rx.toFixed(1) + 'px');
    el.style.setProperty('--ly', ry.toFixed(1) + 'px');
    if (!cfg.skipWhenActive && !cfg.noWave) spawnLiquidWave(el, rx, ry, 1);
    if (reducedMotion.matches) return;
    st.pressed = true;
    el.classList.add('is-press');
    const nx = r.width > 0 ? Math.max(-1, Math.min(1, (rx / r.width - 0.5) * 2)) : 0;
    const ny = r.height > 0 ? Math.max(-1, Math.min(1, (ry / r.height - 0.5) * 2)) : 0;
    st.lastNx = nx;
    st.tsx = cfg.squashX;
    st.tsy = cfg.squashY;
    st.ttx = nx * cfg.pull * 1.3;
    st.tty = ny * cfg.pull * 1.3 + 1.2;
    st.trot = nx * cfg.tilt * 1.5;
    st.vsx += 2.6 * cfg.kick;
    st.vsy -= 3.8 * cfg.kick;
    st.vrot += nx * 36 * cfg.kick;
    wake();
  });

  const release = (rebound = true) => {
    if (!st.pressed) return;
    st.pressed = false;
    el.classList.remove('is-press');
    if (reducedMotion.matches || skip()) return;
    st.tsx = st.hovered ? cfg.hoverScale : 1;
    st.tsy = st.hovered ? cfg.hoverScale : 1;
    if (!st.hovered) {
      st.ttx = 0;
      st.tty = 0;
      st.trot = 0;
    } else {
      st.trot = st.lastNx * cfg.tilt;
    }
    if (rebound) {
      st.vsx -= 3.4 * cfg.kick;
      st.vsy += 4.6 * cfg.kick;
      st.vrot -= st.lastNx * 28 * cfg.kick;
    }
    wake();
  };
  el.addEventListener('pointerup', () => release(true));
  el.addEventListener('pointercancel', () => release(false));
  el.addEventListener('pointerleave', () => {
    st.hovered = false;
    el.classList.remove('is-hover');
    const wasPressed = st.pressed;
    st.pressed = false;
    el.classList.remove('is-press');
    if (reducedMotion.matches || skip()) return;
    st.tsx = 1;
    st.tsy = 1;
    st.ttx = 0;
    st.tty = 0;
    st.trot = 0;
    if (wasPressed) {
      st.vsx -= 2.2 * cfg.kick;
      st.vsy += 3.0 * cfg.kick;
    }
    wake();
  });
}

export function stepLiquidDrops(dt) {
  if (ACTIVE_DROPS.size === 0 || dt <= 0) return;
  const lightLerp = 1 - Math.exp(-18 * dt);
  ACTIVE_DROPS.forEach(st => {
    if (st.cfg.skipWhenActive && st.el.classList.contains('active')) {
      st.hovered = false;
      st.pressed = false;
      st.sx = st.tsx = 1;
      st.sy = st.tsy = 1;
      st.tx = st.ttx = 0;
      st.ty = st.tty = 0;
      st.rot = st.trot = 0;
      st.vsx = st.vsy = st.vtx = st.vty = st.vrot = 0;
      ACTIVE_DROPS.delete(st);
      return;
    }
    const { k, d } = st.cfg;
    let alive = false;
    alive = stepHarmonic(st, 'sx', 'vsx', st.tsx, dt, k, d) || alive;
    alive = stepHarmonic(st, 'sy', 'vsy', st.tsy, dt, k, d) || alive;
    alive = stepHarmonic(st, 'tx', 'vtx', st.ttx, dt, k * 0.72, d * 1.12) || alive;
    alive = stepHarmonic(st, 'ty', 'vty', st.tty, dt, k * 0.72, d * 1.12) || alive;
    alive = stepHarmonic(st, 'rot', 'vrot', st.trot, dt, k * 0.70, d * 0.95) || alive;
    if (st.hasLight) {
      const dlx = st.tlx - st.lx;
      const dly = st.tly - st.ly;
      if (Math.abs(dlx) > 0.2 || Math.abs(dly) > 0.2) {
        st.lx += dlx * lightLerp;
        st.ly += dly * lightLerp;
        st.el.style.setProperty('--lx', st.lx.toFixed(1) + 'px');
        st.el.style.setProperty('--ly', st.ly.toFixed(1) + 'px');
        alive = true;
      }
    }
    st.el.style.setProperty('--dsx', st.sx.toFixed(4));
    st.el.style.setProperty('--dsy', st.sy.toFixed(4));
    st.el.style.setProperty('--dtx', st.tx.toFixed(2) + 'px');
    st.el.style.setProperty('--dty', st.ty.toFixed(2) + 'px');
    st.el.style.setProperty('--drot', st.rot.toFixed(2) + 'deg');
    if (!alive && !st.hovered && !st.pressed) {
      resetDropTransform(st.el);
      ACTIVE_DROPS.delete(st);
    }
  });
}
