/* =====================================================================
 * leaderboard.js — Arkadaşlarla karşılaştırma (Google Play Games)
 *
 * Dereceli puan, Play Games liderlik tablosuna gönderilir; tablo
 * "arkadaşlar / herkes" sekmeleriyle Google'ın kendi ekranında açılır.
 *
 * HENÜZ BAĞLI DEĞİL: Play Console hesabı açılınca
 *   1) Play Games Services'te oyun projesi + "Dereceli puan" liderlik
 *      tablosu oluşturulur, kimliği aşağıdaki ID'ye yazılır,
 *   2) Capacitor Play Games eklentisi kurulur ve _native() onu döndürür.
 * O zamana kadar submit() sessizce hiçbir şey yapmaz, available() false.
 * ===================================================================== */
'use strict';

const Leaderboard = {
  ID: null,   // Play Console → Play Games Services → Liderlik tabloları → kimlik

  _native() { return null; },   // eklenti kurulunca: window.Capacitor.Plugins.<eklenti>

  available() { return !!(this.ID && this._native()); },

  async submit(score) {
    if (!this.available()) return;
    try { await this._native().submitScore({ leaderboardID: this.ID, totalScoreAmount: score }); }
    catch (e) { console.warn('[leaderboard] submit', e); }
  },

  async show() {
    if (!this.available()) return;
    try { await this._native().showLeaderboard({ leaderboardID: this.ID }); }
    catch (e) { console.warn('[leaderboard] show', e); }
  },
};
