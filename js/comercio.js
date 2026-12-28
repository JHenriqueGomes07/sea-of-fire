// Vender o que veio no porão e gastar o que se ganhou: a balança do porto (o ver-o-peso), as lojas que compram o que usam, o beco que não pergunta nada,
// o frasco do boticário, o mapa do tesouro, o cofre do cambista e a estalagem. As páginas abrem dentro da conversa com quem mora na cidade (conversas.js).
import { THREE, V3 } from './nucleo.js';
import { LUGAR } from './mundo.js';
import { CID } from './cidadaos.js';
import { PASSOS, porta, diante, separa } from './oficios.js';
import { GESTO } from './jeitos.js';
import { BALANCA } from './cidade.js';
import { PORAO, MERC } from './porao.js';
import { volume, poeVolume, ALTURA, Pilha } from './carrega.js';
import { NAVIO, PORTO } from './navio.js';
import { JOG, chaoEm } from './jogador.js';
import { pirata, salvaPerfil, ganha, feito } from './perfil.js';
import { mundo, doMundo, guardaDoMundo, poeRumo } from './mundos.js';
import { ILHAS } from './mapa.js';
import { BAUS } from './tesouro.js';
import { procurado } from './crime.js';
import { HORA, defineHora } from './ceu.js';
import { VIDA } from './feras.js';
import { cura } from './comida.js';
import { PALCO } from './luta.js';
import { aviso } from './acoes.js';
import { mudaHora } from './interface.js';
import { MENU } from './menu.js';
import { PAPO, sai } from './papo.js';
import { toca } from './som.js';
import { PISTA, marcaPista as marca } from './pista.js';
import { um, sorte, visto } from './andar.js';
import { fato } from './conversas.js';
const { sin, cos, min, max, round, floor, hypot, random, PI } = Math, sim = (p) => random() < p, som = (n) => MENU.ao.som(n), num = (n) => floor(n).toLocaleString('pt-BR'), moedas = (n) => `${num(n)} ${n === 1 ? 'moeda' : 'moedas'}`;

