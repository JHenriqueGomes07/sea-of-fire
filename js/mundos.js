// Os mundos guardados: cada um tem nome, navio, hora do dia, o ponto onde a viagem parou, as ilhas já vistas e os baús já abertos.
import { le, guarda } from './opcoes.js';
import { PERFIL, pirata, feitoLista, NAVIOS } from './perfil.js';
const CH = 'sof_mundos', num = (v) => (Array.isArray(v) ? [...new Set(v.filter(Number.isInteger))] : []); export const CABEM = 8;
const arruma = (m) => ({ id: String(m.id || 'm' + Date.now().toString(36)), nome: String(m.nome || 'Mar da Brasa').trim().slice(0, 18) || 'Mar da Brasa', navio: NAVIOS.some((n) => n.id === m.navio) ? m.navio : 'galeao', hora: [0, 1, 2].includes(m.hora) ? m.hora : 0, criado: +m.criado || Date.now(), visto: +m.visto || Date.now(), est: m.est && typeof m.est === 'object' && [m.est.x, m.est.y, m.est.z].every(Number.isFinite) ? m.est : null, ilhas: num(m.ilhas), baus: num(m.baus), farois: num(m.farois), missoes: num(m.missoes), rumo: Number.isInteger(m.rumo) ? m.rumo : null, mapa: Number.isInteger(m.mapa) ? m.mapa : null, porao: m.porao && typeof m.porao === 'object' && !Array.isArray(m.porao) ? Object.fromEntries(Object.entries(m.porao).filter(([k, v]) => /^[a-z]{2,14}$/.test(k) && Number.isInteger(v) && v > 0).map(([k, v]) => [k, Math.min(v, 200)])) : {}, moedas: m.moedas && typeof m.moedas === 'object' && !Array.isArray(m.moedas) ? Object.fromEntries(Object.entries(m.moedas).filter(([k, v]) => /^\d{1,3}$/.test(k) && Array.isArray(v) && v.every(Number.isInteger))) : {} });
let D = null; try { const o = JSON.parse(le(CH) || 'null'); if (o && Array.isArray(o.lista)) D = { ativo: o.ativo || null, lista: o.lista.filter((m) => m && typeof m === 'object').slice(0, CABEM).map(arruma) }; } catch (e) {}
if (!D) { // quem já jogava antes de existirem mundos não perde nada: a viagem antiga vira o primeiro mundo
  D = { ativo: null, lista: [] }; const f = pirata().feitos; if ([f.ilhas, f.baus, f.navios].some((l) => Array.isArray(l) && l.length)) { const m = arruma({ id: 'm1', nome: 'Mar da Brasa', navio: PERFIL.navio, hora: PERFIL.hora, ilhas: f.ilhas, baus: f.baus, rumo: pirata().rumo }); D.lista.push(m); D.ativo = m.id; }
}
const salva = () => guarda(CH, JSON.stringify(D));
/** o mundo em que se está jogando (ou o último) */
export const mundo = () => D.lista.find((m) => m.id === D.ativo) || null;
export const mundos = () => [...D.lista].sort((a, b) => b.visto - a.visto);
export function criaMundo(nome, navio, hora) { if (D.lista.length >= CABEM) return null; const m = arruma({ nome, navio, hora }); D.lista.push(m); D.ativo = m.id; salva(); return m; }
export function usaMundo(id) { const m = D.lista.find((q) => q.id === id); if (!m) return null; D.ativo = id; m.visto = Date.now(); salva(); return m; }
export function apagaMundo(id) { D.lista = D.lista.filter((m) => m.id !== id); if (D.ativo === id) D.ativo = D.lista.length ? mundos()[0].id : null; salva(); }
/** outro navio: a viagem recomeça no cais, com as ilhas e os baús do jeito que estavam */
export function trocaNavio(id, navio, hora) { const m = usaMundo(id); if (!m) return null; Object.assign(m, { navio, hora, est: null }); salva(); return m; }
/** guarda onde a viagem parou */
export function guardaViagem(est) { const m = mundo(); if (!m || !est || !est.navio) return; m.est = est; m.navio = est.navio; m.hora = est.hora; m.visto = Date.now(); salva(); }
// ilhas vistas, baús abertos e rumo valem só para este mundo; as conquistas do pirata continuam contando tudo
export const doMundo = (k) => { const m = mundo(), l = m ? m[k] : pirata().feitos[k]; return Array.isArray(l) ? l : []; };
export function anota(k, id) { const novo = feitoLista(k, id), m = mundo(); if (!m) return novo; if (m[k].includes(id)) return false; m[k].push(id); salva(); return true; }
/** guarda um valor só deste mundo (o porão do navio) */
export function guardaDoMundo(k, v) { const m = mundo(); if (!m) return; m[k] = v; salva(); }
export const rumoDoMundo = () => { const r = (mundo() || pirata()).rumo; return Number.isInteger(r) ? r : null; };
export function poeRumo(i) { (mundo() || pirata()).rumo = Number.isInteger(i) ? i : null; salva(); }
