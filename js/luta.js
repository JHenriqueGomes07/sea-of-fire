// A briga: gente que mede a distância, avisa o golpe, defende, esquiva, contra-ataca, cansa e desiste. Cada um tem o seu nível de batalha (1 a 10).
// Vale para os moradores provocados, os guardas e os desafiantes da arena; e também para dois deles brigando entre si.
import { V3, camera } from './nucleo.js';
import { PIR } from './pirata.js';
import { inclina, dedos, desequilibra, pega } from './povo.js';
import { punho } from './jeitos.js';
import { CID, vizinhos } from './cidadaos.js';
import { folga, sai, sorteiaPonto } from './caminhos.js';
import { JOG, CAM, age } from './jogador.js';
import { ESP } from './armas.js';
import { ADVERS, CORPO, BATE, recebe, apanha, pele, empurrado } from './punhos.js';
import { bateAco, Risco, contato, laminaMinha, brilho } from './aco.js';
import { LUTA, VIDA } from './feras.js';
import { comete } from './crime.js';
import { pirata, salvaPerfil, feito, nivelBatalha, TITULO, XP } from './perfil.js';
import { solta, AREIA } from './particulas.js';
import { foge, separa } from './oficios.js';
import { toca } from './som.js';
import { aviso } from './acoes.js';
import { cl, mi, ss, sorte, um } from './andar.js';
const { sin, cos, min, max, abs, hypot, atan2, random, floor, PI } = Math, volta = (a) => atan2(sin(a), cos(a)), sim = (p) => random() < p, _a = V3(), _b = V3(), _c = V3(), SG = [0, 0];

// ---------------------------------------------------------------- níveis de batalha
/** o que cada nível sabe fazer: quanto avisa, quanto descansa, chance de defender, aparar e esquivar, golpes seguidos, quanto machuca e quanto aguenta */
export const nivelDe = (n) => { const k = cl((n - 1) / 9, 0, 1); return { n, aviso: mi(.66, .32, k), pausa: [mi(1.3, .30, k), mi(2.4, .90, k)], defende: mi(.18, .70, k), apara: mi(0, .34, k), esquiva: mi(.03, .26, k), seq: 1 + floor(k * 3.4), dano: mi(.050, .135, k), vida: 4.4 + .85 * n, folego: 2 + n * .45, vel: mi(2.1, 3.2, k), reflexo: mi(.24, .08, k), finta: mi(0, .30, k) }; };
const briga = () => { const p = pirata(); if (!p.briga || typeof p.briga !== 'object') p.briga = { xp: 0, vit: 0, der: 0, rinha: 0 }; return p.briga; };
export const nivelMeu = () => { briga(); return nivelBatalha(pirata()).n; }, brigas = briga;
/** quanto falta para o próximo nível: [quanto já tem, quanto precisa] */ export const faltaNivel = () => { const n = nivelMeu(), x = briga().xp || 0; return n > 9 ? [1, 1] : [x - XP[n - 1], XP[n] - XP[n - 1]]; };
export function experiencia(q) { const b = briga(), n = nivelMeu(); b.xp = (b.xp || 0) + q; const m = nivelMeu(); if (m > n) { aviso(`Nível de batalha ${m}: ${TITULO[m - 1]}!`); JOG.som('descobre'); } return m; }
CORPO.forca = () => 1 + .055 * (nivelMeu() - 1);

// ---------------------------------------------------------------- os golpes: onde arma (s), quando acerta, até onde vai, alcance e peso
const MOV = { soco1: { ta: .09, h: .25, f: .66, alc: 1.24, k: .8, tipo: 'soco', r: 1.15 }, soco2: { ta: .13, h: .37, f: .98, alc: 1.28, k: 1.1, tipo: 'soco', r: 1.2 }, chute: { ta: .17, h: .43, f: 1.12, alc: 1.45, k: 1.0, tipo: 'chute', r: 1.15 }, empurra: { ta: .12, h: .25, f: .62, alc: 1.26, k: .3, tipo: 'empurra', r: 1 }, golpeA: { ta: .03, h: .25, f: .42, alc: 1.95, k: 1.15, tipo: 'corte', r: .9 }, golpeB: { ta: .04, h: .26, f: .54, alc: 1.95, k: 1.2, tipo: 'corte', r: .9 }, golpeC: { ta: .50, h: .68, f: 1.40, alc: 2.0, k: 1.8, tipo: 'pesado', r: 1.1 } };
const SEQ = { '': [[], [['soco1'], ['soco2']], [['soco1', 'soco2'], ['soco2'], ['chute']], [['soco1', 'soco2', 'soco1'], ['soco1', 'soco2', 'chute'], ['chute', 'soco2'], ['empurra', 'soco2']], [['soco1', 'soco1', 'soco2', 'chute'], ['soco1', 'soco2', 'soco1', 'soco2'], ['chute', 'soco1', 'soco2']]], espada: [[], [['golpeA'], ['golpeB']], [['golpeA', 'golpeB'], ['golpeC'], ['chute']], [['golpeA', 'golpeB', 'golpeC'], ['golpeB', 'golpeA'], ['chute', 'golpeB']], [['golpeA', 'golpeB', 'golpeA', 'golpeC'], ['golpeB', 'chute', 'golpeA'], ['golpeA', 'golpeB', 'golpeC']]] };
const BRANCO = [1, .96, .88], LARANJA = [1, .42, .08];

// ---------------------------------------------------------------- o pirata, visto por quem briga com ele
export const PIRATA = {
  p: JOG.p, eu: true, nome: 'o pirata', quem: null, tq: 0, vivo: () => JOG.modo === 'chao' && VIDA.v > 0 && !CORPO.fora, get arma() { return ESP.mao ? 'espada' : ''; }, get dir() { return JOG.yaw; }, olho: (o) => o.set(JOG.p.x, JOG.p.y + 1.55, JOG.p.z),
  vem() { const A = JOG.acao; if (!A || !A.golpe) return null; const n = A.corpo || A.nome, t = (BATE[n] - A.t) / (A.ritmo || 1); return t > 0 ? { id: A, tipo: n === 'chute' ? 'chute' : n === 'empurra' ? 'empurra' : /^golpe/.test(n) ? 'corte' : 'soco', t } : null; },
  recebe(h) { if (h.tipo === 'empurra') { const r = recebe(h); if (r === 'esquiva') return r; empurrado(h.p, 1); return 'pegou'; } const r = recebe(h); if (r && r !== 'quebrou') { if (r === 'aparou') experiencia(3); return r; } apanha(h.dano * (r ? .6 : 1), h.p, h.arma ? 'corte' : h.tipo); return 'pegou'; } };

/** faz uma coisa daqui a s segundos do jogo (parado no menu, o tempo não passa) */ const AGENDA = [], daqui = (s, f) => { AGENDA.push({ t: s, f }); };

