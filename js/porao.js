// O porão do navio: tudo o que foi saqueado fica guardado aqui, neste mundo, até ser vendido na cidade.
import { mundo, guardaDoMundo } from './mundos.js';
import { NAVIO } from './navio.js';
const { min, max, round } = Math;
/** as mercadorias da época: nome, como se conta (uma, várias), o volume que o marujo carrega e o preço de uma, em moedas de ouro */
export const MERC = {
  farinha: { n: 'Farinha', u: ['saca', 'sacas'], c: 'saco', v: 3 }, peixe: { n: 'Peixe salgado', u: ['barril', 'barris'], c: 'barrilete', v: 3 }, couro: { n: 'Couro', u: ['fardo', 'fardos'], c: 'saco', v: 5 }, acucar: { n: 'Açúcar', u: ['caixa', 'caixas'], c: 'caixote', v: 6 },
  algodao: { n: 'Algodão', u: ['fardo', 'fardos'], c: 'saco', v: 6 }, tinta: { n: 'Pau-de-tinta', u: ['feixe', 'feixes'], c: 'caixote', v: 7 }, rum: { n: 'Rum', u: ['barril', 'barris'], c: 'barrilete', v: 8 }, tabaco: { n: 'Tabaco', u: ['caixa', 'caixas'], c: 'caixote', v: 9 },
  cacau: { n: 'Cacau', u: ['saca', 'sacas'], c: 'saco', v: 10 }, vinho: { n: 'Vinho', u: ['barril', 'barris'], c: 'barrilete', v: 11 }, polvora: { n: 'Pólvora', u: ['barril', 'barris'], c: 'barrilete', v: 12 }, anil: { n: 'Anil', u: ['caixa', 'caixas'], c: 'caixote', v: 14 },
  especiaria: { n: 'Especiarias', u: ['saca', 'sacas'], c: 'saco', v: 16 }, seda: { n: 'Seda', u: ['caixa', 'caixas'], c: 'caixote', v: 22 }, prata: { n: 'Prata', u: ['caixa', 'caixas'], c: 'caixote', v: 30 },
};
/** quantos volumes cabem em cada navio */
export const CABE = { galeao: 60, bergantim: 40, chalupa: 20 };
let solto = {}; const tudo = () => { const m = mundo(); return (m ? m.porao : solto) || {}; }, guarda = (L) => { solto = L; guardaDoMundo('porao', L); }; // sem mundo guardado (viagem de teste), fica só na memória
export const PORAO = {
  /** o que há no porão: { mercadoria: quantos volumes } */ get L() { return tudo(); },
  total: () => Object.values(tudo()).reduce((a, b) => a + b, 0), cabem: () => CABE[NAVIO.id] || 40, livre: () => max(0, PORAO.cabem() - PORAO.total()),
  /** guarda n volumes; devolve quantos couberam */
  poe(k, n = 1) { if (!MERC[k]) return 0; const q = min(n, PORAO.livre()); if (q > 0) { const L = { ...tudo() }; L[k] = (L[k] || 0) + q; guarda(L); } return q; },
  tira(k, n = 1) { const L = { ...tudo() }, q = min(n, L[k] || 0); if (q > 0) { L[k] -= q; if (!L[k]) delete L[k]; guarda(L); } return q; },
  /** quanto vale tudo, pelo preço de base */
  valor: () => Object.entries(tudo()).reduce((a, [k, n]) => a + (MERC[k] ? MERC[k].v * n : 0), 0),
};
export const conta = (k, n) => `${n} ${MERC[k].u[n === 1 ? 0 : 1]} de ${MERC[k].n.toLowerCase()}`;
/** o que cada tipo de navio costuma levar: [mercadoria, quanto aparece] */
const LEVA_ = { mercante: [['farinha', 3], ['couro', 3], ['acucar', 4], ['algodao', 3], ['tinta', 2], ['rum', 3], ['tabaco', 3], ['cacau', 2], ['vinho', 2], ['anil', 1.2], ['especiaria', 1], ['seda', .7]], pesca: [['peixe', 1]], marinha: [['polvora', 4], ['vinho', 2], ['farinha', 3], ['prata', 1], ['couro', 1]], cinzas: [['polvora', 3], ['rum', 4], ['tabaco', 2], ['prata', .8], ['seda', .8], ['especiaria', 1]] };
const QTO = { mercante: { chalupa: [4, 6], bergantim: [8, 12], galeao: [14, 20] }, pesca: { chalupa: [2, 4], bergantim: [4, 6], galeao: [5, 8] }, marinha: { chalupa: [2, 4], bergantim: [5, 7], galeao: [8, 12] }, cinzas: { chalupa: [3, 5], bergantim: [6, 9], galeao: [9, 14] } };
/** sorteia a carga de um navio: uma lista de mercadorias, poucas de cada vez, como num porão de verdade */
export function cargaDe(tipo, id, r = Math.random) {
  const T = LEVA_[tipo] || LEVA_.mercante, [a, b] = (QTO[tipo] || QTO.mercante)[id] || [6, 9], n = round(a + r() * (b - a)), q = min(T.length, id === 'galeao' ? 4 : id === 'bergantim' ? 3 : 2), E = [], R = [...T]; for (let i = 0; i < q; i++) { let s = R.reduce((x, y) => x + y[1], 0) * r(), k = 0; while (k < R.length - 1 && (s -= R[k][1]) > 0) k++; E.push(R.splice(k, 1)[0][0]); }
  const L = []; for (let i = 0; i < n; i++) L.push(E[min(E.length - 1, Math.floor(r() * r() * 1.15 * E.length))]); return L.sort((x, y) => MERC[y].v - MERC[x].v);
}
