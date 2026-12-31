// Ekranlar ve arayüz: yükleme, ana ekran, oyun içi göstergeler, dükkân, görevler
import { K, kaydet, sifirla, seviye, GOREV, gorevDurum, say, BIRIM, DUKKAN, KAHRAMAN, GUC, donem, bul } from './veri.js';
import * as S from './ses.js';
const $ = (s) => document.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), say1 = (n) => Math.floor(n).toLocaleString('en-US');
let O = null, panel = null, ekran = 'yukleme';

/* ---------- yükleme: çubuk gerçek adımlara bağlı ---------- */
let adimlar = 0; const TOPLAM = 7, ilerle = () => { adimlar++; $('#cubuk i').style.width = adimlar / TOPLAM * 100 + '%'; $('#cubuk').setAttribute('aria-valuenow', Math.round(adimlar / TOPLAM * 100)); };
const resim = (u) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = () => { ilerle(); r(); }; i.src = u; });
// Açılış hatası: 3B kapalıysa bunu söyler; başka hatada (ör. güncelleme sırasında eski-yeni dosya karışması) dosyaları bir kez tazeleyip yeniden açar
async function tazele() {
  try { for (const k of await caches.keys()) if (k.startsWith('saltski-')) await caches.delete(k); } catch (e) {}
  try { await Promise.all(['./', 'stil.css', 'js/ana.js', 'js/oyun.js', 'js/modeller.js', 'js/veri.js', 'js/ses.js', 'vendor/three.module.min.js'].map((u) => fetch(u, { cache: 'reload' }))); } catch (e) {}
  location.reload();
}
function acilmadi(e) {
  console.error(e); const y = $('#yukYazi'); let ilk = false; try { ilk = !sessionStorage.getItem('saltski.tazele'); if (ilk) sessionStorage.setItem('saltski.tazele', '1'); } catch (x) {}
  if (!e.webgl && ilk) { y.textContent = 'Updating the game…'; tazele(); return; }
  y.innerHTML = (e.webgl ? '3D graphics (WebGL) are off in this browser. Open the game in Safari or Chrome.' : 'The game could not load. Check your connection.') + `<br><small>${esc(e.message).slice(0, 140)}</small><br><button class="btn ana kucuk" id="yeniden">Try again</button>`; $('#yeniden').onclick = tazele;
}
const nefes = () => new Promise((r) => setTimeout(r, 30));
(async () => {
  const t0 = performance.now();
  try {
    await Promise.all([resim('assets/menu.jpg'), resim('assets/logo.png'), resim('assets/devam.jpg'), import('./oyun.js').then((m) => { O = m; ilerle(); })]);
    await nefes(); O.kur($('#tuval')); ilerle(); await nefes(); O.isit(); ilerle(); await nefes(); await (document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]) : 0); ilerle();
  } catch (e) { acilmadi(e); return; }
  try { sessionStorage.removeItem('saltski.tazele'); } catch (e) {}
  setTimeout(() => goster('menu'), Math.max(350, 1500 - (performance.now() - t0))); requestAnimationFrame(dongu);
})();

function goster(e) { ekran = e; for (const x of ['yukleme', 'menu', 'oyun']) $('#' + x).hidden = x !== e; if (e === 'menu') { menuYaz(); S.muzikTur(false); } if (e === 'oyun') { $('#oyun').prepend($('#tuval')); O.boyutla(); } }
function menuYaz() {
  $('#mAltin').textContent = say1(K.altin); $('#mElmas').textContent = say1(K.elmas); $('#mTuz').textContent = say1(K.tuz); const s = seviye(); $('#mAd').textContent = K.ad; $('#mSv').textContent = 'LV. ' + s.n; $('#mXp').style.width = s.xp / s.gerek * 100 + '%';
  let n = 0; for (const t in GOREV) { const g = gorevDurum(t); n += GOREV[t].l.filter((x) => (g.s[x.k] || 0) >= x.n && !g.alinan.includes(x.id)).length; } $('#gorevSay').hidden = !n; $('#gorevSay').textContent = n;
}

