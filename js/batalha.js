// As batalhas no mar: os tiros dos outros navios, o estrago no casco e nas velas, o navio que pega fogo e afunda, a carga que fica boiando e o choque entre cascos.
import { THREE, U, V3, Q, camera, cena, sombreia } from './nucleo.js';
import { FROTA, EU, topoDe } from './frota.js';
import { bala, BATE, LEVA, MIRAS, aviso, poeAcaoLivre, tiraAcao } from './acoes.js';
import { NAVIO } from './navio.js';
import { JOG, CAM } from './jogador.js';
import { OBJ } from './objetos.js';
import { alturaMar, carimba } from './agua.js';
import { solta, respingo, bolhas, NEVOA, FUMACA, AREIA, FAISCA, FULIGEM } from './particulas.js';
import { luz, tiraLuz } from './luzes.js';
import { labareda } from './fogo.js';
import { toca } from './som.js';
import { avaria, sacode, machuca, estoura, LUTA } from './feras.js';
import { FORCA } from './forca.js';
import { PORAO, MERC, conta, cargaDe } from './porao.js';
import { pirata, ganha, salvaPerfil } from './perfil.js';
import { barulho } from './andar.js';
const { sin, cos, min, max, abs, hypot, atan2, sqrt, PI, random, floor, sign, exp } = Math, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, sorte = (a, b) => a + random() * (b - a), volta = (a) => atan2(sin(a), cos(a)), sino = () => (random() + random() + random() - 1.5) * 1.15;
const LEVE = Q.nome === 'leve', _p = V3(), _d = V3(), _l = V3(), _k = V3(), _i = new THREE.Matrix4();
/** quantos tiros cada casco aguenta */
export const AGUENTA = { galeao: 14, bergantim: 10, chalupa: 6 };
/** quanto cada tiro dos outros tira do casco do jogador */
const DANO = { galeao: .034, bergantim: .042, chalupa: .058 };
/** ligações: quem reage quando um navio é atingido ou afunda (marinha.js) */
export const REAGE = { atingido: () => {}, afundou: () => {}, bateu: () => {} };
const ox = () => U.uOrig.value.x, oz = () => U.uOrig.value.y;

