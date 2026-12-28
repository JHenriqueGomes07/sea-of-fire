// O jeito de cada navio do mar: a Marinha Real que vigia, avisa e persegue quem é procurado; o mercador que foge e se rende; os navios negros das Cinzas; e as brigas entre eles.
import { U, V3, Q } from './nucleo.js';
import { FROTA, EU, TRAFEGO, segueRota, desvia, espaco, livre, destino, NOME, bandeiraDe } from './frota.js';
import { bateria, avisoDeCanhao, lado, estraga, afundando, afunda, largaCarga, atualizaBatalha, limpaBatalha, apagaFogo, REAGE, AGUENTA } from './batalha.js';
import { comete, perdoa, paga, procurado, recompensa, atualizaCrime, CRIME } from './crime.js';
import { NAVIO } from './navio.js';
import { MAR } from './mundo.js';
import { JOG } from './jogador.js';
import { aviso } from './acoes.js';
import { toca } from './som.js';
import { HORA } from './ceu.js';
import { LUTA, lutaNoMar, espera } from './feras.js';
import { pirata, salvaPerfil, feito } from './perfil.js';
import { conversa, sai, PAPO } from './papo.js';
import { ABORDA, amarrado } from './abordagem.js';
const { sin, cos, min, max, abs, hypot, atan2, PI, random, round } = Math, cl = (v, a, b) => v < a ? a : v > b ? b : v, sorte = (a, b) => a + random() * (b - a), volta = (a) => atan2(sin(a), cos(a)), dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
const J = TRAFEGO.jeito;
/** até onde a Marinha enxerga um navio: de dia mais longe, de noite menos */
const enxerga = () => 430 - 170 * HORA.luz;
/** o navio do jogador está no mar, com ele a bordo, e fora das águas protegidas do porto dos piratas? */
const noMar = () => NAVIO.id && !NAVIO.atracado && !NAVIO.manobra && (JOG.aBordo || hypot(JOG.p.x - NAVIO.x, JOG.p.z - NAVIO.z) < 60);
const abrigo = () => !!MAR.perto && MAR.perto.i === 0 && MAR.costa < 190 && NAVIO.x > -120; // só a baía da vila; o porto da cidade é da Marinha
const visivel = (n, d = enxerga()) => noMar() && !abrigo() && dist(n, EU) < d;
/** a velocidade que o navio do jogador consegue fazer agora */
const vEu = () => NAVIO.f.vel * (1 + 1.05 * MAR.livre) * .92;
const diz = (n, g, v = 1) => toca('vozes', g, { p: { x: n.g.position.x, y: n.y + 6, z: n.g.position.z }, ref: 70, v, longe: false });
const muda = (n, e) => { n.est = e; n.t = 0; n.passo = 0; };
const calma = (n) => { n.alvo = null; n.hostil = false; n.fila = null; muda(n, 'rota'); destino(n, { x: EU.x + sorte(-900, 900), z: EU.z + sorte(-900, 900) }); n.viu = 1; };

// ---------------------------------------------------------------- manobra de combate
/** rumo com desvio das ilhas: olha um pouco à frente antes de virar */
const limpo = (n, r, d = 260) => desvia(n, n.x + sin(r) * d, n.z + cos(r) * d, 70);
/** persegue o alvo e, quando chega perto, fica de través para atirar. vm = velocidade máxima, D = distância de luta */
function cerca(n, a, dt, vm, D = 105) {
  const d = dist(n, a), b = atan2(a.x - n.x, a.z - n.z); let r, v = vm; if (d > D * 1.75) { const T = min(14, d / max(4, vm)), x = a.x + sin(a.dir) * a.vel * T * .8, z = a.z + cos(a.dir) * a.vel * T * .8; r = atan2(x - n.x, z - n.z); }
  else { const l = n.bordo || (n.bordo = abs(volta(b + PI / 2 - n.dir)) < abs(volta(b - PI / 2 - n.dir)) ? 1 : -1), k = cl((d - D) / 60, -1, 1); if (abs(volta(b + l * PI / 2 - n.dir)) > 2.2) n.bordo = -l; r = b + l * (PI / 2 - k * .48); const al = a.vel * cos(volta(a.dir - r)); v = cl(al + (d > D ? 1.2 : .2), vm * .45, vm); }
  if (d > D * 2.4) n.bordo = 0; n.navega(dt, limpo(n, r) + espaco(n, r) * .7, v); return d;
}

