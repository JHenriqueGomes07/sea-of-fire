// Fogueira: chamas, brasas e fumaça.
import { THREE, U, cenaTransp, GLSL, camera } from './nucleo.js';
import { P, T } from './pos.js';
import { LUGAR, daqui } from './mundo.js';
const VQ = 'varying vec2 vQ; varying vec4 vS; varying float vZ; varying vec3 vA;';
const SUAVE = 'uniform sampler2D tCop; uniform vec4 uTam; float suave(float z,float k){ float d=texture2D(tCop,gl_FragCoord.xy*uTam.zw).a; return clamp((d-z)/k,0.,1.); }\n';
const cop = { value: null };
export function quads(n) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, () => Math.random()), 4)); g.instanceCount = n; return g; }
export const fogos = [];
export function fogueira(x, y, z, esc = 1) {
  const un = Object.assign({ uSol: { value: 0 }, uPos: { value: new THREE.Vector4(x, y, z, esc) }, tCop: cop, uTam: P.uTam, uExp: P.uExpo }, U);
  // chamas
  const mc = new THREE.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `attribute vec4 aR; uniform vec4 uPos,uVento; uniform float uT; ${VQ}
   void main(){ vQ=position.xy; vA=aR.xyz; float h=mix(.42,.72,aR.w)*uPos.w, l=mix(.20,.30,aR.x)*uPos.w; vec3 c=uPos.xyz+vec3((aR.x-.5)*.34,0.,(aR.y-.5)*.34)*uPos.w; vec4 v=viewMatrix*vec4(c,1.); vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; vec3 dv=normalize(-v.xyz), sd=normalize(cross(up,dv)); float yy=position.y*.5+.5; v.xyz+=sd*position.x*l+up*yy*h*2.; v.xyz+=(viewMatrix*vec4(uVento.x,0.,uVento.y,0.)).xyz*yy*yy*.22*uPos.w; vZ=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: GLSL + VQ + SUAVE + `uniform float uExp,uSol; void main(){ vec2 q=vQ; float y=q.y*.5+.5; float t=uT*1.15+vA.z*7.; vec2 n=textureLod(uRuido,vec2(q.x*.16+vA.x,y*.17-t*.26),0.).rg-.5; vec2 n2=textureLod(uRuido,vec2(q.x*.42+vA.y,y*.40-t*.52),0.).gr-.5; float x=q.x+(n.x*1.9+n2.x*.75)*(.18+y*1.05); float w=mix(.62,.05,pow(y,.85))*(1.+n2.y*.9)*mix(1.,smoothstep(-.06,.34,y+n2.x*.25),uSol); float f=smoothstep(w,w*.10,abs(x))*smoothstep(1.02,.55,y+n.y*.75+n2.y*.5)*smoothstep(0.,mix(.10,.36,uSol),y); f=clamp(f,0.,1.); float q1=f*(1.15-y*.75); vec3 c=mix(vec3(1.7,.16,.015),vec3(3.6,1.05,.10),smoothstep(.12,.45,q1)); c=mix(c,vec3(5.2,3.0,.75),smoothstep(.45,.95,q1)); c=mix(c,vec3(.25,.55,1.6),smoothstep(.16,.0,y)*.35); float a=smoothstep(.03,.40,f)*suave(vZ,.12); gl_FragColor=vec4(c*a*.62*mix(1.,.62/uExp,.55),a*.30); }` });
  const ch = new THREE.Mesh(quads(9), mc); ch.frustumCulled = false; ch.renderOrder = 6; cenaTransp.add(ch);
  // fumaça
  const mf = new THREE.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `attribute vec4 aR; uniform vec4 uPos,uVento; uniform float uT; ${VQ}
   void main(){ vQ=position.xy; float k=fract(uT*.085+aR.x); vA=vec3(aR.yz,k); vec3 c=uPos.xyz+vec3(uVento.x,0.,uVento.y)*(k*k*7.5+k*1.2)*uVento.z+vec3((aR.y-.5)*(.3+k*1.4),.75+k*6.2,(aR.z-.5)*(.3+k*1.4))*uPos.w; float s=mix(.22,1.9,pow(k,.8))*uPos.w; vec4 v=viewMatrix*vec4(c,1.); float a=aR.w*6.28+uT*.12*(aR.z-.5); v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s; vZ=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: GLSL + VQ + SUAVE + 'void main(){ float d=length(vQ); if(d>1.) discard; float n=textureLod(uRuido,vQ*.17+vA.xy+uT*.008,0.).r*.65+textureLod(uRuido,vQ*.45+vA.yx-uT*.013,0.).g*.35; float a=smoothstep(1.,.25,d+(n-.5)*1.1)*smoothstep(0.,.12,vA.z)*pow(1.-vA.z,1.6)*.20*suave(vZ,.6); vec3 am=ceuEm(vec3(0.,1.,0.),6.)*.62+uSolCor*max(uSolDir.y,.1)*.09; vec3 c=am*mix(.55,.95,n)+vec3(1.6,.55,.12)*.9*exp(-vA.z*16.); gl_FragColor=vec4(c*a,a); }' });
  const fu = new THREE.Mesh(quads(18), mf); fu.frustumCulled = false; fu.renderOrder = 7; cenaTransp.add(fu);
  // brasas que voam
  const mb = new THREE.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 aR; uniform vec4 uPos,uVento; uniform float uT; ${VQ}
   void main(){ vQ=position.xy; float k=fract(uT*mix(.35,.7,aR.y)+aR.x), ci=floor(uT*mix(.35,.7,aR.y)+aR.x); vec2 h=fract(sin(vec2(ci*12.9+aR.z*78.,ci*39.3+aR.w*11.))*43758.5); vec3 c=uPos.xyz+vec3((h.x-.5)*.4+uVento.x*k*k*1.4+sin(uT*5.+aR.z*20.)*.07*k,.25+k*mix(1.1,2.4,h.y),(h.y-.5)*.4+uVento.y*k*k*1.4+cos(uT*4.3+aR.w*20.)*.07*k)*uPos.w; vA=vec3(k,h); vec4 v=viewMatrix*vec4(c,1.); v.xy+=position.xy*mix(.011,.004,k)*uPos.w*max(1.,-v.z*.14); vZ=-v.z; gl_Position=projectionMatrix*v; }`, fragmentShader: GLSL + VQ + 'uniform float uExp; void main(){ float d=length(vQ); if(d>1.) discard; gl_FragColor=vec4(vec3(7.,2.1,.3)*(1.-d)*(1.-vA.x)*step(.25,vA.y)*(.62/uExp),1.); }' });
  const br = new THREE.Mesh(quads(26), mb); br.frustumCulled = false; br.renderOrder = 8; cenaTransp.add(br);
  const f = { p: new THREE.Vector3(x, y, z), m: [ch, fu, br], lugar: LUGAR.monta }; fogos.push(f); return f;
}
/** só as chamas, para o fogo num navio: quem usa muda pos (x, y, z, tamanho) e m.visible; sol=1 arredonda o pé (chama solta no ar) */
export function labareda() { const f = fogueira(0, -99, 0, 1); fogos.pop(); for (const m of f.m.slice(1)) { cenaTransp.remove(m); m.geometry.dispose(); m.material.dispose(); } f.m[0].visible = false; return { m: f.m[0], pos: f.m[0].material.uniforms.uPos.value, sol: f.m[0].material.uniforms.uSol }; }
/** apaga as fogueiras de uma ilha que foi desmontada */
export function tiraFogos(l) { for (let i = fogos.length - 1; i >= 0; i--) if (fogos[i].lugar === l) { for (const m of fogos[i].m) { cenaTransp.remove(m); m.geometry.dispose(); m.material.dispose(); } fogos.splice(i, 1); } }
export function atualizaFogo() { cop.value = T.copia ? T.copia.texture : null; for (const f of fogos) { const aq = daqui(f), v = aq && f.p.distanceTo(camera.position) < 160; f.m[1].visible = aq; f.m[0].visible = v; f.m[2].visible = aq && f.p.distanceTo(camera.position) < 40; } }
export { cop as COPIA };
