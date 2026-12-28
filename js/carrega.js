// O pirata leva um volume nos braços: caixote, saco ou barrilete. Com as duas mãos ocupadas ele anda devagar, não luta e não corre; para brigar, larga tudo.
import { THREE, V3, sombreia } from './nucleo.js';
import { MeshBVH } from 'extras';
import { poeMovel, tiraMovel, carona } from './fisica.js';
import { PIR, P, osso, braco, gira, punho } from './pirata.js';
import { OBJ, MOB, prepara } from './objetos.js';
import { JOG, CAM, age } from './jogador.js';
import { CARREGA, LUZ, lampiao, guarda } from './acoes.js';
import { ss } from './andar.js';
import { Pavio } from './explode.js';
const { sin, cos, abs, min, PI, exp, sign } = Math, J = JOG;

// ---------------------------------------------------------------- os volumes
/** saco de pano grosso, deitado, com a boca amarrada; o meio fica na origem e a boca aponta para x */
function saco() {
  const N = 36, K = [0, .012, .035, .07, .11, .16, .22, .29, .36, .43, .50, .56, .61, .655, .695, .73, .76, .785, .805, .825, .85, .885, .93, .97, 1], T = K.length - 1, A = [], U_ = [], C = [], I = [];
  /* o fundo é uma costura reta, com as duas pontas para fora, como em travesseiro; a boca é franzida e amarrada */
  const alt = (t) => (t < .17 ? .07 + .93 * Math.sqrt(1 - ((.17 - t) / .17) ** 2) : t < .64 ? 1 : t < .80 ? 1 - .80 * ss(.64, .80, t) : .20 + .24 * ss(.80, .97, t)), larg = (t) => (t < .17 ? .90 + .10 * ss(0, .17, t) : alt(t));
  for (let i = 0; i <= T; i++) { const t = K[i], ky = alt(t), kz = larg(t), dobra = ss(.50, .78, t) * (1 - .55 * ss(.84, 1, t)), fundo = 1 - ss(.02, .34, t), pe = 1 - ss(0, .12, t); for (let j = 0; j <= N; j++) {
    const a = j / N * 2 * PI, c = cos(a), s = sin(a), e = .82, gomo = 1 + .13 * dobra * sin(a * 9 + 1) + .035 * sin(a * 3 + t * 7) + .022 * sin(a * 5 - t * 11) + .055 * fundo * (1 - pe) * sin(a * 6 + 1.2) * abs(s), y = sign(s) * abs(s) ** e * ky * gomo * (s < 0 ? .118 : .142), z = sign(c) * abs(c) ** e * kz * gomo * .178;
    A.push(-.30 + .66 * t + .012 * sin(a * 2 + 1) * ky - pe * (.030 * abs(c) ** 4 - .008), y, z); U_.push(.03 + t * .44, abs(j / N * 2 - 1) * .42); const b = (.80 + .16 * s) * (1 - .36 * dobra * (.5 - .5 * sin(a * 9 + 1))) * (1 - .22 * fundo * (.5 - .5 * sin(a * 6 + 1.2)) * abs(s)) * (i === 1 ? .55 : t > .79 && t < .84 ? .5 : 1); C.push(b * .565, b * .445, b * .300); } }
  const w = N + 1; for (let i = 0; i < T; i++) for (let j = 0; j < N; j++) { const a = i * w + j; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  for (const [i, x] of [[0, -.294], [T, .285]]) { const o = A.length / 3; A.push(x, 0, 0); U_.push(i ? .4 : .05, .21); C.push(.10, .07, .04); for (let j = 0; j < N; j++) { const a = i * w + j; i ? I.push(a, o, a + 1) : I.push(a, a + 1, o); } }
  { /* a corda que fecha a boca: duas voltas e uma ponta caída */ const tubo = (P, r) => { const q = A.length / 3, n = 5; P.forEach((p, i) => { const d = V3().subVectors(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(), u = V3(1, .01, 0).addScaledVector(d, -d.x).normalize(), v = V3().crossVectors(d, u); for (let k = 0; k <= n; k++) { const a = k / n * 2 * PI + i * .7, c = cos(a) * r, s = sin(a) * r, b = k % 2 ? .62 : .95; A.push(p.x + u.x * c + v.x * s, p.y + u.y * c + v.y * s, p.z + u.z * c + v.z * s); U_.push(i * .2, k * .1); C.push(.40 * b, .31 * b, .19 * b); } if (i) for (let k = 0; k < n; k++) { const e = q + (i - 1) * (n + 1) + k, f = e + n + 1; I.push(e, e + 1, f, e + 1, f + 1, f); } }); };
    const volta = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * 4 * PI; volta.push(V3(.226 + i / 28 * .022, sin(a) * .035, cos(a) * .042)); } tubo(volta, .008); tubo([V3(.240, .030, .030), V3(.262, .040, .058), V3(.275, .010, .080), V3(.280, -.035, .088), V3(.296, -.075, .092)], .006); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U_, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); { const n = g.attributes.normal; for (let i = 0; i <= T; i++) { const a = i * w, b = a + N, q = V3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, q.x, q.y, q.z); n.setXYZ(b, q.x, q.y, q.z); } }
  return prepara({ geometry: g, matrixWorld: new THREE.Matrix4() }, 6);
}
const MOLDE = {}, TAM = { caixote: ['caixote1', .64, .80, .82], barrilete: ['barrilb', .50, .53, .50] };
/** a altura de cada volume no chão (metros) */
export const ALTURA = { caixote: .28, saco: .25, barrilete: .46 };
function molde(c) {
  if (MOLDE[c]) return MOLDE[c]; if (c === 'saco') return MOLDE.saco = { g: saco(), m: MOB.g, A: new THREE.Matrix4() }; const [n, x, y, z] = TAM[c] || TAM.caixote, O = OBJ[n], g = O.geo[0]; if (!g.boundingBox) g.computeBoundingBox(); const q = g.boundingBox.getCenter(V3());
  return MOLDE[c] = { g, m: O.mat, A: new THREE.Matrix4().makeScale(x, y, z).multiply(new THREE.Matrix4().makeTranslation(-q.x, -q.y, -q.z)) };
}
/** uma malha nova do volume c; põe com poeVolume(o, M), em que M diz onde fica o meio dele */
export function volume(c) { const q = molde(c), o = new THREE.Mesh(q.g, q.m); o.name = 'volume'; o.userData.emprestada = true; o.userData.A = q.A; o.matrixAutoUpdate = false; sombreia(o, true, false, false); return o; }
export const poeVolume = (o, M) => { o.matrix.multiplyMatrices(M, o.userData.A); o.matrixWorldNeedsUpdate = true; };

