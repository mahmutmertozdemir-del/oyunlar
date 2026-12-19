/* oyun.js — Kale Fethi: fizik, sapan, yetenekler, puan, ekranlar. */
'use strict';

const { Engine, Bodies, Body, Composite, Events, Sleeping } = Matter;

const DW = 2240, DH = 1080;
const KAYMA = 280; // kaleler sapandan bu kadar uzağa kayar (levels.js koordinatları 1920 dünyasına göre)
const GY0 = 170, GH = 870; // görünen dikey alan (boş gökyüzünü kırp, sahneyi yakınlaştır)
const SAPAN = { x: 300, y: 755 };
const MAX_CEK = 150, GUC = 0.178, ADIM = 1000 / 60;
const YER_CEKIMI = 0.001 * ADIM * ADIM; // matter: px/adım²
const K_BLOK = 2.5, K_DUSMAN = 4.5;
const MAT = {
  tahta: { hp: 230, yog: 0.0008, puan: 500 },
  tas: { hp: 350, yog: 0.0025, puan: 800 },
  kerpic: { hp: 60, yog: 0.0012, puan: 300 },
  cini: { hp: 26, yog: 0.0010, puan: 400 },
  barut: { hp: 45, yog: 0.0011, puan: 600 },
};

/* ---------- Kayıt ---------- */
let kayit = { yildiz: {}, rekor: {}, gorulen: {} };
try { const k = JSON.parse(localStorage.getItem('kaleFethi.v1')); if (k) kayit = Object.assign(kayit, k); } catch (e) {}
// yeni alanlar (eski kayıtlara da eklenir; başlangıç hediyesi: 100 akçe + her bonustan 1)
if (kayit.akce == null) kayit.akce = 50;
kayit.esya = Object.assign({ top: 1, ok: 1, asker: 1 }, kayit.esya);
kayit.kostum = Object.assign({ sahip: ['sapan_ahsap'], sapan: 'ahsap', asker: {} }, kayit.kostum);
kayit.gizli = kayit.gizli || {};
kayit.gizliOdul = kayit.gizliOdul || {};
kayit.cark = kayit.cark || { son: '' };
kayit.gunluk = kayit.gunluk || { son: '', seri: 0 };
function kaydet() { try { localStorage.setItem('kaleFethi.v1', JSON.stringify(kayit)); } catch (e) {} }
// Test modu: adrese ?test eklenince tüm bölümler (gizliler dahil) açık olur; kayıt değişmez
const TEST_MODU = /[?&]test\b/.test(location.search);
function acikMi(i) {
  if (TEST_MODU) return true;
  const B = TUM_BOLUMLER[i];
  if (B.gizli) return !!kayit.gizli[B.ulke.id];
  return i === 0 || (kayit.yildiz[B.id] || 0) > 0 || (kayit.yildiz[TUM_BOLUMLER[i - 1].id] || 0) > 0;
}

/* ---------- Çarşı kataloğu ---------- */
const ESYALAR = {
  top: { ad: "Sultan'ın Top Ateşi", ikon: '💣', fiyat: 120, aciklama: 'Sultan gökten düşmanın tepesine gülle yağdırır.' },
  ok: { ad: "Paşa'nın Ok Yağmuru", ikon: '🏹', fiyat: 80, aciklama: 'Açıktaki düşmanı vurur, oklar tahtaya saplanıp hasar verir.' },
  asker: { ad: 'Ekstra Yeniçeri', ikon: '➕', fiyat: 60, aciklama: 'Bölüme bir yeniçeri daha katılır. Yenilince de kullanılır.' },
};
const SAPAN_KOSTUM = {
  ahsap: { ad: 'Ahşap Sapan', fiyat: 0 },
  cini: { ad: 'Çini Sapan', fiyat: 250 },
  altin: { ad: 'Altın Sapan', fiyat: 400 },
  lale: { ad: 'Lale Sapan', kaynak: "Gizli bölüm ödülü" },
  gece: { ad: 'Gece Sapanı', kaynak: 'Gizli bölüm ödülü' },
};
const ASKER_KOSTUM = {
  yeniceri_altin: { tip: 'yeniceri', ad: 'Altın Kaftan', renk: '#e8b53a', fiyat: 200 },
  yeniceri_lacivert: { tip: 'yeniceri', ad: 'Lacivert Kaftan', renk: '#2a4a9a', fiyat: 150 },
  akinci_kara: { tip: 'akinci', ad: 'Kara Akıncı', renk: '#34343e', fiyat: 200 },
  azap_yesil: { tip: 'azap', ad: 'Yeşil Azaplar', renk: '#3aa64a', fiyat: 150 },
  humbaraci_kizil: { tip: 'humbaraci', ad: 'Kızıl Humbaracı', renk: '#b01818', fiyat: 200 },
  topcu_tunc: { tip: 'topcu', ad: 'Tunç Topçu', renk: '#c98a3a', fiyat: 250 },
  deli_ak: { tip: 'deli', ad: 'Ak Deli', renk: '#efe8dc', fiyat: 250 },
  lagimci_gece: { tip: 'lagimci', ad: 'Gece Lağımcısı', renk: '#3a3f6a', fiyat: 300 },
};
function kostumUygula() {
  const m = {};
  for (const [tip, k] of Object.entries(kayit.kostum.asker)) if (k && ASKER_KOSTUM[k]) m[tip] = ASKER_KOSTUM[k].renk;
  Cizim.kostumAyarla(m);
  Cizim.sapanStil = kayit.kostum.sapan || 'ahsap';
}
function akceEkle(n) { kayit.akce += n; kaydet(); akceGoster(); }
function gizliBul(id) {
  if (kayit.gizli[id]) return false;
  kayit.gizli[id] = true; kaydet();
  const u = GIZLI.find((x) => x.id === id);
  bildir(`✦ Gizli bölüm bulundu: ${u.ad}!`);
  Ses.zafer();
  return true;
}

/* ---------- Tuval ---------- */
const tuval = document.getElementById('oyun');
const g = tuval.getContext('2d');
let dpr = 1, cw = 0, ch = 0, olcek = 1, ofX = 0, ofY = 0;
let arkaPlan = null;

function boyutla() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cw = Math.floor(innerWidth * dpr); ch = Math.floor(innerHeight * dpr);
  tuval.width = cw; tuval.height = ch;
  olcek = Math.min(cw / DW, ch / GH);
  ofX = (cw - DW * olcek) / 2;
  ofY = (ch - GH * olcek) / 2 - GY0 * olcek;
  arkaPlanHazirla();
}
window.addEventListener('resize', boyutla);

function dunyaKoord(e) {
  const r = tuval.getBoundingClientRect(), T = kamDonusum();
  return { x: ((e.clientX - r.left) * dpr - T.tx) / T.s, y: ((e.clientY - r.top) * dpr - T.ty) / T.s };
}

/* ---------- Kamera: bölüm başında kaleyi gösterir, uçan askeri takip eder, son düşmanda yakınlaşır ---------- */
const kam = { k: 1, x: 0, y: 0, hk: 1, hx: 0, hy: 0, giris: 0 };
let kaleMerkez = { x: 1500, y: 700 }, fetihOdak = null;
function temelMerkez() { return { x: (cw / 2 - ofX) / olcek, y: (ch / 2 - ofY) / olcek }; }
function kamSinirla(k, x, y) {
  // görüntü hiçbir zaman tam görünümün (k = 1) dışına taşmaz: arka plan hep dolu kalır
  const s = olcek * k, yw = cw / s / 2, yh = ch / s / 2;
  const sol = -ofX / olcek, sag = (cw - ofX) / olcek, ust = -ofY / olcek, alt = (ch - ofY) / olcek;
  return { x: Math.min(Math.max(x, sol + yw), sag - yw), y: Math.min(Math.max(y, ust + yh), alt - yh) };
}
function kamDonusum() { const s = olcek * kam.k; return { s, tx: cw / 2 - kam.x * s, ty: ch / 2 - kam.y * s }; }
function kamAyarla(k, x, y) { const c = kamSinirla(k, x, y); kam.k = kam.hk = k; kam.x = kam.hx = c.x; kam.y = kam.hy = c.y; }
function kamHedef() {
  const m = temelMerkez();
  let k = 1, x = m.x, y = m.y;
  if (durum !== 'vitrin') {
    if (kam.giris > 0) { k = 1.5; x = kaleMerkez.x; y = kaleMerkez.y; }
    else if (yavas > 0 && fetihOdak) { k = 1.55; x = fetihOdak.x; y = fetihOdak.y; }
    else if (durum === 'ucus' && aktif && !aktif.plugin.olu && !komutan) {
      const v = aktif.velocity, ap = aktif.position;
      if (!aktif.plugin.carpti) { k = 1.35; x = ap.x + v.x * 10; y = ap.y + v.y * 4; }
      else { k = 1.15; x = (ap.x + kaleMerkez.x) / 2; y = (ap.y + kaleMerkez.y) / 2; }
    }
  }
  const c = kamSinirla(k, x, y);
  kam.hk = k; kam.hx = c.x; kam.hy = c.y;
}
function kamIlerle(dt) {
  const a = 1 - Math.exp(-dt / 1000 * (kam.giris > 0 ? 6 : 3.2));
  kam.k += (kam.hk - kam.k) * a; kam.x += (kam.hx - kam.x) * a; kam.y += (kam.hy - kam.y) * a;
  const c = kamSinirla(kam.k, kam.x, kam.y); kam.x = c.x; kam.y = c.y;
}

/* ---------- Oyun durumu ---------- */
let motor = null, bolumNo = 0, tema = ULKELER[0];
let durum = 'vitrin'; // vitrin | nisan | ucus | bitti
let duraklat = false;
let zaman = 0, puan = 0, kuyruk = [], mermiler = [], aktif = null;
let dusmanSayisi = 0, esikler = [0, 0, 0];
let parcaciklar = [], izler = [], sonIz = [];
let surukle = null, sarsinti = 0;
let ucusSure = 0, sakinSure = 0, zaferAni = 0, silinecek = new Set();
let bulutlar = [];
let oturum = 0; // bölüm her yüklendiğinde artar; eski zamanlayıcılar yeni bölümü bozmasın
let planli = [], oklar = [], komutan = null, bayrakSay = 0, sonKazanc = '';
const SU_Y = ZEMIN - 50; // hendeklerdeki su yüzeyi
let hendekler = [], bayrakY = ZEMIN - 260;
let yavas = 0, ovgu = null, fetih = null, atisPuan = 0, atisSeviye = 0, kirilanlar = [], sonGumbur = 0, adimSay = 0;
const OVGULER = [[12000, 'İyi Atış!'], [25000, 'Harika!'], [45000, 'Muhteşem!'], [70000, 'Destansı!']];

