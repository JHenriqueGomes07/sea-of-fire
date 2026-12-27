// Caminhos da cidade: a rede de pontos por onde os moradores andam e o mapa de folga até a parede.
// Tudo vem de ferramentas/cid_chao.cjs (mede o chão com a física do jogo) e ferramentas/cid_caminhos.py (traça a rede) -> modelos/cidade_chao.json
import { dados, cru } from './nucleo.js';
const { floor, hypot, min, max, abs, sqrt, random } = Math, bytes = (s) => cru(s);
export const REDE = { ok: false, n: 0 }; let F = null, W = 0, H = 0, X0 = 0, Z0 = 0, K = 2, N = 0, X, Z, Y, T, INI, VIZ, CUS; const CEL = new Map(), TC = 6;
export async function carregaCaminhos() {
  if (REDE.ok) return; const j = await dados('cidade_chao'), r = bytes(j.folga); W = j.w; H = j.h; X0 = j.x0; Z0 = j.z0; K = j.k; F = new Uint8Array(W * H); let o = 0; for (let i = 0; i < r.length; i += 2) { F.fill(r[i], o, o + r[i + 1]); o += r[i + 1]; } for (let k = 0; k < H; k++) for (let i = 1; i < W; i++) F[k * W + i] = F[k * W + i] + F[k * W + i - 1] & 255;
  const q = new Uint16Array(bytes(j.nos).buffer), a = new Uint16Array(bytes(j.ar).buffer); N = REDE.n = j.nn; X = new Float32Array(N); Z = new Float32Array(N); Y = new Float32Array(N); T = new Uint8Array(N); for (let i = 0; i < N; i++) { X[i] = X0 + q[i * 3] / 50; Z[i] = Z0 + q[i * 3 + 1] / 50; T[i] = q[i * 3 + 2] >> 13; Y[i] = (q[i * 3 + 2] & 8191) / 100; const c = floor(X[i] / TC) + ',' + floor(Z[i] / TC); if (!CEL.has(c)) CEL.set(c, []); CEL.get(c).push(i); }
  const g = new Uint16Array(N + 1); for (let i = 0; i < j.na; i++) { g[a[i * 3] + 1]++; g[a[i * 3 + 1] + 1]++; } INI = new Uint32Array(N + 1); for (let i = 0; i < N; i++) INI[i + 1] = INI[i] + g[i + 1]; const u = INI.slice(); VIZ = new Uint16Array(j.na * 2); CUS = new Float32Array(j.na * 2); for (let i = 0; i < j.na; i++) { const p = a[i * 3], s = a[i * 3 + 1], c = a[i * 3 + 2] / 100; VIZ[u[p]] = s; CUS[u[p]++] = c; VIZ[u[s]] = p; CUS[u[s]++] = c; }
  G = new Float32Array(N); DE = new Int32Array(N); SE = new Uint32Array(N); FE = new Uint32Array(N); REDE.ok = true;
}
/** folga até a parede mais perto, em metros (0 = não dá para pisar; no máximo 2,5) */
export function folga(x, z) { const u = (x - X0) * K - .5, v = (z - Z0) * K - .5, i = floor(u), k = floor(v); if (i < 0 || k < 0 || i >= W - 1 || k >= H - 1) return 0; const a = u - i, b = v - k, o = k * W + i; return ((F[o] * (1 - a) + F[o + 1] * a) * (1 - b) + (F[o + W] * (1 - a) + F[o + W + 1] * a) * b) / 10; }
/** para que lado a folga cresce: [x, z] */
export function sai(x, z, o = [0, 0]) { const e = .5, a = folga(x + e, z) - folga(x - e, z), b = folga(x, z + e) - folga(x, z - e), n = hypot(a, b) || 1; o[0] = a / n; o[1] = b / n; return o; }
/** dá para ir em linha reta? f: folga que a pessoa quer dos dois lados */
export function reta(ax, az, bx, bz, f = .3) { const d = hypot(bx - ax, bz - az), n = max(1, Math.ceil(d / .35)); for (let i = 1; i < n; i++) { const t = i / n; if (folga(ax + (bx - ax) * t, az + (bz - az) * t) < f) return false; } return true; }
export const ponto = (i) => ({ x: X[i], z: Z[i], y: Y[i], t: T[i] });
/** o ponto da rede mais perto que se alcança em linha reta. y: altura de quem procura (para não confundir a muralha com a rua) */
export function perto(x, z, y = null, lim = 3) { let m = -1, md = 1e9, r = -1, rd = 1e9; const i0 = floor(x / TC), k0 = floor(z / TC); for (let e = 0; e <= lim; e++) { for (let i = i0 - e; i <= i0 + e; i++) for (let k = k0 - e; k <= k0 + e; k++) { if (max(abs(i - i0), abs(k - k0)) !== e) continue; const L = CEL.get(i + ',' + k); if (L) for (const q of L) { const d = hypot(X[q] - x, Z[q] - z) + (y === null ? 0 : max(0, abs(Y[q] - y) - .8) * 8); if (d < rd) { rd = d; r = q; } if (d < md && reta(x, z, X[q], Z[q], .12)) { md = d; m = q; } } } if (m >= 0 && md < e * TC) break; } return m >= 0 ? m : r; }
let G, DE, SE, FE, vez = 0; const PI_ = [], PV = []; // monte de espera (o de menor custo sai primeiro)
const poe = (i, v) => { let k = PI_.length; PI_.push(i); PV.push(v); while (k) { const p = (k - 1) >> 1; if (PV[p] <= v) break; PI_[k] = PI_[p]; PV[k] = PV[p]; k = p; } PI_[k] = i; PV[k] = v; };
const tira = () => { const r = PI_[0], i = PI_.pop(), v = PV.pop(), n = PI_.length; if (n) { let k = 0; for (;;) { let c = k * 2 + 1; if (c >= n) break; if (c + 1 < n && PV[c + 1] < PV[c]) c++; if (PV[c] >= v) break; PI_[k] = PI_[c]; PV[k] = PV[c]; k = c; } PI_[k] = i; PV[k] = v; } return r; };
/** caminho pela rede de um ponto a outro. gosto: número de cada pessoa, para cada um preferir ruas um pouco diferentes */
export function porOnde(a, b, gosto = 0) {
  if (a < 0 || b < 0) return null; if (a === b) return [a]; vez++; PI_.length = PV.length = 0; G[a] = 0; SE[a] = vez; DE[a] = -1; poe(a, 0); const bx = X[b], bz = Z[b]; let n = 0;
  while (PI_.length) { const i = tira(); if (FE[i] === vez) continue; FE[i] = vez; if (i === b) { const L = []; for (let k = b; k >= 0; k = DE[k]) L.push(k); return L.reverse(); } if (++n > 4000) break; for (let k = INI[i]; k < INI[i + 1]; k++) { const v = VIZ[k]; if (FE[v] === vez) continue; const c = G[i] + CUS[k] * (gosto ? 1 + .35 * ((Math.imul(v ^ gosto * 7919, 2654435761) >>> 24) / 255) : 1); if (SE[v] !== vez || c < G[v]) { SE[v] = vez; G[v] = c; DE[v] = i; poe(v, c + hypot(X[v] - bx, Z[v] - bz)); } } }
  return null;
}
/** o caminho inteiro, já alisado: [[x, z, y], ...] sem o ponto de partida; null = não tem como chegar */
export function rota(ax, az, bx, bz, { ay = null, by = null, gosto = 0, lado = 0 } = {}) {
  if (hypot(bx - ax, bz - az) < 16 && reta(ax, az, bx, bz, .34)) return [[bx, bz, by]]; const L = porOnde(perto(ax, az, ay), perto(bx, bz, by), gosto); if (!L) return null;
  const P = [[ax, az, ay], ...L.map((i) => [X[i], Z[i], Y[i]]), [bx, bz, by ?? Y[L[L.length - 1]]]], R = []; let i = 0; while (i < P.length - 1) { let k = i + 1; for (let q = min(P.length - 1, i + 7); q > i + 1; q--) if (reta(P[i][0], P[i][1], P[q][0], P[q][1], .36)) { k = q; break; } R.push(P[k]); i = k; }
  if (lado) for (let k = 0; k < R.length - 1; k++) { const p = k ? R[k - 1] : P[0], q = R[k + 1], dx = q[0] - p[0], dz = q[1] - p[1], n = hypot(dx, dz) || 1, x = R[k][0] - dz / n * lado, z = R[k][1] + dx / n * lado, f = folga(R[k][0], R[k][1]); if (f > .7 && folga(x, z) > .4) R[k] = [x, z, R[k][2]]; } // cada um anda pela sua direita
  return R;
}
/** um lugar qualquer onde se pisa, perto de (x, z). tipos: 1 rua, 2 quintal, 3 dentro de casa, 4 castelo, 5 fora da cidade, 6 muralha */
export function sorteiaPonto(x, z, r0, r1, tipos = null) { for (let t = 0; t < 14; t++) { const a = random() * 6.2832, d = r0 + (r1 - r0) * sqrt(random()), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (folga(px, pz) < .5) continue; if (tipos) { const n = perto(px, pz, null, 1); if (n < 0 || !tipos.includes(T[n])) continue; } return [px, pz]; } return null; }
/** ligações de um ponto da rede */
export const ligados = (i) => Array.from(VIZ.subarray(INI[i], INI[i + 1]));
