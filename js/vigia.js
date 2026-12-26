// Missão 1, "O Forte do Vigia": entrar pela brecha, achar o velho faroleiro, tirar a chave do carcereiro, pegar o Livro dos Faróis e mandar a torre pelos ares.
import { THREE, U, V3, Q, camera, sombreia, textura } from './nucleo.js';
import { OBJ, matriz } from './objetos.js';
import { LUGAR, chao, leitor } from './mundo.js';
import { JOG, CAM, ENT, age, coloca } from './jogador.js';
import { PIR } from './pirata.js';
import { MONTA, OBRA } from './obras.js';
import { montaForte, atualizaForte, derrubaTorre, solido, TOCHAS } from './forte.js';
import { CENA, cena, preparaCena } from './cena.js';
import { fez, marcaPasso, falta, acabou, MISSAO } from './missao.js';
import { explode, arremessa, Pavio } from './explode.js';
import { Gente, carregaExtra } from './povo.js';
import { poeEsqueleto, ator, passoAtor, tiraAtor, carregaEsqueleto, recolhe, alarma } from './esqueleto.js';
import { poeAcao, tiraAcao, aviso, TIROS, ALVOS, naBola, guardaTudo, lampiao, LUZ } from './acoes.js';
import { toca, SOM } from './som.js';
import { luz, tiraLuz } from './luzes.js';
import { HORA, defineHora } from './ceu.js';
import { OPC } from './opcoes.js';
import { solta, FAISCA, FUMACA, AREIA } from './particulas.js';
import { pirata, ganha, feitoLista, salvaPerfil } from './perfil.js';
import { chama, Nau, TRAFEGO } from './frota.js';
import { COISA_LIVRO, livroAberto } from './livro.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random, floor } = Math, ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mi = (a, b, k) => a + (b - a) * k, LEVE = Q.nome === 'leve', sorte = (a, b) => a + random() * (b - a);
/** passos guardados no mundo */
export const VG = { BOATO: 101, CENA1: 102, BRECHA: 103, CHAVE: 104, SOLTO: 105, LIVRO: 106, FIM: 107 }, ILHA_VIGIA = 5;
const PARADA = [0, 24], CELA = [14.5, 2.4], TORRE = V3(-13.6, 0, -11.6), PORTA = [-10.6, -9.1], TEMPO = 42;
const _a = V3(), _b = V3(), _q = V3();
/** fala curta fora das cenas: voz e legenda */
const LEG = { ola: 'Ei! Aqui! Você não é um deles!', chave: 'O carcereiro tem a chave. Ele fica na sala da guarda, do outro lado do pátio.', abre: 'Você conseguiu a chave! Abre, abre logo!', torre: 'A escada da torre é por fora. Suba pelo muro!', livro: 'Esse é o livro! Agora, a pólvora!', corra: 'O pavio está aceso! Corra!' };
export class Vigia {
  constructor(o) {
    if (!o.estado.caiu) { preparaCena(); }
    const e = this.e = o.estado, l = this.l = o.l, ch = leitor(l.mapa).chao; this.o = o; this.q = V3(); this.t = 0; this.tq = 0; this.espera = 0; this.conta = 0; this.falou = fez(VG.CHAVE); this.chave = fez(VG.CHAVE); this.pecas = []; this.acoes = []; this.sol = []; this.bal = null; this.porta = e.livro || e.caiu ? 1 : 0; this.abre = {};
    const E = (x, y, z) => o.em(x, y, z), solo = (x, z) => { const p = o.em(x, 0, z); p.y = ch(p.x, p.z); return p; }; this.solo = solo;
    // pedra onde a gente se esconde, perto da rampa
    if (OBJ.rocha_2) { const p = solo(20.3, 18.3); this.peca('rocha_2', p.x, p.y - .3, p.z, 1.1, 1.25); }
    if (!e.brecha) this.poeBrecha(solo);
    if (!e.caiu) this.poeTorre(E);
    this.guardas(); this.gente();
  }
  peca(n, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) { const m = new THREE.Mesh(OBJ[n].geo[0], OBJ[n].mat); OBJ[n].geo[0].userData.molde = true; m.matrixAutoUpdate = false; m.matrix.copy(matriz(x, y, z, ry, s, rx, rz)); sombreia(m, true, true, false); this.l.g.add(m); m.updateMatrixWorld(true); this.pecas.push(m); return m; }
  acao(q) { poeAcao(q); q.lugar = this.l; this.acoes.push(q); return q; }
  // ---------------------------------------------------------------- a brecha
  poeBrecha(solo) {
    const o = this.o, L = [[18.55, -5.55], [18.45, -6.45], [19.2, -6.05]], g = this.barris = L.map(([x, z], i) => { const p = solo(x, z); return { p, m: this.peca('barrilb', p.x, p.y - .04, p.z, i * 2.1, 1.08) }; }); { const p = solo(18.6, -6.0); this.barris.push({ p: p.setY(p.y + .86), m: this.peca('barrilb', p.x, p.y, p.z, 1, 1.0) }); }
    this.sBarris = L.map(([x, z]) => { const p = solo(x, z), q = o.daqui(p, V3()); return solido(o, .72, 1.0, .72, x, q.y + .5, z); }); void g;
    const pts = [[22.6, -3.0], [21.6, -3.9], [21.3, -5.0], [20.3, -5.2], [19.75, -5.75]].map(([x, z]) => { const p = solo(x, z); p.y += .035; return p; }); this.pavio1 = new Pavio(pts, 5.5, this.l.g);
    this.acao({ p: pts[0].clone(), r: 1.9, txt: 'Acender o pavio', pode: () => !this.e.brecha && !this.pavio1.aceso && fez(VG.CENA1), faz: () => this.riscar(pts[0], () => { this.pavio1.acende(); aviso('Afaste-se dos barris!'); }) });
  }
  riscar(p, f) { JOG.yaw = atan2(p.x - JOG.p.x, p.z - JOG.p.z); let q = 0; age('pega', { trava: true, de: .1, ate: 1.5, ritmo: 1, quadro: (t) => { if (!q && t > .75) { q = 1; f(); } }, fim: () => { if (!q) { q = 1; f(); } } }); }
  estoura() { // os barris da brecha vão pelos ares
    const e = this.e, o = this.o; if (e.brecha) return; e.brecha = true; const c = this.barris[0].p.clone(); c.y += .7; for (const b of this.barris) { b.m.removeFromParent(); } this.barris = null; for (const s of this.sBarris) { const i = this.l.solidos.indexOf(s); if (i >= 0) this.l.solidos.splice(i, 1); } this.pavio1.tira(); const n = o.em(1, 0, 0).sub(o.em(0, 0, 0)); explode(c, 1.7, { pedra: 1.4, tabua: .45 }); arremessa(o.em(16.4, 1.1, -6.2), LEVE ? 8 : 16, .8, 5.5, { rumo: [-n.x, -n.z], tam: .30, tabua: .2 }); o.desliga('entulho'); o.liga('entulho_q'); marcaPasso(VG.BRECHA); alarma(JOG.p, 45); this.tq = 0;
  }
  // ---------------------------------------------------------------- a torre: o livro em cima, a pólvora embaixo
  poeTorre(E) {
    const o = this.o; if (!this.e.livro) { const p = E(-14.42, 5.93, -11.72), m = this.livro = COISA_LIVRO(); m.position.copy(p); m.rotation.y = o.giro(1.05); m.scale.setScalar(1.12); this.l.g.add(m); this.brilho = luz({ p: V3(p.x, p.y + .35, p.z), cor: [1, .74, .36], raio: 2.6, forca: () => (this.livro && this.livro.visible ? 1.5 + .5 * sin(U.uT.value * 2.2) : 0), brilho: .10, trem: 0 }); this.brilho.lugar = this.l; this.acao({ p: E(-14.3, 4.96, -11.8), r: 1.9, txt: 'Pegar o Livro dos Faróis', pode: () => !this.e.livro && fez(VG.CENA1), faz: () => this.pegaLivro() }); }
    this.acao({ p: E(-10.7, 0, -9.2), r: 1.9, txt: 'Abrir a porta', pode: () => !this.porta && !this.e.caiu, faz: () => { this.porta = .001; toca('ossos', 'ferro', { p: E(-10.6, 1, -9.6), ref: 7, v: 1, t: .62 }); toca('navio', 'range', { p: E(-10.6, 1, -9.6), ref: 7, v: .9, t: .9 }); JOG.som('toca'); } });
    this.novoPavio(E); { const f = luz({ p: E(-13.6, 2.5, -11.6), cor: [1, .56, .24], raio: 5.2, forca: () => (this.porta || 0) * 3.4, brilho: 0, trem: .25, peso: 1.6 }); f.lugar = this.l; this.luzP = f; } this.acao({ p: E(-12.35, 0, -10.35), r: 1.7, txt: 'Acender o pavio', pode: () => this.porta >= 1 && !this.conta && !this.e.caiu, faz: () => { if (!this.e.livro) return aviso('Antes, o livro! Ele está lá em cima, na sala do comandante.'); if (!this.e.solto) return aviso('Ainda tem gente presa aqui dentro.'); this.riscar(E(-12.6, 0, -10.6), () => this.acendeTorre()); } });
  }
  novoPavio(E) { if (this.pavio2) this.pavio2.tira(); this.pavio2 = new Pavio([[-12.45, -10.45], [-12.9, -10.9], [-13.0, -11.6], [-13.7, -11.9], [-14.0, -12.6], [-14.75, -12.75], [-15.05, -12.2]].map(([x, z]) => E(x, .035, z)), TEMPO, this.l.g); }
  pegaLivro() { const p = this.livro.position; JOG.yaw = atan2(p.x - JOG.p.x, p.z - JOG.p.z); let q = 0; const f = () => { q = 1; this.e.livro = true; marcaPasso(VG.LIVRO); this.livro.visible = false; if (this.brilho) tiraLuz(this.brilho); JOG.som('bau', p); aviso('Você pegou o Livro dos Faróis.'); setTimeout(() => this.diz('livro', 1), 1500); this.tq = 0; }; age('pega', { trava: true, de: .1, ate: 1.6, quadro: (t) => { if (!q && t > .8) f(); }, fim: () => { if (!q) f(); } }); }
  acendeTorre() { if (this.conta) return; this.pavio2.acende(); this.conta = TEMPO; this.tq = 0; this.noSarilho(true); aviso(LEG.corra); setTimeout(() => this.diz('corra', 1), 700); alarma(this.o.em(-10, 0, -8), 60); }
  // ---------------------------------------------------------------- guardas
  guardas() {
    const o = this.o, e = this.e, P = ([x, z, t, a]) => { const p = o.em(x, 0, z); return [p.x, p.z, t, a === undefined ? undefined : o.giro(a)]; }, posto = (R, y = 0, op = {}) => { const q = R.map(P); poeEsqueleto(q[0][0], q[0][1], { y: o.y + y, ronda: q, dir: q.length > 1 ? atan2(q[1][0] - q[0][0], q[1][1] - q[0][1]) : q[0][3], pode: () => fez(VG.CENA1) && !CENA.on, ...op }); };
    posto([[-6.5, -4.6, 2], [6.5, -3.6, 2], [5.4, 5.6, 2], [-7.2, 5.0, 3]]); posto([[12.7, -9.6, 3], [12.7, 9.8, 3]], 4.9); posto([[-12.4, -4.8, 3], [-12.4, 6.6, 3]], 0, { escudo: 0, careca: true }); if (e.caiu) return;
    posto([[12.0, -6.4, 2], [12.0, 5.4, 2]], 0, { escudo: 0, vida: 3, careca: true }); posto([[1.0, 4.2, 9, PI * .85], [4.9, 3.0, 7, -2.2]]); posto([[-2.4, -12.6, 2], [-9.0, -12.9, 3]], 4.9);
    if (!this.chave) posto([[6.4, 10.2, 4, PI], [8.3, 11.4, 6, PI / 2], [4.6, 10.3, 4, PI]], 0, { vida: 7, escudo: 5, mao: 3, brasa: [.55, 1.75, 4.2], nome: 'Carcereiro', chefe: true, ve: (q) => { toca('cenas', 'carcereiro_grita', { p: q.p, ref: 12, v: 1.2 }); aviso('“Ninguém… sai… daqui!”'); }, fim: (q) => this.caiChave(q.p) });
  }
  caiChave(p) { if (this.chave || this.mChave) return; const g = this.mChave = chaveFerro(); g.position.set(p.x, p.y + .10, p.z); this.l.g.add(g); this.lChave = luz({ p: V3(p.x, p.y + .4, p.z), cor: [1, .78, .36], raio: 3.4, forca: () => 2.4 + sin(U.uT.value * 4) * .8, brilho: .22, trem: 0 }); this.lChave.lugar = this.l; toca('ossos', 'ferro', { p, ref: 8, v: .8, t: 1.6 }); aviso('O carcereiro deixou cair a chave das celas!'); this.tq = 0; this.aChave = this.acao({ p: g.position.clone().setY(p.y), r: 1.9, txt: 'Pegar a chave', pode: () => !this.chave, faz: () => { let q = 0; const f = () => { q = 1; this.chave = true; marcaPasso(VG.CHAVE); g.removeFromParent(); this.mChave = null; tiraLuz(this.lChave); JOG.som('moedas', p); aviso('Você pegou a chave das celas.'); this.tq = 0; }; age('pega', { trava: true, de: .1, ate: 1.4, quadro: (t) => { if (!q && t > .7) f(); }, fim: () => { if (!q) f(); } }); } }); }
  // ---------------------------------------------------------------- o velho Baltazar
  async gente() {
    if (this.e.caiu) return; const o = this.o, l = this.l; try { await carregaExtra(); } catch (e) { return; } if (l.obra !== o || this.bal) return;
    const b = this.bal = new Gente({ quem: 'baltazar', pai: l.g, p: o.em(15.24, 0, 2.9), dir: o.giro(-PI / 2), jeito: { k: 'senta', y: .46, quieto: true } }); b.lugar = l; b.alcance = 9; b.base = b.dir; if (this.e.solto) this.noSarilho(true); else this.aCela = this.acao({ p: o.em(12.35, 0, 3.4), r: 2.0, txt: 'Falar com o prisioneiro', pode: () => !this.e.solto && fez(VG.CENA1), faz: () => { if (this.chave) return this.cenaB(); this.falou = true; b.diz('chave'); aviso(LEG.chave); this.tq = 0; } });
  }
  diz(k, longe) { const b = this.bal; if (!b || CENA.on) return; b.alcance = longe ? 24 : 9; b.diz(k); aviso('“' + LEG[k] + '”'); }
  /** vai (ou já aparece) na casa do sarilho, que levanta o portão */
  noSarilho(ja) { const b = this.bal, o = this.o; if (!b) return; const P = [[12.0, 3.4], [12.0, 6.3], [9.6, 6.3], [3.0, 7.4], [0, 9.2], [0, 11.0], [-2.6, 11.0], [-3.05, 12.2]].map(([x, z]) => o.em(x, 0, z)), fim = () => { b.base = o.giro(-PI / 2); b.vira = b.base; b.faz(this.conta ? { k: 'manivela', y: 1.36, z: 1.0 } : { k: 'nada' }); this.noLugar = true; }; if (ja) { if (!this.noLugar) { b.caminho = null; b.p.copy(P[P.length - 1]); b.dir = o.giro(-PI / 2); b.b.g.rotation.y = b.dir; } fim(); } else { this.noLugar = false; b.faz('nada'); b.vai(P, fim, 2.0); } }
  // ---------------------------------------------------------------- a cada quadro
  passo(dt) {
    const o = this.o, e = this.e, p = o.daqui(JOG.p, this.q), M = o.moveis; this.t += dt; if (e.caiu && !CENA.on && this.fumo > 0) { this.fumo -= dt; this.fuma(dt); } if (e.fim) return;
    if (this.porta > 0 && this.porta < 1) this.porta = min(1, this.porta + dt * .75); if (M.porta) M.porta.o.rotation.y = -PI / 4 - 1.9 * ss(0, 1, this.porta);
    if (CENA.on) return; const joga = JOG.modo !== 'leme' && !JOG.aBordo;
    if (!fez(VG.CENA1)) { if (joga && JOG.modo === 'chao' && JOG.noChao && hypot(p.x, p.z) < 52 && this.prontas(dt)) this.cenaA(); return; }
    if (this.pavio1 && this.pavio1.passo(dt)) this.estoura();
    if (this.conta) { this.conta = max(0, this.conta - dt); const g = M.grade; if (g) { const k = ss(0, 13, TEMPO - this.conta); g.o.position.y = max(g.o.position.y, 2.75 * k); if (M.sarilho) M.sarilho.o.rotation.z = -k * 9.5; if (k < 1 && (this.tc = (this.tc || 0) - dt) < 0) { this.tc = .42; toca('cenas', 'corrente', { p: o.em(0, 3, 13), ref: 11, v: .9 }) || toca('ossos', 'ferro', { p: o.em(0, 3, 13), ref: 9, v: .5, t: .7 }); } } this.pavio2.passo(dt); if (JOG.aBordo || JOG.sub) { this.conta = 0; this.novoPavio((x, y, z) => o.em(x, y, z)); } else { const fora = p.z > 16.6 || abs(p.x) > 18.5 || p.z < -16.5; if (fora || !this.conta) { this.aTempo = fora; this.conta = 0; this.cenaC(); return; } } }
    // falas soltas do velho
    const b = this.bal; if (b && !e.solto) { const d = hypot(p.x - 13, p.z - 3), dentro = p.x > 10.9 && p.x < 16.2 && abs(p.z) < 8.4 && p.y < 3; b.alvo = d < 9 ? _b.set(JOG.p.x, JOG.p.y + 1.55, JOG.p.z) : null; if (dentro && d < 8.5 && !this.falou) { this.falou = true; this.tFala = 4.6; this.diz('ola'); this.tq = 0; } if (this.tFala > 0 && (this.tFala -= dt) <= 0 && !this.chave) this.diz('chave'); if (this.chave && dentro && d < 7 && !this.pediu) { this.pediu = true; this.diz('abre'); } } else if (b && e.solto && !this.conta) b.alvo = null;
    if (this.aCela) this.aCela.txt = this.chave ? 'Abrir a cela' : 'Falar com o prisioneiro';
    if ((this.tq -= dt) <= 0) { this.tq = .4; this.oQueFalta(p); if (this.chave && !e.solto && !this.mB) { this.mB = true; preparaCena('cena_b'); } if (e.livro && !this.mC) { this.mC = true; preparaCena('cena_c'); chama('bergantim').catch(() => {}); } } MISSAO.conta = this.conta;
  }
  oQueFalta(p) {
    const o = this.o, e = this.e, i = ILHA_VIGIA, E = (x, y, z) => o.em(x, y, z); let t, q, n;
    if (this.conta) { t = 'Corra para fora do forte!'; q = E(0, 0, 19); n = 'Portão'; } else if (!e.brecha) { const d = hypot(p.x - 18.5, p.z + 6.2); q = E(20.5, 0, -5.2); n = 'Muro rachado'; t = d < 13 ? 'Estoure a pólvora encostada no muro: acenda o pavio ou dê um tiro nela' : 'O portão está trancado. Procure um ponto fraco no muro'; } else if (!e.solto) { if (this.mChave) { t = 'Pegue a chave das celas'; q = this.mChave.position; n = 'Chave'; } else if (this.chave) { t = 'Abra a cela do velho'; q = E(12.4, 0, 3.4); n = 'Cela'; } else if (this.falou) { t = 'Tome a chave do carcereiro, na sala da guarda'; q = E(6.6, 0, 11); n = 'Sala da guarda'; } else { t = 'Entre pelo muro e procure o velho nas celas'; q = E(12.4, 0, 3.0); n = 'Celas'; } } else if (!e.livro) { t = 'Pegue o Livro dos Faróis, no alto da torre'; q = p.y < 3 ? E(9.0, 0, -7.6) : p.x > -9.5 ? E(-10.2, 5, -12.4) : E(-14.4, 5, -11.8); n = p.y < 3 ? 'Escada do muro' : 'Sala do comandante'; } else { t = 'Desça e acenda o pavio, embaixo da torre'; q = p.y > 3 ? E(9.0, 5, -8.6) : E(-11.6, 0, -9.9); n = p.y > 3 ? 'Escada do muro' : 'Paiol'; }
    falta(t, { p: q, ilha: i, nome: n });
  }
  /** as coisas das cenas já chegaram? (no máximo doze segundos de espera) */
  prontas(dt) { if (!this.pediuCena) { this.pediuCena = true; this.ok = 0; Promise.all([carregaExtra().catch(() => {}), carregaEsqueleto(), preparaCena('cena_a'), chama('bergantim').catch(() => {})]).then(() => { this.ok = 1; }); } this.espera += dt; return this.ok || this.espera > 12; }
  tira() { for (const m of this.pecas) m.removeFromParent(); for (const g of [this.bal, this.cap]) if (g) g.tira(); this.bal = this.cap = null; for (const k of ['pavio1', 'pavio2']) if (this[k]) this[k].tira(); if (this.livro) this.livro.removeFromParent(); if (this.brilho) tiraLuz(this.brilho); if (this.luzP) tiraLuz(this.luzP); if (this.lChave) tiraLuz(this.lChave); if (MISSAO.ilha === ILHA_VIGIA && !fez(VG.FIM)) { MISSAO.p = null; } }
}
/** a chave das celas: argola e duas chaves de ferro */
function chaveFerro() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xb78a3e, roughness: .38, metalness: .9 }), p = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); sombreia(q, true, false, false); g.add(q); }; p(new THREE.TorusGeometry(.075, .008, 8, 24), 0, 0, 0, PI / 2); for (const a of [.3, 1.1]) { const c = cos(a), s = sin(a); p(new THREE.CylinderGeometry(.008, .008, .16, 8), c * .16, 0, s * .16, 0, -a, PI / 2); p(new THREE.TorusGeometry(.024, .007, 6, 14), c * .088, 0, s * .088, PI / 2); p(new THREE.BoxGeometry(.034, .012, .036), c * .225 - s * .016, 0, s * .225 + c * .016, 0, -a); } return g; }

