// O saque: quem está a bordo do navio parado, a defesa, a rendição, a conversa com o capitão, o baú, a carga levada pelas pranchas e o que se faz do navio depois.
import { V3, Q, U } from './nucleo.js';
import { NAVIO } from './navio.js';
import { ABORDA, soltaArpeus, naPresa } from './abordagem.js';
import { PRESA } from './presa.js';
import { TROPA, comecaTropa, tiraTropa, atualizaTropa, poeMarujo, tiraMarujo, fase, deles, nossos, escondido, rende, jogaAoMar, apto } from './tropa.js';
import { LUGAR } from './marujos.js';
import { JOG, CAM, age, empurraY } from './jogador.js';
import { nivelMeu, experiencia, PALCO } from './luta.js';
import { VIDA, espera } from './feras.js';
import { EU } from './frota.js';
import { afunda } from './batalha.js';
import { CRIME, comete, perdoa, recompensa } from './crime.js';
import { pirata, ganha, feito, salvaPerfil } from './perfil.js';
import { poeAcaoLivre, tiraAcao, aviso, avisaJa, alerta, LEVA, CARREGA } from './acoes.js';
import { conversa, sai } from './papo.js';
import { PORAO, MERC, cargaDe, conta } from './porao.js';
import { solta, FAISCA } from './particulas.js';
import { fala, frases, trazVozes, levaVozes } from './vozbordo.js';
import { h, ico } from './pecas.js';
import { cl, sorte, um } from './andar.js';
import { Pilha, Polvora, pegaVolume, baixaVolume, soltaVolume } from './carrega.js';
import { explode as estoura } from './explode.js';
const { min, max, random, floor, round, PI, sign, abs, hypot, ceil, atan2, sin, cos } = Math, LEVE = Q.nome === 'leve', num = (v) => floor(v).toLocaleString('pt-BR');
/** n: o navio que está sendo saqueado; q: o que se sabe dele (fica guardado no próprio navio: n.saq); noConves: põe o pirata no convés dele (principal.js) */
export const SAQUE = { n: null, q: null, volta: null, noConves: null, /** a mercadoria que está nos braços do jogador */ minha: '', /** a carga empilhada na escotilha deles */ pilha: null };
const S = SAQUE;

