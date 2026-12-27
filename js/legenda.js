// Legendas do que o povo fala por perto: nome e frase, embaixo na tela, como num filme. Dá para desligar em Ajustes.
import { h } from './pecas.js';
import { OPC } from './opcoes.js';
import { PAPO } from './papo.js';
const L = []; let cx = null;
/** mostra o que e disse por t segundos. sempre: aparece mesmo que a pessoa esteja mais longe; leve: dá lugar a quem está conversando (pregão, cumprimento) */
export function legenda(e, txt, t = 3, sempre = false, alc = 11, leve = false) {
  if (OPC.legendas === false || PAPO.on || !txt || (!sempre && e && e.d > alc)) return; if (!cx) { const hud = document.getElementById('hud'); if (!hud) return; hud.append(cx = h('div', { id: 'falas', role: 'log' })); }
  const v = L.find((q) => q.e === e); if (leve && L.some((q) => q !== v && !q.leve)) return; if (v) tira(v); if (!leve) for (const q of [...L]) if (q.leve) tira(q); while (L.length > 1) tira(L[0]); const el = h('p', {}, e && e.nome ? h('b', {}, e.nome + ' ') : null, h('span', {}, txt)); cx.append(el); void el.offsetWidth; el.classList.add('vai'); L.push({ e, el, leve, t: t + .35 });
}
function tira(q) { const i = L.indexOf(q); if (i >= 0) L.splice(i, 1); q.el.remove(); }
export function atualizaLegendas(dt) { for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if ((q.t -= dt) < 0 || PAPO.on) tira(q); else if (q.t < .3) q.el.classList.remove('vai'); } }
