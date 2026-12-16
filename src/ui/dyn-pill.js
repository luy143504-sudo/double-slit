/* ==========================================================================
   Physics Dynamic Island — Solid Top-Center Telemetry & Event Morph Pill
   (Strictly Solid Opaque Surface · Zero backdrop-filter!)
   ========================================================================== */

import { $ } from '../core/dom.js';
import { SFX } from '../core/audio.js';
import { APP } from '../core/state.js';
import { getUnit } from '../core/registry.js';

const dynTimers = {};
const mobToastTimers = {};
const morphTimers = {};
const lastSemanticKey = {};

const RESONANCE_RE = /180°|antiphase|反相|in phase|同相|resonance|共振|harmonic|谐波|constructive|相长|zero net|balanced|平衡|null\b|零偏|conserved|守恒|terminal\s*v|终端速度|elastic|弹性/i;
const ALERT_RE = /destructive|相消|extinguished|消光|fracture|断裂|plastic|塑性|yield|屈服|reverse|反向|short|短路|sink|下沉|blocked|遮挡|overload|过载/i;

function detectSemanticTone(text) {
  if (!text) return null;
  if (ALERT_RE.test(text)) return 'alert';
  if (RESONANCE_RE.test(text)) return 'resonance';
  return null;
}

function getBadgeLabel(tone) {
  const isZh = APP.lang === 'zh';
  if (tone === 'resonance') return isZh ? '稳态' : 'LOCK';
  if (tone === 'alert') return isZh ? '临界' : 'LIMIT';
  if (tone === 'preset') return isZh ? '预设' : 'PRESET';
  if (tone === 'focus') return isZh ? '专注' : 'FOCUS';
  return '';
}

function ensureIslandParts(el) {
  let badge = el.querySelector('.dyn-badge');
  if (!badge) {
    badge = document.createElement('span');
    badge.className = 'dyn-badge';
    badge.setAttribute('aria-hidden', 'true');
    const txt = el.querySelector('.dyn-txt');
    if (txt) el.insertBefore(badge, txt);
    else el.appendChild(badge);
  }
  let eq = el.querySelector('.dyn-eq');
  if (!eq) {
    eq = document.createElement('span');
    eq.className = 'dyn-eq';
    eq.setAttribute('aria-hidden', 'true');
    eq.innerHTML = '<i></i><i></i><i></i>';
    el.appendChild(eq);
  }
  let prog = el.querySelector('.dyn-prog');
  if (!prog) {
    prog = document.createElement('span');
    prog.className = 'dyn-prog';
    prog.setAttribute('aria-hidden', 'true');
    el.appendChild(prog);
  }
  return { badge, eq, prog };
}

export function setDynPill(mod, text, engaged = false, pulse = false, autoRevertMs = 0, opts = {}) {
  const modEl = $(mod);
  const el = modEl?.querySelector('.dyn-pill') || $('dp_' + mod) || $('dp' + mod.slice(1));
  if (!el) return;
  const txt = el.querySelector('.dyn-txt');
  const prevTxt = txt?.textContent || '';
  if (txt) {
    txt.textContent = text;
    if (prevTxt && prevTxt !== text && el.offsetParent !== null) {
      txt.classList.remove('is-swap');
      void txt.offsetWidth;
      txt.classList.add('is-swap');
    }
  }
  el.classList.toggle('engaged', engaged);

  // Semantic Dynamic Island tone, compact mono badge, live micro-equalizer & countdown bar
  const tone = opts.tone !== undefined ? opts.tone : detectSemanticTone(text);
  const { badge, eq, prog } = ensureIslandParts(el);
  const badgeTxt = opts.badge !== undefined ? opts.badge : (tone ? getBadgeLabel(tone) : '');
  if (tone) el.dataset.tone = tone;
  else delete el.dataset.tone;
  badge.textContent = badgeTxt;
  badge.classList.toggle('is-show', Boolean(badgeTxt));
  eq.classList.toggle('is-live', tone === 'resonance' || tone === 'preset');

  // Timed Live-Activity countdown hairline along bottom of Dynamic Island
  if (autoRevertMs > 0) {
    prog.style.setProperty('--dyn-dur', `${autoRevertMs}ms`);
    prog.classList.remove('is-run');
    void prog.offsetWidth;
    prog.classList.add('is-run');
  } else {
    prog.classList.remove('is-run');
  }

  // Trigger brief elastic island morph when entering a new critical physical state
  const prevKey = lastSemanticKey[mod] || '';
  const curKey = tone ? `${tone}:${badgeTxt}` : '';
  lastSemanticKey[mod] = curKey;
  const shouldMorph = Boolean(opts.morph || (tone && curKey !== prevKey && prevKey !== '__init__'));
  if (shouldMorph && el.offsetParent !== null) {
    el.classList.remove('is-island-morph');
    void el.offsetWidth;
    el.classList.add('is-island-morph');
    clearTimeout(morphTimers[mod]);
    morphTimers[mod] = setTimeout(() => el.classList.remove('is-island-morph'), 520);
    if (opts.sound !== false && tone && (tone === 'resonance' || tone === 'alert' || tone === 'preset')) {
      SFX.chime(tone);
    }
  }

  // Mirror full hint text inside mobile Formula tab tip (zero truncation)
  const tipEl = modEl?.querySelector('.mob-eq-tip-txt');
  if (tipEl && !engaged) tipEl.textContent = text;

  // On mobile, show solid toast transiently when engaged (preset / Ghost / critical event)
  if ((engaged || opts.mobToast) && window.innerWidth <= 640) {
    el.classList.add('is-mob-toast');
    clearTimeout(mobToastTimers[mod]);
    mobToastTimers[mod] = setTimeout(() => {
      el.classList.remove('is-mob-toast');
    }, Math.max(2100, autoRevertMs || 2100));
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

export function triggerDynIsland(mod, { badge = '', text = '', tone = 'resonance', durationMs = 2200, sound = true } = {}) {
  setDynPill(mod, text, true, true, durationMs, { badge, tone, morph: true, mobToast: true, sound });
}

export function refreshDynDefault(mod) {
  const unit = getUnit(APP.activeUnitId);
  if (unit && unit.refreshDynDefault) {
    unit.refreshDynDefault(mod);
  }
}
