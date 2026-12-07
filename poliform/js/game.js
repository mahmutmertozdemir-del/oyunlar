/* =====================================================================
 * game.js — Saf oyun mantığı (DOM bilmez)
 * Tüm kurallar burada. Arayüz ve AI yalnızca public metotları çağırır,
 * olayları dinler:
 *   'change'     → durum değişti, yeniden çiz
 *   'turnStart'  → {round, last, player, index}
 *   'cardTaken'  → {player, index, deck, idx, card, slot}
 *   'placed'     → {player, index, slot, piece}
 *   'complete'   → {player, index, slot, card, returned, reward}
 *   'gained' / 'upgraded' → {player, index, piece}
 *   'masterStart' / 'masterEnd' → {player, index}
 *   'toast'      → kısa bilgi/uyarı metni (yalnız insan oyuncu için)
 *   'gameOver'   → skor özeti
 * Aksiyonlar her zaman SIRASI GELEN oyuncu (this.cur) adına yapılır.
 * ===================================================================== */
'use strict';

let _uidCounter = 0;
const nextUid = (prefix) => prefix + (++_uidCounter);

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Kart şablonundan oynanabilir kart örneği üretir. */
function createCard(def, deck) {
  const grid = def.pattern.map((row) => [...row].map((ch) => ({ hole: ch === '#', piece: null })));
  const holes = grid.flat().filter((c) => c.hole).length;
  return {
    uid: nextUid('c'), def, deck,
    rows: grid.length, cols: grid[0].length,
    grid,          // [r][c] = { hole, piece: uid | null }
    holes,
    placed: [],    // [{ piece, cells: [[r,c]...] }] — mutlak koordinatlar
  };
}

const cardIsFull = (card) => card.grid.every((row) => row.every((c) => !c.hole || c.piece));
const cardEmptyCount = (card) => card.grid.flat().filter((c) => c.hole && !c.piece).length;

function createPlayer(name, isAI) {
  return { name, isAI, hand: [], slots: Array(CONFIG.MAX_SLOTS).fill(null), score: 0, completed: [] };
}

class Game {
  constructor() { this._handlers = {}; }

  /* ---------- olay sistemi ---------- */
  on(evt, fn) { (this._handlers[evt] = this._handlers[evt] || []).push(fn); }
  emit(evt, data) { (this._handlers[evt] || []).forEach((fn) => fn(data)); }
  _fail(reason) {
    if (!this.cur.isAI) this.emit('toast', reason);
    return { ok: false, reason };
  }
  _ev(extra) { return { player: this.cur, index: this.current, ...extra }; }

  /* ---------- kurulum ---------- */
  /** @param {{mode?:'solo'|'ai', difficulty?:'easy'|'normal'|'hard'}} opts */
  newGame(opts = {}) {
    // bitmemiş dereceli maç (yeni oyun açıldı / uygulama kapanıp açıldı) → yenilgi
    const R = typeof Ranked !== 'undefined' ? Ranked : null;
    const abandoned = R && R.settleAbandoned();
    this.mode = opts.mode || 'solo';
    this.ranked = !!opts.ranked && this.mode === 'ai' && !!R;
    // dereceli maçta rakip seviyesini puan belirler
    this.difficulty = this.ranked ? R.opponent(R.load().rating) : (opts.difficulty || 'normal');
    this.supply = { ...SUPPLY_COUNTS };
    this.decks = {
      white: shuffle(WHITE_CARDS.map((d) => createCard(d, 'white'))),
      black: shuffle(BLACK_CARDS.map((d) => createCard(d, 'black'))),
    };
    this.market = { white: [], black: [] };
    this.tutorial = !!opts.tutorial;
    // Öğretici için sabit pazar: istenen kartları destenin sonuna (ilk çekilecek yere) taşı
    if (opts.market) {
      for (const d of ['white', 'black']) {
        const ids = [...(opts.market[d] || [])].reverse();
        for (const id of ids) {
          const i = this.decks[d].findIndex((c) => c.def.id === id);
          if (i >= 0) this.decks[d].push(this.decks[d].splice(i, 1)[0]);
        }
      }
    }
    for (const d of ['white', 'black']) {
      for (let i = 0; i < CONFIG.MARKET_SIZE; i++) this.market[d].push(this.decks[d].pop() || null);
    }
    this.players = [createPlayer('Sen', false)];
    if (this.mode === 'ai') this.players.push(createPlayer('Rakip', true));
    this.current = 0;
    // her sıra değişiminde artar; oyunlar arası da sıfırlanmaz ki eski AI zamanlayıcıları karışmasın
    this.turnId = (this.turnId || 0) + 1;
    this.round = 1;
    this.endRound = CONFIG.MAX_ROUNDS;    // siyah deste biterse öne çekilir
    this.actions = CONFIG.ACTIONS_PER_TURN;
    this.master = null;                   // aktifken { used: Set<slot> }
    this.masterUsed = false;
    this.over = false;
    this.result = null;
    this.best = +(localStorage.getItem(CONFIG.BEST_KEY) || 0);
    for (const p of this.players) CONFIG.START_PIECES.forEach((t) => this._givePiece(t, p));
    if (this.ranked) R.markStart(this.difficulty);
    this.emit('change');
    if (abandoned) this.emit('rankedAbandoned', abandoned);
  }

