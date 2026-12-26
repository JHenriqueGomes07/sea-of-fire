// Jogador: andar, correr, pular, nadar, mergulhar, subir a bordo; câmera; passos, pegadas e respingos.
import { THREE, U, Q, V2, V3, V4, camera, R } from './nucleo.js';
import { chao, mata, inclinacao, ladeira, ACAMP, piso, COVA } from './mundo.js';
import { raio, colide, foraTroncos } from './fisica.js';
import { alturaMar, carimba, RASTRO, marEm, SECO } from './agua.js';
import { NAVIO, levaJunto } from './navio.js';
import { solta, respingo, bolhas, GOTA, NEVOA, AREIA, BOLHA } from './particulas.js';
import { PIR, POSE, monta, balanca, acalma, envia, gira, perna, pisa, sobe, osso, onde, P, G } from './pirata.js';
import { CH } from './ilha.js';
import { TROCA } from './troca.js';

/** o que o jogador está pedindo agora (teclado, toque ou controle escrevem aqui) */
export const ENT = { x: 0, y: 0, corre: false, anda: false, pula: false, desce: false, camX: 0, camY: 0, zoom: 0, livre: false, ataca: false, espada: false, pistola: false, guarda: false, vista: false, recarrega: false, come: false, ordens: false, lb: false, toque: null };
export const JOG = { p: V3(-9, 1, 4), v: V3(), yaw: -.4, modo: 'chao', noChao: true, corpo: null, tipo: 'areia', fundura: 0, surf: 0, aBordo: false, velo: 0, mergulho: 0, molhado: 0, cansaco: 0, som: () => {}, ao: {}, parado: 0, acao: null, sobre: null, /** de 0 a 1: quanto ele está apontando a pistola */ mira: 0, re: false, vGira: 0 };
export const CAM = { /** 1 = pelos olhos dele; 2 = de frente para ele; 3 = de trás */ vista: 3, olho: V3(0, 1.6, 0), prim: 0, longeK: 1, _m: 0, yaw: 2.7, pitch: .10, dist: 3.9, zoom: 1, d: 3.9, foco: V3(), pos: V3(), fov: 58, alvo: null, tremor: 0, ombro: .42, ombroX: 0, altX: 0, _o: 0, _a: 0 };
const { sin, cos, min, max, abs, hypot, exp, PI, atan2 } = Math, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, voltaA = (a) => atan2(sin(a), cos(a)), DN = V3(0, -1, 0), _o = V3(), _a = V3(), _b = V3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m1 = new THREE.Matrix4();

// ---------------------------------------------------------------- chão
const NOMES = ['madeira', 'pedra', 'metal', 'pano'];
/** o que há embaixo do ponto (x,z), até meio metro acima do pé */
const FRESTA = [[.07, 0], [-.07, 0], [0, .07], [0, -.07]];
export function chaoEm(x, y, z, acima = .55, abaixo = 2.2) { const r = { y: piso(x, z, y), corpo: null, tipo: '', n: null, solido: false }; let h = raio(_o.set(x, y + acima, z), DN, acima + abaixo);
  if (r.y < y - .5 && (!h || h.p.y < y - .5)) { let q = null; for (const [a, b] of FRESTA) { q = raio(_o.set(x + a, y + acima, z + b), DN, acima + .5); if (q) break; } if (q) h = q; } /* fresta entre duas pedras não é buraco */
  if (h && h.p.y > r.y) { r.solido = true; r.y = h.p.y; r.corpo = h.corpo; r.tipo = NOMES[h.tipo] || 'madeira'; r.n = h.n; if (r.n.y < 0) r.n.negate(); } else { const m = mata(x, z); r.tipo = m > .45 ? 'mato' : 'areia'; } return r; }

