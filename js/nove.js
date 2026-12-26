// Missão 2, "A Cripta das Nove Chamas": abrir a porta com o fogo dos faróis, acender os guardiões na ordem do sol, passar pelas bacias de fogo, vencer o Coveiro, acender a lente e fugir da água.
import { THREE, U, V3, Q, sombreia } from './nucleo.js';
import { OBJ, matriz } from './objetos.js';
import { leitor } from './mundo.js';
import { JOG, CAM, ENT, age, coloca } from './jogador.js';
import { PIR } from './pirata.js';
import { MONTA } from './obras.js';
import { montaCripta, atualizaCripta, pintaMapa, lente, Chama, GUARDIOES, FY, CY, ZC, TOPO, ss } from './cripta.js';
import { CENA, cena, preparaCena } from './cena.js';
import { fez, cedo, marcaPasso, falta, acabou, MISSAO, MISSOES } from './missao.js';
import { explode, arremessa, varreEntulho } from './explode.js';
import { Gente, carregaExtra } from './povo.js';
import { ESQ, poeEsqueleto, carregaEsqueleto, recolhe, ator, passoAtor } from './esqueleto.js';
import { poeAcao, aviso, guardaTudo, lampiao } from './acoes.js';
import { toca } from './som.js';
import { luz, tiraLuz } from './luzes.js';
import { HORA, defineHora } from './ceu.js';
import { OPC } from './opcoes.js';
import { machuca } from './feras.js';
import { solta, FAISCA, FUMACA, FULIGEM, NEVOA } from './particulas.js';
import { pirata, ganha, feitoLista, salvaPerfil } from './perfil.js';
import { chama, Nau } from './frota.js';
import { ILHAS } from './mapa.js';
import { mechas, some, lugarNoNavio } from './vigia.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random } = Math, mi = (a, b, k) => a + (b - a) * k, LEVE = Q.nome === 'leve', sorte = (a, b) => a + random() * (b - a);
/** passos guardados no mundo */
export const NV = { BOATO: 111, CENA1: 112, PORTA: 113, CHAMAS: 114, LENTE: 115, FIM: 116 }, ILHA_MUTUM = 3;
MISSOES.push({ ini: NV.BOATO, fim: NV.FIM, ilha: ILHA_MUTUM, nome: 'Cripta das Nove Chamas', rumo: 'Navegue até a Serra do Mutum: a cripta fica atrás da lagoa' });
const _a = V3(), _b = V3();
/** fala curta fora das cenas: voz e legenda */
const LEG = { h1: 'Acenda os dois braseiros. A porta vai reconhecer o fogo.', h2: 'Leia as pedras com calma. Os antigos deixaram a resposta escrita.', h3: 'A lente está no fundo. Acenda a chama embaixo dela.', h4: 'Por aqui! Não para, não para!' };
export class Nove {
  constructor(o) {
    const e = this.e = o.estado, l = this.l = o.l, ch = leitor(l.mapa).chao; this.o = o; this.q = V3(); this.t = 0; this.tq = 0; this.espera = 0; this.fila = []; this.pecas = []; this.acoes = []; this.ordem = []; this.erros = 0; this.n = 0; this.vento = 0; this.foge = 0; this.bate = 0; this.bal = this.cap = null; if (!e.fim) preparaCena();
    this.solo = (x, z) => { const p = o.em(x, 0, z); p.y = ch(p.x, p.z); return p; };
    if (!e.porta) this.porta(); if (!e.cheia) { this.dentro(); this.guardas(); } this.gente(); if (e.laje && !e.cheia) this.folha();
  }
  peca(n, x, y, z, ry = 0, s = 1) { const m = new THREE.Mesh(OBJ[n].geo[0], OBJ[n].mat); OBJ[n].geo[0].userData.molde = true; m.matrixAutoUpdate = false; m.matrix.copy(matriz(x, y, z, ry, s)); sombreia(m, true, true, false); this.l.g.add(m); m.updateMatrixWorld(true); this.pecas.push(m); return m; }
  acao(q) { poeAcao(q); q.lugar = this.l; this.acoes.push(q); return q; }
  depois(t, f) { this.fila.push([t, f]); }
  /** estende a mão com a chama do lampião */
  riscar(p, f) { JOG.yaw = atan2(p.x - JOG.p.x, p.z - JOG.p.z); JOG.v.set(0, 0, 0); let q = 0; const g = () => { if (!q) { q = 1; f(); } }; age('interage', { trava: true, de: .2, ate: 1.9, ritmo: 1.05, quadro: (t) => { if (t > .95) g(); }, fim: g }); }
  folha() { if (!this.pMapa) this.pMapa = pintaMapa().then((t) => { U.tMapaL.value = t; }).catch((e) => console.warn('mapa de luz', e)); return this.pMapa; }
  // ---------------------------------------------------------------- a porta: dois braseiros
  porta() {
    const o = this.o, e = this.e; this.acao({ p: o.em(0, FY, 1.0), r: 1.9, txt: 'Empurrar a porta', pode: () => !e.porta && !fez(NV.CENA1), faz: () => { JOG.som('toca'); aviso(fez(107) ? 'A porta de pedra nem se mexe. O velho Baltazar deve saber o que é este lugar.' : 'A porta de pedra nem se mexe. Lá em cima está escrito: “A chama não dorme”.'); } });
    o.portaFogo.forEach((c, i) => this.acao({ p: o.em((i ? 1 : -1) * 1.5, FY, 2.0), r: 1.6, txt: 'Acender o braseiro', pode: () => fez(NV.CENA1) && !c.on && !e.porta, faz: () => this.riscar(c.p, () => { c.acende(); this.tq = 0; if (o.portaFogo.every((f) => f.on)) this.abrePorta(); else aviso('Falta o outro braseiro.'); }) }));
  }
  abrePorta() { const e = this.e; e.porta = true; marcaPasso(NV.PORTA); this.depois(.9, () => { this.o.S.porta1 = 1; CAM.tremor = max(CAM.tremor || 0, .22); aviso('A porta reconheceu a chama!'); JOG.som('descobre'); this.tq = 0; }); }
  // ---------------------------------------------------------------- os guardiões e a charada do sol
  dentro() {
    const o = this.o, e = this.e;
    GUARDIOES.forEach((g, i) => this.acao({ p: o.em(g.q * 4.5, 0, g.z), r: 1.75, txt: 'Acender a chama: ' + g.n, pode: () => e.porta && !e.laje && !o.guarda[i].on && !this.vento, faz: () => this.riscar(o.guarda[i].p, () => this.acendeu(i)) }));
    this.acao({ p: o.em(-3.55, 0, -21.2), r: 1.7, txt: 'Ler a pedra', pode: () => !e.laje, faz: () => { this.leu = true; JOG.som('toca'); aviso('“Acende as chamas como o sol caminha: do nascente ao poente.”'); this.tq = 0; } });
    this.acao({ p: o.em(3.55, 0, -21.2), r: 1.7, txt: 'Olhar o desenho', pode: () => !e.laje, faz: () => { JOG.som('toca'); aviso('O sol sai do mar de um lado, passa por cima das ilhas e se deita do outro.'); } });
    this.acao({ p: o.em(0, CY + .36, ZC), r: 2.0, txt: 'Acender a chama da lente', pode: () => e.laje && !e.cheia && !CENA.on, faz: () => { if (this.temGente()) return aviso('Agora não! Primeiro, acabe com quem está atrás de você.'); this.cenaB(); } });
  }
  /** tábuas ainda em chamas em volta do rombo */
  focos(on) { for (const c of this.fogos || []) { const i = this.o.chamas.indexOf(c); if (i >= 0) this.o.chamas.splice(i, 1); c.tira(); } this.fogos = null; if (!on) return; this.fogos = [[4.35, -2.35, .34, 6.5, 9], [3.15, 1.95, .24, 3.5, 7], [5.0, 2.25, .20, 2.5, 6]].map(([x, z, t, f, r]) => new Chama(this.o, x, CY + .10, ZC + z, t, 'camara', { forca: f, raio: r, brilho: .30, peso: 1.3, acesa: true })); this.o.chamas.push(...this.fogos); }
  temGente() { return ESQ.vivos.some((q) => q.posto && q.posto.lugar === this.l && !['cai', 'enterra', '', 'ator'].includes(q.est)); }
  acendeu(i) {
    const o = this.o; o.guarda[i].acende(); this.ordem.push(i); this.n = max(this.n, this.ordem.length); const k = this.ordem.length - 1; this.tq = 0;
    if (this.ordem.some((v, j) => v !== j)) { this.vento = 1; this.depois(1.0, () => { const w = [sorte(-1, 1), sorte(-1, 1)]; toca('acoes', 'sopra', { p: o.em(0, 2, -16), ref: 20, v: 1.6, t: .42 }); toca('feras', 'chiado', { p: o.em(0, 2, -22), ref: 18, v: .7, t: .55 }); for (const c of o.guarda) c.apaga(w); this.erros++; this.ordem.length = 0; aviso('Um vento gelado apagou tudo. A ordem não é essa.'); }); this.depois(3.4, () => { this.vento = 0; this.tq = 0; if (this.erros === 1 && !this.leu) aviso('Há alguma coisa escrita na pedra do fundo do salão.'); if (this.erros > 1) aviso('Olhe a sua carta: qual dessas ilhas vê o sol primeiro?'); }); return; }
    if (this.ordem.length < 4) { aviso(['A primeira chama está acesa.', 'Duas chamas. O sol continua andando…', 'Três! Falta só o poente.'][k]); return; }
    this.e.laje = true; marcaPasso(NV.CHAMAS); this.folha(); this.depois(1.0, () => { o.S.laje1 = 1; CAM.tremor = max(CAM.tremor || 0, .25); JOG.som('descobre'); aviso('A pedra do fundo está subindo!'); this.tq = 0; }); this.depois(3.6, () => { o.S.balanca1 = 1; });
  }
  // ---------------------------------------------------------------- quem ficou preso aqui dentro
  guardas() {
    const o = this.o, e = this.e, posto = (x, z, y, op) => { const p = o.em(x, 0, z); poeEsqueleto(p.x, p.z, { y: o.y + y, unico: true, ...op, pode: () => !CENA.on && !this.foge && fez(NV.CENA1) && op.pode() }); return ESQ.postos[ESQ.postos.length - 1]; };
    if (!e.laje) { posto(-2.7, -14.8, 0, { careca: true, escudo: 2, pode: () => this.n >= 1 }); posto(2.9, -18.3, 0, { escudo: 0, vida: 3, pode: () => this.n >= 2 }); posto(-2.4, -19.2, 0, { careca: true, escudo: 0, pode: () => this.erros >= 1 }); posto(2.6, -13.2, 0, { escudo: 2, pode: () => this.erros >= 2 }); }
    this.cov = posto(1.7, ZC - 3.4, CY, { vida: 7, escudo: 5, mao: 3, brasa: [.22, 1.30, 2.5], nome: 'Coveiro', chefe: true, pode: () => e.laje && !this.matou && o.daqui(JOG.p, _a).z < -37.4, fim: () => { this.matou = true; this.tq = 0; this.depois(1.4, () => aviso('O Coveiro virou cinza. A lente é sua: acenda a chama!')); } });
  }
  // ---------------------------------------------------------------- o velho Baltazar, na porta
  async gente() { const l = this.l, o = this.o; if (this.e.fim || !fez(NV.CENA1)) return; try { await carregaExtra(); } catch (e) { return; } if (l.obra === o && !this.bal && !CENA.on) this.poeBal(); }
  poeBal(x = -1.7, z = 4.3, a = .35, jeito = 'le') {
    const o = this.o; let b = this.bal; if (!b) { b = this.bal = new Gente({ quem: 'baltazar', pai: this.l.g, p: o.em(x, FY, z), dir: o.giro(a), jeito }); b.lugar = this.l; b.alcance = 9; b.acao = this.acao({ p: b.p, r: 2.2, txt: 'Falar com Baltazar', pode: () => this.bal === b && !b.caminho && !this.foge && !CENA.on, faz: () => { const e = this.e; if (e.fim) { b.diz(random() < .5 ? 'vila' : 'vila2'); return aviso('“Te espero na vila. Bons ventos, guardião da chama.”'); } b.atento = 6; this.diz(!e.porta ? 'h1' : !e.laje ? 'h2' : 'h3'); } }); }
    b.caminho = null; b.p.copy(o.em(x, FY, z)); b.dir = b.base = o.giro(a); b.vira = null; b.b.g.rotation.y = b.dir; b.b.g.visible = true; b.faz(jeito, true); b.alvo = null; return b;
  }
  diz(k, longe) { const b = this.bal; if (!b || CENA.on) return; b.alcance = longe ? 26 : 9; b.diz(k); aviso('“' + LEG[k] + '”'); }
  // ---------------------------------------------------------------- a cada quadro
  passo(dt) {
    const o = this.o, e = this.e, S = o.S, p = o.daqui(JOG.p, this.q); this.t += dt; for (const f of [...this.fila]) if ((f[0] -= dt) <= 0) { this.fila.splice(this.fila.indexOf(f), 1); f[1](); } if (CENA.on || e.fim) return; const joga = JOG.modo !== 'leme' && !JOG.aBordo;
    if (!fez(NV.CENA1)) { if (fez(NV.BOATO) && joga && JOG.modo === 'chao' && JOG.noChao && hypot(p.x, p.z - 14) < 27 && p.y < 8 && this.prontas(dt, 'cena_d')) this.cenaA(); if (!this.avC && !fez(NV.BOATO) && joga && hypot(p.x, p.z - 6) < 9 && p.y < 8) { this.avC = true; aviso('A porta de pedra não se mexe: ainda não é hora. ' + cedo()); } return; }
    if (e.cheia && !this.foge) { if (joga && JOG.modo === 'chao' && p.z > .8 && hypot(p.x, p.z - 6) < 14 && this.prontas(dt, 'cena_f')) this.cenaC(); if ((this.tq -= dt) <= 0) this.chama_('Volte à porta da cripta: Baltazar está esperando'); return; }
    if (this.foge) return this.fuga(dt, p);
    if (!this.luzJa && joga && p.z < -2.2 && p.z > -46 && p.y < 3.3) { this.luzJa = true; lampiao(true); } // escuro: o pirata pega o lampião sozinho na primeira vez
    // as bacias que balançam empurram e queimam
    this.bate -= dt; if (S.balanca > .3 && this.bate <= 0 && p.y < 2.1 && joga) for (const q of o.pend) if (abs(p.z - q.z) < .52 && abs(p.x - q.x) < .72 && abs(q.w || 0) > .10) { this.bate = 1.1; const s = q.w > 0 ? 1 : -1, d = o.em(s, 0, .45).sub(o.em(0, 0, 0)); machuca(.15, d.x, d.z, true); JOG.v.x += d.x * 4.5; JOG.v.z += d.z * 4.5; toca('acoes', 'impacto', { p: q.c.p, ref: 7, v: .9, t: 1.3 }); toca('ossos', 'ferro', { p: q.c.p, ref: 7, v: .8, t: .8 }); for (let i = 0; i < (LEVE ? 8 : 18); i++) solta(FAISCA, q.c.p.x, q.c.p.y, q.c.p.z, sorte(-1.4, 1.4) + d.x, sorte(.5, 2.5), sorte(-1.4, 1.4) + d.z, sorte(.5, 1.2), sorte(.006, .014), { grav: 4, ar: .6 }); if (!this.avisou) { this.avisou = true; aviso('Espere a bacia passar e corra!'); } }
    if (this.cov && this.cov.e && !this.falouCov) { this.falouCov = true; toca('feras', 'garganta', { p: this.cov.e.p, ref: 16, v: 1.2, t: .7 }); aviso('“Essa chama… vai ser… enterrada…”'); }
    if ((this.tq -= dt) <= 0) { this.tq = .4; this.oQueFalta(p); if (e.laje && !this.mB) { this.mB = true; preparaCena('cena_e'); } }
  }
  oQueFalta(p) {
    const o = this.o, e = this.e, E = (x, y, z) => o.em(x, y, z); let t, q, n;
    if (!e.porta) { const c = o.portaFogo.find((f) => !f.on) || o.portaFogo[0]; t = 'Acenda os dois braseiros para abrir a porta'; q = c.p; n = 'Braseiro'; } else if (!e.laje) { if (p.z > -9.4) { t = 'Desça até o salão dos guardiões'; q = E(0, 1, -11); n = 'Salão'; } else if (!this.leu) { t = 'Descubra a ordem das chamas: leia a pedra no fundo do salão'; q = E(-3.55, 1.5, -21.8); n = 'Pedra escrita'; } else { t = 'Acenda os guardiões na ordem do sol: do nascente ao poente'; q = E(0, 1, -16.2); n = 'Guardiões'; } } else if (p.z > -30.5) { t = 'Passe pelas bacias de fogo sem se queimar'; q = E(0, 1, p.z > -22 ? -23 : -31); n = 'Corredor'; } else if (this.temGente()) { t = 'Derrote o Coveiro'; q = this.cov && this.cov.e ? this.cov.e.p : E(0, CY, ZC); n = 'Coveiro'; } else { t = 'Acenda a chama embaixo da lente'; q = E(0, CY + 1.4, ZC); n = 'Lente'; }
    falta(t, { p: q, ilha: ILHA_MUTUM, nome: n });
  }
  // ---------------------------------------------------------------- a fuga: a água sobe, mas sempre sobra ar
  fuga(dt, p) {
    const o = this.o, S = o.S; this.foge += dt; const teto = p.z < -22.3 ? 1.70 : p.z < -9.9 ? 2.15 : 3.32; if (S.nivel < teto) S.nivel = min(teto, S.nivel + dt * (p.z < -22.3 ? (S.nivel < .85 ? .30 : .12) : p.z < -9.9 ? .24 : .34)); for (const c of o.chamas) if (c.on && c.sala !== '' && c.sala !== 'camara' && S.nivel > c.y - .06) { c.apaga(); toca('acoes', 'sopra', { p: c.p, ref: 7, v: .7, t: .8 }); for (let i = 0; i < 6; i++) solta(NEVOA, c.p.x, c.p.y, c.p.z, sorte(-.3, .3), sorte(.4, 1), sorte(-.3, .3), 1.2, .2, { cresce: .6, grav: -.2, ar: 1, op: .4 }); }
    if (!this.fH && this.foge > 1.6) { this.fH = true; this.diz('h4', true); } if (!this.mC) { this.mC = true; preparaCena('cena_f'); chama('bergantim').catch(() => {}); }
    falta('Saia da cripta! A água está subindo!', { p: o.em(0, FY, 2), ilha: ILHA_MUTUM, nome: 'Saída' }); if (JOG.aBordo) return this.saiu(); if (p.z > 1.0 && p.y > FY - .6 && p.y < 9) this.cenaC();
  }
  /** o pirata foi parar longe daqui (desmaiou, ou fugiu para o navio): a cripta acaba de encher sozinha */
  saiu() { if (!this.foge || CENA.on) return; this.foge = 0; this.o.S.nivel = 3.32; this.chama_('Volte à porta da cripta: Baltazar está esperando'); }
  chama_(t) { this.tq = .5; falta(t, { p: this.o.em(0, FY, 5), ilha: ILHA_MUTUM, nome: 'Baltazar' }); }
  /** as coisas das cenas já chegaram? (no máximo doze segundos de espera) */
  prontas(dt, musica) { if (this.pedida !== musica) { this.pedida = musica; this.ok = 0; this.espera = 0; Promise.all([carregaExtra().catch(() => {}), carregaEsqueleto(), preparaCena(musica), chama('bergantim').catch(() => {})]).then(() => { if (this.pedida === musica) this.ok = 1; }); } this.espera += dt; return this.ok || this.espera > 12; }
  tira() { this.fogos = null; for (const m of this.pecas) m.removeFromParent(); for (const g of [this.bal, this.cap]) if (g) g.tira(); this.bal = this.cap = null; if (this.lenteMao) this.lenteMao.removeFromParent(); if (MISSAO.ilha === ILHA_MUTUM && !fez(NV.FIM)) MISSAO.p = null; }
}
/** a lente fora do lugar, para levar nas mãos: só o vidro e o aro */
function lenteSolta() { const g = lente(); for (const m of [...g.children]) if (m.geometry.type === 'TubeGeometry' || m.geometry.type === 'SphereGeometry') g.remove(m); g.scale.setScalar(.56); g.userData.vidro.emissiveIntensity = .12; return g; }

