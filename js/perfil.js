// Diário de bordo: piratas, roupas, moedas, ofícios, medalhas, irmandade e navio escolhido. Fica guardado no aparelho.
const CHAVE = 'sof_perfil', { floor, pow, min, max, round } = Math;
export const PRECO = 150;

// ---------------------------------------------------------------- roupas (cores em sRGB; "base" é a cor com que a peça foi modelada, em luz linear)
const c = (id, nome, cor, paga = 0) => ({ id, nome, cor, paga });
export const ROUPA = [
  { id: 'casaco', nome: 'Colete', peca: [2], base: [.133, .018, .016], cores: [c('vinho', 'Vinho', '#6c2622'), c('marinho', 'Azul do mar', '#24405e'), c('mata', 'Verde da mata', '#36523a'), c('couro', 'Couro cru', '#7c5433'), c('carvao', 'Carvão', '#34302f'), c('ocre', 'Ocre', '#9c7431'), c('real', 'Púrpura real', '#4f2a5e', 1), c('osso', 'Branco de osso', '#c6b99d', 1)] },
  { id: 'forro', nome: 'Galões', peca: [4, 11], base: [.45, .29, .094], cores: [c('ouro', 'Ouro velho', '#cda965'), c('prata', 'Prata', '#b9bcbc'), c('cobre', 'Cobre', '#b9704a'), c('negro', 'Fio preto', '#3b3634'), c('rubro', 'Fio vermelho', '#a5372c'), c('jade', 'Fio jade', '#4f9a83', 1)] },
  { id: 'camisa', nome: 'Camisa', peca: [5], base: [.515, .427, .305], cores: [c('creme', 'Linho cru', '#cec2ac'), c('branca', 'Branca', '#e6e1d6'), c('areia', 'Areia', '#b4976b'), c('ceu', 'Azul lavado', '#8fa9b5'), c('noite', 'Preta', '#3a3836'), c('sangue', 'Vermelha', '#93352d', 1)] },
  { id: 'faixa', nome: 'Faixa', peca: [7], base: [.015, .111, .115], cores: [c('mar', 'Verde-mar', '#256a6b'), c('fogo', 'Fogo', '#b8481f'), c('vinho', 'Vinho', '#6f2230'), c('sol', 'Amarelo-sol', '#c99a35'), c('indigo', 'Índigo', '#31447c'), c('listra', 'Terra', '#6d4a35'), c('rosa', 'Rosa do Caribe', '#b75674', 1)] },
  { id: 'calcao', nome: 'Calção listrado', peca: [6], base: [.36, .306, .229], cores: [c('cru', 'Linho cru', '#c4b69c'), c('areia', 'Areia', '#a98f66'), c('ferrugem', 'Ferrugem', '#9a5a38'), c('vinho', 'Vinho', '#84413c'), c('fumo', 'Fumo', '#7b7065'), c('oliva', 'Oliva', '#7f7a4c', 1)] },
  { id: 'bota', nome: 'Botas e couros', peca: [9, 10], base: [.071, .035, .019], cores: [c('castanho', 'Castanho', '#553a2a'), c('preto', 'Preto', '#2c2827'), c('mel', 'Mel', '#8a5a30'), c('rubro', 'Couro vermelho', '#6b2a20'), c('cinza', 'Cinza', '#585452', 1)] },
  { id: 'chapeu', nome: 'Chapéu', peca: [12], base: [.041, .038, .037], tira: [11, 12, 13], cores: [c('preto', 'Preto', '#302d2d'), c('castanho', 'Castanho', '#5a3f2c'), c('marinho', 'Azul do mar', '#26394f'), c('vinho', 'Vinho', '#58211f'), c('cinza', 'Cinza', '#6b6764'), c('rei', 'Branco', '#cfc6b4', 1)] },
  { id: 'pena', nome: 'Pena do chapéu', peca: [13], base: [.71, .671, .59], tira: [13], cores: [c('branca', 'Branca', '#d8cdb8'), c('vermelha', 'Vermelha', '#c23a26'), c('verde', 'Verde', '#3f8f5b'), c('azul', 'Azul', '#3c78a8'), c('preta', 'Preta', '#3a3838'), c('dourada', 'Dourada', '#e0a93c', 1)] },
  { id: 'lenco', nome: 'Lenço', peca: [8], base: [.332, .043, .028], cores: [c('vermelho', 'Vermelho', '#b54637'), c('azul', 'Azul', '#33597f'), c('preto', 'Preto', '#33302f'), c('creme', 'Creme', '#cbbd9f'), c('verde', 'Verde', '#3b6b4b'), c('roxo', 'Roxo', '#5e3a72', 1)] },
  { id: 'cabelo', nome: 'Cabelo e barba', peca: [14, 15], base: null, cores: [c('escuro', 'Castanho-escuro', null), c('preto', 'Preto', [.42, .46, .55]), c('ruivo', 'Ruivo', [3.6, 1.55, .72]), c('mel', 'Cor de mel', [4.2, 2.9, 1.6]), c('grisalho', 'Grisalho', [4.4, 4.9, 5.6]), c('branco', 'Branco', [9.5, 10.8, 12.5])] },
  { id: 'pele', nome: 'Pele', peca: [1], base: null, cores: [c('sol', 'Queimada de sol', null), c('clara', 'Clara', [1.28, 1.36, 1.44]), c('dourada', 'Dourada', [.86, .80, .70]), c('morena', 'Morena', [.62, .53, .46]), c('escura', 'Escura', [.36, .30, .27]), c('ebano', 'Bem escura', [.20, .165, .155])] },
];
export const TIRAR = [['chapeu', 'Chapéu', [11, 12, 13]], ['pena', 'Pena', [13]], ['barba', 'Barba', [15]], ['casaco', 'Colete', [2, 3, 4]]];
const lin = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map((v) => { v /= 255; return v <= .04045 ? v / 12.92 : pow((v + .055) / 1.055, 2.4); }); };
export const linear = lin;
/** cores e peças escondidas do pirata -> uniformes do efeito (PIR.tom e PIR.ve) */
export function vesteNo(PIR, v) {
  v = v || {}; for (let i = 0; i < 16; i++) { PIR.tom.value[i].set(1, 1, 1, 0); PIR.ve.value[i] = 1; }
  for (const r of ROUPA) { const q = r.cores.find((x) => x.id === v[r.id]); if (!q || q === r.cores[0]) continue; const b = r.base, m = b ? lin(q.cor).map((x) => x / (.3 * b[0] + .59 * b[1] + .11 * b[2])) : q.cor; for (const p of r.peca) PIR.tom.value[p].set(m[0], m[1], m[2], b ? 1 : 0); } // tecido: cor nova sobre o claro-escuro do original
  for (const [k, , p] of TIRAR) if (v.sem && v.sem.includes(k)) for (const i of p) PIR.ve.value[i] = 0;
  if (PIR.no) { const t = PIR.tom.value[8], k = t.w > .5 ? .128 : 0; PIR.no.some = PIR.ve.value[12] > .5; PIR.no.cor.setRGB(k ? t.x * k : .332 * t.x, k ? t.y * k : .043 * t.y, k ? t.z * k : .028 * t.z); }
}
export const corDe = (r, id) => { const q = r.cores.find((x) => x.id === id) || r.cores[0]; return amostra(r, q); };
export function amostra(r, q) { if (typeof q.cor === 'string') return q.cor; const b = r.id === 'pele' ? [173, 122, 92] : [66, 47, 36]; const m = q.cor || [1, 1, 1]; return `rgb(${b.map((v, i) => round(min(255, v * pow(m[i], 1 / 2.2)))).join(',')})`; }

