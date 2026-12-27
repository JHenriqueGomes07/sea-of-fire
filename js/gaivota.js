// Gaivotas: cada uma tem o seu pedaço de praia. Voam, planam, procuram peixe olhando para baixo, mergulham, saem com ele no bico, fogem das que querem roubar, pousam, comem, andam, se limpam, boiam nas ondas e dormem de noite.
import { U, V3, Q } from './nucleo.js';
import { chao, inclinacao, mata, LUGAR, CASA, MAR, daqui } from './mundo.js';
import { HORA } from './ceu.js';
import { TEMPO } from './clima.js';
import { foraTroncos } from './fisica.js';
import { alturaMar, normalMar, carimba } from './agua.js';
import { respingo, bolhas, solta, GOTA } from './particulas.js';
import { Bando } from './bicho.js';
import { Ave } from './voo.js';
import { cl, ang, ss, sorte, um, vai, visto, BARULHO, VOZ } from './andar.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random, floor } = Math, leve = Q.nome === 'leve', N = leve ? 10 : 15, TAM = 1.12;
let JOG, NAVIO, cria, bota, zera, fecha, naVila; /** partes do jogo que chegam depois (js/bichos.js), para ninguém se esperar em círculo */ export const liga = (m) => { ({ JOG, NAVIO, cria, bota, zera, fecha, naVila } = m); };
export const GAIV = { L: [], pousos: [], grita: null };
/** lugares altos onde as gaivotas gostam de pousar: { x, y, z } ou função que devolve a posição (navio balançando) */
export function pouso(p) { const o = { p, ocup: null, lugar: LUGAR.monta }; GAIV.pousos.push(o); return o; }
export function tiraPouso(o) { const i = GAIV.pousos.indexOf(o), b = o.ocup; if (i >= 0) GAIV.pousos.splice(i, 1); if (b) { o.ocup = null; b.alvo = null; if (b.est === 'chao' || b.est === 'pousa') sai(b); } }
export function tiraPousos(l) { for (const o of [...GAIV.pousos]) if (o.lugar === l) tiraPouso(o); }

let B = null, PX = null; const _a = V3(), _b = V3(), _n = V3(), noite = () => HORA.luz > .55 || TEMPO.chuva > .22, /* na chuva elas também pousam e se encolhem */ mar = () => U.uMare.value, onde = (o) => typeof o.p === 'function' ? o.p() : o.p, livra = (b) => { if (b.alvo) { b.alvo.ocup = null; b.alvo = null; } };
const noCais = (x, z) => CASA && abs(x - 22) < 17 && z > 2 && z < 78, grita = (b) => GAIV.grita && GAIV.grita(b.p);
export function criaGaivotas() {
  B = new Bando('gaivota', N, { d: [9, 21], alcance: 430 }); PX = cria('peixe_bico', 8, 'peixe', { de: 'peixe_guaiuba', rug: .26, prata: .35, dupla: true, alcance: 60, d1: 9 });
  for (let i = 0; i < N; i++) { const b = new Ave('gaivota', TAM * sorte(.94, 1.08)); Object.assign(b, { i, w: V3(), m: V3(), c: V3(), est: 'voa', t: 0, tw: 0, ta: 0, ato: 'para', fome: random() * 1.4, cansa: random() * 1.2, alvo: null, peixe: null, vivo: 0, susto: 0, medo: sorte(3.4, 5.6), some: false, ts: 0, foco: random() < .5 }); GAIV.L.push(b); }
}
/** recomeça todas em volta do ponto dado */
export function espalhaGaivotas(jog) { for (const b of GAIV.L) { livra(b); b.peixe = null; b.some = false; renasce(b, jog, true); if (random() < .4) { const q = praia(b.c.x, b.c.z, 3, 26, jog); if (q) { b.poeEm(q.x, q.y, q.z, random() * 6.28); noChao(b, sorte(6, 40)); b.ab = b.rec = 0; b.quadro(1); } } } }

