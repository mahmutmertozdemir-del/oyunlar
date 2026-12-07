/* =====================================================================
 * input.js — Dokunmatik / fare girişi
 *   • Parçaya dokun: seç · seçiliye dokun: döndür · çift dokun: ayna
 *   • Sürükle-bırak: hayalet parça parmağın biraz üstünde süzülür,
 *     kart ızgarasına yaklaşınca hücrelere mıknatıslanır (snap) ve
 *     altında yeşil/kırmızı önizleme gölgesi gösterilir.
 *   • Sürüklerken ikinci parmakla Döndür/Çevir butonları da çalışır.
 *   • Klavye (masaüstü test): R = döndür, F = çevir, Esc = iptal.
 *   • Rakibin sırasında parçalar seçilip döndürülebilir ama sürüklenemez.
 * ===================================================================== */
'use strict';

const DRAG_THRESHOLD = 8;     // px — bunun altı "dokunma" sayılır
const DOUBLE_TAP_MS = 280;
const TOUCH_LIFT = 56;        // px — parça parmağın altında kalmasın

class Input {
  constructor(game, renderer) {
    this.g = game;
    this.r = renderer;
    this.press = null;   // basılı ama henüz sürüklenmeyen parça
    this.drag = null;    // aktif sürükleme durumu
    this.lastTap = null;
    this.tapTimer = null;
    this._bind();
  }

