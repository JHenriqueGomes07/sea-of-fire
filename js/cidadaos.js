// Os moradores de Porto de São Brás: mais de cem pessoas com nome, casa, ofício e cabeça própria. Aqui ficam o corpo, o andar, o desviar e o perceber;
// o que cada um faz durante o dia está em oficios.js, os gestos em jeitos.js, os caminhos em caminhos.js e quem é quem em modelos/cidade_gente.json
import { THREE, V3, Q, dados, camera } from './nucleo.js';
import { PIR } from './pirata.js';
import { Gente, PESSOAS, dedos, desequilibra } from './povo.js';
import { CABEM, Figura, MULT, montaMultidao } from './multidao.js';
import { CARGA, JEITOS, GESTO, med } from './jeitos.js';
import { REDE, folga, sai, rota, perto, ponto, carregaCaminhos } from './caminhos.js';
import { JOG, chaoEm } from './jogador.js';
import { LUGAR, sorteio } from './mundo.js';
import { HORA } from './ceu.js';
import { visto, BARULHO, cl, mi, ss, sorte, um } from './andar.js';
import { SOM } from './som.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, floor, random } = Math, volta = (a) => atan2(sin(a), cos(a)), LEVE = Q.nome === 'leve', _v = V3(), _c = new THREE.Color();
/** metros que cada movimento anda por volta, num corpo do tamanho do pirata */
const PASSO = { andar: 1.33, andar2: 1.37, andar3: 1.0, andar4: 1.34, andar5: 1.43, andaF: 1.11, andaC: 1.37, andaCauto: .86, andaArma: 1.54, ferido: .99, bebado: 1.18, furtivo: 1.79, correF: 2.64, correArma: 2.75 };
/** até onde os corpos aparecem, e as distâncias de cada nível de detalhe */
const VE = { leve: 46, media: 85, alta: 120, ultra: 165 }[Q.nome], NIVEL = { leve: [-1, 11, 25], media: [7, 18, 42], alta: [10, 26, 58], ultra: [14, 36, 80] }[Q.nome], CENTRO = [-259, -20], DORME = 330;
/** o que muda com o juízo: 0 lerdo, 1 mediano, 2 esperto */
export const JUIZO = { reage: [2.1, .8, .28], adiante: [.55, 1.4, 2.3], pensa: [.24, .14, .09], erra: [.34, .05, 0], ve: [7, 13, 22] };
export const CID = { ok: false, L: [], por: {}, l: null, t: 0, n: 0, corpos: 0, rotas: 0, /** o que baixar antes de montar */ antes: [], passo: [], /** quem mais anda pela rua (os cachorros) */ outros: [], fala: null, quieto: 0 };
const ANG = [0, -.32, .32, -.68, .68, -1.1, 1.1, -1.65, 1.65, 2.5, -2.5], GR = new Map(), TG = 3; let D = null;

