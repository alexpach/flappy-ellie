/**
 * Procedural Cartoony Web Audio Sound Engine.
 * Zero external assets — synthesizes bouncy cartoon flaps, chimes, bonks, and a cheerful loop.
 */
export class CartoonAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.noiseBuffer = null;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  _createNoiseBuffer() {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.25);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopMusic();
    }
    return this.muted;
  }

  playFlap() {
    if (this.muted) return;
    this._ensureContext();
    const now = this.ctx.currentTime;

    // 1. Cartoon upward "bwoop!" chirp
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.085);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);

    // 2. Soft feathered wing whoosh
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(2100, now + 0.1);
      filter.Q.value = 1.4;

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.11, now + 0.02);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.ctx.destination);
      noise.start(now);
      noise.stop(now + 0.13);
    }
  }

  playScore(score = 1) {
    if (this.muted) return;
    this._ensureContext();
    const now = this.ctx.currentTime;

    // Milestone fanfare every 10 points!
    if (score > 0 && score % 10 === 0) {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      notes.forEach((freq, idx) => {
        this._playBellNote(freq, now + idx * 0.065, 0.24, 0.16);
      });
      return;
    }

    // Bright cartoon coin/ring double-chime ("ba-DING!")
    const pitchBoost = Math.min(score % 10, 6) * 18;
    this._playBellNote(660 + pitchBoost, now, 0.14, 0.15);
    this._playBellNote(880 + pitchBoost * 1.25, now + 0.075, 0.24, 0.17);
  }

  _playBellNote(freq, startTime, duration, volume) {
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.25, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.02);
    overtone.stop(startTime + duration + 0.02);
  }

  playBonk() {
    if (this.muted) return;
    this._ensureContext();
    const now = this.ctx.currentTime;

    // 1. Comedic cartoon thud
    const thud = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thud.type = 'sawtooth';
    thud.frequency.setValueAtTime(175, now);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.16);

    thudGain.gain.setValueAtTime(0.25, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    thud.connect(thudGain);
    thudGain.connect(this.ctx.destination);
    thud.start(now);
    thud.stop(now + 0.19);

    // 2. Classic cartoon slide-whistle / dizzy boing down
    const slide = this.ctx.createOscillator();
    const slideGain = this.ctx.createGain();
    slide.type = 'triangle';
    slide.frequency.setValueAtTime(540, now + 0.04);
    slide.frequency.exponentialRampToValueAtTime(140, now + 0.44);

    // Wobble vibrato for rubbery cartoon feel
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 22;
    lfoGain.gain.value = 28;
    lfo.connect(lfoGain);
    lfoGain.connect(slide.frequency);

    slideGain.gain.setValueAtTime(0.001, now + 0.04);
    slideGain.gain.linearRampToValueAtTime(0.2, now + 0.07);
    slideGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

    slide.connect(slideGain);
    slideGain.connect(this.ctx.destination);
    lfo.start(now + 0.04);
    slide.start(now + 0.04);
    lfo.stop(now + 0.48);
    slide.stop(now + 0.48);
  }

  playClick() {
    if (this.muted) return;
    this._ensureContext();
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.055);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  startMusic() {
    if (this.muted || this.musicTimer) return;
    this._ensureContext();

    // Cheerful bouncy C-major pentatonic cartoon loop
    const melody = [
      523.25, 0, 659.25, 587.33,
      523.25, 783.99, 659.25, 0,
      587.33, 659.25, 783.99, 880.0,
      783.99, 0, 659.25, 587.33,
    ];
    const bass = [
      130.81, 0, 196.0, 0,
      146.83, 0, 196.0, 0,
      164.81, 0, 196.0, 0,
      146.83, 0, 196.0, 0,
    ];

    this.musicStep = 0;
    const stepMs = 185;

    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.musicStep % melody.length;

      const mFreq = melody[idx];
      if (mFreq > 0) {
        this._playBellNote(mFreq, now, 0.14, 0.038);
      }

      const bFreq = bass[idx];
      if (bFreq > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bFreq, now);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
      }

      this.musicStep++;
    }, stepMs);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
