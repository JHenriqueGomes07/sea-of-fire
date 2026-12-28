// Abordagem: o navio parado, os arpéus com corda, os dois cascos puxados um para o outro e as pranchas por onde se passa andando, sem apertar botão nenhum.
import { THREE, U, V3, cena, sombreia } from './nucleo.js';
import { NAVIO, novaCorda, estica } from './navio.js';
import { EU, FROTA } from './frota.js';
import { PRESA, BORDAS, preparaPresa, mostraPresa, atualizaPresa, tiraPresa, tabuado } from './presa.js';
import { MeshBVH } from 'extras';
import { poeMovel, tiraMovel, carona } from './fisica.js';
import { MOB, prepara } from './objetos.js';
import { JOG, ENT, CAM, PRANCHAS } from './jogador.js';
import { LEVA, aviso, alerta } from './acoes.js';
import { lascas } from './batalha.js';
import { MAR } from './mundo.js';
import { alturaMar } from './agua.js';
import { solta, GOTA } from './particulas.js';
const { sin, cos, min, max, abs, hypot, atan2, sign, PI, random } = Math, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, volta = (a) => atan2(sin(a), cos(a));
/** est: '' nada, 'voo' ganchos no ar, 'puxa' cascos se juntando, 'preso' pranchas no lugar, 'solta' se separando. s = lado do meu navio; r = 1 mesma proa, -1 proas contrárias; ao = quem quer saber das mudanças de fase (fn(fase, navio)) */
export const ABORDA = { est: '', n: null, t: 0, s: 1, r: 1, lx: 0, lz: 0, pas: [], cordas: [], ao: [], pode: null, /** outros corpos sólidos em cima dos navios: funções que devolvem o corpo */ mais: [] };
const A = ABORDA, _a = V3(), _b = V3(), _c = V3(), _d = V3(), _m = new THREE.Matrix4(), LARG = .86;
const muda = (e) => { A.est = e; A.t = 0; for (const f of A.ao) f(e, A.n); };
/** onde o navio n está em relação ao meu: [para o lado (bombordo +), para a frente, diferença de rumo] */
export function perto(n) { const s = sin(EU.dir), c = cos(EU.dir), dx = n.x - EU.x, dz = n.z - EU.z; return [dx * c - dz * s, dx * s + dz * c, volta(n.dir - EU.dir)]; }
const parado = (n) => n && !n.fora && n.est === 'parado' && !(n.fundo > .5);

// ---------------------------------------------------------------- pode jogar os arpéus?
/** o navio parado que está ao alcance dos arpéus, ou por que ainda não dá */
export function alcance() {
  let m = null, dm = 1e9; for (const n of FROTA) if (parado(n) && n.d < dm) { dm = n.d; m = n; } if (!m || dm > 95) return null; const [x, z, d] = perto(m), F = m.F, G = NAVIO.f, lado = abs(x) - (abs(cos(d)) > .5 ? G.meia + F.meia : G.meia + F.casco[1]); const r = { n: m, x, z, d, lado };
  if (lado > 21 || abs(z) > (G.casco[1] + F.casco[1]) * .62) r.falta = 'perto'; else if (abs(sin(d)) > .62) r.falta = 'reto'; else if (abs(NAVIO.vel) > 4.6) r.falta = 'devagar'; else if (MAR.costa < 45) r.falta = 'terra'; return r;
}
/** escolhe os dois lugares de passagem que melhor combinam nos dois navios e quanto o outro fica para a frente */
function escolhe(id, s, no, r) {
  const L = BORDAS[id][s], K = BORDAS[no][r > 0 ? -s : s]; let m = null, q = 1e9; for (const a of L) for (const b of K) for (const c of L) for (const d of K) { if (c === a || d === b || abs(a[0] - c[0]) < 1.5 || abs(b[0] - d[0]) < 1.5) continue; const z1 = a[0] - r * b[0], z2 = c[0] - r * d[0], e = abs(z1 - z2), v = e + abs(z1 + z2) * .06 - min(3, abs(a[0] - c[0])) * .12; if (v < q) { q = v; m = [[a, b], [c, d], (z1 + z2) / 2, e]; } }
  if (!m) { const a = L[0], b = K[0]; m = [[a, b], null, a[0] - r * b[0], 0]; } if (m[3] > 2.2) m[1] = null; if (!m[1]) m[2] = m[0][0][0] - r * m[0][1][0]; return m;
}

