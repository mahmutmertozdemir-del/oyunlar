// Oyun döngüsü: yol üretimi, hareket, çarpışma, ayı, güçlendirmeler
import { T, MAT, model, kivrim, yolMat, saydam, dagSirasi, kayakci, gorunusBirak, ayi } from './modeller.js';
import { K, GUC, gorunus } from './veri.js';
import { cal, kayma, muzikTur } from './ses.js';

const SERIT = 2.3, PARCA = 40, GORUS = 190, YERCEKIMI = 27, ZIPLA = 9.8, EGIL_SN = .72, UCUS_Y = 4.6;
const MADEN_ILK = 260, MADEN_ARA = 1300, MADEN_BOY = 160; // ilk maden 260 m; sonra her 1300 m'de bir 160 m'lik tünel
export const madenMi = (s) => s < MADEN_ILK || (s - MADEN_ILK) % (MADEN_ARA + MADEN_BOY) >= MADEN_ARA;
const ATLA = ['bariyer', 'kutuk', 'cit', 'buz', 'yigin'], ALTTAN = ['dal', 'tabela'], TAM = ['agac', 'tas', 'kardanadam', 'arac'];
const rast = (a, b) => a + Math.random() * (b - a), sec = (l) => l[Math.random() * l.length | 0], yum = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), sinir = (x, a, b) => Math.max(a, Math.min(b, x));
const gur = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };

// madenin karlı damı ve roketin uçuş yüksekliği: maden varsa damın üstünden geçer
const CATI_Y = 10.9, DAM_UCUS = 12.1;
const madenBas = (s) => s < MADEN_ILK ? -99 : MADEN_ILK + Math.floor((s - MADEN_ILK) / (MADEN_ARA + MADEN_BOY)) * (MADEN_ARA + MADEN_BOY) + MADEN_ARA, madenSon = (s) => s < MADEN_ILK ? MADEN_ILK : madenBas(s) + MADEN_BOY;
const yumus = (x) => { x = sinir(x, 0, 1); return x * x * (3 - 2 * x); };
const ucusY = (s) => { let k = yumus(1 - (s - MADEN_ILK - 3) / 16); if (s >= MADEN_ILK) { const b = madenBas(s), o = s - (b - MADEN_ARA); k = Math.max(yumus((s - b + 30) / 24), b > MADEN_ILK + MADEN_ARA ? yumus(1 - (o - 3) / 16) : k); } return UCUS_Y + (DAM_UCUS - UCUS_Y) * k; };
// hız: başta çabuk, sonra yavaşlayarak ama durmadan artar
export const hizEgrisi = (t) => Math.min(48, 15 + 23 * (1 - Math.exp(-t / 75)) + t * .012);
const YAKIN = .3; // ilk çarpmadan sonra ayı ensede kalır

export let tuval, cizici, durum = 'bos';
let sahne, kamera, gunes, gokIsik, fener, daglar, oyuncu, ayici, kalkanK, iz, izV = [], kar, yolDoku, bildir = () => {};
let R = null, yildizlar = []; // bu turun durumu
const parcalar = new Map(), havuz = {}, varlik = [];