function bolumYukle(no, vitrin = false) {
  bolumNo = no;
  oturum++;
  const kayitB = TUM_BOLUMLER[no];
  tema = kayitB.ulke;
  motor = Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 });
  const zemin = Bodies.rectangle(DW / 2, ZEMIN + 150, DW * 4, 300, { isStatic: true, friction: 1, plugin: { tur: 'zemin' } });
  Composite.add(motor.world, zemin);

  const kur = new Kurucu();
  kayitB.bolum.kur(kur);
  // zorluk: her ülkenin son iki bölümünde en tepedeki düşman(lar) zırhlı
  if (!kayitB.gizli && kayitB.bi >= 3) {
    const dus = kur.parcalar.filter((p) => p.k === 'dusman' && !p.zirhli).sort((a, b) => a.yb - b.yb);
    dus.slice(0, kayitB.bi - 2).forEach((p) => { p.zirhli = true; });
  }
  let blokPuan = 0;
  dusmanSayisi = 0;
  hendekler = [];
  for (const p of kur.parcalar) {
    p.x += KAYMA;
    if (p.k === 'hendek') { hendekler.push({ x0: p.x0 + KAYMA, x1: p.x1 + KAYMA }); continue; }
    let b;
    if (p.k === 'blok') {
      const m = MAT[p.mat];
      const ops = { density: m.yog, friction: 0.9, frictionStatic: 1.2, restitution: 0.04, plugin: { tur: 'blok', mat: p.mat, sekil: p.sekil, w: p.w, h: p.h, hp: m.hp * (p.w * p.h > 9000 ? 1.4 : 1), puan: m.puan } };
      if (p.sekil === 'daire') { ops.friction = 0.5; ops.frictionStatic = 0.6; ops.restitution = 0.1; ops.density = m.yog * 1.2; }
      b = p.sekil === 'cati' ? Bodies.trapezoid(p.x, p.yb - p.h / 2, p.w, p.h, 0.8, ops)
        : p.sekil === 'daire' ? Bodies.circle(p.x, p.yb - p.h / 2, p.w / 2, ops)
        : Bodies.rectangle(p.x, p.yb - p.h / 2, p.w, p.h, ops);
      Body.translate(b, { x: 0, y: p.yb - b.bounds.max.y });
      b.plugin.maxHp = b.plugin.hp;
      blokPuan += m.puan;
    } else if (p.k === 'dusman') {
      // sonraki ülkelerde düşmanlar daha dayanıklı
      const hp = (p.zirhli ? 110 : 50) * (kayitB.gizli ? 1.3 : 1 + kayitB.ui * 0.1 + kayitB.bi * 0.04);
      b = Bodies.circle(p.x, p.yb - p.r, p.r, { density: 0.0008, friction: 0.8, restitution: 0.1, plugin: { tur: 'dusman', r: p.r, hp, maxHp: hp, zirhli: p.zirhli, acik: -9 } });
      dusmanSayisi++;
    } else if (p.k === 'tepe') {
      b = Bodies.rectangle(p.x, ZEMIN - p.h / 2, p.w, p.h, { isStatic: true, friction: 1, plugin: { tur: 'tepe', w: p.w, h: p.h } });
    }
    Composite.add(motor.world, b);
    if (!b.isStatic) Sleeping.set(b, true); // kale vurulana kadar sapasağlam dursun
  }
  Events.on(motor, 'collisionStart', carpisma);

  let x0 = Infinity, x1 = -Infinity, y0 = Infinity;
  for (const b of Composite.allBodies(motor.world)) {
    if (b.isStatic) continue;
    x0 = Math.min(x0, b.bounds.min.x); x1 = Math.max(x1, b.bounds.max.x); y0 = Math.min(y0, b.bounds.min.y);
  }
  kaleMerkez = isFinite(x0) ? { x: (x0 + x1) / 2, y: (y0 + ZEMIN) / 2 } : { x: 1500, y: 700 };
  // düşman sancağı (x = DW - 120, bez sağa açılır) arkadaki kalelerin üstünde dalgalansın
  bayrakY = ZEMIN - 260;
  for (const b of Composite.allBodies(motor.world)) {
    if (b.plugin.tur !== 'blok' && b.plugin.tur !== 'dusman' && b.plugin.tur !== 'tepe') continue;
    if (b.bounds.max.x > DW - 140 && b.bounds.min.x < DW) bayrakY = Math.min(bayrakY, b.bounds.min.y - 115);
  }
  bayrakY = Math.max(150, bayrakY);
  yavas = 0; ovgu = null; fetih = null; fetihOdak = null; atisPuan = 0; atisSeviye = 0; kirilanlar = []; sonGumbur = 0;
  if (vitrin) { kam.giris = 0; const m = temelMerkez(); kamAyarla(1, m.x, m.y); }
  else { kam.giris = 1.6; kamAyarla(1.5, kaleMerkez.x, kaleMerkez.y); }

  const temel = dusmanSayisi * 5000;
  esikler = [1, temel + blokPuan * 0.4, temel + blokPuan * 0.7 + 10000];
  kuyruk = [...kayitB.bolum.askerler];
  if (!kayitB.gizli && kuyruk.length >= 6) kuyruk.pop(); // kalabalık son bölümlerde bir asker eksik
  mermiler = []; aktif = null; parcaciklar = []; izler = []; sonIz = []; silinecek.clear();
  zaman = 0; puan = 0; ucusSure = 0; sakinSure = 0; zaferAni = 0; sarsinti = 0;
  planli = []; oklar = []; komutan = null; bayrakSay = 0;
  bulutlar = Array.from({ length: 6 }, (_, i) => ({ x: (i * 420 + Math.random() * 200) % 2400 - 200, y: 90 + Math.random() * 260, s: 0.7 + Math.random() * 0.7, h: 6 + Math.random() * 10 }));
  durum = vitrin ? 'vitrin' : 'nisan';
  duraklat = false;
  arkaPlanHazirla();
  puanGoster();
  if (!vitrin) {
    $('#bolumAdi').textContent = kayitB.gizli ? `✦ Gizli · ${kayitB.bolum.ad}` : `${tema.ad} ${kayitB.bi + 1} · ${kayitB.bolum.ad}`;
    bonusGuncelle();
    yeniAskerTanit();
  }
}

/* ---------- Çarpışma ve hasar ---------- */
function carpisma(e) {
  if (zaman < 0.5) return;
  for (const pair of e.pairs) {
    const a = pair.bodyA, b = pair.bodyB, n = pair.collision.normal;
    const dvx = a.velocity.x - b.velocity.x, dvy = a.velocity.y - b.velocity.y;
    const rv = Math.abs(dvx * n.x + dvy * n.y);
    // düşman için sıyırma darbesi de sayılır (tahta yan yatarak çarpınca)
    const rvDusman = Math.max(rv, 0.6 * Math.hypot(dvx, dvy));
    if (rv < 1 && rvDusman < 0.8) continue;
    const ma = a.isStatic ? Infinity : a.mass, mb = b.isStatic ? Infinity : b.mass;
    const indirgenmis = !isFinite(ma) ? mb : !isFinite(mb) ? ma : (ma * mb) / (ma + mb);
    const darbe = rv * indirgenmis;
    for (const [x, y] of [[a, b], [b, a]]) {
      if (x.plugin.tur === 'mermi' && !y.isStatic) x.plugin.carpti = true;
      if (x.plugin.tur === 'mermi' && y.plugin.tur !== 'mermi') {
        x.plugin.carpti = true;
        if (x.plugin.tip === 'humbaraci' && !x.plugin.patlamaAni) x.plugin.patlamaAni = zaman + 1.8;
        if (x.plugin.tip === 'gulle' && !x.plugin.patlamaAni) x.plugin.patlamaAni = zaman + 0.05;
        if (x.plugin.lagimBekle && !x.plugin.lagimAni) x.plugin.lagimAni = zaman + 0.05;
      }
      if (x.plugin.tur === 'dusman') {
        // düşman hafif: hasarı çarpan cismin ağırlığı belirler (üst sınırlı)
        const m = y.isStatic ? 3 : Math.min(y.mass, 3);
        hasar(x, rvDusman * m, y);
      } else if (rv >= 1) hasar(x, darbe, y);
    }
    const mat = a.plugin.mat || b.plugin.mat;
    if (darbe > 4) Ses.vurus(mat || 'tahta', darbe);
    if (darbe > 30 && (a.plugin.tur === 'mermi' || b.plugin.tur === 'mermi')) sarsinti = Math.max(sarsinti, Math.min(12, darbe / 5));
  }
}

function hasar(body, darbe, diger) {
  const p = body.plugin;
  if (!p || p.olu) return;
  if (p.tur === 'blok') {
    let d = darbe * K_BLOK;
    const t = diger.plugin.tur === 'mermi' ? diger.plugin.tip : null;
    if (t === 'akinci' && p.mat === 'tahta') d *= 2;
    if (t === 'topcu' && p.mat === 'tas') d *= 1.7;
    if (t === 'azap' && (p.mat === 'kerpic' || p.mat === 'cini')) d *= 2;
    if (t === 'deli') d *= 1.3;
    p.hp -= d;
    if (p.hp <= 0) blokKir(body);
  } else if (p.tur === 'dusman') {
    const d = darbe * K_DUSMAN;
    if (d < 3) return;
    p.hp -= d;
    p.acik = zaman;
    if (p.hp <= 0) dusmanOldur(body);
  }
}

/* Ezilme: düşmanın üstüne yığılan bloklar her adımda ağırlıkları kadar hasar verir */
function ezilme() {
  if (zaman < 0.5) return;
  for (const pair of motor.pairs.list) {
    if (!pair.isActive) continue;
    for (const [d, ust] of [[pair.bodyA, pair.bodyB], [pair.bodyB, pair.bodyA]]) {
      if (d.plugin.tur !== 'dusman' || d.plugin.olu || ust.isStatic || ust.plugin.olu) continue;
      if (ust.plugin.tur !== 'blok' && ust.plugin.tur !== 'mermi') continue;
      if (ust.position.y > d.position.y - d.plugin.r * 0.35) continue; // yalnızca üstten bastıranlar
      const p = d.plugin;
      p.hp -= ust.mass * 0.14;
      if (d.isSleeping) Sleeping.set(d, false); // ezilirken uykuya dalıp kurtulmasın
      if (zaman - p.acik > 0.4) p.acik = zaman;
      if (p.hp <= 0) dusmanOldur(d);
    }
  }
}

/* Havada kalma önlemi: altı boşalan uyuyan cisim uyandırılır, düşer.
 * (Kaleler vurulana kadar uyur; desteği kayınca/kırılınca üstündekiler havada asılı kalıyordu.) */
function destekKontrol() {
  const hepsi = Composite.allBodies(motor.world).filter((b) => !b.plugin.olu);
  for (const b of hepsi) {
    if (b.isStatic || !b.isSleeping) continue;
    const bb = b.bounds, w = bb.max.x - bb.min.x, y = bb.max.y + 4;
    const aday = hepsi.filter((o) => o !== b && o.bounds.min.x <= bb.max.x && o.bounds.max.x >= bb.min.x && o.bounds.min.y <= y && o.bounds.max.y >= y);
    let destek = false;
    for (let i = 0; i <= 6 && !destek; i++) if (Matter.Query.point(aday, { x: bb.min.x + 3 + ((w - 6) * i) / 6, y }).length) destek = true;
    if (!destek) Sleeping.set(b, false);
  }
}

function etrafiUyandir(x, y, r) {
  for (const b of Composite.allBodies(motor.world)) {
    if (!b.isStatic && b.isSleeping && Math.hypot(b.position.x - x, b.position.y - y) < r) Sleeping.set(b, false);
  }
}

function sil(body) {
  if (body.plugin.olu) return;
  body.plugin.olu = true;
  silinecek.add(body);
}

