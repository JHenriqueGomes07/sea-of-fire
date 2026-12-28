// O que o pirata pode fazer: escadas, leme, canhões, sino, sentar na fogueira, espada, lampião e gestos.
import { THREE, U, Q, V3, cena, camera, sombreia } from './nucleo.js';
import { treme } from './aparelho.js';
import { chao, LUGAR, MAR, daqui } from './mundo.js';
import { alturaMar, carimba } from './agua.js';
import { raio, partes, caixa } from './fisica.js';
import { OBJ, MOB } from './objetos.js';
import { CAIS } from './cenario.js';
import { NAVIO, atraca, podeAtracar, levaJunto } from './navio.js';
import { luz } from './luzes.js';
import { HORA } from './ceu.js';
import { solta, respingo, GOTA, NEVOA, FUMACA, AREIA, FAISCA } from './particulas.js';
import { PIR, POSE, prende, solta as larga, punho, osso, onde, gira } from './pirata.js';
import { JOG, ENT, CAM, age, paraAcao, chaoEm, empurraY, vistaAgora } from './jogador.js';
import { ESP, poeEspada } from './armas.js';
import { PT as PISTOLA, sacaPistola, guardaPistola, atira, recarrega, atualizaPistola, dedosDaPistola } from './pistola.js';
import { OPC, salvaOpcoes } from './opcoes.js';
import { feito, feitoLista } from './perfil.js';
import { barulho } from './andar.js';
export { ESP, poeEspada };
const { sin, cos, min, max, abs, hypot, exp, PI, atan2 } = Math, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, volta = (a) => atan2(sin(a), cos(a)), _a = V3(), _b = V3(), _c = V3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
const J = JOG, noNavio = (v, out = V3()) => out.copy(v).applyMatrix4(NAVIO.g.matrixWorld);

// ---------------------------------------------------------------- peças simples: varas e cordas
function vara(L, a, b, r, camada, cor = [1, 1, 1], lados = 6, uv = 2) { // cilindro de a até b, no formato dos objetos do jogo
  const d = V3().subVectors(b, a), c = d.length(); d.normalize(); const n1 = V3(abs(d.y) > .9 ? 1 : 0, abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), n2 = V3().crossVectors(d, n1), i0 = L.p.length / 3;
  for (let k = 0; k < 2; k++) for (let j = 0; j <= lados; j++) { const t = j / lados * 2 * PI, x = cos(t), y = sin(t), nx = n1.x * x + n2.x * y, ny = n1.y * x + n2.y * y, nz = n1.z * x + n2.z * y, o = k ? b : a; L.p.push(o.x + nx * r, o.y + ny * r, o.z + nz * r); L.n.push(nx, ny, nz); L.u.push(j / lados * uv * r * 6, k * c * uv); L.k.push(camada, 0, 1); L.c.push(cor[0] * 255, cor[1] * 255, cor[2] * 255, 255); }
  for (let j = 0; j < lados; j++) { const o = i0 + j, q = o + lados + 1; L.i.push(o, o + 1, q, o + 1, q + 1, q); }
  for (let k = 0; k < 2; k++) { const o = k ? b : a, s = k ? 1 : -1, c0 = L.p.length / 3; L.p.push(o.x, o.y, o.z); L.n.push(d.x * s, d.y * s, d.z * s); L.u.push(.5, .5); L.k.push(camada, 0, 1); L.c.push(cor[0] * 255, cor[1] * 255, cor[2] * 255, 255); for (let j = 0; j <= lados; j++) { const t = j / lados * 2 * PI, x = cos(t) * r, y = sin(t) * r; L.p.push(o.x + n1.x * x + n2.x * y, o.y + n1.y * x + n2.y * y, o.z + n1.z * x + n2.z * y); L.n.push(d.x * s, d.y * s, d.z * s); L.u.push(.5 + cos(t) * .06, .5 + sin(t) * .06); L.k.push(camada, 0, 1); L.c.push(cor[0] * 200, cor[1] * 200, cor[2] * 200, 255); if (j < lados) { const w = c0 + 1 + j; if (k) L.i.push(c0, w, w + 1); else L.i.push(c0, w + 1, w); } } } }
const lista = () => ({ p: [], n: [], u: [], k: [], c: [], i: [] });
function malha(L, mat, pai, sombra = [true, true, false]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(L.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(L.n), 3)); g.setAttribute('uvo', new THREE.BufferAttribute(new Float32Array(L.u), 2)); g.setAttribute('cam', new THREE.BufferAttribute(new Float32Array(L.k), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(L.c), 4, true)); g.setIndex(L.i); const m = new THREE.Mesh(g, mat); sombreia(m, ...sombra); pai.add(m); return m; }