// ---------------------------------------------------------------- lugares
/** o pedaço de costa de cada uma: longe das outras, e só três no cais */
function ancora(b, jog, esconde) {
  let cais = 0; for (const o of GAIV.L) if (o !== b && !o.some && noCais(o.c.x, o.c.z)) cais++;
  for (let k = 0; k < 46; k++) { const a = random() * 6.283, d = sorte(16, k < 26 ? 105 : 150), x = jog.x + sin(a) * d, z = jog.z + cos(a) * d, h = chao(x, z); if (h > 1.8 || h < -7) continue; if (noCais(x, z) && cais > 2) continue; const e = k < 26 ? 17 : 8; if (GAIV.L.some((o) => o !== b && !o.some && hypot(o.c.x - x, o.c.z - z) < e)) continue; if (esconde && visto(_a.set(x, 10, z), 2)) continue; b.c.set(x, 0, z); return true; }
  return false;
}
function renasce(b, jog, ja) {
  b.nav = false; if (ancora(b, jog, !ja)) { b.some = false; b.poeEm(b.c.x + sorte(-9, 9), sorte(7, 17), b.c.z + sorte(-9, 9), random() * 6.28); b.vel = 8; b.vert = 0; b.ab = b.rec = b.abA = b.recA = 1; vaga(b); return; }
  // no meio do mar: três ou quatro acompanham o navio, as outras ficam em terra
  if (!NAVIO.atracado && NAVIO.vela > .2 && MAR.costa < 1500 && GAIV.L.filter((o) => o.nav && !o.some).length < 4) { const a = NAVIO.dir + PI + sorte(-.9, .9), d = sorte(40, 80); b.some = false; b.nav = true; b.est = 'segue'; b.ls = sorte(-9, 9); b.lf = sorte(-6, 9); b.poeEm(NAVIO.x + sin(a) * d, sorte(16, 26), NAVIO.z + cos(a) * d, NAVIO.dir); b.vel = 9; return; }
  b.some = true; b.ts = sorte(2, 4);
}
const seco = (x, z, h) => h > mar() + .22 && h < 1.5 && hypot(...inclinacao(x, z, 1)) < .34 && !naVila(x, z, 1) && !foraTroncos(_b.set(x, h, z), .5);
/** um lugar de areia para pousar perto de (x0,z0) */
function praia(x0, z0, r0, r1, jog) { for (let k = 0; k < 44; k++) { const a = random() * 6.283, d = sorte(r0, r1), x = x0 + sin(a) * d, z = z0 + cos(a) * d, h = chao(x, z); if (!seco(x, z, h) || (jog && hypot(x - jog.x, z - jog.z) < 9)) continue; return V3(x, h, z); } return null; }
function agua(x0, z0, r0, r1, a, b) { for (let k = 0; k < 30; k++) { const t = random() * 6.283, d = sorte(r0, r1), x = x0 + sin(t) * d, z = z0 + cos(t) * d, f = mar() - chao(x, z); if (f > a && f < b && hypot(x - JOG.p.x, z - JOG.p.z) > 5 && longeDoNavio(x, z) > 3) return V3(x, 0, z); } return null; }
/** distância até o casco (negativa por cima dele) */
function longeDoNavio(x, z) { const F = NAVIO.f; if (!F) return 99; const dx = x - NAVIO.x, dz = z - NAVIO.z, s = sin(NAVIO.dir), c = cos(NAVIO.dir), lx = dx * c - dz * s, lz = dx * s + dz * c, q = F.casco, a = max(q[0] - lz, lz - q[1]), l = abs(lx) - (F.meia || 5); return max(a, l); }

