/* =====================================================================
 * ai.js — Yapay zeka rakip
 *
 * Yaklaşım: "planla, sonra en verimli adımı at".
 *  1) Çözücü (solve): bir kartın boş karelerini eldeki parçalarla tam
 *     kaplayan bir yerleşim arar (kesin örtü / backtracking). Eksik kalan
 *     kareler için stoktan alınacak "sanal tekli" parçalara izin verir;
 *     böylece her kart için bir maliyet (gereken aksiyon) hesaplanabilir.
 *  2) Parçalar kartlara açgözlü biçimde paylaştırılır (allocate), her
 *     parça tek bir plana atanır; artanlar "boşta" sayılır.
 *  3) Karar sırası: hemen tamamla → Usta Hamlesi → kart al → plan adımı
 *     → tekli al → boştaki parçayı yükselt → turu bitir.
 *  Zorluk: Kolay (gürültülü, Usta yok, bazen rastgele), Normal, Zor
 *  (gürültüsüz, erken oyunda motor kurmaya daha istekli).
 * ===================================================================== */
'use strict';

const AI = {
  /* ---------- benzersiz yönelimler (önbellekli) ---------- */
  _orients: {},
  orientations(type) {
    if (this._orients[type]) return this._orients[type];
    const seen = new Set(), list = [];
    for (const flip of [false, true]) {
      for (let rot = 0; rot < 4; rot++) {
        const cells = Shape.orient(type, rot, flip);   // normalize → okuma sırasına göre
        const key = JSON.stringify(cells);
        if (!seen.has(key)) { seen.add(key); list.push({ rot, flip, cells }); }
      }
    }
    return (this._orients[type] = list);
  },

  /**
   * Kartın boş karelerini kaplayan plan.
   * @param card   kart örneği
   * @param pieces kullanılabilir parçalar
   * @param maxVirtual izin verilen sanal tekli sayısı
   * @returns {null | {steps, real, virtual, cost}}
   *   steps: [{piece|null, type, rot, flip, r0, c0}]  (piece null → sanal tekli)
   */
  solve(card, pieces, maxVirtual = 0, nodeLimit = 6000) {
    const R = card.rows, C = card.cols;
    const occ = card.grid.map((row) => row.map((c) => !c.hole || !!c.piece));
    let empty = 0;
    occ.forEach((row) => row.forEach((o) => { if (!o) empty++; }));
    if (empty === 0) return { steps: [], real: 0, virtual: 0, cost: 0 };
    const handCells = pieces.reduce((s, p) => s + PIECE_TYPES[p.type].level, 0);
    if (handCells + maxVirtual < empty) return null;

    // tipe göre grupla, büyükten küçüğe dene (daha az aksiyon)
    const pool = {};
    for (const p of pieces) (pool[p.type] = pool[p.type] || []).push(p);
    const types = Object.keys(pool).sort((a, b) => PIECE_TYPES[b].level - PIECE_TYPES[a].level);
    let virtualLeft = maxVirtual, nodes = 0;
    const steps = [];

    const firstEmpty = () => {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (!occ[r][c]) return [r, c];
      return null;
    };
    const fits = (cells, r0, c0) => cells.every(([r, c]) => {
      const rr = r + r0, cc = c + c0;
      return rr >= 0 && cc >= 0 && rr < R && cc < C && !occ[rr][cc];
    });
    const mark = (cells, r0, c0, v) => cells.forEach(([r, c]) => { occ[r + r0][c + c0] = v; });

    const dfs = () => {
      if (++nodes > nodeLimit) return false;
      const f = firstEmpty();
      if (!f) return true;
      // İlk boş kare, onu kaplayan parçanın okuma sırasındaki İLK hücresi olmak zorunda.
      for (const type of types) {
        if (!pool[type].length) continue;
        for (const o of this.orientations(type)) {
          const r0 = f[0] - o.cells[0][0], c0 = f[1] - o.cells[0][1];
          if (!fits(o.cells, r0, c0)) continue;
          const piece = pool[type].pop();
          mark(o.cells, r0, c0, true);
          steps.push({ piece, type, rot: o.rot, flip: o.flip, r0, c0 });
          if (dfs()) return true;
          steps.pop();
          mark(o.cells, r0, c0, false);
          pool[type].push(piece);
        }
      }
      if (virtualLeft > 0) {              // son çare: stoktan alınacak tekli
        virtualLeft--;
        occ[f[0]][f[1]] = true;
        steps.push({ piece: null, type: 'M1', rot: 0, flip: false, r0: f[0], c0: f[1] });
        if (dfs()) return true;
        steps.pop();
        occ[f[0]][f[1]] = false;
        virtualLeft++;
      }
      return false;
    };

    if (!dfs()) return null;
    const virtual = steps.filter((s) => !s.piece).length;
    const real = steps.length - virtual;
    return { steps: steps.slice(), real, virtual, cost: real + virtual * 2 }; // sanal = al + koy
  },

  /**
   * Ödül parçasının değeri: oyunun başında yüksek, sona doğru sıfıra iner.
   * Çarpan simülasyonla ayarlandı: 0.5 (Zor) eski 0.9'a karşı ~%77 kazanıyor.
   */
  REWARD_MULT: { easy: 0.9, normal: 0.9, hard: 0.5 },
  rewardValue(game, type) {
    if (!type) return 0;
    const roundsLeft = game.endRound - game.round;
    const mult = this.REWARD_MULT[game.difficulty] ?? 0.9;
    return PIECE_TYPES[type].level * Math.max(0, Math.min(1, roundsLeft / 9)) * mult;
  },
  cardValue(game, card) { return card.def.points + this.rewardValue(game, card.def.reward); },

  /** Kartlara parça paylaştır: bitmeye yakın kart önce. */
  allocate(game, player) {
    let free = [...player.hand];
    const virt = Math.min(game.supply.M1, 8);
    const order = player.slots
      .map((card, slot) => ({ card, slot }))
      .filter((x) => x.card)
      .sort((a, b) => cardEmptyCount(a.card) - cardEmptyCount(b.card));
    const plans = [];
    for (const { card, slot } of order) {
      const plan = this.solve(card, free, virt);
      if (!plan) continue;
      const used = new Set(plan.steps.filter((s) => s.piece).map((s) => s.piece.uid));
      free = free.filter((p) => !used.has(p.uid));
      plans.push({ slot, card, plan, value: this.cardValue(game, card) });
    }
    return { plans, idle: free };
  },

  /** Pazardan alınacak en iyi kart (veya null). */
  pickMarketCard(game, player, idle, noise) {
    const actionsLeft = game.actionsLeft();
    let best = null;
    for (const deck of ['white', 'black']) {
      game.market[deck].forEach((card, idx) => {
        if (!card) return;
        const plan = this.solve(card, player.hand, Math.min(game.supply.M1, 10), 3000);
        const cost = plan ? plan.cost : card.holes;   // kaba tahmin
        if (cost + 1 > actionsLeft) return;          // bitiremeyeceği kartı alma
        let score = this.cardValue(game, card) / (cost + 1);
        if (plan && plan.virtual === 0) score *= 1.15; // eldekiyle hemen çözülüyor
        score *= 1 + (Math.random() * 2 - 1) * noise;
        if (!best || score > best.score) best = { deck, idx, score };
      });
    }
    return best;
  },

  /** Bir plandaki en büyük gerçek parçalı adım. */
  bestStep(plan) {
    const real = plan.steps.filter((s) => s.piece);
    if (!real.length) return null;
    return real.sort((a, b) => PIECE_TYPES[b.type].level - PIECE_TYPES[a.type].level)[0];
  },

  /**
   * Sıradaki tek aksiyonu seç.
   * @returns {{type:'place'|'master'|'take'|'basic'|'upgrade'|'end', ...}}
   */
  decide(game, difficulty = 'normal') {
    const p = game.cur;
    const noise = { easy: 0.6, normal: 0.12, hard: 0 }[difficulty];
    const { plans, idle } = this.allocate(game, p);
    const freeSlot = p.slots.indexOf(null) >= 0;
    const active = p.slots.filter(Boolean).length;
    const actionsLeft = game.actionsLeft();

    // Kolay: arada bir rastgele ama geçerli bir şey yap
    if (difficulty === 'easy' && Math.random() < 0.25) {
      if (freeSlot && Math.random() < 0.5) {
        const pick = this.pickMarketCard(game, p, idle, 1);
        if (pick) return { type: 'take', deck: pick.deck, idx: pick.idx };
      }
      if (game.supply.M1 > 0) return { type: 'basic' };
    }

    // 1) Tek parçayla tamamlanacak kart var mı?
    const finishers = plans.filter((x) => x.plan.real === 1 && x.plan.virtual === 0);
    if (finishers.length) {
      const f = finishers.sort((a, b) => b.value - a.value)[0];
      return { type: 'place', slot: f.slot, step: f.plan.steps[0] };
    }

    // 2) Usta Hamlesi: en az 2 karta aynı anda ilerleme
    if (!game.masterUsed && difficulty !== 'easy') {
      const steps = plans.map((x) => ({ slot: x.slot, step: this.bestStep(x.plan) })).filter((x) => x.step);
      if (steps.length >= 2) return { type: 'master', steps };
    }

    // 3) Yeni kart: hiç kart yoksa, ya da planlar eldekiyle karşılanıyor ve boşta parça varsa
    const allCovered = plans.length === active && plans.every((x) => x.plan.virtual === 0);
    const earlyWant = active < 2 && game.round <= game.endRound - 3;
    if (freeSlot && (active === 0 || (allCovered && idle.length > 0) || earlyWant)) {
      const committed = plans.reduce((s, x) => s + x.plan.cost, 0);
      if (committed < actionsLeft - 1) {
        const pick = this.pickMarketCard(game, p, idle, noise);
        if (pick) return { type: 'take', deck: pick.deck, idx: pick.idx };
      }
    }

    // 4) En verimli kartta plan adımı at
    const ranked = plans
      .filter((x) => x.plan.real > 0)
      .map((x) => ({ ...x, eff: x.value / x.plan.cost * (1 + (Math.random() * 2 - 1) * noise) }))
      .sort((a, b) => b.eff - a.eff);
    if (ranked.length) return { type: 'place', slot: ranked[0].slot, step: this.bestStep(ranked[0].plan) };

    // 5) Planlar sanal tekli bekliyor → stoktan tekli al
    const needMono = plans.some((x) => x.plan.virtual > 0);
    if (needMono && game.supply.M1 > 0) return { type: 'basic' };

    // 6) Boştaki parçayı yükselt (motor kurma)
    const upg = this.pickUpgrade(game, idle, difficulty);
    if (upg) return upg;

    // 7) Hâlâ yer varsa kart al
    if (freeSlot) {
      const pick = this.pickMarketCard(game, p, idle, noise);
      if (pick) return { type: 'take', deck: pick.deck, idx: pick.idx };
    }
    if (game.supply.M1 > 0 && active > 0) return { type: 'basic' };
    return { type: 'end' };
  },

  pickUpgrade(game, idle, difficulty) {
    const late = game.endRound - game.round < (difficulty === 'hard' ? 3 : 5);
    if (late) return null;
    const cands = idle
      .filter((x) => PIECE_TYPES[x.type].level < 4)
      .sort((a, b) => PIECE_TYPES[a.type].level - PIECE_TYPES[b.type].level);
    for (const piece of cands) {
      const lvl = PIECE_TYPES[piece.type].level + 1;
      const opts = Object.keys(PIECE_TYPES).filter((k) => PIECE_TYPES[k].level === lvl && game.supply[k] > 0);
      if (!opts.length) continue;
      // en çok stokta olanı seç (çeşitlilik ve stok dengesi)
      opts.sort((a, b) => game.supply[b] - game.supply[a]);
      return { type: 'upgrade', uid: piece.uid, to: opts[0] };
    }
    return null;
  },
};