// ---------------------------------------------------------------- escadas (de corda no casco, de madeira no cais)
export const ESCADAS = [];
function escadasNavio() {
  const cordas = lista(), degraus = lista(), F = NAVIO.f;
  for (const [s, z] of F.escadas) { // escadas de corda: seguem a curva do casco
    const pts = []; let topo = 0; for (let y = -1.5; y < 5.2; y += .1) { _a.set(s * 8, y, z); _b.set(-s, 0, 0); const h = NAVIO.corpo.bvh.raycastFirst(new THREE.Ray(_a, _b), THREE.DoubleSide); const x = h ? h.point.x : 0; if (!h || abs(x) < F.bordaMin) { if (y > F.ao) break; continue; } pts.push([y, x]); topo = y; }
    const xEm = (y) => { let m = pts[0]; for (const q of pts) if (abs(q[0] - y) < abs(m[0] - y)) m = q; return m[1]; }, suave = (y) => { let a = 0, k = 0; for (let d = -.5; d <= .5; d += .1) { a = s > 0 ? max(a, xEm(cl(y + d, pts[0][0], topo))) : min(a, xEm(cl(y + d, pts[0][0], topo))); k++; } return a + s * .055; };
    let ant = null; for (let y = topo + .02; y > -1.4; y -= .30) { const x = suave(y), e = [V3(x, y, z - .24), V3(x, y, z + .24)]; if (ant) for (const q of [0, 1]) vara(cordas, ant[q], e[q], .017, 13, [1, .95, .85], 5, 3); if (y < topo - .1) vara(degraus, V3(x + s * .01, y, z - .29), V3(x + s * .01, y, z + .29), .023, 7, [.95, .85, .72], 6, 1.4); ant = e; } for (const q of [-.24, .24]) vara(cordas, V3(suave(topo), topo + .02, z + q), V3(s * F.bordaDentro, topo - .30, z + q), .017, 13, [1, .95, .85], 5, 3);
    ESCADAS.push({ navio: true, x: suave, y0: -1.25, y1: topo, z, s, fim: V3(s * F.pisa, F.ao, z), nome: 'corda' });
  }
  malha(cordas, MOB.p, NAVIO.g); malha(degraus, MOB.g, NAVIO.g);
}
function escadasCais() {
  const madeira = lista(); for (const [x, z, nx, nz] of [[CAIS.x - 3.05, CAIS.z1 - 6.62, 0, -1], [CAIS.x - CAIS.meia - .12, 19.2, -1, 0], [CAIS.x + CAIS.meia + .12, 41.8, 1, 0]]) { const y0 = max(chao(x, z), -1.6) - .1, y1 = CAIS.y + .85, tx = -nz, tz = nx; for (const q of [-.25, .25]) vara(madeira, V3(x + tx * q, y0, z + tz * q), V3(x + tx * q, y1, z + tz * q), .042, 7, [.86, .80, .74], 8, 1.1); for (let y = y0 + .3; y < CAIS.y + .1; y += .30) vara(madeira, V3(x + tx * -.27, y, z + tz * -.27), V3(x + tx * .27, y, z + tz * .27), .026, 7, [.95, .9, .8], 6, 1.3); ESCADAS.push({ lugar: LUGAR.monta, topo: CAIS.y, x0: x, z0: z, nx, nz, y0: y0 + .2, y1: CAIS.y - .75, fim: V3(x - nx * .75, CAIS.y, z - nz * .75), nome: 'madeira' }); } malha(madeira, MOB.g, LUGAR.monta.g);
}
const pEsc = (e, y, out) => { if (e.navio) return noNavio(_c.set(e.x(y + .95) + e.s * .30, y, e.z), out); return out.set(e.x0 + e.nx * .36, y, e.z0 + e.nz * .36); }, giroEsc = (e) => e.navio ? NAVIO.dir - e.s * PI / 2 : atan2(-e.nx, -e.nz);
function sobeEscada(e, deCima) { J.esc = { e, y: deCima ? e.y1 - .35 : 0, t: 0, w: 0, f: 0, som: 0 }; const y = e.navio ? _a.copy(J.p).applyMatrix4(_m.copy(NAVIO.g.matrixWorld).invert()).y : J.p.y; if (!deCima) J.esc.y = cl(y, e.y0, e.y1 - .1); J.esc.de = J.p.clone(); J.esc.ye = J.yaw; J.modo = 'escada'; J.noChao = false; J.corpo = null; J.v.set(0, 0, 0); J.velo = 0; J.mergulho = 0; J.sub = false; guarda(true); }
JOG.ao.escada = (dt) => { const s = J.esc, e = s.e; s.w = min(1, s.w + dt * 3.2); let v = ENT.y * (ENT.corre ? 1.7 : 1.15); if (ENT.desce) v = -1.3; s.y += v * dt; s.f += v * dt / .60; s.som += abs(v) * dt; if (s.som > .42) { s.som = 0; J.som('escada', 1, e.nome); } if (s.y > e.y1) return salta(e); const p = pEsc(e, s.y, _a), k = ss(0, 1, s.w); J.p.lerpVectors(s.de, p, k); J.yaw = s.ye + volta(giroEsc(e) - s.ye) * k; if (s.y < e.y0 || ENT.pula) { const pulou = ENT.pula; ENT.pula = false; J.modo = J.surf - J.p.y > .9 ? 'nado' : 'chao'; J.noChao = false; empurraY(pulou ? 2.5 : 0); if (pulou) { const g = giroEsc(e); J.v.set(-sin(g) * 2.4, 0, -cos(g) * 2.4); } } };
/** passa por cima da borda e cai em pé do outro lado */
function salta(e) { const p0 = e.navio ? _a.copy(J.p).applyMatrix4(_m.copy(NAVIO.g.matrixWorld).invert()).clone() : J.p.clone(); J.modo = 'salta'; J.pl = { t: 0, e, p0 }; J.som('esforco'); }
JOG.ao.salta = (dt) => { const q = J.pl, e = q.e; q.t += dt / .62; const t = min(1, q.t), k = ss(0, 1, t); _b.lerpVectors(q.p0, e.fim, k); _b.y = q.p0.y + (e.fim.y - q.p0.y) * k + sin(t * PI) * (e.navio ? 1.05 : .55); if (e.navio) noNavio(_b, J.p); else J.p.copy(_b); J.yaw = giroEsc(e); if (q.t >= 1) { J.modo = 'chao'; J.noChao = true; J.v.set(0, 0, 0); const c = chaoEm(J.p.x, J.p.y, J.p.z); J.p.y = c.y; J.corpo = c.corpo; J.tipo = c.tipo; J.som('queda', 2.5); } };

