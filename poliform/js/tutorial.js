/* =====================================================================
 * tutorial.js — Etkileşimli öğretici
 *
 * Sabit başlangıçlı gerçek bir solo oyun üzerinde adım adım ilerler:
 *   • Ekran kararır, yalnızca ilgili bölge açık kalır ("spotlight").
 *     Açık bölgenin dışındaki dokunuşlar engellenir.
 *   • Konuşma balonu ne yapılacağını söyler.
 *   • Adım ya "İleri" ile, ya da oyuncu istenen şeyi yapınca
 *     (oyun olayı: cardTaken / placed / complete / upgraded / masterStart / masterEnd) ilerler.
 *   • `point` verilen adımlarda zıplayan bir 👇 işareti basılacak düğmeyi gösterir.
 * Adımlar STEPS dizisinde; metinleri değiştirmek veya adım eklemek kolay.
 * ===================================================================== */
'use strict';

const TUTORIAL_KEY = 'poliform.tutorialDone';

const TUTORIAL_SETUP = {
  mode: 'solo',
  tutorial: true,
  // w01: 3 karelik L kartı → İkili + Tekli ile tam dolar, ödül: Köşe Üçlü
  market: { white: ['w01', 'w05', 'w02', 'w12'], black: ['b12', 'b04', 'b14', 'b02'] },
};

/* Hedef seçiciler: her çağrıda taze DOM öğesi döndürür (render DOM'u yeniler). */
const T$ = {
  actions: () => [$('tbActions'), $('tbRound')],
  scores: () => [document.querySelector('.tb-right')],
  whiteCard: () => [document.querySelector('#marketWhite .mcard[data-idx="0"]')],
  market: () => [$('market')],
  blackRow: () => [$('marketBlack')],
  slot0: () => [document.querySelector('#slots .slot')],
  slotsAndDock: () => [$('slots'), $('dock')],
  dock: () => [$('dock')],
  toolbar: () => [$('toolbar')],
  master: () => [$('btnMaster')],
  whiteRow: () => [$('marketWhite')],
  masterArea: () => [$('slots'), $('btnMaster')],
  take1End: () => [$('btnTake1'), $('btnEnd')],
};