// ---------------------------------------------------------------- nos braços
const E = { c: '', o: null, w: 0, alvo: 0, fim: null }, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _u = V3(1, 1, 1), _p = V3(), _a = V3(), _b = V3(), _c = V3();
/** onde cada mão segura, a partir do meio do volume: [x, y, z, dedos, palma] para a mão esquerda (a direita é o espelho) */
const PEGA = { caixote: [.262, .02, .02, [-.12, -.25, 1], [-1, .12, 0]], barrilete: [.200, -.05, .05, [-.55, -.10, 1], [-1, .05, -.45]], saco: [.235, -.045, .04, [-.25, .02, 1], [-.72, .70, 0]] }, GIRO = {};
/** giro da mão l com a palma para n e os dedos para d (espaço do pirata), em relação à pose de descanso */
function giroMao(l, d, n) { const x = _a.set(...n).normalize().multiplyScalar(l === 'r' ? 1 : -1), z = _b.set(...d); z.addScaledVector(x, -z.dot(x)).normalize(); const y = _c.crossVectors(z, x); return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(x, y, z)).multiply(_q.setFromRotationMatrix(punho(l)).invert()); }
const mao = (c, l) => { const k = c + l; if (GIRO[k]) return GIRO[k]; const s = l === 'l' ? 1 : -1, [x, y, z, d, n] = PEGA[c], dd = V3(d[0] * s, d[1], d[2]).normalize(), nn = V3(n[0] * s, n[1], n[2]).normalize(); return GIRO[k] = { p: V3(x * s, y, z).addScaledVector(dd, -.075).addScaledVector(nn, -.018), q: giroMao(l, [d[0] * s, d[1], d[2]], [n[0] * s, n[1], n[2]]) }; };
const baseAntes = J.poseBase, maosAntes = J.maos;
J.poseBase = (dt) => { if (baseAntes) baseAntes(dt); E.w += (E.alvo - E.w) * (1 - exp(-dt * (E.alvo ? 13 : 16))); if (E.w < .004 && !E.alvo) E.w = 0; const w = E.w; if (w > .01) { gira(osso('spine_01'), 1, 0, 0, -.07 * w); gira(osso('spine_02'), 1, 0, 0, -.05 * w); gira(osso('neck_01'), 1, 0, 0, .07 * w); } };
J.maos = (dt) => {
  if (maosAntes) maosAntes(dt); const w = E.w, o = E.o; if (!o && w <= 0) return; const s = osso('spine_02') * 3, h = osso('head') * 3, um = CAM.vista === 1 && !CAM.alvo ? 1 : 0, an = min(1, J.velo / 2.2), t = J.parado ? 0 : performance.now() * .001; E.um = (E.um || 0) + (um - (E.um || 0)) * (1 - exp(-dt * 8));
  _p.set(P[s] * (1 - E.um), P[s + 1] - .17 + .010 * an * sin(t * 11), P[s + 2] + .345); if (E.um > .01) { _a.set(0, P[h + 1] - .315 + .008 * an * sin(t * 11), P[h + 2] + .44); _p.lerp(_a, E.um); }
  if (o) { o.visible = E.alvo > 0; _q.setFromEuler(_e.set(-.06, E.c === 'barrilete' ? .6 : 0, E.c === 'saco' ? .04 : 0)); poeVolume(o, _m.compose(_p, _q, _u)); o.updateMatrixWorld(true); }
  const c = E.c || 'caixote'; for (const l of 'lr') { const m = mao(c, l), x = l === 'l' ? 1 : -1; braco(l, _p.x + m.p.x, _p.y + m.p.y, _p.z + m.p.z, x, -.75, -.45, [m.q.x, m.q.y, m.q.z, m.q.w], w); }
};
/** abaixa e pega um volume; pronto() é chamado quando ele já está nos braços */
export function pegaVolume(c, pronto) {
  if (CARREGA.on || J.modo !== 'chao' || !J.noChao) return false; guarda(true); if (LUZ.on) lampiao(false); J.v.set(0, 0, 0); E.c = c; CARREGA.on = true; J.fardo = 1; let f = 0; const tem = () => { if (f++) return; if (E.o) E.o.removeFromParent(); E.o = volume(c); PIR.g.add(E.o); E.alvo = 1; J.som('carga', J.p, c); if (pronto) pronto(); };
  age('pega', { trava: true, de: .35, ate: 1.75, ritmo: 1.2, sai: .45, quadro: (t) => { if (t > .98) tem(); }, fim: tem }); return true;
}
/** some com o volume dos braços na hora, sem movimento */
export function soltaVolume() { if (E.o) { E.o.removeFromParent(); E.o = null; } E.alvo = 0; CARREGA.on = false; J.fardo = 0; }
/** abaixa e põe o volume no chão; pronto() é chamado quando a mão solta */
export function baixaVolume(pronto) { if (!CARREGA.on) return false; J.v.set(0, 0, 0); let f = 0; const solta = () => { if (f++) return; const c = E.c; soltaVolume(); J.som('carga', J.p, c); if (pronto) pronto(); }; age('pega', { trava: true, de: .30, ate: 1.75, ritmo: 1.25, entra: .3, quadro: (t) => { if (t > .98) solta(); }, fim: solta }); return true; }
export const nosBracos = () => (CARREGA.on ? E.c : '');

