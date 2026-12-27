// As vozes da cidade: o que cada tipo de gente diz na rua, as conversas entre eles, a voz própria de cada morador e o burburinho de muita gente junta.
// As folhas de som ficam fechadas em qualquer aparelho (são muitos minutos de fala): só o pedacinho que vai tocar é aberto.
import * as THREE from 'three';
import { dados, Q, MAGRO } from './nucleo.js';
import { SOM, toca, naFolha, temSom, carregaSom, soltaSom, escuta } from './som.js';
import { CID } from './cidadaos.js';
import { JOG } from './jogador.js';
import { HORA } from './ceu.js';
import { legenda } from './legenda.js';
import { sorte } from './andar.js';

const { min, max, hypot, floor, random, exp } = Math, V3 = () => new THREE.Vector3(), POR = 28;
let F = null, etapa = 0, pedindo = false; const USO = new Map(), PARES = new Map();
export async function carregaFalas() { if (F) return; try { F = await dados('cidade_falas'); } catch (e) { F = null; return; } for (const c of F.conversa) { const k = [...c.q].sort().join('+'); if (!PARES.has(k)) PARES.set(k, []); PARES.get(k).push(c); } }

CID.antes.push(carregaFalas);

const quantos = (f, g) => { const q = SOM.folhas[f]; return q && q.g[g] ? q.g[g].length : 0; }, dura = (t) => max(.9, .5 + t.length * .062), agora = () => (SOM.ctx ? SOM.ctx.currentTime : 0);
/** cada pessoa tem a altura de voz dela: dois vizinhos do mesmo tipo não soam iguais */
const tom = (e) => e.tomV || (e.tomV = .955 + .09 * ((e.cid * 37 % 23) / 22));
/** toca e devolve por quantos segundos a voz dura (0: não tocou) */
function solta(e, folha, g, i, v, ref) { if (!e.lab) e.lab = V3(); const q = toca(folha, g, { segue: () => e.cabeca(e.lab), ref, v, t: folha === 'cidade' ? tom(e) : 1, var: 0, i }); if (!q) return 0; e.vozQ = q; return max(.5, q.fim - agora()); }
/** corta a fala no meio (levou um susto, parou para olhar) */
export function cala(e) { const q = e.vozQ; e.vozQ = null; if (q && SOM.ctx && q.fim > agora()) { try { q.o.v = q.v = 0; q.g.gain.cancelScheduledValues(agora()); q.g.gain.setTargetAtTime(0, agora(), .04); } catch (x) { /* já acabou */ } } e.falaT = min(e.falaT, .1); }

/** o que se diz sozinho na rua: ola, esbarra, medo, pregao, aviso… devolve true se havia o que dizer */
CID.voz = (e, k, o = {}) => {
  if (k === 'ola' && HORA.v > 1.4 && F && F.solta[e.voz] && F.solta[e.voz].noite) k = 'noite'; const T = F && F.solta[e.voz] && F.solta[e.voz][k]; if (!T) { if (k !== 'ri') e.mexe(1.1); return false; } if (e.falaT > .2 && k === 'ola') return false; const g = e.voz + '_' + k, u = USO.get(g), n = min(T.length, quantos('cidade', g) || T.length); let i = floor(random() * n); if (n > 1 && u && u[0] === i) i = (i + 1) % n;
  if (u && k !== 'medo' && !o.sempre && CID.t - u[1] < (k === 'ola' || k === 'noite' ? 24 : k === 'ri' ? 12 : 3)) return false; USO.set(g, [i, CID.t]); if (e.vozQ) cala(e); // a mesma frase não sai duas vezes seguidas na mesma rua
  const alto = k === 'medo' || k === 'alto' || k === 'pega', d = solta(e, 'cidade', g, i, alto ? 1 : .92, alto ? 7 : 4) || dura(T[i]); e.falou = k; e.falaT = e.falaL = d; if (k !== 'ri') legenda(e, T[i], d + .5, false, alto ? 20 : 9, k === 'ola' || k === 'noite' || k === 'foge' || k === 'peguei' || k === 'ganhei'); return true;
};
/** o pregão, com a voz própria de quem vende. Um grita de cada vez, e ninguém grita por cima da conversa que o jogador está escutando */
let tPreg = 0, ouvindo = 0; CID.apregoa = (e) => {
  const T = F && F.pregao[e.cid]; if (!T || CID.t < tPreg || CID.t < ouvindo || CID.t < (e.pregT || 0) || e.falaT > .1) return false; const n = String(e.cid).padStart(3, '0') + 'p', f = 'gente' + floor(e.cid / POR), m = min(T.length, quantos(f, n) || T.length); let i = floor(random() * m); if (m > 1 && i === e.pregI) i = (i + 1) % m; e.pregI = i;
  const d = (naFolha(f, n) && solta(e, f, n, i, 1, 7)) || dura(T[i]); tPreg = CID.t + d + sorte(3.5, 9); e.pregT = CID.t + sorte(26, 55); e.falou = 'pregao'; e.falaT = e.falaL = d; legenda(e, T[i], d + .5, false, 15, true); return true;
};
/** a voz própria de cada um, nas falas da conversa com o jogador: c saudação, a e b as duas histórias */
CID.vozDela = (e, k, v = 1) => { const n = String(e.cid).padStart(3, '0') + k, f = 'gente' + floor(e.cid / POR); if (!naFolha(f, n)) return false; if (e.vozQ) cala(e); const d = solta(e, f, n, 0, v, 6); if (!d) return false; e.falou = k; e.falaT = e.falaL = d; return true; };

