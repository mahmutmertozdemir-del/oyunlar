/* =====================================================================
 * sound.js — WebAudio ile sentezlenen ses efektleri (dosya gerekmez)
 * Kullanım: Sound.play('place').  Sessiz ayarı localStorage'da tutulur.
 * Mobil tarayıcılar sesi ilk dokunuştan sonra açar → unlock().
 * ===================================================================== */
'use strict';

const Sound = {
  ctx: null,
  master: null,
  muted: localStorage.getItem('poliform.muted') === '1',

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },

  setMuted(m) {
    this.muted = m;
    localStorage.setItem('poliform.muted', m ? '1' : '0');
  },

  /** Tek bir ton: dalga, frekans (Hz), süre (sn), başlangıç gecikmesi, ses, frekans kayması. */
  _tone(type, freq, dur, delay = 0, vol = 0.3, slideTo = null) {
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  },

  /** Kısa filtreli gürültü (kâğıt/kart hışırtısı). */
  _noise(dur, delay = 0, vol = 0.25, freq = 2500) {
    const t = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    src.buffer = buf;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t);
  },

  play(name) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const T = (...a) => this._tone(...a);
    switch (name) {
      case 'tap':      T('sine', 660, 0.05, 0, 0.12); break;
      case 'pick':     T('triangle', 520, 0.07, 0, 0.18, 700); break;
      case 'rotate':   T('triangle', 740, 0.06, 0, 0.15, 980); break;
      case 'flip':     T('triangle', 900, 0.05, 0, 0.13, 600); T('triangle', 600, 0.05, 0.05, 0.12, 900); break;
      case 'snap':     T('sine', 1200, 0.03, 0, 0.07); break;
      case 'place':    T('sine', 180, 0.12, 0, 0.45, 90); this._noise(0.05, 0, 0.12, 900); break;
      case 'invalid':  T('square', 160, 0.12, 0, 0.08, 120); T('square', 130, 0.12, 0.08, 0.07, 100); break;
      case 'card':     this._noise(0.16, 0, 0.3, 3200); T('sine', 520, 0.08, 0.02, 0.08); break;
      case 'gain':     T('sine', 700, 0.08, 0, 0.2); T('sine', 1050, 0.1, 0.06, 0.18); break;
      case 'upgrade':  [523, 659, 784].forEach((f, i) => T('triangle', f, 0.12, i * 0.05, 0.18)); break;
      case 'complete':
        [523, 659, 784, 1047].forEach((f, i) => T('triangle', f, 0.22, i * 0.07, 0.22));
        T('sine', 2093, 0.4, 0.3, 0.06);
        break;
      case 'reward':   [1319, 1568, 2093].forEach((f, i) => T('sine', f, 0.18, 0.9 + i * 0.06, 0.1)); break;
      case 'turn':     T('sine', 587, 0.1, 0, 0.15); T('sine', 880, 0.14, 0.09, 0.15); break;
      case 'rival':    T('sine', 440, 0.1, 0, 0.12); T('sine', 330, 0.14, 0.09, 0.12); break;
      case 'rivalScore': T('triangle', 392, 0.15, 0, 0.14); T('triangle', 494, 0.18, 0.08, 0.14); break;
      case 'master':   [392, 523, 659].forEach((f, i) => T('sawtooth', f, 0.14, i * 0.04, 0.07)); break;
      case 'win':      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => T('triangle', f, 0.25, i * 0.12, 0.22)); break;
      case 'lose':     [392, 349, 311, 262].forEach((f, i) => T('triangle', f, 0.3, i * 0.16, 0.18)); break;
    }
  },
};
