/* =====================================================================
 * tutorial.js — Etkileşimli öğretici
 *
 * Sabit başlangıçlı gerçek bir solo oyun üzerinde adım adım ilerler:
 *   • Ekran kararır, yalnızca ilgili bölge açık kalır ("spotlight").
 *     Açık bölgenin dışındaki dokunuşlar engellenir.
 *   • Konuşma balonu ne yapılacağını söyler.
 *   • Adım ya "İleri" ile, ya da oyuncu istenen şeyi yapınca
 *     (oyun olayı: cardTaken / placed / complete / upgraded) ilerler.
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
    text: 'Harika! İpucu: seçili parçaya <b>dokun → döndür</b>, <b>çift dokun → ters çevir</b>.<br>Şimdi <b>sarı Tekli</b> parçayı kalan boşluğa koy ve kartı tamamla.',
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
  },
  {
    targets: T$.blackRow,
    text: '<b>Siyah kartlar</b> büyüktür ve <b>3–6 puan</b> verir ama genelde parça ödülü vermez. Strateji: önce beyazlarla parça topla, sonra siyahlarla puan topla.',
    next: 'İleri',
  },
  {
    targets: T$.master,
    text: '<b>★ Usta Hamlesi</b> (turda 1 kez): tek aksiyonla <b>her kartına 1\'er parça</b> koyarsın. Birden fazla kartın varsa çok güçlüdür.',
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
    for (const evt of ['cardTaken', 'placed', 'complete', 'upgraded']) {
      game.on(evt, (d) => this._onEvent(evt, d));
    }
    window.addEventListener('resize', () => this.active && this.layout());
  }

  /* ---------- DOM ---------- */
  _build() {
    const L = (this.layer = h('div', 'coach hidden'));
    this.hole = h('div', 'coach-hole');
    this.blockers = [0, 1, 2, 3].map(() => h('div', 'coach-block'));
    this.full = h('div', 'coach-block full');       // bilgi adımlarında her şeyi kilitler
    this.bubble = h('div', 'coach-bubble');
    this.textEl = h('div', 'coach-text');
    this.btnRow = h('div', 'coach-btns');
    this.bubble.append(this.textEl, this.btnRow);
    L.append(this.hole, ...this.blockers, this.full, this.bubble);
    document.body.append(L);
    // dokunuşlar engelleyicide kalsın, oyuna geçmesin
    [...this.blockers, this.full].forEach((b) => b.addEventListener('pointerdown', (e) => e.stopPropagation()));
  }

  /* ---------- akış ---------- */
  start() {
    this.r.hideModal();
    this.g.newGame(TUTORIAL_SETUP);
    this.active = true;
    this.i = 0;
    this.layer.classList.remove('hidden');
    this.show();
  }

  stop() {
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
    this.textEl.innerHTML = s.text;
    this.btnRow.innerHTML = '';
    if (s.finish) {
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

  _onEvent(evt) {
    if (!this.active) return;
    const s = STEPS[this.i];
    if (s.wait === evt) this.next();
  }

  /* ---------- yerleşim: spotlight + balon ---------- */
  layout() {
    if (!this.active) return;
    const s = STEPS[this.i];
    const els = (s.targets ? s.targets() : []).filter(Boolean);
    const W = window.innerWidth, H = window.innerHeight;
    const interactive = !!s.wait;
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