// ---------------------------------------------------------------- estados
/** seguindo a rota: olha em volta de vez em quando */
J.rota = (n, dt, joga) => { segueRota(n, dt); if ((n.olho = (n.olho ?? random()) - dt) > 0) return; n.olho = .5; if (n.d > 1500) return; const d = dist(n, EU);
  if (n.tipo === 'marinha') { const c = FROTA.find((o) => o.tipo === 'cinzas' && o.est !== 'afunda' && dist(o, n) < 620); if (c) { n.alvo = c; muda(n, 'luta'); return; } if (!joga || !visivel(n) || lutaNoMar() || NAVIO.amarra) return; if (procurado()) { n.alvo = EU; muda(n, 'avisa'); return; } if (!n.viu && d < 380) { n.viu = 1; muda(n, 'passa'); } }
  else if (n.tipo === 'cinzas') { const L = FROTA.filter((o) => o !== n && o.tipo !== 'cinzas' && o.tipo !== 'pesca' && o.est !== 'afunda' && dist(o, n) < 520); if (joga && visivel(n, 560) && !lutaNoMar() && !NAVIO.amarra) { n.alvo = EU; n.hostil = true; muda(n, 'caca'); aviso(`Vela negra à vista! O ${n.nome}, navio do Capitão Sete-Cinzas, vem atacar.`); diz(n, 'cinza_ataca', 1.2); } else if (L.length) { n.alvo = L[0]; muda(n, 'luta'); } }
  else if (joga && !n.viu && d < 95 && noMar() && NAVIO.vel < 14) { n.viu = 1; if (!procurado()) { diz(n, 'mercador_ola'); toca('navio', 'sino', { p: n.g.position.clone(), ref: 40, v: .8 }); } }
};
/** sem crime: a Marinha passa ao lado, cumprimenta e segue viagem */
J.passa = (n, dt, joga) => { const d = dist(n, EU), l = n.bordo || (n.bordo = lado(n, EU)[0]), x = EU.x + sin(EU.dir) * EU.vel * 4 - cos(EU.dir) * 78 * l, z = EU.z + cos(EU.dir) * EU.vel * 4 + sin(EU.dir) * 78 * l; const r = desvia(n, x, z); n.navega(dt, r + espaco(n, r), min(vEu() * 1.1, max(n.cruz, EU.vel + 2.2))); if (NAVIO.amarra) { calma(n); return; } if (joga && procurado() && visivel(n)) { n.alvo = EU; muda(n, 'avisa'); return; } if (d < 135 && !n.passo) { n.passo = 1; n.t = 0; if (joga) { diz(n, random() < .5 ? 'oficial_ola' : 'oficial_olho', 1.1); aviso(`Marinha Real, navio ${n.nome}: “Boa viagem, capitão.”`); } } if ((n.passo && n.t > 5) || n.t > 45 || !noMar()) calma(n); };
/** procurado: manda parar, dá um tiro de aviso e espera */
J.avisa = (n, dt, joga) => { const d = cerca(n, EU, dt, vEu() * 1.02, 115); if (!joga) { n.t -= dt; return; } if (!visivel(n, 640) || NAVIO.amarra) { calma(n); return; } if (!n.passo) { n.passo = 1; n.quer = sorte(15, 19); aviso(`Marinha Real: “Pare, em nome do Rei!” Recolha as velas para conversar, ou prepare os canhões.`); diz(n, 'oficial_alto', 1.4); toca('navio', 'sino', { p: n.g.position.clone(), ref: 60, v: 1, t: 1.1 }); }
  if (n.passo === 1 && n.t > 4.5 && d < 260 && lado(n, EU)[1] < .5) { n.passo = 2; avisoDeCanhao(n, EU); } if (NAVIO.vela < .12 && NAVIO.vel < 4.5) { n.para = (n.para || 0) + dt; if (n.para > 1.2) { n.para = 0; muda(n, 'aborda'); aviso('A Marinha Real está encostando. Um oficial quer falar com você.'); return; } } else n.para = 0; if (n.passo < 3 && n.t > n.quer - 5) { n.passo = 3; diz(n, 'oficial_ultimo', 1.4); aviso('Marinha Real: “Último aviso! Recolha as velas!”'); } if (n.t > n.quer) ataca(n); };