// ---------------------------------------------------------------- quem vive em cada navio
/** [corpo, variante, pele, voz, idade, ofício] */
const MAR_ = [['estivador', 'a', 'h2', 'moco', 27, 'gajeiro'], ['pescador', 'a', 'h5', 'pescador', 38, 'contramestre'], ['estivador', 'b', 'h3', 'bobo', 24, 'marujo'], ['rapaz', 'a', 'k1', 'rapaz', 19, 'marujo'], ['estivador', 'c', 'h5', 'moco', 31, 'marujo'], ['velho', 'a', 'v1', 'velho', 64, 'cozinheiro'], ['pescador', 'c', 'h2', 'pescador', 41, 'carpinteiro'], ['vendeiro', 'b', 'h1', 'moco', 35, 'despenseiro']];
const FARDADOS = [['guarda', 'a', 'h1', 'guarda', 29, 'fuzileiro'], ['guarda', 'b', 'h3', 'guarda', 33, 'fuzileiro'], ['guarda', 'a', 'h2', 'guarda', 26, 'fuzileiro'], ['sargento', 'a', 'h4', 'sargento', 44, 'sargento de bordo'], ['guarda', 'b', 'h5', 'guarda', 31, 'fuzileiro'], ['guarda', 'b', 'h1', 'bobo', 24, 'fuzileiro'], ['estivador', 'b', 'h2', 'moco', 28, 'marinheiro do Rei']];
const COR = { marinha: ['#1d376b', '#d6cdb4', '#cfc8b6'], cinzas: ['#26232a', '#34201a', '#1b191c'] };
const NOME = { mercante: ['Bento Vela', 'Zé Maçarico', 'Tião Remendo', 'Quinzinho', 'Lauro Cabresto', 'Seu Domício', 'Amaro Quilha', 'Fausto Bacalhau'], pesca: ['Chico Rede', 'Lino Tainha', 'Seu Anselmo'], marinha: ['Fuzileiro Prado', 'Fuzileiro Teles', 'Fuzileiro Arruda', 'Sargento Falcato', 'Fuzileiro Seixas', 'Fuzileiro Boto', 'Marinheiro Calado'], cinzas: ['Fagulha', 'Carvão', 'Dente Queimado', 'Brasa Fria', 'Tição', 'Fumaça', 'Borralho'] };
const CAPS = { mercante: { L: ['Capitão Belisário', 'Capitão Teodósio', 'Capitão Aristides', 'Mestre Fortunato'], c: ['mercador', 'a', 'h1', 'fino', 52, 'capitão mercante'] }, pesca: { L: ['Mestre Jerônimo'], c: ['pescador', 'b', 'h5', 'pescador', 55, 'mestre de pesca'] }, marinha: { L: ['Capitão de Aguilar', 'Capitão Sotomaior', 'Capitão Valadares'], c: ['nobre', 'b', 'h1', 'fino', 47, 'capitão da Marinha Real'] }, cinzas: { L: ['Mão-de-Cinza', 'Capitão Fuligem', 'Rói-Osso'], c: ['pescador', 'c', 'h2', 'pescador', 45, 'capitão dos Cinzas'] } };
const QUANTOS = { mercante: { chalupa: [3, 1], bergantim: [5, 3], galeao: [7, 4] }, pesca: { chalupa: [2, 0], bergantim: [3, 0], galeao: [3, 0] }, marinha: { chalupa: [3, 3], bergantim: [5, 5], galeao: [7, 7] }, cinzas: { chalupa: [3, 3], bergantim: [5, 5], galeao: [7, 7] } };
/** os seus: saem do porão quando os ganchos voam */
const MEUS = [['Sardinha', 'estivador', 'b', 'h3', 'moco', 26, ['#5b3a2a', '#8a7a58', '#8d1f1c']], ['Fateixa', 'pescador', 'c', 'h5', 'pescador', 39, ['#3a4a3c', '#7d6a4c', '#a33a20']], ['Meia-Lua', 'estivador', 'c', 'h5', 'bobo', 31, ['#7a2b22', '#4a4038', '#c9a24a']]], QTOS_MEUS = { galeao: 3, bergantim: 2, chalupa: 1 };
/** a voz gravada de cada capitão */
const TIMBRE = { mercante: 'belisario', pesca: 'jeronimo', marinha: 'aguilar', cinzas: 'fuligem' };
/** um dos seus homens, o que está mais perto de você, diz uma frase */
function dizMeu(k, longe = 16, quem = null) { let m = quem, md = longe; if (!m) for (const e of nossos()) if (e.timbre && !e.vencido && (e.d || 0) + (e === ultimo ? 4 : 0) < md) { md = (e.d || 0) + (e === ultimo ? 4 : 0); m = e; } if (m && m.timbre) { ultimo = m; fala(m, m.timbre, k, { longe: longe + 6 }); } }
let ultimo = null, fio = 0;
function embarca(n) {
  comecaTropa(n); if (!n.saq) n.saq = { chave: false, falou: false, tudo: false, aberto: false, ouro: ouroDe(n), carga: cargaDe(n.tipo, n.id), total: 0, levou: 0, crime: 0, pavio: 0, vencido: false }; S.n = n; S.q = n.saq; S.volta = null; if (!S.q.total) S.q.total = S.q.carga.length; trazVozes(); const tp = QUANTOS[n.tipo] ? n.tipo : 'mercante', [q0, luta] = QUANTOS[tp][n.id], q = LEVE ? min(q0, 5) : q0, L = LUGAR[n.id], G = tp === 'marinha' ? FARDADOS : MAR_, N = NOME[tp], c0 = floor(random() * 3), C = CAPS[tp], fz = cl(floor(nivelMeu() / 3), 0, 3); let s = fio++;
  { const [k, x, y, z, dir] = L[0], [corpo, variante, pele, voz, idade, oficio] = C.c; void k; TROPA.cap = poeMarujo({ nome: C.L[s % C.L.length], timbre: TIMBRE[tp], corpo, variante, pele, voz, idade, oficio, genio: 'o', cores: tp === 'mercante' ? ['#6a3b2a', '', '#b58a3a'] : COR[tp], lado: 'deles', nav: 'dele', p: V3(x, y, z + (n.id === 'chalupa' ? .9 : .8)), dir, cap: true, luta: luta >= q0, nivel: (tp === 'cinzas' ? 6 : 5) + fz, fraca: 1.15 }); }
  for (let i = 1; i < q; i++) { const [k, x, y, z, dir] = L[1 + (i - 1) % (L.length - 1)], [corpo, variante, pele, voz, idade, oficio] = G[(i - 1 + (tp === 'marinha' ? 0 : c0)) % G.length], b = luta >= q0 || i <= luta; void k; const e = poeMarujo({ nome: N[(i - 1 + (tp === 'marinha' ? 0 : c0)) % N.length], corpo, variante, pele, voz, idade, oficio: tp === 'cinzas' ? 'pirata dos Cinzas' : oficio, genio: b ? 'b' : 'm', cores: COR[tp] || [], lado: 'deles', nav: 'dele', p: V3(x - sign(x) * (abs(x) > 2 ? .35 : 0), y, z), dir, luta: b && idade < 60, nivel: max(1, (tp === 'mercante' ? 1 : tp === 'marinha' ? 3 : 3) + (i % 3 === 0 ? 1 : 0) + fz), fraca: tp === 'mercante' ? .78 : .74 }); if (!e) break; }
  if (deles().length && !deles().some((e) => e.luta_) && n.paz === false) deles()[0].luta_ = true; S.pilha = new Pilha(PRESA.g, ESCOTILHA[n.id], { rumo: () => n.dir, base: n.g, cabem: LEVE ? 8 : 20 }); S.polvora = new Polvora(PRESA.g, PAIOL[n.id], { rumo: () => n.dir, base: n.g }); empilha();
}
/** a carga fica à vista em cima da escotilha: nos mercantes desde o começo; nos navios de guerra, depois que o capitão manda abrir o porão */
const ESCOTILHA = { galeao: [0, 4.15, 3.30, 0, 3, 5], bergantim: [0, 2.73, 2.20, 0, 3, 3], chalupa: [0, 2.31, 2.20, 0, 3, 3] };
function empilha() { const q = S.q; if (S.pilha && q) S.pilha.poe(q.tudo || /^(mercante|pesca)$/.test(S.n.tipo) ? q.carga.map((k) => MERC[k].c) : []); }
ABORDA.mais.push(() => S.pilha && S.pilha.corpo, () => S.polvora && S.polvora.corpo);
/** onde fica a pólvora em cada navio: um canto do convés fora do caminho da tripulação */
const PAIOL = { galeao: [-1.18, 3.87, -1.35, -PI / 2, -1], bergantim: [-.75, 2.81, 5.70, PI, 1], chalupa: [.62, 2.15, -3.15, PI, -1] };
/** os seus piratas aparecem fora da vista e correm para a borda */
function chamaMeus() {
  const L = ABORDA.pares, q = min(QTOS_MEUS[NAVIO.id] || 2, LEVE ? 2 : 3); if (!L) return; for (let i = 0; i < q; i++) { const [nome, corpo, variante, pele, voz, idade, cores] = MEUS[i], p = escondido('meu', 3); if (!p) return; const e = poeMarujo({ nome, timbre: ['sardinha', 'fateixa', 'meialua'][i], corpo, variante, pele, voz, idade, oficio: 'da sua tripulação', genio: 'a', cores, lado: 'nosso', nav: 'meu', p, dir: 0, luta: true, nivel: 3 + cl(floor(nivelMeu() / 3), 0, 3), fraca: 1.5 }); if (!e) return; e.ordemN = i; e.est = 'junto'; e.via = L.length - 1; e.saca(true);
    const a = L[L.length - 1][0], s = ABORDA.s, x = s * (a[3] - 1.7 - (i > 1 ? .9 : 0)), z = a[0] + (i % 2 ? -1 : 1) * (.55 + .2 * i); e.vaiNav('meu', V3(x, a[4], z), { corre: true, fim: (m) => { m.vira = NAVIO.dir + s * PI / 2; m.gesto('viva', { ate: 2, cima: true }); } }); }
}
/** quanto ouro há no cofre do capitão */
const ouroDe = (n) => round(sorte(...{ chalupa: [40, 80], bergantim: [90, 160], galeao: [180, 300] }[n.id]) * (n.tipo === 'marinha' ? 1.3 : n.tipo === 'cinzas' ? 1.5 : n.tipo === 'pesca' ? .25 : 1));
ABORDA.ao.push((e, n) => { if (!n || TROPA.n !== n) return; if (e === 'voo') { if (S.q && S.q.vencido) return; fase('alerta'); chamaMeus(); esperaT.push([.5, () => dizMeu('gancho', 40)], [2.6, () => { const c = TROPA.cap; if (c && TROPA.fase === 'alerta') fala(c, c.timbre, 'alarme', { longe: 44 }); }]); } else if (e === 'preso') { if (S.q && S.q.vencido) { fase('ganha'); chamaMeus(); } else { fase('luta'); esperaT.push([.4, () => dizMeu('cima', 26)]); } } else if (e === 'solta' || e === '') { espera(45); for (const m of nossos()) desce(m); if (e === '' && TROPA.fase === 'luta') fase('alerta'); } });
TROPA.ao.push((k, e) => {
  if (k === 'caiu' && e.lado === 'deles') { const r = deles().filter(apto).length; if (r) aviso(um([`${e.nome} largou a arma.`, `${e.nome} se rendeu.`]), () => TROPA.fase === 'luta'); }
  else if (k === 'fase' && e === 'ganha' && !S.q.vencido) { S.q.vencido = true; experiencia(24 + 8 * deles().length); feito('abordagens'); salvaPerfil(); for (const m of deles()) if (m.est !== 'rendido' && !(m.luta && m.luta.vida <= 0)) rende(m); for (const m of nossos()) { m.est = 'livre'; m.vencido = false; if (random() < .8) m.gesto('viva', { ate: 2.1, cima: true }); } JOG.som('vitoria'); alerta('O navio é seu!'); esperaT.push([1.1, () => dizMeu('vence', 24)]); { const q = S.q; aviso(TROPA.cap ? 'Fale com o capitão deles: é ele quem tem a chave do cofre.' : 'O cofre fica na popa, junto do leme.', () => S.q === q && !q.falou); } if (!TROPA.cap) S.q.chave = true; }
});