// ---------------------------------------------------------------- leme e navegação
export const LEME = { longe: true, t: 0, raso: -99 };
function pegaLeme() { J.modo = 'leme'; J.corpo = NAVIO.corpo; J.v.set(0, 0, 0); J.velo = 0; J.lm = { t: 0, de: _a.copy(J.p).applyMatrix4(_m.copy(NAVIO.g.matrixWorld).invert()).clone(), ye: volta(J.yaw - NAVIO.dir), rel: volta(CAM.yaw - NAVIO.dir) }; J.noChao = true; guarda(true); LEME.t = 0; }
function largaLeme() { J.modo = 'chao'; J.noChao = true; J.corpo = NAVIO.corpo; CAM.alvo = null; CAM.longeK = 1; if (CAM.vista !== 3) return; CAM.zoom = max(CAM.zoom, .8); CAM.foco.set(1e3, 1e3, 1e3); CAM.yaw = NAVIO.dir + .5; CAM.pitch = .32; CAM.d = 1; CAM.ombroX = CAM.altX = 0; }
/** as visões, na ordem do botão: primeira (pelos olhos), segunda (de frente), terceira (de trás), quarta (de cima dele) e, só no navio, quinta (lá do alto). Fica guardado no aparelho */
export const VISTAS = ['', 'Primeira pessoa: você vê pelos olhos do pirata', 'Segunda pessoa: a câmera fica de frente para o pirata', 'Terceira pessoa: a câmera vai atrás do pirata', 'Quarta pessoa: a câmera fica em cima do pirata', 'Quinta pessoa: lá do alto, você vê o navio inteiro e o mar em volta'];
export function trocaVista(v = vistaAgora() >= (J.conves ? 5 : 4) ? 1 : vistaAgora() + 1) {
  if (v === CAM.vista) return; CAM.passa = { p: camera.position.clone().sub(J.p), q: camera.quaternion.clone() }; CAM.vista = v; OPC.cam = v; salvaOpcoes(); if (v === 3) { LEME.volta = true; CAM.foco.set(1e3, 1e3, 1e3); CAM.d = 1.2; } if (v === 2) CAM.d = 1.2; aviso(v === 5 && !J.aBordo ? 'A quinta pessoa só vale no navio. Em terra, a câmera fica em cima do pirata' : VISTAS[v]);
}
JOG.ao.leme = (dt) => { const q = J.lm, N = NAVIO; q.t = min(1, q.t + dt * 2.6); const k = ss(0, 1, q.t); _b.lerpVectors(q.de, N.rodaPos, k); noNavio(_b, J.p); J.yaw = N.dir + q.ye * (1 - k); J.tipo = 'madeira';
  if (!N.manobra) { const alvo = cl(ENT.x, -1, 1); N.leme += cl(alvo - N.leme, -dt * 1.1, dt * 1.1); if (abs(ENT.y) > .3) { const v0 = N.vela; N.vela = cl(N.vela + Math.sign(ENT.y) * dt * .42, 0, 1); if ((v0 < .5) !== (N.vela < .5) || (v0 === 0 && N.vela > 0)) J.som('vela'); if (N.atracado && N.vela > .04) { N.atracado = false; J.som('zarpa'); aviso({ toque: 'Zarpamos! Do lado esquerdo da tela: para cima solta as velas, para baixo recolhe, para os lados vira o leme.', controle: 'Zarpamos! Na alavanca esquerda: para a frente solta as velas, para trás recolhe, para os lados vira o leme.' }[ENT.aparelho] || 'Zarpamos! W e S soltam e recolhem as velas, A e D viram o leme.'); } } } else N.leme *= exp(-dt * 2); LEME.t += dt; if (N.bateu && LEME.t - LEME.raso > 26) { LEME.raso = LEME.t; aviso('Está raso demais aqui! Vire o leme para voltar à água funda.'); } N.bateu = 0; if (CAM.vista !== 3) LEME.longe = false; else if (!LEME.longe && (LEME.volta || CAM.zoom > .64)) LEME.longe = true; else if (LEME.longe && CAM.zoom < .52) LEME.longe = false; LEME.volta = false; CAM.alvo = LEME.longe ? camNavio : null; const perto = CAM.vista === 3 && !LEME.longe; CAM.ombroX = perto ? .95 : 0; CAM.altX = perto ? .55 : 0; CAM.longeK = perto ? 2 : 1; };
let cy = 0, cD = 20; function camNavio(dt) { const N = NAVIO, C = CAM; if (LEME.t < .05) { cy = volta(C.yaw - N.dir); cD = 6; } cy = volta(C.yaw - N.dirV); C.yaw += volta(N.dir - (N.dirV ?? N.dir)); N.dirV = N.dir; const D0 = NAVIO.f.camera[0] * C.zoom, p = cl(C.pitch, -.04, 1.2), alt = NAVIO.f.camera[1]; cD += (D0 - cD) * (1 - exp(-dt * 2.2)); _a.set(N.g.position.x, N.g.position.y + alt * min(1, cD / 12), N.g.position.z); _b.set(-sin(C.yaw) * cos(p), sin(p), -cos(C.yaw) * cos(p)); camera.position.copy(_a).addScaledVector(_b, cD); const g = max(chao(camera.position.x, camera.position.z) + 1.2, alturaMar(camera.position.x, camera.position.z) + .9); if (camera.position.y < g) camera.position.y = g; camera.lookAt(_a); const f = camera.aspect < 1 ? min(80, 58 + (1 - camera.aspect) * 26) : 58; if (abs(camera.fov - f) > .1) { camera.fov += (f - camera.fov) * min(1, dt * 4); camera.updateProjectionMatrix(); } }

