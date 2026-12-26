// Céu: fotografias reais de céu (domínio público) com nuvens que andam, sol/lua, hora do dia e luz ambiente.
import { THREE, U, V3, cena, textura, GLSL, R, Q, camera } from './nucleo.js';
const rad = Math.PI / 180;
const dirDe = (az, alt) => V3(Math.cos(az * rad) * Math.cos(alt * rad), Math.sin(alt * rad), Math.sin(az * rad) * Math.cos(alt * rad));
// az: 0 = leste, 90 = sul, 180 = oeste
export const HORAS = [
  { nome: 'Dia', tex: 'ceu_dia.webp', az: 128, alt: 40, sol: [12.6, 11.1, 8.9], ganho: [.80, .86, .92], solo: [.30, .33, .29], neb: [1 / 3000, .95], disco: [60, 54, 44], expo: .62, amb: 1, luz: 0, sat: 1.12 },
  { nome: 'Pôr do sol', tex: 'ceu_tarde.webp', az: 142, alt: 9.5, sol: [9.6, 4.5, 1.75], ganho: [.72, .50, .47], solo: [.24, .18, .15], neb: [1 / 1500, .97], disco: [70, 34, 12], expo: .76, amb: 1, luz: .75, sat: 1.10 },
  { nome: 'Noite', tex: 'ceu_noite.webp', az: 120, alt: 34, sol: [.46, .68, 1.14], ganho: [.019, .031, .058], solo: [.008, .012, .020], neb: [1 / 2600, .95], disco: [5, 5.6, 6.4], expo: 2.95, amb: 1, luz: 1, sat: .98 },
];
export const HORA = { v: 0, alvo: 0, luz: 0, quente: 0, expo: .62, sat: 1.1 };
const cu = { tA: { value: null }, tB: { value: null }, uMix: { value: 0 }, rA: { value: 0 }, rB: { value: 0 }, gA: { value: V3() }, gB: { value: V3() }, uDisco: { value: V3() }, uDiscoR: { value: .0052 }, uInv: { value: new THREE.Matrix4() }, uLua: { value: 0 }, uEstr: { value: 0 } };
const AMOSTRA = /* glsl */`
uniform sampler2D tA,tB; uniform float uMix,rA,rB; uniform vec3 gA,gB;
vec3 pano(sampler2D t, vec3 d, float rot, float lod){ float az=atan(d.z,d.x)*.15915494+rot; float el=asin(clamp(d.y,0.,1.))*.63661977; vec3 v=textureLod(t,vec2(az,1.-clamp(el,.0015,.9985)),lod).rgb; v*=v; return v/max(1.-v,.03); }
vec3 mistura(vec3 d,float lod){ vec3 a=pano(tA,d,rA,lod)*gA; if(uMix>.001) a=mix(a,pano(tB,d,rB,lod)*gB,uMix); return a; }
`;
const VT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }';
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
// panorama pequeno usado nos reflexos e na neblina
const rtPano = new THREE.WebGLRenderTarget(Q.nome === 'leve' ? 512 : 1024, Q.nome === 'leve' ? 128 : 256, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping });
const mPano = new THREE.ShaderMaterial({ uniforms: cu, depthTest: false, depthWrite: false, vertexShader: VT, fragmentShader: AMOSTRA + 'varying vec2 vUv; void main(){ float az=vUv.x*6.2831853, el=vUv.y*1.5707963; gl_FragColor=vec4(mistura(vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el)),1.),1.); }' });
const cPano = new THREE.Scene(); cPano.add(new THREE.Mesh(tri, mPano)); cPano.children[0].frustumCulled = false; const camF = new THREE.Camera();
// fundo
const mCeu = new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, cu), depthTest: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, vertexShader: VT, fragmentShader: GLSL + AMOSTRA + /* glsl */`
varying vec2 vUv; uniform mat4 uInv; uniform vec3 uDisco; uniform float uDiscoR,uLua,uEstr;
float estrelas(vec3 d,float n,float lim,float raio){ vec3 q=d*n, c=floor(q); float s=0.; vec3 h=fract(sin(vec3(dot(c,vec3(127.1,311.7,74.7)),dot(c,vec3(269.5,183.3,246.1)),dot(c,vec3(113.5,271.9,124.6))))*43758.5453); if(h.x<lim){ vec3 o=vec3(.5)+(vec3(h.y,h.z,fract(h.x*91.7))-.5)*.5; float r=length(q-c-o); float br=pow(fract(h.y*57.3+h.z*13.1),3.); s=smoothstep(raio*(.55+br),0.,r)*(.18+1.6*br)*(.72+.28*sin(uT*(2.+5.*h.z)+h.y*40.)); } return s; }
vec3 deP(vec2 p){ float r=dot(p,p),a=r+1.,b=.36*r,c=.0324*r-1.; float y=(-b+sqrt(max(b*b-4.*a*c,0.)))/(2.*a); return normalize(vec3(p.x*(y+.18),y,p.y*(y+.18))); }
void main(){
  vec4 w=uInv*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(w.xyz/w.w-cameraPosition); vec3 dd=normalize(vec3(d.x,max(d.y,.0005),d.z));
  vec2 p=dd.xz/(dd.y+.18), v=vec2(.055,.03); float a=fract(uT*.0085), b=fract(a+.5), m=abs(1.-2.*a);
  vec3 c=mix(mistura(deP(p-v*(a-.5)),0.),mistura(deP(p-v*(b-.5)),0.),m);
  float cs=dot(d,uSolDir), ang=acos(clamp(cs,-1.,1.));
  float nuv=clamp(1.-dot(c,vec3(.33))*.0,0.,1.);
  c+=uDisco*(smoothstep(uDiscoR*2.6,uDiscoR*2.0,ang)*(1.-.55*uLua*textureLod(uRuido,(d.xz-uSolDir.xz)*34.,0.).r)+.045*exp(-ang*26.)+.012*exp(-ang*7.));
  if(uEstr>0.){ vec3 e=vec3(0.); e+=vec3(.85,.93,1.)*estrelas(d,72.,.16,.11); e+=vec3(1.,.90,.78)*estrelas(d.zxy,118.,.13,.16)*.8; e+=vec3(.8,.9,1.)*estrelas(d.yzx,190.,.16,.24)*.38; vec3 gx=normalize(vec3(.45,.62,-.64)); float vl=exp(-pow(dot(d,gx)/.20,2.)); float nb=texture2D(uRuido,vec2(atan(d.z,d.x)*.9,d.y*1.3)).r*.6+texture2D(uRuido,vec2(atan(d.z,d.x)*2.7,d.y*3.1)).g*.4; e+=vec3(.40,.50,.72)*vl*smoothstep(.36,.75,nb)*.085; c+=e*uEstr*.115*smoothstep(.02,.28,d.y)*(1.-smoothstep(.0,.30,dot(c,vec3(.33))*2.)*.6)*(1.-.75*exp(-ang*5.)); }
  // o horizonte some na névoa (as ilhas ao longe são de verdade: veja longe.js)
  float el=d.y; vec3 hz=ceuEm(vec3(d.x,.012,d.z),4.);
  c=mix(c,hz,smoothstep(.022,-.002,el)*.75);
  { float mx=max(c.r,max(c.g,c.b)); if(mx>1.45) c*=(1.45+(mx-1.45)*.16)/mx; }
  if(cameraPosition.y<uMare+.9) c=mix(c,uSolCor*max(uSolDir.y,.12)*vec3(.002,.030,.045)+uAmb*vec3(.002,.02,.03),smoothstep(.004,-.012,d.y)); // dentro d'água, onde o chão do mar acaba, não se vê o céu
  gl_FragColor=vec4(c,1.); }` });