// ---------------------------------------------------------------- canhões dos outros navios
const CLAR = Array.from({ length: LEVE ? 2 : 4 }, () => { const q = { t: 0, f: null }; q.f = luz({ p: V3(0, -90, 0), cor: [1, .60, .26], raio: 34, forca: () => q.t * 110, trem: 0, brilho: 6 }); q.f.lugar = null; return q; }); let iC = 0;
/** um tiro: canhão c do navio n, para acertar o ponto (x, y, z) do mundo local */
function tiro(n, c, x, y, z) {
  const F = n.F, [s, cz, cy = F.ao, cx = F.carreta] = c, M = n.g.matrixWorld; _p.set(s * (cx + F.boca[0] - F.carreta), cy + F.boca[1] - F.ao, cz).applyMatrix4(M); _d.set(s, 0, 0).transformDirection(M); const l = hypot(x - _p.x, z - _p.z), T = l / 68 * (1 + l * .00045), a = atan2(x - _p.x, z - _p.z), b = atan2(_d.x, _d.z), g = b + cl(volta(a - b), -.56, .56), v = cl((y - _p.y + 4.9 * T * T) / max(T, .2), -14, 26), h = sqrt(max(100, 68 * 68 - v * v)), vx = sin(g) * h, vz = cos(g) * h;
  bala(_p, V3(vx, v, vz), n); const e = CLAR[iC = (iC + 1) % CLAR.length]; e.f.p.copy(_p).addScaledVector(_d, 1.2); e.t = 1; const dx = sin(g), dz = cos(g), longe = hypot(_p.x - JOG.p.x, _p.z - JOG.p.z), N = longe > 260 ? 4 : LEVE ? 8 : 15, k = longe > 260 ? 2.1 : 1;
  for (let i = 0; i < N; i++) { const u = random(); solta(FUMACA, _p.x + dx * u * 1.5, _p.y + (random() - .4) * .5, _p.z + dz * u * 1.5, dx * (3 + u * 11) + (random() - .5) * 1.6, (random() - .2) * 1.2, dz * (3 + u * 11) + (random() - .5) * 1.6, 3.2 + random() * 4.6, (.6 + random() * .7) * k, { cresce: (1.0 + random() * .8) * k, grav: -.16, ar: 1.8, op: .72 }); } if (longe < 260) for (let i = 0; i < 8; i++) solta(FAISCA, _p.x, _p.y, _p.z, dx * (8 + random() * 16) + (random() - .5) * 5, (random() - .3) * 5, dz * (8 + random() * 16) + (random() - .5) * 5, .25 + random() * .4, .05 + random() * .05, { grav: 6, ar: 2 });
  toca('acoes', 'canhao', { p: { x: _p.x, y: _p.y, z: _p.z }, ref: 78, v: 1.15, var: .07, longe: true }); if (longe < 500) barulho(_p, 115); n.vb -= s * .10;
}
/** de que lado está o alvo e quanto ele está fora da mira (radianos): [lado, desvio] */
export function lado(n, a) { const r = volta(atan2(a.x - n.x, a.z - n.z) - n.dir), s = r > 0 ? 1 : -1; return [s, abs(abs(r) - PI / 2)]; }
/** a bateria de um lado: quando o alvo está de través e os canhões carregados, atira um depois do outro */
export function bateria(n, a, dt, { recarga = 9, alcance = 185, erro = 1, mudo = false } = {}) {
  const R = n.rec || (n.rec = [sorte(.5, 2), sorte(.5, 2)]); R[0] -= dt; R[1] -= dt; const f = n.fila; if (f) { f.t -= dt; while (f && f.t <= 0 && f.L.length) { const c = f.L.shift(), d = hypot(a.x - n.x, a.z - n.z), T = d / 66, q = (2.4 + d * .042) * erro * (n.mira ?? 1), al = random(), y0 = a.eu ? NAVIO.y : a.y; tiro(n, c, a.x - ox() + sin(a.dir) * a.vel * T + sino() * q + sin(a.dir) * sorte(-.55, .55) * a.F.casco[1], y0 + sorte(.6, 3.2) * (a.F.ao / 3) + sino() * q * .32 + (al < .12 ? 7 : 0), a.z - oz() + cos(a.dir) * a.vel * T + sino() * q + cos(a.dir) * sorte(-.55, .55) * a.F.casco[1]); f.t += sorte(.14, .42); } if (!f.L.length) { n.fila = null; n.mira = max(.92, (n.mira ?? 1) * .86); } return true; }
  const [s, e] = lado(n, a), d = hypot(a.x - n.x, a.z - n.z), i = s > 0 ? 1 : 0; if (mudo || d > alcance || d < 14 || e > .52 || R[i] > 0) return false; const L = n.F.canhoes.filter((c) => c[0] === s); if (!L.length) return false; for (let k = L.length - 1; k > 0; k--) { const j = floor(random() * (k + 1)); [L[k], L[j]] = [L[j], L[k]]; } n.fila = { L, t: 0, s }; R[i] = recarga * sorte(.88, 1.2); return true;
}
/** um tiro só, de aviso, na água à frente da proa */
export function avisoDeCanhao(n, a) { const [s] = lado(n, a), c = n.F.canhoes.find((q) => q[0] === s); if (!c) return; const T = hypot(a.x - n.x, a.z - n.z) / 66, f = a.F.casco[1] + 20 + a.vel * T; tiro(n, c, a.x - ox() + sin(a.dir) * f, 0, a.z - oz() + cos(a.dir) * f); }

