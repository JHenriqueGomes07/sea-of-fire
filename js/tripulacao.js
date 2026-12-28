// A tripulação do navio: cada marinheiro tem os seus serviços, anda pelo convés, pelas escadas e pelas salas, e espera a ordem do capitão.
// O chão por onde dá para andar foi medido antes (ferramentas/conves.sh -> modelos/conves.json); tudo aqui está nas medidas do navio (z para a proa, x para bombordo).
import { V3, THREE, U, dados, cru } from './nucleo.js';
import { NAVIO, PORTO, atraca, podeAtracar, encosta, lugarDoBerco } from './navio.js';
import { MAR, CASA } from './mundo.js';
import { ILHAS, ancora } from './mapa.js';
import { rumo } from './rumo.js';
import { desvia, espaco, EU } from './frota.js';
import { Gente, NOMES, tiraPovo } from './povo.js';
import { conversa, sai, PAPO } from './papo.js';
import { poeAcaoNavio, tiraAcao, dispara, MIRAS, aviso, ACAO, LEVA } from './acoes.js';
import { JOG } from './jogador.js';
import { CASCO_N, lutaNoMar } from './feras.js';
import { toca } from './som.js';
import { FICHAS } from './estaleiro.js';
const { sin, cos, min, max, abs, hypot, atan2, PI, random, floor } = Math, HP = PI / 2, sorte = (a, b) => a + random() * (b - a), volta = (a) => atan2(sin(a), cos(a));

