// As ilhas vistas de longe: uma malha simples por ilha (duas, conforme a distância) e as árvores como figuras planas.
// Tudo combina com a versão de perto (mesmas cores e manchas), para a troca não aparecer.
import { THREE, U, V4, Q, R, cena, remenda, dados } from './nucleo.js';
import { MeshoptDecoder } from 'extras';
import { PALETAS, corMato, GLSL_VUL } from './ilha.js';
import { ESP, especies, ARV_PERTO } from './mata.js';
const QUEDA = 1.1e-6; // a curva do mundo: a mesma conta da superfície do mar
export const b64 = (s) => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };
/** abre um pedaço de malha guardado: [vértices, índices, dados dos vértices, dados dos índices] */
export function abreMalha([nv, ni, v, x], passo) { const a = new Uint8Array(nv * passo), t = nv > 65535 ? 4 : 2, i = t === 4 ? new Uint32Array(ni) : new Uint16Array(ni); MeshoptDecoder.decodeVertexBuffer(a, nv, passo, b64(v)); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(i.buffer), ni, t, b64(x)); return { nv, a, i }; }

// ---------------------------------------------------------------- a malha de longe
const FRAG = /* glsl */`
varying vec2 vLoc; varying vec3 vCo; uniform vec3 kA,kR,kV; uniform vec2 kS; uniform vec4 kU; uniform float uSome; float lgS;
` + GLSL_VUL + /* glsl */`
vec3 tingeL(vec3 c, vec3 t, float s){ return mix(c,vec3(dot(c,vec3(.3,.6,.1))),s)*t; }
vec3 corLonge(vec3 P, vec3 N){ // as mesmas manchas do chão e da rocha de perto, com a cor média de cada foto
  vec2 p=vLoc; vec4 r1=texture2D(uRuido,p*.0113), r2=texture2D(uRuido,p*.071); float h=P.y, prof=uMare-h;
  vec3 c=vec3(.761,.626,.408)*mix(.86,1.10,smoothstep(.2,.8,r1.r))*mix(.94,1.05,r2.g); c=mix(c,c*vec3(1.05,.97,.90),smoothstep(.5,.8,r1.b)*.6);
  float coral=smoothstep(.50,.68,r1.g*.55+r2.r*.45)*smoothstep(.9,2.2,prof); c=mix(c,vec3(.545,.428,.266)*mix(vec3(1.),vec3(.72,.80,.62),r2.b),smoothstep(.3,.7,coral)); c=tingeL(c,kA,kS.x);
  vec3 Pv=vec3(p.x,h,p.y); float qz=kU.x>0.?queimado(Pv,r1,r2,kU):0.; if(qz>0.) c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*mix(vec3(.40,.375,.37),vec3(.52,.30,.22),smoothstep(.55,.72,r2.b*.6+r1.r*.4)*.6),qz*step(.5,kA.r)+qz*step(kA.r,.5)*.35);
  float prado=smoothstep(.50,.60,r1.b*.6+r2.g*.4)*smoothstep(1.0,2.4,prof)*(1.-coral)*smoothstep(26.,9.,prof); c=mix(c,vec3(.050,.085,.040),prado*.80); c=mix(c,c*vec3(.62,.66,.56),smoothstep(3.,9.,prof)*.75); c=mix(c,c*vec3(.50,.55,.46),coral*.55);
  float w=smoothstep(.30,.72,vCo.b*(1.-qz)+(r2.g-.5)*.4), fo=smoothstep(.30,.72,r2.g*.45+r1.b*.35+.1); vec3 cm=mix(vec3(.089,.098,.025),vec3(.065,.054,.022),fo*.85)*mix(vec3(.74,.80,.66),vec3(1.12,1.16,.92),r1.r)*kV; c=mix(c,cm,w);
  c*=mix(vec3(1.),mix(vec3(.60,.555,.50),vec3(.50,.455,.41),r2.g),smoothstep(uMare+.36,uMare+.20,h)*(1.-w)*smoothstep(1.2,-.1,prof)); lgS=mix(.84,.66,w*r2.r);
  float ro=smoothstep(.35,.65,vCo.g); if(ro>.01){ vec4 q2=texture2D(uRuido,(p+h*.7)*.09); float y0=h+2.*(texture2D(uRuido,vec2(p.x+p.y,h*.6)*.021).g-.5);
    vec3 k=vec3(.499,.399,.258)*mix(vec3(.80,.77,.74),vec3(1.18,1.12,1.02),smoothstep(.3,.7,texture2D(uRuido,vec2(.37,y0*.055)).g)); k=mix(k,k*vec3(1.10,.94,.76),smoothstep(.52,.72,texture2D(uRuido,vec2(.81,y0*.17)).r)*.55);
    k*=mix(1.,.62,smoothstep(.54,.70,texture2D(uRuido,vec2((p.x+p.y)*.11,h*.012)).g)*smoothstep(.75,.25,abs(N.y))*.8); k=tingeL(k,kR,kS.y); if(kU.x>0.) k=basalto(k,Pv,r1,q2,kU);
    float topo=smoothstep(.52,.80,N.y+(q2.g-.5)*.34)*smoothstep(3.2,5.2,h+1.5*(q2.r-.5))*(1.-qz); k=mix(k,vec3(.089,.098,.025)*mix(vec3(.70,.76,.62),vec3(1.02,1.06,.84),q2.r)*kV,topo);
    k=mix(k,k*vec3(.60,.70,.42),smoothstep(.56,.74,q2.r)*smoothstep(-.1,.45,N.y)*smoothstep(2.4,5.,h)*.75*(1.-qz)); float ar=smoothstep(.62,.86,N.y)*smoothstep(1.9,1.0,h+.7*(q2.g-.5)); k=mix(k,tingeL(vec3(.745,.61,.40),kA,kS.x),ar);
    k=mix(k,k*vec3(.40,.44,.34),smoothstep(uMare+.95+.5*(q2.r-.5),uMare+.15,h)*(1.-ar)*.85); c=mix(c,k,ro); lgS=mix(lgS,.79,ro); }
  return c; }
`;
const GEO = {}; let LONGE = null;
function geometria(molde, l) { // as posições vêm em inteiros (1/128 m; na principal, que é maior, 1/64 m a partir do meio dela); quem acerta o tamanho é a matriz da malha
  const k = molde + l; if (GEO[k]) return GEO[k]; const { nv, a, i } = abreMalha(LONGE[molde][l], 12), s = new Int16Array(a.buffer), p = new Int16Array(nv * 4), c = new Uint8Array(nv * 4), n = new Int8Array(nv * 4), g = new THREE.BufferGeometry();
  for (let q = 0; q < nv; q++) { const o = q * 4, b = q * 12; p[o] = s[q * 6]; p[o + 1] = s[q * 6 + 1]; p[o + 2] = s[q * 6 + 2]; c[o] = a[b + 6]; c[o + 1] = a[b + 7]; c[o + 2] = a[b + 8]; n[o] = a[b + 9]; n[o + 1] = a[b + 10]; n[o + 2] = a[b + 11]; }
  const at = (d, w) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(d, 4), 3, 0, w); g.setAttribute('position', at(p, false)); g.setAttribute('normal', at(n, true)); g.setAttribute('aCo', at(c, true)); g.setIndex(new THREE.BufferAttribute(i, 1)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.05; return (GEO[k] = g);
}
function material(q) {
  const P = PALETAS[q.c], u = q.u = { kA: { value: new THREE.Vector3(...P.a) }, kR: { value: new THREE.Vector3(...P.r) }, kV: { value: new THREE.Vector3(...corMato(q.c, q.v)) }, kS: { value: new THREE.Vector2(...P.s) }, kU: { value: q.m === 'vulcao' ? V4(1, 30, 22.5 * q.s, 54 * q.s) : V4(0, 30, 22, 54) }, uSome: { value: 0 }, uEscY: { value: q.s / (q.F.esc || 128) }, uMeio: { value: new THREE.Vector2(q.ox, q.oz) } };
  const m = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  return remenda(m, 'longe', (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aCo; varying vec3 vCo; varying vec2 vLoc; uniform float uEscY; uniform vec2 uMeio;').replace('#include <begin_vertex>', `vec3 transformed=position; vec3 m0=(modelMatrix*vec4(transformed,1.)).xyz; vLoc=m0.xz-modelMatrix[3].xz+uMeio; vCo=aCo; { vec2 d=m0.xz-cameraPosition.xz; transformed.y-=dot(d,d)*${QUEDA}/uEscY; }`).replace('#include <fog_vertex>', 'vMundo=m0;');
    s.fragmentShader = '#define SEM_MOLHADO\n#define LUZ_EXTRA luzSol*=mix(.35,1.,smoothstep(.15,.75,vCo.r));\n' + s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + FRAG).replace('#include <map_fragment>', 'if(uSome>.004&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<uSome) discard; vec3 nW=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz); diffuseColor.rgb=corLonge(vMundo,nW);').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vCo.r*lgS; reflectedLight.indirectSpecular*=vCo.r*.25;'); });
}
export async function carregaLonge() { await MeshoptDecoder.ready; LONGE = await dados('ilhas_longe'); }
/** prepara a ilha q (da lista do mundo) para ser vista de longe */
export function criaLonge(q) {
  q.lo = new THREE.Group(); q.mat = material(q); q.mal = [0, 1].map((l) => { const m = new THREE.Mesh(geometria(q.m, l), q.mat), k = q.s / (q.F.esc || 128); m.scale.set(k * (q.e ? -1 : 1), k, k); m.position.set(q.ox, 0, q.oz); m.updateMatrix(); m.matrixAutoUpdate = false; m.name = 'longe_' + q.m; q.lo.add(m); return m; }); q.lo.rotation.y = q.g; q.lo.matrixAutoUpdate = false; cena.add(q.lo);
}

// ---------------------------------------------------------------- as árvores de longe: figuras planas que olham para a câmera
const TILE = { leve: 128, media: 192, alta: 256, ultra: 256 }[Q.nome], VI = 4, MARG = .92; let quem = [], tFig = null, tFigN = null, matFig = null, geoFig = null, DIM = [];
/** fotografa cada árvore de quatro lados: cor e relevo */
export function fotografaArvores() {
  quem = especies.filter((e) => e.arvore).map((e) => e.nome); const n = quem.length, W = TILE * VI, HH = TILE * n, X = HH * 2 > R.capabilities.maxTextureSize ? 1 : 2, alvo = (w, h, mip) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: !mip, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, 0, -60, 60), sc = new THREE.Scene(), v0 = R.getRenderTarget(), cc = R.getClearColor(new THREE.Color()).clone(), ca = R.getClearAlpha(), som = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false;
  const mats = [0, 1].map((modo) => (m) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: m.map }, a: { value: m.alphaMap }, k: { value: m.userData.cor || 1 } }, vertexColors: true, vertexShader: 'varying vec2 vU; varying vec3 vC,vN; void main(){ vU=uv; vC=color.rgb; vN=normalize((viewMatrix*vec4(normal,0.)).xyz); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D t,a; uniform float k; varying vec2 vU; varying vec3 vC,vN; void main(){ ${m.alphaMap ? 'if(texture2D(a,vU).g<.36) discard;' : ''} ${modo ? 'gl_FragColor=vec4(normalize(vN)*.5+.5,1.);' : 'gl_FragColor=vec4(sqrt(min(texture2D(t,vU).rgb*vC*k*.5,vec3(1.))),1.);'} }` }));
  DIM = quem.map((nome) => { let r = 0, y0 = 0, y1 = 0; for (const p of ESP[nome].partes) { const P = p.geo[0].attributes.position; for (let i = 0; i < P.count; i++) { r = Math.max(r, Math.abs(P.getX(i)), Math.abs(P.getZ(i))); y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); } } return V4(r, Math.max(y0, -.4), y1, 0); });
  const reduz = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, e: { value: new THREE.Vector2(.25 / W, .25 / HH) } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D t; uniform vec2 e; varying vec2 vU; void main(){ gl_FragColor=(texture2D(t,vU+e)+texture2D(t,vU-e)+texture2D(t,vU+vec2(e.x,-e.y))+texture2D(t,vU+vec2(-e.x,e.y)))*.25; }' }), scR = new THREE.Scene(), tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), reduz); tri.frustumCulled = false; scR.add(tri);
  const fim = [0, 1].map((modo) => { const g = alvo(W * X, HH * X, false), f = alvo(W, HH, true); R.setRenderTarget(g); R.setClearColor(0, 0); R.clear(true, true, false);
    quem.forEach((nome, j) => { const D = DIM[j], lx = D.x / MARG, ly = (D.z - D.y) / MARG, cy = (D.y + D.z) / 2; while (sc.children.length) sc.remove(sc.children[0]); const feitos = []; for (const p of ESP[nome].partes) { const mt = mats[modo](p.mat); feitos.push(mt); const q = new THREE.Mesh(p.geo[0], mt); q.frustumCulled = false; sc.add(q); }
      cam.left = -lx; cam.right = lx; cam.top = ly / 2; cam.bottom = -ly / 2; cam.updateProjectionMatrix(); for (let k = 0; k < VI; k++) { const f1 = k * Math.PI / 2; cam.position.set(0, cy, 0); cam.up.set(0, 1, 0); cam.lookAt(-Math.sin(f1), cy, -Math.cos(f1)); cam.updateMatrixWorld(true); g.viewport.set(k * TILE * X, j * TILE * X, TILE * X, TILE * X); g.scissor.copy(g.viewport); g.scissorTest = true; R.setRenderTarget(g); R.render(sc, cam); } for (const m of feitos) m.dispose(); });
    g.scissorTest = false; g.viewport.set(0, 0, W * X, HH * X); reduz.uniforms.t.value = g.texture; R.setRenderTarget(f); R.setClearColor(0, 0); R.clear(true, false, false); R.render(scR, cam); g.dispose(); return f.texture; });
  [tFig, tFigN] = fim; reduz.dispose(); R.setRenderTarget(v0); R.setClearColor(cc, ca); R.shadowMap.needsUpdate = som;
  geoFig = new THREE.BufferGeometry(); geoFig.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); geoFig.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); geoFig.setIndex([0, 1, 2, 0, 2, 3]);
}
function materialFigura(u) {
  const n = quem.length, m = new THREE.MeshStandardMaterial({ roughness: .62, metalness: 0, side: THREE.DoubleSide });
  return remenda(m, 'figura', (s) => { Object.assign(s.uniforms, { tFig: { value: tFig }, tFigN: { value: tFigN }, uDim: { value: DIM } }, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 iP; attribute vec2 iQ; uniform vec4 uDim[${n}]; uniform vec2 uFig; varying vec2 vFu; varying vec3 vR,vF,vTin; varying float vAl;`).replace('#include <begin_vertex>', `vec3 o=(modelMatrix*vec4(iP.xyz,1.)).xyz; vec3 cd=cameraPosition-o; float dh=max(length(cd.xz),.01); vec2 d2=cd.xz/dh; int es=int(iQ.x+.5); vec4 D=uDim[es]; vR=vec3(d2.y,0.,-d2.x); vF=vec3(d2.x,0.,d2.y); vAl=position.y;
      float vis=step(uFig.x,length(cd)); vec3 q=o+(vR*position.x*D.x+vec3(0.,D.y+(D.z-D.y)*position.y,0.))*iP.w*vis; float k=mod(floor((atan(d2.x,d2.y)-iQ.y)/1.5707963+.5),4.); vFu=vec2((k+.5+position.x*.5*${MARG})/4.,(iQ.x+.5+(position.y-.5)*${MARG})/${n}.);
      float hs=fract(sin(dot(iP.xz,vec2(12.9898,78.233)))*43758.5453); vTin=mix(vec3(.80,.90,.78),vec3(1.14,1.08,.90),hs)*mix(.88,1.10,fract(hs*7.13)); vec3 m0=q; q.y-=dh*dh*${QUEDA}*uFig.y; vec3 transformed=q-modelMatrix[3].xyz;`).replace('#include <fog_vertex>', 'vMundo=m0;');
    s.fragmentShader = '#define SEM_MOLHADO\n#define TRANSLUZ .5\n#define LUZ_EXTRA luzSol*=mix(.5,1.,vAl);\n' + s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tFig,tFigN; uniform float uSome; varying vec2 vFu; varying vec3 vR,vF,vTin; varying float vAl; float fgL;')
      .replace('#include <map_fragment>', `{ vec2 z=vec2(${TILE * VI}.,${TILE * n}.); vec2 a=dFdx(vFu)*z,b=dFdy(vFu)*z; fgL=clamp(.5*log2(max(max(dot(a,a),dot(b,b)),1e-6)),0.,4.); float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(ig<uSome) discard; vec4 t=textureLod(tFig,vFu,fgL); if(t.a<mix(.22,.52,fract(ig*7.3))) discard; vec3 c=t.rgb/max(t.a,.05); diffuseColor.rgb=c*c*2.*vTin; }`)
      .replace('#include <normal_fragment_maps>', 'vec3 fn=textureLod(tFigN,vFu,fgL).xyz/max(textureLod(tFig,vFu,fgL).a,.05)*2.-1.; normal=normalize((viewMatrix*vec4(vR*fn.x+vec3(0.,fn.y,0.)+vF*fn.z,0.)).xyz);').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=mix(.55,1.,vAl); reflectedLight.indirectSpecular*=.12; reflectedLight.directSpecular*=.5;'); });
}
/** as árvores da ilha q como figuras. arv = [{ e: espécie, x, y, z, esc, ry }] no espaço da ilha */
export function criaFiguras(q, arv) {
  if (q.fig || !arv.length || !geoFig) return; const g = new THREE.InstancedBufferGeometry(); g.index = geoFig.index; for (const k of ['position', 'normal']) g.setAttribute(k, geoFig.attributes[k]); const a = new Float32Array(arv.length * 4), b = new Float32Array(arv.length * 2); let n = 0;
  for (const t of arv) { const j = quem.indexOf(t.e); if (j < 0) continue; a.set([t.x, t.y, t.z, t.esc], n * 4); b.set([j, t.ry], n * 2); n++; } g.setAttribute('iP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iQ', new THREE.InstancedBufferAttribute(b, 2)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 20, 0), 260);
  q.uFig = { uFig: { value: new THREE.Vector2(0, 1) }, uSome: { value: 0 } }; q.fig = new THREE.Mesh(g, materialFigura(q.uFig)); q.fig.name = 'figuras_' + q.m; q.fig.matrixAutoUpdate = false; cena.add(q.fig);
}
export function tiraFiguras(q) { if (!q.fig) return; cena.remove(q.fig); q.fig.geometry.dispose(); q.fig.material.dispose(); q.fig = null; }
/** põe a ilha no lugar certo em relação à origem em uso (ox, oz) */
export function situa(q, ox, oz) { q.px = q.x - ox; q.pz = q.z - oz; if (q.lo) { q.lo.position.set(q.px, 0, q.pz); q.lo.updateMatrix(); q.lo.updateMatrixWorld(true); } if (q.fig) { q.fig.position.set(q.px, 0, q.pz); q.fig.updateMatrix(); q.fig.updateMatrixWorld(true); } }
export { ARV_PERTO };