// ---------------------------------------------------------------- acertos
export const lascas = (p, n, k = 1) => { for (let i = 0; i < n; i++) solta(AREIA, p.x, p.y, p.z, (random() - .5) * 9 * k, 1.5 + random() * 7 * k, (random() - .5) * 9 * k, 1.6, .06 + random() * .09, { cresce: .1, grav: 9, ar: .3, op: 1 }); };
/** a bala atravessou algum navio neste quadro? */
BATE.push((b, de, ate) => {
  for (const n of FROTA) {
    if (n === b.dono || n.d > 1100 || (n.est === 'afunda' && n.t > 7)) continue; const g = n.g.position; if (abs(ate.x - g.x) > 34 || abs(ate.z - g.z) > 34) continue; _i.copy(n.g.matrixWorld).invert(); _l.copy(de).applyMatrix4(_i); _k.copy(ate).applyMatrix4(_i); const [z0, z1] = n.F.casco;
    for (let i = 0; i <= 6; i++) { const u = i / 6, x = _l.x + (_k.x - _l.x) * u, y = _l.y + (_k.y - _l.y) * u, z = _l.z + (_k.z - _l.z) * u; if (z < z0 || z > z1) continue; if (y > -3 && y < topoDe(n.id, z) && abs(x) < n.largura(z) + .2) { _p.set(x, y, z).applyMatrix4(n.g.matrixWorld); acerta(n, b, _p); return true; }
      if (b.furou !== n && y > n.F.ao + 3.4) for (const [mx, , mz, , mh] of n.F.mastros) if (abs(z - mz) < 1.7 && abs(x - mx) < 5.2 && y < n.F.ao + mh * 1.75) { b.furou = n; if (random() < .55) { n.pano = max(.45, (n.pano ?? 1) - .075); n.uni.uFuro.value = 1 - n.pano; _p.set(x, y, z).applyMatrix4(n.g.matrixWorld); for (let k = 0; k < 5; k++) solta(NEVOA, _p.x, _p.y, _p.z, (random() - .5) * 3, (random() - .5) * 2, (random() - .5) * 3, .9, .3, { cresce: .8, ar: 1.5, op: .6 }); toca('navio', 'vela', { p: { x: _p.x, y: _p.y, z: _p.z }, ref: 24, v: .8 }); } break; } }
  } return false;
});
function acerta(n, b, p) {
  const eu = !b.dono; lascas(p, LEVE ? 14 : 28); for (let i = 0; i < 5; i++) solta(FUMACA, p.x, p.y, p.z, (random() - .5) * 2, random() * 1.6, (random() - .5) * 2, 1.6, .5, { cresce: 1, grav: -.3, ar: 1.4, op: .4 }); const q = { x: p.x, y: p.y, z: p.z }; toca('acoes', 'impacto', { p: q, ref: 46, v: 1.2, longe: true }); if (random() < .6) toca('feras', 'quebra', { p: q, ref: 40, v: .8, longe: true }); _l.set(p.x - n.g.position.x, 0, p.z - n.g.position.z); n.vb += sign(_l.x * cos(n.dir) - _l.z * sin(n.dir)) * .10;
  estraga(n, (eu ? FORCA.canhao : .8) / AGUENTA[n.id], eu ? EU : b.dono, p);
}
/** tira força do casco de um navio; autor = EU (o jogador) ou outro navio */
export function estraga(n, q, autor, p) {
  if (n.est === 'afunda') return; n.vida = max(0, n.vida - q); n.uni.uQueima.value = 1 - n.vida; if (n.vida < .72 && !n.brasas) ascende(n, p); if (n.vida <= 0) { afunda(n, autor); return; } REAGE.atingido(n, autor, q);
}
/** o fogo a bordo: fumaça que sobe, brasas e um clarão */
function ascende(n, p) { const [z0, z1] = n.F.casco, L = []; if (p) { L.push(n.g.worldToLocal(p.clone())); L[0].y = n.F.ao + .4; L[0].x *= .6; } while (L.length < 3) { const z = sorte(z0 * .6, z1 * .6); L.push(V3(sorte(-.5, .5) * n.largura(z), n.F.ao + (z < z0 * .4 ? 2.2 : .5), z)); } n.brasas = L; const f = luz({ p: V3(0, -90, 0), cor: [1, .42, .12], raio: 26, forca: () => (n.est === 'afunda' ? max(0, 1 - n.t / 9) : 1) * (1 - n.vida) * 46, trem: .5, brilho: 3.4 }); f.lugar = null; n.fogo = f; }
let CH = null; /* as chamas que se veem nos navios mais perto */
function chamas() {
  let i = 0; for (const n of FROTA) { if (!n.brasas || n.d > 460 || n.vida > .62) continue; const k = 1 - n.vida, a = n.est === 'afunda' ? 1 - ss(5, 10, n.t) : 1; if (a <= .02) continue; for (let j = 0; j < (k > .72 ? 3 : k > .5 ? 2 : 1); j++) { if (!CH) CH = Array.from({ length: LEVE ? 3 : 7 }, labareda); if (i >= CH.length) return; const f = CH[i++]; _p.copy(n.brasas[j]).applyMatrix4(n.g.matrixWorld); if (_p.y < U.uMare.value + .3) { i--; continue; } f.pos.set(_p.x, _p.y - .3, _p.z, (2.2 + 3.2 * k - j * .7) * a); f.m.visible = true; } } if (CH) for (; i < CH.length; i++) CH[i].m.visible = false;
}
function arde(n, dt) {
  if (!n.brasas) return; const k = 1 - n.vida, sub = n.est === 'afunda' ? n.t : 0; if (sub > 11) return; n.fogo.p.copy(n.brasas[0]).applyMatrix4(n.g.matrixWorld); n.tf = (n.tf || 0) - dt; if (n.tf > 0 || n.d > 1300) return; n.tf = (LEVE ? .30 : .13) * (n.d > 420 ? 1.8 : 1); const a = n.d > 420 ? 2.2 : 1; for (let i = 0; i < (k > .55 ? 3 : k > .35 ? 2 : 1); i++) { _p.copy(n.brasas[i]).applyMatrix4(n.g.matrixWorld); const w = U.uVento.value; solta(FULIGEM, _p.x + (random() - .5), _p.y + 1.2, _p.z + (random() - .5), w.x * w.z * 1.6 + sin(n.dir) * n.vel * .6, 2.8 + random() * 2.2, w.y * w.z * 1.6 + cos(n.dir) * n.vel * .6, 4.6 + random() * 3.4, (.8 + random() * .7) * a, { cresce: 1.2 * a, grav: -.35, ar: .26, op: .45 + .4 * k }); if (n.d < 260) for (let j = 0; j < 2; j++) solta(FAISCA, _p.x + (random() - .5) * 1.6, _p.y, _p.z + (random() - .5) * 1.6, (random() - .5) * 1.6, 2 + random() * 3.4, (random() - .5) * 1.6, .7 + random() * .7, .05 + random() * .07, { grav: -1.2, ar: .8 }); }
}

