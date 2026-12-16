/* ==========================================================================
   Foley Mechanical Micro-Audio & Haptics Engine (Precision Lab Acoustics)
   Zero audio assets — pure procedural Web Audio transients + optional haptics
   ========================================================================== */

export const SFX = {
  on: false,
  ctx: null,
  noiseBuf: null,
  lastTick: 0,
  lastChime: 0,

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.noiseBuf) {
      // Tiny 6ms white-noise burst buffer for realistic mechanical click transients
      const len = Math.max(64, Math.floor(this.ctx.sampleRate * 0.006));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      this.noiseBuf = buf;
    }
    return this.ctx;
  },

  haptic(ms = 6) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {}
  },

  /** Crisp vernier caliper / rotary dial tick (band-passed transient + harmonic ping) */
  tick(pitch = 920) {
    if (!this.on) return;
    const now = performance.now();
    if (now - this.lastTick < 34) return;
    this.lastTick = now;
    const ac = this.ensure();
    if (!ac) return;
    const t = ac.currentTime;

    // 1. Sub-millisecond mechanical transient click
    if (this.noiseBuf) {
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.min(4800, pitch * 2.4), t);
      bp.Q.setValueAtTime(3.2, t);
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.035, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.006);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(ac.destination);
      src.start(t);
    }

    // 2. Micro-body pitch decay
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(pitch, t);
    o.frequency.exponentialRampToValueAtTime(pitch * 0.52, t + 0.015);
    g.gain.setValueAtTime(0.024, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.017);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + 0.019);
  },

  /** Magnetic brass detent lock (warm low thump + crisp precision snap) */
  detent() {
    this.haptic(8);
    if (!this.on) return;
    const ac = this.ensure();
    if (!ac) return;
    const t = ac.currentTime;

    // Warm tactile body thump (135Hz -> 72Hz)
    const body = ac.createOscillator();
    const bg = ac.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(142, t);
    body.frequency.exponentialRampToValueAtTime(70, t + 0.032);
    bg.gain.setValueAtTime(0.055, t);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
    body.connect(bg);
    bg.connect(ac.destination);
    body.start(t);
    body.stop(t + 0.038);

    // Metallic snap harmonic
    [980, 1470].forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(i ? 0.016 : 0.026, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
      o.connect(g);
      g.connect(ac.destination);
      o.start(t);
      o.stop(t + 0.039);
    });
  },

  /** Dual-stage Braun / Leica mechanical toggle snap */
  switchClick(high = true) {
    this.haptic(6);
    if (!this.on) return;
    const ac = this.ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const freqs = high ? [1380, 820] : [960, 620];
    freqs.forEach((f, idx) => {
      const start = t + idx * 0.012;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, start);
      o.frequency.exponentialRampToValueAtTime(f * 0.62, start + 0.014);
      g.gain.setValueAtTime(idx ? 0.024 : 0.018, start);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.016);
      o.connect(g);
      g.connect(ac.destination);
      o.start(start);
      o.stop(start + 0.018);
    });
  },

  /** Soft harmonic laboratory chime for Physics Dynamic Island critical states */
  chime(kind = 'resonance') {
    if (!this.on) return;
    const now = performance.now();
    if (now - this.lastChime < 380) return;
    this.lastChime = now;
    const ac = this.ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const notes = kind === 'alert'
      ? [698.5, 523.3]
      : kind === 'preset'
        ? [523.3, 784.0]
        : [587.3, 880.0];
    notes.forEach((f, i) => {
      const start = t + i * 0.045;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.022, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      o.connect(g);
      g.connect(ac.destination);
      o.start(start);
      o.stop(start + 0.17);
    });
  },

  /** Acoustic standing-wave string pluck (fundamental + faint 2nd harmonic) */
  pluck(n = 1) {
    if (!this.on) return;
    const ac = this.ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const base = 164.8 * n;
    [1, 2].forEach((mult, idx) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = idx ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(base * mult, t);
      g.gain.setValueAtTime(idx ? 0.016 : 0.048, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (idx ? 0.18 : 0.34));
      o.connect(g);
      g.connect(ac.destination);
      o.start(t);
      o.stop(t + (idx ? 0.20 : 0.36));
    });
  }
};
