// O duelo com o Capitão Sete-Cinzas. Ele roda em volta, avisa cada golpe com a lâmina em brasa e, quando erra, fica aberto. As sete chamas roubadas na barba são a vida dele: cada uma que se solta sobe para o farol.
import { THREE, U, V3, Q, GLSL, cena, cenaTransp } from './nucleo.js';
import { PIR } from './pirata.js';
import { Gente, pega, inclina, dedos } from './povo.js';
import { sabreDeOutro, pistolaDeOutro, punhoDe } from './armas.js';
import { JOG, CAM } from './jogador.js';
import { GOLPES, TIROS, MIRAS, ENCARA, naBola, aviso } from './acoes.js';
import { machuca, VIDA, LUTA } from './feras.js';
import { FORCA } from './forca.js';
import { explode } from './explode.js';
import { OBJ, matriz } from './objetos.js';
import { raio } from './fisica.js';
import { Chama, ss } from './cripta.js';
import { labareda } from './fogo.js';
import { Risco, bateAco } from './aco.js';
import { recebe } from './punhos.js';
import { solta, FAISCA, FUMACA, FULIGEM } from './particulas.js';
import { toca } from './som.js';
import { luz, tiraLuz } from './luzes.js';
import { LAVA } from './vulcao.js';
import { YA, YL, ZT, RA } from './farol9.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random, floor } = Math, cl = (v, a, b) => (v < a ? a : v > b ? b : v), mi = (a, b, k) => a + (b - a) * k, volta = (a) => atan2(sin(a), cos(a)), sorte = (a, b) => a + random() * (b - a), LEVE = Q.nome === 'leve', _a = V3(), _b = V3(), _c = V3(), _m = new THREE.Matrix4(), _y = V3(0, 1, 0);
/** as três partes do duelo: quanto ele avisa, corre, descansa, quantos golpes seguidos, quanto machuca e por quanto tempo fica aberto */
const FASES = [{ aviso: .72, vel: 2.7, pausa: [.9, 1.6], golpes: [1, 2], dano: .13, perto: 3.5, abre: 1.75 }, { aviso: .58, vel: 3.3, pausa: [.6, 1.2], golpes: [2, 3], dano: .15, perto: 3.3, abre: 1.6 }, { aviso: .50, vel: 3.8, pausa: [.4, .9], golpes: [2, 3], dano: .17, perto: 3.1, abre: 1.55 }];
/** em que instante cada movimento acerta, onde ele segura armado, e onde acaba */
const CORTE = { golpeA: [.25, .03, .42], golpeB: [.26, .04, .54], golpeC: [.68, .55, 1.67] };
let ATUAL = null; const VALE = () => (ATUAL && !ATUAL.fora && !ATUAL.quieto ? ATUAL : null);

// ---------------------------------------------------------------- a roda de fogo do golpe pesado
function rodaDeFogo() {
  const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-PI / 2); const u = Object.assign({ uR: { value: 0 }, uK: { value: 0 } }, U), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vQ; void main(){ vQ=position.xz*5.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position*5.,1.); }', fragmentShader: GLSL + 'varying vec2 vQ; uniform float uR,uK; void main(){ float r=length(vQ), a=atan(vQ.y,vQ.x); float n=textureLod(uRuido,vec2(a*.9,r*.16-uT*.9),0.).r*.6+textureLod(uRuido,vec2(a*2.2,r*.4-uT*1.7),0.).g*.5; float b=smoothstep(.9,.0,abs(r-uR)/(.22+.5*n))+smoothstep(1.4,0.,uR-r)*step(r,uR)*.35*n; gl_FragColor=vec4(mix(vec3(1.9,.30,.03),vec3(4.8,2.0,.4),smoothstep(.4,1.,b))*b*uK*(.4+n),1.); }' })); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; cenaTransp.add(m); return { m, u, t: -1, p: V3(), pegou: false };
}
const faiscas = (p, n, f = 1, d = null) => { for (let i = 0; i < (LEVE ? n >> 1 : n); i++) solta(FAISCA, p.x, p.y, p.z, (random() - .5) * 6 * f + (d ? d.x * 3 : 0), (random() - .25) * 5 * f, (random() - .5) * 6 * f + (d ? d.z * 3 : 0), .25 + random() * .6, .008 + random() * .014, { grav: 6, ar: 1.4 }); };

