/* main.js — Başlatma */
'use strict';

(function boot() {
  const game = new Game();
  const renderer = new Renderer(game);
  const input = new Input(game, renderer);
  const ai = new AIController(game, { delay: 800 });
  const tutorial = new Tutorial(game, renderer);
  renderer.tutorial = tutorial;
  const hint = new Hint(game, renderer);
  renderer.hint = hint;
  Ads.init();

  const params = new URLSearchParams(location.search);
  if (params.has('demo')) {
    // Tema karşılaştırma sayfası için: sabit tohumla aynı oyun anını üret
    // (rakibe karşı, orta oyun: elde parçalar, yarı dolu kartlar)
    let s = 20261127;
    Math.random = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    Sound.muted = true;   // kalıcı ayarı değiştirmeden sustur
    game.newGame({ mode: 'ai', difficulty: 'normal' });
    const bot = new AIController(game, { instant: true, listen: false });
    let guard = 0;
    const rich = () => {   // elde ≥2 parça, ≥2 kart, en az biri yarı dolu
      const me = game.human, cards = me.slots.filter(Boolean);
      return game.round >= 3 && game.isHumanTurn() && !game.master && me.hand.length >= 2 && cards.length >= 2 &&
        cards.filter((c) => c.placed.length).length >= 1;
    };
    while (!game.over && guard++ < 400 && !rich()) bot.step();
    // hızlı oynatmanın bıraktığı animasyon/mesaj artıklarını temizle
    renderer.el.fx.innerHTML = '';
    renderer.el.toast.classList.remove('show');
    renderer.setRivalStatus('bekliyor');
    renderer.render();
    renderer.el.fx.innerHTML = '';
  } else {
    // Menü açılana kadar arkada bir solo tahta görünsün
    game.newGame({ mode: 'solo' });
    renderer.showMenu(false);   // öğretici yapılmadıysa menüde öne çıkar
  }

  // Ekran boyutu / yön değişince ızgara hücrelerini yeniden ölçeklendir
  let t;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => renderer.render(), 120); });

  // Hata ayıklama için konsoldan erişim
  window.poliform = { game, renderer, input, ai, tutorial, hint, Ads };
})();
