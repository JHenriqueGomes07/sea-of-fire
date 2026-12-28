// Moedas perdidas: um punhado no canto do beco, uma bolsa caída atrás dos barris, ouro que a maré trouxe. É só passar por cima para catar.
// Cada mundo tem as suas. Só uma parte dos cantos tem moeda de cada vez: quando alguém cata, outras aparecem mais tarde, em outro lugar.
// Os cantos da ilha principal foram medidos dentro do jogo (ferramentas/moedas.py -> modelos/moedas.json); os das outras ilhas são sorteados por poeMoedas, em povoa.js.
import { THREE, U, Q, V3, GLSL, cena, cenaTransp, camera, dados, sombreia } from './nucleo.js';
import { LUGAR, sorteio, chao, inclinacao } from './mundo.js';
import { OBJ, MOB } from './objetos.js';
import { JOG, CAM } from './jogador.js';
import { solta, FAISCA } from './particulas.js';
import { pirata, feito, ganha, salvaPerfil } from './perfil.js';
import { mundo, guardaDoMundo } from './mundos.js';
import { aviso } from './acoes.js';
import { toca } from './som.js';
const { sin, cos, min, max, abs, hypot, floor, round, random, PI } = Math, LEVE = Q.nome === 'leve', sorte = (a, b) => a + random() * (b - a), agora = () => floor(Date.now() / 60000);