// ---------------------------------------------------------------- os oito ofícios do pirata: cada um cresce com o que a pessoa faz no jogo
const of = (id, nome, emb, faz, conta, passo) => ({ id, nome, emb, faz, conta, passo });
export const REP = [
  of('mar', 'Navegador', 'timao', 'Cresce quando você navega com o leme na mão.', (f) => (f.mar || 0) / 10, 40),
  of('polvora', 'Artilheiro', 'canhao', 'Cresce a cada tiro dos canhões do navio.', (f) => (f.tiros || 0) * 4, 24),
  of('fundo', 'Mergulhador', 'tridente', 'Cresce quando você nada e mergulha entre os corais.', (f) => (f.nado || 0) / 6 + (f.fundo || 0) / 2, 24),
  of('mapa', 'Explorador', 'rosa', 'Cresce quando você anda pela terra e descobre lugares.', (f) => (f.pe || 0) / 25 + (f.lugares || []).length * 8, 30),
  of('aco', 'Espadachim', 'sabres', 'Cresce com golpes de sabre, socos, aparadas e brigas ganhas.', (f) => (f.golpes || 0) * 1.5 + (f.socos || 0) + (f.aparadas || 0) * 3 + (f.brigas || 0) * 8, 24),
  of('chama', 'Guardião do fogo', 'chama', 'Cresce junto da fogueira e à noite, de lampião aceso.', (f) => (f.fogo || 0) / 6 + (f.lampiao || 0) / 8, 20),
  of('festa', 'Festeiro', 'caneca', 'Cresce quando você acena, comemora e festeja.', (f) => (f.gestos || 0) * 5, 24),
  of('tesouro', 'Caçador de tesouros', 'moeda', 'Cresce com cada moeda de ouro que você ganha.', (f) => (f.tesouro || 0) / 10, 24),
];
/** o nível de batalha: sobe com golpes que pegam, aparadas e brigas vencidas; cada nível tem um título */
export const TITULO = ['Grumete', 'Marujo', 'Brigão de cais', 'Corsário', 'Espadachim', 'Flibusteiro', 'Duelista', 'Mestre de armas', 'Terror dos mares', 'Lenda da Brasa'], XP = [0, 45, 120, 230, 380, 580, 840, 1180, 1600, 2150];
export const nivelBatalha = (p) => { const x = p && p.briga && p.briga.xp || 0; let n = 1; while (n < 10 && x >= XP[n]) n++; return { n, k: n > 9 ? 1 : (x - XP[n - 1]) / (XP[n] - XP[n - 1]), titulo: TITULO[n - 1] }; };
export const NIVEL_MAX = 50, falta = (n, p) => p * pow(n - 1, 1.45);
export function nivelRep(r, f) { const p = r.conta(f), n = min(NIVEL_MAX, floor(pow(max(p, 0) / r.passo, 1 / 1.45) + 1e-6) + 1), a = falta(n, r.passo), b = falta(n + 1, r.passo); return { n, k: n >= NIVEL_MAX ? 1 : min(1, max(0, (p - a) / (b - a))) }; }
export const TITULOS = [[1, 'Grumete da Brasa'], [3, 'Marujo da Brasa'], [6, 'Gajeiro'], [10, 'Contramestre'], [15, 'Mestre das velas'], [21, 'Capitão da Brasa'], [30, 'Comodoro do Fogo'], [40, 'Almirante do Mar de Fogo']];
/** patente em que o brasão também vai para a vela */
export const FAMA_VELA = 3;
export function fama(p) { const f = p.feitos, s = REP.reduce((t, r) => t + nivelRep(r, f).n - 1 + nivelRep(r, f).k, 0) + Object.keys(p.medalhas).length * .6, x = s / 2.4, n = min(NIVEL_MAX, floor(x) + 1); return { n, k: n >= NIVEL_MAX ? 1 : x - floor(x), titulo: TITULOS.filter((t) => t[0] <= n).pop()[1] }; } // a patente: soma dos ofícios e das medalhas

