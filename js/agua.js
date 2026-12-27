// Oceano: três famílias de ondas + ondas que quebram na praia + maré + espuma + luz no fundo + superfície vista de cima e de baixo.
import { THREE, U, V2, V3, V4, Q, R, SOL, cenaAgua, camera, textura, GLSL, imagem, pixels, base } from './nucleo.js';
import { chao, chegada, aberto, sorteio, MAR, doce } from './mundo.js';
import { P, T, passe, roda } from './pos.js';
import { CH } from './ilha.js';
import { TEMPO, GLSL_RED, funilEm, vagasEm } from './clima.js';
const N = Q.onda, NW = Q.nOnda, G9 = 9.81, NC = Q.cascOnda;
// ---------------------------------------------------------------- as ondas
const CASC = [{ L: 113, l0: 12, l1: 72, rms: .40, chop: 1.3, esp: .42, p: 1.9 }, { L: 23.7, l0: 2.7, l1: 11.5, rms: .072, chop: 1.1, esp: .62, p: 1.75 }, { L: 5.3, l0: .40, l1: 2.5, rms: .0125, chop: .8, esp: .95, p: 1.55 }].slice(0, NC);
{ const r = sorteio(1717), gs = () => Math.sqrt(-2 * Math.log(1 - r() * .9999)) * Math.cos(6.28318 * r()), th = Math.atan2(U.uVento.value.y, U.uVento.value.x);
  for (const c of CASC) { c.w = []; const k0 = 6.28318 / c.l1, k1 = 6.28318 / c.l0, visto = new Set(); let s = 0; for (let i = 0; c.w.length < NW && i < NW * 30; i++) { const f = ((c.w.length + r()) / NW), k = k0 * Math.pow(k1 / k0, f), a = th + gs() * c.esp * (.7 + f * .6), n = Math.round(k * Math.cos(a) * c.L / 6.28318), m = Math.round(k * Math.sin(a) * c.L / 6.28318), ch = n + ',' + m; if ((!n && !m) || (visto.has(ch) && i < NW * 20)) continue; visto.add(ch); const kx = n * 6.28318 / c.L, kz = m * 6.28318 / c.L, kk = Math.hypot(kx, kz), amp = Math.pow(kk / k0, -c.p * .5 - .35) * (.6 + .8 * r()); s += amp * amp / 2; c.w.push({ kx, kz, kk, a: amp, om: Math.sqrt(G9 * kk * (1 + (kk / 370) ** 2)), f0: r() * 6.28318 }); }
    const q = c.rms / Math.sqrt(s); let v = 0; for (const o of c.w) { o.a *= q; v += (o.a * o.kk) ** 2 / 2; } c.vs = v; while (c.w.length < NW) c.w.push({ kx: 6.28318 / c.L, kz: 0, kk: 6.28318 / c.L, a: 0, om: 0, f0: 0 }); c.uni = { uW: { value: c.w.map(() => V4()) }, uL: { value: c.L }, uCh: { value: c.chop } };
    c.rt = new THREE.WebGLRenderTarget(N, N, { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); c.rt.textures[1].anisotropy = Q.nome === 'leve' ? 2 : 6; } }
const mSim = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uW: { value: [] }, uL: { value: 1 }, uCh: { value: 1 } }, depthTest: false, depthWrite: false, vertexShader: 'out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `precision highp float; in vec2 vUv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; uniform vec4 uW[${NW}]; uniform float uL,uCh;
  void main(){ vec2 p=vUv*uL; vec3 D=vec3(0.); vec4 S=vec4(0.); float xz=0.; for(int i=0;i<${NW};i++){ vec4 w=uW[i]; float th=dot(w.xy,p)+w.w, c=cos(th), s=sin(th), ik=inversesqrt(dot(w.xy,w.xy)); D+=vec3(-w.x*ik*uCh*s,c,-w.y*ik*uCh*s)*w.z; S.xy-=w.xy*w.z*s; vec2 q=-w.xy*w.xy*ik*uCh*w.z*c; S.zw+=q; xz-=w.x*w.y*ik*uCh*w.z*c; } o0=vec4(D,xz); o1=S; }` });
// espuma que nasce nas cristas e demora a sumir
const opE = { type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }; let eA = new THREE.WebGLRenderTarget(N, N, opE), eB = new THREE.WebGLRenderTarget(N, N, opE);
const mEsp = passe(`uniform sampler2D tA,d0,s0,d1,s1; uniform vec2 uPx; uniform float uDec; uniform vec3 uMarH; float jac(sampler2D d, sampler2D s, float h){ vec4 a=texture2D(s,vUv); float x=texture2D(d,vUv).a*h; return (1.+a.z*h)*(1.+a.w*h)-x*x; } void main(){ vec2 a=texture2D(tA,vUv).rg*.52+(texture2D(tA,vUv+vec2(uPx.x,0.)).rg+texture2D(tA,vUv-vec2(uPx.x,0.)).rg+texture2D(tA,vUv+vec2(0.,uPx.y)).rg+texture2D(tA,vUv-vec2(0.,uPx.y)).rg)*.12; a=max(a*uDec-.0015,0.); float j0=jac(d0,s0,uMarH.x), j1=jac(d1,s1,uMarH.y); vec2 n=vec2(smoothstep(.70,.42,j0),smoothstep(.62,.30,j1)); gl_FragColor=vec4(max(a,n),0.,1.); }`, { tA: { value: null }, d0: { value: CASC[0].rt.textures[0] }, s0: { value: CASC[0].rt.textures[1] }, d1: { value: CASC[1].rt.textures[0] }, s1: { value: CASC[1].rt.textures[1] }, uPx: { value: V2(1 / N, 1 / N) }, uDec: { value: .98 }, uMarH: U.uMarH });
// luz desenhando no fundo: raios que passam pela superfície e se juntam
const NG = { leve: 72, media: 112, alta: 176, ultra: 224 }[Q.nome], NCa = Q.nome === 'leve' ? 256 : 512, rtCa = new THREE.WebGLRenderTarget(NCa, NCa, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), cCa = new THREE.Scene(), cCam = new THREE.Camera(); rtCa.texture.anisotropy = 4;
{ const c = CASC[NC - 1], g = new THREE.PlaneGeometry(1.4, 1.4, NG, NG); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { s: { value: c.rt.textures[1] }, uL: { value: c.L }, uF: { value: NC > 2 ? 1.05 : 6.5 } }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'uniform sampler2D s; uniform float uL,uF; varying vec2 a; void main(){ vec2 u=position.xy+.5; vec2 q=textureLod(s,u,1.).xy; a=u; vec2 b=u-q*uF/uL; gl_Position=vec4(b*2.-1.,0.,1.); }', fragmentShader: `varying vec2 a; void main(){ vec2 x=dFdx(a), y=dFdy(a); float ar=abs(x.x*y.y-x.y*y.x)*${(NCa * NCa).toFixed(1)}; gl_FragColor=vec4(vec3(min(ar,9.)),1.); }` })); m.frustumCulled = false; cCa.add(m); }
U.uCaust.value = rtCa.texture;
// ---------------------------------------------------------------- ondas da praia (a mesma conta na placa de vídeo e no processador)
export const PRAIA = { P: 7.6, A: .46 };
export const GLSL_PRAIA = /* glsl */`
#define PP ${PRAIA.P.toFixed(2)}
#define AP ${PRAIA.A.toFixed(2)}
/** agua doce: lago e riacho ficam marcados com -10 no tempo de chegada das ondas; ali o mar nao manda */
float doce(vec4 m){ return smoothstep(-8.9,-9.7,m.g); }
/** x: altura da água acima da maré; y: espuma; z: quebrando; w: altura da lâmina que sobe na areia menos a altura do chão */
vec4 ondaPraia(vec2 p, vec4 m){
  float d=uMare-m.r, dp=max(d,0.), jt=(textureLod(uRuido,p*.0046,0.).r-.5)*6.5; float fa=(uT+m.g+jt)/PP, n0=floor(fa+.5), u=fa-n0; vec2 q=p*.0088;
  float am=mix(.22,1.,smoothstep(.32,.68,textureLod(uRuido,q+vec2(n0*.317,n0*.531),0.).g)); float sal=1.-doce(m), per=smoothstep(24.,7.,m.g)*sal;
  float As=AP*am*per*pow(max(dp,.22)*.66,-.25), li=.60*dp, qb=smoothstep(.70,1.12,As/max(li,.001))*step(.001,d); float Af=min(As,li); Af=mix(Af,li*.92,qb*.15);
  float ra=smoothstep(2.4,.45,dp); float lf=mix(.150,.040,ra), lb=mix(.165,.205,ra); float g=exp(-u*u/(u<0.?lf*lf:lb*lb)); float h=(Af*g*1.12-.16*per*min(AP*.6*per*pow(max(dp,.22)*.66,-.25),li))*smoothstep(0.,.05,dp); // o vale não depende da onda: assim uma emenda na outra sem degrau
  // espuma da onda quebrada: na frente, na crista e um rastro rendado atrás
  float ef=qb*(smoothstep(-lf*1.5,-lf*.35,u)*exp(-max(u,0.)/.055)+.62*exp(-max(u,0.)/.17)*step(0.,u)+.15*smoothstep(.5,.3,abs(u)));
  // lâmina de água que sobe e desce na areia
  float T0=uMare>0.?-8.3*uMare:-11.6*uMare; float fs=(uT+T0+jt)/PP, ns=floor(fs), ta=(fs-ns)*PP; float as_=mix(.22,1.,smoothstep(.32,.68,textureLod(uRuido,q+vec2(ns*.317,ns*.531),0.).g)); float lob=textureLod(uRuido,p*.031+vec2(ns*.23,ns*.41),0.).r; float Rz=AP*(.22+.62*as_)*(.55+.9*lob); 
  float zs=ta<2.5?1.-pow(1.-ta/2.5,2.):1.-pow((ta-2.5)/4.4,1.7); zs=max(zs,0.)*Rz*sal; float zb=-d; float fi=zs-max(zb,0.);
  h+=.20*zs*exp(-dp/.14)*step(zb,0.); if(zb>0.) h=fi>0.?zb+fi*.20:mix(zb-.06,-.5,smoothstep(.75,1.9,zb)); // a lâmina acompanha a areia, mas a água não sobe por dentro de um rochedo
  
  float sobe=step(ta,2.7); ef=max(ef,zb>-.05?smoothstep(.0,.006,fi)*(smoothstep(.055,.010,fi)*mix(.45,1.,sobe)+.34*smoothstep(6.6,1.5,ta)):0.); 
  return vec4(h,ef,qb*g,fi); }