// ---------------------------------------------------------------- decisões
function vaga(b) { b.est = 'voa'; const a = random() * 6.283, d = sorte(9, 40); b.w.set(b.c.x + sin(a) * d, sorte(6, 18), b.c.z + cos(a) * d); if (noCais(b.w.x, b.w.z) && !noCais(b.c.x, b.c.z)) { b.w.x = b.c.x; b.w.z = b.c.z; } b.tw = sorte(5, 11); }
function pesca(b) { const q = agua(b.c.x, b.c.z, 4, 48, .7, 6.5); if (!q) return false; livra(b); b.m.copy(q); b.est = 'procura'; b.t = sorte(3, 8); b.tw = 0; return true; }
/** escolhe onde pousar: estaca, mastro ou pedra alta (se houver uma livre por perto) ou areia */
function desce(b, comPeixe) {
  livra(b); const jog = JOG.p; if (random() < (comPeixe ? .15 : .38)) { let nc = 0; for (const o of GAIV.pousos) if (o.ocup && noCais(onde(o).x, onde(o).z)) nc++; const L = GAIV.pousos.filter((o) => { if (o.ocup || !daqui(o)) return false; const q = onde(o), d = hypot(q.x - b.p.x, q.z - b.p.z); return d > 8 && d < 95 && hypot(q.x - jog.x, q.z - jog.z) > 7 && !(noCais(q.x, q.z) && nc > 2); }); if (L.length) { const o = um(L); o.ocup = b; b.alvo = o; b.est = 'pousa'; b.t = 26; return true; } }
  if (!comPeixe && random() < .25) { const q = agua(b.c.x, b.c.z, 5, 45, .8, 9); if (q) { b.alvo = { p: q, mar: true }; b.est = 'pousa'; b.t = 26; return true; } }
  const q = praia(comPeixe ? b.p.x : b.c.x, comPeixe ? b.p.z : b.c.z, 6, comPeixe ? 60 : 42, jog) || praia(b.c.x, b.c.z, 2, 80, jog); if (!q) return false; b.alvo = { p: q, praia: true }; b.est = 'pousa'; b.t = 26; return true;
}
function proximo(b) { const r = random(); if (b.peixe) return desce(b, true) || vaga(b); if (b.vivo > 0) return vaga(b); if (noite()) return (r < .8 && desce(b)) || vaga(b); if (b.fome > 1 ? r < .62 : r < .12) if (pesca(b)) return; if (b.cansa > 1 && r > .3 && desce(b)) return; vaga(b); }
function noChao(b, t) { b.est = 'chao'; b.t = t; b.cansa = 0; b.dePe(); b.vel = 0; b.ato = 'para'; b.ta = sorte(.6, 2); b.dr = b.dir; }
/** levanta voo; de = de onde vem o susto */
function sai(b, de) { livra(b); const dir = de ? atan2(b.p.x - de.x, b.p.z - de.z) + sorte(-.6, .6) : b.dir + sorte(-.5, .5), dagua = b.est === 'boia' || b.est === 'emerge'; b.decola(dir, de ? 1.15 : 1); b.vivo = de ? 3 : 1; vaga(b); if (de) { b.w.set(b.p.x + sin(dir) * 26, sorte(9, 17), b.p.z + cos(dir) * 26); b.tw = 5; } else if (random() < .5) { b.w.set(b.p.x + sin(dir) * 20, sorte(6, 13), b.p.z + cos(dir) * 20); } if (dagua) { gotas(b.p, 5); VOZ.toca('agua', 'borrifo', { p: b.p, ref: 4, v: .22, var: .15 }); } if (de || random() < .4) grita(b); }
function gotas(p, n) { for (let i = 0; i < n; i++) { const a = random() * 6.28, v = sorte(.4, 1.4); solta(GOTA, p.x + cos(a) * .1, p.y + .12, p.z + sin(a) * .1, cos(a) * v, sorte(.6, 2), sin(a) * v, .6, sorte(.018, .04), { grav: 1 }); } }
BARULHO.push((p, r) => { for (const b of GAIV.L) { if (b.some) continue; const d = hypot(b.p.x - p.x, b.p.z - p.z, b.p.y - p.y); if (d < r && (b.est === 'chao' || b.est === 'boia')) { b.susto = .05 + d / 160 + random() * .35; b.de = V3(p.x, p.y, p.z); } else if (d < r * .6 && b.est !== 'dentro' && b.est !== 'mergulha') { livra(b); b.vivo = 3; vaga(b); const a = atan2(b.p.x - p.x, b.p.z - p.z) + sorte(-.7, .7); b.w.set(b.p.x + sin(a) * 34, sorte(14, 24), b.p.z + cos(a) * 34); b.tw = 5; if (random() < .4) grita(b); } } });
function pegou(b) { const g = random(); b.peixe = { e: sorte(.17, .25), t: 0, f: random() * 9, tom: g < .35 ? [.55, .60, .66, .85] : g < .6 ? [.30, .40, .52, .7] : null }; b.fome = 0; }
/** as que estão por perto e veem o peixe vão atrás */
function chama(b) { let n = 0; for (const o of GAIV.L) if (o !== b && !o.some && !o.peixe && n < 2 && (o.est === 'voa' || o.est === 'procura') && o.p.distanceTo(b.p) < 60 && random() < .7) { livra(o); o.est = 'persegue'; o.presa = b; o.t = sorte(5, 10); o.tg = sorte(0, 1); n++; } }