// ---------------------------------------------------------------- o chão do navio: casas de 30 cm ligadas entre si
let J = null; const GR = {}; const C = .3;
/** passagens apertadas que a medida não ligou sozinha: dois pontos [x, altura, z] */
const APERTOS = { chalupa: [[[.9, 3.74, 4.5], [.6, 3.76, 4.8]]] };
export async function carregaConves() { J = await dados('conves'); }
export function grafo(id) {
  if (GR[id]) return GR[id]; const u = cru(J[id]); const b = new Int16Array(u.buffer), F = FICHAS[id], fim = F.casco[1] - 1.2, L = []; for (let i = 0; i < b.length; i += 3) if (b[i + 1] * C < fim) L.push([b[i], b[i + 1], b[i + 2] / 100]);
  const n = L.length, M = new Map(), k = (a, c) => a * 1000 + c; L.forEach((q, i) => { const e = M.get(k(q[0], q[1])); if (e) e.push(i); else M.set(k(q[0], q[1]), [i]); }); const viz = new Int32Array(n * 8).fill(-1), livre = new Uint8Array(n), em = (a, c, y, d = .37) => { const e = M.get(k(a, c)); if (e) for (const i of e) if (abs(L[i][2] - y) <= d) return i; return -1; }; const D = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let i = 0; i < n; i++) { const [a, c, y] = L[i]; D.forEach(([p, q], j) => { let v = em(a + p, c + q, y, j < 4 ? .37 : .5); if (j > 3 && v >= 0 && (em(a + p, c, y) < 0 || em(a, c + q, y) < 0)) v = -1; viz[i * 8 + j] = v; if (v >= 0) livre[i]++; }); }
  const G = GR[id] = { L, n, viz, livre, em, elos: new Map(), P: (i) => V3(L[i][0] * C, L[i][2], L[i][1] * C) };
  for (const [a, b] of APERTOS[id] || []) { const i = perto(G, ...a, .6), j = perto(G, ...b, .6); if (i >= 0 && j >= 0) for (const [p, q] of [[i, j], [j, i]]) { const e = G.elos.get(p) || []; e.push([q, .6, []]); G.elos.set(p, e); } }
  for (const [x0, x1, R] of F.rampas) { const x = (x0 + x1) / 2, a = R[0], z = R[R.length - 1], s = Math.sign(z[0] - a[0]), i = perto(G, x, a[1], a[0] - s * .3, 1.2), j = perto(G, x, z[1], z[0] + s * .3, 1.2); if (i >= 0 && j >= 0 && i !== j) { const d = G.P(i).distanceTo(G.P(j)) * 1.1; for (const [p, q] of [[i, j], [j, i]]) { const e = G.elos.get(p) || []; e.push([q, d, p === i ? [V3(x, a[1], a[0]), V3(x, z[1], z[0])] : [V3(x, z[1], z[0]), V3(x, a[1], a[0])]]); G.elos.set(p, e); } } }
  return G;
}
export function perto(G, x, y, z, lim = 3) { let m = -1, md = lim * lim; for (let i = 0; i < G.n; i++) { const q = G.L[i], dx = q[0] * C - x, dz = q[1] * C - z, dy = (q[2] - y) * 2.2, d = dx * dx + dz * dz + dy * dy; if (d < md) { md = d; m = i; } } return m; }
/** caminho mais curto entre dois pontos do navio, já alisado; null se não há */
export function rota(de, ate, id = NAVIO.id) {
  const G = grafo(id), a = perto(G, de.x, de.y, de.z), b = perto(G, ate.x, ate.y, ate.z); if (a < 0 || b < 0) return null; const n = G.n, g = new Float32Array(n).fill(1e9), f = new Float32Array(n), pai = new Int32Array(n).fill(-1), H = [a], pos = new Int32Array(n).fill(-1), [bx, bz] = G.L[b]; g[a] = 0; pos[a] = 0; const est = (i) => hypot(G.L[i][0] - bx, G.L[i][1] - bz) * C; f[a] = est(a);
  const sobe = (i) => { while (i) { const p = (i - 1) >> 1; if (f[H[p]] <= f[H[i]]) break; [H[p], H[i]] = [H[i], H[p]]; pos[H[p]] = p; pos[H[i]] = i; i = p; } }, desce = (i) => { for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < H.length && f[H[c]] < f[H[m]]) m = c; if (m === i) return; [H[m], H[i]] = [H[i], H[m]]; pos[H[m]] = m; pos[H[i]] = i; i = m; } };
  const ve = (i, v, d) => { const q = g[i] + d; if (q < g[v] - 1e-5) { g[v] = q; f[v] = q + est(v); pai[v] = i; if (pos[v] < 0) { pos[v] = H.length; H.push(v); } sobe(pos[v]); } }; let voltas = 0;
  while (H.length && voltas++ < 30000) { const i = H[0], u = H.pop(); pos[i] = -1; if (H.length) { H[0] = u; pos[u] = 0; desce(0); } if (i === b) break; for (let j = 0; j < 8; j++) { const v = G.viz[i * 8 + j]; if (v >= 0) ve(i, v, C * (j > 3 ? 1.414 : 1) * (G.livre[v] < 8 ? 1.5 : 1)); } const e = G.elos.get(i); if (e) for (const [v, d] of e) ve(i, v, d); }
  if (g[b] > 1e8) return null; const I = []; for (let i = b; i >= 0; i = pai[i]) I.unshift(i); const R = [], reto = (i, j) => { const p = G.L[i], q = G.L[j], m = Math.ceil(hypot(p[0] - q[0], p[1] - q[1]) * 2.2); for (let k = 1; k < m; k++) { const t = k / m, v = G.em(Math.round(p[0] + (q[0] - p[0]) * t), Math.round(p[1] + (q[1] - p[1]) * t), p[2] + (q[2] - p[2]) * t, .07); if (v < 0 || G.livre[v] < 5) return false; } return true; };
  let i = 0; while (i < I.length - 1) { const e = G.elos.get(I[i]), l = e && e.find((q) => q[0] === I[i + 1] && !Array.prototype.includes.call(G.viz.subarray(I[i] * 8, I[i] * 8 + 8), I[i + 1])); if (l) { R.push(...l[2].map((v) => { const c = v.clone(); c.rampa = true; return c; })); i++; R.push(G.P(I[i])); continue; } let j = min(I.length - 1, i + 40); while (j > i + 1 && !reto(I[i], I[j])) j--; i = j; R.push(G.P(I[i])); } return R;
}