// ---------------------------------------------------------------- andar
let vy = 0, fase = 0, tPar = 0, tClip = 0, noAr = 0, queda = 0, pousa = 0, impulso = 0, ultimaPernada = 0, visY = 0, incl = 0, acel = 0, vAnt = V3(), torce = 0, pesoNado = 0, pesoMov = 0, passoN = 0, giroV = 0, olhaY = 0, olhaX = 0, tPisca = 3, sorte = '', tSorte = 9;
const w = { and: 0, tro: 0, cor: 0 }, dPe = { l: 0, r: 0, q: 0 }, nPe = { l: V3(0, 1, 0), r: V3(0, 1, 0) };
export function atualizaJogador(dt) {
  const J = JOG, p = J.p; dt = min(dt, .06); if (J.corpo && J.corpo.nome === 'navio' || J.modo === 'leme') { const g = levaJunto(p); J.yaw += g; if (J.modo !== 'leme') CAM.yaw += g; }
  J.surf = marEm(p); if (J.modo === 'chao' || J.modo === 'nado') { const n = dt > .025 ? 2 : 1; for (let i = 0; i < n; i++) (J.modo === 'nado' ? nada : anda)(dt / n); }
  else if (J.ao[J.modo]) J.ao[J.modo](dt);
  J.aBordo = !!(J.corpo && J.corpo.nome === 'navio') || J.modo === 'leme'; const f = J.surf - p.y; J.fundura = f; molha(dt, f); anima(dt); if (!J.aBordo || NAVIO.atracado) RASTRO.foco.set(p.x, p.z); U.uJog.value.set(p.x, p.y, p.z, 1);
}
function deseja(o) { const c = CAM.yaw, m = min(1, hypot(ENT.x, ENT.y)); o.set(sin(c) * ENT.y - cos(c) * ENT.x, 0, cos(c) * ENT.y + sin(c) * ENT.x); if (m > .001) o.normalize().multiplyScalar(m); return m; }
/** o corpo fica virado para onde a pessoa olha (e anda de lado e de costas), em vez de virar para onde anda */
const encara = () => CAM.vista !== 3 || JOG.mira > .3;
function anda(dt) {
  const J = JOG, p = J.p, m = deseja(_a), raso = J.noChao ? cl(J.surf - p.y, 0, 1.4) : 0, freio = 1 - .55 * ss(.25, 1.25, raso); let v = m < .02 ? 0 : (m < .55 || ENT.anda ? 1.55 : ENT.corre ? 6.5 : 4.1); if (encara()) { if (ENT.y < -.3) v = min(v, 2.3); else if (J.mira > .3) v = min(v, 2.9); } if (J.acao && J.acao.trava) v = 0; else if (J.acao && J.acao.lento) v = min(v, J.acao.lento); let ingreme = J.corpo && J.noChao && J.ny < .62; if (!ingreme && J.corpo && J.noChao && v > .1 && J.corpo.nome === 'navio') { const l = hypot(_a.x, _a.z) || 1, f = chaoEm(p.x + _a.x / l * .34, p.y, p.z + _a.z / l * .34, .98); ingreme = !!(f.corpo && f.n && f.n.y < .62 && f.y > p.y + .03); } if (ingreme) v = min(v, ENT.corre ? 1.15 : .85);
  const [ix, iz] = J.corpo || J.solido ? [0, 0] : ladeira(p.x, p.z, p.y); if (m > .02) _a.normalize(); const sub = _a.x * ix + _a.z * iz; v *= freio * cl(1 - .42 * max(0, sub), .3, 1.06);
  const k = 1 - exp(-dt * (J.noChao ? (v > .1 ? 7.5 : 10) : 1.6)); J.v.x += (_a.x * v - J.v.x) * k; J.v.z += (_a.z * v - J.v.z) * k; J.velo = hypot(J.v.x, J.v.z);
  if (encara() && !(J.acao && J.acao.trava)) viraOlhando(dt, m); else if (CAM.vista !== 3 && J.acao && J.acao.golpe) { J.yaw += voltaA(CAM.yaw - J.yaw) * (1 - exp(-dt * 14)); J.vGira = 0; } else if (J.vGira = 0, J.re = false, J.velo > .25 && m > .02) { const alvo = atan2(J.v.x, J.v.z), d = voltaA(alvo - J.yaw), g = d * (1 - exp(-dt * (J.noChao ? 11 : 3))); J.yaw += g; giroV += (g / dt - giroV) * min(1, dt * 8); } else giroV *= exp(-dt * 8);
  if (ENT.pula && J.noChao && raso < 1.05 && !(J.acao && J.acao.trava)) { vy = 5.5 * (1 - .3 * raso); J.noChao = false; impulso = 1; noAr = 0; J.corpo = J.corpo && J.corpo.nome === 'navio' ? J.corpo : null; J.som('pulo'); } ENT.pula = false;
  // íngreme demais: escorrega em vez de subir
  const px = p.x, pz = p.z, py = p.y; p.x += J.v.x * dt; p.z += J.v.z * dt; if (!J.corpo && !J.solido && J.noChao) { const ng = piso(p.x, p.z, p.y), dd = hypot(p.x - px, p.z - pz); if (dd > 1e-5 && (ng - py) / dd > (mata(p.x, p.z) < .35 ? 2.1 : 1.25) && ng > py + .02) { const s = hypot(ix, iz) || 1, nx = ix / s, nz = iz / s, q = (p.x - px) * nx + (p.z - pz) * nz; if (q > 0) { p.x -= nx * q; p.z -= nz * q; } } }
  if (NAVIO.atracado && !J.acao) ajudaPrancha(dt);
  colide(p, ingreme ? .62 : .34, 1.78, ingreme ? .16 : .29); foraTroncos(p, .30);
  let c = chaoEm(p.x, p.y, p.z); if (J.noChao && !ENT.corre && c.y < p.y - .95 && !(J.surf - c.y > 1.3 && raso > .2)) { const nx = p.x, nz = p.z; p.x = px; let q = chaoEm(p.x, p.y, p.z); if (q.y < p.y - .95) { p.x = nx; p.z = pz; q = chaoEm(p.x, p.y, p.z); if (q.y < p.y - .95) { p.x = px; p.z = pz; q = chaoEm(p.x, p.y, p.z); J.v.x = J.v.z = 0; } else J.v.z = 0; } else J.v.x = 0; c = q; } // beirada: só cai se estiver correndo ou pular
  if (J.noChao) { if (c.y < p.y - .5) { J.noChao = false; vy = 0; noAr = 0; } else { visY += p.y - c.y; p.y = c.y; J.corpo = c.corpo; J.solido = c.solido; J.tipo = c.tipo; J.ny = c.n ? c.n.y : 1; } }
  else { noAr += dt; vy -= 15.5 * dt; p.y += vy * dt; if (vy > 0) { const t = raio(_o.set(p.x, p.y + 1.2, p.z), _b.set(0, 1, 0), .75); if (t && t.d < .62) vy = -.2; } if (p.y <= c.y && vy <= 0) { const forca = -vy; p.y = c.y; J.noChao = true; J.corpo = c.corpo; J.solido = c.solido; J.tipo = c.tipo; vy = 0; pousa = cl((forca - 2.5) / 7, .12, 1); passo('l', 1.2 + forca * .12); passo('r', 1.2 + forca * .12); J.som('queda', forca); } }
  if (J.surf - c.y > 1.34 && J.surf - p.y > 1.22) { J.modo = 'nado'; J.corpo = null; J.noChao = false; J.mergulho = 0; const q = abs(vy); if (q > 2.2 || noAr > .3) { mergulhou(q); } vy = min(0, vy) * .35; pesoNado = 0; }
}
function viraOlhando(dt, m) {
  const J = JOG, mexe = J.velo > .25 && m > .02; let alvo = CAM.yaw; if (mexe) { let d = voltaA(atan2(J.v.x, J.v.z) - CAM.yaw); J.re = abs(d) > (J.re ? 1.70 : 1.95); if (J.re) d = voltaA(d + PI); alvo = CAM.yaw + cl(d, -1.15, 1.15); J.vira = false; } else { J.re = false; const d = abs(voltaA(CAM.yaw - J.yaw)); if (d > (CAM.vista === 2 ? .35 : .85)) J.vira = true; else if (d < .07) J.vira = false; if (!J.vira) alvo = J.yaw; }
  const g = voltaA(alvo - J.yaw) * (1 - exp(-dt * (mexe ? 10 : 6.5))); J.yaw += g; J.vGira = mexe ? 0 : min(1.2, abs(g / dt) * .42); giroV *= exp(-dt * 8);
}
/** a prancha é estreita: puxa de leve para o meio dela, para ninguém cair sem querer */
const _pr = V3(), _pe = V3(); function ajudaPrancha(dt) { const J = JOG, p = J.p, m = NAVIO.pr; if (!NAVIO.prCorpo.ligado) return; _pr.copy(p).applyMatrix4(_m1.copy(m.matrixWorld).invert()); if (_pr.z < -2.2 || _pr.z > 6 || abs(_pr.x) > 1.35 || abs(_pr.y) > 1) return; const na = J.corpo && J.corpo.nome === 'prancha', c = m.matrixWorld.elements, vz = J.v.x * c[8] + J.v.z * c[10]; if (!na && abs(vz) < .7 * J.velo) return; const lim = na ? .30 : .05, fora = abs(_pr.x) - lim; if (fora <= 0) return; const q = -Math.sign(_pr.x) * fora * min(1, dt * (na ? 14 : 5)); _pe.set(c[0], 0, c[2]).normalize(); p.x += _pe.x * q; p.z += _pe.z * q; }
function mergulhou(q) { const p = JOG.p, f = cl(q / 6, .35, 1.7); respingo(p.x, JOG.surf, p.z, f, JOG.v.x * .3, JOG.v.z * .3); bolhas(p.x, JOG.surf - .6, p.z, 26, .5); for (let i = 0; i < 3; i++) carimba(p.x, p.z, .9 + f * .5, .9 + f * .5, 0, .9); JOG.som('respingo', f); }
function nada(dt) {
  const J = JOG, p = J.p, m = deseja(_a), fundo = chaoEm(p.x, p.y, p.z, .9, 1.5), pit = CAM.pitch; let v = m < .02 ? 0 : ENT.corre ? 2.9 : 1.9; const sub = J.surf - p.y, submerso = sub > 1.85; J.sub = submerso;
  let ay = 0; if (ENT.desce) ay = -1.7; else if (ENT.pula || ENT.sobe) ay = submerso ? 2.0 : 0; if (submerso && m > .02 && !ENT.desce) ay += -sin(pit) * ENT.y * v * 1.0; const cp = submerso ? cos(pit) : 1;
  const k = 1 - exp(-dt * 2.4); if (m > .02) _a.normalize(); J.v.x += (_a.x * v * cp - J.v.x) * k; J.v.z += (_a.z * v * cp - J.v.z) * k; J.velo = hypot(J.v.x, J.v.z);
  if (m > .02) { const d = voltaA(atan2(_a.x, _a.z) - J.yaw), g = d * (1 - exp(-dt * 4)); J.yaw += g; giroV += (g / dt - giroV) * min(1, dt * 6); } else giroV *= exp(-dt * 5);
  const mv = cl(J.velo / 1.5, 0, 1), alvo = J.surf - (1.46 - .20 * mv); if (!ENT.desce && !submerso) { const e = alvo - p.y; vy += e * 26 * dt; vy *= exp(-dt * 5.5); } else { vy += (ay - vy) * (1 - exp(-dt * 3)); if (!ENT.desce && !ENT.pula && !ENT.sobe && m < .02) vy += .55 * dt; }
  p.x += J.v.x * dt; p.z += J.v.z * dt; p.y += vy * dt; colide(p, .55, 1.72, .27, submerso); foraTroncos(p, .3); if (p.y < fundo.y - .75) { p.y = fundo.y - .75; vy = max(vy, 0); }
  if (!submerso) { ultimaPernada -= dt * (.6 + J.velo); if (J.velo > .4) carimba(p.x - sin(J.yaw) * .4, p.z - cos(J.yaw) * .4, .55, .38, atan2(cos(J.yaw), sin(J.yaw)), .4 + .25 * mv, .5); if (ultimaPernada < 0) { ultimaPernada = 1.25; J.som('bracada', J.velo); if (J.velo > .6) { const s = sin(J.yaw), c = cos(J.yaw), l = (passoN++ & 1) ? 1 : -1; for (let i = 0; i < 7; i++) solta(GOTA, p.x + s * .7 + c * .35 * l, J.surf + .05, p.z + c * .7 - s * .35 * l, (Math.random() - .5) * 1.4, .8 + Math.random() * 1.2, (Math.random() - .5) * 1.4, .6, .018, { grav: 9.8, ar: .3 }); } } }
  else if (Math.random() < dt * (3 + J.velo * 3)) { const h = onde(osso('head'), _b, 0, .03, .1); bolhas(h.x, h.y, h.z, 2, .05); }
  ENT.pula = false; const pe = fundo.y; if (J.surf - pe < 1.20 && !submerso) { J.modo = 'chao'; J.noChao = true; visY += p.y - pe; p.y = pe; vy = 0; J.corpo = fundo.corpo; J.tipo = fundo.tipo; }
}