// ---------------------------------------------------------------- a conversa com o capitão
const cobra = (q) => { const S_ = S.q, d = q - S_.crime; if (d > 0) { S_.crime = q; comete(d); } };
function falaCap() {
  const c = TROPA.cap, n = S.n, q = S.q, tp = TIMBRE[n.tipo] ? n.tipo : 'mercante', ruim = tp === 'cinzas', lei = tp === 'marinha', C1 = lei ? CRIME.marinha : tp === 'pesca' ? CRIME.pesca : CRIME.saque + 10 * (n.id === 'galeao' ? 2 : 1), C2 = round(C1 * .4), nc = q.carga.length, livre = PORAO.livre();
  const V = c.timbre, diz = (k, i = 0) => ({ fala: frases(V, k)[i], voz: `#${k}:${i}` }), qual = q.qual ?? (q.qual = floor(random() * frases(V, 'rende').length));
  const chave = (k) => ({ ...diz(k), op: [{ t: 'Pegar a chave do cofre', nota: 'O cofre fica junto do leme, na popa.', faz: () => { q.chave = true; q.falou = true; JOG.som('chave'); relaxa(); return sai(); } }] });
  const tudo = () => { q.tudo = true; if (!ruim) cobra(C1); return q.chave ? (q.falou = true, relaxa(), { ...diz('levem'), op: [{ t: 'Homens, ao porão!', faz: sai }] }) : chave('tudo'); };
  const ini = () => ({ ouro: true, ...(q.falou ? diz('ja', q.tudo ? 0 : 1) : diz('rende', qual)), op: [
    !q.tudo && nc > 0 && { t: tp === 'pesca' ? 'Quero o peixe' : q.falou ? 'Quero a carga também' : 'Quero o ouro e a carga', nota: livre < 1 ? 'O seu porão está cheio: venda a carga na cidade antes.' : ruim ? `A sua tripulação leva ${nc} volumes para o seu porão. Roubar dos Cinzas não é crime.` : `A sua tripulação leva ${nc} volumes para o seu porão. A recompensa pela sua cabeça sobe.`, faz: tudo },
    !q.falou && { t: tp === 'pesca' ? 'Só o dinheiro da bolsa' : 'Só o ouro do cofre', nota: ruim ? 'A carga fica com eles.' : 'A carga fica com eles, e o crime é menor.', faz: () => { if (!ruim) cobra(C2); return chave('ouro'); } },
    !q.falou && lei && recompensa() >= 10 && { t: 'Rasgue o cartaz com o meu rosto', nota: 'O navio vai embora inteiro, e metade da sua recompensa some do registro.', faz: () => { q.falou = q.paz = true; perdoa(recompensa() / 2); relaxa(); aviso('O capitão riscou o seu nome no livro de bordo.'); return { ...diz('paz'), op: [{ t: 'Boa viagem, capitão', faz: sai }] }; } },
    !q.falou && !ruim && !lei && { t: 'Podem ir em paz', nota: 'Você não leva nada, e a história corre os portos.', faz: () => { q.falou = q.paz = true; relaxa(); feito('perdoou'); experiencia(20); salvaPerfil(); const g = tp === 'pesca' ? 0 : round(sorte(12, 26)); if (g) { ganha(pirata(), g); JOG.som('moedas'); avisaJa(`O capitão agradeceu: +${g} moedas de ouro`); } return { ...diz('paz'), op: [{ t: 'Bons ventos', faz: sai }] }; } },
    ruim && { t: 'Onde está o seu capitão?', faz: () => ({ ...diz('onde', (q.onde = ((q.onde ?? floor(random() * 3)) + 1) % 3)), op: [{ t: 'Voltar ao assunto', faz: ini }, { t: 'Sair', faz: sai }] }) },
    { t: q.falou ? 'Nada. Fique quieto aí' : 'Espere aí', faz: sai }] });
  conversa(c, { nome: c.nome, oficio: c.oficio, inicio: ini });
}
/** depois do acordo, os rendidos baixam as mãos */
const relaxa = () => { for (const m of deles()) if (m.est === 'rendido' && m !== TROPA.cap && !m.luta) m.faz(um(['nada', 'nada', 'descansa', 'ofega'])); esperaT.push([.7, () => { const c = TROPA.cap; if (c && c.est === 'rendido' && !c.luta) c.faz('nada'); }]); };

