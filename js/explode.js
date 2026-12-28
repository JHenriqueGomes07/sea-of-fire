// Explosões de pólvora: clarão, bola de fogo que vira fumaça, poeira rente ao chão, pedras e tábuas pelo ar, estrondo e tremor.
import { THREE, U, V3, Q, GLSL, cena, cenaTransp, camera, sombreia } from './nucleo.js';
import { P as PP, T } from './pos.js';
import { chao } from './mundo.js';
import { solta, FAISCA, FUMACA, FULIGEM, AREIA } from './particulas.js';
import { fontes, luz, tiraLuz } from './luzes.js';
import { toca } from './som.js';
import { CAM, JOG } from './jogador.js';
import { machuca } from './feras.js';
import { derruba, alarma } from './esqueleto.js';
const { sin, cos, min, max, PI, hypot, random, sqrt } = Math, LEVE = Q.nome === 'leve', cop = { value: null }, VIVAS = [], ENTULHO = [], sorte = (a, b) => a + random() * (b - a);
let gQ = null, mat = null, pedras = null, tabuas = null; const NP = LEVE ? 34 : 70, NT = LEVE ? 16 : 34;
const N = LEVE ? [12, 8, 10] : [22, 16, 20];
function molde() {
  gQ = new THREE.InstancedBufferGeometry(); gQ.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); gQ.setIndex([0, 1, 2, 0, 2, 3]); const n = N[0] + N[1] + N[2], S = new Float32Array(n * 4), D = new Float32Array(n * 4); let k = 0;
  for (let t = 0; t < 3; t++) for (let i = 0; i < N[t]; i++, k++) { for (let c = 0; c < 4; c++) S[k * 4 + c] = random(); const a = (i + random()) / N[t] * 2 * PI * (t ? 1 : 2.618), y = t ? 0 : sorte(-.35, 1), r = sqrt(max(0, 1 - y * y)) * (t ? 1 : sorte(.45, 1)); D[k * 4] = cos(a) * r; D[k * 4 + 1] = y; D[k * 4 + 2] = sin(a) * r; D[k * 4 + 3] = t; }
  gQ.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); gQ.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 4)); gQ.instanceCount = n;
}
const material = () => new THREE.ShaderMaterial({ uniforms: Object.assign({ uC: { value: new THREE.Vector4() }, uK: { value: 0 }, uCo: { value: 1 }, tCop: cop, uTam: PP.uTam }, U), transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `attribute vec4 aS,aD; uniform vec4 uC,uVento; uniform float uK,uCo; varying vec2 vQ; varying vec4 vS; varying float vZ,vK,vTp; varying vec3 vMundo;
   void main(){ vQ=position.xy; vS=aS; vTp=aD.w; float R=uC.w, v=1.-exp(-uK*mix(4.5,8.,aS.x)), s; vec3 p=uC.xyz;
    if(aD.w<.5){ p+=aD.xyz*R*.80*v; p.y+=R*(.10+.34*(1.-exp(-uK*1.3))); s=R*mix(.34,.60,aS.y)*(.30+.70*v)+R*.10*uK; vK=uK/mix(1.5,2.9,aS.z); }
    else if(aD.w<1.5){ float g=1.-exp(-uK*2.1); p+=vec3(aD.x,0.,aD.z)*R*2.1*g; p.y+=R*(.10+.05*uK); s=R*mix(.26,.46,aS.y)*(.35+.65*g)+R*.10*uK; vK=uK/mix(2.6,4.2,aS.z); }
    else { float h=aS.x, g=1.-exp(-uK*mix(.55,.95,aS.w)); p.y+=R*(.25+3.4*h*g)*uCo; p.xz+=aD.xz*R*(.16+.34*h*g); p.xz+=uVento.xy*uVento.z*uK*uK*.10*(.3+h); s=R*mix(.36,.62,aS.y)*(.45+.55*v)+R*.13*uK; vK=uK/mix(4.5,8.5,aS.z)/max(.3,uCo); }
    vec4 w=viewMatrix*vec4(p,1.); float a=aS.w*6.28+uK*(aS.z-.5)*.8; w.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s; vZ=-w.z; vMundo=p; gl_Position=projectionMatrix*w; if(vK>=1.) gl_Position=vec4(2.,2.,2.,1.); }`,
  fragmentShader: GLSL + /* glsl */`varying vec2 vQ; varying vec4 vS; varying float vZ,vK,vTp; varying vec3 vMundo; uniform float uK; uniform sampler2D tCop; uniform vec4 uTam;
   void main(){ float r=dot(vQ,vQ); if(r>1.) discard; vec2 q=vQ*.5+.5; vec4 n=texture2D(uRuido,q*.21+vS.xy*7.+vec2(0.,uK*.03)), m=texture2D(uRuido,q*.66+vS.zw*5.+vec2(uK*.05,-uK*.08));
    float d=smoothstep(1.,.05,r+(n.r-.5)*1.45+(m.g-.5)*.95)*smoothstep(1.,.70,r); float zf=texture2D(tCop,gl_FragCoord.xy*uTam.zw).a; d*=clamp((zf-vZ)*.9,0.,1.)*smoothstep(.2,1.2,vZ);
    float q1=vTp>.5&&vTp<1.5?0.:clamp((vTp<.5?1.35:.95)-uK*mix(1.1,2.3,vS.x)+(m.r-.5)*1.5+(.45-r)*.55,0.,1.);
    vec3 fo=mix(vec3(1.3,.13,.012),vec3(4.6,1.35,.13),smoothstep(.10,.45,q1)); fo=mix(fo,vec3(9.,5.2,1.7),smoothstep(.50,1.,q1)); float he=smoothstep(.02,.34,q1);
    vec3 am=ceuEm(vec3(0.,1.,0.),6.), so=uSolCor*max(uSolDir.y,.05)*.3183; vec3 V=normalize(cameraPosition-vMundo); float co=pow(max(dot(-V,uSolDir),0.),4.), te=clamp(n.g*.6+m.r*.6,0.,1.);
    vec3 fu=(so*(.60+.55*vQ.y*uSolDir.y+co)+am*.8)*(vTp>.5&&vTp<1.5?mix(vec3(.62,.54,.42),vec3(.42,.35,.26),te):mix(vec3(.20,.18,.165),vec3(.065,.058,.054),te)); fu+=vec3(1.7,.48,.07)*exp(-uK*1.7)*m.g*(vTp<1.5&&vTp>.5?.35:.9);
    float a=d*pow(max(0.,1.-vK),vTp>1.5?1.1:1.35)*(vTp>.5&&vTp<1.5?.55:.90)*smoothstep(0.,.02,uK); vec3 c=mix(neblina(fu,vMundo),fo,he); gl_FragColor=vec4(c*a,a*mix(1.,.50,he)); }` });