// ---------------------------------------------------------------- quem compra o quê (1 = o preço certo)
const QUER = {
  'balanca:0': { tudo: 1 }, escuro: { tudo: .78 },
  'loja:52': { farinha: 1.6, acucar: 1.3 }, 'loja:64': { farinha: 1.6, acucar: 1.4 }, 'loja:9': { seda: 1.5, algodao: 1.5, anil: 1.2 }, 'loja:57': { tinta: 1.5, algodao: 1.4, anil: 1.4 },
  'loja:10': { especiaria: 1.4, cacau: 1.3, acucar: 1.2 }, 'loja:74': { especiaria: 1.3, rum: 1.3, tabaco: 1.3 }, 'loja:21': { prata: 1.4 }, 'loja:23': { couro: 1.6 }, 'loja:14': { couro: 1.5, seda: 1.3 },
  'loja:11': { algodao: 1.5 }, 'loja:12': { anil: 1.4 }, 'loja:8': { prata: 1.2 }, taverneira: { rum: 1.4, vinho: 1.4, peixe: 1.3 }, 'banca:3': { peixe: 1.7 },
};
/** as lojas levam poucos volumes por dia; a balança do porto e o beco levam tudo */
const COTA = 6, DIA = 680, levou = new Map();
const cota = (e) => { const q = levou.get(e.cid); if (!q || CID.t - q.t > DIA) { levou.delete(e.cid); return COTA; } return max(0, COTA - q.n); };
const preco = (k, Q, meia) => max(1, round(MERC[k].v * (Q.tudo || Q[k]) * (meia ? .5 : 1)));
/** a venda é no porto: o navio tem que estar atracado, ou fundeado ali perto */
const noPorto = () => !!NAVIO.id && !!LUGAR.aqui && !!LUGAR.aqui.casa && hypot(NAVIO.x + 285, NAVIO.z - 72) < 260;
const FALA = {
  fecha: ['Negócio fechado. Os homens já vão levar para o armazém.', 'Boa mercadoria. Assim dá gosto de abrir a bolsa.'], tudo: 'Levo tudo! Hoje o meu armazém dorme rico.', pesa: 'Traga para a balança. Peso certo, preço certo.', carimbo: 'Engraçado. Este barril tem o meu carimbo. Quanto você quer por ele?',
  vazio: 'Porão vazio não me interessa. Volte quando o mar lhe der alguma coisa.', longe: 'E a carga, cadê? Encoste o navio no porto primeiro.', metade: 'Com a Marinha atrás de você, eu pago a metade. E olhe que estou sendo seu amigo.',
}, ESCURO = { fecha: ['Pago menos e esqueço mais depressa.', 'Bonito. Amanhã isto já tem outro nome.'], tudo: 'Tudo? Gosto de gente corajosa. Agora suma.', pesa: 'Aqui ninguém pergunta o peso. Nem de onde veio.', vazio: 'Mãos vazias, beco errado.', longe: 'Traga o navio para o porto. Promessa eu não compro.' };
const LOJISTA = { 23: 'Farinha! O forno já estava com fome.', 24: 'Farinha e açúcar? Hoje tem bolo nesta rua.', 10: 'Seda! Faz três meses que eu só corto algodão.', 25: 'Se o anil for bom, eu fico com tudo.', 11: 'Especiaria fresca! Metade dos meus remédios estava esperando por isso.', 26: 'O que arde na língua também cura. Deixe eu cheirar.', 20: 'Prata não sabe mentir. Deixe eu ver o brilho.', 12: 'Couro bom. Daqui saem vinte pares de sapato.', 21: 'Que macio! Isto dá luva de governador.', 15: 'Algodão dá pavio, pavio dá vela, vela dá luz. Eu compro.', 16: 'Anil dá tinta, e tinta dá documento. Eu aceito.', 92: 'Rum? Ponha atrás do balcão antes que alguém veja.', 3: 'Peixe salgado dura mais do que eu. Pode mandar.' };
/** a mercadoria que aparece na fala gravada de cada lojista: só diz aquilo se ela estiver mesmo no porão */
const DA_FALA = { 23: 'farinha', 24: 'farinha', 10: 'seda', 25: 'anil', 11: 'especiaria', 26: 'especiaria', 20: 'prata', 12: 'couro', 21: 'couro', 15: 'algodao', 16: 'anil', 92: 'rum', 3: 'peixe' };
const seg = (t) => '@' + (1 + t.length * .045).toFixed(1), diz = (fala, k = '') => ({ fala, voz: k + seg(fala) });
const quantas = (k, n) => `${n} ${MERC[k].u[n === 1 ? 0 : 1]}`, fem = (k) => /a$/.test(MERC[k].u[0]);
const lista = (L) => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1]);

/** a câmera sai do rosto e mostra o mercador e a balança juntos */
const _p = V3(), _a = V3(), naBalanca = (o, x, y, z) => { const b = BALANCA, s = sin(b.ry), c = cos(b.ry); return o.set(b.p.x + x * c + z * s, b.p.y + y, b.p.z - x * s + z * c); };
const vistaPeso = () => ({ p: naBalanca(_p, 2.7, 1.15, 6.6), a: naBalanca(_a, 3.05, -.5, -.35), f: 42 });

/** o mercador está no balcão, ao lado da balança? */
const naBal = (e) => !!BALANCA.L && hypot(e.p.x - BALANCA.p.x, e.p.z - BALANCA.p.z) < 7;

