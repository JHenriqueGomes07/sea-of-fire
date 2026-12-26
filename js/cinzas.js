// A Sereia das Cinzas: o que as sereias viraram quando os faróis foram apagados. Canta curvada na pedra; se alguém chega perto, cala, vira o rosto, grita e caça. Teme a chama do lampião.
import { THREE, U, cena, PARAM } from './nucleo.js';
import { chao, inclinacao } from './mundo.js';
import { alturaMar, carimba } from './agua.js';
import { solta, respingo, bolhas, GOTA, NEVOA, FUMACA, AREIA } from './particulas.js';
import { NAVIO } from './navio.js';
import { JOG, CAM } from './jogador.js';
import { toca } from './som.js';
import { aviso, ALVOS, GOLPES, TIROS, naBola, LUZ } from './acoes.js';
import { machuca, LUTA, espera as seguraMeg } from './feras.js';
import { FORCA } from './forca.js';
import { ganha, pirata, feito } from './perfil.js';
import { SEREIA as E, poeCorpo, espirra, muda, some, desde } from './sereia.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random } = Math, V3 = (x, y, z) => new THREE.Vector3(x, y, z), cl = (v, a, b) => min(b, max(a, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mist = (a, b, t) => a + (b - a) * t, ang = (a) => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; }, sorte = (a, b) => a + random() * (b - a), segue = (a, b, k) => a + (b - a) * min(1, k);

/** corpo dela na caça: lugar da cintura, para onde olha, e quanto vale cada pose */
export const CZ = { x: 0, y: 0, z: 0, dir: 0, arf: PI / 2, vel: 0, fs: 0, ergue: 0, seco: 0, bote: 0, grito: 0, teme: 0, dor: 0, garra: 0, vida: 3, tb: 3, lado: 1, a: 0, boca: 0, leque: 0, viu: 0, longe: 0, tc: 0, prof: .5, nojo: 0, cab: V3() };
const C = CZ, _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _m = new THREE.Matrix4(), _w = V3(), _z = V3(), _x = V3(), _v = V3(), _i = new THREE.Quaternion(), eu = JOG.p, BACIA = .961;
const fundo = (x, z) => U.uMare.value - chao(x, z), peito = (o) => o.set(C.x + sin(C.dir) * .5, C.y + .35 + .4 * C.ergue, C.z + cos(C.dir) * .5);
/** o pirata está ao alcance da água? (nadando ou com água na canela; no cais e no convés, não) */
const naAgua = () => fundo(eu.x, eu.z) > .30 && eu.y < alturaMar(eu.x, eu.z) + .35 && !JOG.aBordo;
const som = (g, o = {}) => toca('feras', g, { p: peito(_v), ref: 20, v: 1, ...o });
const cinza = (n, f = 1) => { peito(_v); for (let i = 0; i < n; i++) solta(random() < .55 ? AREIA : FUMACA, _v.x, _v.y, _v.z, (random() - .5) * 4 * f, .6 + random() * 3 * f, (random() - .5) * 4 * f, .9, random() < .5 ? .035 : .16, { cresce: .5, grav: 6, ar: .8, op: .7 }); };

