// O compasso da música de rua, para as mãos de quem toca baterem na hora certa (js/musicos.js conta o tempo, js/jeitos.js mexe as mãos)
const { max, min, sin, PI } = Math, PARADO = { r: 0, l: 0, viola: 0, balanco: 0, w: 0 };
/** a música que está no ar: M = ficha dela, tau = segundos desde a primeira batida, w = 0 parada, 1 tocando */
export const TOCANDO = { M: null, tau: 0, w: 0 };
/** T: quanto dura até a última batida; u: a menor batida, em segundos; n: quantas por compasso; R, L: quando a mão direita e a esquerda batem no tambor; p: a cada quantas a mão da viola desce */
export const MUSICAS = {
  folia: { nome: 'Folia da Praça', T: 45.7, u: .236, n: 6, R: [0, 4], L: [2, 5], p: 2, dia: 1 },
  lundu: { nome: 'Lundu do Cais', T: 38.9, u: .152, n: 8, R: [0, 4, 7], L: [3, 6], p: 4, dia: 1 },
  moda: { nome: 'Moda da Saudade', T: 45.4, u: .305, n: 6, R: [0], L: [3], p: 3 },
  chula: { nome: 'Chula da Taverna', T: 30.8, u: .160, n: 6, R: [0, 3], L: [2, 5], p: 3 },
};
/** a altura da mão entre uma batida e outra (0 = no couro) */
function mao(B, n, x) { let a = -99, b = 99; for (const h of B) for (const k of [-n, 0, n]) { const q = h + k; if (q <= x && q > a) a = q; if (q > x && q < b) b = q; } const d = b - a, f = (x - a) / d; return sin(PI * f ** .8) * min(1, .35 + d / n); }
/** onde a música está agora, para as mãos de quem toca: { r, l, viola, balanco, w } */
export function compasso() { const M = TOCANDO.M, w = TOCANDO.w; if (!M || !w) return PARADO; const x = max(0, TOCANDO.tau) / M.u, y = x % M.n; return { r: mao(M.R, M.n, y) * w, l: mao(M.L, M.n, y) * w, viola: sin(x / M.p * 2 * PI + PI / 2) * w, balanco: sin(x / M.n * 2 * PI) * w, w }; }