/** o que entra na conversa de quem compra carga */
export function vendas(e, ini) {
  const Q = QUER[e.posto + ':' + e.arg] || QUER[e.posto]; if (!Q) return []; const n = PORAO.total(), tem = Object.keys(PORAO.L).filter((k) => MERC[k] && Q[k]);
  if (Q.tudo) return [{ t: 'Vender a carga', nota: n ? `${n} ${n === 1 ? 'volume' : 'volumes'} no porão do seu navio.` : 'O porão do seu navio está vazio.', faz: () => balcao(e, ini, Q) }];
  return tem.length ? [{ t: 'Vender ' + lista(tem.map((k) => MERC[k].n.toLowerCase())), nota: 'Quem usa paga mais do que a balança do porto.', faz: () => balcao(e, ini, Q) }] : [];
}
function balcao(e, ini, Q, de) {
  const porto = Q.tudo === 1, T = porto ? FALA : ESCURO, meia = porto && procurado(), D = Object.entries(PORAO.L).filter(([k]) => MERC[k] && (Q.tudo || Q[k])).map(([k, n]) => ({ k, n, q: preco(k, Q, meia) })).sort((a, b) => b.n * b.q - a.n * a.q), nt = D.reduce((a, d) => a + d.n, 0), tot = D.reduce((a, d) => a + d.n * d.q, 0), cabe = Q.tudo ? 1e4 : cota(e), base = { ouro: true, volta: ini, vista: porto && naBal(e) ? vistaPeso : undefined };
  if (!nt) return { ...ini(), ...(Q.tudo ? diz(T.vazio, 'vazio') : diz('Do que você trouxe, nada me serve.')) }; if (!noPorto()) return { ...ini(), ...(Q.tudo ? diz(T.longe, 'longe') : diz('E a mercadoria? Traga o navio para o porto da cidade.')) };
  if (!Q.tudo && procurado()) return { ...ini(), ...diz('Com o seu rosto no cartaz? Aqui, não. Volte quando o seu nome estiver limpo.') }; if (!cabe) return { ...ini(), ...diz('Por hoje chega. Volte amanhã.') };
  if (!de) { const barril = D.find((d) => MERC[d.k].c === 'barrilete'), f = LOJISTA[e.cid], k = DA_FALA[e.cid]; de = !Q.tudo ? (f && PORAO.L[k] ? diz(f, 'quer') : diz('Isso me serve. Pago bem.')) : meia ? diz(T.metade, 'metade') : porto && barril && !e.mem.carimbo ? (e.mem.carimbo = 1, diz(T.carimbo, 'carimbo')) : diz(T.pesa, 'pesa'); }
  const opQ = (d) => { const tudo = min(d.n, cabe), q = (n, t) => ({ t, preco: n * d.q, faz: () => vende(e, ini, Q, [[d.k, n]]) }); return { ...base, volta: () => balcao(e, ini, Q, diz('O que mais?')), fala: `${fem(d.k) ? 'Quantas' : 'Quantos'} ${MERC[d.k].u[1]} de ${MERC[d.k].n.toLowerCase()}?`, voz: '@1.4', op: [q(1, fem(d.k) ? 'Uma' : 'Um'), tudo > 5 ? q(5, 'Cinco') : null, q(tudo, tudo < d.n ? `${fem(d.k) ? 'As' : 'Os'} ${tudo} que cabem hoje` : `${fem(d.k) ? 'Todas as' : 'Todos os'} ${tudo}`), { t: 'Voltar', faz: () => balcao(e, ini, Q, diz('O que mais?')) }] }; };
  return { ...base, ...de, op: [D.length > 1 && nt <= cabe ? { t: 'Vender tudo', nota: `${nt} volumes de uma vez.`, preco: tot, faz: () => vende(e, ini, Q, D.map((d) => [d.k, d.n])) } : null, ...D.map((d) => ({ t: MERC[d.k].n, nota: `${quantas(d.k, d.n)} no porão, ${moedas(d.q)} cada.`, preco: d.n * d.q, faz: () => (d.n === 1 ? vende(e, ini, Q, [[d.k, 1]]) : opQ(d)) })), { t: 'Voltar', faz: ini }] };
}
function vende(e, ini, Q, L) {
  const porto = Q.tudo === 1, T = porto ? FALA : ESCURO, meia = porto && procurado(), p = pirata(), V = []; let ouro = 0, n = 0; for (const [k, q] of L) { const v = PORAO.tira(k, q); if (!v) continue; ouro += v * preco(k, Q, meia); n += v; for (let i = 0; i < v; i++) V.push(MERC[k].c); }
  if (!n) return balcao(e, ini, Q); ganha(p, ouro); feito('vendas', n); salvaPerfil(); som('compra'); JOG.som('moedas', JOG.p); e.gesto(um(GESTO.fala), { ate: 2.2, cima: true }); e.mem.deu = 1;
  if (!Q.tudo) { const u = levou.get(e.cid), v = u && CID.t - u.t <= DIA ? u : { n: 0, t: CID.t }; v.n += n; levou.set(e.cid, v); } if (porto) { if (naBal(e)) { pesa(V); chama(n > 5 ? 3 : 2); } if (n > 3) fato('venda', e.p, 24, ['Chegou um navio cheio de saco. Eu contei. Deu muitos.', 'Um pirata vendeu carga ao Leopoldo, {quando}. Barato, pelo que dizem.', 'O Leopoldo comprou carga {quando}. Aposto que metade já tinha sido dele.']); }
  e.nVen = (e.nVen || 0) + 1; const resta = Object.keys(PORAO.L).some((k) => Q.tudo || Q[k]), i = e.nVen % 2, r = !Q.tudo ? diz(um(['Bom peso, bom cheiro. Fechado.', 'Com isso eu trabalho a semana toda.', e.mulher ? 'Mercadoria de primeira. Obrigada.' : 'Mercadoria de primeira. Obrigado.'])) : !PORAO.total() && n > 5 ? diz(T.tudo, 'tudo') : diz(T.fecha[i], i ? 'gosto' : 'fecha'); r.mais = ouro;
  if (resta && (Q.tudo || cota(e))) return balcao(e, ini, Q, r); return { ouro: true, volta: ini, vista: porto && naBal(e) ? vistaPeso : undefined, ...r, op: [{ t: 'Continuar a conversa', faz: ini }, { t: 'Até logo', faz: sai }] };
}

