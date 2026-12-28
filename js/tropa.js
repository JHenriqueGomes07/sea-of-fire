// A gente da abordagem: quem defende o navio parado e os seus piratas que atravessam junto. Andam pelo convés, pelas escadas e pelas pranchas, levados pelo balanço dos dois navios,
// com o mesmo corpo e a mesma briga dos moradores da cidade (cidadaos.js, multidao.js, luta.js).
import { THREE, V3, Q, cena, camera } from './nucleo.js';
import { NAVIO, levaJunto } from './navio.js';
import { ABORDA, caminho } from './abordagem.js';
import { Morador, CID } from './cidadaos.js';
import { PESSOAS } from './povo.js';
import { MULT } from './multidao.js';
import { punho } from './jeitos.js';
import { JOG, chaoEm } from './jogador.js';
import { Lutador, PIRATA, OUTROS, passoBrigas } from './luta.js';
import { ADVERS } from './punhos.js';
import { TIROS, naBola } from './acoes.js';
import { grafo, rota } from './tripulacao.js';
import { FICHAS } from './estaleiro.js';
import { cl, sorte, um, visto } from './andar.js';
import { PIR } from './pirata.js';
import { alturaMar } from './agua.js';
import { respingo } from './particulas.js';
import { fala } from './vozbordo.js';
import { PAPO } from './papo.js';
const { sin, cos, min, max, abs, hypot, atan2, floor, PI, random } = Math, volta = (a) => atan2(sin(a), cos(a)), LEVE = Q.nome === 'leve', C = .3;
const _a = V3(), _b = V3(), _c = V3(), _w = V3(), RAIZ = { g: cena };
/** fase: '' ninguém; 'espera' o navio parou; 'alerta' cordas presas; 'luta' pranchas no lugar; 'ganha' ninguém mais resiste. n = o navio; ao = quem quer saber (fn(o que, quem)) */
export const TROPA = { fase: '', n: null, L: [], t: 0, ao: [], cap: null, vencidos: 0 };
const T = TROPA, avisa = (k, e) => { for (const f of T.ao) f(k, e); };
PAPO.gente.push(() => T.L);
export const deles = () => T.L.filter((e) => e.lado === 'deles'), nossos = () => T.L.filter((e) => e.lado === 'nosso');

// ---------------------------------------------------------------- o convés como chão: quanto espaço livre há em cada ponto
const CP = {}, INV = { meu: new THREE.Matrix4(), dele: new THREE.Matrix4() };
const naveDe = (k) => (k === 'meu' ? NAVIO : T.n), idDe = (k) => (k === 'meu' ? NAVIO.id : T.n.id);
function campo(id) {
  if (CP[id]) return CP[id]; const G = grafo(id), d = new Float32Array(G.n); for (let i = 0; i < G.n; i++) { const [a, c, y] = G.L[i]; let m = 1.35; for (let p = -4; p <= 4; p++) for (let q = -4; q <= 4; q++) { if (!p && !q) continue; const r = hypot(p, q) * C - C * .5; if (r < m && G.em(a + p, c + q, y, .37 * max(abs(p), abs(q)) + .05) < 0) m = r; } d[i] = max(.03, m); }
  const R = FICHAS[id].rampas.map(([x0, x1, L]) => { const a = L[0], b = L[L.length - 1], inv = a[0] > b[0]; return { x: (x0 + x1) / 2, m: abs(x1 - x0) / 2 + .12, L: inv ? [...L].reverse() : L, z0: min(a[0], b[0]) - .4, z1: max(a[0], b[0]) + .4 }; });
  return CP[id] = { G, d, R };
}
/** em cima de uma escada: a folga até o corrimão */
function naEscada(R, p) { let m = 0; for (const r of R) { if (p.z < r.z0 || p.z > r.z1) continue; const f = r.m - abs(p.x - r.x); if (f <= m) continue; const L = r.L; let y = L[0][1]; for (let i = 0; i < L.length - 1; i++) { const [a, h] = L[i], [b, k] = L[i + 1]; if (p.z >= a) y = p.z >= b ? k : h + (k - h) * (p.z - a) / (b - a || 1); } if (abs(y - p.y) < 1.1) m = f; } return m; }
/** espaço livre em (x, z) do mundo, na altura y, no convés do navio k */
function livreEm(k, x, y, z) { const F = campo(idDe(k)); _a.set(x, y, z).applyMatrix4(INV[k]); const u = _a.x / C, w = _a.z / C, i0 = floor(u), j0 = floor(w), fu = u - i0, fw = w - j0; let s = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const i = F.G.em(i0 + a, j0 + b, _a.y, .75); if (i >= 0) s += F.d[i] * (a ? fu : 1 - fu) * (b ? fw : 1 - fw); } return F.R.length ? max(s, naEscada(F.R, _a)) : s; }
const PS = [0, 1].map(() => [V3(), V3(), V3(), V3()]); let nPs = 0;
/** espaço livre em cima das pranchas: 0 fora delas */
function naPrancha(x, z) { let m = 0; for (let i = 0; i < nPs; i++) { const P = PS[i]; for (let k = 0; k < 3; k++) { const a = P[k], b = P[k + 1], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1, t = ((x - a.x) * dx + (z - a.z) * dz) / l; if (t < -.15 || t > 1.15) continue; m = max(m, .62 - hypot(a.x + dx * t - x, a.z + dz * t - z)); } } return m; }

