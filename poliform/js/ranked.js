/* =====================================================================
 * ranked.js — Dereceli mod (ELO)
 *
 * DURUM (2026-12-08): Mert kararı → puan yalnız ONLINE maçlarda işleyecek.
 * Menüdeki kutu render.js ONLINE_RANKED=false ile gizli; online mod (1.1)
 * gelince rakip puanı AI_RATING yerine karşı oyuncunun puanı olacak.
 *
 * Oyuncunun puanı yapay zekâ rakiplerine karşı ELO ile hesaplanır.
 * Rakip seviyesi puana göre otomatik seçilir. Rakip puanları
 * bot-bot maçlarından ölçüldü (Zor, Normal'i ~%77 yener → ~210 fark;
 * Kolay, Normal'e hiç kazanamadı).
 *
 * Yarıda bırakılan dereceli oyun yenilgi sayılır: oyun başlarken
 * "bekleyen maç" kaydedilir; oyun bitmeden yeni oyun açılırsa ya da
 * uygulama kapanıp açılırsa o maç kayıp olarak işlenir.
 *
 * Arkadaşlarla karşılaştırma: puan Leaderboard.submit ile Google Play
 * Games liderlik tablosuna gönderilir (bkz. leaderboard.js).
 * ===================================================================== */
'use strict';

const Ranked = {
  KEY: 'poliform.ranked',
  PENDING_KEY: 'poliform.rankedPending',
  START: 1000,
  FLOOR: 100,
  AI_RATING: { easy: 700, normal: 1100, hard: 1320 },
  LEAGUES: [            // alt sınırdan büyüğe
    { min: 1550, name: 'Elmas', icon: '💎', color: '#38B6D8' },
    { min: 1350, name: 'Platin', icon: '🔷', color: '#7C8BFF' },
    { min: 1150, name: 'Altın', icon: '🥇', color: '#E2A400' },
    { min: 950, name: 'Gümüş', icon: '🥈', color: '#8A8F98' },
    { min: 0, name: 'Bronz', icon: '🥉', color: '#B8733A' },
  ],

  /** Kalıcı durum: { rating, peak, games, wins, losses, draws } */
  load() {
    try {
      const s = JSON.parse(localStorage.getItem(this.KEY));
      if (s && typeof s.rating === 'number') return s;
    } catch (e) { /* bozuk kayıt → baştan */ }
    return { rating: this.START, peak: this.START, games: 0, wins: 0, losses: 0, draws: 0 };
  },
  save(s) { localStorage.setItem(this.KEY, JSON.stringify(s)); },

  league(rating) { return this.LEAGUES.find((l) => rating >= l.min); },
  nextLeague(rating) {
    const i = this.LEAGUES.findIndex((l) => rating >= l.min);
    return i > 0 ? this.LEAGUES[i - 1] : null;
  },

  /** Puana göre rakip: zayıfken Kolay, ortada Normal, yukarıda Zor. */
  opponent(rating) { return rating < 900 ? 'easy' : rating < 1200 ? 'normal' : 'hard'; },

  /** İlk 10 maç hızlı yerleşsin diye K büyük. */
  k(s) { return s.games < 10 ? 40 : 24; },

  expected(rating, diff) { return 1 / (1 + Math.pow(10, (this.AI_RATING[diff] - rating) / 400)); },

  /** Kazan / kaybet / berabere olursa puan kaç değişir? */
  preview(s = this.load()) {
    const diff = this.opponent(s.rating), e = this.expected(s.rating, diff), K = this.k(s);
    return { diff, win: Math.round(K * (1 - e)), loss: -Math.round(K * e), draw: Math.round(K * (0.5 - e)) };
  },

  /** Sonucu işle. result: 1 kazanç, 0.5 berabere, 0 kayıp. Değişimi döndürür. */
  apply(diff, result) {
    const s = this.load();
    const before = s.rating, K = this.k(s), e = this.expected(before, diff);
    s.rating = Math.max(this.FLOOR, Math.round(before + K * (result - e)));
    s.peak = Math.max(s.peak, s.rating);
    s.games++;
    if (result === 1) s.wins++; else if (result === 0) s.losses++; else s.draws++;
    this.save(s);
    Leaderboard.submit(s.rating);
    return { before, after: s.rating, delta: s.rating - before, from: this.league(before), to: this.league(s.rating), state: s };
  },

  /* ---------- bekleyen (yarım) maç ---------- */
  markStart(diff) { localStorage.setItem(this.PENDING_KEY, diff); },
  clearPending() { localStorage.removeItem(this.PENDING_KEY); },
  /** Yarım kalmış maç varsa kayıp say; değişimi döndürür (yoksa null). */
  settleAbandoned() {
    const diff = localStorage.getItem(this.PENDING_KEY);
    if (!diff) return null;
    this.clearPending();
    return this.AI_RATING[diff] ? this.apply(diff, 0) : null;
  },
};
