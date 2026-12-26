// A vida do pirata no menu. De tempos em tempos ele pousa o lampião na mesa, saca a espada e a ergue, solta a bala presa da pistola e a engatilha,
// tira o chapéu, bate a poeira e o ajeita na cabeça, e depois busca o lampião. Tudo é calculado aqui: os pés ficam plantados no chão, as mãos vão até as
// coisas e cada coisa troca de dono (mesa, mão, bainha, faixa, cabeça) no quadro certo, sem pulo.
import { THREE, V3 } from './nucleo.js';
import { PIR, POSE, G, P, monta, balanca, envia, gira, osso, braco, peEm, punho } from './pirata.js';
import { ESP, PIST, poeEspada, poePistola } from './armas.js';
import { TROCA } from './troca.js';
const { sin, cos, min, max, abs, exp, atan2, hypot, sqrt, PI, random } = Math, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mi = (a, b, k) => a + (b - a) * k;
const M4 = () => new THREE.Matrix4(), Q4 = () => new THREE.Quaternion(), T = (x, y, z) => M4().makeTranslation(x, y, z);

/** lugares da cabine: onde ele fica, onde ele para junto da mesa e onde o lampião pousa (a argola) */
export const PE = V3(1.21, .060, -1.57), MESA = { x: 1.02, z: -.95, yaw: -1.19 }, POUSO = V3(.484, 1.166, -.733);
export const VD = { ato: null, nome: '', t: 0, vez: 0, espera: 3.2, /** 0 = lampião na mão, 1 = na mesa */ mesa: 0, /** onde estão os pés dele */ raiz: { x: PE.x, z: PE.z, yaw: -.26 }, sorte: '', tS: 0, prS: 9, ev: () => {}, sobe: 0, lado: 0, brilho: null, poeira: null, arg: 1 };
const EV = (n, v = 1, p = null) => VD.ev(n, v, p);

// ---------------------------------------------------------------- curvas: passam por todos os pontos sem passar do alvo
const inclina = (a, b, h0, h1) => { if (a * b <= 0) return 0; const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); };
/** K = [[tempo, v0, v1, ...], ...] -> valores no tempo t */
export function curva(K, t) {
  const n = K.length, m = K[0].length - 1; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1); let i = 0; while (K[i + 1][0] <= t) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, o = new Array(m), z = i ? K[i - 1] : null, w = i + 2 < n ? K[i + 2] : null;
  for (let c = 1; c <= m; c++) { const s = (b[c] - a[c]) / h, d0 = z ? inclina((a[c] - z[c]) / (a[0] - z[0]), s, a[0] - z[0], h) : 0, d1 = w ? inclina(s, (w[c] - b[c]) / (w[0] - b[0]), h, w[0] - b[0]) : 0, u2 = u * u, u3 = u2 * u; o[c - 1] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * d0 + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * d1; } return o;
}
const um = (K, t) => curva(K, t)[0];

// ---------------------------------------------------------------- mãos: o "quadro da palma" tem a origem na palma, z para onde os dedos apontam e y para o lado do polegar
const _x = V3(), _y = V3(), _z = V3(), _v = V3(), _w = V3(), _q = Q4(), _s = V3();
/** mão pelos dedos: lugar, direção dos dedos (manda) e direção do polegar */
const palma = (p, d, t) => { _z.set(...d).normalize(); _y.set(...t); _y.addScaledVector(_z, -_y.dot(_z)).normalize(); _x.crossVectors(_y, _z); return M4().makeBasis(_x, _y, _z).setPosition(p[0], p[1], p[2]); };
/** mão pelo cabo que ela segura: lugar, direção do cabo para o lado do polegar (manda) e direção dos dedos */
const cabo = (p, t, d) => { _y.set(...t).normalize(); _z.set(...d); _z.addScaledVector(_y, -_z.dot(_y)).normalize(); _x.crossVectors(_y, _z); return M4().makeBasis(_x, _y, _z).setPosition(p[0], p[1], p[2]); };
/** mão com a ponta do polegar e do indicador em um ponto (lado l ou r) */
const pinca = (s, p, d, t, k = 1) => { const m = palma(p, d, t), e = m.elements, o = [(s === 'l' ? -.036 : .036) * k, .040 * k, .024 * k]; return m.setPosition(p[0] - e[0] * o[0] - e[4] * o[1] - e[8] * o[2], p[1] - e[1] * o[0] - e[5] * o[1] - e[9] * o[2], p[2] - e[2] * o[0] - e[6] * o[1] - e[10] * o[2]); };
const lugar = (m) => [m.elements[12], m.elements[13], m.elements[14]], eixo = (m, k) => [m.elements[k * 4], m.elements[k * 4 + 1], m.elements[k * 4 + 2]], ponto = (m, x, y, z) => { _v.set(x, y, z).applyMatrix4(m); return [_v.x, _v.y, _v.z]; };
const FS = {}, OS = {}, CLP = { l: { m: M4(), e: [0, 0, 0] }, r: { m: M4(), e: [0, 0, 0] } }, REAL = { l: M4(), r: M4() };
/** osso no espaço dele (dos pés), a partir da pose montada */
export function ossoM(i, m = M4()) { const H = PIR.H; m.makeRotationFromQuaternion(_q.set(G[i * 4], G[i * 4 + 1], G[i * 4 + 2], G[i * 4 + 3])); _w.set(H[i * 3], H[i * 3 + 1], H[i * 3 + 2]).applyMatrix4(m); return m.setPosition(P[i * 3] - _w.x, P[i * 3 + 1] - _w.y, P[i * 3 + 2] - _w.z); }
const dir = (n, k) => { const i = osso(n) * 3; return [P[i], P[i + 1], P[i + 2]][k]; }, onde3 = (n) => { const i = osso(n) * 3; return [P[i], P[i + 1], P[i + 2]]; };
function maoDoClipe(s) { const c = CLP[s]; ossoM(osso('hand_' + s), c.m).multiply(FS[s]); const a = onde3('upperarm_' + s), b = onde3('lowerarm_' + s), h = onde3('hand_' + s); for (let k = 0; k < 3; k++) c.e[k] = b[k] - (a[k] + h[k]) / 2; }

const L4 = [0, 1, 2, 3].map(() => new Float64Array(10)), OUT = new Float64Array(10);
function leChave(K, i, o, s) { const k = K[i], c = k[1], m = c === 'clipe' ? CLP[s].m : typeof c === 'function' ? c() : c, e = c === 'clipe' && !k[2] ? CLP[s].e : typeof k[2] === 'function' ? k[2]() : k[2], f = m.elements; o[0] = f[12]; o[1] = f[13]; o[2] = f[14]; _q.setFromRotationMatrix(m); o[3] = _q.x; o[4] = _q.y; o[5] = _q.z; o[6] = _q.w; const n = hypot(e[0], e[1], e[2]) || 1; o[7] = e[0] / n; o[8] = e[1] / n; o[9] = e[2] / n; }
/** K = [[tempo, quadro da palma | função | 'clipe', cotovelo], ...]: mistura as quatro chaves vizinhas, cada uma vista agora */
function mao(K, t, s) {
  const n = K.length; if (t <= K[0][0] || n === 1) { leChave(K, 0, OUT, s); return OUT; } if (t >= K[n - 1][0]) { leChave(K, n - 1, OUT, s); return OUT; } let i = 0; while (K[i + 1][0] <= t) i++; const j = [i - 1, i, i + 1, i + 2]; let ant = null; for (let k = 0; k < 4; k++) { if (j[k] < 0 || j[k] >= n) continue; const o = L4[k]; leChave(K, j[k], o, s); if (ant && ant[3] * o[3] + ant[4] * o[4] + ant[5] * o[5] + ant[6] * o[6] < 0) for (let c = 3; c < 7; c++) o[c] = -o[c]; ant = o; }
  const a = L4[1], b = L4[2], h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u, h0 = i ? K[i][0] - K[i - 1][0] : 0, h2 = i + 2 < n ? K[i + 2][0] - K[i + 1][0] : 0; for (let c = 0; c < 10; c++) { const g = (b[c] - a[c]) / h, d0 = h0 ? inclina((a[c] - L4[0][c]) / h0, g, h0, h) : 0, d1 = h2 ? inclina(g, (L4[3][c] - b[c]) / h2, h, h2) : 0; OUT[c] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * d0 + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * d1; } const q = 1 / hypot(OUT[3], OUT[4], OUT[5], OUT[6]); for (let c = 3; c < 7; c++) OUT[c] *= q; return OUT;
}
/** leva o braço até o quadro da palma pedido e guarda onde a mão ficou de verdade */
function levaMao(s, o, w) { if (w > .001) { _q.set(o[3], o[4], o[5], o[6]).multiply(OS[s].qi); _s.copy(OS[s].d).applyQuaternion(_q); braco(s, o[0] - _s.x, o[1] - _s.y, o[2] - _s.z, o[7], o[8], o[9], [_q.x, _q.y, _q.z, _q.w], w); } ossoM(osso('hand_' + s), REAL[s]).multiply(FS[s]); }

