// 3B modeller. Her model basit şekillerin tek geometride birleşmesiyle oluşur (az çizim çağrısı = akıcı oyun)
import * as T from '../vendor/three.module.min.js';
export { T };

// Dünyanın kıvrılması: yol ileride aşağı iner ve sağa sola döner
export const kivrim = { value: new T.Vector2(0, -.001) };
function kivir(m) {
  m.onBeforeCompile = (s) => { s.uniforms.uKivrim = kivrim; s.vertexShader = 'uniform vec2 uKivrim;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nfloat kz = min(0.0, mvPosition.z + 9.0); mvPosition.xy += uKivrim * kz * kz; gl_Position = projectionMatrix * mvPosition;'); };
  m.customProgramCacheKey = () => 'kivrim'; return m;
}
export const MAT = {
  isik: kivir(new T.MeshLambertMaterial({ vertexColors: true })),
  parlak: kivir(new T.MeshBasicMaterial({ vertexColors: true })),
  altin: kivir(new T.MeshPhongMaterial({ vertexColors: true, emissive: '#a85a00', emissiveIntensity: .55, shininess: 90, specular: '#fff2b0' })),
  kristal: kivir(new T.MeshPhongMaterial({ vertexColors: true, emissive: '#2a86c8', emissiveIntensity: .45, shininess: 120, specular: '#ffffff', flatShading: true })),
  iki: kivir(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
};
export const yolMat = (map) => kivir(new T.MeshLambertMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
export const saydam = (color, opacity) => kivir(new T.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, side: T.DoubleSide }));

const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _c = new T.Color();
// parça: [geometri, renk, konum, dönüş, ölçek, malzeme]
export function birlestir(parcalar) {
  const g = {};
  for (const [geo, renk, p = [0, 0, 0], r = [0, 0, 0], s = 1, mat = 'isik'] of parcalar) {
    const k = g[mat] || (g[mat] = { p: [], n: [], c: [] }), o = geo.index ? geo.toNonIndexed() : geo.clone();
    _m.compose(new T.Vector3(...p), _q.setFromEuler(_e.set(...r)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
    o.applyMatrix4(_m); _c.set(renk); const P = o.attributes.position.array, N = o.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { k.p.push(P[i]); k.n.push(N[i]); k.c.push(i % 3 === 0 ? _c.r : i % 3 === 1 ? _c.g : _c.b); }
    o.dispose();
  }
  const G = new T.Group();
  for (const mat in g) { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(g[mat].p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(g[mat].n, 3)); b.setAttribute('color', new T.Float32BufferAttribute(g[mat].c, 3)); const m = new T.Mesh(b, MAT[mat]); m.frustumCulled = false; m.castShadow = mat !== 'parlak'; m.receiveShadow = mat === 'isik'; G.add(m); }
  return G;
}
const duz = (g) => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
const kutu = new T.BoxGeometry(1, 1, 1), kure = new T.SphereGeometry(1, 18, 12), sil = new T.CylinderGeometry(1, 1, 1, 14), koni = new T.ConeGeometry(1, 1, 14), kaya = duz(new T.IcosahedronGeometry(1, 1)), okta = duz(new T.OctahedronGeometry(1, 0));
const cam8 = duz(new T.ConeGeometry(1, 1, 9)), kaps = new T.CapsuleGeometry(1, 1, 5, 12), halka = new T.TorusGeometry(1, .28, 8, 20);
{ const p = kaya.attributes.position, h = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => x.toFixed(2)).join(), v = h[k] || (h[k] = .82 + Math.random() * .34); p.setXYZ(i, p.getX(i) * v, p.getY(i) * v, p.getZ(i) * v); } kaya.computeVertexNormals(); }
const AH = '#8a5a35', AH2 = '#6e4527', KAR = '#f4faff', KAR2 = '#dcebf8', PI = Math.PI;
const kristalP = (x, y, z, s, renk = '#c9eeff') => [[0, 0, 0, 1], [.32, -.1, -.5, .62], [-.3, -.12, .55, .55], [.1, -.2, .3, .4]].map(([a, b, r, k]) => [okta, renk, [x + a * s, y + (.75 * k + b * .3) * s, z + b * s], [0, r * 2, r], [.2 * s * k * 1.3, .85 * s * k, .2 * s * k * 1.3], 'kristal']);

