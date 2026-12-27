// Bonecos com esqueleto: a sereia e o povo da vila. Usam os mesmos movimentos do pirata, mas cada um tem o seu corpo e os seus ossos.
import { MeshoptDecoder } from 'extras';
import { THREE, dados, sombreia, cru, devolve } from './nucleo.js';
import { qm, qv, qde, amostraPara, PIR } from './pirata.js';
const T4 = new Float64Array(4), T4b = new Float64Array(4), T3 = new Float64Array(3), T3b = new Float64Array(3), q1 = new Float64Array(4), { hypot, min, max, sqrt, sin, cos } = Math;

/** lê um arquivo feito por ferramentas/empacota_gente.mjs: esqueleto e malhas, prontos para vários bonecos */
export async function leGente(nome) {
  const j = await dados(nome), b = cru(j.b); j.b = null;
  const vert = ([o, t, st], n, K) => { const d = new Uint8Array(n * st); MeshoptDecoder.decodeVertexBuffer(d, n, st, b.subarray(o, o + t)); return new K(d.buffer); }, ind = ([ni, [o, t]]) => { const d = new Uint8Array(ni * 4); MeshoptDecoder.decodeIndexBuffer(d, ni, 4, b.subarray(o, o + t)); return new Uint32Array(d.buffer); };
  const N = j.ossos.length, pai = Int16Array.from(j.pai), H = Float64Array.from(j.H.flat()), D = new Float64Array(N * 3); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) D[i * 3 + k] = H[i * 3 + k] - (pai[i] >= 0 ? H[pai[i] * 3 + k] : 0);
  const T = { nome, j, nomes: j.ossos, N, pai, H, D, geo: {}, dele: null };
  for (const g in j.grupos) {
    const q = j.grupos[g], a = q.atr, n = q.nv, p = vert(a.pos, n, Int16Array), no = vert(a.nor, n, Int8Array), uv = vert(a.uv, n, Int16Array), co = vert(a.cor, n, Uint8Array), geo = new THREE.BufferGeometry(), pf = new Float32Array(n * 3), nf = new Int8Array(n * 4), uf = new Float32Array(n * 2), cf = new Uint16Array(n * 4), tp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pf[i * 3 + k] = p[i * 4 + k] / 12000; nf[i * 4 + k] = no[i * 4 + k]; cf[i * 4 + k] = (co[i * 4 + k] / 255) ** 2 * 65535; } cf[i * 4 + 3] = 65535; uf[i * 2] = uv[i * 2] / 4096; uf[i * 2 + 1] = uv[i * 2 + 1] / 4096; tp[i * 3] = p[i * 4 + 3]; tp[i * 3 + 1] = no[i * 4 + 3] / 127; tp[i * 3 + 2] = co[i * 4 + 3] / 255; }
    const poe = (nome2, arr, k, norma) => geo.setAttribute(nome2, new THREE.BufferAttribute(arr, k, !!norma)); poe('position', pf, 3); poe('normal', nf, 4, 1); poe('uvo', uf, 2); poe('color', cf, 4, 1); poe('tp', tp, 3); poe('skinIndex', vert(a.ji, n, Uint8Array), 4); poe('skinWeight', vert(a.jw, n, Uint8Array), 4, 1);
    if (a.esc) { const e = vert(a.esc, n, Int16Array), f = new Float32Array(n * 3); for (let i = 0; i < n; i++) { f[i * 3] = e[i * 4] / 200; f[i * 3 + 1] = e[i * 4 + 1] / 200; f[i * 3 + 2] = e[i * 4 + 2] / 32000; } poe('esc', f, 3); }
    for (const f of ['pisca', 'boca']) if (a['f_' + f]) { const x = vert(a['f_' + f], n, Int16Array), y = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) y[i * 3 + k] = x[i * 4 + k] / 1e5; poe(f, y, 3); }
    const ns = q.niveis.map((l) => { const d = ind(l); return new THREE.BufferAttribute(n < 65536 ? new Uint16Array(d) : d, 1); }); geo.setIndex(ns[0]); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), 2.6); geo.boundingBox = new THREE.Box3(new THREE.Vector3(-2, -2, -2), new THREE.Vector3(2, 3, 2)); T.geo[g] = ns.map((d) => { const c = new THREE.BufferGeometry(); for (const k in geo.attributes) c.setAttribute(k, geo.attributes[k]); c.setIndex(d); c.boundingSphere = geo.boundingSphere; c.boundingBox = geo.boundingBox; return c; });
  }
  devolve(b.buffer); return T;
}
const meu = (T) => T.dele || (T.dele = Int16Array.from(T.nomes, (n) => { const i = PIR.nomes.indexOf(n); return i < PIR.NA ? i : -1; }));

