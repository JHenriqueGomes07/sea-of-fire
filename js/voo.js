// O corpo vivo de uma ave: voar, planar, frear, pousar, ficar em pé, andar e virar a cabeça. Cada espécie traz o seu jeito; quem decide o que fazer é gaivota.js, passaros.js e criacao.js.
import { THREE, V3, camera } from './nucleo.js';
import { chao } from './mundo.js';
import { poseNova, poseAve } from './ave.js';
import { especie } from './bicho.js';
import { Passos, cl, ang, mi, ss, sorte, vai } from './andar.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random, exp } = Math;
/** o jeito de cada uma. y, inc, pe, p: de pé (altura do corpo, tombo, onde pisa, pescoço); bico: fechado; vel: velocidade no ar; giro: curva; bat: batidas; a1, a2: tamanho da batida no ombro e na mão; plana: asa parada; passo: [comprimento, altura, pressa] */
export const JEITO = {
  gaivota: { y: .158, inc: .17, pe: [.032, 0], p: [.2, .2, -.5], bico: -.04, vel: 8.6, sobe: 2.6, desce: 3, giro: 1.15, bat: 15.5, a1: .62, a2: .60, meio: .06, plana: [.13, -.20], va: .04, plano: [2, 5.5], bate: [1.6, 3.6], passo: [.16, .035, 2.2], fase: [0, .5], anda: .42 },
  arara: { y: .118, inc: .75, pe: [.031, -.01], p: [.1, 0, -.65], bico: -.11, vel: 10.5, sobe: 3, desce: 3, giro: 1.2, bat: 25, a1: .50, a2: .42, meio: -.02, plana: [.04, -.12], va: .10, plano: [.5, 1.2], bate: [3, 6], passo: [.10, .03, 2], fase: [0, .5], anda: .22 },
  papagaio: { y: .083, inc: .75, pe: [.0217, -.007], p: [.1, 0, -.65], bico: -.11, vel: 10, sobe: 3, desce: 3, giro: 1.5, bat: 37, a1: .46, a2: .36, meio: -.04, plana: [.02, -.10], va: .06, plano: [.2, .5], bate: [3, 7], passo: [.07, .02, 2], fase: [0, .5], anda: .18 },
  sabia: { y: .069, inc: .30, pe: [.0132, .0035], p: [.15, .1, -.45], bico: 0, vel: 8, sobe: 3, desce: 3, giro: 2.2, bat: 42, a1: .62, a2: .45, meio: 0, plana: [-.2, -.2], va: .3, plano: [.16, .30], bate: [.5, 1.1], passo: [.16, .045, 1.6], fase: [0, 0], anda: .9, pula: true },
  galinha: { y: .212, inc: 0, pe: [.048, .012], p: [0, 0, 0], bico: 0, vel: 4, sobe: 2, desce: 3, giro: 2.4, bat: 40, a1: .70, a2: .45, meio: .10, plana: [.3, -.1], va: 0, plano: [.1, .2], bate: [3, 5], passo: [.26, .07, 1.6], fase: [0, .5], anda: .45 },
  galo: { y: .257, inc: .05, pe: [.0557, .0139], p: [.05, .05, -.1], bico: 0, vel: 4, sobe: 2, desce: 3, giro: 2.4, bat: 36, a1: .75, a2: .45, meio: .10, plana: [.3, -.1], va: 0, plano: [.1, .2], bate: [3, 5], passo: [.30, .08, 1.6], fase: [0, .5], anda: .5 },
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = V3(), _up = V3(0, 1, 0);
export class Ave {
  constructor(nome, e = 1) {
    const J = this.J = JEITO[nome]; this.nome = nome; this.E = especie(nome); this.e = e; this.p = V3(); this.dir = random() * 6.28; this.vel = 0; this.vert = 0; this.gi = 0; this.ban = 0; this.f = random() * 9; this.am = 1; this.freio = 0; this.tb = random() * 3; this.bate = true;
    this.ab = 1; this.abA = 1; this.rec = 1; this.recA = 1; this.dor = random() * 9; this.P = poseNova(); this.A = { inc: 0, p1: 0, p2: 0, p3: 0, g1: 0, gc: 0, rc: 0, bico: J.bico, lq: .3, rp: 0, y: 0 }; this.r = { inc: 5, p1: 8, p2: 8, p3: 10, g1: 7, gc: 9, rc: 7, bico: 16, lq: 5, rp: 5, y: 9 }; this.som = 0;
    this.ps = new Passos([[J.pe[0], J.pe[1]], [-J.pe[0], J.pe[1]]], J.fase, { passo: (v) => J.passo[0] * (.55 + .9 * min(2, v / (J.anda * 1.6))), dur: (v) => J.pula ? .42 : cl(.70 - v * .12, .40, .70), alt: J.passo[1], arruma: .16, folga: J.pe[0] * .7 + .008, vivo: J.passo[2] });
  }
  poeEm(x, y, z, dir = this.dir) { this.p.set(x, y, z); this.dir = dir; this.ps.planta(this.p, dir, this.e); return this; }
  /** para onde a cabeça vai: três curvas do pescoço e cabeça (para cima +), virar o pescoço e a cabeça, tombar, abrir o bico */
  cabeca(p1 = this.J.p[0], p2 = this.J.p[1], p3 = this.J.p[2], g1 = 0, gc = 0, rc = 0, bico = this.J.bico) { const A = this.A; A.p1 = p1; A.p2 = p2; A.p3 = p3; A.g1 = g1; A.gc = gc; A.rc = rc; A.bico = bico; }
  dePe() { const A = this.A; A.inc = this.J.inc; A.lq = 0; A.rp = 0; A.y = 0; this.abA = 0; this.recA = 0; this.cabeca(); }
  /** olhadinhas para os lados, aos pulos, como fazem as aves */
  olha(dt, k = 1) { if ((this.dor -= dt) < 0) { this.dor = sorte(.35, 2.4); const a = random() < .25 ? 0 : sorte(-1.1, 1.1) * k; this.og = a; this.oc = sorte(-.15, .20) * k; this.or = random() < .3 ? sorte(-.35, .35) * k : 0; } const A = this.A; A.g1 += (this.og || 0) * .45; A.gc += (this.og || 0) * .55; A.p3 += this.oc || 0; A.rc += this.or || 0; }
  /** voa na direção do ponto; devolve a distância no chão. o: { vel, agil, plana: 0..1 vontade de planar, forca, freio } */
  voa(dt, tx, ty, tz, o = {}) {
    const J = this.J, p = this.p, dx = tx - p.x, dz = tz - p.z, d = hypot(dx, dz), da = ang(atan2(dx, dz) - this.dir), ag = o.agil || 1, V = o.vel ?? J.vel;
    this.gi += (cl(da * 1.7, -1, 1) * J.giro * ag - this.gi) * vai(dt, 3.4 * ag); this.dir += this.gi * dt; this.vel += (V - this.vel) * vai(dt, V > this.vel ? 1.5 : 2.2); const dy = ty - p.y, vA = cl(dy * (o.puxa || .7), -(o.desce || J.desce), o.sobe || J.sobe); this.vert += (vA - this.vert) * vai(dt, o.pressa || 1.7);
    p.x += sin(this.dir) * this.vel * dt; p.z += cos(this.dir) * this.vel * dt; p.y += this.vert * dt; if (o.piso) { const f = o.piso, s = sin(this.dir) * this.vel, c = cos(this.dir) * this.vel, h0 = f(p.x, p.z), h = max(h0, f(p.x + s * .3, p.z + c * .3), f(p.x + s * .7, p.z + c * .7) - .4, f(p.x + s * 1.3, p.z + c * 1.3) - 2) + (o.folga ?? .8) - p.y; if (h > 0) { p.y += h * vai(dt, 6); this.vert = max(this.vert, 1.2); } if (p.y < h0 + .12) p.y = h0 + .12; } this.ban += (-atan2(this.vel * this.gi, 9.8) * .95 - this.ban) * vai(dt, 5);
    if ((this.tb -= dt) < 0) { this.bate = !this.bate; const q = this.bate ? J.bate : J.plano; this.tb = sorte(q[0], q[1]); } const bate = o.freio > .05 || o.forca || this.vert > .45 || this.vel < J.vel * .6 ? 1 : this.vert < -1.2 ? 0 : this.bate ? 1 : 0, k = bate * (o.forca || 1) * (1 + .18 * cl(this.vert, 0, 2)) + (o.freio || 0) * .15;
    this.am += (k - this.am) * vai(dt, bate ? 6 : 3.2); this.f += dt * J.bat * (.92 + .10 * cl(this.vert, -1, 2.5) + (o.forca ? .22 : 0) + (o.freio || 0) * .15) * (.25 + .75 * min(1, this.am)); this.freio += ((o.freio || 0) - this.freio) * vai(dt, 7); this.abA = 1; this.recA = o.freio > .25 || o.pernas ? 0 : 1;
    const A = this.A, sub = atan2(this.vert, max(2.5, this.vel)); A.inc = cl(sub * .8, -.6, .7) + this.freio * .78 + .04; A.lq = .25 + this.freio * .75 + min(.4, abs(this.gi) * .3); A.rp = -this.freio * .55 - .03; A.y = 0; this.cabeca(-.03 - this.freio * .25, .02, -A.inc * .55 + (o.olhaBaixo || 0) * -.55, cl(this.gi * .25, -.3, .3), cl(this.gi * .25, -.3, .3), -this.ban * .55); if (o.olhaBaixo) this.A.p1 = -.30 * o.olhaBaixo; return d;
  }
  /** a descida até o lugar de pousar (x, y, z dos pés). Devolve verdadeiro quando encostou */
  pousa(dt, x, y, z, o = {}) {
    const p = this.p, dx = x - p.x, dz = z - p.z, d = hypot(dx, dz), J = this.J, br = o.br ?? 3.6; if (d < .9 && p.y - y < 1.1) { // o último pedacinho: vai direto ao ponto
      const v = max(.9, this.vel), k = min(1, dt * v / max(.02, d)); p.x += dx * k; p.z += dz * k; const vy = cl((y - p.y) * 5, -2.2, 2); p.y += abs(y - p.y) < abs(vy * dt) ? y - p.y : vy * dt; this.vel += (1 - this.vel) * vai(dt, 5); this.vert = vy * .4; this.ban *= exp(-dt * 6); this.gi *= exp(-dt * 6); if (o.dir !== undefined) this.dir += ang(o.dir - this.dir) * vai(dt, 5); this.am += (.9 - this.am) * vai(dt, 6); this.f += dt * J.bat * 1.12; this.freio += (1 - this.freio) * vai(dt, 7); this.recA = 0; this.abA = 1; const A = this.A; A.inc = J.inc * .3 + .55; A.lq = 1; A.rp = -.5; this.cabeca(-.2, 0, -A.inc * .6);
      if (d < .07 && abs(p.y - y) < .05) { this.vel = 0; this.vert = 0; this.gi = 0; this.ps.planta(p, this.dir, this.e); return true; } return false; }
    const fr = 1 - ss(.8, br, d), alt = y + (d < 1 ? .12 : min(9, (d - .6) * (o.rampa || .30))) ; this.voa(dt, x, alt, z, { vel: min(o.vel || J.vel, 1.5 + d * .85), agil: 1 + 2.6 * (1 - ss(2, 13, d)), freio: fr, puxa: 1.6, pressa: 4, desce: 4.5, pernas: d < 6, piso: d > 2.2 ? o.piso : null, folga: min(.6, d * .10) }); return false;
  }
  /** deixa o chão: um pulo e as primeiras batidas fortes */
  decola(dir, f = 1) { if (dir !== undefined) this.dir = this.dir + cl(ang(dir - this.dir), -1.5, 1.5); this.vel = 1.6 * f; this.vert = 2.6 * f; this.am = .6; this.f = PI * .5; this.tb = sorte(1.2, 2.4); this.bate = true; this.abA = 1; this.rec = 0; this.freio = .5; }
  /** anda no chão para a frente; h: altura do piso. Devolve quais pés pisaram */
  anda(dt, v, h = chao) { const p = this.p; if (v) { p.x += sin(this.dir) * v * dt; p.z += cos(this.dir) * v * dt; } const pi = this.ps.anda(dt, p, this.dir, v, this.e, h); let g = h(p.x, p.z); if (!this.J.pula) { let n = 0, t = 0; for (const q of this.ps.L) if (!q.sw) { t += q.y; n++; } if (n) g = mi(g, t / n, .5); } p.y += (g - p.y) * vai(dt, 14); return pi; }
  /** junta tudo na pose, sem trancos */
  quadro(dt) {
    const P = this.P, A = this.A, r = this.r, J = this.J; for (const k in A) P[k] += (A[k] - P[k]) * vai(dt, r[k]); this.ab += (this.abA - this.ab) * vai(dt, this.abA > this.ab ? 11 : 5.5); if (abs(this.abA - this.ab) < .01) this.ab = this.abA; this.rec += (this.recA - this.rec) * vai(dt, this.recA > this.rec ? 3 : 6);
    const am = this.am, s = sin(this.f), c = cos(this.f), gl = 1 - min(1, am), e = this.ab * (1 - .20 * min(1, am) * max(0, c)); P.e[0] = P.e[1] = e; P.f1[0] = P.f1[1] = (gl * J.plana[0] + min(1.25, am) * (J.meio + J.a1 * s)) * min(1, this.ab * 2.2) + (this.abA < .5 ? .5 * this.ab : 0); P.f2[0] = P.f2[1] = gl * J.plana[1] + min(1.2, am) * (J.a2 * sin(this.f - 1.05) - .08); P.f3 = min(1, am) * .16 * sin(this.f - .5); P.tw[0] = P.tw[1] = -.26 * c * min(1, am) - this.freio * .22; P.va = J.va + min(1, am) * .10 * max(0, c) - this.freio * .10;
    P.rol = this.ban; P.rec = this.rec < .02 ? 0 : this.rec > .98 ? 1 : this.rec; const y0 = J.y; P.y += 0; this.py = y0 + (this.ab > .5 ? -s * .022 * min(1, am) * this.ab : 0);
    if (P.rec < 1) for (let i = 0; i < 2; i++) { this.ps.em(i, this.p, this.dir, this.e, P.pes[i]); P.dd[i] = this.ps.L[i].up * .75; if (this.ab > .5 && this.freio > .1) { P.pes[i][0] = (i ? -1 : 1) * J.pe[0]; P.pes[i][1] = .02; P.pes[i][2] = J.pe[1] + .05 * this.freio; P.dd[i] = -.5 * this.freio; } }
  }
  /** desenha no bando B. tom: cor própria; dist: aumenta um pouco quem está longe */
  desenha(B, tom, longe = 0) {
    const dc = this.p.distanceTo(camera.position), e = this.e * (longe ? 1 + min(.6, max(0, dc - 38) * longe) : 1), P = this.P, y = P.y; _q.setFromAxisAngle(_up, this.dir); _m.compose(this.p, _q, _e.setScalar(e)); const k = B.poe(_m, this.p, tom, e); if (k < 0) return false; P.y = this.py + y; poseAve(B, k, P); P.y = y; return true;
  }
  /** a ponta do bico no mundo (depois de desenhar) */
  ponta(o, fr = 0, ab = 0) { const m = this.P.mCabeca, [x, y, z] = this.E.meta.ponta; if (!m) return o.copy(this.p); const Z = z + fr, Y = y + ab, a = m[0] * x + m[1] * Y + m[2] * Z + m[3], b = m[4] * x + m[5] * Y + m[6] * Z + m[7], c = m[8] * x + m[9] * Y + m[10] * Z + m[11]; o.set(a, b, c).multiplyScalar(this.e).applyAxisAngle(_up, this.dir); return o.add(this.p); }
  muda(dx, dz) { this.p.x += dx; this.p.z += dz; this.ps.muda(dx, dz); }
}