// ---------------------------------------------------------------- a balança: a carga cai no prato, a travessa balança e para no meio
const PESO = { L: [] }, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _u = V3(1, 1, 1);
/** põe no prato até dois volumes do que foi vendido; o resto vai para a pilha ao lado */
function pesa(V) { while (PESO.L.length) FRETE.L.unshift(tiraDoPrato()); const n = min(2, V.length), a = V.filter((c) => c === V[0]).slice(0, n); for (let i = 0; i < a.length; i++) { const o = volume(a[i]); o.visible = false; LUGAR.aqui.g.add(o); PESO.L.push({ o, c: a[i], x: a.length > 1 ? (i ? .175 : -.175) : 0, r: a[i] === 'saco' ? PI / 2 + sorte(-.1, .1) : a[i] === 'caixote' ? PI / 2 + sorte(-.05, .05) : random() * 6, h: .55 + i * .5, v: 0, t: i * .28 }); } FRETE.L = [...V.slice(a.length), ...FRETE.L].slice(0, 12); FRETE.t = 1.2; }
/** leva embora o último volume do prato; devolve qual era */
function tiraDoPrato() { const q = PESO.L.pop(); if (!q) return null; q.o.removeFromParent(); BALANCA.eq = PESO.L.length ? .035 : .15; BALANCA.va += .25; return q.c; }
CID.passo.push(function prato(dt) {
  if (!PESO.L.length || !BALANCA.L) return; for (const q of PESO.L) {
    if (q.t > 0) { q.t -= dt; continue; } q.o.visible = true; if (q.h > 0) { q.v += 9.8 * dt; q.h -= q.v * dt; if (q.h <= 0) { q.h = 0; BALANCA.va -= .75; BALANCA.eq = PESO.L.indexOf(q) ? -.012 : .03; naBalanca(_p, .95, -1.8, 0); JOG.som('carga', _p, q.c); toca('navio', 'range', { p: { x: _p.x, y: _p.y + 1.6, z: _p.z }, ref: 7, v: .6, t: 1.5, var: .1 }); } }
    _q.setFromEuler(_e.set(0, q.r, 0)); poeVolume(q.o, _m.compose(_p.set(q.x, ALTURA[q.c] / 2 + q.h, 0), _q, _u).premultiply(BALANCA.prato));
  }
});