function blokKir(body) {
  const p = body.plugin;
  sil(body);
  puanEkle(p.puan, body.position.x, body.position.y, '#fff');
  const C = Cizim.MAT_RENK[p.mat];
  for (let i = 0; i < 10; i++) parcacik('kirik', body.position.x + (Math.random() - 0.5) * p.w * 0.8, body.position.y + (Math.random() - 0.5) * p.h * 0.8, { renk: i % 2 ? C.dolgu : C.kenar });
  for (let i = 0; i < 3; i++) parcacik('toz', body.position.x, body.position.y, {});
  Ses.kirildi(p.mat);
  kirilanlar = kirilanlar.filter((t) => zaman - t < 0.6); kirilanlar.push(zaman);
  if (kirilanlar.length >= 5 && zaman - sonGumbur > 1.2) { sonGumbur = zaman; Ses.gumbur(Math.min(1, kirilanlar.length / 10)); sarsinti = Math.max(sarsinti, 12); }
  if (p.mat === 'barut') {
    const x = body.position.x, y = body.position.y;
    planli.push({ t: zaman + 0.07, f: () => patlat(x, y, 230) });
  } else if (p.mat === 'tas' && p.w * p.h > 5000) sarsinti = Math.max(sarsinti, 6);
}

function dusmanOldur(body) {
  if (body.plugin.olu) return;
  sil(body);
  dusmanSayisi--;
  if (dusmanSayisi === 0 && durum !== 'vitrin') { yavas = 950; fetihOdak = { x: body.position.x, y: body.position.y - 40 }; }
  puanEkle(5000, body.position.x, body.position.y - 30, '#ffd54a', true);
  for (let i = 0; i < 6; i++) parcacik('toz', body.position.x, body.position.y, { buyuk: true });
  Ses.dusmanOldu();
}

/* Hendeğe düşen: düşman boğulur, blok batar (fıçı suda söner, patlamaz) */
function batir(b) {
  const x = b.position.x;
  for (let i = 0; i < 16; i++) parcacik('su', x + (Math.random() - 0.5) * 50, SU_Y, {});
  Ses.su();
  if (b.plugin.tur === 'dusman') dusmanOldur(b);
  else if (b.plugin.tur === 'blok') { sil(b); puanEkle(b.plugin.puan, x, SU_Y - 30, '#bfe8ff'); }
  else sil(b);
}

function puanEkle(n, x, y, renk, buyuk = false) {
  puan += n;
  if (durum === 'ucus') {
    atisPuan += n;
    let sv = 0; OVGULER.forEach(([e], i) => { if (atisPuan >= e) sv = i + 1; });
    if (sv > atisSeviye) { atisSeviye = sv; ovgu = { metin: OVGULER[sv - 1][1], bas: performance.now(), sv }; Ses.ovgu(sv - 1); }
  }
  parcaciklar.push({ tur: 'yazi', x, y, vy: -1.2, omur: 1.4, max: 1.4, metin: n.toLocaleString('tr-TR'), renk, buyuk });
  puanGoster();
}

function parcacik(tur, x, y, o) {
  const a = Math.random() * Math.PI * 2, s = Math.random();
  if (tur === 'kirik') parcaciklar.push({ tur, x, y, vx: Math.cos(a) * (2 + s * 5), vy: Math.sin(a) * (2 + s * 5) - 3, don: (Math.random() - 0.5) * 0.4, aci: a, omur: 1.2, max: 1.2, renk: o.renk, boy: 6 + Math.random() * 10 });
  else if (tur === 'toz') parcaciklar.push({ tur, x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 30, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 1.2 - 0.4, omur: 0.8, max: 0.8, r: (o.buyuk ? 28 : 18) + Math.random() * 14 });
  else if (tur === 'ates') parcaciklar.push({ tur, x, y, vx: Math.cos(a) * (3 + s * 10), vy: Math.sin(a) * (3 + s * 10), omur: 0.6, max: 0.6, r: 10 + Math.random() * 18 });
  else if (tur === 'su') parcaciklar.push({ tur, x, y, vx: (Math.random() - 0.5) * 6, vy: -5 - Math.random() * 7, omur: 0.9, max: 0.9, r: 4 + Math.random() * 6 });
  else if (tur === 'kivilcim') parcaciklar.push({ tur, x, y, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, omur: 0.4, max: 0.4, r: 5 });
}

/* ---------- Fırlatma ve yetenekler ---------- */
function mermiYap(tip, x, y, r = ASKERLER[tip].r, yog = ASKERLER[tip].yogunluk) {
  const b = Bodies.circle(x, y, r, { density: yog, friction: 0.6, restitution: 0.25, frictionAir: 0.002, plugin: { tur: 'mermi', tip, r, gucKullanildi: false, carpti: false } });
  Composite.add(motor.world, b);
  mermiler.push(b);
  return b;
}

function firlat(dx, dy) {
  const tip = kuyruk.shift();
  const b = mermiYap(tip, SAPAN.x + dx, SAPAN.y + dy);
  Body.setVelocity(b, { x: -dx * GUC, y: -dy * GUC });
  Body.setAngularVelocity(b, 0.05);
  aktif = b; durum = 'ucus'; ucusSure = 0; sakinSure = 0; atisPuan = 0; atisSeviye = 0;
  if (izler.length) sonIz = izler; izler = [];
  Ses.firlat();
}

function gucKullan() {
  const b = aktif;
  if (!b || b.plugin.olu || b.plugin.gucKullanildi) return;
  const guc = ASKERLER[b.plugin.tip].guc;
  if (!guc) return;
  if (guc !== 'patla' && guc !== 'lagim' && b.plugin.carpti) return;
  b.plugin.gucKullanildi = true;
  const v = b.velocity, hiz = Math.hypot(v.x, v.y) || 1;
  Ses.guc();
  for (let i = 0; i < 8; i++) parcacik('kivilcim', b.position.x, b.position.y, {});
  if (guc === 'atil') {
    const yeni = Math.max(26, hiz * 1.8);
    Body.setVelocity(b, { x: (v.x / hiz) * yeni, y: (v.y / hiz) * yeni });
  } else if (guc === 'bolun') {
    sil(b);
    const aci = Math.atan2(v.y, v.x);
    let orta = null;
    for (const d of [-0.2, 0, 0.2]) {
      const m = mermiYap('azap', b.position.x + Math.cos(aci + Math.PI / 2) * d * 120, b.position.y + Math.sin(aci + Math.PI / 2) * d * 120, 20, 0.003);
      m.plugin.gucKullanildi = true;
      Body.setVelocity(m, { x: Math.cos(aci + d) * hiz, y: Math.sin(aci + d) * hiz });
      if (d === 0) orta = m;
    }
    aktif = orta;
  } else if (guc === 'patla') {
    patlat(b.position.x, b.position.y, 240);
    sil(b);
  } else if (guc === 'buyu') {
    Body.scale(b, 1.75, 1.75);
    b.plugin.r *= 1.75;
    sarsinti = 8;
    for (let i = 0; i < 6; i++) parcacik('toz', b.position.x, b.position.y, { buyuk: true });
  } else if (guc === 'lagim') {
    if (b.plugin.carpti) { lagimPatlat(b.position.x); sil(b); }
    else { b.plugin.lagimBekle = true; Body.setVelocity(b, { x: v.x * 0.3, y: 26 }); }
  } else if (guc === 'cok') {
    Body.setDensity(b, ASKERLER.topcu.yogunluk * 2.5);
    Body.setVelocity(b, { x: v.x * 0.25, y: 30 });
  }
}

function patlat(x, y, R) {
  Ses.patlama();
  sarsinti = 18;
  for (let i = 0; i < 22; i++) parcacik('ates', x, y, {});
  for (let i = 0; i < 8; i++) parcacik('toz', x, y, { buyuk: true });
  etrafiUyandir(x, y, R * 1.5);
  for (const b of Composite.allBodies(motor.world)) {
    if (b.isStatic || b.plugin.olu || b.plugin.tur === 'mermi') continue;
    const dx = b.position.x - x, dy = b.position.y - y, d = Math.hypot(dx, dy);
    if (d > R) continue;
    const f = 1 - d / R, nx = dx / (d || 1), ny = dy / (d || 1);
    const itme = (17 * f) / Math.sqrt(Math.max(1, b.mass / 3));
    Body.setVelocity(b, { x: b.velocity.x + nx * itme, y: b.velocity.y + ny * itme - 2 * f });
    Body.setAngularVelocity(b, b.angularVelocity + (Math.random() - 0.5) * 0.2 * f);
    if (b.plugin.tur === 'blok') { b.plugin.hp -= 260 * f; if (b.plugin.hp <= 0) blokKir(b); }
    else if (b.plugin.tur === 'dusman') { b.plugin.hp -= 220 * f; b.plugin.acik = zaman; if (b.plugin.hp <= 0) dusmanOldur(b); }
  }
}

/* Lağım: yerin altından sarsıntı dalgası, yatayda geniş alanı havaya kaldırır */
function lagimPatlat(x) {
  const R = 340;
  Ses.patlama();
  sarsinti = 26;
  for (let i = 0; i < 14; i++) parcacik('toz', x + (Math.random() - 0.5) * R * 1.6, ZEMIN - 10, { buyuk: true });
  for (let i = 0; i < 18; i++) parcacik('kirik', x + (Math.random() - 0.5) * R, ZEMIN - 5, { renk: i % 2 ? tema.toprak : '#5a3a1a' });
  for (let i = 0; i < 8; i++) parcacik('ates', x, ZEMIN - 20, {});
  etrafiUyandir(x, ZEMIN - 200, R * 1.6);
  for (const b of Composite.allBodies(motor.world)) {
    if (b.isStatic || b.plugin.olu || b.plugin.tur === 'mermi') continue;
    const dx = b.position.x - x, d = Math.abs(dx);
    if (d > R) continue;
    const f = 1 - d / R;
    const itme = (16 * f) / Math.sqrt(Math.max(1, b.mass / 3));
    Body.setVelocity(b, { x: b.velocity.x + Math.sign(dx || 1) * 3 * f, y: b.velocity.y - itme });
    Body.setAngularVelocity(b, b.angularVelocity + (Math.random() - 0.5) * 0.25 * f);
    if (b.plugin.tur === 'blok') { b.plugin.hp -= 180 * f; if (b.plugin.hp <= 0) blokKir(b); }
    else if (b.plugin.tur === 'dusman') { b.plugin.hp -= 120 * f; b.plugin.acik = zaman; if (b.plugin.hp <= 0) dusmanOldur(b); }
  }
}

