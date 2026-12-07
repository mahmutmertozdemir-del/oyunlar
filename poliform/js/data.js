/* =====================================================================
 * data.js — Oyunun statik verileri
 *   • CONFIG        : kural sabitleri (aksiyon sayısı, tur limiti ...)
 *   • PIECE_TYPES   : poliomino tanımları (seviye, renk, hücre matrisi)
 *   • SUPPLY_COUNTS : ortak parça stoğu
 *   • WHITE_CARDS / BLACK_CARDS : bulmaca kartı şablonları
 *   • Shape         : döndürme / ayna / normalize yardımcıları
 * ===================================================================== */
'use strict';

const CONFIG = {
  ACTIONS_PER_TURN: 3,     // her turdaki aksiyon hakkı
  MAX_SLOTS: 4,            // oyuncunun aktif kart yuvası
  MARKET_SIZE: 4,          // her desteden pazarda açık duran kart
  MAX_ROUNDS: 15,          // solo modda tur sınırı
  UNFINISHED_PENALTY: 1,   // oyun sonunda yarım kalan kart başına ceza
  START_PIECES: ['M1', 'D2'],
  BEST_KEY: 'poliform.best',
};

/* ---------------------------------------------------------------------
 * Poliominolar
 * cells: [satır, sütun] listesi, sol-üst (0,0) normalize.
 * Seviye = kare sayısı. Yükseltme bir üst seviyeye yapılır.
 * ------------------------------------------------------------------- */
