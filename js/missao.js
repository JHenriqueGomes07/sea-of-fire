// Missões: a tira de papel que diz o que falta fazer, a marca na bússola e o que já foi feito neste mundo.
import { doMundo, anota } from './mundos.js';
import { h, ico } from './pecas.js';
import { LUGAR } from './mundo.js';
import { ILHAS } from './mapa.js';
import { U } from './nucleo.js';
import { JOG } from './jogador.js';
const { max, ceil, hypot } = Math;
/** t: o que fazer agora; p: lugar (na ilha) ou função que devolve; ilha: número da ilha; conta: segundos que faltam (0 = sem pressa) */
export const MISSAO = { t: '', p: null, ilha: -1, nome: '', conta: 0, vivo: 0 };
/** passos já feitos neste mundo (números; 101… são os do Forte do Vigia) */
export const fez = (n) => doMundo('missoes').includes(n);
/** para quem chega a uma construção antes da hora: com quem falar primeiro */
export const cedo = () => (fez(107) ? 'Fale com o velho Baltazar, na vila.' : 'Comece pelos boatos da Dona Rosa, na taverna da vila.');
export const marcaPasso = (n) => anota('missoes', n);
/** as missões, na ordem: primeiro passo (o boato), último passo, ilha, nome e o que aparece longe dela */
export const MISSOES = [{ ini: 101, fim: 107, ilha: 5, nome: 'Forte do Vigia', rumo: 'Navegue até o Forte do Vigia, no Ilhéu do Vigia' }];
/** quem quer saber em que ilha o jogador está (gente que muda de lugar depois de uma missão) */
export const CHEGA = [];
export const missaoDeAgora = () => MISSOES.find((m) => fez(m.ini) && !fez(m.fim)) || null;
let ant = '', antC = '', tq = 0, tv = 0;
/** muda o que falta fazer */
export function falta(t, { p = null, ilha = -1, nome = '', mudo = false } = {}) { if (MISSAO.t === t && MISSAO.ilha === ilha) { MISSAO.p = p; return; } MISSAO.t = t; MISSAO.p = p; MISSAO.ilha = ilha; MISSAO.nome = nome || t; MISSAO.vivo = 14; if (t && !mudo) JOG.som('descobre'); }
export const acabou = () => { MISSAO.t = ''; MISSAO.p = null; MISSAO.ilha = -1; MISSAO.conta = 0; };
const aqui = () => !!LUGAR.aqui && LUGAR.aqui.i === MISSAO.ilha;
/** para a bússola: [tipo, dx, dz, nome, peso] ou null */
export function marcaMissao() { if (!MISSAO.t || MISSAO.ilha < 0) return null; if (aqui()) { const p = typeof MISSAO.p === 'function' ? MISSAO.p() : MISSAO.p; if (!p) return null; return ['missao', p.x - JOG.p.x, p.z - JOG.p.z, MISSAO.nome, 1]; } const q = ILHAS[MISSAO.ilha]; return ['missao', q.x - JOG.p.x - U.uOrig.value.x, q.z - JOG.p.z - U.uOrig.value.y, MISSAO.nome === MISSAO.t ? q.n : MISSAO.nome, 1]; }
export const missaoAqui = () => !!MISSAO.t && aqui() && !!MISSAO.p;
/** a cada quadro: escreve a tira. Na ilha da missão ela fica; longe dela aparece só um pouco */
export function quadroMissao(dt, joga) {
  if (joga && (tv -= dt) <= 0) { tv = 1.5; if (LUGAR.aqui) for (const f of CHEGA) f(LUGAR.aqui); const m = missaoDeAgora(); if (m && !(LUGAR.aqui && LUGAR.aqui.i === m.ilha && LUGAR.aqui.obra)) falta(m.rumo, { ilha: m.ilha, nome: m.nome, mudo: true }); } /* longe da ilha, a tira lembra para onde ir */
  if (MISSAO.vivo > 0) MISSAO.vivo -= dt; const e = document.getElementById('alvo'); if (!e) return; const v = joga && !!MISSAO.t && (aqui() || MISSAO.vivo > 0 || MISSAO.conta > 0); if ((tq -= dt) > 0 && !v === e.hidden) return; tq = .1; const c = MISSAO.conta > 0 ? String(ceil(MISSAO.conta)) : '';
  if (v && (ant !== MISSAO.t || antC !== c)) { const novo = ant !== MISSAO.t; ant = MISSAO.t; antC = c; e.replaceChildren(ico(c ? 'ampulheta' : 'chama'), h('span', {}, MISSAO.t, c ? h('b', {}, c) : null)); e.classList.toggle('pressa', !!c); if (novo) { e.classList.remove('novo'); void e.offsetWidth; e.classList.add('novo'); } } if (e.hidden === v) e.hidden = !v; void max; void hypot;
}
