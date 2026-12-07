/* =====================================================================
 * hint.js — İpucu
 * Ödüllü reklam izlenince, rakip yapay zekânın "Zor" seviyesindeki karar
 * mantığı oyuncunun yerine çalıştırılır ve önerdiği tek hamle gösterilir:
 * hangi parça nereye, hangi kart, ya da hangi düğme. Bir sonraki
 * değişiklikte (oyuncu bir şey yapınca) işaret kendiliğinden kaybolur.
 * ===================================================================== */
'use strict';

class Hint {
  constructor(game, renderer) {
    this.g = game; this.r = renderer; this.busy = false;
    game.on('change', () => this.clearPulses());
  }

  /** İpucu şu an istenebilir mi? */
  available() {
    const g = this.g;
    return g.isHumanTurn() && !g.ranked && !g.master && !(this.r.tutorial && this.r.tutorial.active) && !this.busy;
  }

  async request() {
    if (!this.available()) return;
    this.busy = true; this.r.renderButtons();
    const ok = await Ads.rewarded();
    this.busy = false; this.r.renderButtons();
    if (!ok) { this.r.toast('Reklam bitmeden kapatıldı, ipucu verilmedi.'); return; }
    if (!this.available()) return;
    this.show();
  }

  show() {
    const g = this.g, r = this.r;
    let act;
    try { act = AI.decide(g, 'hard'); } catch (e) { console.warn('[hint]', e); act = { type: 'end' }; }
    Sound.play('snap');
    switch (act.type) {
      case 'place': return this.showPlace(act.slot, act.step, 'İpucu: bu parçayı işaretli yere koy.');
      case 'master': {
        this.pulse(r.el.btnMaster);
        r.toast('İpucu: Usta Hamlesi\'ni kullan — her karta birer parça koyabilirsin.');
        return;
      }
      case 'take': {
        const el = r.el[act.deck === 'white' ? 'marketWhite' : 'marketBlack'].children[act.idx];
        this.pulse(el);
        r.toast(`İpucu: pazardaki işaretli ${act.deck === 'white' ? 'beyaz' : 'siyah'} kartı al.`);
        return;
      }
      case 'basic': this.pulse(r.el.btnTake1); r.toast('İpucu: stoktan "+1 Taş" al.'); return;
      case 'upgrade': {
        r.select(act.uid);
        this.pulse(r.el.btnUpgrade);
        r.toast('İpucu: seçili parçayı yükselt.');
        return;
      }
      default: this.pulse(r.el.btnEnd); r.toast('İpucu: bu tur yapılacak iyi bir hamle kalmadı, turu bitir.');
    }
  }

  showPlace(slot, step, msg) {
    const g = this.g, r = this.r;
    const piece = step && step.piece && g.getPiece(step.piece.uid, g.human);
    if (!piece) { this.pulse(r.el.btnEnd); r.toast('İpucu: turu bitir.'); return; }
    piece.rot = step.rot; piece.flip = step.flip;
    r.select(piece.uid);                         // yeniden çizer; parça doğru yönde seçili gelir
    const t = r.slotGrids.find((x) => x.slot === slot);
    if (t) {
      const pv = buildPieceEl(g.pieceCells(piece), t.cs, '#000', 'preview ok hint');
      pv.style.left = step.c0 * t.cs + 'px';
      pv.style.top = step.r0 * t.cs + 'px';
      t.el.append(pv);
    }
    const hp = r.el.hand.querySelector(`[data-uid="${piece.uid}"]`);
    if (hp) hp.classList.add('hint-pulse');
    r.toast(msg);
  }

  pulse(el) { if (el) el.classList.add('hint-pulse'); }
  clearPulses() { document.querySelectorAll('.hint-pulse').forEach((e) => e.classList.remove('hint-pulse')); }
}