// ---------------------------------------------------------------- medalhas
export const LUGARES = [['acampamento', 'Acampamento', -31, -5, 9], ['cais', 'Ponta do cais', 22, 54, 7], ['gruta', 'Gruta da maré', 97, 4, 9, 8], ['lago', 'Lago da montanha', -38, -66, 27, 9], ['cachoeira', 'Atrás da cachoeira', -30.5, -118, 9, 8], ['mirante', 'Mirante', -14, -117, 7], ['topo', 'Alto da montanha', -40.5, -152.4, 6], ['farol', 'Ruína do último farol', 97.2, 51, 9], ['recife', 'Recife de coral', 0, 0, 0], ['ponta', 'Ponta de areia', -86, 80, 11]]; // nome, x, z, raio, altura máxima
const med = (id, nome, desc, emb, ouro, ate) => ({ id, nome, desc, emb, ouro, ate });
export const MEDALHAS = [
  med('leme', 'Mão no leme', 'Pegue o leme e saia do cais', 'timao', 50, (f) => [f.mar || 0, 60]),
  med('longe', 'Rumo ao horizonte', 'Navegue 2 quilômetros', 'andorinha', 150, (f) => [f.mar || 0, 2000]),
  med('tiro', 'Fogo!', 'Dispare um canhão', 'bala', 50, (f) => [f.tiros || 0, 1]),
  med('salva', 'Salva de canhões', 'Dispare 25 vezes', 'canhao', 150, (f) => [f.tiros || 0, 25]),
  med('mergulho', 'Olhos abertos', 'Fique 20 segundos debaixo d\'água', 'peixe', 50, (f) => [f.fundo || 0, 20]),
  med('abismo', 'Fôlego de tubarão', 'Desça a 8 metros de profundidade', 'tridente', 150, (f) => [f.maisfundo || 0, 8]),
  med('nado', 'Braçadas', 'Nade 300 metros', 'concha', 100, (f) => [f.nado || 0, 300]),
  med('volta', 'Andarilho', 'Ande 2 quilômetros a pé', 'bota', 100, (f) => [f.pe || 0, 2000]),
  med('mapa', 'Mapa completo', 'Conheça todos os lugares da ilha', 'rosa', 200, (f) => [(f.lugares || []).length, LUGARES.length]),
  med('sabre', 'Aço afiado', 'Dê 50 golpes de sabre', 'sabres', 100, (f) => [f.golpes || 0, 50]),
  med('fogueira', 'Calor da fogueira', 'Descanse 30 segundos junto do fogo', 'chama', 50, (f) => [f.fogo || 0, 30]),
  med('noite', 'Coruja do mar', 'Navegue 500 metros à noite', 'lua', 150, (f) => [f.marnoite || 0, 500]),
  med('festa', 'Boa companhia', 'Faça os 5 gestos', 'caneca', 50, (f) => [(f.quais || []).length, 5]),
  med('navios', 'Três cascos', 'Navegue com os três navios', 'navio', 200, (f) => [(f.navios || []).length, 3]),
  med('traje', 'Traje de respeito', 'Troque a roupa do seu pirata', 'agulha', 50, (f) => [f.traje || 0, 1]),
  med('guilda', 'Nosso estandarte', 'Funde a sua irmandade', 'bandeira', 100, (f) => [f.guilda || 0, 1]),
  med('esqueletos', 'Cinza às cinzas', 'Desmonte 5 marujos queimados', 'caveira', 150, (f) => [f.esqueletos || 0, 5]),
  med('goela', 'Goela calada', 'Ponha o megalodonte para correr', 'barbatana', 300, (f) => [f.megalodonte || 0, 1]),
  med('kraken', 'Braço por braço', 'Livre o navio dos braços do kraken', 'polvo', 300, (f) => [f.kraken || 0, 1]),
  med('farois', 'Filho do faroleiro', 'Acenda os oito faróis', 'lampiao', 500, (f) => [f.farois || 0, 8]),
  med('abordagem', 'Arpéus no ar', 'Aborde um navio e vença a luta no convés dele', 'gancho', 100, (f) => [f.abordagens || 0, 1]),
  med('cofres', 'Chave do capitão', 'Abra o cofre de 5 capitães', 'chave', 250, (f) => [f.saques || 0, 5]),
  med('porao', 'Porão cheio', 'Ponha 40 volumes de carga no seu porão', 'barril', 200, (f) => [f.volumes || 0, 40]),
  med('palavra', 'Palavra de pirata', 'Deixe ir em paz a gente de 3 navios', 'mao', 150, (f) => [f.perdoou || 0, 3]),
  med('bolso', 'Bolso fundo', 'Ganhe 5 mil moedas de ouro ao todo', 'bolsa', 250, (f) => [f.tesouro || 0, 5000]),
  med('mercador', 'Bom de conta', 'Venda 30 volumes de carga na cidade', 'balanca', 200, (f) => [f.vendas || 0, 30]),
  med('garimpo', 'Olho de gaivota', 'Cate 60 moedas perdidas pelo mundo', 'moeda', 150, (f) => [f.catadas || 0, 60]),
  med('punho', 'Punho de pedra', 'Vença 10 brigas', 'punho', 150, (f) => [f.brigas || 0, 10]),
];