const STEPS = [
  {
    text: '<b>Poliform\'a hoş geldin!</b><br>Amaç: renkli parçalarla kartlardaki boşlukları doldurup puan toplamak. 2 dakikada öğrenelim.',
    next: 'Başlayalım',
  },
  {
    targets: T$.actions,
    text: 'Her turda <b>3 aksiyon</b> hakkın var. Turuncu noktalar kalan hakkını gösterir.',
    next: 'İleri',
  },
  {
    targets: T$.market,
    text: 'Burası <b>pazar</b>. Üstte <b>beyaz</b> kartlar (kolay), altta <b>siyah</b> kartlar (zor) var.',
    next: 'İleri',
  },
  {
    targets: T$.whiteCard,
    text: 'İşaretli beyaz karta dokun ve <b>Kartı Al</b>\'a bas. <i>(1 aksiyon)</i>',
    wait: 'cardTaken',
  },
  {
    targets: T$.slot0,
    text: 'Kart artık senin! Sol üstte <b>★ puanı</b>, sağ üstte tamamlayınca kazanacağın <b>ödül parçası</b> var.',
    next: 'İleri',
    delay: 300,
  },
  {
    targets: T$.slotsAndDock,
    text: 'Alttaki <b>yeşil İkili</b> parçayı parmağınla tutup karttaki boşluklara sürükle. <b>Yeşil</b> gölge = sığıyor, <b>kırmızı</b> = sığmıyor.',
    wait: 'placed',
    bubble: 'top',
  },
  {
    targets: T$.slotsAndDock,
    // ilk konan parçaya göre: İkili kondu → Tekli kalır; Tekli kondu → İkili kalır
    text: (g) => g.human.hand.some((p) => p.type === 'D2')
      ? 'Güzel! Şimdi <b>yeşil İkili</b> parçayı kalan iki boşluğa koy. Yatay duruyorsa parçaya <b>dokun → döndür</b>.'
      : 'Harika! İpucu: seçili parçaya <b>dokun → döndür</b>, <b>çift dokun → ters çevir</b>.<br>Şimdi <b>sarı Tekli</b> parçayı kalan boşluğa koy ve kartı tamamla.',
    wait: 'complete',
    bubble: 'top',
  },
  {
    targets: T$.dock,
    text: '<b>Kart tamamlandı!</b> Parçaların eline geri döndü ve ödül olarak yeni bir <b>Köşe Üçlü</b> kazandın. Bu kart 0 puanlıktı; beyaz kartların asıl değeri <b>ödül parçasıdır</b>. Parça havuzun büyüdükçe büyük kartları daha hızlı bitirirsin.',
    next: 'İleri',
    delay: 1600,
    bubble: 'top',
  },
  {
    targets: T$.dock,
    text: '3 aksiyonun bitti, yeni tur başladı. Şimdi <b>Yükselt</b>: sarı <b>Tekli</b> parçaya dokunup seç, sonra <b>⬆ Yükselt</b>\'e bas ve İkili\'yi seç.',
    wait: 'upgraded',
    bubble: 'top',
    // önce Tekli'yi, seçilince Yükselt düğmesini gösterir
    point: (g, r) => {
      const up = $('btnUpgrade');
      const m1 = g.human.hand.find((p) => p.type === 'M1');
      if (!m1 || (r.selectedUid === m1.uid && up && !up.disabled)) return up;
      return document.querySelector(`#hand .hand-piece[data-uid="${m1.uid}"]`);
    },
  },
  {
    targets: T$.whiteRow,
    text: 'Sıradaki güç: <b>★ Usta Hamlesi</b>. Onu denemek için birden fazla kartın olmalı. Bir <b>beyaz kart</b> al.',
    wait: 'cardTaken',
    point: () => document.querySelector('#marketWhite .mcard'),
  },
  {
    targets: T$.whiteRow,
    text: 'Bir kart daha al. <i>(Bu turun son aksiyonu; sonra yeni tur başlar.)</i>',
    wait: 'cardTaken',
    point: () => document.querySelector('#marketWhite .mcard'),
  },
  {
    targets: T$.masterArea,
    text: 'Yeni tur! Şimdi <b>★ Usta</b>\'ya bas. <b>Tek aksiyonla</b> her kartına 1\'er parça koyacaksın.',
    wait: 'masterStart',
    point: () => $('btnMaster'),
    delay: 600,
  },
  {
    targets: T$.slotsAndDock,
    text: 'Her karta <b>1 parça</b> sürükle. Hepsine koyunca hamle kendiliğinden biter; erken bitirmek istersen <b>Bitti</b>\'ye bas.',
    wait: 'masterEnd',
    bubble: 'top',
    point: (g) => (g.master && g.master.used.size ? $('btnMasterDone') : null),
  },
  {
    targets: T$.slotsAndDock,
    text: '<b>Usta Hamlesi tamam!</b> Normalde her parça 1 aksiyon; Usta Hamlesiyle hepsi <b>1 aksiyon</b>. Turda yalnız 1 kez kullanılır; kartın ne kadar çoksa o kadar güçlü.',
    next: 'İleri',
    bubble: 'top',
    delay: 400,
  },
  {
    targets: T$.blackRow,
    text: '<b>Siyah kartlar</b> büyüktür ve <b>3–6 puan</b> verir ama genelde parça ödülü vermez. Strateji: önce beyazlarla parça topla, sonra siyahlarla puan topla.',
    next: 'İleri',
  },
  {
    targets: T$.take1End,
    text: '<b>+1 Taş</b>: stoktan tekli parça alırsın. <b>Tur Bitir</b>: kalan aksiyonları bırakıp turu geçersin.',
    next: 'İleri',
  },
  {
    targets: T$.scores,
    text: 'Oyun <b>15 tur</b> sürer. Sonunda yarım kalan her kart <b>−1 puan</b>. Rakip modunda üstte rakibinin skoru görünür. <b>Hazırsın!</b>',
    finish: true,
  },
];

const MISTAKE_TEXT = `<b>Hoppala, bu kart artık dolmaz!</b> Kalan boşluklar elindeki parçalara uymuyor (ör. Tekli köşeye konunca kalan iki kare yan yana olmuyor, İkili sığmıyor).<br><b>Geri al</b>'a bas, sonra önce <b>yeşil İkili</b>'yi yan yana iki kareye koy.`;

class Tutorial {
  constructor(game, renderer) {
    this.g = game;
    this.r = renderer;
    this.active = false;
    this.i = 0;
    this._build();

    game.on('change', () => {
      if (!this.active) return;
      if (!this.g.tutorial) { this.stop(); return; }   // başka oyun başlatıldı
      this.layout();
    });
    for (const evt of ['cardTaken', 'placed', 'complete', 'upgraded', 'masterStart', 'masterEnd']) {
      game.on(evt, (d) => this._onEvent(evt, d));
    }
    window.addEventListener('resize', () => this.active && this.layout());
    // seçim bir oyun değişikliği değil: her dokunuştan sonra işaretin yeri yeniden hesaplanır
    for (const t of ['pointerup', 'click']) document.addEventListener(t, () => { if (this.active) for (const ms of [60, 420]) setTimeout(() => this.active && this.layout(), ms); }, true);
  }

