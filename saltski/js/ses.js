// Bütün sesler WebAudio ile üretilir; ses dosyası yoktur
import { K } from './veri.js';
let c = null, ana, efekt, muzik, gur, ruzgar, ruzgarF, zaman = 0, adim = 0, sayac = null;
export function sesAc() {
  if (c) { if (c.state === 'suspended') c.resume().catch(() => {}); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  c = new A(); ana = c.createGain(); ana.gain.value = .8; ana.connect(c.destination);
  efekt = c.createGain(); efekt.connect(ana); muzik = c.createGain(); muzik.connect(ana);
  gur = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = gur.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = c.createBufferSource(); n.buffer = gur; n.loop = true; ruzgarF = c.createBiquadFilter(); ruzgarF.type = 'bandpass'; ruzgarF.frequency.value = 700; ruzgarF.Q.value = .6;
  ruzgar = c.createGain(); ruzgar.gain.value = 0; n.connect(ruzgarF).connect(ruzgar).connect(efekt); n.start();
  sesAyar();
}
export function sesAyar() { if (!c) return; efekt.gain.value = K.ayar.ses ? 1 : 0; muzik.gain.value = K.ayar.muzik ? .3 : 0; }
export function sesDur(d) { if (c) (d ? c.suspend() : c.resume()).catch(() => {}); }
export function kayma(hiz, yerde) { if (!c) return; ruzgar.gain.setTargetAtTime(hiz ? (yerde ? .1 : .035) : 0, c.currentTime, .08); ruzgarF.frequency.setTargetAtTime(400 + hiz * 45, c.currentTime, .2); }
function ton(f, s, { tip = 'sine', v = .2, f2, gec = 0, hedef = efekt } = {}) {
  if (!c) return; const t = c.currentTime + gec, o = c.createOscillator(), g = c.createGain(); o.type = tip; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + s);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + s); o.connect(g).connect(hedef); o.start(t); o.stop(t + s + .02);
}
function gurultu(s, f, v, f2, gec = 0) {
  if (!c) return; const t = c.currentTime + gec, n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); n.buffer = gur; n.loop = true; b.type = 'lowpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2 || f, t + s);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + s); n.connect(b).connect(g).connect(efekt); n.start(t, Math.random()); n.stop(t + s);
}
let zincir = 0, sonAltin = 0;
export const cal = {
  altin() { if (!c) return; const t = c.currentTime; zincir = t - sonAltin < .35 ? Math.min(zincir + 1, 12) : 0; sonAltin = t; const f = 880 * Math.pow(2, zincir / 24); ton(f, .09, { tip: 'square', v: .05 }); ton(f * 1.5, .16, { tip: 'square', v: .05, gec: .05 }); },
  tuz() { [1318, 1760, 2637].forEach((f, i) => ton(f, .35, { v: .09, gec: i * .04 })); },
  elmas() { [1046, 1318, 1568, 2093].forEach((f, i) => ton(f, .4, { tip: 'triangle', v: .13, gec: i * .06 })); },
  zipla() { ton(260, .22, { f2: 620, v: .14, tip: 'triangle' }); gurultu(.18, 2600, .12, 600); },
  egil() { gurultu(.35, 1800, .16, 400); },
  serit() { gurultu(.14, 3200, .08, 900); },
  konma() { gurultu(.16, 900, .22, 200); },
  carp() { gurultu(.4, 1500, .5, 120); ton(150, .3, { f2: 50, tip: 'square', v: .2 }); },
  guc() { [523, 659, 784, 1046].forEach((f, i) => ton(f, .22, { tip: 'sawtooth', v: .07, gec: i * .055 })); },
  kir() { gurultu(.3, 4500, .3, 900); ton(1500, .3, { f2: 300, v: .12 }); },
  tik() { ton(620, .07, { tip: 'triangle', v: .14 }); },
  kukre() { if (!c) return; const t = c.currentTime, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), b = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(125, t); o.frequency.linearRampToValueAtTime(165, t + .25); o.frequency.exponentialRampToValueAtTime(60, t + 1.1); l.frequency.value = 27; lg.gain.value = 38; l.connect(lg).connect(o.frequency); b.type = 'lowpass'; b.frequency.setValueAtTime(500, t); b.frequency.linearRampToValueAtTime(1100, t + .25); b.frequency.exponentialRampToValueAtTime(250, t + 1.1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.42, t + .12); g.gain.exponentialRampToValueAtTime(.001, t + 1.2); o.connect(b).connect(g).connect(efekt); o.start(t); l.start(t); o.stop(t + 1.25); l.stop(t + 1.25); gurultu(1, 700, .22, 200); }
};
// Müzik: 4 akorluk küçük bir döngü. Madende yavaş ve minör, dağda hızlı ve majör
const DAG = [[261.6, 329.6, 392], [196, 246.9, 392], [220, 261.6, 329.6], [174.6, 261.6, 349.2]], MADEN = [[220, 261.6, 329.6], [174.6, 220, 261.6], [146.8, 220, 293.7], [164.8, 207.7, 329.6]];
let maden = false;
export function muzikTur(m) { maden = m; }
export function muzikBasla() {
  if (!c || sayac) return; zaman = c.currentTime + .05; adim = 0;
  sayac = setInterval(() => {
    if (c.state !== 'running') return; if (zaman < c.currentTime) zaman = c.currentTime + .05;
    while (zaman < c.currentTime + .25) {
      const a = (maden ? MADEN : DAG)[(adim >> 3) % 4], i = adim % 8, gec = zaman - c.currentTime, s = maden ? .19 : .145;
      if (i % 4 === 0) ton(a[0] / 2, s * 3.4, { tip: 'triangle', v: .5, gec, hedef: muzik });
      ton(a[[0, 1, 2, 1, 0, 2, 1, 2][i]] * 2, s * 1.5, { tip: maden ? 'sine' : 'square', v: maden ? .28 : .1, gec, hedef: muzik });
      if (!maden && i % 2) ton(6000, .03, { tip: 'square', v: .05, gec, hedef: muzik });
      zaman += s; adim++;
    }
  }, 80);
}
export function muzikDur() { clearInterval(sayac); sayac = null; }