// ---------------------------------------------------------------- as três cenas
const T_CAP = V3(), pontas = [];
/** as mechas acesas do Capitão: faíscas e um fio de fumaça */
export function mechas(g, dt) { const T = g.b.T, H = T.H, i = g.I.head, P = [...(T.j.pavios || []), ...(T.j.pontas || [])]; for (const q of P) { if (random() > dt * 7) continue; g.b.onde(i, T_CAP, q[0] - H[i * 3], q[1] - H[i * 3 + 1], q[2] - H[i * 3 + 2]); T_CAP.applyMatrix4(g.pai.matrixWorld); if (random() < .55) solta(FAISCA, T_CAP.x, T_CAP.y, T_CAP.z, sorte(-.12, .12), sorte(.05, .5), sorte(-.12, .12), sorte(.4, 1.1), sorte(.003, .006), { grav: -.25, ar: .8 }); else solta(FUMACA, T_CAP.x, T_CAP.y, T_CAP.z, 0, .22, 0, sorte(1.2, 2.2), .012, { cresce: .055, grav: -.10, ar: .5, op: .30 }); } void pontas; }
export const some = (L) => { for (const e of L) if (e) tiraAtor(e); };
Vigia.prototype.cenaA = function () {
  const v = this, o = v.o, l = v.l, G = (a) => o.giro(a), E = (x, y, z) => o.em(x, y, z), S = {}, bal = v.bal; S.anda = null; S.queda = -1;
  const poeGrade = (y) => { if (o.moveis.grade) o.moveis.grade.o.position.y = y; };
  const planos = [
    { dur: 7.2, de: [46, 9, 58, -2, 5, 0, 44], ate: [27, 14.5, 50, -6, 5.5, -4, 42], curva: 'suave', mao: .3, abre: 1.4, som: [[0, 'cena_a', 'musica', { v: .85, var: 0, cena: 1 }], [2.6, 'feras', 'tambor', { v: .5, t: .6 }]] },
    { dur: 6.0, de: [2.35, 1.02, 6.3, .15, 1.50, 0, 40], ate: [2.0, .95, 5.5, .12, 1.55, 0, 38], curva: 'suave', fala: [[1.4, 'cap', 'Sete faróis eu apaguei, velho… Falta um.', 'capitao_a1', { ao: (d) => S.cap && S.cap.mexe(d) }]] },
    { dur: 3.9, de: [.86, 1.60, 1.92, .22, 1.79, .2, 31], ate: [.70, 1.62, 1.66, .22, 1.80, .2, 29], mao: .5, fala: [[.6, 'cap', 'Onde está… a última chama?', 'capitao_a2', { ao: (d) => S.cap && S.cap.mexe(d) }]] },
    { dur: 6.4, de: [.30, 1.30, 2.0, .92, 1.10, 3.55, 34], ate: [.42, 1.20, 2.35, .93, 1.12, 3.55, 30], mao: .6, entra() { if (S.bal) S.bal.faz({ k: 'joelho', cabeca: 1 }); }, fala: [[.35, 'bal', 'Onde você nunca vai achar. No peito de quem não tem medo de você!', 'baltazar_a1', { ao: (d) => S.bal && S.bal.mexe(d) }]] },
    { dur: 7.4, de: [.75, 1.42, 11.6, -.2, 1.45, 3, 33], ate: [.95, 1.30, 12.6, -.1, 1.50, 4, 31], entra() { if (S.cap) { S.cap.faz('nada', true); S.cap.p.copy(E(-.45, 0, 1.6)); S.cap.alvo = null; S.cap.vai([E(-.5, 0, 4.2), E(-.05, 0, 8.4), E(.1, 0, 15)], () => {}, 1.05); } if (S.bal) S.bal.faz({ k: 'joelho', cabeca: 0 }); S.puxa = 1; }, fala: [[.7, 'cap', 'Tranquem o velho… Amanhã ele fala… ou queima junto com a torre.', 'capitao_a3', { ao: (d) => S.cap && S.cap.mexe(d) }]] },
    { dur: 3.6, de: [-1.05, -1.22, 23.2, .25, .55, 14, 46], ate: [-1.0, -1.15, 22.7, .30, .75, 14, 42], mao: .5, entra() { if (S.cap) { S.cap.caminho = null; S.cap.p.copy(E(.35, 0, 15.3)); S.cap.dir = G(0); S.cap.v = 1.1; S.cap.vai([E(.35, 0, 15.6), E(.55, -2.05, 24.9), v.solo(.6, 30)], () => {}, 1.2); } }, vai: [[.75, () => { S.queda = 0; }]], som: [[.65, 'ossos', 'ferro', { v: .8, t: .5 }]], passo(t) { if (S.queda >= 0) { const y = 2.75 - 9.3 * (t - .75) ** 2; poeGrade(max(0, y)); if (y <= 0 && !S.bateu) { S.bateu = 1; CAM.tremor = .6; toca('cenas', 'portao', { p: E(0, 0, 14), ref: 18, v: 1.2 }) || (toca('ossos', 'desaba', { p: E(0, 0, 14), ref: 16, v: 1.2, t: .7 }), toca('acoes', 'impacto', { p: E(0, 0, 14), ref: 18, v: 1.1, t: .55 })); for (let i = 0; i < 22; i++) { const q = E(sorte(-1.8, 1.8), .05, 13.9); solta(AREIA, q.x, q.y, q.z, sorte(-1.2, 1.2), sorte(.3, 1.4), sorte(-1.2, 1.2), 1.1, .14, { cresce: .9, grav: 1, ar: 1.6, op: .8 }); } } } } },
    { dur: 5.0, de: [18.6, -.50, 16.3, 21.7, -.55, 19.6, 44], ate: [18.9, -.45, 16.9, 21.65, -.52, 19.6, 38], mao: .5, fecha: .9, entra() { S.heroi(); }, som: [[.2, 'navio', 'sino', { v: .35, t: .8 }]] },
  ];
  S.heroi = () => { const p = v.solo(21.6, 19.5); coloca(p.x, p.z, G(atan2(-21, -5)), null); PIR.g.visible = true; };
  cena(planos, { em: E, musica: 'cena_a', titulo: ['Forte do Vigia', 'Ilhéu do Vigia'],
    comeca() {
      guardaTudo(); recolhe(false, (s) => s.lugar === l); if (OPC.ciclo && HORA.v < .86) { defineHora(.90, true); HORA.alvo = 1; } poeGrade(2.75);
      if (bal) { S.bal = bal; bal.caminho = null; bal.p.copy(E(.92, 0, 3.6)); bal.dir = G(PI + .2); bal.b.g.rotation.y = bal.dir; bal.vira = null; bal.faz({ k: 'joelho', cabeca: .35 }, true); }
      try { S.cap = v.cap = new Gente({ quem: 'capitao', pai: l.g, p: E(.18, 0, .15), dir: G(.2), jeito: { k: 'capitao' } }); S.cap.lugar = l; S.cap.atento = 0; } catch (e) { S.cap = null; } if (S.cap && bal) { S.cap.alvo = V3(); bal.alvo = V3(); }
      S.esq = [[2.35, 3.9, PI * .92, 0], [-.75, 4.35, PI * .8, 2], [-3.4, -.6, .9, 3]].map(([x, z, a, esc]) => { const p = E(x, 0, z); return ator({ x: p.x, y: p.y, z: p.z, dir: G(a), escudo: esc }); });
      { const p = v.solo(64, 128), w = [p.x + U.uOrig.value.x, p.z + U.uOrig.value.y]; try { S.nau = new Nau('cinzas', 'bergantim', w[0], w[1], G(.75)); S.nau.est = 'parte'; S.nau.rumo = G(.75); S.nau.vel = S.nau.cruz = 5; } catch (e) { S.nau = null; } }
    },
    cada(dt) {
      if (S.cap) { mechas(S.cap, dt); if (S.bal && S.cap.alvo) S.cap.alvo.set(S.bal.p.x, S.bal.p.y + 1.10, S.bal.p.z); } if (S.bal && S.cap && S.bal.alvo) S.bal.alvo.set(S.cap.p.x, S.cap.p.y + 1.80, S.cap.p.z); if (S.nau && S.nau.fora) S.nau = null;
      for (const [i, q] of S.esq.entries()) if (q) passoAtor(q, dt, { olha: S.bal ? _a.set(S.bal.p.x, S.bal.p.y + 1.1, S.bal.p.z) : null, guarda: i ? .6 : 0, boca: CENA.plano === 4 ? .3 + .3 * sin(U.uT.value * 21 + i) : .05 });
    },
    fim() {
      some(S.esq); if (v.cap) { v.cap.tira(); v.cap = null; } poeGrade(0); if (bal) { bal.alvo = null; bal.caminho = null; bal.p.copy(E(15.24, 0, 2.9)); bal.dir = bal.base = G(-PI / 2); bal.b.g.rotation.y = bal.dir; bal.faz({ k: 'senta', y: .46, quieto: true }, true); } S.heroi(); JOG.yaw = G(atan2(-21, -5)); marcaPasso(VG.CENA1); marcaPasso(VG.BOATO); v.tq = 0; salvaPerfil();
    } });
};
TRAFEGO.jeito.parte = (n, dt) => { n.navega(dt, n.rumo ?? n.dir, n.cruz); if (n.t > 26 && n.de > 420) n.tira(); };
Vigia.prototype.cenaB = function () {
  const v = this, o = v.o, G = (a) => o.giro(a), E = (x, y, z) => o.em(x, y, z), S = {}, b = v.bal, tinha = LUZ.on, cela = () => o.moveis.cela && o.moveis.cela.o; if (!b) return;
  const eu = (x, z, a) => { const p = E(x, 0, z); coloca(p.x, p.z, G(a), p.y); PIR.g.visible = true; }, falaB = (t, txt, k) => [t, 'bal', txt, 'baltazar_' + k, { ao: (d) => b.mexe(d) }];
  const planos = [
    { dur: 3.6, de: [15.62, 1.50, .72, 13.0, 1.25, 3.3, 60], ate: [15.55, 1.42, .90, 13.1, 1.25, 3.2, 56], abre: .7, entra() { eu(11.75, 3.45, PI / 2); lampiao(true); }, som: [[0, 'cena_b', 'musica', { v: .8, var: 0, cena: 1 }], [.35, 'ossos', 'ferro', { v: .9, t: .7 }], [.8, 'navio', 'range', { v: .7, t: 1.3 }]], passo(t) { if (cela()) cela().rotation.y = -1.9 * ss(.6, 2.0, t); if (t > 1.5 && t < 3.1) { CAM.yaw = G(PI / 2 + .12); ENT.y = 1; ENT.anda = true; } } },
    { dur: 7.9, de: [13.72, 1.34, 2.05, 15.02, 1.20, 2.92, 38], ate: [13.98, 1.30, 2.22, 15.02, 1.22, 2.92, 31], curva: 'suave', mao: .5, entra() { eu(13.55, 2.75, PI / 2); if (cela()) cela().rotation.y = -1.9; }, fala: [falaB(.35, 'Essa chama, no seu lampião… Eu conheço essa chama. Eu conheci o seu pai.', 'b1')] },
    { dur: 7.4, de: [13.35, 1.38, 1.0, 14.6, 1.12, 2.75, 46], ate: [13.75, 1.36, .82, 14.6, 1.14, 2.75, 44], curva: 'suave', fala: [falaB(.25, 'Eu guardava o farol do Arco. Sete-Cinzas queimou tudo… e me trouxe pra cá.', 'b2')] },
    { dur: 7.3, de: [2.2, 1.35, .2, -10.5, 3.2, -9.0, 54], ate: [-.4, 3.3, -3.2, -13.2, 9.6, -11.3, 46], curva: 'suave', entra() { PIR.g.visible = false; }, fala: [falaB(.2, 'O Livro dos Faróis está lá em cima, na torre. Ele não pode ficar com esse livro!', 'b3')] },
    { dur: 3.9, de: [-12.2, .85, -10.4, -15.2, .80, -13.4, 54], ate: [-12.0, 1.55, -10.0, -14.6, .60, -12.8, 50], curva: 'suave', entra() { S.p = v.porta; v.porta = 1; S.luz = luz({ p: E(-12.5, 1.9, -10.5), cor: [1, .60, .25], raio: 8, forca: () => 7, brilho: 0, trem: .5, peso: 5 }); S.luz.lugar = v.l; }, sai() { v.porta = S.p; tiraLuz(S.luz); }, fala: [falaB(.15, 'E embaixo da torre tem pólvora até o teto. Pegue o livro, acenda o pavio… e corra! Do portão cuido eu.', 'b4')] },
    { dur: 5.7, de: [11.35, 1.62, 6.3, 13.0, 1.36, 3.3, 42], ate: [11.42, 1.58, 5.8, 13.0, 1.38, 3.35, 35], fecha: .8, entra() { eu(11.72, 4.15, 2.1); b.p.copy(E(14.3, 0, 3.0)); b.dir = G(-PI / 2); b.faz('nada', true); b.vai([E(13.15, 0, 3.4)], () => { b.vira = G(-1.05); }, 1.0); } },
  ];
  cena(planos, { em: E, musica: 'cena_b', comeca() { guardaTudo(); recolhe(false, (s) => s.lugar === v.l); b.caminho = null; b.p.copy(E(15.24, 0, 2.9)); b.dir = G(-PI / 2); b.faz({ k: 'senta', y: .46, quieto: true }, true); b.alvo = V3(); }, cada() { if (b.alvo) b.alvo.set(JOG.p.x, JOG.p.y + 1.58, JOG.p.z); },
    fim() { v.e.solto = true; marcaPasso(VG.SOLTO); if (cela()) cela().rotation.y = -1.9; if (v.aCela) { tiraAcao(v.aCela); v.aCela = null; } b.alvo = null; eu(11.8, 4.9, 0); lampiao(tinha || HORA.v > .8); b.p.copy(E(12.6, 0, 3.4)); b.dir = G(0); v.noSarilho(false); v.tq = 0; setTimeout(() => v.diz('torre'), 2600); } });
};
Vigia.prototype.cenaC = function () {
  const v = this, o = v.o, l = v.l, G = (a) => o.giro(a), E = (x, y, z) => o.em(x, y, z), S = { boom: 0 }, b = v.bal, solo = (x, z) => v.solo(x, z), falaB = (t, txt, k) => [t, 'bal', txt, 'baltazar_' + k, { ao: (d) => b && b.mexe(d) }];
  const eu = (x, z, a) => { const p = solo(x, z); coloca(p.x, p.z, G(a)); PIR.g.visible = true; }, corre = (a) => { CAM.yaw = G(a); ENT.y = 1; ENT.corre = true; };
  const cai = () => { if (v.e.caiu) return; v.e.caiu = true; derrubaTorre(o); };
  const planos = [
    { dur: 2.8, abre: .3, mao: .3, de: [-12.25, .40, -10.05, -13.7, .14, -12.2, 46], ate: [-12.65, .30, -10.5, -14.2, .22, -12.6, 36], entra() { v.novoPavio(E); v.pavio2.dura = 3.6; v.pavio2.acende(); v.pavio2.t = .85; v.porta = 1; }, passo(t, k, dt) { v.pavio2.passo(dt); }, som: [[0, 'cena_c', 'musica', { v: .9, var: 0, cena: 1 }]] },
    { dur: 3.5, de: [1.9, -.55, 22.4, -.1, .95, 14, 44], ate: [2.3, -.95, 24.2, .2, .5, 16, 44], entra() { v.pavio2.tira(); if (o.moveis.grade) o.moveis.grade.o.position.y = 2.75; eu(.75, 6.2, 0); if (b) { b.faz('nada', true); b.caminho = null; b.p.copy(E(-.85, 0, 10.4)); b.dir = G(0); b.v = 3; b.vai([E(-.85, 0, 15.4), E(-.9, -2.05, 24.9), solo(-1.4, 34)], () => {}, 3.5); } }, passo() { corre(0); }, fala: [falaB(.4, 'Corre! Corre!', 'c1')] },
    { dur: 3.9, de: [-47, 8.2, 19, -11.5, 4.6, -10, 42], ate: [-45, 8.8, 17.5, -12, 6.4, -10.5, 40], curva: 'freia', mao: .3, ritmo: (t) => (t > .75 ? .42 : 1), entra() { PIR.g.visible = false; if (b) b.b.g.visible = false; S.t = 0; }, sai() { if (b) b.b.g.visible = true; }, passo(t, k, dt) { if (t > .6 && S.boom === 0) { S.boom = 1; explode(E(-13.6, 2.6, -11.6), 6, { dano: false, pedra: 2, tabua: .35, coluna: 1.4 }); } if (S.boom) { S.t += dt; if (S.boom === 1 && S.t > .10) { S.boom = 2; explode(E(-13.6, 8.2, -11.6), 4.5, { dano: false, pedra: 1.8, tabua: .4, coluna: .8, v: .6 }); cai(); } if (S.boom === 2 && S.t > .42) { S.boom = 3; explode(E(-10.2, 5.2, -9.4), 2.4, { dano: false, pedra: 1, tabua: .6, coluna: .4, v: .5 }); } } } },
    { dur: 3.0, de: [35.0, -.70, 14.0, 9, 3.0, 9, 50], ate: [37.0, -.75, 14.6, 11, 3.4, 9, 50], curva: 'freia', mao: .6, ritmo: (t) => (t > .3 && t < 2.4 ? .55 : 1), entra() { cai(); eu(21.0, 20.0, 2.02); if (b) { b.faz('nada', true); b.p.copy(solo(19.6, 21.6)); b.dir = G(2.0); b.v = 3; b.vai([solo(31, 15.8), solo(42, 11)], () => {}, 3.4); } for (let i = 0; i < 3; i++) arremessa(E(4 + i * 7, 9 + i, 6), LEVE ? 5 : 9, 3.5, 7, { tam: .34, tabua: .35, rumo: [E(1, 0, .35).x - E(0, 0, 0).x, E(1, 0, .35).z - E(0, 0, 0).z] }); CAM.tremor = .8; }, passo() { corre(2.02); }, som: [[0, 'acoes', 'canhao', { v: .8, t: .5 }], [.7, 'ossos', 'desaba', { v: .8, t: .6 }]] },
    { dur: 5.8, de: [42.6, -.45, 16.3, 8, 4.4, -2, 38], ate: [41.6, -.40, 15.9, 6, 5.2, -3, 34], curva: 'suave', mao: .4, entra() { cai(); eu(36.6, 13.2, -1.95); if (b) { b.caminho = null; b.p.copy(solo(36.4, 14.7)); b.dir = b.base = G(-1.95); b.b.g.rotation.y = b.dir; b.faz('nada', true); b.alvo = E(-10, 9, -8); } }, fala: [falaB(.5, 'Olha só… Esse forte nunca mais prende ninguém.', 'c2')] },
    { dur: 4.6, segue(k) { const q = b.p, s = G(-1.95), f = [sin(s), cos(s)], r = [-cos(s), sin(s)]; return [_a.set(q.x + f[0] * mi(-.16, -.02, k) + r[0] * mi(.50, .40, k), q.y + mi(1.98, 1.86, k), q.z + f[1] * mi(-.16, -.02, k) + r[1] * mi(.50, .40, k)), _b.set(q.x + f[0] * .37 + r[0] * .07, q.y + 1.15, q.z + f[1] * .37 + r[1] * .07), mi(36, 26, k)]; }, de: [0, 0, 0, 0, 0, 0, 34], curva: 'suave', mao: .4, entra() { PIR.g.visible = false; if (b) { b.faz({ k: 'le' }, true); b.alvo = null; } }, fala: [falaB(.25, 'Oito faróis… e aqui, na última página, escondido… mais um. Um nono farol!', 'c3')] },
    { dur: 4.7, de: [33.9, -.72, 13.7, 36.5, -.58, 14.05, 40], ate: [34.2, -.72, 13.75, 36.5, -.56, 14.05, 36], mao: .5, entra() { PIR.g.visible = true; eu(36.6, 13.2, -1.95 + .75); if (b) { b.jeito.cabeca = 1; b.alvo = V3(JOG.p.x, JOG.p.y + 1.6, JOG.p.z); } } },
    { dur: 6.6, fecha: 1.1, mao: .5, de: [0, 0, 0, 0, 0, 0, 34], segue(k) { const n = S.nau, M = n ? n.g.matrixWorld : null; if (!M) return [E(10, 3, 60), E(0, 4, 0), 34]; const q = S.pos; return [_a.set(q[0] + mi(1.35, 1.05, k), q[1] + mi(1.62, 1.70, k), q[2] - mi(2.1, 1.35, k)).applyMatrix4(M), _b.set(q[0] + mi(.22, .10, k), q[1] + 1.74, q[2]).applyMatrix4(M), mi(36, 29, k)]; }, entra() { S.vaiNavio(); }, fala: [[1.3, 'cap', 'Então… a última chama… tem dono.', 'capitao_c1', { ao: (d) => S.cap && S.cap.mexe(d) }]] },
  ];
  S.vaiNavio = () => { PIR.g.visible = false; try { const p = E(30, 0, 330), n = S.nau = new Nau('cinzas', 'bergantim', p.x + U.uOrig.value.x, p.z + U.uOrig.value.y, G(.1)); n.est = 'parte'; n.rumo = G(.1); n.vel = n.cruz = 3.5; n.poe(0, true); const c = n.F.conves, y = n.F.ao ?? 3; S.pos = lugarNoNavio(n) || [0, y, -6]; void c; S.cap = v.cap = new Gente({ quem: 'capitao', pai: n.g, p: V3(...S.pos), dir: PI, jeito: { k: 'capitao' }, onde: 'navio' }); S.cap.alvo = null; S.cap.base = PI; if (n.mg) { n.g.remove(n.mg); n.mg = null; } const at = n.g, y0 = S.pos[1]; S.esq = [[.50, 3.2, PI * .96, 0], [2.3, 5.2, -PI * .9, 2]].map(([x, z, a, esc]) => { const q = ator({ x: n.g.position.x, y: n.g.position.y + y0, z: n.g.position.z, dir: a, escudo: esc }); if (q) q.bordo = [S.pos[0] + x, y0, S.pos[2] + z, a]; return q; }); void at; } catch (e) { console.warn('navio da cena', e); S.nau = null; } };
  cena(planos, { em: E, musica: 'cena_c', comeca() { guardaTudo(); recolhe(false, (s) => s.lugar === l); MISSAO.conta = 0; }, cada(dt) { if (S.cap) mechas(S.cap, dt); if (v.e.caiu) v.fuma(dt); for (const q of S.esq || []) if (q) { const [x, y, z, a] = q.bordo; q.p.set(x, y, z).applyMatrix4(S.nau.g.matrixWorld); q.v.set(0, 0, 0); q.dir = S.nau.dir + a; passoAtor(q, dt, { boca: .05 }); } },
    fim() {
      cai(); v.e.livro = v.e.solto = true; if (o.moveis.grade) o.moveis.grade.o.position.y = 2.75; if (v.cap) { v.cap.tira(); v.cap = null; } some(S.esq || []); if (S.nau) S.nau.tira(); marcaPasso(VG.FIM); acabou(); recolhe(true, (s) => s.lugar === l && !s.fica); const q = solo(36.6, 13.2); coloca(q.x, q.z, G(-1.95 + .4)); PIR.g.visible = true; if (b) { b.p.copy(solo(36.4, 14.7)); b.dir = b.base = G(-1.95); b.vira = null; b.jeito.cabeca = 0; b.alvo = null; b.b.g.visible = true; let n = 0; v.acao({ p: b.p.clone(), r: 2.2, txt: 'Falar com Baltazar', pode: () => v.bal === b, faz: () => { b.alcance = 12; b.atento = 6; b.diz(n++ % 2 ? 'vila2' : 'vila'); aviso(n % 2 ? '“Bons ventos, guardião da chama.”' : '“O mar ficou mais claro, não ficou?”'); } }); } v.fumo = 90; const extra = v.aTempo ? 100 : 0; ganha(pirata(), 400 + extra); feitoLista('missoes', 1); salvaPerfil(); JOG.som('moedas', JOG.p); aviso(`Missão cumprida: O Forte do Vigia! +${400 + extra} moedas de ouro`); aviso('O velho Baltazar vai esperar por você na vila da Ilha da Brasa.'); v.e.fim = true;
    } });
};
/** a fumaça que sobra da torre */
Vigia.prototype.fuma = function (dt) { this.tf = (this.tf || 0) - dt; if (this.tf > 0) return; this.tf = LEVE ? .34 : .17; const p = this.o.em(-13.6 + sorte(-1.6, 1.6), sorte(1.5, 4.2), -11.6 + sorte(-1.6, 1.6)), w = U.uVento.value; solta(FUMACA, p.x, p.y, p.z, w.x * w.z * .8, sorte(1.8, 3.0), w.y * w.z * .8, sorte(6, 9), sorte(.9, 1.6), { cresce: sorte(.9, 1.5), grav: -.35, ar: .25, op: .55 }); };
/** onde o Capitão fica no convés do navio dele */
export const lugarNoNavio = (n) => { const r = n.F.roda; return r ? [r[0] - .9, r[1] - .92, r[2] - 1.1] : null; };