  /* ---------- DOM ---------- */
  _build() {
    const L = (this.layer = h('div', 'coach hidden'));
    this.hole = h('div', 'coach-hole');
    this.blockers = [0, 1, 2, 3].map(() => h('div', 'coach-block'));
    this.full = h('div', 'coach-block full');       // bilgi adımlarında her şeyi kilitler
    this.bubble = h('div', 'coach-bubble');
    this.finger = h('div', 'coach-finger hidden', '👇');
    this.textEl = h('div', 'coach-text');
    this.btnRow = h('div', 'coach-btns');
    this.bubble.append(this.textEl, this.btnRow);
    L.append(this.hole, ...this.blockers, this.full, this.finger, this.bubble);
    document.body.append(L);
    // dokunuşlar engelleyicide kalsın, oyuna geçmesin
    [...this.blockers, this.full].forEach((b) => b.addEventListener('pointerdown', (e) => e.stopPropagation()));
  }

  /* ---------- akış ---------- */
  start() {
    this.mistake = null;
    this.r.hideModal();
    this.g.newGame(TUTORIAL_SETUP);
    this.active = true;
    this.i = 0;
    this.layer.classList.remove('hidden');
    this.show();
  }

  stop() {
    this.mistake = null;
    this.active = false;
    this.layer.classList.add('hidden');
  }

  finish(goMenu) {
    localStorage.setItem(TUTORIAL_KEY, '1');
    this.stop();
    this.g.tutorial = false;
    if (goMenu) this.r.showMenu(false);
    else this.r.toast('İyi oyunlar! Bu oyun 15 tur sürecek.');
  }

  show() {
    const s = STEPS[this.i];
    this.textEl.innerHTML = typeof s.text === 'function' ? s.text(this.g) : s.text;
    this.btnRow.innerHTML = '';
    if (this.mistake != null) {
      this.textEl.innerHTML = MISTAKE_TEXT;
      // pointerup da dinlenir: sürüklemeden hemen sonraki hızlı dokunuşta tarayıcı click üretmeyebilir
      const undoBtn = button('↶ Geri al', 'btn primary sm', () => this.undo());
      undoBtn.addEventListener('pointerup', () => this.undo());
      this.btnRow.append(
        undoBtn,
        button('Öğreticiyi geç', 'btn plain sm', () => this.finish(true)),
      );
    } else if (s.finish) {
      this.btnRow.append(
        button('Rakibe Karşı Oyna', 'btn primary sm', () => { this.finish(false); this.g.newGame({ mode: 'ai', difficulty: 'easy' }); }),
        button('Bu oyuna devam et', 'btn plain sm', () => this.finish(false)),
      );
    } else {
      if (s.next) this.btnRow.append(button(s.next, 'btn primary sm', () => this.next()));
      else this.btnRow.append(h('span', 'coach-wait', 'Sıra sende 👆'));
      this.btnRow.append(button('Öğreticiyi geç', 'btn plain sm', () => this.finish(true)));
    }
    this.bubble.classList.remove('pop');
    void this.bubble.offsetWidth;            // animasyonu yeniden tetikle
    this.bubble.classList.add('pop');
    this.layout();
  }

  next() {
    this.i++;
    if (this.i >= STEPS.length) { this.finish(true); return; }
    const s = STEPS[this.i];
    if (s.delay) {
      this.layer.classList.add('waiting');   // animasyon bitene kadar balonu gizle
      setTimeout(() => { this.layer.classList.remove('waiting'); this.show(); }, s.delay);
    } else {
      this.show();
    }
  }

  _onEvent(evt, d) {
    if (!this.active) return;
    const s = STEPS[this.i];
    // Yerleştirme adımlarında kart artık tamamlanamıyorsa (ör. Tekli köşeye kondu,
    // kalan iki boşluk yan yana değil) oyuncuyu takılı bırakma: geri almayı öner.
    if (evt === 'placed' && (s.wait === 'placed' || s.wait === 'complete')
        && !Tutorial.canFinish(d.card, this.g.human.hand)) {
      this.mistake = d.slot;
      this.show();
      return;
    }
    // Usta Hamlesi hiç parça konmadan bitirilirse (iptal) aksiyon harcanmaz: Usta'ya basma adımına dön
    if (evt === 'masterEnd' && s.wait === 'masterEnd' && !(d && d.used)) {
      this.i = STEPS.findIndex((x) => x.wait === 'masterStart');
      this.show();
      return;
    }
    if (s.wait === evt) this.next();
  }

