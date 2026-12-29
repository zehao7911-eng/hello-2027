// Joyful New Year's Eve Disco-Pop Celebration Groove + Fever Synth Arpeggio + Piñata Bat, Candy Pop & Fireworks!
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class FestiveAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
    this.energy = 0;
    this.fever = false;
    this.nextBeat = 0;
    this.step = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const c = this.ctx;
      this.comp = c.createDynamicsCompressor();
      this.comp.threshold.value = -12;
      this.comp.ratio.value = 4;
      this.master = c.createGain();
      this.master.gain.value = this.muted ? 0 : 0.92;
      this.master.connect(this.comp);
      this.comp.connect(c.destination);

      this.musicBus = c.createGain();
      this.musicBus.gain.value = 0.22;
      this.musicBus.connect(this.master);

      this.sfx = c.createGain();
      this.sfx.gain.value = 1.0;
      this.sfx.connect(this.master);

      const len = c.sampleRate * 1.5;
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.92, this.ctx.currentTime, 0.03);
    return this.muted;
  }

  setEnergy(v) {
    this.energy = Math.max(0, Math.min(1, v));
  }

  setFever(flag) {
    this.fever = flag;
  }

  _tone(freq, t, dur, { type = 'sine', gain = 0.18, attack = 0.004, glide = null, dest = null } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(25, glide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || this.sfx);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  _noise(t, dur, { type = 'bandpass', freq = 1400, q = 1.5, gain = 0.22, sweep = null, dest = null } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(50, sweep), t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(dest || this.sfx);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }

  startMusic() {
    if (!this.ctx || this.started) return;
    this.started = true;
    this.nextBeat = this.ctx.currentTime + 0.08;
    this.step = 0;
    this.timer = setInterval(() => this._schedule(), 40);
  }

  _schedule() {
    const c = this.ctx;
    const bpm = (this.fever ? 136 : 118) + this.energy * 18;
    const spb = 60 / bpm / 2;
    const chords = [
      { bass: 48, notes: [64, 67, 72] },
      { bass: 50, notes: [65, 69, 72] },
      { bass: 45, notes: [64, 67, 71] },
      { bass: 43, notes: [62, 67, 71] },
    ];
    while (this.nextBeat < c.currentTime + 0.18) {
      const t = this.nextBeat;
      const bar = Math.floor(this.step / 8) % 4;
      const sub = this.step % 8;
      const ch = chords[bar];
      const bus = this.musicBus;

      if (sub === 0 || sub === 3 || sub === 6) {
        const b = ch.bass + (sub === 6 ? 7 : 0);
        this._tone(NOTE(b), t, spb * 1.15, { type: 'triangle', gain: 0.36, dest: bus });
      }
      if (sub === 2 || sub === 5 || (this.energy > 0.55 && sub === 7)) {
        ch.notes.forEach((n) => this._tone(NOTE(n), t, spb * 0.85, { type: 'sine', gain: 0.09, dest: bus }));
      }
      // Sparkling celebratory disco synth arpeggio during FEVER FRENZY!
      if (this.fever) {
        const arp = ch.notes[sub % 3] + (sub >= 4 ? 12 : 0);
        this._tone(NOTE(arp), t, spb * 0.72, { type: 'triangle', gain: 0.12, dest: bus });
      }
      if (sub === 0 || sub === 4) {
        this._tone(96, t, 0.10, { type: 'sine', gain: 0.25, glide: 48, dest: bus });
      }
      if (sub % 2 === 1) {
        this._noise(t, 0.028, { type: 'highpass', freq: 7000, gain: 0.055, dest: bus });
      }
      this.nextBeat += spb;
      this.step++;
    }
  }

  slashWhoosh() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.11, { type: 'bandpass', freq: 1500, sweep: 4000, q: 1.8, gain: 0.25 });
  }

  pinataHit(combo = 1, isCrit = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(isCrit ? 235 : 190, t, 0.12, { type: 'triangle', gain: isCrit ? 0.68 : 0.50, glide: 82 });
    this._noise(t, 0.09, { type: 'bandpass', freq: isCrit ? 2900 : 1850, q: 2.2, gain: isCrit ? 0.45 : 0.30 });
    const root = 69 + Math.min(12, combo);
    const notes = isCrit ? [root, root + 4, root + 7, root + 12] : [root, root + 5];
    notes.forEach((n, i) => {
      this._tone(NOTE(n), t + 0.02 + i * 0.035, 0.32, { type: 'triangle', gain: isCrit ? 0.21 : 0.14 });
    });
  }

  bonusCatch(kind = 'lucky') {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const seq = kind === 'fever' ? [76, 80, 83, 88, 92, 95] : kind === 'popper' ? [72, 76, 79, 84, 88] : [76, 81, 84, 88, 93];
    seq.forEach((n, i) => {
      this._tone(NOTE(n), t + i * 0.036, 0.38, { type: 'triangle', gain: 0.20 });
      this._tone(NOTE(n + 12), t + i * 0.036, 0.24, { type: 'sine', gain: 0.08 });
    });
    if (kind === 'popper') this.fireworkPop();
  }

  countdownGong(num = 3) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const pitch = [67, 71, 74][Math.max(0, Math.min(2, 3 - num))];
    this._tone(NOTE(pitch), t, 0.55, { type: 'triangle', gain: 0.36 });
    this._tone(NOTE(pitch + 12), t, 0.42, { type: 'sine', gain: 0.16 });
  }

  fireworkPop() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(165, t, 0.28, { type: 'sine', gain: 0.52, glide: 52 });
    this._noise(t, 0.32, { type: 'highpass', freq: 2400, sweep: 6400, gain: 0.28 });
    [84, 88, 91, 96].forEach((n, i) => this._tone(NOTE(n), t + 0.03 + i * 0.035, 0.38, { type: 'sine', gain: 0.11 }));
  }

  grandShatter2027() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(130, t, 0.48, { type: 'sine', gain: 0.78, glide: 44 });
    this._noise(t, 0.46, { type: 'bandpass', freq: 2200, sweep: 560, gain: 0.54 });
    const fanfare = [60, 65, 65, 69, 67, 65, 67, 69, 72, 74, 77];
    fanfare.forEach((n, i) => {
      this._tone(NOTE(n), t + 0.08 + i * 0.092, 0.55, { type: 'triangle', gain: 0.21 });
      this._tone(NOTE(n + 12), t + 0.08 + i * 0.092, 0.35, { type: 'sine', gain: 0.08 });
    });
    setTimeout(() => this.fireworkPop(), 220);
    setTimeout(() => this.fireworkPop(), 560);
    setTimeout(() => this.fireworkPop(), 920);
    setTimeout(() => this.fireworkPop(), 1340);
  }

  coinTick(idx = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [76, 79, 81, 84, 86, 88, 91, 93, 96];
    this._tone(NOTE(notes[Math.min(notes.length - 1, idx)]), t, 0.14, { type: 'sine', gain: 0.12 });
  }

  starStamp(idx = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const n = [72, 76, 84][Math.min(2, idx)];
    this._tone(NOTE(n), t, 0.45, { type: 'triangle', gain: 0.26 });
    this._tone(NOTE(n + 12), t, 0.32, { type: 'sine', gain: 0.14 });
  }
}