// ---------------------------------------------------------------- o cofre
function abreCofre() {
  const A = PRESA.arca, q = S.q, J = JOG; if (!A || q.aberto) return; if (!q.chave) { JOG.som('trancado'); avisaJa(TROPA.fase === 'ganha' ? 'Trancado. A chave está com o capitão deles.' : 'Trancado! Primeiro, vença a tripulação.'); return; } q.aberto = true; const p = lugarDoCofre(V3()); J.yaw = atan2(p.x - J.p.x, p.z - J.p.z); J.v.set(0, 0, 0); let f = 0;
  age('interage', { trava: true, leva: true, de: .2, ate: 1.9, ritmo: 1.05, quadro: (t) => { if (f === 0 && t > .55) { f = 1; A.abre = true; A.moedas.visible = true; J.som('bau', lugarDoCofre(p)); } if (f === 1 && t > 1.25) { f = 2; pagaCofre(); } }, fim: () => { if (f < 2) { A.abre = true; pagaCofre(); } } });
}
const lugarDoCofre = (o) => o.copy(PRESA.arca.p).applyMatrix4(S.n.g.matrixWorld);
function pagaCofre() {
  const q = S.q, p = lugarDoCofre(V3()), g = q.ouro; if (q.pago) return; q.pago = true; ganha(pirata(), g); feito('saques'); salvaPerfil(); JOG.som('moedas', p); avisaJa(`O cofre do ${S.n.nome}: +${num(g)} moedas de ouro`); for (let i = 0; i < 16; i++) solta(FAISCA, p.x + (random() - .5) * .6, p.y + .62, p.z + (random() - .5) * .35, (random() - .5) * 1.1, 1 + random() * 1.7, (random() - .5) * 1.1, .5 + random() * .5, .016 + random() * .016, { grav: 4.5, ar: .6 });
  esperaT.push([.9, () => dizMeu('cofre', 15)], [2.2, () => { const A = PRESA.arca; if (A) { A.vazia = true; A.moedas.visible = false; } if (!q.tudo && q.carga.length && !q.paz) aviso('Se quiser a carga também, fale com o capitão. Para ir embora, solte os arpéus no seu navio.'); }]);
}

