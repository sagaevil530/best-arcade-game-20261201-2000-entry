// SoundEngine — every sound and the music loop are synthesised live with the
// Web Audio API. No audio files, no network: oscillators and filtered noise.

export class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicOn = false;
    this.musicTimer = null;
    this.step = 0;
    this.nextNoteTime = 0;
  }

  // Must be called from a user gesture at least once; afterwards it is a no-op.
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.context.destination);
    this.musicGain = this.context.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  now() {
    return this.context ? this.context.currentTime : 0;
  }

  blip(type, fromFreq, toFreq, duration, volume, when = 0) {
    if (!this.context) return;
    const t0 = this.now() + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromFreq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toFreq), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  noiseBurst(duration, volume, filterFreq, when = 0) {
    if (!this.context) return;
    const t0 = this.now() + when;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t0);
  }

  shoot() {
    this.blip('square', 880, 220, 0.09, 0.12);
  }

  enemyShoot() {
    this.blip('sawtooth', 320, 140, 0.12, 0.07);
  }

  explosion(big) {
    this.noiseBurst(big ? 0.5 : 0.28, big ? 0.5 : 0.3, big ? 900 : 1400);
    this.blip('sine', big ? 160 : 220, 40, big ? 0.45 : 0.25, 0.4);
  }

  pickup() {
    this.blip('sine', 660, 660, 0.07, 0.18);
    this.blip('sine', 990, 990, 0.1, 0.18, 0.07);
  }

  shieldUp() {
    this.blip('triangle', 440, 880, 0.18, 0.2);
    this.blip('triangle', 660, 1320, 0.18, 0.14, 0.08);
  }

  playerHit() {
    this.noiseBurst(0.4, 0.5, 700);
    this.blip('sawtooth', 300, 50, 0.5, 0.35);
  }

  bomb() {
    this.noiseBurst(0.9, 0.6, 500);
    this.blip('sine', 120, 28, 0.9, 0.55);
  }

  waveHorn() {
    this.blip('sawtooth', 220, 220, 0.22, 0.12);
    this.blip('sawtooth', 330, 330, 0.22, 0.12, 0.02);
    this.blip('sawtooth', 440, 440, 0.3, 0.1, 0.22);
  }

  gameOver() {
    const notes = [392, 311, 262, 196];
    notes.forEach((freq, i) => this.blip('triangle', freq, freq, 0.34, 0.22, i * 0.22));
  }

  extraLife() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => this.blip('sine', freq, freq, 0.12, 0.16, i * 0.09));
  }

  // --- music: a 16-step loop, A-minor bass + sparkle arpeggio + hat ticks ---
  startMusic() {
    if (!this.context || this.musicOn) return;
    this.musicOn = true;
    this.step = 0;
    this.nextNoteTime = this.now() + 0.06;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 40);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  scheduleMusic() {
    if (!this.context || !this.musicOn) return;
    const stepDur = 60 / 116 / 2; // 116 BPM eighth notes
    const bass = [55, 0, 55, 0, 65.41, 0, 55, 0, 49, 0, 49, 0, 58.27, 0, 73.42, 0];
    const arp = [220, 261.63, 329.63, 440, 523.25, 440, 329.63, 261.63,
      220, 261.63, 329.63, 440, 392, 329.63, 261.63, 220];
    while (this.nextNoteTime < this.now() + 0.18) {
      const t0 = this.nextNoteTime;
      const delay = Math.max(0, t0 - this.now());
      const bassNote = bass[this.step % 16];
      if (bassNote > 0) this.musicBlip('triangle', bassNote, 0.22, 0.5, delay);
      if (this.step % 2 === 0) {
        this.musicBlip('sine', arp[this.step % 16] * 2, 0.1, 0.12, delay);
      }
      if (this.step % 4 === 2) this.musicTick(delay);
      this.nextNoteTime += stepDur;
      this.step += 1;
    }
  }

  musicBlip(type, freq, duration, volume, delay) {
    if (!this.context) return;
    const t0 = this.now() + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  musicTick(delay) {
    if (!this.context) return;
    const t0 = this.now() + delay;
    const length = Math.floor(this.context.sampleRate * 0.03);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6000;
    const gain = this.context.createGain();
    gain.gain.value = 0.25;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    source.start(t0);
  }
}