  /* ---------- sorgular ---------- */
  get cur() { return this.players[this.current]; }
  get human() { return this.players[0]; }
  get rival() { return this.players[1] || null; }
  isHumanTurn() { return !this.over && this.current === 0; }
  isLastRound() { return this.round >= this.endRound; }
  /** Kalan toplam aksiyon (bu tur dahil) — AI planlaması için. */
  actionsLeft() { return (this.endRound - this.round) * CONFIG.ACTIONS_PER_TURN + this.actions; }

  getPiece(uid, player = this.cur) { return player.hand.find((p) => p.uid === uid) || null; }
  pieceCells(piece) { return Shape.orient(piece.type, piece.rot, piece.flip); }

  /**
   * Yerleştirme denetimi (sırası gelen oyuncunun kartlarında).
   * Geçersiz olsa bile hücreleri döndürür (önizleme için).
   */
  placementCheck(slot, piece, r0, c0) {
    const card = this.cur.slots[slot];
    const cells = this.pieceCells(piece).map(([r, c]) => [r + r0, c + c0]);
    if (!card) return { valid: false, cells, reason: 'Bu yuvada kart yok.' };
    if (this.over) return { valid: false, cells, reason: 'Oyun bitti.' };
    if (this.master) {
      if (this.master.used.has(slot)) return { valid: false, cells, reason: 'Usta Hamlesinde her karta yalnız 1 parça.' };
    } else if (this.actions <= 0) {
      return { valid: false, cells, reason: 'Aksiyon hakkın kalmadı.' };
    }
    for (const [r, c] of cells) {
      const cell = card.grid[r] && card.grid[r][c];
      if (!cell || !cell.hole) return { valid: false, cells, reason: 'Parça kartın dışına taşıyor.' };
      if (cell.piece) return { valid: false, cells, reason: 'Bu kareler dolu.' };
    }
    return { valid: true, cells };
  }

  /** Yükseltme seçenekleri: bir üst seviyedeki tüm tipler + stok adedi. */
  upgradeOptions(uid) {
    const piece = this.getPiece(uid);
    if (!piece) return [];
    const lvl = PIECE_TYPES[piece.type].level + 1;
    return Object.entries(PIECE_TYPES)
      .filter(([, t]) => t.level === lvl)
      .map(([key, t]) => ({ key, type: t, stock: this.supply[key] }));
  }

  /* ---------- serbest (aksiyon harcamayan) işlemler — insan eli ---------- */
  rotate(uid, dir = 1) {
    const p = this.getPiece(uid, this.human); if (!p) return;
    p.rot = (p.rot + dir + 4) % 4;
    this.emit('change');
  }
  flip(uid) {
    const p = this.getPiece(uid, this.human); if (!p) return;
    p.flip = !p.flip;
    this.emit('change');
  }

  /* ---------- AKSİYONLAR ---------- */
  _guard(needAction = true) {
    if (this.over) return 'Oyun bitti.';
    if (this.master) return 'Önce Usta Hamlesini bitir.';
    if (needAction && this.actions <= 0) return 'Aksiyon hakkın kalmadı.';
    return null;
  }