// ---------------------------------------------------------------- afundar
export function afunda(n, autor) {
  n.est = 'afunda'; n.t = 0; n.afundou = autor; n.pula = 0; n.alvo = null; n.fila = null; n.lados = random() < .5 ? -1 : 1; n.proa = random() < .6 ? 1 : -1; n.passos = 0; if (!n.brasas) ascende(n); toca('feras', 'quebra', { p: n.g.position.clone(), ref: 70, v: 1.4, t: .7, longe: true }); toca('acoes', 'canhao', { p: n.g.position.clone(), ref: 90, v: 1.2, t: .55, longe: true }); const g = n.g.position; for (let i = 0; i < (LEVE ? 16 : 34); i++) solta(i % 3 ? FULIGEM : FUMACA, g.x + (random() - .5) * 6, g.y + n.F.ao + random() * 3, g.z + (random() - .5) * 6, (random() - .5) * 9, 4 + random() * 9, (random() - .5) * 9, 3 + random() * 3, 1.2 + random(), { cresce: 1.6, grav: -.2, ar: 1.1, op: .6 }); _p.set(g.x, g.y + n.F.ao, g.z); lascas(_p, LEVE ? 26 : 60, 1.7); REAGE.afundou(n, autor);
}
/** o navio indo para o fundo: devolve true quando acabou */
export function afundando(n, dt) {
  const t = n.t, g = n.g.position; n.vel *= exp(-dt * .35); n.navega(dt, n.dir, 0); n.tomba = n.lados * (.16 * ss(0, 5, t) + .78 * ss(5, 16, t)); n.afoc = n.proa * (.06 * ss(0, 4, t) + .52 * ss(5, 16, t)); n.fundo = 1.3 * ss(0, 6, t) + 48 * ss(6, 27, t) ** 1.35; if (t > 4) n.apaga = true; n.uni.uQueima.value = max(n.uni.uQueima.value, ss(0, 6, t));
  const F = n.F, s = sin(n.dir), c = cos(n.dir); if (t > 2 && t < 19 && (n.te = (n.te || 0) - dt) <= 0) { n.te = LEVE ? .22 : .11; const z = sorte(-.8, .8) * F.casco[1], a = sorte(-1, 1) * F.meia, x = g.x + a * c + z * s, y = g.z - a * s + z * c, w = alturaMar(x, y); if (n.d < 420) { carimba(x, y, 4.5, 3.6, random() * 6, .95); bolhas(x, w - .4, y, 5, .8); } for (let i = 0; i < 2; i++) solta(NEVOA, x, w + .2, y, (random() - .5) * 2.4, 2 + random() * 5, (random() - .5) * 2.4, 1.2, .7, { cresce: 1.3, grav: 6, ar: 1, op: .5 }); }
  const P = [[1.2, .9, .8], [4.4, 1.1, .62], [8, 1.2, .55], [12, .9, .5]]; if (n.passos < P.length && t > P[n.passos][0]) { const q = P[n.passos++]; toca('feras', 'quebra', { p: g.clone(), ref: 60, v: q[1], t: q[2], longe: true }); if (n.passos === 3) { estoura(g.x, g.z, 1.3); const s = n.saq; if (!s) largaCarga(n); else { const L = s.carga.slice(0, 5).map((_, i) => (i % 2 ? 'caixote' : 'barril')); if (!s.pago) L.push('bau'); if (L.length) largaCarga(n, L); } /* do navio saqueado só boia o que ficou nele */ } } if (t > 7 && !n.semGente) { n.semGente = true; } return t > 28;
}

