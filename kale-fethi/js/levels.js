/* levels.js — Ülkeler, temalar ve bölümler.
 * Koordinatlar dünya birimi: dünya 1920x1080, zemin üstü y = 960.
 * Her bölüm bir "kur(b)" fonksiyonuyla Builder üzerinden kurulur.
 */
'use strict';

const ZEMIN = 960;

class Kurucu {
  constructor() { this.parcalar = []; }
  // Dikdörtgen blok; yb = alt kenarın y'si. Üst kenarın y'sini döndürür.
  kutu(mat, x, yb, w, h) { this.parcalar.push({ k: 'blok', sekil: 'kutu', mat, x, yb, w, h }); return yb - h; }
  // Çatı (yamuk)
  cati(mat, x, yb, w, h) { this.parcalar.push({ k: 'blok', sekil: 'cati', mat, x, yb, w, h }); return yb - h; }
  // Barut fıçısı: vurulunca patlar, yakındaki fıçıları da patlatır (zincirleme)
  fici(x, yb) { this.parcalar.push({ k: 'blok', sekil: 'fici', mat: 'barut', x, yb, w: 44, h: 56 }); return yb - 56; }
  // Yuvarlanan kütük ('tahta') ya da taş gülle ('tas')
  yuvarlak(mat, x, yb, r) { this.parcalar.push({ k: 'blok', sekil: 'daire', mat, x, yb, w: r * 2, h: r * 2 }); return yb - r * 2; }
  // Su dolu hendek (x0..x1 arası): düşen düşman boğulur, blok batar, fıçı söner
  hendek(x0, x1) { this.parcalar.push({ k: 'hendek', x: (x0 + x1) / 2, x0, x1 }); }
  // Düşman asker
  dusman(x, yb, r = 28, zirhli = false) { this.parcalar.push({ k: 'dusman', x, yb, r, zirhli }); }
  // Sabit toprak tepe
  tepe(x, w, h) { this.parcalar.push({ k: 'tepe', x, yb: ZEMIN, w, h }); return ZEMIN - h; }
  // İki direk + üstüne tahta: bir kat. İçine isteğe bağlı düşman.
  kat(x, yb, w, { mat = 'tahta', ust = null, dh = 110, dw = 22, dusman = false, zirhli = false } = {}) {
    this.kutu(mat, x - w / 2 + dw / 2, yb, dw, dh);
    this.kutu(mat, x + w / 2 - dw / 2, yb, dw, dh);
    if (dusman) this.dusman(x, yb, zirhli ? 30 : 28, zirhli);
    return this.kutu(ust || mat, x, yb - dh, w, 22);
  }
  // Üst üste katlar
  kule(x, yb, katSayisi, w, opt = {}) {
    let y = yb;
    for (let i = 0; i < katSayisi; i++) {
      const o = typeof opt === 'function' ? opt(i) : opt;
      y = this.kat(x, y, w, o);
    }
    return y;
  }
  // Yan yana blok sırası
  sira(mat, x0, yb, adet, bw, bh) {
    for (let i = 0; i < adet; i++) this.kutu(mat, x0 + bw / 2 + i * bw, yb, bw, bh);
    return yb - bh;
  }
  // Piramit
  piramit(mat, xc, yb, taban, bw, bh) {
    let y = yb;
    for (let n = taban; n > 0; n--) { y = this.sira(mat, xc - (n * bw) / 2, y, n, bw, bh); }
    return y;
  }
}

/* Asker türleri: fırlatılan Osmanlı askerleri */
const ASKERLER = {
  yeniceri:  { ad: 'Yeniçeri',  r: 32, yogunluk: 0.0023,  guc: null,     renk: '#b3261e', aciklama: 'Ocağın yiğidi. Sağlam ve güvenilir.' },
  akinci:    { ad: 'Akıncı',    r: 29, yogunluk: 0.002, guc: 'atil',   renk: '#1d6b82', aciklama: 'Havadayken dokun: atını mahmuzlar, hızla ileri atılır! Tahtayı deler.' },
  azap:      { ad: 'Azaplar',   r: 28, yogunluk: 0.002, guc: 'bolun',  renk: '#d39a12', aciklama: 'Havadayken dokun: üç kardeşe ayrılırlar!' },
  humbaraci: { ad: 'Humbaracı', r: 33, yogunluk: 0.002, guc: 'patla',  renk: '#3a3a3a', aciklama: 'Dokun: humbara patlar! Dokunmazsan yere düştükten sonra kendi patlar.' },
  topcu:     { ad: 'Topçu',     r: 40, yogunluk: 0.0037, guc: 'cok',    renk: '#5b3a29', aciklama: 'Ağır mı ağır. Havadayken dokun: gülle gibi aşağı çakılır! Taşı ezer.' },
  deli:      { ad: 'Deli',      r: 31, yogunluk: 0.0022, guc: 'buyu',   renk: '#e0a43a', aciklama: 'Leopar postlu gözü kara. Havadayken dokun: kükreyip dev gibi büyür!' },
  lagimci:   { ad: 'Lağımcı',   r: 30, yogunluk: 0.0026, guc: 'lagim',  renk: '#7a8a40', aciklama: 'Dokun: toprağa dalar, kalenin altında lağım patlatır! Sarsıntı her şeyi havaya kaldırır.' },
};