export class Boneco {
  /** T: de leGente; mats: { grupo: material }; grupos: quais malhas usar */
  constructor(T, mats, grupos = Object.keys(T.geo), raio = 2.4) {
    this.T = T; const N = T.N; this.g = new THREE.Group(); this.L = new Float64Array(N * 4); this.G = new Float64Array(N * 4); this.P = new Float64Array(N * 3); this.Lp = new Float64Array(3); this.a = new Float64Array(N * 4); this.ap = new Float64Array(3); this.w = 0; this.BR = {}; this.malhas = []; this.nv = 0; if (!mats) { this.limpa(); return; } // sem malhas: quem desenha é a multidão (js/multidao.js)
    this.esq = new THREE.Skeleton(T.nomes.map(() => new THREE.Bone()), T.nomes.map(() => new THREE.Matrix4())); this.esq.computeBoneTexture(); this.M = this.esq.boneMatrices; this.esq.update = () => {}; this.limpa();
    for (const k of grupos) { const mt = mats[k] || mats.corpo, m = new THREE.SkinnedMesh(T.geo[k][0], mt); m.bindMode = 'detached'; m.bind(this.esq, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), raio); m.name = T.nome + '_' + k; m.userData.k = k; if (mt.userData.sombra) m.customDepthMaterial = mt.userData.sombra; sombreia(m, true, false, false); this.g.add(m); this.malhas.push(m); }
  }
  /** detalhe da malha: 0 inteira, 1 média, 2 simples */
  nivel(n) { if (n === this.nv) return; this.nv = n; for (const m of this.malhas) m.geometry = this.T.geo[m.userData.k][n]; }
  osso(n) { return this.T.nomes.indexOf(n); }
  limpa() { for (let i = 0; i < this.T.N; i++) { this.L[i * 4] = this.L[i * 4 + 1] = this.L[i * 4 + 2] = 0; this.L[i * 4 + 3] = 1; } this.Lp.fill(0); }
  // ---- movimentos do pirata: zera, soma quantos quiser, fecha
  zera() { this.a.fill(0); this.ap.fill(0); this.w = 0; }
  soma(clipe, t, w = 1, laco = true) { if (w < .001) return; const [q, p] = amostraPara(clipe, t, laco), d = meu(this.T), a = this.a; for (let i = 0; i < this.T.N; i++) { const k = d[i] * 4; if (k < 0) continue; const o = i * 4, s = a[o] * q[k] + a[o + 1] * q[k + 1] + a[o + 2] * q[k + 2] + a[o + 3] * q[k + 3] < 0 ? -w : w; for (let c = 0; c < 4; c++) a[o + c] += q[k + c] * s; } for (let c = 0; c < 3; c++) this.ap[c] += p[c] * w; this.w += w; }
  fecha() { const a = this.a, L = this.L; for (let i = 0; i < this.T.N; i++) { const o = i * 4, n = hypot(a[o], a[o + 1], a[o + 2], a[o + 3]); if (n < 1e-6) { L[o] = L[o + 1] = L[o + 2] = 0; L[o + 3] = 1; } else for (let c = 0; c < 4; c++) L[o + c] = a[o + c] / n; } for (let c = 0; c < 3; c++) this.Lp[c] = this.ap[c] / (this.w || 1); }
  /** gira o osso i em volta de um eixo (no espaço do osso pai) */
  gira(i, x, y, z, ang) { if (i < 0) return; const L = this.L, s = sin(ang / 2); T4[0] = x * s; T4[1] = y * s; T4[2] = z * s; T4[3] = cos(ang / 2); for (let c = 0; c < 4; c++) T4b[c] = L[i * 4 + c]; qm(L, i * 4, T4, 0, T4b, 0); }
  /** aproxima o osso do descanso (w=1: reto) */
  solta(i, w) { const L = this.L, o = i * 4; let n = 0; for (let c = 0; c < 4; c++) { L[o + c] = L[o + c] * (1 - w) + (c === 3 ? (L[o + 3] < 0 ? -w : w) : 0); n += L[o + c] ** 2; } n = 1 / sqrt(n || 1); for (let c = 0; c < 4; c++) L[o + c] *= n; }
  monta() { const { N, pai, H, D } = this.T, { L, G, P, Lp } = this; for (let i = 0; i < N; i++) { const p = pai[i], k = i * 3; if (p < 0) { for (let c = 0; c < 4; c++) G[i * 4 + c] = L[i * 4 + c]; for (let c = 0; c < 3; c++) P[k + c] = H[k + c] + Lp[c]; } else { qm(G, i * 4, G, p * 4, L, i * 4); qv(T3, 0, G, p * 4, D[k], D[k + 1], D[k + 2]); for (let c = 0; c < 3; c++) P[k + c] = P[p * 3 + c] + T3[c]; } } }
  segue(i) { const p = this.T.pai[i], k = i * 3, D = this.T.D; qv(T3, 0, this.G, p * 4, D[k], D[k + 1], D[k + 2]); for (let c = 0; c < 3; c++) this.P[k + c] = this.P[p * 3 + c] + T3[c]; }
  giraG(i, q) { const G = this.G; for (let c = 0; c < 4; c++) T4b[c] = G[i * 4 + c]; qm(G, i * 4, q, 0, T4b, 0); }
  /** leva o pulso até (x,y,z) no espaço do boneco, com o cotovelo para (ex,ey,ez); w: quanto vale. Usar depois de monta() */
  braco(l, x, y, z, ex, ey, ez, w = 1, solto = 0) {
    if (w < .001) return; const { G, P, T } = this, D = T.D, c = this.BR[l] || (this.BR[l] = { o: ['upperarm_', 'lowerarm_', 'hand_'].map((n) => this.osso(n + l)), d: T.nomes.map((n, i) => (/^(thumb|index|middle|ring|pinky)_/.test(n) && n.endsWith('_' + l) ? i : -1)).filter((i) => i >= 0) }), [a, b, f] = c.o, A = a * 3, B = b * 3, F = f * 3; if (w < 1) { x = P[F] + (x - P[F]) * w; y = P[F + 1] + (y - P[F + 1]) * w; z = P[F + 2] + (z - P[F + 2]) * w; const cx = P[B] - (P[A] + P[F]) / 2, cy = P[B + 1] - (P[A + 1] + P[F + 1]) / 2, cz = P[B + 2] - (P[A + 2] + P[F + 2]) / 2, n = hypot(cx, cy, cz) || 1; ex = ex * w + cx / n * (1 - w); ey = ey * w + cy / n * (1 - w); ez = ez * w + cz / n * (1 - w); }
    const l1 = hypot(D[B], D[B + 1], D[B + 2]), l2 = hypot(D[F], D[F + 1], D[F + 2]), vx = x - P[A], vy = y - P[A + 1], vz = z - P[A + 2], m = hypot(vx, vy, vz) || 1e-6, mm = min(m, (l1 + l2) * .995), ux = vx / m, uy = vy / m, uz = vz / m, pr = ex * ux + ey * uy + ez * uz, kx = ex - ux * pr, ky = ey - uy * pr, kz = ez - uz * pr, kl = hypot(kx, ky, kz) || 1, h = (l1 * l1 - l2 * l2 + mm * mm) / (2 * mm), r = sqrt(max(l1 * l1 - h * h, 0)), jx = ux * h + kx / kl * r, jy = uy * h + ky / kl * r, jz = uz * h + kz / kl * r;
    qde(q1, P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2], jx, jy, jz); this.giraG(a, q1); this.giraG(b, q1); qv(T3b, 0, G, b * 4, D[F], D[F + 1], D[F + 2]); qde(q1, T3b[0], T3b[1], T3b[2], ux * mm - jx, uy * mm - jy, uz * mm - jz); this.giraG(b, q1); this.segue(b); qm(G, f * 4, G, b * 4, this.L, f * 4); this.segue(f); for (const i of c.d) { qm(G, i * 4, G, T.pai[i] * 4, this.L, i * 4); this.segue(i); }
  }
  /** refaz estes ossos a partir dos pais (depois de mexer na rotação de um deles) */
  refaz(L) { for (const i of L) { qm(this.G, i * 4, this.G, this.T.pai[i] * 4, this.L, i * 4); this.segue(i); } }
  /** escreve as matrizes para a placa de vídeo */
  envia() { const { G, P, M } = this, { N, H } = this.T; for (let i = 0; i < N; i++) { const x = G[i * 4], y = G[i * 4 + 1], z = G[i * 4 + 2], w = G[i * 4 + 3], o = i * 16, hx = H[i * 3], hy = H[i * 3 + 1], hz = H[i * 3 + 2], a = 1 - 2 * (y * y + z * z), b = 2 * (x * y + z * w), c = 2 * (x * z - y * w), d = 2 * (x * y - z * w), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z + x * w), g = 2 * (x * z + y * w), h = 2 * (y * z - x * w), k = 1 - 2 * (x * x + y * y); M[o] = a; M[o + 1] = b; M[o + 2] = c; M[o + 3] = 0; M[o + 4] = d; M[o + 5] = e; M[o + 6] = f; M[o + 7] = 0; M[o + 8] = g; M[o + 9] = h; M[o + 10] = k; M[o + 11] = 0; M[o + 12] = P[i * 3] - (a * hx + d * hy + g * hz); M[o + 13] = P[i * 3 + 1] - (b * hx + e * hy + h * hz); M[o + 14] = P[i * 3 + 2] - (c * hx + f * hy + k * hz); M[o + 15] = 1; } this.esq.boneTexture.needsUpdate = true; }
  /** posição de um osso no mundo, com deslocamento medido no descanso */
  onde(i, out, dx = 0, dy = 0, dz = 0) { qv(T3, 0, this.G, i * 4, dx, dy, dz); return out.set(this.P[i * 3] + T3[0], this.P[i * 3 + 1] + T3[1], this.P[i * 3 + 2] + T3[2]).applyQuaternion(this.g.quaternion).add(this.g.position); }
}