// ---------------------------------------------------------------- uma pessoa
let conta = 0; const EUV = { p: JOG.p, vx: 0, vz: 0, v: 0, cg: null };
export class Marujo extends Morador {
  /** o: { nome, corpo, variante, pele, voz, idade, genio, cores, lado, nivel, arma, nav: 'meu'|'dele', p: V3 nas medidas do navio, dir } */
  constructor(o) {
    super([o.nome, o.corpo, o.variante || 'a', o.pele || 'h3', o.idade || 28, o.oficio || 'marujo', o.voz || 'moco', o.juizo ?? 2, o.genio || 'c', 0, 'mar', o.cores || [], '', '', ''], 300 + (conta = (conta + 1) % 60), RAIZ);
    Object.assign(this, { marujo: true, cidadao: true, lado: o.lado, nivel: o.nivel || 3, armaD: o.arma ?? 'espada', nav: o.nav, chao: null, cap: !!o.cap, timbre: o.timbre || '', luta_: !!o.luta, posto_: o.p.clone(), posD: o.dir || 0, est: 'posto', cam2: null, aoChegar: null, vq2: 1.2, tb: random() * .5, tk: 0, armado: false, fraca: o.fraca || 1 });
    this.vc = 3.1; naveDe(o.nav).g.updateMatrixWorld(); this.p.copy(o.p).applyMatrix4(naveDe(o.nav).g.matrixWorld); this.yo = this.p.y; this.dir = naveDe(o.nav).dir + this.posD; this.vira = null; this.posto_.y = o.p.y;
  }
  // ---- o chão
  fo(x, z) { const a = livreEm(this.nav, x, this.p.y, z), b = naPrancha(x, z); return max(a, b); }
  sa(x, z, o) { const e = .22, a = this.fo(x + e, z) - this.fo(x - e, z), b = this.fo(x, z + e) - this.fo(x, z - e), l = hypot(a, b); if (l < 1e-3) { _b.copy(this.posto_).applyMatrix4(naveDe(this.nav).g.matrixWorld); const u = _b.x - x, v = _b.z - z, m = hypot(u, v) || 1; o[0] = u / m; o[1] = v / m; } else { o[0] = a / l; o[1] = b / l; } return o; }
  viz(r) { const L = []; for (const q of T.L) if (q !== this && q.tem && abs(q.p.y - this.p.y) < 1.6 && hypot(q.p.x - this.p.x, q.p.z - this.p.z) < r) L.push(q); if (JOG.modo === 'chao' && abs(JOG.p.y - this.p.y) < 1.6 && hypot(JOG.p.x - this.p.x, JOG.p.z - this.p.z) < r) { EUV.vx = JOG.v.x; EUV.vz = JOG.v.z; EUV.v = hypot(EUV.vx, EUV.vz); L.push(EUV); } return L; }
  pisa() { const r = chaoEm(this.p.x, this.yo, this.p.z, .66, 1.5); if (r.corpo && abs(r.y - this.yo) < 1.5) { this.yo = r.y; this.chao = r.corpo; if (r.corpo.nome === 'presa') this.nav = 'dele'; else if (r.corpo.nome === 'navio') this.nav = 'meu'; } }
  /** o navio andou e balançou: ela vai junto */
  carrega() { const c = this.chao; if (!c) return; const y = this.p.y, g = c.leva ? c.leva(this.p) : c.nome === 'navio' ? levaJunto(this.p) : 0; this.yo += this.p.y - y; this.dir += g; const L = this.luta; if (L) L.olha += g; if (this.vira !== null && this.vira !== undefined) this.vira += g; }
  // ---- andar por um caminho que pode passar de um navio para o outro
  /** vai até p (medidas do navio nav); devolve false se não há caminho */
  vaiNav(nav, p, { v = 1.25, corre = false, fim = null, perto: q = .16 } = {}) { const L = traca(this, nav, p); if (!L) return false; this.cam2 = L; this.alvoN = nav; this.vq2 = corre ? this.vc : v; this.aoChegar = fim; this.perto2 = q; this.tk = 0; this.px = this.p.x; this.pz = this.p.z; this.faz_('nada'); this.guiaF = segue; return true; }
  para2() { this.cam2 = null; this.aoChegar = null; this.guiaF = null; }
  faz_(j) { const k = this.prox || this.jeito; if (!(k && k.k === (j.k || j))) this.faz(j); }
  guia(dt, a0, vq) { const q = this.cam2 && this.cam2[0]; if (q && (q.n === 'pas' || q.p.rampa)) { this.freia = 1; for (const o of this.viz(1.15)) { const x = o.p.x - this.p.x, z = o.p.z - this.p.z, d = hypot(x, z) || .01; if ((x * sin(a0) + z * cos(a0)) / d > .7) this.freia = min(this.freia, d < .7 ? .02 : (d - .55) * 1.8); } this.ga = a0; return a0; } return super.guia(dt, a0, vq); }
  /** a espada na mão, ou guardada */
  saca(v) { if (this.armado === v || !this.tem) return; this.armado = v; this.b.segura(1, v ? 'espada' : null, v ? punho(this, 'r') : undefined); }
  // ---- a cabeça
  pensa(dt) { if (this.ordem) { this.ordem(this, dt); return; } (this.lado === 'deles' ? cabecaDeles : cabecaNossa)(this, dt); }
  /** o pirata encostou a mão (ou a lâmina) em quem ainda não brigava */
  provocado(h) { if (this.est === 'rendido' || this.lado === 'nosso') return ''; const L = this.briga(PIRATA); if (L) return L.leva(h); return ''; }
  briga(contra) { if (this.luta) { if (this.luta.vida <= 0) return null; troca_(this); } this.para2(); this.ordem = null; this.faz('nada', true); this.armado = false; const L = new Lutador(this, { nivel: this.nivel, arma: this.armaD, contra, fim: (como, l) => acabou(this, como, l) }); L.cheia = L.N.vida * this.fraca; L.vida = L.cheia * (this.forca_ ?? 1); this.est = 'luta'; this.tl = 0; return L; }
  papo() { avisa('papo', this); }
  /** '#situação:qual' é uma frase gravada com a voz própria de quem fala */
  diz(k, v) { if (k[0] === '#') { const [s, i] = k.slice(1).split(':'); if (fala(this, this.timbre, s, { i: +(i || 0), legendada: false })) return; } super.diz(k[0] === '#' ? '@2.4' : k, v); }
  tira() { if (this.luta) { const L = this.luta; L.aoFim = () => {}; L.acaba('troca'); } this.tira2(); PESSOAS.delete(this); }
}
/** segue o caminho: devolve para onde ir e com que pressa */
function segue(e, dt) {
  for (let k = 0; k < 4; k++) { const L = e.cam2; if (!L || !L.length) { e.guiaF = null; return [0, 0, 0]; } const q = L[0], u = L.length === 1; noMundo(q, _w); const x = _w.x - e.p.x, z = _w.z - e.p.z, d = hypot(x, z), r = u ? e.perto2 : q.n === 'pas' || q.p.rampa ? .20 : .34; if (d < r && abs(_w.y - e.p.y) < 1.3) { L.shift(); if (q.n === 'pas') e.tk = 0; if (!L.length) { const f = e.aoChegar; e.para2(); if (f) f(e); return [0, 0, 0]; } continue; }
    if (q.n === 'pas' && q.k === (q.ida ? 0 : 3) && d < 1.1 && !passaLivre(e, q)) { e.vira = atan2(x, z); return [0, 0, 0]; }
    if ((e.tk += dt) > 2.2) { e.tk = 0; if (hypot(e.p.x - e.px, e.p.z - e.pz) < .3) { const f = e.aoChegar, v = e.vq2, ult = L[L.length - 1], pr = e.perto2; if (ult.n !== 'pas') { const m = traca(e, ult.n, ult.p); if (m) e.cam2 = m; e.presa_ = (e.presa_ || 0) + 1; if (e.presa_ > 4) { e.presa_ = 0; e.para2(); if (f) f(e); return [0, 0, 0]; } } void v; void pr; } e.px = e.p.x; e.pz = e.p.z; }
    return [x, z, e.vq2 * (u ? min(1, .28 + d * 1.2) : q.n === 'pas' ? .85 : 1)]; }
  return [0, 0, 0];
}
/** ninguém vindo no sentido contrário em cima desta passagem? */
function passaLivre(e, q) { const p = ABORDA.pas[q.i]; if (!p || p.k < 1) return false; for (const o of T.L) if (o !== e && o.cam2 && o.cam2[0] && o.cam2[0].n === 'pas' && o.cam2[0].i === q.i && o.cam2[0].ida !== q.ida && o.sobre) return false; if (JOG.corpo && JOG.corpo.nome === 'passagem' && nPs > q.i) { const P = PS[q.i]; for (const v of P) if (hypot(JOG.p.x - v.x, JOG.p.z - v.z) < 1.6) return false; } return true; }
function noMundo(q, o) { if (q.n === 'pas') return o.copy(PS[q.i][q.k]); return o.copy(q.p).applyMatrix4(naveDe(q.n).g.matrixWorld); }
const local = (k, p, o = V3()) => o.copy(p).applyMatrix4(INV[k]);
/** no meio de uma prancha: em qual passagem e em que pedaço dela */
function trecho(e) { let r = null, m = 1.2; for (let i = 0; i < nPs; i++) for (let k = 0; k < 3; k++) { const a = PS[i][k], b = PS[i][k + 1], dx = b.x - a.x, dz = b.z - a.z, t = cl(((e.p.x - a.x) * dx + (e.p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = hypot(a.x + dx * t - e.p.x, a.z + dz * t - e.p.z); if (d < m) { m = d; r = { i, k }; } } return r; }
/** em cima da ponte ninguém cai para o lado */
function naLinha(e) { const r = trecho(e); if (!r) return; const a = PS[r.i][r.k], b = PS[r.i][r.k + 1], dx = b.x - a.x, dz = b.z - a.z, l = hypot(dx, dz) || 1, t = ((e.p.x - a.x) * dx + (e.p.z - a.z) * dz) / (l * l); if ((r.k === 0 && t < .35) || (r.k === 2 && t > .65)) return; const o = ((e.p.z - a.z) * dx - (e.p.x - a.x) * dz) / l, c = o > .26 ? o - .26 : o < -.26 ? o + .26 : 0; e.p.x += dz / l * c; e.p.z -= dx / l * c; }
/** o caminho de onde ela está até p, no navio nav */
export function traca(e, nav, p) {
  const de = local(e.nav, e.p), L = [], tr = e.chao && e.chao.nome === 'passagem' ? trecho(e) : null;
  if (tr) { const ida = nav === 'dele', W = ABORDA.pas[tr.i], R = W && rota(ida ? W.b.pe : W.a.pe, p, idDe(nav)); if (!R) return null; for (let k = ida ? tr.k + 1 : tr.k; k >= 0 && k <= 3; k += ida ? 1 : -1) L.push({ n: 'pas', i: tr.i, k, ida }); for (const q of R) L.push({ n: nav, p: q }); L.push({ n: nav, p: p.clone() }); return L; }
  if (e.nav === nav) { const R = rota(de, p, idDe(nav)); if (!R) return null; for (const q of R) L.push({ n: nav, p: q }); if (L.length) L[L.length - 1] = { n: nav, p: p.clone() }; else L.push({ n: nav, p: p.clone() }); return L; }
  if (!nPs) return null; const ida = nav === 'dele'; let i = 0, m = 1e9; for (let k = 0; k < nPs; k++) { const a = PS[k][ida ? 0 : 3]; const d = hypot(a.x - e.p.x, a.z - e.p.z) + T.L.filter((o) => o !== e && o.cam2 && o.cam2.some((q) => q.n === 'pas' && q.i === k)).length * 3 + (e.via === k ? -20 : 0); if (d < m) { m = d; i = k; } }
  const W = ABORDA.pas[i]; if (!W) return null; const a = ida ? W.a.pe : W.b.pe, b = ida ? W.b.pe : W.a.pe, R1 = rota(de, a, idDe(e.nav)), R2 = rota(b, p, idDe(nav)); if (!R1 || !R2) return null; for (const q of R1.slice(0, -1)) L.push({ n: e.nav, p: q }); for (const k of ida ? [0, 1, 2, 3] : [3, 2, 1, 0]) L.push({ n: 'pas', i, k, ida }); for (const q of R2) L.push({ n: nav, p: q }); L[L.length - 1] = { n: nav, p: p.clone() }; return L;
}
/** dá para ir em linha reta de a até b no convés? */
function reto(e, b) { const d = hypot(b.x - e.p.x, b.z - e.p.z), n = Math.ceil(d / .3); for (let i = 1; i < n; i++) if (e.fo(e.p.x + (b.x - e.p.x) * i / n, e.p.z + (b.z - e.p.z) * i / n) < .10) return false; return true; }

// ---------------------------------------------------------------- quem luta contra quem
/** larga o adversário de agora e guarda a força que sobrou: quem estava cansado continua cansado */
function troca_(e) { const L = e.luta; if (!L) return; e.forca_ = cl(L.vida / L.cheia, .10, 1); L.aoFim = () => {}; L.acaba('troca'); e.armado = false; }
/** ainda está de pé e não desistiu? */
export const apto = (e) => e.luta_ && e.est !== 'rendido' && !(e.luta && e.luta.vida <= 0);
const vivoL = (e) => e.luta && !e.luta.fora, contraEu = () => T.L.filter((e) => vivoL(e) && e.luta.contra === PIRATA).length;
const naTela = () => JOG.modo === 'chao' && PIRATA.vivo() && JOG.corpo && JOG.corpo.nome !== 'navio';
/** a caça: corre até perto do alvo pelo caminho certo e, com ele na frente, começa a briga */
function caca(e, alvo, dt) {
  const p = alvo.p, d = hypot(p.x - e.p.x, p.z - e.p.z), h = abs(p.y - e.p.y); if (d < 3.3 && h < .9 && reto(e, p)) { e.para2(); if (alvo === JOG) e.briga(PIRATA); else { const o = alvo; if (vivoL(o) && o.luta.contra !== PIRATA || !apto(o)) return; const L = e.briga(PIRATA); if (!L) return; const M = o.briga(L); if (M) L.contra = M; else troca_(e); } return; }
  e.tr = (e.tr || 0) - dt; if (e.tr < 0 || !e.cam2) { e.tr = sorte(.6, 1); const nav = alvo === JOG ? (JOG.corpo && JOG.corpo.nome === 'navio' ? 'meu' : 'dele') : alvo.nav; e.vaiNav(nav, local(nav, p), { corre: d > 4.5, v: 1.9, perto: 1.2 }); }
}
/** a briga desta pessoa acabou */
function acabou(e, como, L) {
  e.armado = false; e.forca_ = cl(L.vida / L.cheia, .10, 1); e.faz('nada', true); if (como === 'perdeu') { e.vencido = true; e.est = 'rendido'; T.vencidos++; L.contra && L.contra.e && (L.contra.e.tl = 0); rende(e); avisa('caiu', e); } else { e.est = e.lado === 'deles' ? 'pronto' : 'livre'; e.saca(true); }
}
/** desiste: vai para um canto do convés e fica de mãos para cima */
export function rende(e, ja) { e.est = 'rendido'; e.saca(false); if (e.luta) troca_(e); const ir = () => { e.faz(e.lado === 'nosso' ? 'ofega' : 'rende'); e.vira = atan2(JOG.p.x - e.p.x, JOG.p.z - e.p.z); }; if (ja || e.lado === 'nosso') { ir(); return; } const q = canto(e); if (!q || !e.vaiNav(e.nav, q, { v: .9, fim: ir })) ir(); }
/** um lugar com espaço, perto dela e longe das pranchas */
function canto(e) { const F = campo(idDe(e.nav)), G = F.G, p = local(e.nav, e.p); let m = null, mv = 1e9; for (let k = 0; k < 60; k++) { const i = floor(random() * G.n); if (F.d[i] < .42 || F.d[i] > 1.1) continue; const q = G.P(i); if (abs(q.y - p.y) > 1.2) continue; let v = q.distanceTo(p); if (v < 1.2) continue; for (let w = 0; w < nPs; w++) { const a = local(e.nav, PS[w][e.nav === 'meu' ? 0 : 3], _c), d = hypot(a.x - q.x, a.z - q.z); if (d < 2.2) v += 9; } for (const o of T.L) if (o !== e && o.lugarR && o.lugarR.distanceTo(q) < .9) v += 6; if (v < mv) { mv = v; m = q; } } e.lugarR = m; return m; }

/** corre para a borda do outro lado e pula: a tripulação deles vai embora no bote */
export function jogaAoMar(e) { e.saca(false); e.est = 'rendido'; e.faz('nada', true); const s = -Math.sign(local(e.nav, NAVIO.g.position, _c).x) || 1, F = campo(idDe(e.nav)), p = local(e.nav, e.p); let m = null, mv = -1e9; for (let i = 0; i < F.G.n; i += 1) { const q = F.G.L[i]; if (F.d[i] < .2 || F.d[i] > .75) continue; const x = q[0] * C, z = q[1] * C, v = x * s * 2.2 - abs(z - p.z) * .5 - abs(q[2] - p.y) * 1.2; if (v > mv) { mv = v; m = i; } } const go = () => { e.salto = { t: 0, s, y: e.p.y }; e.para2(); }; if (m === null || !e.vaiNav(e.nav, F.G.P(m), { corre: true, perto: .4, fim: go })) go(); }
function salta(e, dt) { const q = e.salto; q.t += dt; const g = naveDe(e.nav).dir, a = g + q.s * PI / 2; e.dir += volta(a - e.dir) * min(1, dt * 9); e.p.x += sin(a) * 3.4 * dt; e.p.z += cos(a) * 3.4 * dt; e.p.y = q.y + 3.2 * q.t - 5.2 * q.t * q.t; e.yo = e.p.y; e.chao = null; const M = PIR.clipes; e.t += dt; if (M.noar) { const b = e.b; b.zera(); b.soma('noar', e.t, 1); b.fecha(); b.monta(); b.envia(); b.g.position.copy(e.p); b.g.rotation.y = e.dir; b.poe(); } const w = alturaMar(e.p.x, e.p.z); if (e.p.y < w - .6 || q.t > 3) { respingo(e.p.x, w, e.p.z, 1.1); JOG.som('tibum', e.p); tiraMarujo(e); } }

function cabecaDeles(e, dt) {
  e.vendo = 3; if (e.est === 'rendido') return; if ((e.tb -= dt) > 0) return; e.tb = .25;
  if (T.fase === 'espera') { if (!e.luta_ && T.n.paz && e.est !== 'medo') { e.est = 'medo'; e.faz(sorte(0, 1) < .6 ? 'rende' : 'nada'); } return; }
  if (!e.luta_) { if (T.fase === 'luta' && e.est !== 'rendido') rende(e); return; }
  if (T.fase === 'alerta') { if (e.est !== 'linha') { e.est = 'linha'; e.saca(true); const q = linha(e); if (q) e.vaiNav('dele', q, { corre: true, fim: () => { e.vira = olhaMeu(e); } }); if (random() < .4) CID.voz(e, 'provoca'); } return; }
  if (T.fase !== 'luta') return; e.saca(true); if (e.cap && deles().some((o) => o !== e && apto(o))) { if (e.est !== 'manda') { e.est = 'manda'; } e.vira = atan2(JOG.p.x - e.p.x, JOG.p.z - e.p.z); return; }
  const N = LEVE ? 2 : 3; if (naTela() && contraEu() < N) { caca(e, JOG, .25); return; } let m = null, md = 1e9; for (const o of nossos()) { if (!apto(o) || o.nav !== 'dele' || vivoL(o)) continue; const d = o.p.distanceTo(e.p); if (d < md) { md = d; m = o; } } if (m) { caca(e, m, .25); return; }
  if (!e.cam2 && e.est !== 'linha2') { e.est = 'linha2'; const q = linha(e); if (q) e.vaiNav('dele', q, { corre: true, fim: () => { e.est = 'pronto'; e.vira = olhaMeu(e); } }); }
}
const olhaMeu = (e) => atan2(NAVIO.g.position.x - e.p.x, NAVIO.g.position.z - e.p.z);
/** lugar na linha de defesa, em volta do pé de uma das pranchas */
function linha(e) { const L = ABORDA.pares; if (!L || !L.length || !ABORDA.n) return null; const F = campo(T.n.id), k = deles().filter((o) => o.luta_).indexOf(e), i = k % L.length, lado = ABORDA.r > 0 ? -ABORDA.s : ABORDA.s, b = L[i][1], c = V3(lado * (b[3] - 2.4), b[4], b[0] + ((k >> 1) % 2 ? 1 : -1) * (.7 + .5 * (k >> 1))); let m = null, md = 1e9; for (let j = 0; j < F.G.n; j++) { if (F.d[j] < .38) continue; const q = F.G.L[j], x = q[0] * C - c.x, z = q[1] * C - c.z, y = (q[2] - c.y) * 3, d = x * x + z * z + y * y; if (d < md) { md = d; m = j; } } return m === null ? null : F.G.P(m); }

function cabecaNossa(e, dt) {
  if ((e.tb -= dt) > 0) return; e.tb = .25; if (e.est === 'rendido') return; if (T.fase === 'alerta') return; if (T.fase !== 'luta') { if (e.est === 'livre') { e.est = 'viva'; e.gesto('viva', { ate: 2.1, cima: true }); } return; }
  if (e.est === 'junto') { const foi = naTela() || ABORDA.t > 7 + e.ordemN * 1.2; if (!foi || !(ABORDA.pas[0] && ABORDA.pas[ABORDA.pas.length - 1].k >= 1)) return; if ((e.espera2 = (e.espera2 ?? e.ordemN * .9) - .25) > 0) return; e.est = 'livre'; }
  let m = null, md = 1e9; const J = deles().filter(apto); if (naTela() && !contraEu() && J.filter((o) => !vivoL(o)).length < 2) { if (!e.luta && !e.cam2 && e.nav === 'meu') atravessa(e); return; } /* sempre sobra um para o pirata */ for (const o of J) { if (o.cap && J.length > 1) continue; const ocup = vivoL(o); if (ocup && (o.luta.contra !== PIRATA || contraEu() < 2)) continue; const d = o.p.distanceTo(e.p) + (ocup ? 4 : 0); if (d < md) { md = d; m = o; } } if (m) { if (vivoL(m)) { const L = m.luta; if (m.p.distanceTo(e.p) < 3.2) { troca_(m); m.est = 'pronto'; } void L; } caca(e, m, .25); } else if (e.nav === 'meu' && !e.cam2) atravessa(e);
}
const atravessa = (e) => { const p = ABORDA.pas[e.via] || ABORDA.pas[0]; if (p) e.vaiNav('dele', p.b.pe, { corre: true, perto: 1 }); };

// ---------------------------------------------------------------- pôr e tirar
/** a multidão desenha a gente do navio também: enquanto há abordagem, ela vive solta no mundo e não na ilha */
let casaM = null; function solta(v) { if (!MULT.corpo) return; if (v && !casaM) { casaM = MULT.corpo.parent; cena.add(MULT.corpo, MULT.pelos); } else if (!v && casaM) { casaM.add(MULT.corpo, MULT.pelos); casaM = null; } CID.reserva = v ? (LEVE ? 11 : 16) : 0; }
/** põe uma pessoa; devolve null se não há lugar para mais um corpo */
export function poeMarujo(o) { if (!MULT.pronta) return null; const e = new Marujo(o); if (!e.poeCorpo()) { e.tira(); return null; } T.L.push(e); OUTROS.push(e); e.pisa(); return e; }
export function tiraMarujo(e) { const i = T.L.indexOf(e), k = OUTROS.indexOf(e); if (i >= 0) T.L.splice(i, 1); if (k >= 0) OUTROS.splice(k, 1); e.tira(); }
/** começa a cuidar da gente do navio n */
export function comecaTropa(n) { if (T.n === n) return; tiraTropa(); T.n = n; T.fase = 'espera'; T.t = 0; T.vencidos = 0; T.cap = null; solta(true); matrizes(); }
export function tiraTropa() { for (const e of [...T.L]) tiraMarujo(e); if (T.n) solta(false); T.n = null; T.fase = ''; T.cap = null; nPs = 0; }
export function fase(f) { if (T.fase === f) return; T.fase = f; T.t = 0; for (const e of T.L) e.tb = random() * .4; avisa('fase', f); }
/** um lugar livre do convés do meu navio que a câmera não está vendo (ou o mais longe dela) */
export function escondido(k = 'meu', lim = 2) { const F = campo(idDe(k)), M = naveDe(k).g.matrixWorld; let m = null, mv = -1; for (let i = 0; i < 260; i++) { const j = floor(random() * F.G.n); if (F.d[j] < .4) continue; const p = F.G.P(j); _c.copy(p).applyMatrix4(M); const d = _c.distanceTo(camera.position), v = (visto(_c, 1.4) ? 0 : 100) + min(d, 30) - (d < lim ? 200 : 0) - (T.L.some((e) => e.p.distanceTo(_c) < 1) ? 60 : 0); if (v > mv) { mv = v; m = p; } } return m; }
/** a origem do mundo mudou: a gente do navio anda junto */
export function deslocaTropa(dx, dz) { for (const e of T.L) { e.p.x += dx; e.p.z += dz; e.px += dx; e.pz += dz; } }
const matrizes = () => { INV.meu.copy(NAVIO.g.matrixWorld).invert(); if (T.n) INV.dele.copy(T.n.g.matrixWorld).invert(); nPs = 0; if (ABORDA.est === 'preso' || ABORDA.est === 'solta') for (let i = 0; i < ABORDA.pas.length; i++) if (caminho(i, PS[i])) nPs = i + 1; };

/** a cada quadro, depois do jogador */
export function atualizaTropa(dt, joga) {
  if (!T.n) return; T.t += dt; matrizes(); const dorme = !CID.ok || CID.dormindo; if (dorme && joga) passoBrigas(dt); const d = min(dt, .1);
  for (const e of [...T.L]) {
    if (e.salto) { salta(e, d); continue; } e.carrega(); e.dC = e.p.distanceTo(camera.position); e.sobre = e.chao && e.chao.nome === 'passagem'; if (!joga && e.luta) { e.pose(1e-4); continue; } e.vive(d); if (e.sobre) naLinha(e); const L = e.luta;
    if (L && !L.fora) { const A = L.contra, q = A.p, far = hypot(q.x - e.p.x, q.z - e.p.z) > 5.2 || abs(q.y - e.p.y) > 1.25 || (A === PIRATA && !PIRATA.vivo()); e.tl = far ? (e.tl || 0) + d : 0; if (e.tl > .9) { e.tl = 0; L.acaba('largou'); if (A.e && A.e.luta) A.acaba('largou'); } }
    // o jogador não atravessa ninguém
    if (e.tem && !e.luta && JOG.modo === 'chao' && abs(JOG.p.y - e.p.y) < 1.4) { const x = JOG.p.x - e.p.x, z = JOG.p.z - e.p.z, r = hypot(x, z) || .01; if (r < .5) { const k = (.5 - r) * min(1, d * 14) / r; JOG.p.x += x * k * .6; JOG.p.z += z * k * .6; if (e.fo(e.p.x - x * k, e.p.z - z * k) > .2) { e.p.x -= x * k * .4; e.p.z -= z * k * .4; } } }
  }
  if (T.fase === 'luta' && T.t > 1 && !deles().some(apto)) fase('ganha');
}
/** gente do navio que o pirata pode acertar */
const AL = [], alvoDe = (e) => e.alvo_ || (e.alvo_ = { p: e.p, e, raio: .28, get hostil() { return vivoL(e) && e.luta.contra === PIRATA; }, get armado() { return !!e.luta && !!e.luta.arma || e.armado; }, leva(h) { if (e.luta) return e.luta.leva(h); return e.provocado(h); } });
ADVERS.push(() => { AL.length = 0; if (T.n) for (const e of T.L) if (e.lado === 'deles' && e.tem && e.est !== 'rendido' && !(e.luta && e.luta.fora) && hypot(e.p.x - JOG.p.x, e.p.z - JOG.p.z) < 6) AL.push(alvoDe(e)); return AL; });
/** a bala da pistola: derruba quem já está cansado; nos outros, tira bastante força */
TIROS.push((o, d, mx) => { if (!T.n) return null; let m = null, q = null; for (const e of T.L) { if (e.lado !== 'deles' || !e.tem || e.est === 'rendido' || e.luta && e.luta.fora) continue; for (const [h, r] of [[1.55, .20], [1.2, .28], [.8, .24], [.4, .20]]) { const t = naBola(o, d, e.p.x, e.p.y + h * e.esc, e.p.z, r); if (t !== null && t < mx && (m === null || t < m)) { m = t; q = e; } } } return m === null ? null : { t: m, faz: () => { const x = q.p.x - JOG.p.x, z = q.p.z - JOG.p.z, l = hypot(x, z) || 1, L = q.luta || q.briga(PIRATA); if (!L) return; L.def = false; L.inv = 0; L.leva({ tipo: 'soco', nome: 'bala', forca: 4.2, sx: x / l, sz: z / l, de: JOG.p, ponto: V3(o.x + d.x * m, o.y + d.y * m, o.z + d.z * m), minha: true }); } }; });