// ---------------------------------------------------------------- canhões
const BALAS = [], clarao = []; let gBala, mBala;
/** quem pode levar um tiro de canhão: cada função recebe (lugar da bala, velocidade, true se bateu na água) e devolve true se acertou */
export const ALVOS = [];
/** quem recebe as balas em qualquer altura (os outros navios): cada função recebe (bala, de onde veio neste quadro, onde está) e devolve true se a bala parou ali */
export const BATE = [];
/** quando a bala de outro navio acerta o do jogador */
/** um volume nos braços (carrega.js). acao: o que o botão faz quando não há nada por perto; larga: solta na hora, para brigar */
export const CARREGA = { on: false, acao: null, larga: null };
/** ganchos entre o leme, a abordagem e a tripulação. arpeu: ação no leme; preso: os arpéus estão presos?; soltar: chama todos e solta */
export const LEVA = { navio: null, passou: null, arpeu: null, preso: () => false, soltar: () => {} };
/** solta uma bala de canhão; dono = o navio que atirou (null = o do jogador) */
export function bala(p, v, dono = null) { if (!gBala) { gBala = new THREE.SphereGeometry(.085, 12, 9); mBala = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: .55, metalness: .6 }); } const m = new THREE.Mesh(gBala, mBala); m.position.copy(p); if (dono) m.scale.setScalar(1.6); cena.add(m); const b = { m, v, t: 0, dono }; BALAS.push(b); return b; }
/** quem pode levar um golpe de espada: cada função devolve true se foi atingida */
export const GOLPES = [];
/** quem o pirata encara ao golpear: cada função devolve um ponto (ou null); o mais perto, à frente, vale */
export const ENCARA = []; const deFrente = () => { let m = null, d = 2.7; for (const f of ENCARA) { const q = f(); if (!q) continue; const k = hypot(q.x - J.p.x, q.z - J.p.z), a = abs(volta(atan2(q.x - J.p.x, q.z - J.p.z) - J.yaw)); if (k < d && k > .1 && a < 1.9 && abs(q.y - J.p.y) < 1.8) { d = k; m = q; } } return m; };
/** quem pode levar um tiro de pistola: cada função recebe (origem, direção, distância) e devolve { t, faz(ponto, direção) } ou null */
export const TIROS = [];
/** distância até uma bola no caminho do tiro (ou null). No toque e no controle a bola é um pouco maior, para ajudar a mira */
export function naBola(o, d, x, y, z, r) { r *= ENT.aparelho === 'teclado' ? 1 : 1.4; const a = x - o.x, b = y - o.y, c = z - o.z, k = a * d.x + b * d.y + c * d.z; if (k < 0) return null; const q = r * r - (a * a + b * b + c * c - k * k); return q < 0 ? null : max(0, k - Math.sqrt(q)); }
/** onde estão os inimigos que os artilheiros podem mirar: cada função devolve um lugar no mundo ou null */
export const MIRAS = [];
/** dispara um canhão; com mira, o artilheiro acerta a direção e a altura do tiro (só até onde o canhão vira) */
export function dispara(c, mira) { if (c.t > 0) return; feito('tiros'); barulho(NAVIO.g.position, 115); c.t = 3.2; c.rec = 1; const M = NAVIO.g.matrixWorld, d = V3(c.s, .055, 0).transformDirection(M), F = NAVIO.f, p = noNavio(V3(c.s * (c.x + F.boca[0] - F.carreta), c.y + F.boca[1] - F.ao, c.z)), v = NAVIO.vel; const vx = sin(NAVIO.dir) * v, vz = cos(NAVIO.dir) * v; if (mira) { const l = hypot(mira.x - p.x, mira.z - p.z), T = l / 66; _b.set(mira.x - p.x - vx * T, mira.y - p.y + 4.9 * T * T, mira.z - p.z - vz * T).normalize(); if (_b.dot(d) > .9) d.copy(_b); }
  for (let i = 0; i < 26; i++) { const k = Math.random(); solta(FUMACA, p.x + d.x * k * .6, p.y + d.y, p.z + d.z * k * .6, d.x * (2 + k * 9) + (Math.random() - .5) * 1.6 + vx, (Math.random() - .3) * 1.3, d.z * (2 + k * 9) + (Math.random() - .5) * 1.6 + vz, 1.6 + Math.random() * 3.2, .22 + Math.random() * .42, { cresce: .9 + Math.random() * .8, grav: -.25, ar: 2.2, op: .42 }); } for (let i = 0; i < 26; i++) solta(FAISCA, p.x, p.y, p.z, d.x * (8 + Math.random() * 16) + (Math.random() - .5) * 5, d.y * 10 + (Math.random() - .4) * 5, d.z * (8 + Math.random() * 16) + (Math.random() - .5) * 5, .25 + Math.random() * .4, .03 + Math.random() * .04, { grav: 6, ar: 2 });
  bala(p, d.clone().multiplyScalar(68).add(V3(vx, 0, vz))); clarao.push({ p: p.clone().addScaledVector(d, .5), t: 1 }); const j = J.p.distanceTo(p); CAM.tremor = max(CAM.tremor, cl(1.15 - j / 30, 0, 1)); J.som('canhao', 1, p); }