// ---------------------------------------------------------------- o frete: os carregadores do porto levam para o armazém o que foi vendido
const FRETE = { L: [], monte: null, base: null, t: 0, com: new Map(), ta: 0 }, MONTE = [-297.6, 37.15, .14], { ir, faz, leva, f, gesto } = PASSOS;
const quer = (prato) => { let n = 0; for (const q of FRETE.com.values()) if (q.prato === prato) n++; return n; }, naPilha = () => max(0, FRETE.L.length - quer(false)), noPrato = () => (PAPO.on ? 0 : max(0, PESO.L.length - quer(true))) /* enquanto se vende, o que está no prato fica para ser visto */, falta = () => naPilha() + noPrato(), longe = (e) => hypot(e.p.x + 292, e.p.z - 38);
function mostraMonte() {
  const F = FRETE; if (!F.monte) { if (!F.L.length || !LUGAR.aqui || !LUGAR.aqui.casa) return; const [x, z] = MONTE, y = chaoEm(x, 2.1, z, .6, 1).y; F.base = new THREE.Group(); F.base.position.set(x, y, z); LUGAR.aqui.g.add(F.base); F.base.updateMatrixWorld(true); F.monte = new Pilha(F.base, [0, 0, 0, MONTE[2], 3, 2], { cabem: 12, rumo: () => 0 }); F.p = V3(x, y, z); }
  F.monte.poe(F.L); if (!F.L.length) { F.monte.tira(); F.base.removeFromParent(); F.monte = F.base = null; }
}
/** o carregador número n vai buscar um volume (no prato da balança ou na pilha) e leva para dentro da alfândega. null: não há nada para levar */
CID.frete = (e, n) => {
  if (falta() <= 0) return null; const F = FRETE; if (!F.p) F.p = V3(MONTE[0], 2.05, MONTE[1]); const prato = noPrato() > 0, A = diante(prato ? naBalanca(V3(), .95, -2.2, 0) : F.p, prato ? 1.0 : 1.05, prato ? 0 : [1.2, .3, 2.1, -.5][n % 4], prato ? .26 : .34), B = porta(2); F.com.set(e, { t: CID.t, prato }); e.lida = CID.t + 60;
  const pega = (m) => { F.com.delete(m); const c = prato ? tiraDoPrato() || F.L.shift() : F.L.shift() || tiraDoPrato(); mostraMonte(); if (c) { m.leva2(c); m.lida = CID.t + 60; } else { m.lida = 0; m.larga(); } };
  return [leva(null), ir(A, { perto: .3, corre: hypot(A.x - e.p.x, A.z - e.p.z) > 14 }), faz('nada', .25, { dir: A.dir }), gesto('pega', { cima: false }), faz('nada', 1.15), f(pega), faz('nada', .9), ir({ x: B.x + (n % 2 ? .5 : -.4), z: B.z + .2, y: B.y }, { perto: .5 }), gesto('pega', { cima: false }), faz('nada', 1), leva(null), f((m) => { m.lida = 0; }), faz('nada', [.3, 1.2])];
};
/** até n carregadores vêm trabalhar: quem está longe da vista chega pela porta da alfândega, um depois do outro */
function chama(n) {
  if (HORA.v > 1.6) return; const q = porta(2); let k = 0; for (const e of CID.L) if (e.posto === 'carga' && !e.dentro && longe(e) < 26) n--;
  for (const e of CID.L) { if (n <= 0) return; if (e.posto !== 'carga' || e.fuga || e.luta || e.conv || e.prosa || e.guiando || e.susto > 0 || FRETE.com.has(e) || (!e.dentro && (longe(e) < 26 || (e.tem && visto(e.p, 1.2))))) continue; n--; e.larga(); e.leva2(null); e.some(); e.p.set(q.x, q.y, q.z); e.yo = q.y; e.dir = q.dir; e.plano.push(faz('nada', .5 + 2.4 * k++), faz('nada', 200, { ate: () => falta() > 0 }), f((m) => { m.dentro = false; m.dir = q.dir; })); }
}
CID.passo.push(function frete(dt) {
  const F = FRETE; if (F.t > 0 && (F.t -= dt) <= 0) mostraMonte(); if ((F.ta -= dt) > 0) return; F.ta = 1.1; if (!PESO.L.length && !F.L.length) return;
  for (const [e, q] of F.com) if (e.fuga || e.luta || CID.t - q.t > 60) F.com.delete(e); if (PAPO.on || F.t > 0) return; /* a venda acabou: quem está por perto de mãos vazias vem ajudar */
  for (const e of CID.L) if (e.posto === 'carga' && falta() > 0 && !F.com.has(e) && !e.cg && !e.dentro && !e.fuga && !e.luta && !e.conv && !e.prosa && !e.guiando && !(e.susto > 0) && longe(e) < 50) { const L = CID.frete(e, +e.arg || 0); if (!L) break; e.larga(); e.plano.push(...L); }
  if (HORA.v > 1.6 && falta() > 0 && !CID.L.some((e) => e.posto === 'carga' && !e.dentro) && !visto(F.p || BALANCA.p, 3)) { while (PESO.L.length) tiraDoPrato(); F.L = []; mostraMonte(); }
});

