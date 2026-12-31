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
  for (let [geo, renk, p = [0, 0, 0], r = [0, 0, 0], s = 1, mat = 'isik'] of parcalar) {
    if (geo === kure && Math.max(...[].concat(s)) < .06) geo = kucuk;
    const k = g[mat] || (g[mat] = { p: [], n: [], c: [] }), o = geo.index ? geo.toNonIndexed() : geo.clone();
    _m.compose(new T.Vector3(...p), _q.setFromEuler(_e.set(...r)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
    const D = typeof renk === 'function', H = D ? o.attributes.position.array.slice() : null;
    o.applyMatrix4(_m); if (!D) _c.set(renk); const P = o.attributes.position.array, N = o.attributes.normal.array;
    for (let i = 0; i < P.length; i += 3) { if (D) _c.set(renk(H[i], H[i + 1], H[i + 2])); k.p.push(P[i], P[i + 1], P[i + 2]); k.n.push(N[i], N[i + 1], N[i + 2]); k.c.push(_c.r, _c.g, _c.b); }
    o.dispose();
  }
  const G = new T.Group();
  for (const mat in g) { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(g[mat].p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(g[mat].n, 3)); b.setAttribute('color', new T.Float32BufferAttribute(g[mat].c, 3)); const m = new T.Mesh(b, MAT[mat]); m.frustumCulled = false; m.castShadow = mat !== 'parlak'; m.receiveShadow = mat === 'isik'; G.add(m); }
  return G;
}
const duz = (g) => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
const kutu = new T.BoxGeometry(1, 1, 1), kure = new T.SphereGeometry(1, 18, 12), kucuk = new T.SphereGeometry(1, 9, 7), sil = new T.CylinderGeometry(1, 1, 1, 14), koni = new T.ConeGeometry(1, 1, 14), kaya = duz(new T.IcosahedronGeometry(1, 1)), okta = duz(new T.OctahedronGeometry(1, 0));
const cam8 = duz(new T.ConeGeometry(1, 1, 9)), kaps = new T.CapsuleGeometry(1, 1, 5, 12), halka = new T.TorusGeometry(1, .28, 8, 20);
{ const p = kaya.attributes.position, h = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => x.toFixed(2)).join(), v = h[k] || (h[k] = .82 + Math.random() * .34); p.setXYZ(i, p.getX(i) * v, p.getY(i) * v, p.getZ(i) * v); } kaya.computeVertexNormals(); }
const AH = '#8a5a35', AH2 = '#6e4527', KAR = '#f4faff', KAR2 = '#dcebf8', PI = Math.PI;
const kristalP = (x, y, z, s, renk = '#c9eeff') => [[0, 0, 0, 1], [.32, -.1, -.5, .62], [-.3, -.12, .55, .55], [.1, -.2, .3, .4]].map(([a, b, r, k]) => [okta, renk, [x + a * s, y + (.75 * k + b * .3) * s, z + b * s], [0, r * 2, r], [.2 * s * k * 1.3, .85 * s * k, .2 * s * k * 1.3], 'kristal']);

const cam = (kat = 4) => { const p = [[sil, AH2, [0, .5, 0], [0, 0, 0], [.2, 1.1, .2]]]; for (let i = 0; i < kat; i++) { const r = 1.55 - i * .34, y = 1.35 + i * .95; p.push([cam8, i % 2 ? '#2f7a5c' : '#28694f', [0, y, 0], [0, i, 0], [r, 1.6, r]], [cam8, KAR, [0, y + .27, 0], [0, i + .25, 0], [r * .8, 1.25, r * .8]]); } return p; };
const direk = (x, h = 1.1, z = 0) => [[kutu, AH, [x, h / 2, z], [0, 0, 0], [.16, h, .16]], [kure, KAR, [x, h, z], [0, 0, 0], [.13, .08, .13]]];

const agizY = (x) => 11.1 + Math.min(1, Math.max(0, Math.abs(x) - 5) / 12) * 6;
const TANIM = {
  yildiz: () => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? .07 : .16; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return [[duz(new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false })), '#ffcf3a', [0, 0, -.025], [0, 0, 0], 1, 'altin']]; },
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
    const s = new T.Shape(); s.moveTo(-34, -6); for (let i = 0; i <= 16; i++) { const x = -34 + i * 4.25; s.lineTo(x, agizY(x) + (Math.abs(x) > 9 ? Math.sin(i * 2.3) * 1.2 : 0)); } s.lineTo(34, -6); const d = new T.Path(); d.moveTo(-7.4, -5.9); d.lineTo(-7.4, 2); for (let i = 0; i <= 10; i++) { const a = PI - i / 10 * PI; d.lineTo(Math.cos(a) * 7.4, 2 + Math.sin(a) * 6); } d.lineTo(7.4, -5.9); s.holes.push(d);
    const g = duz(new T.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false })); const p = [[g, '#7688a0', [0, 0, -2.4]]];
    for (let i = 0; i < 26; i++) { const x = -32 + i * 2.55, ust = agizY(x); p.push([kure, KAR, [x, ust, -.8], [0, 0, 0], [2.4, Math.abs(x) < 7 ? .5 : 1.4 + (i % 3) * .3, 2.2]]); if (Math.abs(x) > 9) p.push([kaya, i % 2 ? '#8b9db4' : '#66788f', [x, (i * 5.3) % (ust - 3), .2], [i, i, 0], 2 + i % 3 * .6]); }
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