export function kur(canvas) {
  tuval = canvas; // güçlü ayar açılmazsa daha hafif ayarlarla dene
  let gl = null; for (const a of [{ antialias: true, powerPreference: 'high-performance' }, { antialias: false }, { antialias: false, powerPreference: 'low-power', precision: 'mediump' }]) if (!gl) gl = canvas.getContext('webgl2', { alpha: false, depth: true, stencil: false, ...a });
  if (!gl) throw Object.assign(new Error('WebGL2 unavailable'), { webgl: true });
  cizici = new T.WebGLRenderer({ canvas, context: gl });
  cizici.shadowMap.enabled = true; cizici.shadowMap.type = T.PCFSoftShadowMap;
  sahne = new T.Scene(); sahne.fog = new T.Fog('#cfe5f7', 45, GORUS); sahne.background = gokDoku();
  kamera = new T.PerspectiveCamera(66, 1, .1, 700);
  gokIsik = new T.HemisphereLight('#e8f4ff', '#a9c4e2', 1.7); gunes = new T.DirectionalLight('#fff1d8', 2.1); gunes.castShadow = true; gunes.shadow.mapSize.set(1024, 1024);
  Object.assign(gunes.shadow.camera, { left: -13, right: 13, top: 24, bottom: -14, near: 1, far: 70 }); gunes.shadow.bias = -.0012; gunes.shadow.normalBias = .03;
  fener = new T.PointLight('#ffb765', 0, 26, 1.4); sahne.add(gokIsik, gunes, gunes.target, fener);
  daglar = new T.Group(); const a = dagSirasi(11, 420, 120, 1), b = dagSirasi(13, 300, 58, 2); a.position.y = -40; b.position.y = -34; daglar.add(a, b); sahne.add(daglar);
  yolDoku = izDoku(); ayici = ayi(); ayici.visible = false; sahne.add(ayici); yildizlar = [0, 1, 2, 3].map((i) => { const y = model('yildiz'); y.visible = false; y.scale.setScalar(1 + (i % 2) * .5); sahne.add(y); return y; });
  kalkanK = new T.Mesh(new T.SphereGeometry(1.45, 24, 16), saydam('#8fdcff', .26)); kalkanK.visible = false; sahne.add(kalkanK);
  const nokta = (n, boy, op) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).fill(-999), 3)); const p = new T.Points(g, new T.PointsMaterial({ color: '#ffffff', size: boy, transparent: true, opacity: op, depthWrite: false, map: yuvarlak() })); p.frustumCulled = false; sahne.add(p); return p; };
  iz = nokta(160, .2, .9); for (let i = 0; i < 160; i++) izV.push({ o: 0, x: 0, y: 0, z: 0, a: 0, b: 0, c: 0 });
  kar = nokta(260, .13, .85); const p = kar.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, rast(-16, 16), rast(0, 14), rast(-34, 6));
  boyutla();
}
function yuvarlak() { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 2, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); }
function gokDoku() { const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); [[0, '#3f97e6'], [.22, '#7cbcf0'], [.42, '#cfe5f7'], [1, '#e4f1fb']].forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(0, 0, 4, 512); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function izDoku() { // şeritlerdeki kayak izleri
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.clearRect(0, 0, 512, 512);
  for (let l = 0; l < 3; l++) for (const o of [-34, -20, 20, 34]) { const u = 256 + (l - 1) * 160 + o; x.fillStyle = 'rgba(120,160,205,.55)'; x.fillRect(u - 3, 0, 6, 512); x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(u + 3, 0, 3, 512); }
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '150,185,222'},${rast(.1, .35)})`; x.fillRect(rast(0, 512), rast(0, 440), rast(1, 3), rast(20, 72)); }
  const t = new T.CanvasTexture(c); t.wrapT = T.RepeatWrapping; t.repeat.set(1, PARCA / 7.4); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function boyutla() {
  if (!cizici) return; const e = tuval.parentElement, w = e.clientWidth || 1, h = e.clientHeight || 1; cizici.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * kalite); cizici.setSize(w, h, false);
  for (const k of [kamera, vKamera]) if (k) { k.aspect = w / h; k.updateProjectionMatrix(); }
}

/* ---------- yol parçaları ---------- */
const yukseklik = (x, s) => { const a = Math.abs(x) - 5.9; if (a <= 0) return 0; const t = Math.min(1, a / 9), i = Math.sign(x) * 7; return a * .24 * t + (Math.sin(s * .11 + i) + Math.sin(x * .32 + s * .047) * 1.4) * t * 1.1 + t * .4; };
function yerAc(n) {
  const X = [-62, -44, -32, -24, -18, -13, -9.5, -7, -5.9, 0, 5.9, 7, 9.5, 13, 18, 24, 32, 44, 62], Z = 10, p = [], c = [], ix = [], s0 = n * PARCA, r = new T.Color();
  for (let j = 0; j <= Z; j++) for (const x of X) { const s = s0 + j * PARCA / Z; p.push(x, yukseklik(x, s), -s); r.set('#f3f9ff').lerp(new T.Color('#d5e6f7'), gur(x, s) * .55); c.push(r.r, r.g, r.b); }
  const W = X.length; for (let j = 0; j < Z; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; ix.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function tunelAc(s0, s1) {
  const N = 16, Z = Math.max(1, Math.round((s1 - s0) / 4)), p = [], c = [], n = (i, j) => { const s = s0 + j * (s1 - s0) / Z, k = Math.round(s / 4), a = i / N * Math.PI, r = 9.3 + (gur(i, k) - .5) * 2.4 + Math.sin(k * .7 + i) * .4; return [Math.cos(a) * r * 1.08, Math.sin(a) * r * .98 - .4, -s]; };
  const R1 = ['#8fb0d3', '#7d9fc4', '#a9c6e2', '#6c8db3', '#c3dbef'].map((x) => new T.Color(x));
  for (let j = 0; j < Z; j++) for (let i = 0; i < N; i++) { const a = n(i, j), b = n(i + 1, j), d = n(i, j + 1), e = n(i + 1, j + 1); [[a, d, b], [b, d, e]].forEach((f, q) => { const r = R1[gur(i * 3 + q, Math.round((s0 + j * 4) / 4)) * 5 | 0]; for (const v of f) { p.push(...v); c.push(r.r, r.g, r.b); } }); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
const catiY = (x, s) => Math.max(yukseklik(x, s), CATI_Y - Math.max(0, Math.abs(x) - 5.2) * .43 + Math.sin(s * .23 + x) * .12 * Math.min(1, Math.abs(x) / 6));
function catiAc(s0, s1) {
  const X = [-34, -26, -20, -15, -11, -8, -5.2, -3, 0, 3, 5.2, 8, 11, 15, 20, 26, 34], Z = Math.round((s1 - s0) / 4), W = X.length, p = [], c = [], ix = [], r = new T.Color(), r2 = new T.Color('#d5e6f7');
  for (let j = 0; j <= Z; j++) for (const x of X) { const s = s0 + j * 4; p.push(x, catiY(x, s), -s); r.set('#f3f9ff').lerp(r2, gur(x, s) * .55); c.push(r.r, r.g, r.b); }
  for (let j = 0; j < Z; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; ix.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const al = (ad) => { const h = havuz[ad]; const m = h && h.length ? h.pop() : model(ad); m.userData.ad = ad; m.visible = true; m.scale.set(1, 1, 1); m.rotation.set(0, 0, 0); return m; };
const ver = (m) => { m.removeFromParent(); (havuz[m.userData.ad] || (havuz[m.userData.ad] = [])).push(m); };
function parcaKur(n) {
  const G = { sus: [], geo: [], grup: new T.Group() }, s0 = n * PARCA, ekle = (ad, x, y, s, d = 0, o = 1) => { const m = al(ad); m.position.set(x, y, -s); m.rotation.y = d; m.scale.setScalar(o); G.grup.add(m); G.sus.push(m); return m; };
  const yer = new T.Mesh(yerAc(n), MAT.isik); yer.receiveShadow = true; yer.frustumCulled = false; G.geo.push(yer.geometry); G.grup.add(yer);
  const yg = new T.PlaneGeometry(7.4, PARCA, 1, 10); yg.rotateX(-Math.PI / 2); const yol = new T.Mesh(yg, yolM || (yolM = yolMat(yolDoku))); yol.position.set(0, .015, -(s0 + PARCA / 2)); yol.receiveShadow = true; yol.frustumCulled = false; G.geo.push(yg); G.grup.add(yol);
  // tünel bölümü: parça sınırları 20 m'ye oturur
  let a = -1, b = -1; for (let s = s0; s < s0 + PARCA; s += 20) if (madenMi(s + 1)) { if (a < 0) a = s; b = s + 20; }
  if (a >= 0) {
    const t = new T.Mesh(tunelAc(a, b), MAT.iki); t.frustumCulled = false; G.geo.push(t.geometry); G.grup.add(t);
    const dam = new T.Mesh(catiAc(a, b), MAT.isik); dam.frustumCulled = false; G.geo.push(dam.geometry); G.grup.add(dam);
    const iz2 = new T.PlaneGeometry(7.4, b - a, 1, Math.ceil((b - a) / 4)); iz2.rotateX(-Math.PI / 2); { const u = iz2.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * (b - a) / PARCA); } const iy = new T.Mesh(iz2, yolM); iy.position.set(0, CATI_Y + .16, -(a + b) / 2); iy.frustumCulled = false; G.geo.push(iz2); G.grup.add(iy);
    for (let s = a + 6, i = 0; s < b - 4; s += 9, i++) { const x = (i % 2 ? 1 : -1) * rast(7.5, 14); ekle(i % 3 ? 'cam' : 'kayalik', x, catiY(x, s) - .2, s, rast(0, 6), rast(.7, 1.1)); }
    if (a > 0 && !madenMi(a - 1)) ekle('agiz', 0, 0, a);
    for (let s = a + 10; s < b; s += 20) ekle('kemer', 0, 0, s); if (!madenMi(b + 1)) ekle('kemer', 0, 0, b - .5);
    for (let s = a + 3; s < b; s += 5) { const y = Math.random() < .5 ? -1 : 1; ekle(sec(['kristaller', 'kristaller', 'vagon', 'kayalik']), y * rast(6.6, 7.6), 0, s, rast(-.6, .6), rast(.55, .95)); if (Math.random() < .6) ekle('sarkit', rast(-5, 5), rast(8.2, 8.9), s, rast(0, 3), rast(.7, 1.3)); }
  }
  const acik = (s) => !madenMi(s) && !(s > MADEN_ILK && madenMi(s + 12));
  for (const y of [-1, 1]) { if (acik(s0 + 2) && acik(s0 + 12)) ekle('yancit', y * 5.5, 0, s0 + 2); if (acik(s0 + 21) && acik(s0 + 32) && n % 3) ekle('yancit', y * 5.5, 0, s0 + 21); }
  for (let i = 0; i < 17; i++) { const s = s0 + rast(0, PARCA), y = i % 2 ? 1 : -1, x = y * (i < 7 ? rast(7.6, 13) : rast(13, 38)); if (acik(s) && acik(s - 4)) ekle(i % 7 === 3 ? 'kayalik' : i % 3 ? 'cam' : 'camk', x, yukseklik(x, s) - .15, s, rast(0, 6), rast(.8, 1.5)); }
  if (acik(s0) && acik(s0 + PARCA)) { if (n % 5 === 2) { const y = n % 2 ? 1 : -1; ekle('kulube', y * 17, yukseklik(17 * y, s0 + 20) - .4, s0 + 20, -y * .9); } if (n % 8 === 4) ekle('kopru', 0, 0, s0 + 22); ekle('lift', 24, yukseklik(24, s0) - 1, s0); }
  sahne.add(G.grup); parcalar.set(n, G);
}
let yolM = null;
function parcaSil(n) { const G = parcalar.get(n); G.sus.forEach(ver); G.geo.forEach((g) => g.dispose()); G.grup.removeFromParent(); parcalar.delete(n); }

/* ---------- engel ve ödül dizilimi ---------- */
function koy(ad, tur, serit, s, y = 0, ek) { const m = al(ad); m.position.set(serit * SERIT, y, -s); if (tur === 'tam' && ad !== 'arac' && ad !== 'vagon') m.rotation.y = rast(0, 6); sahne.add(m); const v = Object.assign({ ad, tur, serit, s, y, m, x: serit * SERIT, t: rast(0, 6) }, ek); varlik.push(v); return v; }
function odulDizi(serit, s, n, kavis) { const tuz = Math.random() < (madenMi(s) ? .5 : .22), el = !tuz && Math.random() < .045; for (let i = 0; i < n; i++) { const y = .85 + (kavis ? Math.sin((i + .5) / n * Math.PI) * kavis : 0), son = i >= n - 2; koy(tuz && son ? 'tuz' : el && i === n - 1 ? 'elmas' : 'altin', 'odul', serit, s + i * 2.7, y); } }
function siraKur() {
  const s = R.sonraki, zor = sinir(s / 2600, 0, 1), ara = Math.max(17, R.hiz * (1.12 - zor * .27)), maden = madenMi(s);
  R.sonraki = s + ara; if (R.ucus > 0 && s < R.ucusSon + 25) return;
  if (madenMi(s) !== madenMi(s + 6) || madenMi(s - 6) !== madenMi(s)) return; // tünel ağızlarını boş bırak
  const yer = [-1, 0, 1].sort(() => Math.random() - .5), r = Math.random(), tamlar = maden ? ['tas', 'vagon', 'vagon'] : TAM;
  // en az bir şerit her zaman geçilebilir: en çok iki şerit tam kapanır
  let tam = 0; const adet = r < .3 - zor * .2 ? 1 : r < .85 - zor * .35 ? 2 : 3, bos = [];
  yer.forEach((l, i) => {
    if (i >= adet) { bos.push(l); return; }
    const q = Math.random();
    if (q < .42 && tam < 2) { tam++; koy(sec(tamlar), 'tam', l, s); if (i === 0 && !bos.length && adet === 1) return; }
    else if (q < .56 && !maden && s > 350) { koy('rampa', 'rampa', l, s); for (let k = 0; k < 7; k++) koy(k === 3 && Math.random() < .35 ? 'elmas' : 'altin', 'odul', l, s + 4 + k * R.hiz * .13, 1.9 + Math.sin((k + 1) / 8 * Math.PI) * 2.6); }
    else if (q < .76) { const e = koy(sec(ALTTAN), 'alttan', l, s); if (Math.random() < .4) odulDizi(l, s - 2, 3, 0); }
    else { koy(sec(maden ? ['bariyer', 'bariyer', 'buz', 'yigin'] : ATLA), 'atla', l, s); if (Math.random() < .6) odulDizi(l, s - 5.4, 5, 1.5); }
  });
  if (bos.length && Math.random() < .75) odulDizi(sec(bos), s - 3, 5 + (Math.random() * 4 | 0), 0);
  if (Math.random() < .5) odulDizi(sec(yer), s + ara * .4, 4, 0);
  R.gucSay--; if (R.gucSay <= 0 && s > 160) { R.gucSay = 7 + Math.random() * 6 | 0; const g = sec(Object.keys(GUC)); koy(g, 'guc', sec(bos.length ? bos : [0]), s + ara * .5, 1.05); }
}

/* ---------- tur ---------- */
export function basla(fn) {
  bildir = fn; yildizlar.forEach((y) => { y.visible = false; }); for (const v of varlik) ver(v.m); varlik.length = 0; for (const n of [...parcalar.keys()]) parcaSil(n);
  if (oyuncu) { sahne.remove(oyuncu); gorunusBirak(oyuncu); } oyuncu = kayakci(gorunus()); sahne.add(oyuncu); oyuncu.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  R = { d: 0, t: 0, hiz: 15, taban: 15, carpma: 0, devam: 0, serit: 0, x: 0, y: 0, vy: 0, yerde: true, egil: 0, egilIste: false, yat: 0, c: .4, e: .35, uzak: .4, ayiZ: 15, ayiX: 0, ayiT: 0, agiz: 0, temiz: 0, dokunulmaz: 0, sars: 0, sonraki: 62, gucSay: 3,
    miknatis: 0, hizG: 0, kalkan: 0, ucus: 0, ucusSon: 0, puan: 0, maden: 1, ks: 9, kx: 0, ky: 0, bitis: 0,
    s: { altin: 0, elmas: 0, tuz: 0, metre: 0, kacinma: 0, ziplama: 0, kayma: 0, guc: 0 } };
  ayici.visible = true; durum = 'oyun'; muzikTur(true); kamera.position.set(3.2, 1.6, -6); kamKur(1, true); setTimeout(() => { if (durum === 'oyun') { cal.kukre(); if (R) R.agiz = 1.3; } }, 900);
}
export const duraklat = (d) => { if (d && durum === 'oyun') durum = 'dur'; else if (!d && durum === 'dur') durum = 'oyun'; };
export const birak = () => { durum = 'bos'; kayma(0); };
export const bilgi = () => R;
export const testVarlik = varlik;

export function komut(k) {
  if (durum !== 'oyun') return;
  if (k === 'sol' || k === 'sag') { const y = R.serit + (k === 'sol' ? -1 : 1); if (Math.abs(y) > 1) { R.yat = k === 'sol' ? -.6 : .6; return; } R.serit = y; cal.serit(); }
  else if (k === 'yukari') { if (R.ucus > 0) return; if (R.yerde) { R.vy = ZIPLA; R.yerde = false; R.egil = 0; R.zipT = R.t; cal.zipla(); } else R.zipIste = R.t; }
  else if (k === 'asagi') { if (R.ucus > 0) return; if (R.yerde) { R.egil = EGIL_SN; cal.egil(); } else { R.vy = -17; R.egilIste = true; } }
}
function gucAl(ad) { const sure = GUC[ad].sure + K.guc[ad] * 1.5; R.s.guc++; cal.guc(); R[{ miknatis: 'miknatis', hiz: 'hizG', kalkan: 'kalkan', roket: 'ucus' }[ad]] = sure; R['top' + ad] = sure;
  if (ad === 'roket') { R.yerde = false; R.egil = 0; R.ucusSon = R.d + sure * R.hiz; if (madenMi(R.ucusSon + 34)) R.ucusSon = madenSon(R.ucusSon + 34) + 24; else if (R.ucusSon - madenSon(Math.max(0, R.ucusSon - 60)) < 24 && R.ucusSon >= MADEN_ILK && madenMi(R.ucusSon - 24)) R.ucusSon += 24; R.ucus = R.toproket = Math.max(sure, (R.ucusSon - R.d) / R.hiz); if (madenMi(R.d) && R.y < 9) bildir('kar'); let l = R.serit; for (let s = R.d + 22, i = 0; s < R.ucusSon - 8; s += 2.4, i++) { if (i % 9 === 8) l = sinir(l + sec([-1, 1]), -1, 1); koy(i % 23 === 22 ? 'elmas' : 'altin', 'odul', l, s, ucusY(s) + .7); } }
  bildir('guc', GUC[ad].ad); }
function carp(v) {
  if (R.hizG > 0) { firlat(v); cal.kir(); R.sars = .25; return; }
  if (R.kalkan > 0) { R.kalkan = 0; R.dokunulmaz = 1; firlat(v); cal.kir(); bildir('uyari', 'Shield saved you!'); return; }
  // ilk çarpma: ayı yaklaşır ve ensede kalır; ikinci çarpma: yakalar
  firlat(v); cal.carp(); R.carpma++; R.sars = .6; R.temiz = 0; R.dokunulmaz = 1.3; R.hiz *= .55; R.agiz = 1.6; if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
  if (R.carpma >= 2) { yakala(); return; } R.uzak = Math.min(R.uzak, YAKIN); setTimeout(cal.kukre, 120); bildir('uyari', 'The bear is right behind you! One more crash and it gets you!');
}
function firlat(v) { v.gecti = true; v.uc = { x: rast(-5, 5), y: rast(6, 10), z: -R.hiz * .8, r: rast(-7, 7) }; }
function yakala() { durum = 'yakalandi'; R.bitis = 0; R.uzak = 0; R.agiz = 9; for (const v of varlik) if (Math.abs(v.s - R.d) < 9) v.sil = true; R.hiz = Math.min(R.hiz, 6); koy('kutuk', 'sus', R.serit, R.d + 5.2); yildizlar.forEach((y) => { y.visible = true; }); cal.kukre(); setTimeout(cal.carp, 330); kayma(0); bildir('yakalandi'); }
// ikinci şans: aynı yerden, yol temizlenmiş olarak sürer
export function devamEt(bonus) {
  if (durum !== 'sor') return; for (const v of varlik) if (v.s < R.d + 45) v.sil = true;
  Object.assign(R, { carpma: 0, uzak: 1, ayiZ: 15, agiz: 0, dokunulmaz: 3, hiz: Math.max(12, R.taban * .6), x: R.serit * SERIT, y: 0, vy: 0, yerde: true, egil: 0, yat: 0, bitis: 0, sars: 0, c: .4, e: .35 }); R.devam++; oyuncu.rotation.set(0, 0, 0); yildizlar.forEach((y) => { y.visible = false; });
  durum = 'oyun'; muzikTur(madenMi(R.d)); kamKur(1, true); if (bonus) for (const g of ['miknatis', 'kalkan', 'roket']) gucAl(g);
}
export function vazgec() { if (durum !== 'sor') return; durum = 'bos'; bitir(); }

function kamKur(dt, hemen) {
  const yakin = 1 - sinir(R.uzak, 0, 1), dar = kamera.aspect < .75, g = Math.max(0, 1 - R.t / 2.2), ks = (dar ? 8.6 : 7.6) + yakin * 3.6, ky = (dar ? 4.9 : 4.1) + yakin * 1.9 + (R.ucus > 0 ? 1.4 : 0), yk = Math.max(0, R.y - UCUS_Y); R.kyk = hemen ? yk : yum(R.kyk || 0, yk, 9, dt);
  R.ks = hemen ? ks : yum(R.ks, ks, 2.2, dt); R.ky = hemen ? ky : yum(R.ky, ky, 2.2, dt); R.kx = hemen ? 0 : yum(R.kx, R.x * .78, 9, dt);
  const a = g * g * (3 - 2 * g), hy = R.ky + Math.min(UCUS_Y, Math.max(0, R.y)) * .45 + R.kyk, tx = R.kx + a * 3.4, ty = hy * (1 - a) + a * 1.7, tz = -R.d + R.ks * (1 - a) - a * 5.5;
  if (R.sars > 0) R.sars -= dt; const q = Math.max(0, R.sars) * .35;
  kamera.position.set(tx + rast(-q, q), ty + rast(-q, q), tz); kamera.lookAt(R.kx * .9 * (1 - a) + R.x * a, (1.15 + Math.min(UCUS_Y, Math.max(0, R.y)) * .4 + R.kyk) * (1 - a) + a * 1.1, -R.d - 8.5 * (1 - a) + a * 3);
  const f = (dar ? 68 : 58) + (R.hizG > 0 ? 12 : 0) + (R.hiz - 15) * .25; kamera.fov = hemen ? f : yum(kamera.fov, f, 4, dt); kamera.updateProjectionMatrix();
}
function ortam(dt) {
  const m = madenMi(R.d + 4) && R.y < 8.4 && !(R.ucus > 0 && ucusY(R.d + 10) > 8) ? 1 : 0; if (m !== R.madenS) { R.madenS = m; muzikTur(!!m); if (R.t > 1) bildir('bolge', m); } R.maden = yum(R.maden, m, R.ucus > 0 ? 6 : 1.8, dt); const k = R.maden;
  gokIsik.intensity = 1.95 + k * .25; gunes.intensity = 2.25 * (1 - k) + 1.1 * k; gokIsik.groundColor.set('#a9c4e2').lerp(_r.set('#8fb2dc'), k); sahne.fog.color.set('#cfe5f7').lerp(_r.set('#a8cdec'), k); sahne.fog.near = 45 - k * 25; fener.intensity = k * 14; fener.position.set(0, 4.6, -R.d - 7);
  gunes.position.set(-13, 26, -R.d + 9); gunes.target.position.set(0, 0, -R.d - 5); daglar.position.set(0, 0, -R.d);
  const eg = -.00085 - .0007 * Math.sin(R.d * .0061); kivrim.value.set(Math.sin(R.d * .0043) * .0011 * sinir(R.d / 300 - .3, 0, 1), eg);
}
const _r = new T.Color();
let kalite = 1, yavas = 0, kare = 0;

export function guncelle(dt) {
  if (!R || durum === 'bos' || durum === 'dur' || durum === 'sor') return; dt = Math.min(dt, .05); R.t += dt;
  // cihaz yetişemiyorsa çözünürlüğü düşür
  kare++; if (kare > 60) { yavas = yavas * .97 + dt * .03; if (yavas > .027 && kalite > .55 && kare % 90 === 0) { kalite -= .15; boyutla(); } }
  const oynuyor = durum === 'oyun';
  if (oynuyor) {
    R.taban = hizEgrisi(R.t); const hedef = R.taban * (R.hizG > 0 ? 1.55 : 1); R.hiz = yum(R.hiz, hedef, 1.6, dt); R.d += R.hiz * dt; R.temiz += dt; if (R.temiz > 2.5) R.uzak = Math.min(R.carpma ? YAKIN : 1, R.uzak + dt * (R.t < 7 ? .16 : .05));
  } else { R.hiz = yum(R.hiz, 0, 5, dt); R.d += R.hiz * dt; R.bitis += dt; if (R.bitis > 2.7) { durum = 'sor'; bildir('sor', { ...R.s, puan: puan(), devam: R.devam }); return; } }
  for (const k of ['miknatis', 'hizG', 'kalkan', 'dokunulmaz', 'egil']) if (R[k] > 0) R[k] -= dt;
  if (R.ucus > 0) { R.ucus -= dt; if (R.ucus <= .2 && ucusY(R.d) > UCUS_Y + .4) R.ucus = .2; if (R.ucus <= 0) { R.dokunulmaz = Math.max(R.dokunulmaz, 1.6); R.vy = 0; } }

  // hareket
  const ox = R.x; R.x = yum(R.x, R.serit * SERIT, 13, dt); R.yat = yum(R.yat, sinir((R.x - ox) / dt / 9, -1, 1), 12, dt);
  if (R.ucus > 0) { { const h = ucusY(R.d); R.y = yum(R.y, h, h > 8 && R.y < 8 ? 7 : R.y > 4 ? 9 : 3, dt); } R.yerde = false; }
  else if (!R.yerde) { R.vy -= YERCEKIMI * dt; R.y += R.vy * dt; if (R.y <= 0) { R.y = 0; R.vy = 0; R.yerde = true; cal.konma(); for (let i = 0; i < 14; i++) sac(1); if (R.egilIste) { R.egil = EGIL_SN; R.egilIste = false; } else if (R.zipIste && R.t - R.zipIste < .16) { R.zipIste = 0; komut('yukari'); } } }
  const egik = R.egil > 0 && R.yerde; if (oynuyor) kayma(R.hiz, R.yerde);
  R.c = yum(R.c, durum === 'yakalandi' ? 1.2 : egik ? 1.32 : R.yerde ? .42 : R.ucus > 0 ? .25 : .95, 16, dt); R.e = yum(R.e, egik ? 1.15 : R.ucus > 0 ? .9 : R.yerde ? .36 : .55, 14, dt);
  if (!oynuyor) { R.y = yum(R.y, 0, 9, dt); oyuncu.position.set(R.x + .75 * yumus(R.bitis / .7), R.y, -R.d + .3 * yumus(R.bitis / .7)); oyuncu.rotation.y = 2.72 * yumus(R.bitis / .55); oyuncu.userData.dus(sinir(R.bitis / .75, 0, 1), R.t); oyuncu.visible = true; } else {
  oyuncu.position.set(R.x, R.y, -R.d); oyuncu.userData.poz(R.c, R.e, R.yat, R.t, !R.yerde); oyuncu.visible = !(R.dokunulmaz > 0 && R.hizG <= 0 && oynuyor && (R.t * 12 | 0) % 2); }
  kalkanK.visible = R.kalkan > 0 && (R.kalkan > 2 || (R.t * 8 | 0) % 2 === 0); if (kalkanK.visible) kalkanK.position.set(R.x, R.y + .95, -R.d);

  // yol
  const n = Math.floor(R.d / PARCA); for (let i = Math.max(0, n - 1); i * PARCA < R.d + GORUS + R.hiz; i++) if (!parcalar.has(i)) { parcaKur(i); if (R.t > .1) break; } for (const i of [...parcalar.keys()]) if (i < n - 1) parcaSil(i);
  if (oynuyor) while (R.sonraki < R.d + GORUS - 25) siraKur();

  // engeller ve ödüller
  for (let i = varlik.length - 1; i >= 0; i--) {
    const v = varlik[i], m = v.m, ds = v.s - R.d, adim = R.hiz * dt;
    if (ds < -9 || v.sil) { ver(m); varlik.splice(i, 1); continue; }
    if (v.uc) { v.uc.y -= 24 * dt; m.position.x += v.uc.x * dt; m.position.y += v.uc.y * dt; m.position.z += v.uc.z * dt; m.rotation.x += v.uc.r * dt; continue; }
    if (v.tur === 'odul' || v.tur === 'guc') {
      m.rotation.y = R.t * 3.2 + v.s * .25; const dx = v.x - R.x, dy = v.y - (R.y + .8);
      if (oynuyor && v.ad === 'altin' && R.miknatis > 0 && ds < 13 && ds > -3) { const h = 11 * dt; v.x -= dx * Math.min(1, h); v.y -= dy * Math.min(1, h); v.s -= ds * Math.min(1, h * .5); }
      m.position.set(v.x, v.y + (v.tur === 'guc' ? Math.sin(R.t * 4) * .15 : 0), -v.s); if (v.tur === 'guc') m.scale.setScalar(1.45);
      if (oynuyor && ds < 1.05 && ds + adim > -1.05 && Math.abs(dx) < 1.05 && Math.abs(dy) < 1.15) { v.sil = true; if (v.tur === 'guc') gucAl(v.ad); else { R.s[v.ad]++; R.puan += { altin: 5, tuz: 12, elmas: 60 }[v.ad]; cal[v.ad](); for (let k = 0; k < 4; k++) sac(2, v); } }
      continue;
    }
    if (!oynuyor || v.gecti) continue;
    const yan = Math.abs(v.x - R.x) < (v.tur === 'tam' ? 1.35 : 1.3), der = v.ad === 'arac' ? 1.6 : v.ad === 'vagon' ? 1.2 : .6;
    if (v.tur === 'rampa') { if (yan && ds < 1.8 && ds + adim > -1.8 && R.y < 1.5 && R.ucus <= 0) { v.gecti = true; R.y = Math.max(R.y, 1.1); R.vy = 12.8; R.yerde = false; R.egil = 0; R.zipT = R.t; cal.zipla(); R.s.ziplama++; R.puan += 25; } continue; }
    if (ds < der && ds + adim > -der && yan && R.dokunulmaz <= 0 && R.ucus <= 0) {
      const vur = v.tur === 'tam' ? R.y < 2.4 : v.tur === 'atla' ? R.y < .72 : R.y < 2 && !(egik || R.egil > 0); if (vur) { carp(v); if (durum !== 'oyun') break; continue; }
    }
    if (ds < -der) { v.gecti = true; R.s.kacinma++; R.puan += 10; if (yan && v.tur === 'atla' && !R.yerde && R.ucus <= 0) { R.s.ziplama++; R.puan += 15; } if (yan && v.tur === 'alttan') { R.s.kayma++; R.puan += 15; } }
  }

  // ayı
  const yak = durum === 'yakalandi', bz = 2.4 + Math.pow(sinir(R.uzak, 0, 1), 1.6) * 9.8; R.ayiT += dt * (6 + R.hiz * .32); R.agiz = Math.max(0, R.agiz - dt);
  if (yak) { // yandan atılır, kayakçının arkasına geçip ona sarılır
    const q = yumus(R.bitis / .7); if (!R.yb) R.yb = { x: R.ayiX, z: Math.min(R.ayiZ, 5) }; ayici.position.set(R.yb.x + (R.x - 1.75 - R.yb.x) * yumus(q * 1.5), Math.sin(q * Math.PI) * 1.3, -R.d + R.yb.z + (-1.5 - R.yb.z) * q); ayici.rotation.y = -2.25 * yumus((q - .35) / .65); ayici.userData.yakala(q, R.t); ayici.visible = true;
    yildizlar.forEach((y, i) => { const a = R.t * 2.6 + i * 1.57; y.position.set(R.x + .75 + Math.cos(a) * .75, 1.75 + Math.sin(a * 2) * .12, -R.d + .4 + Math.sin(a) * .55); y.rotation.y = a * 2; y.visible = R.bitis > .5; });
  } else { R.yb = null; R.ayiZ = yum(R.ayiZ, R.t < .7 ? 15 : bz, 1.9, dt); R.ayiX = yum(R.ayiX, R.x * .9, 3.2, dt); ayici.rotation.set(0, 0, 0); ayici.position.set(R.ayiX, 0, -R.d + R.ayiZ); ayici.userData.poz(R.ayiT, Math.min(1, R.agiz * 1.6)); ayici.visible = R.ayiZ < 14 && R.y < 8; }

  // kar
  if (R.yerde && R.hiz > 4) { sac(0); sac(0); if (Math.abs(R.yat) > .25 || egik) { sac(0); sac(0); } } izle(dt); const p = kar.geometry.attributes.position, sakin = R.maden > .5 ? .35 : 1; kar.position.z = -R.d; kar.material.opacity = .85 * sakin;
  for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * 2.2, z = p.getZ(i) + R.hiz * dt * .8, x = p.getX(i) + Math.sin(R.t + i) * dt * .5; if (y < 0) y += 14; if (z > 7) z -= 41; p.setXYZ(i, x, y, z); } p.needsUpdate = true;

  ortam(dt);
  if (durum === 'yakalandi') { const q = yumus(R.bitis / .9), dar = kamera.aspect < .75; if (R.sars > 0) R.sars -= dt; const w = Math.max(0, R.sars) * .3; if (!R.kb) R.kb = kamera.position.clone().setZ(kamera.position.z + R.d); kamera.position.lerpVectors(R.kb, _v.set(R.x * .92, 3.5, dar ? 7.4 : 6.2), q); kamera.position.z -= R.d; kamera.position.x += rast(-w, w); kamera.position.y += rast(-w, w); kamera.lookAt(R.x * .96, 1.15 + (dar ? .75 : .1) * q, -R.d - 6 * (1 - q) - .8); } else { R.kb = null; kamKur(dt); }
  R.s.metre = R.d; bildir('kare', R);
}
const _v = new T.Vector3(); let izI = 0;
function sac(tur, v) { const p = izV[izI = (izI + 1) % izV.length]; p.o = tur === 2 ? .35 : .5; if (tur === 2) { p.x = v.x; p.y = v.y; p.z = -v.s; p.a = rast(-3, 3); p.b = rast(1, 4); p.c = -R.hiz + rast(-2, 2); } else { p.x = R.x + rast(-.3, .3); p.y = .08; p.z = -R.d + rast(-.2, .7); p.a = rast(-1.6, 1.6) - R.yat * 4; p.b = rast(.8, tur ? 4 : 2.6); p.c = -R.hiz * rast(.3, .7); } }
function izle(dt) { const q = iz.geometry.attributes.position; izV.forEach((p, i) => { if (p.o > 0) { p.o -= dt; p.b -= 7 * dt; p.x += p.a * dt; p.y += p.b * dt; p.z += p.c * dt; q.setXYZ(i, p.x, p.y, p.z); } else q.setXYZ(i, 0, -999, 0); }); q.needsUpdate = true; }
export const puan = () => Math.floor(R.d + R.puan);
function bitir() { const s = R.s; s.metre = Math.floor(R.d); bildir('bitti', { ...s, puan: puan() }); }
export function ciz() { cizici.render(sahne, kamera); }
export function isit() { for (const ad of [...ATLA, ...ALTTAN, ...TAM, 'vagon', 'rampa', 'altin', 'tuz', 'elmas', ...Object.keys(GUC)]) model(ad); }

/* ---------- vitrin: dükkânda karakter önizlemesi ---------- */
let vSahne, vKamera, vK, vT = 0;
export function vitrin(degis) {
  if (!vSahne) { vSahne = new T.Scene(); vSahne.background = new T.Color('#bfe0f7'); vKamera = new T.PerspectiveCamera(32, 1, .1, 50); vKamera.position.set(0, 1.5, -5.6); vKamera.lookAt(0, 1.02, 0); const g = new T.DirectionalLight('#fff3dd', 2.2); g.position.set(-3, 5, -5); vSahne.add(new T.HemisphereLight('#ffffff', '#a9c4e2', 1.9), g); const y = new T.Mesh(new T.CylinderGeometry(1.35, 1.6, .3, 40), new T.MeshLambertMaterial({ color: '#f6fbff' })); y.position.y = -.17; vSahne.add(y); }
  if (vK) { vSahne.remove(vK); gorunusBirak(vK); } vK = kayakci(gorunus(degis)); vSahne.add(vK); boyutla();
}
export function vitrinCiz(dt) { if (!vK) return; vT += dt; const x = kivrim.value.x, y = kivrim.value.y; kivrim.value.set(0, 0); vK.userData.poz(.35, .2, 0, vT * .5, false); vK.rotation.y = vT * .9; cizici.render(vSahne, vKamera); kivrim.value.set(x, y); }