export class Duelo {
  constructor(v, { vida = 7, quedas = 0 } = {}) {
    const o = this.o = v.o, l = v.l; this.v = v; this.vida = vida; this.quedas = min(3, quedas); this.cheia = 2.2 + .8 * FORCA.espada; this.resto = this.cheia; this.fase = vida > 4 ? 0 : vida > 2 ? 1 : 2; this.F = FASES[this.fase]; this.C = o.em(0, YA, 0); this.yB = this.C.y; this.p = o.em(0, YA, -3.3); this.dir = this.olha = o.giro(0); this.vel = V3(); this.quer = V3(); this.d = 5; this.ang = this.dir; this.giro = 5; this.t = 0; this.dt = 0; this.it = null; this.est = ''; this.invul = 0; this.guardaV = 3; this.quieto = true; this.fora = false; this.disse = {}; this.ultimo = ''; this.seg = 0;
    Object.assign(this, { mo: 0, re: 0, fs: 0, tor: 0, gd: 1, ab: 0, dor: 0, lado: 1, cl: '', tc: 0, wc: 0, wq: 0, tudo: true, brasa: 0, brasaV: 0, wp: 0, wpq: 0, risca: 0, mola: 0, molaV: 0, alto: 0, treme: 0, mira: V3(), balas: [], barris: [], livres: [] });
    const g = this.g = new Gente({ quem: 'capitao', pai: l.g, p: this.p, dir: this.dir, jeito: null }); g.lugar = l; g.alcance = 34; g.alvo = V3(); this.liga();
    this.S = sabreDeOutro(); this.punho = punhoDe(g.b.T, 'r').multiply(new THREE.Matrix4().makeTranslation(0, -.075, 0)); this.PM = this.punho.clone().multiply(this.S.base); this.S.k = 1.10; g.b.g.add(this.S.o); this.pist = pistolaDeOutro(); this.pist.visible = false; g.b.g.add(this.pist); this.risco = new Risco(); this.roda = rodaDeFogo();
    this.pontas = (g.b.T.j.pontas || []).map((q, i) => { const c = labareda(); c.sol.value = .7; c.f = .046 + .012 * ((i * 3) % 4) / 3; c.q = q; c.k = i < vida ? 1 : 0; return c; }); this.luzB = luz({ p: V3(), cor: [1, .44, .13], raio: 6.5, forca: () => (this.some ? 0 : .4 + .26 * this.vida + this.brasaV * 3.2), brilho: 0, trem: .5, peso: 1.6 }); this.luzB.lugar = null; ATUAL = this;
  }
  /** o corpo obedece ao duelo; desligado, volta a ser uma pessoa comum (para as cenas) */
  liga() { const g = this.g; g.manda = () => {}; g.posa = (q, dt) => this.posa(dt); g.jeito = null; g.prox = null; }
  desliga(jeito) { const g = this.g; g.manda = null; g.posa = null; if (jeito) g.faz(jeito, true); }
  comeca() { this.quieto = false; this.est = ''; this.it = this.espera(1.1); LUTA.nome = 'Capitão Sete-Cinzas'; LUTA.chamas = 7; LUTA.on = true; LUTA.v = this.vida / 7; CAM.segue = () => (VALE() && this.d < 13 ? this.p : null); CAM.tS = 0; }
  som(f, g, o = {}) { return toca(f, g, { p: _c.set(this.p.x, this.p.y + 1.2, this.p.z).clone(), ref: 16, v: 1, ...o }); }
  diz(k) { this.g.diz(k); }
  uma(k, t) { if (this.disse[k]) return; this.disse[k] = 1; aviso(t); }
  /** anda para a frente (f) e para o lado (s), em metros por segundo */
  move(f, s = 0) { const a = this.dir, c = cos(a), k = sin(a); this.quer.set(k * f + c * s, 0, c * f - k * s); }