/* ---------- oyun ---------- */
let son = 0, metin = {};
const yaz = (id, v) => { if (metin[id] !== v) { metin[id] = v; $(id).textContent = v; } };
function dongu(t) {
  requestAnimationFrame(dongu); const dt = Math.min(.1, (t - son) / 1000 || 0); son = t;
  if (ekran === 'oyun') { O.guncelle(dt); O.ciz(); } else if (panel && $('#vitrin')) O.vitrinCiz(dt);
}
function oyna() { odenen = 0; bedavaVar = true; $('#yakalandi').hidden = $('#devam').hidden = true; kapat(); S.sesAc(); S.muzikBasla(); goster('oyun'); $('#ipucu').textContent = 'Swipe left or right to dodge · up to jump · down to duck'; $('#ipucu').hidden = K.ogretici >= 3; $('#bolge').textContent = 'SALT MINE – ESCAPE!'; $('#bolge').classList.remove('gizli'); setTimeout(() => $('#bolge').classList.add('gizli'), 4500); O.basla(olay); }
let uyariZ = 0, bolgeZ = 0;
function uyari(m) { const u = $('#uyari'); u.textContent = m; u.classList.add('ac'); clearTimeout(uyariZ); uyariZ = setTimeout(() => u.classList.remove('ac'), 1500); }
const SIMGE = { miknatis: 'miknatis', hizG: 'hiz', kalkan: 'kalkan', ucus: 'roket' };
function olay(ne, v) {
  if (ne === 'kare') {
    yaz('#hAltin', say1(v.s.altin)); yaz('#hTuz', say1(v.s.tuz)); yaz('#hElmas', say1(v.s.elmas)); yaz('#hPuan', say1(O.puan())); yaz('#hMetre', say1(v.d) + ' m');
    const u = Math.round(Math.max(0, v.uzak) * 100); if (metin.u !== u) { metin.u = u; $('#kovala').style.setProperty('--u', u + '%'); $('#kovala').classList.toggle('tehlike', u < 45); }
    if (v.t > 9 && !$('#ipucu').hidden) { $('#ipucu').hidden = true; K.ogretici++; kaydet(); }
    for (const k in SIMGE) { const a = v[k] > 0, e = $('#g-' + SIMGE[k]); if (e.hidden === a) e.hidden = !a; if (a) { e.style.setProperty('--p', v[k] / v['top' + SIMGE[k]] * 360 + 'deg'); yaz('#g-' + SIMGE[k] + ' b', Math.ceil(v[k]) + 's'); } }
  } else if (ne === 'uyari') uyari(v); else if (ne === 'guc') uyari(v + '!');
  else if (ne === 'bolge') { $('#bolge').textContent = v ? 'SALT MINE' : 'SNOWY ALPS'; $('#bolge').classList.remove('gizli'); clearTimeout(bolgeZ); bolgeZ = setTimeout(() => $('#bolge').classList.add('gizli'), 2600); }
  else if (ne === 'yakalandi') { $('#yakalandi').hidden = false; $('#uyari').classList.remove('ac'); }
  else if (ne === 'kar') { const f = $('#karFlas'); f.hidden = true; void f.offsetWidth; f.hidden = false; setTimeout(() => { f.hidden = true; }, 800); }
  else if (ne === 'sor') devamSor(v); else if (ne === 'bitti') bitti(v);
}
// "Continue?" ekranı: elmasla ya da turda bir kez ücretsiz devam
let odenen = 0, bedavaVar = true;
const bedel = () => Math.pow(2, odenen);
function devamSor(v) {
  S.muzikDur(); $('#yakalandi').hidden = true; $('#devam').hidden = false; $('#dElmas').textContent = K.elmas > 999 ? '999' : K.elmas; $('#dFiyat').textContent = bedel(); $('#dOde').setAttribute('aria-label', `Continue for ${bedel()} diamonds`); $('#dOde').disabled = K.elmas < bedel(); $('#dReklam').disabled = !bedavaVar;
  const h = donem('hafta'), en = Math.max(0, ...K.skorlar.filter((x) => donem('hafta', new Date(x.t)) === h).map((x) => x.p)), fark = en - v.puan;
  $('#dMesaj').innerHTML = !en ? `This is your first <b>Top Run</b> of the week: <b>${say1(v.puan)} points</b>!` : fark >= 0 ? `Only <b>${say1(fark + 1)} points</b> to go to beat this week's <b>Top Run</b>!` : `New <b>Top Run</b> of the week: <b>${say1(v.puan)} points</b>!`;
  $('#dRekor').textContent = !K.enSkor || v.puan > K.enSkor ? 'You are setting a new record!' : v.puan > K.enSkor * .75 ? "You're so close to your record!" : 'Keep going, the mountain is waiting!';
}
function devamEt(bonus) { $('#devam').hidden = true; S.muzikBasla(); O.devamEt(bonus); }
function bitti(s) {
  S.muzikDur(); const once = seviye().n, xp = Math.round(s.metre / 10 + s.kacinma * 2 + s.ziplama * 2 + s.kayma * 2), rekor = s.metre > K.enUzak && K.enUzak > 0;
  K.altin += s.altin; K.elmas += s.elmas; K.tuz += s.tuz; K.xp += xp; K.enUzak = Math.max(K.enUzak, s.metre); K.enSkor = Math.max(K.enSkor, s.puan);
  say({ altin: s.altin, tuz: s.tuz, metre: s.metre, kacinma: s.kacinma, ziplama: s.ziplama, guc: s.guc, tur: s.metre >= 500 ? 1 : 0 });
  K.skorlar.push({ t: Date.now(), p: s.puan, m: s.metre, a: s.altin }); K.skorlar = K.skorlar.sort((a, b) => b.p - a.p).filter((x, i) => i < 30 || Date.now() - x.t < 32 * 864e5).slice(0, 300); kaydet();
  const sv = seviye(), g = gorevDurum('gun');
  ac(`<h2>${rekor ? 'New best distance!' : 'The bear got you!'}</h2>
    <div class="buyukSkor"><b>${say1(s.puan)}</b><span>score</span></div>
    <dl class="ozet"><div><dt>Distance</dt><dd>${say1(s.metre)} m</dd></div><div><dt>Best</dt><dd>${say1(K.enUzak)} m</dd></div><div><dt>Gold</dt><dd>+${say1(s.altin)}</dd></div><div><dt>Diamonds</dt><dd>+${s.elmas}</dd></div><div><dt>Salt</dt><dd>+${s.tuz}</dd></div><div><dt>XP</dt><dd>+${xp}</dd></div></dl>
    <div class="satirBar"><span>Level ${sv.n}${sv.n > once ? ' – level up!' : ''}</span><span>${sv.xp} / ${sv.gerek} XP</span><i style="--w:${sv.xp / sv.gerek * 100}%"></i></div>
    ${GOREV.gun.l.filter((x) => !g.alinan.includes(x.id)).slice(0, 2).map((x) => { const d = Math.min(x.n, Math.floor(g.s[x.k] || 0)); return `<div class="satirBar"><span>${x.t}</span><span>${say1(d)} / ${say1(x.n)}</span><i style="--w:${d / x.n * 100}%"></i></div>`; }).join('')}
    <button class="btn ana" data-is="oyna">Play again</button><button class="btn" data-is="menu">Main menu</button>`, 'bitti', true);
}
function dur() { if (O.durum !== 'oyun') return; O.duraklat(true); S.kayma(0); S.sesDur(true); ac('<h2>Paused</h2><button class="btn ana" data-is="devam">Resume</button><button class="btn" data-is="menu">Quit to main menu</button>', 'dur', true); }