// ---------------------------------------------------------------- navios
export const NAVIOS = [
  { id: 'galeao', art: 'A nau', nome: 'Mar de Fogo', tipo: 'Nau de três mastros', mastros: 3, canhoes: 8, desc: 'Pesada e valente. Demora a virar, mas nada para a sua proa quando o vento enche as velas.', vel: 3, giro: 1 },
  { id: 'bergantim', art: 'O brigue', nome: 'Vento Rubro', tipo: 'Brigue de dois mastros', mastros: 2, canhoes: 6, desc: 'Corre bem, vira bem e ainda morde. O preferido de quem não sabe o que vai encontrar.', vel: 4, giro: 3 },
  { id: 'chalupa', art: 'A', nome: 'Andorinha', tipo: 'Balandra de um mastro', mastros: 1, canhoes: 2, desc: 'Pequena e ligeira. Gira no próprio eixo e entra em qualquer enseada.', vel: 4, giro: 5 },
];

// ---------------------------------------------------------------- guardar e ler
const hoje = () => Date.now();
export const novoPirata = (nome, vis = {}) => ({ nome: String(nome || 'Capitão').trim().slice(0, 18) || 'Capitão', criado: hoje(), jogado: 0, vis, ouro: 100, cofre: 0, comprado: [], feitos: {}, medalhas: {} });
const padrao = () => ({ v: 1, ativo: 0, piratas: [novoPirata('Capitão')], guilda: null, navio: 'galeao', hora: 0, visto: {} });
function valida(d) {
  if (!d || d.v !== 1 || !Array.isArray(d.piratas) || !d.piratas.length) return padrao(); const b = Object.assign(padrao(), d);
  b.piratas = d.piratas.slice(0, 4).map((p) => { const n = Object.assign(novoPirata(p && p.nome), p && typeof p === 'object' ? p : {}); n.nome = String(n.nome).slice(0, 18); for (const k of ['vis', 'feitos', 'medalhas']) if (!n[k] || typeof n[k] !== 'object') n[k] = {}; if (!Array.isArray(n.comprado)) n.comprado = []; n.ouro = Number.isFinite(n.ouro) ? max(0, floor(n.ouro)) : 0; n.cofre = Number.isFinite(n.cofre) ? max(0, floor(n.cofre)) : 0; if (!Number.isFinite(n.feitos.tesouro)) n.feitos.tesouro = MEDALHAS.reduce((t, m) => t + (n.medalhas[m.id] ? m.ouro : 0), 0); return n; });
  b.ativo = min(b.piratas.length - 1, max(0, b.ativo | 0)); if (!NAVIOS.some((n) => n.id === b.navio)) b.navio = 'galeao'; if (![0, 1, 2].includes(b.hora)) b.hora = 0; if (b.guilda && typeof b.guilda.nome !== 'string') b.guilda = null; return b;
}
export let PERFIL = padrao(); let guardou = true;
export function lePerfil() { try { PERFIL = valida(JSON.parse(localStorage.getItem(CHAVE) || 'null')); } catch (e) { PERFIL = padrao(); } return PERFIL; }
export function salvaPerfil() { try { localStorage.setItem(CHAVE, JSON.stringify(PERFIL)); guardou = true; } catch (e) { guardou = false; } return guardou; }
export const pirata = () => PERFIL.piratas[PERFIL.ativo];
lePerfil();