  // ---------------------------------------------------------------- o que ele faz: cada golpe é uma lista de passos no tempo
  *por(T, f) { let t = 0; while (t < T) { t += this.dt; f(min(1, t / T), t); yield; } }
  *espera(T) { yield* this.por(T, () => { this.olha = this.ang; this.move(0, 0); }); }
  *ronda() {
    const F = this.F; this.est = ''; let T = sorte(...F.pausa), t = 0, lado = random() < .5 ? -1 : 1, tl = sorte(.8, 1.9); this.wq = 0; this.wpq = 0;
    while (t < T || !this.pode()) { t += this.dt; if ((tl -= this.dt) < 0) { lado = -lado; tl = sorte(.8, 2); } const q = cl((this.d - F.perto) * .9, -1, 1); this.olha = this.ang; this.giro = 5; this.move(q * 2.1, lado * 1.15 * (1 - .5 * abs(q))); yield; }
    const L = []; if (this.d < 3.4) L.push(['golpes', 3]); else L.push(['golpes', 1.4]); if (this.d > 2.2) L.push(['estocada', 2]); if (this.d > 3.6) L.push(['tiro', 1.6]); if (this.fase > 0 && this.d > 2.6) L.push(['barril', 1.5]); if (this.fase > 1) L.push(['pesado', 2.4]);
    let soma = 0; for (const q of L) { if (q[0] === this.ultimo) q[1] *= .28; soma += q[1]; } let r = random() * soma, qual = L[0][0]; for (const q of L) { r -= q[1]; if (r <= 0) { qual = q[0]; break; } } this.ultimo = qual; yield* this[qual]();
  }
  pode() { return JOG.modo === 'chao' && abs(JOG.p.y - this.p.y) < 2.4 && hypot(JOG.p.x - this.C.x, JOG.p.z - this.C.z) < RA + 1.5 && VIDA.v > 0; }
  /** arma o golpe: a lâmina acende aos poucos (é o aviso) */
  *arma(c, T, f) { const [, ta] = CORTE[c]; this.cl = c; this.tudo = true; this.wq = 1; const t0 = this.tc = 0; this.som('feras', 'chiado', { v: .45, t: 1.5 }); yield* this.por(T * (1 + .12 * this.quedas), (k) => { this.tc = mi(t0, ta, ss(0, .7, k)); this.brasa = k; this.mola = c === 'golpeC' ? 0 : ss(0, .6, k); f(k); }); this.mola = 0; this.som('acoes', 'golpe', { v: 1.1, t: .82 }); }
  *golpes() {
    const F = this.F, n = F.golpes[0] + (random() < .5 ? 0 : F.golpes[1] - F.golpes[0]); this.est = 'ataca';
    for (let i = 0; i < n; i++) {
      const c = i % 2 ? 'golpeB' : 'golpeA', [tb, ta, tf] = CORTE[c]; yield* this.arma(c, F.aviso * (i ? .66 : 1), (k) => { if (k < .85) this.olha = this.ang; this.giro = 7; this.move(this.d > 1.5 ? min(F.vel, (this.d - 1.3) * 4) : 0); });
      this.risca = 1; yield* this.por(.10, (k) => { this.tc = mi(ta, tb, k); this.move(F.vel * .55); }); const q = this.atinge(2.05, 1.15, F.dano); if (q === 'choque') { yield* this.choque(); return; } yield* this.por((tf - tb) / 1.15, (k) => { this.tc = mi(tb, tf, k); this.brasa = 1 - k; this.risca = k < .35 ? 1 : 0; this.move(0); });
    }
    this.wq = 0; this.brasa = 0; yield* this.aberto(F.abre);
  }
  *estocada() {
    const F = this.F, c = 'golpeB', [tb, ta, tf] = CORTE[c]; this.est = 'ataca'; let a = this.ang; yield* this.arma(c, F.aviso * 1.35, (k) => { if (k < .80) { this.olha = this.ang; a = this.ang; } this.giro = 8; this.move(k < .6 ? -1.3 : 0); });
    const L = min(6.4, this.d + 2.1), v = 9.2, T = L / v; let foi = ''; this.risca = 1; this.som('acoes', 'esforco', { v: .9, t: .62 }); for (let t = 0; t < T; t += this.dt) { this.olha = a; this.tc = mi(ta, tb, min(1, t / T * 1.6)); this.quer.set(sin(a) * v, 0, cos(a) * v); this.vel.copy(this.quer); if (!foi && this.d < 1.25) { foi = this.atinge(1.5, 1.5, F.dano * 1.35) || ''; if (foi === 'choque') { this.vel.set(0, 0, 0); yield* this.choque(); return; } } if (random() < .7) solta(FAISCA, this.p.x, this.p.y + .1, this.p.z, sorte(-1, 1), sorte(.5, 2), sorte(-1, 1), .5, .012, { grav: 5 }); yield; }
    yield* this.por((tf - tb) / 1.4, (k) => { this.tc = mi(tb, tf, k); this.brasa = 1 - k; this.risca = 0; this.quer.set(sin(a), 0, cos(a)).multiplyScalar(2.4 * (1 - k)); }); this.wq = 0; this.brasa = 0; yield* this.aberto(F.abre + .15);
  }
  *tiro() {
    const F = this.F; this.est = 'ataca'; this.wpq = 1; this.som('acoes', 'saca', { v: .8, t: .8 }); this.uma('tiro', 'Ele vai atirar! Saia da frente do cano.'); let tk = 0; yield* this.por(max(.8, F.aviso * 1.5) * (1 + .12 * this.quedas), (k) => { if (k < .80) { this.olha = this.ang; this.mira.set(JOG.p.x, JOG.p.y + 1.1, JOG.p.z); } this.giro = 6; this.move(-.5, 0); if (k > .55 && !tk) { tk = 1; this.som('ossos', 'clique', { v: 1.1 }); } if (this.cano && random() < .35 + k * .5) solta(FAISCA, this.cano.x, this.cano.y, this.cano.z, sorte(-.4, .4), sorte(.2, 1.2), sorte(-.4, .4), .3, .007, { grav: 3 }); });
    this.atira(); yield* this.por(.30, () => { this.move(-1.0); }); this.wpq = 0; yield* this.aberto(F.abre * .62);
  }
  atira() { const o = this.cano ? this.cano.clone() : _a.set(this.p.x, this.p.y + 1.5, this.p.z).clone(), d = V3().subVectors(this.mira, o).normalize(), m = new THREE.Mesh(new THREE.SphereGeometry(.042, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 2.6, .35) })); m.position.copy(o); cena.add(m); this.balas.push({ m, v: d.clone().multiplyScalar(23), t: 0 }); for (let i = 0; i < (LEVE ? 10 : 22); i++) { const k = random(); solta(FUMACA, o.x + d.x * k * .2, o.y, o.z + d.z * k * .2, d.x * (1 + k * 4) + sorte(-.4, .4), sorte(-.1, .7), d.z * (1 + k * 4) + sorte(-.4, .4), sorte(1, 2.4), sorte(.06, .18), { cresce: .7, grav: -.2, ar: 2.4, op: .45 }); } faiscas(o, 18, .8, d); this.som('ossos', 'tiro', { p: o, ref: 28, v: 1.25, t: .9 }); CAM.tremor = max(CAM.tremor || 0, .3); }
  *barril() {
    this.est = 'ataca'; this.uma('barril', 'Barrilete com pavio aceso! Corra para longe — ou leve o Capitão até ele.'); this.cl = 'golpeA'; this.tudo = true; this.wq = 1; yield* this.por(.42, (k) => { this.tc = .03 * k; this.olha = this.ang; this.move(-.6); }); const de = _a.set(this.p.x + sin(this.dir) * .5, this.p.y + 1.7, this.p.z + cos(this.dir) * .5).clone(), T = cl(this.d / 7, .55, .95), alvo = V3(JOG.p.x + JOG.v.x * .25, this.yB + .15, JOG.p.z + JOG.v.z * .25), r = hypot(alvo.x - this.C.x, alvo.z - this.C.z); if (r > RA - 1) alvo.sub(this.C).multiplyScalar((RA - 1) / r).add(this.C).setY(this.yB + .15);
    const m = new THREE.Mesh(OBJ.barrilb.geo[0], OBJ.barrilb.mat); OBJ.barrilb.geo[0].userData.molde = true; m.matrixAutoUpdate = false; m.castShadow = true; this.o.l.g.add(m); this.barris.push({ m, p: de, v: V3((alvo.x - de.x) / T, (alvo.y - de.y) / T + 4.9 * T, (alvo.z - de.z) / T), t: 0, T: 1.95 + .2 * this.quedas, g: random() * 6, w: sorte(4, 8), quica: 0 }); this.som('cenas', 'pavio', { p: de, v: .9 }); yield* this.por(.36, (k) => { this.tc = mi(.03, .30, k); this.move(-.8); }); this.wq = 0; this.est = '';
  }
  *pesado() {
    const F = this.F, c = 'golpeC', [tb, ta, tf] = CORTE[c]; this.est = 'ataca'; this.uma('pesado', 'O golpe pesado! Pule quando o fogo se espalhar pelo chão.'); this.som('feras', 'garganta', { v: 1.1, t: .7 }); yield* this.arma(c, 1.15, (k) => { if (k < .8) this.olha = this.ang; this.giro = 5; this.move(k < .5 ? -.7 : 0); this.treme = k * .5; }); this.treme = 0;
    const L = cl(this.d - 1.15, 0, 3.8), a = this.olha, T = .34; this.risca = 1; yield* this.por(T, (k) => { this.tc = mi(ta, tb, k ** 1.6); this.quer.set(sin(a) * L / T, 0, cos(a) * L / T); this.vel.copy(this.quer); this.alto = .75 * sin(k * PI); }); this.alto = 0; this.vel.set(0, 0, 0); const p = _a.set(this.p.x + sin(a) * 1.2, this.yB + .05, this.p.z + cos(a) * 1.2).clone(), R = this.roda; R.t = 0; R.p.copy(p); R.pegou = false; faiscas(p, 60, 1.3); for (let i = 0; i < 14; i++) solta(FULIGEM, p.x + sorte(-.5, .5), p.y + .1, p.z + sorte(-.5, .5), sorte(-2, 2), sorte(.5, 2), sorte(-2, 2), sorte(.8, 1.8), .25, { cresce: .7, grav: -.1, ar: 1.6, op: .6 }); this.som('acoes', 'impacto', { v: 1.5, t: .55, ref: 24 }); this.som('ossos', 'desaba', { v: 1, t: .7 }); CAM.tremor = max(CAM.tremor || 0, .75); if (hypot(JOG.p.x - p.x, JOG.p.z - p.z) < 1.45 && JOG.p.y - this.yB < .9) { R.pegou = true; this.bate(F.dano * 1.7); }
    // a lâmina fica cravada na pedra
    this.preso = true; this.est = 'aberto'; this.risca = 0; this.levou = 0; this.uma('preso', 'A espada dele ficou presa na pedra! Agora!'); yield* this.por(2.25, (k, t) => { this.tc = tb + .10 + .015 * sin(t * 22) * ss(.35, .6, k); this.brasa = (1 - k) * .8; this.move(0); this.treme = ss(.4, .7, k) * .35; if (k > .4 && random() < this.dt * 5) { this.som('ossos', 'ferro', { v: .4, t: 1.2 }); faiscas(p, 5, .5); } }); this.preso = false; this.treme = 0; this.est = ''; yield* this.por((tf - tb - .1) / 2.2, (k) => { this.tc = mi(tb + .1, tf, k); }); this.wq = 0; if (this.levou) yield* this.empurrao();
  }
  /** errou: ofegante, com a guarda baixa. É a hora de golpear */
  *aberto(T) { this.est = 'aberto'; this.levou = 0; this.risca = 0; this.brasa = 0; this.mola = 0; this.wq = 0; this.som('feras', 'garganta', { v: .5, t: .82 }); yield* this.por(T, (k) => { this.olha = this.ang; this.giro = 2.2; this.move(k < .3 ? -.4 : 0); }); this.est = ''; if (this.levou) yield* this.empurrao(); }
  /** lâmina contra lâmina: quem atacou na hora certa desequilibra o Capitão */
  *choque() { const p = _a.set((this.p.x + JOG.p.x) / 2, this.p.y + 1.35, (this.p.z + JOG.p.z) / 2).clone(); faiscas(p, 30, 1.2); if (!this.bateu_) bateAco(p, 1.4); this.bateu_ = false; this.som('ossos', 'ferro', { p, v: .8, t: 1.25 }); CAM.tremor = max(CAM.tremor || 0, .5); JOG.v.x += sin(this.ang) * 2.2; JOG.v.z += cos(this.ang) * 2.2; this.dor = .9; this.lado = random() < .5 ? -1 : 1; this.wq = 0; this.risca = 0; this.brasa = 0; aviso(this.disse.choque ? 'Aparou! Ele está aberto.' : 'Você aparou o golpe dele! Ataque agora.'); this.disse.choque = 1; const a = this.ang; yield* this.por(.28, (k) => { this.quer.set(-sin(a), 0, -cos(a)).multiplyScalar(3.4 * (1 - k)); }); yield* this.aberto(1.9); }
  /** estoura em brasas e afasta quem está colado nele */
  *empurrao() { yield* this.por(.20, (k) => { this.brasa = k; this.move(0); }); const p = _a.set(this.p.x, this.p.y + 1.2, this.p.z).clone(); faiscas(p, 50, 1.3); this.som('acoes', 'sopra', { v: 1.4, t: .55 }); if (this.d < 2.6 && this.pode()) { JOG.v.x += sin(this.ang) * 7.5; JOG.v.z += cos(this.ang) * 7.5; } this.brasa = 0; yield* this.por(.34, (k) => { this.olha = this.ang; this.move(-3.4 * (1 - k)); }); }
  /** perdeu chamas demais: recua, acende os pavios e volta pior */
  *muda(n) {
    this.fase = n; this.F = FASES[n]; this.est = 'muda'; this.invul = 3.2; this.wq = 0; this.wpq = 0; this.brasa = 0; this.mola = 0; this.preso = false; this.alto = 0; this.treme = 0; this.guardaV = 3 + n; const dx = this.C.x - this.p.x, dz = this.C.z - this.p.z, L = hypot(dx, dz) || 1; yield* this.por(.75, (k) => { this.olha = this.ang; this.giro = 7; this.quer.set(dx / L, 0, dz / L).multiplyScalar(min(3.6, L * 1.6) * (1 - k * .5)); }); this.diz(n === 1 ? 'j1' : 'j3'); this.cl = 'golpeC'; this.tudo = false; this.wq = 1; yield* this.por(1.0, (k) => { this.tc = mi(0, .55, k); this.brasa = k; this.olha = this.ang; this.move(0); this.treme = k * .6; }); const p = _a.set(this.p.x, this.p.y + 1.5, this.p.z).clone(); faiscas(p, 90, 1.6); for (let i = 0; i < 16; i++) solta(FULIGEM, p.x, p.y, p.z, sorte(-2.4, 2.4), sorte(.2, 2.4), sorte(-2.4, 2.4), sorte(1, 2), .3, { cresce: .8, grav: -.2, ar: 1.4, op: .6 }); this.som('feras', 'rugido', { v: .8, t: .72 }); CAM.tremor = max(CAM.tremor || 0, .7); if (this.d < 3.4 && this.pode()) { JOG.v.x += sin(this.ang) * 8; JOG.v.z += cos(this.ang) * 8; } if (n === 2) LAVA.brava = 1; this.treme = 0; yield* this.por(.45, (k) => { this.brasa = 1 - k; this.wq = 1 - k; }); this.tudo = true; this.est = '';
  }

  // ---------------------------------------------------------------- quem acerta quem
  /** o golpe dele pegou? devolve '', 'pegou' ou 'choque' (o pirata golpeou na mesma hora) */
  atinge(r, a, dano) {
    if (this.d > r || abs(JOG.p.y - this.p.y) > 1.25 || abs(volta(this.ang - this.dir)) > a || !this.pode()) return ''; const A = JOG.acao, de = abs(volta(this.ang + PI - JOG.yaw)); if (A && A.golpe && de < 1.25 && CORTE[A.nome] && A.t > CORTE[A.nome][0] - .21 - .05 * this.quedas && A.t < CORTE[A.nome][0] + .11 + .03 * this.quedas) return 'choque'; const u = recebe({ p: this.p, tipo: dano > this.F.dano * 1.2 ? 'pesado' : 'corte', arma: true, lamina: [this.S.a, this.S.b] }); if (u === 'aparou' || u === 'choque') { this.bateu_ = true; return 'choque'; } if (u && u !== 'quebrou') return u; this.bate(u ? dano * .7 : dano); return 'pegou';
  }
  bate(q) { machuca(q * (1 - .15 * this.quedas), sin(this.ang) * .8, cos(this.ang) * .8, true); toca('acoes', 'impacto', { p: JOG.p, ref: 8, v: .7, t: 1.2 }); faiscas(_b.set(JOG.p.x, JOG.p.y + 1.1, JOG.p.z), 16, .8); this.acertos = (this.acertos || 0) + 1; if (this.acertos >= 3 && !this.disse.j2) { this.disse.j2 = 1; this.diz('j2'); } }
  /** levou: q é a força; de: 'espada', 'bala' ou 'polvora' */
  leva(q, de) {
    if (this.fora || this.quieto) return false; if (this.invul > 0) { this.som('ossos', 'ferro', { v: .7, t: 1.4 }); return true; }
    if (this.est !== 'aberto' && de !== 'polvora') { if (de === 'bala') q *= .5; else return this.apara(); }
    this.levou = (this.levou || 0) + 1; this.dor = 1; this.lado = random() < .5 ? -1 : 1; this.resto -= q; const p = _a.set(this.p.x, this.p.y + 1.45, this.p.z).clone(); faiscas(p, 34, 1); for (let i = 0; i < 7; i++) solta(FULIGEM, p.x, p.y, p.z, sorte(-1.2, 1.2), sorte(.2, 1.4), sorte(-1.2, 1.2), sorte(.5, 1.1), .12, { cresce: .4, grav: -.1, ar: 1.4, op: .6 }); this.som('acoes', 'golpe', { v: .9, t: .7 }); this.som('feras', 'garganta', { v: .8, t: 1.05, atraso: .05 }); CAM.tremor = max(CAM.tremor || 0, .22); let n = this.vida; while (this.resto <= 0 && this.vida > 0) { this.perde(); this.resto += this.cheia; }
    if (this.vida <= 0) this.cai(); else if (n !== this.vida) { if (this.fase === 0 && this.vida <= 4) this.it = this.muda(1); else if (this.fase === 1 && this.vida <= 2) this.it = this.muda(2); } this.barra(); return true;
  }
  /** fora de hora: ele bate a lâmina na sua. Insistir quebra a guarda */
  apara() {
    const p = _a.set((this.p.x + JOG.p.x) / 2, this.p.y + 1.35, (this.p.z + JOG.p.z) / 2).clone(); bateAco(p, .95); JOG.acao && JOG.acao.golpe && (JOG.acao.ritmo = .55); JOG.v.x += sin(this.ang) * 2.6; JOG.v.z += cos(this.ang) * 2.6; this.uma('apara', 'Ele aparou. Espere a lâmina em brasa passar e golpeie quando ele baixar a guarda.'); if (this.est === '') { this.cl = 'defesa'; this.tc = .22; this.wc = .9; this.wq = 0; } if (--this.guardaV <= 0) { this.guardaV = 3 + this.fase; aviso('Você quebrou a guarda dele!'); this.dor = .8; this.risca = 0; this.it = this.aberto(1.3); } return true;
  }
  /** uma chama se solta da barba e sobe para o farol; o calor dela anima o pirata */
  perde() {
    const i = --this.vida, c = this.pontas[i], de = V3(); if (c) { de.copy(c.pos); c.k = 0; } else de.set(this.p.x, this.p.y + 1.5, this.p.z); this.solta_(i, de); VIDA.v = min(1, VIDA.v + .13); VIDA.mostra = 4; toca('acoes', 'fosforo', { p: de, ref: 16, v: 1.3, t: .55 }); JOG.som('descobre'); aviso(['', 'Só resta uma chama na barba dele!', 'Faltam duas chamas!', 'Mais uma! Faltam três.', 'Outra chama está livre. Faltam quatro.', 'Duas chamas livres!', 'Uma chama se soltou e subiu para o farol!'][i] || '');
  }
  solta_(i, de, ja) { const c = new Chama(this.o, 0, 0, 0, .52, '', { forca: 4, raio: 7, brilho: .40, acesa: true, peso: 1.1 }); c.f.sol.value = 1; c.k = ja ? 1 : .4; c.i = i; c.t = ja ? 9 : 0; c.de = de; this.livres.push(c); return c; }
  barra() { LUTA.v = max(0, (this.vida - 1 + this.resto / this.cheia) / 7); }
  cai() { this.fora = true; this.est = 'fim'; this.it = null; this.wq = 0; this.wpq = 0; this.risca = 0; this.brasa = 0; this.mola = 0; this.preso = false; this.treme = 0; this.alto = 0; LUTA.on = false; CAM.segue = null; this.v.venceu(); }

  // ---------------------------------------------------------------- a cada quadro
  passo(dt) {
    this.dt = dt; this.t += dt; const P = JOG.p, g = this.g; { const dx = P.x - this.p.x, dz = P.z - this.p.z; this.d = hypot(dx, dz) || .01; this.ang = atan2(dx, dz); } if (this.invul > 0) this.invul -= dt;
    if (!this.quieto && !this.fora) { if (!this.it || this.it.next().done) this.it = this.ronda(); } else if (g.posa) this.quer.set(0, 0, 0);
    if (g.posa) {
      this.vel.x += (this.quer.x - this.vel.x) * min(1, dt * 9); this.vel.z += (this.quer.z - this.vel.z) * min(1, dt * 9); this.p.x += this.vel.x * dt; this.p.z += this.vel.z * dt; // não sai da arena, não entra na torre, não atravessa o pirata
      const q = this.o.daqui(this.p, _b); let r = hypot(q.x, q.z), m = false; if (r > RA - 1.55) { q.x *= (RA - 1.55) / r; q.z *= (RA - 1.55) / r; m = true; } if (q.z < -5.1) { q.z = -5.1; m = true; } if (m) { const w = this.o.em(q.x, YA, q.z); this.p.x = w.x; this.p.z = w.z; } this.p.y = this.yB + this.alto; { const dx = this.p.x - P.x, dz = this.p.z - P.z, d = hypot(dx, dz) || .01; if (d < .70 && abs(P.y - this.p.y) < 1.4) { this.p.x += dx / d * (.70 - d); this.p.z += dz / d * (.70 - d); } }
      const a = volta(this.olha - this.dir), w = dt * this.giro; this.dir += cl(a, -w, w); g.p.copy(this.p); g.dir = this.dir; g.b.g.rotation.y = this.dir;
    } else { this.p.copy(g.p); this.dir = this.olha = g.dir; }
    g.alvo = g.alvo || V3(); if (g.posa) g.alvo.set(P.x, P.y + 1.55, P.z); this.wc += (this.wq - this.wc) * min(1, dt * (this.wq > this.wc ? 16 : 7)); this.brasaV += (this.brasa - this.brasaV) * min(1, dt * 14); this.S.u.uLk.value = this.brasaV; this.dor = max(0, this.dor - dt * 2.8); this.wp += (this.wpq - this.wp) * min(1, dt * 9);
    this.balasE(dt); this.barrisE(dt); this.rodaE(dt); this.livresE(dt); this.barbaE(dt);
  }
  balasE(dt) { const eu = JOG.p; for (let i = this.balas.length - 1; i >= 0; i--) { const b = this.balas[i], p = b.m.position, l = b.v.length() * dt; b.t += dt; _a.copy(b.v).normalize(); let fim = b.t > 2.2; const h = raio(p, _a, l); _b.set(eu.x, eu.y + .95, eu.z).sub(p); const k = cl(_b.dot(_a), 0, l), px = p.x + _a.x * k - eu.x, py = p.y + _a.y * k - eu.y, pz = p.z + _a.z * k - eu.z; if (py > -.05 && py < 1.85 && hypot(px, pz) < .36 && (!h || h.d > k)) { this.bate(this.F.dano * 1.35); fim = true; } else if (h) { faiscas(h.p, 18, .7); toca('acoes', 'impacto', { p: h.p, ref: 8, v: .5, t: 1.6 }); fim = true; } p.addScaledVector(b.v, dt); if (random() < dt * 90) solta(FAISCA, p.x, p.y, p.z, sorte(-.4, .4), sorte(0, .6), sorte(-.4, .4), .35, .010, { grav: 2, ar: 1 }); if (fim) { cena.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); this.balas.splice(i, 1); } } }
  barrisE(dt) {
    for (let i = this.barris.length - 1; i >= 0; i--) { const b = this.barris[i], p = b.p; b.t += dt; b.v.y -= 9.8 * dt; p.addScaledVector(b.v, dt); const y = this.yB + .14, r = hypot(p.x - this.C.x, p.z - this.C.z); if (p.y < y && r < RA + .3) { p.y = y; if (b.v.y < -1.5) { this.som('ossos', 'tabua', { p, v: .8, t: 1.2 }); b.v.y *= -.30; } else b.v.y = 0; b.v.x *= .55; b.v.z *= .55; b.w *= .5; b.deita = 1; } b.g += b.w * dt; b.k = min(1, (b.k || 0) + (b.deita ? dt * 5 : 0)); b.m.matrix.copy(matriz(p.x, p.y, p.z, b.g * .3, .36, mi(b.g, PI / 2, b.k), 0)); b.m.updateMatrixWorld(true); if (random() < dt * 60) solta(FAISCA, p.x, p.y + .16, p.z, sorte(-.6, .6), sorte(.4, 1.8), sorte(-.6, .6), sorte(.2, .5), .007, { grav: 4 }); if (random() < dt * 14) solta(FUMACA, p.x, p.y + .2, p.z, 0, .5, 0, 1, .05, { cresce: .25, grav: -.1, ar: .6, op: .4 });
      if (b.t > b.T || p.y < this.yB - 1) { if (p.y > this.yB - 1) { explode(p.clone(), .55, { dano: false, pedra: .35, tabua: 1, coluna: .35 }); const d = hypot(JOG.p.x - p.x, JOG.p.z - p.z); if (d < 2.6 && abs(JOG.p.y - p.y) < 2 && this.pode()) { this.ang = atan2(JOG.p.x - p.x, JOG.p.z - p.z); this.bate(.30 * (1 - d / 3.6)); } const q = hypot(this.p.x - p.x, this.p.z - p.z); if (q < 2.3 && !this.fora && this.invul <= 0) { aviso('O barrilete explodiu em cima dele!'); this.it = this.aberto(1.7); this.leva(this.cheia * .75, 'polvora'); } } b.m.removeFromParent(); this.barris.splice(i, 1); } }
  }
  rodaE(dt) { const R = this.roda; if (R.t < 0) { R.m.visible = false; return; } R.t += dt; const r = R.t * 7.4, k = 1 - ss(.35, .72, R.t); R.m.visible = k > .01; R.m.position.set(R.p.x, R.p.y + .03, R.p.z); R.u.uR.value = r; R.u.uK.value = k; if (random() < .8) for (let i = 0; i < 3; i++) { const a = random() * 2 * PI; solta(FAISCA, R.p.x + cos(a) * r, R.p.y + .05, R.p.z + sin(a) * r, cos(a) * 2, sorte(1, 3), sin(a) * 2, .5, .010, { grav: 6 }); } const d = hypot(JOG.p.x - R.p.x, JOG.p.z - R.p.z); if (!R.pegou && k > .25 && abs(d - r) < .5 && JOG.p.y < this.yB + .32) { R.pegou = true; this.bate(this.F.dano * .9); } if (k <= .01) R.t = -1; }
  /** as chamas livres sobem em espiral e ficam rodando em volta da lente */
  livresE(dt) { const T = 2.7; for (const c of this.livres) { c.t += dt; const a = c.i / 7 * 2 * PI + this.t * .55, q = this.o.em(1.55 * cos(a), YL + 2.75 + .16 * sin(this.t * 1.7 + c.i * 2), ZT + 1.55 * sin(a)); if (c.t < T && c.de) { const k = c.t / T, s = ss(0, 1, k), w = k * 9 + c.i, r = 1.1 * sin(k * PI); q.set(mi(c.de.x, q.x, s * s) + cos(w) * r, mi(c.de.y, q.y, s ** .8) + .6 * sin(k * PI), mi(c.de.z, q.z, s * s) + sin(w) * r); if (random() < dt * 40) solta(FAISCA, q.x, q.y, q.z, sorte(-.3, .3), sorte(-.6, .2), sorte(-.3, .3), sorte(.5, 1.1), .010, { grav: .8, ar: .6 }); } if (c.vai_) c.vai_(q, c, dt); c.vai(q); c.passo(dt); } }
  barbaE(dt) {
    const g = this.g, b = g.b, H = b.T.H, h = g.I.head; g.b.g.updateMatrixWorld(true); let nb = 0; _c.set(0, 0, 0); for (const c of this.pontas) { const q = c.q; b.onde(h, _a, q[0] - H[h * 3], q[1] - H[h * 3 + 1], q[2] - H[h * 3 + 2]); _a.applyMatrix4(g.pai.matrixWorld); _c.add(_a); nb++; c.w = (c.w ?? c.k) + (c.k - (c.w ?? c.k)) * min(1, dt * 4); c.pos.set(_a.x, _a.y - .012, _a.z, c.f * c.w * (1 + .5 * this.brasaV)); c.m.visible = !this.some && c.w > .03; } if (nb) this.luzB.p.set(_c.x / nb + sin(this.dir) * .30, _c.y / nb - .06, _c.z / nb + cos(this.dir) * .30); if (this.some) return;
    if (this.fase > 0 || this.pavio) for (const q of b.T.j.pavios || []) { if (random() > dt * 9) continue; b.onde(h, _a, q[0] - H[h * 3], q[1] - H[h * 3 + 1], q[2] - H[h * 3 + 2]); _a.applyMatrix4(g.pai.matrixWorld); if (random() < .6) solta(FAISCA, _a.x, _a.y, _a.z, sorte(-.3, .3), sorte(.1, .8), sorte(-.3, .3), sorte(.4, 1), .005, { grav: 1 }); else solta(FUMACA, _a.x, _a.y, _a.z, 0, .3, 0, sorte(1.4, 2.4), .02, { cresce: .11, grav: -.1, ar: .5, op: .4 }); }
  }
  /** encaixa o sabre na mão (vale para o duelo e para as cenas) */
  poeSabre(dt = 0) {
    const g = this.g, b = g.b, i = b.osso('hand_r') * 16, S = this.S; _m.fromArray(b.M, i); S.o.matrix.multiplyMatrices(_m, this.PM); S.o.updateMatrixWorld(true); const f = (y, out) => out.set(0, y, 0).applyMatrix4(this.punho).applyMatrix4(_m).applyMatrix4(b.g.matrixWorld); f(.17, S.a); f(S.tam, S.b); if (dt > 0) this.risco.poe(_a.lerpVectors(S.a, S.b, .30), S.b, dt, this.risca && !this.some); }
  /** o corpo: pernas pelo passo, braços na guarda, e o golpe por cima */
  posa(dt) {
    const g = this.g, b = g.b, I = g.I, t = g.t, P = b.P, H = b.T.H, q = PIR.clipes, c = cos(this.dir), s = sin(this.dir), vf = this.vel.x * s + this.vel.z * c, vs = this.vel.x * c - this.vel.z * s, v = hypot(vf, vs); this.mo += (ss(.10, .55, v) - this.mo) * min(1, dt * 10); this.re += (ss(-.1, -.45, vf) - this.re) * min(1, dt * 8); const cor = ss(2.2, 3.4, v), mo = this.mo; this.fs += dt * v / mi(1.50, 2.60, cor);
    b.zera(); b.soma('sabreP', t, 1 - mo); if (mo > .001) { b.soma('andar', this.fs * q.andar.t, mo * (1 - this.re) * (1 - cor)); b.soma('trote', this.fs * q.trote.t, mo * (1 - this.re) * cor); b.soma('tras', this.fs * q.tras.t, mo * this.re); } this.gd += ((this.est === 'aberto' && !this.preso ? 0 : 1) - this.gd) * min(1, dt * 6); poe(b, 'sabreP', t, this.gd * min(1, mo * 1.5), true); if (this.wc > .01 && this.cl) poe(b, this.cl, this.tc, this.wc, !this.tudo || (mo > .5 && v < 6)); b.fecha(); for (let k = 0; k < 3; k++) b.Lp[k] *= g.kP;
    { const l = v > .2 ? cl(atan2(vs, abs(vf) + .001) * (vf < -.15 ? -1 : 1), -1, 1) * mo : 0; this.tor += (l - this.tor) * min(1, dt * 8); if (abs(this.tor) > .01) { b.gira(I.pelvis, 0, 1, 0, this.tor); b.gira(I.spine_01, 0, 1, 0, -this.tor * .6); b.gira(I.spine_02, 0, 1, 0, -this.tor * .4); } }
    this.molaV += (this.mola - this.molaV) * min(1, dt * (this.mola > this.molaV ? 10 : 26)); if (this.molaV > .01) { const k = this.molaV; b.gira(I.spine_01, 0, 1, 0, -.24 * k); b.gira(I.spine_02, 0, 1, 0, -.30 * k); b.gira(I.spine_03, 1, 0, 0, -.10 * k); b.gira(I.clavicle_r, 0, 1, 0, -.22 * k); }
    this.ab += ((this.est === 'aberto' && !this.preso ? 1 : 0) - this.ab) * min(1, dt * 6); const ab = this.ab, tr = this.treme; inclina(g, .36 * ab + .06 * sin(t * 5.6) * ab - .52 * this.dor + tr * .05 * sin(t * 47), 1, .42 * this.dor * this.lado + tr * .04 * sin(t * 39)); if (ab > .01) { b.gira(I.head, 1, 0, 0, .16 * ab); b.gira(I.clavicle_r, 0, 0, 1, .10 * ab); b.gira(I.clavicle_l, 0, 0, 1, -.10 * ab); }
    dedos(b, g.h.r, .92, 1, .8); dedos(b, g.h.l, mi(.34, .8, this.wp), 1, .5); g.encara(dt, 1, null); b.monta(); const lo = min(P[I.ball_l * 3 + 1] - H[I.ball_l * 3 + 1], P[I.ball_r * 3 + 1] - H[I.ball_r * 3 + 1], P[I.foot_l * 3 + 1] - H[I.foot_l * 3 + 1] + .01, P[I.foot_r * 3 + 1] - H[I.foot_r * 3 + 1] + .01); g.lp += (-lo - g.lp) * min(1, dt * 16); if (abs(g.lp) > 1e-4) for (let k = 0; k < b.T.N; k++) P[k * 3 + 1] += g.lp;
    this.pist.visible = this.wp > .25; if (this.wp > .02) { const k = g.alt / 1.74; _a.copy(this.mira).sub(_b.set(this.p.x, this.p.y + 1.45 * k, this.p.z)); const lx = _a.x * c - _a.z * s, lz = _a.x * s + _a.z * c, L = hypot(lx, _a.y, lz) || 1, d = [lx / L, _a.y / L, lz / L]; pega(g, 'l', .17 * k + d[0] * .58, 1.45 * k + d[1] * .58, .06 + d[2] * .60, d, [-1, 0, 0], this.wp, [1, -.7, .1]); const h = b.osso('hand_l') * 3, z = V3(...d), x = _b.crossVectors(_y, z).normalize().clone(), y = _c.crossVectors(z, x).normalize().clone(); this.pist.matrix.makeBasis(x, y, z).setPosition(P[h] + d[0] * .085 - y.x * .01, P[h + 1] + d[1] * .085 - .012, P[h + 2] + d[2] * .085); this.pist.updateMatrixWorld(true); this.cano = (this.cano || V3()).set(0, .068, .31).applyMatrix4(this.pist.matrix).applyMatrix4(b.g.matrixWorld); }
    b.envia(); this.poeSabre(dt);
  }
  /** some com o corpo (a fuga na fumaça), mas deixa as chamas livres rodando lá em cima */
  apaga() { this.some = true; this.g.b.g.visible = false; for (const c of this.pontas) c.m.visible = false; this.risco.m.visible = false; }
  tira() { this.fora = true; if (ATUAL === this) ATUAL = null; if (LUTA.chamas) { LUTA.on = false; LUTA.chamas = 0; } CAM.segue = null; for (const b of this.balas) cena.remove(b.m); for (const b of this.barris) b.m.removeFromParent(); for (const c of this.livres) c.tira(); for (const c of this.pontas) { cenaTransp.remove(c.m); c.m.geometry.dispose(); c.m.material.dispose(); } this.balas = []; this.barris = []; this.livres = []; this.risco.tira(); cenaTransp.remove(this.roda.m); this.roda.m.geometry.dispose(); this.roda.m.material.dispose(); tiraLuz(this.luzB); this.S.o.material.dispose(); this.g.tira(); }
}
/** põe um movimento por cima do que já foi somado: w=1 vale só ele; cima: só do peito para cima */
function poe(b, clipe, t, w, cima) { if (w < .003) return; const T = b.T, m = T.mCima || (T.mCima = T.nomes.map((q) => /spine_0[23]|neck|clav|arm|hand|thumb|index|middle|ring|pinky/.test(q))); for (let i = 0; i < T.N; i++) { const k = !cima || m[i] ? w : 0; for (let c = 0; c < 4; c++) b.a[i * 4 + c] *= 1 - k; } b.somaCima(clipe, t, w, cima); }

GOLPES.push(() => { const D = VALE(); if (!D) return false; const x = JOG.p.x + sin(JOG.yaw) * 1.05, z = JOG.p.z + cos(JOG.yaw) * 1.05; if (hypot(x - D.p.x, z - D.p.z) > 1.15 || abs(JOG.p.y - D.p.y) > 1.3) return false; return D.leva(FORCA.espada, 'espada'); });
TIROS.push((o, d, mx) => { const D = VALE(); if (!D) return null; let m = null; for (const [h, r] of [[1.62, .20], [1.25, .30], [.85, .26], [.42, .22]]) { const t = naBola(o, d, D.p.x, D.p.y + h, D.p.z, r); if (t !== null && t < mx && (m === null || t < m)) m = t; } return m === null ? null : { t: m, faz: () => D.leva(FORCA.pistola, 'bala') }; });
MIRAS.push(() => { const D = VALE(); return D ? _mi.set(D.p.x, D.p.y + 1.2, D.p.z) : null; }); ENCARA.push(() => { const D = VALE(); return D ? D.p : null; }); const _mi = V3(); void floor;