// ---------------------------------------------------------------- um morador
/** no chão, quem está de saia senta nos calcanhares */
const DE_SAIA = { chaoSenta: 'chaoSaia', agacha: 'chaoSaia', treme: 'chaoSaia', ajoelha: 'chaoSaia' };
export class Morador extends Gente {
  constructor(d, i, l) {
    const [nome, tipo, variante, pele, idade, oficio, voz, juizo, genio, casa, posto, cores, ...falas] = d, r = sorteio(i * 77 + 5), co = {}; cores.forEach((c, k) => { if (c) co[k + 1] = _c.set(c).toArray(); });
    super({ quem: 'cid', pai: l.g, p: V3(), corpo: new Figura(tipo, { variante, pele, cores: co, esc: 1 + (r() - .5) * .06 }), nome, oficio });
    Object.assign(this, { cid: i, tipo, idade, voz, juizo, genio, casa, falas, p: V3(), t0: r() * 40, t: r() * 40, vx: 0, vz: 0, perna: this.kP * this.esc, plano: [], ato: null, cam: null, ic: 0, cgV: 1, jtV: 0, cg: null, ta: 0, tg: 0, ga: 0, ty: 0, yo: 0, dt: 0, rec: 0, dentro: false, dC: 999, tem: false, espera: r() * 20, papoT: r() * 25, viu: 0, vendo: 0, susto: 0, raiva: 0, mem: {}, tent: 0, px: 0, pz: 0, tp2: 0, manca: 0, lugar: l });
    [this.posto, this.arg] = posto.split(':'); this.mulher = FEM.test(voz); this.crianca = idade < 13; this.idoso = idade >= 60; this.gosto = i + 1; this.par2 = this.mulher ? 'parado2' : r() < .5 ? 'parado2' : 'sacode';
    this.clA = tipo === 'guarda' || tipo === 'sargento' ? 'andar4' : posto === 'taverna' ? 'bebado' : tipo === 'nobre' || tipo === 'mercador' ? 'andar4' : this.idoso ? (r() < .5 ? 'andaCauto' : 'andar3') : this.mulher || tipo === 'menina' ? 'andaF' : this.crianca ? 'andar5' : um(['andar', 'andar2', 'andar', 'andar5']); this.clC = 'correF';
    this.vb = (tipo === 'gravida' ? .78 : this.idoso ? .66 : tipo === 'nobre' || tipo === 'senhora' ? .98 : this.crianca ? 1.25 : genio === 'p' ? .95 : 1.22) * (.92 + r() * .18) * (juizo === 0 ? .92 : 1); this.vc = (this.idoso || tipo === 'gravida' ? 1.35 : this.crianca ? 3.0 : tipo === 'mae' ? 2.1 : this.mulher ? 2.9 : 3.4) * (.93 + r() * .14);
  }
  // ---- planos: uma fila de passos { a: 'ir' | 'faz' | 'leva' | 'f' | 'some' }
  larga() { for (const s of [this.ato, ...this.plano]) if (s && s.solta && s.solta.dono === this) s.solta.dono = null; this.plano.length = 0; this.ato = null; this.cam = null; }
  /** interrompe o que faz agora e põe estes passos na frente */
  ja(L) { if (this.ato && !this.ato.feito) { const s = this.ato; if (s.a === 'faz') { s.t = max(1.5, (s.T || 0) - this.ta); s.T = undefined; this.plano.unshift({ a: 'ir', x: this.p.x, z: this.p.z, y: this.p.y, perto: .12 }, s); } else this.plano.unshift(s); } this.ato = null; this.cam = null; this.plano.unshift(...L); }
  pensa(dt) {
    let s = this.ato; if (!s) { s = this.plano.shift(); if (!s) { const r = CID.rotina && CID.rotina(this); if (r) this.plano.push(...r); s = this.plano.shift(); if (!s) return; } this.ato = s; this.ta = 0; if (this.comeca(s) === false) { this.ato = null; return; } if (!this.ato) return; }
    this.ta += dt; if (s.a === 'ir') { if (this.chegou) this.fim(s); else if (this.falhou) { this.falhas = (this.falhas || 0) + 1; this.larga(); this.plano.push({ a: 'faz', j: 'nada', t: sorte(2, 5) }); } else if (!this.cam) this.tracado(s); } else if (s.a === 'faz') { if (s.gira) { if (this.tem && abs(volta(s.dir - this.dir)) > .3 && this.ta < 2) return; s.gira = false; this.ta = 0; this.faz(s.jj); } if (s.cada && !(s.nc < this.ta)) { s.nc = this.ta + sorte(...s.cada); s.vez(this); } if (s.ate ? s.ate(this) : this.ta >= s.T) this.fim(s); }
  }
  fim(s) { s.feito = true; if (this.ato === s) this.ato = null; if (s.solta && s.solta.dono === this) s.solta.dono = null; if (s.fim) s.fim(this); }
  comeca(s) {
    if (s.a === 'leva') { this.leva2(s.c); this.ato = null; } else if (s.a === 'f') { this.ato = null; s.f(this); } else if (s.a === 'some') { this.some(); this.ato = null; }
    else if (s.a === 'ir') { if (!(s.perto < .2)) livra(this, s); this.chegou = this.falhou = false; this.tent = 0; { const j = this.prox || this.jeito; if (j && j.k !== 'nada') this.faz('nada'); } if (hypot(s.x - this.p.x, s.z - this.p.z) < (s.perto || .2)) this.chegou = true; else this.tracado(s); }
    else if (s.a === 'faz') { s.T = s.T ?? (Array.isArray(s.t) ? sorte(...s.t) : s.t); const j = typeof s.j === 'string' ? { k: s.j } : { ...s.j }; if (s.rec) j.rec = s.rec; s.jj = j; if (s.dir !== undefined) { this.vira = this.base = s.dir; if (!this.tem) this.dir = s.dir; } s.gira = s.dir !== undefined && abs(volta(s.dir - this.dir)) > .45; if (!s.gira) this.faz(j); }
  }
  tracado(s) { if (CID.rotas <= 0) return; CID.rotas--; const r = rota(this.p.x, this.p.z, s.x, s.z, { ay: this.p.y, by: s.y ?? null, gosto: this.gosto + this.tent * 31, lado: .32 }); if (!r) { this.falhou = true; return; } this.cam = r; this.ic = 0; this.vq = (s.corre ? this.vc : this.vb) * (s.v || 1); this.perto = s.perto || .16; this.tp2 = 0; this.px = this.p.x; this.pz = this.p.z; }
  /** leva uma coisa consigo (ou larga): nome em CARGA */
  leva2(c) { this.cg = c ? CARGA[c] : null; this.cgN = c || null; if (!c || !this.cg.coisa) this.b.segura(1, null); else { const q = this.cg.corpo(this); this.b.segura(1, this.cg.coisa, { ...q, cor: this.corCoisa }); } if (this.duas || (this.cg && this.cg.coisa2)) this.traz(); }
  some() { this.dentro = true; this.cam = null; this.tira2(); }
  // ---- corpo: só quem está perto tem
  poeCorpo() { if (this.tem) return true; if (!this.b.entra()) return false; this.tem = true; this.yo = this.p.y; this.ty = 0; this.pisa(); this.p.y = this.yo; this.b.limpa(); this.jaPose = false; if (this.prox) { this.jeito = this.prox; this.prox = null; } this.jw = this.jeito ? 1 : 0; this.an = this.v > .1 ? 1 : 0; this.traz(); return true; }
  tira2() { if (!this.tem) return; this.b.sai(); this.tem = false; }
  traz() { const J = this.jeito && JEITOS[this.jeito.k], b = this.b, c = J && J.coisas; b.segura(0, null); this.duas = false; if (c) { const [n, f] = c[0]; b.segura(0, n, f(this)); b.co[0].v = false; b.arruma(); } else if (this.cg && this.cg.coisa2) { b.segura(0, this.cg.coisa2, { osso: null }); this.duas = true; } this.mesma = !!(c && this.cg && c[0][0] === this.cg.coisa); }
  faz(j, ja) { if (typeof j === 'string') j = { k: j }; if (this.mulher && DE_SAIA[j.k]) j = { ...j, k: DE_SAIA[j.k] }; if (!JEITOS[j.k]) { console.warn('sem jeito', j.k); j = { k: 'nada' }; } if (!this.prox && this.jeito && this.jeito.k === j.k && !this.jeito.rec === !j.rec) { this.jeito = j; return; } super.faz(j, ja); }
  /** sentada ou encaixada num lugar: precisa se levantar antes de andar */
  get presa() { const j = this.jeito; return !!j && this.jw > .28 && (!!j.rec || !!JEITOS[j.k].senta); }
  conversa(v) { this.conv = v; if (v) { this.antes = this.prox || this.jeito; const J = this.antes && JEITOS[this.antes.k]; if (!(J && (J.senta || J === JEITOS.apoia))) this.faz(this.jeito && this.jeito.y ? { k: 'apoia', y: this.jeito.y, z: this.jeito.z, rec: this.jeito.rec } : 'nada'); } else { if (this.antes) this.faz(this.antes); this.antes = null; this.vira = this.base; this.atento = 3; this.papoT = 12; } }
  /** fala: 'c' a saudação dela, 'a' e 'b' o que ela conta, ou outra fala gravada dela (PROPRIA, em ferramentas/cidade_falas.py); '@2.5' só mexe a boca por esse tempo; 'fecha@2.5' faz isso se não houver gravação */
  diz(k, v = 1) { const [n, t] = k.split('@'); if (!n || !(CID.vozDela && CID.vozDela(this, n, v))) this.mexe(+t || 1 + (this.falas['cab'.indexOf(n)] || '').length * .05); }
  /** a altura do chão debaixo dela */
  pisa() { const r = chaoEm(this.p.x, this.yo, this.p.z, .62, 1.6); if (abs(r.y - this.yo) < 1.5) this.yo = r.y; }