/** em que ponto da onda está este lugar: 0 na crista, negativo antes dela chegar */
float faseOnda(vec2 p, vec4 m){ float fa=(uT+m.g+(textureLod(uRuido,p*.0046,0.).r-.5)*6.5)/PP; return fa-floor(fa+.5); }
/** abrigo: dentro da baía as ondas grandes ficam menores (o quarto número do mapa diz o quanto o mar é aberto ali) */
vec3 forcaOndas(vec4 m, vec2 p){ float d=max(uMare-m.r,0.), a=mix(m.a,.3,smoothstep(-1.5,-.9,m.r)), lg=doce(m); return vec3(mix(.27,1.,a)*smoothstep(.35,5.5,d)*(1.-lg),mix(.62,1.,a)*smoothstep(.06,1.9,d)*mix(1.,.22,lg),smoothstep(.0,.42,d)*mix(1.,.62,lg)); }
/** tempo ruim: quanto a onda cresce aqui, na altura e no bico. Dentro da baía cresce pouco */
void cresce(vec4 m, out vec3 cy, out vec3 ch){ float a=mix(m.a,.3,smoothstep(-1.5,-.9,m.r)), w=mix(.16,1.,a*a); cy=1.+(uMarF-1.)*w; ch=1.+(uMarH-1.)*w; }
`;
let RU = null, rn = 0; const bilR = (u, v, c) => { u = (u - Math.floor(u)) * rn - .5; v = (v - Math.floor(v)) * rn - .5; const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, w = rn - 1, a = i & w, b = (i + 1) & w, k = (j & w) * rn, l = ((j + 1) & w) * rn; return ((RU[(k + a) * 4 + c] * (1 - f) + RU[(k + b) * 4 + c] * f) * (1 - g) + (RU[(l + a) * 4 + c] * (1 - f) + RU[(l + b) * 4 + c] * f) * g) / 255; };
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mx = (a, b, t) => a + (b - a) * t;
const _op = { h: 0, qb: 0, fi: 0, u: 0, n: 0 };
export function ondaPraia(x, z, H = chao(x, z), TT = chegada(x, z)) {
  const ma = U.uMare.value, t = U.uT.value, PP = PRAIA.P, AP = PRAIA.A, d = ma - H, dp = Math.max(d, 0), jt = (bilR(x * .0046, z * .0046, 0) - .5) * 6.5, fa = (t + TT + jt) / PP, n0 = Math.floor(fa + .5), u = fa - n0, qx = x * .0088, qz = z * .0088, am = mx(.22, 1, ss(.32, .68, bilR(qx + n0 * .317, qz + n0 * .531, 1))), sal = 1 - ss(-8.9, -9.7, TT), per = ss(24, 7, TT) * sal, As = AP * am * per * Math.pow(Math.max(dp, .22) * .66, -.25), li = .6 * dp, qb = d > .001 ? ss(.70, 1.12, As / Math.max(li, .001)) : 0; let Af = Math.min(As, li); Af = mx(Af, li * .92, qb * .15);
  const ra = ss(2.4, .45, dp), lf = mx(.15, .04, ra), lb = mx(.165, .205, ra), g = Math.exp(-u * u / (u < 0 ? lf * lf : lb * lb)); let h = (Af * g * 1.12 - .16 * per * Math.min(AP * .6 * per * Math.pow(Math.max(dp, .22) * .66, -.25), li)) * ss(0, .05, dp); const T0 = ma > 0 ? -8.3 * ma : -11.6 * ma, fs = (t + T0 + jt) / PP, ns = Math.floor(fs), ta = (fs - ns) * PP, as = mx(.22, 1, ss(.32, .68, bilR(qx + ns * .317, qz + ns * .531, 1))), lob = bilR(x * .031 + ns * .23, z * .031 + ns * .41, 0), Rz = AP * (.22 + .62 * as) * (.55 + .9 * lob); let zs = ta < 2.5 ? 1 - (1 - ta / 2.5) ** 2 : 1 - Math.pow((ta - 2.5) / 4.4, 1.7); zs = Math.max(zs || 0, 0) * Rz * sal; const zb = -d, fi = zs - Math.max(zb, 0);
  if (zb <= 0) h += .2 * zs * Math.exp(-dp / .14); else h = fi > 0 ? zb + fi * .2 : mx(zb - .06, -.5, ss(.75, 1.9, zb)); _op.h = h; _op.qb = qb * g; _op.fi = fi; _op.u = u; _op.n = n0; _op.am = am; _op.ta = ta; return _op;
}
export const ruidoEm = (u, v, c) => bilR(u, v, c);
// altura do mar num ponto qualquer (para o navio, o personagem e a câmera)
const _d = [0, 0, 0]; let ativos = [];
function deep(x, z, f0, f1, h0, h1) { let dx = 0, dy = 0, dz = 0; for (let c = 0; c < 2; c++) { const f = c ? f1 : f0, h = c ? h1 : h0; if (f < .002) continue; const L = ativos[c], ch = CASC[c].chop; for (let i = 0; i < L.length; i++) { const w = L[i], th = w.kx * x + w.kz * z + w.f, s = Math.sin(th) * w.a * h; dy += Math.cos(th) * w.a * f; dx -= w.kx / w.kk * ch * s; dz -= w.kz / w.kk * ch * s; } } _d[0] = dx; _d[1] = dy; _d[2] = dz; }
export function alturaMar(x, z) { const H = chao(x, z), TT = chegada(x, z), d = Math.max(U.uMare.value - H, 0), a = aberto(x, z, H), lg = ss(-8.9, -9.7, TT), f0 = mx(.27, 1, a) * ss(.35, 5.5, d) * (1 - lg), f1 = mx(.62, 1, a) * ss(.06, 1.9, d) * mx(1, .22, lg), w = mx(.16, 1, a * a), F = TEMPO.F, K = TEMPO.H, fu = funilEm(x, z), baixa = fu[0], y0 = f0 * (1 + (F[0] - 1) * w) * fu[1], y1 = f1 * (1 + (F[1] - 1) * w) * fu[1], h0 = f0 * (1 + (K[0] - 1) * w) * fu[1], h1 = f1 * (1 + (K[1] - 1) * w) * fu[1]; let px = x, pz = z; if (f0 + f1 > .01) { for (let i = 0; i < (F[0] > 1.5 ? 4 : 3); i++) { deep(px, pz, y0, y1, h0, h1); px = x - _d[0]; pz = z - _d[2]; } } else _d[1] = 0; return U.uMare.value + _d[1] + baixa + (F[0] > 1.1 && a > .1 && d > 5 ? vagasEm(x + U.uOrig.value.x, z + U.uOrig.value.y, U.uT.value) * a * a * ss(5, 18, d) * fu[1] : 0) + ondaPraia(x, z, H, TT).h; }
const _n = V3(); export function normalMar(x, z, e = .5, out = _n) { const a = alturaMar(x + e, z) - alturaMar(x - e, z), b = alturaMar(x, z + e) - alturaMar(x, z - e); return out.set(-a / (2 * e), 1, -b / (2 * e)).normalize(); }
// ---------------------------------------------------------------- estado da praia: até onde a areia está molhada e a espuma que ficou
const opP = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; const NP = 512; let pA = new THREE.WebGLRenderTarget(NP, NP, opP), pB = new THREE.WebGLRenderTarget(NP, NP, opP), pIni = true;
const mPraia = passe(GLSL + GLSL_PRAIA + /* glsl */`uniform sampler2D tA; uniform float uDt,uIni; void main(){ vec2 p=(vUv-.5)*uMapa.w+uMapa.xy; vec4 m=mundoEm(p); vec4 a=texture2D(tA,vUv); if(uIni>.5){ gl_FragColor=vec4(uMare+.12+.10*textureLod(uRuido,p*.02,0.).r,0.,0.,1.); return; } if(m.r>1.9||m.r<-2.5){ gl_FragColor=vec4(uMare,0.,0.,1.); return; }
  vec4 o=ondaPraia(p,m); float z=uMare-m.r>0.?uMare+max(o.x,0.):m.r+o.w; float mo=max(a.r-uDt*mix(.010,.030,smoothstep(0.,.35,a.r-uMare)),z); float r=max(a.g*exp(-uDt*.42),smoothstep(.0,.01,o.w)*o.y*step(m.r,uMare+.6)); gl_FragColor=vec4(max(mo,uMare),r,0.,1.); }`, Object.assign({ tA: { value: null }, uDt: { value: .016 }, uIni: { value: 1 } }, U));
// ---------------------------------------------------------------- rastro: espuma do navio e de quem nada
const NR = Q.nome === 'leve' ? 256 : 512, TR = 170, opR = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; let rA = new THREE.WebGLRenderTarget(NR, NR, opR), rB = new THREE.WebGLRenderTarget(NR, NR, opR); const NM = 24, carimbos = [];
export const RASTRO = { c: V4(0, 0, TR, 0), foco: V2(0, 0) };
/** deixa espuma na água: centro, meio comprimento, meia largura, direção, força */
export function carimba(x, z, a, b, dir, f, esp = 1) { if (carimbos.length < NM) carimbos.push([x, z, a, b, dir, f, esp]); } // esp = quanto vira espuma branca (o resto só mexe a água)
const uCar = Array.from({ length: NM }, () => V4()), uCarB = Array.from({ length: NM }, () => V4());
const mRas = passe(`uniform sampler2D tA,uRuido; uniform vec4 uC,uCn; uniform float uDt; uniform vec4 uCar[${NM}],uCarB[${NM}]; uniform int uNc; void main(){ vec2 p=(vUv-.5)*uCn.z+uCn.xy; vec2 u=(p-uC.xy)/uC.z+.5; float e=1./${NR}.; vec4 a=vec4(0.); if(all(greaterThan(u,vec2(.004)))&&all(lessThan(u,vec2(.996)))) a=texture2D(tA,u)*.80+(texture2D(tA,u+vec2(e,0.))+texture2D(tA,u-vec2(e,0.))+texture2D(tA,u+vec2(0.,e))+texture2D(tA,u-vec2(0.,e)))*.05; a.r=max(a.r*exp(-uDt*.17)-uDt*.012,0.); a.g=max(a.g*exp(-uDt*.9),0.);
  for(int i=0;i<${NM};i++){ if(i>=uNc) break; vec4 c=uCar[i], b=uCarB[i]; vec2 q=p-c.xy; q=vec2(q.x*b.x+q.y*b.y,-q.x*b.y+q.y*b.x)/c.zw; float d=length(q); float n=texture2D(uRuido,p*.13+uDt*7.).r; a.r=max(a.r,b.z*b.w*smoothstep(1.05,.55,d+(n-.5)*.7)); a.g=max(a.g,b.z*smoothstep(1.3,.4,d)); } gl_FragColor=a; }`, { tA: { value: null }, uRuido: U.uRuido, uC: { value: V4() }, uCn: { value: V4() }, uDt: { value: 0 }, uCar: { value: uCar }, uCarB: { value: uCarB }, uNc: { value: 0 } });
// rastro de longe: a esteira de cada navio fica desenhada no mar por quase um minuto e se vê até perto do horizonte
const N_LG = 512, T_LG = 1500, M_LG = 26, opL = { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; let lA = new THREE.WebGLRenderTarget(N_LG, N_LG, opL), lB = new THREE.WebGLRenderTarget(N_LG, N_LG, opL), kL = 0, dL = 0; const carL = [], uCarL = Array.from({ length: M_LG }, () => V4()), uCarLB = Array.from({ length: M_LG }, () => V4()), RASTRO_L = V4(0, 0, T_LG, 0);
/** espuma na esteira de um navio (vale para qualquer distância): centro, meio comprimento, meia largura, direção, força. Só um quadro em cada quatro conta */
export function carimbaLonge(x, z, a, b, dir, f) { if ((kL & 3) === 3 && carL.length < M_LG) carL.push([x, z, a, b, dir, f]); }
const mRasL = passe(`uniform sampler2D tA; uniform vec4 uC,uCn; uniform float uDt; uniform vec4 uCar[${M_LG}],uCarB[${M_LG}]; uniform int uNc; void main(){ vec2 p=(vUv-.5)*uCn.z+uCn.xy; vec2 u=(p-uC.xy)/uC.z+.5; float e=1./${N_LG}.; float a=0.; if(all(greaterThan(u,vec2(.004)))&&all(lessThan(u,vec2(.996)))) a=texture2D(tA,u).r*.984+(texture2D(tA,u+vec2(e,0.)).r+texture2D(tA,u-vec2(e,0.)).r+texture2D(tA,u+vec2(0.,e)).r+texture2D(tA,u-vec2(0.,e)).r)*.004; a=max(a*exp(-uDt*.034)-uDt*.0022,0.);
  for(int i=0;i<${M_LG};i++){ if(i>=uNc) break; vec4 c=uCar[i], b=uCarB[i]; vec2 q=p-c.xy; q=vec2(q.x*b.x+q.y*b.y,-q.x*b.y+q.y*b.x)/c.zw; a=max(a,b.z*smoothstep(1.15,.35,length(q))); } gl_FragColor=vec4(a,0.,0.,1.); }`, { tA: { value: null }, uC: { value: V4() }, uCn: { value: V4() }, uDt: { value: 0 }, uCar: { value: uCarL }, uCarB: { value: uCarLB }, uNc: { value: 0 } });
function rastroLonge(dt) { dL += dt; if ((++kL & 3) !== 0) return; const s = T_LG / N_LG; mRasL.uniforms.uC.value.copy(RASTRO_L); RASTRO_L.set(Math.round(RASTRO.foco.x / s) * s, Math.round(RASTRO.foco.y / s) * s, T_LG, 0); mRasL.uniforms.uCn.value.copy(RASTRO_L); mRasL.uniforms.tA.value = lA.texture; mRasL.uniforms.uDt.value = dL; dL = 0; carL.forEach((c, i) => { uCarL[i].set(c[0], c[1], c[2], c[3]); uCarLB[i].set(Math.cos(c[4]), Math.sin(c[4]), c[5], 0); }); mRasL.uniforms.uNc.value = carL.length; carL.length = 0; roda(mRasL, lB); [lA, lB] = [lB, lA]; UA.tRasL.value = lA.texture; }
// ---------------------------------------------------------------- casco: contorno do navio (a água não entra; espuma encosta)
/** lugar seco abaixo do nível do mar (porão do navio): f(x, y, z) diz se o ponto está lá dentro */
/** f: porão do navio; g(x, y, z): dentro de uma construção enterrada, a altura da água de lá (-99 = seco) ou null */
export const SECO = { f: null, g: null }; export const marEm = (p) => { if (SECO.g) { const h = SECO.g(p.x, p.y, p.z); if (h !== null) return h; } return SECO.f && SECO.f(p.x, p.y, p.z) ? -99 : alturaMar(p.x, p.z); };
export const CASCO = { uCascoM: { value: new THREE.Matrix4() }, uCascoOn: { value: 0 }, uCascoP: { value: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => 0) }, uCascoZ: { value: V4(-17, 17, 0, 0) } };
// ---------------------------------------------------------------- a superfície
const M = { leve: 56, media: 88, alta: 128, ultra: 160 }[Q.nome], S0 = { leve: .5, media: .34, alta: .25, ultra: .2 }[Q.nome], NL = Math.ceil(Math.log2(6500 / (M / 2 * S0))) + 1;
function grade(furo) { const v = [], ix = [], id = new Map(), h = M / 2, f = M / 4 - 1, pega = (i, j) => { const k = i * 1000 + j; let q = id.get(k); if (q === undefined) { q = v.length / 3; id.set(k, q); v.push(i, 0, j); } return q; }; for (let j = -h; j < h; j++) for (let i = -h; i < h; i++) { if (furo && i >= -f && i < f && j >= -f && j < f) continue; const a = pega(i, j), b = pega(i + 1, j), c = pega(i, j + 1), d = pega(i + 1, j + 1); if ((i + j) & 1) ix.push(a, c, b, b, c, d); else ix.push(a, c, d, a, d, b); } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.setIndex(ix.length / 3 > 0 && v.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(ix), 1) : new THREE.BufferAttribute(new Uint16Array(ix), 1)); const L = furo ? Array.from({ length: NL - 1 }, (_, i) => i + 1) : [0]; g.setAttribute('aNiv', new THREE.InstancedBufferAttribute(new Float32Array(L), 1)); g.instanceCount = L.length; return g; }
export const UA = Object.assign({ tCop: { value: null }, uTam: P.uTam, uProjA: P.uProj, uEsp: { value: null }, tEsp: { value: null }, tRas: { value: null }, uRas: { value: RASTRO.c }, tRasL: { value: null }, uRasL: { value: RASTRO_L }, uExp: P.uExpo, uFundo: { value: V3(.0042, .034, .062) }, uTinta: { value: 0 }, uRip: { value: V2() }, uDes: { value: V4() }, /** o alcance dos canhões: lugar e rumo do navio, meia largura; quanto aparece de cada lado e quanto esquenta */ uMira: { value: V4() }, uMiraF: { value: V4() } }, CASCO, U);
/** o mar é do mundo, não da ilha: ondinhas e espuma continuam no mesmo lugar quando a ilha em uso troca */
function acertaOrigem() { const x = U.uOrig.value.x, z = U.uOrig.value.y, f = (v) => v - Math.floor(v), rx = .8 * x - .6 * z, rz = .6 * x + .8 * z, [a, L] = NC > 2 ? [1.61, CASC[2].L] : [3.9, CASC[1].L]; UA.uRip.value.set(f(rx / a - x / L), f(rz / a - z / L)); UA.uDes.value.set(f(x * .115), f(z * .115), f(rx * .31), f(rz * .31)); }
CASC.forEach((c, i) => { UA['tD' + i] = { value: c.rt.textures[0] }; UA['tS' + i] = { value: c.rt.textures[1] }; });
const C3 = NC > 2, COMUM = GLSL + GLSL_PRAIA + GLSL_RED + CASC.map((c, i) => `uniform sampler2D tD${i},tS${i};\n#define L${i} ${c.L.toFixed(3)}\n`).join('') + /* glsl */`
uniform mat4 uCascoM; uniform float uCascoOn,uCascoP[12]; uniform vec4 uCascoZ;
/** distância (m) até o casco: negativa dentro */
float casco(vec3 p, out vec3 l){ l=(uCascoM*vec4(p,1.)).xyz; float f=(l.z-uCascoZ.x)/(uCascoZ.y-uCascoZ.x); if(f<-.3||f>1.3) return 9.; float k=clamp(f,0.,1.)*11.; int i=int(min(k,10.)); float w=mix(uCascoP[i],uCascoP[i+1],k-float(i)); float e=max(max(-f,f-1.),0.)*(uCascoZ.y-uCascoZ.x); return e>0.?length(vec2(max(abs(l.x)-w,0.),e)):abs(l.x)-w; }
`;
const VERT = /* glsl */`
#include <common>
${COMUM}
attribute float aNiv; varying vec3 vMundo; varying vec2 vP0; varying float vZ; varying vec4 vPr; 
#include <shadowmap_pars_vertex>
void main(){
  float s=${S0.toFixed(4)}*exp2(aNiv); vec2 c=floor(cameraPosition.xz/(2.*s))*2.*s; vec2 g=position.xz; vec2 w=c+g*s; float r=max(abs(w.x-cameraPosition.x),abs(w.y-cameraPosition.z))/(${(M / 2).toFixed(1)}*s); float k=smoothstep(.70,.90,r); g-=mod(abs(g),2.)*k*sign(g+.001); vec2 p=c+g*s; float e=s*(1.+k);
  vec4 m=mundoEm(p); vec3 cy,ch,f=forcaOndas(m,p),fn=funil(p); cresce(m,cy,ch); cy*=fn.y; ch*=fn.y; vec3 D=textureLod(tD0,p/L0,max(log2(e*${(N / CASC[0].L).toFixed(4)})+.4,0.)).xyz*f.x*vec3(ch.x,cy.x,ch.x); if(e<9.) D+=textureLod(tD1,p/L1,max(log2(e*${(N / CASC[1].L).toFixed(4)})+.4,0.)).xyz*f.y*vec3(ch.y,cy.y,ch.y); ${C3 ? `if(e<2.) D+=textureLod(tD2,p/L2,max(log2(e*${(N / CASC[2].L).toFixed(4)})+.4,0.)).xyz*f.z*vec3(ch.z,cy.z,ch.z);` : ''}
  vec4 o=vec4(0.); if(m.g<26.) o=ondaPraia(p,m); vec3 q=vec3(p.x+D.x,uMare+D.y+fn.x+vagas(p,m.a*m.a*smoothstep(5.,18.,uMare-m.r)*fn.y*smoothstep(62.,26.,e)).z+o.x,p.y+D.z); vP0=p; vPr=o; float ds=length(q.xz-cameraPosition.xz); q.y-=ds*ds*1.1e-6;
  vMundo=q; vec4 v=viewMatrix*vec4(q,1.); vZ=-v.z; gl_Position=projectionMatrix*v; if(m.r>-1.1&&m.r<1.7){ vec3 rv=cameraPosition-q; float lr=length(rv), bi=min(.055*smoothstep(-1.1,-.4,m.r)*smoothstep(1.7,1.,m.r)/max(rv.y/lr,.05),lr*.3); float zv=v.z*(1.-bi/lr); gl_Position.z=(projectionMatrix[2][2]*zv+projectionMatrix[3][2])/(-zv)*gl_Position.w; } vec4 worldPosition=vec4(q,1.); vec3 transformedNormal=vec3(0.,1.,0.);
  #include <shadowmap_vertex>
}`;
const FRAG = /* glsl */`
#define TAMESP ${Q.nome === 'leve' ? '512.' : '1024.'}
#include <common>
#include <packing>
#include <lights_pars_begin>
${COMUM}
varying vec3 vMundo; varying vec2 vP0; varying float vZ; varying vec4 vPr; uniform sampler2D tCop,uEsp,tEsp,tRas,tRasL; uniform vec4 uTam,uRas,uRasL; uniform mat4 uProjA; uniform float uExp; uniform vec3 uFundo; uniform float uTinta; uniform vec2 uRip; uniform vec4 uDes,uMira,uMiraF;
#include <shadowmap_pars_fragment>
float montes(vec2 q, float ld){ return textureLod(uEsp,q*.24,ld).g*.58+textureLod(uEsp,mat2(.6,.8,-.8,.6)*q*.66,ld+1.46).r*.42; }
vec4 cop(vec2 u){ return textureLod(tCop,clamp(u,vec2(.001),vec2(.999)),0.); }
vec4 reflexo(vec3 pv, vec3 rv, float jt){ // procura na imagem o que o raio refletido encontra
 #if SSR > 0
  float passo=max(.18,-pv.z*.035); vec3 p=pv+rv*passo*(.3+jt), a=pv; bool ant=true; for(int i=0;i<SSR;i++){ vec4 q=uProjA*vec4(p,1.); if(q.w<=0.) break; vec2 u=q.xy/q.w*.5+.5; if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))) break; float z=cop(u).a, dz=-p.z-z;
    if(dz>0.){ if(ant&&z<900.){ vec3 lo=a, hi=p; float df=dz; for(int j=0;j<5;j++){ vec3 md=(lo+hi)*.5; vec4 k=uProjA*vec4(md,1.); vec2 uu=k.xy/k.w*.5+.5; float d=-md.z-cop(uu).a; if(d>0.){ hi=md; u=uu; df=d; } else lo=md; } if(df<.22+passo*.16){ vec2 b=smoothstep(vec2(0.),vec2(.07,.10),u)*smoothstep(vec2(1.),vec2(.93,.90),u); return vec4(cop(u).rgb,b.x*b.y*(1.-float(i)/float(SSR)*.6)); } } ant=false; } else ant=true; a=p; passo*=1.24; p+=rv*passo; }
 #endif
  return vec4(0.); }