const luzC = luz({ p: V3(), cor: [1, .62, .28], raio: 26, forca: () => clarao.length ? clarao[0].t * 90 : 0, trem: 0, brilho: 3 });
function atualizaCanhoes(dt) {
  for (const c of NAVIO.canhoes) { if (c.t > 0) c.t -= dt; if (c.rec > 0) { c.rec = max(0, c.rec - dt * (c.rec > .9 ? .18 : .42)); const k = c.rec > .985 ? (1 - c.rec) / .015 : ss(0, .985, c.rec); c.o.position.x = c.s * (c.x - .62 * k); } }
  if (clarao.length) { luzC.p.copy(clarao[0].p); clarao[0].t -= dt * 7; if (clarao[0].t <= 0) clarao.shift(); }
  for (let i = BALAS.length - 1; i >= 0; i--) { const b = BALAS[i], p = b.m.position; b.t += dt; _a.copy(b.v).normalize(); const d = b.v.length() * dt, lj = b.dono ? hypot(p.x - J.p.x, p.z - J.p.z) : 0, h = b.t > .06 && lj < 130 ? raio(p, _a, d) : null; let fim = b.t > 12; _c.copy(p); if (h && b.dono && LEVA.navio && h.corpo && h.corpo.nome === 'navio') { LEVA.navio(b, h); fim = true; } else if (h) { const q = h.p; for (let k = 0; k < 18; k++) solta(AREIA, q.x, q.y, q.z, h.n.x * 3 + (Math.random() - .5) * 5, 1 + Math.random() * 4, h.n.z * 3 + (Math.random() - .5) * 5, 1.1, .08, { cresce: .5, grav: 6, ar: 1, op: .7 }); J.som('impacto', 1, q); fim = true; } p.addScaledVector(b.v, dt); b.v.y -= 9.8 * dt; b.v.multiplyScalar(1 - .06 * dt); const g = chao(p.x, p.z), w = alturaMar(p.x, p.z);
    if (!fim && BATE.some((f) => f(b, _c, p))) fim = true; if (!fim && b.dono && lj < 9 && LEVA.passou) LEVA.passou(b, _c, p);
    if (!fim && p.y < w + 12 && ALVOS.some((f) => f(p, b.v, p.y < w))) { J.som('impacto', 1, p); respingo(p.x, max(w, p.y - .5), p.z, 1.8); fim = true; }
    if (!fim && lj > 120 && p.y < max(w, g)) { for (let k = 0; k < 5; k++) solta(NEVOA, p.x + (Math.random() - .5) * 1.6, w + .5, p.z + (Math.random() - .5) * 1.6, (Math.random() - .5) * 2, 5 + Math.random() * 8, (Math.random() - .5) * 2, 1.7, .8, { cresce: 1.6, grav: 7, ar: .8, op: .75 }); J.som('respingo', 1.6, p); fim = true; } else if (!fim && w > g && p.y < w) { for (let k = 0; k < 3; k++) respingo(p.x + b.v.x * .004 * k, w, p.z + b.v.z * .004 * k, 2.4 - k * .4, b.v.x * .02, b.v.z * .02); for (let k = 0; k < 10; k++) solta(NEVOA, p.x, w + .3, p.z, (Math.random() - .5) * 2, 3 + Math.random() * 6, (Math.random() - .5) * 2, 1.4, .35, { cresce: 1.2, grav: 5, ar: 1 }); carimba(p.x, p.z, 1.7, 1.7, 0, 1); J.som('respingo', 2.6, p); fim = true; } else if (!fim && p.y < g) { for (let k = 0; k < 26; k++) solta(AREIA, p.x, g + .1, p.z, (Math.random() - .5) * 5, 2 + Math.random() * 6, (Math.random() - .5) * 5, 1.4, .10, { cresce: .7, grav: 8, ar: 1, op: .8 }); J.som('impacto', 1, p); fim = true; } if (fim) { cena.remove(b.m); BALAS.splice(i, 1); } }
}

// ---------------------------------------------------------------- sentar perto da fogueira
/** cada fogueira de acampamento: onde está o fogo e onde a pessoa senta (no chão, encostada no tronco) */
export function lugarDeSentar(fx, fz, ax, az, r = 2.1) { const f = { x: fx, z: fz, a: [ax, az] }; PT.push({ lugar: LUGAR.monta, fogo: f, p: V3((fx + ax) / 2, 0, (fz + az) / 2), r, txt: 'Sentar na fogueira', faz: () => senta(f) }); }
/** está perto de alguma fogueira onde se pode sentar? */
export const pertoDoFogo = (p, r = 3.6) => PT.some((q) => q.fogo && daqui(q) && hypot(p.x - q.fogo.x, p.z - q.fogo.z) < r);
function senta(f) { J.modo = 'senta'; J.st = { f, t: 0, w: 0, sai: 0, de: J.p.clone(), ye: J.yaw }; J.v.set(0, 0, 0); J.velo = 0; guarda(true); }
JOG.ao.senta = (dt) => { const s = J.st; s.t += dt; s.w = cl(s.w + (s.sai ? -1 : 1) * dt * 1.5, 0, 1); const k = ss(0, .6, s.w); const F = s.f; _a.set(F.a[0], chao(...F.a), F.a[1]); if (!s.sai) { J.p.lerpVectors(s.de, _a, k); J.yaw = s.ye + volta(atan2(F.x - _a.x, F.z - _a.z) - s.ye) * k; } if (s.t > .8 && (hypot(ENT.x, ENT.y) > .3 || ENT.pula || ENT.usa)) { s.sai = 1; ENT.pula = ENT.usa = false; } if (s.sai && s.w <= 0) { J.modo = 'chao'; J.noChao = true; } };

