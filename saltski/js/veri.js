// Oyunun verileri ve kayıt sistemi (localStorage)
export const KAYAK = [
  { id: 'sunset', ad: 'Sunset', renk: ['#19b5a5', '#ff6f61', '#ffd23f'], f: 0 },
  { id: 'red', ad: 'Classic red', renk: ['#e0202b', '#ffffff', '#8f0f18'], f: 1500 },
  { id: 'blue', ad: 'Blue racing', renk: ['#1f6fe5', '#ffffff', '#0b2f73'], f: 3000 },
  { id: 'neon', ad: 'Neon green', renk: ['#4dff3a', '#10261a', '#c8ff3a'], f: 5000 },
  { id: 'black', ad: 'Black pro', renk: ['#17191f', '#e03a3a', '#5a5f6b'], f: 8000 },
  { id: 'crystal', ad: 'Purple crystal', renk: ['#8a3df0', '#d9b3ff', '#4a14a0'], f: 40, p: 'elmas' },
  { id: 'salt', ad: 'Salt crystal', renk: ['#dff6ff', '#8fdcff', '#ffffff'], f: 150, p: 'tuz' },
  { id: 'gold', ad: 'Golden legend', renk: ['#ffc21a', '#fff0a8', '#b87900'], f: 120, p: 'elmas' }];
export const SAPKA = [
  { id: 'pom', ad: 'Pompom beanie', renk: ['#22a69a', '#ff7a6b', '#ff7a6b'], f: 0 },
  { id: 'teal', ad: 'Teal helmet', kask: 1, renk: ['#22b3a4', '#0f6f68', '#ffffff'], f: 2000 },
  { id: 'berry', ad: 'Berry beanie', renk: ['#a82458', '#ffd1e0', '#ffffff'], f: 1200 },
  { id: 'redk', ad: 'Red helmet', kask: 1, renk: ['#d9222f', '#7d0d16', '#ffffff'], f: 3500 },
  { id: 'goldk', ad: 'Gold helmet', kask: 1, renk: ['#ffc21a', '#a86c00', '#ffffff'], f: 60, p: 'elmas' }];
export const GOZLUK = [
  { id: 'fire', ad: 'Fire lens', renk: ['#33414f', '#ff8a2a'], f: 0 },
  { id: 'ice', ad: 'Ice lens', renk: ['#f2f6fa', '#38c6ff'], f: 1000 },
  { id: 'violet', ad: 'Violet lens', renk: ['#d95a7a', '#7a4dff'], f: 2500 },
  { id: 'saltg', ad: 'Salt lens', renk: ['#ffffff', '#c9f4ff'], f: 80, p: 'tuz' }];
export const MONT = [
  { id: 'coral', ad: 'Coral & teal', renk: ['#1fae9f', '#ff6f66', '#2f5668'], f: 0 },
  { id: 'redm', ad: 'Red Alpine', renk: ['#d8202c', '#a5121d', '#eef1f4'], f: 2500 },
  { id: 'sky', ad: 'Sky blue', renk: ['#2c8df2', '#ffffff', '#24304a'], f: 3000 },
  { id: 'sun', ad: 'Sunny', renk: ['#ffbf1f', '#ff7a1a', '#3a3f55'], f: 4500 },
  { id: 'night', ad: 'Night pro', renk: ['#20242f', '#8a3df0', '#14161d'], f: 45, p: 'elmas' },
  { id: 'saltm', ad: 'Salt armour', renk: ['#eafaff', '#7fd4f5', '#a9c3d3'], f: 250, p: 'tuz' }];
export const KAHRAMAN = [
  { id: 'mia', ad: 'Mia', ten: '#f0b58f', sac: '#5a3320', boy: 1, en: 1, uzun: 1, f: 0 },
  { id: 'leo', ad: 'Leo', ten: '#d9996c', sac: '#2b1b14', boy: 1.06, en: 1.12, uzun: 0, f: 4000 },
  { id: 'lily', ad: 'Little Lily', ten: '#f7c9a6', sac: '#d99a3a', boy: .8, en: .95, uzun: 1, f: 6000 },
  { id: 'max', ad: 'Little Max', ten: '#8a5637', sac: '#1b1310', boy: .8, en: 1, uzun: 0, f: 6000 },
  { id: 'rosa', ad: 'Grandma Rosa', ten: '#efbf9f', sac: '#e4e4ea', boy: .93, en: 1.22, uzun: 1, f: 60, p: 'elmas' },
  { id: 'otto', ad: 'Grandpa Otto', ten: '#e9ad8c', sac: '#f3f3f3', boy: .98, en: 1.32, uzun: 0, sakal: 1, f: 80, p: 'elmas' }];
