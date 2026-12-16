/* ==========================================================================
   CIE 9702 One-Click Presets Engine (Choreographed + Liquid Glass Keys)
   ========================================================================== */

import { $, reducedMotion } from '../core/dom.js';
import { SFX } from '../core/audio.js';
import { APP, S, hooks, drawActive } from '../core/state.js';
import { syncPhysicsAccent } from '../core/theme.js';
import { attachLiquidDrop } from './liquid-optics.js';
import { paintSlider } from './sliders.js';
import { setDynPill, refreshDynDefault, triggerDynIsland } from './dyn-pill.js';

export const PRESETS = {};

export function registerPresets(presetMap = {}) {
  Object.assign(PRESETS, presetMap);
}

let presetChoreo = null;

export function cancelPresetChoreo() {
  presetChoreo = null;
}

export function stepPresetChoreo(now) {
  if (!presetChoreo) return;
  const ch = presetChoreo;
  let allDone = true;
  let anyChanged = false;
  for (const item of ch.items) {
    if (item.done) continue;
    const elapsed = now - item.startTs;
    if (elapsed < 0) {
      allDone = false;
      continue;
    }
    const u = Math.min(1, elapsed / item.dur);
    const ease = u >= 1 ? 1 : 1 - (1 + 5.8 * u) * Math.exp(-5.8 * u);
    const cur = u >= 1 ? item.to : Number((item.from + (item.to - item.from) * ease).toFixed(4));
    if (u >= 1) item.done = true;
    else allDone = false;

    if (Math.abs(S[item.sk] - cur) > 1e-6 || u >= 1) {
      S[item.sk] = cur;
      if (item.el) {
        if (u >= 1) {
          item.el.value = String(item.to);
          paintSlider(item.el);
        } else {
          paintSlider(item.el, cur);
        }
      }
      anyChanged = true;
    }
  }
  if (anyChanged) {
    syncPhysicsAccent(false);
    hooks.upd?.(ch.mod);
  }
  if (allDone) {
    presetChoreo = null;
    SFX.detent();
    triggerDynIsland(ch.mod, {
      badge: APP.lang === 'zh' ? '预设' : 'PRESET',
      text: ch.shortName || ch.label,
      tone: 'preset',
      durationMs: 1900,
      sound: false
    });
  }
}

const getPresetBox = mod => $(mod)?.querySelector('.preset-box') || null;

export function clearPresetActive(mod) {
  cancelPresetChoreo();
  const box = getPresetBox(mod);
  if (box) box.querySelectorAll('.preset-btn.active').forEach(b => b.classList.remove('active'));
}

export function applyPreset(mod, idx) {
  const list = PRESETS[mod];
  if (!list || !list[idx]) return;
  const p = list[idx];
  cancelPresetChoreo();

  APP.presetBatching = true;
  try {
    if (p.modeBox && p.mode) {
      const btn = $(p.modeBox)?.querySelector(`button[data-mode="${p.mode}"]`);
      if (btn && !btn.classList.contains('active')) btn.click();
    }
    if (p.viewBox && p.view) {
      const btn = $(p.viewBox)?.querySelector(`button[data-view="${p.view}"]`);
      if (btn && !btn.classList.contains('active')) btn.click();
    }
    if (p.emIdx !== undefined && S.emIdx !== p.emIdx) {
      S.emIdx = p.emIdx;
      S.emCustom = false;
      hooks.buildEMBar?.();
    }
    if (p.chk) {
      Object.entries(p.chk).forEach(([cid, [sk, val]]) => {
        const el = $(cid);
        if (el) {
          el.checked = val;
          S[sk] = val;
        }
      });
    }
    if (p.extra) p.extra(S);
  } finally {
    APP.presetBatching = false;
  }

  const box = getPresetBox(mod);
  if (box) {
    box.querySelectorAll('.preset-btn').forEach((b, i) => b.classList.toggle('active', i === idx));
  }
  const shortName = APP.lang === 'zh' ? p.zh : p.en;
  const pillLabel = (APP.lang === 'zh' ? '已应用预设 · ' : 'Preset · ') + shortName;

  const entries = p.vals ? Object.entries(p.vals) : [];
  const now = performance.now();
  const items = [];
  if (!reducedMotion.matches && entries.length) {
    entries.forEach(([sk, [sid, val]], i) => {
      const el = $(sid);
      const from = Number(S[sk]);
      const step = el ? (parseFloat(el.step) || 0.1) : 0.1;
      if (Math.abs(from - val) > 1e-4) {
        items.push({ sk, el, from, to: val, step, startTs: now + i * 40, dur: 260, done: false });
      } else if (el) {
        el.value = String(val);
        paintSlider(el);
      }
    });
  }
  if (items.length) {
    presetChoreo = { mod, label: pillLabel, shortName, items };
    SFX.tick(900);
    hooks.renderLiveEquations?.();
    syncPhysicsAccent();
    hooks.upd?.(mod);
    refreshDynDefault(mod);
    if (window.innerWidth <= 640) hooks.syncMobileSheetPosition?.(true);
  } else {
    entries.forEach(([sk, [sid, val]]) => {
      S[sk] = val;
      const el = $(sid);
      if (el) {
        el.value = String(val);
        paintSlider(el);
      }
    });
    SFX.detent();
    hooks.renderLiveEquations?.();
    syncPhysicsAccent();
    hooks.upd?.(mod);
    refreshDynDefault(mod);
    triggerDynIsland(mod, {
      badge: APP.lang === 'zh' ? '预设' : 'PRESET',
      text: shortName,
      tone: 'preset',
      durationMs: 1900,
      sound: false
    });
    drawActive(0);
    if (window.innerWidth <= 640) hooks.syncMobileSheetPosition?.(true);
  }
}

export function buildPresets() {
  Object.entries(PRESETS).forEach(([mod, list]) => {
    const box = getPresetBox(mod);
    if (!box) return;
    const head = box.querySelector('.preset-head');
    if (head && !head.querySelector('.preset-range')) {
      const rng = document.createElement('span');
      rng.className = 'preset-range';
      rng.textContent = `01 — ${String(list.length).padStart(2, '0')}`;
      head.appendChild(rng);
    }
    const grid = box.querySelector('.preset-grid');
    if (!grid) return;
    if (grid.children.length !== list.length) {
      grid.innerHTML = '';
      list.forEach((p, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'preset-btn';
        const code = String(idx + 1).padStart(2, '0');
        btn.innerHTML = `<span class="p-meta-row" aria-hidden="true"><span class="p-idx">${code}</span><span class="p-led"></span></span><span class="p-title">${APP.lang === 'zh' ? p.zh : p.en}</span><span class="p-sub">${APP.lang === 'zh' ? p.subZh : p.sub}</span>`;
        btn.onclick = () => applyPreset(mod, idx);
        attachLiquidDrop(btn, { pull: 0.65, tilt: 0.55, hoverScale: 1.012, squashX: 1.022, squashY: 0.978, rim: true, k: 420, d: 14.5, kick: 0.32 });
        grid.appendChild(btn);
      });
    } else {
      Array.from(grid.children).forEach((btn, idx) => {
        const tEl = btn.querySelector('.p-title');
        const sEl = btn.querySelector('.p-sub');
        if (tEl) tEl.textContent = APP.lang === 'zh' ? list[idx].zh : list[idx].en;
        if (sEl) sEl.textContent = APP.lang === 'zh' ? list[idx].subZh : list[idx].sub;
      });
    }
  });
}

hooks.cancelPresetChoreo = cancelPresetChoreo;
hooks.clearPresetActive = clearPresetActive;