/* ---------- Bonuslar: Sultan'ın Top Ateşi, Paşa'nın Ok Yağmuru, Ekstra Yeniçeri ---------- */
function canliDusmanlar() { return Composite.allBodies(motor.world).filter((b) => b.plugin.tur === 'dusman' && !b.plugin.olu); }
function bonusBaslat(tur) {
  komutan = { tur, bas: zaman };
  durum = 'ucus'; aktif = null; ucusSure = 0; sakinSure = 0; atisPuan = 0; atisSeviye = 0;
  if (izler.length) sonIz = izler; izler = [];
  Ses.guc();
}
function bonusKullan(tur) {
  if (!motor || duraklat) return false;
  if (tur === 'asker') {
    if (kayit.esya.asker <= 0 || durum !== 'nisan') return bonusYok(tur);
    kayit.esya.asker--; kaydet();
    kuyruk.push('yeniceri');
    Ses.yildiz(1);
    bonusGuncelle();
    return true;
  }
  if (durum !== 'nisan' || !kuyruk.length) return false;
  if (kayit.esya[tur] <= 0) return bonusYok(tur);
  kayit.esya[tur]--; kaydet();
  const hedef = canliDusmanlar();
  bonusBaslat(tur === 'top' ? 'sultan' : 'pasa');
  if (tur === 'top') {
    for (let i = 0; i < 7; i++) {
      const h = hedef.length ? hedef[i % hedef.length] : null;
      const x = h ? h.position.x + (Math.random() - 0.5) * 90 : KAYMA + 1150 + Math.random() * 700;
      planli.push({ t: zaman + 0.9 + i * 0.3, f: () => gulleAt(x) });
    }
  } else {
    let n = 0;
    for (const h of hedef) for (let k = 0; k < 3; k++) planli.push({ t: zaman + 0.8 + (n++) * 0.08, f: () => okAt(h) });
    for (let k = 0; k < 8; k++) planli.push({ t: zaman + 0.8 + Math.random() * 1.2, f: () => okAt(null) });
  }
  bonusGuncelle();
  return true;
}
function bonusYok(tur) { bildir(`${ESYALAR[tur].ad} kalmadı. Çarşı'dan ya da Çark-ı Felek'ten alabilirsin.`); return false; }
function gulleAt(x) {
  const r = 24;
  const b = Bodies.circle(x - 260, 110, r, { density: 0.006, friction: 0.5, restitution: 0.1, plugin: { tur: 'mermi', tip: 'gulle', r, gucKullanildi: false, carpti: false, patlamaR: 150 } });
  Composite.add(motor.world, b);
  mermiler.push(b);
  Body.setVelocity(b, { x: 7.7, y: 16 });
  Ses.firlat();
}
function okAt(h) {
  const sx = 420 + Math.random() * 260, sy = 120 + Math.random() * 60;
  const tx = h ? h.position.x : KAYMA + 1100 + Math.random() * 750;
  const ty = h ? h.position.y : ZEMIN - 10;
  oklar.push({ sx, sy, tx, ty, h, u: 0, x: sx, y: sy, aci: 0, sure: 0.8 + Math.random() * 0.25 });
  if (Math.random() < 0.3) Ses.ger();
}
/* Ok yolundaki ilk cisme saplanır: düşmansa öldürür, bloksa hasar verir, delip geçmez */
const OK_HASAR = { tahta: 45, kerpic: 35, tas: 8, cini: 40, barut: 60 };
function okSaplan(o, x, y, b) {
  o.bitti = true;
  parcacik('kivilcim', x, y, {});
  parcaciklar.push({ tur: 'saplanan', x, y, vx: 0, vy: 0, aci: o.aci, omur: b && b.plugin.tur === 'blok' ? 2 : 1.2, max: 2 });
  if (!b || b.plugin.olu) return;
  if (b.plugin.tur === 'dusman') {
    if (b.isSleeping) Sleeping.set(b, false);
    b.plugin.acik = zaman;
    Ses.vurus('tahta', 6);
    dusmanOldur(b);
  } else if (b.plugin.tur === 'blok') {
    b.plugin.hp -= OK_HASAR[b.plugin.mat] || 20;
    Ses.vurus(b.plugin.mat, 5);
    if (b.plugin.hp <= 0) blokKir(b);
  }
}
function oklariIlerlet() {
  let cisimler = null;
  for (const o of oklar) {
    if (o.h && !o.h.plugin.olu) { o.tx = o.h.position.x; o.ty = o.h.position.y; }
    o.u = Math.min(1, o.u + ADIM / 1000 / o.sure);
    const nx = o.sx + (o.tx - o.sx) * o.u, ny = o.sy + (o.ty - o.sy) * o.u - 260 * Math.sin(Math.PI * o.u);
    o.aci = Math.atan2(ny - o.y, nx - o.x);
    if (!cisimler) cisimler = Composite.allBodies(motor.world).filter((b) => !b.plugin.olu && b.plugin.tur !== 'mermi');
    // eski konumdan yenisine küçük adımlarla ilerle, ilk değdiği cisimde dur
    const px = o.x, py = o.y, uz = Math.hypot(nx - px, ny - py), n = Math.max(1, Math.ceil(uz / 6));
    for (let k = 1; k <= n && !o.bitti; k++) {
      const x = px + ((nx - px) * k) / n, y = py + ((ny - py) * k) / n;
      if (y >= ZEMIN) { okSaplan(o, x, ZEMIN, null); break; }
      const vur = Matter.Query.point(cisimler, { x, y });
      if (vur.length) {
        const b = vur.find((c) => c.plugin.tur === 'dusman') || vur[0];
        okSaplan(o, x, y, b.plugin.tur === 'zemin' || b.plugin.tur === 'tepe' ? null : b);
      }
    }
    if (o.bitti) continue;
    o.x = nx; o.y = ny;
    if (o.u >= 1) okSaplan(o, o.x, o.y, null);
  }
  oklar = oklar.filter((o) => !o.bitti);
}

/* ---------- Mantık adımı ---------- */
function adim() {
  zaman += ADIM / 1000;
  // silinecekleri kaldır, etrafı uyandır
  if (silinecek.size) {
    for (const b of silinecek) {
      Composite.remove(motor.world, b);
      etrafiUyandir(b.position.x, b.position.y, 320);
      if (b.plugin.tur === 'mermi') mermiler = mermiler.filter((m) => m !== b);
      if (b === aktif) aktif = null;
    }
    silinecek.clear();
  }
  Engine.update(motor, ADIM);
  ezilme();
  if (++adimSay % 6 === 0 && zaman > 0.3) destekKontrol();

  for (const b of Composite.allBodies(motor.world)) {
    if (b.isStatic || b.plugin.olu) continue;
    if (b.position.y > DH + 300 || b.position.x < -500 || b.position.x > DW + 500) {
      if (b.plugin.tur === 'dusman') dusmanOldur(b); else sil(b);
    }
    if (hendekler.length && b.position.y > SU_Y + 6 && !b.plugin.olu && hendekler.some((h) => b.position.x > h.x0 && b.position.x < h.x1)) batir(b);
    if (b.plugin.tur === 'mermi' && b.plugin.patlamaAni && !b.plugin.gucKullanildi && zaman >= b.plugin.patlamaAni) {
      b.plugin.gucKullanildi = true;
      patlat(b.position.x, b.position.y, b.plugin.patlamaR || 220);
      sil(b);
    }
    if (b.plugin.tur === 'mermi' && b.plugin.lagimAni && !b.plugin.lagimBitti && zaman >= b.plugin.lagimAni) {
      b.plugin.lagimBitti = true;
      lagimPatlat(b.position.x);
      sil(b);
    }
  }

  // bonus: zamanlanmış atışlar ve oklar
  if (planli.length) { const hazir = planli.filter((p) => zaman >= p.t); planli = planli.filter((p) => zaman < p.t); hazir.forEach((p) => p.f()); }
  oklariIlerlet();
  if (komutan && zaman - komutan.bas > 2.8) komutan = null;

  // iz noktaları
  if (aktif && !aktif.plugin.carpti && Math.round(zaman * 60) % 3 === 0) izler.push({ x: aktif.position.x, y: aktif.position.y });

  if (durum === 'ucus' || (durum === 'nisan' && dusmanSayisi === 0)) {
    ucusSure += ADIM;
    let hareket = false;
    for (const b of Composite.allBodies(motor.world)) {
      if (b.isStatic || b.isSleeping || b.plugin.olu) continue;
      if (b.speed > 0.35 || Math.abs(b.angularVelocity) > 0.02) { hareket = true; break; }
    }
    const bekleyenPatlama = mermiler.some((m) => (m.plugin.patlamaAni && !m.plugin.gucKullanildi) || (m.plugin.lagimBekle && !m.plugin.lagimBitti)) || planli.length > 0 || oklar.length > 0;
    sakinSure = hareket || bekleyenPatlama ? 0 : sakinSure + ADIM;

    if (dusmanSayisi <= 0) {
      if (!zaferAni) zaferAni = zaman;
      if ((sakinSure > 500 && zaman - zaferAni > 1) || zaman - zaferAni > 4) kazandi();
    } else if ((sakinSure > 800 && ucusSure > 1200) || ucusSure > 14000) {
      turBitti();
    }
  }

  // parçacıklar
  for (const p of parcaciklar) {
    p.omur -= ADIM / 1000;
    if (p.tur === 'su') { p.vy += 0.4; p.x += p.vx; p.y += p.vy; }
    else if (p.tur === 'kirik') { p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.aci += p.don; }
    else if (p.tur === 'konfeti') { p.vy = Math.min(p.vy + 0.18, 3.2); p.vx *= 0.98; p.x += p.vx + Math.sin(p.omur * 6 + p.aci) * 0.8; p.y += p.vy; p.aci += p.don; }
    else if (p.tur === 'yazi') { p.y += p.vy; }
    else { p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy *= 0.94; }
  }
  parcaciklar = parcaciklar.filter((p) => p.omur > 0);
  for (const b of bulutlar) { b.x += b.h * 0.006; if (b.x > DW + 400) b.x = -400; }
  if (sarsinti > 0) sarsinti *= 0.88;
  if (sarsinti < 0.3) sarsinti = 0;
}

function turBitti() {
  for (const m of mermiler) { for (let i = 0; i < 4; i++) parcacik('toz', m.position.x, m.position.y, {}); sil(m); }
  aktif = null;
  if (kuyruk.length) { durum = 'nisan'; ucusSure = 0; }
  else { durum = 'bitti'; const o = oturum; setTimeout(() => { if (o === oturum) sonucGoster(false); }, 700); Ses.yenilgi(); }
}

function kazandi() {
  durum = 'bitti';
  const kalan = kuyruk.length, o = oturum;
  fetih = { bas: zaman, kalan };
  Ses.ovgu(2);
  for (let i = 0; i < 70; i++) konfeti(kaleMerkez.x + (Math.random() - 0.5) * 700, 150 + Math.random() * 200);
  kuyruk.forEach((t, i) => setTimeout(() => {
    if (o !== oturum) return;
    const x = 222 - i * 70;
    puanEkle(10000, x, ZEMIN - 80, '#ffd54a', true);
    for (let k = 0; k < 10; k++) parcacik('kivilcim', x, ZEMIN - 40, {});
    for (let k = 0; k < 8; k++) konfeti(x, ZEMIN - 60);
    kuyruk.shift();
    Ses.yildiz(i % 3);
  }, 900 + i * 380));
  setTimeout(() => {
    if (o !== oturum) return;
    const B = TUM_BOLUMLER[bolumNo], id = B.id;
    const y = 1 + (puan >= esikler[1] ? 1 : 0) + (puan >= esikler[2] ? 1 : 0);
    const eskiY = kayit.yildiz[id] || 0;
    // akçe: ilk fetih 10, her yeni yıldız 3, tekrar oynayınca 0 (asıl kaynak: günlük giriş ödülü)
    let kazanc = (eskiY ? 0 : 10) + 3 * Math.max(0, y - eskiY);
    const notlar = [];
    if (B.gizli && !kayit.gizliOdul[B.ulke.id]) {
      kayit.gizliOdul[B.ulke.id] = true;
      const o = B.ulke.odul;
      if (o.akce) kazanc += o.akce;
      if (o.sapan && !kayit.kostum.sahip.includes('sapan_' + o.sapan)) { kayit.kostum.sahip.push('sapan_' + o.sapan); notlar.push(`Ödül: ${SAPAN_KOSTUM[o.sapan].ad}! (Çarşı › Sapanlar)`); }
    }
    kayit.akce += kazanc;
    sonKazanc = (kazanc ? `+${kazanc} akçe` : 'Tekrar oynayışta akçe yok, günlük ödülünü almayı unutma') + (notlar.length ? ' · ' + notlar.join(' ') : '');
    kayit.yildiz[id] = Math.max(kayit.yildiz[id] || 0, y);
    const yeniRekor = puan > (kayit.rekor[id] || 0);
    kayit.rekor[id] = Math.max(kayit.rekor[id] || 0, puan);
    kaydet();
    Ses.zafer();
    sonucGoster(true, y, yeniRekor);
  }, 1700 + kalan * 380);
}
function konfeti(x, y) {
  const R = ['#d8262a', '#ffd54a', '#ffffff', '#2fa7b8', '#f06aa8'];
  parcaciklar.push({ tur: 'konfeti', x, y, vx: (Math.random() - 0.5) * 9, vy: -4 - Math.random() * 7, aci: Math.random() * 6, don: (Math.random() - 0.5) * 0.5, omur: 2.6, max: 2.6, renk: R[(Math.random() * R.length) | 0], boy: 9 + Math.random() * 8 });
}