/* ---------- pürüzsüz gövdeler: yumuşak birleşen şekillerden tek yüzey (surface nets) ---------- */
// şekil: ['e', merkez, yarıçaplar] elips · ['k', a, b, ra, rb] kapsül · ['b', merkez, yarı boy, köşe] yuvarlak kutu
const orgBellek = {};
function org(ad, sek, h, k, ek) {
  if (orgBellek[ad]) return orgBellek[ad];
  const uz = (q, x, y, z) => {
    if (q[0] === 'e') { const [a, b, c] = q[2], X = x - q[1][0], Y = y - q[1][1], Z = z - q[1][2], k0 = Math.hypot(X / a, Y / b, Z / c), k1 = Math.hypot(X / a / a, Y / b / b, Z / c / c); return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; }
    if (q[0] === 'k') { const [, a, b, ra, rb] = q, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], X = x - a[0], Y = y - a[1], Z = z - a[2], t = Math.max(0, Math.min(1, (X * dx + Y * dy + Z * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(X - dx * t, Y - dy * t, Z - dz * t) - ra - (rb - ra) * t; }
    const r = q[3], X = Math.abs(x - q[1][0]) - q[2][0] + r, Y = Math.abs(y - q[1][1]) - q[2][1] + r, Z = Math.abs(z - q[1][2]) - q[2][2] + r; return Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(0, Math.max(X, Y, Z)) - r;
  };
  const f = (x, y, z) => { let d = 1e3; for (const q of sek) { const e = uz(q, x, y, z), m = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - m * m * k / 4; } return ek ? ek(x, y, z, d) : d; };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const q of sek) for (let i = 0; i < 3; i++) for (const [m, r] of q[0] === 'k' ? [[q[1][i], q[3]], [q[2][i], q[4]]] : [[q[1][i], q[2][i]]]) { lo[i] = Math.min(lo[i], m - r - h * 2 - k * .3); hi[i] = Math.max(hi[i], m + r + h * 2 + k * .3); }
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / h) + 1), A = [1, n[0], n[0] * n[1]], V = new Float32Array(n[0] * n[1] * n[2]), I = new Int32Array(V.length).fill(-1), P = [], N = [], F = [];
  for (let c = 0, w = 0; c < n[2]; c++) for (let b = 0; b < n[1]; b++) for (let a = 0; a < n[0]; a++) V[w++] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h);
  const KN = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) KN.push([a, a | b]);
  for (let c = 0; c < n[2] - 1; c++) for (let b = 0; b < n[1] - 1; b++) for (let a = 0; a < n[0] - 1; a++) {
    const o = a + b * A[1] + c * A[2]; let x = 0, y = 0, z = 0, s = 0;
    for (const [u, v] of KN) { const p = V[o + (u & 1) + (u >> 1 & 1) * A[1] + (u >> 2) * A[2]], q = V[o + (v & 1) + (v >> 1 & 1) * A[1] + (v >> 2) * A[2]]; if (p < 0 === q < 0) continue; const t = p / (p - q); s++; x += (u & 1) + ((v & 1) - (u & 1)) * t; y += (u >> 1 & 1) + ((v >> 1 & 1) - (u >> 1 & 1)) * t; z += (u >> 2) + ((v >> 2) - (u >> 2)) * t; }
    if (!s) continue; I[o] = P.length / 3; x = lo[0] + (a + x / s) * h; y = lo[1] + (b + y / s) * h; z = lo[2] + (c + z / s) * h; P.push(x, y, z);
    const e = h * .6, X = f(x + e, y, z) - f(x - e, y, z), Y = f(x, y + e, z) - f(x, y - e, z), Z = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(X, Y, Z) || 1; N.push(X / l, Y / l, Z / l);
  }
  for (let c = 1; c < n[2] - 1; c++) for (let b = 1; b < n[1] - 1; b++) for (let a = 1; a < n[0] - 1; a++) { const o = a + b * A[1] + c * A[2]; for (let d = 0; d < 3; d++) { const p = V[o] < 0, q = V[o + A[d]] < 0; if (p === q) continue; const u = A[(d + 1) % 3], v = A[(d + 2) % 3], w = [I[o - u - v], I[o - v], I[o], I[o - u]]; if (p) F.push(w[0], w[1], w[2], w[0], w[2], w[3]); else F.push(w[0], w[2], w[1], w[0], w[3], w[2]); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(F); return orgBellek[ad] = g;
}
const zikzak = (x, z, n) => Math.abs((((Math.atan2(x, z) / 2 / PI * n) % 1) + 1) % 1 - .5) * 2;
const _k1 = new T.Color(), _k2 = new T.Color(), karis = (a, b, t) => _k1.set(a).lerp(_k2.set(b), Math.max(0, Math.min(1, t)));
const kure2 = new T.SphereGeometry(1, 40, 28), kayakG = (() => { // uçları yuvarlak, burnu kalkık kayak
  const g = new T.BoxGeometry(1, 1, 1, 6, 1, 60), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) * 1.9 - .14, on = Math.max(0, (-z - .78) / .31), ar = Math.max(0, (z - .68) / .13), en = (.078 + .022 * Math.min(1, z * z * 1.3)) * Math.sqrt(Math.max(.02, 1 - on * on * .96)) * Math.sqrt(Math.max(.3, 1 - ar * ar * .7)); p.setXYZ(i, p.getX(i) * 2 * en, p.getY(i) * .032 + on * on * .16, z); } g.computeVertexNormals(); return g; })();