// ---------------------------------------------------------------- as poses
const CS = [-1.18, -.30, .10, .42, .50, .46, .30, .05, -.18, -.30];
/** quanto a mão precisa descer, no espaço do boneco, para tocar o chão naquele ponto */
function maoNoChao(b, x, y, alto) { let z = .2; for (let i = 0; i < 2; i++) { _w.set(x, y, z).applyQuaternion(b.g.quaternion).add(b.g.position); z += (_w.y - chao(_w.x, _w.z) - .035 - alto) / max(.5, sin(C.arf)); } return cl(z, -.15, .60); }
/** o corpo mexe, mas o rosto fica cravado em quem ela olha. w: quanto; torto: cabeça de lado */
function encara(b, i, w, torto) {
  if (w < .01) return; const G = b.G, o = i * 4; _i.copy(b.g.quaternion).invert(); b.onde(i, _v, 0, .08, .05); _z.copy(E.olha).sub(_v).applyQuaternion(_i).normalize(); _w.set(sin(torto) * cos(C.dir), cos(torto), -sin(torto) * sin(C.dir)).applyQuaternion(_i); _x.crossVectors(_w, _z); if (_x.lengthSq() < 1e-4) return; _x.normalize(); _w.crossVectors(_z, _x); _q.setFromRotationMatrix(_m.makeBasis(_x, _w, _z)); _p.set(G[o], G[o + 1], G[o + 2], G[o + 3]); const a = _p.angleTo(_q), k = w * min(1, 1.35 / max(a, .01)); _p.slerp(_q, k); G[o] = _p.x; G[o + 1] = _p.y; G[o + 2] = _p.z; G[o + 3] = _p.w;
}
/** sent: na pedra; nado: na água; seco: arrastando na areia. A soma dá 1 */
export function poseCz(b, I, uni, t, sent, nado, fase) {
  b.limpa(); uni.uTs.value = t; const seco = C.seco * (1 - sent), mar = nado * (1 - seco), gr = C.grito, bo = C.bote, ow = E.ow, ca = E.canta, resp = sin(t * 1.9) * .022, tr = gr * (sin(t * 61) * .5 + sin(t * 43 + 1) * .5), bal = sin(t * .5) * .06 * ca, fr = C.fs, te = C.teme, dr = C.dor;
  // cauda: dobrada na pedra; ondulando na água; serpenteando na areia
  for (let k = 0; k < 10; k++) { const on = sin(fase - k * .62) * (.06 + .042 * k), sb = CS[k] + sin(t * .8 - k * .55) * .030 * (k > 3 ? 1 : .2) - ss(.7, 1, sin(t * .7 + 2)) * (k > 6 ? .30 : 0) + gr * (k > 5 ? -.16 * (1 + sin(t * 17)) : 0); b.gira(I.c[k], 1, 0, 0, sb * sent + on * mar + (k < 3 ? C.ergue * .30 : 0) * mar + (k === 0 ? .10 : k < 4 ? -.05 : k < 7 ? .015 : .05 + .05 * sin(t * 2.2)) * seco); b.gira(I.c[k], 0, 0, 1, (k === 1 ? -.16 : k > 4 ? -.07 : 0) * sent + sin(t * .8 - k * .5) * .02 + sin(fr - k * .75) * (.05 + .030 * k) * seco); }
  b.gira(I.n0, 1, 0, 0, -.38 * sent + sin(fase - 6.6) * .46 * mar - .25 * seco - gr * .3); b.gira(I.n1, 1, 0, 0, -.30 * sent + sin(fase - 7.4) * .50 * mar - .30 * seco);
  // tronco: curvado sobre as mãos enquanto canta; no grito ele abre e avança; na areia o peito se ergue
  const cur = sent * (1 - .30 * ow) * (1 - gr), pe = [.20, .24, .20]; [I.s1, I.s2, I.s3].forEach((o, k) => { b.gira(o, 1, 0, 0, pe[k] * cur + .06 * sent * ow + resp * sent - .10 * gr + .05 * mar - .19 * seco - (C.ergue * .10) * mar + .16 * dr); b.gira(o, 0, 0, 1, (bal + .03 * k * ca) * sent + tr * .02 + sin(fr) * .06 * seco); b.gira(o, 0, 1, 0, sin(fr) * -.13 * seco + sin(t * .37) * .03 * sent); });
  // cabeça: baixa, com o cabelo no rosto; quando percebe alguém ela vira devagar, torta, e não pisca
  let yw = 0, pt = 0; if (ow > .01) { _v.copy(E.olha).sub(b.g.position).applyQuaternion(_i.copy(b.g.quaternion).invert()); if (sent > .5) { yw = cl(atan2(_v.x, _v.z), -1.45, 1.45) * ow; pt = cl(atan2(_v.y - 1.62, hypot(_v.x, _v.z)), -.6, .5) * ow; } else { yw = cl(atan2(-_v.x, max(.2, _v.y - 1.5)), -1., 1.) * ow; } } const lon = 1 - ow, qb = ss(.96, 1, sin(t * .9 + sin(t * .31) * 3)) * .22 * lon;
  if (sent > .01) { b.gira(I.ne, 0, 1, 0, yw * .45 * sent); b.gira(I.he, 0, 1, 0, (yw * .55 + sin(t * .31) * .20 * lon + qb) * sent); const pz = (-pt + (.34 + bal) * lon * (1 - gr) - .10 * gr) * sent; b.gira(I.ne, 1, 0, 0, pz * .5); b.gira(I.he, 1, 0, 0, pz * .5 + tr * .035); b.gira(I.he, 0, 0, 1, (.30 * ow * (1 - gr) + sin(t * .45) * .06 * lon + tr * .05) * sent); }
  if (nado > .01) { b.gira(I.ne, 0, 0, 1, yw * .4 * nado); b.gira(I.he, 0, 0, 1, yw * .5 * nado + tr * .05); const er = (.45 + .03 * seco) * nado; b.gira(I.ne, 1, 0, 0, -er); b.gira(I.he, 1, 0, 0, -er * .95 + tr * .04 - .10 * bo + .3 * dr); b.gira(I.he, 0, 1, 0, .24 * sin(t * 1.3) * (1 - bo) * nado); }
  // garras: meio fechadas; no grito e no bote os dedos se abrem
  const ab = max(gr, bo, C.garra), fd = mist(.30, -.10, ab); for (const i of I.dr) b.gira(i, 0, 0, 1, fd); for (const i of I.dl) b.gira(i, 0, 0, 1, -fd); if (seco > .01) { b.gira(I.ml, 1, 0, 0, -.9 * seco); b.gira(I.mr, 1, 0, 0, -.9 * seco); }
  b.monta(); encara(b, I.he, ow * (1 - .6 * dr) * (1 - .35 * bo), (sent * .34 + .20 * sin(t * .9) * nado) * (1 - gr) + tr * .05); // o cabelo molhado pende para baixo, qualquer que seja o jeito da cabeça
  { const G = b.G, h4 = I.he * 4; _q.set(G[h4], G[h4 + 1], G[h4 + 2], G[h4 + 3]).premultiply(b.g.quaternion).invert(); _w.set(0, -1, 0).addScaledVector(_z.set(sin(C.dir), 0, cos(C.dir)), -(1 - sent) * (.15 + .09 * C.vel) * (1 - C.seco)).normalize().applyQuaternion(_q); _w.y += 1; _w.z = max(_w.z, -.35); C.cab.lerp(_w.multiplyScalar(.60), .22); uni.uCab.value.copy(C.cab); }
  const P = b.P, ol = b.osso('upperarm_l') * 3, or = b.osso('upperarm_r') * 3;
  // braços
  if (sent > .01) { const g = gr; for (const [l, s, o] of [['l', 1, ol], ['r', -1, or]]) { const q = .5 + .5 * sin(t * .7 + s), x = mist(.235 + .02 * q, .60 + .03 * sin(t * 31), g) * s, y = mist(.95, P[o + 1] + .10 + .04 * sin(t * 37 + s), g), z = mist(.50 + (s > 0 ? .05 : -.05), P[o + 2] + .30, g); b.braco(l, x, y, z, s, mist(.55, -.7, g), mist(-.15, -.4, g), sent); } }
  if (nado > .01) for (const [l, s, o] of [['l', 1, ol], ['r', -1, or]]) {
    const f = fr + (s > 0 ? 0 : PI), ps = cos(f), lv = max(0, sin(f)); let x = .24, y = P[o + 1] - .46, z = .05 + .03 * sin(fase + s), ex = 1, ey = 0, ez = -.4; // na água, os braços vão colados ao corpo
    const er = C.ergue * (1 - bo); x = mist(x, .46, er); y = mist(y, P[o + 1] + .02 + .05 * sin(t * 1.4 + s), er); z = mist(z, P[o + 2] + .34, er); ey = mist(ey, -.6, er);
    x = mist(x, .20 + .05 * sin(t * 23), bo); y = mist(y, P[o + 1] + .50, bo); z = mist(z, P[o + 2] + .16, bo); if (seco > .01) { const sx = mist(.34 + .06 * lv, x, bo * .8), sy = mist(P[o + 1] + .16 + .24 * ps, y, bo * .8), zc = maoNoChao(b, sx * s, sy, .20 * lv), sz = mist(zc, z, bo * .8); x = mist(x, sx, seco); y = mist(y, sy, seco); z = mist(z, sz, seco); ex = mist(ex, 1, seco); ey = mist(ey, -.25, seco); ez = mist(ez, -1.0, seco); }
    if (te > .01 && s > 0) { x = mist(x, .02, te); y = mist(y, P[I.he * 3 + 1] + .10, te); z = mist(z, P[I.he * 3 + 2] + .24, te); ez = mist(ez, .2, te); } b.braco(l, x * s, y, z, ex * s, ey, ez, nado); }
}