/** uma caixa sólida em cima de um navio: o pirata não passa por dentro. [x, y, z, giro] é o meio do chão dela */
function solida(base, rumo, [x, y, z, ry = 0], w, h, d) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); g.rotateY(ry); g.translate(x, y, z); for (const k of ['normal', 'uv']) g.deleteAttribute(k); g.setIndex(new THREE.BufferAttribute(new Uint32Array(g.index.array), 1)); const c = carona(poeMovel({ nome: 'presa', geo: g, bvh: new MeshBVH(g), obj: base, raio: 22 }), rumo); c.guarda(); return c; }
const larga = (c) => { if (!c) return; if (J.corpo === c) J.corpo = null; tiraMovel(c); };

// ---------------------------------------------------------------- a pólvora
/** dois barriletes de pólvora num canto do convés e o cordão no chão, que sobe até a boca do maior. m: [x, y, z, giro, lado do barrilete deitado]; o cordão sai para +z */
export class Polvora {
  constructor(pai, m, { base = pai, rumo = null, dura = 26 } = {}) {
    this.pai = pai; const [x, y, z, ry = 0, la = 1] = m, M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), poe = (e, px, py, pz, rx, r) => { const o = volume('barrilete'); poeVolume(o, new THREE.Matrix4().multiplyMatrices(M, new THREE.Matrix4().compose(V3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, r, 0, 'YXZ')), V3(e, e, e)))); pai.add(o); return o; };
    this.L = [poe(1.25, 0, .29, 0, 0, .4), poe(.92, .44 * la, .20, .06, PI / 2, .5 * la)];
    this.pavio = new Pavio([[.16, .02, .98], [-.16, .02, .88], [-.23, .02, .72], [.05, .02, .63], [.22, .02, .51], [.10, .02, .37], [0, .05, .29], [0, .30, .262], [0, .56, .235], [0, .635, .12], [0, .585, 0]].map(([a, b, c]) => V3(a, b, c).applyMatrix4(M)), dura, pai, true); this.p = V3(0, 0, .55).applyMatrix4(M); this.boca = V3(0, .5, 0).applyMatrix4(M);
    this.corpo = rumo ? solida(base, rumo, [x, y, z, ry], .46, .56, .46) : null;
  }
  tira() { for (const o of this.L) o.removeFromParent(); this.L = []; this.pavio.tira(); larga(this.corpo); this.corpo = null; }
}

