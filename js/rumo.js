// Navegação na tela: a bússola com as ilhas por perto e o rumo marcado, e o letreiro de quando se chega a uma ilha.
import { doMundo, anota, rumoDoMundo, poeRumo } from './mundos.js';
import { h, ico, svg, caminho } from './pecas.js';
import { U, camera, V3 } from './nucleo.js';
import { MAR, LUGAR } from './mundo.js';
import { ILHAS, ARQS } from './mapa.js';
import { JOG } from './jogador.js';
import { NAVIO } from './navio.js';
import { pirata, ganha, salvaPerfil } from './perfil.js';
import { dist } from './carta.js';
import { naBussola } from './marinha.js';
import { cargaPerto } from './batalha.js';
import { procurado } from './crime.js';
import { marcaMissao, missaoAqui } from './missao.js';
import { PISTA } from './pista.js';
const { PI, atan2, hypot, abs, max, min, round } = Math, el = (i) => document.getElementById(i), H = document.documentElement, GR = 180 / PI, CAMPO = 116; // graus que cabem na fita
const VISTA = 2600, d = V3(), volta = (a) => ((a % 360) + 540) % 360 - 180;
export const PREMIO_ILHA = 15;
/** a ilha marcada como destino (número) ou null; fica guardada com o pirata */
export const rumo = () => { const r = rumoDoMundo(); return r !== null && ILHAS[r] ? r : null; };
export function marcaRumo(i) { poeRumo(i); }
export const vistas = () => new Set(doMundo('ilhas'));

