// A chuva: riscos que caem de verdade em volta da câmera, cortinas de água mais longe e respingos onde cada pingo bate.
// Com o céu fechado, a luz de cima cai na mesma direção da chuva; por isso o mapa de sombras diz onde chove e onde há um telhado, um toldo ou uma copa por cima.
import { THREE, U, V3, V4, Q, SOL, cenaTransp, camera, GLSL } from './nucleo.js';
import { TEMPO, GLSL_RED } from './clima.js';
import { UA, GLSL_PRAIA } from './agua.js';
import { P } from './pos.js';
import { raio as raioSolido } from './fisica.js';
import { SALAS } from './salas.js';
const { min, max } = Math;
const NR = { leve: 900, media: 2200, alta: 3600, ultra: 5200 }[Q.nome], NS = { leve: 160, media: 340, alta: 520, ultra: 700 }[Q.nome], CAMADAS = Q.nome === 'leve' ? [[13, .17], [30, .15]] : [[12.5, .15], [24, .14], [46, .13]];
const un = Object.assign({ uSM0: { value: null }, uSM1: { value: null }, uS0: { value: null }, uS1: { value: null }, uQueda: { value: V3(0, -9, 0) }, uAnda: { value: V3() }, uCh: { value: V4(0, .05, .001, 0) }, uCima: { value: V3(0, 1, 0) }, uFoco: { value: V3() }, tCh: { value: null }, tCop: UA.tCop, uTam: P.uTam }, U);
const ABRIGO = /* glsl */`
uniform highp sampler2DShadow uS0,uS1; uniform mat4 uSM0,uSM1; uniform vec3 uQueda,uAnda,uCima,uFoco; uniform vec4 uCh; // uCh: quanto chove, quanto do risco (s), tamanho de um ponto da tela a 1 m, quanto a câmera está ao ar livre
float aberto(vec3 p){ vec4 s=uSM0*vec4(p,1.); if(max(abs(s.x-.5),abs(s.y-.5))<.485) return texture(uS0,s.xyz); s=uSM1*vec4(p,1.); return max(abs(s.x-.5),abs(s.y-.5))<.49?texture(uS1,s.xyz):1.; }
/** a claridade que atravessa um pingo: o céu, os lampiões por perto e o relâmpago */
vec3 luzPingo(vec3 p, vec3 v){ vec3 c=ceuEm(vec3(0.,1.,0.),6.)*.50+ceuEm(normalize(vec3(v.x,.10,v.z)),4.)*.62+vec3(.72,.84,1.)*uTemp.w*.30; for(int i=0;i<NLUZ;i++){ vec4 l=uLuzP[i]; if(l.w<=0.) continue; vec3 q=l.xyz-p; float d2=dot(q,q), r2=l.w*l.w; if(d2<r2){ float j=1.-d2/r2; c+=uLuzC[i]*j*j/(d2+.6)*(.10+.55*pow(max(dot(normalize(q),v),0.),6.)); } } return c; }
`.replace(/NLUZ/g, String(U.uLuzP.value.length));
let riscos = null, cam = [], resp = null; const criada = () => riscos;
function desenhoCortina() { // riscos finos, com emenda invisível dos lados e em cima
  const n = 256, D = new Float32Array(n * n * 2); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 2; k++) for (let i = 0; i < (k ? 300 : 170); i++) { const x = r() * n, y = r() * n, L = (k ? 16 : 34) * (.6 + .9 * r()), b = .35 + .65 * r(); for (let j = 0; j < L; j++) { const u = j / L, a = b * Math.sin(u * Math.PI) ** .7, yy = (y + j | 0) % n; for (const o of [0, 1]) { const f = x - Math.floor(x), i2 = (yy * n + (Math.floor(x) + o) % n) * 2 + k; D[i2] = Math.min(1, D[i2] + a * (o ? f : 1 - f)); } } }
  const B = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { B[i * 4] = D[i * 2] * 255; B[i * 4 + 1] = D[i * 2 + 1] * 255; B[i * 4 + 3] = 255; } const t = new THREE.DataTexture(B, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const mist = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };
function quadros(n, semente) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); const a = new Float32Array(n * 4); let s = semente; for (let i = 0; i < a.length; i++) a[i] = (s = (s * 16807) % 2147483647) / 2147483647; g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = 0; return g; }
function cria() {
  un.tCh.value = desenhoCortina();
  // riscos de perto
  riscos = new THREE.Mesh(quadros(NR, 4321), new THREE.ShaderMaterial({ uniforms: un, ...mist, vertexShader: GLSL + ABRIGO + /* glsl */`attribute vec4 aS; varying vec3 vL; varying vec3 vQ; const vec3 B=vec3(13.,9.,13.);
    void main(){ vec3 v=uQueda*(.84+.32*aS.w); v.xz*=.75+.5*fract(aS.w*7.3); vec3 q=mod(aS.xyz*2.*B+v*uT-cameraPosition,2.*B)-B, p=cameraPosition+q; float d=length(q); vec3 vd=q/max(d,.01), vr=v-uAnda, ax=normalize(vr); float ab=aberto(p);
      vec3 l=cross(ax,vd); l/=max(length(l),.05); float co=length(vr)*uCh.y*(.7+.6*fract(aS.w*3.7)), la=.0013+.0016*fract(aS.w*5.1), mi=d*uCh.z*.85, a=min(1.,la/mi); la=max(la,mi); vec3 e=abs(q)/B; a*=ab*smoothstep(.6,2.4,d)*(1.-smoothstep(.70,1.,max(e.x,max(e.y,e.z)))); vec3 w=p+ax*co*(position.y-.5)+l*la*position.x;
      vQ=vec3(position.x,position.y,a); vL=luzPingo(p,vd); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); if(a<.01||w.y<uMare-3.) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: 'varying vec3 vL; varying vec3 vQ; void main(){ float a=vQ.z*(1.-vQ.x*vQ.x)*smoothstep(0.,.25,vQ.y)*smoothstep(1.,.55,vQ.y)*.62; gl_FragColor=vec4(vL*a*1.15,a*.42); }' }));
  // cortinas de longe: canudos em volta da câmera, com a chuva escorrendo neles
  cam = CAMADAS.map(([R, op], i) => { const g = new THREE.CylinderGeometry(R, R, R * 2.6, 48, 8, true); g.translate(0, R * .42, 0); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: Object.assign({}, un, { uR: { value: V4(R, op, i, 0) } }), ...mist, vertexShader: GLSL + ABRIGO + 'varying vec3 vW,vL; void main(){ vW=position+cameraPosition; vL=luzPingo(vW,normalize(position)); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: GLSL + ABRIGO + /* glsl */`varying vec3 vW,vL; uniform vec4 uR,uTam; uniform sampler2D tCh,tCop;
    void main(){ vec3 r=vW-cameraPosition; float az=atan(r.z,r.x), N=floor(uR.x*6.2831853/(uR.x*.085+1.9)+.5), Lu=uR.x*6.2831853/N, Lv=Lu*(2.6+.5*uR.z); vec2 t=vec2(-sin(az),cos(az)); float cai=dot(uQueda.xz-uAnda.xz*.6,t)/max(-uQueda.y+uAnda.y,2.); float u=(az*uR.x+dot(cameraPosition.xz,t)+r.y*cai)/Lu, v=(vW.y-uQueda.y*uT*(1.-.08*uR.z))/Lv; float lo=max(log2(uR.x*uCh.z*256./Lu),0.);
      vec2 a=textureLod(tCh,vec2(u,v),lo).rg, b=textureLod(tCh,vec2(u*2.+.37,v*1.31+.2),lo+1.).rg; float n=textureLod(uRuido,vec2(az*.31831*2.+uT*.05,uT*.06+uR.z*.3),0.).r; float k=(a.r*.8+b.g*.75)*mix(.55,1.35,smoothstep(.3,.7,n))+.10; float z=textureLod(tCop,gl_FragCoord.xy*uTam.zw,0.).a, zp=-(viewMatrix*vec4(vW,1.)).z; float al=k*uR.y*uCh.x*smoothstep(0.,uR.x*.22,z-zp)*smoothstep(1.35,.75,abs(r.y)/uR.x); if(al<.004) discard; al*=aberto(vW); gl_FragColor=vec4(vL*al*1.12,al*.85); }` })); return m; });
  // respingos: o pingo desce pela sombra até achar em que bateu (telhado, convés, barril, chão ou mar)
  resp = new THREE.Mesh(quadros(NS, 9871), new THREE.ShaderMaterial({ uniforms: Object.assign({}, un, { tD0: UA.tD0, tD1: UA.tD1 }), ...mist, vertexShader: GLSL + GLSL_PRAIA + GLSL_RED + ABRIGO + /* glsl */`attribute vec4 aS; uniform sampler2D tD0,tD1; varying vec3 vL; varying vec4 vQ;
    void main(){ float T=.20+.10*aS.w, fa=uT/T+aS.x*7., n=floor(fa), f=fa-n; vec2 h=fract(sin(vec2(dot(vec2(n,aS.y*91.7),vec2(12.9898,78.233)),dot(vec2(n,aS.z*57.3),vec2(39.346,11.135))))*43758.5453); const float A=11.5; vec2 c=mod(h*2.*A-uFoco.xz,2.*A)-A+uFoco.xz; vec3 p0=vec3(c.x,uFoco.y+13.,c.y); vec4 s=uSM0*vec4(p0,1.); float a=s.z, b=s.z+30./139., b0=b; vL=vec3(0.); vQ=vec4(0.); gl_Position=vec4(2.,2.,2.,1.);
      if(max(abs(s.x-.5),abs(s.y-.5))>.485) return; for(int i=0;i<11;i++){ float m=(a+b)*.5; if(texture(uS0,vec3(s.xy,m))>.5) a=m; else b=m; } vec3 p=p0-uCima*(b-s.z)*139.; float mar=0.;
      { vec4 m=mundoEm(p.xz); if(m.r<uMare){ vec3 cy,ch,g=forcaOndas(m,p.xz); cresce(m,cy,ch); float y=uMare+textureLod(tD0,p.xz/113.,1.).y*g.x*cy.x+textureLod(tD1,p.xz/23.7,1.).y*g.y*cy.y+funil(p.xz).x+vagas(p.xz,m.a*m.a*smoothstep(5.,18.,uMare-m.r)).z; if(p.y<y){ p.y=y; mar=1.; } } } if(b>=b0-.0005&&mar<.5) return;
      vec3 vd=p-cameraPosition; float d=length(vd); vd/=d; float ta=(.030+.055*fract(aS.w*9.7))*(1.+.5*mar), px=d*uCh.z*1.6; float al=min(1.,ta/px); ta=max(ta,px); vec3 l=normalize(cross(vd,vec3(0.,1.,0.))); vec3 w=p+l*ta*position.x*(.55+.75*f)+vec3(0.,1.,0.)*ta*1.5*position.y*(.45+.9*sin(min(f*1.25,1.)*3.1416)); vQ=vec4(position.xy,f,al*smoothstep(26.,12.,d)*step(.25,d)); vL=luzPingo(p,vd); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: 'varying vec3 vL; varying vec4 vQ; void main(){ float x=vQ.x, y=vQ.y, f=vQ.z; float a=0.; a+=smoothstep(.16,.03,abs(y-(1.-x*x)*.62*(1.-f*.35)))*smoothstep(1.,.8,abs(x))*.7; a+=exp(-dot(vec2(x*3.4,(y-.75)*2.6),vec2(x*3.4,(y-.75)*2.6))*3.)*.8*(1.-f); a+=exp(-dot(vec2(x*1.5,y*4.2),vec2(x*1.5,y*4.2)))*.45*(1.-f); a*=vQ.w*(1.-f*f)*.75; gl_FragColor=vec4(vL*a*1.25,a*.45); }' }));
  for (const m of [riscos, ...cam, resp]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 5; cenaTransp.add(m); }
}
const ant = V3(), vel = V3(), _o = V3(), _u = V3(); let fora = 1, tF = 0, gota = 0, tem = false;
export const CHUVA = { fora: 1 };
/** f: para onde a câmera olha, deitado */
export function atualizaChuva(dt, f) {
  const k = TEMPO.chuva, c = camera.position; vel.lerp(_o.subVectors(c, ant).divideScalar(max(dt, 1e-3)), min(1, dt * 8)); if (vel.length() > 60) vel.set(0, 0, 0); ant.copy(c);
  if (k > .01) { if ((tF -= dt) < 0) { tF = .35; _u.set(...TEMPO.cima); const h = raioSolido(c, _u, 40); fora = h ? 0 : 1; } CHUVA.fora += (fora - CHUVA.fora) * min(1, dt * 3); } else CHUVA.fora += (1 - CHUVA.fora) * min(1, dt);
  const quer = k > .02 && !SALAS.fechado && U.uSubm.value < .5 ? k * CHUVA.fora * .30 : 0; gota += (quer - gota) * min(1, dt * (quer > gota ? .8 : 1.6)); P.uGota.value = gota < .004 ? 0 : gota;
  const on = k > .012 && !SALAS.fechado && U.uSubm.value < .5; if (on && !criada()) cria(); if (!riscos) return; if (!on) { if (tem) { for (const m of [riscos, ...cam, resp]) m.visible = false; tem = false; } return; } tem = true;
  const [a, b] = SOL.luzes; un.uSM0.value = a.shadow.matrix; un.uSM1.value = b.shadow.matrix; un.uS0.value = a.shadow.map ? a.shadow.map.depthTexture : null; un.uS1.value = b.shadow.map ? b.shadow.map.depthTexture : null; const ok = !!(un.uS0.value && un.uS1.value);
  const w = U.uVento.value, vh = 1.5 + 4.6 * TEMPO.vento + Math.sin(U.uT.value * .53) * TEMPO.vento * .9; un.uQueda.value.set(w.x * vh, -(8.2 + 1.6 * k), w.y * vh); un.uAnda.value.copy(vel).multiplyScalar(.75); un.uCima.value.set(...TEMPO.cima); un.uFoco.value.copy(c).addScaledVector(f, 6.8); un.uCh.value.set(k, .030 + .012 * k, 2 * Math.tan(camera.fov * Math.PI / 360) / P.uTam.value.y, CHUVA.fora);
  riscos.geometry.instanceCount = Math.round(NR * min(1, .22 + .78 * k)); resp.geometry.instanceCount = Math.round(NS * min(1, .25 + .75 * k)); riscos.visible = resp.visible = ok; for (const m of cam) m.visible = ok;
}
