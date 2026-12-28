// Peças das telas: criar elementos, desenhos a tinta, teclas, lacres e enfeites de livro antigo.
import { EMB, ICO } from './icones.js';
import { AP, numero } from './aparelho.js';
/** cria um elemento: h('div.classe', { atributos }, filhos...) */
export function h(tag, at = {}, ...f) {
  const [t, ...cl] = tag.split('.'), e = document.createElement(t || 'div'); if (cl.length) e.className = cl.join(' ');
  for (const k in at) { const v = at[k]; if (v == null || v === false) continue; if (k === 'ao') e.addEventListener('click', v); else if (k === 'css') e.style.cssText = v; else if (k === 'html') e.innerHTML = v; else if (typeof v === 'function' || typeof v === 'object') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...f.flat(3).filter((x) => x != null && x !== false && x !== '')); return e;
}
const S = 'http://www.w3.org/2000/svg';
export function svg(vb, conteudo, cls = '') { const s = document.createElementNS(S, 'svg'); s.setAttribute('viewBox', vb); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls); s.innerHTML = conteudo; return s; }
/** desenhos feitos à mão para o painel: vida, fruta da sacola e porta-voz das ordens */
Object.assign(ICO, { coracao: 'M50 88C22 66 9 51 9 33C9 19 19 11 30 11C39 11 46 16 50 24C54 16 61 11 70 11C81 11 91 19 91 33C91 51 78 66 50 88Z', fruta: 'M53 31C71 23 91 37 89 59C87 81 67 92 47 90C25 88 11 73 14 53C17 37 34 27 48 32C46 25 42 19 35 15L41 8C49 14 53 22 53 31ZM57 25C60 12 74 6 89 10C85 22 71 30 57 25ZM27 58C27 48 33 42 42 41L43 46C36 47 32 51 32 58Z', ordens: 'M7 41L25 39L70 15C76 25 79 37 79 50C79 63 76 75 70 85L25 61L7 59ZM30 65L42 71L46 88L35 88ZM85 34L95 27L98 32L88 39ZM87 47L100 47L100 53L87 53ZM88 61L98 68L95 73L85 66Z' });
export const caminho = (n) => ICO[n] || EMB[n] || '';
export const ico = (n, cls = '') => svg('0 0 100 100', `<path fill-rule="evenodd" d="${caminho(n)}"/>`, ('ico ' + cls).trim());
export const EMBLEMAS = Object.keys(EMB);
/** sorteio com semente: a mesma peça sai sempre igual */
export const sorte = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- a mão que aponta (como nas margens dos livros antigos)
export const mao = (cls = '') => svg('0 0 132 72', `<g stroke-linejoin="round" stroke-linecap="round"><path d="M3 17C9 14 16 13 22 13C25 27 26 45 24 60C17 62 10 62 4 60C1 46 1 31 3 17Z" fill="currentColor"/><path d="M22 15C27 12 32 13 35 16C39 16 41 20 40 24C44 27 44 32 41 35C44 39 43 45 39 47C40 52 37 57 32 57C30 61 26 62 24 60C26 45 25 27 22 15Z" fill="var(--pele)" stroke="currentColor" stroke-width="2.600"/><path d="M27 21C30 23 33 23 35 21M28 30C32 32 35 31 37 29M28 39C32 41 35 40 37 38M27 48C30 50 33 49 35 47" fill="none" stroke="currentColor" stroke-width="1.700"/><path d="M39 21C44 17 49 13 55 10C62 6.500 72 6 79 9C83 11 83 16 79 17.500C74 19 69 18.500 65 20C72 21 84 21.500 96 22C107 22.500 117 23 123 25C129 27 130 33 126 36C122 38.500 112 38.500 104 38.500L86 39C91 41 92 46 88.500 49C91 52 90 57 86 59C86 63 82 66 77 66C68 66.500 57 65 49 61C45 59 42 55 39 52C43 46 44 40 41 35C44 31 43 26 39 21Z" fill="var(--pele)" stroke="currentColor" stroke-width="3"/><path d="M86 39C80 39.500 74 39 69 37.500M88.500 49C82 50.500 74 50 68 48M86 59C80 60 73 59.500 67 57" fill="none" stroke="currentColor" stroke-width="2.400"/><path d="M65 20C60 21.500 57 24 55 27M117 27.500C120 27.300 123 28 124.500 29.500M73 10.500C76 10.500 78 11.500 79 13" fill="none" stroke="currentColor" stroke-width="1.700"/><path d="M47 27C50 30 50 34 49 38M52 45C56 46 59 46 62 45M50 52C54 54 58 55 62 54.500M96 34.500L108 34.800M80 34L91 34.300M74 44.500L82 45.300M73 54.500L80 55.200" fill="none" stroke="currentColor" stroke-width="1.300" opacity=".75"/><circle cx="14" cy="24" r="2.200" fill="var(--pele)"/><circle cx="14.500" cy="37" r="2.200" fill="var(--pele)"/><circle cx="14" cy="50" r="2.200" fill="var(--pele)"/></g>`, ('mao ' + cls).trim());

