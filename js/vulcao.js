// Os vulcões: a lava da cratera (placas escuras à deriva, rachaduras acesas, luz por baixo de tudo) e a coluna de fumaça que se vê do outro lado do mar.
import { THREE, U, Q, GLSL, camera, cenaTransp } from './nucleo.js';
import { LUGAR } from './mundo.js';
import { HORA } from './ceu.js';
import { solta, FAISCA, FULIGEM, FUMACA } from './particulas.js';
const { sin, cos, min, max, abs, PI, hypot, random, sqrt } = Math, LEVE = Q.nome === 'leve', sorte = (a, b) => a + random() * (b - a);
/** a lava da ilha em uso: y = altura agora, alvo = para onde vai, vel = metros por segundo, forca = quanto ilumina, obra = [raio do meio, raio dos pilares] quando há construção dentro dela */
export const LAVA = { l: null, on: false, y: 0, r: 0, alvo: 0, vel: .5, forca: 1, brava: 0, /** raio dos pilares que tocam a lava (0 = nenhum) */ anel: 0, /** quanto da coluna de fumaça aparece (uma cena pode apagar) */ pluma: 1 };
const un = Object.assign({ uObra: { value: new THREE.Vector4(0, 0, 0, 0) }, uBrava: { value: 0 } }, U); let mat = null;
const material = () => (mat = mat || new THREE.ShaderMaterial({ uniforms: un,
  vertexShader: GLSL + /* glsl */`varying vec3 vMundo; uniform float uBrava; void main(){ vec3 p=(modelMatrix*vec4(position,1.)).xyz; float n=textureLod(uRuido,p.xz*.021+vec2(uT*.010,-uT*.007),0.).r-.5; p.y+=n*(.34+.5*uBrava)+.05*sin(uT*.9+p.x*.3)*sin(uT*.7+p.z*.27); vMundo=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: GLSL + /* glsl */`varying vec3 vMundo; uniform vec4 uObra; uniform float uBrava;
    vec2 azar(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
    void main(){ vec2 p=vMundo.xz; float r=length(p); vec2 w=textureLod(uRuido,p*.026+vec2(uT*.0045,-uT*.0035),0.).rg-.5, w2=texture2D(uRuido,p*.11-vec2(uT*.006,uT*.008)).gr-.5;
      // as placas: cada uma anda devagar e esfria no meio; a beira delas fica acesa
      vec2 q=(p+vec2(uT*.075,uT*-.05))*.27+w*1.7+w2*.34, c=floor(q), f=q-c; float d1=9.,d2=9.,id=0.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)), o=azar(c+g); o=.5+.42*sin(uT*.13+6.2831*o); float d=length(g+o-f); if(d<d1){ d2=d1; d1=d; id=azar(c+g+7.).x; } else if(d<d2) d2=d; }
      float ra=d2-d1, n=texture2D(uRuido,p*.17+w).g, m=texture2D(uRuido,p*.62-w2*.5).g, l=texture2D(uRuido,p*.030-vec2(uT*.0022,uT*.0012)).r, ce=texture2D(uRuido,p*.085+w*.35+id).b;
      float bei=smoothstep(-2.2,.2,mundoEm(p).r-vMundo.y); if(uObra.x>0.){ bei=max(bei,smoothstep(1.2,.0,abs(r-uObra.x))); }
      float quente=smoothstep(.52,.86,l+uBrava*.35), ra2=smoothstep(.055+.15*quente+.12*uBrava,.0,ra+(m-.5)*.07+(n-.5)*.05), fio=smoothstep(.66-.14*quente,.90,ce+(m-.5)*.16)*(.34+.34*quente);
      float t=clamp(max(max(ra2*(.62+.45*quente+.25*(n-.5)),fio),bei*(.42+.55*n))+quente*smoothstep(.44,.80,n*.6+m*.5)*.42+uBrava*.22*n,0.,1.12); t*=.93+.07*sin(uT*1.3+id*20.);
      float e1=texture2D(uRuido,p*.62-w2*.5+vec2(.012,0.)).g-m, e2=texture2D(uRuido,p*.62-w2*.5+vec2(0.,.012)).g-m; vec3 N=normalize(vec3(-e1*3.2,1.,-e2*3.2));
      vec3 cr=mix(vec3(.020,.0175,.0165),vec3(.046,.042,.041),smoothstep(.35,.75,m*.6+id*.5))*(.55+.75*n), v=cr*(uSolCor*.3183*.35*max(dot(N,uSolDir),0.)+ceuEm(vec3(0.,1.,0.),6.)*(.55+.45*N.y)); v+=vec3(.10,.018,.004)*(.25+.75*(1.-smoothstep(0.,.42,ra)))*.55;
      v+=vec3(.62,.036,.003)*smoothstep(.06,.44,t)+vec3(2.3,.33,.022)*smoothstep(.38,.80,t)+vec3(3.9,1.75,.30)*smoothstep(.82,1.10,t);
      gl_FragColor=vec4(neblina(v,vMundo),1.); }` }));

/** a lava de uma ilha de vulcão nasce junto com ela */
export function poeVulcao(l, q, F) {
  const P = F.pontos && F.pontos.lava; if (!P) return; const y = P[1] * q.s, r = P[3] * q.s, g = new THREE.RingGeometry(.02, r + 1.5, LEVE ? 30 : 48, LEVE ? 6 : 12); g.rotateX(-PI / 2); const m = new THREE.Mesh(g, material()); m.position.y = y; m.matrixAutoUpdate = false; m.updateMatrix(); m.name = 'lava'; l.g.add(m); l.pedacos.push(m); m.visible = false; l.lava = { y, y0: y, r, m };
}
/** a ilha l passou a ser a ilha em uso */
export function usaVulcao(l) {
  const v = l && l.lava; LAVA.l = v ? l : null; LAVA.on = !!v; U.uVul.value.set(v ? 1 : 0, 30, v ? v.r : 22, v ? v.y : 54); if (v) { LAVA.y = v.y; LAVA.alvo = v.y; LAVA.r = v.r; LAVA.forca = 1; LAVA.brava = 0; LAVA.anel = l.obra ? 14.3 : 0; } U.uLava.value.set(0, 0, 21, 0);
}
/** a lava encosta em quem está em p? */
export const naLava = (p) => LAVA.on && p.y < LAVA.y + .22 && hypot(p.x, p.z) < LAVA.r + 1 && p.y > LAVA.y - 9;

// ---------------------------------------------------------------- a coluna de fumaça: uma figura que olha para a câmera e pende com o vento
const PLUMAS = []; let geoP = null;
export function criaPluma(q, F) {
  const P = F.pontos && F.pontos.lava; if (!P) return; if (!geoP) { geoP = new THREE.PlaneGeometry(2, 1, 4, LEVE ? 14 : 24); geoP.translate(0, .5, 0); geoP.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); }
  const u = Object.assign({ uK: { value: 0 }, uB: { value: 25 * q.s }, uA: { value: 380 }, uS: { value: (q.i * .37) % 1 } }, U), m = new THREE.Mesh(geoP, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: GLSL + /* glsl */`varying vec2 vQ; varying vec3 vMundo; varying vec3 vR; uniform float uB,uA; void main(){ vec3 o=modelMatrix[3].xyz; vec2 d=cameraPosition.xz-o.xz; d/=max(length(d),.01); vR=vec3(d.y,0.,-d.x); float h=position.y; vQ=vec2(position.x,h); vec3 p=o+vR*position.x*uB*mix(1.05,6.2,pow(h,.95))+vec3(uVento.x,0.,uVento.y)*pow(h,1.45)*uA*.72+vec3(0.,h*uA,0.); vMundo=p; vec2 e=p.xz-cameraPosition.xz; p.y-=dot(e,e)*1.1e-6; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: GLSL + /* glsl */`varying vec2 vQ; varying vec3 vMundo; varying vec3 vR; uniform float uK,uS; 
      vec2 rolo(vec2 q){ return vec2(q.x,4.44*log(1.+2.93*q.y)-uT*.085+uS*9.); } // medidas que crescem junto com a coluna: os rolos de fumaça incham ao subir
      vec2 dens(vec2 q){ float h=q.y; vec2 a=rolo(q), w=textureLod(uRuido,a*.055+uS,0.).rg-.5; a+=w*1.15; float n=(1.-textureLod(uRuido,a*.145,0.).b)*.50+(1.-textureLod(uRuido,a*.335+w*.2-vec2(0.,uT*.006),0.).b)*.30+textureLod(uRuido,a*.36-vec2(0.,uT*.012),0.).g*.20; float x=q.x+w.x*.55*smoothstep(0.,.5,h), b=1.-x*x*1.5; float H=n*.62+b*.62; float e=smoothstep(.10,.95,h); return vec2(smoothstep(.40+.34*e,.72+.44*e,H),H); }
      void main(){ float h=vQ.y; vec2 D=dens(vQ); float a=D.x*pow(smoothstep(1.,.18,h),1.25)*smoothstep(1.,.70,abs(vQ.x))*.96*uK; if(a<.004) discard;
        vec2 s=vec2(dot(uSolDir,vR),uSolDir.y*.30); s=s/max(length(s),.05)*vec2(.11,.030); float som=clamp(.52+(D.y-dens(vQ+s).y)*2.6,0.,1.)*mix(.75,1.,smoothstep(.45,1.05,D.y)); vec3 al=mix(vec3(.115,.106,.102),vec3(.40,.37,.35),smoothstep(0.,.8,h)); vec3 c=al*(uSolCor*.3183*som*.9*max(uSolDir.y*.6+.4,.2)+ceuEm(vec3(0.,1.,0.),6.)*(.35+.55*som));
        c+=vec3(1.9,.36,.05)*exp(-h*15.)*(.15+1.1*smoothstep(1.15,.55,D.y)); gl_FragColor=vec4(neblina(c,vMundo)*a,a); }` })); m.position.y = (P[1] + 8) * q.s; m.matrixAutoUpdate = false; m.renderOrder = -6; m.visible = false; m.name = 'pluma'; cenaTransp.add(m); PLUMAS.push({ q, m, u });
}