/* ---------- Çizim ---------- */
function arkaPlanHazirla() {
  if (!cw) return;
  arkaPlan = arkaPlan || document.createElement('canvas');
  arkaPlan.width = cw; arkaPlan.height = ch;
  const a = arkaPlan.getContext('2d');
  const grd = a.createLinearGradient(0, 0, 0, ofY + ZEMIN * olcek);
  grd.addColorStop(0, tema.gok[0]); grd.addColorStop(1, tema.gok[1]);
  a.fillStyle = grd; a.fillRect(0, 0, cw, ch);
  a.setTransform(olcek, 0, 0, olcek, ofX, ofY);
  const sol = -ofX / olcek, sag = (cw - ofX) / olcek, alt = (ch - ofY) / olcek;
  if (tema.gece) Cizim.geceGokyuzu(a, sol, sag);
  Cizim.manzara(a, tema, sol, sag, alt + 10);
  Cizim.cadir(a, 120);
}

function ciz() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  const T = kamDonusum();
  const sx = sarsinti ? (Math.random() - 0.5) * sarsinti : 0, sy = sarsinti ? (Math.random() - 0.5) * sarsinti : 0;
  if (arkaPlan) {
    // arka plan k = 1 görünümü için çizildi; kameraya göre ölçekle
    const bx = T.tx - ofX * kam.k + sx * T.s, by = T.ty - ofY * kam.k + sy * T.s;
    g.fillStyle = tema.gok[0]; g.fillRect(0, 0, cw, ch);
    g.drawImage(arkaPlan, bx, by, cw * kam.k, ch * kam.k);
  } else { g.fillStyle = '#8fb8de'; g.fillRect(0, 0, cw, ch); }
  g.setTransform(T.s, 0, 0, T.s, T.tx + sx * T.s, T.ty + sy * T.s);
  for (const b of bulutlar) Cizim.bulut(g, b.x, b.y, b.s * 0.9);
  Cizim.bayrak(g, 40, ZEMIN - 300, ['#d8262a'], true, zaman);
  // fetihte düşman sancağı iner, yerine Osmanlı sancağı çekilir
  const ft = fetih ? zaman - fetih.bas : -1, BY = bayrakY, BH = ZEMIN - BY;
  if (ft < 0) Cizim.bayrak(g, DW - 120, BY, tema.bayrak, false, zaman);
  else if (ft < 0.7) Cizim.bayrak(g, DW - 120, BY + (ft / 0.7) * (BH - 70), tema.bayrak, false, zaman);
  else Cizim.bayrak(g, DW - 120, ZEMIN - 70 - Math.min(1, (ft - 0.7) / 0.9) * (BH - 30), ['#d8262a'], true, zaman);

  // sapan: arka kol + arka lastik + kese (asker bunların önünde)
  Cizim.sapanArka(g, SAPAN.x, ZEMIN);
  const yukluPoz = durum === 'nisan' && kuyruk.length ? (surukle ? { x: SAPAN.x + surukle.dx, y: SAPAN.y + surukle.dy } : SAPAN) : null;
  let kese = null;
  if (yukluPoz) {
    const r0 = ASKERLER[kuyruk[0]].r;
    // kese askerin sapandan uzak tarafında durur
    const dx = yukluPoz.x - (SAPAN.x), dy = yukluPoz.y - (SAPAN.y - 10), l = Math.hypot(dx, dy) || 1;
    kese = l > 8 ? { x: yukluPoz.x + (dx / l) * r0 * 0.75, y: yukluPoz.y + (dy / l) * r0 * 0.75 } : { x: yukluPoz.x - r0 * 0.75, y: yukluPoz.y };
    Cizim.lastik(g, SAPAN.x + 34, ZEMIN - 208, kese.x, kese.y, Cizim.sapanRenk().l1);
    Cizim.sapanKese(g, kese.x, kese.y);
  } else {
    Cizim.lastik(g, SAPAN.x + 34, ZEMIN - 208, SAPAN.x - 34, ZEMIN - 208, Cizim.sapanRenk().l1);
  }

  // iz noktaları
  g.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [liste, r] of [[sonIz, 3], [izler, 4]]) for (let i = 0; i < liste.length; i++) { Cizim.daire(g, liste[i].x, liste[i].y, i % 3 === 0 ? r + 1.5 : r); g.fill(); }

  for (const b of Composite.allBodies(motor.world)) if (b.plugin.tur === 'tepe') Cizim.tepe(g, b, tema);
  for (const b of Composite.allBodies(motor.world)) if (b.plugin.tur === 'blok') Cizim.blok(g, b, zaman);
  for (const b of Composite.allBodies(motor.world)) {
    if (b.plugin.tur !== 'dusman') continue;
    const p = b.plugin;
    Cizim.dusman(g, b.position.x, b.position.y, b.angle, p.r, tema, { acik: zaman - p.acik < 0.5, yarali: p.hp < p.maxHp * 0.6, zirhli: p.zirhli });
  }
  for (const b of mermiler) {
    if (b.plugin.olu) continue;
    if (b.plugin.tip === 'gulle') { Cizim.gulle(g, b.position.x, b.position.y, b.plugin.r); continue; }
    Cizim.asker(g, b.position.x, b.position.y, b.angle, b.plugin.tip, b.plugin.r, { ucuyor: !b.plugin.carpti, zaman });
  }
  for (const o of oklar) Cizim.ok(g, o.x, o.y, o.aci);
  for (const h of hendekler) Cizim.hendek(g, h.x0, h.x1, SU_Y, zaman, tema);
  if (komutan) {
    const t = zaman - komutan.bas, gir = Math.min(1, t * 3), cik = Math.max(0, (t - 2.3) * 2);
    const ky = 330 - 40 * Math.sin(t * 3) * 0.2 + (1 - gir) * -300 + cik * -300;
    Cizim.komutan(g, 620, ky, 54, komutan.tur);
    const yazi = komutan.tur === 'sultan' ? 'Ateş!' : 'Oklar!';
    g.font = '52px "Luckiest Guy", system-ui, sans-serif'; g.textAlign = 'left'; g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = '#1b1310';
    g.strokeText(yazi, 700, ky - 50); g.fillStyle = '#ffd54a'; g.fillText(yazi, 700, ky - 50);
  }

  // kuyruktaki askerler
  const bekleyen = durum === 'nisan' ? kuyruk.slice(1) : kuyruk;
  const aralik = bekleyen.length > 3 ? 58 : 76;
  bekleyen.forEach((t, i) => {
    const r = ASKERLER[t].r;
    const hop = Math.max(0, Math.sin(zaman * 2.2 + i * 1.7)) ** 8 * 18;
    Cizim.asker(g, 222 - i * aralik, ZEMIN - r - hop, 0, t, r);
  });

  // yüklü asker + ön kayış + ön kol
  if (yukluPoz) {
    const t = kuyruk[0], r = ASKERLER[t].r;
    if (surukle) nisanCiz();
    Cizim.asker(g, yukluPoz.x, yukluPoz.y, 0, t, r);
    // ön lastik: askerin konumuna göre önünden geçer
    Cizim.lastik(g, SAPAN.x - 34, ZEMIN - 208, kese.x, kese.y, Cizim.sapanRenk().l2);
  }
  Cizim.sapanOn(g, SAPAN.x, ZEMIN);

  // parçacıklar
  for (const p of parcaciklar) {
    const o = Math.max(0, p.omur / p.max);
    if (p.tur === 'kirik') { g.save(); g.translate(p.x, p.y); g.rotate(p.aci); g.globalAlpha = o; g.fillStyle = p.renk; g.fillRect(-p.boy / 2, -p.boy / 4, p.boy, p.boy / 2); g.restore(); }
    else if (p.tur === 'konfeti') { g.save(); g.translate(p.x, p.y); g.rotate(p.aci); g.scale(Math.cos(p.omur * 9), 1); g.globalAlpha = Math.min(1, o * 3); g.fillStyle = p.renk; g.fillRect(-p.boy / 2, -p.boy / 3, p.boy, p.boy / 1.5); g.restore(); }
    else if (p.tur === 'toz') { g.globalAlpha = o * 0.7; g.fillStyle = '#f4efe6'; Cizim.daire(g, p.x, p.y, p.r * (1.6 - o * 0.6)); g.fill(); }
    else if (p.tur === 'ates') { g.globalAlpha = o; g.fillStyle = o > 0.5 ? '#ffd23f' : '#ff7a1a'; Cizim.daire(g, p.x, p.y, p.r * (0.5 + o)); g.fill(); }
    else if (p.tur === 'saplanan') { g.globalAlpha = Math.min(1, o * 2); Cizim.ok(g, p.x, p.y, p.aci); }
    else if (p.tur === 'su') { g.globalAlpha = Math.min(1, o * 2); g.fillStyle = '#d4f2ff'; Cizim.daire(g, p.x, p.y, p.r); g.fill(); }
    else if (p.tur === 'kivilcim') { g.globalAlpha = o; g.fillStyle = '#fff3a0'; Cizim.daire(g, p.x, p.y, p.r); g.fill(); }
    else if (p.tur === 'yazi') {
      g.globalAlpha = Math.min(1, o * 2);
      g.font = `${p.buyuk ? 48 : 32}px "Luckiest Guy", "Baloo 2", system-ui, sans-serif`;
      g.textAlign = 'center'; g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = '#1b1310';
      g.strokeText(p.metin, p.x, p.y); g.fillStyle = p.renk; g.fillText(p.metin, p.x, p.y);
    }
    g.globalAlpha = 1;
  }

  // ilk açılışta ipucu
  if (durum === 'nisan' && !surukle && bolumNo === 0 && kuyruk.length === TUM_BOLUMLER[0].bolum.askerler.length) {
    const k = (zaman * 1.2) % 1.6;
    const ex = SAPAN.x - Math.min(k, 1) * 110, ey = SAPAN.y + Math.min(k, 1) * 50;
    g.globalAlpha = 0.85; g.fillStyle = '#fff'; Cizim.daire(g, ex, ey, 18); g.fill();
    g.globalAlpha = 1; g.font = '34px "Luckiest Guy", system-ui, sans-serif'; g.textAlign = 'center';
    g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = '#1b1310'; g.strokeText('Sapanı geri çek, bırak!', SAPAN.x + 40, SAPAN.y - 110);
    g.fillStyle = '#fff'; g.fillText('Sapanı geri çek, bırak!', SAPAN.x + 40, SAPAN.y - 110);
  }
  if (durum === 'ucus' && aktif && !aktif.plugin.gucKullanildi && ASKERLER[aktif.plugin.tip].guc && !aktif.plugin.carpti && !kayit.gorulen['ipucu_' + aktif.plugin.tip]) {
    g.font = '36px "Luckiest Guy", system-ui, sans-serif'; g.textAlign = 'center';
    g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = '#1b1310'; g.strokeText('Dokun!', aktif.position.x, aktif.position.y - 60);
    g.fillStyle = '#ffd54a'; g.fillText('Dokun!', aktif.position.x, aktif.position.y - 60);
  }
  ekranYazilari();
}