// ---------------------------------------------------------------- enfeites a tinta
/** vinheta embaixo dos títulos: losango no meio, dois caracóis e fios que afinam */
export const vinheta = (cls = '') => svg('0 0 400 28', '<path d="M200 5L207.500 14L200 23L192.500 14Z"/><path d="M182 11.500L185 14L182 16.500L179 14ZM218 11.500L221 14L218 16.500L215 14Z"/><path d="M174 14C150 11.500 80 13 6 14C80 15 150 16.500 174 14ZM226 14C250 11.500 320 13 394 14C320 15 250 16.500 226 14Z"/><path d="M171 13C165 3 151 3 150 10C149.500 15 157 16.500 158.500 11.500C157 14.500 152.500 13.500 153 10C154 6 163 5.500 171 13ZM229 13C235 3 249 3 250 10C250.500 15 243 16.500 241.500 11.500C243 14.500 247.500 13.500 247 10C246 6 237 5.500 229 13Z"/>', ('vinheta ' + cls).trim());
export const titulo = (t, tag = 'h2') => [h(tag, {}, t), vinheta()];
/** lacre de medalha (0 a 19) */
export const lacre = (i, cls = '') => h('i.lacre' + (cls ? '.' + cls : ''), { css: `background-position:${(i % 4) / 3 * 100}% ${Math.floor(i / 4) / 6 * 100}%` });
/** nota de 1 a 5 em losangos cheios e vazados */
export const nota = (n, m = 5) => h('span.nota', { role: 'img', 'aria-label': `${n} de ${m}` }, svg(`0 0 ${m * 22} 20`, Array.from({ length: m }, (_, i) => `<path d="M${i * 22 + 10} 1.500L${i * 22 + 18.5} 10L${i * 22 + 10} 18.500L${i * 22 + 1.5} 10Z" ${i < n ? 'fill="currentColor"' : 'fill="none"'} stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/>`).join('')));
/** laço de tinta em volta do que está escolhido */
export const laco = () => { const e = svg('0 0 100 100', '<path d="M52 4C25 2 5 21 5 50C5 79 25 97 52 96C80 95 96 77 96 49C96 22 77 5 44 7" fill="none" stroke="currentColor" stroke-linecap="round" vector-effect="non-scaling-stroke"/>', 'laco'); e.setAttribute('preserveAspectRatio', 'none'); return e; };
/** retalho de pano com a beirada em zigue-zague, como amostra de alfaiate */
export const zigue = (() => { const p = [], n = 9, d = 4.5; for (let l = 0; l < 4; l++) for (let i = 0; i < n * 2; i++) { const t = d + i / (n * 2) * (100 - 2 * d), q = i % 2 ? 0 : d; const [x, y] = l === 0 ? [t, q] : l === 1 ? [100 - q, t] : l === 2 ? [100 - t, 100 - q] : [q, 100 - t]; p.push(`${x.toFixed(1)}% ${y.toFixed(1)}%`); } return `polygon(${p.join(',')})`; })();
/** mancha de tinta redonda (pele e cabelo) */
export const mancha = (() => { const r = sorte(9), p = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, q = 46 + r() * 4 - (i % 5 === 0 ? 3 : 0); p.push(`${(50 + Math.cos(a) * q).toFixed(1)}% ${(50 + Math.sin(a) * q).toFixed(1)}%`); } return `polygon(${p.join(',')})`; })();