// ---------------------------------------------------------------- dedos: [polegar, indicador, médio, anelar, mínimo], 0 aberto e 1 fechado
const DE = { solta: [.24, .27, .34, .39, .44], aberta: [-.05, .02, .05, .08, .10], cabo: [.80, .90, .94, .97, 1], argola: [.70, .78, .82, .86, .90], gatilho: [.72, .50, .95, 1, 1], pinca: [.80, .70, .62, .55, .50], aba: [.34, .30, .32, .36, .42], chapa: [.10, .08, .10, .13, .18], gancho: [.55, .72, .80, .85, .90] };
const dedos = (s, k) => POSE.dedos(1, { thumb: k[0], index: k[1], middle: k[2], ring: k[3], pinky: k[4] }, s);

// ---------------------------------------------------------------- pés: marcas no chão da cabine, com o momento em que o pé pousa e o momento em que sai
const BP = {}; let pronto = false;
function prepara() { // mede a pose parada: lugar e giro dos pés, e a mão em relação ao punho
  pronto = true; const H = PIR.H; for (const s of 'lr') { FS[s] = punho(s); const h = osso('hand_' + s) * 3, qi = Q4().setFromRotationMatrix(FS[s]).invert(); OS[s] = { qi, d: V3().setFromMatrixPosition(FS[s]).sub(V3(H[h], H[h + 1], H[h + 2])) }; }
  POSE.zera(); POSE.soma('parado', 0); POSE.fecha(); monta(); for (const s of 'lr') { const f = osso('foot_' + s), b = osso('ball_' + s); BP[s] = { x: P[b * 3], y: P[b * 3 + 1], z: P[b * 3 + 2], ox: P[b * 3] - P[f * 3], oz: P[b * 3 + 2] - P[f * 3 + 2], ty: P[f * 3 + 1], qf: G.slice(f * 4, f * 4 + 4), qb: G.slice(b * 4, b * 4 + 4), f, b, c: osso('thigh_' + s), l: 0 }; const k = osso('calf_' + s); BP[s].l = hypot(H[k * 3] - H[BP[s].c * 3], H[k * 3 + 1] - H[BP[s].c * 3 + 1], H[k * 3 + 2] - H[BP[s].c * 3 + 2]) + hypot(H[f * 3] - H[k * 3], H[f * 3 + 1] - H[k * 3 + 1], H[f * 3 + 2] - H[k * 3 + 2]); }
}
/** marca do pé na pose parada, para um lugar do corpo: [x, z, giro] no chão da cabine */
const marca = (s, r, lx = BP[s].x, lz = BP[s].z) => { const c = cos(r.yaw), n = sin(r.yaw); return [r.x + lx * c + lz * n, r.z - lx * n + lz * c, r.yaw]; };
/** onde está o pé no tempo t: lista de [pousa, sai, x, z, giro, de costas?] */
function pe(K, t) { let i = 0; while (i + 1 < K.length && t >= K[i][1]) i++; const k = K[i]; if (t >= k[0] || !i) { let a = 0; const re = k[5], pr = K[i + 1]; if (pr && t > k[1] - .20) a = (pr[5] ? -.20 : .50) * ss(k[1] - .20, k[1], t); if (i && t < k[0] + .12) a += (re ? .42 : -.24) * (1 - ss(k[0], k[0] + .12, t)); return [k[2], k[3], k[4], 0, a]; }
  const a = K[i - 1], h = k[0] - a[1], u = cl((t - a[1]) / h, 0, 1), e = u * u * u * (u * (u * 6 - 15) + 10) * .55 + u * u * (3 - 2 * u) * .45, re = k[5], d = hypot(k[2] - a[2], k[3] - a[3]); return [mi(a[2], k[2], e), mi(a[3], k[3], e), mi(a[4], k[4], ss(.05, .9, u)), sin(PI * min(1, u * 1.04)) * (.028 + .07 * min(d, .8)), (re ? -.20 : .50) * (1 - ss(0, .42, u)) + (re ? .42 : -.24) * ss(.45, 1, u)]; }
function plantaPe(s, x, z, giro, y, a) { const b = BP[s]; G.set(b.qf, b.f * 4); G.set(b.qb, b.b * 4); peEm(s, x, b.y + y, z, giro, a); }

// ---------------------------------------------------------------- olhar: cabeça e olhos vão até um ponto, cada um no seu tempo
export const OL = { y: 0, p: 0, ey: 0, ep: 0, pisca: 2, ant: 0, k: 0 };

// ---------------------------------------------------------------- as coisas: bainha, espada, pistola, chapéu, lampião
const BA = { osso: 0, m0: M4(), solto: M4(), m: M4(), w: 0, boca: V3(), d: V3(), usa: false }, PS = { m: M4() }, CH = { m: M4(), c: V3(0, 1.752, .06), usa: false };
/** bainha: da posição solta até a boca e a direção pedidas (w) */
function levaBainha(b, d, w) {
  BA.w = w; const S = BA.solto; if (w < .001) { BA.m.copy(S); return; } const o = lugar(S), y0 = _y.set(...eixo(S, 1)).clone(), y1 = _z.set(...d).normalize().clone(), y = y0.clone().lerp(y1, w).normalize(); _q.setFromUnitVectors(y0, y); BA.m.copy(S).setPosition(0, 0, 0).premultiply(M4().makeRotationFromQuaternion(_q)).setPosition(mi(o[0], b[0], w), mi(o[1], b[1], w), mi(o[2], b[2], w));
}
const meio = (y) => { const [a, b, c, d] = ESP.lamina.meio; return [a + y * (b + y * (c + y * d)), b + y * (2 * c + y * 3 * d)]; };
/** espada com "s" metros de lâmina para fora: a linha do meio da lâmina passa pela boca da bainha */
function espadaNaBainha(s) { const y = .135 + s, k = ss(0, .14, s), y2 = min(y, ESP.tam), [m, i] = meio(y2); return BA.m.clone().multiply(M4().makeRotationX(-Math.atan(i) * k)).multiply(T(0, -y, -m * k)); }
/** giro da espada dentro da mão, para o fio ficar no lugar que a bainha quer */
const giroNaMao = (F, S) => { const z = _v.set(...eixo(S, 2)), x = _x.set(...eixo(F, 0)), zz = _z.set(...eixo(F, 2)); return atan2(z.dot(x), z.dot(zz)); };
const espadaDaMao = (F, a) => F.clone().multiply(M4().makeRotationY(a)).multiply(T(0, -.075, 0));

