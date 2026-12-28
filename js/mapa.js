// O mundo grande: 250 ilhas espalhadas por 28 km de mar (100 mil studs).
// Só a ilha mais perto existe inteira, sempre com o centro no ponto (0,0); as outras são desenhadas de longe.
// Quando o navio se aproxima de outra ilha, ela é montada aos pouquinhos e o jogo troca de uma para a outra sem ninguém perceber.
import { U, Q, dados, antecipa, SOL } from './nucleo.js';
import { LUGAR, MAR, usaMapa } from './mundo.js';
import { usaPaleta } from './ilha.js';
import { usaVulcao, criaPluma, atualizaVulcao } from './vulcao.js';
import { usaSolidos } from './fisica.js';
import { usaPlantas, ARV_PERTO } from './mata.js';
import { usaFundo } from './fundo.js';
import { usaBichos } from './bichos.js';
import { deslocaNavio, poeNavio, aoPorto } from './navio.js';
import { poeLugar, giraLugar } from './lugar.js';
import { deslocaJogador } from './jogador.js';
import { deslocaAcoes, aviso } from './acoes.js';
import { deslocaFeras } from './feras.js';
import { deslocaFauna } from './fauna.js';
import { deslocaKraken } from './kraken.js';
import { deslocaSereia } from './sereia.js';
import { deslocaParticulas } from './particulas.js';
import { deslocaExplosoes } from './explode.js';
import { deslocaAgua } from './agua.js';
import { deslocaRed } from './clima.js';
import { deslocaAbordagem } from './abordagem.js';
import { deslocaTropa } from './tropa.js';
import { HORA } from './ceu.js';
import { carregaLonge, criaLonge, fotografaArvores, criaFiguras, tiraFiguras, situa } from './longe.js';
import { montaLugar, largaLugar, arquivosDo, arvoresDe, RITMO, trabalha } from './ilhas.js';
const { hypot, min, max } = Math, ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** todas as ilhas do mundo e os arquipélagos; RAIO = metade do tamanho do mapa, em metros */
export const ILHAS = [], ARQS = []; export let RAIO = 14000;
/** até onde se vê, em metros: a ilha, a ilha com mais detalhe e as árvores dela */
const VE = { leve: [4600, 1500, 1500], media: [6800, 2400, 2500], alta: [8400, 2900, 3300], ultra: [8800, 3400, 4000] }[Q.nome], GUARDA = Q.nome === 'leve' ? 1 : 2, MONTA = 640, CHAMA = 1300;
const PRONTAS = new Map(), pedidos = new Set(); let obra = null, falha = 0, tFig = 0, tAviso = 0;
export async function carregaMapa() {
  const [m, f] = await Promise.all([dados('mundo'), dados('ilhas'), carregaLonge()]); RAIO = m.raio; ARQS.push(...m.arq.map((a, i) => ({ i, ...a })));
  m.ilhas.forEach((v, i) => { const q = { i, d: 1e9, px: 0, pz: 0 }; m.campos.forEach((c, k) => { q[c] = v[k]; }); q.F = f[q.m]; q.ox = q.F.cx || 0; q.oz = q.F.cz || 0; q.raio = q.F.raio * q.s; q.topo = q.F.topo * q.s; ILHAS.push(q); });
}
/** a ilha principal já está montada (casa): prepara todas as outras para serem vistas de longe */
export function iniciaMapa(casa) {
  casa.q = ILHAS[0]; casa.raio = ILHAS[0].raio; casa.topo = ILHAS[0].topo; casa.perto = true; casa.some = 1; casa.mostra = 1e9; PRONTAS.set(0, casa); for (const q of ILHAS) { criaLonge(q); criaPluma(q, q.F); } fotografaArvores(); for (const q of ILHAS) { q.lo.visible = false; situa(q, 0, 0); } ILHAS[0].u.uSome.value = 1;
}
/** as árvores de uma ilha: nas outras vêm do molde; na principal, das que foram plantadas */
const arvores = (q) => { if (q.i) return arvoresDe(q, q.F); const L = []; for (const [e, l] of PRONTAS.get(0).plantas) if (/^(coq|arv)_/.test(e)) for (const o of l) L.push({ e, x: o.x, y: o.y, z: o.z, esc: o.esc, ry: o.ry }); return L; };