const cam = (kat = 4) => { const p = [[sil, AH2, [0, .5, 0], [0, 0, 0], [.2, 1.1, .2]]]; for (let i = 0; i < kat; i++) { const r = 1.55 - i * .34, y = 1.35 + i * .95; p.push([cam8, i % 2 ? '#2f7a5c' : '#28694f', [0, y, 0], [0, i, 0], [r, 1.6, r]], [cam8, KAR, [0, y + .27, 0], [0, i + .25, 0], [r * .8, 1.25, r * .8]]); } return p; };
const direk = (x, h = 1.1, z = 0) => [[kutu, AH, [x, h / 2, z], [0, 0, 0], [.16, h, .16]], [kure, KAR, [x, h, z], [0, 0, 0], [.13, .08, .13]]];

const TANIM = {
  // üstünden atlanır
  bariyer: () => { const p = []; for (const x of [-.85, .85]) p.push([kutu, AH, [x, .5, .2], [.3, 0, 0], [.13, 1.1, .13]], [kutu, AH, [x, .5, -.2], [-.3, 0, 0], [.13, 1.1, .13]]); p.push([kutu, '#26282e', [0, .88, 0], [0, 0, 0], [2.1, .3, .12]]); for (let i = 0; i < 5; i++) p.push([kutu, '#ffc52e', [-.84 + i * .42, .88, 0], [0, 0, -.5], [.17, .3, .135]]); p.push([kutu, AH2, [0, .36, 0], [0, 0, 0], [1.7, .12, .1]], [kutu, KAR, [0, 1.05, 0], [0, 0, 0], [2.1, .06, .2]]); return p; },
  kutuk: () => [[sil, AH, [0, .42, 0], [0, 0, PI / 2], [.4, 2.1, .4]], [sil, '#d9ad78', [1.06, .42, 0], [0, 0, PI / 2], [.33, .02, .33]], [sil, '#d9ad78', [-1.06, .42, 0], [0, 0, PI / 2], [.33, .02, .33]], [kaps, KAR, [0, .74, 0], [0, 0, PI / 2], [.15, .8, .33]], [sil, AH2, [.4, .8, .1], [.3, 0, -.4], [.07, .5, .07]]],
  cit: () => [...direk(-.95, 1), ...direk(.95, 1), ...[.3, .58, .86].map((y) => [kutu, AH, [0, y, 0], [0, 0, 0], [2.1, .17, .09]]), [kutu, KAR, [0, .97, 0], [0, 0, 0], [2.1, .07, .18]]],
  buz: () => [[kutu, '#9fdcf7', [-.5, .42, 0], [0, .2, 0], [.85, .84, .8], 'kristal'], [kutu, '#c4ecfb', [.45, .36, .1], [0, -.3, 0], [.75, .72, .75], 'kristal'], [kutu, KAR, [-.5, .87, 0], [0, .2, 0], [.8, .07, .75]]],
  yigin: () => [[kure, KAR, [0, .1, 0], [0, 0, 0], [1.1, .75, .8]], [kure, KAR2, [.6, .05, .2], [0, 0, 0], [.6, .5, .6]], [kaya, '#8393a4', [-.6, .25, .3], [0, 0, 0], .4]],
  // altından geçilir
  dal: () => [[sil, AH2, [-1.12, 1.3, 0], [0, 0, 0], [.14, 2.6, .14]], [sil, AH2, [1.12, 1.3, 0], [0, 0, 0], [.14, 2.6, .14]], [sil, AH, [0, 1.75, 0], [0, 0, PI / 2 + .04], [.24, 2.7, .24]], [kaps, KAR, [0, 1.98, 0], [0, 0, PI / 2 + .04], [.1, 1, .22]], ...[-.8, -.35, .1, .55, .9].map((x, i) => [koni, '#d5f1ff', [x, 1.4 - (i % 2) * .06, 0], [PI, 0, 0], [.09, .5 + (i % 2) * .12, .09], 'kristal'])],
  tabela: () => [[kutu, AH2, [-1.12, 1.35, 0], [0, 0, 0], [.17, 2.7, .17]], [kutu, AH2, [1.12, 1.35, 0], [0, 0, 0], [.17, 2.7, .17]], [kutu, AH, [0, 1.85, 0], [0, 0, 0], [2.4, 1, .14]], [kutu, KAR, [0, 2.4, 0], [0, 0, 0], [2.6, .14, .32]], [kutu, '#ffc52e', [0, 1.85, .08], [0, 0, 0], [1.9, .66, .02]], ...[-.55, 0, .55].map((x) => [koni, '#26282e', [x, 1.85, .1], [PI, 0, 0], [.22, .4, .02]])],
  // yalnız şerit değiştirerek geçilir
  agac: () => cam(4).map((p) => { p[4] = Array.isArray(p[4]) ? p[4].map((v, i) => i === 1 ? v : v * .72) : p[4]; return p; }),
  tas: () => [[kaya, '#7e8fa3', [0, .8, 0], [0, 0, 0], [1.05, 1.25, .95]], [kaya, '#93a4b7', [.6, .4, .45], [1, 1, 0], .55], [kure, KAR, [0, 1.72, 0], [0, 0, 0], [.72, .3, .66]]],
  kardanadam: () => [[kure, KAR, [0, .62, 0], [0, 0, 0], .74], [kure, KAR, [0, 1.52, 0], [0, 0, 0], .53], [kure, KAR, [0, 2.2, 0], [0, 0, 0], .38], [koni, '#ff8a2a', [0, 2.2, .5], [PI / 2, 0, 0], [.08, .4, .08]], ...[-.13, .13].map((x) => [kure, '#1b1d22', [x, 2.31, .34], [0, 0, 0], .05]), ...[1.35, 1.62].map((y) => [kure, '#1b1d22', [0, y, .52], [0, 0, 0], .055]), [halka, '#d8202c', [0, 1.9, 0], [PI / 2, 0, 0], .34], [sil, '#23262d', [0, 2.72, 0], [0, 0, 0], [.27, .42, .27]], [sil, '#23262d', [0, 2.52, 0], [0, 0, 0], [.44, .05, .44]], [sil, AH2, [.8, 1.7, 0], [0, 0, -1], [.04, .8, .04]], [sil, AH2, [-.8, 1.7, 0], [0, 0, 1], [.04, .8, .04]]],
  arac: () => [[kutu, '#e9edf2', [0, 1.2, -.2], [0, 0, 0], [1.6, .7, 2.2]], [kutu, '#3c86c4', [0, 1.95, .1], [0, 0, 0], [1.4, .95, 1.2]], [kutu, '#e9edf2', [0, 2.46, .1], [0, 0, 0], [1.5, .14, 1.35]], [kure, '#ff8a1f', [0, 2.62, .1], [0, 0, 0], .13, 'parlak'], ...[-.85, .85].flatMap((x) => [[kaps, '#2a2d34', [x, .5, -.1], [PI / 2, 0, 0], [.45, 1.7, .3]], [kure, '#fff2b8', [x * .75, 1.3, .95], [0, 0, 0], .12, 'parlak']]), [kutu, '#48505d', [0, .5, 1.45], [-.15, 0, 0], [2.3, .85, .14]]],
  vagon: () => [[kutu, '#7b5233', [0, 1, 0], [0, 0, 0], [1.6, .95, 1.9]], ...[-.98, .98].map((z) => [kutu, '#586270', [0, 1, z], [0, 0, 0], [1.72, 1.02, .08]]), ...[-.84, .84].flatMap((x) => [[kutu, '#586270', [x, 1.48, 0], [0, 0, 0], [.1, .12, 2.05]], ...[-.6, .6].map((z) => [sil, '#363c46', [x, .32, z], [0, 0, PI / 2], [.32, .14, .32]])]), [kure, KAR, [0, 1.45, 0], [0, 0, 0], [.78, .42, .9]], ...kristalP(.1, 1.6, .1, .7)],
  rampa: () => { const p = [[kutu, AH, [0, .7, 0], [.35, 0, 0], [2.1, .14, 4.1]]]; for (const x of [-.95, .95]) p.push([kutu, AH2, [x, .7, -1.75], [0, 0, 0], [.16, 1.4, .16]], [kutu, AH2, [x, .4, -.4], [0, 0, 0], [.14, .8, .14]]); for (const z of [1.1, 0, -1.1]) for (const y of [-1, 1]) p.push([kutu, '#5fd8ff', [y * .32, .79 - z * .365, z], [.35, y * -.6, 0], [.8, .03, .2], 'parlak']); return p; },
  // toplananlar
  altin: () => [[sil, '#ffc21a', [0, 0, 0], [PI / 2, 0, 0], [.42, .11, .42], 'altin'], [sil, '#ffe27a', [0, 0, 0], [PI / 2, 0, 0], [.31, .135, .31], 'altin'], [kutu, '#f0a000', [0, 0, 0], [0, 0, 0], [.12, .34, .16], 'altin']],
  tuz: () => kristalP(0, -.4, 0, .75, '#e6f8ff'),
  elmas: () => [[okta, '#38a8ff', [0, 0, 0], [0, .4, 0], [.42, .52, .42], 'kristal'], [okta, '#9be0ff', [0, .12, 0], [0, .4, 0], [.46, .2, .46], 'kristal']],
  miknatis: () => [[new T.TorusGeometry(.36, .13, 10, 18, PI), '#f0303c', [0, -.05, 0], [0, 0, PI]], ...[-.36, .36].flatMap((x) => [[sil, '#f0303c', [x, .1, 0], [0, 0, 0], [.13, .3, .13]], [sil, '#f2f5f8', [x, .34, 0], [0, 0, 0], [.135, .2, .135]]])],
  hiz: () => [[kutu, '#ffc21a', [.1, .24, 0], [0, 0, -.5], [.2, .62, .16], 'altin'], [kutu, '#ffc21a', [0, 0, 0], [0, 0, 1.1], [.16, .5, .16], 'altin'], [koni, '#ffc21a', [-.12, -.34, 0], [0, 0, PI - .4], [.16, .62, .09], 'altin']],
  kalkan: () => [[sil, '#e9f4ff', [0, 0, 0], [PI / 2, 0, 0], [.48, .1, .48]], [sil, '#2389ee', [0, 0, 0], [PI / 2, 0, 0], [.39, .14, .39]], [okta, '#bfe6ff', [0, 0, 0], [0, 0, 0], [.2, .28, .12], 'kristal']],
  roket: () => [[kaps, '#f4f6f9', [0, 0, 0], [0, 0, 0], [.2, .4, .2]], [koni, '#e8323c', [0, .5, 0], [0, 0, 0], [.2, .34, .2]], [kure, '#38a8ff', [0, .12, .17], [0, 0, 0], .09], [koni, '#ffa51f', [0, -.5, 0], [PI, 0, 0], [.13, .4, .13], 'parlak'], ...[-1, 1].map((x) => [kure, '#cfeaff', [x * .42, .05, 0], [0, 0, x * .5], [.32, .11, .05]])],
  // süsler
  cam: () => cam(5), camk: () => cam(3),
  kayalik: () => [[kaya, '#8594a8', [0, .8, 0], [0, 0, 0], [1.9, 1.7, 1.6]], [kaya, '#72829a', [1.5, .4, .5], [1, 0, 1], 1], [kure, KAR, [0, 2, 0], [0, 0, 0], [1.3, .5, 1.1]]],
  kristaller: () => [...kristalP(0, 0, 0, 2.1, '#bfeaff'), ...kristalP(1, 0, .5, 1.2, '#e4f7ff')],
  yancit: () => { const p = []; for (let i = 0; i < 4; i++) p.push(...direk(0, 1.25, -i * 2.5)); for (const y of [.5, .95]) p.push([kutu, AH, [0, y, -3.75], [0, 0, 0], [.08, .15, 10]]); p.push([kutu, KAR, [0, 1.05, -3.75], [0, 0, 0], [.14, .05, 10]]); return p; },
  kulube: () => { const p = [[kutu, '#8f5b34', [0, 1.6, 0], [0, 0, 0], [6, 3.2, 5]]]; for (let i = 0; i < 6; i++) p.push([kutu, '#784926', [0, .3 + i * .55, 0], [0, 0, 0], [6.15, .08, 5.15]]); for (const x of [-1, 1]) p.push([kutu, KAR, [x * 1.95, 4.05, 0], [0, 0, -x * .62], [4.8, .42, 6.3]], [kutu, AH2, [x * 1.95, 3.8, 0], [0, 0, -x * .62], [4.7, .16, 6.1]]); p.push([duz(new T.CylinderGeometry(.01, 3.2, 2.2, 3)), '#8f5b34', [0, 4, 0], [0, 0, 0], [1, 1, .1]]); for (const x of [-1.7, 1.7]) p.push([kutu, '#ffd97a', [x, 1.8, 2.55], [0, 0, 0], [1.1, 1.1, .1], 'parlak']); p.push([kutu, '#5a351b', [0, 1.2, 2.55], [0, 0, 0], [1.2, 2.3, .12]], [kutu, '#77818f', [1.9, 5, -1], [0, 0, 0], [.8, 2, .8]], [kutu, KAR, [1.9, 6.05, -1], [0, 0, 0], [.95, .2, .95]]); return p; },
  kopru: () => { const p = []; for (let i = -8; i <= 8; i++) p.push([kutu, i % 2 ? AH : '#97643b', [i * 1.25, 7.4 - i * i * .025, 0], [0, 0, -i * .045], [1.3, .25, 3]], [kutu, AH2, [i * 1.25, 8.1 - i * i * .025, 1.4], [0, 0, 0], [.14, 1.3, .14]]); for (let i = -8; i < 8; i++) { const x = i + .5; p.push([kutu, AH, [x * 1.25, 8.6 - x * x * .025, 1.4], [0, 0, -x * .045], [1.32, .16, .14]], [kutu, KAR, [x * 1.25, 8.71 - x * x * .025, 1.4], [0, 0, -x * .045], [1.32, .08, .2]]); } for (const x of [-6.6, 6.6]) p.push([kutu, AH2, [x, 3, 0], [0, 0, 0], [.5, 7.4, .5]], [kutu, AH2, [x * .84, 5.3, 0], [0, 0, x > 0 ? .7 : -.7], [.3, 3.4, .3]]); return p; },
  lift: () => { const p = []; const D = '#6d7b8d'; for (const z of [0]) p.push([sil, D, [0, 5.5, z], [0, 0, 0], [.22, 13, .22]], [kutu, D, [0, 12, z], [0, 0, 0], [4.4, .3, .4]]); for (const x of [-2, 2]) { p.push([kutu, '#39424f', [x, 12, -20], [0, 0, 0], [.07, .07, 40]]); for (const z of [-8, -21, -34]) p.push([kutu, '#39424f', [x, 11, z + x], [0, 0, 0], [.07, 2, .07]], [kutu, '#d8202c', [x, 9.6, z + x], [0, 0, 0], [1.5, 1, 1.5]], [kutu, '#bfe4fa', [x, 10.1, z + x], [0, 0, 0], [1.55, .45, 1.55]], [kutu, KAR, [x, 10.42, z + x], [0, 0, 0], [1.6, .16, 1.6]]); } return p; },
  // maden: ahşap kemer, fenerler, kristaller
  kemer: () => { const p = [[kutu, AH, [0, 6.6, 0], [0, 0, 0], [13.6, .6, .6]]]; for (const x of [-6.3, 6.3]) { const s = Math.sign(x); p.push([kutu, AH, [x, 3.2, 0], [0, 0, 0], [.6, 6.6, .6]], [kutu, AH2, [x - s * .9, 5.6, 0], [0, 0, s * .8], [.3, 2.4, .3]], [kutu, '#30343c', [x - s * 1, 4.6, 0], [0, 0, 0], [.05, .8, .05]], [kutu, '#ffd070', [x - s * 1, 3.95, 0], [0, 0, 0], [.32, .5, .32], 'parlak'], [cam8, '#30343c', [x - s * 1, 4.33, 0], [0, 0, 0], [.32, .3, .32]], [kutu, '#30343c', [x - s * 1, 3.66, 0], [0, 0, 0], [.42, .09, .42]]); } return p; },
  sarkit: () => [[koni, '#cfe6f5', [0, 0, 0], [PI, 0, 0], [.35, 2.6, .35], 'kristal'], [koni, '#b9d9ee', [.7, .4, .3], [PI, 0, 0], [.25, 1.6, .25], 'kristal'], [koni, '#dff2fb', [-.6, .5, -.2], [PI, 0, 0], [.22, 1.3, .22], 'kristal']],
  agiz: () => { // tünel ağzı: ortası delik kayalık duvar
    const s = new T.Shape(); s.moveTo(-34, -6); for (let i = 0; i <= 16; i++) { const x = -34 + i * 4.25; s.lineTo(x, 15 + 7 * Math.cos(x / 22) + Math.sin(i * 2.3) * 1.8); } s.lineTo(34, -6); const d = new T.Path(); d.moveTo(-7.4, -5.9); d.lineTo(-7.4, 2); for (let i = 0; i <= 10; i++) { const a = PI - i / 10 * PI; d.lineTo(Math.cos(a) * 7.4, 2 + Math.sin(a) * 6); } d.lineTo(7.4, -5.9); s.holes.push(d);
    const g = duz(new T.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false })); const p = [[g, '#7688a0', [0, 0, -2.4]]];
    for (let i = 0; i < 26; i++) { const x = -32 + i * 2.55, ust = 15 + 7 * Math.cos(x / 22); p.push([kure, KAR, [x, ust, -.8], [0, 0, 0], [2.4, 1.5 + (i % 3) * .3, 2.2]]); if (Math.abs(x) > 9) p.push([kaya, i % 2 ? '#8b9db4' : '#66788f', [x, (i * 5.3) % (ust - 3), .2], [i, i, 0], 2 + i % 3 * .6]); }
    for (let i = 0; i <= 12; i++) { const a = i / 12 * PI; p.push([kaya, i % 2 ? '#93a5bb' : '#6e8098', [Math.cos(a) * 8.4, 1.6 + Math.sin(a) * 7, .3], [i, 0, i], 1.35]); }
    p.push(...kristalP(-9.5, 0, 2, 3, '#9fdcff'), ...kristalP(9.8, 0, 2, 3.4, '#9fdcff')); return p; }
};
const onbellek = {};
export function model(ad) { return (onbellek[ad] || (onbellek[ad] = birlestir(TANIM[ad]()))).clone(); }
export const MODELLER = Object.keys(TANIM);