// ---------------------------------------------------------------- os movimentos
const ATOS = {};
const LAMP = { p: V3(), q: [0, 0, 0, 1], e: [.75, -.62, -.30], m: M4(), t: 0 };
const segura = () => LAMP.m; // a mão que carrega o lampião
/** ponto da cabine visto do lugar dele */
const paraEle = (x, y, z) => { const r = VD.raiz, dx = x - r.x, dz = z - r.z, c = cos(r.yaw), s = sin(r.yaw); return [dx * c - dz * s, y - PE.y, dx * s + dz * c]; };
const argola = (dx = 0, dy = 0, dz = 0) => () => { const p = paraEle(POUSO.x, POUSO.y, POUSO.z); return palma([p[0] + dx, p[1] + dy, p[2] + dz], [.12, -.06, 1], [.22, .97, .05]); };
const COTE = { baixoE: [.62, -.70, -.25], baixoD: [-.62, -.70, -.25] };

/** ida até a mesa e volta de costas; "pega": buscar em vez de pousar */
function mesa(pega) {
  const r0 = { x: PE.x, z: PE.z, yaw: VD.raiz.yaw }, L0 = marca('l', r0), R0 = marca('r', r0), L1 = marca('l', MESA, .205, .285), R2 = marca('r', MESA, -.150, -.050), v = 2.95;
  return {
    dur: 5.5, r0,
    pes: { l: [[-9, .84, ...L0], [1.34, v + .60, ...L1], [v + 1.10, v + 1.62, 1.17, -1.04, -.62, 1], [v + 2.12, 99, ...L0, 1]], r: [[-9, .30, ...R0], [.80, 1.40, 1.035, -1.345, -.66], [1.78, v + .10, ...R2], [v + .56, v + 1.12, 1.03, -1.47, -.86, 1], [v + 1.62, 99, ...R0, 1]] },
    raiz: [[.12, r0.x, r0.z, r0.yaw], [.50, 1.215, -1.475, -.32], [.82, 1.185, -1.33, -.50], [1.10, 1.13, -1.17, -.76], [1.36, 1.075, -1.045, -1.0], [1.80, MESA.x, MESA.z, MESA.yaw], [v, MESA.x, MESA.z, MESA.yaw], [v + .58, 1.065, -1.10, -1.00], [v + 1.10, 1.12, -1.29, -.70], [v + 1.62, 1.175, -1.465, -.42], [v + 2.15, r0.x, r0.z, r0.yaw]],
    clipe: (t) => t < 2.3 ? ['andar', t < .55 ? .15 + t * .87 : .63 + (t - .55) * 1.27, ss(.12, .45, t) * (1 - ss(1.35, 1.85, t)) * .85] : ['tras', .52 + (t - v - .10) * .93, ss(v, v + .35, t) * (1 - ss(v + 1.7, v + 2.3, t)) * .85],
    L: pega ? [[0, 'clipe'], [.9, 'clipe'], [1.85, argola(.02, .03, -.10), [.62, -.66, -.2]], [2.25, argola(0, 0, 0), [.62, -.66, -.2]], [2.55, argola(0, 0, 0), [.62, -.66, -.2]], [2.86, () => palma([.10, 1.20, .46], [.2, 0, .98], [.10, .98, -.05]), [.68, -.66, -.2]], [3.60, segura, LAMP.e], [9, segura, LAMP.e]]
      : [[0, segura, LAMP.e], [1.15, segura, LAMP.e], [2.02, argola(.015, .075, -.035), [.62, -.66, -.2]], [2.42, argola(0, 0, 0), [.62, -.66, -.2]], [2.72, argola(0, 0, 0), [.62, -.66, -.2]], [3.02, argola(.03, .015, -.13), [.62, -.66, -.2]], [3.95, 'clipe'], [9, 'clipe']],
    dL: pega ? [[0, ...DE.solta], [1.2, ...DE.solta], [1.8, ...DE.aberta], [2.25, ...DE.aberta], [2.48, ...DE.argola]] : [[0, ...DE.argola], [2.46, ...DE.argola], [2.70, ...DE.aberta], [3.05, ...DE.aberta], [3.7, ...DE.solta]],
    tronco: [[.9, 0, 0, 0], [2.0, .17, -.12, .02], [2.45, .25, -.20, .03], [2.75, .24, -.20, .03], [3.35, .02, -.04, 0], [3.9, 0, 0, 0]],
    quadril: [[.9, 0, 0, 0], [2.4, 0, -.022, .030], [2.75, 0, -.022, .030], [3.4, 0, 0, 0]],
    olha: [[0, POUSO.x, POUSO.y - .04, POUSO.z, 0], [.35, POUSO.x, POUSO.y - .04, POUSO.z, 1], [3.0, POUSO.x, POUSO.y - .04, POUSO.z, 1], [3.75, POUSO.x, POUSO.y - .04, POUSO.z, 0]], olhaMundo: true,
    lado: [[.4, 0], [1.6, 1], [3.4, 1], [4.8, 0]],
    ev: pega ? [[.80, 'passo'], [1.34, 'passo'], [1.78, 'passo', .7], [2.46, 'pega'], [2.52, () => { VD.mesa = 0; }], [v + .56, 'passo', .7], [v + 1.10, 'passo'], [v + 1.62, 'passo', .8], [v + 2.12, 'passo', .8]]
      : [[.80, 'passo'], [1.34, 'passo'], [1.78, 'passo', .7], [2.42, () => { VD.mesa = 1; VD.bate = 0; EV('pousa'); }], [v + .56, 'passo', .7], [v + 1.10, 'passo'], [v + 1.62, 'passo', .8], [v + 2.12, 'passo', .8]],
  };
}
ATOS.pousa = () => mesa(false); ATOS.busca = () => mesa(true);