// ---------------------------------------------------------------- trocar de ilha
/** passa a usar a ilha l: tudo o que se move anda junto com a origem */
export function troca(l) {
  const a = LUGAR.aqui, q = l.q, dx = a.q.x - q.x, dz = a.q.z - q.z; if (a === l) return;
  a.g.visible = false; a.perto = false; a.some = 0; a.q.u.uSome.value = 0; if (a.q.uFig) { a.q.uFig.uFig.value.set(0, 1); a.q.uFig.uSome.value = 0; }
  U.uOrig.value.set(q.x, q.z); LUGAR.aqui = l; usaMapa(l.mapa, l.casa); usaPaleta(q.c, q.v, l.casa ? 1 : 0); usaVulcao(l); usaSolidos(l.solidos, l.troncos); usaPlantas(l.plantas, l.capim); usaFundo(l); l.perto = false; l.some = 0; l.mostra = l.casa ? 1e9 : 0; l.g.visible = false;
  deslocaNavio(dx, dz); deslocaJogador(dx, dz); deslocaAcoes(dx, dz); deslocaFeras(dx, dz); deslocaFauna(dx, dz); deslocaKraken(dx, dz); deslocaSereia(dx, dz); deslocaParticulas(dx, dz); deslocaExplosoes(dx, dz); deslocaAgua(dx, dz); deslocaRed(dx, dz); deslocaAbordagem(dx, dz); deslocaTropa(dx, dz); usaBichos(l, dx, dz); SOL.centro = l.casa ? LESTE : [0, 0, 0]; SOL.forca = 4; for (const p of ILHAS) situa(p, q.x, q.z);
}
/** mostra a ilha em uso inteira de uma vez (depois de uma tela de carregamento) */
export function mostraJa() { const l = LUGAR.aqui, q = l.q; l.perto = true; l.some = 1; l.g.visible = true; for (const o of l.pedacos) o.visible = true; l.mostra = 1e9; q.u.uSome.value = 1; q.lo.visible = false; }
const monta = (q) => { const p = montaLugar(q, q.F).then((l) => { PRONTAS.set(q.i, l); obra = null; limpa(q.i); return l; }, (e) => { obra = null; falha = 6; LUGAR.monta = null; throw e; }); obra = { q, p }; return p; };
/** a ilha i pronta para usar (monta agora, sem dividir em pedaços, se ainda não estiver) */
export async function prepara(i) {
  const q = ILHAS[i]; if (!q) throw new Error('ilha ' + i); const ant = RITMO.pressa; RITMO.pressa = true; trabalha(9); try { while (obra) await obra.p.catch(() => {}); return PRONTAS.get(i) || await monta(q); } finally { RITMO.pressa = ant; }
}
/** o lugar de ancorar na ilha q: [x, z, para onde aponta a proa] */
export const ancora = (q) => { const [x, z, d] = q.F.pontos.ancora; return [...poeLugar(q, x, z), giraLugar(q, d)]; };
/** leva o navio para a ilha em uso: no cais, se for a principal; ancorado perto da praia, nas outras */
export function navioAqui() { const l = LUGAR.aqui; if (l.casa) aoPorto(); else poeNavio(...ancora(l.q)); }
/** muda de ilha na hora, durante uma tela de carregamento ou com a cortina fechada */
export async function viaja(i) { const l = await prepara(i); if (LUGAR.aqui !== l) troca(l); mostraJa(); return l; }
/** esquece as ilhas montadas (menos a principal e a que está em uso): ao entrar em outro mundo elas voltam como estão nele */
export function esquece() { for (const l of [...PRONTAS.values()]) if (!l.casa && l !== LUGAR.aqui) { PRONTAS.delete(l.i); largaLugar(l); } }
/** guarda só as ilhas montadas mais próximas: a principal fica sempre */
function limpa(nova) { const L = [...PRONTAS.values()].filter((l) => !l.casa && l !== LUGAR.aqui && l.i !== nova).sort((a, b) => a.q.d - b.q.d); for (const l of L.slice(max(0, GUARDA - 1))) { PRONTAS.delete(l.i); largaLugar(l); } }

/** distância até a praia da ilha q, a partir de um ponto do mundo. A principal é comprida: vale a mais perto das suas rodas [x, z, raio] */
export function costaDe(q, x, z) { const B = q.F.bolas; if (!B) return hypot(q.x - x, q.z - z) - q.raio; let m = 1e9; for (const [a, b, r] of B) m = min(m, hypot(q.x + a - x, q.z + b - z) - r); return m; }
/** as rodas que cobrem a ilha q, em lugar do mundo: quem navega desvia delas */
export const rodasDe = (q) => q.F.bolas ? q.F.bolas.map(([a, b, r], k) => ({ i: q.i, k, x: q.x + a, z: q.z + b, raio: r })) : [{ i: q.i, k: 0, x: q.x, z: q.z, raio: q.raio }];
/** o meio da sombra do sol de longe: na ilha principal ela cobre o lado da vila ou o lado da cidade */
const LESTE = [6, 0, 4], OESTE = [-262, 0, -14];