/* Ülkeler: tema + 5 bölüm */
const ULKELER = [
  {
    id: 'bizans', ad: 'Bizans', sehir: 'Konstantinopolis', yil: 1453,
    gok: ['#3aa6e8', '#d7f0fb'], uzak: '#7fb0d0', deniz: '#4fb6e0', tepeRenk: '#7cc855', zeminRenk: '#6fcf45', toprak: '#8a5a30',
    siluet: 'kubbe', bayrak: ['#5b2a86', '#e5b945'],
    dusman: { kask: 'kubbe', c1: '#5b2a86', c2: '#e5b945' },
    bolumler: [
      { ad: 'Surların Önü', askerler: ['yeniceri', 'yeniceri', 'yeniceri'], kur(b) {
        const y = b.kat(1320, ZEMIN, 180, { dusman: true });
        b.cati('tahta', 1320, y, 190, 45);
        b.fici(1465, ZEMIN);
        b.dusman(1560, b.kutu('kerpic', 1560, ZEMIN, 60, 60));
        b.dusman(1660, ZEMIN);
      } },
      { ad: 'Gözcü Kulesi', askerler: ['yeniceri', 'yeniceri', 'yeniceri'], kur(b) {
        // Surların önünde ilk hendek
        b.hendek(1160, 1260);
        let y = b.kat(1380, ZEMIN, 180, { dusman: true });
        y = b.kat(1380, y, 180, { dusman: true });
        b.cati('tahta', 1380, y, 190, 50);
        b.kutu('tas', 1600, ZEMIN, 70, 70);
        b.kutu('tas', 1600, ZEMIN - 70, 70, 70);
        b.yuvarlak('tas', 1600, ZEMIN - 140, 30);
        b.dusman(1710, ZEMIN);
      } },
      { ad: 'Topkapı Surları', askerler: ['yeniceri', 'akinci', 'yeniceri', 'akinci'], kur(b) {
        // Üç tepe, aralarında hendekler
        b.hendek(1000, 1080); b.hendek(1260, 1330); b.hendek(1590, 1650);
        const t1 = b.tepe(1170, 180, 100);
        const s = b.sira('tas', 1110, t1, 2, 60, 100);
        b.dusman(1170, s);
        const t2 = b.tepe(1460, 260, 150);
        let y = b.kat(1460, t2, 200, { mat: 'tas', ust: 'tahta', dusman: true });
        y = b.kat(1460, y, 170, { dusman: true });
        b.cati('tahta', 1460, y, 180, 50);
        const t3 = b.tepe(1780, 260, 110);
        b.fici(1690, t3);
        const k = b.kat(1800, t3, 150, { mat: 'tas', ust: 'tahta', dusman: true });
        b.cati('tahta', 1800, k, 160, 45);
      } },
      { ad: 'Haliç Kıyısı', askerler: ['yeniceri', 'akinci', 'yeniceri', 'akinci'], kur(b) {
        // Haliç suyu iki kıyıyı ayırıyor
        b.hendek(1330, 1420);
        const t1 = b.tepe(1220, 220, 70);
        const a = b.kule(1220, t1, 2, 160, { dusman: true });
        b.cati('tahta', 1220, a, 170, 45);
        const t2 = b.tepe(1650, 460, 110);
        b.dusman(1470, b.kutu('kerpic', 1470, t2, 60, 60));
        b.fici(1540, t2);
        const c = b.kule(1690, t2, 3, 150, (i) => ({ mat: i ? 'tahta' : 'tas', dusman: i !== 1 }));
        b.cati('tahta', 1690, c, 160, 45);
      } },
      { ad: 'Theodosius Surları', askerler: ['yeniceri', 'akinci', 'akinci', 'yeniceri', 'akinci'], kur(b) {
        // Üç kat sur: önde geniş hendek, gittikçe yükselen tepeler
        b.hendek(960, 1080); b.hendek(1240, 1300); b.hendek(1540, 1600);
        const t1 = b.tepe(1160, 160, 90);
        const s = b.sira('tas', 1100, t1, 2, 60, 140);
        b.dusman(1160, s);
        const t2 = b.tepe(1420, 240, 170);
        const k1 = b.kule(1420, t2, 3, 160, (i) => ({ mat: i ? 'tahta' : 'tas', dusman: true }));
        b.cati('tahta', 1420, k1, 170, 45);
        const t3 = b.tepe(1760, 320, 240);
        let m = b.kat(1720, t3, 200, { mat: 'tas', ust: 'tahta', dusman: true });
        m = b.kat(1720, m, 170, { dusman: true });
        b.fici(1720, m);
        b.kutu('tas', 1880, t3, 40, 160);
        b.dusman(1880, b.kutu('tahta', 1880, t3 - 160, 76, 20));
      } },
    ],
  },
  {
    id: 'sirbistan', ad: 'Sırbistan', sehir: 'Semendire', yil: 1459,
    gok: ['#5fb4e6', '#e2f3fa'], uzak: '#8ea9bd', tepeRenk: '#6cbf4a', zeminRenk: '#5ec23c', toprak: '#7a4e2a',
    siluet: 'kuleler', bayrak: ['#b0262b', '#f2f2f2'],
    dusman: { kask: 'kulah', c1: '#8b1e22', c2: '#9aa3a8' },
    bolumler: [
      { ad: 'Tuna Kıyısı', askerler: ['yeniceri', 'akinci', 'akinci'], kur(b) {
        // Tuna nehri ortadan akıyor
        b.hendek(1310, 1400);
        b.kat(1220, ZEMIN, 150, { dusman: true });
        const y = b.kat(1480, ZEMIN, 150, { dusman: true, mat: 'kerpic' });
        b.cati('tahta', 1480, y, 160, 45);
        b.fici(1590, ZEMIN);
        b.kat(1700, ZEMIN, 150, { dusman: true });
        b.yuvarlak('tahta', 1820, ZEMIN, 26);
      } },
      { ad: 'Kerpiç Tabya', askerler: ['akinci', 'azap', 'azap', 'yeniceri'], kur(b) {
        b.hendek(1110, 1210);
        const t = b.tepe(1450, 480, 70);
        const y = b.piramit('kerpic', 1450, t, 5, 70, 60);
        b.dusman(1450, y);
        b.dusman(1245, t);
        b.dusman(1657, t);
        b.dusman(1800, ZEMIN);
      } },
      { ad: 'Semendire Kalesi', askerler: ['yeniceri', 'azap', 'akinci', 'azap'], kur(b) {
        // Ana kale ortadaki tepede, iki yanında hendekli burçlar
        b.hendek(980, 1080); b.hendek(1240, 1300); b.hendek(1640, 1700);
        const t1 = b.tepe(1160, 160, 90);
        b.fici(1130, b.kutu('tas', 1130, t1, 60, 120));
        b.dusman(1205, t1);
        const t2 = b.tepe(1470, 340, 130);
        let y = b.kat(1470, t2, 260, { mat: 'tas', ust: 'tahta', dusman: true });
        y = b.kat(1470, y, 220, { dusman: true });
        y = b.kat(1470, y, 180, { dusman: true });
        b.cati('tahta', 1470, y, 200, 60);
        const t3 = b.tepe(1810, 220, 180);
        b.yuvarlak('tas', 1760, b.kutu('tas', 1760, t3, 60, 120), 28);
        const z = b.kat(1860, t3, 110, { dusman: true });
        b.cati('tahta', 1860, z, 116, 40);
      } },
      { ad: 'Güvercinlik Hisarı', askerler: ['akinci', 'azap', 'yeniceri', 'azap'], kur(b) {
        // Üç kule, her biri ayrı yükseltide
        b.hendek(1270, 1350); b.hendek(1560, 1610);
        const a = b.kule(1180, ZEMIN, 2, 130, { dusman: true });
        b.cati('tahta', 1180, a, 140, 45);
        const t2 = b.tepe(1455, 210, 100);
        const c = b.kule(1455, t2, 3, 130, (i) => ({ mat: i ? 'tahta' : 'kerpic', dusman: i !== 1 }));
        b.cati('tahta', 1455, c, 140, 45);
        const t3 = b.tepe(1760, 300, 60);
        b.fici(1645, t3);
        const d = b.kule(1760, t3, 4, 130, (i) => ({ mat: i < 2 ? 'tas' : 'tahta', dusman: i % 2 === 0 }));
        b.cati('tahta', 1760, d, 140, 45);
        b.dusman(1870, t3);
      } },
      { ad: 'Semendire Burçları', askerler: ['yeniceri', 'azap', 'akinci', 'azap', 'yeniceri'], kur(b) {
        b.hendek(980, 1060); b.hendek(1260, 1330); b.hendek(1670, 1730);
        const t1 = b.tepe(1160, 200, 100);
        const p = b.piramit('cini', 1160, t1, 3, 60, 50);
        b.dusman(1160, p);
        const t2 = b.tepe(1500, 340, 160);
        const k = b.kule(1490, t2, 3, 220, (i) => ({ mat: i ? 'tahta' : 'tas', ust: 'tahta', dusman: true }));
        b.cati('tahta', 1490, k, 230, 60);
        b.yuvarlak('tas', 1635, t2, 24);
        const t3 = b.tepe(1820, 180, 120);
        let y = b.kat(1820, t3, 140, { mat: 'tas', dusman: true });
        y = b.kat(1820, y, 140, { dusman: true });
        b.cati('tahta', 1820, y, 150, 45);
      } },
    ],
  },
  {
    id: 'misir', ad: 'Mısır', sehir: 'Kahire', yil: 1517,
    gok: ['#f2a03a', '#ffe9b0'], uzak: '#e0a868', tepeRenk: '#e8c070', zeminRenk: '#e3b55a', toprak: '#b07a3a',
    siluet: 'minare', bayrak: ['#e8c23a', '#7a4a12'],
    dusman: { kask: 'sarik', c1: '#c4472c', c2: '#f4efe4' },
    bolumler: [
      { ad: 'Ridaniye', askerler: ['humbaraci', 'humbaraci', 'yeniceri'], kur(b) {
        // Kanalın ardında, sırtta kerpiç ev
        b.hendek(1130, 1220);
        const t = b.tepe(1430, 340, 50);
        b.kutu('kerpic', 1300, t, 40, 130);
        b.kutu('kerpic', 1560, t, 40, 130);
        b.kutu('kerpic', 1430, t, 40, 90);
        b.dusman(1365, t); b.dusman(1495, t);
        const y = b.kutu('tahta', 1430, t - 130, 300, 22);
        b.cati('cini', 1430, y, 280, 60);
        b.dusman(1720, b.kutu('kerpic', 1720, ZEMIN, 60, 60));
      } },
      { ad: 'Çifte Kule', askerler: ['humbaraci', 'akinci', 'azap', 'humbaraci'], kur(b) {
        // İki tepe arasında suyun üstünden geçen köprü
        b.hendek(1330, 1570);
        const t1 = b.tepe(1240, 180, 80);
        const t2 = b.tepe(1660, 180, 80);
        const a = b.kule(1250, t1, 2, 140, { mat: 'cini', ust: 'tahta', dusman: true });
        b.kule(1650, t2, 2, 140, { mat: 'kerpic', ust: 'tahta', dusman: true });
        b.kutu('tahta', 1450, a, 520, 22);
        b.dusman(1450, a - 22);
        b.dusman(1810, ZEMIN);
      } },
      { ad: 'Kahire Kalesi', askerler: ['humbaraci', 'azap', 'akinci', 'humbaraci', 'yeniceri'], kur(b) {
        b.hendek(1020, 1100); b.hendek(1260, 1320); b.hendek(1600, 1650);
        const t1 = b.tepe(1180, 160, 90);
        const s = b.sira('tas', 1120, t1, 2, 60, 60);
        b.dusman(1180, s);
        const t2 = b.tepe(1460, 280, 150);
        const y = b.kule(1460, t2, 2, 200, (i) => ({ mat: i ? 'tahta' : 'tas', dusman: true }));
        b.cati('cini', 1460, y, 210, 60);
        const t3 = b.tepe(1780, 260, 200);
        const y2 = b.kule(1780, t3, 3, 130, { mat: 'kerpic', ust: 'tahta' });
        b.dusman(1780, y2);
        b.fici(1680, t3);
        b.dusman(1878, t3);
      } },
      { ad: 'Nil Kıyısı', askerler: ['humbaraci', 'azap', 'humbaraci', 'akinci'], kur(b) {
        // Nil'in ortasında taş direkli adacık
        b.hendek(1360, 1410); b.hendek(1470, 1530);
        for (const [x, t, m] of [[1220, ZEMIN, 'cini'], [1680, b.tepe(1680, 300, 70), 'kerpic']]) {
          b.kutu(m, x - 110, t, 40, 120);
          b.kutu(m, x + 110, t, 40, 120);
          b.dusman(x, t);
          const y = b.kutu('tahta', x, t - 120, 270, 22);
          b.cati('kerpic', x, y, 250, 55);
        }
        const ada = b.tepe(1440, 60, 60);
        b.dusman(1440, b.kutu('tas', 1440, ada, 50, 140));
        b.dusman(1870, ZEMIN);
      } },
      { ad: 'Kale-i Cebel', askerler: ['humbaraci', 'akinci', 'azap', 'humbaraci', 'yeniceri'], kur(b) {
        // Dağın tepesindeki kale; önde karakol, iki yanda hendek
        b.hendek(1180, 1300); b.hendek(1820, 1900);
        const t0 = b.tepe(1080, 200, 90);
        b.dusman(1080, b.kutu('kerpic', 1080, t0, 60, 80));
        const t = b.tepe(1560, 520, 220);
        const k1 = b.kule(1380, t, 2, 140, { mat: 'kerpic', ust: 'tahta', dusman: true });
        b.cati('kerpic', 1380, k1, 150, 50);
        const m = b.kule(1570, t, 2, 200, (i) => ({ mat: i ? 'kerpic' : 'tas', ust: 'tahta', dusman: true }));
        b.cati('kerpic', 1570, m, 210, 65);
        b.fici(1705, t);
        b.kutu('tas', 1770, t, 40, 220);
        b.dusman(1770, b.kutu('tahta', 1770, t - 220, 90, 20));
      } },
    ],
  },
  {
    id: 'rodos', ad: 'Rodos', sehir: 'Rodos Adası', yil: 1522,
    gok: ['#2f9be0', '#cdeefb'], uzak: '#5aa0c8', deniz: '#3ea8e0', tepeRenk: '#a8c860', zeminRenk: '#8ccf4a', toprak: '#8a6a40',
    siluet: 'deniz', bayrak: ['#c0242b', '#ffffff'],
    dusman: { kask: 'miğfer', c1: '#a81f26', c2: '#c9ced3' },
    bolumler: [
      { ad: 'Sahil Tabyası', askerler: ['topcu', 'topcu', 'yeniceri'], kur(b) {
        b.hendek(1150, 1250);
        b.kutu('tas', 1300, ZEMIN, 60, 120);
        b.kutu('tas', 1520, ZEMIN, 60, 120);
        b.dusman(1410, ZEMIN, 30, true);
        const y = b.kutu('tas', 1410, ZEMIN - 120, 300, 30);
        b.kutu('tas', 1410, y, 80, 80);
        b.dusman(1650, ZEMIN, 30, true);
        b.fici(1735, ZEMIN);
      } },
      { ad: 'Şövalye Kulesi', askerler: ['topcu', 'humbaraci', 'akinci', 'topcu'], kur(b) {
        // Kule denizle çevrili bir kayalıkta
        b.hendek(1260, 1330); b.hendek(1570, 1630);
        const t = b.tepe(1450, 240, 60);
        const y = b.kule(1450, t, 3, 200, (i) => ({ mat: 'tas', dw: 30, dh: 100, dusman: true, zirhli: i === 2 }));
        b.cati('tas', 1450, y, 210, 50);
        b.yuvarlak('tas', 1210, b.kutu('tahta', 1210, ZEMIN, 30, 160), 24);
        b.yuvarlak('tas', 1680, b.kutu('tahta', 1680, ZEMIN, 30, 160), 24);
        b.dusman(1780, ZEMIN, 30, true);
      } },
      { ad: 'Rodos Surları', askerler: ['topcu', 'humbaraci', 'azap', 'topcu', 'humbaraci'], kur(b) {
        b.hendek(980, 1080); b.hendek(1220, 1290); b.hendek(1590, 1650);
        const t1 = b.tepe(1150, 140, 80);
        let y = b.sira('tas', 1090, t1, 2, 60, 60);
        y = b.sira('tas', 1090, y, 2, 60, 60);
        b.dusman(1150, y, 30, true);
        const t2 = b.tepe(1440, 300, 140);
        const k1 = b.kule(1390, t2, 2, 160, { mat: 'tas', dusman: true, zirhli: true });
        b.cati('tas', 1390, k1, 170, 45);
        b.kutu('tas', 1540, t2, 60, 200);
        b.dusman(1540, t2 - 200, 30, true);
        const t3 = b.tepe(1780, 260, 190);
        b.fici(1680, t3);
        const k2 = b.kule(1790, t3, 2, 160, { mat: 'tas', dusman: true });
        b.cati('tas', 1790, k2, 170, 45);
      } },
      { ad: 'Aziz Nikola Kulesi', askerler: ['topcu', 'humbaraci', 'topcu', 'akinci'], kur(b) {
        // Liman kulesi: iki yanı deniz, arkada bir kaya adası
        b.hendek(1260, 1340); b.hendek(1700, 1790);
        b.kutu('tas', 1180, ZEMIN, 60, 60);
        b.kutu('tas', 1180, ZEMIN - 60, 60, 60);
        b.dusman(1180, ZEMIN - 120, 30, true);
        const t = b.tepe(1520, 360, 90);
        b.fici(1380, t);
        const k = b.kule(1520, t, 4, 180, (i) => ({ mat: 'tas', dw: 30, dh: 100, dusman: i % 2 === 0, zirhli: i === 2 }));
        b.cati('tas', 1520, k, 190, 50);
        b.dusman(1660, t);
        const ada = b.tepe(1850, 120, 120);
        b.dusman(1850, b.kutu('tas', 1850, ada, 50, 50), 30, true);
      } },
      { ad: 'Üstat Sarayı', askerler: ['topcu', 'humbaraci', 'azap', 'topcu', 'humbaraci', 'akinci'], kur(b) {
        // Denizdeki saray: üç ada, en büyüğünde iki kule
        b.hendek(960, 1060); b.hendek(1200, 1260); b.hendek(1700, 1760);
        const t1 = b.tepe(1130, 140, 100);
        const s = b.sira('tas', 1070, t1, 2, 60, 80);
        b.dusman(1130, s, 30, true);
        const t2 = b.tepe(1480, 440, 160);
        let k1 = b.kule(1380, t2, 2, 180, { mat: 'tas', dw: 30, dusman: true, zirhli: true });
        k1 = b.kat(1380, k1, 180, { dusman: true });
        b.cati('tas', 1380, k1, 190, 50);
        b.fici(1505, t2);
        const k2 = b.kule(1610, t2, 3, 150, (i) => ({ mat: 'tas', dw: 30, dh: 100, dusman: true, zirhli: i === 0 }));
        b.cati('tas', 1610, k2, 160, 50);
        const t3 = b.tepe(1840, 160, 240);
        const z = b.kat(1840, t3, 120, { mat: 'tas', dusman: true, zirhli: true });
        b.cati('tas', 1840, z, 130, 40);
      } },
    ],
  },
  {
    id: 'bagdat', ad: 'Bağdat', sehir: 'Bağdat', yil: 1534,
    gok: ['#4a8fd8', '#f6e3c0'], uzak: '#b8906c', tepeRenk: '#c8b46a', zeminRenk: '#b4c058', toprak: '#9a6a3a',
    siluet: 'bagdat', bayrak: ['#1f7a4a', '#e8c23a'],
    dusman: { kask: 'sarik', c1: '#1f6e5a', c2: '#f0e2bc' },
    bolumler: [
      { ad: 'Dicle Kıyısı', askerler: ['yeniceri', 'akinci', 'humbaraci'], kur(b) {
        let a = b.kat(1250, ZEMIN, 160, { mat: 'kerpic', ust: 'tahta', dusman: true });
        b.cati('kerpic', 1250, a, 170, 50);
        let y = b.kat(1500, ZEMIN, 160, { mat: 'kerpic', ust: 'tahta', dusman: true });
        y = b.kat(1500, y, 160, { mat: 'kerpic', ust: 'tahta', dusman: true });
        b.cati('cini', 1500, y, 170, 50);
        b.dusman(1720, ZEMIN);
      } },
      { ad: 'Kapalı Çarşı', askerler: ['azap', 'humbaraci', 'akinci', 'azap'], kur(b) {
        const t = b.tepe(1480, 620, 60);
        for (const x of [1270, 1480, 1690]) {
          let y = b.kat(x, t, 170, { mat: 'kerpic', ust: 'tahta', dusman: true });
          if (x === 1480) y = b.kat(x, y, 170, { mat: 'kerpic', ust: 'tahta', dusman: true });
          b.cati(x === 1480 ? 'kerpic' : 'cini', x, y, 180, 55);
        }
      } },
      { ad: 'Hurma Tabyası', askerler: ['topcu', 'humbaraci', 'azap', 'akinci'], kur(b) {
        const p = b.piramit('kerpic', 1300, ZEMIN, 5, 60, 55);
        b.dusman(1300, p);
        b.fici(1500, ZEMIN);
        let k = b.kule(1640, ZEMIN, 3, 180, (i) => ({ mat: i ? 'kerpic' : 'tas', ust: 'tahta', dusman: true }));
        b.cati('kerpic', 1640, k, 190, 55);
      } },
      { ad: 'Çifte Kubbe', askerler: ['humbaraci', 'topcu', 'azap', 'humbaraci', 'akinci'], kur(b) {
        const t = b.tepe(1500, 760, 80);
        for (const x of [1260, 1740]) {
          const y = b.kule(x, t, 2, 170, { mat: 'tas', ust: 'tahta', dusman: true });
          b.cati('kerpic', x, y, 180, 60);
        }
        let m = b.kat(1500, t, 200, { mat: 'kerpic', ust: 'tahta', dusman: true });
        m = b.kat(1500, m, 160, { mat: 'kerpic', ust: 'tahta', dusman: true });
        b.fici(1500, m);
      } },
      { ad: 'Bağdat Kalesi', askerler: ['yeniceri', 'akinci', 'azap', 'humbaraci', 'topcu', 'topcu'], kur(b) {
        b.hendek(1000, 1110);
        const t = b.tepe(1520, 820, 110);
        const s = b.sira('tas', 1130, t, 2, 60, 130);
        b.dusman(1190, s);
        let k1 = b.kule(1380, t, 3, 160, (i) => ({ mat: i ? 'kerpic' : 'tas', ust: 'tahta', dusman: true }));
        b.cati('kerpic', 1380, k1, 170, 50);
        let y = b.kat(1600, t, 180, { mat: 'tas', ust: 'tahta', dusman: true });
        b.cati('kerpic', 1600, y, 190, 70);
        b.fici(1485, t);
        b.kutu('tas', 1790, t, 40, 260);
        const u = b.kutu('tahta', 1790, t - 260, 100, 20);
        b.dusman(1790, u);
      } },
    ],
  },
  {
    id: 'macaristan', ad: 'Macaristan', sehir: 'Budin', yil: 1541,
    gok: ['#56b0e8', '#e6f6ee'], uzak: '#88b0a8', deniz: '#5ab8e0', tepeRenk: '#6cbc48', zeminRenk: '#5ec23c', toprak: '#7a4e2a',
    siluet: 'tepeler', bayrak: ['#c8102e', '#ffffff'],
    dusman: { kask: 'kalpak', c1: '#1f4e8c', c2: '#c8102e' },
    bolumler: [
      { ad: 'Tahta Palanka', askerler: ['yeniceri', 'akinci', 'azap', 'humbaraci'], kur(b) {
        let a = b.kat(1300, ZEMIN, 180, { dusman: true });
        let c = b.kat(1480, ZEMIN, 180, { dusman: true });
        b.kat(1300, a, 180, { dusman: true });
        b.kat(1480, c, 180, { dusman: true });
        b.yuvarlak('tahta', 1660, b.sira('tahta', 1600, ZEMIN, 3, 40, 160), 28);
      } },
      { ad: 'Tepedeki Hisar', askerler: ['topcu', 'humbaraci', 'akinci', 'azap'], kur(b) {
        const t = b.tepe(1550, 560, 140);
        let y = b.kule(1450, t, 2, 170, (i) => ({ mat: i ? 'tahta' : 'tas', dusman: true }));
        b.cati('tahta', 1450, y, 180, 55);
        let y2 = b.kat(1680, t, 150, { mat: 'tas', dusman: true });
        b.cati('tahta', 1680, y2, 160, 50);
        b.fici(1570, t);
        b.yuvarlak('tas', 1312, t, 28);
        b.kutu('kerpic', 1200, ZEMIN, 60, 60);
        b.dusman(1200, ZEMIN - 60);
      } },
      { ad: 'Budin Kalesi', askerler: ['yeniceri', 'azap', 'humbaraci', 'topcu', 'akinci'], kur(b) {
        b.hendek(1060, 1160);
        const t = b.tepe(1520, 720, 70);
        b.sira('tas', 1180, t, 2, 60, 90);
        let y = b.kule(1380, t, 3, 160, (i) => ({ mat: i === 0 ? 'tas' : 'tahta', dusman: i !== 1 }));
        b.cati('tahta', 1380, y, 170, 50);
        let m = b.kule(1600, t, 2, 200, { mat: 'tas', ust: 'tahta', dusman: true });
        b.kutu('cini', 1600, m, 60, 60);
        b.fici(1727, t);
        b.kutu('tas', 1780, t, 50, 160);
        b.dusman(1780, t - 160);
      } },
      { ad: 'Mohaç Ovası', askerler: ['akinci', 'azap', 'humbaraci', 'topcu', 'azap'], kur(b) {
        [1180, 1380, 1580, 1780].forEach((x, i) => {
          let y = b.kat(x, ZEMIN, 140, { dusman: true });
          if (i % 2) y = b.kat(x, y, 140, { dusman: true });
          b.cati('tahta', x, y, 150, 45);
        });
        b.fici(1280, ZEMIN); b.fici(1680, ZEMIN);
      } },
      { ad: 'Estergon', askerler: ['topcu', 'humbaraci', 'akinci', 'azap', 'topcu', 'humbaraci'], kur(b) {
        b.kutu('kerpic', 1130, ZEMIN, 60, 100);
        b.dusman(1130, ZEMIN - 100);
        const t = b.tepe(1570, 640, 160);
        let k = b.kule(1420, t, 3, 170, (i) => ({ mat: i ? 'tahta' : 'tas', dusman: true }));
        b.cati('tahta', 1420, k, 180, 55);
        b.fici(1545, t);
        let y = b.kule(1700, t, 2, 230, { mat: 'tas', ust: 'tahta', dusman: true });
        y = b.kat(1700, y, 150, { dusman: true });
        b.cati('tahta', 1700, y, 160, 50);
      } },
    ],
  },
  {
    id: 'kibris', ad: 'Kıbrıs', sehir: 'Magosa', yil: 1571,
    gok: ['#f0785a', '#ffdcaa'], uzak: '#c07a90', deniz: '#4a9cc8', tepeRenk: '#cfae62', zeminRenk: '#a8c850', toprak: '#8a5a30',
    siluet: 'deniz', bayrak: ['#b01e23', '#e8c23a'],
    dusman: { kask: 'morion', c1: '#8e1b22', c2: '#c9ced3' },
    bolumler: [
      { ad: 'Liman Kapısı', askerler: ['akinci', 'azap', 'humbaraci', 'topcu'], kur(b) {
        let y = b.kat(1350, ZEMIN, 200, { mat: 'tas', ust: 'tahta', dusman: true });
        y = b.kat(1350, y, 160, { dusman: true });
        b.kutu('cini', 1350, y, 60, 60);
        b.fici(1660, ZEMIN);
        b.kutu('tahta', 1600, ZEMIN, 30, 200);
        b.kutu('tahta', 1720, ZEMIN, 30, 200);
        const u = b.kutu('tahta', 1660, ZEMIN - 200, 170, 22);
        b.dusman(1660, u);
      } },
      { ad: 'İki Burç', askerler: ['humbaraci', 'topcu', 'azap', 'akinci'], kur(b) {
        b.tepe(1270, 260, 110);
        b.tepe(1680, 300, 150);
        let a = b.kule(1270, ZEMIN - 110, 2, 150, { mat: 'tas', ust: 'tahta', dusman: true });
        b.cati('tas', 1270, a, 160, 45);
        let c = b.kule(1680, ZEMIN - 150, 2, 170, (i) => ({ mat: 'tas', dusman: true, zirhli: i === 1 }));
        b.cati('tahta', 1680, c, 180, 50);
        b.dusman(1470, ZEMIN);
        b.yuvarlak('tas', 1562, ZEMIN - 150, 26);
      } },
      { ad: 'Magosa Kalesi', askerler: ['yeniceri', 'akinci', 'azap', 'humbaraci', 'topcu', 'topcu'], kur(b) {
        b.hendek(1000, 1110);
        const t = b.tepe(1500, 780, 90);
        let s = b.sira('tas', 1120, t, 2, 60, 120);
        b.dusman(1180, s);
        let k1 = b.kule(1360, t, 3, 150, (i) => ({ mat: i < 2 ? 'tas' : 'tahta', dusman: true, zirhli: i === 0 }));
        b.cati('tas', 1360, k1, 160, 45);
        let m = b.kat(1560, t, 200, { mat: 'tas', dusman: true });
        b.fici(1560, m);
        let k2 = b.kule(1760, t, 3, 150, (i) => ({ mat: i < 2 ? 'tas' : 'tahta', dusman: i !== 1, zirhli: i === 2 }));
        b.cati('tas', 1760, k2, 160, 45);
      } },
      { ad: 'Lefkoşa Surları', askerler: ['humbaraci', 'topcu', 'azap', 'akinci', 'humbaraci'], kur(b) {
        const y = b.sira('tas', 1150, ZEMIN, 6, 60, 100);
        for (const x of [1180, 1300, 1420]) b.kutu(x === 1300 ? 'cini' : 'tas', x, y, 60, 50);
        b.fici(1560, ZEMIN);
        b.dusman(1240, y); b.dusman(1360, y);
        let k = b.kule(1700, ZEMIN, 3, 170, (i) => ({ mat: i < 2 ? 'tas' : 'tahta', dusman: true, zirhli: i === 1 }));
        b.cati('tas', 1700, k, 180, 50);
      } },
      { ad: 'Othello Kulesi', askerler: ['yeniceri', 'akinci', 'azap', 'humbaraci', 'topcu', 'topcu'], kur(b) {
        const t = b.tepe(1520, 800, 100);
        let k1 = b.kule(1260, t, 2, 150, { mat: 'tas', dusman: true });
        b.cati('tas', 1260, k1, 160, 45);
        let m = b.kule(1530, t, 4, 200, (i) => ({ mat: i < 2 ? 'tas' : 'tahta', ust: 'tahta', dw: 28, dusman: true, zirhli: i === 0 || i === 3 }));
        b.cati('tas', 1530, m, 210, 55);
        b.fici(1382, t); b.fici(1675, t);
        let k2 = b.kule(1790, t, 2, 140, { mat: 'kerpic', ust: 'tahta', dusman: true });
        b.cati('tahta', 1790, k2, 150, 45);
      } },
    ],
  },
];