let fita, txt, caixa, marcas = [], tq = 0, ultTxt = '', aberta = null, larg = 0;
const NOMES = { 0: 'N', 45: 'NE', 90: 'L', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' }, X_VERM = '<path d="M14 6C38 28 62 60 90 92L82 97C54 74 28 46 6 16ZM88 8C64 26 34 58 10 90L18 96C46 74 74 42 96 14Z"/>', TRI = '<path d="M50 14L88 82C64 76 36 76 12 82Z"/>', VELA = '<path d="M46 6V68H12C16 44 28 20 46 6ZM54 14C74 28 84 46 86 68H54ZM8 77H92L80 95H22Z"/>', CAIXA = '<path d="M12 32L50 14 88 32V72L50 90 12 72Z"/>', DES = { parado: '<path d="M46 8H54V24C70 26 82 38 84 54L94 50 82 74 66 58 76 57C74 45 65 35 54 33V74C66 72 74 66 78 58L88 66C80 80 66 88 50 92 34 88 20 80 12 66L22 58C26 66 34 72 46 74V33C35 35 26 45 24 57L34 58 18 74 6 50 16 54C18 38 30 26 46 24Z"/>', x: X_VERM, ilha: TRI, vela: VELA, marinha: VELA, inimigo: VELA, carga: CAIXA, lugar: '<path fill-rule="evenodd" d="M50 4L90 50 50 96 10 50ZM50 32L66 50 50 68 34 50Z"/>', missao: `<path fill-rule="evenodd" d="${caminho('chama')}"/>` };
export function criaRumo() {
  caixa = el('bussola'); fita = h('div.graus'); for (let g = -180; g <= 540; g += 15) { const n = NOMES[((g % 360) + 360) % 360]; fita.append(h(n ? (n.length === 1 ? 'b.g' : 'b') : 'i', { css: `left:${(g / CAMPO * 100).toFixed(3)}%` }, n || '')); }
  marcas = Array.from({ length: 10 }, () => { const e = h('span.marca', { hidden: true }); e.tipo = ''; return e; }); txt = h('p'); caixa.append(h('div.janela', {}, fita, ...marcas, h('i.ponta')), txt);
}
/** a cada quadro do jogo */
export function quadroRumo(dt, joga) {
  chegada(dt, joga); const r = rumo(), nav = NAVIO.id, NB = joga && nav && JOG.aBordo && !NAVIO.atracado ? naBussola() : [], luta = NB.some((q) => q[0] === 'inimigo' || (q[0] === 'marinha' && procurado())), dn = nav ? hypot(NAVIO.x - JOG.p.x, NAVIO.z - JOG.p.z) : 0, v = joga && !!LUGAR.aqui && (JOG.modo === 'leme' || r !== null || luta || missaoAqui() || PISTA.on || (!JOG.aBordo && dn > 90)); if (v !== aberta) { aberta = v; caixa.hidden = !v; H.classList.toggle('com-rosa', v); larg = 0; } if (!v) return;
  camera.getWorldDirection(d); const g = atan2(d.x, -d.z) * GR; fita.style.transform = `translateX(${(50 - ((g + 360) % 360) / CAMPO * 100).toFixed(3)}%)`; if ((tq -= dt) > 0 && !larg) return; void round;
  const ox = U.uOrig.value.x, oz = U.uOrig.value.y, x = JOG.p.x + ox, z = JOG.p.z + oz, L = []; larg = 0;
  if (r !== null) { const q = ILHAS[r]; L.push(['x', q.x - x, q.z - z, q.n, 1]); } if (nav && !JOG.aBordo && dn > 25 && JOG.modo !== 'leme') L.push(['navio', NAVIO.x - JOG.p.x, NAVIO.z - JOG.p.z, 'Seu navio', 2]);
  { const q = marcaMissao(); if (q) L.push(q); } if (PISTA.on) { const p = PISTA.p(); if (p) L.push(['lugar', p.x - JOG.p.x, p.z - JOG.p.z, PISTA.nome, 1.5]); } for (const [k, n] of NB) L.push([k, n.x - x, n.z - z, k === 'parado' ? n.nome + ', parado' : n.tipo === 'marinha' ? 'Marinha Real' : n.nome, k === 'inimigo' || k === 'parado' || (k === 'marinha' && procurado()) ? 1 : 0]); { const c = joga ? cargaPerto() : null; if (c) L.push(['carga', c.x - x, c.z - z, c.tipo === 'bau' ? 'Baú boiando' : 'Carga boiando', .6]); }
  if (JOG.modo === 'leme' || r !== null) { const P = []; for (const q of ILHAS) if (q.i !== r && q.d < VISTA) P.push(q); P.sort((a, b) => a.d - b.d); for (const q of P.slice(0, max(0, min(6, marcas.length - L.length)))) L.push(['ilha', q.x - x, q.z - z, q.n, 0]); }
  let m = null, md = 1e9; for (let i = 0; i < marcas.length; i++) { const e = marcas[i], q = L[i]; if (!q) { e.hidden = true; continue; } const s = hypot(q[1], q[2]), a = volta(atan2(q[1], -q[2]) * GR - g), fora = abs(a) > CAMPO / 2 - 3; if (fora && !q[4]) { e.hidden = true; continue; } if (e.tipo !== q[0]) { e.tipo = q[0]; e.className = 'marca ' + q[0]; e.replaceChildren(q[0] === 'navio' ? ico('navio') : svg('0 0 100 100', DES[q[0]] || TRI, 'ico')); } e.hidden = false; e.classList.toggle('fora', fora); e.style.left = (50 + max(-CAMPO / 2 + 3, min(CAMPO / 2 - 3, a)) / CAMPO * 100).toFixed(2) + '%'; if (q[0] === 'ilha') e.style.opacity = (1 - .62 * min(1, s / VISTA)).toFixed(2); else e.style.opacity = 1; const k = abs(a) - q[4] * 7; if (abs(a) < 13 && k < md) { md = k; m = [q[3], s]; } }
  if (!m && L.length && L[0][4]) m = [L[0][3], hypot(L[0][1], L[0][2])]; const t = m ? `${m[0]}, ${dist(m[1])}` : ''; if (t !== ultTxt) { ultTxt = t; txt.textContent = t; }
}

// ---------------------------------------------------------------- chegar a uma ilha
let ult = -1, tUlt = 0, tCh = 0, fila = null; const quando = new Map();
function mostra(q, nova) { nova = nova && q.i > 0; const a = ARQS[q.a], e = el('chegou'); e.replaceChildren(h('small', {}, nova ? 'Ilha descoberta' : a && a.r ? a.n : 'Mar Aberto'), h('b', {}, q.n), h('small.pago', {}, nova && q.i ? [ico('moeda'), `+${PREMIO_ILHA} moedas`] : nova && a && a.r ? a.n : '')); e.classList.remove('vai'); void e.offsetWidth; e.classList.add('vai'); tCh = 5.4; }
/** ao começar a viagem ou aparecer numa ilha: não repete o letreiro da ilha onde a pessoa já estava */
export function jaEstou(i = -1) { ult = i; tUlt = 0; fila = null; }
function chegada(dt, joga) {
  if (tCh > 0 && (tCh -= dt) <= 0) el('chegou').classList.remove('vai'); if (!joga) return; tUlt += dt; const q = MAR.perto; if (!q || MAR.costa > 135 || q.i === ult) { if (q && MAR.costa > 420 && ult === q.i) ult = -1; return; }
  ult = q.i; const nova = anota('ilhas', q.i), antes = quando.get(q.i) || -1e9, t = performance.now(); quando.set(q.i, t); if (!nova && t - antes < 90000) return; if (nova && q.i) { ganha(pirata(), PREMIO_ILHA); JOG.som('descobre'); } else JOG.som('sino'); if (rumo() === q.i) marcaRumo(null); salvaPerfil(); mostra(q, nova); void fila; void tUlt;
}