// ---------------------------------------------------------------- serviços de cada navio: [jeito, x, z, altura do chão, para onde olha, medidas do jeito]
const POSTOS = {
  galeao: { varre: [[-2.0, .7, 3.87, .3], [2.1, 5.4, 3.87, 2.6], [1.5, -12.6, 7.35, -1.2], [-1.6, 11.4, 6.05, .4]], borda: [[4.70, 4.1, 3.87, HP, { y: 1.09, z: .52 }], [-4.70, 4.5, 3.87, -HP, { y: 1.09, z: .52 }], [3.90, -5.6, 6.53, HP, { y: 1.08, z: .52 }], [-3.90, -5.6, 6.53, -HP, { y: 1.08, z: .52 }]], vigia: [[1.15, 13.5, 6.08, .12]], cruza: [[-1.5, -4.9, 6.5, 0], [1.6, 0.4, 3.87, -.5], [2.3, -14.0, 7.55, -2.2]],
    esfrega: [[2.46, 1.95, 3.87, HP, { y: 1.00, z: .50 }], [-2.46, 6.37, 3.87, -HP, { y: 1.00, z: .50 }]], senta: [[-3.27, -11.5, 7.17, HP, { y: .53 }, [-2.6, -11.5]]], martela: [[-2.72, -2.62, 3.87, PI, { y: .96, z: .52 }]], puxa: [[-1.0, -.2, 3.87, PI], [1.0, 9.6, 6.05, .1]] },
  bergantim: { varre: [[0, 3.4, 2.9, .4], [.6, -2.6, 4.45, 2.8]], borda: [[2.52, 3.3, 2.90, HP, { y: .90, z: .52 }], [-2.52, 4.9, 2.78, -HP, { y: 1.02, z: .52 }], [-1.84, -2.0, 4.44, -HP, { y: .80, z: .52 }]], vigia: [[.6, 8.5, 4.22, .1]], cruza: [[-.6, 1.9, 2.93, .4], [-1.3, -3.9, 4.55, .6]], senta: [[1.55, -1.75, 4.45, -HP, { y: .46 }, [.9, -1.75]]], puxa: [[.5, 1.8, 2.93, PI]], martela: [[-2.55, 3.3, 2.90, -HP, { y: .88, z: .46 }]], esfrega: [] },
  chalupa: { varre: [[-1.3, -1.6, 2.04, .5]], borda: [], vigia: [[-.6, 5.1, 3.80, .1]], cruza: [[1.0, .9, 2.23, -2.4], [.6, -5.0, 2.35, .4]], senta: [], puxa: [[-.75, .2, 2.10, 1.9]], martela: [[-1.86, -.4, 2.05, -HP, { y: .58, z: .46 }]], esfrega: [] },
};
const DURA = { varre: [16, 30], borda: [18, 36], vigia: [26, 50], cruza: [12, 24], esfrega: [18, 32], senta: [34, 70], martela: [14, 26], puxa: [8, 14] };
const EQUIPE = { galeao: ['domingos', 'tico', 'ruivo', 'nina', 'anselmo'], bergantim: ['domingos', 'tico', 'ruivo', 'nina'], chalupa: ['tico', 'nina'] };
/** do que cada um gosta mais (o primeiro é onde começa) */
const GOSTO = { domingos: ['cruza', 'vigia', 'borda', 'puxa'], tico: ['varre', 'puxa', 'borda', 'vigia'], ruivo: ['esfrega', 'cruza', 'borda', 'puxa'], nina: ['martela', 'varre', 'cruza', 'borda'], anselmo: ['senta', 'borda', 'vigia', 'cruza'] };
export const TRIP = { L: [], on: false, fogo: false, vela: null, conserta: false, alerta: 0 };
let PO = [], tOla = -999, tPerigo = -999, tFogo = 0, bordoAnt = false;

const pt = (x, y, z) => { const G = grafo(NAVIO.id), i = perto(G, x, y, z, 1.6); return V3(x, i < 0 ? y : G.L[i][2], z); };
export function criaTripulacao() {
  tiraTripulacao(); const id = NAVIO.id; if (!J || !J[id]) return; const K = POSTOS[id]; PO = []; for (const k in K) for (const [x, z, y, dir, m, sai_] of K[k]) { const p = pt(x, y, z); PO.push({ k, p, dir, j: { k, ...m }, sai: sai_ ? pt(sai_[0], y, sai_[1]) : null, dono: null }); }
  for (const quem of EQUIPE[id]) { const q = PO.find((p) => !p.dono && p.k === GOSTO[quem][0]) || PO.find((p) => !p.dono) || PO[0], g = new Gente({ quem, pai: NAVIO.g, p: q.p, dir: q.dir, jeito: q.j, onde: 'navio' }), m = { g, quem, q, t: sorte(10, 30), ordem: null }; q.dono = m; g.base = q.dir; g.fecha_ = true; g.papo = () => fala(m); m.a = poeAcaoNavio({ nav: g.p, r: 1.9, longe: .55, txt: 'Falar com ' + NOMES[quem][0], gente: g, faz: g.papo }); g.bate = () => toca('gente', 'martelo', { p: g.lugarMundo(V3()), ref: 5, v: .8 }); TRIP.L.push(m); }
  TRIP.on = true; TRIP.fogo = TRIP.conserta = false; TRIP.vela = null; TRIP.alerta = 0; PIL.q = PIL.c = PIL.m = null; PIL.briga = false; bordoAnt = JOG.aBordo;
}
export function tiraTripulacao() { for (const m of TRIP.L) tiraAcao(m.a); TRIP.L.length = 0; TRIP.on = false; tiraPovo(NAVIO.g); }
const quem = (n) => TRIP.L.find((m) => m.quem === n), qualquer = (L) => { for (const n of L) { const m = quem(n); if (m) return m; } return TRIP.L[0]; };

