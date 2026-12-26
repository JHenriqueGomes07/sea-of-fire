// A oficina do Mestre Bento, na plataforma do cais, de frente para o navio: é onde se pinta o casco e se trocam velas, bandeira e lanternas.
import { V3, U } from './nucleo.js';
import { matriz, Conjunto } from './objetos.js';
import { CAIS, lampiao } from './cenario.js';
import { poePeca } from './vila.js';
import { poe } from './vendedores.js';
import { conversa, sai } from './papo.js';
import { NAVIO } from './navio.js';
import { CASA } from './mundo.js';
import { PARTES, PROVA, opcao, usa, tem, leva, trava } from './pintura.js';
import { PERFIL, FAMA_VELA, pirata } from './perfil.js';
import { MENU } from './menu.js';
import { toca } from './som.js';
import { NOMES } from './povo.js';
const { PI } = Math;
/** lugar da oficina: x, z e giro (a frente olha para o navio) */
export const OFIC = { x: CAIS.x - 6.05, z: CAIS.z1 - 3.25, ry: PI / 2, M: null };
/** ponto nas medidas da oficina, no lugar do mundo */
export const naOficina = (x, y, z) => V3(x, y, z).applyMatrix4(OFIC.M);
export function montaOficina(l) {
  const c = new Conjunto('oficina'), Y = CAIS.y; OFIC.M = matriz(OFIC.x, Y, OFIC.z, OFIC.ry); poePeca(c, 'oficina', OFIC.x, Y, OFIC.z, OFIC.ry); c.fecha(l.g, [true, true, true], 9);
  const d = new Conjunto('oficina_dentro', 14), em = (n, x, y, z, ry = 0, e = 1, rx = 0, rz = 0) => d.poe(n, matriz(0, 0, 0).multiplyMatrices(OFIC.M, matriz(x, y, z, ry, e, rx, rz)));
  em('barrilb', -1.85, 0, -.80, .7, .98); em('rolo', 1.75, 0, -.82, .3, 1.15); em('rolo', 1.72, .13, -.80, 1.9, .95); em('balde', 1.95, 0, -.25, 1, 1.05); em('caixote1', -1.86, 0, .05, .1, .95); em('garrafa_a', -1.62, 1.045, .62, .4, .9);
  for (const [x, y, z, f, r, dia] of [[.35, 2.02, -.05, 9, 7.5, 3.4], [-2.38, 1.52, 2.20, 7, 9, .05]]) { const p = naOficina(x, y, z); lampiao(d, p.x, p.y, p.z, { ry: 1.2, forca: f, raio: r, dia }); }
  d.fecha(l.g, [true, false, false], undefined, 45);
}
/** de onde se olha o navio em cada parte da oficina, nas medidas dele (z para a proa; o cais fica do lado do x negativo) */
export const olhar = { p: V3(), a: V3(), f: 40 }, OLHOS = {
  casco: (F, L, W) => [[-W - L * .74, L * .27, F.casco[0] - L * .12], [0, L * .11, F.casco[0] + L * .33], 44],
  vela: (F, L, W, T) => [[-L * .86, T * .40, F.casco[1] + L * .52], [0, T * .50, 0], 50],
  desenho: (F, L, W, T) => [[-L * .62, T * .50, F.casco[1] + L * .72], [0, T * .50, 0], 44],
  band: (F) => { const [x, y, z, e] = F.bandeira, d = 4.4 * e; return [[x - d, y - d * .10, z + d * .30], [x, y, z], 40]; },
  luz: (F) => { const [, y, z] = F.luzes[0], d = 4.5 + F.casco[2][6]; return [[-d * 1.05, y + .3, z - d * .95], [0, y - .5, z + 1], 42]; },
};
export const vistas = {}; for (const k in OLHOS) vistas[k] = () => { const N = NAVIO, F = N.f, s = Math.sin(N.dir), c = Math.cos(N.dir), y = U.uMare.value, [a, b, f] = OLHOS[k](F, F.casco[1] - F.casco[0], F.casco[2][6], F.bandeira[1]); olhar.p.set(N.x + a[0] * c + a[2] * s, a[1] + y, N.z - a[0] * s + a[2] * c); olhar.a.set(N.x + b[0] * c + b[2] * s, b[1] + y, N.z - b[0] * s + b[2] * c); olhar.f = f; return olhar; };
const som = (n) => MENU.ao.som(n), num = (v) => v.toLocaleString('pt-BR');
/** o navio está encostado aqui, ao lado da oficina? */
const noCais = () => CASA && NAVIO.atracado && Math.hypot(NAVIO.x - OFIC.x, NAVIO.z - OFIC.z) < 60;
const SABE = ['Madeira boa, serviço bem feito! Este telhado foi o meu primeiro barco. Afundou bonito.', 'Madeira boa, serviço bem feito! Casco furado? Mande a tripulação consertar antes que a água mande.', 'Madeira boa, serviço bem feito! Lanterna verde assusta marinheiro. E marinheiro se assusta à toa.', 'Madeira boa, serviço bem feito! Cada navio guarda a pintura dele. O que você paga serve em todos.']; let sabe = -1;
const solta = () => { if (PROVA.on) { PROVA.on = null; NAVIO.pinta(); } };
/** a lista de uma parte do navio: o primeiro toque mostra no navio, o segundo compra */
function lista(k, inicio, fala, voz) {
  const P = PARTES[k], id = NAVIO.id, p = pirata(), atual = usa(id, k), vendo = PROVA.on && PROVA.on[k], g = PERFIL.guilda;
  return { ouro: true, vista: vistas[k], fala: fala || P.fala, voz, fica: !!fala, volta: () => { solta(); return inicio(); }, op: [...P.op.map((q) => { const meu = tem(k, q), on = atual === q.id, caro = !meu && !q.guilda && p.ouro < q.preco; const am = q.cor2 ? [q.cor, q.cor2, q.cor, q.cor2, q.cor] : q.faixa ? [q.faixa, q.costado, q.enfeite] : Array.isArray(q.cor) ? ['rgb(' + q.cor.map((v) => Math.round(255 * Math.min(1, .16 + v * .9))) + ')'] : q.cor ? [q.cor] : q.guilda && g ? [g.cor] : k === 'luz' ? ['#f0a63c'] : null;
    return { t: q.nome, nota: on && vendo ? 'Toque de novo para comprar.' : { guilda: 'Funde a sua irmandade no menu primeiro.', patente: `Só na patente ${FAMA_VELA}.` }[trava(k, q)] || '', on, cara: (caro && !on) || !!trava(k, q), valor: on && !vendo ? 'no navio' : meu ? 'usar' : q.guilda ? ' ' : null, preco: q.preco, cor: am || (q.emb || (q.guilda && g) ? null : []), reta: q.faixa ? '180deg' : '100deg', des: q.guilda && g ? g.emb : q.emb, tinta: q.tinta || (q.guilda && g ? g.tinta : null), faz: () => escolhe(k, q, inicio) }; }), { t: 'Voltar', faz: () => { solta(); return inicio(); } }] };
}
function escolhe(k, q, inicio) {
  const id = NAVIO.id, vendo = PROVA.on && PROVA.on[k] === q.id, volta = (f, v) => lista(k, inicio, f, v);
  const tr = trava(k, q); if (tr) { som('volta'); return volta(tr === 'guilda' ? 'Que irmandade? Funde a sua no menu e volte aqui.' : `Brasão na vela é para capitão de nome. Volte na patente ${FAMA_VELA}.`); }
  if (!tem(k, q) && !vendo) { PROVA.on = { [k]: q.id }; NAVIO.pinta(); som('escolhe'); return volta(pirata().ouro < q.preco ? `Fica bonito, hein? São ${num(q.preco)} moedas. Olhar é de graça.` : `Que tal? São ${num(q.preco)} moedas. Se gostou, toque de novo.`); }
  const r = leva(id, k, q); if (r === 'ouro') { som('volta'); return volta('Sem ouro, sem serviço. Os baús das ilhas estão cheios dele.', 'falta'); }
  PROVA.on = null; NAVIO.pinta(); som(r === 'comprou' ? 'compra' : 'escolhe'); if (r === 'comprou') toca('gente', 'martelo', { v: .5, atraso: .15 }); return volta(r === 'comprou' ? `Ficou uma beleza! ${{ casco: 'Tinta nova no casco', vela: 'Pano novo no mastro', desenho: 'Desenho pronto na vela', band: 'Bandeira nova lá em cima', luz: 'Lanternas trocadas' }[k]}.` : 'Pronto, está no navio.', r === 'comprou' ? 'compra' : null);
}
function roteiro(g) {
  const tchau = { t: 'Até logo', faz: () => { solta(); g.diz('tchau'); return sai(); } }, papo = { t: 'Conversar', faz: () => ({ ...ini(), fala: SABE[sabe = (sabe + 1) % SABE.length], voz: 'papo' }) };
  const ini = () => noCais() ? { ouro: true, fala: `Vamos mexer nesse navio? ${{ galeao: 'O Mar de Fogo merece', bergantim: 'O Vento Rubro vai ficar um luxo', chalupa: 'A Andorinha é pequena: fica pronta num instante' }[NAVIO.id]}.`, op: [...Object.keys(PARTES).map((k) => { const q = opcao(k, usa(NAVIO.id, k)); return { t: PARTES[k].titulo, valor: q.id === 'original' ? 'original' : ' ', nota: q.id === 'original' ? '' : q.nome, faz: () => lista(k, ini) }; }), papo, tchau] } : { fala: 'Vamos mexer nesse navio? Que navio? Encoste ele aqui no cais e eu começo na hora.', op: [papo, tchau] };
  return { inicio: () => ({ ...ini(), voz: 'ola' }), fim: solta };
}
/** põe o Mestre Bento atrás do balcão */
export function criaBento(l) {
  const no = (x, z, ry, j, t) => { const p = naOficina(x, 0, z); return { p, dir: OFIC.ry + ry, j: { ...j, y: j.tampo || j.y }, t }; };
  const L = [no(-1.15, .28, 0, { k: 'arruma', tampo: 1.10, z: .60 }, [14, 26]), no(.95, .20, 0, { k: 'apoia', tampo: 1.05, z: .50 }, [9, 16]), no(.42, -.30, 0, { k: 'cruza' }, [7, 12]), no(-.10, .24, 0, { k: 'martela', tampo: 1.05, z: .52 }, [7, 12])]; L.conv = { k: 'apoia', y: 1.05, z: .50 };
  return poe(l, 'bento', L, .6, 3.0, (g) => conversa(g, { nome: g.nome, oficio: NOMES[g.quem][1], ...roteiro(g) }));
}