// ---------------------------------------------------------------- a carga: do porão deles para o seu
/** onde se fica para mexer no porão: [x, altura, z, para onde olha] */
const BOCA = { galeao: [0, 3.87, 1.25, 0], bergantim: [1.10, 2.82, 2.05, -PI / 2], chalupa: [0, 2.10, .95, 0] };
const boca = (id, k) => { const [x, y, z, d] = BOCA[id], a = [0, .72, -.72, 1.3][k % 4]; return V3(x + a * cos(d), y, z - a * sin(d) * .8); };
const vagas = () => PORAO.livre() - nossos().reduce((a, m) => a + (m.carga_ ? m.carga_.length : 0), 0) - (S.minha ? 1 : 0);
/** o próximo serviço de um dos seus homens */
function servico(m) {
  const q = S.q; if (!q || m.carga_ || m.est === 'desce') return; if (S.volta || S.q.pavio || !q.tudo || !q.carga.length || vagas() <= 0) { if (m.est !== 'folga') { m.est = 'folga'; m.vira = null; } return; } m.est = 'leva'; m.saca(false);
  if (!m.vaiNav('dele', boca(S.n.id, m.ordemN), { v: 1.9, perto: .3, fim: pegaCarga })) m.est = 'folga';
}
function pegaCarga(m) {
  const q = S.q; if (!q || m.nav !== 'dele') return; m.vira = S.n.dir + BOCA[S.n.id][3]; m.gesto('pega', { ate: 1.5 }); esperaT.push([.95, () => { if (S.q !== q || m.est !== 'leva' || !TROPA.L.includes(m)) return; const c = max(0, min(2, vagas(), q.carga.length)); if (!c) { m.est = 'folga'; return; } const k = q.carga[0], L = [q.carga.shift()]; if (c > 1 && q.carga[0] === k) L.push(q.carga.shift()); m.carga_ = L; m.leva2(MERC[k].c); JOG.som('carga', m.p, MERC[k].c); if (random() < (q.disseLeva ? .22 : 1)) { q.disseLeva = true; dizMeu('leva', 13, (m.d || 0) < 13 ? m : null); } esperaT.push([.55, () => entrega(m)]); }]);
}
function entrega(m) { if (!m.carga_ || !TROPA.L.includes(m)) return; if (!m.vaiNav('meu', boca(NAVIO.id, m.ordemN), { v: 1.45, perto: .35, fim: guardaCarga })) guardaCarga(m); }
function guardaCarga(m) { m.vira = NAVIO.dir + BOCA[NAVIO.id][3]; m.gesto('pega', { ate: 1.4 }); esperaT.push([.6, () => { recebe(m); esperaT.push([.5, () => { if (TROPA.L.includes(m) && !S.volta) servico(m); }]); }]); }
function recebe(m) { const L = m.carga_; if (!L) return; m.carga_ = null; if (m.leva2) m.leva2(null); poeNoPorao(L); JOG.som('carga', m.p, MERC[L[0]].c); }
function poeNoPorao(L) { const q = S.q; for (const k of L) if (PORAO.poe(k)) { if (q) q.levou++; feito('volumes'); } if (q && !q.disse && !q.carga.length && !nossos().some((m) => m.carga_)) { q.disse = true; avisaJa(`Tudo a bordo: ${q.levou} volumes no porão, que valem perto de ${num(PORAO.valor())} moedas na cidade.`); esperaT.push([.8, () => dizMeu('pronto', 24)]); salvaPerfil(); } else if (q && !q.cheio && PORAO.livre() <= 0) { q.cheio = true; avisaJa('O porão está cheio! Venda a carga na cidade.'); esperaT.push([.8, () => dizMeu('cheio', 24)]); salvaPerfil(); } }
/** o jogador também carrega: pega na pilha deles, atravessa as pranchas e guarda no seu porão */
function pegoEu() { const q = S.q, k = q.carga.shift(); if (!k) return; S.minha = k; if (!pegaVolume(MERC[k].c)) { S.minha = ''; q.carga.unshift(k); return; } if (!q.dica) { q.dica = true; avisaJa(`${conta(k, 1)}. Leve pelas pranchas até a escotilha do seu navio.`); } }
function devolvo() { const k = S.minha; S.minha = ''; if (!k) return; if (JOG.modo === 'nado') avisaJa('A carga foi para o fundo do mar.'); else if (S.q && naPresa()) S.q.carga.unshift(k); else poeNoPorao([k]); }
CARREGA.acao = { txt: 'Pôr a carga no chão', faz: () => baixaVolume(devolvo) }; CARREGA.larga = () => { soltaVolume(); if (S.minha) JOG.som('carga', JOG.p, MERC[S.minha].c); devolvo(); };
/** some pela escotilha do seu navio */
function desce(m) { if (m.est === 'desce') return; m.est = 'desce'; recebe(m); if (m.luta) { m.luta.aoFim = () => {}; m.luta.acaba('troca'); } m.saca(false); const fim = () => { m.gesto('pega', { ate: 1.4 }); esperaT.push([.9, () => tiraMarujo(m)]); }; if (m.nav !== 'meu' || m.sobre || !m.vaiNav('meu', boca(NAVIO.id, m.ordemN), { v: 1.8, perto: .4, fim })) tiraMarujo(m); }