// ---------------------------------------------------------------- teclas e botões do controle, desenhados a tinta
const SIMB = { x: 'M24 30L31 23L50 43L69 23L77 30L57 50L77 69L70 77L50 57L31 77L23 70L43 50Z', o: 'M50 20C67 20 80 33 80 50C80 67 67 80 50 80C33 80 20 67 20 50C20 33 33 20 50 20ZM50 31C39 31 31 39 31 50C31 61 39 69 50 69C61 69 69 61 69 50C69 39 61 31 50 31Z', q: 'M23 24L77 23L76 77L24 76ZM34 35L34 66L66 66L65 34Z', t: 'M50 17L84 74L16 75ZM50 38L34 65L66 65Z', linhas: 'M24 30L76 28L76 37L24 38ZM24 47L77 46L76 55L23 55ZM25 64L76 63L75 72L24 72Z' };
const MAPA = {
  xbox: { sel: 'A', volta: 'B', extra: 'X', opc: 'Y', info: '#linhas', usar: 'X', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT' },
  ps: { sel: '#x', volta: '#o', extra: '#q', opc: '#t', info: '#linhas', usar: '#q', lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2' },
  nintendo: { sel: 'A', volta: 'B', extra: 'Y', opc: 'X', info: '+', usar: 'Y', lb: 'L', rb: 'R', lt: 'ZL', rt: 'ZR' },
  get joystick() { const n = (i) => String(numero(i)); return { sel: n(0), volta: n(1), extra: n(2), opc: n(3), info: n(9), usar: n(2), lb: n(4), rb: n(5), lt: n(6), rt: n(7) }; },
  teclado: { sel: 'Enter', volta: 'Esc', extra: 'X', opc: 'C', info: 'I', usar: 'E', lb: 'Q', rb: 'E', lt: '1', rt: 'P' },
};
const GL = new Set(), mapa = (m) => MAPA[m || (AP.modo === 'controle' ? AP.marca : 'teclado')];
function pinta(e) { const m = e.dataset.m || (AP.modo === 'controle' ? AP.marca : 'teclado'), t = mapa(m)[e.dataset.g]; if (!t) return; e.className = 'glifo ' + (m === 'teclado' ? 'tecla' : t[0] === '#' || t.length === 1 || m === 'joystick' ? 'bola' : 'aba'); if (t[0] === '#') e.replaceChildren(svg('0 0 100 100', `<path fill-rule="evenodd" d="${SIMB[t.slice(1)]}"/>`)); else e.textContent = t; }
AP.ouve.add(() => { for (const r of GL) { const e = r.deref ? r.deref() : r; if (e) pinta(e); else GL.delete(r); } });
/** acao: sel, volta, extra...; m: marca fixa, para mostrar os botões de um controle que não é o que está em uso */
export function glifo(acao, m) { const e = h('span.glifo', { 'data-g': acao, 'data-m': m, 'aria-hidden': 'true' }); GL.add(typeof WeakRef === 'undefined' ? e : new WeakRef(e)); pinta(e); return e; }
export const simbolo = (q) => SIMB[q];
/** nome do botão no aparelho atual (ou na marca m), para frases */
export const nomeBotao = (a, m) => { const q = mapa(m)[a]; return q ? ({ '#x': 'X', '#o': 'bola', '#q': 'quadrado', '#t': 'triângulo', '#linhas': 'Menu' }[q] || q) : ''; };

// ---------------------------------------------------------------- estandarte da irmandade
const PANO = 'M2 6C24 -2 44 14 68 9C96 3 116 -1 148 8L143 27L147 48L142 70L146 93C116 101 94 88 68 95C44 101 24 90 3 96L5 60L1 34Z'; let nB = 0;
/** bandeira desenhada (mesmas cores da bandeira do navio) */
export function bandeira(g, cls = '') { const i = 'pano' + nB++; return svg('0 0 150 100', `<defs><linearGradient id="${i}"><stop offset="0" stop-color="#000" stop-opacity=".30"/><stop offset=".20" stop-color="#fff" stop-opacity=".14"/><stop offset=".44" stop-color="#000" stop-opacity=".27"/><stop offset=".70" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient></defs><path d="${PANO}" fill="${g.cor}"/><g transform="translate(41 16) scale(.68)"><path fill-rule="evenodd" d="${caminho(g.emb)}" fill="${g.tinta}"/></g><path d="${PANO}" fill="url(#${i})"/>`, ('flamula ' + cls).trim()); }
