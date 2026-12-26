// Quem trabalha na vila: Dona Rosa na taverna, Mestre Tomé na loja de armas e Seu Quincas na feira. Cada um tem a sua rotina, a sua conversa e o que vende.
import { V3 } from './nucleo.js';
import { LUGAR, chao, leitor } from './mundo.js';
import { Gente, NOMES, tiraPovo, carregaExtra } from './povo.js';
import { conversa, mostra, sai } from './papo.js';
import { COMIDA, compraComida, sacola, cheia, CABE, cura } from './comida.js';
import { LOJA, temItem, lamina, falta, leva } from './forca.js';
import { vesteLamina } from './armas.js';
import { naCasa, giroCasa } from './vila.js';
import { poeAcao, tiraAcao } from './acoes.js';
import { chaoEm, JOG } from './jogador.js';
import { VIDA } from './feras.js';
import { pirata } from './perfil.js';
import { procurado, recompensa, paga } from './crime.js';
import { MENU } from './menu.js';
import { fez, marcaPasso, falta as objetivo, MISSOES, CHEGA } from './missao.js';
import { toca, carregaSom } from './som.js';
import { poeRumo } from './mundos.js';
const { PI } = Math, som = (n) => MENU.ao.som(n), um = (L, k) => L[k % L.length];
export const VENDE = {};

// ---------------------------------------------------------------- conversa: cada um sabe umas coisas úteis; a primeira frase é a que se ouve
const SABE = {
  rosa: ['Tem caldo quentinho no fogão. Quem volta do mar mordido por tubarão pede sempre dois.', 'Tem caldo quentinho no fogão. E escuta: se ouvir canto de mulher no meio da neblina, vire o leme. Aquilo não é gente.', 'Tem caldo quentinho no fogão. Leve frutas da feira na viagem: lá no mar não tem taverna.', 'Tem caldo quentinho no fogão. Desde que apagaram os faróis, pouca gente chega ao porto. Acenda todos, meu bem.'],
  tome: ['Aço bom não mente. O cutelo corta tentáculo de Kraken como corda velha.', 'Aço bom não mente. Esqueleto com escudo? Bata no escudo primeiro: a madeira é podre.', 'Aço bom não mente. A Lâmina da Brasa eu só entrego a quem acender quatro faróis.', 'Aço bom não mente. Com casco forrado de cobre, a mordida da Goela de Brasa dói menos no navio.'],
  quincas: ['Olha o coco! Olha a banana fresquinha! Vai na sacola e você come quando precisar.', 'Olha o coco! Olha a banana fresquinha! No terreiro tem ovo de graça, se a galinha deixar.', 'Olha o coco! Olha a banana fresquinha! Vi uma baleia azul outro dia. Pulou e molhou a praia toda!'],
};
const nSabe = {}; const papo = (k, inicio) => { const L = SABE[k]; nSabe[k] = (nSabe[k] ?? -1) + 1; return { ...inicio(), fala: um(L, nSabe[k]), voz: 'papo' }; };