/* Ekran ortasında büyük yazılar: övgü ve fetih */
function buyukYazi(metin, x, y, boy, olc, alfa, renk) {
  g.save(); g.globalAlpha = alfa; g.translate(x, y); g.scale(olc, olc);
  g.font = `${boy}px "Luckiest Guy", "Baloo 2", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = boy * 0.2; g.strokeStyle = '#1b1310'; g.strokeText(metin, 0, 0);
  g.fillStyle = renk; g.fillText(metin, 0, 0);
  g.lineWidth = boy * 0.04; g.strokeStyle = 'rgba(255,255,255,.5)'; g.strokeText(metin, 0, -boy * 0.04);
  g.restore();
}
function ziplama(a) { return a < 0.18 ? 0.4 + (a / 0.18) * 0.85 : a < 0.32 ? 1.25 - ((a - 0.18) / 0.14) * 0.25 : 1; }
function ekranYazilari() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  const U = Math.min(cw, ch * 1.9);
  if (ovgu && !fetih) {
    const a = (performance.now() - ovgu.bas) / 1000;
    if (a > 1.5) ovgu = null;
    else {
      const R = ['#ffffff', '#ffd54a', '#ff9a3a', '#ff5a7a'];
      buyukYazi(ovgu.metin, cw / 2, ch * 0.24, U * (0.055 + ovgu.sv * 0.008), ziplama(a), Math.min(1, (1.5 - a) * 3), R[ovgu.sv - 1]);
    }
  }
  if (fetih) {
    const a = zaman - fetih.bas;
    buyukYazi('FETİH!', cw / 2, ch * 0.26, U * 0.1, ziplama(a) + Math.sin(a * 4) * 0.02, Math.min(1, a * 5), '#ffd54a');
    if (fetih.kalan && a > 0.6) buyukYazi(`Yedek asker bonusu ×${fetih.kalan}`, cw / 2, ch * 0.36, U * 0.03, 1, Math.min(1, (a - 0.6) * 4), '#ffffff');
  }
}

function nisanCiz() {
  let vx = -surukle.dx * GUC, vy = -surukle.dy * GUC, x = SAPAN.x + surukle.dx, y = SAPAN.y + surukle.dy;
  for (let i = 1; i <= 36; i++) {
    vx *= 0.998; vy = vy * 0.998 + YER_CEKIMI; x += vx; y += vy;
    if (i % 3 === 0) { g.fillStyle = `rgba(255,255,255,${0.85 - i / 50})`; Cizim.daire(g, x, y, 5 - i / 12); g.fill(); }
  }
}

/* ---------- Döngü ---------- */
let sonZaman = performance.now(), birikim = 0;
function dongu(t) {
  const dt = Math.min(t - sonZaman, 100);
  sonZaman = t;
  if (motor && !duraklat) {
    let hiz = 1;
    if (yavas > 0) { yavas -= dt; hiz = 0.3; }
    if (kam.giris > 0) kam.giris -= dt / 1000;
    birikim += dt * hiz;
    while (birikim >= ADIM) { adim(); birikim -= ADIM; }
  }
  if (motor) { kamHedef(); kamIlerle(dt); ciz(); }
  requestAnimationFrame(dongu);
}

/* ---------- Girdi ---------- */
tuval.addEventListener('pointerdown', (e) => {
  Ses.baslat();
  if (duraklat || !motor) return;
  const p = dunyaKoord(e);
  // easter egg: Osmanlı sancağına 7 kez dokun
  if (p.x > 30 && p.x < 165 && p.y > ZEMIN - 310 && p.y < ZEMIN - 210 && !TUM_BOLUMLER[bolumNo].gizli && durum !== 'vitrin') {
    bayrakSay++;
    for (let i = 0; i < 3; i++) parcacik('kivilcim', p.x, p.y, {});
    if (bayrakSay >= 7) gizliBul('gece');
  }
  if (kam.giris > 0 && durum === 'nisan') { kam.giris = 0; return; }
  if (durum === 'ucus') { if (aktif && ASKERLER[aktif.plugin.tip].guc && !aktif.plugin.gucKullanildi) { kayit.gorulen['ipucu_' + aktif.plugin.tip] = 1; kaydet(); } gucKullan(); return; }
  if (durum !== 'nisan' || !kuyruk.length) return;
  if (Math.hypot(p.x - SAPAN.x, p.y - SAPAN.y) < 170) {
    surukle = { dx: 0, dy: 0, bas: p };
    tuval.setPointerCapture(e.pointerId);
  }
});
tuval.addEventListener('pointermove', (e) => {
  if (!surukle) return;
  const p = dunyaKoord(e);
  let dx = p.x - SAPAN.x, dy = p.y - SAPAN.y;
  const l = Math.hypot(dx, dy);
  if (l > MAX_CEK) { dx *= MAX_CEK / l; dy *= MAX_CEK / l; }
  if (Math.abs(l - Math.hypot(surukle.dx, surukle.dy)) > 25 && l < MAX_CEK) Ses.ger();
  surukle.dx = dx; surukle.dy = dy;
});
function birak() {
  if (!surukle) return;
  const { dx, dy } = surukle;
  surukle = null;
  if (Math.hypot(dx, dy) > 25 && durum === 'nisan') firlat(dx, dy);
}
tuval.addEventListener('pointerup', birak);
tuval.addEventListener('pointercancel', () => { surukle = null; });

/* ---------- Arayüz ---------- */
const $ = (s) => document.querySelector(s);
function ekran(id) {
  document.querySelectorAll('.ekran').forEach((el) => el.classList.toggle('gorunur', el.id === id));
  $('#hud').classList.toggle('gorunur', id === null);
  $('#bonuslar').classList.toggle('gorunur', id === null);
  $('#akceRozet').classList.toggle('gorunur', id !== null && id !== 'duraklat');
  akceGoster();
  if (id === 'menu') { carkNoktasi(); gunlukGoster(); }
}
function puanGoster() { $('#puan').textContent = puan.toLocaleString('tr-TR'); }
function akceGoster() { const el = $('#akceSayi'); if (el) el.textContent = kayit.akce.toLocaleString('tr-TR'); }

let bildirimZaman = null;
function bildir(metin) {
  const el = $('#bildirim');
  el.textContent = metin;
  el.classList.add('gorunur');
  clearTimeout(bildirimZaman);
  bildirimZaman = setTimeout(() => el.classList.remove('gorunur'), 2800);
}

function haritaKur() {
  const kap = $('#ulkeler');
  kap.innerHTML = '';
  ULKELER.forEach((u, ui) => {
    const ilk = TUM_BOLUMLER.findIndex((b) => b.ui === ui);
    const acik = acikMi(ilk);
    const top = u.bolumler.reduce((s, b) => s + (kayit.yildiz[b.kod] || 0), 0);
    const kart = document.createElement('button');
    kart.className = 'ulke' + (acik ? '' : ' kilitli');
    kart.style.setProperty('--r1', u.gok[0]); kart.style.setProperty('--r2', u.bayrak[0]);
    kart.innerHTML = `<span class="yil">${u.yil}</span><span class="ad${u.ad.length > 8 ? ' uzun' : ''}">${u.ad}</span><span class="sehir">${u.sehir}</span><span class="yeni-asker">Yeni: ${ASKERLER[u.yeniAsker].ad}</span><span class="yildizlar">★ ${top} / ${u.bolumler.length * 3}</span>${acik ? '' : '<span class="kilit">🔒</span>'}`;
    kart.onclick = () => { if (!acik) return; Ses.baslat(); Ses.tik(); bolumlerKur(ui); ekran('bolumler'); };
    kap.appendChild(kart);
  });
  const bulunan = GIZLI.filter((u) => kayit.gizli[u.id]).length;
  const gk = document.createElement('button');
  gk.className = 'ulke gizli-kart';
  gk.innerHTML = `<span class="yil">✦ ✦ ✦</span><span class="ad uzun">Gizli</span><span class="sehir">Bölümler</span><span class="yildizlar">${bulunan} / ${GIZLI.length} bulundu</span>`;
  gk.onclick = () => { Ses.baslat(); Ses.tik(); gizliKur(); ekran('gizliEkran'); };
  kap.appendChild(gk);
}

function bolumKarti(b, i) {
  const acik = acikMi(i), y = kayit.yildiz[b.id] || 0;
  const el = document.createElement('button');
  el.className = 'bolum' + (acik ? '' : ' kilitli');
  el.innerHTML = `<span class="no">${b.gizli ? '✦' : b.bi + 1}</span><span class="bad">${b.bolum.ad}</span><span class="yz">${'★'.repeat(y)}<i>${'★'.repeat(3 - y)}</i></span>`;
  el.onclick = () => { if (!acik) return; Ses.tik(); oyna(i); };
  return el;
}

function bolumlerKur(ui) {
  const u = TUM_ULKELER[ui];
  $('#bolumBaslik').textContent = `${u.ad} · ${u.sehir} (${u.yil})`;
  $('#bolumHikaye').textContent = u.hikaye || '';
  const kap = $('#bolumListe');
  kap.innerHTML = '';
  TUM_BOLUMLER.forEach((b, i) => { if (b.ui === ui) kap.appendChild(bolumKarti(b, i)); });
}

function gizliKur() {
  const kap = $('#gizliListe');
  kap.innerHTML = '';
  TUM_BOLUMLER.forEach((b, i) => {
    if (!b.gizli) return;
    if (TEST_MODU || kayit.gizli[b.ulke.id]) { kap.appendChild(bolumKarti(b, i)); return; }
    const el = document.createElement('div');
    el.className = 'bolum kilitli gizli-ipucu';
    el.innerHTML = `<span class="no">?</span><span class="bad">${b.ulke.ipucu}</span>`;
    kap.appendChild(el);
  });
}

function listeyeDon() {
  const B = TUM_BOLUMLER[bolumNo];
  haritaKur();
  if (B.gizli) { gizliKur(); ekran('gizliEkran'); } else { bolumlerKur(B.ui); ekran('bolumler'); }
}

function oyna(i) { bolumYukle(i); ekran(null); }

let tanitimKuyrugu = [];
function yeniAskerTanit() {
  tanitimKuyrugu = [...new Set(TUM_BOLUMLER[bolumNo].bolum.askerler)].filter((t) => !kayit.gorulen[t]);
  tanitimSonraki();
}
function tanitimSonraki() {
  const t = tanitimKuyrugu.shift();
  if (!t) { $('#tanitim').classList.remove('gorunur'); duraklat = false; return; }
  duraklat = true;
  kayit.gorulen[t] = 1; kaydet();
  const A = ASKERLER[t];
  $('#tanitimAd').textContent = A.ad;
  $('#tanitimMetin').textContent = A.aciklama;
  const c = $('#tanitimResim'), cg = c.getContext('2d');
  c.width = 240; c.height = 240;
  cg.clearRect(0, 0, 240, 240);
  Cizim.asker(cg, 120, 150, 0, t, 62);
  $('#tanitim').classList.add('gorunur');
}

function sonucGoster(kazan, yildiz = 0, rekor = false) {
  const B = TUM_BOLUMLER[bolumNo];
  $('#sonucBaslik').textContent = kazan ? 'Kale Fethedildi!' : 'Geri Çekildik…';
  $('#sonucAlt').textContent = kazan ? (rekor ? 'Yeni rekor!' : B.bolum.ad) : 'Düşman hâlâ kalede. Bir daha dene!';
  const hedefPuan = puan, bas = performance.now(), o = oturum;
  const say = () => {
    if (o !== oturum) return;
    const u = Math.min(1, Math.max(0, (performance.now() - bas) / 1100)), e = 1 - (1 - u) ** 3;
    $('#sonucPuan').textContent = Math.round(hedefPuan * e).toLocaleString('tr-TR');
    if (u < 1) requestAnimationFrame(say);
  };
  $('#sonucPuan').textContent = '0';
  requestAnimationFrame(say);
  $('#sonucAkce').textContent = kazan ? '🪙 ' + sonKazanc : '';
  const yz = $('#sonucYildiz');
  yz.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const s = document.createElement('span');
    s.textContent = '★';
    yz.appendChild(s);
    if (i < yildiz) setTimeout(() => { s.classList.add('dolu'); Ses.yildiz(i); }, 400 + i * 380);
  }
  const sonraki = !B.gizli && bolumNo + 1 < TUM_BOLUMLER.length && !TUM_BOLUMLER[bolumNo + 1].gizli && acikMi(bolumNo + 1);
  $('#btnSonraki').style.display = kazan && sonraki ? '' : 'none';
  const ek = $('#btnEkAsker');
  ek.style.display = kazan ? 'none' : '';
  ek.textContent = `➕ Yeniçeri ile Devam (${kayit.esya.asker})`;
  ek.classList.toggle('pasif', kayit.esya.asker <= 0);
  $('#sonuc').classList.toggle('kazandi', kazan);
  akceGoster();
  ekran('sonuc');
}

/* Yenilince: ekstra yeniçeri ile kaldığı yerden devam */
function ekAskerleDevam() {
  if (kayit.esya.asker <= 0) { bildir("Ekstra yeniçerin yok. Çarşı'dan alabilirsin."); return; }
  kayit.esya.asker--; kaydet();
  kuyruk.push('yeniceri');
  durum = 'nisan'; ucusSure = 0;
  ekran(null);
  bonusGuncelle();
}

/* ---------- Bonus düğmeleri (oyun içi) ---------- */
function bonusGuncelle() {
  for (const t of ['top', 'ok', 'asker']) {
    const el = document.querySelector(`.bonus[data-bonus="${t}"]`);
    if (!el) continue;
    el.querySelector('b').textContent = kayit.esya[t];
    el.classList.toggle('bos', kayit.esya[t] <= 0);
    el.classList.toggle('bekle', durum !== 'nisan');
  }
}
document.querySelectorAll('.bonus').forEach((el) => {
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
  el.onclick = () => { Ses.baslat(); bonusKullan(el.dataset.bonus); };
});
setInterval(() => { if ($('#bonuslar').classList.contains('gorunur')) bonusGuncelle(); }, 250);

/* ---------- Çark-ı Felek ---------- */
const CARK = [
  { ad: '10 Akçe', ikon: '🪙', renk: '#f5c542', w: 20, ver: () => { akceEkle(10); return '10 akçe kazandın!'; } },
  { ad: 'Ok Yağmuru', ikon: '🏹', renk: '#d8362a', w: 14, ver: () => { kayit.esya.ok++; return "Paşa'nın Ok Yağmuru kazandın!"; } },
  { ad: '30 Akçe', ikon: '🪙', renk: '#fbf3df', w: 14, ver: () => { akceEkle(30); return '30 akçe kazandın!'; } },
  { ad: 'Yeniçeri', ikon: '➕', renk: '#2a8a4a', w: 14, ver: () => { kayit.esya.asker++; return 'Ekstra Yeniçeri kazandın!'; } },
  { ad: 'Kostüm', ikon: '👘', renk: '#7a3fa0', w: 8, ver: () => kostumOdulu() },
  { ad: '60 Akçe', ikon: '💰', renk: '#f5c542', w: 8, ver: () => { akceEkle(60); return '60 akçe kazandın!'; } },
  { ad: 'Top Ateşi', ikon: '💣', renk: '#3a3f48', w: 10, ver: () => { kayit.esya.top++; return "Sultan'ın Top Ateşi kazandın!"; } },
  { ad: 'Anahtar', ikon: '🗝️', renk: '#1f6fb0', w: 6, ver: () => { if (gizliBul('hazine')) return 'Gizli anahtar! Korsan Koyu açıldı!'; akceEkle(40); return 'Anahtar zaten sende: 40 akçe kazandın!'; } },
];
const CARK_UCRET = 75;
function kostumOdulu() {
  const adaylar = [...Object.keys(ASKER_KOSTUM), 'sapan_cini', 'sapan_altin'].filter((k) => !kayit.kostum.sahip.includes(k));
  if (!adaylar.length) { akceEkle(80); return 'Bütün kostümler sende! 80 akçe kazandın.'; }
  const k = adaylar[Math.floor(Math.random() * adaylar.length)];
  kayit.kostum.sahip.push(k);
  const ad = k.startsWith('sapan_') ? SAPAN_KOSTUM[k.slice(6)].ad : ASKER_KOSTUM[k].ad;
  return `Yeni kostüm: ${ad}! (Çarşı'da giyebilirsin)`;
}
/* ---------- Günlük giriş ödülü: üst üste gelindikçe büyür, gün kaçırılırsa seri sıfırlanır ---------- */
function tarihStr(d) { return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function dun() { const d = new Date(); d.setDate(d.getDate() - 1); return tarihStr(d); }
function gunOdulu(gun) {
  const h = Math.floor((gun - 1) / 7), g = ((gun - 1) % 7) + 1; // h: kaçıncı hafta (0'dan), g: haftanın günü
  if (h === 0) return [{ akce: 20 }, { akce: 30 }, { akce: 40 }, { akce: 50 }, { akce: 60 }, { akce: 80 }, { akce: 150, esya: 'top' }][g - 1];
  if (h === 1) return g === 7 ? { akce: 300, kostum: true } : { akce: 60 + g * 10 };
  return g === 7 ? { akce: 350, esya: 'ok' } : { akce: 120 };
}
function odulYazi(o) {
  let t = `🪙 ${o.akce}`;
  if (o.esya) t += ` + ${ESYALAR[o.esya].ikon}`;
  if (o.kostum) t += ' + 👘';
  return t;
}
function gunlukSeri() { return kayit.gunluk.son === dun() ? kayit.gunluk.seri + 1 : 1; }
function gunlukVar() { return kayit.gunluk.son !== bugun(); }
function gunlukGoster() {
  if (!gunlukVar()) return;
  const seri = gunlukSeri(), bas = Math.floor((seri - 1) / 7) * 7;
  $('#gunlukBaslik').textContent = seri === 1 ? 'Hoş Geldin!' : `${seri}. Gün Üst Üste!`;
  const kap = $('#gunlukGunler');
  kap.innerHTML = '';
  for (let i = 1; i <= 7; i++) {
    const gun = bas + i, o = gunOdulu(gun);
    const el = document.createElement('div');
    el.className = 'gun' + (gun < seri ? ' alindi' : gun === seri ? ' bugun' : '') + (i === 7 ? ' buyuk' : '');
    el.innerHTML = `<span>${gun}. gün</span><b>${odulYazi(o)}</b>`;
    kap.appendChild(el);
  }
  const yarin = gunOdulu(seri + 1);
  $('#gunlukNot').textContent = `Yarın gel: ${odulYazi(yarin)}. Bir gün kaçırırsan seri başa döner!`;
  $('#gunluk').classList.add('gorunur');
}
function gunlukAl() {
  if (!gunlukVar()) { $('#gunluk').classList.remove('gorunur'); return; }
  const seri = gunlukSeri(), o = gunOdulu(seri);
  kayit.gunluk = { son: bugun(), seri };
  kayit.akce += o.akce;
  const notlar = [`+${o.akce} akçe`];
  if (o.esya) { kayit.esya[o.esya]++; notlar.push(ESYALAR[o.esya].ad); }
  if (o.kostum) notlar.push(kostumOdulu());
  kaydet(); akceGoster(); Ses.zafer();
  $('#gunluk').classList.remove('gorunur');
  bildir('🎁 ' + notlar.join(' · '));
}

/* Gerçek parayla akçe paketleri (mağaza ödemesi bağlanınca açılacak) */
const AKCE_PAKET = [
  { akce: 500, fiyat: '₺19,99', ikon: '🪙' },
  { akce: 1200, fiyat: '₺39,99', ikon: '💰', not: '%20 fazla' },
  { akce: 3000, fiyat: '₺79,99', ikon: '👑', not: '%50 fazla' },
];

function bugun() { return tarihStr(new Date()); }
function bedavaVar() { return kayit.cark.son !== bugun(); }
function carkNoktasi() { $('#btnCark').classList.toggle('nokta', bedavaVar()); }
let carkAci = 0, carkDonuyor = false;
function carkCiz() {
  const c = $('#carkTuval'), cg = c.getContext('2d'), R = 270, M = 280, n = CARK.length, dilim = (Math.PI * 2) / n;
  cg.clearRect(0, 0, 560, 560);
  CARK.forEach((d, i) => {
    const a0 = -Math.PI / 2 + i * dilim;
    cg.beginPath(); cg.moveTo(M, M); cg.arc(M, M, R, a0, a0 + dilim); cg.closePath();
    cg.fillStyle = d.renk; cg.fill(); cg.lineWidth = 5; cg.strokeStyle = '#1b1310'; cg.stroke();
    cg.save(); cg.translate(M, M); cg.rotate(a0 + dilim / 2);
    cg.textAlign = 'center'; cg.textBaseline = 'middle';
    cg.font = '46px system-ui, sans-serif'; cg.fillText(d.ikon, R * 0.72, 0);
    cg.font = '21px "Luckiest Guy", sans-serif'; cg.lineWidth = 5; cg.strokeStyle = '#1b1310'; cg.fillStyle = '#fff';
    cg.strokeText(d.ad, R * 0.42, 2); cg.fillText(d.ad, R * 0.42, 2);
    cg.restore();
  });
  cg.beginPath(); cg.arc(M, M, R, 0, Math.PI * 2); cg.lineWidth = 10; cg.strokeStyle = '#1b1310'; cg.stroke();
  cg.beginPath(); cg.arc(M, M, 46, 0, Math.PI * 2); cg.fillStyle = '#d8262a'; cg.fill(); cg.lineWidth = 6; cg.stroke();
  cg.fillStyle = '#fff'; cg.font = '40px system-ui'; cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.fillText('☾', M - 2, M + 2);
}
function carkKur() {
  carkCiz();
  $('#carkSonuc').textContent = '';
  carkBilgi();
}
function carkBilgi() {
  $('#carkBilgi').textContent = bedavaVar() ? 'Bugünkü çevirmen bedava!' : `Bugünkü bedava hakkını kullandın. Yeniden çevirmek ${CARK_UCRET} akçe.`;
  $('#btnCevir').textContent = bedavaVar() ? 'Bedava Çevir' : `Çevir (🪙 ${CARK_UCRET})`;
}
function carkCevir() {
  if (carkDonuyor) return;
  if (!bedavaVar()) {
    if (kayit.akce < CARK_UCRET) { bildir('Yeterli akçen yok. Her gün girip günlük ödülünü topla!'); return; }
    kayit.akce -= CARK_UCRET;
  } else kayit.cark.son = bugun();
  kaydet(); akceGoster();
  // ağırlıklı seçim
  const top = CARK.reduce((s, d) => s + d.w, 0);
  let r = Math.random() * top, i = 0;
  while (r >= CARK[i].w) { r -= CARK[i].w; i++; }
  const dilim = 360 / CARK.length;
  const hedef = (((-(i * dilim + dilim / 2)) % 360) + 360) % 360 + (Math.random() - 0.5) * dilim * 0.6;
  const simdi = ((carkAci % 360) + 360) % 360;
  carkAci += 360 * 5 + ((hedef - simdi + 360) % 360);
  carkDonuyor = true;
  $('#carkSonuc').textContent = '';
  const c = $('#carkTuval');
  c.style.transition = 'transform 4.2s cubic-bezier(.15,.7,.12,1)';
  c.style.transform = `rotate(${carkAci}deg)`;
  for (let k = 0; k < 22; k++) setTimeout(() => Ses.tik(), 4200 * (1 - Math.pow(1 - k / 22, 0.45)));
  setTimeout(() => {
    carkDonuyor = false;
    const mesaj = CARK[i].ver();
    kaydet(); akceGoster();
    $('#carkSonuc').textContent = `${CARK[i].ikon} ${mesaj}`;
    Ses.zafer();
    carkBilgi();
  }, 4400);
}

/* ---------- Çarşı (bonuslar + kostümler) ---------- */
let carsiSekme = 'esya';
function onizleme(cv, ciz) {
  const cg = cv.getContext('2d');
  cg.clearRect(0, 0, cv.width, cv.height);
  ciz(cg);
}
function satinAl(fiyat, ver) {
  if (kayit.akce < fiyat) { bildir("Yeterli akçen yok. Günlük ödülünü topla ya da Çarşı › Akçe'ye bak."); Ses.yenilgi(); return; }
  kayit.akce -= fiyat; ver(); kaydet(); akceGoster(); Ses.yildiz(2);
  carsiKur();
}
function urun(kap, { ad, alt, durum, btn, pasif, tik, ciz }) {
  const el = document.createElement('div');
  el.className = 'urun' + (durum === 'secili' ? ' secili' : '');
  el.innerHTML = `<canvas width="220" height="170"></canvas><b>${ad}</b><small>${alt}</small><button class="orta-btn${pasif ? ' pasif' : ''}">${btn}</button>`;
  onizleme(el.querySelector('canvas'), ciz);
  el.querySelector('button').onclick = () => { if (pasif) return; Ses.tik(); tik(); };
  kap.appendChild(el);
}
function carsiKur(sekme = carsiSekme) {
  carsiSekme = sekme;
  document.querySelectorAll('.sekme').forEach((s) => s.classList.toggle('secili', s.dataset.sekme === sekme));
  const kap = $('#carsiListe');
  kap.innerHTML = '';
  if (sekme === 'esya') {
    for (const [k, E] of Object.entries(ESYALAR)) {
      urun(kap, { ad: `${E.ikon} ${E.ad}`, alt: `${E.aciklama}<br>Sende: <b>${kayit.esya[k]}</b>`, btn: `🪙 ${E.fiyat} · Al`, tik: () => satinAl(E.fiyat, () => { kayit.esya[k]++; }),
        ciz: (cg) => { if (k === 'asker') Cizim.asker(cg, 110, 100, 0, 'yeniceri', 46); else Cizim.komutan(cg, 110, 95, 42, k === 'top' ? 'sultan' : 'pasa'); } });
    }
  } else if (sekme === 'akce') {
    for (const P of AKCE_PAKET) {
      urun(kap, { ad: `${P.ikon} ${P.akce.toLocaleString('tr-TR')} Akçe`, alt: P.not || 'Akçe kesesi', btn: P.fiyat,
        tik: () => bildir('Gerçek parayla alım, oyun Play Store / App Store’a çıkınca açılacak.'),
        ciz: (cg) => { cg.font = '90px system-ui, sans-serif'; cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.fillText(P.ikon, 110, 90); } });
    }
  } else if (sekme === 'sapan') {
    for (const [k, S] of Object.entries(SAPAN_KOSTUM)) {
      const sahip = kayit.kostum.sahip.includes('sapan_' + k) || k === 'ahsap', takili = kayit.kostum.sapan === k;
      urun(kap, { ad: S.ad, alt: sahip ? (takili ? 'Takılı' : 'Sende var') : S.fiyat ? 'Çarşıda satılık' : S.kaynak, durum: takili ? 'secili' : '',
        btn: takili ? '✓ Takılı' : sahip ? 'Tak' : S.fiyat ? `🪙 ${S.fiyat} · Al` : '🔒 Gizli', pasif: takili || (!sahip && !S.fiyat),
        tik: () => { if (sahip) { kayit.kostum.sapan = k; kaydet(); kostumUygula(); carsiKur(); } else satinAl(S.fiyat, () => { kayit.kostum.sahip.push('sapan_' + k); kayit.kostum.sapan = k; kostumUygula(); }); },
        ciz: (cg) => { const eski = Cizim.sapanStil; Cizim.sapanStil = k; cg.setTransform(0.62, 0, 0, 0.62, 18, 4); Cizim.sapanArka(cg, 150, 262); const R = Cizim.sapanRenk(); Cizim.lastik(cg, 184, 54, 116, 54, R.l2); Cizim.sapanOn(cg, 150, 262); Cizim.sapanStil = eski; } });
    }
  } else {
    for (const [k, K] of Object.entries(ASKER_KOSTUM)) {
      const sahip = kayit.kostum.sahip.includes(k), giyili = kayit.kostum.asker[K.tip] === k;
      urun(kap, { ad: K.ad, alt: `${ASKERLER[K.tip].ad} kostümü`, durum: giyili ? 'secili' : '',
        btn: giyili ? 'Çıkar' : sahip ? 'Giy' : `🪙 ${K.fiyat} · Al`,
        tik: () => {
          if (giyili) { kayit.kostum.asker[K.tip] = null; kaydet(); kostumUygula(); carsiKur(); }
          else if (sahip) { kayit.kostum.asker[K.tip] = k; kaydet(); kostumUygula(); carsiKur(); }
          else satinAl(K.fiyat, () => { kayit.kostum.sahip.push(k); kayit.kostum.asker[K.tip] = k; kostumUygula(); });
        },
        ciz: (cg) => { const eski = Cizim.kostum; Cizim.kostumAyarla({ [K.tip]: K.renk }); Cizim.asker(cg, 110, 105, 0, K.tip, 46); Cizim.kostumAyarla(eski); } });
    }
  }
}
document.querySelectorAll('.sekme').forEach((s) => { s.onclick = () => { Ses.tik(); carsiKur(s.dataset.sekme); }; });

function tamEkran() {
  const d = document.documentElement;
  if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) return; // uygulamada zaten tam ekran
  if (!document.fullscreenElement && d.requestFullscreen && matchMedia('(pointer: coarse)').matches) {
    d.requestFullscreen().then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {});
  }
}

