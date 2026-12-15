/* ==========================================================================
   Pure-GPU Single-Digit Odometer & Equation Readout Helpers
   ========================================================================== */

const ODO_DIGITS = '<span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span>';

export function setOdoVal(el, numStr, unit = '') {
  if (!el) return;
  const s = String(numStr);
  const key = s + '|' + unit;
  if (el._odKey === key) return;
  el._odKey = key;
  const pattern = s.replace(/[0-9]/g, '#');
  if (el._odPat !== pattern || el._odUnit !== unit) {
    el._odPat = pattern;
    el._odUnit = unit;
    el._odStrips = [];
    let html = '<span class="odo-wrap">';
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch >= '0' && ch <= '9') {
        const d = ch.charCodeAt(0) - 48;
        html += `<span class="od-col"><span class="od-strip" style="transform:translate3d(0,-${d * 10}%,0)">${ODO_DIGITS}</span></span>`;
      } else {
        html += `<span class="od-lit">${ch}</span>`;
      }
    }
    html += '</span>' + (unit ? `<small class="val-unit">${unit}</small>` : '');
    el.innerHTML = html;
    el._odStrips = Array.from(el.querySelectorAll('.od-strip'));
    el._odDigits = s.split('').filter(c => c >= '0' && c <= '9');
  } else {
    let di = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch >= '0' && ch <= '9') {
        if (el._odDigits[di] !== ch) {
          el._odDigits[di] = ch;
          const st = el._odStrips[di];
          if (st) st.style.transform = `translate3d(0,-${(ch.charCodeAt(0) - 48) * 10}%,0)`;
        }
        di++;
      }
    }
  }
}

export function setPlainVal(el, text) {
  if (!el) return;
  if (el._odKey === 'plain|' + text) return;
  el._odKey = 'plain|' + text;
  el._odPat = null;
  el._odUnit = null;
  el.textContent = text;
}

export function eqKV(pairs) {
  return pairs.map(([k, v]) => `<div class="eq-kv"><span>${k}</span><b>${v}</b></div>`).join('');
}