// ---------------------------------------------------------------- quem briga
/** todos os que estão brigando agora */ export const BRIGAS = new Set();
export class Lutador {
  /** e: o morador; contra: PIRATA ou outro Lutador; treino: ninguém cai, só troca golpes */
  constructor(e, { nivel = 2, arma = '', contra = PIRATA, treino = false, centro = null, raio = 0, fim = null, quieto = false } = {}) {
    this.e = e; this.N = nivelDe(nivel); this.n = nivel; this.arma = arma; this.contra = contra; this.treino = treino; this.centro = centro; this.raio = raio; this.aoFim = fim; this.cheia = this.vida = this.N.vida; this.folego = this.N.folego; this.vel = V3(); this.quer = V3(); this.la = V3(); this.lb = V3(); this.dir0 = e.dir; this.olha = e.dir; this.giro = 7; this.d = 9; this.ang = e.dir; this.dt = 0; this.t = 0; this.quieto = quieto;
    Object.assign(this, { est: '', fora: false, cl: '', tc: 0, wc: 0, wq: 0, rc: '', tr: 0, wr: 0, wrq: 0, wd: 0, def: false, tD: 9, inv: 0, mo: 0, re: 0, fs: 0, tor: 0, mola: 0, molaV: 0, dor: 0, lado: 1, vem_: null, viuG: null, risca: false, seguidos: 0, tSeg: 0, deita: 0, saca: arma ? 0 : 1, tr0: 0, alerta: 0, it: null });
    if (e.prosa) separa(e.prosa, true); this.antes = { cg: e.cgN }; e.larga(); e.fuga = false; e.acode = false; e.guiaF = null; e.pronto = false; e.ges = null; e.conv = false; e.para = 0; e.leva2(null); if (e.jeito || e.prox) e.faz('nada', true); e.alvo = V3(); e.luta = this; BRIGAS.add(this); if (arma) this.poeArma(true); this.it = this.entra();
  }
  poeArma(on) { const b = this.e.b; if (on) { b.segura(1, 'espada', punho(this.e, 'r')); if (!this.risco) this.risco = new Risco(14, 'aco', .13); } else b.segura(1, null); }
  vivo() { return !this.fora; }
  get p() { return this.e.p; }
  get dir() { return this.e.dir; }
  olho(o) { return o.set(this.e.p.x, this.e.p.y + 1.5 * this.e.esc * this.e.kP, this.e.p.z); }
  vem() { return this.vem_; }
  som(g, o = {}) { return toca('luta', g, { p: _c.set(this.e.p.x, this.e.p.y + 1.2, this.e.p.z).clone(), ref: 10, v: 1, ...o }); }
  diz(k, o) { return CID.voz && CID.voz(this.e, k, { sempre: true, ...o }); }
  move(f, s = 0) { const a = this.e.dir, c = cos(a), k = sin(a); this.quer.set(k * f + c * s, 0, c * f - k * s); }
  *por(T, f) { let t = 0; while (t < T) { t += this.dt; f(min(1, t / T), t); yield; } }

