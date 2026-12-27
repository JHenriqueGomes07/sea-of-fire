// A água do chafariz: o espelho do tanque, com as ondinhas de cada fio que cai, e os quatro fios das carrancas.
import { THREE, U, Q, GLSL, cenaTransp } from './nucleo.js';
const { sin, cos, PI, atan2, hypot } = Math, LEVE = Q.nome === 'leve', FIOS = [];
/** p = meio do espelho d'água (V3), ry = giro, R = raio do tanque (oito lados), r0 = raio da coluna, bicas = [V3...] no mundo */
export function poeAgua(lugar, { p, ry = 0, R = 2.52, r0 = .9, bicas = [], lados = 8 }) {
  const P = [], K = [], I = [], cai = [], tri = (a, b, c) => I.push(a, b, c);
  for (let i = 0; i <= lados; i++) { const a = ry + (i + .5) / lados * PI * 2, k = 1 / cos(PI / lados); for (const r of [r0, R * k]) { P.push(p.x + sin(a) * r, p.y, p.z + cos(a) * r); K.push(0, 0, 0); } } for (let i = 0; i < lados; i++) { const a = i * 2; tri(a, a + 1, a + 3); tri(a, a + 3, a + 2); }
  for (const b of bicas) { // cada fio sai deitado e faz a curva até a água
    const a = atan2(b.x - p.x, b.z - p.z), v = .95, h = b.y - p.y, T = Math.sqrt(2 * h / 9.8), N = LEVE ? 6 : 12, L = LEVE ? 4 : 7; cai.push(new THREE.Vector4(b.x + sin(a) * v * T, b.z + cos(a) * v * T, 1, 0)); const o = P.length / 3;
    for (let j = 0; j <= N; j++) { const t = T * j / N * 1.02, d = v * t, y = b.y - 4.9 * t * t, r = .020 + .012 * j / N; for (let i = 0; i <= L; i++) { const q = i / L * PI * 2, s = cos(q) * r, u = sin(q) * r, g = Math.atan2(9.8 * t, v); P.push(b.x + sin(a) * (d + u * sin(g)) + cos(a) * s, y + u * cos(g), b.z + cos(a) * (d + u * sin(g)) - sin(a) * s); K.push(1, t, i / L); } }
    for (let j = 0; j < N; j++) for (let i = 0; i < L; i++) { const m = o + j * (L + 1) + i, n = m + L + 1; tri(m, n, m + 1); tri(m + 1, n, n + 1); }
  }
  while (cai.length < 4) cai.push(new THREE.Vector4(0, 0, 0, 0)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, uCai: { value: cai } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: GLSL + 'attribute vec3 aK; varying vec3 vK, vMundo; void main(){ vK=aK; vec3 p=position; if(aK.x>.5){ float n=textureLod(uRuido,vec2(aK.y*.9-uT*1.1,p.x*.13),0.).r-.5; p.xz+=n*.05*smoothstep(.1,.4,aK.y); } vMundo=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: GLSL + /* glsl */`uniform vec4 uCai[4]; varying vec3 vK, vMundo;
    void main(){ vec3 V=normalize(cameraPosition-vMundo); float som=nuvemSombra(vMundo.xz); vec3 ceu=ceuEm(vec3(0.,1.,0.),6.), luz=uSolCor*som*max(uSolDir.y,.05)*.3183+ceu*.8; vec3 c; float a;
      if(vK.x<.5){ vec2 g=vec2(0.); float esp=0.; for(int i=0;i<4;i++){ if(uCai[i].z<.5) continue; vec2 d=vMundo.xz-uCai[i].xy; float r=length(d)+1e-3, k=exp(-r*1.7); g+=d/r*cos(r*26.-uT*9.+float(i))*k*.30; esp+=smoothstep(.20,.03,r+(texture2D(uRuido,vMundo.xz*1.9+uT*vec2(.7,-.5)).r-.5)*.16); }
        g+=(texture2D(uRuido,vMundo.xz*.55+uT*vec2(.03,.021)).rg-.5)*.16; vec3 N=normalize(vec3(-g.x,1.,-g.y)), R=reflect(-V,N); float f=.02+.98*pow(1.-max(dot(N,V),0.),5.); vec3 H=normalize(V+uSolDir);
        c=vec3(.030,.075,.062)*luz*(1.+.6*(texture2D(uRuido,vMundo.xz*.8+g*.4).g-.5))+ceuEm(vec3(R.x,abs(R.y),R.z),1.5)*f+uSolCor*som*pow(max(dot(N,H),0.),700.)*2.; c=mix(c,vec3(.80,.86,.88)*luz,clamp(esp,0.,.85)); a=mix(.80,1.,f); a=max(a,clamp(esp,0.,1.)); }
      else { float n=texture2D(uRuido,vec2(vK.z*.35,(vK.y-uT)*1.7)).r; c=mix(vec3(.30,.40,.42),vec3(.92,.96,.98),smoothstep(.30,.62,n))*luz*1.05+ceuEm(reflect(-V,vec3(V.x,.2,V.z)),2.)*.10; a=mix(.42,.92,smoothstep(.32,.64,n+vK.y*.25)); }
      for(int i=0;i<${U.uLuzP.value.length};i++){ vec4 lp=uLuzP[i]; if(lp.w<=0.) continue; vec3 lv=lp.xyz-vMundo; float d2=dot(lv,lv); if(d2<lp.w*lp.w) c+=uLuzC[i]/(d2+.5)*.10*pow(1.-d2/(lp.w*lp.w),2.); }
      c=neblina(c,vMundo); gl_FragColor=vec4(c*a,a); }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 3; o.name = 'chafariz_agua'; o.matrixAutoUpdate = false; cenaTransp.add(o); FIOS.push({ o, lugar, p: p.clone() }); return o;
}
export function atualizaChafariz(cp, aqui) { for (const f of FIOS) f.o.visible = f.lugar === aqui && f.lugar.g.visible && hypot(f.p.x - cp.x, f.p.z - cp.z) < (LEVE ? 45 : 90); }