// ---------------------------------------------------------------- a cada quadro
/** ref = quem viaja (o pirata, ou a câmera nas fotos) */
export function atualizaMapa(dt, ref) {
  const l = LUGAR.aqui; if (!l || !ILHAS.length) return; const a = l.q, px = ref.x + a.x, pz = ref.z + a.z; let m = null, em = 1e9, costa = 1e9, viz = null, ev = 1e9;
  for (const q of ILHAS) { q.d = hypot(q.x + q.ox - px, q.z + q.oz - pz); const e = q.d - q.R, c = costaDe(q, px, pz); if (c < costa) { costa = c; MAR.perto = q; } if (e < em) { em = e; m = q; } if (q !== a && e < ev) { ev = e; viz = q; } }
  if (m !== a && a.d > a.R && em < a.d - a.R - 25) { const p = PRONTAS.get(m.i); if (p && p.pronto) { troca(p); return atualizaMapa(dt, ref); } }
  MAR.costa = costa; MAR.livre = ss(230, 420, costa); if (l.casa) { const c = ref.x < -150 ? OESTE : ref.x > -110 ? LESTE : SOL.centro; if (c !== SOL.centro) { SOL.centro = c; SOL.forca = 4; } }
  // ---- a ilha em uso: de perto ou de longe
  if (l.perto ? a.d > a.R + 25 : a.d < a.R) { l.perto = !l.perto; if (l.perto) { l.g.visible = true; SOL.forca = 4; } }
  if (l.perto) { if (l.mostra < l.pedacos.length) { l.pedacos[l.mostra++].visible = true; if (l.mostra === l.pedacos.length) SOL.forca = 4; } else l.some = min(1, l.some + dt / 1.2); } else if (l.some > 0) { l.some = max(0, l.some - dt / 1.2); if (l.some === 0) l.g.visible = false; }
  a.u.uSome.value = l.some;
  atualizaVulcao(dt);
  // ---- as outras: malha simples conforme a distância, e as árvores como figuras
  const vis = VE[0] * (1 - .38 * max(0, 1 - Math.abs(HORA.v - 1))); tFig -= dt;
  for (const q of ILHAS) {
    const v = q === a ? l.some < 1 : q.d < vis + q.topo * 12; q.lo.visible = v; if (v) { const p = q.d < VE[1]; q.mal[0].visible = p; q.mal[1].visible = !p; }
    if (!q.fig) { if (q.d < VE[2] && tFig <= 0) { tFig = RITMO.pressa ? 0 : .12; criaFiguras(q, arvores(q)); if (q.fig) situa(q, a.x, a.z); } } else if (q.d > VE[2] + 400) tiraFiguras(q); if (q.fig) q.uFig.uFig.value.set(q === a ? ARV_PERTO : 0, q === a && l.perto ? 0 : 1);
  }
  // ---- a próxima ilha: baixa os arquivos cedo e monta quando o navio chega mais perto
  if (falha > 0) falha -= dt; if (viz && !PRONTAS.has(viz.i)) { if (viz.d < viz.R + CHAMA && !pedidos.has(viz.m) && falha <= 0) { pedidos.add(viz.m); antecipa(arquivosDo(viz.m), 2).catch(() => pedidos.delete(viz.m)); } if (ev < MONTA && !obra && falha <= 0) monta(viz).catch(() => {}); }
  MAR.trava.length = 0; tAviso -= dt; for (const q of ILHAS) if (q !== a && q.d < q.R + 400 && !(PRONTAS.get(q.i) || {}).pronto) { for (const b of rodasDe(q)) MAR.trava.push({ x: b.x - a.x, z: b.z - a.z, r: b.raio + 150 }); if (costaDe(q, px, pz) < 190 && tAviso < 0) { tAviso = 30; aviso(q.n + ' ainda está saindo da neblina. Espere só um instante.'); } }
  if (MAR.borda > 0 && tAviso < 0) { tAviso = 40; aviso('Aqui acaba o mar conhecido: a correnteza empurra o navio de volta.'); }
}
/** o nome do lugar no mapa, para mostrar à pessoa */
export const nomeDo = (q) => ({ ilha: q.n, mar: ARQS[q.a] ? ARQS[q.a].n : '' });
/** posição de alguém no mundo inteiro (x para leste, z para sul, em metros) */
export const noMundo = (p) => ({ x: p.x + U.uOrig.value.x, z: p.z + U.uOrig.value.y });
export { PRONTAS };