// ---------------------------------------------------------------- pilhas de carga
/** pilha de volumes em cima de um navio ou cais. pai: onde ela fica; m: [x, y, z, giro, colunas, fileiras]: o meio do chão da pilha */
export class Pilha {
  constructor(pai, m, { cabem = 20, rumo = null, base = pai } = {}) { this.pai = pai; this.base = base; this.m = m; this.cabem = cabem; this.L = []; this.k = ''; this.rumo = rumo; this.corpo = null; }
  /** mostra a lista de volumes (o primeiro da lista é o de cima, o próximo a sair) */
  poe(L) {
    const k = L.join(); if (k === this.k) return; this.k = k; const [x0, y0, z0, ry, cx, cz] = this.m, V = L.slice(-this.cabem), n = V.length, B = []; for (const o of this.L) o.removeFromParent(); this.L = []; const alt = new Array(cx * cz).fill(0);
    for (let i = 0; i < n; i++) { const c = V[n - 1 - i], s = i % (cx * cz), a = s % cx, b = Math.floor(s / cx), u = (a - (cx - 1) / 2) * .60, v = (b - (cz - 1) / 2) * .43, r = ((i * .37 + .11) % 1 - .5) * .16, h = ALTURA[c]; B.push([c, u + r * .16, alt[s] + h / 2, v - r * .12, r + (c === 'barrilete' ? i : 0)]); alt[s] += h * (c === 'saco' ? .84 : 1); }
    for (const [c, u, y, v, r] of B) { const o = volume(c), s = sin(ry), q = cos(ry); poeVolume(o, new THREE.Matrix4().compose(V3(x0 + u * q + v * s, y0 + y, z0 - u * s + v * q), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry + r, 0)), _u)); this.pai.add(o); this.L.push(o); }
    if (this.rumo) this.solido(n > 2 ? Math.max(...alt) : 0);
  }
  /** a pilha também é sólida: uma caixa do tamanho dela */
  solido(h) {
    larga(this.corpo); this.corpo = null; if (h < .1) return; const [x, y, z, ry, cx, cz] = this.m; this.corpo = solida(this.base, this.rumo, [x, y, z, ry], cx * .60 - .04, h - .02, cz * .43 - .04);
  }
  tira() { for (const o of this.L) o.removeFromParent(); this.L = []; this.k = ''; this.solido(0); }
}