  // ---- o que ele faz: cada coisa é uma lista de passos no tempo
  *entra() { this.est = 'entra'; if (this.arma) this.som('lamina', { v: .9, t: .9 }); yield* this.por(this.quieto ? .2 : .55, () => { this.olha = this.ang; this.move(this.d < 1.2 ? -1.2 : 0); }); this.est = ''; }
  /** é a vez dele? contra a mesma pessoa, um ataca de cada vez (os melhores, às vezes dois) */
  /** outro lutador contra a mesma pessoa: eles se espalham em volta dela, em vez de se empilhar */
  rival() { const A = this.contra.p, p = this.e.p, a = atan2(p.x - A.x, p.z - A.z); let m = 1.3, r = 0; for (const o of BRIGAS) if (o !== this && !o.fora && o.contra === this.contra) { const d = volta(a - atan2(o.e.p.x - A.x, o.e.p.z - A.z)); if (abs(d) < m) { m = abs(d); r = d > 0 || d === 0 && this.e.cid > o.e.cid ? -1 : 1; } } return r; }
  vez() { const A = this.contra; if (!A.vivo()) return false; if (A.quem && A.quem !== this && !A.quem.fora && A.tq > this.t0()) return false; A.quem = this; A.tq = this.t0() + 2.2; return true; }
  t0() { return CID.t; }
  larga() { if (this.contra.quem === this) this.contra.quem = null; }
  *ronda() {
    const N = this.N, A = this.contra, bom = this.arma ? (A.arma ? 1.95 : 1.8) : 1.38; this.est = ''; this.larga(); const t00 = this.t; let T = sorte(...N.pausa), lado = sim(.5) ? 1 : -1, tl = sorte(.7, 1.9), tg = sorte(.8, 2.6); this.wq = 0;
    for (;;) {
      if (!A.vivo()) { yield* this.venceu(); return; } if (this.quieto) { this.move(0); this.olha = this.ang; yield; continue; } if ((tl -= this.dt) < 0) { lado = -lado; tl = sorte(.8, 2.2); } this.olha = this.ang; this.giro = 7; const o = this.rival(), ot = A.quem && A.quem !== this && A.tq > this.t0(); if (o) lado = o; else if (A.eu && CAM.vista === 3 && !CAM.alvo) { const c = volta(this.ang + PI - atan2(camera.position.x - A.p.x, camera.position.z - A.p.z)); if (abs(c) < 1.15) lado = c > 0 ? -1 : 1; } const q = cl((this.d - bom - (ot ? .75 : 0)) * 1.4, -1, 1); if (this.d > 3.4) this.move(this.d > 5 ? 3.9 : N.vel); else this.move(q * (q < 0 ? 1.9 : 2.1), lado * (this.def ? .55 : o ? 1.6 : .95) * (1 - (o ? .3 : .6) * abs(q)));
      const v = A.vem(); if (v && v.id !== this.viuG && this.d < 2.5) { this.viuG = v.id; if (v.t > N.reflexo * .6) { const r = random(), k = this.def ? .5 : 1; if (r < N.esquiva * k * (v.tipo === 'chute' || v.tipo === 'empurra' ? 1.8 : 1)) { yield* this.foge_(); continue; } if (r < N.esquiva + N.defende && v.tipo !== 'empurra') { yield* this.defende(v.t + sorte(.12, .40)); if (this.d < 2.2 && sim(.28 + .065 * this.n) && this.vez()) { yield* this.ataque([um(this.arma ? ['golpeA', 'golpeB'] : ['soco1', 'soco2'])], .55); return; } continue; } } }
      if ((tg -= this.dt) < 0) { if (this.def) { this.def = false; tg = sorte(1.4, 3.6); } else if (this.n > 2 && this.d < 2.6 && sim(.35 + .05 * this.n)) { this.guarda(); tg = sorte(.8, 1.9); } else tg = sorte(.8, 2); }
      if (this.t - t00 > T && this.d < 3.6 && this.vez()) break; yield;
    }
    this.def = false; const L = SEQ[this.arma][min(4, N.seq)]; yield* this.ataque(um(L)); this.larga();
  }
  guarda() { if (!this.def) { this.def = true; this.tD = 0; } }
  *defende(T) { this.guarda(); this.apara = sim(this.N.apara); this.est = 'defende'; yield* this.por(T, () => { this.olha = this.ang; this.move(this.d < 1.1 ? -1 : 0, .3 * this.lado); }); this.def = false; this.apara = false; this.est = ''; }
  *foge_() { this.est = 'esquiva'; this.inv = .36; this.def = false; this.wq = 0; const s = sim(.45) ? 0 : sim(.5) ? 1 : -1; this.rc = s ? (s > 0 ? 'esquivaE' : 'esquivaD') : 'esquivaT'; this.wrq = 1; this.som('vento', { v: .6, t: .8 }); yield* this.por(.50, (k) => { this.tr = k * .82; const v = 4.4 * (1 - ss(.2, .7, k)); this.move(s ? -.8 * v * .4 : -v, s * v); }); this.wrq = 0; this.est = ''; }
  /** um golpe ou vários: arma (e brilha, para dar tempo de defender), vai, acerta ou erra, e volta */
  *ataque(L, pressa = 1) {
    const N = this.N, A = this.contra; this.est = 'ataca'; this.def = false;
    for (let i = 0; i < L.length; i++) {
      const nome = L[i], m = MOV[nome], T = N.aviso * pressa * (i ? .62 : 1) * (m.tipo === 'pesado' ? 1.25 : m.tipo === 'chute' ? 1.15 : 1), ida = (m.h - m.ta) / m.r, id = {}, lim = this.arma && m.tipo !== 'chute' ? 1.45 : 1.02; let luz = false, erro = ''; this.cl = nome; this.wq = 1; this.tc = 0;
      yield* this.por(T, (k, t) => { this.tc = m.ta * ss(0, .8, k); this.mola = m.tipo === 'pesado' ? 0 : ss(0, .7, k); this.olha = this.ang; this.giro = 8; this.move(cl((this.d - lim) * 4, -1.6, 3.4)); this.vem_ = { id, tipo: m.tipo, t: T - t + ida }; if (!luz && T - t < .30) { luz = true; brilho(this.ponta(nome, _a), m.tipo === 'chute' ? .22 : .17, m.tipo === 'chute' ? LARANJA : BRANCO); } });
      if (sim(N.finta) && !i && m.tipo !== 'chute') { this.vem_ = null; this.mola = 0; this.wq = .3; yield* this.por(.16, () => this.move(-.4)); continue; } // finta: arma e não bate
      this.mola = 0; this.risca = !!this.arma && m.tipo !== 'chute'; this.som(this.risca ? 'lamina' : 'vento', { v: .9 }); if (sim(.35) && !this.e.mulher) this.som('forca', { v: .5, t: this.grave() });
      yield* this.por(ida, (k) => { this.tc = mi(m.ta, m.h, k); this.giro = 4; this.olha = this.ang; this.move(cl((this.d - lim + .10) * 7, 0, 4)); if (this.vem_) this.vem_.t = ida * (1 - k); }); this.vem_ = null;
      if (this.d < m.alc && abs(volta(this.ang - this.e.dir)) < .85 && abs(A.p.y - this.e.p.y) < 1.3 && A.vivo()) { this.ponta(nome, _b); erro = A.recebe({ p: this.e.p, tipo: m.tipo, arma: this.risca, dano: N.dano * m.k, forca: (.75 + .07 * this.n) * m.k, sx: sin(this.ang), sz: cos(this.ang), ponto: _b.clone(), lamina: this.risca ? [this.la, this.lb] : null, de: this }) || ''; }
      if (erro === 'aparou') { yield* this.aberto(1.25 - .03 * this.n); return; } if (erro === 'choque') { yield* this.recuo(.36, 3); return; }
      const trava = erro === 'guarda', fim = trava ? m.h + .10 : i < L.length - 1 ? mi(m.h, m.f, .5) : m.f; yield* this.por((fim - m.h) / (trava ? .5 : m.r), (k) => { this.tc = mi(m.h, fim, k); this.risca = this.risca && k < .4; this.move(trava ? -1.5 * (1 - k) : 0); }); this.risca = false; if (this.d > 3) break;
    }
    this.wq = 0; this.est = ''; yield* this.por(.12, () => this.move(-.5));
  }
  *recuo(T, v) { this.wq = 0; this.risca = false; this.vem_ = null; this.mola = 0; this.dor = .6; yield* this.por(T, (k) => { this.olha = this.ang; this.move(-v * (1 - k)); }); this.est = ''; }
  /** perde o equilíbrio por T segundos: braços abertos, passos para trás */ cai_(T, f = 1) { this.des = { t: 0, T, f }; }
  /** golpe aparado ou guarda quebrada: fica aberto por um tempo */
  *aberto(T) { this.larga(); this.est = 'aberto'; this.wq = 0; this.risca = false; this.vem_ = null; this.mola = 0; this.def = false; this.cai_(.85); this.rc = 'tonto'; this.rcC = true; this.tr = .1; yield* this.por(T, (k, t) => { this.tr = .1 + t * 1.3; this.wrq = t > .6 ? .8 : 0; this.olha = this.ang; this.giro = 2; this.move(-2.2 * (1 - ss(0, .42, k))); }); this.wrq = 0; this.rcC = false; this.est = ''; }
  *sofre(h, forte) {
    this.larga(); this.est = 'sofre'; this.wq = 0; this.risca = false; this.vem_ = null; this.mola = 0; this.def = false; this.rc = forte || sim(.5) ? 'levaPeito' : 'levaCabeca'; this.rcC = forte; this.tr = 0; this.wrq = 1; this.wr = max(this.wr, .5); if (forte) this.cai_(.9); const T = forte ? .92 : .40, v0 = h.tipo === 'empurra' ? 3.6 : forte ? 3.0 : 1.3; yield* this.por(T, (k, t) => { this.tr = min(.37, t); if (forte && t > .24) this.wrq = 0; this.olha = this.ang; this.giro = 3; const v = v0 * (1 - ss(0, .75, k)); this.quer.set(h.sx * v, 0, h.sz * v); }); this.wrq = 0; this.rcC = false; this.est = '';
    if (this.seguidos >= (this.n > 7 ? 1 : this.n > 4 ? 2 : 3) && sim(.55 + .045 * this.n) || sim(this.N.esquiva)) { this.seguidos = 0; yield* this.foge_(); } else if (sim(this.N.defende)) { yield* this.defende(sorte(.35, .8)); if (this.n > 3 && this.d < 2 && sim(.2 + .06 * this.n) && this.vez()) yield* this.ataque([um(this.arma ? ['golpeA', 'golpeB'] : ['soco1', 'soco2'])], .6); }
  }
  *cai(h) { // cai de costas, pede para parar, levanta e fica tonto
    this.larga(); this.est = 'cai'; this.fora = true; this.wq = 0; this.risca = false; this.vem_ = null; this.mola = 0; this.def = false; this.rc = 'levaLonge'; this.tr = 0; this.wrq = 1; let baque = false; if (this.arma) { this.arma = ''; this.poeArma(false); toca('ossos', 'ferro', { p: this.e.p, ref: 10, v: .7, t: 1.3 }); }
    yield* this.por(.82, (k, t) => { this.tr = min(.73, t); const v = 2.6 * (1 - k); this.quer.set(h.sx * v, 0, h.sz * v); this.deita = ss(.3, .8, k); if (!baque && t > .52) { baque = true; this.som('cai', { v: 1.1 }); for (let i = 0; i < 12; i++) solta(AREIA, this.e.p.x + sorte(-.5, .5) + h.sx * .6, this.e.p.y + .05, this.e.p.z + sorte(-.5, .5) + h.sz * .6, sorte(-1.2, 1.2), sorte(.3, 1.2), sorte(-1.2, 1.2), sorte(.5, 1), .05, { cresce: .3, grav: 2, ar: 1.6, op: .4 }); } });
    this.move(0); yield* this.por(sorte(.5, .9), () => this.move(0)); this.diz('rende'); yield* this.por(sorte(1.2, 2), () => this.move(0));
    this.calmo = true; this.rc = 'levanta'; this.tr = 0; yield* this.por(1.6, (k, t) => { this.tr = min(1.48, t); this.deita = 1 - ss(.35, .9, k); this.move(0); }); this.deita = 0; this.rc = 'tonto'; this.tr = 0; yield* this.por(sorte(1.6, 2.4), (k, t) => { this.tr = t; this.olha = this.ang; this.move(-.3); }); this.wrq = 0; yield* this.por(.3, () => this.move(0)); this.acaba('perdeu');
  }
  *venceu() { this.est = 'venceu'; this.wq = 0; this.def = false; yield* this.por(.6, () => { this.olha = this.ang; this.move(this.d < 1.6 ? -1 : 0); }); if (!this.treino) { this.diz('venceu'); this.e.gesto('viva', { ate: 2, cima: true }); } yield* this.por(2.2, () => this.move(0)); this.acaba('venceu'); }
  /** a voz de cada um sai mais grave ou mais aguda */ grave() { const e = this.e; return (e.voz === 'rapaz' ? 1.08 : e.tipo === 'estivador' || e.tipo === 'sargento' ? .88 : .96) * (.97 + .06 * ((e.cid * 37 % 23) / 22)); }
  /** onde está o punho, o pé ou o meio da lâmina deste golpe */
  ponta(nome, o) { const b = this.e.b, I = this.e.I; if (nome === 'chute') return b.onde(b.osso('foot_l'), o); if (this.arma) return o.lerpVectors(this.la, this.lb, .6); return b.onde(b.osso(nome === 'soco1' ? 'hand_l' : 'hand_r'), o); void I; }