// ---------------------------------------------------------------- carga boiando
export const CARGA = []; const colhe = { n: 0, ouro: 0, t: 0, L: {}, cheio: 0 }, zera = () => { colhe.n = colhe.ouro = colhe.t = colhe.cheio = 0; colhe.L = {}; };
const TIPOS = { barril: { obj: 'barril', e: 1.25, y: -.30, deita: PI / 2, ouro: [8, 16] }, caixote: { obj: 'caixote1', e: 1.15, y: -.42, ouro: [12, 24] }, bau: { obj: 'bau', e: 1.35, y: -.22, tampa: 'bau_tampa', tp: [0, .42, -.27], ouro: [60, 110] } };
/** a mercadoria que boia: o que o navio ainda tinha no porão, em barril ou em caixa (saca e lenha vão para o fundo) */
const boia = (n) => { const s = n.saq, C = (s && s.carga ? [...s.carga] : cargaDe(n.tipo, n.id)).filter((k) => /^(barril|caixa)$/.test(MERC[k].u[0])); return (tipo) => { const u = tipo === 'barril' ? 'barril' : 'caixa', i = C.findIndex((k) => MERC[k].u[0] === u); return i >= 0 ? C.splice(i, 1)[0] : u === 'barril' ? (n.tipo === 'pesca' ? 'peixe' : 'rum') : 'acucar'; }; };
/** joga carga na água em volta de um navio; L = lista de tipos */
export function largaCarga(n, L) {
  const r = n.id === 'galeao' ? 1 : n.id === 'bergantim' ? .7 : .4, K = L || (n.tipo === 'pesca' ? ['barril', 'barril'] : ['barril', 'caixote', 'barril', ...(r > .5 ? ['caixote', 'barril'] : []), ...(r > .9 ? ['caixote'] : []), ...(n.tipo === 'cinzas' || n.tipo === 'marinha' || random() < .7 ? ['bau'] : [])]);
  if (!L && n.saq) { const s = n.saq, c = s.carga.filter((k) => /^(barril|caixa)$/.test(MERC[k].u[0])).slice(0, 5).map((k) => (MERC[k].u[0] === 'barril' ? 'barril' : 'caixote')); K.splice(0, 99, ...c, ...(s.pago ? [] : ['bau'])); } /* navio já saqueado: só boia o que ficou nele */
  const qual = boia(n); for (const tipo of K) { const k_ = tipo === 'bau' ? null : qual(tipo), T = TIPOS[tipo], a = random() * 2 * PI, d = L ? sorte(1, 1.5) * n.F.meia + 1.5 : sorte(2, 15), m = new THREE.Group(), o = OBJ[T.obj]; if (!o) continue; const k = new THREE.Mesh(o.geo[0], o.mat); sombreia(k, true, false, false); m.add(k); if (T.tampa && OBJ[T.tampa]) { const t = new THREE.Mesh(OBJ[T.tampa].geo[0], OBJ[T.tampa].mat); sombreia(t, true, false, false); if (T.tp) t.position.set(...T.tp); m.add(t); } m.scale.setScalar(T.e); m.rotation.order = 'YXZ'; cena.add(m);
    const q = { tipo, T, m, k: k_, x: n.x + sin(a) * d, z: n.z + cos(a) * d, vx: sin(a) * sorte(.3, 1.1), vz: cos(a) * sorte(.3, 1.1), ry: random() * 6.28, vr: sorte(-.25, .25), fase: random() * 9, y: L ? 3 : -5 - random() * 4, vy: L ? 1.5 : 0, t: 0, sobe: 0, ouro: Math.round(sorte(...T.ouro) * (n.tipo === 'cinzas' ? 1.6 : n.tipo === 'pesca' ? .7 : 1)), p: V3() }; q.a = poeAcaoLivre({ p: q.p, r: 2.1, txt: k_ ? `Pegar ${tipo === 'barril' ? 'o barril' : 'a caixa'} de ${MERC[k_].n.toLowerCase()}` : 'Pegar o baú', pode: () => !q.sobe && !JOG.aBordo, faz: () => { q.mao = true; q.sobe = .01; q.de = q.p.clone(); } }); CARGA.push(q); }
}
function pega(q) {
  colhe.n++; colhe.t = 1.1; if (q.k && PORAO.poe(q.k)) { colhe.L[q.k] = (colhe.L[q.k] || 0) + 1; JOG.som('carga', q.p, MERC[q.k].c); } else { const o = q.k ? max(1, Math.round(MERC[q.k].v * .4)) : q.ouro; if (q.k) colhe.cheio++; ganha(pirata(), o); colhe.ouro += o; JOG.som('moedas'); } solto(q); }
