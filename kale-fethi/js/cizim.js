/* cizim.js — "Canlı çizgi film" tarzı: kalın kontur, doygun renk, boyanmış gölge.
 * Tamamı kodla çizilir; görsel dosya yok. Dışa açık API oyun.js tarafından kullanılır.
 */
'use strict';

const Cizim = (() => {
  const MUREKKEP = '#1b1310';
  let g = null; // aktif çizim bağlamı (her API çağrısında atanır)
  let KOSTUM = {}; // asker tipi -> gövde rengi (kostüm)
  let SAPAN_STIL = 'ahsap';
  const KR = (tip, def) => KOSTUM[tip] || def;

  function rnd(seed) { let s = Math.abs(Math.floor(seed)) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function daire(cx, x, y, r) { cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); }
  const D = (x, y, r) => daire(g, x, y, r);
  const lin = (x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const rad = (x0, y0, r0, x1, y1, r1, st) => { const q = g.createRadialGradient(x0, y0, r0, x1, y1, r1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  function cizgi(w) { g.lineWidth = w; g.strokeStyle = MUREKKEP; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
  function koyu(hex, k = 0.6) {
    const n = parseInt(hex.slice(1), 16);
    return `rgb(${Math.floor(((n >> 16) & 255) * k)},${Math.floor(((n >> 8) & 255) * k)},${Math.floor((n & 255) * k)})`;
  }

  /* ================= KARAKTER PARÇALARI ================= */
  function govde(x, y, r, renk, golgeRenk) {
    g.save(); D(x, y, r); g.fillStyle = renk; g.fill(); g.clip();
    g.beginPath(); g.rect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4); g.arc(x - r * 0.18, y - r * 0.22, r * 0.98, 0, Math.PI * 2, true);
    g.fillStyle = golgeRenk; g.fill();
    g.fillStyle = rad(x - r * 0.45, y - r * 0.5, 0, x - r * 0.45, y - r * 0.5, r * 0.55, [[0, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]);
    g.fillRect(x - r, y - r, r * 2, r * 2);
    const q = rnd(r * 13 + 7);
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(0,0,0,${0.04 + q() * 0.04})`; D(x + (q() - 0.5) * r * 1.4, y + (q() - 0.3) * r * 1.2, r * (0.12 + q() * 0.15)); g.fill(); }
    g.restore();
    D(x, y, r); cizgi(r * 0.075);
  }

  function yuz(x, y, r, { yon = 1, kas = 0.35, agiz = 'dis', biyik = 'gur', sakal = null, goz = 'acik', ten = '#f6c08e', tenG = '#d9925c', yarali = false } = {}) {
    const fx = x + yon * r * 0.1, fy = y + r * 0.08;
    g.beginPath(); g.ellipse(fx, fy, r * 0.58, r * 0.56, 0, 0, Math.PI * 2); g.fillStyle = ten; g.fill();
    g.save(); g.clip(); g.fillStyle = tenG; g.beginPath(); g.ellipse(fx + r * 0.25, fy + r * 0.35, r * 0.6, r * 0.4, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.beginPath(); g.ellipse(fx, fy, r * 0.58, r * 0.56, 0, 0, Math.PI * 2); cizgi(r * 0.05);
    if (sakal) {
      g.beginPath(); g.moveTo(fx - r * 0.5, fy + r * 0.12); g.quadraticCurveTo(fx - r * 0.45, fy + r * 0.85, fx, fy + r * 0.88); g.quadraticCurveTo(fx + r * 0.45, fy + r * 0.85, fx + r * 0.5, fy + r * 0.12);
      g.quadraticCurveTo(fx, fy + r * 0.45, fx - r * 0.5, fy + r * 0.12); g.fillStyle = sakal; g.fill(); cizgi(r * 0.04);
    }
    g.fillStyle = 'rgba(230,90,70,.35)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(fx + s * r * 0.36, fy + r * 0.16, r * 0.1, r * 0.06, 0, 0, Math.PI * 2); g.fill(); }
    for (const s of [-1, 1]) {
      const ex = fx + s * r * 0.19, ey = fy - r * 0.12;
      g.beginPath(); g.ellipse(ex, ey, r * 0.17, r * 0.2, 0, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); cizgi(r * 0.04);
      D(ex + yon * r * 0.06, ey + r * 0.02, r * 0.085); g.fillStyle = '#120c08'; g.fill();
      D(ex + yon * r * 0.08, ey - r * 0.01, r * 0.03); g.fillStyle = '#fff'; g.fill();
      if (goz === 'kisik') {
        g.save(); g.beginPath(); g.ellipse(ex, ey, r * 0.17, r * 0.2, 0, 0, Math.PI * 2); g.clip();
        g.fillStyle = ten; g.fillRect(ex - r * 0.2, ey - r * 0.25, r * 0.4, r * 0.2); g.beginPath(); g.moveTo(ex - r * 0.2, ey - r * 0.05); g.lineTo(ex + r * 0.2, ey - r * 0.05); cizgi(r * 0.04); g.restore();
      }
    }
    g.fillStyle = MUREKKEP;
    for (const s of [-1, 1]) {
      g.save(); g.translate(fx + s * r * 0.19, fy - r * 0.35); g.rotate(-s * kas);
      g.beginPath(); g.roundRect(-r * 0.22, -r * 0.065, r * 0.44, r * 0.13, r * 0.06); g.fill(); g.restore();
    }
    const my = fy + r * 0.36;
    if (agiz === 'dis') {
      g.beginPath(); g.roundRect(fx - r * 0.2, my - r * 0.06, r * 0.4, r * 0.15, r * 0.05); g.fillStyle = '#fff'; g.fill(); cizgi(r * 0.035);
      g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(fx - r * 0.2 + i * r * 0.1, my - r * 0.06); g.lineTo(fx - r * 0.2 + i * r * 0.1, my + r * 0.09); } g.moveTo(fx - r * 0.2, my + r * 0.015); g.lineTo(fx + r * 0.2, my + r * 0.015); cizgi(r * 0.02);
    } else if (agiz === 'bagir') {
      g.beginPath(); g.ellipse(fx, my + r * 0.04, r * 0.16, r * 0.14, 0, 0, Math.PI * 2); g.fillStyle = '#7a1a14'; g.fill(); cizgi(r * 0.035);
      g.save(); g.clip(); g.fillStyle = '#e8706a'; g.beginPath(); g.ellipse(fx, my + r * 0.16, r * 0.1, r * 0.07, 0, 0, Math.PI * 2); g.fill(); g.restore();
    } else if (agiz === 'sirit') {
      g.beginPath(); g.moveTo(fx - r * 0.18, my); g.quadraticCurveTo(fx + r * 0.02, my + r * 0.14, fx + r * 0.22, my - r * 0.05); g.quadraticCurveTo(fx + r * 0.02, my + r * 0.06, fx - r * 0.18, my); g.fillStyle = '#fff'; g.fill(); cizgi(r * 0.035);
    } else if (agiz === 'cirpik') {
      g.beginPath(); g.moveTo(fx - r * 0.2, my); g.quadraticCurveTo(fx, my - r * 0.06, fx + r * 0.2, my + r * 0.02); cizgi(r * 0.04);
      g.fillStyle = '#fff'; g.beginPath(); g.rect(fx - r * 0.08, my - r * 0.03, r * 0.07, r * 0.08); g.fill(); cizgi(r * 0.025);
    }
    g.beginPath(); g.ellipse(fx + yon * r * 0.03, fy + r * 0.08, r * 0.13, r * 0.11, 0, 0, Math.PI * 2); g.fillStyle = tenG; g.fill(); cizgi(r * 0.04);
    D(fx, fy + r * 0.04, r * 0.035); g.fillStyle = 'rgba(255,255,255,.6)'; g.fill();
    if (biyik) {
      const by = fy + r * 0.2, k = biyik === 'dev' ? 1.35 : 1;
      g.beginPath();
      for (const s of [-1, 1]) {
        g.moveTo(fx, by);
        g.bezierCurveTo(fx + s * r * 0.15, by - r * 0.1, fx + s * r * 0.38 * k, by - r * 0.06, fx + s * r * 0.52 * k, by - r * 0.2);
        g.bezierCurveTo(fx + s * r * 0.5 * k, by + r * 0.08, fx + s * r * 0.3, by + r * 0.14, fx, by + r * 0.08);
      }
      g.fillStyle = '#24160e'; g.fill(); cizgi(r * 0.04);
    }
    if (yarali) { // alında yara bandı
      g.save(); g.translate(fx - yon * r * 0.25, fy - r * 0.42); g.rotate(-0.5 * yon);
      g.beginPath(); g.roundRect(-r * 0.2, -r * 0.06, r * 0.4, r * 0.12, r * 0.04); g.fillStyle = '#f3dcc0'; g.fill(); cizgi(r * 0.03);
      g.restore();
    }
  }

  /* ================= OSMANLI ASKERLERİ ================= */
  function yeniceri(x, y, r, agiz) {
    g.beginPath(); g.moveTo(x - r * 0.5, y - r * 0.55); g.bezierCurveTo(x - r * 1.0, y - r * 1.3, x - r * 1.45, y - r * 1.0, x - r * 1.35, y - r * 0.15);
    g.lineTo(x - r * 1.0, y - r * 0.2); g.bezierCurveTo(x - r * 1.05, y - r * 0.7, x - r * 0.8, y - r * 0.8, x - r * 0.5, y - r * 0.55);
    g.fillStyle = '#ece4d2'; g.fill(); cizgi(r * 0.065);
    govde(x, y, r, KR('yeniceri', '#e0342a'), 'rgba(110,10,10,.35)');
    g.save(); D(x, y, r); g.clip(); g.fillStyle = '#f5b830'; g.fillRect(x - r, y + r * 0.62, r * 2, r * 0.2); g.beginPath(); g.moveTo(x - r, y + r * 0.62); g.lineTo(x + r, y + r * 0.62); g.moveTo(x - r, y + r * 0.82); g.lineTo(x + r, y + r * 0.82); cizgi(r * 0.04); g.restore();
    yuz(x, y, r, { kas: 0.38, agiz: agiz || 'dis' });
    const bork = () => { g.beginPath(); g.moveTo(x - r * 0.55, y - r * 0.5); g.bezierCurveTo(x - r * 0.6, y - r * 1.4, x - r * 0.2, y - r * 1.95, x + r * 0.18, y - r * 1.95); g.bezierCurveTo(x + r * 0.5, y - r * 1.9, x + r * 0.6, y - r * 1.2, x + r * 0.58, y - r * 0.5); g.closePath(); };
    bork(); g.fillStyle = '#fbf7ee'; g.fill();
    g.save(); g.clip(); g.fillStyle = 'rgba(150,130,110,.35)'; g.beginPath(); g.ellipse(x - r * 0.45, y - r * 1.2, r * 0.3, r * 0.9, 0.2, 0, Math.PI * 2); g.fill(); g.restore();
    bork(); cizgi(r * 0.065);
    g.beginPath(); g.roundRect(x - r * 0.64, y - r * 0.72, r * 1.3, r * 0.24, r * 0.08); g.fillStyle = '#f5b830'; g.fill(); cizgi(r * 0.05);
    g.beginPath(); g.ellipse(x + r * 0.02, y - r * 0.95, r * 0.13, r * 0.24, 0, 0, Math.PI * 2); g.fillStyle = '#f5b830'; g.fill(); cizgi(r * 0.045);
    D(x + r * 0.02, y - r * 0.6, r * 0.07); g.fillStyle = '#2ec26a'; g.fill(); cizgi(r * 0.03);
  }
  function akinci(x, y, r, agiz) {
    govde(x, y, r, KR('akinci', '#1f9bb8'), 'rgba(10,50,80,.35)');
    yuz(x, y, r, { kas: 0.45, agiz: agiz || 'bagir' });
    g.beginPath(); g.moveTo(x + r * 0.15, y - r * 1.25); g.quadraticCurveTo(x - r * 0.3, y - r * 2.1, x - r * 0.95, y - r * 1.95); g.quadraticCurveTo(x - r * 0.4, y - r * 1.75, x - r * 0.05, y - r * 1.2);
    g.fillStyle = '#fff'; g.fill(); cizgi(r * 0.05);
    g.beginPath(); g.roundRect(x - r * 0.62, y - r * 1.3, r * 1.26, r * 0.8, [r * 0.35, r * 0.35, r * 0.1, r * 0.1]); g.fillStyle = '#7a4a26'; g.fill(); cizgi(r * 0.065);
    g.save(); g.clip(); g.strokeStyle = '#4e2c14'; g.lineWidth = r * 0.04; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(x + i * r * 0.18, y - r * 0.5); g.quadraticCurveTo(x + i * r * 0.18 + r * 0.06, y - r * 0.85, x + i * r * 0.18, y - r * 1.1); g.stroke(); } g.restore();
    g.beginPath(); g.ellipse(x, y - r * 1.28, r * 0.42, r * 0.15, 0, 0, Math.PI * 2); g.fillStyle = '#d62a22'; g.fill(); cizgi(r * 0.05);
  }
  function azap(x, y, r, agiz) {
    govde(x, y, r, KR('azap', '#f6b51e'), 'rgba(140,70,0,.3)');
    yuz(x, y, r, { kas: 0.3, agiz: agiz || 'sirit' });
    g.beginPath(); g.ellipse(x, y - r * 0.78, r * 0.75, r * 0.4, 0, 0, Math.PI * 2); g.fillStyle = '#fbf7ee'; g.fill(); cizgi(r * 0.065);
    g.beginPath(); g.moveTo(x - r * 0.68, y - r * 0.68); g.quadraticCurveTo(x, y - r * 1.02, x + r * 0.7, y - r * 0.75); g.moveTo(x - r * 0.55, y - r * 0.95); g.quadraticCurveTo(x, y - r * 0.7, x + r * 0.6, y - r * 0.98); cizgi(r * 0.035);
    D(x, y - r * 1.12, r * 0.18); g.fillStyle = '#d62a22'; g.fill(); cizgi(r * 0.045);
  }
  function humbaraci(x, y, r, agiz, kivilcim) {
    D(x - r * 0.78, y + r * 0.35, r * 0.42); g.fillStyle = '#2a2a30'; g.fill(); cizgi(r * 0.06);
    D(x - r * 0.9, y + r * 0.22, r * 0.1); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill();
    g.beginPath(); g.moveTo(x - r * 0.78, y - r * 0.05); g.quadraticCurveTo(x - r * 0.95, y - r * 0.35, x - r * 1.15, y - r * 0.3); cizgi(r * 0.05);
    const k = kivilcim ? 1.2 + Math.random() * 0.6 : 1;
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + (kivilcim ? Math.random() : 0); g.beginPath(); g.moveTo(x - r * 1.15, y - r * 0.3); g.lineTo(x - r * 1.15 + Math.cos(a) * r * 0.15 * k, y - r * 0.3 + Math.sin(a) * r * 0.15 * k); g.lineWidth = r * 0.04; g.strokeStyle = i % 2 ? '#ffd23a' : '#ff7a1a'; g.stroke(); }
    govde(x, y, r, KR('humbaraci', '#3b3f48'), 'rgba(0,0,0,.35)');
    yuz(x, y, r, { kas: 0.5, agiz: agiz || 'sirit', goz: agiz ? 'acik' : 'kisik' });
    const fes = () => { g.beginPath(); g.moveTo(x - r * 0.48, y - r * 0.5); g.lineTo(x - r * 0.38, y - r * 1.3); g.lineTo(x + r * 0.42, y - r * 1.3); g.lineTo(x + r * 0.54, y - r * 0.5); g.closePath(); };
    fes(); g.fillStyle = '#d8262a'; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(90,0,0,.35)'; g.fillRect(x - r * 0.6, y - r * 1.3, r * 0.35, r); g.restore();
    fes(); cizgi(r * 0.065);
    g.beginPath(); g.moveTo(x + r * 0.02, y - r * 1.3); g.quadraticCurveTo(x - r * 0.45, y - r * 1.4, x - r * 0.62, y - r * 0.85); cizgi(r * 0.08);
    D(x - r * 0.62, y - r * 0.82, r * 0.08); g.fillStyle = MUREKKEP; g.fill();
  }
  function topcu(x, y, r, agiz) {
    govde(x, y, r, KR('topcu', '#8a5232'), 'rgba(50,20,5,.4)');
    g.save(); D(x, y, r); g.clip(); g.fillStyle = '#5a3420'; g.fillRect(x - r * 0.35, y + r * 0.45, r * 0.7, r); g.beginPath(); g.rect(x - r * 0.35, y + r * 0.45, r * 0.7, r); cizgi(r * 0.04); g.restore();
    yuz(x, y, r, { kas: 0.3, agiz: agiz || 'dis', biyik: 'dev' });
    const migfer = () => { g.beginPath(); g.arc(x, y - r * 0.48, r * 0.66, Math.PI, 0); g.closePath(); };
    migfer(); g.fillStyle = '#a9b3bd'; g.fill();
    g.save(); g.clip(); g.fillStyle = 'rgba(40,50,60,.35)'; g.beginPath(); g.ellipse(x - r * 0.4, y - r * 0.7, r * 0.3, r * 0.4, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(x + r * 0.25, y - r * 0.85, r * 0.12, r * 0.06, -0.5, 0, Math.PI * 2); g.fill(); g.restore();
    migfer(); cizgi(r * 0.06);
    g.beginPath(); g.moveTo(x - r * 0.1, y - r * 1.1); g.lineTo(x, y - r * 1.5); g.lineTo(x + r * 0.1, y - r * 1.1); g.closePath(); g.fillStyle = '#f5b830'; g.fill(); cizgi(r * 0.045);
    g.beginPath(); g.roundRect(x - r * 0.72, y - r * 0.6, r * 1.44, r * 0.16, r * 0.05); g.fillStyle = '#f5b830'; g.fill(); cizgi(r * 0.045);
  }
  function deli(x, y, r, agiz) {
    // kanatlı serpuşun tüyleri (arkada)
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(x + s * r * 0.35, y - r * 1.0); g.quadraticCurveTo(x + s * r * 1.35, y - r * 1.55, x + s * r * 1.15, y - r * 2.1);
      g.quadraticCurveTo(x + s * r * 0.85, y - r * 1.55, x + s * r * 0.15, y - r * 1.15); g.closePath(); g.fillStyle = '#fbf7ee'; g.fill(); cizgi(r * 0.05);
      g.beginPath(); g.moveTo(x + s * r * 0.5, y - r * 1.15); g.quadraticCurveTo(x + s * r * 0.95, y - r * 1.5, x + s * r * 1.05, y - r * 1.9); cizgi(r * 0.03);
    }
    // leopar postu
    govde(x, y, r, KR('deli', '#e0a43a'), 'rgba(120,60,0,.35)');
    g.save(); D(x, y, r); g.clip(); const q = rnd(77);
    for (let i = 0; i < 10; i++) { const px = x + (q() - 0.5) * r * 1.8, py = y + (q() - 0.15) * r * 1.3, pr = r * (0.07 + q() * 0.06); D(px, py, pr); g.fillStyle = 'rgba(60,30,10,.6)'; g.fill(); }
    g.restore(); D(x, y, r); cizgi(r * 0.075);
    yuz(x, y, r, { kas: 0.6, agiz: agiz || 'bagir', biyik: 'dev', goz: 'acik' });
    g.beginPath(); g.roundRect(x - r * 0.55, y - r * 1.25, r * 1.1, r * 0.72, r * 0.22); g.fillStyle = '#5a3a22'; g.fill(); cizgi(r * 0.065);
    g.beginPath(); g.roundRect(x - r * 0.62, y - r * 0.66, r * 1.24, r * 0.17, r * 0.05); g.fillStyle = '#f5b830'; g.fill(); cizgi(r * 0.045);
  }
  function lagimci(x, y, r, agiz) {
    // omuzdaki kazma (arkada)
    g.beginPath(); g.moveTo(x + r * 0.2, y + r * 0.2); g.lineTo(x + r * 1.1, y - r * 1.15); g.lineCap = 'round'; g.lineWidth = r * 0.17; g.strokeStyle = MUREKKEP; g.stroke(); g.lineWidth = r * 0.09; g.strokeStyle = '#a8743c'; g.stroke();
    g.beginPath(); g.moveTo(x + r * 0.6, y - r * 1.5); g.quadraticCurveTo(x + r * 1.25, y - r * 1.35, x + r * 1.6, y - r * 0.75); g.quadraticCurveTo(x + r * 1.15, y - r * 1.05, x + r * 0.75, y - r * 1.15); g.closePath(); g.fillStyle = '#9aa4ae'; g.fill(); cizgi(r * 0.05);
    govde(x, y, r, KR('lagimci', '#7a8a40'), 'rgba(30,40,0,.35)');
    yuz(x, y, r, { kas: 0.25, agiz: agiz || 'sirit', biyik: 'gur', sakal: '#3a2a1a' });
    g.beginPath(); g.arc(x, y - r * 0.5, r * 0.64, Math.PI, 0); g.closePath(); g.fillStyle = '#6a4426'; g.fill(); cizgi(r * 0.06);
    g.beginPath(); g.roundRect(x - r * 0.7, y - r * 0.6, r * 1.4, r * 0.16, r * 0.05); g.fillStyle = '#3a2414'; g.fill(); cizgi(r * 0.045);
    g.beginPath(); g.roundRect(x - r * 0.17, y - r * 1.14, r * 0.34, r * 0.32, r * 0.07); g.fillStyle = '#ffd23a'; g.fill(); cizgi(r * 0.045);
    D(x, y - r * 0.98, r * 0.08); g.fillStyle = '#fff8c0'; g.fill();
  }
  const ASKER_CIZ = { yeniceri, akinci, azap, humbaraci, topcu, deli, lagimci };

  /* Bonus komutanları: Sultan (top ateşi) ve Paşa (ok yağmuru) */
  function komutanCiz(x, y, r, tur) {
    if (tur === 'sultan') {
      govde(x, y, r, '#6a2a8a', 'rgba(30,0,40,.35)');
      g.save(); D(x, y, r); g.clip(); g.fillStyle = '#f5b830'; g.fillRect(x - r * 0.12, y + r * 0.35, r * 0.24, r); g.restore(); D(x, y, r); cizgi(r * 0.075);
      yuz(x, y, r, { kas: 0.2, agiz: 'bagir', biyik: 'gur', sakal: '#3a2414', goz: 'acik' });
      g.beginPath(); g.ellipse(x, y - r * 1.05, r * 0.78, r * 0.72, 0, 0, Math.PI * 2); g.fillStyle = '#fbf7ee'; g.fill(); cizgi(r * 0.065);
      g.beginPath(); g.moveTo(x - r * 0.7, y - r * 0.85); g.quadraticCurveTo(x, y - r * 1.25, x + r * 0.7, y - r * 0.85); cizgi(r * 0.035);
      g.beginPath(); g.roundRect(x - r * 0.75, y - r * 0.62, r * 1.5, r * 0.18, r * 0.06); g.fillStyle = '#d8262a'; g.fill(); cizgi(r * 0.045);
      g.beginPath(); g.moveTo(x + r * 0.1, y - r * 1.45); g.quadraticCurveTo(x + r * 0.05, y - r * 2.15, x + r * 0.5, y - r * 2.25); g.quadraticCurveTo(x + r * 0.3, y - r * 1.85, x + r * 0.28, y - r * 1.45); g.fillStyle = '#fff'; g.fill(); cizgi(r * 0.04);
      g.beginPath(); g.ellipse(x + r * 0.18, y - r * 1.42, r * 0.14, r * 0.17, 0, 0, Math.PI * 2); g.fillStyle = '#2ec26a'; g.fill(); cizgi(r * 0.04);
    } else {
      govde(x, y, r, '#1f7a4a', 'rgba(0,40,10,.35)');
      yuz(x, y, r, { kas: 0.45, agiz: 'bagir', biyik: 'dev', goz: 'acik' });
      g.beginPath(); g.ellipse(x, y - r * 0.8, r * 0.8, r * 0.42, 0, 0, Math.PI * 2); g.fillStyle = '#fbf7ee'; g.fill(); cizgi(r * 0.065);
      g.beginPath(); g.moveTo(x - r * 0.3, y - r * 1.15); g.lineTo(x - r * 0.2, y - r * 1.7); g.lineTo(x + r * 0.2, y - r * 1.7); g.lineTo(x + r * 0.3, y - r * 1.15); g.closePath(); g.fillStyle = '#d8262a'; g.fill(); cizgi(r * 0.05);
      // yay
      g.beginPath(); g.arc(x + r * 0.95, y, r * 0.8, -1.2, 1.2); cizgi(r * 0.12); g.beginPath(); g.arc(x + r * 0.95, y, r * 0.8, -1.2, 1.2); g.strokeStyle = '#a8743c'; g.lineWidth = r * 0.06; g.stroke();
      g.beginPath(); g.moveTo(x + r * 0.95 + Math.cos(-1.2) * r * 0.8, y + Math.sin(-1.2) * r * 0.8); g.lineTo(x + r * 0.95 + Math.cos(1.2) * r * 0.8, y + Math.sin(1.2) * r * 0.8); g.strokeStyle = '#fff'; g.lineWidth = r * 0.03; g.stroke();
    }
  }

  /* Sapan kostümleri */
  const SAPANLAR = {
    ahsap: { a: '#9a5a26', b: '#c47a3a', bant: '#f5b830', l1: '#5a2e14', l2: '#7a3e1a' },
    cini: { a: '#1f6fb0', b: '#5ab0e8', bant: '#ffffff', l1: '#123a60', l2: '#1f4f80', nokta: true },
    altin: { a: '#d29a18', b: '#ffd65a', bant: '#b3261e', l1: '#6a1410', l2: '#8a1a14', parilti: true },
    lale: { a: '#2f8a4a', b: '#62c272', bant: '#e0342a', l1: '#8a1a2a', l2: '#c02a3a', lale: true },
    gece: { a: '#28305e', b: '#4c5ca0', bant: '#c9d3e0', l1: '#14142a', l2: '#2a2a4a', yildiz: true },
  };
  const SS = () => SAPANLAR[SAPAN_STIL] || SAPANLAR.ahsap;
  function laleCiz(x, y, s, renk) {
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 2 * s, y + 14 * s, x, y + 26 * s); cizgi(3 * s); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 2 * s, y + 14 * s, x, y + 26 * s); g.strokeStyle = '#3f9a3a'; g.lineWidth = 1.8 * s; g.stroke();
    g.beginPath(); g.moveTo(x - 9 * s, y - 14 * s); g.lineTo(x - 4 * s, y - 6 * s); g.lineTo(x, y - 16 * s); g.lineTo(x + 4 * s, y - 6 * s); g.lineTo(x + 9 * s, y - 14 * s); g.quadraticCurveTo(x + 10 * s, y + 2 * s, x, y + 2 * s); g.quadraticCurveTo(x - 10 * s, y + 2 * s, x - 9 * s, y - 14 * s); g.closePath();
    g.fillStyle = renk; g.fill(); cizgi(2.5 * s);
  }
  function sapanSus(x, zy, sol) {
    const S = SS();
    g.save(); g.fillStyle = 'rgba(255,255,255,.85)';
    if (S.nokta) for (const [dx, dy] of sol ? [[-30, 190], [-20, 160]] : [[0, 40], [0, 80], [0, 110], [20, 170], [32, 200]]) { D(x + dx, zy - dy, 3.5); g.fill(); }
    if (S.yildiz) for (const [dx, dy] of sol ? [[-28, 185]] : [[0, 60], [2, 100], [26, 180]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? 2 : 6; g.lineTo(x + dx + Math.cos(a) * rr, zy - dy + Math.sin(a) * rr); } g.fill(); }
    if (S.parilti) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x - 6, zy - 120, 4, 110); }
    g.restore();
    if (S.lale) { if (sol) laleCiz(x - 34, zy - 228, 1, '#e0342a'); else laleCiz(x + 34, zy - 228, 1, '#f5b830'); }
  }

  /* ================= DÜŞMANLAR ================= */
  function sovalye(x, y, r, c1, acik) {
    govde(x, y, r, '#f2f0ea', 'rgba(60,60,80,.25)');
    g.save(); D(x, y, r); g.clip(); g.fillStyle = c1; g.fillRect(x - r * 0.13, y + r * 0.2, r * 0.26, r); g.fillRect(x - r * 0.55, y + r * 0.45, r * 1.1, r * 0.22); g.restore();
    D(x, y, r); cizgi(r * 0.075);
    const kask = () => { g.beginPath(); g.moveTo(x - r * 0.64, y + r * 0.3); g.lineTo(x - r * 0.64, y - r * 0.45); g.quadraticCurveTo(x, y - r * 1.2, x + r * 0.64, y - r * 0.45); g.lineTo(x + r * 0.64, y + r * 0.3); g.quadraticCurveTo(x, y + r * 0.5, x - r * 0.64, y + r * 0.3); g.closePath(); };
    kask(); g.fillStyle = '#aab4c0'; g.fill();
    g.save(); g.clip(); g.fillStyle = 'rgba(30,40,60,.3)'; g.fillRect(x - r * 0.7, y - r * 1.2, r * 0.45, r * 2); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(x + r * 0.25, y - r * 0.6, r * 0.1, r * 0.2, 0.3, 0, Math.PI * 2); g.fill(); g.restore();
    kask(); cizgi(r * 0.065);
    g.beginPath(); g.roundRect(x - r * 0.5, y - r * 0.2, r * 0.95, r * 0.13, r * 0.05); g.fillStyle = MUREKKEP; g.fill();
    for (const s of [-1, 1]) { D(x - r * 0.05 + s * r * 0.22, y - r * 0.14, r * (acik ? 0.06 : 0.04)); g.fillStyle = '#fff'; g.fill(); }
    for (let i = 0; i < 3; i++) { D(x - r * 0.2 + i * r * 0.2, y + r * 0.1, r * 0.035); g.fillStyle = MUREKKEP; g.fill(); }
    g.beginPath(); g.moveTo(x, y - r * 0.85); g.bezierCurveTo(x - r * 0.4, y - r * 1.5, x - r * 0.9, y - r * 1.35, x - r * 1.0, y - r * 0.95); g.bezierCurveTo(x - r * 0.6, y - r * 1.1, x - r * 0.3, y - r * 1.05, x, y - r * 0.85); g.fillStyle = c1; g.fill(); cizgi(r * 0.05);
  }
  function dusmanCiz(x, y, r, tema, { acik = false, yarali = false, zirhli = false }) {
    const Dm = tema.dusman, kask = zirhli ? 'miğfer' : Dm.kask;
    if (kask === 'miğfer') { sovalye(x, y, r, Dm.c1, acik); return; }
    govde(x, y, r, Dm.c1, 'rgba(20,0,30,.35)');
    const ag = acik ? 'bagir' : 'cirpik';
    if (kask === 'kubbe') {
      yuz(x, y, r, { yon: -1, kas: 0.25, agiz: ag, biyik: null, sakal: '#5a3418', goz: acik ? 'acik' : 'kisik', yarali });
      g.beginPath(); g.arc(x, y - r * 0.45, r * 0.66, Math.PI, 0); g.closePath(); g.fillStyle = Dm.c2; g.fill(); cizgi(r * 0.06);
      g.beginPath(); g.moveTo(x - r * 0.05, y - r * 1.08); g.quadraticCurveTo(x + r * 0.5, y - r * 1.7, x + r * 0.95, y - r * 1.2); g.quadraticCurveTo(x + r * 0.5, y - r * 1.3, x + r * 0.1, y - r * 1.05); g.fillStyle = '#d6262a'; g.fill(); cizgi(r * 0.05);
    } else if (kask === 'kulah') {
      yuz(x, y, r, { yon: -1, kas: 0.35, agiz: ag, biyik: 'gur', goz: acik ? 'acik' : 'kisik', yarali });
      g.beginPath(); g.moveTo(x - r * 0.66, y - r * 0.42); g.lineTo(x, y - r * 1.45); g.lineTo(x + r * 0.66, y - r * 0.42); g.closePath(); g.fillStyle = '#aab4c0'; g.fill();
      g.save(); g.clip(); g.fillStyle = 'rgba(30,40,60,.3)'; g.fillRect(x - r * 0.7, y - r * 1.5, r * 0.5, r * 1.2); g.restore();
      g.beginPath(); g.moveTo(x - r * 0.66, y - r * 0.42); g.lineTo(x, y - r * 1.45); g.lineTo(x + r * 0.66, y - r * 0.42); g.closePath(); cizgi(r * 0.06);
      g.beginPath(); g.roundRect(x - r * 0.7, y - r * 0.58, r * 1.4, r * 0.18, r * 0.05); g.fillStyle = Dm.c1; g.fill(); cizgi(r * 0.045);
      g.beginPath(); g.roundRect(x - r * 0.1, y - r * 0.45, r * 0.1, r * 0.5, r * 0.04); g.fillStyle = '#8a949e'; g.fill(); cizgi(r * 0.03);
    } else if (kask === 'sarik') {
      yuz(x, y, r, { yon: -1, kas: 0.3, agiz: ag, biyik: null, sakal: '#2a1a10', goz: acik ? 'acik' : 'kisik', yarali });
      g.beginPath(); g.ellipse(x, y - r * 0.78, r * 0.82, r * 0.45, 0, 0, Math.PI * 2); g.fillStyle = Dm.c2; g.fill(); cizgi(r * 0.065);
      g.beginPath(); g.moveTo(x - r * 0.75, y - r * 0.7); g.quadraticCurveTo(x, y - r * 1.08, x + r * 0.75, y - r * 0.72); cizgi(r * 0.035);
      g.beginPath(); g.moveTo(x - r * 0.25, y - r * 1.15); g.lineTo(x - r * 0.15, y - r * 1.55); g.lineTo(x + r * 0.15, y - r * 1.55); g.lineTo(x + r * 0.25, y - r * 1.15); g.closePath(); g.fillStyle = Dm.c1; g.fill(); cizgi(r * 0.05);
    } else if (kask === 'kalpak') {
      yuz(x, y, r, { yon: -1, kas: 0.4, agiz: acik ? 'bagir' : 'dis', biyik: 'gur', yarali });
      g.beginPath(); g.roundRect(x - r * 0.6, y - r * 1.45, r * 1.2, r * 0.95, r * 0.2); g.fillStyle = '#4a2e1c'; g.fill(); cizgi(r * 0.065);
      g.beginPath(); g.moveTo(x + r * 0.35, y - r * 1.4); g.quadraticCurveTo(x + r * 1.05, y - r * 1.25, x + r * 0.9, y - r * 0.55); g.lineTo(x + r * 0.58, y - r * 0.7); g.closePath(); g.fillStyle = Dm.c2; g.fill(); cizgi(r * 0.05);
      g.beginPath(); g.moveTo(x - r * 0.3, y - r * 1.4); g.quadraticCurveTo(x - r * 0.25, y - r * 2.15, x + r * 0.35, y - r * 2.2); g.quadraticCurveTo(x - r * 0.05, y - r * 1.9, x - r * 0.1, y - r * 1.4); g.fillStyle = '#fff'; g.fill(); cizgi(r * 0.045);
    } else { // morion
      yuz(x, y, r, { yon: -1, kas: 0.3, agiz: ag, biyik: 'gur', goz: acik ? 'acik' : 'kisik', yarali });
      const m = () => { g.beginPath(); g.moveTo(x - r * 0.95, y - r * 0.42); g.quadraticCurveTo(x - r * 0.6, y - r * 0.55, x - r * 0.55, y - r * 0.65); g.quadraticCurveTo(x - r * 0.5, y - r * 1.25, x, y - r * 1.2); g.quadraticCurveTo(x + r * 0.5, y - r * 1.25, x + r * 0.55, y - r * 0.65); g.quadraticCurveTo(x + r * 0.6, y - r * 0.55, x + r * 0.95, y - r * 0.42); g.quadraticCurveTo(x, y - r * 0.68, x - r * 0.95, y - r * 0.42); g.closePath(); };
      m(); g.fillStyle = '#b8c2cc'; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x + r * 0.2, y - r * 1.0, r * 0.15, r * 0.08, -0.4, 0, Math.PI * 2); g.fill(); g.restore(); m(); cizgi(r * 0.06);
      g.beginPath(); g.moveTo(x - r * 0.35, y - r * 1.12); g.quadraticCurveTo(x, y - r * 1.65, x + r * 0.35, y - r * 1.12); g.closePath(); g.fillStyle = '#b8c2cc'; g.fill(); cizgi(r * 0.05);
      g.beginPath(); g.moveTo(x, y - r * 1.4); g.quadraticCurveTo(x - r * 0.4, y - r * 1.95, x - r * 0.85, y - r * 1.6); g.quadraticCurveTo(x - r * 0.4, y - r * 1.6, x, y - r * 1.3); g.fillStyle = Dm.c1; g.fill(); cizgi(r * 0.045);
    }
  }

  /* ================= BLOKLAR ================= */
  const MAT_RENK = {
    tahta: { dolgu: '#d98a3c', kenar: '#8a4a14' },
    tas: { dolgu: '#9fb3c4', kenar: '#5a6e82' },
    kerpic: { dolgu: '#e8c27e', kenar: '#a87c3a' },
    cini: { dolgu: '#f4f1ea', kenar: '#1f5fa8' },
    barut: { dolgu: '#8a5a2c', kenar: '#3a2a1a' },
  };
  function catlak(x, y, w, h, adet, q) {
    for (let i = 0; i < adet; i++) {
      let px = x + w * (0.25 + q() * 0.5), py = y;
      const dikey = h >= w;
      if (!dikey) { px = x; py = y + h * (0.25 + q() * 0.5); }
      g.beginPath(); g.moveTo(px, py);
      for (let k = 1; k <= 4; k++) {
        if (dikey) g.lineTo(x + w * (0.2 + q() * 0.6), y + (h * k) / 4);
        else g.lineTo(x + (w * k) / 4, y + h * (0.2 + q() * 0.6));
      }
      cizgi(2.6);
    }
  }
  function tahta(x, y, w, h, hasar, seed) {
    const q = rnd(seed);
    g.beginPath(); g.roundRect(x, y, w, h, 4); g.fillStyle = '#d98a3c'; g.fill();
    g.save(); g.clip();
    g.fillStyle = '#b86a24'; if (w > h) g.fillRect(x, y + h * 0.62, w, h); else g.fillRect(x + w * 0.62, y, w, h);
    g.fillStyle = '#f2b46a'; if (w > h) g.fillRect(x, y, w, h * 0.22); else g.fillRect(x, y, w * 0.22, h);
    g.strokeStyle = '#8a4a14'; g.lineWidth = 2.2;
    for (let i = 0; i < 2; i++) { g.beginPath(); if (w > h) { const yy = y + h * (0.35 + i * 0.3); g.moveTo(x + q() * 20, yy); g.bezierCurveTo(x + w * 0.3, yy - 3, x + w * 0.6, yy + 3, x + w - q() * 20, yy); } else { const xx = x + w * (0.35 + i * 0.3); g.moveTo(xx, y + q() * 20); g.bezierCurveTo(xx - 3, y + h * 0.3, xx + 3, y + h * 0.6, xx, y + h - q() * 20); } g.stroke(); }
    if (Math.min(w, h) > 30) { g.beginPath(); g.ellipse(x + w * 0.7, y + h * 0.5, Math.min(w, h) * 0.12, Math.min(w, h) * 0.08, 0, 0, Math.PI * 2); g.stroke(); }
    catlak(x, y, w, h, hasar, q);
    g.restore();
    g.beginPath(); g.roundRect(x, y, w, h, 4); cizgi(4);
  }
  function tas(x, y, w, h, hasar, seed) {
    const q = rnd(seed);
    g.beginPath(); g.roundRect(x, y, w, h, 6); g.fillStyle = '#9fb3c4'; g.fill();
    g.save(); g.clip();
    g.fillStyle = '#7d93a8'; g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.lineTo(x + w * 0.3, y + h * 0.55); g.closePath(); g.fill();
    g.fillStyle = '#c8d6e2'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.7, y); g.lineTo(x + w * 0.4, y + h * 0.25); g.lineTo(x, y + h * 0.3); g.closePath(); g.fill();
    g.strokeStyle = '#5a6e82'; g.lineWidth = 2.2;
    if (w > 70 || h > 70) { // büyük taşlarda örgü
      for (let yy = y + 34; yy < y + h; yy += 34) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
    } else { g.beginPath(); g.moveTo(x + w * 0.15, y + h * 0.7); g.lineTo(x + w * 0.3, y + h * 0.55); g.lineTo(x + w * 0.45, y + h * 0.6); g.stroke(); }
    catlak(x, y, w, h, hasar, q);
    g.restore();
    g.beginPath(); g.roundRect(x, y, w, h, 6); cizgi(4);
  }
  function kerpic(x, y, w, h, hasar, seed) {
    const q = rnd(seed);
    g.beginPath(); g.roundRect(x, y, w, h, 5); g.fillStyle = '#e8c27e'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#d2a660'; g.fillRect(x, y + h * 0.6, w, h); g.strokeStyle = '#a87c3a'; g.lineWidth = 2;
    for (let i = 0; i < Math.min(14, w * h / 500); i++) { const px = x + q() * w, py = y + q() * h, a = q() * 3; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * 8, py + Math.sin(a) * 8); g.stroke(); }
    catlak(x, y, w, h, hasar, q);
    g.restore(); g.beginPath(); g.roundRect(x, y, w, h, 5); cizgi(4);
  }
  /* İznik çinisi: beyaz zemin, kobalt mavisi lale, turkuaz kenar. Çok kırılgan. */
  function cini(x, y, w, h, hasar, seed) {
    const q = rnd(seed);
    g.beginPath(); g.roundRect(x, y, w, h, 5); g.fillStyle = '#f4f1ea'; g.fill();
    g.save(); g.clip();
    g.strokeStyle = '#2fa7b8'; g.lineWidth = 5; g.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
    const n = Math.max(1, Math.round(Math.max(w, h) / Math.max(30, Math.min(w, h))));
    for (let i = 0; i < n; i++) {
      const cx = w >= h ? x + (w * (i + 0.5)) / n : x + w / 2, cy = w >= h ? y + h / 2 : y + (h * (i + 0.5)) / n;
      const s = Math.min(w, h, 60) * 0.32;
      g.fillStyle = '#1f5fa8';
      g.beginPath(); g.moveTo(cx, cy - s); g.quadraticCurveTo(cx + s * 0.9, cy - s * 0.2, cx, cy + s * 0.8); g.quadraticCurveTo(cx - s * 0.9, cy - s * 0.2, cx, cy - s); g.fill();
      g.fillStyle = '#d8322a'; D(cx, cy + s * 0.05, s * 0.22); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + 4, y + 4, w * 0.5, Math.max(3, h * 0.12));
    if (hasar) { g.globalAlpha = 0.9; catlak(x, y, w, h, hasar + 1, q); g.globalAlpha = 1; }
    g.restore(); g.beginPath(); g.roundRect(x, y, w, h, 5); cizgi(4);
  }
  /* Barut fıçısı */
  function fici(x, y, w, h, hasar, seed, zaman) {
    const yol = () => { g.beginPath(); g.moveTo(x + w * 0.12, y); g.lineTo(x + w * 0.88, y); g.quadraticCurveTo(x + w * 1.06, y + h / 2, x + w * 0.88, y + h); g.lineTo(x + w * 0.12, y + h); g.quadraticCurveTo(x - w * 0.06, y + h / 2, x + w * 0.12, y); g.closePath(); };
    yol(); g.fillStyle = '#9a6430'; g.fill();
    g.save(); g.clip();
    g.strokeStyle = '#6a3e18'; g.lineWidth = 2;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + (w * i) / 4, y); g.quadraticCurveTo(x + (w * i) / 4 + (i - 2) * 4, y + h / 2, x + (w * i) / 4, y + h); g.stroke(); }
    g.fillStyle = '#4a4a52'; g.fillRect(x - 5, y + h * 0.16, w + 10, 6); g.fillRect(x - 5, y + h * 0.78, w + 10, 6);
    g.fillStyle = '#d8322a'; g.beginPath(); g.roundRect(x + w * 0.18, y + h * 0.33, w * 0.64, h * 0.34, 4); g.fill();
    g.fillStyle = '#1b1310'; g.font = `bold ${Math.round(h * 0.22)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('☠', x + w / 2, y + h * 0.51); g.textBaseline = 'alphabetic';
    if (hasar) catlak(x, y, w, h, hasar, rnd(seed));
    g.restore();
    yol(); cizgi(3.5);
    // fitil + kıvılcım
    g.beginPath(); g.moveTo(x + w * 0.5, y); g.quadraticCurveTo(x + w * 0.62, y - 10, x + w * 0.7, y - 14); cizgi(3);
    const k = 0.6 + 0.4 * Math.sin((zaman || 0) * 18 + seed);
    g.fillStyle = '#ffd23f'; D(x + w * 0.7, y - 15, 4 * k + 2); g.fill();
    g.fillStyle = '#ff7a1a'; D(x + w * 0.7, y - 15, 2 * k + 1); g.fill();
  }
  /* Yuvarlak: kütük (tahta) ya da taş gülle */
  function yuvarlakCiz(r, mat, hasar, seed) {
    const q = rnd(seed);
    if (mat === 'tahta') {
      D(0, 0, r); g.fillStyle = '#e8a860'; g.fill();
      g.strokeStyle = '#b06a28'; g.lineWidth = 2.4;
      for (let k = 0.75; k > 0.1; k -= 0.22) { D(0, 0, r * k); g.stroke(); }
      g.fillStyle = '#8a4a14'; D(r * 0.05, -r * 0.03, r * 0.08); g.fill();
      g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.9, r * 0.25); g.strokeStyle = '#8a4a14'; g.lineWidth = 2; g.stroke();
    } else {
      D(0, 0, r); g.fillStyle = '#8fa2b4'; g.fill();
      g.save(); D(0, 0, r); g.clip();
      g.fillStyle = '#6f8396'; D(r * 0.35, r * 0.35, r * 0.9); g.fill();
      g.fillStyle = '#c4d2de'; D(-r * 0.35, -r * 0.4, r * 0.35); g.fill();
      g.fillStyle = '#5a6e82'; for (let i = 0; i < 4; i++) { D((q() - 0.5) * r * 1.2, (q() - 0.5) * r * 1.2, r * 0.09); g.fill(); }
      g.restore();
    }
    if (hasar) { g.save(); D(0, 0, r); g.clip(); catlak(-r, -r, r * 2, r * 2, hasar, q); g.restore(); }
    D(0, 0, r); cizgi(4);
  }
  const CATI_RENK = { cini: ['#2f8fc8', '#1f6aa8', '#f4f1ea'], tahta: ['#d84a32', '#b0321e', '#8a2414'], tas: ['#6f86a0', '#52677e', '#3a4c60'], kerpic: ['#e0a860', '#c48a44', '#9a6a30'] };

  /* ================= MANZARA ================= */
  function bulutCiz(x, y, s) {
    g.fillStyle = 'rgba(160,205,230,.9)';
    for (const [dx, dy, r] of [[-60, 12, 40], [0, 6, 55], [60, 14, 42], [-25, -30, 40], [30, -26, 46]]) { D(x + dx * s, y + dy * s + 8 * s, r * s); g.fill(); }
    g.fillStyle = '#fff';
    for (const [dx, dy, r] of [[-60, 8, 38], [0, 0, 52], [60, 10, 40], [-25, -34, 38], [30, -30, 44]]) { D(x + dx * s, y + dy * s, r * s); g.fill(); }
  }
  function selvi(x, taban, h, renk = '#2f7a3a') {
    const yol = () => { g.beginPath(); g.moveTo(x, taban - h); g.bezierCurveTo(x + h * 0.16, taban - h * 0.7, x + h * 0.14, taban - h * 0.2, x + h * 0.08, taban); g.lineTo(x - h * 0.08, taban); g.bezierCurveTo(x - h * 0.14, taban - h * 0.2, x - h * 0.16, taban - h * 0.7, x, taban - h); g.closePath(); };
    yol(); g.fillStyle = renk; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(0,30,10,.3)'; g.fillRect(x, taban - h, h * 0.2, h); g.restore();
    yol(); cizgi(3.5);
  }
  function hurma(x, taban, h) {
    g.beginPath(); g.moveTo(x - 7, taban); g.quadraticCurveTo(x + 12, taban - h * 0.5, x + 4, taban - h); g.lineTo(x + 14, taban - h); g.quadraticCurveTo(x + 22, taban - h * 0.5, x + 9, taban); g.closePath(); g.fillStyle = '#9a6a3a'; g.fill(); cizgi(3);
    for (const a of [-2.6, -2.0, -1.2, -0.5, 0.1]) {
      g.beginPath(); g.moveTo(x + 9, taban - h); g.quadraticCurveTo(x + 9 + Math.cos(a) * 50, taban - h + Math.sin(a) * 50 - 20, x + 9 + Math.cos(a) * 85, taban - h + Math.sin(a) * 40 + 25);
      g.quadraticCurveTo(x + 9 + Math.cos(a) * 45, taban - h + Math.sin(a) * 30, x + 9, taban - h); g.fillStyle = '#3f9a3a'; g.fill(); cizgi(3);
    }
  }
  function tepeSirasi(sol, sag, y0, renk, dalga, faz, alt) {
    const yy = (x) => y0 - Math.sin(x * dalga + faz) * 40 - Math.sin(x * dalga * 2.3) * 15;
    g.beginPath(); g.moveTo(sol, alt);
    for (let x = sol; x <= sag + 40; x += 40) g.lineTo(x, yy(x));
    g.lineTo(sag + 40, alt); g.closePath(); g.fillStyle = renk; g.fill();
    g.beginPath(); for (let x = sol; x <= sag + 40; x += 40) x === sol ? g.moveTo(x, yy(x)) : g.lineTo(x, yy(x)); cizgi(3.5);
  }
  function uzakSiluet(tema, sol, sag) {
    const u = tema.uzak, sy = ZEMIN - 175;
    g.fillStyle = u;
    if (tema.siluet === 'deniz' || tema.siluet === 'kubbe') {
      g.fillStyle = tema.deniz || '#4fb6e0'; g.fillRect(sol, sy, sag - sol, 110);
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3;
      for (let x = Math.floor(sol / 113) * 113; x < sag; x += 113) { const y = sy + 22 + ((x / 113) % 3 + 3) % 3 * 16; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 5, x + 28, y); g.stroke(); }
      g.fillStyle = u;
    }
    if (tema.siluet === 'kubbe') {
      g.fillRect(900, sy - 60, 620, 60);
      for (const [x, rr] of [[990, 40], [1180, 76], [1380, 50]]) { g.beginPath(); g.arc(x, sy - 60, rr, Math.PI, 0); g.fill(); g.fillRect(x - 3, sy - 60 - rr - 22, 6, 22); }
      for (const x of [930, 1090, 1270, 1500]) { g.fillRect(x - 7, sy - 190, 14, 190); g.beginPath(); g.moveTo(x - 10, sy - 190); g.lineTo(x, sy - 232); g.lineTo(x + 10, sy - 190); g.fill(); g.fillRect(x - 12, sy - 140, 24, 7); }
    } else if (tema.siluet === 'kuleler') {
      g.fillRect(880, sy - 70, 900, 75);
      for (const [x, h] of [[920, 190], [1160, 250], [1420, 220], [1700, 180]]) { g.fillRect(x - 40, sy - h, 80, h); for (let i = 0; i < 80; i += 24) g.fillRect(x - 40 + i, sy - h - 16, 14, 16); g.beginPath(); g.moveTo(x - 46, sy - h - 16); g.lineTo(x, sy - h - 70); g.lineTo(x + 46, sy - h - 16); g.fill(); }
    } else if (tema.siluet === 'minare') {
      for (const [x, s] of [[700, 1.3], [930, 0.9]]) { g.beginPath(); g.moveTo(x - 170 * s, sy + 20); g.lineTo(x, sy - 180 * s); g.lineTo(x + 170 * s, sy + 20); g.fill(); }
      g.fillRect(1200, sy - 70, 520, 90);
      g.beginPath(); g.arc(1460, sy - 70, 110, Math.PI, 0); g.fill();
      for (const x of [1230, 1690]) { g.fillRect(x - 10, sy - 290, 20, 230); g.beginPath(); g.moveTo(x - 14, sy - 290); g.lineTo(x, sy - 335); g.lineTo(x + 14, sy - 290); g.fill(); g.fillRect(x - 18, sy - 210, 36, 10); }
    } else if (tema.siluet === 'bagdat') {
      g.fillRect(1050, sy - 60, 760, 80);
      for (const [x, rr] of [[1180, 70], [1430, 100], [1680, 60]]) { g.beginPath(); g.arc(x, sy - 60, rr, Math.PI, 0); g.fill(); g.fillRect(x - 3, sy - 60 - rr - 24, 6, 24); }
      for (const x of [1080, 1300, 1560, 1780]) { g.fillRect(x - 9, sy - 260, 18, 210); g.beginPath(); g.moveTo(x - 12, sy - 260); g.lineTo(x, sy - 300); g.lineTo(x + 12, sy - 260); g.fill(); g.fillRect(x - 16, sy - 190, 32, 9); }
   } else if (tema.siluet === 'deniz') {
      g.beginPath(); g.moveTo(1150, sy + 5); g.quadraticCurveTo(1400, sy - 120, 1700, sy + 5); g.fill();
      g.fillRect(1380, sy - 110, 46, 60); for (let i = 0; i < 46; i += 16) g.fillRect(1380 + i, sy - 124, 10, 14);
      // uzak kadırga
      g.beginPath(); g.moveTo(820, sy + 30); g.lineTo(960, sy + 30); g.lineTo(940, sy + 52); g.lineTo(840, sy + 52); g.fill();
      g.fillRect(888, sy - 50, 5, 80); g.beginPath(); g.moveTo(893, sy - 46); g.lineTo(940, sy + 5); g.lineTo(893, sy + 10); g.fill();
    } else { // tepeler + nehir
      g.beginPath(); g.moveTo(sol, sy + 30); for (let x = sol; x <= sag; x += 160) g.quadraticCurveTo(x + 80, sy - 90 + 40 * Math.cos(x * 0.01), x + 160, sy + 20); g.lineTo(sag, sy + 60); g.lineTo(sol, sy + 60); g.fill();
      g.fillRect(1250, sy - 140, 70, 150); for (let i = 0; i < 70; i += 22) g.fillRect(1250 + i, sy - 156, 13, 16);
      g.fillStyle = tema.deniz || '#5ab8e0'; g.fillRect(sol, sy + 70, sag - sol, 26);
    }
  }
  function manzara(cx, tema, sol, sag, alt) {
    g = cx;
    uzakSiluet(tema, sol, sag);
    tepeSirasi(sol, sag, ZEMIN - 75, tema.tepeRenk, 0.004, 1, alt);
    const agac = tema.siluet === 'minare' || tema.siluet === 'bagdat' ? hurma : selvi;
    for (const [x, h] of [[-160, 140], [-110, 110], [600, 140], [760, 110], [1960, 150], [2010, 120]]) if (x > sol - 50 && x < sag + 50) agac(x, ZEMIN - 40, h);
    tepeSirasi(sol, sag, ZEMIN - 22, koyu(tema.tepeRenk.length === 7 ? tema.tepeRenk : '#7cc855', 0.88), 0.006, 3, alt);
    // toprak
    g.fillStyle = tema.toprak; g.fillRect(sol, ZEMIN + 22, sag - sol, alt - ZEMIN);
    g.fillStyle = koyu(tema.toprak, 0.8); const q = rnd(5);
    for (let i = 0; i < (sag - sol) / 45; i++) { g.beginPath(); g.ellipse(sol + q() * (sag - sol), ZEMIN + 50 + q() * Math.max(20, alt - ZEMIN - 60), 10 + q() * 12, 5 + q() * 5, 0, 0, Math.PI * 2); g.fill(); }
    // çimen
    g.fillStyle = tema.zeminRenk; g.beginPath(); g.moveTo(sol, ZEMIN - 6);
    for (let x = Math.floor(sol / 18) * 18; x <= sag + 18; x += 18) g.lineTo(x, ZEMIN - 6 - ((x / 18) % 2 ? 9 : 0));
    g.lineTo(sag + 18, ZEMIN + 24); g.lineTo(sol, ZEMIN + 24); g.closePath(); g.fill();
    g.fillStyle = koyu(tema.zeminRenk, 0.8); g.fillRect(sol, ZEMIN + 12, sag - sol, 12);
    if (tema.lale) { const L = ['#e0342a', '#f5b830', '#f06aa8', '#9a3ad0']; let k = 0; for (let x = Math.floor(sol / 64) * 64 + 20; x < sag; x += 64) { if (Math.abs(x - 300) > 90) laleCiz(x, ZEMIN - 30, 0.9, L[k % 4]); k++; } }
    g.beginPath(); g.moveTo(sol, ZEMIN + 24); g.lineTo(sag, ZEMIN + 24); cizgi(4);
  }

  /* ================= DIŞA AÇIK API ================= */
  return {
    MAT_RENK, koyu,
    daire: (cx, x, y, r) => daire(cx, x, y, r),
    asker(cx, x, y, aci, tip, r, { ucuyor = false } = {}) {
      g = cx; g.save(); g.translate(x, y); g.rotate(aci);
      ASKER_CIZ[tip](0, 0, r, ucuyor ? 'bagir' : null, ucuyor);
      g.restore();
    },
    dusman(cx, x, y, aci, r, tema, o = {}) {
      g = cx; g.save(); g.translate(x, y); g.rotate(aci);
      dusmanCiz(0, 0, r, tema, o);
      g.restore();
    },
    blok(cx, body, zaman = 0) {
      g = cx;
      const p = body.plugin, oran = p.hp / p.maxHp, hasar = oran < 0.33 ? 3 : oran < 0.66 ? 1 : 0;
      if (p.sekil === 'cati') {
        const C = CATI_RENK[p.mat], v = body.vertices;
        const yol = () => { g.beginPath(); g.moveTo(v[0].x, v[0].y); for (let i = 1; i < v.length; i++) g.lineTo(v[i].x, v[i].y); g.closePath(); };
        yol(); g.fillStyle = C[0]; g.fill();
        g.save(); g.clip(); g.translate(body.position.x, body.position.y); g.rotate(body.angle);
        g.fillStyle = C[1]; g.fillRect(0, -p.h, p.w, p.h * 2);
        g.strokeStyle = C[2]; g.lineWidth = 3;
        for (let yy = -p.h / 2 + 16; yy < p.h; yy += 16) { g.beginPath(); g.moveTo(-p.w, yy); g.lineTo(p.w, yy); g.stroke(); }
        if (hasar) catlak(-p.w * 0.3, -p.h / 2, p.w * 0.6, p.h, hasar, rnd(body.id));
        g.restore();
        yol(); cizgi(4);
        return;
      }
      g.save(); g.translate(body.position.x, body.position.y); g.rotate(body.angle);
      if (p.sekil === 'daire') yuvarlakCiz(p.w / 2, p.mat, hasar, body.id * 31 + 7);
      else if (p.sekil === 'fici') fici(-p.w / 2, -p.h / 2, p.w, p.h, hasar, body.id * 31 + 7, zaman);
      else {
        const f = p.mat === 'tas' ? tas : p.mat === 'kerpic' ? kerpic : p.mat === 'cini' ? cini : tahta;
        f(-p.w / 2, -p.h / 2, p.w, p.h, hasar, body.id * 31 + 7);
      }
      g.restore();
    },
    tepe(cx, body, tema) {
      g = cx;
      const p = body.plugin, l = body.position.x - p.w / 2, t = body.position.y - p.h / 2;
      g.beginPath(); g.roundRect(l, t, p.w, p.h + 30, [22, 22, 0, 0]); g.fillStyle = tema.toprak; g.fill();
      g.save(); g.clip(); g.fillStyle = koyu(tema.toprak, 0.8); const q = rnd(p.w + p.h);
      for (let i = 0; i < p.w / 35; i++) { g.beginPath(); g.ellipse(l + q() * p.w, t + 30 + q() * (p.h - 20), 9 + q() * 10, 5 + q() * 4, 0, 0, Math.PI * 2); g.fill(); }
      g.restore();
      g.beginPath(); g.roundRect(l, t, p.w, p.h + 30, [22, 22, 0, 0]); cizgi(4);
      g.beginPath(); g.moveTo(l - 6, t + 16);
      for (let x = l - 6; x <= l + p.w + 6; x += 16) g.lineTo(x, t - 4 - (((x - l) / 16) % 2 ? 7 : 0));
      g.lineTo(l + p.w + 6, t + 16); g.quadraticCurveTo(l + p.w / 2, t + 26, l - 6, t + 16); g.closePath();
      g.fillStyle = tema.zeminRenk; g.fill(); cizgi(3.5);
    },
    bulut(cx, x, y, s) { g = cx; bulutCiz(x, y, s); },
    hendek(cx, x0, x1, suY, zaman, tema) {
      g = cx;
      const alt = ZEMIN + 400, su = tema.deniz || '#3a9ad8';
      // dibi (koyu toprak) ve su gövdesi
      g.fillStyle = koyu(tema.toprak, 0.55); g.fillRect(x0, suY - 4, x1 - x0, alt - suY);
      const yol = () => { g.beginPath(); g.moveTo(x0, alt); g.lineTo(x0, suY);
        for (let x = x0; x <= x1; x += 8) g.lineTo(x, suY + Math.sin(zaman * 3 + x * 0.06) * 4);
        g.lineTo(x1, suY); g.lineTo(x1, alt); g.closePath(); };
      yol(); g.globalAlpha = 0.85; g.fillStyle = lin(0, suY, 0, suY + 160, [[0, su], [1, koyu(su, 0.45)]]); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.beginPath();
      for (let x = x0; x <= x1; x += 8) { const y = suY + Math.sin(zaman * 3 + x * 0.06) * 4; x === x0 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,.35)';
      for (let x = x0 + 14; x < x1 - 10; x += 34) g.fillRect(x + Math.sin(zaman * 2 + x) * 5, suY + 22 + ((x * 7) % 40), 14, 3);
    },
    manzara,
    bayrak(cx, x, y, renkler, osmanli, zaman = 0) {
      g = cx;
      g.beginPath(); g.roundRect(x - 4, y, 8, ZEMIN - y, 3); g.fillStyle = '#7a4a26'; g.fill(); cizgi(3);
      D(x, y, 8); g.fillStyle = '#f5b830'; g.fill(); cizgi(3);
      const w = 110, h = 72;
      const yol = () => {
        g.beginPath(); g.moveTo(x + 4, y + 8);
        for (let i = 0; i <= 10; i++) g.lineTo(x + 4 + (w * i) / 10, y + 8 + Math.sin(zaman * 3 + i * 0.7) * 5 * (i / 10));
        for (let i = 10; i >= 0; i--) g.lineTo(x + 4 + (w * i) / 10, y + 8 + h + Math.sin(zaman * 3 + i * 0.7) * 5 * (i / 10));
        g.closePath();
      };
      yol(); g.fillStyle = renkler[0]; g.fill();
      g.save(); g.clip();
      const mx = x + 4 + w * 0.42, my = y + 8 + h / 2;
      if (osmanli) {
        D(mx, my, 20); g.fillStyle = '#fff'; g.fill();
        D(mx + 7, my, 16); g.fillStyle = renkler[0]; g.fill();
        g.fillStyle = '#fff'; g.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 4 : 9; g.lineTo(mx + 22 + Math.cos(a) * rr, my + Math.sin(a) * rr); }
        g.fill();
      } else {
        g.fillStyle = renkler[1]; g.fillRect(mx - 8, y, 16, h + 20); g.fillRect(x, my - 8, w + 10, 16);
      }
      g.restore();
      yol(); cizgi(3.5);
    },
    cadir(cx, x) {
      g = cx;
      const yol = () => { g.beginPath(); g.moveTo(x - 110, ZEMIN); g.lineTo(x - 70, ZEMIN - 110); g.lineTo(x, ZEMIN - 150); g.lineTo(x + 70, ZEMIN - 110); g.lineTo(x + 110, ZEMIN); g.closePath(); };
      yol(); g.fillStyle = '#fbf3df'; g.fill();
      g.save(); g.clip(); g.fillStyle = '#e0342a'; for (let i = -110; i < 110; i += 44) g.fillRect(x + i, ZEMIN - 160, 22, 160);
      g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(x, ZEMIN - 160, 120, 160); g.restore();
      yol(); cizgi(4);
      g.beginPath(); g.moveTo(x - 25, ZEMIN); g.lineTo(x, ZEMIN - 60); g.lineTo(x + 25, ZEMIN); g.closePath(); g.fillStyle = '#3a2410'; g.fill(); cizgi(3);
      D(x, ZEMIN - 156, 8); g.fillStyle = '#f5b830'; g.fill(); cizgi(3);
    },
    // sapan: arka (gövde + sağ kol) ve ön (sol kol) ayrı çizilir; asker araya girer
    sapanArka(cx, x, zy) {
      g = cx;
      const yol = () => { g.beginPath(); g.moveTo(x - 14, zy); g.lineTo(x - 13, zy - 125); g.lineTo(x + 22, zy - 220); g.lineTo(x + 46, zy - 211); g.lineTo(x + 14, zy - 118); g.lineTo(x + 14, zy); g.closePath(); };
      const S = SS();
      yol(); g.fillStyle = S.a; g.fill(); g.save(); g.clip(); g.fillStyle = S.b; g.fillRect(x - 20, zy - 230, 18, 240); g.restore(); yol(); cizgi(5);
      sapanSus(x, zy, false);
      g.beginPath(); g.roundRect(x - 18, zy - 140, 36, 16, 5); g.fillStyle = S.bant; g.fill(); cizgi(4);
    },
    sapanOn(cx, x, zy) {
      g = cx;
      const yol = () => { g.beginPath(); g.moveTo(x - 12, zy - 128); g.lineTo(x - 46, zy - 211); g.lineTo(x - 22, zy - 220); g.lineTo(x + 8, zy - 150); g.closePath(); };
      const S = SS();
      yol(); g.fillStyle = S.a; g.fill(); g.save(); g.clip(); g.fillStyle = S.b; g.fillRect(x - 50, zy - 230, 22, 120); g.restore(); yol(); cizgi(5);
      sapanSus(x, zy, true);
    },
    lastik(cx, x0, y0, x1, y1, renk) {
      g = cx;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); cizgi(12);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = renk; g.lineWidth = 7; g.lineCap = 'round'; g.stroke();
    },
    sapanKese(cx, x, y) { g = cx; g.beginPath(); g.ellipse(x, y, 12, 20, 0.2, 0, Math.PI * 2); g.fillStyle = SS().l1; g.fill(); cizgi(4); },
    sapanRenk: () => SS(),
    set sapanStil(v) { SAPAN_STIL = v; }, get sapanStil() { return SAPAN_STIL; },
    kostumAyarla(m) { KOSTUM = Object.assign({}, m); }, get kostum() { return KOSTUM; },
    komutan(cx, x, y, r, tur) { g = cx; bulutCiz(x, y + r * 1.05, r / 48); g.save(); g.translate(x, y); komutanCiz(0, 0, r, tur); g.restore(); },
    gulle(cx, x, y, r) {
      g = cx; D(x, y, r); g.fillStyle = '#2a2a30'; g.fill(); cizgi(4);
      D(x - r * 0.35, y - r * 0.35, r * 0.25); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill();
    },
    ok(cx, x, y, aci) {
      g = cx; g.save(); g.translate(x, y); g.rotate(aci);
      g.beginPath(); g.moveTo(-50, 0); g.lineTo(8, 0); cizgi(6); g.beginPath(); g.moveTo(-50, 0); g.lineTo(8, 0); g.strokeStyle = '#c08a4a'; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.moveTo(20, 0); g.lineTo(4, -7); g.lineTo(4, 7); g.closePath(); g.fillStyle = '#aab4c0'; g.fill(); cizgi(2.5);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-50, 0); g.lineTo(-58, s * 9); g.lineTo(-40, s * 2); g.closePath(); g.fillStyle = '#fff'; g.fill(); cizgi(2); }
      g.restore();
    },
    geceGokyuzu(cx, sol, sag) {
      g = cx; const q = rnd(99);
      g.fillStyle = '#fff';
      for (let i = 0; i < 70; i++) { g.globalAlpha = 0.4 + q() * 0.6; D(sol + q() * (sag - sol), 40 + q() * 520, 1.5 + q() * 2.5); g.fill(); }
      g.globalAlpha = 1;
      D(1500, 300, 70); g.fillStyle = '#fdf6d8'; g.fill(); cizgi(4);
      g.fillStyle = 'rgba(180,170,130,.45)'; for (const [dx, dy, rr] of [[-20, -15, 14], [22, 18, 10], [8, -30, 7]]) { D(1500 + dx, 300 + dy, rr); g.fill(); }
    },
  };
})();
