// As vozes gravadas da abordagem: os capitães dos outros navios e os seus três homens. O texto fica em falasbordo.js e o som em sons/bordo.mp3 (os dois saem de ferramentas/bordo_falas.py).
import { V3 } from './nucleo.js';
import { SOM, toca, temSom, naFolha, carregaSom, soltaSom } from './som.js';
import { legenda } from './legenda.js';
import { cala } from './vozescidade.js';
import { BORDO } from './falasbordo.js';
const { floor, random, max } = Math, USO = {};
/** pede a folha de vozes; chamado quando os ganchos voam */
export function trazVozes() { const L = ['bordo', 'cidade'].filter(temSom); if (L.length) carregaSom(L).catch(() => {}); }
/** esquece a folha: a abordagem acabou */
export function levaVozes() { soltaSom('bordo'); }
/** o que a voz v sabe dizer na situação k (frases escritas) */
export const frases = (v, k) => (BORDO[v] && BORDO[v][k]) || [];
/** a pessoa e diz uma frase da voz v. i: qual delas (senão, sorteia sem repetir a última); longe: até onde se ouve e se lê. Devolve quantos segundos dura */
export function fala(e, v, k, { i, longe = 12, legendada = true, forca = 1 } = {}) {
  const L = frases(v, k); if (!L.length || !e || !e.cabeca) return 0; const g = v + '_' + k; let n = i ?? floor(random() * L.length); if (i === undefined && L.length > 1 && USO[g] === n) n = (n + 1) % L.length; USO[g] = n; const t = L[n]; if (!t) return 0; if (e.vozQ) cala(e); if (!e.lab) e.lab = V3();
  let d = .7 + t.length * .058; const q = naFolha('bordo', g) ? toca('bordo', g, { segue: () => e.cabeca(e.lab), ref: longe * .5, v: forca, var: 0, i: n }) : null; if (q && SOM.ctx) { d = max(.5, q.fim - SOM.ctx.currentTime); e.vozQ = q; } e.falou = k; e.falaT = e.falaL = d; if (legendada) legenda(e, t, d + .5, false, longe); return d;
}