export const GUC = {
  miknatis: { ad: 'Gold magnet', sure: 10, renk: '#ff4b4b', acik: 'Pulls in nearby gold.' },
  hiz: { ad: 'Speed boost', sure: 5, renk: '#ffb01f', acik: 'Go faster and smash through obstacles.' },
  kalkan: { ad: 'Shield', sure: 12, renk: '#38b6ff', acik: 'Blocks one crash.' },
  roket: { ad: 'Rocket wings', sure: 7, renk: '#b06bff', acik: 'Fly above the track.' } };
export const GOREV = {
  gun: { ad: 'Daily', l: [
    { id: 'g1', t: 'Collect 500 gold', k: 'altin', n: 500, o: { altin: 600 } },
    { id: 'g2', t: 'Ski 2,000 m', k: 'metre', n: 2000, o: { altin: 500, elmas: 2 } },
    { id: 'g3', t: 'Avoid 20 obstacles', k: 'kacinma', n: 20, o: { altin: 300 } },
    { id: 'g4', t: 'Collect 10 salt crystals', k: 'tuz', n: 10, o: { elmas: 3 } },
    { id: 'g5', t: 'Use 3 power-ups', k: 'guc', n: 3, o: { altin: 400 } }] },
  hafta: { ad: 'Weekly', l: [
    { id: 'h1', t: 'Ski 20,000 m', k: 'metre', n: 20000, o: { altin: 4000, elmas: 10 } },
    { id: 'h2', t: 'Collect 5,000 gold', k: 'altin', n: 5000, o: { elmas: 15 } },
    { id: 'h3', t: 'Finish 10 runs of 500 m or more', k: 'tur', n: 10, o: { altin: 3000 } },
    { id: 'h4', t: 'Make 20 clean jumps', k: 'ziplama', n: 20, o: { tuz: 25 } }] },
  ay: { ad: 'Monthly', l: [
    { id: 'a1', t: 'Ski 80,000 m', k: 'metre', n: 80000, o: { altin: 15000, elmas: 40 } },
    { id: 'a2', t: 'Collect 300 salt crystals', k: 'tuz', n: 300, o: { elmas: 50 } }] } };
export const BIRIM = { altin: 'gold', elmas: 'diamonds', tuz: 'salt' };
export const DUKKAN = { kayak: ['Skis', KAYAK], sapka: ['Headwear', SAPKA], gozluk: ['Goggles', GOZLUK], mont: ['Jackets', MONT] };

const ANAHTAR = 'saltski.v1';
const varsayilan = () => ({ ad: 'Skier', altin: 10000, elmas: 50, tuz: 0, xp: 0, enUzak: 0, enSkor: 0,
  sahip: { kayak: ['sunset'], sapka: ['pom'], gozluk: ['fire'], mont: ['coral'], kahraman: ['mia'] },
  secili: { kayak: 'sunset', sapka: 'pom', gozluk: 'fire', mont: 'coral', kahraman: 'mia' },
  guc: { miknatis: 0, hiz: 0, kalkan: 0, roket: 0 }, gorev: {}, skorlar: [], ayar: { muzik: true, ses: true }, ogretici: 0 });
export const K = varsayilan();
try {
  const v = JSON.parse(localStorage.getItem(ANAHTAR));
  if (v) { const d = varsayilan(); Object.assign(K, v); for (const a of ['sahip', 'secili', 'guc', 'ayar']) K[a] = Object.assign(d[a], v[a]); }
} catch (e) {}
export function kaydet() { try { localStorage.setItem(ANAHTAR, JSON.stringify(K)); } catch (e) {} }
export function sifirla() { for (const k of Object.keys(K)) delete K[k]; Object.assign(K, varsayilan()); kaydet(); }

// Seviye: n. seviyeden sonrakine geçmek için 100 + 60*(n-1) XP
export function seviye(xp = K.xp) { let n = 1, g = 100; while (xp >= g) { xp -= g; n++; g = 100 + 60 * (n - 1); } return { n, xp, gerek: g }; }

// Dönem anahtarları cihazın yerel saatine göre
export function donem(tur, t = new Date()) {
  const d = new Date(t.getFullYear(), t.getMonth(), t.getDate());
  if (tur === 'ay') return `${d.getFullYear()}-${d.getMonth() + 1}`;
  if (tur === 'hafta') d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
export function gorevDurum(tur) {
  const a = donem(tur); let g = K.gorev[tur];
  if (!g || g.a !== a) g = K.gorev[tur] = { a, s: {}, alinan: [] };
  return g;
}
export function say(istat) { for (const tur in GOREV) { const g = gorevDurum(tur); for (const k in istat) g.s[k] = (g.s[k] || 0) + istat[k]; } }
export const bul = (kat, id) => (kat === 'kahraman' ? KAHRAMAN : DUKKAN[kat][1]).find((x) => x.id === id);
export const gorunus = (degis = {}) => { const s = Object.assign({}, K.secili, degis), o = {}; for (const k in s) o[k] = bul(k, s[k]) || (k === 'kahraman' ? KAHRAMAN : DUKKAN[k][1])[0]; return o; };