// ---------------------------------------------------------------- conversa de dois moradores
/** uma conversa gravada para estes dois, a que está há mais tempo sem ser ouvida; [conversa, quem é o 0, quem é o 1] */
export function conversaDe(a, b) {
  if (!F) return null; const L = PARES.get([a.voz, b.voz].sort().join('+')); if (!L) return null; let m = null, mt = -240; for (const c of L) { if (!naFolha('cidade', 'c_' + c.id) || (c.hora === 'noite') !== (HORA.v > 1.4) && c.hora) continue; const u = USO.get('c_' + c.id), t = u ? CID.t - u[1] : 1e4 + random() * 9; if (t > 420 && t > mt) { mt = t; m = c; } }
  if (!m) return null; USO.set('c_' + m.id, [0, CID.t]); const vira = m.q[0] !== a.voz || (m.q[0] === m.q[1] && random() < .5); return { c: m, P: vira ? [b, a] : [a, b], k: 0 };
}
/** a próxima frase da conversa gravada: { quem, outro, t } ou null quando acabou */
export function proxima(x) { const f = x.c.L[x.k]; if (!f) return null; const q = x.P[f[0]], d = solta(q, 'cidade', 'c_' + x.c.id, x.k, 1, 3.6) || dura(f[1]); x.k++; q.falou = 'c'; q.falaT = q.falaL = d; legenda(q, f[1], d + .45, false, 10); ouvindo = CID.t + d + 2; return { quem: q, outro: x.P[1 - f[0]], t: d, fim: x.k >= x.c.L.length }; }
/** conversa que não dá para entender: de longe, só o som da voz */
export function murmura(e, t) { if (e.d > 16 || e.d < 2.6 || !naFolha('cidade', e.voz + '_murmura')) return; solta(e, 'cidade', e.voz + '_murmura', t > 2.9 ? 1 : 0, .30, 3.2); }

// ---------------------------------------------------------------- baixar aos poucos, quando se chega perto; e o burburinho
let tB = 0; const vozes = (dt) => {
  if ((tB -= dt) > 0 || !SOM.on) return; tB = .3; const lx = JOG.p.x + 259, lz = JOG.p.z + 20, perto = hypot(lx, lz), L = SOM.lacos.povo;
  if (!pedindo && perto < 210 && etapa < (MAGRO ? 1 : 5)) { pedindo = true; const n = (etapa ? ['gente' + (etapa - 1)] : ['cidade', 'povo', 'caes', 'musicos']).filter(temSom); etapa++; carregaSom(n).catch(() => {}).then(() => { pedindo = false; }); }
  if (!L) return; let s = 0, x = 0, z = 0; if (!CID.dormindo) for (const e of CID.L) { if (!e.tem || e.dentro || e.d > 60 || (e.jeito && /dorme|reza/.test(e.jeito.k))) continue; const w = (e.falaT > 0 ? 1.5 : .8) / (1 + (e.d / 9) ** 1.7); s += w; x += e.p.x * w; z += e.p.z * w; }
  const v = 1 - exp(-s * .16); L.quer = v < .06 ? 0 : v * .26 * (HORA.v > 1.4 ? .55 : 1); if (s > .1) { P0.set(x / s, JOG.p.y + 1.5, z / s); const a = escuta(P0, 20); L.pan = a.pan * .6; L.lp = 1500 + 3500 * v; }
};
/** longe da cidade: o burburinho cala e, no aparelho com pouca memória, as vozes saem dela */
vozes.dorme = () => { const L = SOM.lacos.povo; if (L) L.quer = 0; if (MAGRO && etapa && !pedindo) { for (const n of ['cidade', 'caes', 'musicos', 'gente0', 'gente1', 'gente2', 'gente3']) soltaSom(n); etapa = 0; } }; CID.passo.push(vozes);
const P0 = V3();
