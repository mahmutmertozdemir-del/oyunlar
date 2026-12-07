/* =====================================================================
 * theme.js — Görsel temalar
 * Her tema: ad, açıklama, parça renk paleti ve <html data-theme="..">
 * üzerinden css/themes.css'teki stil kuralları.
 * Seçim sırası: URL (?theme=neon) → localStorage → varsayılan.
 * ===================================================================== */
'use strict';

const THEMES = {
  akrilik: {
    name: 'Akrilik', emoji: '🧊', meta: '#E8E5DF',
    desc: 'Şu anki stil. Sıcak açık zemin, parlak akrilik parçalar.',
    pros: 'Temiz, modern, okunaklı; geniş kitleye hitap eder.',
    cons: 'Mağazada "sade bulmaca" kalabalığında az ayrışır.',
    palette: null,   // data.js'teki varsayılan renkler
  },
  neon: {
    name: 'Gece Neon', emoji: '🌃', meta: '#0E1020',
    desc: 'Koyu lacivert zemin, ışıldayan neon parçalar.',
    pros: 'Gece oynamada göz yormaz, ekran görüntülerinde çok çarpıcı.',
    cons: 'Uzun süre bakınca parlaklık yorabilir; "sakin" hissi azalır.',
    palette: { M1: '#FFE45C', D2: '#3DFFB0', I3: '#FF9B4A', L3: '#FF5C8A', I4: '#3DC8FF', O4: '#00E5D4', T4: '#B26BFF', L4: '#F06BFF', S4: '#7C8BFF' },
  },
  ahsap: {
    name: 'Ahşap Masa', emoji: '🪵', meta: '#7A4E2A',
    desc: 'Ahşap masa, krem kâğıt kartlar, boyalı ahşap bloklar.',
    pros: 'Masa oyunu hissi; sıcak, "premium" ve rahatlatıcı.',
    cons: 'Ayrıntılı dokular küçük ekranda kalabalık görünebilir.',
    palette: { M1: '#E3B04B', D2: '#6E9E4F', I3: '#D9813B', L3: '#C25A3C', I4: '#3F6E9E', O4: '#4E8C8C', T4: '#7A5BA6', L4: '#A35D8A', S4: '#5B6BA6' },
  },
  cini: {
    name: 'Çini', emoji: '🏺', meta: '#F4EFE3',
    desc: 'İznik çinisinden ilham: kobalt, turkuaz, mercan kırmızısı, altın.',
    pros: 'Kültürel kimlik, mağazada özgün; Türkiye pazarında güçlü.',
    cons: 'Uluslararası kitlede "niş" algılanabilir; motifler cilada emek ister.',
    palette: { M1: '#E2B23E', D2: '#2E8B57', I3: '#D2452E', L3: '#B5382A', I4: '#1E5BA8', O4: '#1A9AA8', T4: '#2C7DA0', L4: '#0F6E6E', S4: '#3E6FB5' },
  },
  piksel: {
    name: 'Retro Piksel', emoji: '👾', meta: '#1A1C2C',
    desc: 'Köşeli 8-bit bloklar, kalın kenarlar, oyun salonu havası.',
    pros: 'Nostaljik ve eğlenceli; sesler ve efektler bu stile çok uyar.',
    cons: 'Yazılar daha zor okunur; "ciddi bulmaca" kitlesine az hitap eder.',
    palette: { M1: '#FFCD75', D2: '#38B764', I3: '#EF7D57', L3: '#B13E53', I4: '#3B5DC9', O4: '#41A6F6', T4: '#A23ABF', L4: '#73EFF7', S4: '#257179' },
  },
  bauhaus: {
    name: 'Bauhaus', emoji: '🔴', meta: '#F2EFE8',
    desc: 'Ana renkler, düz yüzeyler, kalın siyah çerçeveler; geometrik sanat.',
    pros: 'Çok özgün ve şık; sanat/tasarım seven kitleye hitap eder.',
    cons: 'Az renk çeşidi yüzünden parça türleri daha zor ayırt edilir.',
    palette: { M1: '#F2C230', D2: '#1E5AA8', I3: '#D7262E', L3: '#E8562A', I4: '#1E5AA8', O4: '#F2C230', T4: '#D7262E', L4: '#F28C28', S4: '#4A7FC1' },
  },
};

const Theme = {
  KEY: 'poliform.theme',
  current: 'akrilik',
  _base: Object.fromEntries(Object.entries(PIECE_TYPES).map(([k, t]) => [k, t.color])),

  init() {
    const q = new URLSearchParams(location.search).get('theme');
    const id = THEMES[q] ? q : (localStorage.getItem(this.KEY) || 'akrilik');
    // URL'den gelen tema (önizleme) kalıcı ayarı değiştirmez
    this.set(THEMES[id] ? id : 'akrilik', !THEMES[q]);
  },

  /** Temayı uygula. Parça renkleri PIECE_TYPES içinde güncellenir; ardından render() gerekir. */
  set(id, persist = true) {
    const t = THEMES[id];
    if (!t) return;
    this.current = id;
    for (const k of Object.keys(PIECE_TYPES)) PIECE_TYPES[k].color = (t.palette && t.palette[k]) || this._base[k];
    document.documentElement.dataset.theme = id;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t.meta);
    if (persist) localStorage.setItem(this.KEY, id);
  },
};

Theme.init();
