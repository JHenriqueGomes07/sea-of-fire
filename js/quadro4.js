// O corpo vivo de um bicho de quatro patas: anda com o casco plantado, trota, sobe barranco, abaixa a cabeça, mastiga, abana o rabo, mexe as orelhas, deita e levanta.
import { THREE, V3, camera, U } from './nucleo.js';
import { chao } from './mundo.js';
import { especie } from './bicho.js';
import { poseQuadNova, cascos, poseQuad } from './quadrupede.js';
import { Passos, cl, ang, mi, ss, sorte, vai } from './andar.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random } = Math;
/** o jeito de cada um. passo: comprimento da passada e tempo no chão pela velocidade; deita: altura, dobra e para onde vão os cascos */
export const JEITO4 = {
  vaca: { anda: .85, corre: 3.0, meio: .95, larg: .42, raio: .50, comp: .72, passo: (v) => min(2.0, .62 + .50 * v), dur: (v) => cl(.72 - .10 * v, .42, .70), alt: .13, arruma: .5, folga: .11, vivo: .9, gira: 1.0, y: -.60, rol: .05, dd: 1.5, off: [[0, .05, -.16], [0, .05, -.16], [.10, .05, .485], [.02, .05, .485]], ladeira: .30, td: 2.4 },
  porco: { anda: .62, corre: 3.4, meio: .50, larg: .24, raio: .27, comp: .38, passo: (v) => min(1.25, .30 + .34 * v), dur: (v) => cl(.70 - .09 * v, .40, .68), alt: .07, arruma: .3, folga: .06, vivo: .9, gira: 1.9, y: -.27, rol: .10, dd: 1.5, off: [[0, .025, -.06], [0, .025, -.06], [.06, .025, .22], [.02, .025, .22]], ladeira: .42, td: 1.3 },
};
const ANDA = [.25, .75, 0, .5], TROTA = [0, .5, .5, 0], _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = V3(), _up = V3(0, 1, 0), _f = [0, 0, 0], CAMPOS = ['y', 'z', 'inc', 'rol', 'g', 'p1', 'p2', 'p3', 'g1', 'g2', 'g3', 'r3', 'q', 'ql'];
export class Quadro4 {
  constructor(nome, e, tom) {
    const J = this.J = JEITO4[nome]; this.nome = nome; this.E = especie(nome); this.e = e; this.tom = tom; this.p = V3(); this.dir = random() * 6.28; this.v = 0; this.P = poseQuadNova(); this.pe0 = cascos(this.E); this.A = {}; this.r = {}; for (const k of CAMPOS) { this.A[k] = 0; this.r[k] = 5; } this.r.y = 9; this.r.q = this.r.ql = 14; this.ps = new Passos(this.pe0.map((c) => [c[0], c[2]]), ANDA, { passo: J.passo, dur: J.dur, alt: J.alt, arruma: J.arruma, folga: J.folga, vivo: J.vivo });
    this.k = [0, 0]; this.deita = false; this.s = random() * 99; this.tr = sorte(1, 5); this.ra = 0; this.to = sorte(1, 4); this.oo = [0, 0]; this.oa = [0, 0]; this.pf = 0; this.pr = 0;
  }
  poeEm(x, y, z, dir = this.dir) { this.p.set(x, y, z); this.dir = dir; this.ps.planta(this.p, dir, this.e); return this; }
  /** cabeça: três curvas para cima (+) ou para baixo (-), e para o lado */
  cabeca(p1 = 0, p2 = 0, p3 = 0, lado = 0, r3 = 0, q = 0, ql = 0) { const A = this.A; A.p1 = p1; A.p2 = p2; A.p3 = p3; A.g1 = lado * .32; A.g2 = lado * .30; A.g3 = lado * .38; A.r3 = r3; A.q = q; A.ql = ql; }
  /** anda para a frente na velocidade pedida */
  anda(dt, vA, h = chao) {
    const p = this.p, J = this.J; if (this.k[0] + this.k[1] > .02) vA = 0; this.v += (vA - this.v) * vai(dt, vA > this.v ? 2.2 : 3.4); if (abs(this.v) < .03 && !vA) this.v = 0; const v = this.v; this.ps.f = v > J.anda * 1.9 * this.e ? TROTA : ANDA; if (v) { p.x += sin(this.dir) * v * dt; p.z += cos(this.dir) * v * dt; }
    const pi = this.ps.anda(dt, p, this.dir, v, this.e, h), L = this.ps.L, y = (a, b) => (L[a].sw ? h(L[a].x, L[a].z) : L[a].y) * .5 + (L[b].sw ? h(L[b].x, L[b].z) : L[b].y) * .5, f = y(0, 1), t = y(2, 3), g = (f + t) / 2; p.y += (g - p.y) * vai(dt, 9); this.pf += (cl(atan2(f - t, J.meio * this.e), -.45, .45) - this.pf) * vai(dt, 6); this.pr += (cl(atan2(y(0, 2) - y(1, 3), J.larg * this.e * 2), -.25, .25) - this.pr) * vai(dt, 5); return pi;
  }
  /** vira aos poucos para o rumo pedido */
  vira(dt, dir, k = 1) { const d = ang(dir - this.dir); this.dir += cl(d * 2.2, -1, 1) * this.J.gira * k * dt * (this.k[0] > .02 ? 0 : 1); return abs(d); }
  para(x, z, dt, v) { const dx = x - this.p.x, dz = z - this.p.z, d = this.vira(dt, atan2(dx, dz), 1 + v / 3); this.anda(dt, d > 1.4 ? min(v, .28 * this.e) : v * (1 - .55 * ss(.35, 1.4, d))); return hypot(dx, dz); }
  quadro(dt, rabo = 1) {
    const P = this.P, A = this.A, r = this.r, J = this.J, t = U.uT.value + this.s, k = this.k, v = this.v / this.e; for (const c of CAMPOS) if (c !== 'y' && c !== 'rol' && c !== 'inc') P[c] += (A[c] - P[c]) * vai(dt, r[c]);
    // deitar: primeiro os joelhos da frente, depois a parte de trás; para levantar é o contrário
    const vk = dt / J.td; if (this.deita) { k[0] = min(1, k[0] + vk * 1.5); if (k[0] > .55) k[1] = min(1, k[1] + vk * 1.6); } else { k[1] = max(0, k[1] - vk * 1.7); if (k[1] < .5) k[0] = max(0, k[0] - vk * 1.6); }
    const kf = k[0] * k[0] * (3 - 2 * k[0]), kt = k[1] * k[1] * (3 - 2 * k[1]), ph = this.ps.t * 2 * PI, mv = min(1, v / J.anda), tr = v > J.anda * 1.9 ? 1 : 0; this.yA = (this.yA || 0) + ((A.y + J.y * (kf * .5 + kt * .5)) - (this.yA || 0)) * vai(dt, 12); P.y = this.yA + (tr ? .045 * sin(ph * 2) * J.alt / .13 : -.012 * mv * (1 + sin(ph * 2)) * J.alt / .13); this.iA = (this.iA || 0) + (A.inc + this.pf * (1 - kf * .5) - (kf - kt) * .34 - (this.iA || 0)) * vai(dt, 8); P.inc = this.iA + (tr ? .03 * sin(ph * 2 + 1) : 0); this.lA = (this.lA || 0) + (A.rol + this.pr * .7 + J.rol * kt - (this.lA || 0)) * vai(dt, 6); P.rol = this.lA + .018 * mv * sin(ph); P.g += .03 * mv * sin(ph) * dt * 9; P.p1 += .05 * mv * sin(ph * 2 + .6) * dt * 8;
    for (let i = 0; i < 4; i++) { const f = this.ps.em(i, this.p, this.dir, this.e, _f), q = this.ps.L[i], c = this.pe0[i], o = J.off[i], w = i < 2 ? kf : kt; for (let a = 0; a < 3; a++) P.pes[i][a] = mi(f[a], c[a] + o[a], w); const up = max(0, q.up), fr = i < 2 ? 1 : 1; P.dob[i] = max(w * .95, up * (i < 2 ? .42 : .34) * fr); P.dd[i] = mi(up * (i < 2 ? .75 : .55), J.dd * (i < 2 ? 1 : -1), w); }
    // rabo: fica solto e, de vez em quando, espanta mosca
    if ((this.tr -= dt) < 0) { this.tr = sorte(1.6, 7) / rabo; this.ra = 1.5; } this.ra = max(0, this.ra - dt); const n = this.E.meta.rabo, g = min(1, this.ra) * rabo; for (let i = 0; i < n; i++) { P.rz[i] = (.05 * sin(t * .9 + i) + g * (i === 0 ? .55 : .34) * sin(t * 6.2 - i * .75)) * (1 - kt * .5); P.rx[i] = -.10 * tr * (i < 2 ? 1 : .3) + g * .10 * sin(t * 6.2 - i) + kt * (i === 0 ? .25 : 0); }
    if ((this.to -= dt) < 0) { this.to = sorte(.5, 3.6); const j = random() < .5 ? 0 : 1; this.oa[j] = sorte(-.55, .5); if (random() < .5) this.oa[1 - j] = this.oa[j]; else if (random() < .4) this.oa = [0, 0]; } for (let j = 0; j < 2; j++) { this.oo[j] += (this.oa[j] - this.oo[j]) * vai(dt, 11); P.og[j] = this.oo[j]; P.or[j] = this.oo[j] * .35 + (tr ? .15 * sin(ph * 2 + j) : 0); }
  }
  desenha(B) { _q.setFromAxisAngle(_up, this.dir); _m.compose(this.p, _q, _e.setScalar(this.e)); const k = B.poe(_m, this.p, this.tom, this.e * (this.nome === 'vaca' ? 1 : 1)); if (k < 0) return false; poseQuad(B, k, this.P); return true; }
  /** a boca no mundo (depois de desenhar) */
  boca(o) { const m = this.P.mCabeca, [x, y, z] = this.E.meta.ponta; if (!m) return o.copy(this.p); o.set(m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]).multiplyScalar(this.e).applyAxisAngle(_up, this.dir); return o.add(this.p); }
  muda(dx, dz) { this.p.x += dx; this.p.z += dz; this.ps.muda(dx, dz); }
}