/** o jogador parou: chega perto e o oficial conversa */
J.aborda = (n, dt, joga) => { const d = dist(n, EU), l = n.bordo || (n.bordo = lado(n, EU)[0]), x = EU.x - cos(EU.dir) * 42 * l, z = EU.z + sin(EU.dir) * 42 * l, e = hypot(x - n.x, z - n.z), r = e > 24 ? atan2(x - n.x, z - n.z) : EU.dir; n.navega(dt, limpo(n, r, 120), e > 24 ? min(7, 1.5 + e * .06) : .2); if (!joga) return; if (!noMar() || NAVIO.amarra) { calma(n); return; } if (NAVIO.vela > .3 || NAVIO.vel > 6) { ataca(n); return; } if ((d < 74 || n.t > 26) && !PAPO.on) oficial(n); };
function ataca(n) { n.alvo = EU; n.hostil = true; n.mira = 1.9; muda(n, 'caca'); if (n.tipo === 'marinha') { diz(n, random() < .5 ? 'oficial_fogo' : 'oficial_caca', 1.4); aviso(`O ${n.nome}, da Marinha Real, abriu fogo! Atire de volta ou fuja para longe.`); for (const o of FROTA) if (o !== n && o.tipo === 'marinha' && ['rota', 'passa', 'avisa'].includes(o.est) && dist(o, EU) < 900) { o.alvo = EU; o.hostil = true; o.mira = 1.9; muda(o, 'caca'); } } }
/** perseguição com tiros */
J.caca = (n, dt, joga) => { const mr = n.tipo === 'marinha', d = cerca(n, EU, dt, vEu() * (n.d > 150 ? 1.10 : 1.02) * (mr ? 1 : .96), n.id === 'chalupa' ? 80 : 105); if (!joga) { n.t -= dt; return; } bateria(n, EU, dt, { recarga: n.id === 'galeao' ? 11 : 9, mudo: abrigo() }); const viu = noMar() && !abrigo() && d < (mr ? 720 : 560); n.perdeu = viu ? 0 : (n.perdeu || 0) + dt; if (n.t > 170 && n.vida > .97 && FROTA.length) { n.t = 0; n.perdeu = 99; } if (n.perdeu > (noMar() && !abrigo() ? 24 : 7)) { n.perdeu = 0; if (d < 1200) { if (mr) diz(n, 'oficial_perdeu', 1.2); aviso(mr ? (abrigo() ? 'A Marinha não entra nas águas do porto dos piratas. Ela desistiu.' : 'Você despistou a Marinha Real.') : `O ${n.nome} sumiu na fumaça.`); } calma(n); } };
/** o mercador atacado foge e atira para trás; com o casco ruim, se rende */
J.foge = (n, dt, joga) => { const a = n.alvo || EU, d = dist(n, a), r = atan2(n.x - a.x, n.z - a.z); n.navega(dt, limpo(n, r) + espaco(n, r), n.cruz * 1.75 * (1 + .5 * MAR.livre)); if (n.C.canhoes && n.F.canhoes.length > 2 && (joga || !a.eu)) bateria(n, a, dt, { recarga: 15, erro: 1.9 }); if (d > 760 || n.t > 110 || a.est === 'afunda') calma(n); };
J.rende = (n, dt) => { n.navega(dt, n.dir, 0); n.pede = 0; if (!n.passo && n.t > 1.6) { n.passo = 1; largaCarga(n, n.tipo === 'pesca' ? ['barril', 'barril'] : ['barril', 'caixote', 'bau', 'barril']); } if (n.t > 55) { bandeiraDe(n, n.tipo); n.vida = max(n.vida, .4); calma(n); n.rendeu = 1; } };
/** quanto tempo um navio parado espera antes de consertar o que dá e ir embora */
const ESPERA = 150;
/** o navio não consegue mais lutar nem fugir: para no mar e fica esperando a abordagem. paz = levantou a bandeira branca */
function para(n, paz) { n.hostil = false; n.paz = paz; n.alvo = EU; n.fila = null; n.pede = 0; muda(n, 'parado'); if (paz) bandeiraDe(n, 'paz'); if (LUTA.nau === n) { LUTA.on = false; LUTA.nau = null; } }
J.parado = (n, dt, joga) => {
  if (ABORDA.n === n) { n.t = 0; n.amarrado = true; amarrado(n, dt); return; } n.amarrado = false; n.pede = 0; n.navega(dt, n.dir, 0); if (n.brasas && n.t > 7) { apagaFogo(n); n.brasas = null; } if (!joga) { n.t -= dt; return; }
  if (n.t > ESPERA || n.solto) { if (n.paz) bandeiraDe(n, n.tipo); if (n.d < 420 && !n.solto) aviso(`O ${n.nome} consertou o leme e foi embora.`); n.vida = max(n.vida, .5); n.uni.uFuro.value = min(n.uni.uFuro.value, .3); n.pano = max(n.pano, .8); apagaFogo(n); n.brasas = null; calma(n); n.rendeu = 1; n.solto = 0; } };