  /** o chão desta pessoa: folga até a parede, para onde sair dela, e quem está em volta (no navio é outro: tropa.js) */
  fo(x, z) { return folga(x, z); }
  sa(x, z, o) { return sai(x, z, o); }
  viz(r) { return perto_(this, r); }
  // ---- andar: escolhe entre várias direções a que chega mais perto, sem bater em parede nem em gente
  guia(dt, a0, vq) {
    if ((this.tg -= dt) <= 0) {
      this.tg = JUIZO.pensa[this.juizo] * (this.dC > 30 ? 2 : 1); const { p } = this, T = JUIZO.adiante[this.juizo], viz = this.viz(1.1 + (vq + 1) * T * .8), fim = this.cam && this.ic === this.cam.length - 1 && this.falta < 1.1; let m = -99, ma = a0;
      for (const k of ANG) {
        const a = a0 + k, sx = sin(a), sz = cos(a); let s = cos(k) * 1.05 - abs(volta(a - this.dir)) * .11 - (k > 0 ? .03 : 0); if (!fim) { const f1 = this.fo(p.x + sx * .55, p.z + sz * .55), f2 = this.fo(p.x + sx * 1.15, p.z + sz * 1.15); s -= f1 < .14 ? 2.5 : f1 < .42 ? (.42 - f1) * 2 : 0; s -= f2 < .10 ? .7 : f2 < .35 ? (.35 - f2) * .9 : 0; }
        for (const q of viz) { const rx = q.p.x - p.x, rz = q.p.z - p.z, vx = sx * vq - q.vx, vz = sz * vq - q.vz, v2 = vx * vx + vz * vz, tc = v2 > 1e-3 ? cl((rx * vx + rz * vz) / v2, 0, T) : 0, dm = hypot(rx - vx * tc, rz - vz * tc), R = .66 + (q.cg || this.cg ? .12 : 0); if (dm < R) s -= (R - dm) / R * (2.1 - 1.2 * tc / T); }
        if (s > m) { m = s; ma = a; }
      } this.ga = ma; this.gs = m; this.freia = 1; for (const q of viz) { const rx = q.p.x - p.x, rz = q.p.z - p.z, d = hypot(rx, rz) || .01, f = (rx * sin(this.ga) + rz * cos(this.ga)) / d; if (f > .72 && d < 1.0) this.freia = min(this.freia, d < .62 ? .05 : (d - .5) * 1.9 * (q.v > .5 && f > .9 ? 1.4 : 1)); }
    } return this.ga;
  }
  anda(dt) {
    const p = this.p; let quer = 0, al = null, rapido = 3.4; const quieta = this.conv || this.prosa || this.para > 0 || this.presa, G = this.guiaF && !quieta ? this.guiaF(this, dt) : null;
    if (G) { if (G[2] > .05) { quer = G[2]; al = this.guia(dt, atan2(G[0], G[1]), quer); quer *= min(1, .35 + this.freia); rapido = 8; } }
    else if (this.cam && !quieta) {
      let q = this.cam[this.ic], dx = q[0] - p.x, dz = q[1] - p.z, d = hypot(dx, dz); const u = this.ic === this.cam.length - 1; this.falta = u ? d : 9;
      if (d < (u ? this.perto : .5 + this.v * .12)) { if (u) { this.cam = null; this.chegou = true; } else { this.ic++; q = this.cam[this.ic]; dx = q[0] - p.x; dz = q[1] - p.z; d = hypot(dx, dz); } }
      if (this.cam) { quer = this.vq * (this.cg ? this.cg.v : 1) * (u ? min(1, .30 + d * 1.1) : 1); al = this.guia(dt, atan2(dx, dz), quer); const g = abs(volta(al - this.dir)); quer *= cl(1.22 - g * .85, .0, 1) * this.freia; rapido = 5.2; } }
    const fixa = this.jeito && (this.jeito.rec || this.jeito.y || JEITOS[this.jeito.k].senta); if (this.conv && !fixa) al = atan2(this.eu.x - p.x, this.eu.z - p.z); else if (this.prosa && !fixa) al = atan2(this.alvo.x - p.x, this.alvo.z - p.z); else if (al === null && this.vira !== undefined && this.vira !== null) { al = this.vira; if (abs(volta(al - this.dir)) < .03) this.vira = null; }
    this.gv = 0; if (al !== null) { const g = volta(al - this.dir), m = dt * rapido * (this.juizo ? 1 : .8); { this.dir += cl(g * (quer ? 1 : min(1, dt * 5) / max(dt * rapido, 1e-3) * dt * rapido), -m, m); if (!quer) this.gv = min(1, abs(g) * 1.6); } }
    if (this.para > 0) this.para -= dt; this.v += (quer - this.v) * min(1, dt * (quer > this.v ? 4.5 : 8)); if (this.v < .01) this.v = 0;
    const s = sin(this.dir), c = cos(this.dir); this.vx = s * this.v; this.vz = c * this.v; if (this.v > .02) { p.x += this.vx * dt; p.z += this.vz * dt; if (!(this.cam && this.falta < 1.1)) { const f = this.fo(p.x, p.z); if (f < .17) { const o = this.sa(p.x, p.z, SG); p.x += o[0] * (.17 - f) * min(1, dt * 12); p.z += o[1] * (.17 - f) * min(1, dt * 12); } } }
    if (this.cam || G) for (const q of this.viz(.5)) { const dx = p.x - q.p.x, dz = p.z - q.p.z, d = hypot(dx, dz) || .01, k = (.44 - d) * min(1, dt * 9); if (k > 0) { p.x += dx / d * k; p.z += dz / d * k; } }
    if (this.cam && this.presa && !this.prox && !this.conv) this.faz('nada'); // sentada e com pressa: levanta
    // preso? tenta outro caminho; se nem assim, desiste e segue com o dia
    if (this.cam && (this.tp2 += dt) > 2) { const m = hypot(p.x - this.px, p.z - this.pz); this.tp2 = 0; this.px = p.x; this.pz = p.z; if (m < .35 && !quieta) { this.cam = null; this.dir += sorte(-1, 1); if (++this.tent > 3) { this.falhou = true; if (this.tent < 9 && !this.tem) { const q = perto(p.x, p.z, p.y); if (q >= 0) { const o = ponto(q); p.set(o.x, o.y, o.z); } } } } }
  }
  /** longe de todos os olhos: só avança no caminho */
  avanca(dt) { if (this.conv || this.prosa) return; const p = this.p; if (!this.cam) { this.v = 0; return; } let r = this.vq * (this.cg ? this.cg.v : 1) * dt; while (this.cam && r > 0) { const q = this.cam[this.ic], dx = q[0] - p.x, dz = q[1] - p.z, d = hypot(dx, dz); if (d <= r) { p.x = q[0]; p.z = q[1]; if (q[2] !== null) p.y = q[2]; r -= d; if (++this.ic >= this.cam.length) { this.cam = null; this.chegou = true; } } else { if (q[2] !== null) p.y += (q[2] - p.y) * r / d; p.x += dx / d * r; p.z += dz / d * r; this.dir = atan2(dx, dz); r = 0; } } this.yo = p.y; this.v = this.vq || 0; this.vx = sin(this.dir) * this.v; this.vz = cos(this.dir) * this.v; }