  // ---- levar um golpe. h: {tipo, forca, sx, sz, ponto, de, minha}
  recebe(h) { return this.leva(h); }
  leva(h) {
    const e = this.e, A = this.contra; if (this.fora) return ''; const de = h.minha ? PIRATA : h.de; if (h.minha && A !== PIRATA) { this.acaba('solto'); return provoca(e, h); } if (this.inv > 0) { this.som('vento', { v: .7 }); return 'esquiva'; } const ang = atan2(de.p.x - e.p.x, de.p.z - e.p.z), frente = abs(volta(ang - e.dir)) < 1.35, corte = h.tipo === 'corte' || h.tipo === 'pesado'; this.alerta = 3;
    const v = this.vem_; if (v && v.t < .15 && frente && h.tipo !== 'empurra' && h.tipo !== 'chute' && v.tipo !== 'chute' && corte === !!this.arma) { this.vem_ = null; if (corte) bateAco(this.encontro(h, _a), 1.25, null, { minha: !!h.minha }); else pele(h.ponto, .8); this.it = this.recuo(.34, 3.2); return 'choque'; }
    if (this.def && this.wd > .3 && frente) {
      if (h.tipo === 'empurra' || h.tipo === 'chute') { pele(h.ponto, .8, h.tipo === 'chute' ? 'chute' : 'soco'); this.folego = this.N.folego; this.vida -= h.forca * .3; this.it = this.aberto(1.15); if (h.minha) experiencia(1); return 'pegou'; }
      if (!corte || this.arma) { if (this.apara && this.tD < .5) { this.apara = false; if (corte) bateAco(this.encontro(h, _a), 1.3, { x: -h.sx, z: -h.sz }, { minha: !!h.minha }); else pele(h.ponto, .7); this.it = this.contragolpe(); return 'aparou'; } this.folego -= h.forca * .8; if (corte) bateAco(this.encontro(h, _a), .75, { x: -h.sx, z: -h.sz }, { minha: !!h.minha }); else pele(h.ponto, .55); this.dor = max(this.dor, .35); this.vel.x += h.sx * 1.2; this.vel.z += h.sz * 1.2; if (this.folego <= 0) { this.folego = this.N.folego; this.it = this.aberto(1.3); } return 'guarda'; }
    }
    // pegou
    this.vida -= h.forca; this.dor = 1; this.lado = -this.lado; if (corte) { toca('acoes', 'golpe', { p: h.ponto, ref: 9, v: 1, t: .82 }); pele(h.ponto, .5); } else pele(h.ponto, .9 + .15 * h.forca, h.tipo === 'chute' ? 'chute' : 'soco'); if (!e.mulher && sim(.75)) this.som('dor', { v: .85, t: this.grave(), atraso: .05 }); if (h.minha) experiencia(1);
    if (this.t - this.tSeg > 1.6) this.seguidos = 0; this.tSeg = this.t; this.seguidos++; if (this.vida <= 0) { if (this.treino) { this.vida = .2; this.it = this.sofre(h, true); return 'pegou'; } this.it = this.cai(h); if (h.minha) ganhou(this); return 'pegou'; }
    const forte = h.tipo === 'empurra' || h.tipo === 'chute' || h.forca > 1.9; this.it = this.sofre(h, forte); return 'pegou';
  }
  /** onde a minha lâmina encontra a dele */
  encontro(h, o) { const L = h.lamina || (h.minha && laminaMinha(_b, _c) ? [_b, _c] : null); if (L && this.arma) { const d = contato(L[0], L[1], this.la, this.lb, o); if (d < .55 && abs(o.y - this.e.p.y - 1.2) < .8) return o; } return o.set((h.ponto.x + this.e.p.x) / 2, this.e.p.y + 1.3, (h.ponto.z + this.e.p.z) / 2); }
  *contragolpe() { this.def = false; yield* this.por(.12, () => { this.olha = this.ang; this.move(.6); }); yield* this.ataque([this.arma ? 'golpeB' : 'soco2'], .45); }
  /** alguém mandou parar, ou a briga acabou */
  acaba(como) { if (this.e.luta !== this) return; this.fora = true; this.larga(); const e = this.e; BRIGAS.delete(this); if (this.arma) this.poeArma(false); if (this.risco) { this.risco.tira(); this.risco = null; } e.luta = null; e.alvo = null; e.vira = null; e.v = 0; e.jw = e.jeito ? 1 : 0; e.an = 0; e.lp = 0; e.larga(); if (this.antes.cg) e.leva2(this.antes.cg); const f = this.aoFim; this.aoFim = null; if (f) f(como, this); else depoisDaBriga(this, como); }