$('#btnBasla').onclick = () => { Ses.baslat(); Ses.tik(); tamEkran(); haritaKur(); ekran('harita'); };
$('#btnCark').onclick = () => { Ses.baslat(); Ses.tik(); carkKur(); ekran('cark'); };
$('#btnCarsi').onclick = () => { Ses.baslat(); Ses.tik(); carsiKur('esya'); ekran('carsi'); };
$('#btnCevir').onclick = () => { Ses.baslat(); carkCevir(); };
$('#btnCarkGeri').onclick = () => { if (carkDonuyor) return; Ses.tik(); ekran('menu'); };
$('#btnCarsiGeri').onclick = () => { Ses.tik(); ekran('menu'); };
$('#btnGizliGeri').onclick = () => { Ses.tik(); haritaKur(); ekran('harita'); };
$('#btnHaritaGeri').onclick = () => { Ses.tik(); ekran('menu'); };
$('#btnBolumGeri').onclick = () => { Ses.tik(); haritaKur(); ekran('harita'); };
$('#btnDuraklat').onclick = () => { Ses.tik(); duraklat = true; ekran('duraklat'); };
$('#btnYeniden').onclick = () => { Ses.tik(); bolumYukle(bolumNo); };
$('#btnDevam').onclick = () => { Ses.tik(); duraklat = false; ekran(null); };
$('#btnDurYeniden').onclick = () => { Ses.tik(); oyna(bolumNo); };
$('#btnDurHarita').onclick = () => { Ses.tik(); listeyeDon(); };
$('#btnTekrar').onclick = () => { Ses.tik(); oyna(bolumNo); };
$('#btnSonraki').onclick = () => { Ses.tik(); oyna(bolumNo + 1); };
$('#btnSonucHarita').onclick = () => { Ses.tik(); listeyeDon(); };
$('#btnEkAsker').onclick = () => { Ses.tik(); ekAskerleDevam(); };
$('#btnGunlukAl').onclick = () => { Ses.baslat(); gunlukAl(); };
$('#btnTanitimTamam').onclick = () => { Ses.tik(); tanitimSonraki(); };
// easter egg: logodaki hilale 3 kez dokun
let hilalSay = 0;
$('#hilal').onclick = () => {
  Ses.baslat(); Ses.yildiz(hilalSay % 3);
  const h = $('#hilal'); h.classList.remove('parla'); void h.offsetWidth; h.classList.add('parla');
  if (++hilalSay >= 3) gizliBul('lale');
};
const sesBtn = $('#btnSes');
function sesYaz() { sesBtn.textContent = Ses.acik ? '🔊' : '🔈'; }
sesBtn.onclick = () => { Ses.baslat(); Ses.degistir(); sesYaz(); };
sesYaz();