  // ---- a vida dela a cada quadro (dt já juntado conforme a distância)
  vive(dt) {
    this.t += dt * this.rit; this.jt = (this.jt || 0) + dt; this.eu.set(JOG.p.x, JOG.p.y + 1.6, JOG.p.z); this.d = hypot(this.eu.x - this.p.x, this.eu.y - 1.6 - this.p.y, this.eu.z - this.p.z);
    const L = this.luta; if (L) { L.passo(dt); if (!this.tem) { this.yo = this.p.y; return; } } else { if (CID.sente && !this.marujo) CID.sente(this, dt); if (!this.conv && !this.prosa) this.pensa(dt); } if (!this.tem) { if (this.guiaF) this.v = 0; else this.avanca(dt); return; }
    if (this.prox) { this.jw = max(0, this.jw - dt * (this.jeito && this.jeito.rec ? 1.9 : 3)); if (!this.jw) { this.jeito = this.prox; this.prox = null; this.jt = 0; this.traz(); } } else this.jw = min(1, this.jw + dt * (this.jeito && this.jeito.rec ? 1.5 : 2.6));
    if (!this.luta) this.anda(dt); if ((this.ty -= dt) < 0 && (this.v > .05 || this.ty < -1)) { this.ty = this.dC < 25 ? .10 : .25; this.pisa(); } this.p.y += (this.yo - this.p.y) * min(1, dt * 11);
    if (this.falaT > 0) this.falaT -= dt; this.tp -= dt; if (this.tp < 0) this.tp = sorte(1.4, 5.4); this.uni.uPisca.value = this.jeito && this.jeito.k === 'dorme' ? 1 : this.tp < .15 ? sin(this.tp / .15 * PI) : 0; const f = this.falaT > 0 ? ss(0, .12, this.falaT) * ss(0, .1, this.falaL - this.falaT) : 0, tt = this.t * 9, B = this.uni.uBoca; B.value = max(0, B.value + (f * (.32 + .30 * sin(tt * 2.1) + .28 * sin(tt * 3.7 + 1)) - B.value) * min(1, dt * 24));
    this.b.nivel(this.dC < NIVEL[0] ? 0 : this.dC < NIVEL[1] ? 1 : this.dC < NIVEL[2] ? 2 : 3); const g = this.b.g, k = this.jeito && this.jeito.rec ? this.jeito.rec * ss(0, 1, this.jw) : 0; g.position.set(this.p.x - sin(this.dir) * k, this.p.y, this.p.z - cos(this.dir) * k); if (this.torce || this.torc0) { this.torc0 = (this.torc0 || 0) + ((this.torce || 0) - (this.torc0 || 0)) * min(1, dt * 5); if (!this.torce && abs(this.torc0) < .004) this.torc0 = 0; } g.rotation.y = this.dir + (this.torc0 || 0); _v.copy(g.position); _v.y += .9; if (this.jaPose && !visto(_v, 1.7)) { this.dtA = min(.3, (this.dtA || 0) + dt); this.b.poe(); return; } this.pose(dt + (this.dtA || 0)); this.dtA = 0; this.jaPose = true; this.b.poe();
  }
  pose(dt) {
    if (this.luta) return this.luta.posa(dt); const b = this.b, I = this.I, t = this.t, P = b.P, j = this.jeito, J = j ? JEITOS[j.k] : null, w = ss(0, 1, this.jw) * (1 - min(1, this.v * 2.6)), CL = PIR.clipes, vq = this.v / this.perna; b.zera(); const mo = this.an += (max(ss(.04, .42, this.v), this.gv * .5) - this.an) * min(1, dt * 8);
    if (b.co[0]) { const ve = this.duas || w > .3; if (b.co[0].v !== ve) { b.co[0].v = ve; if (b.co[1]) b.co[1].v = !(this.mesma && ve); b.arruma(); } } const cg = this.cg && !(this.mesma && b.co[0] && b.co[0].v) ? this.cg : null;
    { const q = ss(.55, .85, sin(t * .19 + this.t0)) * (this.par2 === 'sacode' ? .0 : 1); b.soma('parado', t, (1 - mo) * (1 - q)); if (q) b.soma('parado2', t, (1 - mo) * q); }
    if (mo > .001) { const c = ss(1.55, 2.4, vq), A = cg && cg.anda || this.clA, C = this.clC, L = mi(PASSO[A], PASSO[C], c) * this.perna; this.fase += dt * max(this.v, .5 * this.gv) / L; b.soma(A, this.fase * CL[A].t, mo * (1 - c)); b.soma(C, this.fase * CL[C].t, mo * c); }
    if (J && J.clipe && w > .001) { const T = b.w, k = w * (J.clipeW ?? 1); for (let i = 0; i < b.a.length; i++) b.a[i] *= 1 - k; for (let c = 0; c < 3; c++) b.ap[c] *= 1 - k; b.w = T * (1 - k); b.soma(J.clipe, J.tempo ? J.tempo(this, j) : t, k, J.laco !== false); }
    const g = this.ges; if (g) { g.t += dt * g.r; g.w = ss(0, .25, g.t) * ss(0, .3, g.T - g.t); if (g.t >= g.T) this.ges = null; else { const k = g.w, M = b.T.mCima || (b.T.mCima = b.T.nomes.map((q) => /spine_0[23]|neck|clav|arm|hand|thumb|index|middle|ring|pinky/.test(q))); for (let i = 0; i < b.T.N; i++) { const q = g.cima && !M[i] ? 0 : k; if (q) for (let c = 0; c < 4; c++) b.a[i * 4 + c] *= 1 - q; } b.somaCima(g.c, g.t, k, g.cima); } }
    const ds = this.des; if (ds) { ds.t += dt; if (ds.t >= ds.T) this.des = null; else { const k = ss(0, .12, ds.t) * (1 - ss(ds.T * .7, ds.T, ds.t)); for (let i = 0; i < b.a.length; i++) b.a[i] *= 1 - k; b.somaCima('tras', ds.t * 1.7 % CL.tras.t, k, false); } }
    b.fecha(); for (let c = 0; c < 3; c++) b.Lp[c] *= this.kP; if (this.des) desequilibra(this, ds.t / ds.T, ds.f); b.gira(I.spine_01, 1, 0, 0, sin(t * 1.35) * .008 + (this.tipo === 'gravida' ? -.07 : this.idade > 66 ? .10 : 0)); if (J && J.corpo) J.corpo(this, t, w, j); const solta = 1 - (J && J.corpo ? w : 0); if (solta > .02 && !this.ges) { dedos(b, this.h.r, .34, solta, .5); dedos(b, this.h.l, .28, solta, .45); } if (cg && cg.dobra) cg.dobra(this, t);
    { const d = this.d; if (!(this.vendo > 0 || this.conv) || this.alvo) this.d = 99; this.encara(dt, w, J || (cg && cg.reto ? RETO : null)); this.d = d; } b.monta();
    if (!(J && J.senta && w > .5)) { const H = b.T.H, lo = min(P[I.ball_l * 3 + 1] - H[I.ball_l * 3 + 1], P[I.ball_r * 3 + 1] - H[I.ball_r * 3 + 1], P[I.foot_l * 3 + 1] - H[I.foot_l * 3 + 1] + .01, P[I.foot_r * 3 + 1] - H[I.foot_r * 3 + 1] + .01), ar = ss(1.7, 2.8, vq) * mo; this.lp += (max(-lo, -.02) * (1 - ar) - this.lp) * min(1, dt * 16); } else this.lp += (0 - this.lp) * min(1, dt * 9); if (abs(this.lp) > 1e-4) for (let i = 0; i < b.T.N; i++) P[i * 3 + 1] += this.lp;
    if (J && J.maos && w > .001) J.maos(this, t, w, j); if (cg && cg.maos && !(this.ges && this.ges.solta)) cg.maos(this, t); b.envia();
  }
}
const FEM = /^(moca|quitandeira|senhora|velha|gravida|mae|menina|mocinha)$/;
const SG = [0, 0], RETO = {}, NADA = [];
// ---------------------------------------------------------------- quem está perto de quem (o jogador também conta como gente)
const EU = { p: JOG.p, vx: 0, vz: 0, v: 0, cg: null, cid: -1 };
function grade() { GR.clear(); const poe = (m) => { const k = floor(m.p.x / TG) * 4096 + floor(m.p.z / TG); const L = GR.get(k); if (L) L.push(m); else GR.set(k, [m]); }; for (const m of CID.L) if (!m.dentro) poe(m); for (const m of CID.outros) poe(m); if (JOG.modo === 'chao') { EU.vx = JOG.v.x; EU.vz = JOG.v.z; EU.v = hypot(EU.vx, EU.vz); poe(EU); } }
const VZ = []; function perto_(e, r) { VZ.length = 0; const i0 = floor((e.p.x - r) / TG), i1 = floor((e.p.x + r) / TG), k0 = floor((e.p.z - r) / TG), k1 = floor((e.p.z + r) / TG); for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) { const L = GR.get(i * 4096 + k); if (L) for (const q of L) if (q !== e && abs(q.p.y - e.p.y) < 1.8 && hypot(q.p.x - e.p.x, q.p.z - e.p.z) < r) VZ.push(q); } return VZ.length ? VZ.slice() : NADA; }
export const vizinhos = perto_;

