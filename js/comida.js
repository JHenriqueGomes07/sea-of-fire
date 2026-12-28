// Comida que devolve a vida: o que se come na hora (taverna) e o que vai na sacola para comer no mar (feira).
import { VIDA } from './feras.js';
import { pirata, salvaPerfil } from './perfil.js';
import { JOG, ENT, age } from './jogador.js';
import { aviso } from './acoes.js';
import { toca } from './som.js';
const { min, floor } = Math;
export const COMIDA = {
  pao: { nome: 'Pão com toucinho', texto: 'Recupera um terço da vida.', preco: 7, v: .35 },
  caldo: { nome: 'Caldo de peixe', texto: 'Bem quente. Recupera mais da metade da vida.', preco: 12, v: .60, gole: true },
  ensopado: { nome: 'Ensopado da casa', texto: 'Carne, mandioca e pimenta. Enche a vida toda.', preco: 20, v: 1 },
  ponche: { nome: 'Ponche de limão', texto: 'Azedinho e fresco. Recupera um pouco da vida.', preco: 4, v: .15, gole: true },
  remedio: { nome: 'Frasco de remédio', texto: 'Enche a vida toda. Vai na sacola.', preco: 24, v: 1, leva: true, gole: true, cabe: 3 },
  coco: { nome: 'Coco verde', texto: 'Recupera um quarto da vida. Vai na sacola.', preco: 5, v: .25, leva: true },
  manga: { nome: 'Manga madura', texto: 'Recupera um pouco mais que a banana. Vai na sacola.', preco: 4, v: .18, leva: true },
  banana: { nome: 'Banana', texto: 'Recupera um pouco da vida. Vai na sacola.', preco: 2, v: .12, leva: true },
};
export const CABE = 6;
/** a sacola de comida do pirata: { coco: 2, banana: 1 } */
export const sacola = (p = pirata()) => (p.sacola && typeof p.sacola === 'object' ? p.sacola : (p.sacola = {}));
export const naSacola = () => { let n = 0; const s = sacola(); for (const k in COMIDA) if (COMIDA[k].leva) n += s[k] | 0; return n; };
export const cheia = () => VIDA.v > .985;
/** ganha vida de verdade; devolve quanto por cento ela está */
export function cura(v) { VIDA.v = min(1, VIDA.v + v); VIDA.mostra = 5; return Math.round(VIDA.v * 100); }
/** compra uma comida: 'comeu', 'levou', 'ouro' (falta dinheiro), 'cheia' (não está com fome) ou 'sacola' (não cabe mais) */
export function compraComida(k, de = false) { const q = COMIDA[k], p = pirata(); if (!q.leva && cheia()) return 'cheia'; const s = sacola(p); if (q.leva && (s[k] | 0) >= (q.cabe || CABE)) return 'sacola'; if (!de) { if (p.ouro < q.preco) return 'ouro'; p.ouro -= q.preco; } if (q.leva) s[k] = (s[k] | 0) + 1; else cura(q.v); salvaPerfil(); return q.leva ? 'levou' : 'comeu'; }
/** come o que tem na sacola: escolhe a fruta que menos desperdiça */
export function comeDaSacola() {
  if (JOG.acao || !['chao', 'leme', 'senta'].includes(JOG.modo)) return; const s = sacola(), T = Object.keys(COMIDA).filter((k) => COMIDA[k].leva && s[k] > 0); if (!T.length) { aviso('Sua sacola está vazia. Na feira da vila vendem frutas.'); return; } if (cheia()) { aviso('Você está com a vida cheia. Guarde a comida para o mar.'); return; }
  const falta = 1 - VIDA.v, k = T.sort((a, b) => Math.abs(COMIDA[a].v - falta) - Math.abs(COMIDA[b].v - falta))[0]; const pega = () => { s[k]--; salvaPerfil(); const n = cura(COMIDA[k].v); aviso(`${COMIDA[k].nome}: sua vida está em ${n} de 100.`); toca('gente', COMIDA[k].gole ? 'gole' : 'morde', { p: JOG.p, ref: 5, v: .7 }); };
  if (JOG.modo !== 'chao') return pega(); let ja = false; age('pega', { masc: 'cima', de: .55, ate: 1.9, ritmo: 1.25, quadro: (t) => { if (t > 1.1 && !ja) { ja = true; pega(); } } });
}