  /** Kart Al: pazardan kartı boş yuvaya taşı, pazarı desteden doldur. */
  takeCard(deck, idx) {
    const err = this._guard(); if (err) return this._fail(err);
    const card = this.market[deck][idx];
    if (!card) return this._fail('Bu pazar yeri boş.');
    const slot = this.cur.slots.indexOf(null);
    if (slot < 0) return this._fail('Tüm yuvalar dolu (en fazla 4 kart).');

    this.emit('cardTaken', this._ev({ deck, idx, card, slot }));   // pazar henüz eski hâlinde
    this.cur.slots[slot] = card;
    this.market[deck][idx] = this.decks[deck].pop() || null;
    this._checkBlackDeck();
    this._spendAction();
    return { ok: true, slot };
  }

  /** Parça Yerleştir (Usta Hamlesi sırasında aksiyon harcamaz). */
  placePiece(slot, uid, r0, c0) {
    const piece = this.getPiece(uid);
    if (!piece) return this._fail('Parça bulunamadı.');
    const chk = this.placementCheck(slot, piece, r0, c0);
    if (!chk.valid) return this._fail(chk.reason);

    const p = this.cur, card = p.slots[slot];
    p.hand.splice(p.hand.indexOf(piece), 1);
    card.placed.push({ piece, cells: chk.cells });
    chk.cells.forEach(([r, c]) => { card.grid[r][c].piece = uid; });
    this.emit('placed', this._ev({ slot, piece, card }));

    if (this.master) {
      // Usta Hamlesi: tamamlanmalar hamle bitince işlenir
      this.master.used.add(slot);
      this.emit('change');
      // dinleyiciler durumu değiştirmiş olabilir → tekrar kontrol et
      if (this.master && this._masterShouldAutoEnd()) this.endMaster();
      return { ok: true };
    }
    if (cardIsFull(card)) this._completeCard(slot);
    this._spendAction();
    return { ok: true };
  }

  /** Yalnız öğretici için: karttaki son parçayı geri al, aksiyonu iade et. */
  undoPlace(slot) {
    if (!this.tutorial) return;
    const card = this.cur.slots[slot];
    const last = card && card.placed.pop();
    if (!last) return;
    last.cells.forEach(([r, c]) => { card.grid[r][c].piece = null; });
    this.cur.hand.push(last.piece);
    this.actions++;
    this.emit('change');
  }

  /** Parça Yükselt: elindeki parçayı stoktaki 1 seviye büyük parçayla değiştir. */
  upgrade(uid, newType) {
    const err = this._guard(); if (err) return this._fail(err);
    const piece = this.getPiece(uid);
    if (!piece) return this._fail('Önce bir parça seç.');
    const from = PIECE_TYPES[piece.type], to = PIECE_TYPES[newType];
    if (!to || to.level !== from.level + 1) return this._fail('Yalnızca 1 seviye yükseltebilirsin.');
    if (this.supply[newType] <= 0) return this._fail('Bu parça stokta kalmadı.');

    this.supply[piece.type]++;
    this.supply[newType]--;
    const oldType = piece.type;
    piece.type = newType; piece.rot = 0; piece.flip = false;
    this.emit('upgraded', this._ev({ piece, from: oldType }));
    this._spendAction();
    return { ok: true };
  }

  /** Taş Al: stoktan 1 tekli parça (kilitlenmeyi önleyen ek aksiyon). */
  takeBasic() {
    const err = this._guard(); if (err) return this._fail(err);
    const piece = this._givePiece('M1', this.cur);
    if (!piece) return this._fail('Tekli parça stoğu bitti.');
    this.emit('gained', this._ev({ piece }));
    this._spendAction();
    return { ok: true };
  }

  /** Usta Hamlesi başlat (turda 1 kez, 1 aksiyon — bitirildiğinde harcanır). */
  startMaster() {
    if (this.over) return this._fail('Oyun bitti.');
    if (this.master) return { ok: true };
    if (this.masterUsed) return this._fail('Usta Hamlesi turda yalnız 1 kez.');
    if (this.actions <= 0) return this._fail('Aksiyon hakkın kalmadı.');
    if (!this.cur.slots.some(Boolean)) return this._fail('Önce pazardan kart al.');
    if (!this.cur.hand.length) return this._fail('Elinde parça yok.');
    this.master = { used: new Set() };
    this.emit('masterStart', this._ev({}));
    if (!this.cur.isAI) this.emit('toast', 'Usta Hamlesi: her karta 1 parça koy, sonra "Bitti".');
    this.emit('change');
    return { ok: true };
  }