// ---------------------------------------------------------------- espada
/** a arma que a mão conhece: a última usada volta quando a pessoa ataca de mãos vazias */
export const ARMA = { ult: 'espada', get mao() { return PISTOLA.quer ? 'pistola' : ESP.mao || saca_ ? 'espada' : ''; } }; let saca_ = false, depoisDe = '';
export function guarda(ja) { if (ja) { guardaPistola(true); depoisDe = ''; saca_ = false; } if (!ESP.mao) return; if (ja) { paraAcao(); poeEspada(false); return; } if (J.acao) return; age('saca', { masc: 'cima', ritmo: 1.7, ate: 1.0, quadro: (t) => { if (t > .62 && ESP.mao) { poeEspada(false); J.som('embainha'); if (depoisDe) { const q = depoisDe; depoisDe = ''; if (q === 'pistola') sacaPistola(); } } } }); }
/** tira ou guarda cada arma, só quando a pessoa pede */
let pedido = null; export function trocaArma(q) {
  pedido = null; if (J.modo !== 'chao') return; if (J.acao) { pedido = q; return; } // no meio de um movimento: espera ele acabar
  const tem = ARMA.mao; if (!q || q === tem) { depoisDe = ''; if (tem === 'pistola') guardaPistola(); else if (ESP.mao) guarda(); else if (!q && MAOS.punhos) MAOS.punhos(); return; } ARMA.ult = q;
  if (q === 'pistola') { if (ESP.mao) { depoisDe = 'pistola'; guarda(); } else if (!saca_) sacaPistola(); } else { if (tem === 'pistola') guardaPistola(); espera_ = tem === 'pistola' ? .42 : 0; saca_ = true; }
}
let espera_ = 0; function sacaEspada() { if (J.modo !== 'chao' || !J.noChao || J.acao || ESP.mao) return; saca_ = false; ESP.t = 0; ESP.combo = 0; age('saca', { masc: 'cima', ritmo: 1.9, ate: 1.0, quadro: (t) => { if (t > .42 && !ESP.mao) { poeEspada(true); J.som('desembainha'); } } }); }
/** o botão de atacar: com a pistola atira, com a espada golpeia, de mãos vazias saca a última que foi usada */
export const MAOS = { /** soco (punhos.js): devolve false quando é hora de sacar a arma */ soca: null, briga: () => false, punhos: null, quadro: null };
export function usaArma() { if (PISTOLA.quer) return atira(); if (ESP.mao) return ataca(); if (MAOS.soca && MAOS.soca()) return; trocaArma(ARMA.ult); }
export function ataca() { if (J.modo !== 'chao' || !J.noChao) return; ESP.t = 0; if (!ESP.mao) return sacaEspada(); barulho(J.p, 3.4);
  if (J.acao && J.acao.golpe) { if (J.acao.t > J.acao.T * .35) ESP.fila = true; return; } if (J.acao) return; const g = [['golpeA', .92, .25], ['golpeB', .94, .26], ['golpeC', 1.42, .68]][ESP.combo % 3]; ESP.combo++; feito('golpes'); ESP.fila = false; let soou = false, bateu = false; const cara = deFrente(); age(g[0], { golpe: true, trava: J.velo < 2, lento: 2.6, masc: J.velo < 2 ? null : 'cima', ritmo: g[1], entra: .09, sai: .16, quadro: (t) => { if (cara && !bateu) J.yaw += volta(atan2(cara.x - J.p.x, cara.z - J.p.z) - J.yaw) * .22; if (!soou && t > g[2] * .55) { soou = true; J.som('golpe'); } if (!bateu && t > g[2]) { bateu = true; const pegou = GOLPES.some((f) => f()); treme(pegou ? .75 : .15, pegou ? .55 : .35, pegou ? 150 : 70); } }, fim: () => { if (ESP.fila) ataca(); } }); }

// ---------------------------------------------------------------- lampião na mão
export const LUZ = { on: false, w: 0, m: null, preso: null, f: null };
export function lampiao(v = !LUZ.on) { if (v === LUZ.on || (v && J.sub)) return; LUZ.on = v; J.som(v ? 'acende' : 'apaga'); if (v && !LUZ.preso) LUZ.preso = prende(LUZ.m, 'hand_l', LUZ.M); }