/** saca a espada, ergue, olha a lâmina e guarda */
ATOS.espada = () => {
  const pe = VD.forma === 'pe', saca = [[0, 0], [.92, 0], [1.16, .20], [1.40, .66], [1.52, .84], [1.75, 1.05]], G0 = 5.55, guarda = [[G0 - .4, 1.0], [G0, .80], [G0 + .10, .76], [G0 + .55, .10], [G0 + .72, .022], [G0 + .84, 0]], s = () => VD.t < 3 ? um(saca, VD.t) : um(guarda, VD.t);
  // boca e direção da bainha na mão esquerda
  const B = [[0, .205, 1.030, .105, .25, -.50, -.83], [.92, .200, 1.035, .125, .25, -.47, -.85], [1.18, .222, 1.005, .045, .22, -.66, -.72], [1.45, .236, .975, -.025, .18, -.80, -.57], [2.0, .228, .985, .0, .20, -.82, -.53], [4.6, .228, .985, .0, .20, -.82, -.53], [G0, .232, .985, .0, .20, -.76, -.62], [G0 + .50, .215, 1.01, .08, .24, -.56, -.79], [G0 + .84, .208, 1.02, .09, .24, -.56, -.79]], bw = [[.36, 0], [.72, 1], [G0 + 1.05, 1], [G0 + 1.55, 0]];
  const dd = [[0, .93, .30, .10], [.92, .93, .30, .10], [1.45, .96, .06, .27], [G0, .96, .06, .27], [G0 + .84, .93, .30, .10]], noCabo = () => { const S = espadaNaBainha(s()), F = cabo(ponto(S, 0, .075, 0), eixo(S, 1), curva(dd, VD.t)); return F; };
  const na = (dx, dy, dz) => () => { const F = noCabo(), e = F.elements; F.setPosition(e[12] + dx, e[13] + dy, e[14] + dz); return F; };
  const alto = pe ? [-.30, 1.44, .28] : [-.36, 1.47, .27], ponta = pe ? [-.13, .84, .53] : [-.60, .70, .38], gA = () => { const o = um([[1.9, 0], [2.6, .10], [3.4, -.30], [4.2, .22], [4.8, 0]], VD.t), r = .010 * sin(VD.t * 2.1), F = cabo([alto[0], alto[1] + r, alto[2]], [ponta[0] + .02 * sin(VD.t * 1.7), ponta[1], ponta[2]], [.72, .10, .69]); return F.multiply(M4().makeRotationY(o)); };
  const cB = [-.70, -.30, .55], cC = [-.75, .10, .10], cA = [-.72, -.62, -.10];
  return {
    dur: G0 + 2.05,
    R: [[0, 'clipe'], [.38, () => cabo([-.05, 1.08, .34], [.55, -.55, -.60], [.85, .25, -.20]), cB], [.72, na(-.012, .012, .035), cB], [.86, noCabo, cB], [1.42, noCabo, cC], [1.62, () => cabo([-.06, 1.62, .50], [.86, -.34, .30], [-.10, .45, .85]), cC], [1.80, () => cabo([-.24, 1.52, .50], [.40, .66, .62], [.10, .10, .97]), cA], [2.04, () => cabo([alto[0] - .02, alto[1] + .03, alto[2] - .02], [ponta[0] - .16, ponta[1] - .02, ponta[2] - .18], [.72, .10, .69]), cA], [2.32, gA, cA], [4.72, gA, cA], [5.05, () => cabo([-.16, 1.62, .46], [.30, .80, .50], [.45, .15, .80]), cA], [5.30, () => cabo([.02, 1.69, .48], [.72, -.42, .10], [.40, .30, .85]), cC], [G0, noCabo, cC], [G0 + 1.05, noCabo, cB], [G0 + 1.20, na(-.01, .035, .03), cB], [G0 + 1.30, na(0, .008, .012), cB], [G0 + 1.42, na(-.02, .04, .05), cB], [G0 + 2.0, 'clipe']],
    dR: [[0, ...DE.solta], [.45, ...DE.aberta], [.72, ...DE.aberta], [.86, ...DE.cabo], [G0 + 1.02, ...DE.cabo], [G0 + 1.16, ...DE.chapa], [G0 + 1.45, ...DE.chapa], [G0 + 1.9, ...DE.solta]],
    L: [[0, 'clipe'], [.62, () => naBainha(.062), [.80, -.25, -.55]], [G0 + 1.12, () => naBainha(.062), [.80, -.25, -.55]], [G0 + 1.9, 'clipe']],
    dL: [[0, ...DE.solta], [.42, ...DE.aberta], [.66, ...DE.cabo], [G0 + 1.05, ...DE.cabo], [G0 + 1.25, ...DE.aberta], [G0 + 1.8, ...DE.solta]],
    tronco: [[0, 0, 0, 0], [.72, .10, .30, 0], [.92, .12, .33, 0], [1.42, -.04, .10, 0], [1.80, -.07, -.14, -.02], [2.3, -.06, -.10, -.02], [4.7, -.05, -.08, -.02], [5.3, .02, .10, 0], [G0 + .2, .09, .22, 0], [G0 + .9, .10, .26, 0], [G0 + 1.9, 0, 0, 0]],
    quadril: [[0, 0, 0, 0], [.8, .005, -.020, -.01], [1.6, -.012, .002, .01], [2.2, -.020, .004, .01], [4.7, -.020, .004, .01], [G0 + .3, .005, -.014, -.01], [G0 + 1.9, 0, 0, 0]],
    olha: [[.02, .20, 1.02, .16, 0], [.28, .20, 1.02, .16, 1], [1.30, .20, 1.05, .20, 1], [1.62, -.2, 1.6, .7, 1], [2.3, alto[0] + ponta[0] * .55, alto[1] + ponta[1] * .55, alto[2] + ponta[2] * .55, 1], [3.0, alto[0] + ponta[0] * .85, alto[1] + ponta[1] * .85, alto[2] + ponta[2] * .85, 1], [3.7, .9, 1.62, 3.4, 1], [4.55, .9, 1.62, 3.4, 1], [5.0, .1, 1.3, .5, 1], [G0 - .1, .22, .98, .05, 1], [G0 + 1.1, .21, 1.02, .12, 1], [G0 + 1.7, .21, 1.02, .12, 0]],
    sobe: [[.9, 0], [1.9, 1], [4.7, 1], [5.7, 0]], ladoPe: -.3,
    antes(t) { const b = curva(B, t); levaBainha(b, b.slice(3), um(bw, t)); BA.usa = true; },
    depois(t) { // a espada: dentro da bainha manda a bainha; no ar manda a mão
      if (!ESP.mao) return; const F = REAL.r, dentro = t < 3 ? t < 1.50 : t > G0; let a; if (dentro) { a = giroNaMao(F, espadaNaBainha(s())); this.a = a; } else if (t < 3) a = this.a * (1 - ss(1.50, 1.95, t)); else { if (this.b === undefined) { const m = BA.m.clone(), w = BA.w, b = curva(B, G0); levaBainha(b, b.slice(3), 1); const S = espadaNaBainha(.80); this.b = giroNaMao(cabo(ponto(S, 0, .075, 0), eixo(S, 1), curva(dd, G0)), S); BA.m.copy(m); BA.w = w; } a = this.b * ss(5.0, G0, t); }
      ESP.preso.M.copy(FS.r).multiply(M4().makeRotationY(a)).multiply(T(0, -.075, 0)).multiply(ESP.base); BA.corta = dentro && s() < .81;
      if (t > 2.1 && t < 4.7) { const S = espadaDaMao(F, a), u = ((t - 2.5) / .75) % 1.9; if (t > 2.5 && u < 1) VD.brilho = { p: ponto(S, 0, .20 + u * .70, .0), k: sin(PI * u) }; }
    },
    ev: [[.60, 'pano', .8], [.88, () => { poeEspada(true); EV('cabo'); }], [.96, 'saca'], [1.66, 'corta'], [5.02, 'corta', .5], [G0 + .06, 'guarda'], [G0 + .84, () => { poeEspada(false); EV('clique'); }], [G0 + 1.30, 'bate', .6]],
  };
};
/** mão esquerda na garganta da bainha: "k" metros abaixo da boca */
const naBainha = (k) => { const m = BA.m, X = eixo(m, 0), Y = eixo(m, 1), Z = eixo(m, 2); return M4().makeBasis(_x.set(-X[0], -X[1], -X[2]), _y.set(-Y[0], -Y[1], -Y[2]), _z.set(Z[0], Z[1], Z[2])).setPosition(...ponto(m, 0, k, 0)); };

