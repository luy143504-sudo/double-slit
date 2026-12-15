/* ==========================================================================
   Tactile Web Audio Engine (Optional Apple Crown-like Micro-SFX)
   ========================================================================== */

export const SFX = {
  on: false,
  ctx: null,
  lastTick: 0,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  tick(pitch = 920) {
    if (!this.on) return;
    const now = performance.now();
    if (now - this.lastTick < 38) return;
    this.lastTick = now;
    const ac = this.ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(pitch, t);
    o.frequency.exponentialRampToValueAtTime(pitch * 0.48, t + 0.016);
    g.gain.setValueAtTime(0.028, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + 0.02);
  },
  detent() {
    if (!this.on) return;
    const ac = this.ensure();
    if (!ac) return;
    const t = ac.currentTime;
    [880, 1320].forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(i ? 0.022 : 0.036, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      o.connect(g);
      g.connect(ac.destination);
      o.start(t);
      o.stop(t + 0.048);
    });
  },
  pluck(n = 1) {
    if (!this.on) return;
    const ac = this.ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const base = 164.8 * n;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(base, t);
    g.gain.setValueAtTime(0.055, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + 0.36);
  }
};