// ---------------------------------------------------------------- pontos de interação
export const ACAO = { agora: null, avisos: [], logo: [], recolhe: null, urgente: '' }; /** vale: função opcional; quando chegar a vez do aviso, ele só aparece se ela disser que sim */ export function aviso(t, vale) { ACAO.avisos.push(vale ? [t, vale] : t); }
/** aviso sobre o que acabou de acontecer: não espera a fila */ export function avisaJa(t) { ACAO.logo.push(t); }
/** aviso de perigo: passa na frente dos outros e aparece na hora */ export function alerta(t) { ACAO.urgente = t; }
const PT = [];
export function criaAcoes() {
  escadasCais();
  LUZ.m = new THREE.Mesh(OBJ.lanterna.geo[0], OBJ.lanterna.mat); sombreia(LUZ.m, false, false, false); { const g = OBJ.lanterna.geo[0]; g.computeBoundingBox(); const b = g.boundingBox; LUZ.alt = b.max.y; const esc = .92; LUZ.M = punho('l').multiply(new THREE.Matrix4().compose(V3(0, 0, .015), new THREE.Quaternion(), V3(esc, esc, esc))).multiply(new THREE.Matrix4().makeTranslation(0, -b.max.y, 0)); LUZ.f = luz({ p: V3(0, -50, 0), cor: [1, .58, .22], raio: 14, forca: () => LUZ.w * (.5 + 4.2 * HORA.luz), brilho: .6, trem: .16 }); LUZ.f.lugar = null; }
  for (const e of ESCADAS) poeEscada(e); lugarDeSentar(-31, -4.1, -31.25, -2.42);
}
/** põe um ponto de interação no lugar que está sendo montado: { p, r, txt, faz, pode } */
export const poeAcao = (q) => { q.lugar = LUGAR.monta; PT.push(q); return q; };
/** a mesma coisa no navio: nav = ponto nas medidas dele */
export const poeAcaoNavio = (q) => { PT.push(q); return q; };
/** um ponto solto no mundo, que não é de nenhuma ilha (carga boiando no mar): quem o cria muda q.p */
export const poeAcaoLivre = (q) => { q.lugar = null; PT.push(q); return q; };
export const tiraAcao = (q) => { const i = PT.indexOf(q); if (i >= 0) PT.splice(i, 1); };
/** clique ou toque numa pessoa: devolve true se alguém atendeu (ligado em principal.js) */
export const CLIQUE = { em: () => false, come() {}, ordens() {}, lb() {} };
/** esquece as ações de uma ilha que foi desmontada */
export function tiraAcoes(l) { for (const L of [PT, ESCADAS]) for (let i = L.length - 1; i >= 0; i--) if (L[i].lugar === l) L.splice(i, 1); }
/** a origem do mundo andou (dx, dz): leva junto o que está no ar */
export function deslocaAcoes(dx, dz) { for (const b of BALAS) { b.m.position.x += dx; b.m.position.z += dz; } for (const c of clarao) { c.p.x += dx; c.p.z += dz; } if (J.esc && J.esc.de) { J.esc.de.x += dx; J.esc.de.z += dz; } }
const poeEscada = (e) => PT.push({ e, lugar: e.lugar, r: 1.7, sobe: true, txt: e.navio ? 'Subir a bordo' : 'Subir a escada', faz: () => sobeEscada(e, false) }, { e, lugar: e.lugar, r: .85, desce: true, txt: 'Descer a escada', faz: () => sobeEscada(e, true) });
/** o que dá para fazer no navio atual (chamado de novo a cada troca de navio) */
export function acoesNavio() {
  const F = NAVIO.f; escadasNavio(); for (const e of ESCADAS) if (e.navio) poeEscada(e);
  for (const c of NAVIO.canhoes) PT.push({ nav: c.pe ? V3(...c.pe) : V3(c.s * (c.x - F.carreta + F.atira), c.piso, c.z), r: 1.05, txt: 'Disparar o canhão', pode: () => c.t <= 0, faz: () => { J.yaw = NAVIO.dir + c.s * PI / 2; J.v.set(0, 0, 0); let f = false; age('interage', { trava: true, de: .35, ate: 1.7, ritmo: 1.25, quadro: (q) => { if (!f && q > .95) { f = true; dispara(c); } } }); } });
  PT.push({ nav: NAVIO.rodaPos.clone(), r: 1.35, txt: 'Pegar o leme', faz: pegaLeme }, { nav: V3(...F.sino), r: 1.25, txt: 'Tocar o sino', faz: () => { J.yaw = NAVIO.dir + PI; let f = 0; age('puxa', { trava: true, ritmo: 1.2, quadro: (q) => { if (!f && q > .4) { f = 1; J.som('sino'); } } }); } });
}
export function tiraAcoesNavio() { for (let i = PT.length - 1; i >= 0; i--) if (PT[i].nav || (PT[i].e && PT[i].e.navio)) PT.splice(i, 1); for (let i = ESCADAS.length - 1; i >= 0; i--) if (ESCADAS[i].navio) ESCADAS.splice(i, 1); for (const b of BALAS) cena.remove(b.m); BALAS.length = clarao.length = 0; }
/** guarda a espada e o lampião na hora (para sair do jogo) */
export function guardaTudo() { if (CARREGA.on && CARREGA.larga) CARREGA.larga(); if (MAOS.solta) MAOS.solta(); guardaPistola(true); saca_ = false; depoisDe = ''; if (ESP.mao) { J.acao = null; poeEspada(false); } if (LUZ.preso) { larga(LUZ.preso); LUZ.preso = null; } LUZ.on = false; LUZ.w = 0; J.acao = null; ACAO.agora = null; ACAO.avisos.length = ACAO.logo.length = 0; PIR.prim.value = CAM.prim = 0; camera.near = .12; camera.updateProjectionMatrix(); }