/** briga entre navios do mar, sem o jogador */
J.luta = (n, dt, joga) => { const a = n.alvo; if (!a || a.fora || a.est === 'afunda' || n.t > 260 || dist(n, a) > 1300) { calma(n); return; } if (n.tipo === 'cinzas' && joga && visivel(n, 300) && !lutaNoMar() && !NAVIO.amarra) { n.alvo = EU; n.hostil = true; muda(n, 'caca'); return; } cerca(n, a, dt, n.cruz * 1.55 * (1 + .35 * MAR.livre), 95); bateria(n, a, dt, { recarga: 10, erro: .9 }); if (a.tipo !== 'cinzas' && a.est === 'rota') { a.alvo = n; muda(a, a.tipo === 'marinha' ? 'luta' : 'foge'); } };
J.afunda = (n, dt) => { if (afundando(n, dt)) { apagaFogo(n); n.tira(); } };

// ---------------------------------------------------------------- crimes e consequências
let tCrime = -99, dono = null;
REAGE.atingido = (n, autor, q) => {
  if (!autor) return; if (autor !== EU) { if (n.est === 'rota' || n.est === 'passa') { n.alvo = autor; muda(n, n.tipo === 'marinha' || n.tipo === 'cinzas' ? 'luta' : 'foge'); } else if (n.tipo === 'cinzas' && n.est === 'caca' && dist(n, autor) < dist(n, EU) * .8) { n.alvo = autor; n.hostil = false; muda(n, 'luta'); } return; }
  const novo = !n.alvejado, t = U.uT.value; n.alvejado = 1; if (n.est === 'parado') { if (n.tipo !== 'cinzas' && t - tCrime > 5) { tCrime = t; comete(n.tipo === 'marinha' ? CRIME.marinha : CRIME.atira); } return; } if ((n.tipo === 'cinzas' || n.tipo === 'marinha') && n.vida < .34 && !n.rendeu && n.est !== 'afunda') { if (n.tipo === 'marinha' && n.est !== 'caca') comete(CRIME.marinha); para(n, false); aviso(`O ${n.nome} parou de atirar! Encoste ao lado dele para abordar.`); return; } if (n.tipo === 'cinzas') { if (n.est !== 'caca') { n.alvo = EU; n.hostil = true; muda(n, 'caca'); } return; }
  if (n.tipo === 'marinha') { if (n.est !== 'caca') { comete(CRIME.marinha); ataca(n); } return; }
  if (n.est === 'rende') { if (t - tCrime > 5) { tCrime = t; comete(CRIME.atira); } return; } if (novo) { tCrime = t; comete(n.tipo === 'pesca' ? CRIME.pesca : CRIME.atira); diz(n, 'mercador_perigo', 1.3); aviso(n.tipo === 'pesca' ? 'Você atirou num barco de pesca! Agora a sua cabeça tem preço.' : `Você atacou o ${n.nome}! Agora a Marinha Real está atrás de você.`); } n.hostil = true;
  if (n.vida < .46 && !n.rendeu) { para(n, true); diz(n, 'mercador_piedade', 1.4); aviso(`O ${n.nome} parou e levantou a bandeira branca! Encoste ao lado dele para abordar.`); } else if (n.est !== 'foge') { n.alvo = EU; muda(n, 'foge'); }
};
REAGE.afundou = (n, autor) => {
  n.hostil = false; if (LUTA.on && LUTA.nau === n) { LUTA.on = false; LUTA.nau = null; } if (autor !== EU) return; feito('navios'); if (n.tipo === 'cinzas') { feito('negros'); const tinha = recompensa(); if (tinha) perdoa(100); setTimeout(() => aviso(`O ${n.nome} foi para o fundo! ` + (tinha ? 'A Marinha soube e tirou 100 moedas da sua recompensa.' : 'O Capitão Sete-Cinzas vai sentir essa perda.')), 1500); TRAFEGO.negro = U.uT.value + 240; }
  else if (n.tipo === 'marinha') { comete(CRIME.afundaMarinha); setTimeout(() => aviso(`Você afundou o ${n.nome}, da Marinha Real! A recompensa pela sua cabeça subiu.`), 1500); } else { comete(CRIME.afunda); diz(n, 'mercador_fim', 1.4); setTimeout(() => aviso(`O ${n.nome} está afundando. A carga vai boiar: passe por cima para pegar.`), 1500); }
};
/** o casco do jogador não aguentou os tiros de n */
REAGE.bateu = (n) => { for (const o of FROTA) if (o.hostil && o.alvo === EU) calma(o); if (n && n.tipo === 'marinha' && procurado()) { const p = pirata(), q = min(p.ouro, recompensa()); p.ouro -= q; p.crime = 0; salvaPerfil(); setTimeout(() => aviso(q ? `A Marinha Real levou ${q} moedas de multa e rasgou o seu cartaz de procurado.` : 'A Marinha Real rasgou o seu cartaz de procurado.'), 6500); } };