/** soma feitos do jogo; devolve as medalhas ganhas agora */
export const NOVAS = [];
export function feito(k, n = 1) { const f = pirata().feitos; f[k] = (f[k] || 0) + n; }
export function feitoMax(k, n) { const f = pirata().feitos; if (n > (f[k] || 0)) f[k] = n; }
export function feitoLista(k, id) { const f = pirata().feitos; if (!Array.isArray(f[k])) f[k] = []; if (!f[k].includes(id)) { f[k].push(id); return true; } return false; }
/** moedas novas: vão para o bolso e contam para o ofício de caçador de tesouros */
export function ganha(p, n) { p.ouro += n; p.feitos.tesouro = (p.feitos.tesouro || 0) + n; }
let famaAnt = null;
export function confere() {
  const p = pirata(); let mudou = false; for (const m of MEDALHAS) if (!p.medalhas[m.id]) { const [a, b] = m.ate(p.feitos); if (a >= b) { p.medalhas[m.id] = hoje(); ganha(p, m.ouro); NOVAS.push({ tipo: 'medalha', m }); mudou = true; } }
  const f = fama(p).n; if (famaAnt && famaAnt.p === p && f > famaAnt.n) { ganha(p, 25 * (f - famaAnt.n)); NOVAS.push({ tipo: 'fama', n: f, titulo: fama(p).titulo }); mudou = true; } famaAnt = { p, n: f }; return mudou;
}
export const jaComprou = (p, r, q) => !q.paga || p.comprado.includes(r + ':' + q.id);
export function compra(p, r, q) { if (jaComprou(p, r, q)) return true; if (p.ouro < PRECO) return false; p.ouro -= PRECO; p.comprado.push(r + ':' + q.id); return true; }
export const data = (t) => t ? new Date(t).toLocaleDateString('pt-BR') : 'ainda não';
