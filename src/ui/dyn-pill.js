/* ==========================================================================
   Solid Canvas Top-Center Dynamic Telemetry Pill (.dyn-pill)
   ========================================================================== */

import { $ } from '../core/dom.js';
import { APP } from '../core/state.js';
import { getUnit } from '../core/registry.js';

const dynTimers = {};

export function setDynPill(mod, text, engaged = false, pulse = false, autoRevertMs = 0) {
  const el = $('dp' + mod.slice(1));
  if (!el) return;
  const txt = el.querySelector('.dyn-txt');
  if (txt) txt.textContent = text;
  el.classList.toggle('is-engaged', engaged);
  if (pulse) {
    el.classList.remove('is-pulse');
    void el.offsetWidth;
    el.classList.add('is-pulse');
  }
  clearTimeout(dynTimers[mod]);
  if (autoRevertMs > 0) {
    dynTimers[mod] = setTimeout(() => {
      el.classList.remove('is-engaged');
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