// ---------------------------------------------------------------- na pedra
/** ela canta de cabeça baixa. Quem chega perto faz a música parar */
export function sentada(dt, s, ds, joga) {
  const p = s.p, perto = joga && ds < 14 && !JOG.aBordo, era = C.viu; C.viu = cl(C.viu + dt * (perto ? (ds < 9 ? 2.1 : 1) * (LUZ.on ? .55 : 1) : -.6), 0, 9); E.canta = segue(E.canta, C.viu > .05 || ds < 14 ? 0 : 1, dt * (C.viu > .05 ? 7 : .7)); if (era <= .35 && C.viu > .35 && perto) toca('feras', 'garganta', { p, ref: 10, v: 1.1 }); if (era <= 2 && C.viu > 2) toca('feras', 'chiado', { p, ref: 10, v: .8 });
  E.ow = segue(E.ow, ss(1.0, 1.4, C.viu), dt * 1.5); E.olha.set(eu.x, eu.y + 1.5, eu.z); E.umi = .85; C.seco = C.bote = C.ergue = C.teme = 0; C.boca = E.canta * (.10 + .16 * abs(sin(E.t * 1.4) * sin(E.t * .61 + 1))) + .10 * E.ow; C.leque = .10 * E.ow; C.vida = max(C.vida, 1);
  if (C.viu > 3.6 || (perto && ds < 4.2) || C.nojo) { C.nojo = 0; muda('grita'); C.solta = 0; }
}
/** o grito: queixo aberto, leques da cabeça abertos, braços em garra; depois ela mergulha */
export function gritando(dt, s, ds) {
  const p = s.p, k = desde(); E.canta = 0; E.ow = segue(E.ow, 1, dt * 5); E.olha.set(eu.x, eu.y + 1.5, eu.z); if (k > .16 && !C.solta) { C.solta = 1; toca('feras', 'grito', { p: { x: p.x, y: p.y + .8, z: p.z }, ref: 24, v: 1.25, longe: true }); aviso(E.disse ? 'Ela te viu!' : 'A Sereia das Cinzas! Ela teme a chama do lampião. Fuja da água ou saque a espada!'); E.disse = 1; try { if (navigator.vibrate) navigator.vibrate([80, 40, 260]); } catch (e) {} }
  C.grito = ss(.05, .30, k) * ss(2.35, 2.0, k); C.boca = C.grito * (.86 + .14 * sin(E.t * 39)); C.leque = C.grito; CAM.tremor = max(CAM.tremor, C.grito * cl(1.1 - ds / 26, 0, .8)); if (C.grito > .4 && random() < dt * 7) solta(NEVOA, p.x + sin(E.no.giro) * .3, p.y + .8, p.z + cos(E.no.giro) * .3, sin(E.no.giro) * 3 + (random() - .5) * 2, .4 + random(), cos(E.no.giro) * 3 + (random() - .5) * 2, .5, .05, { cresce: .4, grav: 2, ar: 2, op: .22 });
  if (k > 2.4) { C.grito = 0; muda('mergulha'); E.fez = 0; }
}

