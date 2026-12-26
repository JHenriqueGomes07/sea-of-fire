// O que se compra na loja de armas e o quanto cada coisa vale na luta.
import { pirata, salvaPerfil } from './perfil.js';
import { doMundo } from './mundos.js';
export const LOJA = [
  { id: 'sabre', tipo: 'lamina', nome: 'Sabre do seu pai', texto: 'Velho e fiel. Veio com você da ilha.', preco: 0, v: 1 },
  { id: 'cutelo', tipo: 'lamina', nome: 'Cutelo de abordagem', texto: 'Curto e pesado: corta tentáculo como corda velha.', preco: 240, v: 1.5, tom: [.50, .50, .56], larg: 1.38, comp: .90 },
  { id: 'toledo', tipo: 'lamina', nome: 'Lâmina espanhola', texto: 'Aço claro, longa e fina. O dobro do corte.', preco: 620, v: 2, tom: [1.30, 1.30, 1.36], larg: .78, comp: 1.14 },
  { id: 'brasa', tipo: 'lamina', nome: 'Lâmina da Brasa', texto: 'Forjada na chama dos faróis. O triplo do corte.', preco: 1300, v: 3, tom: [1.5, .62, .24], larg: 1.06, comp: 1.08, luz: [1.6, .42, .07], farois: 4 },
  { id: 'polvora', tipo: 'canhao', nome: 'Pólvora bem seca', texto: 'Seus canhões batem uma vez e meia mais forte.', preco: 350, v: 1.5 },
  { id: 'corrente', tipo: 'canhao', nome: 'Balas de corrente', texto: 'Duas balas presas: o dobro do estrago.', preco: 950, v: 2 },
  { id: 'cobre', tipo: 'casco', nome: 'Casco forrado de cobre', texto: 'As mordidas tiram um terço a menos do navio.', preco: 420, v: .67 },
  { id: 'ferro', tipo: 'casco', nome: 'Costelas de ferro', texto: 'O casco sofre só metade do estrago.', preco: 1100, v: .5 }];
export const temItem = (q, p = pirata()) => !q.preco || p.comprado.includes('arma:' + q.id);
export const lamina = (p = pirata()) => LOJA.find((q) => q.id === p.arma && temItem(q, p)) || LOJA[0];
const melhor = (tipo) => { let v = 1; for (const q of LOJA) if (q.tipo === tipo && temItem(q)) v = tipo === 'casco' ? Math.min(v, q.v) : Math.max(v, q.v); return v; };
/** quanto vale um golpe de espada, um tiro de canhão e quanto do estrago chega ao casco */
export const FORCA = { get espada() { return lamina().v; }, get canhao() { return melhor('canhao'); }, get pistola() { return melhor('pistola') * 2; }, get casco() { return melhor('casco'); } };
export const falta = (q) => q.farois && doMundo('farois').length < q.farois ? q.farois - doMundo('farois').length : 0;
/** devolve 'pegou', 'comprou', 'ouro' (falta dinheiro), 'farois' (falta acender) ou 'tem' */
export function leva(q) { const p = pirata(); let r = 'tem'; if (!temItem(q, p)) { if (falta(q)) return 'farois'; if (p.ouro < q.preco) return 'ouro'; p.ouro -= q.preco; p.comprado.push('arma:' + q.id); r = 'comprou'; } if (q.tipo === 'lamina') { if (r === 'tem') r = 'pegou'; p.arma = q.id; } salvaPerfil(); return r; }