/* Sefer düzeni: her ülkede bir yeni asker açılır, bölümler kolaydan zora sıralanır,
 * ülkenin büyük kalesi en sonda. "kod" eski kayıtlarla uyum için bölümün ilk numarasıdır. */
const DUZEN = {
  bizans: { yeni: 'yeniceri', hikaye: "1453. Genç Sultan, Konstantinopolis surlarına bakıyor. Yeniçeriler hazır!",
    sira: ['Surların Önü', 'Gözcü Kulesi', 'Haliç Kıyısı', 'Topkapı Surları', 'Theodosius Surları'],
    askerler: [['yeniceri', 'yeniceri', 'yeniceri'], ['yeniceri', 'yeniceri', 'yeniceri', 'yeniceri'], ['yeniceri', 'yeniceri', 'yeniceri', 'yeniceri', 'yeniceri'], ['yeniceri', 'yeniceri', 'yeniceri', 'yeniceri', 'yeniceri'], ['yeniceri', 'yeniceri', 'yeniceri', 'yeniceri', 'yeniceri', 'yeniceri']] },
  sirbistan: { yeni: 'akinci', hikaye: 'Tuna boylarında akıncılar yol açıyor. Hedef: Semendire!',
    sira: ['Tuna Kıyısı', 'Kerpiç Tabya', 'Güvercinlik Hisarı', 'Semendire Burçları', 'Semendire Kalesi'],
    askerler: [['akinci', 'akinci', 'yeniceri'], ['akinci', 'yeniceri', 'akinci', 'yeniceri'], ['akinci', 'yeniceri', 'akinci', 'yeniceri', 'akinci'], ['yeniceri', 'akinci', 'akinci', 'yeniceri', 'akinci'], ['yeniceri', 'akinci', 'akinci', 'yeniceri', 'akinci', 'yeniceri']] },
  misir: { yeni: 'azap', hikaye: "Çöl sıcağında azaplar saf tuttu. Kahire'nin kapıları zorlanacak.",
    sira: ['Ridaniye', 'Çifte Kule', 'Nil Kıyısı', 'Kahire Kalesi', 'Kale-i Cebel'],
    askerler: [['azap', 'azap', 'yeniceri'], ['azap', 'akinci', 'azap', 'yeniceri', 'akinci'], ['azap', 'akinci', 'azap', 'yeniceri'], ['azap', 'akinci', 'yeniceri', 'azap', 'akinci'], ['azap', 'akinci', 'azap', 'yeniceri', 'akinci', 'azap']] },
  rodos: { yeni: 'humbaraci', hikaye: 'Şövalyelerin taş kalesi denizin ortasında. Humbaracılar barutu hazırladı.',
    sira: ['Sahil Tabyası', 'Şövalye Kulesi', 'Aziz Nikola Kulesi', 'Rodos Surları', 'Üstat Sarayı'],
    askerler: [['humbaraci', 'humbaraci', 'yeniceri', 'akinci'], ['humbaraci', 'akinci', 'azap', 'humbaraci', 'yeniceri'], ['humbaraci', 'yeniceri', 'humbaraci', 'akinci', 'azap'], ['humbaraci', 'azap', 'akinci', 'humbaraci', 'yeniceri', 'akinci'], ['humbaraci', 'azap', 'akinci', 'humbaraci', 'yeniceri', 'humbaraci', 'azap']] },
  bagdat: { yeni: 'topcu', hikaye: "Dicle kıyısında topçular mevzilendi. Bağdat'ın kubbeleri ufukta.",
    sira: ['Dicle Kıyısı', 'Kapalı Çarşı', 'Hurma Tabyası', 'Çifte Kubbe', 'Bağdat Kalesi'],
    askerler: [['topcu', 'yeniceri', 'akinci'], ['azap', 'topcu', 'humbaraci', 'akinci'], ['topcu', 'humbaraci', 'azap', 'akinci'], ['humbaraci', 'topcu', 'azap', 'humbaraci', 'akinci'], ['yeniceri', 'akinci', 'azap', 'humbaraci', 'topcu', 'topcu']] },
  macaristan: { yeni: 'deli', hikaye: "Mohaç ovasında deliler kükrüyor. Budin'e giden yol açılsın!",
    sira: ['Tahta Palanka', 'Tepedeki Hisar', 'Mohaç Ovası', 'Estergon', 'Budin Kalesi'],
    askerler: [['deli', 'deli', 'akinci', 'azap'], ['deli', 'topcu', 'humbaraci', 'akinci'], ['deli', 'akinci', 'azap', 'humbaraci', 'topcu'], ['topcu', 'deli', 'humbaraci', 'akinci', 'azap', 'deli'], ['yeniceri', 'deli', 'humbaraci', 'topcu', 'akinci', 'azap']] },
  kibris: { yeni: 'lagimci', hikaye: 'Magosa surları çok sağlam. Lağımcılar toprağın altından ilerliyor.',
    sira: ['Liman Kapısı', 'İki Burç', 'Lefkoşa Surları', 'Othello Kulesi', 'Magosa Kalesi'],
    askerler: [['lagimci', 'lagimci', 'akinci', 'topcu'], ['lagimci', 'humbaraci', 'topcu', 'deli'], ['lagimci', 'topcu', 'azap', 'akinci', 'humbaraci'], ['deli', 'lagimci', 'azap', 'humbaraci', 'topcu', 'lagimci'], ['yeniceri', 'lagimci', 'deli', 'humbaraci', 'topcu', 'lagimci']] },
};
ULKELER.forEach((u) => {
  const D = DUZEN[u.id];
  const eski = u.bolumler.map((b, i) => Object.assign(b, { kod: `${u.id}-${i + 1}` }));
  u.bolumler = D.sira.map((ad, k) => {
    const b = eski.find((x) => x.ad === ad);
    if (!b) throw new Error('Bölüm yok: ' + ad);
    b.askerler = D.askerler[k];
    return b;
  });
  u.yeniAsker = D.yeni; u.hikaye = D.hikaye;
});