// ---------------------------------------------------------------- os arpéus
let mGancho = null;
function gancho() { // haste curta com quatro garras curvas de ferro
  if (!mGancho) { const P = [], N = [], I = [], tubo = (f, r, n) => { const o = P.length / 3, l = 5; for (let i = 0; i <= n; i++) { const p = f(i / n), q = f((i + .02) / n), t = V3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), a = abs(t.y) > .9 ? V3(1, 0, 0) : V3(0, 1, 0), b = a.clone().cross(t).normalize(), c = t.clone().cross(b); for (let k = 0; k < l; k++) { const w = k / l * 2 * PI, x = cos(w), y = sin(w), R = r(i / n), e = b.clone().multiplyScalar(x).addScaledVector(c, y); P.push(p[0] + e.x * R, p[1] + e.y * R, p[2] + e.z * R); N.push(e.x, e.y, e.z); } } for (let i = 0; i < n; i++) for (let k = 0; k < l; k++) { const k2 = (k + 1) % l, u = o + i * l; I.push(u + k, u + l + k, u + k2, u + k2, u + l + k, u + l + k2); } };
    tubo((t) => [0, 0, -.30 * t], () => .019, 2); for (let g = 0; g < 4; g++) { const w = g * PI / 2, x = cos(w), y = sin(w); tubo((t) => { const a = t * 2.5; return [x * .105 * (1 - cos(a)), y * .105 * (1 - cos(a)), .13 * sin(a) - .02 * t]; }, (t) => .017 * (1 - .75 * t * t), 7); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setIndex(I); mGancho = prepara(new THREE.Mesh(G), 14, .55, .9); mGancho.userData.fica = true; }
  const m = new THREE.Mesh(mGancho, MOB.p); sombreia(m, true, false, false); m.scale.setScalar(1.25); cena.add(m); return m;
}
/** ponto da borda do meu navio e da borda do outro, no mundo */
const meu = (x, y, z, o) => o.set(x, y, z).applyMatrix4(NAVIO.g.matrixWorld), dele = (x, y, z, o) => o.set(x, y, z).applyMatrix4(A.n.g.matrixWorld);
/** joga os arpéus no navio n */
export function jogaArpeus(n) {
  if (A.est || !n) return false; const [x, , d] = perto(n), s = sign(x) || 1, r = cos(d) >= 0 ? 1 : -1, [p1, p2, lz] = escolhe(NAVIO.id, s, n.id, r); Object.assign(A, { n, s, r, lz, falha: 0 }); const T = r > 0 ? -s : s;
  A.pares = [p1, p2].filter(Boolean); const h = max(...A.pares.map(([a, b]) => abs(a[2] - b[2]))), fa = max(...A.pares.map(([a, b]) => (NAVIO.f.meia - a[1]) + (n.F.meia - b[1]))); A.gap = cl(.62 + .78 * h - fa, .55, 3); A.lx = s * (NAVIO.f.meia + n.F.meia + A.gap);
  // quatro cordas espalhadas pelas bordas, longe das pranchas
  const G = NAVIO.f, zs = [.62, .28, -.12, -.46].map((k) => k * min(G.casco[1], n.F.casco[1]) * .92); A.cordas = zs.map((z, i) => { const za = z + lz * .35, zb = r * (za - lz), lA = NAVIO.id ? largo(G, za) : G.meia, lB = largo(n.F, zb), yA = altura(NAVIO.id, za), yB = altura(n.id, zb); return { a: V3(s * lA * .985, yA, za), b: V3(T * lB * .985, yB, zb), t: -.16 * i, pegou: false, m: null, r: null, dur: .82 + .012 * hypot(n.x - EU.x, n.z - EU.z) }; });
  for (const q of A.cordas) { q.r = novaCorda(16, 5); q.m = gancho(); q.m.visible = q.r.m.visible = false; } NAVIO.amarra = true; n.pede = 0; muda('voo'); JOG.som('arpeu', 0); alerta('Arpéus!'); return true;
}
const largo = (F, z) => { const [z0, z1, w] = F.casco, u = cl((z - z0) / (z1 - z0) * (w.length - 1), 0, w.length - 1.001), i = Math.floor(u); return w[i] + (w[i + 1] - w[i]) * (u - i); };
/** altura da borda perto de z (a tabela das pranchas serve de guia; no resto do casco, um pouco mais alto) */
const altura = (id, z) => { let m = null, d = 1e9; for (const s of [1, -1]) for (const q of BORDAS[id][s]) if (q[2] - q[4] > .4 && abs(q[0] - z) < d) { d = abs(q[0] - z); m = q; } return m ? m[2] + max(0, d - 3) * .10 : 3; };