/** manda um marinheiro para um lugar; ao chegar ele começa o jeito j */
function vai(m, q, vel, chegou) {
  const g = m.g; if (m.q && m.q.dono === m) m.q.dono = null; const de = m.q && m.q.sai && g.p.distanceTo(m.q.p) < .3 ? m.q.sai : null; m.q = q; q.dono = m; const alvo = q.sai || q.p, R = rota(de || g.p, alvo); if (!R) { q.dono = null; m.q = null; m.t = 3; return false; } const L = [...(de ? [de] : []), ...R]; L[L.length - 1] = alvo; if (q.sai) L.push(q.p); g.faz('nada'); m.t = 999; g.vai(L.map((v) => v.clone()), () => { g.base = q.dir; g.vira = q.dir; g.faz(q.j); const d = DURA[q.k] || [10, 20]; m.t = sorte(d[0], d[1]); if (chegou) chegou(m); }, vel || sorte(1.0, 1.25)); return true;
}
function folga(m) { const G = GOSTO[m.quem], L = PO.filter((q) => !q.dono && q !== m.q && G.includes(q.k)); if (!L.length) { m.t = 8; return; } L.sort((a, b) => (G.indexOf(a.k) + sorte(0, 3.2)) - (G.indexOf(b.k) + sorte(0, 3.2))); vai(m, L[0]); }
/** lugar do artilheiro atrás de um canhão */
const doCanhao = (c) => { const F = NAVIO.f; return pt(...(c.pe || [c.s * (c.x - F.carreta + F.atira), c.piso, c.z])); };
const _a = V3(), _b = V3(), _i = new THREE.Matrix4();
/** o inimigo mais perto que dá para acertar (lugar no mundo), ou null */
function inimigo(d = 190) { let m = null; for (const f of MIRAS) { const p = f(); if (!p) continue; const q = hypot(p.x - NAVIO.x, p.z - NAVIO.z); if (q < d) { d = q; m = p; } } return m; }

export function atualizaTripulacao(dt) {
  if (!TRIP.on) return; const N = NAVIO, t = U.uT.value, T = TRIP;
  // o capitão subiu a bordo: quem está mais perto cumprimenta
  if (JOG.aBordo && !bordoAnt && t - tOla > 45) { tOla = t; let b = null, bd = 16; for (const m of T.L) { if (m.ordem || m.g.d > bd) continue; bd = m.g.d; b = m; } if (b) depois(.9, () => { b.g.atento = 7; if (!b.g.caminho && b.g.jeito?.k !== 'senta') { b.g.vira = atan2(b.g.eu.x - b.g.p.x, b.g.eu.z - b.g.p.z); b.g.gesto('continencia', { de: .3, ate: 3.2 }); } b.g.diz('ola'); }); } bordoAnt = JOG.aBordo;
  // perigo no mar: alguém grita e todos correm para os canhões do lado certo
  const e = T.fogo || lutaNoMar() ? inimigo() : null; if (e && !N.atracado) { if (T.alerta <= 0 && t - tPerigo > 30) { tPerigo = t; const m = T.L[floor(random() * T.L.length)]; m.g.diz('perigo'); if (JOG.aBordo && !T.fogo) aviso('Inimigo perto! A tripulação está nos canhões, esperando a sua ordem de fogo.'); } T.alerta = 6; } else if (T.alerta > 0) { T.alerta -= dt; if (T.alerta <= 0) for (const m of T.L) if (m.can) { m.can = null; m.t = sorte(0, 4); } }
  if (e && T.alerta > 0) { _i.copy(N.g.matrixWorld).invert(); _a.copy(e).applyMatrix4(_i); const s = _a.x > 0 ? 1 : -1, L = N.canhoes.filter((c) => c.s === s).sort((a, b) => abs(a.z - _a.z) - abs(b.z - _a.z)); let i = 0; for (const m of T.L) { if (m.ordem || i >= L.length) continue; if (!m.can || m.can.s !== s) { const c = L.find((c) => !T.L.some((o) => o.can === c)); if (!c) continue; m.can = c; m.tc = 1e9; const q = { k: 'canhao', p: doCanhao(c), dir: s * HP, j: { k: 'nada' }, dono: null }; vai(m, q, 2.7, () => { m.tc = sorte(.4, 1.6); m.t = 999; if (m.quem === 'ruivo') m.g.diz('ja'); }); } i++; }
    if (T.fogo) { let pr = 0, al = 0; for (const m of T.L) if (m.can && !m.g.caminho) { pr++; if (abs(atan2(_a.z - m.can.z, abs(_a.x) - m.can.x)) <= .42) al++; } if (al || PIL.briga) tLado = min(tLado, 0); else if (pr && (tLado += dt) > 4) { tLado = -26; aviso('Os canhões não alcançam! Vire o navio de lado, ou dê a ordem “Combater”.'); } }
    if (T.fogo) for (const m of T.L) if (m.can && !m.g.caminho && !m.g.conv && (m.tc -= dt) < 0 && m.can.t <= 0) { const c = m.can, az = atan2(_a.z - c.z, abs(_a.x) - c.x); if (abs(az) > .42 || abs(_a.x) < 9) { m.tc = .5; continue; } m.tc = sorte(5, 7.5); m.g.gesto('interage', { de: .3, ate: 1.7, ritmo: 1.3 }); if (m.quem === 'ruivo' && t - tFogo > 9) { tFogo = t; m.g.diz('pronto'); } depois(.62, () => { const p = inimigo(); if (!p) return; const r = 1 + hypot(p.x - N.x, p.z - N.z) * .024; dispara(c, _b.set(p.x + sorte(-r, r), p.y + sorte(-r * .72, r), p.z + sorte(-r, r))); }); } }
  piloto(dt);
  // ordens em andamento
  if (T.vela !== null) { const v = N.vela, d = T.vela - v; N.vela = abs(d) < .01 ? T.vela : v + Math.sign(d) * min(abs(d), dt * .16); if (N.vela === T.vela) { const v1 = T.vela; T.vela = null; const m = v1 > .5 ? qualquer(['domingos', 'tico']) : qualquer(['tico', 'anselmo']); m.g.diz('pronto'); } }
  if (T.conserta) { CASCO_N.v = min(1, CASCO_N.v + dt * .022); if (CASCO_N.v >= .999) { T.conserta = false; const m = qualquer(['nina']); m.g.diz('pronto'); for (const o of T.L) if (o.ordem === 'conserta') { o.ordem = null; o.t = sorte(2, 5); } } }
  for (const m of T.L) { const g = m.g; if (g.conv || g.caminho) continue; if (m.ordem === 'velas' && T.vela === null) { m.ordem = null; m.t = sorte(1, 4); } if (m.ordem || m.can) continue; if ((m.t -= dt) < 0) folga(m); }
  for (let i = FILA.length - 1; i >= 0; i--) if ((FILA[i][0] -= dt) < 0) { const f = FILA[i][1]; FILA.splice(i, 1); f(); }
}
const FILA = [], depois = (t, f) => FILA.push([t, f]);