// ---------------------------------------------------------------- a caça
/** começa no lugar onde o mergulho terminou */
export function comecaCaca(x, y, z, dir) { Object.assign(C, { x, y, z, dir, vel: 4, vida: max(C.vida, 1), tb: sorte(2.2, 3.4), a: atan2(x - eu.x, z - eu.z), lado: random() < .5 ? -1 : 1, longe: 0, seco: 0, bote: 0, ergue: 0, teme: 0, dor: 0, prof: 1.5, grito: 0, tc: 0, tf: 0, viu: 0 }); muda('caca'); C.t0 = E.t; LUTA.nome = 'Sereia das Cinzas'; LUTA.v = C.vida / 3; LUTA.on = true; }
export function largaCaca() { if (LUTA.on && LUTA.nome === 'Sereia das Cinzas') LUTA.on = false; C.seco = C.bote = C.ergue = C.teme = C.grito = C.dor = 0; C.viu = 0; }
/** anda na direção pedida sem sair da água (raso: quanto de fundo ela precisa; negativo: pode subir a praia) */
function vai(dt, rumo, vel, raso, giro = 3.2) {
  C.dir += cl(ang(rumo - C.dir), -1.6, 1.6) * min(1, dt * giro); C.vel = segue(C.vel, vel, dt * 3.5); let nx = C.x + sin(C.dir) * C.vel * dt, nz = C.z + cos(C.dir) * C.vel * dt;
  if (fundo(nx, nz) < raso) { if (fundo(nx, C.z) >= raso) nz = C.z; else if (fundo(C.x, nz) >= raso) nx = C.x; else { const [a, b] = inclinacao(C.x, C.z, 1.2), l = hypot(a, b) || 1; nx = C.x - a / l * dt * 2.2; nz = C.z - b / l * dt * 2.2; } } C.x = nx; C.z = nz;
}
/** encaixa o corpo na água ou no chão e respinga por onde passa */
function assenta(dt) {
  const w = alturaMar(C.x, C.z), g = chao(C.x, C.z), tx = C.x - sin(C.dir) * 1.8, tz = C.z - cos(C.dir) * 1.8, seco = ss(.62, .20, w - g), ya = max(w - C.prof, g + .19), yt = max(alturaMar(tx, tz) - C.prof - .35 * (1 - C.ergue), chao(tx, tz) + .13); C.seco = segue(C.seco, seco, dt * 7); if (C.ar) { C.vy -= 9.8 * dt; C.y += C.vy * dt; if (C.y < ya && C.vy < 0) { C.ar = 0; espirra(C.x, C.z, 1); } } else C.y = segue(C.y, ya, dt * 9);
  const arf = PI / 2 - cl(atan2(C.y - yt, 1.8), -.6, .6) - C.ergue * .62 * (1 - C.seco) - (C.ar ? cl(C.vy * .09, -.6, .6) : 0); C.arf = segue(C.arf, arf, dt * 7); const c = cos(C.arf), q = sin(C.arf); C.fs += dt * (2.2 + C.vel * 3.1) * (C.seco > .3 ? 1 : .6); poeCorpo(C.x - sin(C.dir) * q * BACIA, C.y - c * BACIA, C.z - cos(C.dir) * q * BACIA, C.dir, C.arf);
  if (w - g > .1 && abs(C.y - w) < .8) { if ((C.tr = (C.tr || 0) - dt) < 0) { C.tr = .12; carimba(C.x, C.z, .5 + C.vel * .10, .32, atan2(cos(C.dir), sin(C.dir)), .22 + C.vel * .06); } if (C.vel > 3 && random() < dt * 26) solta(GOTA, C.x, w + .06, C.z, (random() - .5) * 2, .8 + random() * 1.6, (random() - .5) * 2, .7, .020); } else if (C.seco > .5 && C.vel > .8 && random() < dt * 22) solta(AREIA, C.x + (random() - .5) * .7, g + .06, C.z + (random() - .5) * .7, (random() - .5) * 1.6, .5 + random() * 1.3, (random() - .5) * 1.6, .7, .030, { cresce: .4, grav: 6, ar: 1, op: .7 });
}
/** a garra acerta o pirata */
function arranha(q) { const f = C.dir; C.tb = sorte(2.8, 4.4); C.garra = 1; machuca(q, sin(f), cos(f), !naAgua()); toca('acoes', 'golpe', { p: eu, ref: 6, v: .9, t: .8 }); if (random() < .5) som('chiado', { v: 1 }); }
/** o pirata acertou nela */
function fere(q) { C.vida -= q; LUTA.v = max(0, C.vida / 3); C.dor = 1; cinza(16); E.uni.uFer.value = 1; som('grito', { v: .75, t: 1.45, ref: 16 }); C.x -= sin(C.dir) * .5; C.z -= cos(C.dir) * .5; C.vel = -1.5; C.bote = 0; C.tb = max(C.tb, 1.6); if (C.vida <= 0) { muda('foge'); C.ganhou = 1; som('grito', { v: 1.2, t: .92, ref: 30 }); const n = 60; setTimeout(() => { ganha(pirata(), n); feito('cinzas'); JOG.som('moedas'); aviso('Ela fugiu para o fundo e deixou cair uma pérola negra! +60 moedas de ouro'); }, 1500); } else muda('ferida'); }
const ALVO = ['senta', 'grita', 'caca', 'bote', 'praia', 'recua', 'ferida'];
function longeDela(p) { if (E.est === 'senta' || E.est === 'grita') return hypot(p.x - E.no.p.x, (p.y - E.no.p.y - .5) * .7, p.z - E.no.p.z); let r = 99; for (const k of [-.9, -.3, .3, .8]) r = min(r, hypot(p.x - C.x - sin(C.dir) * k, (p.y - C.y - (k > 0 ? .25 : 0)) * .75, p.z - C.z - cos(C.dir) * k)); return r; }
GOLPES.push(() => { if (!E.cz || !ALVO.includes(E.est) || !E.no) return false; _v.set(eu.x + sin(JOG.yaw) * 1.05, eu.y + .85, eu.z + cos(JOG.yaw) * 1.05); if (longeDela(_v.clone()) > 1.35) return false; if (E.est === 'senta' || E.est === 'grita') { if (E.est === 'senta') C.nojo = 1; C.vida -= FORCA.espada * .5; cinza(8); return true; } fere(FORCA.espada); return true; });
TIROS.push((o, d, mx) => { if (!E.cz || !ALVO.includes(E.est) || !E.no) return null; let m = null; const pousa = E.est === 'senta' || E.est === 'grita', tenta = (x, y, z, r) => { const t = naBola(o, d, x, y, z, r); if (t !== null && t < mx && (m === null || t < m)) m = t; }; if (pousa) { tenta(E.no.p.x, E.no.p.y + .40, E.no.p.z, .42); tenta(E.no.p.x, E.no.p.y + .92, E.no.p.z, .24); } else for (const k of [-.9, -.3, .3, .8]) tenta(C.x + sin(C.dir) * k, C.y + (k > 0 ? .25 : 0), C.z + cos(C.dir) * k, .34); return m === null ? null : { t: m, faz: () => { if (pousa) { if (E.est === 'senta') C.nojo = 1; C.vida -= FORCA.pistola * .5; cinza(14); } else fere(FORCA.pistola); } }; });
ALVOS.push((p, v, agua) => { if (!E.cz || !ALVO.includes(E.est) || !E.no || longeDela(p) > (agua ? 1.6 : 2.4)) return false; if (E.est === 'senta' || E.est === 'grita') { C.nojo = 1; C.vida = 1; return true; } fere(FORCA.canhao * 2); return true; });