// ---------------------------------------------------------------- o que cada uma está fazendo
/** altura segura naquele rumo: por cima do mato, das casas e do navio */
function alto(b, y) { const p = b.p, s = sin(b.dir), c = cos(b.dir); let h = -9; for (const k of [0, 7, 15]) { const x = p.x + s * k, z = p.z + c * k; h = max(h, chao(x, z) + (mata(x, z) > .3 ? 10 : naVila(x, z, 2) ? 9.5 : 3.2)); if (longeDoNavio(x, z) < 3.5) h = max(h, 25); } return max(y, h, mar() + 3); }
const piso = (x, z) => max(chao(x, z), mar());
const EST = {
  voa(b, dt) { b.fome += dt / 34; b.cansa += dt / 26; b.vivo -= dt; const d = b.voa(dt, b.w.x, alto(b, b.w.y), b.w.z, { forca: b.vivo > 0 ? 1.15 : 0, olhaBaixo: b.fome > .8 ? .5 : .15, piso, folga: 1.6 }); b.tw -= dt; if (d < 7 || b.tw < 0) proximo(b); },
  segue(b, dt) { // acompanha o navio, planando no vento das velas
    const n = NAVIO, s = sin(n.dir), c = cos(n.dir), t = U.uT.value, f = n.f.casco[0] - 5 + b.lf + 5 * sin(t * .13 + b.i), l = b.ls + 4 * sin(t * .19 + b.i * 2); if (n.atracado || n.vel < .8 || MAR.costa < 60) { b.nav = false; b.c.set(b.p.x, 0, b.p.z); vaga(b); return; }
    const x = n.x + s * f + c * l, z = n.z + c * f - s * l, d = hypot(x - b.p.x, z - b.p.z), k = (x - b.p.x) * s + (z - b.p.z) * c; b.voa(dt, x + s * 14, 13 + 5 * sin(b.i * 3.1) + 2.5 * sin(t * .23 + b.i), z + c * 14, { vel: cl(n.vel * 1.02 + k * .35, 4.2, 14), olhaBaixo: .4 }); if (d > 160) b.some = true; },
  procura(b, dt) {
    b.t -= dt; if ((b.tw -= dt) < 0) { const a = random() * 6.28, d = sorte(4, 13); b.w.set(b.m.x + sin(a) * d, sorte(5, 8), b.m.z + cos(a) * d); b.tw = sorte(1.6, 3.4); } b.voa(dt, b.w.x, max(b.w.y, mar() + 4.5), b.w.z, { vel: 6.2, olhaBaixo: 1, piso, folga: 2 });
    if (b.t < 0) { const k = (b.p.y - mar()) * .55 + 1, x = b.p.x + sin(b.dir) * k, z = b.p.z + cos(b.dir) * k, f = mar() - chao(x, z); if (f > .6 && f < 9 && longeDoNavio(x, z) > 2 && b.p.y > 3.5) { b.m.set(x, mar(), z); b.est = 'mira'; b.t = sorte(.35, .7); } else if (b.t < -9) proximo(b); } },
  mira(b, dt) { // para no ar um instante, batendo as asas, com os olhos no peixe
    b.t -= dt; b.voa(dt, b.m.x, b.p.y + .3, b.m.z, { vel: 1.2, freio: .55, forca: 1, olhaBaixo: 1, agil: 2 }); if (b.t < 0) { b.est = 'mergulha'; b.vq = 2.5; if (random() < .5) grita(b); } },
  mergulha(b, dt) {
    const p = b.p, lv = alturaMar(b.m.x, b.m.z), dx = b.m.x - p.x, dz = b.m.z - p.z, h = hypot(dx, dz), dy = lv - .2 - p.y, d = hypot(h, dy) || .1; b.vq = min(12, b.vq + 17 * dt); const k = b.vq * dt / d; p.x += dx * k; p.z += dz * k; p.y += dy * k; b.vel = b.vq * h / d; b.vert = b.vq * dy / d; b.dir += ang(atan2(dx, dz) - b.dir) * vai(dt, h > .3 ? 7 : 0); b.ban *= 1 - vai(dt, 6); b.am *= 1 - vai(dt, 9); b.freio *= 1 - vai(dt, 9);
    b.abA = d > 1.4 ? .46 : .30; b.recA = 1; const A = b.A; A.inc = -min(1.35, atan2(-dy, h)); b.r.inc = 9; A.lq = .1; A.rp = 0; b.cabeca(.05, .05, .1); if (p.y < lv + .02 || d < b.vq * dt * 1.2) { b.r.inc = 5; b.est = 'dentro'; b.t = b.T = sorte(.45, .8); b.lv = lv; respingo(p.x, lv, p.z, .42, sin(b.dir), cos(b.dir)); carimba(p.x, p.z, .55, .55, 0, .9, .8); VOZ.toca('agua', 'borrifo', { p, ref: 8, v: .75, t: 1.15, var: .1 }); } },
  dentro(b, dt) { const p = b.p, lv = alturaMar(p.x, p.z); b.t -= dt; const k = 1 - max(0, b.t) / b.T; p.x += sin(b.dir) * dt * .9; p.z += cos(b.dir) * dt * .9; p.y = lv - .115 * b.e - sin(PI * k) * .34; b.abA = .32; b.A.inc = -.9 + 1.1 * k; b.cabeca(); if (random() < dt * 20) bolhas(p.x, p.y, p.z, 1, .12); if (b.t < 0) { b.est = 'emerge'; b.t = b.T = sorte(.8, 1.5); if (random() < .78) pegou(b); else b.fome = .75; gotas(p, 7); carimba(p.x, p.z, .4, .4, 0, .5, .5); } },
  emerge(b, dt) { b.t -= dt; flutua(b, dt); const k = b.T - b.t; b.A.gc += k < .7 ? sin(k * 26) * .5 : 0; b.A.rc = k < .7 ? cos(k * 26) * .3 : 0; if (b.t < 0) { if (b.peixe && random() < .34) { b.est = 'boia'; b.t = sorte(9, 22); b.ato = 'come'; b.ta = 0; return; } const tem = b.peixe; sai(b); if (tem) { b.peixe = tem; if (!desce(b, true)) vaga(b); chama(b); } } },
  persegue(b, dt) { const o = b.presa; b.t -= dt; if (!o || !o.peixe || b.t < 0 || o.est === 'chao') { b.presa = null; if (o && o.est === 'chao' && random() < .5 && desce(b, true)) return; vaga(b); return; } const d = b.p.distanceTo(o.p); b.voa(dt, o.p.x - sin(o.dir) * .7, max(o.p.y + .5, mar() + 1.5), o.p.z - cos(o.dir) * .7, { vel: d > 5 ? 11.5 : 9, agil: 1.7, forca: 1, puxa: 1.3, piso }); if ((b.tg -= dt) < 0) { b.tg = sorte(1.2, 3); grita(b); } if (d < 1.5 && random() < dt * .30) { b.peixe = o.peixe; o.peixe = null; b.peixe.t = 0; grita(o); if (!desce(b, true)) vaga(b); livra(o); o.est = 'persegue'; o.presa = b; o.t = sorte(3, 6); o.tg = .3; } },
  pousa(b, dt, jog) {
    b.t -= dt; const o = b.alvo; if (!o || b.t < 0) { livra(b); vaga(b); return; } const q = onde(o), dj = hypot(q.x - jog.x, q.z - jog.z, (q.y - jog.y) * .7); if (dj < b.medo + 1) { livra(b); b.vivo = 1; if (!(b.peixe && desce(b, true))) vaga(b); return; }
    let y = q.y; if (o.mar) y = alturaMar(q.x, q.z) - .113 * b.e; const d = hypot(q.x - b.p.x, q.z - b.p.z), cacada = b.peixe && d > 12 && GAIV.L.some((g) => g.presa === b), lon = d > 16 ? alto(b, 0) - (y + (d - .6) * .3) : 0;
    if (lon > 0 && d > 24) b.voa(dt, q.x, alto(b, 0), q.z, { piso, folga: 1.4 }); else if (cacada) b.voa(dt, q.x + cos(b.dir) * 9 * sin(U.uT.value * 1.9 + b.i), y + min(9, d * .3), q.z - sin(b.dir) * 9 * sin(U.uT.value * 1.9 + b.i), { vel: 10, agil: 1.8, forca: .9, piso, folga: 1 }); else if (b.pousa(dt, q.x, y, q.z)) { if (o.mar) { b.est = 'boia'; b.t = sorte(12, 40); b.ato = 'para'; b.ta = 1; b.alvo = null; gotas(b.p, 6); carimba(b.p.x, b.p.z, .5, .4, 0, .5, .4); VOZ.toca('agua', 'borrifo', { p: b.p, ref: 4, v: .25, t: 1.2, var: .1 }); } else { noChao(b, noite() ? sorte(60, 200) : sorte(14, 48)); if (b.peixe) { b.ato = 'come'; b.ta = 0; } else if (random() < .35) { b.ato = 'chama'; b.ta = 0; } } } },
  chao(b, dt, jog) {
    const p = b.p, o = b.alvo; b.t -= dt; b.fome += dt / 70; let alta = false; if (o && !o.praia) { const q = onde(o); alta = true; if (typeof o.p === 'function') { p.copy(q); b.ps.planta(p, b.dir, b.e, () => p.y); } b.h = q.y; }
    const dj = hypot(p.x - jog.x, p.z - jog.z, (p.y - jog.y) * .7), lim = b.medo * (JOG.velo > 3 ? 1.55 : 1) + (JOG.modo === 'nado' ? -1 : 0); if (dj < lim && b.susto <= 0) { b.susto = random() * .15 + .01; b.de = V3(jog.x, jog.y, jog.z); for (const g of GAIV.L) if (g !== b && g.est === 'chao' && g.susto <= 0 && g.p.distanceTo(p) < 7) { g.susto = sorte(.15, .7); g.de = b.de; } }
    if (!alta && alturaMar(p.x, p.z) > chao(p.x, p.z) + .10) { b.t = min(b.t, 0); } if (b.t < 0 && b.ato !== 'come') { sai(b); return; } b.dePe(); ATO[b.ato](b, dt, alta); },
  boia(b, dt, jog) { b.t -= dt; b.fome += dt / 60; const dj = hypot(b.p.x - jog.x, b.p.z - jog.z); if ((dj < b.medo + 1.5 || longeDoNavio(b.p.x, b.p.z) < 2.2) && b.susto <= 0) { b.susto = .05; b.de = V3(jog.x, 0, jog.z); if (dj > 9) b.de = V3(NAVIO.x, 0, NAVIO.z); } flutua(b, dt); if (b.ato === 'come') ATO.come(b, dt, true); else { b.olha(dt, .8); if ((b.ta -= dt) < 0) { b.ta = sorte(3, 9); b.vira = b.dir + sorte(-1.4, 1.4); } } if (b.vira !== undefined) b.dir += cl(ang(b.vira - b.dir), -1, 1) * vai(dt, .9); if (mar() - chao(b.p.x, b.p.z) < .35) b.t = min(b.t, 0); if (b.t < 0 && b.ato !== 'come') sai(b); },
};
/** boiando: sobe, desce e inclina com a onda */
function flutua(b, dt) { const p = b.p, y = alturaMar(p.x, p.z) - .113 * b.e, w = U.uVento.value; p.y += (y - p.y) * vai(dt, 12); p.x += w.x * .10 * dt; p.z += w.y * .10 * dt; b.dePe(); b.recA = 1; b.ps.planta(p, b.dir, b.e, () => p.y); normalMar(p.x, p.z, .35, _n); const s = sin(b.dir), c = cos(b.dir); b.A.inc = .06 - (_n.x * s + _n.z * c) * .8; b.ban += (-(_n.x * c - _n.z * s) * .8 - b.ban) * vai(dt, 6); b.am = 0; b.freio = 0; }
/** o que ela faz em pé */
const ATO = {
  troca(b, alta) { const r = random(); if (noite()) { b.ato = 'dorme'; b.ta = sorte(20, 60); return; } if (alta) { b.ato = r < .5 ? 'para' : r < .78 ? 'limpa' : r < .92 ? 'chama' : 'vira'; } else b.ato = r < .26 ? 'para' : r < .62 ? 'anda' : r < .82 ? 'bica' : r < .93 ? 'limpa' : 'chama'; b.ta = b.ato === 'chama' || b.ato === 'bica' ? 0 : b.ato === 'anda' ? sorte(1.2, 4.5) : b.ato === 'limpa' ? sorte(3, 6.5) : sorte(1.2, 4); b.dr = b.dir + (b.ato === 'anda' ? sorte(-1.4, 1.4) : b.ato === 'vira' ? sorte(-2, 2) : 0); b.n = 1 + floor(random() * 4); b.tb2 = 0; },
  pisa(b, dt, v, alta) { b.dir += cl(ang(b.dr - b.dir), -1, 1) * vai(dt, 5); b.anda(dt, v, alta ? () => b.h : chao); },
  para(b, dt, alta) { b.olha(dt); ATO.pisa(b, dt, 0, alta); if ((b.ta -= dt) < 0) ATO.troca(b, alta); },
  vira(b, dt, alta) { ATO.para(b, dt, alta); },
  anda(b, dt, alta) { const v = b.J.anda * (b.i % 3 ? 1 : 1.35), p = b.p, x = p.x + sin(b.dir) * .5, z = p.z + cos(b.dir) * .5, h = chao(x, z), ok = seco(x, z, h) && h < 2.2; if (!ok) b.dr = b.dir + (b.i % 2 ? 1.3 : -1.3); b.olha(dt, .4); b.A.p1 += .05 * sin(b.ps.t * 12.6); ATO.pisa(b, dt, ok ? v : 0, alta); if ((b.ta -= dt) < 0) ATO.troca(b, alta); },
  bica(b, dt, alta) { b.ta += dt; const T = .62, k = (b.ta % T) / T, q = ss(0, .32, k) * (1 - ss(.45, .9, k)); b.A.inc = b.J.inc - .52 * q; b.cabeca(.2 - 1.25 * q, .2 - .75 * q, -.5 - .1 * q, 0, 0, 0, q > .5 ? .22 : -.04); b.r.p1 = b.r.p2 = b.r.p3 = 16; b.r.inc = 14; ATO.pisa(b, dt, 0, alta); if (b.ta > T * b.n) { b.r.p1 = b.r.p2 = 8; b.r.p3 = 10; b.r.inc = 5; ATO.troca(b, alta); } },
  limpa(b, dt, alta) { const l = b.i % 2 ? 1 : -1, t = U.uT.value; b.cabeca(.02, -.35 + .10 * sin(t * 9), -.95 + .16 * sin(t * 11), 1.05 * l, .95 * l, .45 * l, .10 + .10 * sin(t * 14)); b.A.inc = b.J.inc - .06; ATO.pisa(b, dt, 0, alta); if ((b.ta -= dt) < 0) ATO.troca(b, alta); },
  chama(b, dt, alta) { b.ta += dt; const t = b.ta, baixo = ss(0, .28, t) * (1 - ss(.35, .7, t)), cima = ss(.45, .8, t) * (1 - ss(1.9, 2.3, t)), g = cima * (.55 + .45 * sin(t * 19)); b.cabeca(.2 - .95 * baixo + .55 * cima, .2 - .5 * baixo + .45 * cima, -.5 + .1 * baixo + .35 * cima, 0, 0, 0, -.04 + .55 * max(0, g) + .25 * baixo); b.A.inc = b.J.inc + .1 * cima; if (!b.gr && t > .5) { b.gr = true; grita(b); } ATO.pisa(b, dt, 0, alta); if (t > 2.5) { b.gr = false; ATO.troca(b, alta); } },
  dorme(b, dt, alta) { b.cabeca(.05, -.1, -.62, 1.45, 1.35, .1); b.A.inc = b.J.inc - .14; b.A.y = -.022 + .003 * sin(U.uT.value * 1.6 + b.i); ATO.pisa(b, dt, 0, alta); if (!noite()) { b.t = min(b.t, sorte(2, 12)); ATO.troca(b, alta); } },
  /** sacode o peixe, ajeita de cabeça para dentro, joga o pescoço para trás e engole */
  come(b, dt, alta) { b.ta += dt; const t = b.ta, sac = ss(.15, .3, t) * (1 - ss(1.1, 1.3, t)), so = ss(1.25, 1.65, t) * (1 - ss(3.0, 3.5, t)), gol = ss(2.2, 2.5, t) * (1 - ss(2.9, 3.3, t)); b.cabeca(.2 - .45 * sac + .62 * so, .2 - .2 * sac + .5 * so + .12 * gol * sin(t * 16), -.5 + .2 * sac + .78 * so, 0, sac * .55 * sin(t * 24), sac * .4 * cos(t * 24), t < 2.4 ? .16 + .16 * so + .10 * so * sin(t * 13) : -.04); b.r.gc = 24; b.r.rc = 20; b.A.inc = b.J.inc + .16 * so; if (b.peixe) b.peixe.k = ss(1.35, 1.7, t) + ss(1.75, 2.4, t); if (t > 2.42) b.peixe = null; if (b.est !== 'boia') ATO.pisa(b, dt, 0, alta); if (t > 3.6) { b.r.gc = 9; b.r.rc = 7; if (b.est === 'boia') { b.ato = 'para'; b.ta = 2; } else { ATO.troca(b, alta); if (random() < .5) { b.ato = 'limpa'; b.ta = 3; } } } },
};
/** o peixe no bico: atravessado enquanto leva; de ponta para dentro quando engole */
function peixe(b, dt) { const q = b.peixe; q.t += dt; q.f += dt * 24; b.ponta(_a, -.035); b.ponta(_b, .065); _b.sub(_a).normalize(); const k = q.k || 0, a = min(1, k), g = max(0, k - 1), s = sin(b.dir), c = cos(b.dir), x = c * (1 - a) - _b.x * a, y = -.22 * (1 - a) - _b.y * a, z = -s * (1 - a) - _b.z * a; _a.addScaledVector(_b, a * q.e * .42 - g * q.e * .72); _a.y -= .012 * (1 - a); bota(PX, _a, x, y, z, 1.35 * (1 - a), q.e * (1 - .45 * g), q.f, q.t < 9 ? 1.6 * (1 - a) * (.35 + .65 * max(0, sin(q.t * 2.3))) : .15, 0, 0, q.tom); }