/* Gizli bölümler (easter egg). Ana seferin dışında; ipucuyla bulunur. */
const GIZLI = [
  {
    id: 'lale', ad: "Sultan'ın Bahçesi", sehir: 'Lale Bahçesi', yil: '✦', gizli: true,
    ipucu: 'Ana ekrandaki hilal üç kez parlar…', odul: { sapan: 'lale' }, hikaye: 'Lale hırsızları Sultan’ın bahçesine dadanmış!',
    gok: ['#f48fb1', '#ffe4ef'], uzak: '#d18aa8', deniz: '#7fc8e8', tepeRenk: '#8fd45a', zeminRenk: '#7ccc4a', toprak: '#8a5a30',
    siluet: 'kubbe', lale: true, bayrak: ['#7a2a8a', '#f5b830'],
    dusman: { kask: 'kulah', c1: '#5a2a7a', c2: '#aab4c0' },
    bolumler: [{ ad: "Sultan'ın Bahçesi", askerler: ['yeniceri', 'akinci', 'azap', 'azap', 'yeniceri'], kur(b) {
      // Üç bahçe tepesi, aralarında havuz gibi hendekler
      b.hendek(960, 1060); b.hendek(1280, 1350); b.hendek(1590, 1660);
      const t1 = b.tepe(1170, 220, 110);
      let a = b.kat(1170, t1, 150, { mat: 'cini', ust: 'tahta', dusman: true });
      b.cati('cini', 1170, a, 160, 45);
      const t2 = b.tepe(1470, 240, 170);
      let k = b.kule(1470, t2, 2, 170, (i) => ({ mat: i ? 'cini' : 'tahta', ust: 'tahta', dusman: true }));
      b.cati('tahta', 1470, k, 180, 50);
      const t3 = b.tepe(1780, 240, 120);
      b.fici(1700, t3);
      b.kutu('kerpic', 1800, t3, 60, 60);
      b.dusman(1800, t3 - 60);
      b.dusman(1870, t3);
    } }],
  },
  {
    id: 'gece', ad: 'Gece Baskını', sehir: 'Ay Işığında', yil: '✦', gizli: true,
    ipucu: 'Sancağımızı yedi kez selamla…', odul: { sapan: 'gece' }, hikaye: 'Ay doğdu, düşman uyuyor. Sessizce saldır!',
    gok: ['#0d1838', '#3a4c80'], uzak: '#1c2650', tepeRenk: '#2f5a3a', zeminRenk: '#3a7a3a', toprak: '#4a3220',
    siluet: 'kuleler', gece: true, bayrak: ['#3a3a5a', '#c9d3e0'],
    dusman: { kask: 'kulah', c1: '#2a2a4a', c2: '#9aa3a8' },
    bolumler: [{ ad: 'Gece Baskını', askerler: ['akinci', 'akinci', 'yeniceri', 'azap', 'akinci'], kur(b) {
      // Gittikçe yükselen üç tepe; en yükseği en arkada
      b.hendek(1250, 1325); b.hendek(1555, 1630);
      const t1 = b.tepe(1150, 200, 120);
      let a = b.kat(1150, t1, 140, { dusman: true });
      b.cati('tahta', 1150, a, 150, 45);
      const t2 = b.tepe(1440, 230, 200);
      b.yuvarlak('tas', 1355, t2, 26);
      let m = b.kat(1460, t2, 150, { mat: 'tas', ust: 'tahta', dusman: true });
      b.cati('tahta', 1460, m, 160, 45);
      const t3 = b.tepe(1760, 260, 280);
      let c = b.kule(1770, t3, 2, 150, (i) => ({ mat: i ? 'tahta' : 'tas', dusman: true }));
      b.cati('tahta', 1770, c, 160, 45);
      b.fici(1662, t3);
    } }],
  },
  {
    id: 'hazine', ad: 'Korsan Koyu', sehir: 'Kayıp Hazine', yil: '✦', gizli: true,
    ipucu: "Çark-ı Felek'te bir anahtar saklı…", odul: { akce: 500 }, hikaye: 'Korsanlar hazineyi koya saklamış. Geri al!',
    gok: ['#2a9ad8', '#c8f0ff'], uzak: '#4a8ab0', deniz: '#2a8ac8', tepeRenk: '#e6d08a', zeminRenk: '#e3c86a', toprak: '#b08a4a',
    siluet: 'deniz', bayrak: ['#1b1310', '#f2f2f2'],
    dusman: { kask: 'morion', c1: '#2a2a2a', c2: '#c9ced3' },
    bolumler: [{ ad: 'Korsan Koyu', askerler: ['humbaraci', 'topcu', 'yeniceri', 'akinci', 'azap'], kur(b) {
      // Denizin ortasında üç ada; geniş hendekler
      b.hendek(900, 1020); b.hendek(1220, 1320); b.hendek(1540, 1620);
      const t1 = b.tepe(1120, 200, 90);
      const y = b.sira('tahta', 1030, t1, 3, 46, 40);
      b.dusman(1099, y);
      b.fici(1195, t1);
      const t2 = b.tepe(1430, 220, 150);
      let k = b.kule(1430, t2, 2, 150, (i) => ({ mat: i ? 'tahta' : 'tas', dusman: true }));
      b.cati('tas', 1430, k, 160, 45);
      const t3 = b.tepe(1760, 280, 110);
      b.kutu('tahta', 1660, t3, 24, 120); b.kutu('tahta', 1860, t3, 24, 120);
      const d = b.kutu('tahta', 1760, t3 - 120, 240, 22);
      b.dusman(1720, d); b.dusman(1800, d);
      b.fici(1760, t3);
      b.yuvarlak('tahta', 1710, t3, 22);
    } }],
  },
];
GIZLI.forEach((u) => { u.bolumler[0].kod = 'gizli-' + u.id; });

/* Tüm bölümler: önce ana sefer (kilit açma sırası), en sonda gizliler */
const TUM_ULKELER = [...ULKELER, ...GIZLI];
const TUM_BOLUMLER = [];
TUM_ULKELER.forEach((u, ui) => u.bolumler.forEach((bl, bi) => TUM_BOLUMLER.push({ ulke: u, ui, bi, bolum: bl, id: bl.kod, gizli: !!u.gizli })));