let tb = 0, tf = 0;
export function atualizaVulcao(dt) {
  const c = camera.position, w = U.uVento.value;
  for (const p of PLUMAS) { const d = hypot(p.q.px - c.x, p.q.pz - c.z), k = min(1, max(0, (6400 - d) / 1400)) * min(1, max(0, (d - 26) / 50)) * (U.uSubm.value > .5 ? 0 : 1) * LAVA.pluma; p.m.visible = k > .01; if (!p.m.visible) continue; p.u.uK.value = k; p.m.position.x = p.q.px; p.m.position.z = p.q.pz; p.m.updateMatrix(); p.m.updateMatrixWorld(true); }
  if (!LAVA.on || LUGAR.aqui !== LAVA.l) { U.uLava.value.y = 0; return; } const l = LAVA.l, v = l.lava, dif = LAVA.alvo - LAVA.y; if (abs(dif) > .001) LAVA.y += max(-LAVA.vel * dt, min(LAVA.vel * dt, dif)); v.y = LAVA.y; un.uObra.value.x = LAVA.anel; if (abs(v.m.position.y - LAVA.y) > 1e-4) { v.m.position.y = LAVA.y; v.m.scale.x = v.m.scale.z = 1 + max(0, LAVA.y - v.y0) * .012; v.m.updateMatrix(); v.m.updateMatrixWorld(true); }
  un.uBrava.value += (LAVA.brava - un.uBrava.value) * min(1, dt * 1.5); const d = hypot(c.x, c.z), perto = d < 330 && l.perto; U.uLava.value.set(LAVA.y, perto ? 2.9 * LAVA.forca * (1 + .06 * sin(U.uT.value * 2.3) + .04 * sin(U.uT.value * 5.1)) * (1 + .5 * un.uBrava.value) : 0, v.r, 0);
  if (d > 60 || c.y < LAVA.y - 2) return; // faíscas e fuligem que sobem da lava
  tb -= dt; if (tb < 0) { tb = (LEVE ? .16 : .06) / (1 + LAVA.brava * 1.5); const a = random() * 6.283, r = sqrt(random()) * (v.r - 3); solta(FAISCA, r * cos(a), LAVA.y + .1, r * sin(a), sorte(-.4, .4) + w.x * .3, sorte(1.2, 3.4), sorte(-.4, .4) + w.y * .3, sorte(2.4, 6), sorte(.012, .030), { grav: -.25, ar: .25 }); }
  tf -= dt; if (tf < 0) { tf = LEVE ? .5 : .24; const a = random() * 6.283, r = sqrt(random()) * (v.r - 2); solta(random() < .5 ? FULIGEM : FUMACA, r * cos(a), LAVA.y + .5, r * sin(a), w.x * .4, sorte(1.4, 2.8), w.y * .4, sorte(6, 10), sorte(1.4, 2.6), { cresce: sorte(.7, 1.3), grav: -.18, ar: .12, op: .16 + .14 * LAVA.brava }); }
}
void HORA;