// ---------------------------------------------------------------- comida
function paginaComida(k, itens, inicio, fala, voz) {
  const p = pirata(), s = sacola(p), vida = Math.round(VIDA.v * 100); return { ouro: true, fala: fala || (itens.some((i) => COMIDA[i].leva) ? 'Fruta boa dura a viagem toda.' : `Sua vida está em ${vida} de 100. O que vai ser?`), voz, fica: !!fala, volta: inicio, op: [...itens.map((i) => { const q = COMIDA[i], n = s[i] | 0; return { t: q.nome, nota: q.texto + (q.leva && n ? ` Você tem ${n}.` : ''), preco: q.preco, cara: p.ouro < q.preco, faz: () => compra(k, i, itens, inicio) }; }), { t: 'Voltar', faz: inicio }] };
}
function compra(k, i, itens, inicio) {
  const q = COMIDA[i], p = pirata(); if (k === 'rosa' && i === 'pao' && p.ouro < q.preco && VIDA.v < .5) { compraComida(i, true); som('compra'); toca('gente', 'morde', { v: .7 }); return paginaComida(k, itens, inicio, 'Sem moeda e machucado desse jeito? Coma. Na minha casa ninguém passa fome.', 'compra'); }
  const r = compraComida(i), n = Math.round(VIDA.v * 100); som(r === 'ouro' || r === 'cheia' || r === 'sacola' ? 'volta' : 'compra'); if (r === 'comeu') toca('gente', i === 'ponche' || i === 'caldo' ? 'gole' : 'morde', { v: .8, atraso: .25 });
  return paginaComida(k, itens, inicio, r === 'ouro' ? { rosa: 'Ih… faltou moeda. Os baús das ilhas estão cheios delas.', quincas: 'Fiado, só amanhã! Volte com umas moedinhas.' }[k] : r === 'cheia' ? 'Você está com a vida cheia, meu bem. Volte quando a fome bater.' : r === 'sacola' ? `Não cabe mais: a sacola leva até ${CABE} de cada.` : r === 'levou' ? `Obrigado, viu? ${q.nome} na sacola.` : `Come devagar, viu? Sua vida foi para ${n} de 100.`, r === 'ouro' ? 'falta' : r === 'comeu' || r === 'levou' ? 'compra' : null);
}
// ---------------------------------------------------------------- armas
function paginaArmas(inicio, fala, voz) {
  const p = pirata(); return { ouro: true, fala: fala || 'Escolha com calma. Aqui tudo corta.', voz, fica: !!fala, volta: inicio, op: [...LOJA.map((q) => { const tem = temItem(q), usa = q.tipo === 'lamina' && lamina().id === q.id, f = falta(q); return { t: q.nome, nota: q.texto + (f && !tem ? ` Só depois de acender ${q.farois} faróis.` : ''), on: usa, cara: !tem && (f || p.ouro < q.preco), valor: usa ? 'na cinta' : tem ? (q.tipo === 'lamina' ? 'usar' : 'no navio') : null, preco: q.preco, faz: () => { const r = leva(q); som(r === 'comprou' ? 'compra' : r === 'pegou' ? 'escolhe' : 'volta'); vesteLamina(); return paginaArmas(inicio, { pegou: q.nome + ' na cinta.', comprou: q.tipo === 'lamina' ? 'Boa escolha! Ela já está na sua cinta.' : 'Boa escolha! Já mandei levar para o seu navio.', ouro: 'Volte com mais ouro. Os baús e os monstros do mar pagam bem.', farois: 'Essa eu só entrego a quem trouxer a luz de volta.', tem: 'Isso já está no seu navio.' }[r], r === 'comprou' ? 'compra' : r === 'ouro' ? 'falta' : null); } }; }), { t: 'Voltar', faz: inicio }] };
}
/** Dona Rosa conhece o escrivão: paga a multa e o cartaz some */
function limpaNome(ini) { const ok = paga(); som(ok ? 'compra' : 'volta'); return { ...ini(), ouro: true, fala: ok ? 'Pronto, meu bem. O escrivão rasgou o cartaz: você não deve mais nada ao Rei.' : 'Ih… o escrivão quer a multa inteira. Volte quando juntar o ouro.', voz: ok ? 'compra' : 'falta' }; }
const tchau = (g, t) => ({ t, faz: () => { g.diz('tchau'); return sai(); } });
/** abre uma missão: marca o rumo na carta e a tira diz para onde ir */
function comecaMissao(ini) { const m = MISSOES.find((q) => q.ini === ini); if (m && marcaPasso(m.ini)) { poeRumo(m.ilha); objetivo(m.rumo, { ilha: m.ilha, nome: m.nome }); } }
/** o boato do Forte do Vigia */
function boato(ini) { comecaMissao(101); return { ...ini(), fala: 'Tem fogo aceso no Forte do Vigia, meu bem. E morto não acende fogueira.', voz: 'forte' }; }
const ROTEIRO = {
  baltazar: (g) => {
    let i = 0; const L = [['vila', 'Bons ventos, guardião da chama.'], ['vila2', 'O mar ficou mais claro, não ficou?']], parte = { fala: 'Eu levo o livro. Te encontro na porta da cripta, atrás da lagoa da Serra do Mutum.', op: [tchau(g, 'Até lá')] }, sobe = { fala: 'O portal fica no alto da Boca da Brasa. Siga a trilha que sai da praia: eu espero você lá em cima.', op: [tchau(g, 'Até lá')] };
    const ini = () => { // conforme a história anda, ele tem outra coisa para contar
      if (fez(107) && !fez(111)) return { fala: 'Achei uma coisa no livro. Uma cripta, na Serra do Mutum… Me leva até lá?', voz: 'g1', op: [{ t: 'Vamos! Eu levo você', nota: 'Começa a missão “A Cripta das Nove Chamas” e marca o rumo na carta.', faz: () => { comecaMissao(111); som('escolhe'); return { ...parte, fica: true }; } }, tchau(g, 'Agora não')] };
      if (fez(116) && !fez(121)) return { fala: 'Achei o caminho! Tem um portal antigo, no alto da Boca da Brasa. É agora ou nunca.', voz: 'i1', op: [{ t: 'É agora. Vamos ao vulcão!', nota: 'Começa a missão “O Nono Farol” e marca o rumo na carta. Leve comida: vai ter luta.', faz: () => { comecaMissao(121); som('escolhe'); return { ...sobe, fica: true }; } }, tchau(g, 'Ainda não')] };
      if (fez(111) && !fez(116)) return parte; if (fez(121) && !fez(127)) return sobe; if (fez(127)) return { fala: 'Nove luzes. Eu ainda acordo de noite, só pra olhar.', voz: 'v3', op: [{ t: 'Perguntar pelo Capitão', faz: () => ({ ...ini(), voz: null, fala: 'O mar não devolveu o corpo dele. Só a espada, numa praia. Fique de olho no horizonte, guardião.' }) }, tchau(g, 'Até logo')] }; const [voz, fala] = L[i++ % 2];
      return { fala, voz, op: [{ t: 'Perguntar pela lente', faz: () => ({ ...ini(), voz: null, fala: 'Guarde bem essa lente: sem ela, o nono farol não acende. Estou procurando no livro um caminho para dentro do vulcão.' }) }, tchau(g, 'Até logo')] };
    }; return { inicio: ini };
  },
  rosa: (g) => { if (!fez(107)) carregaSom(['cenas']).catch(() => {}); const c = (de) => () => paginaComida('rosa', ['pao', 'caldo', 'ensopado', 'ponche'], ini, de), ini = () => ({ fala: 'Entra, meu bem! A casa é sua!', op: [{ t: 'Comprar comida', faz: c() }, procurado() ? { t: 'Limpar o meu nome', nota: 'Ela conhece o escrivão do porto: o cartaz some e a Marinha esquece você.', preco: recompensa(), cara: pirata().ouro < recompensa(), faz: () => limpaNome(ini) } : null, fez(107) ? null : { t: 'Perguntar pelos boatos', faz: () => boato(ini) }, { t: 'Conversar', faz: () => papo('rosa', ini) }, tchau(g, 'Até logo')] }); return { inicio: () => ({ ...ini(), voz: 'ola' }) }; },
  quincas: (g) => { const c = () => paginaComida('quincas', ['coco', 'manga', 'banana'], ini), ini = () => ({ fala: 'Chega mais, freguês!', op: [{ t: 'Comprar frutas', faz: c }, { t: 'Conversar', faz: () => papo('quincas', ini) }, tchau(g, 'Até logo')] }); return { inicio: () => ({ ...ini(), voz: 'ola' }) }; },
  tome: (g) => { const c = () => paginaArmas(ini), ini = () => ({ fala: 'Chegue mais, marujo.', op: [{ t: 'Ver as armas', faz: c }, { t: 'Conversar', faz: () => papo('tome', ini) }, tchau(g, 'Até logo')] }); return { inicio: () => ({ ...ini(), voz: 'ola' }) }; },
};
export const fala = (g) => conversa(g, { nome: g.nome, oficio: NOMES[g.quem][1], ...ROTEIRO[g.quem](g) });