export function atualizaGaivotas(dt, jog) {
  if (!B) return; B.zera(); zera(PX); dt = min(dt, .06);
  for (const b of GAIV.L) {
    if (b.some) { if ((b.ts -= dt) < 0) { b.ts = sorte(2, 4); renasce(b, jog, false); } continue; }
    if (b.susto > 0 && (b.susto -= dt) <= 0) { b.susto = 0; if (b.est === 'chao' || b.est === 'boia') { if (b.ato === 'come' && b.peixe && random() < .5) b.peixe = null; const tem = b.peixe; b.r.p1 = b.r.p2 = 8; b.r.p3 = 10; b.r.inc = 5; b.r.gc = 9; b.r.rc = 7; sai(b, b.de); b.peixe = tem; } }
    EST[b.est](b, dt, jog); if (b.some) continue; const dj = hypot(b.p.x - jog.x, b.p.z - jog.z), v = visto(b.p, 1.5); if (!b.nav && dj > 175 && (!v || dj > 330)) { livra(b); b.peixe = null; renasce(b, jog, dj > 330); continue; }
    b.quadro(dt); if (!v) continue; b.desenha(B, null, .006); if (b.peixe) peixe(b, dt);
  }
  B.fecha(); fecha(PX);
}
/** o mapa mudou de origem: tudo anda junto */
export function deslocaGaivotas(dx, dz) { for (const b of GAIV.L) { b.muda(dx, dz); for (const v of [b.w, b.m, b.c]) { v.x += dx; v.z += dz; } if (b.de) b.de = V3(b.de.x + dx, b.de.y, b.de.z + dz); if (b.alvo && (b.alvo.praia || b.alvo.mar)) { b.alvo.p.x += dx; b.alvo.p.z += dz; } else if (b.alvo && !daqui(b.alvo)) { livra(b); if (b.est === 'chao' || b.est === 'pousa') vaga(b); } } }
/** para os testes: manda a gaivota i fazer alguma coisa */
export const PROVA_G = { EST, ATO, pesca, desce, vaga, pegou, chama, noChao, sai, get B() { return B; } };