export function dagSirasi(n, r, h, tohum) {
  const p = [], c = [], a = new T.Color('#f6fbff'), b = new T.Color('#b4cde6'), d = new T.Color('#94b3d4'), R = (i) => { const x = Math.sin(i * 127.1 + tohum * 311.7) * 43758.5; return x - Math.floor(x); };
  for (let i = 0; i < n; i++) { const an = -PI * .5 + (i / (n - 1) - .5) * PI * .95 + (R(i) - .5) * .1, x = Math.cos(an) * r, z = Math.sin(an) * r, y = h * (.6 + R(i + 50) * .6), w = y * (1 + R(i + 9) * .5), N = 9, hal = [];
    for (let k = 0; k <= 3; k++) { hal.push([]); for (let j = 0; j < N; j++) { const q = k / 3, t = j / N * 2 * PI + k * .3, rr = w * q * (.75 + R(i * 97 + k * 13 + j) * .5); hal[k].push([x + Math.cos(t) * rr, y * (1 - Math.pow(q, .85)) + (k && k < 3 ? (R(i * 31 + k * 7 + j) - .5) * y * .2 : 0), z + Math.sin(t) * rr]); } }
    for (let k = 0; k < 3; k++) for (let j = 0; j < N; j++) { const q = (j + 1) % N; for (const f of [[hal[k][j], hal[k + 1][q], hal[k + 1][j]], [hal[k][j], hal[k][q], hal[k + 1][q]]]) { for (const v of f) p.push(...v); const kr = R(i * 7 + k * 3 + j) < [.95, .62, .45][k] ? a : (j % 2 ? b : d); for (let u = 0; u < 3; u++) c.push(kr.r, kr.g, kr.b); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, fog: false, side: T.DoubleSide })); m.frustumCulled = false; return m;
}