/* ---------- Mobil uygulama (Capacitor) ---------- */
const UYGULAMA = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
function gorunurEkran() { const el = document.querySelector('.ekran.gorunur'); return el ? el.id : null; }
function geriTusu() {
  if ($('#tanitim').classList.contains('gorunur')) { tanitimSonraki(); return; }
  if ($('#gunluk').classList.contains('gorunur')) { gunlukAl(); return; }
  const e = gorunurEkran();
  if (e === null) { duraklat = true; ekran('duraklat'); }
  else if (e === 'duraklat') { duraklat = false; ekran(null); }
  else if (e === 'sonuc') listeyeDon();
  else if (e === 'bolumler' || e === 'gizliEkran') { haritaKur(); ekran('harita'); }
  else if (e === 'cark') { if (!carkDonuyor) ekran('menu'); }
  else if (e === 'carsi') ekran('menu');
  else if (e === 'harita') { bolumYukle(0, true); ekran('menu'); }
  else if (UYGULAMA) window.Capacitor.Plugins.App.exitApp();
}
if (UYGULAMA && window.Capacitor.Plugins.App) {
  const App = window.Capacitor.Plugins.App;
  App.addListener('backButton', geriTusu);
  // arka plana atılınca oyunu duraklat
  App.addListener('pause', () => { if (gorunurEkran() === null && durum !== 'vitrin') { duraklat = true; ekran('duraklat'); } });
}

/* ---------- Başlat ---------- */
kostumUygula();
boyutla();
bolumYukle(0, true);
ekran('menu');
requestAnimationFrame(dongu);

// test kolaylığı
window.KaleFethi = { bolumYukle, oyna, get durum() { return durum; }, get puan() { return puan; }, get dusman() { return dusmanSayisi; }, get aktif() { return aktif && !aktif.plugin.olu ? { x: aktif.position.x, y: aktif.position.y } : null; }, firlat: (dx, dy) => firlat(dx, dy), gucKullan, bonusKullan, get kayit() { return kayit; }, carkCevir, gizliBul, gunlukAl, gunOdulu };

if (TEST_MODU) { const p = document.querySelector('#menu .logo p'); if (p) p.textContent = 'TEST MODU · tüm bölümler açık'; }