/** tira a pistola da faixa, soca a bala presa, engatilha, mostra e guarda */
ATOS.pistola = () => {
  const B0 = M4().makeBasis(V3(1, 0, 0), V3(0, .817, .577), V3(0, -.577, .817)), naFaixa = () => ossoM(osso('spine_01')).multiply(PIST.naFaixa), pist = (p, z, y) => { _z.set(...z).normalize(); _y.set(...y); _y.addScaledVector(_z, -_y.dot(_z)).normalize(); _x.crossVectors(_y, _z); return M4().makeBasis(_x, _y, _z).setPosition(p[0], p[1], p[2]); };
  const psi = () => um([[.95, .62], [1.55, 0], [9.75, 0], [10.35, .62]], VD.t), dela = (m) => m.clone().multiply(B0).multiply(M4().makeRotationX(-psi())), G1 = 10.35, sai = () => VD.t < 5 ? um([[.90, 0], [1.05, .03], [1.36, .20], [1.6, .28]], VD.t) : um([[G1 - .5, .30], [G1, .20], [G1 + .36, .012], [G1 + .46, 0]], VD.t), noSash = () => dela(naFaixa().multiply(T(0, 0, -sai())));
  const carga = () => dela(pist([-.100, 1.055 + empurra(), .335], [.46, .80, .38], [-.10, .35, -.93])), lado = (dy = 0, rec = 0) => () => dela(pist([-.075, 1.080 + dy, .365 - rec], [.80, .50, .32], [-.42, .86, -.10])), alto = () => dela(pist([-.265, 1.405 + .008 * sin(VD.t * 2.1), .30], [.02, .99, .10], [-.10, -.10, -.98]));
  // a vareta: [altura fora do lugar, para cima do cano]
  const vz = [[2.36, 0], [2.86, .222], [3.12, .222], [3.36, .100], [3.44, .112], [3.80, .112], [3.98, .165], [4.16, .014], [4.28, .050], [4.40, .012], [4.52, .012], [4.92, .224], [5.16, .224], [5.52, 0]], vy = [[2.88, 0], [3.06, .0335], [4.94, .0335], [5.12, 0]], empurra = () => um([[3.05, 0], [3.34, -.014], [3.5, -.004], [3.98, .006], [4.16, -.022], [4.28, -.006], [4.40, -.018], [4.6, 0]], VD.t);
  const naVareta = (dx = 0, dy = 0, dz = 0) => () => { const p = ponto(PS.m, 0, PIST.VARA[0] + um(vy, VD.t), PIST.VARA[2] - .016 + um(vz, VD.t)); return pinca('l', [p[0] + dx, p[1] + dy, p[2] + dz], [-.80, .10, .36], [.10, .86, -.40], .92); };
  const cao = [[6.52, 0], [6.70, -.40], [6.92, -.40], [7.12, -.86], [7.18, -.80], [9.30, -.80], [9.62, 0]], noCao = (dx = 0, dy = 0, dz = 0) => () => { const a = um(cao, VD.t), c = cos(a), s = sin(a), y = .037, z = -.0215, p = ponto(PS.m, PIST.PINO.x + .003, PIST.PINO.y + y * c - z * s, PIST.PINO.z + y * s + z * c); return palma([p[0] + .028 + dx, p[1] + .036 + dy, p[2] - .012 + dz], [-.90, -.34, .22], [-.10, -.15, -.98]); };
  const cE = [.70, -.62, -.10], cH = [.80, -.42, -.10], cD = [-.78, -.60, -.05], cS = [-.86, .10, -.15];
  return {
    dur: 12.0,
    R: [[0, 'clipe'], [.42, () => palma([-.24, 1.20, .30], [.62, -.10, .10], [.35, .85, .10]), cS], [.78, () => { const m = noSash(); m.setPosition(...lugar(m).map((v, i) => v + [-.03, .01, .035][i])); return m; }, cS], [.92, noSash, cS], [1.36, noSash, cS], [1.95, carga, cD], [5.70, carga, cD], [6.30, lado(), cD], [7.20, lado(), cD], [7.75, alto, [-.75, -.62, .05]], [8.75, alto, [-.75, -.62, .05]], [9.25, lado(), cD], [9.70, lado(), cD], [G1, noSash, cS], [G1 + .56, noSash, cS], [G1 + .72, () => { const m = noSash(); m.setPosition(...lugar(m).map((v, i) => v + [-.05, .02, .05][i])); return m; }, cS], [11.7, 'clipe']],
    dR: [[0, ...DE.solta], [.45, ...DE.aberta], [.80, ...DE.aberta], [.95, ...DE.gatilho], [G1 + .5, ...DE.gatilho], [G1 + .66, ...DE.aberta], [11.6, ...DE.solta]],
    L: [[1.35, 'clipe'], [2.05, naVareta(.05, .03, .02), cE], [2.24, naVareta(), cE], [5.60, naVareta(), cE], [5.85, naVareta(.08, .01, -.02), cE], [6.30, noCao(.05, .055, -.02), cH], [6.46, noCao(), cH], [7.14, noCao(), cH], [7.36, noCao(.11, .02, .02), cH], [8.05, 'clipe'], [8.70, 'clipe'], [9.12, noCao(.07, .05, -.01), cH], [9.28, noCao(), cH], [9.66, noCao(), cH], [9.86, noCao(.11, .02, .02), cH], [10.6, 'clipe']],
    dL: [[1.35, ...DE.solta], [1.9, ...DE.aberta], [2.24, ...DE.pinca], [5.58, ...DE.pinca], [5.8, ...DE.aberta], [6.25, ...DE.aberta], [6.46, ...DE.gancho], [7.16, ...DE.gancho], [7.4, ...DE.aberta], [7.9, ...DE.solta], [8.7, ...DE.solta], [9.1, ...DE.aberta], [9.28, ...DE.gancho], [9.66, ...DE.gancho], [9.9, ...DE.aberta], [10.5, ...DE.solta]],
    tronco: [[0, 0, 0, 0], [.85, .07, -.06, 0], [1.36, .02, -.08, 0], [2.0, .03, .26, 0], [3.05, .03, .27, 0], [3.34, .07, .29, 0], [3.6, .03, .25, .04], [3.96, -.01, .27, 0], [4.16, .10, .30, 0], [4.5, .06, .28, 0], [5.6, .03, .27, 0], [6.4, .05, .30, 0], [7.2, .04, .28, 0], [7.8, -.05, .06, 0], [8.7, -.05, .06, 0], [9.4, .04, .24, 0], [10.4, .07, -.06, 0], [11.6, 0, 0, 0]],
    quadril: [[0, 0, 0, 0], [3.05, 0, 0, 0], [3.34, 0, -.010, 0], [3.6, 0, 0, 0], [4.16, 0, -.022, 0], [4.6, 0, 0, 0], [7.8, -.015, .003, 0], [8.7, -.015, .003, 0], [9.6, 0, 0, 0]],
    olha: [[.02, -.08, 1.20, .22, 0], [.28, -.08, 1.20, .22, 1], [1.2, -.08, 1.25, .26, 1], [2.0, .02, 1.26, .46, 1], [2.8, .08, 1.36, .50, 1], [3.3, .03, 1.24, .46, 1], [3.56, .0, 1.14, .42, 1], [4.4, .03, 1.22, .46, 1], [5.6, .04, 1.26, .46, 1], [6.3, -.02, 1.16, .42, 1], [7.2, -.02, 1.16, .42, 1], [7.7, .9, 1.62, 3.4, 1], [8.7, .9, 1.62, 3.4, 1], [9.2, -.02, 1.16, .42, 1], [10.0, -.08, 1.20, .22, 1], [10.9, -.08, 1.20, .22, 1], [11.4, -.08, 1.20, .22, 0]],
    meio(t) { // com o braço direito já no lugar: onde está a pistola de verdade
      if (PIST.mao) { PIST.preso.M.copy(FS.r).multiply(M4().makeRotationX(psi())).multiply(M4().copy(B0).invert()); PS.m.copy(REAL.r).multiply(M4().makeRotationX(psi())).multiply(M4().copy(B0).invert()); } else PS.m.copy(naFaixa()); PIST.cao.rotation.x = um(cao, t); PIST.vareta.position.set(0, um(vy, t), um(vz, t)); },
    ev: [[.94, () => { poePistola(true); EV('cabo'); }], [1.1, 'pano', .7], [2.42, 'vareta'], [3.36, 'soca', .6], [4.16, 'soca'], [4.40, 'soca', .7], [4.58, 'vareta', .8], [5.40, 'vareta', .7], [6.70, 'clique', .8], [7.12, 'clique'], [9.60, 'clique', .5], [G1 + .10, 'pano', .7], [G1 + .50, () => { poePistola(false); PIST.cao.rotation.x = 0; EV('bate', .5); }]],
  };
};