/* ---------- kayakçı ---------- */
export function kayakci(g) {
  const { kahraman: k, mont: m, sapka: s, gozluk: z, kayak: y } = g, B = new T.Group(), L = .42, koyu = '#2c3540', turuncu = '#ff7648';
  const govde = birlestir([
    [kaps, m.renk[0], [0, .3, 0], [0, 0, 0], [.235, .26, .19]], [sil, m.renk[0], [0, .06, 0], [0, 0, 0], [.25, .16, .205]],
    [kaps, m.renk[1], [0, .49, 0], [0, 0, PI / 2], [.13, .24, .19]], [halka, m.renk[1], [0, .63, .03], [PI / 2 - .3, 0, 0], [.14, .13, .2]], [kure, m.renk[1], [0, .57, .14], [0, 0, 0], [.17, .13, .09]],
    [sil, m.renk[1], [0, -.02, 0], [0, 0, 0], [.255, .04, .21]], [kutu, '#eef3f6', [0, .3, -.2], [0, 0, 0], [.03, .5, .02]]]);
  const bas = birlestir([
    [kure, k.ten, [0, .2, -.02], [0, 0, 0], [.2, .215, .2]], [kure, k.sac, [0, .22, .035], [0, 0, 0], [.212, .215, .19]],
    ...(s.kask ? [[kure, s.renk[0], [0, .275, .01], [0, 0, 0], [.255, .235, .265]], [kutu, s.renk[1], [0, .49, .02], [0, 0, 0], [.08, .06, .34]], [halka, s.renk[1], [0, .2, .01], [PI / 2, 0, 0], [.21, .22, .1]]]
      : [[kure, s.renk[0], [0, .3, .01], [0, 0, 0], [.235, .235, .235]], [halka, s.renk[1], [0, .26, .01], [PI / 2, 0, 0], [.205, .205, .17]], [halka, s.renk[1], [0, .4, .01], [PI / 2, 0, 0], [.16, .16, .09]], [kure, s.renk[2], [0, .58, .01], [0, 0, 0], .1]]),
    [halka, z.renk[0], [0, .325, 0], [PI / 2 - .1, 0, 0], [.215, .22, .18]], [kaps, z.renk[1], [0, .33, -.2], [0, 0, PI / 2], [.075, .17, .06]],
    ...[-.075, .075].map((x) => [kure, '#22252b', [x, .2, -.205], [0, 0, 0], [.022, .032, .015]]), [kure, '#e98f77', [0, .16, -.22], [0, 0, 0], .025],
    ...(k.sakal ? [[kure, k.sac, [0, .08, -.1], [0, 0, 0], [.17, .15, .13]]] : [])]);
  bas.position.y = .62; govde.add(bas);
  const sac = new T.Group(); if (k.uzun) sac.add(birlestir([[kaps, k.sac, [0, -.16, .03], [.25, 0, 0], [.075, .22, .065]], [kaps, k.sac, [.1, -.12, .02], [.2, 0, .2], [.05, .18, .05]], [kaps, k.sac, [-.1, -.12, .02], [.2, 0, -.2], [.05, .18, .05]]])); sac.position.set(0, .16, .17); bas.add(sac);
  const kol = [-1, 1].map((x) => { const q = birlestir([[kaps, m.renk[1], [0, -.12, 0], [0, 0, 0], [.085, .16, .085]], [kaps, m.renk[0], [0, -.31, -.06], [.45, 0, 0], [.075, .16, .075]], [kure, turuncu, [0, -.47, -.14], [0, 0, 0], .085], [sil, '#d9dee5', [x * .02, -.72, .16], [-.5, 0, 0], [.014, 1.15, .014]], [sil, '#e8475a', [x * .02, -.62, .1], [-.5, 0, 0], [.018, .4, .018]], [sil, koyu, [x * .02, -1.17, .41], [-.5, 0, 0], [.06, .015, .06]]]); q.position.set(x * .27, .5, 0); govde.add(q); return q; });
  const kalca = new T.Group(); kalca.add(govde); B.add(kalca); kalca.add(birlestir([[kure, m.renk[2], [0, -.02, 0], [0, 0, 0], [.22, .15, .19]]]));
  const bacak = [-1, 1].map((x) => { const u = new T.Group(); u.position.set(x * .13, 0, 0); u.add(birlestir([[kaps, m.renk[2], [0, -L / 2, 0], [0, 0, 0], [.105, L * .55, .11]]])); const a = new T.Group(); a.position.y = -L; a.add(birlestir([[kaps, m.renk[2], [0, -L * .3, 0], [0, 0, 0], [.09, L * .5, .095]], [kure, koyu, [0, 0, -.05], [0, 0, 0], [.08, .09, .07]], [kaps, turuncu, [0, -L + .1, 0], [0, 0, 0], [.095, .12, .105]], [kutu, koyu, [0, -L + .03, -.05], [0, 0, 0], [.17, .1, .34]]])); u.add(a);
    const kay = birlestir([[kutu, y.renk[0], [0, 0, -.1], [0, 0, 0], [.17, .035, 1.5]], [kutu, y.renk[1], [0, .004, .42], [0, 0, 0], [.172, .035, .34]], [kutu, y.renk[2], [0, .004, -.38], [0, 0, 0], [.172, .035, .3]], [kutu, y.renk[1], [0, .055, -.94], [.42, 0, 0], [.165, .035, .28]]]); kay.position.y = -L - .04; a.add(kay); u.userData = { alt: a, kay }; kalca.add(u); return u; });
  B.scale.set(k.boy * k.en * 1.18, k.boy * 1.18, k.boy * 1.18);
  // c: çömelme açısı, e: gövde eğimi, y: yana yatma, t: zaman, h: havada mı
  B.userData.poz = (c, e, yat, t, h) => {
    kalca.position.y = .08 + 2 * L * Math.cos(c) + (h ? 0 : Math.abs(Math.sin(t * 9)) * .012); govde.rotation.x = -e; bas.rotation.x = e * .75; B.rotation.z = -yat * .32; B.rotation.y = -yat * .5;
    bacak.forEach((u, i) => { const f = (i ? 1 : -1), cc = c + (h ? 0 : f * Math.sin(t * 5) * .05); u.rotation.x = cc; u.rotation.z = f * (.06 + (h ? .1 : 0)); u.userData.alt.rotation.x = -2 * cc; u.userData.kay.rotation.x = cc + (h ? .22 : 0); u.userData.kay.rotation.z = -u.rotation.z - yat * .3; });
    kol.forEach((q, i) => { const f = i ? 1 : -1; q.rotation.z = f * (.38 + (h ? .55 : 0) + Math.abs(yat) * .2); q.rotation.x = e * .6 + .15 + Math.sin(t * 5 + i * 3) * .1; });
    sac.rotation.x = .5 + Math.sin(t * 11) * .16 + (h ? .4 : 0); sac.rotation.z = yat * .5 + Math.sin(t * 7) * .12;
  };
  B.userData.poz(.4, .35, 0, 0, false); return B;
}
export function gorunusBirak(g) { g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }

/* ---------- kutup ayısı (yüzü -z yönünde) ---------- */
export function ayi() {
  const A = new T.Group(), F = '#f7f3ea', F2 = '#e9e2d4', S = '#cf2436', govde = birlestir([
    [kure, F, [0, 1.35, .35], [0, 0, 0], [.92, .86, 1.15]], [kure, F, [0, 1.55, -.5], [0, 0, 0], [.84, .84, .9]], [kure, F2, [0, .95, 0], [0, 0, 0], [.7, .55, 1.1]], [kure, F, [0, 1.5, 1.45], [0, 0, 0], .17],
    [halka, S, [0, 1.75, -1.02], [.35, 0, 0], [.52, .52, .6]], [kutu, S, [-.55, 1.9, -.6], [-.2, .5, .25], [.32, .07, .95]], [kutu, '#8f1322', [-.72, 1.96, -.18], [-.2, .5, .25], [.33, .075, .1]]]);
  const bas = birlestir([[kure, F, [0, 0, 0], [0, 0, 0], [.54, .5, .52]], [kure, F2, [0, -.1, -.5], [0, 0, 0], [.27, .2, .34]], [kure, '#1d1f25', [0, .02, -.82], [0, 0, 0], [.12, .09, .08]], ...[-1, 1].flatMap((x) => [[kure, F, [x * .4, .42, .1], [0, 0, 0], [.18, .18, .1]], [kure, '#c9b3a6', [x * .4, .42, .03], [0, 0, 0], [.1, .1, .06]], [kure, '#17191e', [x * .2, .14, -.46], [0, 0, 0], .06], [kutu, '#bfb5a4', [x * .19, .235, -.42], [0, x * -.35, x * .45], [.17, .05, .06]]])]);
  bas.position.set(0, 2, -1.35);
  const cene = birlestir([[kure, F2, [0, -.05, -.22], [0, 0, 0], [.22, .09, .3]], [kure, '#b3283c', [0, .01, -.24], [0, 0, 0], [.17, .06, .25]], ...[-.13, .13].map((x) => [koni, '#ffffff', [x, .08, -.42], [0, 0, 0], [.035, .14, .035]])]); cene.position.set(0, -.2, -.3); bas.add(cene); govde.add(bas); A.add(govde);
  const bacak = [[-.55, -.7], [.55, -.7], [-.55, .85], [.55, .85]].map(([x, z]) => { const b = birlestir([[kaps, F, [0, -.45, 0], [0, 0, 0], [.29, .55, .32]], [kure, F2, [0, -1, -.12], [0, 0, 0], [.32, .19, .4]], ...[-.18, 0, .18].map((q) => [koni, '#2a2c32', [q, -1.05, -.52], [-PI / 2, 0, 0], [.045, .2, .045]])]); b.position.set(x, 1.15, z); A.add(b); return b; });
  A.userData.poz = (t, agiz) => { const s = Math.sin(t); govde.position.y = Math.abs(Math.cos(t)) * .22; govde.rotation.x = s * .11; bas.rotation.x = -s * .12 + agiz * .2; cene.rotation.x = -.15 - agiz * .75; bacak[0].rotation.x = s * .9; bacak[1].rotation.x = Math.sin(t + .5) * .9; bacak[2].rotation.x = -s * .85; bacak[3].rotation.x = -Math.sin(t + .5) * .85; bacak.forEach((b, i) => { b.position.y = 1.15 + Math.max(0, Math.sin(t + (i < 2 ? 1.2 : 4.2))) * .22; }); };
  A.userData.poz(0, 0); return A;
}