// ---------------------------------------------------------------- os moldes: moeda, bolsa de couro e os quatro montinhos
let CAPA = [17, .42, .95]; // camada da textura, metal, aspereza. Metal inteiro refletiria só o céu azul, e o ouro ficaria verde
class Molde {
  constructor() { this.p = []; this.u = []; this.c = []; this.k = []; this.i = []; }
  /** grade de pontos [linhas][colunas] -> superfície; cor(l, c) em luz linear; M: onde vai */
  grade(G, cor, met, rug, M, vira = false, camada = CAPA[0]) { const o = this.p.length / 3, w = G[0].length, v = V3(); G.forEach((L, l) => L.forEach((q, c) => { v.set(q[0], q[1], q[2]); if (M) v.applyMatrix4(M); this.p.push(v.x, v.y, v.z); this.u.push(q[0] * 3 + q[1], q[2] * 3); const t = cor(l, c); this.c.push(min(255, t[0] * 255) | 0, min(255, t[1] * 255) | 0, min(255, t[2] * 255) | 0, 255); this.k.push(camada, met, rug); })); for (let l = 0; l < G.length - 1; l++) for (let c = 0; c < w - 1; c++) { const a = o + l * w + c; if (vira) this.i.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); else this.i.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } return this; }
  fecha(costura) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(this.i), 1)); g.computeVertexNormals(); const n = g.attributes.normal, x = V3(); for (const [a, b] of costura || []) { x.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, x.x, x.y, x.z); n.setXYZ(b, x.x, x.y, x.z); }
    g.setAttribute('uvo', new THREE.BufferAttribute(new Float32Array(this.u), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('cam', new THREE.BufferAttribute(new Float32Array(this.k), 3)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}
const R = .0215, H = .0042, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = V3(1, 1, 1), _v = V3(), _n = V3(), UP = V3(0, 1, 0), em = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), _s);
/** moeda batida a martelo: nunca é redonda de todo, tem borda alta e um meio gasto */
function moeda(B, r, M) {
  const n = LEVE ? 10 : 14, t = .84 + r() * .2, f = r() * 6.28, f2 = r() * 6.28, tor = (a) => 1 + .035 * sin(a * 2 + f) + .022 * sin(a * 3 + f2), P = [[.0005, H * .86], [.42, H * .94], [.78, H * .80], [.86, H], [.965, H], [1, H * .72], [1, H * .28], [.95, 0], [.0005, 0]], C = [1.02, .96, .60, .92, 1.10, 1.0, .78, .50, .42], ini = B.p.length / 3;
  B.grade(P.map(([q, y]) => [...Array(n + 1)].map((_, k) => { const a = k / n * 2 * PI, w = q * R * tor(a); return [sin(a) * w, y, cos(a) * w]; })), (l, k) => { const g = C[l] * t * (l === 1 ? 1 - .20 * (k % 4 === 0 ? 1 : 0) : 1); return [g, g * .655, g * .185]; }, CAPA[1], CAPA[2], M); for (let l = 0; l < P.length; l++) B.cost.push([ini + l * (n + 1), ini + l * (n + 1) + n]); return B;
}
/** bolsinha de couro com a boca franzida por um cordão */
function bolsa(B, M, cheia = 1) {
  const N = LEVE ? 12 : 20, P = [[.004, 0], [.046, .001], [.064, .012], [.075, .034], [.076, .058], [.068, .082], [.050, .102], [.031, .116], [.0225, .125], [.029, .136], [.043, .150], [.050, .158], [.044, .157], [.026, .143], [.012, .131]], ini = B.p.length / 3, d = (l) => (l < 4 ? 0 : l < 8 ? (l - 3) / 5 : 1);
  B.grade(P.map(([q, y], l) => [...Array(N + 1)].map((_, k) => { const a = k / N * 2 * PI, g = 1 + .13 * d(l) * sin(a * 8 + .6) + .05 * sin(a * 3 + l * .5) + .035 * sin(a * 2 - l * .8), b = l < 7 ? cheia : 1; return [sin(a) * q * g * b, y * (l < 7 ? 1 : 1 + .05 * sin(a * 3 + 1)), cos(a) * q * g * (l < 7 ? .92 * cheia : 1)]; })), (l, k) => { const a = k / N * 2 * PI, g = (.80 + .20 * sin(a * 3 + l)) * (1 - .42 * d(l) * (.5 - .5 * sin(a * 8 + .6))) * (l > 11 ? .32 : l < 2 ? .55 : 1); return [.300 * g, .155 * g, .078 * g]; }, 0, 1.15, M, true); for (let l = 0; l < P.length; l++) B.cost.push([ini + l * (N + 1), ini + l * (N + 1) + N]);
  const tubo = (f, s, g, e, fecha) => { const i0 = B.p.length / 3; B.grade([...Array(s + 1)].map((_, i) => { const p = f(i / s), q = f((i + .02) / s), t = V3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), a = V3().crossVectors(t, abs(t.y) > .9 ? V3(1, 0, 0) : UP).normalize(), b = V3().crossVectors(a, t); return [...Array(g + 1)].map((_, k) => { const w = k / g * 2 * PI, x = cos(w) * e, y = sin(w) * e; return [p[0] + a.x * x + b.x * y, p[1] + a.y * x + b.y * y, p[2] + a.z * x + b.z * y]; }); }), () => [.52, .36, .15], 0, 1, M); for (let i = 0; i <= s; i++) B.cost.push([i0 + i * (g + 1), i0 + i * (g + 1) + g]); if (fecha) for (let k = 0; k <= g; k++) B.cost.push([i0 + k, i0 + s * (g + 1) + k]); };
  tubo((t) => { const a = t * 2 * PI; return [sin(a) * .0255, .125 + .002 * sin(a * 2), cos(a) * .0255]; }, LEVE ? 8 : 14, LEVE ? 4 : 5, .0036, true); for (const [s, w] of [[1, .4], [-1, .9]]) tubo((t) => [s * (.006 + t * .022 * w), .126 + .008 * sin(t * PI) - .062 * t * t * (.7 + .4 * w), .0255 + .0590 * sin(t * 1.5) ** .85], LEVE ? 5 : 8, 4, .0024); return B;
}
const BARRO = (g) => [.46 * g, .185 * g, .088 * g];
/** botija de barro com a boca quebrada: a parede de fora sobe até a beira lascada e desce por dentro */
function botija(B, r, M, R0, quebra = .5, areia = 0) {
  const N = LEVE ? 12 : 20, L = 6, f = r() * 6.28, f2 = r() * 6.28, ini = B.p.length / 3, raio = (t) => R0 * (t < .001 ? .002 : t < .06 ? .44 + t * 2.9 : .61 + .39 * sin((t - .06) / .94 * 2.55 + .22) ** .9), alto = (t) => R0 * 1.75 * t, fim = [...Array(N)].map((_, k) => { const a = k / N * 2 * PI; return min(1, .93 - quebra * (.5 + .5 * sin(a + f)) * .62 + .07 * sin(a * 3 + f2) + (r() - .5) * .10); }), C = [[0, 0], [.012, 0]], man = (a, u) => 1 - .42 * max(0, sin(a * 2 + f * 3 + u * 5) * sin(a * 3 - u * 7 + f2)) - .22 * max(0, sin(a * 7 + u * 21 + f)) ** 3;
  for (let l = 1; l <= L; l++) C.push([l / L, 0]); C.push([1, .5]); for (let l = L; l >= 1; l--) C.push([l / L, 1]); C.push([.012, 1], [0, 1]);
  B.grade(C.map(([t, d]) => [...Array(N + 1)].map((_, k) => { const a = k / N * 2 * PI, u = t * fim[k % N], q = max(.0005, raio(u) - d * R0 * .085); return [sin(a) * q, alto(u) + (d && u < .10 ? R0 * .07 : 0), cos(a) * q]; })), (l, k) => { const [t, d] = C[l], a = k / N * 2 * PI, g = (.86 + .16 * sin(a * 2 + l * .9) + .10 * sin(a * 5 + l * 2.1)) * (d === 1 ? .26 + .34 * t : d ? 1.22 : (t < .2 ? .55 : 1) * man(a, t)), fx = !d && t > .60 && t < .75 ? .80 : 1; return fx < 1 ? [.40 * g, .27 * g, .18 * g] : BARRO(g); }, 0, 1.1, M, true); if (areia) { const n = 4; B.grade([...Array(n + 1)].map((_, l) => [...Array(N + 1)].map((_, k) => { const a = k / N * 2 * PI, q = (l / n) * (raio(areia) * .93); return [sin(a) * q, alto(areia) + R0 * (.10 * (1 - (l / n) ** 2) + .05 * sin(a * 2 + f)), cos(a) * q]; })), (l, k) => { const g = .86 + .10 * sin(k * 2.3 + l * 1.7) - .22 * (l === n ? 1 : 0); return [.56 * g, .40 * g, .22 * g]; }, 0, 1.2, M); } for (let l = 0; l < C.length; l++) B.cost.push([ini + l * (N + 1), ini + l * (N + 1) + N]);
}
/** caco de barro: um pedaço curvo da parede, com as duas faces */
function caco(B, r, M, tam) { const n = 4, w = [...Array(n + 1)].map(() => [r(), r()]), P = (d) => [...Array(n + 1)].map((_, i) => [...Array(n + 1)].map((_, j) => { let u = i / n - .5, v = j / n - .5; const b = 1 - .22 * (abs(u) + abs(v)) - (i % n === 0 ? .30 * w[j][0] : 0) - (j % n === 0 ? .30 * w[i][1] : 0); u *= b; v *= b; return [u * tam, (.25 - u * u - v * v) * tam * .42 - d * .006, v * tam * .8]; })); B.grade(P(0), (i, j) => BARRO(.95 + .12 * sin(i * 2.1 + j)), 0, 1.1, M, true); B.grade(P(1), () => BARRO(.45), 0, 1.1, M); }
/** os montinhos. 0: três moedas; 1: meia dúzia; 2: bolsa caída com moedas em volta; 3: bolsa aberta, derramada; 4, 5 e 6: na areia e na terra, com botija de barro quebrada, daquelas que se enterrava com o dinheiro dentro */
function monte(k) {
  const r = sorteio(41 + k * 7), B = new Molde(); B.cost = []; const solta_ = (x, z, y = 0, rx = 0, rz = 0) => moeda(B, r, em(x, y, z, rx, r() * 6.28, rz));
  if (k === 0) { solta_(-.028, .012); solta_(.034, -.018); solta_(.010, .047, .0065, .30, .06); }
  if (k === 1) { solta_(-.036, .008); solta_(-.030, .010, H + .0006); solta_(.030, -.026); solta_(.008, .042); solta_(.052, .024, .008, .10, -.36); solta_(-.012, -.050); solta_(.080, -.040); }
  const E8 = new THREE.Matrix4().makeScale(.86, .86, .86); if (k === 2) { bolsa(B, em(0, .002, -.012, -.10, .4, .13).multiply(E8)); for (const [x, z, y, a, b] of [[.082, .040], [.060, .078], [.105, .072, .007, .28, .1], [.024, .088], [-.060, .070], [.112, .006], [-.092, .034]]) solta_(x, z, y, a, b); }
  if (k === 3) { bolsa(B, em(-.075, .050, -.012, 1.42, 1.15, 0).multiply(E8), .92); for (let i = 0; i < 15; i++) { const a = -.2 + r() * 1.25, d = .035 + .135 * Math.sqrt(r()), y = i > 9 ? H * (1 + (i % 3)) + .001 : 0, q = i > 9 ? .5 : 1; solta_(.050 + sin(a + .7) * d * q, .012 + cos(a + .7) * d * q - .02, y + (r() < .25 ? .006 : 0), r() < .25 ? .3 : 0, 0); } solta_(.150, .115); solta_(.185, .040); }
  if (k === 4) { solta_(-.030, .010, -.002, 1.02, .30); solta_(.036, -.016, -.003, .24, .10); solta_(.012, .050, .004, .62, -.44); caco(B, r, em(-.085, .002, -.045, .3, .7, .2), .085); caco(B, r, em(.088, -.004, .046, -.35, 2.3, .5), .062); }
  if (k === 5) { solta_(-.034, .010, .001, 1.10, -.2); solta_(.032, -.028, -.002, .20, .12); solta_(.006, .046, .003, .70, .5); solta_(.056, .026, -.001, .14, -.36); solta_(-.014, -.052, .002, .95, .7); solta_(.086, -.040, -.002, .30, 0); solta_(-.078, .044, -.003, .18, .22); botija(B, r, em(-.10, .020, -.085, .95, .75, .1), .080, .8); caco(B, r, em(.105, .001, .062, .25, 1.4, -.3), .080); caco(B, r, em(-.005, -.002, .112, -.2, .2, .35), .058); }
  if (k === 6) { botija(B, r, em(-.02, -.075, -.03, -.16, .3, .22), .145, .62, .36); for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = .075 * Math.sqrt(r()); solta_(-.03 + sin(a) * d, -.04 + cos(a) * d, .046 + (i % 3) * H * 1.3 + (r() < .3 ? .010 : 0), (r() - .5) * .7, (r() - .5) * .7); } for (const [x, z, y, a, b] of [[.165, .055, -.002, .22, .1], [.205, -.030, 0, .9, .3], [.140, .130, 0, .1, .3], [.235, .070, -.002, .3, -.1], [.060, .185, .001, .7, -.4], [-.150, .130, -.002, .2, .2]]) solta_(x, z, y, a, b); caco(B, r, em(.150, .002, -.105, .3, .4, .25), .110); caco(B, r, em(-.075, -.002, .175, -.25, 1.9, .3), .085); }
  return B.fecha(B.cost);
}
const QT = [3, 7, 7, 15]; /* moedas à mostra em cada montinho */ const ESC = 1.5, CABE = 12, VE = LEVE ? 19 : 30, BRILHA = 42;
let IM = null, VOA = null, EST = null;
function moldes() {
  if (OBJ.moedas) { const c = OBJ.moedas.geo[0].attributes.cam.array; CAPA[0] = c[0]; }
  IM = [0, 1, 2, 3, 4, 5, 6].map((k) => { const im = new THREE.InstancedMesh(monte(k), MOB.p, CABE); im.name = 'moedas' + k; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.visible = false; sombreia(im, k > 1 && k !== 4, false, false); cena.add(im); return im; });
  { const B = new Molde(); B.cost = []; moeda(B, sorteio(9), em(0, -H / 2, 0)); VOA = new THREE.InstancedMesh(B.fecha(B.cost), MOB.p, 24); VOA.name = 'moedas_voam'; VOA.instanceMatrix.setUsage(THREE.DynamicDrawUsage); VOA.frustumCulled = false; VOA.count = 0; VOA.visible = false; VOA.L = []; sombreia(VOA, false, false, false); cena.add(VOA); }
  // o brilho: uma estrelinha que pisca de vez em quando, para o canto do olho achar a moeda
  const n = 24, g = new THREE.BufferGeometry(), c = new THREE.BufferAttribute(new Float32Array(n * 16), 4), i = []; c.setUsage(THREE.DynamicDrawUsage); for (let k = 0; k < n; k++) i.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 2, k * 4 + 1, k * 4 + 3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...Array(n)].flatMap(() => [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0])), 3)); g.setAttribute('aC', c); g.setIndex(i);
  EST = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uT; attribute vec4 aC; varying vec3 vQ; void main(){ float q=fract(uT*.42+aC.w), k=smoothstep(0.,.06,q)*smoothstep(.30,.10,q); vec4 c=viewMatrix*vec4(aC.xyz,1.); float d=-c.z; vQ=vec3(position.xy,k*smoothstep(42.,28.,d)); c.xy+=position.xy*(.070+.0125*clamp(d,0.,30.))*(.55+.45*k); c.z+=.05; gl_Position=k<.004?vec4(2.,2.,2.,1.):projectionMatrix*c; }',
    fragmentShader: GLSL + 'varying vec3 vQ; void main(){ float r=length(vQ.xy); if(r>1.) discard; vec2 e=abs(vQ.xy); float raio=exp(-min(e.x,e.y)*34.)*pow(1.-r,2.2); vec2 f=abs(vec2(vQ.x+vQ.y,vQ.x-vQ.y))*.7071; raio+=.30*exp(-min(f.x,f.y)*46.)*pow(1.-r,4.5); float n=exp(-r*r*90.)*3.2+raio*1.9; vec3 l=uSolCor*max(uSolDir.y,.05)*.24+ceuEm(vec3(0.,1.,0.),5.)*.55+.03; gl_FragColor=vec4(l*vec3(1.18,.92,.55)*n*vQ.z,1.); }' })); EST.name = 'brilho_moedas'; EST.frustumCulled = false; EST.renderOrder = 5; EST.visible = false; g.setDrawRange(0, 0); cenaTransp.add(EST);
}