/** tira o chapéu, bate a poeira, arruma a pena, põe de volta e ajeita */
ATOS.chapeu = () => {
  const c = CH.c, qh = Q4(), eu = new THREE.Euler(), naCabeca = () => { const h = osso('head'); return ossoM(h).multiply(T(c.x, c.y, c.z)); }; // quadro do chapéu: origem no meio da copa
  const qe = (x, y, z) => M4().makeRotationFromEuler(eu.set(x, y, z, 'YXZ')), em = (p, x, y, z) => () => qe(x, y, z).setPosition(p[0], p[1], p[2]), sobre = (dx, dy, dz, x = 0, y = 0, z = 0) => () => { const m = naCabeca(), p = lugar(m); return m.multiply(qe(x, y, z)).setPosition(p[0] + dx, p[1] + dy, p[2] + dz); };
  const T1 = 5.55, H = [[0, naCabeca], [.98, naCabeca], [1.30, sobre(-.02, .13, .05, -.12)], [1.62, em([-.06, 1.62, .42], .30, -.10, 0)], [2.05, em([-.045, 1.245, .385], .62, -.16, .04)], [4.62, em([-.045, 1.245, .385], .62, -.16, .04)], [5.05, em([-.04, 1.62, .40], .22, -.12, 0)], [5.34, sobre(0, .13, .03, -.10)], [T1, naCabeca], [T1 + .10, sobre(0, -.004, 0)], [T1 + .26, sobre(0, 0, 0, 0, .11)], [T1 + .52, sobre(0, 0, 0, 0, -.10)], [T1 + .74, sobre(0, 0, 0, .02, .03)], [T1 + .92, naCabeca], [T1 + 1.25, naCabeca], [T1 + 1.42, sobre(0, -.003, .004, .055)], [T1 + 1.62, naCabeca], [20, naCabeca]];
  const chap = () => CH.m, na = (x, y, z, d, t, k) => () => palma(ponto(CH.m, x - c.x, y - c.y, z - c.z), d, t), abaE = [-.22, .86, -.42], poE = [.10, -.35, -.93], abaD = [.22, .86, -.42], poD = [-.10, -.35, -.93], cE = [.86, -.30, .30], cD = [-.86, -.30, .30];
  const bat = () => { const t = VD.t - 2.62, p = .34, u = t / p; if (u < .5 || u > 3.5) return .112; return .012 + .10 * abs(sin(PI * u)) ** .8; };
  return {
    dur: T1 + 2.75,
    H, usaChapeu: true, sobe: [[.2, 0], [1.05, 1], [1.95, .3], [4.5, .3], [5.15, 1], [T1 + .3, .9], [T1 + 1.9, 0]],
    R: [[0, 'clipe'], [.32, () => palma([-.30, 1.24, .36], [.10, .62, .70], [.30, .55, -.60]), [-.70, -.66, -.10]], [.62, na(-.225, 1.70, .06, abaD, poD), cD], [.86, na(-.186, 1.745, .045, abaD, poD), cD], [1.60, na(-.186, 1.745, .045, [.25, .72, .10], [-.2, .10, -.95]), cD], [2.05, na(-.186, 1.745, .045, [.45, .30, .80], [-.10, .92, -.30]), [-.80, -.58, .0]], [4.62, na(-.186, 1.745, .045, [.45, .30, .80], [-.10, .92, -.30]), [-.80, -.58, .0]], [5.05, na(-.186, 1.745, .045, [.25, .72, .10], [-.2, .10, -.95]), cD], [T1, na(-.186, 1.745, .045, abaD, poD), cD], [T1 + .86, na(-.186, 1.745, .045, abaD, poD), cD], [T1 + 1.18, () => pinca('r', ponto(CH.m, -.088, .020, .128), [.30, .80, -.40], [.55, -.35, -.40]), [-.86, -.42, .25]], [T1 + 1.66, () => pinca('r', ponto(CH.m, -.088, .020, .128), [.30, .80, -.40], [.55, -.35, -.40]), [-.86, -.42, .25]], [T1 + 1.86, () => palma([-.30, 1.62, .44], [.15, .92, .20], [.60, -.05, -.60]), [-.84, -.45, .10]], [T1 + 2.16, () => palma([-.31, 1.24, .38], [.05, .40, .90], [.40, .70, -.35]), [-.70, -.66, -.10]], [T1 + 2.68, 'clipe']],
    dR: [[0, ...DE.solta], [.5, ...DE.chapa], [.88, ...DE.aba], [T1 + .84, ...DE.aba], [T1 + 1.02, ...DE.chapa], [T1 + 1.20, ...DE.pinca], [T1 + 1.62, ...DE.pinca], [T1 + 1.84, ...DE.chapa], [T1 + 2.5, ...DE.solta]],
    L: [[0, 'clipe'], [.32, () => palma([.31, 1.24, .36], [-.10, .62, .70], [-.30, .55, -.60]), [.70, -.66, -.10]], [.62, na(.225, 1.70, .06, abaE, poE), cE], [.86, na(.186, 1.745, .045, abaE, poE), cE], [1.60, na(.186, 1.745, .045, [-.25, .72, .10], [.2, .10, -.95]), cE], [2.05, na(.186, 1.745, .045, [-.45, .30, .80], [.10, .92, -.30]), [.80, -.58, .0]], [2.24, na(.200, 1.760, .055, [-.45, .30, .80], [.10, .92, -.30]), [.80, -.58, .0]], [2.60, () => batida(), [.86, -.30, .10]], [3.66, () => batida(), [.86, -.30, .10]], [3.96, () => pena(.10), [.86, -.20, .10]], [4.44, () => pena(.95), [.86, -.10, .10]], [4.66, na(.205, 1.755, .05, [-.45, .45, .60], [.10, .90, -.40]), [.80, -.50, .1]], [5.05, na(.186, 1.745, .045, [-.25, .72, .10], [.2, .10, -.95]), cE], [T1, na(.186, 1.745, .045, abaE, poE), cE], [T1 + .84, na(.186, 1.745, .045, abaE, poE), cE], [T1 + 1.02, na(.225, 1.70, .10, abaE, poE), cE], [T1 + 1.32, () => palma([.32, 1.26, .37], [-.05, .45, .85], [-.35, .70, -.45]), [.70, -.66, -.10]], [T1 + 1.85, 'clipe']],
    dL: [[0, ...DE.solta], [.5, ...DE.chapa], [.88, ...DE.aba], [2.06, ...DE.aba], [2.22, ...DE.chapa], [3.68, ...DE.chapa], [3.92, ...DE.pinca], [4.42, ...DE.pinca], [4.56, ...DE.chapa], [4.72, ...DE.aba], [T1 + .84, ...DE.aba], [T1 + 1.0, ...DE.chapa], [T1 + 1.7, ...DE.solta]],
    tronco: [[0, 0, 0, 0], [.8, .04, .02, 0], [1.3, -.02, .02, 0], [2.05, .07, .03, 0], [4.5, .08, .03, 0], [5.3, .02, .02, 0], [T1, .05, 0, 0], [T1 + .9, .02, 0, 0], [T1 + 1.42, .05, 0, 0], [T1 + 2.5, 0, 0, 0]],
    quadril: [[0, 0, 0, 0], [T1 - .2, 0, 0, 0], [T1 + .05, 0, -.010, 0], [T1 + .4, 0, 0, 0]],
    olha: [[0, .1, 1.2, .8, 0], [.6, .1, 1.2, .8, .8], [1.4, 0, 1.45, .5, 1], [2.0, -.03, 1.24, .42, 1], [3.8, .0, 1.24, .44, 1], [4.4, .08, 1.42, .42, 1], [4.9, .0, 1.4, .5, 1], [5.3, .3, 1.35, 1.6, 1], [T1 + .8, .3, 1.45, 1.6, 1], [T1 + 1.15, .9, 1.58, 3.4, 1], [T1 + 1.42, .9, 1.15, 3.4, 1], [T1 + 1.75, .9, 1.62, 3.4, 1], [T1 + 2.3, .9, 1.62, 3.4, 0]],
    ev: [[.88, () => { PIR.nu.value = 1; PIR.no.some = false; }], [.96, 'pano', .8], ...[1, 2, 3].map((i) => [2.62 + .34 * i - .001, () => { VD.poeira = { p: ponto(CH.m, .05, .075, .05), t: 0, k: 1.1 - i * .22 }; EV('bate', .9 - i * .15); }]), [4.05, 'pano', .4], [T1 + .06, () => { EV('bate', .6); }], [T1 + .12, () => { if (PIR.ve.value[12] > .5) { PIR.nu.value = 0; PIR.no.some = true; } }], [T1 + .30, 'pano', .4], [T1 + .55, 'pano', .4]],
  };
  function batida() { const h = bat(); return palma(ponto(CH.m, .055, .078 + h, .045 + h * .25), eixoDe(CH.m, [-.80, -.10, .45]), eixoDe(CH.m, [.35, .15, .90])); }
  function pena(k) { const p = CH.pena, a = p[0], b = p[1]; return pinca('l', [mi(a[0], b[0], k), mi(a[1], b[1], k), mi(a[2], b[2], k)], [-.80, .10, .45], [.10, .95, -.10], .95); }
};
const eixoDe = (m, v) => { _v.set(...v).transformDirection(m); return [_v.x, _v.y, _v.z]; };