export const fundo = new THREE.Mesh(tri, mCeu); fundo.frustumCulled = false; fundo.renderOrder = 1000; fundo.castShadow = false;
fundo.onBeforeRender = (r, s, cam) => { cu.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); };
// luz ambiente
const cEnv = new THREE.Scene(), uSoloCor = { value: V3(.3, .33, .3) };
const mEnv = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: Object.assign({ uSoloCor }, U), vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: GLSL + 'uniform vec3 uSoloCor; varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=ceuEm(d,2.); vec3 g=mix(ceuEm(vec3(d.x,.05,d.z),5.)*.55,uSoloCor,smoothstep(0.,-.35,d.y)); gl_FragColor=vec4(d.y>0.?c:g,1.); }' });
cEnv.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), mEnv)); let pm = null, rtEnv = null;
const L = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), l1 = (a, b, t) => a + (b - a) * t;
let texs = null, ult = -1, ultEnv = -1;
export async function carregaCeu() { texs = await Promise.all(HORAS.map((h) => textura(h.tex, { max: Q.ceu, rep: false, aniso: 1 }))); texs.forEach((t) => { t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; }); pm = new THREE.PMREMGenerator(R); cena.add(fundo); defineHora(HORA.v, true); }
export function defineHora(v, ja) {
  HORA.v = v; const i = Math.min(HORAS.length - 2, Math.floor(v)), t = v - i, a = HORAS[i], b = HORAS[i + 1], s = t * t * (3 - 2 * t);
  // o astro: entre pôr do sol e noite o sol desce e a lua sobe
  let az = l1(a.az, b.az, s), alt = l1(a.alt, b.alt, s), cor = L(a.sol, b.sol, s), dis = L(a.disco, b.disco, s), lua = i === 1 ? (t > .5 ? 1 : 0) : 0;
  if (i === 1) { if (t < .5) { az = a.az; alt = a.alt - t * 2 * 13; const k = Math.max(0, 1 - t * 2.05); cor = a.sol.map((c, n) => c * k * [1, .8, .6][n]); dis = a.disco.map((c) => c * (k > 0 ? 1 : 0)); } else { az = b.az; alt = b.alt - (1 - t) * 2 * 14; const k = Math.max(0, (t - .5) * 2.05 - .05); cor = b.sol.map((c) => c * Math.min(1, k)); dis = b.disco; } }
  const d = dirDe(az, Math.max(alt, 3.2)); U.uSolDir.value.copy(d); U.uSolCor.value.set(...cor); cu.uDisco.value.set(...dis); cu.uLua.value = lua; cu.uDiscoR.value = lua ? .0095 : .0062;
  cu.tA.value = texs[i]; cu.tB.value = texs[i + 1]; cu.uMix.value = s; cu.rA.value = .5 - a.az / 360; cu.rB.value = .5 - b.az / 360; cu.gA.value.set(...a.ganho); cu.gB.value.set(...b.ganho);
  uSoloCor.value.set(...L(a.solo, b.solo, s)); U.uNeb.value.x = l1(a.neb[0], b.neb[0], s); U.uNeb.value.z = l1(a.neb[1], b.neb[1], s); HORA.expo = Math.exp(l1(Math.log(a.expo), Math.log(b.expo), s)); HORA.luz = l1(a.luz, b.luz, s); HORA.quente = Math.max(0, 1 - Math.abs(v - 1) * 1.6); cu.uEstr.value = Math.max(0, v - 1.35) / .65; HORA.sat = l1(a.sat, b.sat, s);
  const alvo = R.getRenderTarget(); R.setRenderTarget(rtPano); R.render(cPano, camF); R.setRenderTarget(alvo); U.uCeu.value = rtPano.texture;
  if (ja || Math.abs(v - ultEnv) > .045) { ultEnv = v; const n = pm.fromScene(cEnv, 0, .1, 50); cena.environment = n.texture; if (rtEnv) rtEnv.dispose(); rtEnv = n; }
}
export function atualizaCeu(dt) { if (Math.abs(HORA.v - HORA.alvo) > 1e-4) { const p = Math.sign(HORA.alvo - HORA.v) * Math.min(Math.abs(HORA.alvo - HORA.v), dt * .11); defineHora(HORA.v + p, Math.abs(HORA.alvo - HORA.v - p) < 1e-4); return true; } return false; }
