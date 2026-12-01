// All sound is synthesised with WebAudio — no audio files, no network.
// A tiny synth: short oscillator blips and filtered noise bursts, with a
// master gain the player can mute (M). AudioContext is created lazily on
// the first user gesture so browsers allow it.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  _tone(freqA, freqB, seconds, type, volume) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  _noise(seconds, volume, cutoff) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
  }

  shoot() { this._tone(880, 220, 0.09, 'square', 0.10); }
  hit() { this._noise(0.08, 0.14, 2400); }
  explode() { this._noise(0.35, 0.30, 900); this._tone(160, 40, 0.3, 'sawtooth', 0.16); }
  pickup(step) { this._tone(520 + step * 60, 780 + step * 60, 0.1, 'sine', 0.16); }
  powerup() { this._tone(440, 1320, 0.22, 'triangle', 0.18); }
  hurt() { this._tone(220, 55, 0.4, 'sawtooth', 0.24); this._noise(0.25, 0.2, 700); }
  waveHorn() { this._tone(196, 392, 0.5, 'triangle', 0.2); }
  gameOver() {
    this._tone(392, 392, 0.22, 'triangle', 0.2);
    setTimeout(() => this._tone(311, 311, 0.22, 'triangle', 0.2), 220);
    setTimeout(() => this._tone(233, 116, 0.6, 'triangle', 0.2), 440);
  }
  bossAlarm() { this._tone(110, 110, 0.18, 'square', 0.18); setTimeout(() => this._tone(110, 110, 0.18, 'square', 0.18), 220); }
}