/* ---------- paneller ---------- */
function ac(h, ad, kilit) { panel = ad; const p = $('#panel'); p.hidden = false; p.dataset.kilit = kilit ? 1 : ''; $('#pIc').innerHTML = (kilit ? '' : '<button class="kapat" data-is="kapat" aria-label="Close">×</button>') + h; $('#pIc').className = 'kart ' + ad; $('#pIc').scrollTop = 0; }
function kapat() { if ($('#vitrin') && $('#vitrin').contains($('#tuval'))) $('#oyun').prepend($('#tuval')); panel = null; $('#panel').hidden = true; $('#pIc').innerHTML = ''; }
const para = '<div class="para"><span class="s altin"></span><b data-c="altin"></b><span class="s elmas"></span><b data-c="elmas"></b><span class="s tuz"></span><b data-c="tuz"></b></div>', paraYaz = () => document.querySelectorAll('[data-c]').forEach((e) => { e.textContent = say1(K[e.dataset.c]); });
const fiyat = (x) => `<span class="s ${x.p || 'altin'}"></span>${say1(x.f)}`;
let kat = 'kayak', bak = null;
function dukkan(k = kat) {
  kat = k; bak = bak && bul(kat, bak) ? bak : K.secili[kat]; const kah = kat === 'kahraman', l = kah ? KAHRAMAN : kat === 'guc' ? [] : DUKKAN[kat][1];
  const v = $('#vitrin'); if (v && v.contains($('#tuval'))) $('#oyun').prepend($('#tuval'));
  const x = kat === 'guc' ? null : bul(kat, bak), var_ = x && K.sahip[kat].includes(x.id), sec = x && K.secili[kat] === x.id;
  ac(`<h2>${kah ? 'Heroes' : 'Shop'}</h2>${para}
    ${kah ? '' : `<div class="sekmeler">${[...Object.entries(DUKKAN).map(([a, b]) => [a, b[0]]), ['guc', 'Power-ups']].map(([a, b]) => `<button data-kat="${a}" aria-pressed="${a === kat}">${b}</button>`).join('')}</div>`}
    ${kat === 'guc' ? `<p>Upgrades use salt. Each level adds 1.5 seconds.</p>${Object.entries(GUC).map(([a, g]) => { const n = K.guc[a], f = 15 + n * 20; return `<div class="gucSatir"><span class="gs ${a}"></span><div><b>${g.ad}</b><small>${g.acik} ${g.sure + n * 1.5} s</small><span class="nokta">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < n ? 'd' : ''}"></i>`).join('')}</span></div>${n < 5 ? `<button class="btn kucuk" data-guc="${a}" ${K.tuz < f ? 'disabled' : ''}><span class="s tuz"></span>${f}</button>` : '<b>Max</b>'}</div>`; }).join('')}`
    : `<div id="vitrin"></div><div class="urunBas"><b>${x.ad}</b>${sec ? '<button class="btn kucuk" disabled>Equipped</button>' : var_ ? `<button class="btn kucuk ana" data-tak="${x.id}">Equip</button>` : `<button class="btn kucuk ana" data-al="${x.id}" ${K[x.p || 'altin'] < x.f ? 'disabled' : ''}>Buy ${fiyat(x)}</button>`}</div>
    <div class="izgara">${l.map((u) => `<button data-bak="${u.id}" aria-pressed="${u.id === bak}"><span class="renkler">${(u.renk || [u.ten, u.sac]).map((r) => `<i style="background:${r}"></i>`).join('')}</span><b>${u.ad}</b><small>${K.secili[kat] === u.id ? 'Equipped' : K.sahip[kat].includes(u.id) ? 'Owned' : fiyat(u)}</small></button>`).join('')}</div>`}`, 'dukkan');
  paraYaz(); if (kat !== 'guc') { $('#vitrin').append($('#tuval')); O.vitrin({ [kat]: bak }); }
}
let gTur = 'gun', lTur = 'gun';
function gorevler() { const g = gorevDurum(gTur); ac(`<h2>Missions</h2><div class="sekmeler">${Object.entries(GOREV).map(([a, b]) => `<button data-gt="${a}" aria-pressed="${a === gTur}">${b.ad}</button>`).join('')}</div>
  ${GOREV[gTur].l.map((x) => { const d = Math.min(x.n, Math.floor(g.s[x.k] || 0)), al = g.alinan.includes(x.id); return `<div class="gorev"><div class="satirBar"><span>${x.t}</span><span>${say1(d)} / ${say1(x.n)}</span><i style="--w:${d / x.n * 100}%"></i></div><button class="btn kucuk ${d >= x.n && !al ? 'ana' : ''}" data-odul="${x.id}" ${d < x.n || al ? 'disabled' : ''}>${al ? 'Claimed' : Object.entries(x.o).map(([b, n]) => `<span class="s ${b}"></span>${say1(n)}`).join(' ')}</button></div>`; }).join('')}`, 'gorevler'); }
function liderlik() { const a = donem(lTur), hepsi = K.skorlar.filter((x) => donem(lTur, new Date(x.t)) === a).sort((x, y) => y.p - x.p), l = hepsi.filter((x) => x.p >= 1000).slice(0, 10);
  ac(`<h2>Leaderboard</h2><div class="sekmeler">${[['gun', 'Today'], ['hafta', 'This week'], ['ay', 'This month']].map(([x, y]) => `<button data-lt="${x}" aria-pressed="${x === lTur}">${y}</button>`).join('')}</div><p>Best runs on this device. Runs need 1,000 points to qualify. Online rankings come later.</p>
  ${l.length ? `<ol class="siralama">${l.map((x) => `<li><b>${say1(x.p)}</b><span>${say1(x.m)} m</span><span><span class="s altin"></span>${say1(x.a)}</span></li>`).join('')}</ol>` : '<p><b>No qualifying runs yet.</b> Score 1,000 points to appear here.</p>'}`, 'lider'); }
function ayarlar() { ac(`<h2>Settings</h2><label class="ayar">Music<input type="checkbox" id="aMuzik" ${K.ayar.muzik ? 'checked' : ''}></label><label class="ayar">Sound effects<input type="checkbox" id="aSes" ${K.ayar.ses ? 'checked' : ''}></label><label class="ayar">Player name<input id="aAd" maxlength="14" value="${esc(K.ad)}"></label><p>Controls: swipe, or arrow keys / WASD. P pauses.</p><button class="btn" data-is="sifirla">Reset all progress</button>`, 'ayarlar'); }
const IS = { oyna, kapat, dur,
  devamElmas() { const b = bedel(); if (O.durum !== 'sor' || K.elmas < b) return; K.elmas -= b; odenen++; kaydet(); devamEt(false); },
  devamReklam() { if (O.durum !== 'sor' || !bedavaVar) return; bedavaVar = false; devamEt(true); uyari('No ads yet, so this one is free!'); },
  vazgec() { $('#devam').hidden = true; O.vazgec(); }, dukkan: () => { bak = null; dukkan(kat === 'kahraman' ? 'kayak' : kat); }, kahraman: () => { bak = null; dukkan('kahraman'); }, gorevler, lider: liderlik, ayarlar,
  menu() { O.birak(); S.sesDur(false); S.muzikDur(); kapat(); goster('menu'); }, devam() { kapat(); S.sesDur(false); O.duraklat(false); },
  reklam() { ac('<h2>No ads</h2><p>This version has no ads, so there is nothing to buy yet. The purchase will be connected when the game goes to the app stores.</p><button class="btn ana" data-is="kapat">OK</button>', 'reklam'); },
  karistir() { for (const k in DUKKAN) K.secili[k] = K.sahip[k][Math.random() * K.sahip[k].length | 0]; kaydet(); bak = null; dukkan(kat === 'kahraman' || kat === 'guc' ? 'kayak' : kat); },
  sifirla(e) { if (!e.dataset.emin) { e.dataset.emin = 1; e.textContent = 'Tap again to erase everything'; return; } sifirla(); kapat(); menuYaz(); } };
document.addEventListener('click', (ev) => {
  const e = ev.target.closest('button'); if (!e) return; S.sesAc(); S.cal.tik(); const d = e.dataset;
  if (d.gear) { bak = null; dukkan(d.gear); } else if (d.is) IS[d.is](e);
  else if (d.kat) { bak = null; dukkan(d.kat); } else if (d.bak) { bak = d.bak; const y = $('#pIc').scrollTop; dukkan(); $('#pIc').scrollTop = y; }
  else if (d.al) { const x = bul(kat, d.al), p = x.p || 'altin'; if (K[p] < x.f || K.sahip[kat].includes(x.id)) return; K[p] -= x.f; K.sahip[kat].push(x.id); K.secili[kat] = x.id; kaydet(); S.cal.elmas(); dukkan(); menuYaz(); }
  else if (d.tak) { K.secili[kat] = d.tak; kaydet(); dukkan(); } else if (d.guc) { const f = 15 + K.guc[d.guc] * 20; if (K.tuz < f || K.guc[d.guc] >= 5) return; K.tuz -= f; K.guc[d.guc]++; kaydet(); S.cal.tuz(); dukkan(); menuYaz(); }
  else if (d.gt) { gTur = d.gt; gorevler(); } else if (d.lt) { lTur = d.lt; liderlik(); }
  else if (d.odul) { const x = GOREV[gTur].l.find((q) => q.id === d.odul), g = gorevDurum(gTur); if ((g.s[x.k] || 0) < x.n || g.alinan.includes(x.id)) return; g.alinan.push(x.id); for (const b in x.o) K[b] += x.o[b]; kaydet(); S.cal.elmas(); gorevler(); menuYaz(); }
});
$('#panel').addEventListener('click', (e) => { if (e.target.id === 'panel' && !e.target.dataset.kilit) { kapat(); menuYaz(); } });
$('#panel').addEventListener('change', (e) => { if (e.target.id === 'aMuzik') K.ayar.muzik = e.target.checked; if (e.target.id === 'aSes') K.ayar.ses = e.target.checked; if (e.target.id === 'aAd') K.ad = e.target.value.trim() || 'Skier'; S.sesAyar(); kaydet(); menuYaz(); });

/* ---------- kontroller ---------- */
const TUS = { ArrowLeft: 'sol', KeyA: 'sol', ArrowRight: 'sag', KeyD: 'sag', ArrowUp: 'yukari', KeyW: 'yukari', Space: 'yukari', ArrowDown: 'asagi', KeyS: 'asagi' };
addEventListener('keydown', (e) => { if (e.code === 'Escape' && panel && !$('#panel').dataset.kilit) { kapat(); menuYaz(); return; } if (ekran !== 'oyun' || panel) return; if (e.code === 'KeyP' || e.code === 'Escape') { dur(); return; } if (TUS[e.code]) { e.preventDefault(); if (!e.repeat) O.komut(TUS[e.code]); } });
let bas = null; const alan = $('#oyun');
alan.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) bas = { x: e.clientX, y: e.clientY, i: e.pointerId }; });
addEventListener('pointermove', (e) => { if (!bas || e.pointerId !== bas.i) return; const x = e.clientX - bas.x, y = e.clientY - bas.y; if (Math.max(Math.abs(x), Math.abs(y)) < 26) return; O.komut(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'sol' : 'sag') : (y < 0 ? 'yukari' : 'asagi')); bas = null; });
for (const o of ['pointerup', 'pointercancel']) addEventListener(o, () => { bas = null; });
addEventListener('pagehide', () => { if (O && O.durum === 'sor') IS.vazgec(); }); // devam ekranında kapatılırsa tur kaydedilsin
addEventListener('resize', () => O && O.boyutla()); document.addEventListener('visibilitychange', () => { if (document.hidden && ekran === 'oyun' && O) dur(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
window.saltski = { get O() { return O; }, K, S }; // test ve hata ayıklama için
