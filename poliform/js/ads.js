/* =====================================================================
 * ads.js — Reklamlar (AdMob)
 *
 *  - Uygulamada (Capacitor/Android): AdMob eklentisi. İzin ekranı (Avrupa
 *    için zorunlu) Google'ın kendi formuyla, açılışta bir kez sorulur.
 *  - Tarayıcıda (test sitesi): gerçek reklam yok; "TEST REKLAMI" yazan
 *    geri sayımlı bir yer tutucu gösterilir.
 *
 *  Yerleşim: her 2 bitmiş oyunda bir, yeni oyuna geçerken tam ekran reklam
 *  (oyun sırasında asla). İsteğe bağlı ödüllü reklam → 1 ipucu.
 *
 *  GERÇEK REKLAMA GEÇİŞ: AdMob hesabı açılınca aşağıdaki IDS içindeki
 *  kimlikleri ve android/app/src/main/res/values/strings.xml içindeki
 *  admob_app_id'yi değiştir, TEST'i false yap. Test kimlikleri Google'ındır.
 * ===================================================================== */
'use strict';

const Ads = {
  TEST: true,
  IDS: {
    interstitial: 'ca-app-pub-3940256099942544/1033173712',   // Google test kimliği
    rewarded: 'ca-app-pub-3940256099942544/5224354917',       // Google test kimliği
  },
  EVERY: 2,              // kaç bitmiş oyunda bir tam ekran reklam
  WEB_SECONDS: 5,
  privacyRequired: false,
  _ready: null,

  get native() { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); },
  get plugin() { return this.native && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob; },

  /** Açılışta bir kez: izin → başlat → reklamları önceden yükle. */
  init() {
    if (this._ready) return this._ready;
    const A = this.plugin;
    if (!A) return (this._ready = Promise.resolve(true));
    this._ready = (async () => {
      try {
        let info = await A.requestConsentInfo();
        if (info.isConsentFormAvailable && info.status === 'REQUIRED') info = await A.showConsentForm();
        this.privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
        if (!info.canRequestAds) return false;
        await A.initialize({ initializeForTesting: this.TEST });
        this._loadInterstitial();
        this._loadRewarded();
        return true;
      } catch (e) { console.warn('[ads] başlatılamadı', e); return false; }
    })();
    return this._ready;
  },

  _loadInterstitial() {
    const A = this.plugin; if (!A) return;
    this._inter = A.prepareInterstitial({ adId: this.IDS.interstitial, isTesting: this.TEST }).then(() => true, () => false);
  },
  _loadRewarded() {
    const A = this.plugin; if (!A) return;
    this._reward = A.prepareRewardVideoAd({ adId: this.IDS.rewarded, isTesting: this.TEST }).then(() => true, () => false);
  },

  /** Bir oyun bitti (öğretici sayılmaz). */
  gameFinished() {
    const n = (+localStorage.getItem('poliform.games') || 0) + 1;
    localStorage.setItem('poliform.games', n);
  },

  /** Yeni oyuna geçmeden önce çağır: sırası geldiyse tam ekran reklamı gösterir, bitince devam eder. */
  async betweenGames() {
    const n = +localStorage.getItem('poliform.games') || 0, shown = +localStorage.getItem('poliform.adAt') || 0;
    if (n - shown < this.EVERY) return;
    localStorage.setItem('poliform.adAt', n);
    const A = this.plugin;
    if (!A) return;                       // tarayıcıda oyun arası reklam göstermiyoruz
    if (!(await this.init()) || !(await this._inter)) { this._loadInterstitial(); return; }
    await new Promise((done) => {
      let h1, h2;
      const fin = () => { h1 && h1.then((x) => x.remove()); h2 && h2.then((x) => x.remove()); done(); };
      h1 = A.addListener('interstitialAdDismissed', fin);
      h2 = A.addListener('interstitialAdFailedToShow', fin);
      A.showInterstitial().catch(fin);
    });
    this._loadInterstitial();
  },

  /** Ödüllü reklam. Sonuna kadar izlenirse true, kapatılır ya da yüklenemezse false. */
  async rewarded() {
    const A = this.plugin;
    if (!A) return this._webStandIn();
    if (!(await this.init())) return false;
    if (!(await this._reward)) { this._loadRewarded(); return false; }
    const ok = await new Promise((done) => {
      let earned = false, settled = false;
      const hs = [];
      const fin = () => { if (settled) return; settled = true; hs.forEach((h) => h.then((x) => x.remove())); done(earned); };
      hs.push(A.addListener('onRewardedVideoAdReward', () => { earned = true; }));
      hs.push(A.addListener('onRewardedVideoAdDismissed', fin));
      hs.push(A.addListener('onRewardedVideoAdFailedToShow', fin));
      A.showRewardVideoAd().then(() => { earned = true; }, fin);
    });
    this._loadRewarded();
    return ok;
  },

  /** Kullanıcı izin tercihini değiştirmek isterse (menüden). */
  async privacyOptions() {
    const A = this.plugin; if (!A) return;
    try { await A.showPrivacyOptionsForm(); } catch (e) { console.warn('[ads]', e); }
  },

  _webStandIn() {
    return new Promise((done) => {
      let left = this.WEB_SECONDS, over = false;
      const veil = h('div', 'ad-veil'), box = h('div', 'ad-box'), ring = h('div', 'ad-ring');
      const num = h('b', null, String(left));
      const close = button('✕', 'ad-x', () => end(false));
      ring.append(num);
      box.append(h('small', null, 'TEST REKLAMI'), ring, h('p', null, 'Gerçek reklam henüz bağlı değil. Sonuna kadar beklersen ipucu verilir.'));
      veil.append(box, close);
      document.body.append(veil);
      const timer = setInterval(() => { left--; num.textContent = String(Math.max(0, left)); if (left <= 0) end(true); }, 1000);
      function end(ok) { if (over) return; over = true; clearInterval(timer); veil.remove(); done(ok); }
    });
  },
};
