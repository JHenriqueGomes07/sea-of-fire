// O corpo dos bichos de quatro patas: pernas que pisam de verdade (cada casco fica onde pisou), pescoço, cabeça, queixo, orelhas e rabo.
import { nova, mul, giraEm, grava, ponto } from './bicho.js';
import { V3 } from './nucleo.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, sqrt, acos } = Math, mi = (a, b, k) => a + (b - a) * k;
const M = Array.from({ length: 12 }, nova), T = Array.from({ length: 4 }, nova), _v = V3();
/** pose parada em pé. pes: [dianteira esq., dianteira dir., traseira esq., traseira dir.] = [x,y,z] do casco; dob: quanto cada perna dobra; dd: ponta do casco */
export const poseQuadNova = () => ({ y: 0, z: 0, inc: 0, rol: 0, g: 0, p1: 0, p2: 0, p3: 0, g1: 0, g2: 0, g3: 0, r3: 0, q: 0, ql: 0, or: [0, 0], og: [0, 0], rx: [0, 0, 0, 0, 0], rz: [0, 0, 0, 0, 0], pes: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], dob: [0, 0, 0, 0], dd: [0, 0, 0, 0] });
function prepara(E) {
  const H = E.H, ix = E.ix, h = (n) => [H[ix[n] * 3], H[ix[n] * 3 + 1], H[ix[n] * 3 + 2]], d = (a, b) => hypot(a[1] - b[1], a[2] - b[2]), g = (a, b) => atan2(b[2] - a[2], b[1] - a[1]);
  const L = ['f', 't'].map((n) => { const J = [0, 1, 2, 3].map((i) => h(n + i + '_e')), l1 = d(J[0], J[1]), l2 = d(J[1], J[2]), l3 = d(J[2], J[3]); return { J, l1, l2, l3, s: d(J[1], J[3]), a: [g(J[0], J[1]), g(J[1], J[2]), g(J[2], J[3])], s1: n === 'f' ? 1 : -1, s2: n === 'f' ? -1 : 1 }; });
  E.quad = { L, pe: ['f', 't'].flatMap((n) => ['_e', '_d'].map((s) => [0, 1, 2, 3].map((i) => ix[n + i + s]))), rabo: E.meta.rabo, pes0: ['f', 't'].flatMap((n) => { const p = h(n + '3_e'); return [[p[0], 0, p[2]], [-p[0], 0, p[2]]]; }) }; return E.quad;
}
/** onde ficam os cascos com o bicho parado */
export const cascos = (E) => (E.quad || prepara(E)).pes0;
const poeX = (o, g, y0, z0, y1, z1, dx) => { const c = cos(g), s = sin(g); o[0] = 1; o[1] = o[2] = o[4] = o[8] = 0; o[5] = c; o[6] = -s; o[9] = s; o[10] = c; o[3] = dx; o[7] = y1 - (c * y0 - s * z0); o[11] = z1 - (s * y0 + c * z0); };
const gira = (o, a, H, i, x, y, z) => { const px = H[i * 3], py = H[i * 3 + 1], pz = H[i * 3 + 2]; giraEm(T[0], 1, 0, 0, x, px, py, pz); if (z) { mul(T[0], giraEm(T[1], 0, 0, 1, z, px, py, pz), T[0]); } if (y) { mul(T[0], giraEm(T[1], 0, 1, 0, y, px, py, pz), T[0]); } return mul(o, a, T[0]); };
export function poseQuad(B, k, P) {
  const E = B.E, A = E.quad || prepara(E), H = E.H, ix = E.ix, C = M[0], c0 = ix.corpo * 3; giraEm(C, 1, 0, 0, -P.inc, 0, H[c0 + 1], H[c0 + 2], 0, P.y, P.z); if (P.rol) mul(C, C, giraEm(T[0], 0, 0, 1, P.rol, 0, H[c0 + 1], H[c0 + 2])); grava(B, k, ix.corpo, C);
  const F = gira(M[1], C, H, ix.peito, 0, P.g, 0); grava(B, k, ix.peito, F); const n1 = gira(M[2], F, H, ix.pesc1, -P.p1, P.g1, 0); grava(B, k, ix.pesc1, n1); const n2 = gira(M[3], n1, H, ix.pesc2, -P.p2, P.g2, 0); grava(B, k, ix.pesc2, n2); const cb = gira(M[4], n2, H, ix.cabeca, -P.p3, P.g3, P.r3); grava(B, k, ix.cabeca, cb); P.mCabeca = cb;
  grava(B, k, ix.queixo, gira(M[5], cb, H, ix.queixo, P.q, P.ql, 0)); for (let l = 0; l < 2; l++) { const n = l ? ix.orelha_d : ix.orelha_e, s = l ? -1 : 1; grava(B, k, n, gira(M[5], cb, H, n, 0, P.og[l] * s, P.or[l] * s)); }
  let a = C; for (let i = 0; i < A.rabo; i++) { const n = ix['rabo' + (i + 1)], o = M[6 + (i & 1)]; gira(o, a, H, n, P.rx[i], 0, P.rz[i]); grava(B, k, n, o); a = o; }
  for (let j = 0; j < 4; j++) {
    const L = A.L[j >> 1], s = j & 1 ? -1 : 1, J = L.J, f = P.pes[j], D = P.dob[j], dd = P.dd[j], O = M[8]; ponto(j < 2 ? F : C, J[0][0] * s, J[0][1], J[0][2], _v); const qx = _v.x, qy = _v.y, qz = _v.z;
    // tornozelo a partir do casco; depois joelho e cotovelo (na frente o joelho dobra para diante; atrás o jarrete dobra para trás)
    const hy = J[3][1], cd = cos(dd), sd = sin(dd), ty = f[1] + hy * cd, tz = f[2] + hy * sd, dy = ty - qy, dz = tz - qz, d = hypot(dy, dz) || 1e-6; let ls = mi(L.s, .12 * (L.l2 + L.l3), D); if (d > L.l1 * .985 + ls) ls = min((L.l2 + L.l3) * .998, d - L.l1 * .985); const dm = min(d, L.l1 + ls - 1e-4), u = atan2(dz, dy), g1 = acos(max(-1, min(1, (L.l1 * L.l1 + dm * dm - ls * ls) / (2 * L.l1 * dm)))) * L.s1, a1 = u + g1, ey = qy + L.l1 * cos(a1), ez = qz + L.l1 * sin(a1);
    const ey2 = ty - ey, ez2 = tz - ez, e = hypot(ey2, ez2) || 1e-6, em = max(abs(L.l2 - L.l3) * 1.01, min((L.l2 + L.l3) * .999, e)), v = atan2(ez2, ey2), g2 = acos(max(-1, min(1, (L.l2 * L.l2 + em * em - L.l3 * L.l3) / (2 * L.l2 * em)))) * L.s2, a2 = v + g2, ky = ey + L.l2 * cos(a2), kz = ez + L.l2 * sin(a2), a3 = atan2(tz - kz, ty - ky), b = A.pe[j], x0 = qx - J[0][0] * s, x3 = f[0] - J[3][0] * s;
    poeX(O, a1 - L.a[0], J[0][1], J[0][2], qy, qz, x0); grava(B, k, b[0], O); poeX(O, a2 - L.a[1], J[1][1], J[1][2], ey, ez, mi(x0, x3, .35)); grava(B, k, b[1], O); poeX(O, a3 - L.a[2], J[2][1], J[2][2], ky, kz, mi(x0, x3, .75)); grava(B, k, b[2], O); poeX(O, dd, hy, J[3][2], ty, tz, x3); O[11] += 0; grava(B, k, b[3], O);
  }
}
