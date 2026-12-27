// Aço com aço: onde as lâminas se tocam, as faíscas que saltam, o clarão, o som, o tranco e o risco de luz que a lâmina deixa no ar.
import { THREE, U, Q, V3, GLSL, cenaTransp } from './nucleo.js';
import { PIR } from './pirata.js';
import { ESP } from './armas.js';
import { CAM, chaoEm } from './jogador.js';
import { solta, ACO, FUMACA } from './particulas.js';
import { luz } from './luzes.js';
import { toca } from './som.js';
import { treme } from './aparelho.js';
const { min, max, random } = Math, LEVE = Q.nome === 'leve', cl = (v, a, b) => (v < a ? a : v > b ? b : v), sorte = (a, b) => a + random() * (b - a), _a = V3(), _b = V3(), _c = V3(), _d = V3(), _m = new THREE.Matrix4(), _i = new THREE.Matrix4();

// ---------------------------------------------------------------- o risco de luz da lâmina: aço claro, ou brasa (a espada do Capitão)
const COR = { brasa: 'float a=vK.x*vK.x*smoothstep(0.,.35,vK.y)*smoothstep(1.02,.90,vK.y)*(.35+1.1*n); gl_FragColor=vec4(mix(vec3(1.7,.30,.03),vec3(4.2,1.9,.45),vK.y*vK.x)*a,1.);', aco: 'float a=pow(vK.x,1.5)*smoothstep(0.,.8,vK.y)*smoothstep(1.02,.94,vK.y)*(.55+.6*n); vec3 l=uSolCor*max(uSolDir.y,.05)*.16+ceuEm(vec3(0.,1.,0.),5.)*.40; gl_FragColor=vec4(l*vec3(.92,.98,1.05)*a*.62,1.);' };
export class Risco {
  constructor(n = 16, cor = 'brasa', dura = .17) { this.n = n; this.dura = dura; this.L = []; const g = this.g = new THREE.BufferGeometry(), i = []; for (const [k, t] of [['position', 6], ['aK', 4]]) { const a = new THREE.BufferAttribute(new Float32Array(n * t), t / 2); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } for (let k = 0; k < n - 1; k++) i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); g.setIndex(i); this.m = new THREE.Mesh(g, MAT[cor] || (MAT[cor] = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 aK; varying vec2 vK; void main(){ vK=aK; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: GLSL + `varying vec2 vK; void main(){ float n=textureLod(uRuido,vec2(vK.x*.7+uT*.9,vK.y*.6),0.).g; ${COR[cor]} }` }))); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; cenaTransp.add(this.m); }
  poe(a, b, dt, on) { const T = this.dura; for (const q of this.L) q.t += dt; while (this.L.length && this.L[this.L.length - 1].t > T) this.L.pop(); if (on) this.L.unshift({ a: a.clone(), b: b.clone(), t: 0 }); if (this.L.length > this.n) this.L.length = this.n; const v = this.L.length > 1; this.m.visible = v; if (!v) return; const p = this.g.attributes.position, k = this.g.attributes.aK; for (let i = 0; i < this.n; i++) { const q = this.L[min(i, this.L.length - 1)], w = i < this.L.length ? 1 - q.t / T : 0; p.setXYZ(i * 2, q.a.x, q.a.y, q.a.z); p.setXYZ(i * 2 + 1, q.b.x, q.b.y, q.b.z); k.setXY(i * 2, w, 0); k.setXY(i * 2 + 1, w, 1); } p.needsUpdate = k.needsUpdate = true; }
  tira() { cenaTransp.remove(this.m); this.g.dispose(); }
}
const MAT = {};

// ---------------------------------------------------------------- onde está cada lâmina
let inv = null;
/** começo e ponta do sabre do jogador no mundo; false se ele está na bainha */
export function laminaMinha(a, b) { if (!ESP.mao || !ESP.m) return false; if (!inv) inv = ESP.base.clone().invert(); _m.multiplyMatrices(PIR.g.matrixWorld, ESP.m.matrix).multiply(inv); a.set(0, .17, 0).applyMatrix4(_m); b.set(0, ESP.tam, 0).applyMatrix4(_m); return true; }
/** o ponto em que duas lâminas ficam mais perto uma da outra; devolve a distância entre elas */
export function contato(a0, b0, a1, b1, out) {
  const u = _a.subVectors(b0, a0), v = _b.subVectors(b1, a1), w = _c.subVectors(a0, a1), A = u.dot(u), B = u.dot(v), C = v.dot(v), D = u.dot(w), E = v.dot(w), k = A * C - B * B; let s = k > 1e-6 ? cl((B * E - C * D) / k, 0, 1) : .6, t = C > 1e-6 ? (B * s + E) / C : 0; if (t < 0) { t = 0; s = cl(-D / A, 0, 1); } else if (t > 1) { t = 1; s = cl((B - D) / A, 0, 1); }
  _d.copy(a0).addScaledVector(u, s); out.copy(a1).addScaledVector(v, t); const d = out.distanceTo(_d); out.lerp(_d, .5); return d;
}

