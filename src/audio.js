// Lightweight procedural Web Audio sound effects for CS-style BHOP
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  setMuted(m) {
    this.muted = Boolean(m);
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, dur, type = 'sine', vol = 0.08, endFreq = null) {
    const c = this.ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noise(dur, vol = 0.06, cutoff = 900) {
    const c = this.ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const count = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, count, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < count; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / count);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, now);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(c.destination);
    src.start(now);
  }

  jump(speed = 250) {
    const pitch = Math.min(260, 145 + (speed - 250) * 0.14);
    this.tone(pitch, 0.065, 'triangle', 0.06, pitch * 1.45);
    this.noise(0.045, 0.035, 1100);
  }

  land(impactSpeed = 200) {
    const v = Math.min(0.09, 0.035 + (impactSpeed / 800) * 0.05);
    this.noise(0.065, v, 650);
    this.tone(95, 0.05, 'sine', v * 0.8, 52);
  }

  step() {
    this.noise(0.04, 0.032, 720);
  }

  boost() {
    this.tone(360, 0.14, 'sawtooth', 0.06, 840);
    this.tone(540, 0.14, 'triangle', 0.06, 1100);
  }

  stage() {
    this.tone(587.33, 0.09, 'triangle', 0.08);
    setTimeout(() => this.tone(880, 0.14, 'triangle', 0.085), 65);
  }

  startRun() {
    this.tone(523.25, 0.07, 'triangle', 0.07, 659.25);
  }

  finish(isPB = false) {
    const notes = isPB ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    notes.forEach((n, i) => {
      setTimeout(() => this.tone(n, 0.16, 'triangle', 0.095), i * 85);
    });
  }

  teleport() {
    this.tone(240, 0.12, 'sawtooth', 0.055, 130);
  }

  inspect() {
    this.tone(1100, 0.035, 'triangle', 0.045, 1600);
    setTimeout(() => this.tone(1400, 0.04, 'sine', 0.04, 900), 80);
  }
}

export const sfx = new SoundEngine();
