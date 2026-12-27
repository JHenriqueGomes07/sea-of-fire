// A bordada: do leme, o botão de atacar manda os canhões de um lado atirarem, um atrás do outro. Nas visões de fora, o alcance deles aparece desenhado em cima das ondas.
import { V3 } from './nucleo.js';
import { JOG, CAM, ALTO, vistaAgora } from './jogador.js';
import { NAVIO } from './navio.js';
import { UA } from './agua.js';
import { dispara, MIRAS, LEVA, aviso } from './acoes.js';
import { TRIP } from './tripulacao.js';
const { sin, cos, min, max, abs, hypot, atan2, random, exp } = Math, ARCO = .42, LONGE = 215, RECARGA = 5.4;
/** lado: para onde vai a bordada (1 = bombordo, -1 = estibordo, 0 = nenhum); alvo: o inimigo mais perto; certo: ele está na mira; cheia: quanto cada lado tem carregado */
export const BORDADA = { lado: 0, alvo: null, certo: false, cheia: { 1: 1, '-1': 1 }, d: 0 };
const FILA = [], _a = V3(), _b = V3(), luz = { 1: 0, '-1': 0 }, quente = { 1: 0, '-1': 0 }; let tAv = 0, mostra = 0, mudo = 0, el = null;
/** o inimigo mais perto, no mundo, até d metros */
function inimigo(d) { let m = null; for (const f of MIRAS) { const p = f(); if (!p) continue; const q = hypot(p.x - NAVIO.x, p.z - NAVIO.z); if (q < d) { d = q; m = p; } } BORDADA.d = m ? d : 0; return m; }
/** o ponto p visto do navio: [quanto para o lado, quanto para a frente] */
const doNavio = (p, o) => { const s = sin(NAVIO.dir), c = cos(NAVIO.dir), x = p.x - NAVIO.x, z = p.z - NAVIO.z; return o.set(x * c - z * s, 0, x * s + z * c); };
const alcanca = (c, l) => abs(l.x) > 8 && l.x * c.s > 0 && hypot(l.x, l.z) < LONGE + 25 && abs(atan2(l.z - c.z, abs(l.x) - c.x)) <= ARCO;
export function bordada() {
  const N = NAVIO; if (!N.canhoes || JOG.modo !== 'leme') return; if (N.atracado || N.manobra) { aviso('No cais os canhões ficam quietos. Zarpe primeiro.'); return; }
  const s = BORDADA.lado; if (!s) { aviso('Olhe para o lado em que quer atirar: os canhões ficam nas laterais do navio.'); return; }
  const L = N.canhoes.filter((c) => c.s === s && c.t <= 0 && !c.fila).sort((a, b) => b.z - a.z); mostra = 6; if (!L.length) { JOG.som('clique'); if (tAv <= 0) { tAv = 6; aviso('Recarregando os canhões deste lado…'); } return; }
  const r = TRIP.L.find((m) => m.quem === 'ruivo') || TRIP.L[0]; if (r && random() < .6) r.g.diz('ja'); L.forEach((c, i) => { c.fila = true; FILA.push([.10 + i * .15 + random() * .06, c]); const m = TRIP.L.find((o) => o.can === c); if (m && !m.g.conv) m.g.gesto('interage', { de: .3, ate: 1.7, ritmo: 1.3 }); });
}
LEVA.bordada = bordada;
function atirou(c) {
  c.fila = false; const p = BORDADA.alvo, l = p && doNavio(p, _a); if (p && alcanca(c, l)) { const r = .7 + BORDADA.d * .017, e = () => (random() + random() - 1) * r; dispara(c, _b.set(p.x + e(), p.y + e() * .6, p.z + e())); } else dispara(c, null); c.t = RECARGA + random() * .9; mudo = .5;
}
export function atualizaBordada(dt) {
  const N = NAVIO, B = BORDADA, leme = JOG.modo === 'leme' && !!N.canhoes; tAv -= dt; mostra = max(0, mostra - dt); for (let i = FILA.length - 1; i >= 0; i--) if ((FILA[i][0] -= dt) <= 0) { const c = FILA[i][1]; FILA.splice(i, 1); atirou(c); }
  B.alvo = leme && !N.atracado ? inimigo(620) : null; const v = vistaAgora(), alto = v > 3; ALTO.alvo = alto && B.alvo && B.d < 330 ? B.alvo : null; if (!leme) { UA.uMiraF.value.set(0, 0, 0, 0); luz[1] = luz[-1] = 0; if (el) el = null; return; }
  const l = B.alvo && B.d < LONGE * 1.4 ? doNavio(B.alvo, _a) : null, q = sin(CAM.yaw - N.dir) * (v === 2 ? -1 : 1); B.lado = !alto && abs(q) > .42 ? (q > 0 ? 1 : -1) : l && abs(l.x) > 4 ? (l.x > 0 ? 1 : -1) : abs(q) > .25 ? (q > 0 ? 1 : -1) : 0;
  let zc = 0; B.certo = false; for (const s of [1, -1]) { const L = N.canhoes.filter((c) => c.s === s); let k = 0; for (const c of L) k += c.t <= 0 ? 1 : 1 - min(1, c.t / RECARGA); B.cheia[s] = L.length ? k / L.length : 0; const na = !!l && L.some((c) => alcanca(c, l)); if (na && B.lado === s) B.certo = true; quente[s] += ((na ? 1 : 0) - quente[s]) * (1 - exp(-dt * 7)); }
  for (const c of N.canhoes) zc += c.z / N.canhoes.length; const ve = !N.atracado && !N.manobra && v !== 1 && v !== 2 && (alto || (B.alvo && B.d < 420) || mostra > 0); for (const s of [1, -1]) luz[s] += ((ve ? (B.lado === s ? 1 : v === 5 ? .34 : 0) * (.35 + .65 * B.cheia[s]) : 0) - luz[s]) * (1 - exp(-dt * 5)); // o lado escolhido fica mais claro; recarregando, ele apaga
  UA.uMira.value.set(N.x + sin(N.dir) * zc, N.z + cos(N.dir) * zc, N.dir, N.f.meia || 5); UA.uMiraF.value.set(luz[1], luz[-1], quente[1], quente[-1]); void mudo;
}
/** as bolinhas dos canhões no painel do leme: uma por canhão, cheia quando está pronto */
export function painelCanhoes(caixa) {
  const N = NAVIO; if (!N.canhoes) return; const n = N.canhoes.length; if (caixa.n !== n) { caixa.n = n; caixa.replaceChildren(...[1, -1].map((s) => { const g = document.createElement('span'); g.className = 'lado'; g.c = N.canhoes.filter((c) => c.s === s).sort((a, b) => b.z - a.z); g.append(...g.c.map(() => document.createElement('i'))); return g; })); el = caixa; }
  [...caixa.children].forEach((g, k) => { g.classList.toggle('vai', BORDADA.lado === (k ? -1 : 1)); g.classList.toggle('certo', BORDADA.certo && BORDADA.lado === (k ? -1 : 1)); g.c.forEach((c, i) => { const v = c.t <= 0 ? '1' : (1 - min(1, c.t / RECARGA)).toFixed(1); const e = g.children[i]; if (e.v !== v) { e.v = v; e.style.setProperty('--v', v); } }); });
}