  _bind() {
    const E = this.r.el;
    E.hand.addEventListener('pointerdown', (e) => this._onDown(e));
    window.addEventListener('pointermove', (e) => this._onMove(e), { passive: false });
    window.addEventListener('pointerup', (e) => this._onUp(e, false));
    window.addEventListener('pointercancel', (e) => this._onUp(e, true));

    E.btnRotate.addEventListener('click', () => this.rotateSelected());
    E.btnFlip.addEventListener('click', () => this.flipSelected());
    E.btnUpgrade.addEventListener('click', () => { if (this.r.selectedUid) this.r.openUpgrade(this.r.selectedUid); });
    E.btnTake1.addEventListener('click', () => { if (this.g.isHumanTurn()) this.g.takeBasic(); });
    E.btnMaster.addEventListener('click', () => {
      if (!this.g.isHumanTurn()) return;
      if (this.g.master) this.g.endMaster(); else this.g.startMaster();
    });
    E.btnMasterDone.addEventListener('click', () => { if (this.g.isHumanTurn()) this.g.endMaster(); });
    E.btnEnd.addEventListener('click', () => this.r.confirmEndTurn());
    E.btnHint.addEventListener('click', () => { Sound.play('tap'); this.r.hint && this.r.hint.request(); });
    E.btnMenu.addEventListener('click', () => { Sound.play('tap'); this.r.showMenu(true); });
    E.rival.addEventListener('click', () => this.r.openRivalBoard());
    // mobil tarayıcılar sesi ancak ilk dokunuştan sonra açar
    window.addEventListener('pointerdown', () => Sound.unlock(), { once: true });

    const onMarket = (e) => {
      const c = e.target.closest('.mcard');
      if (c && c.dataset.deck) this.r.openCardSheet(c.dataset.deck, +c.dataset.idx);
    };
    E.marketWhite.addEventListener('click', onMarket);
    E.marketBlack.addEventListener('click', onMarket);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'r' || e.key === 'R') this.rotateSelected();
      else if (e.key === 'f' || e.key === 'F') this.flipSelected();
      else if (e.key === 'Escape' && this.drag) this._cancelDrag();
    });
  }

  /* ---------------- pointer olayları ---------------- */
  _onDown(e) {
    if (this.g.over || this.drag) return;
    const hp = e.target.closest('.hand-piece');
    if (!hp) return;
    e.preventDefault();
    this.press = { uid: hp.dataset.uid, x: e.clientX, y: e.clientY, id: e.pointerId, type: e.pointerType };
  }

  _onMove(e) {
    if (this.drag && e.pointerId === this.drag.id) {
      e.preventDefault();
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
      this._update();
      return;
    }
    if (this.press && e.pointerId === this.press.id) {
      if (Math.hypot(e.clientX - this.press.x, e.clientY - this.press.y) > DRAG_THRESHOLD) this._beginDrag(e);
    }
  }

  _onUp(e, cancelled) {
    if (this.drag && e.pointerId === this.drag.id) {
      if (cancelled) this._cancelDrag(); else this._drop();
      return;
    }
    if (this.press && e.pointerId === this.press.id) {
      const uid = this.press.uid;
      this.press = null;
      if (!cancelled) this._tap(uid);
    }
  }

  /** Tek dokunuş: seç / döndür. Çift dokunuş: ayna çevir. */
  _tap(uid) {
    const now = performance.now();
    if (this.lastTap && this.lastTap.uid === uid && now - this.lastTap.t < DOUBLE_TAP_MS) {
      clearTimeout(this.tapTimer);
      this.lastTap = null;
      Sound.play('flip');
      this.g.flip(uid);
      return;
    }
    this.lastTap = { uid, t: now };
    if (this.r.selectedUid !== uid) {
      Sound.play('tap');
      this.r.select(uid);
    } else {
      // seçili parçaya dokunuldu: çift dokunuş gelmezse döndür
      clearTimeout(this.tapTimer);
      this.tapTimer = setTimeout(() => { Sound.play('rotate'); this.g.rotate(uid); }, DOUBLE_TAP_MS);
    }
  }

  /* ---------------- sürükle-bırak ---------------- */
  _srcEl(uid) { return this.r.el.hand.querySelector(`.hand-piece[data-uid="${uid}"]`); }

  _beginDrag(e) {
    const p = this.press;
    this.press = null;
    clearTimeout(this.tapTimer);
    if (!this.g.isHumanTurn()) { this.r.toast('Rakibin sırası — bekle.'); return; }
    const piece = this.g.getPiece(p.uid, this.g.human);
    if (!piece) return;
    if (!this.g.master && this.g.actions <= 0) return;
    Sound.play('pick');

    // Tutulan noktayı (hücre birimiyle) seçimden ÖNCE ölç — render DOM'u yeniler.
    const shapeEl = this._srcEl(p.uid).querySelector('.piece');
    const rect = shapeEl.getBoundingClientRect();
    const dcs = this.r.dockCs;
    if (this.r.selectedUid !== p.uid) this.r.select(p.uid);

    const cells = this.g.pieceCells(piece);
    const b = Shape.bounds(cells);
    const clamp = (v, max) => Math.min(Math.max(v, 0.3), max - 0.3);
    const ghost = h('div', 'drag-ghost');
    document.body.append(ghost);

    this.drag = {
      id: p.id, uid: p.uid, piece, cells,
      gx: clamp((p.x - rect.left) / dcs, b.cols),
      gy: clamp((p.y - rect.top) / dcs, b.rows),
      x: e.clientX, y: e.clientY,
      lift: p.type === 'mouse' ? 0 : TOUCH_LIFT,
      ghost, cs: 0, left: 0, top: 0, drop: null, pvKey: '', pvEl: null,
    };
    this._markSource();
    this._refreshTargets();
    this._update();
    ghost.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 120 });
  }

  _markSource() {
    const src = this._srcEl(this.drag.uid);
    if (src) src.classList.add('dragging');
  }

  /** Hedef ızgaraların ekran konumlarını önbelleğe al. */
  _refreshTargets() {
    this.targets = this.r.slotGrids.map((t) => ({
      ...t, rect: t.el.getBoundingClientRect(), area: t.slotEl.getBoundingClientRect(),
    }));
    this.airCs = this.targets.length
      ? this.targets.reduce((s, t) => s + t.cs, 0) / this.targets.length
      : 28;
  }

  _findTarget(px, py) {
    for (const t of this.targets) {
      const m = t.cs * 0.4, a = t.area;
      if (px >= a.left - m && px <= a.right + m && py >= a.top - m && py <= a.bottom + m) return t;
    }
    return null;
  }

  /** Her harekette: hedefi bul, snap uygula, önizlemeyi güncelle. */
  _update() {
    const d = this.drag;
    const px = d.x, py = d.y - d.lift;
    const t = this._findTarget(px, py);
    const cs = t ? t.cs : this.airCs;

    if (cs !== d.cs) {   // boyut değişti → hayaleti yeniden çiz
      d.ghost.innerHTML = '';
      d.ghost.append(buildPieceEl(d.cells, cs, PIECE_TYPES[d.piece.type].color));
      d.cs = cs;
    }
    let left = px - d.gx * cs, top = py - d.gy * cs;
    d.drop = null;

    if (t) {
      const r0 = Math.round((top - t.rect.top) / cs);
      const c0 = Math.round((left - t.rect.left) / cs);
      const chk = this.g.placementCheck(t.slot, d.piece, r0, c0);
      left = t.rect.left + c0 * cs;   // mıknatıslanma
      top = t.rect.top + r0 * cs;
      d.drop = { slot: t.slot, r0, c0, valid: chk.valid, reason: chk.reason };
      this._showPreview(t, r0, c0, chk.valid);
    } else {
      this._clearPreview();
    }

    d.ghost.classList.toggle('snapped', !!t);
    d.ghost.classList.toggle('ok', !!(d.drop && d.drop.valid));
    d.ghost.classList.toggle('bad', !!(d.drop && !d.drop.valid));
    d.left = left; d.top = top;
    d.ghost.style.transform = `translate(${left}px, ${top}px)`;
  }

  _showPreview(t, r0, c0, valid) {
    const d = this.drag;
    const key = `${t.slot}:${r0}:${c0}:${valid}`;
    if (key === d.pvKey) return;
    this._clearPreview();
    const pv = buildPieceEl(d.cells, t.cs, '#000', 'preview ' + (valid ? 'ok' : 'bad'));
    pv.style.left = c0 * t.cs + 'px';
    pv.style.top = r0 * t.cs + 'px';
    t.el.append(pv);
    d.pvEl = pv;
    d.pvKey = key;
    if (valid) { Sound.play('snap'); if (navigator.vibrate) navigator.vibrate(4); }
  }

  _clearPreview() {
    const d = this.drag;
    if (d && d.pvEl) { d.pvEl.remove(); d.pvEl = null; d.pvKey = ''; }
  }

  _drop() {
    const d = this.drag;
    this._clearPreview();
    if (d.drop && d.drop.valid) {
      d.ghost.remove();
      this.drag = null;
      this.r.justPlaced = d.uid;
      const res = this.g.placePiece(d.drop.slot, d.uid, d.drop.r0, d.drop.c0);
      if (res.ok) { if (navigator.vibrate) navigator.vibrate(12); }
      else this.r.render();
      return;
    }
    if (d.drop && d.drop.reason) { this.r.toast(d.drop.reason); Sound.play('invalid'); }
    this._returnGhost(d);
    this.drag = null;
  }

  _cancelDrag() {
    const d = this.drag;
    if (!d) return;
    this._clearPreview();
    this._returnGhost(d);
    this.drag = null;
  }

  /** Geçersiz bırakma: parça yerine (dock) geri süzülür. */
  _returnGhost(d) {
    const src = this._srcEl(d.uid);
    if (!src) { d.ghost.remove(); return; }
    const sr = src.querySelector('.piece').getBoundingClientRect();
    d.ghost.classList.remove('snapped', 'ok', 'bad');
    const anim = d.ghost.animate(
      [{ transform: `translate(${d.left}px, ${d.top}px) scale(1)`, opacity: 1 },
       { transform: `translate(${sr.left}px, ${sr.top}px) scale(${this.r.dockCs / d.cs})`, opacity: 0.5 }],
      { duration: 220, easing: 'ease-in', fill: 'forwards' }
    );
    anim.onfinish = () => { d.ghost.remove(); src.classList.remove('dragging'); };
  }

  /* ---------------- döndür / çevir ---------------- */
  rotateSelected() {
    const uid = this.drag ? this.drag.uid : this.r.selectedUid;
    if (!uid || this.g.over) return;
    Sound.play('rotate');
    this.g.rotate(uid);
    if (this.drag) this._afterShapeChange();
  }

  flipSelected() {
    const uid = this.drag ? this.drag.uid : this.r.selectedUid;
    if (!uid || this.g.over) return;
    Sound.play('flip');
    this.g.flip(uid);
    if (this.drag) this._afterShapeChange();
  }

  /** Sürükleme sırasında şekil değiştiyse hayaleti ve hedefleri tazele. */
  _afterShapeChange() {
    const d = this.drag;
    d.cells = this.g.pieceCells(d.piece);
    const b = Shape.bounds(d.cells);
    d.gx = b.cols / 2; d.gy = b.rows / 2;
    d.cs = 0; d.pvEl = null; d.pvKey = '';   // render önizlemeyi zaten sildi
    this._markSource();
    this._refreshTargets();
    this._update();
  }
}
