'use strict';
// Synthesised WebAudio sounds: no audio files, everything is oscillators.
const Sound = {
  ctx: null, muted: false,
  ensure() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* silent */ } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(freq, dur, type, vol, slideTo) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  select() { this.tone(660, 0.09, 'triangle', 0.08, 880); },
  step() { this.tone(180, 0.06, 'sine', 0.05, 120); },
  swing() { this.tone(900, 0.14, 'sawtooth', 0.05, 240); },
  bow() { this.tone(1200, 0.18, 'triangle', 0.09, 500); },
  hit() { this.tone(140, 0.16, 'square', 0.12, 70); },
  crit() { this.tone(220, 0.25, 'square', 0.14, 60); this.tone(990, 0.2, 'triangle', 0.1, 1320); },
  miss() { this.tone(500, 0.12, 'sine', 0.06, 900); },
  heal() { this.tone(523, 0.22, 'sine', 0.09); setTimeout(() => this.tone(784, 0.28, 'sine', 0.09), 110); },
  boom() { this.tone(90, 0.4, 'sawtooth', 0.16, 40); },
  death() { this.tone(320, 0.4, 'triangle', 0.11, 60); },
  turn() { this.tone(440, 0.14, 'triangle', 0.09); setTimeout(() => this.tone(587, 0.18, 'triangle', 0.09), 120); },
  enemyTurn() { this.tone(233, 0.2, 'triangle', 0.1); setTimeout(() => this.tone(175, 0.26, 'triangle', 0.1), 140); },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.34, 'triangle', 0.11), i * 140)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'triangle', 0.1), i * 180)); },
};