function sucata() {
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, h = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); if (!h.has(k)) h.set(k, sorte(.66, 1.1)); const s = h.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * .8, p.getZ(i) * s); } g.computeVertexNormals();
  const cria = (geo, cor, n) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: cor, roughness: .95 }), n); m.frustumCulled = false; m.count = n; sombreia(m, true, !LEVE, false); const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) m.setMatrixAt(i, z); m.visible = false; cena.add(m); return m; };
  pedras = cria(g, 0x9c8f79, NP); tabuas = cria(new THREE.BoxGeometry(.13, .045, 1), 0x4c3826, NT); for (let i = 0; i < NP + NT; i++) ENTULHO.push({ on: false, m: i < NP ? pedras : tabuas, i: i < NP ? i : i - NP, p: V3(), v: V3(), q: new THREE.Quaternion(), w: V3(), e: 1, t: 0, y: -1e9, para: 0 });
}
let proxP = 0, proxT = 0;
/** joga pedras (e tábuas) pelo ar a partir de p. r: raio de onde saem; f: força */
export function arremessa(p, n, r, f, { tabua = 0, tam = .22, rumo = null, alto = 1 } = {}) {
  if (!pedras) sucata(); for (let i = 0; i < n; i++) { const t = random() < tabua, o = t ? ENTULHO[NP + (proxT = (proxT + 1) % NT)] : ENTULHO[proxP = (proxP + 1) % NP], a = random() * 2 * PI, k = sorte(.35, 1); o.on = true; o.t = 0; o.para = 0; o.e = t ? sorte(.7, 1.9) : tam * sorte(.35, 1.25); o.p.set(p.x + cos(a) * r * random(), p.y + sorte(0, r * .9), p.z + sin(a) * r * random()); o.v.set(cos(a) * f * k * .75 + (rumo ? rumo[0] * f * k : 0), f * sorte(.45, 1.15) * alto, sin(a) * f * k * .75 + (rumo ? rumo[1] * f * k : 0)); o.q.set(random(), random(), random(), random()).normalize(); o.w.set(sorte(-9, 9), sorte(-9, 9), sorte(-9, 9)); o.rastro = i < 5 && tam > .15; o.m.visible = true; }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _a = V3(), _s = V3();
/** p: lugar; f: 1 é um barril, 2 uma pilha deles, 5 um paiol. op: { dano, sucata, som, coluna, fere } */
export function explode(p, f = 1, { dano = true, pedra = 1, tabua = .4, coluna = 1, v = 1, rumo = null } = {}) {
  if (!gQ) molde(); const R = 1.9 * f ** .72, m = new THREE.Mesh(gQ, material()); m.frustumCulled = false; m.renderOrder = 6; m.material.uniforms.uC.value.set(p.x, p.y, p.z, R); m.material.uniforms.uCo.value = coluna; cenaTransp.add(m);
  const l = luz({ p: V3(p.x, p.y + R * .4, p.z), cor: [1, .60, .24], raio: 16 + R * 7, forca: 0, brilho: R * 1.3, trem: .25, peso: 6 }); l.lugar = null; const e = { m, l, t: 0, R, f }; l.forca = () => (e.t < .06 ? 90 : 60 * Math.exp(-e.t * 3.4) + 9 * Math.exp(-e.t * 1.1)) * f ** .55; VIVAS.push(e);
  const d = p.distanceTo(camera.position), nf = Math.round((LEVE ? 26 : 60) * min(2.2, f ** .6)); for (let i = 0; i < nf; i++) { const a = random() * 2 * PI, y = sorte(.1, 1), k = R * sorte(2.2, 6.4); solta(FAISCA, p.x, p.y + .3, p.z, cos(a) * k * (1 - y * .5), y * k * 1.15, sin(a) * k * (1 - y * .5), sorte(.6, 2.2), sorte(.02, .05) * (1 + d * .02), { grav: 6.5, ar: .7 }); }
  arremessa(p, Math.round((LEVE ? 12 : 24) * pedra * f ** .5), R * .35, 5.2 + 2.6 * f ** .5, { tabua, tam: .13 + .10 * f ** .5, rumo }); if (v > 0) { toca('cenas', 'explosao', { p, ref: 34 * f ** .5, v: 1.35 * v, longe: true, t: sorte(.94, 1.02) - .05 * f ** .5 }) || toca('acoes', 'canhao', { p, ref: 34 * f ** .5, v: 1.6 * v, t: .78, longe: true }); toca('ossos', 'desaba', { p, ref: 14, v: .9 * v, t: .6, atraso: .25, longe: true }); }
  CAM.tremor = min(1.5, max(CAM.tremor, 1.6 * f ** .4 / (1 + d / (9 * f ** .5)))); if (!dano) return e; const J = JOG.p, dj = hypot(J.x - p.x, J.y + .9 - p.y, J.z - p.z), r = R * 1.9; if (dj < r) { const k = 1 - dj / r, n = hypot(J.x - p.x, J.z - p.z) || 1; machuca(.15 + .75 * k * min(1.2, f ** .3), (J.x - p.x) / n * 2.2 * k, (J.z - p.z) / n * 2.2 * k, true); JOG.v.y += 3 * k; } derruba(p, R * 1.6); alarma(p, 42); return e;
}
export function atualizaExplosoes(dt) {
  cop.value = T.copia ? T.copia.texture : null; for (let i = VIVAS.length - 1; i >= 0; i--) { const e = VIVAS[i]; e.t += dt; e.m.material.uniforms.uK.value = e.t; e.l.brilho = e.R * 1.3 * Math.exp(-max(0, e.t - .3) * 2.4); if (e.t > 8.6) { cenaTransp.remove(e.m); e.m.material.dispose(); tiraLuz(e.l); VIVAS.splice(i, 1); } }
  if (!pedras || (!pedras.visible && !tabuas.visible)) return; let np = 0, nt = 0;
  for (const o of ENTULHO) { if (!o.on) continue; o.t += dt; if (o.para < .4) { o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); const w = o.w.length(); if (w > .01) { _q.setFromAxisAngle(_a.copy(o.w).multiplyScalar(1 / w), w * dt); o.q.premultiply(_q); } if (o.v.y < 0) { const y = chao(o.p.x, o.p.z) + (o.m === pedras ? o.e * .5 : .03); if (o.p.y < y) { const b = -o.v.y; o.p.y = y; if (b > 3 && o.t < 6) for (let k = 0; k < 2; k++) solta(AREIA, o.p.x, y, o.p.z, sorte(-1, 1), sorte(.5, 1.6), sorte(-1, 1), .7, .10, { cresce: .6, grav: 2, ar: 1.4, op: .7 }); o.v.y = b > 1.4 ? b * .30 : 0; o.v.x *= .60; o.v.z *= .60; o.w.multiplyScalar(.55); if (o.v.length() < .6) o.para += dt * 4; } } if (o.rastro && o.t < 1.7) { solta(FULIGEM, o.p.x, o.p.y, o.p.z, 0, .3, 0, sorte(.7, 1.3), .14, { cresce: .45, grav: -.2, ar: 1, op: .55 }); if (random() < .5) solta(FAISCA, o.p.x, o.p.y, o.p.z, sorte(-.5, .5), 0, sorte(-.5, .5), .5, .03, { grav: 3 }); } }
    const some = o.t > 14 ? max(0, 1 - (o.t - 14) / 1.5) : 1; if (!some) o.on = false; _s.setScalar(o.m === pedras ? o.e * some : 1); if (o.m === tabuas) _s.set(some, some, o.e * some); o.m.setMatrixAt(o.i, _m.compose(o.p, o.q, _s)); if (o.on) { if (o.m === pedras) np++; else nt++; } }
  pedras.visible = np > 0; tabuas.visible = nt > 0; pedras.instanceMatrix.needsUpdate = tabuas.instanceMatrix.needsUpdate = true;
}
/** tira do chão os destroços que já pararam (cenas, com a câmera perto) */
export function varreEntulho() { for (const o of ENTULHO) if (o.on) { o.on = false; o.m.setMatrixAt(o.i, _m.makeScale(0, 0, 0)); o.m.instanceMatrix.needsUpdate = true; } }
export function deslocaExplosoes(dx, dz) { for (const e of VIVAS) { e.m.material.uniforms.uC.value.x += dx; e.m.material.uniforms.uC.value.z += dz; e.l.p.x += dx; e.l.p.z += dz; } for (const o of ENTULHO) { o.p.x += dx; o.p.z += dz; } }