// ---------------------------------------------------------------- água na roupa, respingos ao andar no raso
let nivelM = -9, pingo = 0, antesAgua = 0;
function molha(dt, f) { const J = JOG, h = J.modo === 'nado' ? 2.2 : f > .02 ? f + .06 : -9; if (h > nivelM || J.modo === 'nado') { nivelM = max(nivelM, h); J.molhado = 1; } else { J.molhado = max(0, J.molhado - dt / 55); if (J.molhado <= 0) nivelM = -9; } PIR.molha.value.set(nivelM, J.molhado, 0, 0);
  if (J.molhado > .55 && f < .2 && Math.random() < dt * 14 * J.molhado) { const b = onde(osso(['aba_1_2', 'aba_3_2', 'aba_5_2', 'hand_l', 'hand_r', 'aba_6_2'][Math.random() * 6 | 0]), _b); solta(GOTA, b.x, b.y - .1, b.z, J.v.x * .5, -.2, J.v.z * .5, .5, .010, { grav: 9.8, ar: .1 }); }
  if (antesAgua <= .05 && f > .05 && J.modo === 'chao' && !J.noChao) { } antesAgua = f; }

// ---------------------------------------------------------------- passos e pegadas
export const PEG = { n: 0, L: [], mudou: true }; const MAXP = 420;
function passo(l, forca = 1) {
  const J = JOG, s = sin(J.yaw), c = cos(J.yaw), b = onde(osso('foot_' + l), _b), x = b.x + s * .055, z = b.z + c * .055, f = (SECO.g && SECO.g(x, J.p.y + .1, z) !== null ? J.surf : alturaMar(x, z)) - J.p.y; let tipo = J.tipo; if (f > .035) tipo = f > .5 ? 'fundo' : 'agua'; J.som('passo', forca, tipo, J.velo);
  if (tipo === 'agua' || tipo === 'fundo') { const q = min(1, .25 + J.velo * .16) * forca, n = Math.round(9 * q + 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = .06 + Math.random() * .10; solta(GOTA, x + cos(a) * r, J.surf + .02, z + sin(a) * r, cos(a) * (.5 + Math.random()) * q * 1.3 + J.v.x * .45, .7 + Math.random() * 2.2 * q, sin(a) * (.5 + Math.random()) * q * 1.3 + J.v.z * .45, .7, .014 + Math.random() * .012, { grav: 9.8, ar: .3 }); } if (q > .5) solta(NEVOA, x, J.surf + .08, z, J.v.x * .3, .5, J.v.z * .3, .5, .16, { cresce: .5, grav: 1.4, ar: 1, op: .5 }); carimba(x, z, .34 + .2 * q, .30 + .15 * q, 0, .4 + .35 * q, .34); return; }
  if (tipo === 'areia') { if (J.velo > 3 || forca > 1.4) for (let i = 0; i < 4; i++) solta(AREIA, x - s * .08, J.p.y + .02, z - c * .08, -s * (.4 + Math.random() * .8) + (Math.random() - .5) * .5, .5 + Math.random() * .7, -c * (.4 + Math.random() * .8) + (Math.random() - .5) * .5, .55, .035, { cresce: .16, grav: 5, ar: 1.4, op: .5 });
    if (!J.corpo) { const y = J.yaw + (l === 'l' ? -.10 : .10) + (Math.random() - .5) * .08; PEG.L.push({ x, z, y, a: 1, l: l === 'l' ? 1 : -1, f: cl(.75 + J.velo * .07, .75, 1.2) * min(forca, 1.4), h: chao(x, z), t: 0 }); if (PEG.L.length > MAXP) PEG.L.shift(); PEG.mudou = true; } }
}
let rtP = null, cenaP, camP, geoP, iA, iB, acumP = 0;
function criaPegadas() {
  const n = Q.nome === 'leve' ? 512 : 1024, tam = Q.nome === 'leve' ? 14 : 20; rtP = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); if (!R.extensions.has('EXT_color_buffer_float') && !R.extensions.has('EXT_color_buffer_half_float')) { rtP = null; return; }
  geoP = new THREE.InstancedBufferGeometry(); geoP.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); geoP.setIndex([0, 1, 2, 0, 2, 3]); iA = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4); iB = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 2), 2); geoP.setAttribute('iA', iA); geoP.setAttribute('iB', iB); geoP.instanceCount = 0;
  const m = new THREE.ShaderMaterial({ uniforms: { uC: { value: V4(0, 0, tam, n) } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'attribute vec4 iA; attribute vec2 iB; uniform vec4 uC; varying vec2 vP; varying vec2 vB; void main(){ vec2 q=position.xy*vec2(.13,.24); vP=q; vP.x*=iB.y; vB=vec2(iA.w,iB.x); float s=sin(iA.z), c=cos(iA.z); vec2 w=iA.xy+vec2(q.x*c+q.y*s,-q.x*s+q.y*c); gl_Position=vec4((w-uC.xy)/uC.z*2.,0.,1.); }',
    fragmentShader: 'varying vec2 vP; varying vec2 vB; float el(vec2 p, vec2 c, vec2 r){ vec2 q=(p-c)/r; return (length(q)-1.)*min(r.x,r.y); } void main(){ float a=el(vP,vec2(.004,.060),vec2(.050,.094)), b=el(vP,vec2(-.002,-.098),vec2(.038,.047)), m=el(vP,vec2(-.004,-.030),vec2(.030,.085)); float d=min(min(a,m),b); float fundo=smoothstep(.010,-.012,d), salto=smoothstep(.006,-.010,b); float bor=exp(-pow((d-.019)/.012,2.)); float h=-fundo*.021-salto*.007+bor*.0065; h+=fundo*.0035*sin(vP.y*230.)*step(vP.y,.14)*step(-.03,vP.y); gl_FragColor=vec4(h*vB.x*vB.y,0.,0.,1.); }' });
  const o = new THREE.Mesh(geoP, m); o.frustumCulled = false; cenaP = new THREE.Scene(); cenaP.add(o); cenaP.matrixWorldAutoUpdate = false; camP = new THREE.Camera(); PEG.mat = m; CH.tPeg.value = rtP.texture; CH.uPegA.value.set(0, 0, tam, n); PEG.tam = tam; PEG.px = n; }