// ---------------------------------------------------------------- seguir a carta: um marinheiro pega o leme e leva o navio até a ilha marcada
let tLado = 0;
const PIL = { briga: false, q: null, c: null, m: null, fase: 0, pronto: false, a: 0, t: 0, tp: 0, s: 1, x: 0, z: 0 };
/** a ilha para onde a tripulação está levando o navio, ou null */
export const viagem = () => PIL.q;
/** por onde entrar e onde parar na ilha q, em lugar do mundo: vem do mar aberto e aponta a proa para a praia (na principal, para o cais) */
function porto(q) { if (!q.i) { const [bx, bz] = lugarDoBerco(0); return [bx + 14, q.raio + 125, bx + 8, bz + 24]; } const [x, z] = ancora(q), r = hypot(x, z) || 1, k = max(r + 70, q.raio + 110) / r; return [q.x + x * k, q.z + z * k, q.x + x, q.z + z]; }
function para() { const P = PIL, m = P.m; P.q = P.c = P.m = null; P.briga = false; if (m && m.ordem === 'leme') { m.ordem = null; m.t = sorte(.1, .6); } }
/** sente o fundo à frente e escolhe o caminho mais parecido com a que tenha água funda */
function tateia(a) { const N = NAVIO, L = N.vel > 5 ? [16, 34, 54] : [14, 30], f = (b) => { let q = 0; for (const d of L) q += encosta(N.x + sin(b) * d, N.z + cos(b) * d, b); return q; }; let m = a, mq = f(a); if (mq < .02) return a; for (let k = 1; k < 9; k++) for (const s of [PIL.s, -PIL.s]) { const b = a + s * k * .34, c = f(b); if (c < mq - .01) { mq = c; m = b; } if (c < .02) { PIL.s = s; return b; } } return m; }
/** gira a roda até a proa ficar no rumo PIL.a; devolve quanto falta */
function vira(dt) { const N = NAVIO, e = volta(PIL.a - N.dir), k = min(1, max(-1, N.giro * 1.8 - e * 1.7)); N.leme += min(dt * 1.1, max(-dt * 1.1, k - N.leme)); return e; }
/** na briga, quem está no leme põe o navio de lado para o inimigo, a uma boa distância de tiro */
function combate(dt) {
  const P = PIL, N = NAVIO, e = inimigo(520); if (!e) { if ((P.tp += dt) > 9) { const m = P.m; para(); N.leme = 0; aviso('Não há mais inimigo por perto. O leme é seu, capitão!'); if (m) m.g.diz('pronto'); } return; } P.tp = 0;
  if ((P.t -= dt) <= 0) { P.t = .2; const dx = e.x - N.x, dz = e.z - N.z, d = hypot(dx, dz), b = atan2(dx, dz), l = P.l || (P.l = abs(volta(b + HP - N.dir)) < abs(volta(b - HP - N.dir)) ? 1 : -1), k = min(1, max(-1, (d - 88) / 62)); if (abs(volta(b + l * HP - N.dir)) > 2.1) P.l = -l; if (d > 230) P.l = 0; let a = b + l * (HP - k * (d > 170 ? 1.25 : .4)); a = desvia(EU, EU.x + sin(a) * 260, EU.z + cos(a) * 260, 70) + espaco(EU, a) * .6; if (MAR.costa < 190) a = tateia(a); P.a = a; P.d = d; }
  const f = abs(vira(dt)), v = f > .9 ? .45 : P.d > 150 ? 1 : .66; if (TRIP.vela === null) N.vela += min(dt * .25, max(-dt * .25, v - N.vela));
}
function piloto(dt) {
  const P = PIL, N = NAVIO, q = P.q; if (!q && !P.briga) return; const x = EU.x, z = EU.z; if (hypot(x - P.x, z - P.z) > 70) return para(); P.x = x; P.z = z;
  if (JOG.modo === 'leme') { aviso('O leme é seu, capitão.'); return para(); } if (N.atracado || N.manobra) return para();
  if (hypot(JOG.p.x - N.x, JOG.p.z - N.z) > N.f.raio + 14) { TRIP.vela = 0; aviso('Você ficou para trás! A tripulação recolheu as velas e está esperando.'); return para(); }
  if (!P.pronto) return; if (P.briga) return combate(dt); const [ex, ez, fx, fz] = P.c, de = hypot(ex - x, ez - z), df = hypot(fx - x, fz - z); if (!P.fase && (de < 70 || df < 110)) P.fase = 1;
  if ((P.t -= dt) <= 0) { P.t = .22; let a = P.fase ? desvia(EU, fx, fz, 20, q.i) : desvia(EU, ex, ez, 72); a += espaco(EU, a); if (!P.fase && CASA && abs(N.x - PORTO.x) < 26 && N.z > -10 && N.z < 98) a = 0; else if (MAR.costa < 190) a = tateia(a); P.a = a; }
  const e = vira(dt);
  let v = abs(e) > .9 ? .42 : 1; if (P.fase) { P.tp += dt; v = min(v, df > 90 ? 1 : df > 45 ? .72 : .5); if (q.i && df < N.vel / (N.f.acel * 1.375) + 4) P.fase = 2; if (P.fase === 2 || P.tp > 170) v = 0; } if (TRIP.vela === null) N.vela += min(dt * .2, max(-dt * .2, v - N.vela));
  if (P.fase && !q.i && podeAtracar()) { atraca(); aviso('Chegamos em casa! A tripulação está encostando no cais.'); const m = P.m; para(); if (m) m.g.diz('pronto'); return; }
  if (v === 0 && P.fase && N.vel < .6) { N.leme = 0; aviso(P.fase === 2 ? `Chegamos: ${q.n}! O navio está ancorado.` : 'Daqui em diante o leme é seu, capitão: o fundo é raso.'); const m = P.m; para(); if (m) m.g.diz('pronto'); }
}