// ---------------------------------------------------------------- ir embora
/** chama os homens de volta e, com todos no convés, faz f */
export function recolhe(f) {
  if (S.volta) return; S.volta = { t: 0, f }; if (nossos().some((m) => m.nav === 'dele' || m.sobre)) { alerta('Todos de volta ao navio!'); if (!S.q || !S.q.pavio) dizMeu('volta', 30); } let i = 0; for (const m of nossos()) { if (m.luta) { m.luta.aoFim = () => {}; m.luta.acaba('troca'); } m.est = 'volta'; const p = boca(NAVIO.id, i++); if (m.nav === 'dele' || m.sobre) { if (!m.vaiNav('meu', p, { corre: !m.carga_, v: 1.7, perto: .5, fim: recebe })) m.perdido = true; } else { if (m.cam2 && m.alvoN === 'dele') m.para2(); recebe(m); } }
}
/** a ação de soltar os arpéus: na borda do seu navio e nas ordens da tripulação */
export function soltaTudo() { if (ABORDA.est === 'puxa' || ABORDA.est === 'voo') { soltaArpeus(); return; } if (ABORDA.est !== 'preso' || S.volta) return; if (naPresa()) { avisaJa('Volte primeiro para o seu navio.'); return; } recolhe(() => { const n = ABORDA.n; if (n) n.aoSoltar = () => { if (n.est === 'parado' && S.q !== null) n.solto = 1; }; soltaArpeus(); avisaJa('Arpéus soltos. O mar é seu, capitão.'); }); }
/** nada mais a fazer no outro navio: a ação do leme vira soltar os arpéus */
ABORDA.acabou = () => { const q = S.q; return !!S.n && !!q && TROPA.fase === 'ganha' && !S.volta && (q.paz || q.falou && q.pago && (!q.tudo || !q.carga.length && !nossos().some((m) => m.carga_))); };
LEVA.soltar = soltaTudo;
/** o primeiro toque só pergunta: ninguém afunda um navio sem querer */
let certeza = 0; const PAVIO = 'Acender o pavio e afundar o navio';
function querPavio() { if (U.uT.value < certeza) { certeza = 0; acendePavio(); return; } certeza = U.uT.value + 5; JOG.som('trancado'); avisaJa(S.q.carga.length || !S.q.pago ? 'O navio vai para o fundo com tudo o que ficou nele. Para acender mesmo, aperte outra vez.' : 'O navio vai para o fundo. Para acender mesmo, aperte outra vez.'); }
function acendePavio() {
  const q = S.q; if (q.pavio) return; q.pavio = 26; const p = PV; if (S.polvora) esperaT.push([.55, () => S.polvora && S.polvora.pavio.acende()]); JOG.yaw = atan2(p.x - JOG.p.x, p.z - JOG.p.z); age('interage', { trava: true, leva: true, de: .2, ate: 1.5, ritmo: 1.3 }); alerta('O pavio está aceso!'); avisaJa('Volte para o seu navio antes que o paiol exploda.'); JOG.som('pavio', p); esperaT.push([.6, () => dizMeu('pavio', 40)]); for (const m of deles()) { if (m.luta) m.luta.acaba('troca'); jogaAoMar(m); } recolhe(() => {});
}
function explode() {
  const n = S.n, q = S.q, eu = naPresa(); q.pavio = 0; q.fim = true; const g = n.g.position; if (S.polvora) { const p = S.polvora.boca.clone().applyMatrix4(n.g.matrixWorld); S.polvora.tira(); S.polvora = null; estoura(p, 5, { dano: false, tabua: 1 }); } if (eu) { const x = JOG.p.x - g.x, z = JOG.p.z - g.z, l = hypot(x, z) || 1; JOG.corpo = null; JOG.noChao = false; JOG.modo = 'chao'; JOG.p.y += .4; empurraY(8.5); JOG.v.set(x / l * 6, 0, z / l * 6); VIDA.v = max(.12, VIDA.v - .45); VIDA.t = 6; aviso('O paiol explodiu com você a bordo!'); } soltaArpeus(true); if (n.tipo !== 'cinzas') q.crime = 0; afunda(n, EU); CAM.tremor = max(CAM.tremor || 0, 1);
}