// ---------------------------------------------------------------- as pranchas
/** uma tábua dupla com travessas, de comprimento l; devolve a malha e o corpo sólido (o pé fica em z 0 e a ponta em z l) */
function prancha(l, passo = .42) { const L = [[LARG / 2 - .02, .055, l, -LARG / 4, 0, l / 2, .80], [LARG / 2 - .02, .055, l, LARG / 4, 0, l / 2, .92]]; for (let z = passo * .6; z < l - .1; z += passo) L.push([LARG * .92, .034, .06, 0, .042, z, .62]); const g = tabuado(L), m = new THREE.Mesh(g, MOB.g); sombreia(m, true, true, false); m.matrixAutoUpdate = false; m.visible = false; cena.add(m); const q = new THREE.BoxGeometry(LARG + .06, .10, l); q.translate(0, 0, l / 2); for (const k of ['normal', 'uv']) q.deleteAttribute(k); q.setIndex(new THREE.BufferAttribute(new Uint32Array(q.index.array), 1)); const c = carona(poeMovel({ nome: 'passagem', geo: q, bvh: new MeshBVH(q), obj: m, raio: l + 1 }), () => A.n ? (NAVIO.dir + A.n.dir) / 2 : NAVIO.dir); c.ligado = false; return { m, c, l }; }
/** monta as três partes de cada passagem: rampa no meu convés, prancha por cima da água e rampa no convés do outro */
function montaPassagens() {
  const T = A.r > 0 ? -A.s : A.s; A.pas = A.pares.map(([a, b], i) => { const p = { i, k: 0, L: [] }, sobe = (q, l) => { const [z, xo, yt, xi, yd] = q, h = yt - yd, porta = h < .25, run = porta ? .35 : max(.72, h * 1.16); void xo; return { porta, pe: V3(l * (xi - run), yd + .02, z), topo: V3(l * (xi + .06), yt + .045, z), h }; }; p.a = sobe(a, A.s); p.b = sobe(b, T);
    for (const q of [p.a, p.b]) if (!q.porta) { q.pr = prancha(q.pe.distanceTo(q.topo) + .10, .36); PRANCHAS.push(q.pr); } const d = NAVIO.f.meia + A.n.F.meia + A.gap - abs(p.a.topo.x) - abs(p.b.topo.x); p.vao = prancha(hypot(d, p.a.topo.y - p.b.topo.y, (A.lz + A.r * b[0]) - a[0]) + .62, .46); p.vao.vao = true; PRANCHAS.push(p.vao); return p; });
}
const _x = V3(), _y = V3(), _z = V3(), CIMA = V3(0, 1, 0);
/** deita a prancha q de a até b (no mundo); sobra = quanto ela passa do ponto a */
function deita(q, a, b, sobra = 0) { _z.subVectors(b, a).normalize(); _x.crossVectors(CIMA, _z).normalize(); _y.crossVectors(_z, _x); q.m.matrix.makeBasis(_x, _y, _z).setPosition(_a.copy(a).addScaledVector(_z, -sobra)); q.m.matrixWorld.copy(q.m.matrix); }
function poePranchas(dt) {
  for (const p of A.pas) { const alvo = A.est === 'preso' && A.t > .25 + p.i * .55 ? 1 : 0; p.k = cl(p.k + sign(alvo - p.k) * dt / (alvo ? .95 : .6), 0, 1); const k = p.k, cai = k < 1 ? (1 - cos(k * PI * .5)) : 1; const a = meu(p.a.topo.x, p.a.topo.y, p.a.topo.z, _b).clone(), b = dele(p.b.topo.x, p.b.topo.y, p.b.topo.z, _c).clone();
    if (p.vao) { p.vao.m.visible = k > .02; const e = _d.copy(b); if (k < 1) { const l = a.distanceTo(b), w = (1 - cai) * 1.25; e.sub(a).normalize(); const hx = hypot(e.x, e.z) || 1, ang = atan2(e.y, hx) + w; e.set(e.x / hx * cos(ang), sin(ang), e.z / hx * cos(ang)).multiplyScalar(l).add(a); } deita(p.vao, a, e, .30); p.vao.c.ligado = k >= 1; if (k >= 1 && !p.bateu) { p.bateu = 1; JOG.som('prancha', b); lascas(b, 5, .4); } if (k < 1) p.bateu = 0; }
    for (const [q, M] of [[p.a, NAVIO.g.matrixWorld], [p.b, A.n.g.matrixWorld]]) if (q.pr) { q.pr.m.visible = k > .35; _x.copy(q.pe).applyMatrix4(M); const pe = _x.clone(), to = q.topo.clone().applyMatrix4(M); deita(q.pr, pe, to, 0); q.pr.c.ligado = k >= .9; } }
}
function tiraPranchas() { for (const p of A.pas) for (const q of [p.vao, p.a.pr, p.b.pr]) if (q) { cena.remove(q.m); q.m.geometry.dispose(); tiraMovel(q.c); const i = PRANCHAS.indexOf(q); if (i >= 0) PRANCHAS.splice(i, 1); if (JOG.corpo === q.c) JOG.corpo = null; } A.pas = []; }
/** os quatro pontos da passagem i, no mundo: pé no meu convés, borda, borda do outro, pé no convés do outro */
export function caminho(i, L = [V3(), V3(), V3(), V3()]) { const p = A.pas[i]; if (!p) return null; meu(p.a.pe.x, p.a.pe.y, p.a.pe.z, L[0]); meu(p.a.topo.x, p.a.topo.y, p.a.topo.z, L[1]); dele(p.b.topo.x, p.b.topo.y, p.b.topo.z, L[2]); dele(p.b.pe.x, p.b.pe.y, p.b.pe.z, L[3]); return L; }

