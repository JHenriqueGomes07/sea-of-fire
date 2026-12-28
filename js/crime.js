// O cartaz de procurado: cada crime no mar aumenta a recompensa pela cabeça do pirata. Sem crime, a Marinha Real deixa passar.
import { pirata, salvaPerfil } from './perfil.js';
import { h, ico } from './pecas.js';
const { min, max, round, floor } = Math;
/** quanto cada crime soma na recompensa (moedas) */
export const CRIME = { atira: 40, saque: 30, afunda: 150, pesca: 60, marinha: 80, afundaMarinha: 250 };
export const TETO = 1500;
/** a recompensa de agora (0 = nome limpo) */
export const recompensa = () => floor(pirata().crime || 0);
export const procurado = () => recompensa() >= 10;
let quieto = 0, el = null, visto = -1, pulsa = 0;
/** soma um crime; devolve a recompensa nova */
export function comete(q) { const p = pirata(); p.crime = min(TETO, (p.crime || 0) + q); p.crimeMaior = max(p.crimeMaior || 0, round(p.crime)); quieto = 0; pulsa = 2.5; salvaPerfil(); return recompensa(); }
export function perdoa(q = 1e9) { const p = pirata(); p.crime = max(0, (p.crime || 0) - q); if (p.crime < 10) p.crime = 0; salvaPerfil(); }
/** paga a multa: tira o ouro e limpa o nome. Devolve false se faltou moeda */
export function paga() { const p = pirata(), q = recompensa(); if (p.ouro < q) return false; p.ouro -= q; p.crime = 0; salvaPerfil(); return true; }
/** a cada quadro: com a Marinha longe, o povo vai esquecendo; e o cartaz na tela */
export function atualizaCrime(dt, joga, vigiado) {
  const p = pirata(); if (joga && p.crime > 0) { quieto = vigiado ? 0 : quieto + dt; if (quieto > 45) { p.crime = max(0, p.crime - dt * .42); if (p.crime < 10) { p.crime = 0; salvaPerfil(); } } } pulsa = max(0, pulsa - dt); const r = round((p.crime || 0) / 5) * 5; if (r === visto) return; visto = r;
  if (!el) { const hud = document.getElementById('lado'); if (!hud) return; hud.append(el = h('div', { id: 'procurado', hidden: true, role: 'status' }, h('b', {}, 'Procurado'), h('span.moedas', {}, ico('moeda'), el_n = h('i')))); } el.hidden = r < 10; el_n.textContent = r; if (pulsa > 0) { el.classList.remove('novo'); void el.offsetWidth; el.classList.add('novo'); }
}
let el_n = null;