/** ninguém para em cima de ninguém: se o lugar já tem dono, chega um pouco para o lado */
const ocupado = (e, x, z) => CID.L.some((m) => { if (m === e || m.dentro) return false; const s = m.ato; if (s && s.a === 'ir') return hypot(s.x - x, s.z - z) < .62; return !m.cam && hypot(m.p.x - x, m.p.z - z) < .62; });
function livra(e, s) { if (!ocupado(e, s.x, s.z)) return; const a0 = random() * 6.28; for (const d of [.75, 1.15, 1.6]) for (let i = 0; i < 8; i++) { const a = a0 + i * PI / 4, x = s.x + sin(a) * d, z = s.z + cos(a) * d; if (folga(x, z) > .32 && !ocupado(e, x, z)) { s.x = x; s.z = z; return; } } }

// ---------------------------------------------------------------- quem ganha corpo: os mais perto da câmera, com preferência para quem está na frente dela
let tCorpos = 0; const _d = V3();
function corpos() {
  camera.getWorldDirection(_d); const L = []; for (const m of CID.L) { const dx = m.p.x - camera.position.x, dy = m.p.y - camera.position.y, dz = m.p.z - camera.position.z, d = hypot(dx, dy, dz); m.dC = d; if (m.dentro) { m.tira2(); continue; } const f = (dx * _d.x + dy * _d.y + dz * _d.z) / (d || 1); m.pri = d - (m.tem ? 5 : 0) + (f < .2 && d > 14 ? 30 : 0); if (d < VE * (m.tem ? 1.12 : 1)) L.push(m); else m.tira2(); }
  L.sort((a, b) => a.pri - b.pri); const N = CABEM - 1 - (CID.reserva || 0); for (let i = N; i < L.length; i++) L[i].tira2(); for (let i = 0; i < min(N, L.length); i++) L[i].poeCorpo(); CID.corpos = min(N, L.length);
}
// ---------------------------------------------------------------- montar e atualizar
export async function carregaCidadaos() { const [d] = await Promise.all([dados('cidade_gente'), carregaCaminhos(), ...CID.antes.map((q) => q())]); D = d; }
export function montaCidadaos(l) { montaMultidao(l); CID.l = l; CID.L = D.map((d, i) => new Morador(d, i, l)); for (const m of CID.L) { CID.por[m.nome] = m; m.cidadao = true; } CID.ok = true; for (const f of CID.passo) if (f.monta) f.monta(l); for (const m of CID.L) if (CID.nasce) CID.nasce(m); }
export function atualizaCidadaos(dt) {
  if (!CID.ok) return; const longe = LUGAR.aqui !== CID.l || hypot(camera.position.x - CENTRO[0], camera.position.z - CENTRO[1]) > DORME; if (longe) { if (!CID.dormindo) { CID.dormindo = true; for (const m of CID.L) m.tira2(); for (const f of CID.passo) if (f.dorme) f.dorme(); } return; } CID.dormindo = false;
  CID.t += dt; CID.n++; CID.rotas = 3; grade(); if ((tCorpos -= dt) < 0) { tCorpos = .28; corpos(); } for (const f of CID.passo) f(dt);
  for (const m of CID.L) { m.dt += dt; const cada = m.luta ? 1 : m.tem ? (m.dC < 20 ? 1 : m.dC < 45 ? 2 : 3) : 10; if ((CID.n + m.cid) % cada) continue; const q = m.dt; m.dt = 0; if (m.dentro) { m.pensa(q); continue; } m.vive(q); if (m.d < 1.5 && JOG.modo === 'chao' && m.tem && !m.luta) encosta(m, q); }
}
/** o corpo dela é de verdade: o jogador não atravessa */
function encosta(m, dt) { const dx = JOG.p.x - m.p.x, dz = JOG.p.z - m.p.z, d = hypot(dx, dz) || .01, r = .50; if (d > r || abs(JOG.p.y - m.p.y) > 1.4) return; const k = (r - d) * min(1, dt * 14) / d, solto = m.cam || m.guiaF || !(m.ato && m.ato.a === 'faz' && (m.jeito && (m.jeito.y || (JEITOS[m.jeito.k] || {}).senta))); JOG.p.x += dx * k * (solto ? .55 : 1); JOG.p.z += dz * k * (solto ? .55 : 1); if (solto) { m.p.x -= dx * k * .45; m.p.z -= dz * k * .45; } if (CID.esbarra) CID.esbarra(m, EU.v); }
