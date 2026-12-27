// Aves da mata: araras em casal, papagaios em bando e sabiás sozinhos. Pousam em galhos de verdade (tirados da forma de cada árvore), balançam com o vento, conversam, se limpam, trocam de árvore e fogem de barulho. O sabiá canta no galho e desce para ciscar no chão, aos pulinhos.
import { U, V3, Q } from './nucleo.js';
import { chao, inclinacao, mata, LUGAR, sorteio } from './mundo.js';
import { HORA } from './ceu.js';
import { foraTroncos } from './fisica.js';
import { ruidoEm } from './agua.js';
import { Bando } from './bicho.js';
import { Ave } from './voo.js';
import { cl, ang, ss, sorte, um, vai, visto, BARULHO, VOZ } from './andar.js';
import { GEOS, MATS } from './mata.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random, floor } = Math, leve = Q.nome === 'leve', ALTO = V3();
let JOG, naVila; export const liga = (m) => { ({ JOG, naVila } = m); };
/** quantos grupos de cada, quantas aves no grupo, tamanho, a que distância fogem e de quanto em quanto tempo trocam de árvore */
const TIPO = {
  arara: { g: leve ? 2 : 3, n: [2, 2], e: [1.10, 1.22], medo: 6, fica: [22, 60], longe: [22, 95], voz: [2.5, 9], d: [7, 18] },
  papagaio: { g: leve ? 1 : 2, n: [4, 6], e: [1.05, 1.18], medo: 5.5, fica: [14, 42], longe: [16, 70], voz: [2, 8], d: [6, 15] },
  sabia: { g: leve ? 5 : 8, n: [1, 1], e: [1.18, 1.36], medo: 4.2, fica: [9, 26], longe: [6, 34], voz: [5, 15], d: [5, 12] },
};
const TOM = { sabia: [null, null, [.62, .50, .08, .80], [.09, .20, .42, .72], [.30, .26, .20, .5]], papagaio: [null, null, [.40, .52, .06, .35]], arara: [null] };
export const AVES = { G: [], B: {} }; const noite = () => HORA.luz > .55, _v = V3(), _w = V3();
export function criaPassaros() {
  for (const n in GEOS) if (/^arv_/.test(n) || /^coq_[ab]/.test(n)) poleiros(n); // os galhos são medidos já na carga, enquanto os pontos estão na memória
  for (const n in TIPO) { const T = TIPO[n]; AVES.B[n] = new Bando(n, T.g * T.n[1], { d: T.d, alcance: n === 'sabia' ? 70 : 190 }); for (let g = 0; g < T.g; g++) { const k = T.n[0] + floor(random() * (T.n[1] - T.n[0] + 1)), G = { n, T, some: true, ts: random(), t: 0, est: 'galho', L: [], c: V3() }; for (let i = 0; i < k; i++) { const b = new Ave(n, sorte(T.e[0], T.e[1])); Object.assign(b, { i: AVES.G.length * 7 + i, est: 'galho', G, tom: um(TOM[n]), w: V3(), pol: null, ato: 'para', ta: 1, tv: sorte(1, 9), at: 0, susto: 0, h: 0, og: 0 }); G.L.push(b); } AVES.G.push(G); } }
}
// ---------------------------------------------------------------- galhos
const POL = {};
/** os pontos de cima dos galhos de uma espécie: [x, y, z, para fora] nas medidas da planta */
function poleiros(nome) {
  if (POL[nome]) return POL[nome]; const L = [], r = sorteio(nome.length * 131 + nome.charCodeAt(4) * 17); for (const p in GEOS[nome]) { if (!/^(galho|tronco1|casca)$/.test(p)) continue; const g = GEOS[nome][p][0] || GEOS[nome][p][1], a = g.attributes.position.array, ix = g.index.array; let H = 0; for (let i = 1; i < a.length; i += 3) H = max(H, a[i]);
    for (let i = 0; i < ix.length; i += 3) { const A = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = a[b] - a[A], uy = a[b + 1] - a[A + 1], uz = a[b + 2] - a[A + 2], wx = a[c] - a[A], wy = a[c + 1] - a[A + 1], wz = a[c + 2] - a[A + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, q = hypot(nx, ny, nz); if (q < 1e-6 || ny / q < (p === 'casca' ? .5 : .66)) continue; const x = (a[A] + a[b] + a[c]) / 3, y = (a[A + 1] + a[b + 1] + a[c + 1]) / 3, z = (a[A + 2] + a[b + 2] + a[c + 2]) / 3; if (y < max(1.7, H * .26)) continue; L.push([x, y, z, atan2(x, z), r() + y / H * .5]); } }
  L.sort((a, b) => a[4] - b[4]); const S = []; for (const p of L) if (S.length < 46 && !S.some((q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < .42)) S.push(p); if (/^coq/.test(nome)) { const g = GEOS[nome].casca[0] || GEOS[nome].casca[1], a = g.attributes.position.array; let k = 1; for (let i = 1; i < a.length; i += 3) if (a[i] > a[k]) k = i; S.length = 0; for (let i = 0; i < 3; i++) S.push([a[k - 1] + sin(i * 2.1) * .12, a[k] + .10, a[k + 1] + cos(i * 2.1) * .12, i * 2.1]); } return (POL[nome] = S);
}
/** quanto o vento empurra a árvore o na altura y (a mesma conta da folhagem, js/mata.js) */
function vento(o, y, coq, out) { const w = U.uVento.value, t = U.uT.value, q = ruidoEm(o.x * .0045 - w.x * t * .030, o.z * .0045 - w.y * t * .030, 0), raj = ss(.28, .78, q) * w.z, fs = o.x * .73 + o.z * .57; let k = y / (coq ? 10 : 8); k *= k; if (!coq) k /= 1 + .35 * k * k; const m = coq ? k * (.08 + .40 * raj + .09 * sin(t * 1.1 + fs)) : k * (.05 + .22 * raj + .05 * sin(t * 1.4 + fs)); out.x += w.x * m; out.z += w.y * m; return out; }
const noPau = (q, out) => { const p = q.p; out.set(p[0], p[1], p[2]).applyMatrix4(q.o.m); return vento(q.o, p[1], q.coq, out); };
/** todas as árvores do lugar numa lista só */
function arvores(l) { if (l.arvs && l.arvs.n === l.plantas.size) return l.arvs.L; const L = []; for (const [n, T] of l.plantas) if (/^arv_/.test(n) || /^coq_[ab]/.test(n)) for (const o of T) L.push([o, n]); l.arvs = { L, n: l.plantas.size }; return L; }
function acha(l, x, z, r0, r1, n, esconde) { const L = arvores(l); if (!L.length) return null; let m = null, mn = -1; for (let k = 0; k < 140; k++) { const a = um(L), o = a[0], d = hypot(o.x - x, o.z - z); if (d < r0 || d > r1) continue; const coq = a[1][0] === 'c'; if (coq && n !== 'arara') continue; if (esconde && d < 46 && visto(_v.set(o.x, o.y + 4, o.z), 5)) continue; const v = random() + (a[1] === 'arv_seca' ? .9 : a[1] === 'arv_flam' || a[1] === 'arv_figo' ? .35 : 0) - (coq ? .5 : 0) - (o.y > 26 ? .6 : 0); if (v > mn) { mn = v; m = a; } if (mn > .9 && k > 40) break; } return m; }
/** dá para voar em linha quase reta de a até b sem entrar no morro? */
function livre(a, b) { const d = hypot(b.x - a.x, b.z - a.z), n = min(12, 2 + floor(d / 7)); let mx = -9; for (let i = 1; i < n; i++) { const k = i / n, h = chao(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k); if (h > a.y + (b.y + 4 - a.y) * k + min(6, d * min(k, 1 - k) * .4)) return false; mx = max(mx, h); } return true; }
/** reserva um galho livre da árvore para cada ave do grupo (as que sobram vão para a árvore vizinha) */
function reserva(G, a) { const [o, n] = a, P = poleiros(n), us = []; G.arv = a; G.c.set(o.x, o.y + 4 * o.esc, o.z); for (const b of G.L) { let q = null; for (let k = 0; k < 24 && P.length; k++) { const p = P[min(P.length - 1, floor(random() * random() * P.length))]; if (us.every((u) => u.o !== o || hypot(u.p[0] - p[0], u.p[1] - p[1], u.p[2] - p[2]) > .4 / o.esc)) { q = { o, p, coq: n[0] === 'c' }; break; } } if (!q) return false; us.push(q); } G.L.forEach((b, i) => { b.pol = us[i]; }); return true; }
function senta(b, ja) { const q = noPau(b.pol, _v); b.est = 'galho'; b.poeEm(q.x, q.y - .01, q.z, ja ? b.pol.p[3] + b.pol.o.ry + sorte(-.8, .8) : b.dir); b.vel = 0; b.am = 0; b.dePe(); b.ato = 'para'; b.ta = sorte(.5, 2); b.dr = b.dir; if (ja) { b.ab = b.rec = 0; b.quadro(1); } }
function nasce(G, jog, ja) { const l = LUGAR.aqui, a = l && l.plantas && acha(l, jog.x, jog.z, ja ? 10 : 18, G.n === 'sabia' ? 48 : 90, G.n, !ja); if (!a || !reserva(G, a)) { G.some = true; G.ts = sorte(1.5, 3.5); return; } G.some = false; G.est = 'galho'; G.t = sorte(...G.T.fica) * random(); for (const b of G.L) { b.est = 'galho'; senta(b, true); } }
export function espalhaPassaros(jog) { for (const G of AVES.G) nasce(G, jog, true); }

// ---------------------------------------------------------------- voo entre as árvores
/** o grupo inteiro muda de árvore; de = susto */
function muda(G, jog, de) {
  const l = LUGAR.aqui, T = G.T, a0 = G.arv && G.arv[0], x = G.c.x, z = G.c.z, seg = G.n !== 'sabia' && !de && random() < .5; let a = null; for (let k = 0; k < 9 && !a; k++) { a = seg && k < 4 ? acha(l, jog.x, jog.z, 12, 55, G.n) : acha(l, x, z, de ? 34 : T.longe[0], de ? 120 : T.longe[1], G.n); if (a && (a[0] === a0 || !livre(G.L[0].p, a[0]) || (de && hypot(a[0].x - de.x, a[0].z - de.z) < 30))) a = null; }
  if (!a || !reserva(G, a)) { G.t = sorte(3, 7); return; } G.est = 'voa'; G.t = sorte(...T.fica); G.L.forEach((b, i) => { b.at = .01 + (de ? random() * .35 : i ? sorte(.1, 1.3) : 0); b.vai = 'galho'; b.perto = false; });
}
/** o sabiá desce para o chão perto de onde está */
function desce(b) { for (let k = 0; k < 26; k++) { const a = random() * 6.283, d = sorte(2.5, 13), x = b.p.x + sin(a) * d, z = b.p.z + cos(a) * d, h = chao(x, z); if (h < 1.1 || abs(h - b.p.y) > 9 || hypot(...inclinacao(x, z, 1)) > .45 || (naVila(x, z, -.4) && random() < .5) || hypot(x - JOG.p.x, z - JOG.p.z) < b.G.T.medo + 2.5 || foraTroncos(_w.set(x, h, z), .3) || !livre(b.p, _w)) continue; b.w.set(x, h, z); b.vai = 'chao'; b.at = .01; b.G.est = 'voa'; b.G.t = sorte(9, 22); b.pol = null; return true; } return false; }
function parte(b, jog) { const v = b.vai === 'galho' ? noPau(b.pol, _v) : b.w, dir = atan2(v.x - b.p.x, v.z - b.p.z), d = hypot(v.x - b.p.x, v.z - b.p.z); b.decola(dir, 1.05); b.est = 'voa'; b.cruza = d > 24 ? max(b.p.y, v.y) + sorte(4, 9) : max(b.p.y, v.y) + d * .06; b.tv0 = 0; b.og = sorte(-1, 1); if (random() < .8) fala(b, b.susto ? 1 : .8); VOZ.toca('bichos', 'asas', { segue: () => b.p, ref: 3, v: b.nome === 'sabia' ? .35 : .7, t: b.nome === 'arara' ? .9 : b.nome === 'sabia' ? 1.7 : 1.25, var: .1 }); b.susto = 0; }
function fala(b, v = 1) { const g = b.nome; if (g === 'sabia' && b.est !== 'galho') return VOZ.toca('aves', 'pio', { segue: () => b.p, ref: 7, v: .5 * v, var: .08 }); VOZ.toca('aves', g, { segue: () => b.p, ref: g === 'arara' ? 20 : g === 'papagaio' ? 14 : 12, v: (g === 'sabia' ? .6 : .85) * v, var: .06, longe: true }); }
/** altura para passar por cima do mato que está na frente */
function copa(b) { const s = sin(b.dir), c = cos(b.dir); let h = -9; for (const k of [3, 11]) { const x = b.p.x + s * k, z = b.p.z + c * k; h = max(h, chao(x, z) + (mata(x, z) > .3 ? 8.5 : naVila(x, z, 1) ? 9 : 2.5)); } return h; }
function voa(b, dt, jog) {
  const v = b.vai === 'galho' ? noPau(b.pol, _v) : b.w, dx = v.x - b.p.x, dz = v.z - b.p.z, d = hypot(dx, dz), J = b.J, per = b.nome === 'sabia' ? 9 : 15; if ((b.tv -= dt) < 0) { b.tv = sorte(.8, 3.4); if (b.nome !== 'sabia') fala(b); }
  if (d > per && !b.perto) { b.voa(dt, v.x + cos(b.dir) * b.og * 3, max(b.cruza, d > 26 ? copa(b) : 0), v.z - sin(b.dir) * b.og * 3, { piso: chao, folga: 1, pressa: 2.4 }); return; } b.perto = true;
  if (b.pousa(dt, v.x, v.y - .01, v.z, { br: b.nome === 'sabia' ? 2 : 3, rampa: .42 })) { if (b.vai === 'galho') { senta(b); if (b.G.L.every((o) => o.est === 'galho')) b.G.est = 'galho'; } else { b.est = 'chao'; b.dePe(); b.vel = 0; b.am = 0; b.ato = 'para'; b.ta = sorte(.4, 1.2); b.dr = b.dir; b.G.est = 'chao'; } }
}
// ---------------------------------------------------------------- no galho e no chão
function noGalho(b, dt, jog) {
  const q = noPau(b.pol, _v), p = b.p; p.set(q.x, q.y - .01, q.z); b.ps.planta(p, b.dir, b.e, () => p.y); b.dePe(); b.dir += cl(ang(b.dr - b.dir), -1, 1) * vai(dt, 4); const t = b.ta -= dt, A = b.A, sb = b.nome === 'sabia';
  if (b.ato === 'dorme') { b.cabeca(0, -.1, -.5, 1.3, 1.2, .1); A.inc = b.J.inc - .15; A.y = -.012; if (!noite()) { b.ato = 'para'; b.ta = sorte(0, 3); } return; }
  if (b.ato === 'limpa') { const l = b.i % 2 ? 1 : -1, u = U.uT.value; b.cabeca(0, -.3 + .1 * sin(u * 8), -.9 + .15 * sin(u * 10), 1.0 * l, .9 * l, .4 * l, .12 + .12 * sin(u * 13)); }
  else if (b.ato === 'fala') { const k = b.T0 - t, g = ss(0, .15, k) * (1 - ss(b.T0 - .2, b.T0, k)), o = max(0, sin(k * (sb ? 15 : 21))); b.cabeca(b.J.p[0] + .25 * g, b.J.p[1] + .25 * g, b.J.p[2] + .30 * g, 0, 0, 0, b.J.bico + (sb ? .30 : .42) * g * (.35 + .65 * o)); if (!sb) { A.inc = b.J.inc - .22 * g; A.lq = .5 * g; } if (b.vz) { b.vz = false; fala(b); } }
  else if (b.ato === 'asas') { b.abA = 1; b.am += (.65 - b.am) * vai(dt, 5); b.f += dt * b.J.bat * .55; b.cabeca(.3, .2, -.4); A.lq = .7; if (t < .5) { b.abA = 0; b.am *= 1 - vai(dt, 8); } }
  else { b.olha(dt, sb ? .8 : 1); const dj = hypot(p.x - jog.x, p.z - jog.z); if (dj < 13) { const a = ang(atan2(jog.x - p.x, jog.z - p.z) - b.dir); if (abs(a) < 2 && (b.i + floor(U.uT.value * .3)) % 3) { A.g1 = a * .45; A.gc = a * .55; A.p3 = b.J.p[2] - min(.7, max(0, p.y - jog.y - 1.5) * .10); } } } // olha para baixo, para quem chegou
  if (t < 0) { b.am = 0; if (noite()) { b.ato = 'dorme'; return; } const r = random(); b.ato = r < .40 ? 'para' : r < .62 ? 'limpa' : r < (sb ? .92 : .84) ? 'fala' : 'asas'; b.ta = b.T0 = b.ato === 'fala' ? (sb ? 2.1 : sorte(.6, 1.1)) : b.ato === 'asas' ? 1.7 : b.ato === 'limpa' ? sorte(2, 5) : sorte(1.2, 4.5); b.vz = b.ato === 'fala'; if (random() < .3) b.dr = b.pol.p[3] + b.pol.o.ry + sorte(-1.2, 1.2); }
}
function noChao(b, dt) {
  const p = b.p, A = b.A; b.dePe(); b.dir += cl(ang(b.dr - b.dir), -1, 1) * vai(dt, 9); b.ta -= dt; let v = 0;
  if (b.ato === 'pula') { v = b.J.anda; const x = p.x + sin(b.dir) * .4, z = p.z + cos(b.dir) * .4, h = chao(x, z); if (h < .9 || abs(h - p.y) > .4 || foraTroncos(_w.set(x, h, z), .12)) { v = 0; b.dr = b.dir + 1.4; } }
  else if (b.ato === 'bica') { const k = (b.T0 - b.ta) % .5 / .5, q = ss(0, .3, k) * (1 - ss(.42, .85, k)); A.inc = b.J.inc - .85 * q; b.cabeca(b.J.p[0] - .6 * q, b.J.p[1] - .5 * q, b.J.p[2] + .1 * q, 0, 0, 0, .15 * q); b.r.inc = b.r.p1 = b.r.p2 = 18; } else b.olha(dt, .9);
  b.anda(dt, v); const up = b.ps.L[0].up; A.y = up > 0 ? up * .02 : 0; b.r.y = 30;
  if (b.ta < 0) { b.r.inc = 5; b.r.p1 = b.r.p2 = 8; const r = random(); b.ato = r < .48 ? 'pula' : r < .78 ? 'bica' : 'para'; b.ta = b.T0 = b.ato === 'pula' ? sorte(.3, 1.1) : b.ato === 'bica' ? .5 * (1 + floor(random() * 3)) : sorte(.5, 1.8); if (b.ato === 'pula') b.dr = b.dir + sorte(-1.1, 1.1); }
}
BARULHO.push((p, r) => { for (const G of AVES.G) if (!G.some && G.est !== 'voa' && hypot(G.c.x - p.x, G.c.z - p.z) < r) { G.fuga = V3(p.x, p.y, p.z); G.tf = .08 + hypot(G.c.x - p.x, G.c.z - p.z) / 200 + random() * .3; } });

export function atualizaPassaros(dt, jog) {
  dt = min(dt, .06); for (const n in AVES.B) AVES.B[n].zera(); if (!LUGAR.aqui) return;
  for (const G of AVES.G) {
    if (G.some) { if ((G.ts -= dt) < 0) nasce(G, jog, false); continue; } const p0 = G.L[0].p, dj = hypot(p0.x - jog.x, p0.z - jog.z);
    if (dj > (G.n === 'sabia' ? 62 : 135) && !visto(p0, 3) || dj > 260) { G.some = true; G.ts = sorte(.5, 2); continue; }
    if (G.fuga && (G.tf -= dt) < 0) { if (G.est === 'galho' || G.est === 'chao') { for (const b of G.L) b.susto = 1; muda(G, jog, G.fuga); } G.fuga = null; }
    G.t -= dt; if (G.est === 'galho' || G.est === 'chao') { let foge = false; const corre = JOG.velo > 3 ? 1.35 : 1; for (const b of G.L) if (hypot(b.p.x - jog.x, b.p.z - jog.z, (b.p.y - jog.y - 1) * 1.15) < G.T.medo * corre) foge = true; if (foge) { for (const b of G.L) b.susto = 1; muda(G, jog, jog); if (G.est !== 'voa') G.t = 1; } else if (G.t < 0) { if (noite()) G.t = 9; else if (G.n === 'sabia' && G.est === 'galho' && random() < .75 && desce(G.L[0])) ; else { G.t = 4; muda(G, jog); } } }
    for (const b of G.L) { if (G.est === 'voa' && b.est !== 'voa' && b.at > 0 && (b.at -= dt) <= 0) parte(b, jog); if (b.est === 'voa') voa(b, dt, jog); else if (b.est === 'galho' && b.pol) { if (G.est === 'voa' && b.at > 0) { b.dePe(); b.A.inc -= .2; } else noGalho(b, dt, jog); } else if (b.est === 'chao') noChao(b, dt); b.quadro(dt); if (visto(b.p, 1.2)) b.desenha(AVES.B[G.n], b.tom, G.n === 'sabia' ? 0 : .004); }
  }
  for (const n in AVES.B) AVES.B[n].fecha();
}
/** outra ilha: as aves de lá nascem de novo nas árvores de lá */
export function largaPassaros() { for (const G of AVES.G) { G.some = true; G.ts = random() * 1.5; G.fuga = null; } }
export const PROVA_P = { nasce, muda, desce, senta, reserva, poleiros, arvores, acha, noPau };