  undo() {
    if (this.mistake == null) return;      // click + pointerup çift tetiklemesin
    this.g.undoPlace(this.mistake);
    this.mistake = null;
    this.i = STEPS.findIndex((x) => x.wait === 'placed');
    this.show();
  }

  /** Kartın boş kareleri eldeki parçalarla tam doldurulabilir mi? (küçük arama) */
  static canFinish(card, hand) {
    const free = new Set();
    card.grid.forEach((row, r) => row.forEach((c, k) => { if (c.hole && !c.piece) free.add(r * 100 + k); }));
    const go = (pieces) => {
      if (!free.size) return true;
      const first = Math.min(...free), fr = Math.floor(first / 100), fc = first % 100;
      for (let i = 0; i < pieces.length; i++) {
        for (const o of AI.orientations(pieces[i].type)) {
          // parçanın ilk hücresi (okuma sırası) ilk boş kareye oturmalı
          const keys = o.cells.map(([r, c]) => (r - o.cells[0][0] + fr) * 100 + (c - o.cells[0][1] + fc));
          if (!keys.every((x) => free.has(x))) continue;
          keys.forEach((x) => free.delete(x));
          const ok = go(pieces.filter((_, j) => j !== i));
          keys.forEach((x) => free.add(x));
          if (ok) return true;
        }
      }
      return false;
    };
    return go(hand);
  }

  /* ---------- yerleşim: spotlight + balon ---------- */
  layout() {
    if (!this.active) return;
    const s = STEPS[this.i];
    const els = (s.targets ? s.targets() : []).filter(Boolean);
    const W = window.innerWidth, H = window.innerHeight;
    const interactive = !!s.wait && this.mistake == null;
    this.full.style.display = interactive ? 'none' : 'block';

    let rect = null;
    if (els.length) {
      const rs = els.map((e) => e.getBoundingClientRect());
      const pad = 6;
      rect = {
        left: Math.max(0, Math.min(...rs.map((r) => r.left)) - pad),
        top: Math.max(0, Math.min(...rs.map((r) => r.top)) - pad),
        right: Math.min(W, Math.max(...rs.map((r) => r.right)) + pad),
        bottom: Math.min(H, Math.max(...rs.map((r) => r.bottom)) + pad),
      };
    }

    if (rect) {
      Object.assign(this.hole.style, {
        display: 'block', left: rect.left + 'px', top: rect.top + 'px',
        width: rect.right - rect.left + 'px', height: rect.bottom - rect.top + 'px',
      });
      // açık bölgenin çevresine 4 engelleyici
      const [t, b, l, r] = this.blockers;
      Object.assign(t.style, { left: 0, top: 0, width: W + 'px', height: rect.top + 'px' });
      Object.assign(b.style, { left: 0, top: rect.bottom + 'px', width: W + 'px', height: Math.max(0, H - rect.bottom) + 'px' });
      Object.assign(l.style, { left: 0, top: rect.top + 'px', width: rect.left + 'px', height: rect.bottom - rect.top + 'px' });
      Object.assign(r.style, { left: rect.right + 'px', top: rect.top + 'px', width: Math.max(0, W - rect.right) + 'px', height: rect.bottom - rect.top + 'px' });
    } else {
      this.hole.style.display = 'none';
      this.blockers.forEach((x) => Object.assign(x.style, { left: 0, top: 0, width: W + 'px', height: H + 'px' }));
    }
    this.layer.classList.toggle('no-hole', !rect);

    // basılacak düğmenin üstünde zıplayan işaret
    const pt = this.mistake == null && s.point ? s.point(this.g, this.r) : null;
    if (pt) {
      const b = pt.getBoundingClientRect();
      this.finger.classList.remove('hidden');
      this.finger.style.left = b.left + b.width / 2 + 'px';
      this.finger.style.top = b.top + 'px';
    } else this.finger.classList.add('hidden');

    // balon: hedefin altına sığarsa alta, yoksa üste; hedef yoksa ortaya
    const bw = Math.min(340, W - 24);
    this.bubble.style.width = bw + 'px';
    this.bubble.style.left = (W - bw) / 2 + 'px';
    const bh = this.bubble.offsetHeight;
    let top;
    if (!rect) top = (H - bh) / 2;
    else if (s.bubble === 'top' || H - rect.bottom < bh + 20) top = Math.max(10, rect.top - bh - 14);
    else top = rect.bottom + 14;
    if (rect && s.bubble === 'top' && rect.top - bh - 14 < 10) top = 10;   // üstte yer yoksa en üste
    this.bubble.style.top = top + 'px';
  }
}
