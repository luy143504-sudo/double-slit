/* ==========================================================================
   Core DOM Helpers, Icons & Shared Constants
   ========================================================================== */

export const ICO = {
  pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><line x1="9" y1="5.5" x2="9" y2="18.5"/><line x1="15" y1="5.5" x2="15" y2="18.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polygon points="7.5 5.2 18.5 12 7.5 18.8 7.5 5.2"/></svg>',
  reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5"/><polyline points="4 3.8 4 8.5 8.7 8.5"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M2.5 12h2M19.5 12h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z"/></svg>',
  soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="10.5 5.5 6 9.2 2.5 9.2 2.5 14.8 6 14.8 10.5 18.5 10.5 5.5"/><path d="M14.8 8.8a4.6 4.6 0 0 1 0 6.4"/><path d="M18.2 5.6a9.2 9.2 0 0 1 0 12.8"/></svg>',
  soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="10.5 5.5 6 9.2 2.5 9.2 2.5 14.8 6 14.8 10.5 18.5 10.5 5.5"/><line x1="21" y1="9.2" x2="15.4" y2="14.8"/><line x1="15.4" y1="9.2" x2="21" y2="14.8"/></svg>',
  ghost: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15c2.5-6 5.5-6 8 0s5.5 6 10-1" opacity=".46" stroke-dasharray="2.4 2.4"/><path d="M3 11c3-6.5 6-6.5 9 0s6 6.5 9 0"/></svg>'
};

export const $ = id => document.getElementById(id);
export const TAU = Math.PI * 2;
export const MONO = '"SF Mono","JetBrains Mono",ui-monospace,Menlo,Consolas,monospace';
export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
export const isTouchOrNarrow = () => window.matchMedia('(max-width: 640px), (hover: none)').matches;

// Fallback for CanvasRenderingContext2D.roundRect on Safari < 15.4 & Firefox < 112
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, w, h, radii = 0) {
    const arr = Array.isArray(radii) ? radii : [radii, radii, radii, radii];
    const [tl = 0, tr = tl, br = tl, bl = tr] = arr.map(v => Math.max(0, Math.min(Number(v) || 0, Math.abs(w) / 2, Math.abs(h) / 2)));
    this.moveTo(x + tl, y);
    this.lineTo(x + w - tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + tr);
    this.lineTo(x + w, y + h - br);
    this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    this.lineTo(x + bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - bl);
    this.lineTo(x, y + tl);
    this.quadraticCurveTo(x, y, x + tl, y);
    this.closePath();
  };
}
