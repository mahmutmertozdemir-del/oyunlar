/* ses.js — Web Audio ile üretilen basit ses efektleri (dosya gerektirmez). */
'use strict';

const Ses = (() => {
  let ctx = null, ana = null, acik = true;
  try { acik = localStorage.getItem('kaleFethi.ses') !== '0'; } catch (e) {}

  function baslat() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    ana = ctx.createGain();
    ana.gain.value = 0.55;
    ana.connect(ctx.destination);
  }

  function gurultu(sure) {
    const n = Math.floor(ctx.sampleRate * sure);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource();
    s.buffer = buf;
    return s;
  }

  function zarf(g, t, a, sure, tepe) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(tepe, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  }

  function ton(frek, sure, tip = 'sine', ses = 0.3, bitisFrek = null, gecikme = 0) {
    if (!ctx || !acik) return;
    const t = ctx.currentTime + gecikme;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tip;
    o.frequency.setValueAtTime(frek, t);
    if (bitisFrek) o.frequency.exponentialRampToValueAtTime(bitisFrek, t + sure);
    zarf(g, t, 0.01, sure, ses);
    o.connect(g); g.connect(ana);
    o.start(t); o.stop(t + sure + 0.05);
  }

  function hisirti(sure, frek, q = 1, ses = 0.3, bitisFrek = null, gecikme = 0) {
    if (!ctx || !acik) return;
    const t = ctx.currentTime + gecikme;
    const s = gurultu(sure + 0.05), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(frek, t);
    if (bitisFrek) f.frequency.exponentialRampToValueAtTime(bitisFrek, t + sure);
    zarf(g, t, 0.005, sure, ses);
    s.connect(f); f.connect(g); g.connect(ana);
    s.start(t); s.stop(t + sure + 0.05);
  }

  let sonVurus = 0;
  return {
    baslat,
    get acik() { return acik; },
    degistir() { acik = !acik; try { localStorage.setItem('kaleFethi.ses', acik ? '1' : '0'); } catch (e) {} return acik; },
    ger() { ton(180, 0.12, 'sawtooth', 0.05, 260); },
    firlat() { hisirti(0.35, 600, 0.8, 0.35, 2400); ton(320, 0.2, 'triangle', 0.08, 140); },
    vurus(mat, guc) {
      if (!ctx) return;
      const now = ctx.currentTime;
      if (now - sonVurus < 0.04) return;
      sonVurus = now;
      const v = Math.min(0.35, 0.05 + guc * 0.004);
      if (mat === 'tas') { hisirti(0.12, 900, 2, v); ton(110, 0.1, 'sine', v * 0.8, 70); }
      else if (mat === 'kerpic') { hisirti(0.16, 500, 1, v); }
      else if (mat === 'cini') { ton(1900, 0.07, 'triangle', v * 0.6, 1500); hisirti(0.05, 4000, 4, v * 0.4); }
      else { ton(220, 0.09, 'triangle', v, 120); hisirti(0.06, 1500, 3, v * 0.5); }
    },
    kirildi(mat) {
      if (mat === 'tas') { hisirti(0.35, 700, 0.7, 0.32, 200); ton(90, 0.25, 'sine', 0.2, 50); }
      else if (mat === 'kerpic') { hisirti(0.4, 400, 0.6, 0.32, 150); }
      else if (mat === 'cini') { hisirti(0.3, 5000, 3, 0.22, 2500); ton(2300, 0.18, 'triangle', 0.1, 1700); ton(3100, 0.12, 'sine', 0.07, 2600, 0.04); }
      else if (mat === 'barut') { ton(200, 0.08, 'square', 0.05, 120); }
      else { hisirti(0.25, 1200, 1.5, 0.28, 400); ton(160, 0.15, 'square', 0.06, 80); }
    },
    dusmanOldu() { ton(520, 0.35, 'triangle', 0.22, 160); ton(380, 0.3, 'sine', 0.12, 120, 0.05); },
    patlama() { hisirti(0.9, 300, 0.5, 0.6, 60); ton(70, 0.6, 'sine', 0.5, 30); },
    guc() { ton(660, 0.08, 'square', 0.08); ton(990, 0.12, 'square', 0.08, null, 0.06); },
    gumbur(guc = 1) { hisirti(0.6 * guc + 0.2, 220, 0.5, 0.25 * guc + 0.1, 60); ton(55, 0.5, 'sine', 0.3 * guc, 35); },
    ovgu(i = 0) { [523, 659, 784, 1046].slice(0, 2 + i).forEach((n, k) => ton(n, 0.16, 'triangle', 0.14, null, k * 0.09)); },
    su() { hisirti(0.45, 1100, 0.7, 0.3, 250); ton(420, 0.18, 'sine', 0.12, 160); ton(700, 0.08, 'sine', 0.06, 900, 0.06); },
    tik() { ton(880, 0.05, 'triangle', 0.08); },
    yildiz(i) { ton(660 + i * 220, 0.25, 'triangle', 0.18, null, 0); },
    // Mehter havası tadında kısa zafer marşı
    zafer() {
      const notalar = [392, 392, 440, 466, 440, 392, 523];
      const sureler = [0.18, 0.18, 0.18, 0.36, 0.18, 0.18, 0.6];
      let t = 0;
      notalar.forEach((n, i) => { ton(n, sureler[i], 'square', 0.1, null, t); ton(n / 2, sureler[i], 'triangle', 0.12, null, t); t += sureler[i] * 0.9; });
      for (let i = 0; i < 6; i++) { hisirti(0.12, 120, 1, 0.35, null, i * 0.36); ton(60, 0.15, 'sine', 0.4, 40, i * 0.36); }
    },
    yenilgi() { ton(330, 0.4, 'triangle', 0.18, 300); ton(262, 0.6, 'triangle', 0.18, 200, 0.35); },
  };
})();