  // ---- a cada quadro
  passo(dt) {
    const e = this.e, A = this.contra, p = e.p; dt = min(dt, .1); this.dt = dt; this.t += dt; { const dx = A.p.x - p.x, dz = A.p.z - p.z; this.d = hypot(dx, dz) || .01; this.ang = atan2(dx, dz); } this.inv = max(0, this.inv - dt); this.dor = max(0, this.dor - dt * 3); this.alerta = max(0, this.alerta - dt); this.tD += dt; if (this.t - this.tSeg > 2.5) this.folego = min(this.N.folego, this.folego + dt * .7);
    const it = this.it; if (!it || it.next().done && this.it === it) { if (e.luta !== this) return; this.it = this.ronda(); } if (e.luta !== this) return;
    this.vel.x += (this.quer.x - this.vel.x) * min(1, dt * 10); this.vel.z += (this.quer.z - this.vel.z) * min(1, dt * 10); p.x += this.vel.x * dt; p.z += this.vel.z * dt; if (this.raio) { const x = p.x - this.centro.x, z = p.z - this.centro.z, r = hypot(x, z); if (r > this.raio) { p.x = this.centro.x + x / r * this.raio; p.z = this.centro.z + z / r * this.raio; } } else { const f = e.fo(p.x, p.z); if (f < .28) { const o = e.sa(p.x, p.z, SG); p.x += o[0] * (.28 - f) * min(1, dt * 14); p.z += o[1] * (.28 - f) * min(1, dt * 14); } }
    if (this.d < .74 && abs(A.p.y - p.y) < 1.4 && !this.deita) { const k = (.74 - this.d) * min(1, dt * 16), x = sin(this.ang), z = cos(this.ang); p.x -= x * k * .6; p.z -= z * k * .6; if (A.eu || A.e) { A.p.x += x * k * .4; A.p.z += z * k * .4; } }
    if (!this.deita) for (const o of BRIGAS) if (o !== this && !o.deita) { const x = p.x - o.e.p.x, z = p.z - o.e.p.z, q = hypot(x, z); if (q < 1.1 && q > .01) { const k = (1.1 - q) * min(1, dt * 6) / q; p.x += x * k; p.z += z * k; } }
    const g = volta(this.olha - e.dir), m = dt * this.giro; e.dir += cl(g, -m, m); e.v = hypot(this.vel.x, this.vel.z); e.vx = this.vel.x; e.vz = this.vel.z; A.olho(e.alvo); this.wc += (this.wq - this.wc) * min(1, dt * (this.wq > this.wc ? 17 : 8)); this.wr += (this.wrq - this.wr) * min(1, dt * (this.wrq > this.wr ? 22 : 7)); this.wd += ((this.def ? 1 : 0) - this.wd) * min(1, dt * (this.def ? 20 : 9)); this.molaV += (this.mola - this.molaV) * min(1, dt * (this.mola > this.molaV ? 10 : 26));
  }
  /** o corpo: pernas pelo passo, punhos ou espada na guarda, e o golpe ou a dor por cima */
  posa(dt) {
    const e = this.e, b = e.b, I = e.I, t = e.t, P = b.P, H = b.T.H, q = PIR.clipes, c = cos(e.dir), s = sin(e.dir), K = e.perna || 1, vf = (this.vel.x * s + this.vel.z * c) / K, vs = (this.vel.x * c - this.vel.z * s) / K, v = hypot(vf, vs), base = this.calmo ? 'parado' : this.arma ? 'sabreP' : 'luta', ds = this.des; this.mo += (ss(.12, .6, v) - this.mo) * min(1, dt * 10); this.re += (ss(-.1, -.45, vf) - this.re) * min(1, dt * 8); const cor = ss(2.2, 3.4, v), mo = this.mo * (1 - this.deita); this.fs += dt * v / mi(1.45, 2.60, cor);
    b.zera(); b.soma(base, t, 1 - mo); if (mo > .001) { b.soma('andar', this.fs * q.andar.t, mo * (1 - this.re) * (1 - cor)); b.soma('trote', this.fs * q.trote.t, mo * (1 - this.re) * cor); b.soma('tras', this.fs * q.tras.t, mo * this.re); } poe(b, base, t, min(1, mo * 1.5), true); if (this.wd > .01) { if (this.arma) poe(b, 'defesa', .30 + .035 * sin(t * 2.4), this.wd, true); else poe(b, 'soco1', .045 + .02 * sin(t * 2.2), this.wd, true); } const emp = this.cl === 'empurra' ? this.wc : 0; if (this.wc > .01 && this.cl && !emp) { const m = MOV[this.cl], f = max(1 - mo, ss(m.ta - .01, m.ta + .05, this.tc)); /* andando, só o peito arma o golpe; na hora de bater, vai o corpo inteiro */ if (f < .99) poe(b, this.cl, this.tc, this.wc, true); poe(b, this.cl, this.tc, this.wc * f, false); } if (this.wr > .01 && this.rc) poe(b, this.rc, this.tr, this.wr, !!this.rcC);
    const ge = e.ges; if (ge) { ge.t += dt * ge.r; ge.w = ss(0, .25, ge.t) * ss(0, .3, ge.T - ge.t); if (ge.t >= ge.T) e.ges = null; else poe(b, ge.c, ge.t, ge.w, ge.cima); } b.fecha(); for (let k = 0; k < 3; k++) b.Lp[k] *= e.kP; if (ds) { ds.t += dt; if (ds.t >= ds.T) this.des = null; else desequilibra(e, ds.t / ds.T, ds.f); }
    { const l = v > .2 ? cl(atan2(vs, abs(vf) + .001) * (vf < -.15 ? -1 : 1), -1, 1) * mo * (1 - this.wr) : 0; this.tor += (l - this.tor) * min(1, dt * 8); if (abs(this.tor) > .01) { b.gira(I.pelvis, 0, 1, 0, this.tor); b.gira(I.spine_01, 0, 1, 0, -this.tor * .6); b.gira(I.spine_02, 0, 1, 0, -this.tor * .4); } } if (this.molaV > .01) { const k = this.molaV * (this.cl === 'soco1' ? -.6 : 1); b.gira(I.spine_01, 0, 1, 0, -.20 * k); b.gira(I.spine_02, 0, 1, 0, -.26 * k); b.gira(I.spine_03, 1, 0, 0, -.08 * abs(k)); }
    if (this.arma && this.wc > .1 && this.cl !== 'golpeA') { const u = this.cl === 'golpeB' ? .60 * ss(.14, .24, this.tc) * (1 - ss(.27, .36, this.tc)) : this.cl === 'golpeC' ? .28 * ss(.60, .67, this.tc) * (1 - ss(.70, .80, this.tc)) : 0; if (u) b.gira(I.upperarm_r, 1, 0, 0, -u * this.wc); } if (this.dor > .01 && !this.deita) inclina(e, -.34 * this.dor, 1, .40 * this.dor * this.lado); const f = 1 - this.deita; dedos(b, e.h.r, this.arma ? .92 : .35 + .62 * f, 1, .8); dedos(b, e.h.l, .35 + .62 * f, 1, .8); if (emp > .01) inclina(e, .34 * ss(.12, .25, this.tc) * (1 - ss(.36, .6, this.tc)) * emp, 1); if (this.deita < .5) e.encara(dt, 1, null); b.monta(); if (emp > .01) { const u = this.tc, w = emp * ss(0, .10, u) * (1 - ss(.44, .62, u)), k = ss(.12, .25, u) * (1 - ss(.36, .56, u)); for (const [l, s_] of [['l', 1], ['r', -1]]) pega(e, l, s_ * (.17 - .03 * k), (1.20 + .09 * k) * e.kP, .20 + .42 * k, [-.2 * s_, .95, .25], [0, .1, 1], w, [.8 * s_, -.75, -.25]); }
    const lo = min(P[I.ball_l * 3 + 1] - H[I.ball_l * 3 + 1], P[I.ball_r * 3 + 1] - H[I.ball_r * 3 + 1], P[I.foot_l * 3 + 1] - H[I.foot_l * 3 + 1] + .01, P[I.foot_r * 3 + 1] - H[I.foot_r * 3 + 1] + .01), alvo = this.cl === 'chute' && this.wc > .3 ? max(-lo, -.02) : -lo; e.lp += (alvo * f * (1 - this.wr * .6) - e.lp) * min(1, dt * 16); if (abs(e.lp) > 1e-4) for (let k = 0; k < b.T.N; k++) P[k * 3 + 1] += e.lp;
    b.envia(); if (this.arma) this.lamina(dt);
  }
  lamina(dt) { const b = this.e.b, c = b.co[1]; if (!c) return; const f = (y, o) => { _c.set(0, y, 0); const [x, yq, z, w] = c.q, ix = w * _c.x + yq * _c.z - z * _c.y, iy = w * _c.y + z * _c.x - x * _c.z, iz = w * _c.z + x * _c.y - yq * _c.x, iw = -x * _c.x - yq * _c.y - z * _c.z; return b.onde(c.i, o, c.p[0] + ix * w - iw * x - iy * z + iz * yq, c.p[1] + iy * w - iw * yq - iz * x + ix * z, c.p[2] + iz * w - iw * z - ix * yq + iy * x); }; b.g.position.set(this.e.p.x, this.e.p.y, this.e.p.z); b.g.rotation.y = this.e.dir; f(.16, this.la); f(.86, this.lb); if (this.risco) { _a.lerpVectors(this.la, this.lb, .40); this.risco.poe(_a, this.lb, dt, this.risca); } }
}
/** põe um movimento por cima do que já foi somado: w=1 vale só ele; cima: só do peito para cima */
export function poe(b, clipe, t, w, cima) { if (w < .003) return; const T = b.T, m = T.mCima || (T.mCima = T.nomes.map((q) => /spine_0[23]|neck|clav|arm|hand|thumb|index|middle|ring|pinky/.test(q))); for (let i = 0; i < T.N; i++) { const k = !cima || m[i] ? w : 0; for (let c = 0; c < 4; c++) b.a[i * 4 + c] *= 1 - k; } b.somaCima(clipe, t, w, cima); }

