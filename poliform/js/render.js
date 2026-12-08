/* =====================================================================
 * render.js — DOM çizimi, modallar, rakip şeridi, efektler ve sesler
 * Oyun durumunu okur, asla değiştirmez (aksiyonlar game.* üzerinden).
 * Ekranda her zaman İNSAN oyuncunun tahtası gösterilir; rakip üstteki
 * şeritte özetlenir (dokununca tahtası açılır).
 * ===================================================================== */
'use strict';

const $ = (id) => document.getElementById(id);
const ONLINE_RANKED = false;   // online mod gelince açılacak
const DIFF_LABEL = { easy: 'Kolay', normal: 'Normal', hard: 'Zor' };
const PRIVACY_URL = 'https://mahmutmertozdemir-del.github.io/oyunlar/poliform/gizlilik.html';

function h(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function button(label, cls, onClick, disabled = false) {
  const b = h('button', cls, label);
  b.disabled = disabled;
  b.addEventListener('click', (e) => { Sound.play('tap'); onClick(e); });
  return b;
}

/**
 * Hücre listesinden parça çizer. Aynı parçanın komşu hücreleri
 * birleşik görünür; dış kenarlara ışık/gölge (akrilik his) verilir.
 */
function buildPieceEl(cells, cs, color, cls = '') {
  const b = Shape.bounds(cells);
  const el = h('div', 'piece ' + cls);
  el.style.width = b.cols * cs + 'px';
  el.style.height = b.rows * cs + 'px';
  el.style.setProperty('--pc', color);
  const set = new Set(cells.map(([r, c]) => r + ',' + c));
  const has = (r, c) => set.has(r + ',' + c);
  const g = Math.max(1, cs * 0.07);     // parçalar arası boşluk
  const rad = Math.max(2, cs * 0.22);   // dış köşe yuvarlaklığı
  for (const [r, c] of cells) {
    const up = has(r - 1, c), dn = has(r + 1, c), lf = has(r, c - 1), rt = has(r, c + 1);
    const blk = h('div', 'blk');
    const L = c * cs + (lf ? 0 : g), T = r * cs + (up ? 0 : g);
    Object.assign(blk.style, {
      left: L + 'px', top: T + 'px',
      width: cs - (lf ? 0 : g) - (rt ? 0 : g) + 'px',
      height: cs - (up ? 0 : g) - (dn ? 0 : g) + 'px',
      borderRadius: `${!up && !lf ? rad : 0}px ${!up && !rt ? rad : 0}px ${!dn && !rt ? rad : 0}px ${!dn && !lf ? rad : 0}px`,
    });
    const sh = [];
    if (!up) sh.push(`inset 0 ${Math.max(1, cs * 0.09)}px 0 rgba(255,255,255,.45)`);
    if (!dn) sh.push(`inset 0 -${Math.max(2, cs * 0.13)}px 0 rgba(0,0,0,.2)`);
    if (!lf) sh.push(`inset ${Math.max(1, cs * 0.05)}px 0 0 rgba(255,255,255,.18)`);
    if (!rt) sh.push(`inset -${Math.max(1, cs * 0.06)}px 0 0 rgba(0,0,0,.1)`);
    blk.style.boxShadow = sh.join(',') || 'none';
    el.appendChild(blk);
  }
  return el;
}

class Renderer {
  constructor(game) {
    this.game = game;
    this.selectedUid = null;
    this.popUids = new Map();   // uid → animasyon sınıfı (yeni gelen parçalar)
    this.justPlaced = null;     // az önce yerleşen parça (oturma animasyonu)
    this.rivalFlash = null;     // rakibin az önce oynadığı yuva
    this.slotGrids = [];        // sürükleme hedefleri: {slot, el, slotEl, card, cs}
    this.dockCs = 18;
    this.el = {
      round: $('tbRound'), actions: $('tbActions'), score: $('tbScore'),
      score2: $('tbScore2'), score2Lbl: $('tbScore2Lbl'), turn: $('tbTurn'),
      deckInfo: $('deckInfo'), marketWhite: $('marketWhite'), marketBlack: $('marketBlack'),
      rival: $('rival'), rvStatus: $('rvStatus'), rvSlots: $('rvSlots'), rvHand: $('rvHand'), rvName: $('rvName'),
      slots: $('slots'), dock: $('dock'), hand: $('hand'), masterBar: $('masterBar'), waitBar: $('waitBar'),
      btnRotate: $('btnRotate'), btnFlip: $('btnFlip'), btnUpgrade: $('btnUpgrade'),
      btnTake1: $('btnTake1'), btnMaster: $('btnMaster'), btnEnd: $('btnEnd'), btnHint: $('btnHint'),
      btnMasterDone: $('btnMasterDone'), btnMenu: $('btnMenu'),
      fx: $('fx'), toast: $('toast'), modal: $('modal'), modalCard: $('modalCard'),
    };
    this.el.modal.addEventListener('click', (e) => {
      if (e.target === this.el.modal && this.modalDismissable) this.hideModal();
    });

    game.on('change', () => this.render());
    game.on('toast', (m) => this.toast(m));
    game.on('turnStart', (d) => this.onTurnStart(d));
    game.on('cardTaken', (d) => this.onCardTaken(d));
    game.on('placed', (d) => this.onPlaced(d));
    game.on('complete', (d) => (d.index === 0 ? this.playComplete(d) : this.playRivalComplete(d)));
    game.on('gained', (d) => this.onGained(d, 'gain', '+1 tekli aldı'));
    game.on('upgraded', (d) => this.onGained(d, 'upgrade', `${PIECE_TYPES[d.from].name} → ${PIECE_TYPES[d.piece.type].name}`));
    game.on('masterStart', (d) => { Sound.play('master'); if (d.index) this.setRivalStatus('★ Usta Hamlesi!'); });
    game.on('gameOver', (d) => setTimeout(() => this.showGameOver(d), 1200));
    game.on('rankedAbandoned', (r) => setTimeout(() => this.toast(`Yarım kalan dereceli maç yenilgi sayıldı (${String(r.delta).replace('-', '−')})`), 300));
  }

  select(uid) { this.selectedUid = uid; this.render(); }

  /* ================= olay tepkileri ================= */
  onTurnStart(d) {
    if (d.index === 0) {
      Sound.play('turn');
      this.banner(d.last ? 'Son Tur!' : this.game.mode === 'ai' ? `Senin Sıran · Tur ${d.round}` : `Tur ${d.round}`);
    } else {
      Sound.play('rival');
      this.setRivalStatus('düşünüyor…');
    }
  }

  onCardTaken(d) {
    Sound.play('card');
    if (d.index === 0) return;
    // rakip pazardan kart aldı: kartın kopyası rakip şeridine uçar
    const src = this.el[d.deck === 'white' ? 'marketWhite' : 'marketBlack'].children[d.idx];
    const dst = this.el.rvSlots.children[d.slot] || this.el.rival;
    if (src && dst) {
      const a = src.getBoundingClientRect(), b = dst.getBoundingClientRect();
      const fly = src.cloneNode(true);
      Object.assign(fly.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, zIndex: 60 });
      this.el.fx.append(fly);
      fly.animate(
        [{ transform: 'translate(0,0) scale(1)', opacity: 1 },
         { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})`, opacity: 0.4 }],
        { duration: 480, easing: 'cubic-bezier(.5,0,.4,1)', fill: 'forwards' }
      ).onfinish = () => fly.remove();
    }
    this.setRivalStatus(`${d.deck === 'white' ? 'beyaz' : 'siyah'} kart aldı (★${d.card.def.points})`);
  }

  onPlaced(d) {
    if (d.index === 0) { Sound.play('place'); return; }
    Sound.play('place');
    this.rivalFlash = d.slot;
    this.setRivalStatus(`${PIECE_TYPES[d.piece.type].name} yerleştirdi`);
  }

  onGained(d, sound, rivalText) {
    Sound.play(sound);
    if (d.index === 0) this.popUids.set(d.piece.uid, 'pop');
    else this.setRivalStatus(rivalText);
  }

  setRivalStatus(text) { this.el.rvStatus.textContent = text; }

  /* ================= ana çizim ================= */
  render() {
    const g = this.game;
    if (!g.players) return;
    const me = g.human;
    if (this.selectedUid && !g.getPiece(this.selectedUid, me)) this.selectedUid = null;
    if (!this.selectedUid && me.hand.length) this.selectedUid = me.hand[0].uid;
    this.renderTop();
    this.renderMarket();
    this.renderRival();
    this.renderSlots();
    this.renderHand();
    this.renderButtons();
  }

  renderTop() {
    const g = this.game, E = this.el;
    E.round.textContent = g.isLastRound() ? `Son Tur · ${g.round}` : `Tur ${g.round}/${g.endRound}`;
    E.round.classList.toggle('last', g.isLastRound());
    E.actions.innerHTML = '';
    const mine = g.isHumanTurn();
    for (let i = 0; i < CONFIG.ACTIONS_PER_TURN; i++) E.actions.append(h('span', mine && i < g.actions ? 'on' : ''));
    E.actions.classList.toggle('rival-turn', !mine && !g.over);
    E.score.textContent = g.human.score;
    if (g.rival) { E.score2Lbl.textContent = 'Rakip'; E.score2.textContent = g.rival.score; }
    else { E.score2Lbl.textContent = 'Rekor'; E.score2.textContent = g.best; }
    E.score2.parentElement.classList.toggle('rival-box', !!g.rival);
  }

  renderMarket() {
    const g = this.game;
    this.el.deckInfo.textContent = `Beyaz ${g.decks.white.length} · Siyah ${g.decks.black.length}`;
    for (const deck of ['white', 'black']) {
      const row = deck === 'white' ? this.el.marketWhite : this.el.marketBlack;
      row.innerHTML = '';
      const w = (row.clientWidth - 6 * (CONFIG.MARKET_SIZE - 1)) / CONFIG.MARKET_SIZE;
      const hgt = row.clientHeight;
      g.market[deck].forEach((card, i) => {
        if (!card) { row.append(h('div', 'mcard empty')); return; }
        const cs = Math.floor(Math.min((w - 8) / card.cols, (hgt - 22) / card.rows, 13));
        const el = this.buildCard(card, cs, true);
        el.classList.add('mcard');
        el.dataset.deck = deck;
        el.dataset.idx = i;
        row.append(el);
      });
    }
  }

  /** Rakip şeridi: durum yazısı, 4 küçük kart, eldeki parça sayısı. */
  renderRival() {
    const g = this.game, E = this.el, rv = g.rival;
    E.rival.classList.toggle('hidden', !rv);
    if (!rv) return;
    E.rival.classList.toggle('active', !g.over && g.current === 1);
    E.rvName.textContent = `Rakip · ${DIFF_LABEL[g.difficulty]}${g.ranked ? ' · 🏅 Dereceli' : ''}`;
    if (g.current === 0 && !g.over && E.rvStatus.textContent === 'düşünüyor…') this.setRivalStatus('bekliyor');
    E.rvSlots.innerHTML = '';
    rv.slots.forEach((card, i) => {
      const box = h('div', 'rv-slot' + (card ? '' : ' empty') + (this.rivalFlash === i ? ' flash' : ''));
      if (card) {
        const cs = Math.max(3, Math.floor(Math.min(30 / card.cols, 26 / card.rows)));
        const c = this.buildCard(card, cs, true, true);
        box.append(c);
      }
      E.rvSlots.append(box);
    });
    E.rvHand.textContent = `✋ ${rv.hand.length}`;
    this.rivalFlash = null;
  }

  /** Yuvadaki kart için hücre boyutu (dokunmatik için olabildiğince büyük). */
  _slotCs(card, sw, sh) {
    return Math.max(10, Math.floor(Math.min((sw - 16) / card.cols, (sh - 36) / card.rows, 42)));
  }

  renderSlots() {
    const g = this.game, box = this.el.slots, me = g.human;
    box.innerHTML = '';
    this.slotGrids = [];
    const slotEls = me.slots.map(() => { const s = h('div', 'slot'); box.append(s); return s; });
    const sw = slotEls[0].clientWidth, sh = slotEls[0].clientHeight;
    me.slots.forEach((card, i) => {
      const s = slotEls[i];
      if (!card) { s.classList.add('empty'); return; }
      if (g.master && g.isHumanTurn()) s.classList.add(g.master.used.has(i) || cardIsFull(card) ? 'm-used' : 'm-open');
      const cs = this._slotCs(card, sw, sh);
      const el = this.buildCard(card, cs, false);
      s.append(el);
      this.slotGrids.push({ slot: i, el: el._grid, slotEl: s, card, cs });
    });
    this.justPlaced = null;
  }

  renderHand() {
    const g = this.game, box = this.el.hand, hand = g.human.hand;
    box.innerHTML = '';
    const n = hand.length;
    this.dockCs = n <= 5 ? 20 : n <= 9 ? 17 : 14;
    if (!n) box.append(h('div', 'hand-empty', 'Elinde parça yok — "+1 Taş" ile tekli parça al.'));
    for (const piece of hand) {
      const t = PIECE_TYPES[piece.type];
      const hp = h('div', 'hand-piece');
      hp.dataset.uid = piece.uid;
      if (piece.uid === this.selectedUid) hp.classList.add('sel');
      const pop = this.popUids.get(piece.uid);
      if (pop) hp.classList.add(pop);
      hp.append(buildPieceEl(g.pieceCells(piece), this.dockCs, t.color));
      hp.append(h('span', 'lvl', t.level));
      box.append(hp);
    }
    this.popUids.clear();
  }

  renderButtons() {
    const g = this.game, E = this.el;
    const sel = this.selectedUid && g.getPiece(this.selectedUid, g.human);
    const myTurn = g.isHumanTurn();
    const can = myTurn && g.actions > 0;
    E.btnRotate.disabled = !sel || g.over;
    E.btnFlip.disabled = !sel || g.over;
    E.btnUpgrade.disabled = !can || !sel || !!g.master || PIECE_TYPES[sel.type].level >= 4;
    E.btnTake1.disabled = !can || !!g.master || g.supply.M1 <= 0;
    E.btnEnd.disabled = !myTurn || !!g.master;
    if (this.hint) { E.btnHint.disabled = !this.hint.available(); E.btnHint.classList.toggle('busy', this.hint.busy); }
    const mLabel = E.btnMaster.querySelector('span');
    if (g.master && myTurn) {
      E.btnMaster.disabled = false;
      E.btnMaster.classList.add('active');
      mLabel.textContent = 'Bitti';
    } else {
      E.btnMaster.classList.remove('active');
      mLabel.textContent = 'Usta';
      E.btnMaster.disabled = !can || g.masterUsed || !g.human.slots.some(Boolean) || !g.human.hand.length;
    }
    E.masterBar.classList.toggle('hidden', !(g.master && myTurn));
    E.waitBar.classList.toggle('hidden', myTurn || g.over);
    E.dock.classList.toggle('locked', !myTurn && !g.over);
  }

  /* ================= kart çizimi ================= */
  buildCard(card, cs, mini, tiny = false) {
    const el = h('div', `card ${card.deck}${mini ? ' mini' : ''}${tiny ? ' tiny' : ''}`);
    if (!tiny) {
      const head = h('div', 'card-head');
      head.append(h('div', 'pts', card.def.points));
      if (card.def.reward) {
        const t = PIECE_TYPES[card.def.reward];
        const rs = mini ? Math.max(4, Math.round(cs * 0.5)) : Math.max(6, Math.round(cs * 0.36));
        const rw = h('div', 'reward');
        rw.append(buildPieceEl(Shape.normalize(t.cells), rs, t.color));
        head.append(rw);
      } else {
        head.append(h('div', 'reward none', '—'));
      }
      el.append(head);
    }

    const wrap = h('div', 'grid-wrap');
    const grid = h('div', 'grid');
    grid.style.width = card.cols * cs + 'px';
    grid.style.height = card.rows * cs + 'px';
    grid.style.setProperty('--g', Math.max(0.5, cs * 0.07) + 'px');
    for (let r = 0; r < card.rows; r++) {
      for (let c = 0; c < card.cols; c++) {
        const ce = h('div', card.grid[r][c].hole ? 'cell hole' : 'cell void');
        Object.assign(ce.style, { left: c * cs + 'px', top: r * cs + 'px', width: cs + 'px', height: cs + 'px' });
        grid.append(ce);
      }
    }
    // yerleşmiş parçalar, ızgaranın üstünde katman olarak
    for (const p of card.placed) {
      const minR = Math.min(...p.cells.map((x) => x[0])), minC = Math.min(...p.cells.map((x) => x[1]));
      const pe = buildPieceEl(Shape.normalize(p.cells), cs, PIECE_TYPES[p.piece.type].color, 'placed');
      pe.style.left = minC * cs + 'px';
      pe.style.top = minR * cs + 'px';
      pe.dataset.uid = p.piece.uid;
      if (p.piece.uid === this.justPlaced) pe.classList.add('just');
      grid.append(pe);
    }
    wrap.append(grid);
    el.append(wrap);
    el._grid = grid;
    return el;
  }

  /* ================= efektler ================= */
  toast(msg) {
    const t = this.el.toast;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
  }

  banner(text) {
    const b = h('div', 'fx-banner', text);
    this.el.fx.append(b);
    b.animate(
      [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.7)' },
       { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.25 },
       { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.75 },
       { opacity: 0, transform: 'translate(-50%,-60%) scale(1)' }],
      { duration: 1100, easing: 'ease-out' }
    ).onfinish = () => b.remove();
  }

  floatText(text, x, y, cls = '') {
    const pts = h('div', 'fx-points ' + cls, text);
    Object.assign(pts.style, { left: x + 'px', top: y + 'px' });
    this.el.fx.append(pts);
    pts.animate(
      [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' },
       { opacity: 1, transform: 'translate(-50%,-90%) scale(1.15)', offset: 0.3 },
       { opacity: 0, transform: 'translate(-50%,-220%) scale(1)' }],
      { duration: 1200, easing: 'ease-out' }
    ).onfinish = () => pts.remove();
  }

  /**
   * Kart tamamlama: kartın kopyası yuvanın üstünde parlar,
   * parçalar el (dock) bölgesine uçar, puan yazısı yükselir.
   * Gerçek durum zaten güncellendiği için bu tamamen görsel bir katmandır.
   */
  playComplete({ slot, card, returned, reward }) {
    returned.forEach((p) => this.popUids.set(p.uid, 'pop-late'));
    if (reward) this.popUids.set(reward.uid, 'pop-reward');
    Sound.play('complete');
    if (reward) Sound.play('reward');
    if (navigator.vibrate) navigator.vibrate([15, 40, 25]);

    const slotEl = this.el.slots.children[slot];
    if (!slotEl) return;
    const r = slotEl.getBoundingClientRect();
    const clone = this.buildCard(card, this._slotCs(card, r.width, r.height), false);
    clone.classList.add('fx-card');
    const wrap = h('div', 'fx-slot');
    Object.assign(wrap.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    wrap.append(clone);
    this.el.fx.append(wrap);
    this.floatText(card.def.points > 0 ? `+${card.def.points} ★` : 'Tamam!', r.left + r.width / 2, r.top + r.height / 2);

    setTimeout(() => {
      const dock = this.el.hand.getBoundingClientRect();
      const tx = dock.left + dock.width / 2, ty = dock.top + dock.height / 2;
      clone.querySelectorAll('.piece.placed').forEach((pe, i) => {
        const pr = pe.getBoundingClientRect();
        const fly = pe.cloneNode(true);
        fly.classList.remove('just');
        Object.assign(fly.style, { position: 'fixed', left: pr.left + 'px', top: pr.top + 'px', zIndex: 60 });
        this.el.fx.append(fly);
        pe.style.visibility = 'hidden';
        const dx = tx - (pr.left + pr.width / 2), dy = ty - (pr.top + pr.height / 2);
        fly.animate(
          [{ transform: 'translate(0,0) scale(1)', opacity: 1 },
           { transform: `translate(${dx * 0.3}px,${dy * 0.3 - 30}px) scale(1.05)`, opacity: 1, offset: 0.35 },
           { transform: `translate(${dx}px,${dy}px) scale(.45)`, opacity: 0.3 }],
          { duration: 560, delay: i * 70, easing: 'cubic-bezier(.45,0,.6,1)', fill: 'forwards' }
        ).onfinish = () => fly.remove();
      });
      wrap.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.92)' }],
        { duration: 380, delay: 250, fill: 'forwards' }).onfinish = () => wrap.remove();
    }, 520);
  }

  /** Rakip kart tamamladı: şerit parlar, puan yazısı yükselir. */
  playRivalComplete({ card, reward }) {
    Sound.play('rivalScore');
    const r = this.el.rival.getBoundingClientRect();
    this.floatText(card.def.points > 0 ? `+${card.def.points} ★` : '✓', r.left + r.width * 0.6, r.top + r.height / 2, 'rival');
    this.el.rival.animate(
      [{ boxShadow: '0 0 0 0 rgba(124,131,253,0)' }, { boxShadow: '0 0 0 4px rgba(124,131,253,.7)' }, { boxShadow: '0 0 0 0 rgba(124,131,253,0)' }],
      { duration: 700 }
    );
    this.setRivalStatus(`kart tamamladı! +${card.def.points}${reward ? ' · ' + PIECE_TYPES[reward.type].name : ''}`);
  }

  /* ================= modallar ================= */
  showModal(node, dismissable = true) {
    this.el.modalCard.innerHTML = '';
    this.el.modalCard.append(node);
    this.el.modal.classList.remove('hidden');
    this.modalDismissable = dismissable;
  }
  hideModal() { this.el.modal.classList.add('hidden'); }
  isModalOpen() { return !this.el.modal.classList.contains('hidden'); }

  /**
   * Ana menü: mod + zorluk seçimi.
   * @param {boolean} inGame oyun sürerken açıldıysa "Devam" gösterilir
   */
  showMenu(inGame = false) {
    const g = this.game;
    const wrap = h('div', 'sheet menu');
    wrap.append(h('h2', 'logo', 'POLIFORM'));
    wrap.append(h('p', 'sub', 'Parçaları yerleştir, kartları tamamla, motorunu büyüt.'));
    if (inGame && !g.over) wrap.append(button('Devam Et', 'btn primary', () => this.hideModal()));
    const tutDone = localStorage.getItem('poliform.tutorialDone') === '1';
    if (!tutDone && this.tutorial) {
      // ilk açılış: öğreticiyi öne çıkar
      const tb = h('div', 'mode-box tut-box');
      tb.append(h('div', 'mode-title', '🎓 İlk kez mi oynuyorsun?'),
        h('div', 'sub left', '2 dakikalık etkileşimli öğreticiyle başla.'),
        button('Öğreticiyi Başlat', 'btn primary gold', () => this.tutorial.start()));
      wrap.append(tb);
    }

    let diff = localStorage.getItem('poliform.diff') || 'normal';
    const seg = h('div', 'seg');
    for (const k of ['easy', 'normal', 'hard']) {
      const b = button(DIFF_LABEL[k], 'seg-btn' + (k === diff ? ' on' : ''), () => {
        diff = k;
        localStorage.setItem('poliform.diff', k);
        seg.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('on', x === b));
      });
      seg.append(b);
    }
    const quitMsg = () => (g.ranked ? 'Dereceli maç yarıda kalırsa yenilgi sayılır. ' : '') + 'Mevcut oyun bitsin mi?';
    const start = async (mode, ranked = false) => {
      if (inGame && !g.over && !confirm(quitMsg())) return;
      this.hideModal();
      await Ads.betweenGames();
      g.newGame({ mode, difficulty: diff, ranked });
      if (ranked) this.toast('Dereceli maç: ipucu kapalı, yarıda bırakmak yenilgi sayılır.');
    };
    // Dereceli puan yalnız online maçlarda işleyecek (1.1); o zamana kadar kutu gizli.
    if (ONLINE_RANKED) wrap.append(this.rankedBox(() => start('online', true)));
    const aiBox = h('div', 'mode-box');
    aiBox.append(h('div', 'mode-title', '🤖 Rakibe Karşı'), seg,
      button('Başla', 'btn primary', () => start('ai')));
    const soloBox = h('div', 'mode-box');
    soloBox.append(h('div', 'mode-title', `🏆 Solo · ${CONFIG.MAX_ROUNDS} tur, rekor: ${g.best || 0}`),
      button('Solo Başla', 'btn dark-ghost', () => start('solo')));
    wrap.append(aiBox, soloBox);

    const row = h('div', 'menu-row');
    const snd = button(Sound.muted ? '🔇 Ses kapalı' : '🔊 Ses açık', 'btn plain', () => {
      Sound.setMuted(!Sound.muted);
      snd.textContent = Sound.muted ? '🔇 Ses kapalı' : '🔊 Ses açık';
    });
    row.append(snd, button('📖 Kurallar', 'btn plain', () => this.showRules(() => this.showMenu(inGame))));
    if (tutDone && this.tutorial) {
      row.classList.add('three');
      row.append(button('🎓 Öğretici', 'btn plain', () => {
        if (inGame && !g.over && !confirm(quitMsg())) return;
        this.tutorial.start();
      }));
    }
    wrap.append(row);

    // gizlilik: politika sayfası + (Avrupa'da) reklam izin tercihi
    const legal = h('div', 'legal-row');
    const pol = h('a', 'legal', 'Gizlilik politikası');
    pol.href = PRIVACY_URL; pol.target = '_blank'; pol.rel = 'noopener';
    legal.append(pol);
    if (Ads.privacyRequired) legal.append(button('Reklam izinleri', 'legal', () => Ads.privacyOptions()));
    wrap.append(legal);

    // görünüm (tema) seçici
    wrap.append(h('div', 'mode-title', '🎨 Görünüm'));
    const themes = h('div', 'theme-row');
    for (const [id, t] of Object.entries(THEMES)) {
      const b = button('', 'theme-chip' + (Theme.current === id ? ' on' : ''), () => {
        Theme.set(id);
        this.render();
        themes.querySelectorAll('.theme-chip').forEach((x) => x.classList.toggle('on', x === b));
      });
      b.append(h('span', 'te', t.emoji), h('span', 'tn', t.name));
      themes.append(b);
    }
    wrap.append(themes);
    this.showModal(wrap, inGame && !g.over);
  }

  openCardSheet(deck, idx) {
    const g = this.game, card = g.market[deck][idx];
    if (!card || g.over) return;
    Sound.play('tap');
    const wrap = h('div', 'sheet');
    wrap.append(h('h3', null, deck === 'white' ? 'Beyaz Kart · Motor' : 'Siyah Kart · Puan'));
    const cs = Math.min(36, Math.floor(220 / Math.max(card.cols, card.rows)));
    const ce = this.buildCard(card, cs, false);
    ce.classList.add('sheet-card');
    wrap.append(ce);
    const rw = card.def.reward ? PIECE_TYPES[card.def.reward] : null;
    const info = h('div', 'sheet-info');
    info.append(
      h('div', null, `${card.holes} kare`),
      h('div', null, `★ ${card.def.points} puan`),
      h('div', null, rw ? `Ödül: ${rw.name}` : 'Ödül yok'),
    );
    wrap.append(info);
    let reason = null;
    if (!g.isHumanTurn()) reason = 'Rakibin sırası';
    else if (g.master) reason = 'Usta Hamlesi sürüyor';
    else if (g.actions <= 0) reason = 'Aksiyon kalmadı';
    else if (!g.human.slots.includes(null)) reason = 'Yuvaların dolu (4/4)';
    wrap.append(
      button(reason || 'Kartı Al · 1 aksiyon', 'btn primary', () => { this.hideModal(); g.takeCard(deck, idx); }, !!reason),
      button('Vazgeç', 'btn plain', () => this.hideModal()),
    );
    this.showModal(wrap);
  }

  /** Rakibin tahtasını büyük göster. */
  openRivalBoard() {
    const g = this.game, rv = g.rival;
    if (!rv) return;
    Sound.play('tap');
    const wrap = h('div', 'sheet');
    wrap.append(h('h3', null, `Rakip · ${DIFF_LABEL[g.difficulty]} — ★ ${rv.score}`));
    const grid = h('div', 'rv-board');
    rv.slots.forEach((card) => {
      const box = h('div', 'rv-board-slot' + (card ? '' : ' empty'));
      if (card) box.append(this.buildCard(card, Math.floor(Math.min(130 / card.cols, 100 / card.rows, 24)), false));
      grid.append(box);
    });
    wrap.append(grid);
    const hand = h('div', 'rv-board-hand');
    rv.hand.forEach((p) => hand.append(buildPieceEl(Shape.orient(p.type, 0, false), 12, PIECE_TYPES[p.type].color)));
    if (!rv.hand.length) hand.append(h('span', 'sub', 'Elinde parça yok'));
    wrap.append(h('div', 'sub', 'Elindeki parçalar'), hand, button('Kapat', 'btn plain', () => this.hideModal()));
    this.showModal(wrap);
  }

  openUpgrade(uid) {
    const g = this.game, piece = g.getPiece(uid, g.human);
    if (!piece || !g.isHumanTurn()) return;
    const from = PIECE_TYPES[piece.type];
    const opts = g.upgradeOptions(uid);
    if (!opts.length) { this.toast('Bu parça en üst seviyede.'); return; }
    const wrap = h('div', 'sheet');
    wrap.append(h('h3', null, 'Parça Yükselt'));
    wrap.append(h('p', 'sub', `${from.name} → ${from.level + 1} karelik bir parça (1 aksiyon)`));
    const list = h('div', 'upg-list');
    for (const o of opts) {
      const b = button('', 'upg-opt', () => { this.hideModal(); g.upgrade(uid, o.key); }, o.stock <= 0);
      b.append(buildPieceEl(Shape.normalize(o.type.cells), 16, o.type.color));
      b.append(h('span', 'upg-name', o.type.name));
      b.append(h('span', 'upg-stock', `stok ${o.stock}`));
      list.append(b);
    }
    wrap.append(list, button('Vazgeç', 'btn plain', () => this.hideModal()));
    this.showModal(wrap);
  }

  confirmEndTurn() {
    const g = this.game;
    if (!g.isHumanTurn() || g.master) return;
    const wrap = h('div', 'sheet');
    wrap.append(h('h3', null, 'Turu bitir?'));
    wrap.append(h('p', 'sub', `Kalan ${g.actions} aksiyon kullanılmadan yanacak.`));
    wrap.append(
      button('Turu Bitir', 'btn primary', () => { this.hideModal(); g.endTurn(); }),
      button('Vazgeç', 'btn plain', () => this.hideModal()),
    );
    this.showModal(wrap);
  }

  showRules(onClose) {
    const wrap = h('div', 'sheet rules');
    wrap.append(h('h3', null, 'Nasıl Oynanır?'));
    const ul = h('ul');
    [
      'Her turda 3 aksiyonun var (üstteki noktalar). Rakip modunda sırayla oynanır.',
      'Kart Al: pazardaki karta dokun. En fazla 4 kart tutabilirsin.',
      'Yerleştir: alttaki parçayı karta sürükle. Yeşil = sığıyor, kırmızı = sığmıyor.',
      'Parçaya dokun → seç, tekrar dokun → döndür, çift dokun → ters çevir.',
      'Kart dolunca: puan kazanırsın, parçalar eline döner, sağ üstteki ödül parçası eklenir.',
      'Beyaz kartlar az puan ama yeni parça verir; siyah kartlar çok puan verir.',
      'Yükselt: seçili parçayı 1 kare büyüğüyle değiştir. +1 Taş: tekli parça al.',
      'Usta Hamlesi (turda 1): tek aksiyonla her kartına 1\'er parça koy.',
      `Oyun sonunda yarım kalan her kart −${CONFIG.UNFINISHED_PENALTY} puan. Siyah deste biterse sonraki tur son turdur.`,
      'Üstteki rakip şeridine dokunarak rakibin tahtasını görebilirsin.',
    ].forEach((t) => ul.append(h('li', null, t)));
    wrap.append(ul);
    wrap.append(button('Anladım', 'btn primary', () => { this.hideModal(); if (onClose) onClose(); }));
    this.showModal(wrap, false);
  }

  /** Menüdeki dereceli kutusu: lig, puan, sıradaki rakip ve olası kazanç/kayıp. */
  rankedBox(onPlay) {
    const s = Ranked.load(), L = Ranked.league(s.rating), next = Ranked.nextLeague(s.rating), pv = Ranked.preview(s);
    const box = h('div', 'mode-box ranked-box');
    box.style.setProperty('--lg', L.color);
    const head = h('div', 'rk-head');
    head.append(h('span', 'rk-badge', L.icon), h('div', 'rk-league', `Dereceli · ${L.name}`), h('div', 'rk-rating', String(s.rating)));
    box.append(head);
    if (next) {
      const bar = h('div', 'rk-bar'), fill = h('i');
      fill.style.width = Math.max(4, Math.min(100, ((s.rating - L.min) / (next.min - L.min)) * 100)) + '%';
      bar.append(fill);
      box.append(bar, h('div', 'rk-sub', `${next.icon} ${next.name} ligine ${next.min - s.rating} puan`));
    }
    box.append(h('div', 'rk-sub', `Sıradaki rakip: ${DIFF_LABEL[pv.diff]} · kazanırsan +${pv.win}, kaybedersen ${String(pv.loss).replace('-', '−')}`));
    if (s.games) box.append(h('div', 'rk-sub', `${s.wins} galibiyet · ${s.losses} yenilgi${s.draws ? ` · ${s.draws} berabere` : ''} · en yüksek ${s.peak}`));
    box.append(button('Dereceli Oyna', 'btn primary', onPlay));
    if (Leaderboard.available()) box.append(button('📊 Arkadaşlarla sıralama', 'btn plain', () => Leaderboard.show()));
    return box;
  }

  /** Oyun sonu: puan değişimi (sayarak) ve lig atlama/düşme. */
  ratingResult(r) {
    const box = h('div', 'rk-result' + (r.delta >= 0 ? ' up' : ' down'));
    box.style.setProperty('--lg', r.to.color);
    const num = h('b', 'rk-num', String(r.before));
    const delta = h('span', 'rk-delta', (r.delta >= 0 ? '+' : '−') + Math.abs(r.delta));
    const line = h('div', 'rk-line');
    line.append(h('span', 'rk-badge', r.to.icon), h('span', null, `${r.to.name} · `), num, delta);
    box.append(line);
    if (r.from.name !== r.to.name) {
      const upL = r.after > r.before;
      box.append(h('div', 'rk-promo', upL ? `Yeni lig: ${r.to.name} ${r.to.icon}` : `${r.to.name} ligine düştün`));
      if (upL) setTimeout(() => Sound.play('win'), 900);
    }
    // sayıyı yavaşça hedefe say
    const t0 = performance.now(), dur = 900;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      num.textContent = String(Math.round(r.before + (r.after - r.before) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(tick);
    };
    setTimeout(() => requestAnimationFrame(tick), 350);
    return box;
  }

  showGameOver(d) {
    if (!(this.tutorial && this.tutorial.active)) Ads.gameFinished();
    const wrap = h('div', 'sheet');
    const me = d.players[0];
    let title;
    if (d.mode === 'ai') title = d.winner === 0 ? 'Kazandın! 🎉' : d.winner === 1 ? 'Rakip kazandı' : 'Berabere';
    else title = d.isRecord ? 'Yeni Rekor! 🏆' : 'Oyun Bitti';
    Sound.play(d.mode === 'ai' ? (d.winner === 0 ? 'win' : 'lose') : (d.isRecord ? 'win' : 'turn'));
    wrap.append(h('h3', null, title));

    if (d.mode === 'ai') {
      const vs = h('div', 'go-vs');
      d.players.forEach((p, i) => {
        const col = h('div', 'go-col' + (d.winner === i ? ' win' : ''));
        col.append(h('div', 'go-name', i === 0 ? 'Sen' : `Rakip (${DIFF_LABEL[d.difficulty]})`), h('div', 'final-score', p.final));
        vs.append(col);
      });
      wrap.append(vs);
    } else {
      wrap.append(h('div', 'final-score', me.final));
    }

    const info = h('div', 'go-lines');
    const rows = [
      ['Tamamlanan kart', (p) => `${p.white + p.black} (${p.white}B / ${p.black}S)`],
      ['Kart puanı', (p) => `${p.cardPoints}`],
      ['Yarım kart cezası', (p) => (p.penalty ? `−${p.penalty}` : '0')],
    ];
    for (const [k, fn] of rows) {
      const row = h('div', 'go-row');
      row.append(h('span', null, k), h('b', null, d.players.map(fn).join('  ·  ')));
      info.append(row);
    }
    if (d.mode === 'solo') {
      const row = h('div', 'go-row');
      row.append(h('span', null, 'Rekor'), h('b', null, `${d.best}`));
      info.append(row);
    }
    wrap.append(info);
    if (d.rating) wrap.append(this.ratingResult(d.rating));
    wrap.append(
      button(d.ranked ? 'Yeni Dereceli Maç' : 'Tekrar Oyna', 'btn primary', async () => { this.hideModal(); await Ads.betweenGames(); this.game.newGame({ mode: d.mode, difficulty: d.difficulty, ranked: d.ranked }); }),
      button('Ana Menü', 'btn plain', () => this.showMenu(false)),
    );
    this.showModal(wrap, false);
  }
}