// ---------------------------------------------------------------- pavio: um cordão no chão com a faísca que anda nele
const mPavio = new THREE.MeshStandardMaterial({ color: 0x8c7650, roughness: .95 });
/** pts: [V3...] do começo (onde se acende) até os barris; dura: segundos. acende() começa; passo(dt) devolve true quando chega ao fim */
export class Pavio {
  /* movel: os pontos estão nas medidas de pai, que anda (um navio); a faísca e a luz vão para o lugar certo do mundo */
  constructor(pts, dura, pai, movel = false) { this.movel = movel; this.c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .3); this.dura = dura; this.t = -1; this.p = V3(); this.m = new THREE.Mesh(new THREE.TubeGeometry(this.c, max(12, pts.length * 8), .014, 5), mPavio); sombreia(this.m, true, false, false); this.pai = pai || cena; this.pai.add(this.m); this.n = this.m.geometry.index.count; this.l = null; this.onde(0); }
  onde(k) { this.c.getPointAt(k, this.p); if (this.movel) this.p.applyMatrix4(this.pai.matrixWorld); return this.p; }
  get aceso() { return this.t >= 0 && this.t < this.dura; }
  acende() { if (this.t >= 0) return; this.t = 0; this.onde(0); this.l = luz({ p: this.p, cor: [1, .66, .28], raio: 5, forca: () => 5, brilho: .55, trem: 1 }); this.l.lugar = null; toca('acoes', 'fosforo', { p: this.p, ref: 5, v: 1 }); }
  passo(dt) { if (this.t < 0 || this.t >= this.dura) return false; this.t += dt; const k = min(1, this.t / this.dura), g = this.m.geometry; this.onde(k); const ini = Math.floor(this.n * k / 30) * 30; g.setDrawRange(ini, this.n - ini); for (let i = 0; i < (LEVE ? 1 : 2); i++) solta(FAISCA, this.p.x, this.p.y + .02, this.p.z, sorte(-1.1, 1.1), sorte(.6, 2.4), sorte(-1.1, 1.1), sorte(.15, .45), sorte(.008, .018), { grav: 6, ar: 1 }); if (random() < dt * 14) solta(FUMACA, this.p.x, this.p.y + .05, this.p.z, 0, .5, 0, 1.2, .05, { cresce: .22, grav: -.2, ar: 1, op: .4 }); if ((this.s = (this.s || 0) - dt) < 0) { this.s = .5; toca('cenas', 'pavio', { p: this.p, ref: 3.2, v: .8 }); } if (k >= 1) { this.apaga(); return true; } return false; }
  apaga() { if (this.l) tiraLuz(this.l); this.l = null; }
  tira() { this.apaga(); this.pai.remove(this.m); this.m.geometry.dispose(); }
}
void fontes; void FULIGEM; void FUMACA;
