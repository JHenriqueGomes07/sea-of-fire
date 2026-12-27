// Quem manda no tempo: nubla, chove, arma a tempestade e limpa. Cuida do chão molhado, das ondas, do vento, dos relâmpagos e dos trovões.
import { THREE, U, V3, cenaTransp, camera, GLSL } from './nucleo.js';
import { TEMPO, JEITOS_T, RED } from './clima.js';
import { HORA, refazCeu } from './ceu.js';
import { chao } from './mundo.js';
import { OPC } from './opcoes.js';
import { JOG, CAM } from './jogador.js';
import { alturaMar } from './agua.js';
import { solta, NEVOA } from './particulas.js';
import { CENA } from './cena.js';
const { min, max, abs, sin, cos, random, PI, exp, sqrt } = Math, cl = (v, a, b) => min(b, max(a, v)), sorte = (a, b) => a + (b - a) * random();
const ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, anda = (v, q, r) => v + cl(q - v, -r, r);
/** quanto dura cada jeito (s) e o que vem depois; antes = de onde veio */
const DURA = { limpo: [360, 660], nublado: [110, 220], chuva: [150, 290], tempestade: [190, 300] };
const depoisDe = (e, antes) => (e === 'limpo' ? 'nublado' : e === 'nublado' ? (antes === 'chuva' ? 'limpo' : random() < .65 ? 'chuva' : 'limpo') : e === 'chuva' ? (antes === 'tempestade' ? 'nublado' : random() < .55 ? 'tempestade' : 'nublado') : 'chuva');
/** falta = quanto falta para mudar; antes = o tempo de antes; ao = avisos para quem quiser saber (o céu mudou) */
export const TEMPOS = { falta: 480, antes: 'limpo', ao: [], prende: null };
/** manda o tempo mudar; já = de uma vez, sem esperar as nuvens chegarem */
export function mudaTempo(e, ja = false) {
  if (!JEITOS_T[e]) return; const veio = TEMPO.alvo; if (veio !== e) TEMPOS.antes = veio; TEMPO.alvo = e; TEMPOS.falta = sorte(...DURA[e]); if (veio !== e || ja) for (const f of TEMPOS.ao) f(e, veio, ja);
  if (ja) { const J = JEITOS_T[e]; TEMPO.est = e; for (const k of ['nuvem', 'chuva', 'mar', 'vento']) TEMPO[k] = J[k]; TEMPO.molhado = J.chuva > 0 ? 1 : 0; TEMPO.n++; }
}
/** o que vai junto com o mundo guardado */
export const guardaTempo = () => [TEMPO.alvo, TEMPOS.antes, Math.round(TEMPOS.falta)];
export function voltaTempo(t) { const q = Array.isArray(t) && JEITOS_T[t[0]] ? t : ['limpo', 'limpo', 480]; mudaTempo(OPC.tempo && OPC.tempo !== 'muda' ? OPC.tempo : q[0], true); TEMPOS.antes = JEITOS_T[q[1]] ? q[1] : 'limpo'; TEMPOS.falta = cl(+q[2] || 200, 20, 700); }
let agora = 0, tR = 6, pulsos = [];
export function atualizaTempo(dt) {
  agora += dt; const quer = TEMPOS.prende || (OPC.tempo && OPC.tempo !== 'muda' ? OPC.tempo : null);
  if (quer) { if (TEMPO.alvo !== quer) mudaTempo(quer); } else if (!CENA.on && (TEMPOS.falta -= dt) <= 0) mudaTempo(depoisDe(TEMPO.alvo, TEMPOS.antes));
  // as nuvens chegam primeiro; a chuva só cai com o céu fechado; o mar demora mais para crescer e mais ainda para acalmar
  let J = JEITOS_T[TEMPO.alvo]; if (U.uVul.value.x > 0 && J.chuva > 0) J = JEITOS_T.nublado; const seca = J.nuvem < .3 ? 2.6 : 1, espera = TEMPO.molhado > .16 && TEMPO.nuvem > .66;
  TEMPO.nuvem = anda(TEMPO.nuvem, espera ? max(J.nuvem, .70) : J.nuvem, dt * .023); const pode = ss(.70, .84, TEMPO.nuvem), qc = J.chuva * pode; TEMPO.chuva = anda(TEMPO.chuva, qc, dt * (qc > TEMPO.chuva ? .028 : .05));
  TEMPO.mar = anda(TEMPO.mar, J.mar, dt * (J.mar > TEMPO.mar ? .013 : .010)); TEMPO.vento = anda(TEMPO.vento, J.vento, dt * .022); TEMPO.molhado = cl(TEMPO.molhado + dt * (TEMPO.chuva > .02 ? .02 + .085 * TEMPO.chuva : -.0125 * seca), 0, 1); TEMPO.est = TEMPO.chuva > .72 ? 'tempestade' : TEMPO.chuva > .04 ? 'chuva' : TEMPO.nuvem > .25 ? 'nublado' : 'limpo';
  const m = TEMPO.mar, F = TEMPO.F, H = TEMPO.H; F[0] = 1 + 1.95 * m; F[1] = 1 + .95 * m; F[2] = 1 + .5 * m; H[0] = 1 + 1.05 * m; H[1] = 1 + .42 * m; H[2] = 1 + .25 * m; U.uMarF.value.set(...F); U.uMarH.value.set(...H);
  U.uVento.value.z = 1 + 1.25 * TEMPO.vento; RED.t = U.uT.value; U.uRed.value.set(RED.x, RED.z, RED.r, RED.tipo === 2 ? -RED.k : RED.k); relampagos(dt); borrifo(dt);
  U.uTemp.value.set(TEMPO.chuva, TEMPO.molhado * ss(.62, .69, TEMPO.nuvem), TEMPO.nuvem, TEMPO.clarao); U.uRaio.value.set(...TEMPO.raio); refazCeu();
}
// ---------------------------------------------------------------- o vento arranca borrifo das cristas
let tB = 0; function borrifo(dt) {
  const k = TEMPO.mar * ss(.35, .9, TEMPO.vento); if (k < .1 || U.uSubm.value > .5 || camera.position.y > 45) return; tB += dt * 26 * k; const c = camera.position, w = U.uVento.value; camera.getWorldDirection(_d); const az = Math.atan2(_d.z, _d.x);
  while (tB > 1) { tB--; const a = az + sorte(-.85, .85), d = 7 + 78 * Math.pow(random(), .8), x = c.x + cos(a) * d, z = c.z + sin(a) * d; if (chao(x, z) > -6) continue; const y = alturaMar(x, z), h = y - U.uMare.value; if (h < 1.05 + 1.1 * k) continue; const f = alturaMar(x + w.x * 2.2, z + w.y * 2.2); if (f > y) continue; // só na crista, do lado para onde o vento sopra
    const v = 5 + 7 * TEMPO.vento; for (let i = 0; i < 2; i++) solta(NEVOA, x + sorte(-.8, .8), y + .1, z + sorte(-.8, .8), w.x * v * sorte(.7, 1.1), sorte(.5, 1.9), w.y * v * sorte(.7, 1.1), sorte(.7, 1.5), sorte(.22, .55), { cresce: sorte(.9, 1.7), grav: 2.2, ar: .5, op: sorte(.22, .42) }); }
}
// ---------------------------------------------------------------- relâmpago: o clarão, o risco no céu e o trovão que chega depois
const NP = 420, risco = { m: null, t: 9, i: 0, d: 0 }, _p = V3(), _d = V3();
function criaRisco() {
  const g = new THREE.BufferGeometry(), v = NP * 2, ix = []; for (const [n, k] of [['position', 3], ['aD', 3], ['aS', 3]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(v * k), k).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(NP * 6), 1).setUsage(THREE.DynamicDrawUsage)); void ix;
  risco.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: Object.assign({ uI: { value: 0 }, uPx: { value: .001 } }, U), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 aD,aS; uniform float uPx; varying float vX,vK; varying vec3 vMundo; void main(){ vec3 v=position-cameraPosition; float d=length(v); vec3 l=normalize(cross(v,aD)); float w=max(7.*aS.y,d*uPx*(6.+7.*aS.y)); vX=aS.x; vK=aS.y; vMundo=position+l*w*aS.x; gl_Position=projectionMatrix*viewMatrix*vec4(vMundo,1.); }',
    fragmentShader: GLSL + 'varying float vX,vK; varying vec3 vMundo; uniform float uI; void main(){ float x=vX*vX, d=distance(vMundo,cameraPosition); float a=exp(-x*150.)*1.5+exp(-x*22.)*.14+exp(-x*4.5)*.028*(1.-x); gl_FragColor=vec4(vec3(.70,.82,1.)*a*uI*mix(.35,1.,vK)*exp(-d*uNeb.x*.30)*smoothstep(430.,350.,vMundo.y),1.); }' }));
  risco.m.frustumCulled = false; risco.m.visible = false; risco.m.renderOrder = 3; cenaTransp.add(risco.m);
}
/** risca o raio de a até b: a linha quebra ao meio várias vezes, e dela saem galhos */
function riscaRaio(a, b) {
  if (!risco.m) criaRisco(); const g = risco.m.geometry, P = g.attributes.position, D = g.attributes.aD, X = g.attributes.aS, I = g.index; let n = 0, k = 0;
  const quebra = (a, b, vezes, f) => { let L = [a, b], am = a.distanceTo(b) * f; for (let i = 0; i < vezes; i++) { const M = [L[0]]; for (let j = 1; j < L.length; j++) { const q = L[j - 1].clone().lerp(L[j], .5 + (random() - .5) * .2); q.x += (random() - .5) * am; q.z += (random() - .5) * am; q.y += (random() - .5) * am * .5; M.push(q, L[j]); } L = M; am *= .54; } return L; };
  const poe = (L, w0, w1) => { for (let i = 0; i < L.length && n < NP; i++) { const p = L[i], q = L[min(i + 1, L.length - 1)], o = L[max(i - 1, 0)], w = w0 + (w1 - w0) * i / (L.length - 1); _d.subVectors(q, o).normalize(); for (const s of [-1, 1]) { const v = n * 2 + (s > 0 ? 1 : 0); P.setXYZ(v, p.x, p.y, p.z); D.setXYZ(v, _d.x, _d.y, _d.z); X.setXYZ(v, s, w, 0); } if (i) { const v = n * 2; I.array.set([v - 2, v - 1, v, v, v - 1, v + 1], k); k += 6; } n++; } };
  const T = quebra(a, b, 6, .17); poe(T, 1, .82); for (let i = 0, q = 4 + (random() * 4 | 0); i < q; i++) { const j = 4 + (random() * T.length * .72 | 0), p = T[j], an = random() * 2 * PI, L = p.y * sorte(.20, .62), f = p.clone(); f.x += cos(an) * L * sorte(.5, 1.1); f.z += sin(an) * L * sorte(.5, 1.1); f.y = max(6, p.y - L * sorte(.5, 1.0)); const G = quebra(p.clone(), f, 4, .20); poe(G, .55, .12); if (random() < .5) { const u = G[6 + (random() * 5 | 0)], z = u.clone(); z.x += (random() - .5) * L * .6; z.z += (random() - .5) * L * .6; z.y = max(6, u.y - L * .3); poe(quebra(u.clone(), z, 3, .22), .30, .06); } }
  g.setDrawRange(0, k); P.needsUpdate = D.needsUpdate = X.needsUpdate = I.needsUpdate = true;
}
/** um relâmpago. op: { d: distância (m), az: direção (rad), so: true = só o clarão dentro da nuvem, p: [x, z] = onde cai } */
export function relampago(op = {}) {
  const c = camera.position, so = op.so ?? random() < .45, d = op.p ? Math.hypot(op.p[0] - c.x, op.p[1] - c.z) : op.d ?? 260 + 2300 * Math.pow(random(), 1.25); camera.getWorldDirection(_d); const az = op.az ?? (random() < .68 ? Math.atan2(_d.z, _d.x) + sorte(-.75, .75) : random() * 2 * PI), x = op.p ? op.p[0] : c.x + cos(az) * d, z = op.p ? op.p[1] : c.z + sin(az) * d;
  _p.set(x - c.x, 330 - c.y, z - c.z).normalize(); const f = cl(760 / (d + 260), .22, 1.35) * (so ? .62 : 1); pulsos = []; let t = 0; const n = 2 + (random() * 3 | 0); for (let i = 0; i < n; i++) { pulsos.push([t, (i ? sorte(.35, .9) : 1) * f, sorte(.035, .085)]); t += sorte(.05, .17); }
  TEMPO.raio[0] = _p.x; TEMPO.raio[1] = _p.y; TEMPO.raio[2] = _p.z; risco.t = 0; risco.d = d; risco.so = so; if (!so) { const y = max(chao(x, z), 0), a = V3(x + sorte(-.35, .35) * 300, 430, z + sorte(-.35, .35) * 300); riscaRaio(a, V3(x, y, z)); } else if (risco.m) risco.m.visible = false;
  const pt = V3(x, so ? 300 : 60, z), longe = d > 1050 || so && d > 600; if (JOG.som) JOG.som('trovao', pt, d, longe); if (d < 520 && !so) treme.push([agora + d / 343, .16 + .42 * cl(1 - d / 520, 0, 1)]); for (const g of RAIOS) g(x, z, d, so); return { x, z, d, so };
}
/** quem quer saber quando cai um raio: f(x, z, distância, só nuvem) */
export const RAIOS = []; const treme = [];
function relampagos(dt) {
  const forte = ss(.72, 1, TEMPO.chuva); if (forte > .05 && !CENA.on) { if ((tR -= dt) < 0) { tR = sorte(3.2, 11) / (.35 + .65 * forte); relampago(); } } else tR = max(tR, 2.5);
  let k = 0; risco.t += dt; for (const [t, a, q] of pulsos) if (risco.t >= t) k += a * exp(-(risco.t - t) / q); if (risco.t > 1.2) { k = 0; pulsos.length = 0; } const e = HORA.expo || .7;
  TEMPO.clarao = k * 2.3 / e; TEMPO.raio[3] = k * 1.5 / e; if (risco.m) { const v = !risco.so && risco.t < 1; risco.m.visible = v; if (v) { let b = 0; for (const [t, a] of pulsos) if (risco.t >= t) b = max(b, a * exp(-(risco.t - t) / .11)); risco.m.material.uniforms.uI.value = 26 * min(1, b * 1.4) / e; risco.m.material.uniforms.uPx.value = 2 * Math.tan(camera.fov * PI / 360) / max(1, innerHeight); if (b < .012) risco.m.visible = false; } }
  for (let i = treme.length - 1; i >= 0; i--) if (agora >= treme[i][0]) { CAM.tremor = max(CAM.tremor || 0, treme[i][1]); treme.splice(i, 1); }
}
void abs; void sqrt;