MONTA.forte = (o) => {
  const e = o.estado = { brecha: fez(VG.BRECHA), solto: fez(VG.SOLTO), livro: fez(VG.LIVRO), caiu: fez(VG.FIM), fim: fez(VG.FIM) }; e.grade = e.caiu; montaForte(o, e); const v = o.v = new Vigia(o); o.fim = () => v.tira(); o.passo = (dt) => { atualizaForte(o, dt); v.passo(dt); };
};
// tiro nos barris: da pistola (esta conta roda a cada quadro de mira) ou bala de canhão
const daVez = () => { const o = OBRA.aqui; return o && o.v && o.v.barris ? o.v : null; };
TIROS.push((o, d, mx) => { const v = daVez(); if (!v || !fez(VG.CENA1)) return null; let m = null; for (const b of v.barris) { const t = naBola(o, d, b.p.x, b.p.y + .45, b.p.z, .48); if (t !== null && t < mx && (m === null || t < m)) m = t; } return m === null ? null : { t: m, faz: () => v.estoura() }; });
ALVOS.push((p, vel, agua) => { if (agua) return false; const v = daVez(); if (!v) return false; for (const b of v.barris) if (hypot(p.x - b.p.x, p.y - b.p.y - .5, p.z - b.p.z) < 2.4) { v.estoura(); return true; } return false; });
void chao; void floor; void camera; void textura; void livroAberto; void TOCHAS; void PARADA; void CELA; void TORRE; void PORTA; void SOM; void LUGAR;
