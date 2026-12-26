// O corpo das aves: a partir de poucas medidas (asa aberta, batida, pescoço, pés...) calcula a posição de cada osso e de cada pena.
import { nova, mul, giraEm, grava, ponto } from './bicho.js';
import { V3 } from './nucleo.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, sqrt, acos } = Math, RAD = PI / 180, mi = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const M = Array.from({ length: 14 }, nova), T = Array.from({ length: 6 }, nova), _v = V3();
/** uma pose nova, parada no ar de asa aberta */
export const poseNova = () => ({ inc: 0, rol: 0, y: 0, p1: 0, p2: 0, p3: 0, g1: 0, gc: 0, rc: 0, bico: 0, e: [1, 1], f1: [0, 0], f2: [0, 0], f3: 0, tw: [0, 0], va: 0, lq: 0, rp: 0, ry: 0, solta: 0, rec: 1, pes: [[0, 0, 0], [0, 0, 0]], dd: [0, 0] });
/** quanto cada pena abre, calculado uma vez por espécie */
function prepara(E) { const m = E.meta, d = m.dob, ix = E.ix, H = E.H; return (E.asa = { fecho: Object.entries(m.fecho || {}).map(([n, v]) => ({ e: ix[n], d: ix[n.slice(0, -2) + '_d'], m: Float64Array.from(v) })), S: m.S, E: m.E, W: m.W, t: m.ang.map((a) => a * RAD), f: d.ang.map((a) => a * RAD), L1: hypot(m.E[0] - m.S[0], m.E[2] - m.S[2]), L2: hypot(m.W[0] - m.E[0], m.W[2] - m.E[2]), rola: d.rola * RAD, guina: d.guina * RAD, dx: d.dx, dy: d.dy, dz: d.dz || 0, inc: (d.inc || 0) * RAD, lados: ['_e', '_d'].map((s) => ({ o: ix['ombro' + s], u: ix['umero' + s], l: ix['ulna' + s], h: ix['mao' + s], m: ix['membrana' + s], p: m.penas.map((_, i) => ix[nomePena(m, i) + s]) })), penas: m.penas.map((p, i) => { const b = ix[nomePena(m, i) + '_e'] * 3; return { o: p.o, a: p.a * RAD, f: p.f * RAD, b: [H[b], H[b + 1], H[b + 2]] }; }), rabo: ['_e', '_d'].map((s) => Array.from({ length: m.rabo.n }, (_, i) => ix['r' + i + s])), pe: ['_e', '_d'].map((s) => [ix['tibia' + s], ix['tarso' + s], ix['pe' + s]]), l1: hypot(m.pe.t[1] - m.pe.q[1], m.pe.t[2] - m.pe.q[2]), l2: hypot(m.pe.c[1] - m.pe.t[1], m.pe.c[2] - m.pe.t[2]) }); }
function nomePena(m, i) { if (!m.nomes) { const c = { mao: 0, ulna: 0, umero: 0 }, l = { mao: 'p', ulna: 's', umero: 't' }; m.nomes = m.penas.map((p) => l[p.o] + (++c[p.o])); } return m.nomes[i]; }
const eixoX = (o, g, H, i, dx, dy, dz) => giraEm(o, 1, 0, 0, g, H[i * 3], H[i * 3 + 1], H[i * 3 + 2], dx, dy, dz);
const plano = (o, d, bx, bz, nx, nz) => { const c = cos(d), s = sin(d); o[0] = c; o[1] = 0; o[2] = -s; o[4] = 0; o[5] = 1; o[6] = 0; o[8] = s; o[9] = 0; o[10] = c; o[3] = nx - (c * bx - s * bz); o[7] = 0; o[11] = nz - (s * bx + c * bz); return o; }; // gira d no plano da asa e leva o ponto (bx,bz) para (nx,nz)
const MIST = { k: 0, B: null, l: [0, 0] };
/** escreve a pena da asa que se abre; perto do fim do fecho, junta com o lugar dela deitada no corpo (já escrito na linha) */
function mistura(i, x, esp, w) { const { B, k } = MIST; if (w < .001) return grava(B, k, i, x, esp); const D = B.D, o = (k * B.N + i) * 12, s = esp ? -1 : 1; for (let c = 0; c < 12; c++) { const g = c === 1 || c === 2 || c === 3 || c === 4 || c === 8 ? s : 1; D[o + c] = D[o + c] * w + x[c] * g * (1 - w); } }
/** escreve todos os ossos da ave na linha k do bando B */
export function poseAve(B, k, P) {
  const E = B.E, A = E.asa || prepara(E), H = E.H, ix = E.ix, m = E.meta, C = M[0];
  giraEm(C, 1, 0, 0, -P.inc, 0, 0, 0, 0, P.y, 0); if (P.rol) mul(C, C, giraEm(T[0], 0, 0, 1, P.rol, 0, 0, 0)); grava(B, k, ix.corpo, C);
  // pescoço e cabeça
  let a = C; const pesc = [['pesc1', P.p1, P.g1 * .4], ['pesc2', P.p2, P.g1 * .6], ['cabeca', P.p3, P.gc]];
  for (let i = 0; i < 3; i++) { const [n, p, g] = pesc[i], j = ix[n], o = M[1 + i]; eixoX(T[0], -p, H, j); if (g) mul(T[0], giraEm(T[1], 0, 1, 0, g, H[j * 3], H[j * 3 + 1], H[j * 3 + 2]), T[0]); if (i === 2 && P.rc) mul(T[0], T[0], giraEm(T[1], 0, 0, 1, P.rc, H[j * 3], H[j * 3 + 1], H[j * 3 + 2])); mul(o, a, T[0]); grava(B, k, j, o); a = o; }
  mul(M[4], a, eixoX(T[0], P.bico, H, ix.bico)); grava(B, k, ix.bico, M[4]); P.mCabeca = a;
  // rabo
  { const j = ix.rabo, r = M[5]; eixoX(T[0], -P.rp, H, j); if (P.ry) mul(T[0], T[0], giraEm(T[1], 0, 0, 1, P.ry, H[j * 3], H[j * 3 + 1], H[j * 3 + 2])); mul(r, C, T[0]); grava(B, k, j, r); const q = m.rabo; for (let i = 0; i < q.n; i++) for (let l = 0; l < 2; l++) { const b = A.rabo[l][i], s = l ? -1 : 1; mul(T[2], r, giraEm(T[1], 0, 1, 0, -s * (i + .5) * (q.abre - q.leque) * RAD * P.lq, H[b * 3], H[b * 3 + 1], H[b * 3 + 2])); grava(B, k, b, T[2]); } }
  // asas
  const igual = P.e[0] === P.e[1] && P.f1[0] === P.f1[1] && P.f2[0] === P.f2[1] && P.tw[0] === P.tw[1];
  for (let l = 0; l < 2; l++) if (P.e[l] < .35) { const X = M[10], Y = M[11]; let Cc = C; if (l) { Cc = X; Cc.set(C); Cc[1] = -C[1]; Cc[2] = -C[2]; Cc[3] = -C[3]; Cc[4] = -C[4]; Cc[8] = -C[8]; } if (P.f1[l]) { mul(Y, Cc, giraEm(T[2], 0, 0, 1, P.f1[l] * .35, A.S[0], A.S[1], A.S[2])); Cc = Y; } for (const f of A.fecho) grava(B, k, l ? f.d : f.e, mul(T[5], Cc, f.m), l === 1); }
  const mist = [1 - ss(.03, .35, P.e[0]), 1 - ss(.03, .35, P.e[1])]; MIST.k = k; MIST.B = B;
  for (let l = 0; l < 2; l++) {
    if (mist[l] >= .999) continue; if (l && igual) break; MIST.l[0] = mist[l]; MIST.l[1] = mist[1]; const L = A.lados, e = P.e[l], q = 1 - ss(.12, .62, e), esp = l === 1;
    // corpo visto do lado certo (o direito é o espelho do esquerdo)
    let Cc = C; if (esp) { Cc = T[3]; Cc.set(C); Cc[1] = -C[1]; Cc[2] = -C[2]; Cc[3] = -C[3]; Cc[4] = -C[4]; Cc[8] = -C[8]; }
    const [sx, sy, sz] = A.S, psi = P.f1[l] * (1 - q) + (A.rola + P.f1[l] * .35) * q, O = M[6]; giraEm(T[0], 1, 0, 0, P.tw[l] * (1 - q) + A.inc * q, sx, sy, sz); mul(T[1], giraEm(T[2], 0, 0, 1, psi, sx, sy, sz), T[0]); mul(T[0], giraEm(T[2], 0, 1, 0, (A.guina * q) + P.va * (1 - q), sx, sy, sz, A.dx * q, A.dy * q, A.dz * q), T[1]); mul(O, Cc, T[0]);
    const t1 = mi(A.f[0], A.t[0], e), t2 = mi(A.f[1], A.t[1], e), t3 = mi(A.f[2], A.t[2], e), ex = sx + A.L1 * cos(t1), ez = sz + A.L1 * sin(t1), wx = ex + A.L2 * cos(t2), wz = ez + A.L2 * sin(t2), d1 = t1 - A.t[0], d2 = t2 - A.t[1], d3 = t3 - A.t[2], O2 = M[7], O3 = M[8];
    mul(O2, O, giraEm(T[0], 0, 0, 1, P.f3 * (1 - q), ex, sy, ez)); mul(O3, O2, giraEm(T[0], 0, 0, 1, P.f2[l] * (1 - q), wx, sy, wz));
    const poe = (i, x) => { mistura(L[l][i] ?? i, x, esp, MIST.l[0]); if (igual) mistura(L[1][i] ?? i, espelha(x), true, MIST.l[0]); };
    if (igual) espelho(C); const R1 = T[4]; poe('o', O); mul(R1, O, plano(T[0], d1, sx, sz, sx, sz)); poe('u', R1); mul(R1, O2, plano(T[0], d2, A.E[0], A.E[2], ex, ez)); poe('l', R1); mul(R1, O3, plano(T[0], d3, A.W[0], A.W[2], wx, wz)); poe('h', R1); T[0].fill(0); T[0][0] = T[0][5] = T[0][10] = 1; T[0][3] = wx - A.W[0]; T[0][11] = wz - A.W[2]; mul(R1, O2, T[0]); poe('m', R1);
    const pp = L[l].p, pd = L[1].p, c1 = cos(d1), s1 = sin(d1), c2 = cos(d2), s2 = sin(d2), c3 = cos(d3), s3 = sin(d3);
    for (let i = 0; i < A.penas.length; i++) {
      const p = A.penas[i], b = p.b; let X, nx, nz; if (p.o === 'mao') { X = O3; const x = b[0] - A.W[0], z = b[2] - A.W[2]; nx = wx + c3 * x - s3 * z; nz = wz + s3 * x + c3 * z; } else if (p.o === 'ulna') { X = O2; const x = b[0] - A.E[0], z = b[2] - A.E[2]; nx = ex + c2 * x - s2 * z; nz = ez + s2 * x + c2 * z; } else { X = O; const x = b[0] - sx, z = b[2] - sz; nx = sx + c1 * x - s1 * z; nz = sz + s1 * x + c1 * z; }
      mul(R1, X, plano(T[0], mi(p.f, p.a, e) - p.a, b[0], b[2], nx, nz)); mistura(pp[i], R1, esp, MIST.l[0]); if (igual) mistura(pd[i], espelha(R1), true, MIST.l[0]);
    }
  }
  // pernas
  const q = m.pe.q, t = m.pe.t, c = m.pe.c, gT = atan2(t[2] - q[2], t[1] - q[1]), gC = atan2(c[2] - t[2], c[1] - t[1]);
  for (let l = 0; l < 2; l++) {
    const s = l ? -1 : 1, F = P.pes[l], r = P.rec; ponto(C, q[0] * s, q[1], q[2], _v); const qx = _v.x, qy = _v.y, qz = _v.z; let fx = F[0], fy = F[1], fz = F[2], dd = P.dd[l];
    if (r > 0) { ponto(C, c[0] * s * .8, q[1] - A.l1 * .55, q[2] - A.l1 * .4 - A.l2 * .95, _v); fx = mi(fx, _v.x, r); fy = mi(fy, _v.y, r); fz = mi(fz, _v.z, r); dd = mi(dd, 2.4 - P.inc, r); }
    let dy = fy - qy, dz = fz - qz, d = hypot(dy, dz) || 1e-6; const lim = (A.l1 + A.l2) * .995, dm = min(lim, max(abs(A.l1 - A.l2) * 1.05, d)), u = atan2(dz, dy), h = acos(max(-1, min(1, (A.l1 * A.l1 + dm * dm - A.l2 * A.l2) / (2 * A.l1 * dm)))), ga = u + h, ay = qy + A.l1 * cos(ga), az = qz + A.l1 * sin(ga); // o tornozelo dobra para trás
    const py = qy + dm * cos(u), pz = qz + dm * sin(u), gb = atan2(pz - az, py - ay), kx = (fx - c[0] * s), O = M[9];
    poeX(O, ga - gT, q[1], q[2], qy, qz, qx - q[0] * s); grava(B, k, A.pe[l][0], O); poeX(O, gb - gC, t[1], t[2], ay, az, mi(qx - q[0] * s, kx, .5)); grava(B, k, A.pe[l][1], O); poeX(O, dd, c[1], c[2], py, pz, kx); grava(B, k, A.pe[l][2], O);
  }
}
const poeX = (o, g, y0, z0, y1, z1, dx) => { const c = cos(g), s = sin(g); o[0] = 1; o[1] = o[2] = o[4] = o[8] = 0; o[5] = c; o[6] = -s; o[9] = s; o[10] = c; o[3] = dx; o[7] = y1 - (c * y0 - s * z0); o[11] = z1 - (s * y0 + c * z0); };
// o lado direito, quando as duas asas fazem o mesmo: o corpo pode estar tombado, então desfaz o corpo, espelha e refaz
const Ci = nova(), Cm = nova(), Eq = nova(), Es = nova();
function espelho(C) { // Eq = corpo espelhado x inverso do corpo
  const r = C; Ci[0] = r[0]; Ci[1] = r[4]; Ci[2] = r[8]; Ci[4] = r[1]; Ci[5] = r[5]; Ci[6] = r[9]; Ci[8] = r[2]; Ci[9] = r[6]; Ci[10] = r[10]; Ci[3] = -(Ci[0] * r[3] + Ci[1] * r[7] + Ci[2] * r[11]); Ci[7] = -(Ci[4] * r[3] + Ci[5] * r[7] + Ci[6] * r[11]); Ci[11] = -(Ci[8] * r[3] + Ci[9] * r[7] + Ci[10] * r[11]);
  Cm.set(C); Cm[1] = -C[1]; Cm[2] = -C[2]; Cm[3] = -C[3]; Cm[4] = -C[4]; Cm[8] = -C[8]; mul(Eq, Cm, Ci);
}
const espelha = (m) => mul(Es, Eq, m);