// ---------------------------------------------------------------- a conversa com o oficial
function oficial(n) {
  dono = n; const q = recompensa(), p = pirata(); let resolveu = false; const fim = (f) => () => { resolveu = true; f(); return sai(); }, paz = (t) => { calma(n); n.viu = 1; for (const o of FROTA) if (o.tipo === 'marinha' && o.alvo === EU) calma(o); aviso(t); };
  conversa(null, { nome: 'Oficial da Marinha Real', oficio: 'Navio ' + n.nome, inicio: () => ({ ouro: true, toca: 'oficial_olho', fala: `Capitão, há um cartaz com o seu rosto no porto: ${q} moedas de recompensa. Pague a multa e siga viagem. Se recusar, abro fogo.`, op: [
    p.ouro >= q ? { t: 'Pagar a multa', nota: 'Seu nome fica limpo e a Marinha vai embora.', preco: q, faz: fim(() => { paga(); JOG.som('moedas'); paz('Multa paga. O seu nome está limpo e a Marinha Real seguiu viagem.'); }) } : { t: 'Entregar tudo o que tenho', nota: 'Ele aceita o que houver no cofre e rasga o cartaz.', preco: round(p.ouro), faz: fim(() => { p.ouro = 0; p.crime = 0; salvaPerfil(); JOG.som('moedas'); paz('O oficial levou todo o seu ouro e rasgou o cartaz. Pelo menos você está livre.'); }) },
    { t: 'Recusar e lutar', nota: 'Todos aos canhões! A Marinha atira em seguida.', faz: fim(() => { ataca(n); n.rec = [4.5, 4.5]; }) }] }), fim: () => { if (!resolveu) { ataca(n); n.rec = [4.5, 4.5]; } dono = null; } });
}

// ---------------------------------------------------------------- a cada quadro
/** os navios negros só aparecem longe do porto, e a Marinha aparece mais quando há crime */
TRAFEGO.peso = () => { const longe = !MAR.perto || MAR.perto.i !== 0 || MAR.costa > 900; return { mercante: 5, pesca: MAR.costa < 900 ? 2.5 : .8, marinha: 2.4 + min(3, recompensa() / 90), cinzas: longe && U.uT.value > (TRAFEGO.negro || 0) ? 1.5 : 0 }; };
export function atualizaMarinha(dt, joga) {
  dt = min(dt, .06); atualizaBatalha(dt, joga); let perto = null, dp = 340, vig = false; for (const n of FROTA) { if (n.tipo === 'marinha' && n.est !== 'afunda' && n.de < 700) vig = true; if (n.hostil && n.est === 'caca' && n.de < dp) { dp = n.de; perto = n; } } atualizaCrime(dt, joga, vig);
  const outra = LUTA.on && !LUTA.nau; if (perto && !outra) { LUTA.nau = perto; LUTA.nome = perto.tipo === 'marinha' ? 'Marinha Real' : perto.nome; LUTA.v = perto.vida; LUTA.on = true; espera(60); } else if (LUTA.nau && !perto) { LUTA.on = false; LUTA.nau = null; }
}
export function limpaMarinha() { limpaBatalha(); if (LUTA.nau) { LUTA.on = false; LUTA.nau = null; } }
/** navios que a bússola mostra: [tipo, navio] */
export const naBussola = () => FROTA.filter((n) => n.est !== 'afunda' && n.de < (n.hostil ? 1500 : 950)).sort((a, b) => (b.hostil ? 1 : 0) - (a.hostil ? 1 : 0) || a.de - b.de).slice(0, 3).map((n) => [n.hostil ? 'inimigo' : n.est === 'parado' ? 'parado' : n.tipo === 'marinha' ? 'marinha' : 'vela', n]);
export { NOME }; void V3; void Q; void livre; void estraga; void afunda; void AGUENTA; void dono; void cos;