// ---------------------------------------------------------------- gente que ninguém machuca, e a coragem de cada um
/** criança, velho, grávida, mãe com bebê e frade: o pirata não encosta a mão */
export const poupa = (e) => e.idade < 18 || e.idade >= 60 || /^(gravida|mae|frade)$/.test(e.tipo);
const BRAVO = { b: 1, o: .72, s: .5, x: .45, a: .42, c: .34, p: .3, f: .3, t: .08, m: .03 }, CORPO_B = { estivador: .35, guarda: 1, sargento: 1, pescador: .22, rapaz: .12, mercador: -.15, nobre: -.05 }, NIV = { estivador: 4, guarda: 5, sargento: 7, pescador: 3, vendeiro: 2, rapaz: 2, mercador: 1, nobre: 3 };
const coragem = (e) => cl((BRAVO[e.genio] ?? .4) + (CORPO_B[e.tipo] || 0), 0, 1); export const nivelPor = (e) => cl((NIV[e.tipo] || 2) + (e.cid * 7 % 3) - 1, 1, 10), guardaE = (e) => e.tipo === 'guarda' || e.tipo === 'sargento';
const disse = {}; const uma = (k, t) => { if (!disse[k]) { disse[k] = 1; aviso(t); } };

/** alguém que estava em paz levou um empurrão, um soco ou um golpe do pirata */
export function provoca(e, h) {
  if (e.marujo) return e.provocado(h);
  const emp = h.tipo === 'empurra', corte = h.tipo === 'corte'; if (e.presa && !e.prox) e.faz('nada', true); if (CID.t - (e.provT ?? -999) > 75) e.prov = 0; e.provT = CID.t; e.vendo = 4; if (e.mem) e.mem.trombou = CID.t;
  if (poupa(e)) { uma('poupa', 'Criança, velho e gente indefesa, não. Nisso o seu pirata não encosta a mão.'); if (!guardaE(e)) chamaGuardas(e.p, 1); if (e.crianca || /^(gravida|mae)$/.test(e.tipo) || !emp) foge(e, JOG.p.x, JOG.p.z); else { passoAtras(e, h, 1.1); CID.voz(e, 'esbarra', { sempre: true }); e.gesto('recusa', { ate: 2.4, cima: true }); } return 'esquiva'; }
  e.prov = (e.prov || 0) + (emp ? 1 : 2); e.raiva = min(3, (e.raiva || 0) + 1);
  if (guardaE(e)) { if (!emp || e.prov > 1) { comete(emp ? 20 : 60); vaiPraCima(e, 'espada'); chamaGuardas(e.p, 2); } else { comete(5); } const L = e.luta || new Lutador(e, { nivel: nivelPor(e), quieto: true, fim: () => {} }); L.it = L.empurrado(h, !emp || e.prov > 1); pele(h.ponto, emp ? .5 : 1); return 'pegou'; }
  if (corte) { uma('corte', 'O sabre não toca em quem está desarmado. Guarde a lâmina e use os punhos.'); passoAtras(e, h, 1.6); e.gesto('levaPeito', { cima: false }); chamaGuardas(e.p, 2); daqui(.45, () => { if (!e.luta) foge(e, JOG.p.x, JOG.p.z); }); return 'esquiva'; }
  if (e.mulher) { chamaGuardas(e.p, emp ? 0 : 1); if (!emp) { passoAtras(e, h, 1.8); CID.voz(e, 'medo', { sempre: true }); daqui(.7, () => { if (!e.luta) foge(e, JOG.p.x, JOG.p.z); }); return 'esquiva'; } pele(h.ponto, .35); passoAtras(e, h, 1.5); e.gesto('insulta', { ate: 2.6, cima: true }); CID.voz(e, 'provoca', { sempre: true }) || CID.voz(e, 'esbarra', { sempre: true }); return 'pegou'; }
  const L = new Lutador(e, { nivel: nivelPor(e), quieto: true, fim: () => {} }); if (!emp) { L.vida -= h.forca; L.dor = 1; if (sim(.7)) L.som('dor', { v: .85, t: L.grave(), atraso: .05 }); } pele(h.ponto, emp ? .5 : 1); L.it = L.empurrado(h, false); return 'pegou';
}
/** dá uns passos para trás, sem cair */
function passoAtras(e, h, m) { if (e.prosa) separa(e.prosa, true); e.larga(); e.guiaF = null; e.empurrao = { x: h.sx, z: h.sz, v: 3.2, m }; e.des = { t: 0, T: .85, f: min(1, m / 1.6) }; e.para = .8; }
CID.passo.push(function empurroes(dt) { for (const e of CID.L.concat(OUTROS)) { const q = e.empurrao; if (!q) continue; const k = q.v * dt; q.m -= k; q.v = max(0, q.v - dt * 5); if (e.fo(e.p.x + q.x * (k + .2), e.p.z + q.z * (k + .2)) > .2) { e.p.x += q.x * k; e.p.z += q.z * k; } if (q.m <= 0 || q.v <= .1) e.empurrao = null; } });
/** o que a pessoa faz depois do empurrão: reclama, devolve, parte para cima ou vai embora */
Lutador.prototype.empurrado = function* (h, briga_) {
  const e = this.e, B = coragem(e); this.largaTudo = true; this.est = 'sofre'; this.cai_(h.tipo === 'empurra' ? .9 : .7); this.calmo = true; yield* this.por(.95, (k) => { this.olha = this.ang; this.giro = 3; const v = (h.tipo === 'empurra' ? 3.4 : 2.2) * (1 - ss(0, .7, k)); this.quer.set(h.sx * v, 0, h.sz * v); }); this.wrq = 0; this.est = ''; const p = e.prov || 1;
  if (briga_ || h.tipo !== 'empurra') this.calmo = false; if (briga_ || p >= 3 && B > .22 || p === 2 && B > .8 || h.tipo !== 'empurra' && random() < B + .15) { this.diz('revida') || this.diz('esbarra'); e.gesto('raiva', { ate: .75, cima: true }); yield* this.por(.7, () => { this.olha = this.ang; this.giro = 7; this.move(0); }); vaiPraCima(e, guardaE(e) ? 'espada' : ''); return; }
  if (p === 2 && B > .30) { this.diz('provoca') || this.diz('esbarra'); let t = 0; while (this.d > 1.0 && t < 1.6) { t += this.dt; this.olha = this.ang; this.giro = 7; this.move(2.4); yield; } if (this.d < 1.25) { this.cl = 'empurra'; this.wq = 1; this.tc = 0; this.wc = 1; let foi = false; yield* this.por(.62, (k, t_) => { this.tc = t_; this.olha = this.ang; this.move(k < .4 ? 1.4 : 0); if (!foi && t_ > .22) { foi = true; if (this.d < 1.35) this.contra.recebe({ p: e.p, tipo: 'empurra', dano: 0, sx: sin(this.ang), sz: cos(this.ang), de: this }); } }); this.wq = 0; } yield* this.por(1.2, () => { this.olha = this.ang; this.move(-.4); }); this.acaba('reclamou'); e.vendo = 4; return; }
  if (B < .3 && p >= 2 || h.tipo !== 'empurra') { this.acaba('fugiu'); foge(e, JOG.p.x, JOG.p.z); chamaGuardas(e.p, 1); return; }
  this.diz('provoca') || this.diz('esbarra'); e.gesto(B > .4 ? 'insulta' : 'recusa', { ate: 2.4, cima: true }); yield* this.por(2.5, () => { this.olha = this.ang; this.giro = 6; this.move(0); }); this.acaba('reclamou'); e.vendo = 4;
};
/** a briga começa de verdade */
export function vaiPraCima(e, arma = '', op = {}) {
  if (e.luta && !e.luta.quieto && !e.luta.fora) return e.luta; const v = e.luta ? e.luta.vida : null; if (e.luta) e.luta.acaba('troca'); const L = new Lutador(e, { nivel: nivelPor(e), arma, ...op }); if (v !== null && v < L.vida) L.vida = v; CORPO.quente = max(CORPO.quente, 8); if (L.contra === PIRATA) { ROLO.t0 = CID.t; juntaPlateia(e.p); if (!guardaE(e)) chamaGuardas(e.p, 0); uma('como', JOG && ESP.mao ? 'Segure C ou o botão direito para defender. Z chuta quem está de guarda fechada.' : 'F ou o botão esquerdo bate. Segure C ou o botão direito para defender; Z empurra quem está de guarda fechada.'); } return L;
}

