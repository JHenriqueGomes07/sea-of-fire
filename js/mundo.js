// Mundo: alturas do terreno, tempo de chegada das ondas e tipo de chão da ilha onde o pirata está.
// Cada ilha tem o seu mapa de 512 m x 512 m com o centro no ponto (0,0); o da principal é maior, 800 m, e fica deslocado para o oeste, onde está a cidade. Quando o navio troca de ilha, o mapa troca junto (veja mapa.js).
import { THREE, U, Q, imagem, pixels, dados, solta } from './nucleo.js';
export const TAM = 512; const HA = -34, HB = 110, TA = -10, TB = 90, F = THREE.DataUtils.toHalfFloat;
/** mapa de n x n pontos: H altura, T chegada da onda, S mata (0 areia, 1 mata), A sombra em terra e, onde é fundo, o quanto o mar é aberto (0 abrigado, 1 aberto) */
export const novoMapa = (n, tam = TAM, cx = 0, cz = 0) => ({ n, tam, cx, cz, H: new Float32Array(n * n), T: new Float32Array(n * n), S: new Float32Array(n * n), A: new Float32Array(n * n), tex: null });
export const FUNDO_ABRE = -.8; // mais fundo que isto, o quarto número do mapa diz o quanto o mar é aberto
export function texturaDoMapa(m, d = new Uint16Array(m.n * m.n * 4)) { const t = new THREE.DataTexture(d, m.n, m.n, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; t.onUpdate = solta; return t; }
export const pontoDaTextura = (m, d, i) => { const k = i * 4; d[k] = F(m.H[i]); d[k + 1] = F(m.T[i]); d[k + 2] = F(m.S[i]); d[k + 3] = F(m.A[i]); };
let N = 1024, K = 2, OX = 256, OZ = 256, H = null, T = null, S = null, A = null;
/** o mapa em uso; CASA = estamos na ilha principal (cais, acampamento, caverna...) */
export let MAPA = null, CASA = true;
export function usaMapa(m, casa = false) { MAPA = m; CASA = casa; N = m.n; H = m.H; T = m.T; S = m.S; A = m.A; K = N / m.tam; OX = m.tam / 2 - m.cx; OZ = m.tam / 2 - m.cz; U.uMundo.value = m.tex; U.uPasso.value = 1 / K; U.uMapa.value.set(m.cx, m.cz, 1 / m.tam, m.tam); }
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** cada ilha montada é um lugar. monta = o que está sendo construído agora (tudo o que nasce fica marcado com ele); aqui = o lugar em uso */
/** lugares onde não nasce capim (dentro de casas, torres, ruas): [x, z, raio] ou uma função (x, z), em cada ilha */
export const limpo = (x, z) => { const L = LUGAR.aqui && LUGAR.aqui.limpos; if (L) for (const c of L) if (typeof c === 'function' ? c(x, z) : (x - c[0]) * (x - c[0]) + (z - c[1]) * (z - c[1]) < c[2] * c[2]) return true; return false; };
export const LUGAR = { monta: null, aqui: null };
export const daqui = (o) => !o.lugar || o.lugar === LUGAR.aqui;
/** o mar em volta: distância até a praia mais próxima (m) e o quanto já é mar aberto, longe de todas as ilhas (0 a 1) */
export const MAR = { costa: 0, livre: 0, borda: 0, trava: [], perto: null };
export let PRINCIPAL = null;
/** o mapa da ilha principal: tamanho e centro, em metros (os mesmos números de ferramentas/ilha.py) */
export const GRADE = [800, -140, -35];
export async function carregaMundo() {
  const [a, b, gs] = await Promise.all([imagem('mapa_altura.webp'), imagem('mapa_onda.webp'), dados('grutas')]); gs.forEach(novaGruta); const t = a.width, e = Q.nome === 'leve' ? 2 : 1, n = t / e, pa = pixels(a), pb = pixels(b), m = PRINCIPAL = novoMapa(n, ...GRADE), d = new Uint16Array(n * n * 4), w = 1 / (e * e);
  for (let j = 0, i = 0; j < n; j++) for (let q = 0; q < n; q++, i++) { // no gráfico leve cada ponto é a média de quatro
    let h = 0, o = 0, s = 0, g = 0; for (let v = 0; v < e; v++) for (let u = 0; u < e; u++) { const k = ((j * e + v) * t + q * e + u) * 4; h += pa[k] * 256 + pa[k + 1]; s += pa[k + 2]; o += pb[k] * 256 + pb[k + 1]; g += pb[k + 2]; }
    m.H[i] = HA + h * w / 65535 * (HB - HA); m.T[i] = TA + o * w / 65535 * (TB - TA); m.S[i] = s * w / 255; m.A[i] = g * w / 255; pontoDaTextura(m, d, i); // em terra é a sombra do chão; onde é fundo, o quanto o mar é aberto
  }
  m.tex = texturaDoMapa(m, d); usaMapa(m, true);
}
function bil(Q, x, z) { const u = Math.min(N - 1.001, Math.max(0, (x + OX) * K - .5)), v = Math.min(N - 1.001, Math.max(0, (z + OZ) * K - .5)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i; return (Q[k] * (1 - f) + Q[k + 1] * f) * (1 - g) + (Q[k + N] * (1 - f) + Q[k + N + 1] * f) * g; }
/** consulta o mapa de qualquer ilha, mesmo que não seja a que está em uso */
export function leitor(m) {
  const n = m.n, q = n / m.tam, ox = m.tam / 2 - m.cx, oz = m.tam / 2 - m.cz, b = (Q, x, z) => { const u = Math.min(n - 1.001, Math.max(0, (x + ox) * q - .5)), v = Math.min(n - 1.001, Math.max(0, (z + oz) * q - .5)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * n + i; return (Q[k] * (1 - f) + Q[k + 1] * f) * (1 - g) + (Q[k + n] * (1 - f) + Q[k + n + 1] * f) * g; };
  const c = (x, z) => b(m.H, x, z); return { chao: c, doce: (x, z) => ss(-8.9, -9.7, b(m.T, x, z)), chegada: (x, z) => b(m.T, x, z), mata: (x, z) => b(m.S, x, z), inclinacao: (x, z, e = .5) => [(c(x + e, z) - c(x - e, z)) / (2 * e), (c(x, z + e) - c(x, z - e)) / (2 * e)] };
}
/** água doce (lago, riacho): 1 dentro dela e na beirada, 0 no mar. No mapa ela é marcada com chegada de onda -10 */
export const doce = (x, z) => ss(-8.9, -9.7, bil(T, x, z));
// ---- grutas: lugares com teto. O mapa só sabe o alto da pedra; o piso lá de dentro vem de grutas.json
export const GRUTAS = [];
function novaGruta(g) {
  const n = g.l * g.a, P = Float32Array.from(g.piso, (v) => v < 0 ? NaN : v / 50), C = Float32Array.from(g.teto, (v) => v < 0 ? NaN : v / 10);
  for (let k = 0; k < 4; k++) { const p = P.slice(), t = C.slice(); for (let i = 0; i < n; i++) { if (p[i] === p[i]) continue; let s = 0, u = 0, q = 0; const x = i % g.l; for (const [d, ok] of [[-1, x > 0], [1, x < g.l - 1], [-g.l, i >= g.l], [g.l, i < n - g.l]]) if (ok && p[i + d] === p[i + d]) { s += p[i + d]; u += t[i + d]; q++; } if (q) { P[i] = s / q; C[i] = u / q; } } } // alarga um pouco, até dentro da parede
  GRUTAS.push({ nome: g.nome, x: g.x, z: g.z, c: g.c, l: g.l, a: g.a, P, C });
}
/** piso da gruta neste ponto, se a altura y estiver debaixo do teto dela; senão, nada */
export function gruta(x, z, y) { if (!CASA) return null; for (const g of GRUTAS) { const u = (x - g.x) / g.c, v = (z - g.z) / g.c; if (u < 0 || v < 0 || u > g.l - 1 || v > g.a - 1) continue; const i = Math.min(g.l - 2, u | 0), j = Math.min(g.a - 2, v | 0), f = u - i, h = v - j; let s = 0, t = 0, w = 0; for (const [a, b, p] of [[0, 0, (1 - f) * (1 - h)], [1, 0, f * (1 - h)], [0, 1, (1 - f) * h], [1, 1, f * h]]) { const k = (j + b) * g.l + i + a; if (g.P[k] === g.P[k]) { s += g.P[k] * p; t += g.C[k] * p; w += p; } } if (w > .25 && y < t / w + .4) return s / w; } return null; }
/** o chão embaixo de quem está na altura y: dentro de uma gruta é o piso dela, não o alto do morro */
export function piso(x, z, y) { const h = chao(x, z), g = gruta(x, z, y); if (g === null) return h; if (h <= g) return g; if (h - g > 1.2) return g; const [a, b] = inclinacao(x, z, .4); return Math.hypot(a, b) > 1.4 ? g : h; }
/** a ladeira embaixo de quem está na altura y (dentro da gruta o mapa mostra o morro de cima, que não conta) */
export function ladeira(x, z, y, e = .4) { const i = inclinacao(x, z, e); return Math.hypot(i[0], i[1]) > 1.4 && gruta(x, z, y) !== null ? [0, 0] : i; }
/** construção enterrada: lá embaixo o chão é o piso dela, e não o alto do morro. f(x, z, on) devolve a altura do piso ou null; on = quem manda (o pirata, ou a câmera de uma cena) está lá dentro */
export const COVA = { f: null, on: false, /** (x, y, z) diz na hora se o ponto está debaixo da terra */ ve: null };
/** o alto do terreno, mesmo quando há uma construção por baixo */
export const morro = (x, z) => bil(H, x, z);
export const chao = (x, z) => { if (COVA.f) { const h = COVA.f(x, z, COVA.on); if (h !== null) return h; } return bil(H, x, z); }, chegada = (x, z) => bil(T, x, z), mata = (x, z) => bil(S, x, z);
/** quanto o mar é aberto neste lugar: 0 dentro da baía, 1 no mar aberto */
export const aberto = (x, z, h = chao(x, z)) => { const a = bil(A, x, z), k = ss(-1.5, -.9, h); return a + (.3 - a) * k; };
/** pedra que sai da água: altura dela neste ponto (só as ilhas de longe têm esta conta; na principal o próprio mapa já traz) */
export const pedraEm = (x, z) => { const P = MAPA && MAPA.P; if (!P) return -99; const i = Math.floor((x + TAM / 2) / 2), j = Math.floor((z + TAM / 2) / 2); return i < 0 || j < 0 || i > 255 || j > 255 ? -99 : P[j * 256 + i]; };
export function inclinacao(x, z, e = .5) { return [(chao(x + e, z) - chao(x - e, z)) / (2 * e), (chao(x, z + e) - chao(x, z - e)) / (2 * e)]; }
/** sorteio com semente: a ilha sai sempre igual */
export function sorteio(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const ACAMP = { x: -31, z: -5 };