void main(){
  vec3 V=cameraPosition-vMundo; float dist=length(V); V/=dist; bool baixo=!gl_FrontFacing; vec2 p=vP0; vec4 m=mundoEm(p); vec3 cy,ch,f=forcaOndas(m,p),fn=funil(p); cresce(m,cy,ch); cy*=fn.y; ch*=fn.y; float dep=uMare-m.r, lg=doce(m); vec3 aK=mix(uAgK,vec3(.36,.13,.24),lg);
  // contorno do navio
  vec3 lc; float dc=9.; if(uCascoOn>.5){ dc=casco(vMundo,lc); if(dc<-.05) discard; }
  // inclinação da superfície somando as ondas
  float jt=interleavedGradientNoise(gl_FragCoord.xy); vec4 s0=texture2D(tS0,p/L0), s1=texture2D(tS1,p/L1); float px=dist*uTam.w*1.1/max(abs(V.y),.05), kd=smoothstep(150.,360.,dist), n0=max(log2(px*${(N / CASC[0].L).toFixed(4)}),0.), n1=max(log2(px*${(N / CASC[1].L).toFixed(4)}),0.); if(kd>0.){ s0=mix(s0,textureLod(tS0,p/L0,n0),kd); s1=mix(s1,textureLod(tS1,p/L1,n1),kd); } vec2 S=s0.xy/max(1.+s0.zw*f.x*ch.x,vec2(.45))*f.x*cy.x+s1.xy/max(1.+s1.zw*f.y*ch.y,vec2(.5))*f.y*cy.y; // longe, a nitidez da onda sai da distância (as inclinações entre pontos vizinhos enganam e viram pontinhos)
 
  ${C3 ? 'vec4 s2=texture2D(tS2,p/L2); float mi=smoothstep(26.,4.,dist); S+=s2.xy/max(1.+s2.zw*f.z*ch.z,vec2(.6))*f.z*cy.z*(1.-kd); if(mi>0.) S+=texture2D(tS2,(mat2(.8,.6,-.6,.8)*p+uT*vec2(.10,.07))/1.61+uRip).xy*.55*mi*f.z;' : 'float mi=smoothstep(26.,4.,dist); S+=texture2D(tS1,(mat2(.8,.6,-.6,.8)*p+uT*vec2(.16,.1))/3.9+uRip).xy*.75*f.z*(1.-kd);'}
  float qk=clamp((uMarF.x-1.)/1.95,0.,1.)*m.a*fn.y, hn=0., tw=0.; { vec3 vg=vagas(p,m.a*m.a*smoothstep(5.,18.,dep)*fn.y); vec2 Sg=S+vg.xy; S+=vg.xy; hn=(vMundo.y-uMare-fn.x)/(.40*cy.x+1.55*qk*qk+.05); tw=-dot(Sg,V.xz/max(length(V.xz),.05)); } // hn: altura da crista; tw: quanto a ladeira da onda está virada para quem olha
  if(fn.z>0.){ float e=.35; S+=vec2(funil(p+vec2(e,0.)).x-fn.x,funil(p+vec2(0.,e)).x-fn.x)/e; }
  if(uTemp.x>.01&&dist<36.) S+=pingos(p,uTemp.x)*.40*smoothstep(36.,12.,dist);
  vec4 o=vPr; if(m.g<25.&&dist<700.){ float kp=smoothstep(700.,350.,dist); ${Q.nome === 'leve' ? 'if(m.r>-.45) o=ondaPraia(p,m); vec3 X=dFdx(vMundo), Y=dFdy(vMundo); vec3 nf=cross(X,Y); if(nf.y<0.) nf=-nf; vec2 sf=-nf.xz/max(nf.y,1e-4); S+=clamp(sf,-1.2,1.2)*smoothstep(24.,8.,m.g)*.6*kp;' : 'float e=mix(.10,.5,smoothstep(10.,60.,dist)); o=ondaPraia(p,m); float hx=ondaPraia(p+vec2(e,0.),mundoEm(p+vec2(e,0.))).x, hz=ondaPraia(p+vec2(0.,e),mundoEm(p+vec2(0.,e))).x; S+=clamp(vec2(hx-o.x,hz-o.x)/e,-1.3,1.3)*kp;'} }
  float esp=uMare+o.x-m.r; vec2 ru=(vP0-uRas.xy)/uRas.z+.5; vec4 ras=vec4(0.); if(all(greaterThan(ru,vec2(.01)))&&all(lessThan(ru,vec2(.99)))) ras=texture2D(tRas,ru);
  if(ras.g>.01){ vec2 e2=vec2(1./512.,0.); S+=vec2(texture2D(tRas,ru+e2).g-texture2D(tRas,ru-e2).g,texture2D(tRas,ru+e2.yx).g-texture2D(tRas,ru-e2.yx).g)*.55; }
  { vec2 rl=(vP0-uRasL.xy)/uRasL.z+.5; if(all(greaterThan(rl,vec2(.01)))&&all(lessThan(rl,vec2(.99)))) ras.r=max(ras.r,texture2D(tRasL,rl).r*.86); } // esteira que os navios deixaram
  float va=${CASC[0].vs.toFixed(5)}*f.x*f.x*cy.x*cy.x*smoothstep(6.,45.,px)+${CASC[1].vs.toFixed(5)}*f.y*f.y*cy.y*cy.y*smoothstep(1.,9.,px)+${(C3 ? CASC[2].vs : .006).toFixed(5)}*f.z*cy.z*smoothstep(.12,1.6,px)+.0040*uTemp.x*smoothstep(8.,60.,dist); float sg=sqrt(va);
  vec3 N=normalize(vec3(-S.x,1.,-S.y)); 
  #ifdef USE_SHADOWMAP
  float som=sombraSol()*nuvemSombra(vMundo.xz);
  #else
  float som=nuvemSombra(vMundo.xz);
  #endif
  vec2 uv=gl_FragCoord.xy*uTam.zw; vec3 ceuC=ceuEm(vec3(.0,1.,.0),6.)+vec3(.72,.84,1.)*uTemp.w*.26; vec3 luzE=uSolCor*max(uSolDir.y,.02)*.3183; 
  if(baixo){ // olhando de dentro d'água para cima: janela para o céu no alto, espelho do fundo no resto
    N=-N; vec3 I=-V; if(dot(I,N)>-.02) N=normalize(N-I*(dot(I,N)+.03)); vec3 rf=refract(I,N,1.333); float tot=length(rf)<.01?1.:0.; float F=tot>.5?1.:mix(.02,1.,pow(1.-clamp(-dot(rf,N),0.,1.),5.)); vec2 of=(viewMatrix*vec4(N.x,0.,N.z,0.)).xy*.10; vec4 cf=cop(uv+of); vec3 fora=cf.rgb; if(tot<.5){ fora=mix(fora,ceuEm(rf,1.5),smoothstep(300.,900.,cf.a)*.8)+uSolCor*som*pow(max(dot(rf,uSolDir),0.),260.)*5.; }
    vec3 K=vec3(.150,.042,.030); vec3 Rb=reflect(I,N); Rb.y=min(Rb.y,-.05); float df=max(vMundo.y-m.r,.05)/-Rb.y; vec2 pf=p+Rb.xz*min(df,40.); vec4 mf=mundoEm(pf); float hf=max(uMare-mf.r,0.); vec3 luz=luzE*som+ceuC*.9; float ca=textureLod(uCaust,(pf+uSolDir.xz/max(uSolDir.y,.3)*hf)/7.3,2.).r; vec3 areia=vec3(.62,.55,.40)*mix(1.,.45,smoothstep(.5,.62,texture2D(uRuido,pf*.0113).g))*(luz*(.45+1.1*ca))*exp(-uAgK*hf*1.15); vec3 az=luz*vec3(.012,.13,.185)*exp(-K*hf*.5); vec3 Te=exp(-K*min(df,60.)*1.15); vec3 den=areia*Te+az*(1.-Te);
    vec3 cb=mix(fora,den,clamp(F,0.,1.)); float eb=smoothstep(.35,.8,texture2D(uEsp,p*.21).r)*clamp(o.y+ras.r,0.,1.); cb=mix(cb,(luzE*som+ceuC*.5)*.55,eb*.8); gl_FragColor=vec4(cb,1.); return; }
  if(dot(N,V)<.03) N=normalize(N+V*(.03-dot(N,V)+.02));
  float nv=max(dot(N,V),mix(.13,.001,smoothstep(8.,70.,dist))), cv=clamp(V.y,.0,1.);
  // fundo visto através da água
  float zs=cop(uv).a; vec2 of=(viewMatrix*vec4(N.x,0.,N.z,0.)).xy*clamp((zs-vZ)*.35,0.,1.)*vec2(uTam.y/uTam.x,1.)*.30/(1.+vZ*.10+vZ*vZ*.005); float z2=cop(uv+of).a; vec2 u2=uv+of; if(z2<vZ+.02){ u2=uv; z2=zs; } vec3 fun=cop(u2).rgb; float cam=max(z2-vZ,0.)*dist/vZ; vec3 Tr=exp(-aK*cam*.95); 
  vec3 irr=luzE*(.35+.65*som)+ceuC*1.05; vec3 prof=irr*mix(mix(uFundo,vec3(.0085,.031,.041),uTemp.z*.75),vec3(.0075,.030,.017),lg); prof+=irr*mix(vec3(.001,.030,.030),vec3(.005,.020,.009),lg)*exp(-max(dep,0.)*.16)*.8*(1.-uTinta);
  float alC=(vMundo.y-uMare-fn.x)/max(cy.x,1.), cri=clamp(alC+.10,0.,1.6); float ctr=pow(max(dot(normalize(vec3(uSolDir.x,.12,uSolDir.z)),-V),0.),3.); float dalto=1.-.90*smoothstep(.50,.90,cv)*smoothstep(12.,40.,dist); /* olhando do alto, a luz não atravessa a crista: o mar fundo fica escuro */ vec3 sss=uSolCor*som*vec3(.004,.105,.098)*(ctr*.75+.10)*cri*smoothstep(.0,.35,length(S)+.05)*.42*(1.-.95*uTinta); sss+=irr*vec3(.006,.118,.104)*qk*smoothstep(.55,2.1,hn)*smoothstep(-.12,.34,tw)*(1.-uTinta); sss*=dalto;
  vec3 den=fun*Tr+prof*(1.-Tr)+sss*(1.-Tr.r*.6); { float gro=dalto*(1.-.45*uTemp.z)*smoothstep(.12,.75,alC)*(1.-exp(-cam*.55)); den=mix(den,max(den,irr*vec3(.010,.125,.122)*(.55+.45*som)),gro*.85*(1.-uTinta)); } // o miolo da crista espalha a luz: nada fica preto ali dentro
  // onda chegando na praia: a claridade do céu atrás dela atravessa a crista fina e sai verde-água; embaixo, a areia clara devolve luz
  { float alt=vMundo.y-uMare; if(alt>-.14&&m.g<27.&&lg<.5&&dist<170.){ float u=faseOnda(p,m), ra=smoothstep(2.4,.45,dep), k=u/(u<0.?mix(.150,.040,ra):mix(.165,.205,ra)), pe=smoothstep(27.,17.,m.g)*smoothstep(170.,110.,dist), so=smoothstep(-.14,.16,alt)*pe, cr=smoothstep(.30,1.,exp(-k*k)); vec3 tras=ceuEm(normalize(vec3(-V.x,.15,-V.z)),5.), lo=tras*.60+irr*.40+uSolCor*som*ctr*.10; den=mix(den,max(den,lo*vec3(.022,.185,.180)*exp(-max(dep,0.)*.14)),so); den=mix(den,max(den,lo*vec3(.085,.44,.37)),so*cr); } }
  // reflexo do céu e das coisas
  float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5)); vec3 Rr=reflect(-V,N); Rr.y=abs(Rr.y)+sg*.35; Rr=normalize(Rr); vec3 re=ceuEm(Rr,clamp(sg*14.+4.*smoothstep(.55,.92,cv)*smoothstep(16.,60.,dist),0.,5.)); if(uTemp.w>.001) re+=vec3(.66,.78,1.)*uTemp.w*(.10+pow(max(dot(Rr,uRaio.xyz),0.),14.)*1.1);
  #if SSR > 0
  if(F>.03&&dist<260.){ vec4 r=reflexo((viewMatrix*vec4(vMundo,1.)).xyz,normalize((viewMatrix*vec4(normalize(mix(Rr,reflect(-V,vec3(0.,1.,0.)),.35)),0.)).xyz),jt); re=mix(re,min(r.rgb,vec3(8.)),r.a); }
  #endif
  // brilho do sol
  vec3 H=normalize(uSolDir+V); float ro=clamp(.055+sg*1.35+dist*.00022,.055,.42), a2=ro*ro*ro*ro, nh=max(dot(N,H),0.), dd=nh*nh*(a2-1.)+1.; float D=a2/(PI*dd*dd), vh=max(dot(V,H),0.); float spe=D*(.02+.98*pow(1.-vh,5.))*.25/max(max(nv,dot(N,uSolDir)),.12); den=mix(den,vec3(dot(den,vec3(.3,.5,.2)))*vec3(.80,1.,.99),.36*uTemp.z)*(1.-.24*uTemp.z); vec3 col=mix(den,re,F)+uSolCor*som*min(spe,26.)*smoothstep(0.,.05,uSolDir.y)*(1.-smoothstep(.45,.62,uTemp.z));
  if(qk>.05) col*=1.-smoothstep(.05,.8,qk)*(.46*smoothstep(-.06,.42,tw)-.20*smoothstep(.02,-.34,tw)); // mar grosso: a ladeira virada para nós escurece e as costas da onda clareiam
  float poco=uRed.w>0.?smoothstep(.6,15.,-fn.x):0.; if(poco>0.) col=mix(col,prof*.32+irr*vec3(.001,.012,.013),poco*.90)+irr*vec3(.003,.050,.047)*smoothstep(.4,2.5,-fn.x)*smoothstep(10.,3.,-fn.x)*(1.-uTinta); // o funil do redemoinho: a parede escurece para dentro
  // fogueira e lanternas refletidas
  for(int i=0;i<NLUZ;i++){ vec4 lp=uLuzP[i]; if(lp.w<=0.) continue; vec3 lv=lp.xyz-vMundo; float d2=dot(lv,lv); if(d2<lp.w*lp.w*9.){ vec3 l=lv/sqrt(d2), h=normalize(l+V); float n2=max(dot(N,h),0.), q=n2*n2*(a2*3.-1.)+1.; col+=uLuzC[i]/(d2+.5)*a2*3./(PI*q*q)*.045; } }
  // espuma
  vec2 ef=texture2D(tEsp,p/L0).rr; ef.y=texture2D(tEsp,p/L1).g; if(kd>0.) ef=mix(ef,vec2(textureLod(tEsp,p/L0,n0).r,textureLod(tEsp,p/L1,n1).g),kd); float mar=ef.x*f.x*smoothstep(.55,1.,f.x)*.95+ef.y*f.y*f.x*.42; float con=0.; { float dz=max(zs-vZ,0.)*dist/vZ*max(sqrt(1.-cv*cv),cv*.55); float nn=texture2D(uRuido,p*.23+uT*vec2(.02,-.015)).r; float pul=.5+.5*sin(uT*1.1+nn*9.+p.x*.6); con=smoothstep(.16+.20*pul+.22*nn,.02,dz)*smoothstep(-.02,.10,dep)*step(.35,esp+.2)*.80*smoothstep(900.,300.,dist); if(m.r>-.35) con*=smoothstep(-.02,-.35,m.r); con*=1.-.92*lg; mar*=1.-lg; }
  { float tv=uMarF.x-1.; if(tv>.3){ vec2 q=vec2(dot(p,uVento.xy),dot(p,vec2(-uVento.y,uVento.x))); float n=texture2D(uRuido,vec2(q.x*.0065-uT*.010,q.y*.085)).r*.6+texture2D(uRuido,vec2(q.x*.019-uT*.026,q.y*.23)).g*.4; mar=max(mar,smoothstep(.55,.74,n)*.46*smoothstep(.3,1.9,tv)*f.x*(1.-lg)); } } // o vento forte risca o mar de espuma
  if(qk>.2){ float n=texture2D(uRuido,p*.0125-uVento.xy*uT*.012).r*.62+texture2D(uRuido,p*.047-uVento.xy*uT*.03).g*.38, fr=smoothstep(.12,-.16,dot(S,uVento.xy)); mar=max(mar,smoothstep(1.02,1.72,hn+(n-.5)*3.0)*mix(.40,1.,fr)*smoothstep(.2,.75,qk)*(1.-lg)); } // as cristas altas quebram em alto-mar
  mar=max(mar,espFunil(p));
  float hu=0.; if(dc<3.){ float n1=texture2D(uRuido,lc.zx*.09+vec2(uT*.05,0.)).r; hu=smoothstep(.55+n1*.7,.0,dc)*.75; }
  // espuma grossa da onda quebrando: montinhos que andam junto com a onda, com luz e sombra
  float grs=smoothstep(.42,.95,o.y)*smoothstep(80.,34.,dist), hGr=1.; vec2 nGr=vec2(0.); if(grs>.01){ vec2 gT=vec2(mundoEm(p+vec2(1.,0.)).g-m.g,mundoEm(p+vec2(0.,1.)).g-m.g), q=p+gT/max(dot(gT,gT),.09)*PP*faseOnda(p,m); float ld=max(log2(max(px,.0003)*TAMESP*.24),0.), e=max(.035,px*1.5); hGr=montes(q,ld); nGr=vec2(hGr-montes(q+vec2(e,0.),ld),hGr-montes(q+vec2(0.,e),ld))/e*.115; }
  float cob=clamp(max(max(min(o.y*1.05,.965),mar),max(con,max(hu,ras.r))),0.,1.); vec3 te=texture2D(uEsp,p*.115+uDes.xy+S*.05).rgb, t2=texture2D(uEsp,mat2(.8,.6,-.6,.8)*p*.31+uDes.zw-uT*.006).rgb; float ren=mix(te.r,t2.r,.42), den2=mix(te.g,t2.g,.5); float li=mix(ren,den2,smoothstep(.45,.9,cob)); float es=smoothstep(1.-cob,1.-cob+.26,li+.06)*smoothstep(.0,.06,cob); float fino=mix(1.,.62,smoothstep(30.,220.,dist)); es=mix(es,smoothstep(.10,.42,hGr+(o.y-.9)*1.1),grs); es=mix(es,cob*.9,smoothstep(60.,420.,dist))*fino; 
  vec3 Nf=normalize(vec3(-S.x*.7,1.,-S.y*.7)+vec3(t2.b-.5,0.,te.b-.5)*.5+vec3(nGr.x,0.,nGr.y)*grs); vec3 cz=ceuC*.72+ceuEm(normalize(vec3(uSolDir.x,.30,uSolDir.z)),6.)*.28; cz=mix(cz,vec3(dot(cz,vec3(.3,.5,.2))),.45); float sf=mix(max(dot(Nf,uSolDir),0.),.5+.5*dot(Nf,uSolDir),.20*smoothstep(0.,.08,uSolDir.y)); vec3 ce=(uSolCor*som*sf*.3183+cz*.95+vec3(.015,.02,.025)*luzE)*mix(vec3(.70,.80,.82),vec3(.93,.95,.95),es)*(.78+.30*t2.g); ce*=mix(vec3(1.),mix(vec3(.40,.57,.62),vec3(.90,.91,.91),smoothstep(.12,.80,hGr)),grs); ce*=1.-.55*poco; for(int i=0;i<NLUZ;i++){ vec4 lp=uLuzP[i]; if(lp.w<=0.) continue; vec3 lv=lp.xyz-vMundo; float d2=dot(lv,lv); if(d2<lp.w*lp.w) ce+=uLuzC[i]/(d2+.3)*max(lv.y/sqrt(d2),0.)*.25*pow(1.-d2/(lp.w*lp.w),2.); }
  col=mix(col,ce,es); col=mix(col,col*.9+prof*.6+irr*vec3(.01,.045,.045),cob*(1.-es)*.32*smoothstep(.2,.9,cob));
  if(uTemp.x>.01) col=mix(col,ceuC*.50+luzE*.12,.07*uTemp.x*smoothstep(6.,55.,dist)*(1.-es)); // a chuva açoita a água e embaça o espelho
  // a beirada some na areia molhada (ali quem pinta é a própria areia)
  float al=smoothstep(.012,.085,esp); if(m.r>-.6){ float roi=.034*(1.-li)+.022*texture2D(uRuido,p*.41).r; col=mix(cop(uv).rgb,col,max(al,es*smoothstep(.002,.020,esp-roi*smoothstep(-.35,-.05,m.r)))); }
  if(uMiraF.x+uMiraF.y>.01){ vec2 q=vMundo.xz-uMira.xy; float mc=cos(uMira.z), ms=sin(uMira.z); q=vec2(q.x*mc-q.y*ms,q.x*ms+q.y*mc); float fo=q.x>0.?uMiraF.x:uMiraF.y, qt=q.x>0.?uMiraF.z:uMiraF.w, mr=length(q); if(fo>.01&&mr>uMira.w+3.&&mr<224.){ // o leque de tiro dos canhões, riscado em cima das ondas
    float az=abs(atan(q.y,abs(q.x))), lar=max(.34,dist*.0021), bo=smoothstep(lar,lar*.35,abs(az-.42)*mr)*step(mr,216.); float ra=0.; for(int i=0;i<3;i++){ float R=i==0?70.:i==1?140.:215.; ra=max(ra,smoothstep(lar,lar*.35,abs(mr-R))*(i==2?1.:step(.45,fract(az*mr/7.))*.75)); } ra*=step(az,.42); float me=(1.-smoothstep(.36,.42,az))*smoothstep(uMira.w+3.,24.,mr)*smoothstep(224.,90.,mr);
    float al=clamp((max(bo,ra)*.80+me*(.055+.10*qt))*fo,0.,.9); vec3 cm=mix(vec3(1.,.80,.46),vec3(1.,.30,.10),qt)*(.26*dot(irr,vec3(.33))+.10); col=mix(col,cm,al*smoothstep(uMira.w+3.,uMira.w+12.,mr)); } }
  col=neblina(col,vMundo); gl_FragColor=vec4(col,1.); }`;
let mar = null;
export async function carregaAgua() {
  const im = await imagem('ruido.webp'); rn = im.width; RU = pixels(im); UA.uEsp.value = CH.uEspT.value = await textura('espuma.webp', { max: Q.nome === 'leve' ? 512 : 1024 });
  const un = Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.lights), UA), mt = new THREE.ShaderMaterial({ uniforms: un, lights: true, side: THREE.DoubleSide, defines: { SSR: Q.ssr | 0 }, vertexShader: VERT, fragmentShader: FRAG.replace(/NLUZ/g, 'NLUZ_') .replace(/NLUZ_/g, String(U.uLuzP.value.length)) }); mt.onBeforeCompile = () => {}; mar = new THREE.Group(); for (const fu of [false, true]) { const q = new THREE.Mesh(grade(fu), mt); q.frustumCulled = false; q.receiveShadow = true; mar.add(q); } cenaAgua.add(mar); cenaAgua.children.push(...SOL.luzes); // as mesmas luzes (e sombras) da cena sólida
  // a cena da água precisa das mesmas luzes para ter as sombras
}
/** a ilha em uso trocou: a origem andou (dx, dz) metros. A espuma das cristas anda junto; a da praia começa de novo */
const mAnda = passe('uniform sampler2D tA; uniform vec4 uD; void main(){ gl_FragColor=vec4(texture2D(tA,vUv+uD.xy).r,texture2D(tA,vUv+uD.zw).g,0.,1.); }', { tA: { value: null }, uD: { value: V4() } });
export function deslocaAgua(dx, dz) { // dx, dz: quanto as posições mudaram (o que estava em p agora está em p + d)
  const a = CASC[0].L, b = CASC[1].L, v = R.getRenderTarget(); mAnda.uniforms.tA.value = eA.texture; mAnda.uniforms.uD.value.set(-dx / a, -dz / a, -dx / b, -dz / b); roda(mAnda, eB); [eA, eB] = [eB, eA]; R.setRenderTarget(v); RASTRO.c.x += dx; RASTRO.c.y += dz; RASTRO.foco.x += dx; RASTRO.foco.y += dz; RASTRO_L.x += dx; RASTRO_L.y += dz; carimbos.length = carL.length = 0; pIni = true; acertaOrigem();
}
export const MARE = { amp: .34, per: 270, v: null };
export function atualizaAgua(dt, primeira) {
  const t = U.uT.value; U.uMare.value = MARE.v !== null ? MARE.v : MARE.amp * Math.sin(t * 6.28318 / MARE.per + .5);
  const alvo = R.getRenderTarget(), ox = U.uOrig.value.x, oz = U.uOrig.value.y; CASC.forEach((c, i) => { // ox, oz: a onda é do mundo, não da ilha: assim ela continua igual quando a ilha em uso troca
    c.w.forEach((w, k) => { w.f = (w.f0 - w.om * t + w.kx * ox + w.kz * oz) % 6.283185307; c.uni.uW.value[k].set(w.kx, w.kz, w.a, w.f); }); if (i < 2) ativos[i] = ativos[i] || c.w.filter((w) => w.a > c.rms * .03); mSim.uniforms.uW.value = c.uni.uW.value; mSim.uniforms.uL.value = c.L; mSim.uniforms.uCh.value = c.chop; mSim.uniformsNeedUpdate = true; roda(mSim, c.rt); });
  mEsp.uniforms.tA.value = eA.texture; mEsp.uniforms.uDec.value = Math.exp(-dt / (2.1 + 1.6 * TEMPO.mar)); roda(mEsp, eB); [eA, eB] = [eB, eA]; UA.tEsp.value = eA.texture;
  R.setRenderTarget(rtCa); R.setClearColor(0, 1); R.clear(true, false, false); R.render(cCa, cCam);
  mPraia.uniforms.tA.value = pA.texture; mPraia.uniforms.uDt.value = dt; mPraia.uniforms.uIni.value = pIni ? 1 : 0; roda(mPraia, pB); [pA, pB] = [pB, pA]; CH.tPraia.value = pA.texture; CH.uPraia.value = 1; pIni = false;
  { const s = TR / NR, nx = Math.round(RASTRO.foco.x / s) * s, nz = Math.round(RASTRO.foco.y / s) * s; mRas.uniforms.uC.value.copy(RASTRO.c); RASTRO.c.set(nx, nz, TR, 0); mRas.uniforms.uCn.value.copy(RASTRO.c); mRas.uniforms.tA.value = rA.texture; mRas.uniforms.uDt.value = dt; carimbos.forEach((c, i) => { uCar[i].set(c[0], c[1], c[2], c[3]); uCarB[i].set(Math.cos(c[4]), Math.sin(c[4]), c[5], c[6]); }); mRas.uniforms.uNc.value = carimbos.length; carimbos.length = 0; roda(mRas, rB); [rA, rB] = [rB, rA]; UA.tRas.value = rA.texture; rastroLonge(dt); }
  R.setRenderTarget(alvo); UA.tCop.value = T.copia && T.copia.texture; if (!RU) return;
  // a câmera está dentro d'água? (linha d'água na lente)
  const cp = camera.position, hc = cp.y < 4 + 7 * TEMPO.mar ? Math.max(-24, marEm(cp)) : -9, dentro = cp.y - hc; P.uSubV.value = dentro < .5 && chao(cp.x, cp.z) < hc ? 1 : 0; if (P.uSubV.value) { const n = normalMar(cp.x, cp.z, .3); P.uLinha.value.set(n.x, n.y, n.z, n.x * cp.x + n.y * hc + n.z * cp.z); } U.uSubm.value = P.uSubV.value && dentro < 0 ? 1 : 0;
}