// ---------------------------------------------------------------- quais cantos têm moeda agora
/** as moedas que estão no chão do lugar atual */
export const MOEDAS = { L: [], /** a mais perto do ponto p, até d metros, ou null */ perto(p, d = 12, ok = null) { let m = null; for (const c of MOEDAS.L) { const e = hypot(c.p.x - p.x, c.p.z - p.z); if (e < d && abs(c.p.y - p.y) < 3 && (!ok || ok(c))) { d = e; m = c; } } return m; } };
let base = null, aqui = null, LUG = [], ZON = [], est = null, tN = 0, tV = 0, visto = false, combo = 0, tCombo = 0, solto = {};
const doMundo_ = () => { const m = mundo(); return (m ? m.moedas : solto) || {}; }, guarda = (i, v) => { const S = { ...doMundo_(), [i]: v }, K = Object.keys(S); if (K.length > 60) { K.sort((a, b) => S[a][0] - S[b][0]); for (const k of K.slice(0, K.length - 60)) delete S[k]; } if (mundo()) guardaDoMundo('moedas', S); else solto = S; };
const semente = () => { const m = mundo(); let h = 1716; for (const c of m ? m.id : 'x') h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; };
function poe(id) {
  const q = LUG[id]; if (!q || MOEDAS.L.some((c) => c.id === id)) return; const [x, z, y, ry, nv] = q, terra = (aqui.i || q.z > 1) && abs(chao(x, z) - y) < .11, c = { id, z: q.z, k: nv, m: terra ? [4, 5, 2, 6][nv] : nv, p: V3(x, y, z), f: (id * .6180339) % 1, M: new THREE.Matrix4(), dM: 1e9 }; _n.set(0, 1, 0); if (abs(chao(x, z) - y) < .11) { const [a, b] = inclinacao(x, z, .3); _n.set(-a, 1, -b).normalize(); }
  c.M.compose(_v.set(x, y + .002, z), _q.setFromUnitVectors(UP, _n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, ry)), V3(ESC, ESC, ESC)); MOEDAS.L.push(c);
}
/** sorteia n cantos vazios da zona z; longe: a que distância do pirata, para ninguém ver a moeda nascer */
function novas(z, n, r = random, longe = 0) { const T = new Set(MOEDAS.L.map((c) => c.id)), L = []; LUG.forEach((q, i) => { if (q.z === z && !T.has(i) && (!longe || hypot(q[0] - JOG.p.x, q[1] - JOG.p.z) > longe)) L.push(i); }); for (let k = 0; k < n && L.length; k++) poe(L.splice(floor(r() * L.length), 1)[0]); }
const salva = (t = est) => { est = t; guarda(aqui.i, [t, ...MOEDAS.L.map((c) => c.id)]); }, faltam = () => { const L = []; ZON.forEach((z, k) => { const n = z.n - MOEDAS.L.filter((c) => c.z === k).length; for (let i = 0; i < n; i++) L.push(k); }); return L; };
function chega(l) {
  MOEDAS.L.length = 0; tN = 60; tV = 0; aqui = null; const i = l.i || 0; aqui = l; LUG = []; ZON = [];
  const Z = i ? { ilha: l.moedas || { n: 0, L: [] } } : base.z; Object.values(Z).forEach((z, k) => { ZON.push(z); for (const q of z.L) { const c = [...q]; c.z = k; LUG.push(c); } }); const S = doMundo_()[i];
  if (Array.isArray(S)) { est = S[0]; for (const id of S.slice(1)) poe(id); const F = faltam(), n = min(F.length, floor((agora() - est) / 5)); if (n > 0) { for (let k = 0; k < n; k++) novas(F.splice(floor(random() * F.length), 1)[0], 1, random, 14); salva(agora()); } } else { est = null; const r = sorteio(semente() + i * 7919); ZON.forEach((z, k) => novas(k, z.n, r)); }
}
export const carregaMoedas = async () => { base = await dados('moedas'); };
/** prepara os montinhos e abre uma clareira no capim em volta de cada canto da ilha principal */
export function montaMoedas(l) { moldes(); const T = new Map(), k = (x, z) => floor(x) * 4096 + floor(z); for (const z in base.z) for (const [x, w] of base.z[z].L) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const h = k(x + i, w + j); T.has(h) ? T.get(h).push([x, w]) : T.set(h, [[x, w]]); } (l.limpos || (l.limpos = [])).push((x, z) => { const L = T.get(k(x, z)); if (L) for (const [a, b] of L) if ((x - a) * (x - a) + (z - b) * (z - b) < .16) return true; return false; }); }
/** para povoa.js: guarda os cantos sorteados de uma ilha. L: [[x, z, y, giro, nível]...]; n: quantos têm moeda de cada vez */
export function poeMoedas(l, L, n) { l.moedas = { n, L }; for (const q of L) (l.limpos || (l.limpos = [])).push([q[0], q[1], .42]); }
/** faz aparecer um montinho em qualquer ponto (o cachorro que cavou, uma bolsa que caiu de alguém) */
export function largaMoedas(p, k = 1, ry = random() * 6.28, m = k) { if (!aqui) return null; const c = { id: -1 - floor(random() * 1e6), z: -1, k, m, p: V3(p.x, p.y, p.z), f: random(), M: new THREE.Matrix4().compose(V3(p.x, p.y + .002, p.z), new THREE.Quaternion().setFromAxisAngle(UP, ry), V3(ESC, ESC, ESC)) }; MOEDAS.L.push(c); tV = 0; return c; }