const PIECE_TYPES = {
  M1: { level: 1, name: 'Tekli',      color: '#F6C445', cells: [[0, 0]] },
  D2: { level: 2, name: 'İkili',      color: '#5FC97A', cells: [[0, 0], [0, 1]] },
  I3: { level: 3, name: 'Düz Üçlü',   color: '#FF9F43', cells: [[0, 0], [0, 1], [0, 2]] },
  L3: { level: 3, name: 'Köşe Üçlü',  color: '#FF7B5C', cells: [[0, 0], [1, 0], [1, 1]] },
  I4: { level: 4, name: 'Düz Dörtlü', color: '#4D96FF', cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  O4: { level: 4, name: 'Kare',       color: '#38B6D8', cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  T4: { level: 4, name: 'T Dörtlü',   color: '#9B6DFF', cells: [[0, 0], [0, 1], [0, 2], [1, 1]] },
  L4: { level: 4, name: 'L Dörtlü',   color: '#C77DFF', cells: [[0, 0], [1, 0], [2, 0], [2, 1]] },
  S4: { level: 4, name: 'S Dörtlü',   color: '#7B7FF5', cells: [[0, 1], [0, 2], [1, 0], [1, 1]] },
};

/** Ortak stok: kart ödülleri ve yükseltmeler buradan karşılanır. */
const SUPPLY_COUNTS = { M1: 14, D2: 12, I3: 8, L3: 8, I4: 6, O4: 6, T4: 6, L4: 6, S4: 6 };

/* ---------------------------------------------------------------------
 * Bulmaca kartları
 * pattern: '#' = doldurulacak kare, '.' = kart dışı.
 * Denge kuralı:
 *   Beyaz → alan 3-6, puan 0-2, ödül genelde 3-4'lük parça (motor kurma)
 *   Siyah → alan 7-13, puan 3-6, ödül küçük parça veya hiç (puan odaklı)
 * Her şekil tekli parçalarla doldurulabildiği için hiçbir kart kilitlenmez.
 * ------------------------------------------------------------------- */
const WHITE_CARDS = [
  { id: 'w01', pattern: ['##', '#.'],               points: 0, reward: 'L3' },
  { id: 'w02', pattern: ['###'],                     points: 0, reward: 'I3' },
  { id: 'w03', pattern: ['##', '##'],                points: 0, reward: 'O4' },
  { id: 'w04', pattern: ['###', '#..'],              points: 1, reward: 'I3' },
  { id: 'w05', pattern: ['.#.', '###'],              points: 0, reward: 'T4' },
  { id: 'w06', pattern: ['####'],                    points: 1, reward: 'L3' },
  { id: 'w07', pattern: ['##.', '.##'],              points: 0, reward: 'S4' },
  { id: 'w08', pattern: ['#..', '###'],              points: 0, reward: 'L4' },
  { id: 'w09', pattern: ['###', '##.'],              points: 1, reward: 'I4' },
  { id: 'w10', pattern: ['##', '##', '#.'],          points: 1, reward: 'T4' },
  { id: 'w11', pattern: ['#.#', '###'],              points: 1, reward: 'L4' },
  { id: 'w12', pattern: ['###', '###'],              points: 2, reward: 'O4' },
  { id: 'w13', pattern: ['##..', '.###'],            points: 1, reward: 'S4' },
  { id: 'w14', pattern: ['.##', '##.', '#..'],       points: 1, reward: 'L3' },
  { id: 'w15', pattern: ['####', '#..#'],            points: 2, reward: 'I4' },
  { id: 'w16', pattern: ['###', '.#.', '.#.'],       points: 2, reward: 'I3' },
  { id: 'w17', pattern: ['##', '#.', '##'],          points: 1, reward: 'D2' },
  { id: 'w18', pattern: ['#####'],                   points: 1, reward: 'T4' },
];

const BLACK_CARDS = [
  { id: 'b01', pattern: ['###', '###', '#..'],                points: 3, reward: 'M1' },
  { id: 'b02', pattern: ['####', '###.'],                     points: 3, reward: 'D2' },
  { id: 'b03', pattern: ['.##.', '####', '.##.'],             points: 3, reward: 'D2' },
  { id: 'b04', pattern: ['####', '####'],                     points: 4, reward: null },
  { id: 'b05', pattern: ['#.#.#', '#####'],                   points: 4, reward: 'M1' },
  { id: 'b06', pattern: ['###', '#.#', '###'],                points: 4, reward: null },
  { id: 'b07', pattern: ['.###.', '#####', '.#.#.'],          points: 5, reward: 'M1' },
  { id: 'b08', pattern: ['####', '##..', '####'],             points: 5, reward: null },
  { id: 'b09', pattern: ['#####', '#####'],                   points: 4, reward: 'D2' },
  { id: 'b10', pattern: ['##.##', '#####', '##.##'],          points: 6, reward: null },
  { id: 'b11', pattern: ['..#..', '.###.', '#####'],          points: 4, reward: 'M1' },
  { id: 'b12', pattern: ['###', '###', '###'],                points: 4, reward: 'M1' },
  { id: 'b13', pattern: ['####.', '.####', '..###'],          points: 5, reward: null },
  { id: 'b14', pattern: ['#...#', '#####', '#...#'],          points: 4, reward: 'D2' },
  { id: 'b15', pattern: ['##..', '###.', '####', '####'],     points: 6, reward: null },
  { id: 'b16', pattern: ['.##.', '####', '####', '.##.'],     points: 5, reward: 'M1' },
  { id: 'b17', pattern: ['#.#', '###', '###', '#.#'],         points: 5, reward: null },
  { id: 'b18', pattern: ['#####', '#...#', '#####'],          points: 5, reward: 'M1' },
];

/* ---------------------------------------------------------------------
 * Şekil yardımcıları — tüm hücre listeleri [r, c] biçimindedir.
 * ------------------------------------------------------------------- */
const Shape = {
  /** En küçük satır/sütunu 0'a çeker ve sıralar. */
  normalize(cells) {
    let mr = Infinity, mc = Infinity;
    for (const [r, c] of cells) { if (r < mr) mr = r; if (c < mc) mc = c; }
    return cells
      .map(([r, c]) => [r - mr + 0, c - mc + 0])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  },
  /** Saat yönünde 90° döndürme: (r, c) → (c, -r). */
  rotateCW(cells) { return Shape.normalize(cells.map(([r, c]) => [c, -r])); },
  /** Yatay ayna: (r, c) → (r, -c). */
  flipH(cells) { return Shape.normalize(cells.map(([r, c]) => [r, -c])); },
  /** Parça tipine önce ayna, sonra rot kadar döndürme uygular. */
  orient(type, rot = 0, flip = false) {
    let cells = Shape.normalize(PIECE_TYPES[type].cells);
    if (flip) cells = Shape.flipH(cells);
    for (let i = 0; i < ((rot % 4) + 4) % 4; i++) cells = Shape.rotateCW(cells);
    return cells;
  },
  bounds(cells) {
    let rows = 0, cols = 0;
    for (const [r, c] of cells) { rows = Math.max(rows, r + 1); cols = Math.max(cols, c + 1); }
    return { rows, cols };
  },
};

/* Geliştirici kontrolü: hatalı kart tanımlarını konsola yaz. */
(function validateCards() {
  for (const def of [...WHITE_CARDS, ...BLACK_CARDS]) {
    const w = def.pattern[0].length;
    if (def.pattern.some((row) => row.length !== w)) console.warn('Satır uzunlukları eşit değil:', def.id);
    if (def.reward && !PIECE_TYPES[def.reward]) console.warn('Bilinmeyen ödül:', def.id, def.reward);
  }
})();
