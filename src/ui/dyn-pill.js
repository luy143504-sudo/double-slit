/* ==========================================================================
   Solid Canvas Top-Center Dynamic Telemetry Pill (.dyn-pill)
   ========================================================================== */

import { $ } from '../core/dom.js';
import { APP } from '../core/state.js';
import { getUnit } from '../core/registry.js';

const dynTimers = {};

export function setDynPill(mod, text, engaged = false, pulse = false, autoRevertMs = 0) {
  const el = $(mod)?.querySelector('.dyn-pill') || $('dp_' + mod) || $('dp' + mod.slice(1));
  if (!el) return;
  const txt = el.querySelector('.dyn-txt');
  if (txt) txt.textContent = text;
  el.classList.toggle('engaged', engaged);
  if (pulse) {
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
  }
  clearTimeout(dynTimers[mod]);
  if (autoRevertMs > 0) {
    dynTimers[mod] = setTimeout(() => {
      el.classList.remove('engaged');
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