// ---------------------------------------------------------------- relógio: qual movimento vem agora
const ORDEM = ['pousa', 'espada', 'pistola', 'chapeu', 'busca'];
function comeca(n) { VD.nome = n; VD.ato = ATOS[n](); VD.t = 0; VD.iE = 0; VD.sorte = ''; }
function termina() { VD.ato = null; VD.nome = ''; VD.brilho = null; if (VD.vez >= ORDEM.length) { VD.vez = 0; VD.espera = 9 + random() * 7; } else VD.espera = .7 + random() * .7; }
/** põe tudo de volta no lugar: espada na bainha, pistola na faixa, chapéu na cabeça, lampião na mão */
export function arrumaTudo() { VD.ato = null; VD.nome = ''; VD.vez = 0; VD.espera = 3.2; VD.mesa = 0; VD.sorte = ''; VD.prS = 9; VD.brilho = VD.poeira = null; VD.sobe = VD.lado = 0; VD.arg = 1; if (ESP.mao) poeEspada(false); if (ESP.m) ESP.boca.value.set(0, 0, 0, -1); if (PIST.mao) poePistola(false); if (PIST.g) { PIST.cao.rotation.x = 0; PIST.vareta.position.set(0, 0, 0); } PIR.chapeu = null; PIR.nu.value = 0; if (PIR.no) PIR.no.some = PIR.ve.value[12] > .5; BA.usa = BA.corta = false; VD.raiz.x = PE.x; VD.raiz.z = PE.z; }
/** só para testes: começa um movimento já */
export const ensaia = (n) => { VD.vez = ORDEM.indexOf(n) + 1; if (n !== 'pousa') VD.mesa = 1; comeca(n); };