/* =====================================================================
 * AIController — AI'nın sırası gelince aksiyonları gecikmeli oynatır,
 * böylece oyuncu rakibin ne yaptığını görebilir.
 * ===================================================================== */
class AIController {
  constructor(game, opts = {}) {
    this.game = game;
    this.delay = opts.delay ?? 750;       // aksiyonlar arası bekleme (ms)
    this.instant = !!opts.instant;        // test/simülasyon: beklemeden oyna
    if (opts.listen !== false) {          // listen:false → yalnız elle step() çağrılır
      game.on('turnStart', () => this.kick());
      game.on('change', () => this.kick());
    }
  }

  kick() {
    const g = this.game;
    if (g.over || !g.cur.isAI || this._busyTurn === g.turnId) return;
    this._busyTurn = g.turnId;
    const turn = g.turnId;
    if (this.instant) { while (!g.over && g.turnId === turn) this.step(); return; }
    const loop = () => {
      if (g.over || g.turnId !== turn) return;
      this.step(() => setTimeout(loop, this.delay));
    };
    setTimeout(loop, this.delay);
  }

  /** Tek aksiyon uygula. Usta Hamlesi adımlarını da sırayla oynatır. */
  step(next) {
    const g = this.game;
    const act = AI.decide(g, g.difficulty);
    const done = next || (() => {});
    switch (act.type) {
      case 'place':
        this._place(act.slot, act.step) || this._fallback();
        return done();
      case 'take': {
        const r = g.takeCard(act.deck, act.idx);
        if (!r.ok) this._fallback();
        return done();
      }
      case 'upgrade':
        if (!g.upgrade(act.uid, act.to).ok) this._fallback();
        return done();
      case 'basic':
        if (!g.takeBasic().ok) this._fallback();
        return done();
      case 'master': {
        if (!g.startMaster().ok) { this._fallback(); return done(); }
        const steps = [...act.steps];
        const placeNext = () => {
          const s = steps.shift();
          if (s && g.master) this._place(s.slot, s.step);
          if (steps.length && g.master) {
            if (this.instant) placeNext(); else setTimeout(placeNext, this.delay * 0.6);
          } else {
            if (g.master) g.endMaster();
            done();
          }
        };
        placeNext();
        return;
      }
      default:
        g.endTurn();
        return done();
    }
  }

  _place(slot, step) {
    const g = this.game;
    if (!step || !step.piece) return false;
    const piece = g.getPiece(step.piece.uid);
    if (!piece) return false;
    piece.rot = step.rot; piece.flip = step.flip;
    return g.placePiece(slot, piece.uid, step.r0, step.c0).ok;
  }

  /** Beklenmedik durumda kilitlenmemek için güvenli hamle. */
  _fallback() {
    const g = this.game;
    if (g.over || !g.cur.isAI) return;
    if (g.master) { g.endMaster(); return; }
    if (g.supply.M1 > 0 && g.takeBasic().ok) return;
    g.endTurn();
  }
}