// ---------------------------------------------------------------- onde cada um trabalha
/** posto dentro da casa k: x, z e giro nas medidas dela; tampo: altura do balcão nessas medidas */
const noPiso = (k, x, z) => { const p = naCasa(k, x, .1, z); p.y = k > 7 && k < 11 ? chao(p.x, p.z) : chaoEm(p.x, p.y, p.z, .4, 2).y; return p; }; /* as barracas da feira não têm assoalho: o pé fica na terra */
function posto(k, x, z, ry, j, t, via) { const p = noPiso(k, x, z); const y = j.tampo ? naCasa(k, x, j.tampo, z).y - p.y : 0; return { p, dir: giroCasa(k, ry), j: { ...j, y: y || j.y }, t, via: via && via.map(([a, b]) => { return noPiso(k, a, b); }) }; }
export function poe(l, quem, L, preso, r = 2.3, papo) { const q = L[0], g = new Gente({ quem, pai: l.g, p: q.p, dir: q.dir, jeito: q.j }); g.lugar = l; g.preso = preso; g.jConv = L.conv || null; g.rotina(L); g.papo = papo ? () => papo(g) : () => fala(g); g.acao = poeAcao({ p: g.p, r, txt: 'Falar com ' + g.nome, gente: g, faz: g.papo }); VENDE[quem] = g; return g; }
/** enquanto a missão da cripta está aberta, ele espera na porta dela */
const viajando = () => (fez(111) && !fez(116)) || (fez(121) && !fez(127));
/** depois do Forte do Vigia, o velho Baltazar mora na vila e lê o livro perto da taverna */
export async function moraBaltazar(l) { if (!fez(107) || VENDE.baltazar || viajando()) return; try { await Promise.all([carregaExtra(), carregaSom(['cenas'])]); } catch (e) { return; } if (VENDE.baltazar || !l.g.parent) return; const p = V3(LER[0], 0, LER[1]); p.y = leitor(l.mapa).chao(p.x, p.z); const g = poe(l, 'baltazar', [{ p, dir: LER[2], j: { k: 'le' }, t: [60, 90] }], 1, 2.4); g.acao.lugar = l; }
const LER = [17.2, -14.6, 1.2]; CHEGA.push((l) => { const b = VENDE.baltazar; if (!l.i && !b) moraBaltazar(l); if (b && (!fez(107) || (viajando() && (l.i || JOG.aBordo)))) { tiraAcao(b.acao); b.tira(); VENDE.baltazar = null; } });
/** abre as lojas da vila (depois de montar as casas e as ações) */
export function criaVendedores(l) {
  moraBaltazar(l);
  { const L = [posto(0, 1.55, -2.62, 0, { k: 'limpa', tampo: 1.10, z: .62 }, [18, 34]), posto(0, 3.0, -2.62, 0, { k: 'apoia', tampo: 1.10, z: .56 }, [9, 16]), posto(0, .5, -2.92, PI, { k: 'arruma', tampo: 1.12, z: .50 }, [8, 14])]; L.conv = { k: 'apoia', y: L[0].j.y, z: .56 }; poe(l, 'rosa', L, .55, 2.6); }
  { const L = [posto(1, .75, -1.30, 0, { k: 'afia', tampo: 1.05, z: .56 }, [20, 36]), posto(1, 2.2, -1.30, 0, { k: 'apoia', tampo: 1.04, z: .52 }, [9, 16]), posto(1, 1.4, -1.80, PI, { k: 'cruza' }, [6, 10])]; L.conv = { k: 'apoia', y: L[0].j.y, z: .52 }; poe(l, 'tome', L, .55, 2.6); }
  { const L = [posto(8, -.28, -.36, 0, { k: 'arruma', tampo: .95, z: .46 }, [16, 28]), posto(8, -.28, -.36, 0, { k: 'apoia', tampo: .92, z: .42 }, [8, 14]), posto(9, -.28, -.36, 0, { k: 'arruma', tampo: .95, z: .46 }, [12, 20])]; L.conv = { k: 'apoia', y: L[1].j.y, z: .42 }; poe(l, 'quincas', L, .6, 2.7); }
}