/** o que veio do mar: barris e caixas vão para o porão, os baús viram moedas */
function contaCarga() {
  const L = Object.entries(colhe.L).map(([k, n]) => conta(k, n)), o = colhe.ouro ? `${colhe.ouro} moedas de ouro` : ''; if (colhe.cheio) return `O porão está cheio. ${L.length ? `Couberam ${L.join(', ')}. ` : ''}Do resto, só deu para salvar ${o}.`;
  if (o) L.push(o); return `${colhe.n > 1 || JOG.aBordo ? 'Veio do mar' : 'Você pegou'}: ${L.length > 1 ? L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1] : L[0]}.`; }
function solto(q) { cena.remove(q.m); tiraAcao(q.a); const i = CARGA.indexOf(q); if (i >= 0) CARGA.splice(i, 1); }
/** distância do ponto (mundo) até o casco do jogador */
const doCasco = (x, z) => { const s = sin(NAVIO.dir), c = cos(NAVIO.dir), dx = x - EU.x, dz = z - EU.z, b = dx * s + dz * c, a = dx * c - dz * s, F = EU.F, q = cl(b, F.casco[0], F.casco[1]); return [hypot(max(0, abs(a) - F.meia), b - q), sign(a) || 1, q]; };
function carga(dt, joga) {
  if (colhe.t > 0 && (colhe.t -= dt) <= 0) { aviso(contaCarga()); zera(); salvaPerfil(); }
  for (let i = CARGA.length - 1; i >= 0; i--) { const q = CARGA[i], T = q.T; q.t += dt; const x = q.x - ox(), z = q.z - oz(), d = hypot(x - JOG.p.x, z - JOG.p.z); if ((q.t > 260 && d > 90) || d > 1500) { solto(q); continue; }
    if (q.sobe) { q.sobe = min(1, q.sobe + dt * (q.mao ? 2.2 : .75)); const u = q.sobe; if (q.mao) _p.copy(JOG.p).setY(JOG.p.y + 1.1); else { _p.set(q.s * (EU.F.meia - 1.2), NAVIO.f.ao + 1.0, q.b).applyMatrix4(NAVIO.g.matrixWorld); } q.m.position.lerpVectors(q.de, _p, u * u * (3 - 2 * u)); q.m.position.y += sin(u * PI) * (q.mao ? .3 : 2.6); q.m.rotation.y += dt * 1.4; if (q.mao) q.m.scale.setScalar(T.e * (1 - u * .7)); if (u >= 1) pega(q); continue; }
    q.vx *= exp(-dt * .5); q.vz *= exp(-dt * .5); const w = U.uVento.value; q.x += (q.vx + w.x * w.z * .10) * dt; q.z += (q.vz + w.y * w.z * .10) * dt; q.ry += q.vr * dt * .5; if (d < 420) { const a = alturaMar(x, z) + T.y; if (q.y > a + .4) { q.vy -= 9.8 * dt; q.y += q.vy * dt; if (q.y <= a + .4) { respingo(x, a + .3, z, 1.8); carimba(x, z, 2, 2, 0, .8); toca('agua', 'respingo', { p: { x, y: a, z }, ref: 12, v: .8 }); q.vy = 0; } } else q.y += (a - q.y) * min(1, dt * (q.t < 5 ? 1.5 : 4)); const t = U.uT.value + q.fase; q.m.rotation.set(sin(t * 1.1) * .16 + (T.deita || 0), q.ry, sin(t * .83 + 1) * .20); } q.m.position.set(x, q.y, z); q.m.visible = d < 520; q.p.set(x, q.y + .3, z);
    if (joga && !NAVIO.atracado && JOG.aBordo && q.t > 2.2) { const [e, s, b] = doCasco(q.x, q.z); if (e < 7.5) { q.sobe = .01; q.s = s; q.b = b; q.de = q.m.position.clone(); toca('navio', 'corda', { p: q.p, ref: 10, v: .8 }); } }
  }
}
/** a carga mais perto (para a bússola), ou null */
export const cargaPerto = () => { let m = null, d = 620; for (const q of CARGA) { const e = hypot(q.p.x - JOG.p.x, q.p.z - JOG.p.z); if (!q.sobe && e < d) { d = e; m = q; } } return m; };