  /** Usta Hamlesini bitir. Hiç parça konmadıysa ücretsiz iptal edilir. */
  endMaster() {
    if (!this.master) return;
    const used = this.master.used.size;
    this.master = null;
    this.emit('masterEnd', this._ev({ used }));
    if (used === 0) { this._fail('Usta Hamlesi iptal edildi.'); this.emit('change'); return; }
    this.masterUsed = true;
    this.cur.slots.forEach((card, s) => { if (card && cardIsFull(card)) this._completeCard(s); });
    this._spendAction();
  }

  /** Turu erken bitir (kalan aksiyonlar yanar). */
  endTurn() {
    if (this.over) return;
    if (this.master) return this._fail('Önce Usta Hamlesini bitir.');
    this._endTurn();
  }

  /* ---------- iç işleyiş ---------- */
  _givePiece(type, player) {
    if (!this.supply[type]) return null;
    this.supply[type]--;
    const piece = { uid: nextUid('p'), type, rot: 0, flip: false };
    player.hand.push(piece);
    return piece;
  }

  _masterShouldAutoEnd() {
    const p = this.cur;
    if (!p.hand.length) return true;
    return p.slots.every((card, s) => !card || this.master.used.has(s) || cardIsFull(card));
  }

  /** Kart tamamlama: parçalar ele döner, puan eklenir, ödül parçası verilir. */
  _completeCard(slot) {
    const p = this.cur, card = p.slots[slot];
    const returned = card.placed.map((x) => x.piece);
    returned.forEach((x) => p.hand.push(x));
    p.score += card.def.points;
    const reward = card.def.reward ? this._givePiece(card.def.reward, p) : null; // stok yoksa ödül yok
    p.slots[slot] = null;
    p.completed.push(card);
    this.emit('complete', this._ev({ slot, card, returned, reward }));
  }

  /** Siyah deste bittiğinde bir sonraki tur son tur olur. */
  _checkBlackDeck() {
    if (this.decks.black.length === 0 && this.endRound > this.round + 1) {
      this.endRound = this.round + 1;
      this.emit('toast', 'Siyah deste bitti — sonraki tur son tur!');
    }
  }

  _spendAction() {
    this.actions--;
    if (this.actions <= 0) this._endTurn();
    else this.emit('change');
  }

  _endTurn() {
    const lastPlayer = this.current === this.players.length - 1;
    if (lastPlayer && this.round >= this.endRound) { this._endGame(); return; }
    this.current = (this.current + 1) % this.players.length;
    if (this.current === 0) this.round++;
    this.turnId++;
    this.actions = CONFIG.ACTIONS_PER_TURN;
    this.masterUsed = false;
    this.master = null;
    this.emit('turnStart', { round: this.round, last: this.isLastRound(), player: this.cur, index: this.current });
    this.emit('change');
  }

  _endGame() {
    const summary = this.players.map((p) => {
      const unfinished = p.slots.filter(Boolean).length;
      const penalty = unfinished * CONFIG.UNFINISHED_PENALTY;
      return {
        name: p.name, isAI: p.isAI,
        final: p.score - penalty, cardPoints: p.score, penalty, unfinished,
        white: p.completed.filter((c) => c.deck === 'white').length,
        black: p.completed.filter((c) => c.deck === 'black').length,
      };
    });
    let winner = null;   // null = berabere / solo
    if (summary.length > 1) {
      const [a, b] = summary;
      if (a.final !== b.final) winner = a.final > b.final ? 0 : 1;
      else if (a.white + a.black !== b.white + b.black) winner = a.white + a.black > b.white + b.black ? 0 : 1;
    }
    const isRecord = summary[0].final > this.best;
    if (isRecord) { this.best = summary[0].final; localStorage.setItem(CONFIG.BEST_KEY, String(this.best)); }
    this.over = true;
    let rating = null;
    if (this.ranked) {
      Ranked.clearPending();
      rating = Ranked.apply(this.difficulty, winner === 0 ? 1 : winner === 1 ? 0 : 0.5);
    }
    this.result = { mode: this.mode, difficulty: this.difficulty, ranked: this.ranked, rating, players: summary, winner, best: this.best, isRecord };
    this.emit('gameOver', this.result);
    this.emit('change');
  }
}