// ---------------------------------------------------------------- perder a luta
PALCO.queda = (acorda) => {
  if (!S.n || !TROPA.n || !ABORDA.est || !PALCO.cortina) return false; const n = S.n; PALCO.cortina(async () => { acorda(); soltaArpeus(true); const p = pirata(), q = min(round(p.ouro * .08), 40); p.ouro -= q; salvaPerfil(); if (S.noConves) S.noConves(); n.solto = 1; for (const m of nossos()) tiraMarujo(m); aviso(q ? `Os seus homens carregaram você de volta. Eles ficaram com ${q} moedas do seu bolso.` : 'Os seus homens carregaram você de volta ao navio.'); }, 'A tripulação deles foi mais forte desta vez'); return true;
};

// ---------------------------------------------------------------- o que dá para fazer, e a placa na tela
let pavio = null; const AC = [], PM = V3(), PC = V3(), PB = V3(), PS_ = V3(), PF = V3(), PV = V3();
function acoes() {
  if (AC.length) return; const ok = () => !!S.n && !!S.q && !S.q.pavio && TROPA.n === S.n, ganhou = () => ok() && TROPA.fase === 'ganha';
  AC.push(poeAcaoLivre({ p: PC, r: 2.1, alt: 1.3, txt: 'Falar com o capitão', pode: () => ganhou() && !!TROPA.cap && TROPA.cap.est === 'rendido' && !TROPA.cap.luta && !S.volta && !(S.q.falou && (S.q.tudo || S.q.paz || !S.q.carga.length)), faz: falaCap }),
    poeAcaoLivre({ p: PF, r: 1.8, alt: 1.3, txt: 'Levar um volume nos braços', pode: () => ganhou() && S.q.tudo && S.q.carga.length > 0 && !S.volta && !S.minha && vagas() > 0 && naPresa(), faz: pegoEu }), poeAcaoLivre({ p: PM, r: 1.9, alt: 1.3, carga: true, txt: 'Guardar no porão', pode: () => !!S.minha && JOG.aBordo, faz: () => baixaVolume(() => { const k = S.minha; S.minha = ''; if (k) poeNoPorao([k]); }) }),
    poeAcaoLivre({ p: PB, r: 1.75, alt: 1.3, txt: 'Abrir o cofre', pode: () => ok() && !!PRESA.arca && !S.q.aberto && !S.q.paz, faz: abreCofre }),
    pavio = poeAcaoLivre({ p: PV, r: 1.45, alt: 1.2, txt: PAVIO, pode: () => ganhou() && S.q.falou && !S.q.paz && !S.volta && JOG.corpo && JOG.corpo.nome === 'presa', faz: querPavio }),
    poeAcaoLivre({ p: PS_, r: 1.25, alt: 1.2, longe: .3, txt: 'Soltar os arpéus', pode: () => !!S.n && ABORDA.est === 'preso' && !S.volta && JOG.aBordo, faz: soltaTudo }));
}
const esperaT = []; let placa = null, dito = '', tDito = 0;
function quadro(txt) { if (txt === dito) return; dito = txt; if (!placa) { const hud = document.getElementById('lado'); if (!hud) return; hud.append(placa = h('div', { id: 'saque', role: 'status', hidden: true }, ico('sabres'), h('span'))); } placa.hidden = !txt; if (txt) placa.lastChild.textContent = txt; }
function oQueDizer() {
  const q = S.q; if (!S.n || !q || !ABORDA.est) return ''; if (q.pavio) return `Pavio: ${ceil(q.pavio)}`; if (TROPA.fase === 'luta') { const r = deles().filter(apto).length; return r ? `${r} ${r > 1 ? 'defensores' : 'defensor'} no convés` : ''; }
  if (TROPA.fase !== 'ganha') return ''; if (!q.falou) return 'Fale com o capitão'; const nc = q.carga.length + nossos().reduce((a, m) => a + (m.carga_ ? m.carga_.length : 0), 0) + (S.minha ? 1 : 0); if (q.tudo && nc) return `Carga ${q.levou} de ${q.levou + nc}${PORAO.livre() < nc ? ` · só cabem ${PORAO.livre()}` : ''}`; if (!q.aberto && q.chave) return 'Abra o cofre'; return q.tudo && !q.fim ? `Porão: ${PORAO.total()} de ${PORAO.cabem()}` : '';
}
export function limpaSaque() { for (const m of nossos()) if (m.carga_) recebe(m); tiraTropa(); S.n = null; S.q = null; S.volta = null; if (S.minha) { const k = S.minha; S.minha = ''; soltaVolume(); if (JOG.modo !== 'nado') PORAO.poe(k); } if (S.pilha) { S.pilha.tira(); S.pilha = null; } if (S.polvora) { S.polvora.tira(); S.polvora = null; } esperaT.length = 0; levaVozes(); quadro(''); for (const a of AC) tiraAcao(a); AC.length = 0; }
/** a cada quadro, depois do jogador */
export function atualizaSaque(dt, joga) {
  const n = PRESA.n && PRESA.n.presa && !PRESA.n.fora ? PRESA.n : null; if (n !== TROPA.n) { if (TROPA.n) limpaSaque(); if (n && n.est !== 'afunda') { embarca(n); acoes(); } } if (!TROPA.n) return; atualizaTropa(dt, joga); const q = S.q; if (!q) return;
  for (let i = esperaT.length - 1; i >= 0; i--) if ((esperaT[i][0] -= dt) <= 0) { const f = esperaT[i][1]; esperaT.splice(i, 1); f(); }
  const M = S.n.g.matrixWorld; if (TROPA.cap) PC.copy(TROPA.cap.p); if (PRESA.arca) { const A = PRESA.arca; PB.set(A.p.x + sin(A.ry) * .5, A.p.y, A.p.z + cos(A.ry) * .5).applyMatrix4(M); } { const [x, y, z] = BOCA[S.n.id]; PF.set(x, y, z).applyMatrix4(M); if (S.polvora) PV.copy(S.polvora.p).applyMatrix4(M); } if (NAVIO.id) { const [x, y, z] = BOCA[NAVIO.id]; PM.set(x, y, z).applyMatrix4(NAVIO.g.matrixWorld); }
  if (ABORDA.pares && ABORDA.est) { const a = ABORDA.pares[0][0], b = (ABORDA.pares[1] || [])[0], z = b ? (a[0] + b[0]) / 2 : a[0] + 1.4; PS_.set(ABORDA.s * (a[3] - .75), a[4], z).applyMatrix4(NAVIO.g.matrixWorld); }
  if (S.volta) { const v = S.volta; v.t += dt; const fora = nossos().filter((m) => m.est === 'volta' && (m.nav === 'dele' || m.sobre) && !m.perdido); if (!fora.length || v.t > 17) { for (const m of nossos()) if (m.nav === 'dele' || m.sobre) { recebe(m); tiraMarujo(m); } const f = v.f; S.volta = null; for (const m of nossos()) if (m.est === 'volta') m.est = 'folga'; f(); } }
  else if (TROPA.fase === 'ganha' && ABORDA.est === 'preso' && !q.pavio) for (const m of nossos()) if ((m.tS = (m.tS || 0) - dt) < 0) { m.tS = .6; if (!m.luta && !m.cam2 && !m.carga_ && /^(livre|folga|viva|pronto)$/.test(m.est)) servico(m); }
  if (q.pavio) { const a = q.pavio; q.pavio = max(0, q.pavio - dt); if (S.polvora) S.polvora.pavio.passo(dt); if (ceil(a) !== ceil(q.pavio) && q.pavio < 6) JOG.som('tique', PV); if (a > 2.6 && q.pavio <= 2.6 && ABORDA.est === 'preso' && !naPresa()) soltaArpeus(); if (q.pavio <= 0) explode(); }
  if (pavio) pavio.txt = U.uT.value < certeza ? 'Sim, acender o pavio agora' : PAVIO;
  if ((tDito -= dt) < 0) { tDito = .25; empilha(); quadro(joga ? oQueDizer() : dito); }
}