// ---------------------------------------------------------------- o navio do jogador leva tiro
let tGrito = 0;
LEVA.navio = (b, h) => { const p = h.p, n = b.dono, s = sign(_l.copy(p).sub(NAVIO.g.position).dot(_d.set(cos(NAVIO.dir), 0, -sin(NAVIO.dir)))) || 1; lascas(p, LEVE ? 16 : 30); for (let i = 0; i < 6; i++) solta(FUMACA, p.x, p.y, p.z, h.n.x * 2 + (random() - .5) * 2, random() * 2, h.n.z * 2 + (random() - .5) * 2, 1.5, .4, { cresce: 1, grav: -.3, ar: 1.4, op: .4 }); JOG.som('impacto', 1, p); toca('feras', 'quebra', { p: p.clone(), ref: 30, v: .9 }); sacode(-s * .09, .015, cl(1.3 - JOG.p.distanceTo(p) / 22, .15, .9)); if (JOG.p.distanceTo(p) < 2.2) machuca(.16, b.v.x * .02, b.v.z * .02, true); if (avaria((DANO[NAVIO.id] || .05) * sorte(.8, 1.2))) REAGE.bateu(n); };
LEVA.passou = (b, de, ate) => { if (b.pegou) return; _l.subVectors(ate, de); const q = _l.lengthSq(); _k.copy(JOG.p); _k.y += 1; const u = cl(_d.subVectors(_k, de).dot(_l) / max(q, 1e-6), 0, 1), e = _d.copy(de).addScaledVector(_l, u).distanceTo(_k); if (e < 1.0) { b.pegou = true; machuca(.34, b.v.x * .03, b.v.z * .03, true); } else if (e < 6 && !b.zuniu) { b.zuniu = true; CAM.tremor = max(CAM.tremor, .35); toca('acoes', 'golpe', { v: .8, t: .7 }); } };