export function cacando(dt, joga) {
  dt = min(dt, .06); const k = desde(), dx = eu.x - C.x, dz = eu.z - C.z, d = hypot(dx, dz), rumo = atan2(dx, dz), agua = naAgua(), est = E.est, chama = LUZ.on && LUZ.w > .4 && !agua && d < 11; seguraMeg(20); E.umi = 1; E.canta = 0; E.olha.set(eu.x, eu.y + 1.3, eu.z); E.ow = segue(E.ow, est === 'foge' ? 0 : 1, dt * 4); C.garra = max(0, C.garra - dt * 1.6); C.dor = max(0, C.dor - dt * 1.7); C.teme = segue(C.teme, chama && est !== 'foge' && est !== 'bote' ? ss(9, 6, d) : 0, dt * 4); C.tb -= dt; C.leque = segue(C.leque, est === 'bote' || C.dor > .2 ? 1 : chama ? .8 : .28 + .22 * sin(E.t * 2.1), dt * 6);
  const some_ = !joga || JOG.aBordo || d > 34 || (!agua && fundo(eu.x, eu.z) < -2.6); C.longe = some_ ? C.longe + dt : max(0, C.longe - dt * 2); if (est !== 'foge' && (C.longe > 7 || E.t - C.t0 > 80)) { muda('foge'); C.ganhou = 0; }
  if (est === 'caca') { // roda em volta, só com os olhos fora d'água
    if ((C.tc -= dt) < 0) { C.tc = sorte(3.4, 6.5); som(random() < .6 ? 'garganta' : 'chiado', { v: .9, ref: 12 }); } C.a += C.lado * dt * (agua ? .75 : .30); let R = agua ? 5.6 : 7, gx = 0, gz = 0, ok = false; for (let q = 0; q < 5 && !ok; q++) for (let i = 0; i < 7 && !ok; i++) { const a = C.a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .55, r = R + q * 3.4; gx = eu.x + sin(a) * r; gz = eu.z + cos(a) * r; if (fundo(gx, gz) > .82) { ok = true; C.a = a; } } if (!ok) { const [a, b] = inclinacao(C.x, C.z, 2), l = hypot(a, b) || 1; gx = C.x - a / l * 3; gz = C.z - b / l * 3; if (fundo(C.x, C.z) > 1.4) { gx = C.x; gz = C.z; } }
    const e = hypot(gx - C.x, gz - C.z), lento = e < 1.2; vai(dt, lento ? rumo : atan2(gx - C.x, gz - C.z), lento ? .25 : cl(e * 1.2, 1.2, 5.2), .70); C.ergue = segue(C.ergue, d < 21 ? 1 : .2, dt * 2); C.prof = segue(C.prof, d < 21 ? .40 : .75, dt * 2); C.boca = .10 + .10 * sin(E.t * 1.7);
    if (C.tb < 0 && d < (agua ? 11 : 19) && joga) { if (agua) { muda('bote'); C.fez = 0; som('grito', { v: .8, t: 1.22, ref: 18 }); } else if (!chama && beira(eu.x, eu.z) < 9) { muda('praia'); C.acertos = 0; C.ox = C.x; C.oz = C.z; som('grito', { v: .85, t: 1.1, ref: 20 }); } else C.tb = .8; }
  } else if (est === 'bote') { // salto na direção do pirata, de garras abertas
    C.ergue = segue(C.ergue, 0, dt * 6); C.prof = segue(C.prof, .22, dt * 5); C.bote = segue(C.bote, k < 1.7 && !C.fez ? 1 : 0, dt * 7); C.boca = C.bote; vai(dt, C.fez ? C.dir + C.lado * .8 : rumo, C.fez ? 5 : 7.6, .55, C.fez ? 1.4 : 5); if (!C.ar && !C.fez && k > .25 && d < 4.2 && d > 2.2) { C.ar = 1; C.vy = 3.1; respingo(C.x, alturaMar(C.x, C.z), C.z, .4); } if (!C.fez && d < 1.75 && abs(eu.y + .8 - C.y) < 1.8) { C.fez = 1; arranha(.20); } if (k > 2.6 || (C.fez && k > 1.5) || (!agua && !C.ar)) { C.bote = 0; C.tb = sorte(2.4, 4); C.a = atan2(-dx, -dz); muda('caca'); }
  } else if (est === 'praia') { // sai da água e se arrasta atrás dele
    const ida = hypot(C.x - C.ox, C.z - C.oz), alto = chao(C.x, C.z) - U.uMare.value; C.ergue = segue(C.ergue, 0, dt * 5); C.prof = segue(C.prof, .30, dt * 5); const tranco = .45 + .75 * abs(sin(C.fs)); if (chama) { C.boca = .5; vai(dt, rumo, d < 5.5 ? -1.1 : 0, -9, 4); if ((C.tf = (C.tf || 0) + dt) > 2.2) { C.tf = 0; muda('recua'); som('chiado', { v: 1.2 }); } } else { C.tf = 0; const perto = d < 1.9; C.bote = segue(C.bote, perto ? 1 : 0, dt * 8); C.boca = .45 + .45 * C.bote + .1 * sin(E.t * 5); vai(dt, rumo, d < 1.25 ? -.6 : perto ? .4 : (C.seco > .5 ? 3.0 * tranco : 5.4), -9, 4.5); if (d < 1.75 && C.bote > .55 && C.garra < .2 && abs(eu.y + .6 - C.y) < 1.7) { arranha(.20); C.bote = 0; if (++C.acertos > 1) muda('recua'); } }
    if ((C.tc -= dt) < 0) { C.tc = sorte(1.4, 2.8); som('chiado', { v: 1 }); } if (agua && C.seco < .2) { muda('caca'); C.tb = .3; } else if (ida > 21 || alto > 2.1 || k > 14 || (d > 17 && k > 4)) muda('recua');
  } else if (est === 'recua') { // volta para o mar, de costas para a terra
    const [a, b] = inclinacao(C.x, C.z, 1.6), l = hypot(a, b); C.bote = segue(C.bote, 0, dt * 5); C.boca = .25; vai(dt, l > .015 ? atan2(-a, -b) : atan2(C.ox - C.x, C.oz - C.z), 2.7, -9, 2.6); if (fundo(C.x, C.z) > .95) { muda('caca'); C.tb = sorte(3, 5); C.a = atan2(C.x - eu.x, C.z - eu.z); } if (k > 14) muda('foge');
  } else if (est === 'ferida') { C.boca = 1 - ss(.3, .9, k); vai(dt, C.dir, -.9 * (1 - ss(0, .7, k)), -9); if (k > .95) { muda(C.seco > .4 ? 'recua' : 'caca'); C.a = atan2(-dx, -dz); C.tb = sorte(1.8, 3); } } else if (est === 'foge') { const [a, b] = inclinacao(C.x, C.z, 2.2), l = hypot(a, b); C.ergue = segue(C.ergue, 0, dt * 4); C.bote = segue(C.bote, 0, dt * 5); C.boca = .3; const fd = fundo(C.x, C.z); vai(dt, l > .012 ? atan2(-a, -b) : rumo + PI, C.seco > .4 ? 3.2 : 6.2, -9, 3); C.prof = segue(C.prof, fd > 1.2 ? min(2.6, fd - .2) : .4, dt * 1.6); if ((C.prof > 1.7 && k > 2.2) || k > 9) { bolhas(C.x, C.y, C.z, 14, .5); const g = C.ganhou; largaCaca(); C.vida = 3; some(); E.folga = g ? sorte(170, 260) : sorte(28, 50); return; } }
  assenta(dt); LUTA.on = est !== 'foge'; LUTA.nome = 'Sereia das Cinzas';
}
/** distância do pirata até a água funda mais perto */
function beira(x, z) { for (const r of [1.5, 3, 4.5, 6, 7.5, 9]) for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; if (fundo(x + sin(a) * r, z + cos(a) * r) > .55) return r; } return 99; }
/** a origem do mundo andou */
export function deslocaCz(dx, dz) { C.x += dx; C.z += dz; } void cena; void PARAM; void NAVIO;