function pegadas(dt) {
  if (!rtP) { if (rtP === null && !PEG.fez) { PEG.fez = true; criaPegadas(); } if (!rtP) return; } const L = PEG.L; acumP += dt; const cen = CH.uPegA.value, lado = PEG.tam / PEG.px, pas = lado * 32, nx = Math.round(JOG.p.x / pas) * pas, nz = Math.round(JOG.p.z / pas) * pas; let redes = PEG.mudou; if (nx !== cen.x || nz !== cen.y) { cen.x = nx; cen.y = nz; redes = true; }
  if (acumP > .07) { for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t += acumP; const agua = alturaMar(q.x, q.z) - q.h; if (agua > .006) { q.a -= acumP * (1.1 + agua * 14); redes = true; } else if (q.t > 150) { q.a -= acumP * .04; redes = true; } if (q.a <= 0) L.splice(i, 1); } acumP = 0; }
  if (!redes) return; PEG.mudou = false; let n = 0; const m = PEG.tam / 2 + .4; for (const q of L) { if (abs(q.x - cen.x) > m || abs(q.z - cen.y) > m) continue; iA.setXYZW(n, q.x, q.z, q.y, q.a); iB.setXY(n, q.f, q.l); n++; } geoP.instanceCount = n; iA.needsUpdate = iB.needsUpdate = true; PEG.mat.uniforms.uC.value.copy(cen); const v = R.getRenderTarget(); R.setRenderTarget(rtP); R.setClearColor(0, 0); R.clear(true, false, false); if (n) R.render(cenaP, camP); R.setRenderTarget(v);
}