// ---------------------------------------------------------------- chegou ao porto com carga: um aviso diz quem compra e a bússola mostra onde
let tC = 3, disse = false; CID.passo.push(function chegada(dt) {
  if ((tC -= dt) > 0) return; tC = 1; const n = PORAO.total(); if (!NAVIO.atracado || PORTO.k !== 1 || !n) { disse = false; return; } if (disse || PAPO.on || JOG.modo === 'leme') return; disse = true; const noite = HORA.v > 1.5, suja = procurado(), L = CID.por.Leopoldo, S = CID.por.Silvano; if (!L || !S) return;
  aviso(noite || suja ? 'O Silvano compra a sua carga sem perguntar nada. Procure no Beco Escuro.' : 'O Leopoldo compra a sua carga na balança do porto.', () => PORAO.total() > 0 && !PAPO.on); if (!PISTA.on) { if (noite || suja) marca(() => S.p, 'Silvano, no Beco Escuro'); else marca(() => BALANCA.p, 'a balança do porto'); }
});

// ---------------------------------------------------------------- gastar: garrafada, mapa do tesouro, cofre e estalagem
const naoTem = (ini, fala) => ({ ...ini(), ...diz(fala) }), paga = (p, q) => { p.ouro -= q; salvaPerfil(); som('compra'); };
/** a garrafada do Doutor Malaquias: ninguém sabe o que tem dentro, nem ele */
function garrafada(e, ini) {
  const p = pirata(); if (p.ouro < 6) return naoTem(ini, 'Milagre fiado não funciona. Já tentei.'); if (VIDA.v > .985 && !e.mem.saudavel) { e.mem.saudavel = 1; return naoTem(ini, 'Você está vendendo saúde. Volte doente que eu ajudo.'); } paga(p, 6); toca('gente', 'gole', { v: .8, atraso: .2 }); const r = random();
  if (r < .45) return { ...ini(), ...diz(`Sentiu? É a raiz trabalhando. Sua vida está em ${cura(.4)} de 100.`) }; if (r < .65) { cura(1); return { ...ini(), ...diz('Você ficou verde, depois azul, depois novo em folha. Eu nem sabia que ela fazia isso.') }; }
  if (r < .85) return { ...ini(), ...diz('Não sentiu nada? Então funcionou. O nada é o melhor sintoma.') }; return { ...ini(), ...diz('Soluço é normal. Se a sua sombra se mexer sozinha, volte aqui.') };
}
/** o mapa do Mestre Duarte: marca uma ilha com um baú que ninguém abriu. O baú do mapa guarda bem mais ouro */
export const MAPA_PRECO = 35;
const doMapa = () => { const m = mundo(), i = m ? m.mapa : MP.i; return Number.isInteger(i) && ILHAS[i] ? i : null; }, MP = { i: null, t: 0, disse: -1 };
function escolheIlha() {
  const ab = doMundo('baus'), N = { x: 0, z: 0 }, L = ILHAS.filter((q) => q.i > 0 && ![1, 3, 5].includes(q.i) && (q.F.pontos.bau || []).some((_, k) => !ab.includes(q.i * 8 + k))).map((q) => ({ q, d: hypot(q.x - N.x, q.z - N.z) })).filter((o) => o.d > 900 && o.d < 5200); return L.length ? um(L).q : null;
}
function mapaDoTesouro(e, ini) {
  const p = pirata(), i = doMapa(); if (i !== null) return { ...ini(), ...diz(`Você ainda não achou o baú de ${ILHAS[i].n}. Um mapa de cada vez, ou o papel fica com ciúme.`), op: [{ t: 'Marcar a ilha de novo', nota: 'Ela aparece na carta e na bússola.', faz: () => { poeRumo(i); return { ...ini(), ...diz('Pronto. Um X bem no meio. Eu gosto de X.') }; } }, { t: 'Voltar', faz: ini }] };
  if (p.ouro < MAPA_PRECO) return naoTem(ini, 'Papel, tinta e segredo custam caro. Junte mais moedas.'); const q = escolheIlha(); if (!q) return naoTem(ini, 'Hoje eu não tenho nenhum mapa em que eu mesmo acredite.'); paga(p, MAPA_PRECO); MP.i = q.i; guardaDoMundo('mapa', q.i); poeRumo(q.i); MP.disse = -1;
  return { ...ini(), ...diz('Este mapa só tem um defeito. Quem o desenhou não voltou para buscar o baú.', 'mapa'), op: [{ t: q.n, nota: `A ilha está marcada na carta e na bússola. Fica a ${num(round(hypot(q.x, q.z) / 100) * 100)} metros daqui.`, faz: ini }, { t: 'Até logo', faz: sai }] };
}
/** já na ilha do mapa: a bússola leva até o baú, e ele paga o prêmio de quem comprou o mapa */
let tM = 0;
export function atualizaMapaDoTesouro(dt, joga) {
  if (!joga || (tM -= dt) > 0) return; tM = .5; const i = doMapa(); if (i === null || !LUGAR.aqui || LUGAR.aqui.i !== i) return; const L = BAUS.filter((b) => b.lugar === LUGAR.aqui), ab = doMundo('baus'); if (!L.length) return; if (MP.alvo && MP.alvo.lugar === LUGAR.aqui && ab.includes(MP.alvo.id)) { const p = pirata(), q = 90 + floor(random() * 60); ganha(p, q); feito('mapas'); salvaPerfil(); JOG.som('moedas', MP.alvo.p); aviso(`O baú do mapa tinha um fundo falso: +${q} moedas de ouro!`); MP.alvo = MP.i = null; guardaDoMundo('mapa', null); PISTA.on = false; return; }
  if (!MP.alvo || MP.alvo.lugar !== LUGAR.aqui) MP.alvo = L.filter((b) => !ab.includes(b.id)).sort((a, b) => b.ouro - a.ouro)[0] || null; if (!MP.alvo) { MP.i = null; guardaDoMundo('mapa', null); return; } if (MP.disse !== i && JOG.modo === 'chao' && !JOG.aBordo) { MP.disse = i; aviso('O mapa diz que o baú está nesta ilha. Siga a bússola.'); const b = MP.alvo; marca(() => b.p, 'o baú do mapa'); }
}
/** o cofre do cambista: moeda guardada não se perde em derrota, naufrágio nem multa */
function cofre(e, ini, de) {
  const p = pirata(); p.cofre = max(0, floor(p.cofre || 0)); const poe = (n) => () => { p.ouro -= n; p.cofre += n; salvaPerfil(); som('compra'); return cofre(e, ini, diz('Contado, pesado e trancado. Durma em paz.', 'guardou')); }, tira = (n) => () => { p.cofre -= n; p.ouro += n; salvaPerfil(); som('compra'); return cofre(e, ini, diz('Aqui está, moeda por moeda. Conte você também.')); }, o = p.ouro, c = p.cofre;
  return { ouro: true, volta: ini, ...(de || diz('Moeda guardada comigo não afunda, não paga multa e não foge.', 'cofre')), op: [o >= 100 ? { t: 'Guardar metade', preco: floor(o / 2), faz: poe(floor(o / 2)) } : null, o > 0 ? { t: 'Guardar tudo', preco: o, faz: poe(o) } : null, c >= 100 ? { t: 'Tirar metade', nota: `No cofre: ${moedas(c)}.`, preco: floor(c / 2), faz: tira(floor(c / 2)) } : null, c > 0 ? { t: 'Tirar tudo', nota: `No cofre: ${moedas(c)}.`, preco: c, faz: tira(c) } : null, { t: 'Voltar', faz: ini }] };
}
/** rodada para a taverna inteira: quem ouve comemora, e a notícia corre */
function rodada(e, ini) {
  const p = pirata(); if (p.ouro < 14) return naoTem(ini, 'Rodada sem moeda é só sede em grupo.'); paga(p, 14); feito('rodadas'); fato('rodada', e.p, 30, ['Bebi de graça. Acho que hoje é o meu aniversário.', 'Você pagou uma rodada na estalagem {quando}. Eu cheguei atrasado.', 'Pagou bebida para todo mundo {quando}. Quem faz isso tem muito ouro ou pouco juízo.']); JOG.som('vitoria');
  e.depois_ = () => { let k = 0; for (const m of CID.L) { if (m === e || m.dentro || m.fuga || m.conv || hypot(m.p.x - e.p.x, m.p.z - e.p.z) > 24) continue; m.vendo = 5; m.mem.deu = 1; m.alegre = CID.t; if (!m.crianca) { m.gesto(m.presa || m.cg ? 'acenaSim' : um(['viva', 'palmas', 'viva', 'acena']), { ate: 2.6, cima: true }); if (k++ < 5) setTimeout(() => { if (CID.voz && m.tem) CID.voz(m, sim(.5) ? 'torce' : 'ri', { sempre: true }); }, 250 + k * 420); } } };
  return { ouro: true, ...diz('Rodada para todo mundo! Quem paga é o pirata!', 'rodada'), op: [{ t: 'À saúde!', faz: sai }] };
}
/** a noite passou de uma vez: cada morador já está no meio do que faz nessa hora */
function amanhece(eu) { for (const m of CID.L) { if (m === eu || m.luta || m.guiando) continue; if (m.prosa) separa(m.prosa, true); m.guiaF = null; m.fuga = m.acode = m.pronto = m.dentro = false; m.susto = 0; m.larga(); m.leva2(null); CID.nasce(m); } }
/** o quarto do fundo: dorme até a manhã ou até a noite, e acorda com a vida cheia */
function quarto(e, ini) {
  const p = pirata(); if (p.ouro < 8) return naoTem(ini, 'Sem moeda, só tem a rede do estábulo. E a mula ronca.');
  const dorme = (h, t) => () => { paga(p, 8); e.depois_ = () => { if (!PALCO.cortina) return; PALCO.cortina(async () => { await new Promise((r) => setTimeout(r, 900)); mudaHora(h); defineHora(h, true); amanhece(e); VIDA.v = 1; VIDA.mostra = 5; feito('dormiu'); salvaPerfil(); }, t).then(() => { if (h === 0 && e.tem && e.d < 14) { e.vendo = 4; e.diz('dia@2'); } }); }; return sai(); };
  return { ouro: true, volta: ini, ...diz('O quarto do fundo tem cama, janela e nenhum fantasma. Quase nenhum.', 'quarto'), op: [{ t: 'Dormir até de manhã', nota: 'Você acorda com a vida cheia.', preco: 8, faz: dorme(0, 'Você dormiu até o galo cantar…') }, { t: 'Dormir até a noite', nota: 'Para quem trabalha melhor no escuro.', preco: 8, faz: dorme(2, 'Você dormiu até as estrelas saírem…') }, { t: 'Voltar', faz: ini }] };
}
export function gastos(e, ini) {
  const p = pirata(), k = e.posto + ':' + e.arg; if (k === 'banca:5') return [{ t: 'Provar a garrafada milagrosa', nota: 'Pode curar. Pode não fazer nada. O doutor também não sabe.', preco: 6, cara: p.ouro < 6, faz: () => ({ ouro: true, volta: ini, ...diz('Um gole cura tosse, tristeza e dívida. Dois goles, ninguém sabe.', 'garrafada'), op: [{ t: 'Beber de uma vez', preco: 6, cara: p.ouro < 6, faz: () => garrafada(e, ini) }, { t: 'Melhor não', faz: ini }] }) }];
  if (k === 'loja:16') return [{ t: 'Comprar um mapa do tesouro', nota: 'Mostra uma ilha com um baú que ninguém abriu.', preco: MAPA_PRECO, cara: p.ouro < MAPA_PRECO, faz: () => mapaDoTesouro(e, ini) }]; if (k === 'loja:8') return [{ t: 'Cofre', nota: p.cofre > 0 ? `Você tem ${moedas(p.cofre)} no cofre.` : 'Guarde moedas: no cofre ninguém tira de você.', faz: () => cofre(e, ini) }];
  if (e.posto === 'taverneira') return [{ t: 'Pagar uma rodada', nota: 'Bebida para todo mundo. A cidade vai comentar.', preco: 14, cara: p.ouro < 14, faz: () => rodada(e, ini) }, { t: 'Alugar um quarto', preco: 8, cara: p.ouro < 8, faz: () => quarto(e, ini) }]; return [];
}