// ---------------------------------------------------------------- as três cenas
Nove.prototype.cenaA = function () { // a chegada: o velho, a porta e quem olha de longe
  const v = this, o = v.o, l = v.l, G = (a) => o.giro(a), E = (x, y, z) => o.em(x, y, z), S = {}; let b = null; const eu = (x, y, z, a) => { const p = y === null ? v.solo(x, z) : E(x, y, z); coloca(p.x, p.z, G(a), p.y); PIR.g.visible = true; }, ate = (x, z, perto = .3) => { const p = E(x, 0, z), dx = p.x - JOG.p.x, dz = p.z - JOG.p.z; if (hypot(dx, dz) < perto) return true; CAM.yaw = atan2(dx, dz); ENT.y = 1; ENT.anda = true; return false; }, fb = (t, txt, k) => [t, 'bal', txt, 'baltazar_' + k, { ao: (d) => b && b.mexe(d) }];
  const planos = [
    { dur: 6.8, de: [-4.5, 3.0, 37, .2, 4.6, 0, 40], ate: [.6, 2.2, 24, 0, 5.0, 0, 44], curva: 'suave', mao: .3, abre: 1.4, som: [[0, 'cena_d', 'musica', { v: .85, var: 0, cena: 1 }]], entra() { eu(8.6, null, 15.0, -PI / 2); S.v = 0; if (b) { b.caminho = null; b.p.copy(v.solo(7.0, 15.5)); b.dir = G(-PI / 2); b.v = 1; b.faz('nada', true); b.vai([v.solo(5.2, 15.4), v.solo(3.6, 15.7), v.solo(1.4, 15.6), v.solo(.2, 15.1)], () => { b.vira = G(PI); }, 1.02); } }, passo() { if (S.v < 2 && ate(...[[3.6, 15.75], [1.5, 15.5]][S.v])) S.v++; } },
    { dur: 7.6, de: [2.5, 1.55, 19.3, -.2, 2.9, 12, 42], ate: [1.7, 3.5, 15.2, -.1, 4.7, 6, 42], curva: 'suave', entra() { eu(.75, null, 15.7, PI); if (b) { b.caminho = null; b.p.copy(E(-.75, .42, 14.5)); b.dir = G(PI); b.v = 1; b.faz('nada', true); b.vai([E(-.75, FY, 10.2), E(-.8, FY, 4.4)], () => { b.vira = G(PI); }, .98); } }, passo() { ate(.75, 4.6); }, fala: [fb(.5, 'Aqui está… A Cripta das Nove Chamas. Os primeiros faroleiros estão enterrados aí dentro.', 'd1')] },
    { dur: 5.2, de: [1.0, 4.9, 5.6, 0, 7.05, 0, 42], ate: [.4, 5.4, 4.3, 0, 7.25, 0, 37], curva: 'suave', entra() { PIR.g.visible = false; }, fala: [fb(.35, '“A chama não dorme.” Era o juramento da nossa ordem.', 'd2')] },
    { dur: 7.0, de: [.30, FY + 1.74, 2.55, -.66, FY + 1.34, 4.3, 40], ate: [.05, FY + 1.72, 2.90, -.68, FY + 1.40, 4.3, 34], curva: 'suave', mao: .5, entra() { eu(.70, FY, 5.0, PI + .5); if (b) { b.caminho = null; b.p.copy(E(-.70, FY, 4.3)); b.dir = G(PI - .35); b.b.g.rotation.y = b.dir; b.vira = null; b.faz({ k: 'le' }, true); } }, fala: [fb(.3, 'O livro diz: quem acender a chama no coração da cripta… verá onde fica o nono farol.', 'd3')] },
    { dur: 3.0, de: [-1.5, FY + 2.0, 7.2, .15, FY + 1.35, 0, 42], ate: [-1.2, FY + 1.9, 6.4, .10, FY + 1.35, 0, 40], entra() { eu(.70, FY, 4.6, PI); if (b) b.jeito.cabeca = 1; }, fala: [fb(.2, 'Mas essa porta só obedece ao fogo dos faróis… O fogo que você carrega.', 'd4')] },
    { dur: 3.2, de: [-.15, FY + 1.42, 1.9, .86, FY + 1.18, 4.6, 40], ate: [.10, FY + 1.42, 2.3, .86, FY + 1.24, 4.6, 37], mao: .5, entra() { eu(.70, FY, 4.6, PI); lampiao(true); } },
    { dur: 5.0, fecha: 1.0, mao: .5, de: [0, 0, 0, 0, 0, 0, 40], segue(k) { const q = ss(.12, .72, k), r = ss(.45, 1, k); return [E(mi(.95, .25, q), FY + mi(.55, .62, q), mi(8.0, 5.9, q)), E(mi(-.15, -2.30, q), mi(5.6, 9.55, q), mi(0, -.55, q)), mi(mi(50, 34, q), 24, r)]; }, entra() { eu(.70, FY, 3.7, PI); if (b) { b.p.copy(E(-.75, FY, 3.4)); b.dir = G(PI); b.b.g.rotation.y = b.dir; b.faz('nada', true); } const p = E(-2.45, 8.42, -.55); try { S.cap = v.cap = new Gente({ quem: 'capitao', pai: l.g, p, dir: G(.35), jeito: { k: 'capitao' } }); S.cap.lugar = l; S.cap.alvo = E(-.2, FY + 1.2, 4.0); } catch (e) { S.cap = null; } toca('feras', 'tambor', { v: .5, t: .6 }); } },
  ];
  cena(planos, { em: E, musica: 'cena_d', titulo: ['Cripta das Nove Chamas', 'Serra do Mutum'], comeca() { guardaTudo(); recolhe(false, (s) => s.lugar === l); if (OPC.ciclo && HORA.v > .95) { defineHora(.9, true); HORA.alvo = 1; } try { b = v.poeBal(-.75, 6, PI, 'nada'); } catch (e) { b = null; } }, cada(dt) { if (S.cap) mechas(S.cap, dt); },
    fim() { if (v.cap) { v.cap.tira(); v.cap = null; } marcaPasso(NV.BOATO); marcaPasso(NV.CENA1); if (b || v.bal) v.poeBal(); eu(.70, FY, 5.6, PI); lampiao(true); v.tq = 0; salvaPerfil(); v.depois(1.8, () => v.diz('h1')); } });
};
Nove.prototype.cenaB = function () { // a lente, o mapa no teto e o Capitão lá em cima
  const v = this, o = v.o, l = v.l, X = o.S, G = (a) => o.giro(a), E = (x, y, z) => o.em(x, y, z), S = { bum: 0 }; let b = null; const eu = (x, y, z, a) => { const p = E(x, y, z); coloca(p.x, p.z, G(a), p.y); PIR.g.visible = true; }, fb = (t, txt, k) => [t, 'bal', txt, 'baltazar_' + k, { ao: (d) => b && b.mexe(d) }];
  const barril = (x, y, z, rx, ry) => { if (!S.bar) return; S.bar.matrix.multiplyMatrices(o.M, matriz(x, y, z, ry, .92, rx, 0)); S.bar.updateMatrixWorld(true); }, estoura = () => { if (S.foi) return; S.foi = true; o.desliga('tampao'); o.liga('rombo'); v.e.rombo = true; X.nada = .02; X.corre = 1; if (S.bar) S.bar.visible = false; v.focos(true); };
  const planos = [
    { dur: 3.6, de: [1.75, CY + 1.95, ZC + 2.0, 0, CY + 1.55, ZC, 40], ate: [1.35, CY + 1.85, ZC + 1.55, 0, CY + 1.70, ZC, 34], abre: .7, curva: 'suave', som: [[0, 'cena_e', 'musica', { v: .85, var: 0, cena: 1 }]], entra() { eu(-.75, CY + .36, ZC + .95, 2.45); age('interage', { trava: true, de: .2, ate: 1.9, ritmo: .85 }); }, vai: [[1.1, () => o.centro_.acende()]] },
    { dur: 7.4, de: [.55, CY + .95, ZC + 4.9, 0, CY + 3.6, ZC - 1.2, 60], ate: [.15, CY + .75, ZC + 3.7, 0, CY + 5.6, ZC - 3.6, 66], curva: 'suave', mao: .3, entra() { eu(-.95, CY, ZC + 2.55, 2.9); S.sobe = 1; }, passo(t) { X.mapa = ss(.3, 4.4, t); X.nona = ss(4.6, 6.4, t); }, som: [[.3, 'feras', 'tambor', { v: .35, t: .8 }]] },
    { dur: 3.1, de: [-.85, CY + 1.62, ZC + 3.5, .12, CY + 1.52, ZC + 6.0, 38], ate: [-.70, CY + 1.60, ZC + 3.8, .12, CY + 1.55, ZC + 6.0, 33], mao: .5, entra() { X.mapa = X.nona = 1; PIR.g.visible = false; if (b) { b.b.g.visible = true; b.p.copy(E(.12, CY, ZC + 6.05)); b.dir = G(PI); b.b.g.rotation.y = b.dir; b.faz('nada', true); b.alvo = E(0, 9.2, ZC - 4); } }, fala: [fb(.2, 'Está dentro da Boca da Brasa! O nono farol fica no coração do vulcão!', 'e1')] },
    { dur: 3.0, de: [.35, CY + 2.6, ZC + .8, 0, 9.4, ZC - 4.35, 40], ate: [.15, CY + 3.1, ZC - .1, 0, 9.3, ZC - 4.5, 34], mao: .3 },
    { dur: 5.9, de: [1.35, TOPO + 1.15, ZC + 2.55, -.10, TOPO + 1.12, ZC - 1.8, 42], ate: [.75, TOPO + 1.38, ZC + 1.60, .12, TOPO + 1.22, ZC - 1.8, 30], curva: 'suave', mao: .4, entra() { S.luz = luz({ p: E(0, TOPO - .15, ZC - .35), cor: [1, .60, .24], raio: 8, forca: 11, brilho: 0, trem: .22, peso: 5 }); S.luz.lugar = null; S.bar = v.peca('barrilb', 0, 0, 0); barril(.93, TOPO + .24, ZC - 1.60, 0, -.5); try { S.cap = v.cap = new Gente({ quem: 'capitao', pai: l.g, p: E(-.12, TOPO + .02, ZC - 1.86), dir: G(.06), jeito: { k: 'capitao' } }); S.cap.lugar = l; S.cap.alvo = E(.05, TOPO - 1.2, ZC + .4); } catch (e) { S.cap = null; } },
      passo(t, k, dt) { const q = max(0, t - 4.95), a = ss(0, .50, q), g = min(1.9, q * 3.6), x = .93 - .70 * a, z = ZC - 1.60 + 1.35 * a, y = TOPO + .24 + .20 * sin(a * PI) - 4.9 * max(0, q - .40) ** 2; barril(x, y, z, g, -.5); const p = E(x - .42 * sin(g), y + .84 * cos(g), z + .74 * sin(g)); if (random() < dt * 40) solta(FAISCA, p.x, p.y, p.z, sorte(-.5, .5), sorte(.3, 1.5), sorte(-.5, .5), sorte(.25, .6), sorte(.004, .010), { grav: 4 }); if (random() < dt * 14) solta(FUMACA, p.x, p.y, p.z, 0, .5, 0, 1.2, .04, { cresce: .2, grav: -.1, ar: .6, op: .35 }); if (q > .05 && !S.chuta) { S.chuta = 1; toca('ossos', 'tabua', { p, ref: 10, v: .8, t: .8 }); } }, sai() { if (S.luz) { tiraLuz(S.luz); S.luz = null; } }, som: [[.1, 'cenas', 'pavio', { v: .35, cena: 1 }]], fala: [[.35, 'cap', 'Obrigado, menino… Era só isso que eu queria.', 'capitao_d1', { ao: (d) => S.cap && S.cap.mexe(d) }]] },
    { dur: 3.4, de: [-3.5, CY + 1.1, ZC + 2.6, .9, CY + 2.9, ZC - .2, 58], ate: [-3.3, CY + 1.0, ZC + 2.4, 3.6, CY + .7, ZC, 50], curva: 'freia', mao: .5, entra() { eu(-1.3, CY, ZC + 2.9, 1.2); S.t = 0; }, passo(t, k, dt) { const q = max(0, t - .35), y0 = 13, y = max(CY + .38, y0 - 4.9 * q * q), cai = Math.sqrt((y0 - CY - .38) / 4.9), r = max(0, q - cai), x = min(4.3, .95 + r * 2.9 - (r > .9 ? (r - .9) ** 2 * .8 : 0)); barril(x, y - (y > CY + .5 ? 0 : .02), ZC - .25, PI / 2, r ? PI / 2 : q * 2.2); if (r && !S.pum) { S.pum = 1; CAM.tremor = .35; toca('acoes', 'impacto', { p: E(1, CY, ZC), ref: 14, v: 1.1, t: .7 }); toca('ossos', 'tabua', { p: E(1, CY, ZC), ref: 12, v: 1 }); } if (!S.pav) { S.pav = 1; toca('cenas', 'pavio', { p: E(1, CY + 2, ZC), ref: 12, v: .9, cena: 1 }); } const p = E(x + .1, y + .42, ZC - .25); for (let i = 0; i < 2; i++) solta(FAISCA, p.x, p.y, p.z, sorte(-.6, .6), sorte(.3, 1.6), sorte(-.6, .6), sorte(.25, .7), sorte(.005, .012), { grav: 4 }); if (random() < dt * 24) solta(FUMACA, p.x, p.y, p.z, 0, .4, 0, 1.1, .05, { cresce: .2, grav: -.1, ar: .6, op: .4 }); void dt; } },
    { dur: 2.0, de: [-3.9, CY + 1.35, ZC + 2.9, 4.6, CY + 1.5, ZC, 52], ate: [-3.5, CY + 1.25, ZC + 2.75, 5.0, CY + 1.2, ZC, 47], curva: 'freia', mao: .7, ritmo: (t) => (t < 1.6 ? .42 : 1), entra() { eu(-2.6, CY, ZC + 4.2, 1.3); const p = E(4.5, CY + .7, ZC); explode(p, 1.9, { dano: false, pedra: 1.5, tabua: .3, coluna: .12 }); const w = E(-1, 0, .1).sub(E(0, 0, 0)); arremessa(E(5.7, CY + 1.2, ZC), LEVE ? 9 : 18, .8, 6, { rumo: [w.x, w.z], tam: .32 }); estoura(); CAM.tremor = 1; o.centro_.apaga([-1, .3]); S.t = 0; }, passo(t, k, dt) { X.nada = min(1, X.nada + dt * .75); X.mapa = max(0, X.mapa - dt * 1.6); X.nona = X.mapa; }, som: [[1.5, 'ossos', 'desaba', { v: 1, t: .7 }]] },
    { dur: 2.3, de: [2.3, CY + .55, ZC + 2.3, 5.8, CY + 1.35, ZC - .1, 50], ate: [2.0, CY + .70, ZC + 2.5, 5.7, CY + 1.05, ZC, 46], curva: 'freia', mao: .9, entra() { estoura(); X.mapa = X.nona = 0; X.nada = max(X.nada, .45); eu(-2.2, CY, ZC + 3.4, 1.6); PIR.g.visible = false; CAM.tremor = .45; varreEntulho(); }, passo(t, k, dt) { X.nada = min(1, X.nada + dt * .9); } },
    { dur: 4.7, de: [-1.75, CY + 1.52, ZC + 5.15, 1.5, CY + 1.22, ZC + 3.0, 50], ate: [-1.35, CY + 1.52, ZC + 4.90, 1.5, CY + 1.27, ZC + 3.0, 44], mao: .8, entra() { estoura(); X.mapa = X.nona = 0; X.nada = max(X.nada, .8); eu(-1.05, CY, ZC + 3.55, 1.55); lampiao(true); S.luz = luz({ p: E(-.75, CY + 1.75, ZC + 4.6), cor: [1, .66, .34], raio: 7, forca: 4.2, brilho: 0, trem: .2, peso: 6 }); S.luz.lugar = null; if (b) { b.caminho = null; b.p.copy(E(.75, CY, ZC + 3.45)); b.dir = G(-1.0); b.b.g.rotation.y = b.dir; b.alvo = V3(JOG.p.x, JOG.p.y + 1.5, JOG.p.z); } }, passo(t, k, dt) { X.nada = min(1, X.nada + dt * .6); }, sai() { if (S.luz) { tiraLuz(S.luz); S.luz = null; } }, fala: [fb(.15, 'É o rio! A cripta vai encher! Pega a lente e corre!', 'e2')] },
    { dur: 3.2, fecha: .5, de: [-2.6, CY + 1.50, ZC + 1.75, .35, CY + 1.55, ZC + .1, 46], ate: [-2.3, CY + 1.45, ZC + 1.80, .35, CY + 1.50, ZC + .45, 43], mao: .8, entra() { X.nada = 1; eu(-.10, CY + .36, ZC + 1.02, PI); age('interage', { trava: true, de: .2, ate: 1.9, ritmo: 1.15 }); if (b) { b.alvo = null; b.vai(v.caminhoFora(), () => v.chegouFora(), 3.7); } }, vai: [[.95, () => { if (o.lente) o.lente.visible = false; toca('acoes', 'toque', { p: E(0, CY + 1.6, ZC), ref: 6, v: 1 }); }]], passo(t) { if (t > 1.7) { CAM.yaw = G(0); ENT.y = 1; ENT.corre = true; } } },
  ];
  cena(planos, { em: E, musica: 'cena_e', comeca() { v.folha(); guardaTudo(); recolhe(true, (s) => s.lugar === l); try { b = v.poeBal(0, 4, PI, 'nada'); b.p.copy(E(.12, CY, -36.2)); b.b.g.visible = false; } catch (e) { b = null; } X.balanca1 = 0; }, cada(dt) { if (S.cap) mechas(S.cap, dt); },
    fim(pulou) {
      if (S.luz) { tiraLuz(S.luz); S.luz = null; } estoura(); varreEntulho(); if (v.cap) { v.cap.tira(); v.cap = null; } X.mapa = X.nona = 0; X.nada = 1; X.corre = 1; X.balanca1 = 0; X.nivel = .02; o.centro_.on = false; for (const q of o.nicho) q.on = false; if (o.lente) o.lente.visible = false; v.e.lente = false; v.e.cheia = true; marcaPasso(NV.LENTE); eu(0, CY, ZC + 3.6, 0); lampiao(true); v.foge = .01; v.tq = 0; if (b && (pulou || !b.caminho)) { b.b.g.visible = true; b.alvo = null; b.p.copy(E(0, CY, -36.4)); b.vai(v.caminhoFora(), () => v.chegouFora(), 3.7); } salvaPerfil();
    } });
};
Nove.prototype.caminhoFora = function () { const E = (x, y, z) => this.o.em(x, y, z); return [[0, CY, -35.3], [0, 0, -30.3], [0, 0, -23], [0, 0, -16], [0, 0, -9.9], [0, FY, -2.2], [0, FY, 1.6], [-.9, FY, 5.6], [-.8, FY, 8.4]].map((p) => E(...p)); };
Nove.prototype.chegouFora = function () { const b = this.bal; if (b) { b.base = b.vira = this.o.giro(PI); b.faz('nada'); } };
Nove.prototype.cenaC = function () { // do lado de fora: quem sabe agora é o Capitão
  const v = this, o = v.o, l = v.l, X = o.S, G = (a) => o.giro(a), E = (x, y, z) => o.em(x, y, z), S = {}; let b = null; const eu = (x, y, z, a) => { const p = y === null ? v.solo(x, z) : E(x, y, z); coloca(p.x, p.z, G(a), p.y); PIR.g.visible = true; }, fb = (t, txt, k) => [t, 'bal', txt, 'baltazar_' + k, { ao: (d) => b && b.mexe(d) }], fc = (t, txt, k) => [t, 'cap', txt, 'capitao_' + k, { ao: (d) => S.cap && S.cap.mexe(d) }];
  const vul = ILHAS[1], mut = ILHAS[ILHA_MUTUM], rumo = atan2(vul.x - mut.x, vul.z - mut.z), noMar = (w) => V3(w[0] - U.uOrig.value.x, w[1], w[2] - U.uOrig.value.y);
  const planos = [
    { dur: 4.2, de: [2.9, 2.3, 18.4, 0, 3.7, 6, 46], ate: [2.2, 2.9, 16.6, 0, 4.1, 5, 44], abre: .35, mao: .7, som: [[0, 'cena_f', 'musica', { v: .85, var: 0, cena: 1 }], [.1, 'navio', 'vela', { v: .4, t: .6 }]], entra() { eu(.1, FY, .8, 0); }, passo(t) { if (t < 2.0) { CAM.yaw = G(.06); ENT.y = 1; ENT.corre = true; } } },
    { dur: 7.4, de: [.95, FY + 1.36, 4.7, -.45, FY + 1.42, 8.2, 38], ate: [.70, FY + 1.42, 5.2, -.45, FY + 1.46, 8.2, 33], mao: .5, curva: 'suave', entra() { eu(.55, FY, 6.9, -.6); if (b) { b.caminho = null; b.p.copy(E(-.55, FY, 8.2)); b.dir = G(PI - .55); b.b.g.rotation.y = b.dir; b.faz('nada', true); b.alvo = V3(JOG.p.x, JOG.p.y + 1.5, JOG.p.z); } }, fala: [fb(.4, 'Você está inteiro?… Ele sabe. Sete-Cinzas sabe onde fica o nono farol.', 'f1')] },
    { dur: 5.0, mao: .3, de: [0, 0, 0, 0, 0, 0, 30], segue(k) { const f = [sin(rumo), cos(rumo)], n = S.nau, w = n ? [n.x, n.z] : S.w; return [noMar([w[0] - f[0] * mi(62, 54, k) - f[1] * 17, mi(3.2, 4.4, k), w[1] - f[1] * mi(62, 54, k) + f[0] * 17]), noMar([w[0] + f[0] * 90, 15, w[1] + f[1] * 90]), mi(33, 30, k)]; }, entra() { PIR.g.visible = false; S.navio(); S.fumo = 1; }, som: [[.2, 'navio', 'vela', { v: .5 }]] },
    { dur: 5.4, mao: .5, de: [0, 0, 0, 0, 0, 0, 34], segue(k) { const n = S.nau, M = n ? n.g.matrixWorld : null; if (!M || !S.pos) return [E(10, 3, 60), E(0, 4, 0), 34]; const q = S.pos; return [_a.set(q[0] - mi(1.15, .80, k), q[1] + mi(1.50, 1.62, k), q[2] + mi(1.95, 1.50, k)).applyMatrix4(M), _b.set(q[0] - mi(.12, .02, k), q[1] + mi(1.62, 1.68, k), q[2]).applyMatrix4(M), mi(41, 33, k)]; }, fala: [fc(.5, 'Para a Boca da Brasa! E que o fogo coma o resto.', 'f1')] },
    { dur: 7.6, de: [.75, FY + 1.42, 5.5, -.35, FY + 1.20, 7.9, 40], ate: [.55, FY + 1.40, 6.0, -.38, FY + 1.22, 7.9, 32], curva: 'suave', mao: .5, entra() { S.larga(); eu(.72, FY, 7.1, -.75); PIR.g.visible = true; if (b) { b.p.copy(E(-.50, FY, 7.9)); b.dir = G(PI - .75); b.b.g.rotation.y = b.dir; b.faz({ k: 'le', vazio: 1, cabeca: 1 }, true); S.poeLente(); } }, fala: [fb(.3, 'Leve a lente. Só ela acende o nono farol… e só você pode chegar antes dele.', 'f2')] },
    { dur: 5.4, fecha: 1.4, mao: .25, de: [0, 0, 0, 0, 0, 0, 26], segue(k) { const f = [sin(rumo), cos(rumo)], w = S.wf; return [noMar([w[0] - f[1] * mi(0, 9, k), mi(6, 8.5, k), w[1] + f[0] * mi(0, 9, k)]), noMar([vul.x, 34, vul.z]), mi(27, 23, k)]; }, entra() { PIR.g.visible = false; if (v.lenteMao) v.lenteMao.visible = false; const d = 900; S.wf = [vul.x - sin(rumo) * d, vul.z - cos(rumo) * d]; } },
  ];
  S.w = [mi(mut.x, vul.x, .42), mi(mut.z, vul.z, .42)];
  S.poeLente = () => { if (!v.lenteMao) { v.lenteMao = lenteSolta(); l.g.add(v.lenteMao); } const g = v.lenteMao, p = b.p, d = b.dir; g.visible = true; g.position.set(p.x + sin(d) * .37, p.y + 1.13, p.z + cos(d) * .37); g.rotation.set(.35, d, 0, 'YXZ'); };
  S.navio = () => { try { const n = S.nau = new Nau('cinzas', 'bergantim', S.w[0], S.w[1], rumo); n.est = 'parte'; n.rumo = rumo; n.vel = n.cruz = 6; n.poe(0, true); S.pos = lugarNoNavio(n) || [0, n.F.ao ?? 3, -6]; if (n.mg) { n.g.remove(n.mg); n.mg = null; } S.cap = v.cap = new Gente({ quem: 'capitao', pai: n.g, p: V3(...S.pos), dir: 0, jeito: { k: 'capitao' }, onde: 'navio' }); S.cap.alvo = null; S.cap.base = 0; S.esq = [[1.5, 2.6, .3, 0], [-1.9, 3.6, -.2, 2]].map(([x, z, a, esc]) => { const q = ator({ x: n.g.position.x, y: n.g.position.y + S.pos[1], z: n.g.position.z, dir: a, escudo: esc }); if (q) q.bordo = [S.pos[0] + x, S.pos[1], S.pos[2] + z, a]; return q; }); } catch (e) { console.warn('navio da cena', e); S.nau = null; } };
  S.larga = () => { if (v.cap) { v.cap.tira(); v.cap = S.cap = null; } some(S.esq || []); S.esq = null; };
  cena(planos, { em: E, musica: 'cena_f', comeca() { guardaTudo(); recolhe(true, (s) => s.lugar === l); v.foge = 0; v.focos(false); X.nivel = 3.32; X.corre = 1; o.larga && o.larga(); if (OPC.ciclo) { S.hora = HORA.v; defineHora(.94, true); HORA.alvo = 1; } try { b = v.poeBal(-.55, 8.2, PI, 'nada'); } catch (e) { b = null; } },
    cada(dt) { if (S.cap) mechas(S.cap, dt); if (S.nau && S.nau.fora) S.nau = null; if (S.esq && S.nau) for (const q of S.esq) if (q) { const [x, y, z, a] = q.bordo; q.p.set(x, y, z).applyMatrix4(S.nau.g.matrixWorld); q.v.set(0, 0, 0); q.dir = S.nau.dir + a; passoAtor(q, dt, { boca: .05 }); } if (S.fumo && (S.tf = (S.tf || 0) - dt) <= 0) { S.tf = LEVE ? .20 : .10; const p = noMar([vul.x + sorte(-12, 12), max(40, vul.topo || 60) - 6, vul.z + sorte(-12, 12)]), w = U.uVento.value; solta(random() < .6 ? FULIGEM : FUMACA, p.x, p.y, p.z, w.x * 6 + sorte(-1, 1), sorte(9, 15), w.y * 6 + sorte(-1, 1), sorte(7, 10), sorte(7, 12), { cresce: sorte(3.5, 7), grav: -.4, ar: .10, op: .75 }); } },
    fim() {
      S.larga(); if (S.nau) S.nau.tira(); if (v.lenteMao) { v.lenteMao.removeFromParent(); v.lenteMao = null; } X.nivel = 3.32; X.corre = 1; X.nada = 1; v.e.cheia = true; marcaPasso(NV.LENTE); marcaPasso(NV.FIM); v.e.fim = true; acabou(); eu(.72, FY, 7.1, -.9); if (v.bal) { v.poeBal(-.55, 8.0, PI - .7, 'nada'); v.bal.atento = 5; } ganha(pirata(), 600); feitoLista('missoes', 2); salvaPerfil(); JOG.som('moedas', JOG.p); aviso('Missão cumprida: A Cripta das Nove Chamas! +600 moedas de ouro'); aviso('Você guardou a lente do nono farol.'); aviso('Baltazar vai esperar por você na vila da Ilha da Brasa.');
    } });
};

MONTA.cripta = (o) => {
  const cheia = fez(NV.LENTE), e = o.estado = { porta: fez(NV.PORTA) || cheia, laje: fez(NV.CHAMAS) || cheia, lente: !cheia, rombo: cheia, cheia, fim: fez(NV.FIM) };
  montaCripta(o, e); if (e.laje && !cheia) o.S.balanca = o.S.balanca1 = 1; if (cheia) o.S.nada = 1; const v = o.v = new Nove(o); o.fim = () => v.tira(); o.saiu = () => v.saiu(); o.passo = (dt) => { v.passo(dt); if (o.S) atualizaCripta(o, dt); };
};