// ---------------------------------------------------------------- cascos que se encostam
let tBatida = 0;
const bolas = (o, i) => { const [z0, z1] = o.F.casco, z = z0 + (z1 - z0) * (i + .5) / 6, r = o.F.meia * (i === 0 || i === 5 ? .62 : .95); return [o.x + sin(o.dir) * z, o.z + cos(o.dir) * z, r]; };
function encosta(a, b, dt) { // a pode ser o jogador (EU)
  const L = (a.F.casco[1] - a.F.casco[0] + b.F.casco[1] - b.F.casco[0]) / 2 + 4, dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > L * L) return; let m = 0, nx = 0, nz = 0; for (let i = 0; i < 6; i++) { const p = bolas(a, i); for (let j = 0; j < 6; j++) { const q = bolas(b, j), x = q[0] - p[0], z = q[1] - p[1], d = hypot(x, z) || .01, e = p[2] + q[2] - d; if (e > m) { m = e; nx = x / d; nz = z / d; } } } if (m <= 0) return;
  const rv = (sin(a.dir) * a.vel - sin(b.dir) * b.vel) * nx + (cos(a.dir) * a.vel - cos(b.dir) * b.vel) * nz, k = min(m, 6 * dt + .02), kb = a.eu ? .72 : .5; b.x += nx * k * kb; b.z += nz * k * kb; if (a.eu) { NAVIO.x -= nx * k * (1 - kb); NAVIO.z -= nz * k * (1 - kb); } else { a.x -= nx * k * (1 - kb); a.z -= nz * k * (1 - kb); }
  if (rv > .4) { const s = volta(atan2(nx, nz) - b.dir) > 0 ? 1 : -1; b.giro += -s * .02; if (a.eu) { NAVIO.vel *= exp(-dt * 2.2); b.vel *= exp(-dt * 1.2); } else a.vel *= exp(-dt * 1.4); }
  if (rv > 1.6 && U.uT.value - tBatida > 2.4) { tBatida = U.uT.value; const p = _p.set((a.x + b.x) / 2 - ox(), 2, (a.z + b.z) / 2 - oz()); toca('feras', 'quebra', { p: p.clone(), ref: 34, v: cl(rv / 5, .4, 1.3), t: .8 }); lascas(p, 14); estraga(b, min(.16, rv * .018), a, null); if (a.eu) { sacode(sign(nx * cos(NAVIO.dir) - nz * sin(NAVIO.dir)) * -.12, .03, cl(rv / 6, .3, 1)); if (rv > 3) avaria(min(.10, rv * .010)); } else estraga(a, min(.08, rv * .01), b, null); }
}

// ---------------------------------------------------------------- a cada quadro
export function atualizaBatalha(dt, joga) {
  for (const q of CLAR) if (q.t > 0) q.t = max(0, q.t - dt * 6); for (const n of FROTA) arde(n, dt); chamas(); carga(dt, joga); tGrito -= dt;
  for (let i = 0; i < FROTA.length; i++) { const n = FROTA[i]; if (n.est === 'afunda' && n.t > 6) continue; if (NAVIO.id && !NAVIO.atracado && !NAVIO.manobra && !n.amarrado) encosta(EU, n, dt); for (let j = i + 1; j < FROTA.length; j++) if (!(FROTA[j].est === 'afunda' && FROTA[j].t > 6)) encosta(n, FROTA[j], dt); }
}
/** some com tudo (fim da viagem, troca de lugar) */
export function limpaBatalha() { while (CARGA.length) solto(CARGA[0]); zera(); for (const q of CLAR) q.t = 0; if (CH) for (const f of CH) f.m.visible = false; }
/** apaga o fogo de um navio que saiu do mar */
export function apagaFogo(n) { if (n.fogo) { tiraLuz(n.fogo); n.fogo = null; } }
/** onde mirar para acertar um navio que anda: já com a distância que ele percorre enquanto a bala voa */
export function mira(n) { const x = n.x - ox(), z = n.z - oz(), T = hypot(x - NAVIO.x, z - NAVIO.z) / 66; return V3(x + sin(n.dir) * n.vel * T, n.y + n.F.ao * .55, z + cos(n.dir) * n.vel * T); }
MIRAS.push(() => { let m = null, d = 560; for (const n of FROTA) if (n.hostil && n.est !== 'afunda' && n.de < d) { d = n.de; m = n; } return m ? mira(m) : null; });
void camera; void LUTA; void floor; void tGrito;