// ---------------------------------------------------------------- movimentos do corpo
/** toca um movimento de corpo inteiro (ou só parte) por cima; op: {masc, trava, lento, ritmo, de, ate, entra, sai, fim, laco} */
export function age(nome, op = {}) { const c = PIR.clipes[nome]; JOG.acao = { nome, t: op.de || 0, w: 0, T: op.ate || c.t, entra: .14, sai: .22, ritmo: 1, ...op }; return JOG.acao; }
export function paraAcao() { if (JOG.acao) { JOG.acao.laco = false; JOG.acao.T = min(JOG.acao.T, JOG.acao.t + JOG.acao.sai); } }
const FL = .045, FR = .565; let fAnt = 0;
function anima(dt) {
  if (JOG.modo !== 'chao') { JOG.re = false; JOG.vGira = 0; } const J = JOG, v = max(J.velo, J.vGira), sua = (a, b, k) => a + (b - a) * (1 - exp(-dt * k)); POSE.zera(); tPar += dt; const nadando = J.modo === 'nado'; pesoNado = sua(pesoNado, nadando ? 1 : 0, nadando ? 5 : 7);
  const solo = J.modo === 'chao' && J.noChao || J.modo === 'leme'; w.and = v < 1.55 ? v / 1.55 : cl(1 - (v - 1.55) / 1.9, 0, 1); w.tro = v < 1.55 ? 0 : v < 3.45 ? (v - 1.55) / 1.9 : cl(1 - (v - 4.4) / 1.9, 0, 1); w.cor = cl((v - 4.4) / 1.9, 0, 1); pesoMov = sua(pesoMov, v > .12 ? 1 : 0, 9);
  const passada = (w.and * 1.375 * 1.0 + w.tro * 1.1667 * 4.95 + w.cor * .7917 * 7.2) / max(w.and + w.tro + w.cor, .001); if (solo || !nadando) { fAnt = fase; const lim = v < 1.6 ? 1.35 : 1.25; fase += dt * min(v / max(passada, .4), 2.1) * (J.re ? -1 : 1); if (fase < 0) { fase += 64; fAnt += 64; } if (solo && v > .25) for (const [l, f] of [['l', FL], ['r', FR]]) { const a = Math.floor(fAnt - f), b = Math.floor(fase - f); if (b !== a) passo(l, v < 2 ? .7 : v < 5 ? 1 : 1.25); } fase %= 64; fAnt %= 64; }
  // parado: respira, às vezes se ajeita
  J.parado = v < .1 && solo && !J.acao ? J.parado + dt : 0; if (J.parado <= 0) { tSorte = 8 + Math.random() * 6; sorte = ''; } else if (J.parado > tSorte && !sorte) { sorte = Math.random() < .5 ? 'sacode' : 'parado2'; J.tS = 0; } const qs = sorte ? (J.tS += dt, ss(0, .35, J.tS) * (1 - ss(PIR.clipes[sorte].t - .4, PIR.clipes[sorte].t, J.tS))) : 0; if (sorte && J.tS > PIR.clipes[sorte].t) { sorte = ''; J.parado = .01; tSorte = 9 + Math.random() * 9; }
  noAr = J.noChao || nadando ? 0 : noAr; const ar = J.modo === 'chao' && !J.noChao ? ss(0, .10, noAr) : 0; J.war = sua(J.war || 0, ar, ar ? 16 : 11); const terra = (1 - pesoNado) * (1 - J.war * .999), mo = pesoMov, tp = fase;
  if (terra > .001) { POSE.soma('parado', tPar, terra * (1 - mo) * (1 - qs)); if (qs > 0) POSE.soma(sorte, J.tS, terra * (1 - mo) * qs, false); const s = w.and + w.tro + w.cor || 1; POSE.soma('andar', (tp + .02) * 1.375, terra * mo * w.and / s); POSE.soma('trote', (tp - .02) * 1.1667, terra * mo * w.tro / s); POSE.soma('correr', tp * .7917, terra * mo * w.cor / s); }
  if (J.war > .002 && pesoNado < .99) { const corr = cl(v / 3.5, 0, 1); POSE.soma('noar', tPar, (1 - pesoNado) * J.war * (1 - corr * .75)); POSE.soma('pulocorre', .34 + min(noAr, .45) * .6, (1 - pesoNado) * J.war * corr * .75, false); }
  if (pesoNado > .001) { const mv = cl(J.velo / 1.3 + (J.sub ? abs(vy) * .3 : 0), 0, 1); J.nv = sua(J.nv || 0, mv, 4); J.tn = (J.tn || 0) + dt * (.75 + .5 * J.velo / 1.9); POSE.soma('boia', tPar, pesoNado * (1 - J.nv)); POSE.soma(J.sub ? 'nada2' : 'nada', J.tn, pesoNado * J.nv); }
  POSE.fecha(); { const s = w.and + w.tro + w.cor || 1; POSE.dedos(terra, .30 * (1 - mo) + mo * (.20 * w.and + .60 * w.tro + .72 * w.cor) / s); } if (J.poseBase) J.poseBase(dt);
  // ação por cima (golpes, acenos...)
  const A = J.acao; if (A) { A.t += dt * A.ritmo; if (A.laco && A.t > A.T) A.t -= A.T - (A.de || 0); const w1 = ss(0, A.entra, A.t - (A.de || 0)) * (A.laco ? 1 : 1 - ss(A.T - A.sai, A.T, A.t)); A.w = w1; const parcial = A.masc || (v > .4 && !A.trava ? 'cima' : null); POSE.cobre(A.nome, A.t, w1, parcial, !!A.laco); if (A.quadro) A.quadro(A.t, dt); if (!A.laco && A.t >= A.T) { J.acao = null; if (A.fim) A.fim(); } }
  if (J.sobrepoe) J.sobrepoe(dt);
  // braços um pouco abertos (por causa do casaco), inclinação nas curvas, cabeça que acompanha o olhar
  const ab = .10 * (1 - pesoNado) * (1 - (A && !A.masc ? A.w : 0)); gira(osso('upperarm_l'), 0, 0, 1, ab); gira(osso('upperarm_r'), 0, 0, 1, -ab); incl = sua(incl, solo ? cl(-giroV * v * .017, -.24, .24) : 0, 7); const ac = solo ? cl(((J.v.x - vAnt.x) * sin(J.yaw) + (J.v.z - vAnt.z) * cos(J.yaw)) / max(dt, 1e-3) * .012, -.16, .13) : 0; vAnt.copy(J.v); acel = sua(acel, ac, 6); gira(0, 0, 0, 1, incl); gira(0, 1, 0, 0, acel); gira(osso('spine_01'), 0, 0, 1, -incl * .55);
  { const q = (w.cor + w.tro * .85) / max(w.and + w.tro + w.cor, .001) * mo * terra; if (q > .01) { gira(osso('spine_01'), 1, 0, 0, -.10 * q); gira(osso('spine_02'), 1, 0, 0, -.07 * q); gira(osso('spine_03'), 1, 0, 0, -.06 * q); gira(osso('neck_01'), 1, 0, 0, -.05 * q); } }
  const dy = voltaA(CAM.yaw - J.yaw), en = J.modo === 'chao' && encara(); torce = sua(torce, en ? cl(dy, -1.3, 1.3) * .80 : 0, 13); if (abs(torce) > .002) { gira(osso('spine_01'), 0, 1, 0, torce * .30); gira(osso('spine_02'), 0, 1, 0, torce * .35); gira(osso('spine_03'), 0, 1, 0, torce * .35); } const alvoY = en ? cl(dy - torce, -.9, .9) : abs(dy) < 1.9 && J.modo !== 'leme' ? cl(dy, -.95, .95) * (1 - .55 * mo) : 0, alvoX = CAM.vista === 2 ? cl(-CAM.pitch * .6, -.4, .25) : abs(dy) < 1.9 ? cl(CAM.pitch * .5, -.3, .35) : 0; olhaY = sua(olhaY, alvoY * (1 - pesoNado * .7), 4.5); olhaX = sua(olhaX, alvoX * (1 - pesoNado), 4.5); gira(osso('neck_01'), 0, 1, 0, olhaY * .38); gira(osso('head'), 0, 1, 0, olhaY * .45); gira(osso('head'), 1, 0, 0, olhaX * .8); gira(osso('spine_03'), 0, 1, 0, olhaY * .15);
  tPisca -= dt; if (tPisca < 0) tPisca = 1.6 + Math.random() * 4.5; PIR.pisca.value = tPisca < .16 ? sin(tPisca / .16 * PI) : 0; PIR.olhar.set(0, 0);
  if (pousa > 0) { const q = pousa * sin(cl(1 - J.tP, 0, 1) * PI); J.tP = (J.tP ?? 1) - dt * 3.2; POSE.desce(-.17 * q); if (J.tP <= 0) { pousa = 0; J.tP = 1; } } else J.tP = 1;
  monta(); visY *= exp(-dt * 14); const g = PIR.g; PIR.giro = J.yaw; let tomba = 0; if (pesoNado > .01 && J.sub) tomba = cl(-vy / max(J.velo + .8, 1), -.9, .9) * J.nv; J.tomba = sua(J.tomba || 0, tomba, 4);
  _q.setFromEuler(_e.set(J.tomba, J.yaw, 0, 'YXZ')); g.quaternion.copy(_q); g.position.copy(J.p); g.position.y += .024 + visY; if (abs(J.tomba) > .001) { _a.set(0, 1.05, 0); _b.copy(_a).applyQuaternion(_q); g.position.x += -_b.x; g.position.y += _a.y - _b.y; g.position.z += -_b.z; }
  if (J.peFixo) J.peFixo(dt); else pes(dt, solo, v); if (J.maos) J.maos(dt); g.updateMatrixWorld(); balanca(dt, cl(pesoNado * 1.2 * (J.sub ? 1 : .85), 0, 1), 1, solo || J.modo === 'senta' ? J.p.y : -1e9, J.v.x, J.v.z, nadando && !J.sub ? J.surf - .03 : 1e9); if (TROCA.atualiza) TROCA.atualiza(); envia(); pegadas(dt);
}
/** ajusta quadril e pés à altura do chão embaixo de cada um */
function pes(dt, solo, v) {
  const k = 1 - exp(-dt * 13), s = sin(JOG.yaw), c = cos(JOG.yaw), forca = solo ? 1 : 0; const al = {}; for (const l of 'lr') { const f = osso('foot_' + l) * 3, x = JOG.p.x + P[f] * c + P[f + 2] * s, z = JOG.p.z - P[f] * s + P[f + 2] * c; let d = 0; if (forca) { const r = JOG.corpo || v < 3.2 ? chaoEm(x + s * .04, JOG.p.y, z + c * .04, .42, .5) : { y: piso(x, z, JOG.p.y), corpo: null }; d = cl(r.y - JOG.p.y, -.42, .40); if (r.corpo || r.n) nPe[l].lerp(_a.copy(r.n || _b.set(0, 1, 0)), k); else { const [a, b] = ladeira(x, z, JOG.p.y, .14); nPe[l].lerp(_a.set(-a, 1, -b).normalize(), k); } } else nPe[l].lerp(_a.set(0, 1, 0), k); dPe[l] += (d - dPe[l]) * k; al[l] = [P[f], P[f + 1], P[f + 2]]; }
  const q = min(dPe.l, dPe.r, 0) * .96; dPe.q += (q - dPe.q) * k; if (abs(dPe.l) + abs(dPe.r) < .004) { dPe.q = 0; } if (abs(dPe.q) > .001) sobe(dPe.q);
  for (const l of 'lr') { if (abs(dPe[l] - dPe.q) > .002 || abs(dPe.q) > .002) perna(l, al[l][0], al[l][1] + dPe[l], al[l][2]); const n = nPe[l], alt = al[l][1] - .10, w = cl(1 - alt * 7, 0, 1) * forca; if (w > .01 && n.y < .9995) { const nx = n.x * c - n.z * s, nz = n.x * s + n.z * c; pisa(l, nx, n.y, nz, w); } }
}

