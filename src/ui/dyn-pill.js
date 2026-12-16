/* ==========================================================================
   Solid Canvas Top-Center Dynamic Telemetry Pill (.dyn-pill)
   ========================================================================== */

import { $ } from '../core/dom.js';
import { APP } from '../core/state.js';
import { getUnit } from '../core/registry.js';

const dynTimers = {};
const mobToastTimers = {};

export function setDynPill(mod, text, engaged = false, pulse = false, autoRevertMs = 0) {
  const modEl = $(mod);
  const el = modEl?.querySelector('.dyn-pill') || $('dp_' + mod) || $('dp' + mod.slice(1));
  if (!el) return;
  const txt = el.querySelector('.dyn-txt');
  if (txt) txt.textContent = text;
  el.classList.toggle('engaged', engaged);
  // Mirror full hint text inside mobile Formula tab tip (zero truncation)
  const tipEl = modEl?.querySelector('.mob-eq-tip-txt');
  if (tipEl && !engaged) tipEl.textContent = text;
  // On mobile, show solid toast transiently when engaged (preset / Ghost / action feedback)
  if (engaged && window.innerWidth <= 640) {
    el.classList.add('is-mob-toast');
    clearTimeout(mobToastTimers[mod]);
    mobToastTimers[mod] = setTimeout(() => {
      el.classList.remove('is-mob-toast');
    }, Math.max(2200, autoRevertMs || 2200));
  } else if (!engaged) {
    el.classList.remove('is-mob-toast');
  }
  if (pulse) {
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
  }
  clearTimeout(dynTimers[mod]);
  if (autoRevertMs > 0) {
    dynTimers[mod] = setTimeout(() => {
      el.classList.remove('engaged', 'is-mob-toast');
      refreshDynDefault(mod);
    }, autoRevertMs);
  }
}

export function refreshDynDefault(mod) {
  const unit = getUnit(APP.activeUnitId);
  if (unit && unit.refreshDynDefault) {
    unit.refreshDynDefault(mod);
  }
}
