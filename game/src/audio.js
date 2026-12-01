// LUMEN REEF — audio.js: one job, all sound is synthesized with WebAudio
// oscillators (no audio files, no network). Safe to call before any user
// gesture: the context is created lazily and every call is guarded.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (this.muted || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol || 0.12, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound is garnish; never break the game.
    }
  }

  pearl(chain) {
    const base = 520 + Math.min(chain, 8) * 45;
    this.tone(base, 0.09, 'sine', 0.1);
    this.tone(base * 1.5, 0.12, 'sine', 0.07);
  }

  goldPearl() {
    this.tone(660, 0.1, 'triangle', 0.12);
    this.tone(990, 0.16, 'triangle', 0.1);
    this.tone(1320, 0.2, 'sine', 0.06);
  }

  brave() {
    this.tone(880, 0.14, 'square', 0.05, 1180);
  }

  dash() {
    this.tone(300, 0.12, 'sawtooth', 0.05, 720);
  }

  hit() {
    this.tone(220, 0.25, 'sawtooth', 0.14, 55);
    this.tone(110, 0.3, 'square', 0.08, 40);
  }

  waveClear() {
    [523, 659, 784].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.16, 'triangle', 0.1), i * 90);
    });
  }

  gameOver() {
    [392, 311, 233].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.3, 'triangle', 0.1), i * 160);
    });
  }
}