// ---------------------------------------------------------------- o clarão da batida: uma estrela de luz que dura três quadros
const CL = []; let nC = 0; const quad = new THREE.PlaneGeometry(2, 2);
function clarao(p, tam, cor = null, dura = .10) {
  let c = CL[nC % 4]; if (!c) { const u = Object.assign({ uK: { value: 0 }, uE: { value: 1 }, uG: { value: 0 }, uC: { value: V3(1, 1, 1) } }, U); const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform float uE; varying vec2 vQ; void main(){ vQ=position.xy; vec4 c=viewMatrix*vec4(modelMatrix[3].xyz,1.); c.xy+=position.xy*uE; c.z+=.12; gl_Position=projectionMatrix*c; }', fragmentShader: 'uniform float uK,uG; uniform vec3 uC; varying vec2 vQ; void main(){ float r=length(vQ); if(r>1.) discard; float a=atan(vQ.y,vQ.x)+uG; float raio=pow(abs(cos(a*2.)),26.)+.55*pow(abs(cos(a*3.+1.1)),40.)+.4*pow(abs(cos(a*5.+2.7)),60.); float n=exp(-r*r*70.)*7.+raio*pow(1.-r,3.)*1.5+pow(1.-r,4.)*.20; gl_FragColor=vec4(mix(vec3(1.,.62,.26),vec3(1.,.93,.80),clamp(n*.35,0.,1.))*uC*n*uK,1.); }' })); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; cenaTransp.add(m); c = CL[nC % 4] = { m, u, t: 9 }; }
  nC++; c.t = 0; c.dura = dura; c.forca = cor ? .9 : 1.5; if (cor) c.u.uC.value.set(...cor); else c.u.uC.value.set(1, 1, 1); c.m.position.copy(p); c.m.updateMatrixWorld(true); c.u.uE.value = tam; c.u.uG.value = random() * 6.28; c.m.visible = true; return c;
}
const L1 = { k: 0, f: null };
/** o aviso de um golpe: uma estrelinha no punho ou na lâmina. Branca: dá para defender. Laranja: é chute, saia da frente */
export const brilho = (p, tam = .16, cor = [1, .96, .88]) => { clarao(p, tam, cor, .20); };

/** faíscas de aço: saem brancas de tão quentes, esfriam até o vermelho, caem e quicam no chão. d: para onde o golpe ia */
export function faiscas(p, n, forca = 1, d = null) {
  const y = chaoEm(p.x, p.y, p.z, .2, 3).y; if (LEVE) n = Math.ceil(n * .55);
  for (let i = 0; i < n; i++) { const a = random() * 6.2832, e = random() * 2 - 1, s = Math.sqrt(1 - e * e), v = (1.6 + 6.4 * random() ** 1.7) * forca, k = d ? .55 + .9 * random() : 0; solta(ACO, p.x, p.y, p.z, Math.cos(a) * s * v + (d ? d.x * 4.4 * k * forca : 0), e * v * .85 + 1.1 * forca, Math.sin(a) * s * v + (d ? d.z * 4.4 * k * forca : 0), .16 + .62 * random() ** 2, .0045 + random() * .0055, { grav: 9.8, ar: 1.7, chao: y }); }
}
/** para o mundo por um instante, para o golpe pesar (principal.js multiplica o tempo por ritmoAco) */
let para = 0, lentoT = 0, lentoK = 1; export const segura = (s) => { para = max(para, s); }, /** câmera lenta por s segundos (aparada perfeita, esquiva por um triz) */ devagar = (s, k = .4) => { lentoT = max(lentoT, s); lentoK = k; }, ritmoAco = (real) => { if (para > 0) { para -= real; return .05; } if (lentoT > 0) { lentoT -= real; return lentoK + (1 - lentoK) * cl(1 - lentoT / .12, 0, 1); } return 1; };
/** lâmina contra lâmina: 0.4 de leve … 1 batida cheia … 1.5 aparada perfeita */
export function bateAco(p, forca = 1, d = null, { minha = true, som = true } = {}) {
  faiscas(p, Math.round(18 + 40 * forca), .75 + .35 * forca, d); clarao(p, .20 + .26 * forca); for (let i = 0; i < 3; i++) solta(FUMACA, p.x, p.y, p.z, sorte(-.3, .3), sorte(.1, .5), sorte(-.3, .3), sorte(.5, .9), .03, { cresce: .22, grav: -.1, ar: 2, op: .16 });
  if (!L1.f) { L1.f = luz({ p: V3(0, -50, 0), cor: [1, .74, .40], raio: 7.5, forca: () => L1.k * L1.k * 26, trem: 0, brilho: 0, peso: 2.4 }); L1.f.lugar = null; } L1.f.p.copy(p); L1.k = max(L1.k, min(1.2, forca));
  if (som) { toca('luta', forca > .7 ? 'aco' : 'toque', { p: p.clone(), ref: 13, v: .75 + .4 * min(1.2, forca), t: sorte(.94, 1.06) }); if (forca > 1.2) toca('luta', 'desliza', { p: p.clone(), ref: 10, v: .8, atraso: .05 }); }
  if (minha) { CAM.tremor = max(CAM.tremor || 0, .18 + .20 * forca); segura(.035 + .035 * forca); treme(min(1, .45 + .4 * forca), min(1, .35 + .3 * forca), 90 + 70 * forca); }
}
/** as duas lâminas raspando uma na outra (travadas): um fio de faíscas */
export function raspa(p, dt, d) { if (random() < dt * 60) faiscas(p, 3, .5, d); if (random() < dt * 9) { L1.f && (L1.k = max(L1.k, .5)); } }
export function atualizaAco(dt) { L1.k = max(0, L1.k - dt * 9); if (L1.f && L1.k <= 0) L1.f.p.y = -50; for (const c of CL) if (c && c.m.visible) { c.t += dt; const k = 1 - c.t / c.dura; c.m.visible = k > 0; c.u.uK.value = max(0, k) * c.forca; } }

// ---------------------------------------------------------------- o risco do sabre do pirata
let meu = null; export function riscoMeu(dt, on) { if (!meu) { if (!on) return; meu = new Risco(14, 'aco', .13); } const v = laminaMinha(_a, _b); if (v) { _c.lerpVectors(_a, _b, .42); meu.poe(_c, _b, dt, on); } else if (meu.L.length) meu.poe(_a, _b, dt, false); }