// ---------------------------------------------------------------- câmera
const alvoC = V3(), vetC = V3(), QUINA = [[.34, 0], [-.22, 0], [.10, .34], [.10, -.34]];
export function atualizaCamera(dt) {
  const J = JOG, C = CAM; if (C.segue && !C.alvo) { C.tS = abs(ENT.camX) + abs(ENT.camY) > 1e-4 ? 0 : (C.tS || 0) + dt; const q = C.tS > .35 ? C.segue() : null; if (q) { const k = cl((C.tS - .35) * 1.6, 0, 1), d = voltaA(atan2(q.x - J.p.x, q.z - J.p.z) - C.yaw); C.yaw += d * (1 - exp(-dt * (C.segueR || 2.6) * k)); C.pitch += (.13 - C.pitch) * (1 - exp(-dt * 1.4 * k)); } }
  C.yaw = voltaA(C.yaw + ENT.camX); { const o = C.vista === 1 && !C.alvo; C.pitch = cl(C.pitch + ENT.camY, o ? -1.35 : J.sub ? -1.15 : -.62, o ? 1.32 : 1.15); } ENT.camX = ENT.camY = 0; C.zoom = cl(C.zoom * (1 + ENT.zoom), .45, 2.4); ENT.zoom = 0; const olhos = C.vista === 1 && !C.alvo; if (olhos !== !!C.prim) { C.prim = olhos ? 1 : 0; C.novo = true; camera.near = olhos ? .05 : .12; camera.updateProjectionMatrix(); } PIR.prim.value = C.prim; if (TROCA.grupo) TROCA.grupo.visible = !C.prim; if (C.alvo) return C.alvo(dt); C._m += ((J.mira > .3 && C.vista === 3 ? 1 : 0) - C._m) * (1 - exp(-dt * 7)); if (olhos) return camOlhos(dt); const deFrente = C.vista === 2 ? -1 : 1;
  const s = sin(C.yaw), c = cos(C.yaw), nad = pesoNado, alt = 1.52 - .42 * nad * (J.nv || 0); alvoC.set(J.p.x, J.p.y + visY + alt, J.p.z); const kf = 1 - exp(-dt * 16); if (C.foco.distanceTo(alvoC) > 6) C.foco.copy(alvoC); C.foco.x += (alvoC.x - C.foco.x) * (1 - exp(-dt * 26)); C.foco.z += (alvoC.z - C.foco.z) * (1 - exp(-dt * 26)); C.foco.y += (alvoC.y - C.foco.y) * (1 - exp(-dt * 11));
  const dist = (3.7 + .5 * cl((J.velo - 3) / 4, 0, 1)) * C.zoom * C.longeK * (1 - .42 * C._m) * (C.vista === 2 ? .72 : 1), cp = cos(C.pitch), sp = sin(C.pitch), om = (C.vista === 2 ? .10 : C.ombro + .20 * C._m) * cl(C.zoom, .6, 1) + (C._o += (C.ombroX - C._o) * (1 - exp(-dt * 3))); C._a += (C.altX - C._a) * (1 - exp(-dt * 3)); _o.set(C.foco.x - c * om, C.foco.y + .12 + C._a - (C.vista === 2 ? .40 : 0), C.foco.z + s * om); // ombro direito
  { const h = raio(C.foco, _a.subVectors(_o, C.foco).normalize(), abs(om) + .2); if (h) _o.copy(C.foco).addScaledVector(_a, max(0, h.d - .2)); }
  if (deFrente < 0) { const a = C.yaw + (J.modo === 'leme' ? .80 : .30); vetC.set(sin(a) * cp, sp, cos(a) * cp); } else vetC.set(-s * cp, sp, -c * cp); let livre = dist; const h = raio(_o, vetC, dist + .3); if (h) livre = max(.55, h.d - .22);
  if (J.aBordo || J.solido && U.uPoraoOn.value > 1.5) for (let i = 0; i < 4; i++) { const u = QUINA[i][0], l = QUINA[i][1] * deFrente; _a.set(vetC.x * livre - c * l, vetC.y * livre + u, vetC.z * livre + s * l); const L = _a.length(), q = raio(_o, _a.multiplyScalar(1 / L), L); if (q) livre = max(.55, min(livre, livre * q.d / L - .06)); } // a bordo e nas construções há vigas, portas e paredes curvas: confere também os cantos da imagem
  for (let i = 1; i <= 10; i++) { const t = livre * i / 10, x = _o.x + vetC.x * t, z = _o.z + vetC.z * t, y = _o.y + vetC.y * t, g = piso(x, z, y) + .22; if (y < g) { livre = max(.55, t - livre * .1); break; } }
  C.d += (livre - C.d) * (1 - exp(-dt * (livre < C.d ? 22 : 3.2))); camera.position.copy(_o).addScaledVector(vetC, C.d); const g = piso(camera.position.x, camera.position.z, camera.position.y) + .2; if (camera.position.y < g) camera.position.y = g;
  const mar = marEm(camera.position); if (!J.sub) { if (camera.position.y < mar + .22) camera.position.y = mar + .22; } else if (camera.position.y > mar - .28 && J.surf - J.p.y > 2.1) camera.position.y = mar - .28;
  _a.copy(_o).addScaledVector(vetC, -4); camera.lookAt(_a); if (C.tremor > 0) { C.tremor = max(0, C.tremor - dt * 1.6); const q = C.tremor * C.tremor * .05, t = U.uT.value; camera.rotation.x += sin(t * 47) * q; camera.rotation.y += sin(t * 39 + 1) * q; camera.rotation.z += sin(t * 31 + 2) * q * .6; }
  lente(dt, 58 - 8 * C._m);
}
/** abre um pouco ao correr; na tela em pé, abre mais */
function lente(dt, base) {
  const J = JOG, C = CAM, fv = base + 5 * cl((J.velo - 4.6) / 2, 0, 1); C.fov += (fv - C.fov) * (1 - exp(-dt * 4)); const ret = camera.aspect < 1 ? min(78, C.fov + (1 - camera.aspect) * 26) : C.fov; if (abs(camera.fov - ret) > .01) { camera.fov = ret; camera.updateProjectionMatrix(); }
}
/** primeira pessoa: a câmera fica nos olhos dele e acompanha a cabeça, com o balanço da passada amaciado */
function camOlhos(dt) {
  const J = JOG, C = CAM, s = sin(C.yaw), c = cos(C.yaw), cp = cos(C.pitch), sp = sin(C.pitch); onde(osso('head'), _b, 0, .085, 0); _b.sub(J.p); if (C.novo) { C.novo = false; C.olho.copy(_b); } const k = 1 - exp(-dt * 15), h = 1 - exp(-dt * 9); C.olho.x += (_b.x - C.olho.x) * k; C.olho.z += (_b.z - C.olho.z) * k; C.olho.y += (_b.y - C.olho.y) * h;
  const p = camera.position.copy(J.p).add(C.olho), f = .115 - .05 * max(0, sp); p.x += s * f; p.z += c * f; _a.set(p.x - J.p.x, 0, p.z - J.p.z); const d = _a.length(); if (d > .02) { _o.set(J.p.x, p.y, J.p.z); const q = raio(_o, _a.multiplyScalar(1 / d), d + .10); if (q) { const t = max(0, q.d - .10); p.x = J.p.x + _a.x * t; p.z = J.p.z + _a.z * t; } }
  const mar = marEm(p); if (!J.sub) { if (p.y < mar + .14) p.y = mar + .14; } else if (p.y > mar - .16 && J.surf - J.p.y > 1.9) p.y = mar - .16; const g = piso(p.x, p.z, p.y) + .14; if (p.y < g) p.y = g;
  _a.set(p.x + s * cp, p.y - sp, p.z + c * cp); camera.lookAt(_a); if (C.tremor > 0) { C.tremor = max(0, C.tremor - dt * 1.6); const q = C.tremor * C.tremor * .05, t = U.uT.value; camera.rotation.x += sin(t * 47) * q; camera.rotation.y += sin(t * 39 + 1) * q; } lente(dt, 72 - 14 * J.mira);
}
/** põe o jogador num lugar */
export function coloca(x, z, yaw = 0, y = null) { if (y !== null && COVA.ve) COVA.ve(x, y, z); JOG.p.set(x, y ?? chaoEm(x, max(chao(x, z), 0) + 3.2, z, 0, 14).y, z); JOG.v.set(0, 0, 0); JOG.yaw = yaw; vy = 0; JOG.modo = 'chao'; JOG.noChao = true; JOG.corpo = null; CAM.foco.set(1e3, 1e3, 1e3); visY = 0; }
export const empurraY = (v) => { vy = v; };
/** a origem do mundo andou (dx, dz): leva junto o jogador, a câmera e o balanço da roupa; as pegadas ficaram na outra ilha */
export function deslocaJogador(dx, dz) { const C = CAM; for (const v of [JOG.p, C.foco, C.pos, camera.position, PIR.g && PIR.g.position]) if (v) { v.x += dx; v.z += dz; } if (PIR.g) PIR.g.updateMatrixWorld(true); camera.updateMatrixWorld(true); acalma(); PEG.L.length = 0; PEG.mudou = true; U.uJog.value.x += dx; U.uJog.value.z += dz; }