// ---------------------------------------------------------------- ordens
const LADOS = { galeao: [[-1.0, -.2, 3.87, PI], [1.1, -.2, 3.87, PI], [1.0, 9.6, 6.05, .1]], bergantim: [[.5, 1.8, 2.93, PI], [-.5, 1.8, 2.93, PI]], chalupa: [[-.75, .2, 2.1, 1.9]] };
function mexeVelas(v) { TRIP.vela = v; const D = LADOS[NAVIO.id]; let i = 0; for (const n of ['tico', 'anselmo', 'domingos', 'nina']) { const m = quem(n); if (!m || i >= D.length || m.ordem) continue; const [x, z, y, dir] = D[i++]; m.ordem = 'velas'; if (!vai(m, { k: 'puxa', p: pt(x, y, z), dir, j: { k: 'puxa' }, dono: null }, 2.5)) m.ordem = null; } }
const responde = (L, k, g) => { const m = g ? TRIP.L.find((o) => o.g === g) : null, q = m || qualquer(L); q.g.atento = 5; q.g.diz(k); };
/** um marinheiro assume o leme (se o capitão está nele, dá lugar): devolve se o navio saiu do cais agora, ou null se ninguém pode */
function assume(g, k, quer) {
  const N = NAVIO, m = quem('domingos') || quem('anselmo') || quem('tico'); if (!m) return null; para(); if (JOG.modo === 'leme' && ACAO.sair) { ACAO.sair(); const [x, y, z] = N.f.leme; JOG.p.copy(N.g.localToWorld(_b.set(x + 1.15, y + .05, z - .15))); }
  const saiu = N.atracado; if (saiu) { N.atracado = false; JOG.som('zarpa'); } Object.assign(PIL, { m, fase: 0, pronto: false, t: 0, tp: 0, a: N.dir, x: EU.x, z: EU.z }, quer); responde(['domingos', 'tico'], k, g); if (m.can) m.can = null; m.ordem = 'leme';
  const [lx, ly] = N.f.leme, [, ry, rz] = N.f.roda, pp = pt(lx, ly, rz - .55), anda = () => { PIL.pronto = true; }; if (!vai(m, { k: 'leme', p: pp, dir: 0, j: { k: 'leme', y: ry - pp.y, z: .55 }, dono: null }, 2.4, (o) => { anda(); o.t = 999; })) anda(); depois(quer.briga ? 7 : 14, anda); return saiu;
}
const ORDENS = {
  segue(g) { const r = rumo(), q = r === null ? null : ILHAS[r]; if (!q) return; const saiu = assume(g, 'sim', { q, c: porto(q) }); if (saiu === null) return;
    mexeVelas(saiu ? .7 : max(.6, NAVIO.vela)); const min_ = Math.round(hypot(PIL.c[0] - EU.x, PIL.c[1] - EU.z) / 840); aviso(`Rumo a ${q.n}! ` + (min_ > 1 ? `São uns ${min_} minutos de viagem.` : 'A viagem é curta.')); },
  combate(g) { if (assume(g, 'perigo', { briga: true, l: 0, d: 200 }) === null) return; TRIP.fogo = true; mexeVelas(max(.7, NAVIO.vela)); aviso('Às armas! A tripulação põe o navio de lado e atira à vontade.'); },
  larga(g) { para(); NAVIO.leme = 0; responde(['domingos', 'tico'], 'sim', g); aviso('O leme é seu, capitão. A tripulação continua nos canhões.'); },
  para(g) { para(); responde(['domingos', 'tico'], 'sim', g); JOG.som('vela'); mexeVelas(0); aviso('A tripulação recolheu as velas. O navio está parando.'); },
  zarpa(g) { responde(['domingos', 'tico'], 'sim', g); JOG.som('zarpa'); NAVIO.atracado = false; depois(1.6, () => { const m = quem('domingos'); if (m) m.g.diz('ja'); }); mexeVelas(1); aviso('A tripulação levantou a âncora e está soltando as velas. O leme é seu!'); },
  solta(g) { responde(['tico', 'domingos'], g && quem('tico')?.g === g ? 'ja' : 'sim', g); JOG.som('vela'); mexeVelas(1); },
  recolhe(g) { responde(['anselmo', 'domingos', 'tico'], 'sim', g); JOG.som('vela'); mexeVelas(0); },
  atraca(g) { responde(['domingos', 'tico'], 'sim', g); atraca(); aviso('Atracando… a tripulação cuida das cordas.'); },
  fogo(g) { TRIP.fogo = true; responde(['ruivo', 'domingos', 'nina'], quem('ruivo') && (!g || quem('ruivo').g === g) ? 'ja' : 'sim', g); aviso('Fogo à vontade: a tripulação atira em quem atacar o navio.'); },
  cessa(g) { TRIP.fogo = false; responde(['ruivo', 'domingos', 'tico'], 'sim', g); aviso('A tripulação parou de atirar e só atira com a sua ordem.'); },
  conserta(g) { TRIP.conserta = true; responde(['nina', 'tico'], 'sim', g); const c = NAVIO.id, onde = POSTOS[c].martela[0]; for (const n of ['nina', 'tico']) { const m = quem(n); if (!m) continue; const s = n === 'nina' ? 1 : -1, [x, z, y, dir, md] = onde; m.ordem = 'conserta'; if (!vai(m, { k: 'martela', p: pt(x * s, y, z), dir: dir * s, j: { k: 'martela', ...md }, dono: null }, 2.5)) m.ordem = null; } },
};
function paginaOrdens(g, volta_) {
  const N = NAVIO, faz = (k) => () => { sai(); ORDENS[k](g); return null; }, casco = Math.round(CASCO_N.v * 100), op = [], perigo = !N.atracado && !N.manobra && inimigo(420);
  if (PIL.briga) op.push({ t: 'Deixar o leme comigo', nota: 'A tripulação larga o leme e continua nos canhões.', faz: faz('larga') }); else if (perigo) op.push({ t: 'Combater', nota: 'Um marinheiro pega o leme, põe o navio de lado, e os outros atiram.', faz: faz('combate') });
  if (LEVA.preso()) op.push({ t: 'Soltar os arpéus', nota: 'Os seus homens voltam, e os dois navios se separam.', faz: () => { sai(); LEVA.soltar(); return null; } }); else if (N.atracado) op.push({ t: 'Levantar a âncora', nota: 'O navio sai do cais e as velas são soltas.', faz: faz('zarpa') }); else if (!N.manobra) { op.push(N.vela < .5 || TRIP.vela === 0 ? { t: 'Soltar as velas', nota: 'O navio ganha velocidade.', faz: faz('solta') } : { t: 'Recolher as velas', nota: 'O navio perde velocidade até parar.', faz: faz('recolhe') }); if (podeAtracar()) op.push({ t: 'Atracar no cais', nota: 'A tripulação encosta o navio e amarra as cordas.', faz: faz('atraca') }); }
  if (!N.manobra && !N.amarra) { const r = rumo(), q = r === null ? null : ILHAS[r]; op.push(PIL.q ? { t: 'Parar a viagem', nota: `A tripulação está levando o navio para ${PIL.q.n}.`, faz: faz('para') } : q ? { t: `Seguir para ${q.n}`, nota: 'A tripulação leva o navio até a ilha marcada na carta.', faz: faz('segue') } : { t: 'Seguir a carta', nota: 'Marque uma ilha na carta, e a tripulação leva o navio até lá.', faz: () => ({ ...paginaOrdens(g, volta_), fala: 'Abra a carta e marque uma ilha primeiro, capitão.' }) }); }
  op.push(TRIP.fogo ? { t: 'Cessar fogo', nota: 'Os canhões só atiram com nova ordem.', faz: faz('cessa') } : { t: 'Fogo à vontade', nota: 'Os canhões atiram em quem atacar o navio.', faz: faz('fogo') }); if (casco < 98) op.push(TRIP.conserta ? { t: 'Conserto em andamento', nota: `O casco está em ${casco} de 100.`, valor: '…', faz: () => paginaOrdens(g, volta_) } : { t: 'Consertar o casco', nota: `O casco está em ${casco} de 100. Dá para consertar em alto-mar.`, faz: faz('conserta') });
  op.push(volta_ ? { t: 'Voltar', faz: volta_ } : { t: 'Descansar', nota: 'Nenhuma ordem por agora.', faz: () => sai() }); return { fala: g ? 'O que vai ser, capitão?' : 'A tripulação espera a sua ordem.', volta: volta_, op };
}
const SABE = { tico: 'Que vento bom, capitão! Com o vento nas costas, este navio voa.', ruivo: 'Tô com fome de briga. É só mandar abrir fogo que eu cuido dos canhões.', anselmo: 'Esse mar eu conheço. Quando as gaivotas somem de repente, tem coisa grande embaixo.', domingos: 'Terra à vista! Marque uma ilha na carta e a bússola mostra o rumo.', nina: 'Tudo certo por aqui. Se o casco apanhar, me chame: eu remendo em alto-mar.' };
const OLA = { tico: 'Às ordens, capitão!', ruivo: 'Fala, capitão.', anselmo: 'Diga, meu capitão.', domingos: 'Às suas ordens, capitão.', nina: 'Qual é a ordem, capitão?' };
/** conversa com um marinheiro */
function fala(m) { const g = m.g, ini = () => ({ fala: OLA[m.quem], op: [{ t: 'Dar uma ordem', faz: () => paginaOrdens(g, ini) }, { t: 'Conversar', faz: () => ({ ...ini(), fala: SABE[m.quem], voz: 'papo' }) }, { t: 'Pode continuar', faz: () => { g.diz('sim'); return sai(); } }] }); conversa(g, { nome: NOMES[m.quem][0], oficio: NOMES[m.quem][1], inicio: () => ({ ...ini(), voz: 'ola' }) }); }
/** o botão de ordens: fala com quem está perto ou, de longe, com todos */
export function ordens() { if (!JOG.aBordo || !TRIP.on || PAPO.on) return; const m = TRIP.L.filter((o) => !o.g.caminho && !o.can).sort((a, b) => a.g.d - b.g.d)[0]; if (m && m.g.d < 3.4 && JOG.modo === 'chao') { const g = m.g; return conversa(g, { nome: NOMES[m.quem][0], oficio: NOMES[m.quem][1], inicio: () => ({ ...paginaOrdens(g, null), voz: 'ola' }) }); } conversa(null, { nome: 'Tripulação', oficio: `${TRIP.L.length} marujos a bordo`, inicio: () => paginaOrdens(null, null) }); }
/** para as provas no estúdio */
export const postos = () => PO;
export const manda = (k) => ORDENS[k](null);