// ---------------------------------------------------------------- a roda de curiosos
export const ROLO = { on: false, c: V3(), L: [], t: 0, tv: 0, ts: 0, t0: 0, guardas: [], ordem: 0, parou: 0 };
const GENTE_G = ['viva', 'palmas', 'bracos', 'acena', 'viva'];
export function juntaPlateia(c, { r = 3.5, max: mx = 11, longe = 17 } = {}) {
  ROLO.on = true; ROLO.c.copy(c); ROLO.r = r; ROLO.tv = 1.2; for (const e of CID.L) {
    if (e.dentro || !e.tem || e.luta || e.fuga || e.plateia || guardaE(e)) continue; const d = hypot(e.p.x - c.x, e.p.z - c.z); if (d > longe || abs(e.p.y - c.y) > 2.4) continue; if (e.crianca || /^(gravida|mae)$/.test(e.tipo) || /[mt]/.test(e.genio)) { if (d < 7 && !e.guiaF) foge(e, c.x, c.z, [9, 16]); continue; } if (e.posto === 'banca' || e.guiaF || e.idoso && d > 9) { e.vendo = 5; continue; } if (d > 3.4 && (ROLO.L.length >= mx || sim(.15))) continue; entraNaRoda(e);
  }
}
function entraNaRoda(e) { if (e.prosa) separa(e.prosa, true); e.plateia = true; ROLO.L.push(e); e.larga(); if (e.jeito && !/^nada$/.test(e.jeito.k)) e.faz('nada'); e.pl = { a: atan2(e.p.x - ROLO.c.x, e.p.z - ROLO.c.z), r: ROLO.r + sorte(-.15, .9), t: sorte(.4, 3), q: sorte(.3, 1.6) }; e.guiaF = (m, dt) => { const q = m.pl; if ((q.q -= dt) > 0) return [0, 0, 0]; const x = ROLO.c.x + sin(q.a) * q.r - m.p.x, z = ROLO.c.z + cos(q.a) * q.r - m.p.z, d = hypot(x, z); if (d < (q.la ? .7 : .25)) { q.la = true; m.vira = atan2(ROLO.c.x - m.p.x, ROLO.c.z - m.p.z); return [0, 0, 0]; } q.la = false; return [x, z, min(d > 3 ? 2.9 : 1.5, .5 + d)]; }; }
function soltaPlateia(bateu) { for (const e of ROLO.L) { e.plateia = false; if (e.luta) { e.pl = null; continue; } if (e.pl) e.guiaF = null; e.pl = null; e.alvo = null; e.larga(); if (bateu && sim(.7)) e.gesto('palmas', { ate: 2.2, cima: true }); e.plano.push({ a: 'faz', j: 'nada', t: sorte(1.5, 4) }); } ROLO.L.length = 0; ROLO.on = false; }

// ---------------------------------------------------------------- os guardas
/** gravidade: 0 só uma briga; 1 bateu em quem não devia; 2 usou a lâmina ou bateu num guarda */
export function chamaGuardas(c, grave = 0) {
  if (ROLO.semGuarda) return; ROLO.grave = max(ROLO.grave || 0, grave); const L = CID.L.filter((g) => guardaE(g) && !g.luta && !g.dentro && !(g.arg || '').startsWith('muralha') && !ROLO.guardas.includes(g) && hypot(g.p.x - c.x, g.p.z - c.z) < 60).sort((a, b) => hypot(a.p.x - c.x, a.p.z - c.z) - hypot(b.p.x - c.x, b.p.z - c.z)); for (const g of L.slice(0, max(0, (grave > 1 ? 3 : 2) - ROLO.guardas.length))) { ROLO.guardas.push(g); if (g.prosa) separa(g.prosa, true); g.larga(); if (g.jeito) g.faz('nada'); g.tG = grave > 1 ? sorte(.6, 2) : grave ? sorte(2, 4) : sorte(6, 10); g.deu = 0; g.guiaF = (m, dt) => { if ((m.tG -= dt) > 0) return [0, 0, 0]; const x = ALVO_G.x - m.p.x, z = ALVO_G.z - m.p.z, d = hypot(x, z), k = 2.4 + .7 * ROLO.guardas.indexOf(m); m.vira = atan2(x, z); if (d < k) return [0, 0, 0]; return [x, z, d > 5 ? 3.6 : 1.8]; }; }
}
const ALVO_G = V3();
function guardasPasso(dt) {
  const G = ROLO.guardas; if (!G.length) { ROLO.ordem = 0; return; } ALVO_G.copy(JOG.p); let perto = 99; for (const g of G) if (g.tG <= 0) perto = min(perto, hypot(g.p.x - JOG.p.x, g.p.z - JOG.p.z)); const cheg = G.some((g) => g.tG <= 0); const eu = [...BRIGAS].filter((L) => L.contra === PIRATA && !L.fora && !L.quieto), civil = eu.filter((L) => !guardaE(L.e)), aco = eu.length - civil.length; ROLO.tG = (ROLO.tG || 0) + dt;
  if (!ROLO.ordem && perto < 5) { ROLO.ordem = CID.t; ROLO.bateuEm = 0; const g = G.find((q) => q.tG <= 0) || G[0]; CID.voz(g, 'alto', { sempre: true }); g.gesto('recusa', { ate: 2.4, cima: true }); uma('ordem', 'A guarda mandou parar! Baixe os punhos, ou corra.'); for (const L of civil) L.parar = CID.t + sorte(.7, 1.5); if ((ROLO.grave || 0) > 1) daqui(.9, () => G.slice().forEach((q) => vaiPraCima(q, 'espada'))); }
  for (const L of civil) if (L.parar && CID.t > L.parar) { const e = L.e; L.acaba('parou'); foge(e, JOG.p.x, JOG.p.z, [2, 4]); }
  if (ROLO.ordem && CID.t > ROLO.ordem + 1.6 && ROLO.bateuEm > ROLO.ordem + 1.2 && !aco) { ROLO.bateuEm = 0; comete(30); for (const g of G.slice()) { vaiPraCima(g, 'espada'); } CID.voz(G[0], 'pega', { sempre: true }); }
  const lim = ROLO.ordem ? 34 : 78, longe = cheg && (perto > lim || !JOG.noChao && perto > lim - 8), calma = ROLO.ordem && !eu.length && CORPO.quente <= 0 && CID.t > ROLO.ordem + 6; if (longe || calma || ROLO.tG > 120) { if (longe && ROLO.ordem) CID.voz(G[0], 'perdeu', { sempre: true }); for (const g of G) { if (g.luta) g.luta.acaba('largou'); g.guiaF = null; g.vira = null; g.larga(); } G.length = 0; ROLO.ordem = 0; ROLO.grave = 0; ROLO.tG = 0; }
}