/** chamado antes do jogador, a cada quadro */
export function atualizaAcoes(dt) {
  atualizaCanhoes(dt); let melhor = null, dm = 1e9; const livre = !J.acao || !J.acao.trava;
  if (livre && (J.modo === 'chao' && J.noChao || J.modo === 'nado')) for (const q of PT) { if (CARREGA.on && !q.carga || !daqui(q)) continue; let d; if (q.e) { const e = q.e; if (q.sobe) { if (J.p.y > (e.navio ? NAVIO.g.position.y + 1.6 : e.topo - .7)) continue; const y = e.navio ? 0 : J.p.y; pEsc(e, y, _a); d = hypot(_a.x - J.p.x, _a.z - J.p.z); } else { if (J.modo !== 'chao') continue; const f = e.navio ? noNavio(e.fim, _a) : e.fim; if (abs(f.y - J.p.y) > .8) continue; d = hypot(f.x - J.p.x, f.z - J.p.z); } } else { if (J.modo !== 'chao') continue; const f = q.nav ? noNavio(q.nav, _a) : q.p; d = hypot(f.x - J.p.x, f.z - J.p.z); if ((q.nav || q.alt) && abs(f.y - J.p.y) > (q.alt || 1.1)) continue; } if (d < q.r && d + (q.longe || 0) < dm && (!q.pode || q.pode())) { dm = d + (q.longe || 0); melhor = q; } }
  if (J.modo === 'leme') { ACAO.agora = podeAtracar() ? { txt: 'Atracar no cais', faz: () => { atraca(); aviso('Atracando… a tripulação cuida das cordas.'); } } : (LEVA.arpeu && LEVA.arpeu()) || { txt: 'Largar o leme', faz: largaLeme }; ACAO.sair = largaLeme; } else { ACAO.agora = melhor || (CARREGA.on && livre ? CARREGA.acao : null); ACAO.sair = null; } if (J.modo === 'senta') ACAO.agora = { txt: 'Levantar', faz: () => { J.st.sai = 1; } }; if (J.modo === 'escada') ACAO.agora = null;
  if (!ACAO.agora && J.modo === 'nado' && NAVIO.id && ACAO.recolhe) { const d = hypot(NAVIO.x - J.p.x, NAVIO.z - J.p.z); if (d > 45) ACAO.agora = { txt: 'Voltar ao navio', faz: ACAO.recolhe }; if (d > 700 && MAR.costa > 330) ACAO.recolhe(true); } // longe demais para nadar: a tripulação busca de bote
  if (ENT.usa) { ENT.usa = false; if (ACAO.agora) ACAO.agora.faz(); } if (CARREGA.on) { if (CARREGA.larga && (ENT.ataca || ENT.espada || ENT.pistola || ENT.empurra || J.modo !== 'chao')) CARREGA.larga(); ENT.gesto = ''; ENT.come = ENT.lampiao = false; } if (MAOS.quadro) MAOS.quadro(dt); if (ENT.ataca) { const cq = ENT.clique; ENT.ataca = ENT.clique = false; if (J.modo === 'leme') { if (LEVA.bordada) LEVA.bordada(); } else if (ARMA.mao || !cq || MAOS.briga() || !CLIQUE.em(innerWidth / 2, innerHeight / 2, 60)) usaArma(); } if (ENT.toque) { const q = ENT.toque; ENT.toque = null; CLIQUE.em(q.x, q.y, 34, true); } if (ENT.come) { ENT.come = false; CLIQUE.come(); } if (ENT.ordens) { ENT.ordens = false; CLIQUE.ordens(); } if (ENT.lb) { ENT.lb = false; CLIQUE.lb(); } if (ENT.espada) { ENT.espada = false; trocaArma('espada'); } if (ENT.pistola) { ENT.pistola = false; trocaArma('pistola'); } if (ENT.guarda) { ENT.guarda = false; trocaArma(''); } if (ENT.vista) { ENT.vista = false; trocaVista(); } if (ENT.recarrega) { ENT.recarrega = false; recarrega(); } if (pedido !== null && !J.acao) trocaArma(pedido); if (saca_ && (espera_ -= dt) <= 0) { if (J.modo !== 'chao') saca_ = false; else sacaEspada(); } if (ENT.lampiao) { ENT.lampiao = false; lampiao(); } if (ENT.gesto) { const g = ENT.gesto; ENT.gesto = ''; if (J.modo === 'chao' && J.noChao && !J.acao) { age(g, { trava: true }); feito('gestos'); feitoLista('quais', g); } }
  if (J.modo !== 'chao' && (ESP.mao || PISTOLA.quer || PISTOLA.s > 0)) guarda(true); atualizaPistola(dt); if (J.sub && LUZ.on) lampiao(false);
  LUZ.w += ((LUZ.on ? 1 : 0) - LUZ.w) * min(1, dt * 7); if (!LUZ.on && LUZ.w < .03 && LUZ.preso) { larga(LUZ.preso); LUZ.preso = null; LUZ.w = 0; }
}
/** poses por cima do movimento normal */
JOG.sobrepoe = (dt) => {
  if (J.modo === 'escada') { const s = J.esc, c = PIR.clipes.escada.t; POSE.cobre('escada', ((s.f % 3 + 3) % 3) / 3 * c, ss(0, .7, s.w), null, true); }
  if (J.modo === 'salta') { POSE.cobre('noar', .6, ss(0, .25, J.pl.t) * (1 - ss(.75, 1, J.pl.t)), null, true); }
  if (J.modo === 'leme') { const k = ss(.2, 1, J.lm.t); POSE.cobre('leme', U.uT.value, k, 'cima', true); }
  if (J.modo === 'senta') { POSE.cobre('senta', J.st.t, ss(0, 1, J.st.w), null, true); }
  if (LUZ.w > .01) POSE.cobre('lanterna', U.uT.value, LUZ.w * (J.modo === 'chao' ? 1 : 0), 'esquerdo', true);
  dedosDaPistola();
};
/** depois do corpo pronto: a luz acompanha a mão */
export function depois() { if (LUZ.preso) { const v = _a.setFromMatrixPosition(LUZ.m.matrix); PIR.g.updateMatrixWorld(); LUZ.f.p.copy(v).applyMatrix4(PIR.g.matrixWorld); LUZ.f.p.y += .12; } else LUZ.f.p.y = -50; }