// ---------------------------------------------------------------- soltar
/** corta as cordas e recolhe as pranchas; ja = na hora, sem mostrar */
export function soltaArpeus(ja = false) {
  if (!A.est) return; if (ja) { limpa(); return; } if (A.est === 'solta') return; for (const q of A.cordas) if (q.pegou) q.cai = 0; muda('solta'); JOG.som('arpeu', 2);
}
function limpa() { tiraPranchas(); for (const q of A.cordas) { cena.remove(q.m); cena.remove(q.r.m); q.r.m.geometry.dispose(); } A.cordas = []; NAVIO.amarra = false; const n = A.n; if (A.est) { A.est = ''; for (const f of A.ao) f('', n); } if (n && !n.fora) n.amarrado = false; A.n = null; }
/** o jogador está no outro navio ou em cima das pranchas? */
export const naPresa = () => !!A.n && !!JOG.corpo && (JOG.corpo.nome === 'presa' || JOG.corpo.nome === 'passagem');

// ---------------------------------------------------------------- o navio preso segue o meu (chamado no lugar da navegação dele)
export function amarrado(n, dt) {
  n.vel = 0; n.giro *= max(0, 1 - dt * 2); n.pede = 0; if (A.est === 'voo') return; const [x, z, d] = perto(n), alvo = A.r > 0 ? 0 : PI; if (A.est === 'solta') { const v = A.va || (A.va = 0); A.va = min(1.5, v + dt * .55); const k = A.s * A.va * dt, s = sin(EU.dir), c = cos(EU.dir); n.x += c * k; n.z -= s * k; return; }
  const k = A.est === 'preso' ? 1 : ss(0, 1.6, A.t), dx = A.lx - x, dz = A.lz - z, da = volta(alvo - d), lim = A.est === 'preso' ? 3 : 2.7 * k; let mx = cl(dx * 1.1, -lim, lim), mz = cl(dz * 1.2, -lim * .8, lim * .8); if (A.est === 'puxa' && abs(dx) > 5 && abs(da) > .5) mx *= .5; const s = sin(EU.dir), c = cos(EU.dir), a = x + mx * dt, b = z + mz * dt; if (A.est === 'preso') { const q = min(1, dt * 6), e = x + dx * q, f = z + dz * q; n.x = EU.x + e * c + f * s; n.z = EU.z - e * s + f * c; n.dir = volta(EU.dir + d + da * q); }
  else { n.x = EU.x + a * c + b * s; n.z = EU.z - a * s + b * c; n.dir = volta(EU.dir + d + cl(da * .9, -.32 * k, .32 * k) * dt); if (abs(dx) < .16 && abs(dz) < .5 && abs(da) < .03) { n.vb += A.s * .10; NAVIO.vb -= A.s * .07; CAM.tremor = max(CAM.tremor || 0, .35); JOG.som('encosta', _a.set((NAVIO.g.position.x + n.g.position.x) / 2, 2.5, (NAVIO.g.position.z + n.g.position.z) / 2)); montaPassagens(); muda('preso'); } else if (A.t > 26) { soltaArpeus(); aviso('As cordas arrebentaram. Chegue mais perto, com os dois navios lado a lado.'); } }
}
/** antes de o mundo andar: guarda onde estava cada coisa que pode levar gente em cima */
export function guardaAbordagem() { if (PRESA.corpo && PRESA.corpo.ligado) PRESA.corpo.guarda(); for (const f of A.mais) { const c = f(); if (c) c.guarda(); } for (const p of A.pas) for (const q of [p.vao, p.a.pr, p.b.pr]) if (q) q.c.guarda(); }
let tOlha = 0, dica = 0;
/** a cada quadro, depois da frota e antes do jogador */
export function atualizaAbordagem(dt, joga) {
  A.t += dt; const n = A.n; if (n && (n.fora || n.est === 'afunda')) { soltaArpeus(true); return; }
  if ((tOlha -= dt) <= 0) { tOlha = .4; let q = null, d = 1e9; for (const o of FROTA) if (o.est === 'parado' || o === A.n) { const e = o.d; if (e < d) { d = e; q = o; } } if (A.n) q = A.n; if (PRESA.n && PRESA.n !== q && !A.est && (PRESA.n.d > 130 || q)) { const L = JOG.corpo === PRESA.corpo; if (!L) tiraPresa(); } if (q && d < 210 && PRESA.n !== q && !(PRESA.n && PRESA.n.d < 60)) preparaPresa(q); if (PRESA.ok && PRESA.n && !PRESA.n.presa && PRESA.n.d < 110) mostraPresa(); }
  atualizaPresa(dt); if (!A.est) { A.va = 0; return; }
  // cordas e ganchos
  let todos = true; for (const q of A.cordas) { if (A.est === 'voo') q.t += dt; const a = meu(q.a.x, q.a.y, q.a.z, _a), b = dele(q.b.x, q.b.y, q.b.z, _b), u = cl(q.t / q.dur, 0, 1); q.m.visible = q.r.m.visible = q.t > 0; if (q.t <= 0) { todos = false; continue; }
    if (u < 1) { todos = false; const l = a.distanceTo(b); _c.lerpVectors(a, b, u); _c.y += 4 * u * (1 - u) * (2.2 + l * .10) + .1; q.m.position.copy(_c); q.m.rotation.set(-1.1 + u * 2.6, atan2(b.x - a.x, b.z - a.z), q.t * 9, 'YXZ'); estica(q.r, a, _c, -.25 * l * .12 * (1 - u) + l * .05, .019); }
    else { if (!q.pegou) { q.pegou = true; JOG.som('arpeu', 1, b.clone()); lascas(b.clone(), 7, .5); } const d = a.distanceTo(b); if (q.cai !== undefined) { q.cai += dt; const f = min(1, q.cai / .9); b.lerp(_d.copy(a).setY(max(alturaMar(a.x, a.z), a.y - 4.5)), f); if (f >= 1) q.m.visible = q.r.m.visible = false; if (f > .75 && !q.gota) { q.gota = 1; for (let i = 0; i < 6; i++) solta(GOTA, b.x, b.y + .1, b.z, random() - .5, 1.4 + random(), random() - .5, .7, .05, { grav: 9, ar: .4 }); } } q.m.position.copy(b); q.m.rotation.set(1.35, atan2(b.x - a.x, b.z - a.z), .4, 'YXZ'); estica(q.r, a, b, A.est === 'voo' ? .05 * d : cl(.02 * d + (A.est === 'preso' ? .07 : .02), .02, .5) * (1 + .3 * sin(U.uT.value * 1.7 + q.a.z)), .019); } }
  if (A.est === 'voo' && todos) muda('puxa'); if (A.pas.length) poePranchas(dt); if (A.est === 'solta' && A.t > 5.5) { const m = A.n; limpa(); if (m && m.aoSoltar) m.aoSoltar(); }
  if (joga && JOG.modo === 'leme' && A.est === 'preso' && ENT.y > .5 && U.uT.value - dica > 9) { dica = U.uT.value; aviso('Os arpéus prendem o navio. Solte-os na borda, perto das pranchas, ou dê a ordem à tripulação.'); }
}
/** a origem do mundo mudou de lugar (outra ilha): tudo o que liga os dois navios anda junto */
export function deslocaAbordagem(dx, dz) { const n = PRESA.n; if (n && n.g) { n.g.position.x += dx; n.g.position.z += dz; n.g.updateMatrixWorld(true); } for (const p of A.pas) for (const q of [p.vao, p.a.pr, p.b.pr]) if (q) { q.m.matrix.elements[12] += dx; q.m.matrix.elements[14] += dz; q.m.matrixWorld.copy(q.m.matrix); } }
/** onde guardar o pirata que está no outro navio: no convés do seu */
JOG.lugar = () => { if (!naPresa()) return null; const N = NAVIO, a = A.pares && A.pares[0] ? A.pares[0][0] : null; return a ? meu(A.s * (a[3] - 1), a[4] + .1, a[0], V3()) : meu(0, N.f.ao + .1, 0, V3()); };
LEVA.preso = () => A.est === 'preso' || A.est === 'puxa'; LEVA.soltar = () => soltaArpeus();
/** ação do leme: jogar os arpéus, ou a dica do que falta (chamada por acoes.js) */
LEVA.arpeu = () => {
  if (A.est === 'puxa') return { txt: 'Soltar os arpéus', faz: () => soltaArpeus() }; if (A.est === 'preso' && A.acabou && A.acabou()) return { txt: 'Soltar os arpéus', faz: () => LEVA.soltar() }; if (A.est) return null; const q = alcance(); if (!q) return null; if (!q.falta) return { txt: 'Jogar os arpéus', faz: () => jogaArpeus(q.n) };
  if (U.uT.value - dica > 14 && q.lado < 60) { dica = U.uT.value; aviso({ perto: `Encoste ao lado do ${q.n.nome} para jogar os arpéus.`, reto: 'Deixe os dois navios lado a lado, na mesma direção.', devagar: 'Devagar! Recolha as velas para jogar os arpéus.', terra: 'Perto demais da terra para abordar.' }[q.falta]); } return null;
};