// ---------------------------------------------------------------- um quadro da vida dele. c: { t, giro, ax, ay (para onde a cabeça quer ir quando está à toa), livre (pode começar um movimento), lampiao: { p, q, e } }
export function anima(dt, c) {
  if (!pronto) prepara(); const v = VD, t = c.t; v.forma = c.forma; let A = v.ato, u = 0;
  if (A) { v.t += dt; u = v.t; while (v.iE < A.ev.length && A.ev[v.iE][0] <= u) { const [, f, k] = A.ev[v.iE++]; if (typeof f === 'function') f(); else EV(f, k); } if (u >= A.dur) { termina(); A = null; } } else if (c.livre) { v.espera -= dt; if (v.espera <= 0 && !v.sorte) { let n = ORDEM[v.vez++]; if (n === 'chapeu' && (TROCA.ativa || PIR.ve.value[12] < .5)) n = ORDEM[v.vez++]; comeca(n); A = v.ato; u = 0; } }
  // --- lugar do corpo
  const R = v.raiz; if (A && A.raiz) { const [x, z, y] = curva(A.raiz, u); R.x = x; R.z = z; R.yaw = y; } else { R.x = PE.x; R.z = PE.z; R.yaw = c.giro; }
  // --- pose de base: respira, muda de apoio, anda
  const mov = A && A.clipe ? A.clipe(u) : null, wa = mov ? mov[2] : 0; let qs = 0; if (!A && c.livre) { v.prS -= dt; if (v.prS < 0 && !v.sorte && !v.vez) { v.sorte = random() < .5 ? 'parado2' : 'sacode'; v.tS = 0; } } if (v.sorte) { v.tS += dt; const D = PIR.clipes[v.sorte].t; qs = ss(0, .4, v.tS) * (1 - ss(D - .45, D, v.tS)); if (v.tS > D) { v.sorte = ''; v.prS = 9 + random() * 9; qs = 0; } }
  POSE.zera(); POSE.soma('parado', t * .92, 1 - qs - wa); if (qs > 0) POSE.soma(v.sorte, v.tS, qs, false); if (wa > 0) POSE.soma(mov[0], mov[1] * PIR.clipes[mov[0]].t, wa); POSE.fecha();
  const temL = !v.mesa; v.arg += ((temL ? 1 : 0) - v.arg) * (1 - exp(-dt * 14)); if (temL) POSE.cobre('lanterna', t * .9, 1, 'esquerdo', true); dedos('r', A && A.dR ? curva(A.dR, u) : DE.solta); dedos('l', A && A.dL ? curva(A.dL, u) : DE.solta); POSE.cobre('lanterna', t * .9, v.arg, 'maoE', true); gira(osso('upperarm_r'), 0, 0, 1, -.10);
  // --- tronco e cabeça
  const [ti, tt, tl] = A && A.tronco ? curva(A.tronco, u) : [0, 0, 0], sp = [osso('spine_01'), osso('spine_02'), osso('spine_03')]; [.30, .34, .36].forEach((k, i) => { gira(sp[i], 0, 1, 0, tt * k); gira(sp[i], 1, 0, 0, ti * k); gira(sp[i], 0, 0, 1, tl * k); });
  olhar(dt, c, A, u, tt, ti); if (A && A.quadril) POSE.move(...curva(A.quadril, u));
  monta(); for (const s of 'lr') maoDoClipe(s); lampiaoNaMao(t);
  // --- ombros acompanham o braço que sobe ou vai longe
  if (A) { BA.usa = false; if (A.antes) A.antes(u); if (A.usaChapeu) levaChapeu(A, u); if (A.meio) A.meio(u); for (const s of 'lr') { const K = A[s.toUpperCase()]; if (!K) continue; const o = mao(K, u, s), g = s === 'l' ? 1 : -1, om = onde3('upperarm_' + s), w = pesoIK(A, u), alt = cl((o[1] - om[1] + .12) / .45, 0, 1), dy = o[1] - om[1], di = hypot(o[0] - om[0], dy, o[2] - om[2]), fr = cl((di - .42) / .20, 0, 1); gira(osso('clavicle_' + s), 0, 0, 1, g * alt * .34 * w); gira(osso('clavicle_' + s), 0, 1, 0, -g * fr * .20 * cl((o[2] - om[2]) * 3, -1, 1) * w); } }
  // --- pés plantados: se a perna não alcança, o quadril desce um pouco
  if (A) { const PS2 = {}, cy = cos(R.yaw), sy = sin(R.yaw); let desce = 0; monta(); for (const s of 'lr') { let q; if (A.pes) { const [x, z, g, h, a] = pe(A.pes[s], u), dx = x - R.x, dz = z - R.z; q = [dx * cy - dz * sy, dx * sy + dz * cy, g - R.yaw, h, a]; } else q = [BP[s].x, BP[s].z, 0, 0, 0]; PS2[s] = q; const b = BP[s], i = b.c * 3, gc = cos(q[2]), gs = sin(q[2]), ax = q[0] - b.ox * gc - b.oz * gs, az = q[1] + b.ox * gs - b.oz * gc, ay = b.ty + q[3] + max(0, sin(q[4])) * .15, lim = b.l * .992, d2 = (P[i] - ax) ** 2 + (P[i + 2] - az) ** 2, hy = sqrt(max(lim * lim - d2, .25)); desce = max(desce, P[i + 1] - ay - hy); } if (desce > 0) { POSE.desce(-min(desce, .12)); } monta(); for (const s of 'lr') { const q = PS2[s]; plantaPe(s, q[0], q[1], q[2], q[3], q[4]); } }
  // --- braços: primeiro o direito (que segura as armas), depois o esquerdo
  if (A) { for (const s of 'lr') maoDoClipe(s); if (A.antes) A.antes(u); if (A.usaChapeu) levaChapeu(A, u); const w = pesoIK(A, u); if (A.R) { const o = mao(A.R, u, 'r'); levaMao('r', o, w); } else levaMao('r', OUT, 0); if (A.meio) A.meio(u); if (A.L) levaMao('l', mao(A.L, u, 'l'), max(A.L[0][1] === segura ? 1 - ss(A.dur - .3, A.dur - .05, u) : 0, A.L[A.L.length - 1][1] === segura ? ss(0, .25, u) : 0, w)); else levaMao('l', OUT, 0); if (A.depois) A.depois(u); if (A.usaChapeu) { const e = CH.m, q = _q.setFromRotationMatrix(e), o = CH.c, H = PIR.H, h = osso('head') * 3, solto = u > .98 && u < A.H[A.H.length - 2][0]; if (solto) { _v.set(H[h] - o.x, H[h + 1] - o.y, H[h + 2] - o.z).applyMatrix4(e); PIR.chapeu = { q: [q.x, q.y, q.z, q.w], p: [_v.x, _v.y, _v.z] }; } else PIR.chapeu = null; } }
  else { levaMao('r', OUT, 0); if (temL) { leChave([[0, segura, LAMP.e]], 0, OUT, 'l'); levaMao('l', OUT, 1); } else levaMao('l', OUT, 0); }
  // --- corpo no lugar, partes soltas, bainha na mão
  const g = PIR.g; PIR.giro = R.yaw; g.position.set(R.x, PE.y, R.z); g.rotation.set(0, R.yaw, 0, 'YXZ'); g.updateMatrixWorld(); balanca(dt, 0, 1, 0, 0, 0); const b = BA.osso || (BA.osso = osso('bainha')); ossoM(b, BA.solto).multiply(ESP.bainha); if (A && BA.usa && BA.w > .001) { if (A.antes) A.antes(u); const m = BA.m.clone().multiply(M4().copy(ESP.bainha).invert()), H = PIR.H; _q.setFromRotationMatrix(m); G[b * 4] = _q.x; G[b * 4 + 1] = _q.y; G[b * 4 + 2] = _q.z; G[b * 4 + 3] = _q.w; _v.set(H[b * 3], H[b * 3 + 1], H[b * 3 + 2]).applyMatrix4(m); P[b * 3] = _v.x; P[b * 3 + 1] = _v.y; P[b * 3 + 2] = _v.z; }
  if (A && BA.corta && ESP.mao) { const o = _v.set(...lugar(BA.m)).applyMatrix4(g.matrixWorld).clone(), d = _w.set(...eixo(BA.m, 1)).transformDirection(g.matrixWorld); ESP.boca.value.set(d.x, d.y, d.z, -d.dot(o)); } else ESP.boca.value.set(0, 0, 0, -1);
  if (TROCA.atualiza) TROCA.atualiza(); envia(); const k = 1 - exp(-dt * 4); v.sobe += ((A && A.sobe ? um(A.sobe, u) : 0) - v.sobe) * k; v.lado += ((A && A.lado ? um(A.lado, u) : A && A.ladoPe ? um(A.sobe, u) * .3 : 0) - v.lado) * k; if (!A || !A.ladoPe) v.brilho = null; if (v.poeira) { v.poeira.t += dt; if (v.poeira.t > 1.3) v.poeira = null; }
}
const pesoIK = (A, u) => ss(0, .22, u) * (1 - ss(A.dur - .20, A.dur - .02, u));
function lampiaoNaMao(t) { const c = LAMP, q = c.q, y = .006 * sin(t * .8), z = .008 * sin(t * 1.3); _q.set(q[0], q[1], q[2], q[3]); _s.copy(OS.l.d).applyQuaternion(_q); c.m.makeRotationFromQuaternion(_q.multiply(Q4().copy(OS.l.qi).invert())).setPosition(.375 + y + _s.x, 1.150 + z + _s.y, .275 + _s.z); }
export function maoDoLampiao(q) { LAMP.q = q; }
function levaChapeu(A, u) { const K = A.H.map(([t, f]) => [t, f, [0, 1, 0]]), o = mao(K, u, 'l'); CH.m.makeRotationFromQuaternion(_q.set(o[3], o[4], o[5], o[6])).setPosition(o[0], o[1], o[2]); const H = PIR.H, i = osso('pena_0') * 3, c = CH.c, a = ponto(CH.m, H[i] - c.x, H[i + 1] - c.y, H[i + 2] - c.z); CH.pena = [a, ponto(CH.m, H[i] - c.x + .03, H[i + 1] - c.y + .13, H[i + 2] - c.z - .16)]; }
function olhar(dt, c, A, u, tt, ti) {
  const h = osso('head') * 3, hx = P[h], hy = P[h + 1] + .06, hz = P[h + 2] + .06; let y = 0, p = 0, k = 0; if (A && A.olha) { let [x, a, z, w] = curva(A.olha, u); if (A.olhaMundo) [x, a, z] = paraEle(x, a, z); k = w; const dx = x - hx, dy = a - hy, dz = z - hz; y = atan2(dx, dz) + .233 - tt; p = -atan2(dy, hypot(dx, dz)) - ti * .9 - .04; if (y > PI) y -= 2 * PI; if (y < -PI) y += 2 * PI; }
  y = cl(y, -1.15, 1.15); y = y > .8 ? .8 + (y - .8) * .5 : y < -.8 ? -.8 + (y + .8) * .5 : y; p = p > .38 ? .38 + min(p - .38, .6) * .42 : max(p, -.5); /* para baixo, boa parte quem olha são os olhos */  const ly = mi(c.ax, y, k), lp = mi(c.ay * .8, p, k), r = 1 - exp(-dt * mi(3.2, 7.5, k)); OL.ey += (ly - OL.ey) * (1 - exp(-dt * 16)); OL.ep += (lp - OL.ep) * (1 - exp(-dt * 16)); if (k > .3 && abs(ly - OL.ant) > .5) { OL.ant = ly; if (OL.pisca > .3 && random() < .7) OL.pisca = .16; } OL.y += (ly - OL.y) * r; OL.p += (lp - OL.p) * r;
  const gy = cl(OL.y, -1.05, 1.05), gp = OL.p; gira(osso('spine_03'), 0, 1, 0, gy * .14); gira(osso('neck_01'), 0, 1, 0, gy * .36); gira(osso('head'), 0, 1, 0, gy * .44); gira(osso('neck_01'), 1, 0, 0, gp * .30); gira(osso('head'), 1, 0, 0, gp * .56); PIR.olhar.set(cl((OL.ey - OL.y) * .030 + gy * .010, -.013, .013), cl(-(OL.ep - OL.p) * .02 - gp * .006, -.008, .008));
  OL.pisca -= dt; if (OL.pisca < 0) OL.pisca = 1.5 + random() * 4.2; PIR.pisca.value = OL.pisca < .16 ? sin(OL.pisca / .16 * PI) : 0; PIR.boca.value = 0;
}