// ---------------------------------------------------------------- catar
const FAIXA = [[2, 4], [4, 7], [9, 15], [18, 28]];
function cata(c) {
  const l = aqui, longe = l.i ? 1 + min(1, hypot(l.q.x || 0, l.q.z || 0) / 9000) : 1, [a, b] = FAIXA[c.k], v = round(sorte(a, b) * longe), p = pirata(); MOEDAS.L.splice(MOEDAS.L.indexOf(c), 1); tV = 0; if (c.id >= 0) salva(est ?? agora()); ganha(p, v); feito('catadas', v); salvaPerfil(); tCombo = 9; combo = min(combo + 1, 9);
  const t = 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][combo - 1] / 12) * .94; for (let i = 0, n = [1, 2, 3, 4][c.k]; i < n; i++) toca('menu', 'moeda', { p: JOG.p, ref: 9, v: .78 - i * .10, t: t * (1 + i * .06), atraso: .05 + i * .13, var: 0 }); if (c.k > 1) toca('passos', 'pano', { p: JOG.p, ref: 6, v: .5 });
  const n = min(QT[c.k], LEVE ? 6 : 11); for (let i = 0; i < n; i++) VOA.L.push({ a: V3(c.p.x + sorte(-.07, .07) * ESC, c.p.y + .01, c.p.z + sorte(-.07, .07) * ESC), t: -i * .032, d: sorte(.34, .46), g: random() * 6.28, e: sorte(-.14, .14) }); for (let i = 0; i < 5; i++) solta(FAISCA, c.p.x + sorte(-.08, .08), c.p.y + .04, c.p.z + sorte(-.08, .08), sorte(-.5, .5), sorte(.5, 1.3), sorte(-.5, .5), sorte(.25, .5), .010, { grav: 3.4, ar: .8 });
  if (c.k === 3) aviso(`Alguém escondeu isto aqui: +${v} moedas de ouro.`); else if (c.k === 2 && c.id < 0) aviso(`Uma bolsa perdida: +${v} moedas de ouro.`); return v;
}
/** a cada quadro. joga: o pirata está no controle */
export function atualizaMoedas(dt, joga) {
  const l = LUGAR.aqui; if (l && l.pronto && l !== aqui) chega(l); if (!aqui || !IM) return; const J = JOG, p = J.p, L = MOEDAS.L; if (tCombo > 0 && (tCombo -= dt) <= 0) combo = 0;
  if (joga) {
    if (!J.aBordo && (J.modo === 'chao' || J.modo === 'nado')) for (let i = L.length - 1; i >= 0; i--) { const c = L[i], x = c.p.x - p.x, z = c.p.z - p.z; if (x * x + z * z < .74 && abs(c.p.y - p.y) < 1.15) { cata(c); break; } if (!visto && x * x + z * z < 40 && abs(c.p.y - p.y) < 2 && x * sin(J.yaw) + z * cos(J.yaw) > 1) { visto = true; if (!(pirata().feitos.catadas > 0)) aviso('Moedas perdidas! Passe por cima para catar.'); } }
    if ((tN -= dt) <= 0) { tN = sorte(70, 110); const F = faltam(); if (F.length) { novas(F[floor(random() * F.length)], 1, random, 42); salva(agora()); tV = 0; } }
  }
  if ((tV -= dt) <= 0) { // quais aparecem: os montinhos de perto e o brilho dos que estão um pouco mais longe
    tV = .28; const cp = camera.position, N = [0, 0, 0, 0, 0, 0, 0], a = EST.geometry.attributes.aC; let e = 0; for (const c of L) { const d = c.p.distanceTo(cp); if (d < VE && N[c.m] < CABE) IM[c.m].setMatrixAt(N[c.m]++, c.M); if (d < BRILHA && e < 24) { for (let k = 0; k < 4; k++) a.setXYZW(e * 4 + k, c.p.x + .02, c.p.y + (c.k > 1 ? .14 : .05), c.p.z, c.f); e++; } }
    IM.forEach((im, k) => { im.count = N[k]; im.visible = N[k] > 0; im.instanceMatrix.needsUpdate = true; }); a.needsUpdate = true; EST.geometry.setDrawRange(0, e * 6); EST.visible = e > 0;
  }
  const W = VOA.L; if (W.length) { let n = 0; const um = CAM.vista === 1 && !CAM.alvo ? .34 : 0, y1 = p.y + 1.02 - um; for (let i = W.length - 1; i >= 0; i--) { const q = W[i]; q.t += dt; if (q.t < 0) { _v.copy(q.a); _s.setScalar(ESC); } else { const u = min(1, q.t / q.d), k = u * u * (3 - 2 * u); if (u >= 1) { W.splice(i, 1); continue; } _v.set(q.a.x + (p.x - q.a.x) * k + q.e * sin(u * PI), q.a.y + (y1 - q.a.y) * k + sin(u * PI) * .34, q.a.z + (p.z - q.a.z) * k + q.e * cos(q.g) * sin(u * PI)); _s.setScalar(ESC * (1 - .55 * k * k)); } if (n < 24) VOA.setMatrixAt(n++, _m.compose(_v, _q.setFromEuler(_e.set(q.t * 13 + q.g, q.g, q.t * 9)), _s)); } VOA.count = n; VOA.visible = n > 0; VOA.instanceMatrix.needsUpdate = true; _s.set(1, 1, 1); } else if (VOA.visible) { VOA.visible = false; VOA.count = 0; }
}