/* ---------- kayakçı (yüzü -z yönünde) ---------- */
export function kayakci(g) {
  const { kahraman: k, mont: m, sapka: s, gozluk: z, kayak: y } = g, B = new T.Group(), L = .42, koyu = '#2b303b', [R0, R1, R2] = m.renk, mercan = '#f2646a';
  const cizgi = '#e4edf3';
  // mont: arkada mercan kapüşon ve omuz, lacivert yanlar; önde mercan göğüs, ortada fermuar
  const montR = (x, Y, Z) => { const a = Math.abs(x); if (Y < -.045) return R2; if (Z < 0) { if (a < .012) return cizgi; if (a > .1 && a < .15 && Y > .1) return '#2a5868'; if (a < .045) return R0; return Y > .27 && Y < .45 ? R1 : Y < .06 ? R2 : R0; } return Y > .45 ? (a < .13 ? R1 : R2) : a > .165 && Y > .12 ? R2 : Y < .045 && Y > .02 ? cizgi : R0; };
  const govde = birlestir([
    [org('govde', [['k', [0, .04, 0], [0, .4, 0], .205, .2], ['k', [-.14, .46, 0], [.14, .46, 0], .105, .105], ['e', [0, -.05, 0], [.235, .1, .215]]], .022, .1), montR, [0, 0, 0], [0, 0, 0], [1, 1, .86]],
    [org('yaka', [['k', [-.09, .57, .02], [.09, .57, .02], .075, .075], ['e', [0, .54, .13], [.155, .095, .085]], ['k', [-.1, .58, -.03], [0, .53, -.12], .05, .045], ['k', [.1, .58, -.03], [0, .53, -.12], .05, .045]], .022, .06), (x, Y, Z) => Z > .04 ? R1 : Y > .585 ? R1 : R0],
    [kure, '#f3ead9', [0, .59, -.04], [0, 0, 0], [.095, .07, .09]],
    [kutu, '#1f2833', [0, .02, -.187], [0, 0, 0], [.09, .055, .02]], [kutu, '#aeb9c4', [0, .02, -.196], [0, 0, 0], [.05, .03, .015]],
    // sırt çantası, turuncu arma, çapraz ipler ve tuz kristalleri
    [org('canta', [['b', [0, .27, .235], [.15, .205, .085], .06], ['b', [0, .165, .315], [.115, .085, .045], .035], ['e', [0, .475, .23], [.11, .035, .07]]], .022, .03), (x, Y, Z) => Y > .4 ? '#27465c' : Math.abs(Y - .255) < .012 && Z > .28 ? mercan : Math.abs(x) > .135 ? '#1c5c69' : '#2b8791'],
    [kutu, '#e98a35', [0, .385, .322], [0, 0, PI / 4], [.062, .062, .014]], ...[-1, 1].map((q) => [kutu, '#1f2a35', [0, .315, .325], [0, 0, q * 1.05], [.012, .2, .01]]),
    ...[-.085, .085].flatMap((x) => [[okta, '#d8f4ff', [x, .275, .345], [0, .5, 0], [.024, .045, .024], 'kristal']]), [okta, '#d8f4ff', [.05, .13, .375], [0, .4, 0], [.026, .055, .026], 'kristal']]);
  const kask = s.kask, sR = s.renk, ten = k.ten, bas = birlestir([
    [org('yuz', [['e', [0, .2, -.01], [.188, .2, .186]], ['e', [0, .1, -.055], [.125, .1, .122]], ['e', [0, .158, -.205], [.021, .024, .026]]], .02, .05), (x, Y, Z) => Z < -.1 && Math.hypot(Math.abs(x) - .105, Y - .135) < .04 ? karis(ten, '#e86a5a', .3) : ten],
    ...(k.uzun ? [[org('sacU', [['e', [0, .21, .035], [.207, .215, .185]], ['k', [-.178, .24, -.06], [-.165, .07, -.05], .042, .024], ['k', [.178, .24, -.06], [.165, .07, -.05], .042, .024], ['k', [-.13, .29, -.14], [.02, .315, -.185], .04, .03], ['k', [.13, .29, -.14], [.05, .32, -.18], .035, .025], ['e', [0, .07, .1], [.15, .08, .08]]], .022, .04), (x, Y, Z) => karis(k.sac, '#b87a48', Math.max(0, Math.sin(Math.atan2(x, Z) * 17) * .28))]]
      : [[org('sacK', [['e', [0, .225, .04], [.2, .195, .175]], ['k', [-.175, .25, -.03], [-.178, .17, -.03], .03, .02], ['k', [.175, .25, -.03], [.178, .17, -.03], .03, .02]], .022, .04), k.sac]]),
    ...(kask ? [[kure2, (x, Y, Z) => Math.abs(x) < .16 ? sR[1] : sR[0], [0, .285, .01], [0, 0, 0], [.25, .235, .262]], [halka, sR[1], [0, .225, .012], [PI / 2, 0, 0], [.205, .215, .1]]]
      : [[kure2, (x, Y, Z) => { const q = zikzak(x, Z, 9); return Y > .82 ? sR[1] : Math.abs(Y - .52 - q * .16) < .055 ? '#eef6f8' : Math.abs(Y - .3 - q * .12) < .045 ? sR[1] : Y > .16 && Y < .26 && zikzak(x, Z, 22) > .5 ? '#eef6f8' : sR[0]; }, [0, .31, .005], [0, 0, 0], [.226, .232, .226]], [halka, (x, Y, Z) => zikzak(x, Y, 34) > .6 ? karis(sR[1], '#000000', .25) : sR[1], [0, .275, .005], [PI / 2, 0, 0], [.186, .186, .17]],
        [org('pom', [['e', [0, 0, 0], [.092, .088, .092]]], .02, .03, (x, Y, Z, d) => d - Math.sin(x * 95) * Math.sin(Y * 95) * Math.sin(Z * 95 + 1) * .016), (x, Y, Z) => karis(sR[2], '#ffffff', .1 + Math.sin(x * 95) * Math.sin(Z * 95) * .16), [0, .595, .005]]]),
    [halka, z.renk[0], [0, .325, 0], [PI / 2 - .1, 0, 0], [.206, .212, .13]],
    [org('goz1', [['k', [-.09, .325, -.2], [.09, .325, -.2], .07, .07], ['e', [0, .335, -.215], [.13, .075, .05]]], .02, .03), z.renk[0], [0, 0, 0], [0, 0, 0], [1.03, 1, 1]],
    [org('goz2', [['k', [-.085, .33, -.232], [.085, .33, -.232], .052, .052], ['e', [0, .335, -.245], [.12, .056, .045]]], .018, .03), (x, Y) => karis(z.renk[1], '#8d4dff', (Y - .32) * 13 + x * 2.2 + .2), [0, 0, 0], [0, 0, 0], 1, 'parlak'], [kutu, '#fff4dc', [-.06, .347, -.292], [0, .1, -.5], [.012, .05, .006], 'parlak'],
    // yüz: iri gözler, kaşlar, çiller
    ...[-1, 1].flatMap((q) => [[kure, '#ffffff', [q * .07, .2, -.178], [0, -q * .3, 0], [.036, .042, .016]], [kure, k.goz || '#6b3d1f', [q * .066, .198, -.19], [0, -q * .25, 0], [.022, .028, .01]], [kure, '#17110f', [q * .066, .198, -.196], [0, 0, 0], [.012, .016, .007]], [kure, '#ffffff', [q * .066 - .007, .209, -.202], [0, 0, 0], .0055, 'parlak'], [kaps, '#2a1710', [q * .072, .238, -.186], [0, 0, PI / 2 + q * .14], [.006, .042, .008]],
      ...[[.085, .15], [.105, .163], [.07, .142]].map(([a, b]) => [kure, karis(ten, '#a5542f', .5).getStyle(), [q * a, b, -.168 + a * .06], [0, 0, 0], [.005, .005, .012]])]),
    ...(k.sakal ? [[org('sakal', [['e', [0, .06, -.115], [.135, .11, .085]], ['k', [-.06, .125, -.19], [.06, .125, -.19], .02, .02], ['k', [-.15, .17, -.09], [-.09, .05, -.12], .03, .05], ['k', [.15, .17, -.09], [.09, .05, -.12], .03, .05]], .02, .04), k.sac]] : [])]);
  bas.position.y = .62; govde.add(bas);
  // iki ağız: kayarken gülümser, yakalanınca bağırır
  const gulus = birlestir([[new T.TorusGeometry(.045, .0085, 6, 14, PI), '#a8413c', [0, .118, -.171], [.25, 0, PI], [1, .75, 1]], [kure, '#ffffff', [0, .104, -.172], [.25, 0, 0], [.034, .013, .008]]]), cigl = birlestir([[kure, '#5d1a1e', [0, .098, -.168], [.2, 0, 0], [.036, .042, .016]], [kutu, '#ffffff', [0, .125, -.181], [.2, 0, 0], [.044, .012, .012]], [kure, '#e2656a', [0, .076, -.176], [.2, 0, 0], [.022, .014, .012]]]); cigl.visible = false; bas.add(gulus, cigl);
  const korku = birlestir([-1, 1].map((q) => [kaps, k.sac, [q * .072, .262, -.186], [0, 0, PI / 2 + q * .45], [.008, .04, .008]])), kas = birlestir([-1, 1].map((q) => [kaps, k.sac, [q * .074, .258, -.186], [0, 0, PI / 2 - q * .16], [.008, .04, .008]])); korku.visible = false; bas.add(korku, kas);
  const sac = new T.Group(); if (k.uzun) sac.add(birlestir([-1, 1].flatMap((q) => [...[0, 1, 2, 3, 4].map((i) => [kure, i % 2 ? karis(k.sac, '#b87a48', .25).getStyle() : k.sac, [q * (.13 + i * .012), -.02 - i * .06, -.03 + (i % 2) * .012], [0, 0, q * (i % 2 ? .5 : -.5)], [.045 - i * .003, .042, .042 - i * .003]]), [sil, mercan, [q * .188, -.305, -.02], [0, 0, 0], [.02, .025, .02]], [koni, k.sac, [q * .19, -.355, -.02], [PI, 0, 0], [.034, .085, .034]]]))); sac.position.set(0, .12, .13); bas.add(sac);
  const kol = [-1, 1].map((x) => { const q = birlestir([[org('kol', [['k', [0, .0, 0], [0, -.23, 0], .092, .08], ['k', [0, -.23, 0], [0, -.43, -.12], .08, .066]], .02, .05), (a, Y) => Y > -.09 ? R0 : Y > -.115 ? cizgi : Y > -.23 ? R2 : Y > -.31 ? R0 : Y > -.37 ? mercan : R2],
      [org('eldiven', [['k', [0, -.44, -.128], [0, -.505, -.17], .062, .06], ['e', [0, -.53, -.2], [.058, .05, .062]], ['k', [0, -.49, -.2], [0, -.515, -.245], .026, .024]], .018, .03), (a, Y) => Y > -.455 ? mercan : koyu],
      [sil, '#2d3440', [x * .02, -.84, .14], [-.5, 0, 0], [.013, 1.0, .013]], [sil, mercan, [x * .02, -.53, -.03], [-.5, 0, 0], [.0165, .16, .0165]], [sil, '#38b5b0', [x * .02, -.7, .062], [-.5, 0, 0], [.0165, .14, .0165]], [sil, mercan, [x * .02, -.95, .2], [-.5, 0, 0], [.0165, .1, .0165]], [kaps, mercan, [x * .02, -.475, -.2], [-.5, 0, 0], [.024, .06, .024]], [sil, koyu, [x * .02, -1.24, .36], [-.5, 0, 0], [.06, .014, .06]]]); q.position.set(x * .235, .48, 0); govde.add(q); return q; });
  const kalca = new T.Group(); kalca.add(govde); B.add(kalca); kalca.add(birlestir([[kure2, R2, [0, -.03, 0], [0, 0, 0], [.215, .145, .185]], [halka, '#4a5563', [0, -.05, 0], [PI / 2, 0, 0], [.17, .145, .1]]]));
  // pantolon: lacivert üstüne mercan zikzak ve karlı dağlar
  const dag = (ust) => (x, Y, Z) => { const q = Y + zikzak(x, Z, 5) * .075, w = Y + zikzak(x, Z, 9) * .05; return q < ust && q > ust - .042 ? R1 : q <= ust - .042 && q > ust - .15 ? (w > ust - .11 ? '#f1f7fb' : '#9fc0da') : q <= ust - .15 && q > ust - .185 ? R1 : R2; };
  const bacak = [-1, 1].map((x) => { const u = new T.Group(); u.position.set(x * .115, 0, 0); u.add(birlestir([[org('ust', [['k', [0, 0, 0], [0, -L, 0], .122, .098]], .02, .03), dag(-.12)], [org('cep', [['b', [0, -.17, 0], [.03, .06, .06], .02]], .018, .02), karis(R2, '#ffffff', .13).getStyle(), [x * .11, 0, 0]]])); const a = new T.Group(); a.position.y = -L; a.add(birlestir([[org('alt', [['k', [0, 0, 0], [0, -L * .55, 0], .1, .108]], .02, .03), dag(-.0)], [org('diz', [['e', [0, -.005, -.055], [.075, .085, .06]]], .018, .02), karis(R2, '#000000', .25).getStyle()],
      [org('bot', [['k', [0, -L * .6, .012], [0, -L + .09, .01], .1, .088], ['k', [0, -L + .05, .05], [0, -L + .045, -.15], .072, .062]], .018, .05), (b, Y) => Y < -L + .012 ? mercan : Math.abs(Y + L * .6 - .045) < .014 ? mercan : koyu], ...[-.29, -.345].map((Y) => [kutu, '#8b95a3', [0, Y, -.088], [0, 0, 0], [.13, .018, .02]]), ...[-.29, -.345].map((Y) => [kutu, mercan, [x * .05, Y, -.1], [0, 0, 0], [.03, .026, .014]])])); u.add(a);
    const kr = y.renk, kay = birlestir([[kayakG, (a, b, c) => { const v = c + Math.abs(a) * 1.3; return v < -.72 ? kr[0] : ((v + 3) % .34) < .07 && Math.abs(v) < .62 ? kr[1] : ((v + 3) % .34) < .1 && Math.abs(v) < .62 ? '#f3f7fa' : v > .22 || (v < -.2 && v > -.52) ? kr[0] : kr[2]; }], [kutu, koyu, [0, .035, -.13], [0, 0, 0], [.11, .04, .1]], [kutu, mercan, [0, .035, .14], [0, 0, 0], [.1, .05, .09]]]); kay.position.y = -L - .035; a.add(kay); u.userData = { alt: a, kay }; kalca.add(u); return u; });
  B.scale.set(k.boy * k.en * 1.18, k.boy * 1.18, k.boy * 1.18);
  const yuzAyar = (kork) => { gulus.visible = kas.visible = !kork; cigl.visible = korku.visible = kork; };
  // c: çömelme açısı, e: gövde eğimi, y: yana yatma, t: zaman, h: havada mı
  B.userData.poz = (c, e, yat, t, h) => {
    if (cigl.visible) { yuzAyar(false); govde.rotation.set(0, 0, 0); bas.rotation.set(0, 0, 0); kalca.rotation.set(0, 0, 0); }
    kalca.position.y = .08 + 2 * L * Math.cos(c) + (h ? 0 : Math.abs(Math.sin(t * 9)) * .012); govde.rotation.x = -e; bas.rotation.x = e * .75; B.rotation.z = -yat * .32; B.rotation.y = -yat * .5;
    bacak.forEach((u, i) => { const f = (i ? 1 : -1), cc = c + (h ? 0 : f * Math.sin(t * 5) * .05); u.rotation.x = cc; u.rotation.y = 0; u.rotation.z = f * (.06 + (h ? .1 : 0)); u.userData.alt.rotation.x = -2 * cc; u.userData.kay.rotation.x = cc + (h ? .22 : 0); u.userData.kay.rotation.z = -u.rotation.z - yat * .3; });
    kol.forEach((q, i) => { const f = i ? 1 : -1; q.rotation.z = f * (.38 + (h ? .55 : 0) + Math.abs(yat) * .2); q.rotation.x = e * .6 + .15 + Math.sin(t * 5 + i * 3) * .1; });
    sac.rotation.x = -.35 - Math.sin(t * 11) * .16 - (h ? .4 : 0); sac.rotation.z = yat * .5 + Math.sin(t * 7) * .12;
  };
  // yakalanma: arkaya düşer, kayakları havaya kalkar. p: 0..1 düşüş
  B.userData.dus = (p, t) => {
    yuzAyar(true); const q = p * p * (3 - 2 * p), tit = Math.sin(t * 16) * .05 * q; B.rotation.x = B.rotation.z = 0; kalca.position.y = .92 - q * .6 + Math.sin(p * PI) * .35; kalca.rotation.set(0, 0, q * -.12); govde.rotation.set(q * .55, 0, -.1 * q); bas.rotation.set(-q * .45, -q * .45 + tit, q * .12);
    bacak.forEach((u, i) => { const f = i ? 1 : -1; u.rotation.set(.4 + q * (i ? 1.02 : .82) + tit, 0, f * (.08 + q * .34)); u.userData.alt.rotation.x = -.8 + q * (i ? .1 : .3); u.userData.kay.rotation.x = .4 - q * (i ? .5 : .15); u.userData.kay.rotation.z = f * q * .25; });
    kol.forEach((a, i) => { const f = i ? 1 : -1; a.rotation.set(.3 + q * (i ? -.3 : .7) + tit * 2, 0, f * (.4 + q * (i ? .75 : .55))); }); sac.rotation.set(-.35 - q * .5, 0, q * .5 + tit * 2);
  };
  B.userData.poz(.4, .35, 0, 0, false); return B;
}
export function gorunusBirak(g) { g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }

/* ---------- Tuzlu, tuz madeninin bekçisi: atkılı, fenerli kutup ayısı (yüzü -z yönünde) ---------- */
export function ayi() {
  const A = new T.Group(), F = '#f8f1e2', G = '#cdbb9d', PE = '#2b2624', S = '#b52a30', DERI = '#7a4a2a', DERI2 = '#4e2d19';
  const kurk = (x, y, z) => Math.sin(x * 21 + Math.sin(y * 9) * 2) * Math.sin(y * 13 + z * 5) * Math.sin(z * 19 + Math.sin(x * 11) * 2), tuy = (g) => (x, y, z, d) => d - kurk(x, y, z) * g, krem = (y0) => (x, y, z) => karis(F, G, .16 - kurk(x, y, z) * .5 + Math.max(0, y0 - y) * .5);
  const ekose = (x, y) => { const a = Math.atan2(y, x) * 180 / PI + 360; return a % 30 < 5 ? '#f0cfc6' : a % 30 < 9 ? '#8c1c24' : a % 30 < 11 ? '#f0cfc6' : S; };
  const govde = birlestir([
    [org('ayiG', [['e', [0, 1.32, .8], [.8, .8, .78]], ['e', [0, 1.24, .1], [.84, .78, .95]], ['e', [0, 1.48, -.55], [.8, .84, .74]], ['k', [0, 1.62, -.75], [0, 1.88, -1.2], .6, .47], ['e', [0, 1.55, 1.58], [.17, .16, .16]]], .075, .35, tuy(.045)), krem(1.05)],
    // atkı: iki dolam ve önde sarkan uç
    [halka, ekose, [0, 1.83, -1.0], [.5, 0, 0], [.6, .57, .75]], [halka, ekose, [.02, 1.7, -.86], [.62, .1, .5], [.66, .62, .7]], [kutu, S, [.3, 1.26, -1.5], [-.12, 0, .1], [.32, .66, .08]], ...[1.36, 1.14].map((y) => [kutu, '#f0cfc6', [.3 + (1.28 - y) * .1, y, -1.505], [-.12, 0, .1], [.305, .05, .08]]), ...[-2, -1, 0, 1, 2].map((i) => [kutu, S, [.335 + i * .06, .9, -1.45], [-.12, 0, .1], [.035, .14, .04]]),
    // çapraz deri kemer ve toka
    [new T.TorusGeometry(1, .07, 6, 40), DERI, [0, 1.35, -.1], [0, .42, 0], [.88, .87, 1.15]], [kutu, '#b9a98c', [.42, 2.1, -.29], [0, .42, -.45], [.2, .17, .06]], [kutu, DERI2, [.42, 2.12, -.29], [0, .42, -.45], [.12, .09, .09]],
    [okta, '#cdeeff', [0, 1.02, -1.36], [0, .4, 0], [.09, .19, .09], 'kristal']]);
  // sol yanda sallanan fener
  const fen = birlestir([[sil, '#5b4430', [0, -.18, 0], [0, 0, 0], [.13, .05, .13]], [sil, '#ffd27a', [0, -.36, 0], [0, 0, 0], [.1, .3, .1], 'parlak'], [kure, '#fff6cf', [0, -.37, 0], [0, 0, 0], [.105, .1, .105], 'parlak'], [sil, '#5b4430', [0, -.54, 0], [0, 0, 0], [.15, .07, .15]], ...[0, 1, 2, 3].map((i) => [kutu, '#5b4430', [Math.cos(i * PI / 2) * .12, -.36, Math.sin(i * PI / 2) * .12], [0, 0, 0], [.02, .34, .02]]), [koni, '#5b4430', [0, -.1, 0], [0, 0, 0], [.12, .12, .12]], [new T.TorusGeometry(.09, .014, 5, 14), '#4a3726', [0, .0, 0]]]); fen.position.set(-.93, 1.42, -.3); govde.add(fen);
  // atkının arkada uçuşan ucu
  const uc = []; let ub = govde; for (let i = 0; i < 4; i++) { const u = birlestir([[kutu, S, [0, 0, .19], [0, 0, 0], [.34, .06, .4]], [kutu, i % 2 ? '#8c1c24' : '#f0cfc6', [0, 0, .2], [0, 0, 0], [.345, .066, .07]], [kutu, '#f0cfc6', [0, 0, .1], [0, 0, 0], [.345, .066, .03]], ...(i === 3 ? [-2, -1, 0, 1, 2].map((q) => [kutu, S, [q * .07, 0, .46], [0, 0, 0], [.035, .04, .18]]) : [])]); u.position.set(i ? 0 : .3, i ? 0 : 2.15, i ? .37 : -.72); if (!i) u.rotation.y = .35; ub.add(u); uc.push(u); ub = u; }
  const bas = birlestir([
    [org('ayiB', [['e', [0, .06, .02], [.52, .47, .5]], ['e', [-.24, -.1, -.14], [.3, .29, .3]], ['e', [.24, -.1, -.14], [.3, .29, .3]], ['k', [0, .0, -.38], [0, -.03, -.7], .25, .185], ['k', [-.2, .24, -.36], [.2, .24, -.36], .1, .1]], .05, .14, tuy(.022)), krem(-.05)],
    ...[-1, 1].flatMap((x) => [[org('kulak', [['e', [0, 0, 0], [.18, .18, .1]]], .04, .05, tuy(.015)), F, [x * .42, .42, .1], [0, -x * .25, 0]], [kure, '#bb9c8c', [x * .42, .42, .02], [0, -x * .25, 0], [.105, .11, .05]],
      [kure, '#1b1512', [x * .185, .17, -.475], [0, 0, 0], [.058, .062, .04]], [kure, '#7b4a22', [x * .185, .172, -.497], [0, 0, 0], [.036, .04, .03]], [kure, '#120d0b', [x * .185, .172, -.517], [0, 0, 0], .02], [kure, '#ffffff', [x * .185 + .015, .195, -.522], [0, 0, 0], .013, 'parlak'], [kaps, G, [x * .2, .262, -.425], [0, x * -.25, PI / 2 + x * .4], [.034, .1, .05]],
      [koni, '#fffaf0', [x * .13, -.23, -.72], [PI, 0, 0], [.036, .15, .036]], [koni, '#fffaf0', [x * .055, -.21, -.79], [PI, 0, 0], [.02, .06, .02]]]),
    [kure, PE, [0, .06, -.87], [0, 0, 0], [.135, .1, .085]], [kure, '#6b625e', [-.03, .105, -.925], [0, 0, 0], [.045, .022, .02]], [kutu, PE, [0, -.09, -.87], [.1, 0, 0], [.018, .14, .02]], [kure, '#6d1a22', [0, -.17, -.5], [0, 0, 0], [.19, .07, .3]]]);
  bas.position.set(0, 2.02, -1.38);
  const cene = birlestir([[org('cene', [['k', [0, -.05, -.05], [0, -.07, -.4], .17, .13]], .04, .05, (x, y, z, d) => Math.max(d, y + .01)), F], [kure, '#6d1a22', [0, -.015, -.24], [0, 0, 0], [.14, .03, .25]], [kure, '#dd6f78', [0, .012, -.26], [0, 0, 0], [.085, .03, .2]], ...[-.1, .1].map((x) => [koni, '#fffaf0', [x, .05, -.43], [0, 0, 0], [.03, .13, .03]]), ...[-.04, .04].map((x) => [koni, '#fffaf0', [x, .025, -.47], [0, 0, 0], [.02, .06, .02]])]); cene.position.set(0, -.19, -.3); bas.add(cene); govde.add(bas); A.add(govde);
  const bacak = [[-.5, -.7], [.5, -.7], [-.52, .85], [.52, .85]].map(([x, z], i) => { const on = i < 2, b = birlestir([[org(on ? 'onB' : 'arB', on ? [['k', [0, .08, 0], [0, -.5, 0], .38, .28], ['k', [0, -.5, 0], [0, -.95, -.04], .28, .25], ['e', [0, -1.0, -.15], [.3, .16, .38]]] : [['e', [0, -.05, 0], [.42, .5, .5]], ['k', [0, -.4, .02], [0, -.95, 0], .3, .25], ['e', [0, -1.0, -.12], [.31, .16, .38]]], .06, .16, tuy(.03)), krem(-.45)], ...[-.2, -.1, 0, .1, .2].map((q) => [koni, PE, [q, -1.05, -.52 + Math.abs(q) * .3], [-PI / 2 - .3, 0, 0], [.036, .19, .036]])]); b.position.set(x, 1.15, z); A.add(b); return b; });
  const ucus = (t, g) => uc.forEach((u, i) => { u.rotation.x = -.08 + Math.sin(t * 1.3 - i * .9) * .28 * g; }), Y0 = 1.15;
  A.userData.poz = (t, agiz) => { const s = Math.sin(t); govde.position.y = Math.abs(Math.cos(t)) * .22; govde.rotation.set(s * .11, 0, 0); bas.rotation.set(-s * .12 + agiz * .2, 0, 0); cene.rotation.x = -.12 - agiz * .55; fen.rotation.set(s * .5, 0, -.12); ucus(t, 1); bacak[0].rotation.x = s * .9; bacak[1].rotation.x = Math.sin(t + .5) * .9; bacak[2].rotation.x = -s * .85; bacak[3].rotation.x = -Math.sin(t + .5) * .85; bacak.forEach((b, i) => { b.rotation.z = 0; b.position.set([-.5, .5, -.52, .52][i], Y0 + Math.max(0, Math.sin(t + (i < 2 ? 1.2 : 4.2))) * .22, i < 2 ? -.7 : .85); }); };
  // yakalama: ön ayakları kaldırıp kayakçıya sarılır. p: 0..1
  A.userData.yakala = (p, t) => { const q = p * p * (3 - 2 * p), n = Math.sin(t * 9) * .03 * q; govde.position.y = q * .12; govde.rotation.set(q * .2 + n, 0, 0); bas.rotation.set(-q * .22 + n, -q * .12, Math.sin(t * 5) * .06 * q); cene.rotation.x = -.3 - q * .4 + n * 2; fen.rotation.set(Math.sin(t * 4) * .3, 0, -.12); ucus(t * 4, .7);
    [[1.0, .1], [1.25, -.12]].forEach(([x, z], i) => { bacak[i].rotation.x = q * x + n * 3; bacak[i].rotation.z = z * q; bacak[i].position.set(i ? .5 : -.5, Y0 + q * .25, -.7 - q * .12); }); bacak[2].rotation.x = -.15 * q; bacak[3].rotation.x = .2 * q; bacak[2].position.y = bacak[3].position.y = Y0; };
  A.userData.poz(0, 0); return A;
}