// ---------------------------------------------------------------- vencer, perder e o que vem depois
function ganhou(L) {
  const b = briga(), e = L.e; b.vit = (b.vit || 0) + 1; feito('brigas'); experiencia((e.marujo ? 6 : 14) + 11 * L.n * (e.marujo ? .6 : 1)); salvaPerfil(); if (e.marujo) { /* quem conta é a abordagem */ } else if (guardaE(e)) { comete(40); aviso('Você derrubou um guarda do Rei! A recompensa pela sua cabeça subiu.'); } else aviso(um([`${e.nome} beijou o chão!`, `${e.nome} não quer mais briga.`, `${e.nome} desistiu. A rua é sua.`])); if (L.aoGanhar) L.aoGanhar(L);
}
function depoisDaBriga(L, como) { const e = L.e; e.prov = 0; e.provT = CID.t; if (como === 'perdeu') { e.mem.apanhou = CID.t; foge(e, JOG.p.x, JOG.p.z, [4, 8]); } }
/** o pirata caiu: tudo escurece e ele acorda ali mesmo, com metade da vida. PALCO.cortina vem de principal.js */
export const PALCO = { cortina: null, /** quem quiser cuidar da queda (a arena) devolve true */ queda: null };
CORPO.caiu = (p) => {
  if (CORPO.fora) return true; const L = [...BRIGAS].filter((q) => q.contra === PIRATA && !q.fora); if (!L.length) return false; CORPO.fora = true; VIDA.v = .03; VIDA.t = 0; const b = briga(); b.der = (b.der || 0) + 1; salvaPerfil(); const deG = L.find((q) => guardaE(q.e)); CORPO.tonto = 9; age('desmaia', { trava: true, leva: true, ritmo: 1.5, entra: .08, sai: .01, ate: 4.6, quadro: () => { const A = JOG.acao; if (A && A.t > 4.42) A.t = 4.42; } }); toca('luta', 'cai', { p: JOG.p, ref: 7, v: 1, atraso: .95 }); void p;
  daqui(3.1, async () => { const acorda = () => { VIDA.v = .5; VIDA.t = 9; for (const q of L) if (!q.fora) q.acaba('venceu'); soltaPlateia(false); for (const g of ROLO.guardas) { g.guiaF = null; g.larga(); } ROLO.guardas.length = 0; ROLO.ordem = 0; if (deG) { const pe = pirata(), q = min(pe.ouro, 25); pe.ouro -= q; salvaPerfil(); aviso(q ? `Os guardas levaram ${q} moedas de multa.` : 'Os guardas deixaram você na rua. Desta vez.'); } JOG.acao = null; CORPO.tonto = 1.2; CORPO.quente = 0; CORPO.fora = false; age('levanta', { trava: true, leva: true, ritmo: 1.1, entra: .01, sai: .25 }); }; if (PALCO.queda && PALCO.queda(acorda)) return; if (PALCO.cortina) await PALCO.cortina(async () => acorda(), deG ? 'A guarda não gosta de pirata brigão' : 'Você viu estrelas ao meio-dia'); else acorda(); }); return true;
};

// ---------------------------------------------------------------- quem está ao alcance do pirata, e o quadro a quadro
const EU = { p: JOG.p }, AL = []; let nAL = -1; const alvoDe = (e) => e.alvo_ || (e.alvo_ = { p: e.p, e, raio: .28, get hostil() { const L = e.luta; return !!L && L.contra === PIRATA && !L.fora && !L.quieto; }, get armado() { return !!e.luta && !!e.luta.arma; }, leva(h) { ROLO.bateuEm = CID.t; if (e.luta && !(e.luta.quieto && e.luta.contra === PIRATA)) return e.luta.leva(h); if (e.luta) e.luta.acaba('troca'); return provoca(e, h); } });
ADVERS.push(() => { if (!CID.ok || CID.dormindo) { AL.length = 0; return AL; } if (nAL === CID.n) return AL; nAL = CID.n; AL.length = 0; for (const e of vizinhos(EU, 6)) if (e.cidadao && e.tem && !e.dentro && !(e.luta && e.luta.fora)) AL.push(alvoDe(e)); return AL; });
const segueLuta = () => { const a = CORPO.alvo; return a && a.e && hypot(a.p.x - JOG.p.x, a.p.z - JOG.p.z) < 6 ? a.p : null; };
/** gente que briga e não é da cidade: a tripulação dos navios (tropa.js) */
export const OUTROS = [];
const passoBrigas_ = (dt) => {
  dt = min(dt, .1); for (let i = AGENDA.length - 1; i >= 0; i--) { const q = AGENDA[i]; if ((q.t -= dt) <= 0) { AGENDA.splice(i, 1); q.f(); } } const a = CORPO.alvo, L = a && a.e ? a.e.luta : null; if (L && !L.fora) { LUTA.on = true; LUTA.chamas = 0; LUTA.nome = `${L.e.nome} · nível ${L.n}`; LUTA.v = max(0, L.vida / L.cheia); LUTA.briga = true; if (!CAM.segue) { CAM.segue = segueLuta; CAM.segueA = .5; CAM.segueR = 2.3; CAM.tS = 0; } } else if (LUTA.briga) { LUTA.briga = false; LUTA.on = false; if (CAM.segue === segueLuta) { CAM.segue = null; CAM.segueA = CAM.segueR = 0; } }
  // a roda de curiosos acompanha a briga
  const meus = [...BRIGAS].filter((q) => !q.quieto && !q.treino && (q.contra === PIRATA || q.contra.e)); if (ROLO.on) { if (meus.length) { let x = 0, y = 0, z = 0; for (const q of meus) { x += (q.e.p.x + q.contra.p.x) / 2; y += q.e.p.y; z += (q.e.p.z + q.contra.p.z) / 2; } const n = meus.length; ROLO.c.lerp(_a.set(x / n, y / n, z / n), min(1, dt * 1.2)); ROLO.parou = 0; } else if ((ROLO.parou += dt) > 1.4) soltaPlateia(true);
    if ((ROLO.tv -= dt) < 0 && ROLO.L.length) { ROLO.tv = sorte(1.5, 3.4); const e = um(ROLO.L); if (e.pl && e.pl.la) { e.gesto(um(GENTE_G), { ate: sorte(1.2, 2.2), cima: true }); if (sim(.6)) CID.voz(e, 'torce'); } } for (const e of ROLO.L) { if (!e.alvo) e.alvo = V3(); e.alvo.set(ROLO.c.x, ROLO.c.y + 1.2, ROLO.c.z); if (e.pl && e.pl.la && (e.pl.t -= dt) < 0) { e.pl.t = sorte(2.5, 7); if (!e.ges) e.gesto(um(GENTE_G), { ate: sorte(1, 2.2), cima: true }); } } if (ROLO.L.length > 2 && (ROLO.ts -= dt) < 0) { ROLO.ts = 3.1; toca('luta', 'torcida', { p: ROLO.c.clone(), ref: 9, v: min(1, .22 + ROLO.L.length * .07) }); } }
  guardasPasso(dt); for (const q of BRIGAS) { const d = hypot(q.e.p.x - q.contra.p.x, q.e.p.z - q.contra.p.z); if (q.contra === PIRATA && !q.fora && (d > (guardaE(q.e) ? 40 : 17) || JOG.modo !== 'chao' && d > 6)) { const e = q.e; q.acaba('largou'); if (!guardaE(e)) CID.voz(e, 'venceu', { sempre: true }); } }
};
CID.passo.push(passoBrigas_);
/** no mar a cidade dorme: quem briga no navio move o relógio e as brigas */
export function passoBrigas(dt) { CID.t += dt; CID.n++; for (const f of CID.passo) if (f.name === 'empurroes') f(dt); passoBrigas_(dt); }
void PI;
