// Acabamento da imagem: sombra de contato, brilho, raios de sol, água na lente, cor de cinema e nitidez.
import { THREE, U, V2, V3, V4, R, Q, cena, cenaAgua, cenaTransp, camera, tela, GLSL, PINGOS } from './nucleo.js';
import { HORA, fundo } from './ceu.js';
const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
export const T = { w: 0, h: 0, escala: 1, cena: null, copia: null };
const VT = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const cam = new THREE.Camera(), sc = new THREE.Scene(), ml = new THREE.Mesh(g, null); ml.frustumCulled = false; sc.add(ml);
export function passe(frag, un, op = {}) { return new THREE.ShaderMaterial(Object.assign({ vertexShader: VT, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms: un, depthTest: false, depthWrite: false }, op)); }
export function roda(m, alvo) { ml.material = m; R.setRenderTarget(alvo); R.render(sc, cam); }
export const P = { tProf: { value: null }, tCor: { value: null }, uTam: { value: V4() }, uNF: { value: V2(.12, 9000) }, uProj: { value: new THREE.Matrix4() }, uInvP: { value: new THREE.Matrix4() }, uCamM: { value: new THREE.Matrix4() }, uExpo: { value: .6 }, uSat: { value: 1.1 }, uLinha: { value: V4(0, 1, 0, 0) }, uSubV: { value: 0 }, uGota: { value: 0 }, uSolT: { value: V3() }, uVinh: { value: 1 }, uVida: { value: 0 }, uQuente: { value: 0 } };
const LIN = 'uniform vec2 uNF; float linz(float z){ return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); }\n';
const mCopia = passe(LIN + 'uniform sampler2D tCor; uniform highp sampler2D tProf; void main(){ gl_FragColor=vec4(texture2D(tCor,vUv).rgb,linz(texture2D(tProf,vUv).r)); }', { tCor: P.tCor, tProf: P.tProf, uNF: P.uNF });
// sombra de contato (SAO)
const mSao = passe(LIN + /* glsl */`uniform highp sampler2D tProf; uniform vec4 uTam; uniform mat4 uInvP; 
vec3 pv(vec2 u){ u=(floor(u*uTam.xy)+.5)*uTam.zw; float z=linz(texture2D(tProf,u).r); vec4 a=uInvP*vec4(u*2.-1.,1.,1.); return a.xyz/a.w/(-a.z/a.w)*z; }
void main(){ vec2 c0=(floor(gl_FragCoord.xy)*2.+.5)*uTam.zw; vec3 p=pv(c0); if(-p.z>120.){ gl_FragColor=vec4(1.); return; } vec2 e=uTam.zw; vec3 dx1=pv(c0+vec2(e.x,0.))-p, dx2=p-pv(c0-vec2(e.x,0.)), dy1=pv(c0+vec2(0.,e.y))-p, dy2=p-pv(c0-vec2(0.,e.y));
 vec3 n=normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2,abs(dy1.z)<abs(dy2.z)?dy1:dy2)); float r=.75, rs=min(r/-p.z*uTam.y*.9,uTam.y*.16); float fi=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853, o=0.;
 for(int i=0;i<12;i++){ float f=(float(i)+.5)/12.; float a=fi+float(i)*2.399963; vec2 u=c0+vec2(cos(a),sin(a))*f*rs*uTam.zw; vec3 v=pv(u)-p; float d2=dot(v,v), c=max(dot(v,n)-.012-.0025*-p.z,0.); o+=c/(d2+.04)*max(0.,1.-d2/(r*r)); }
 o=max(0.,1.-o*.30); gl_FragColor=vec4(vec3(mix(o,1.,smoothstep(70.,120.,-p.z))),1.); }`, { tProf: P.tProf, uTam: P.uTam, uInvP: P.uInvP, uNF: P.uNF });
const mSaoB = passe(LIN + /* glsl */`uniform sampler2D tCor; uniform highp sampler2D tProf; uniform vec4 uTam; void main(){ float z=linz(texture2D(tProf,vUv).r), s=0., w=0., me=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 u=vUv+(vec2(x,y)+.5)*uTam.zw*2.; float k=exp(-abs(linz(texture2D(tProf,u).r)-z)*6./max(z*.12,.3)); float c=texture2D(tCor,u).r; me+=c; s+=c*k; w+=k; } float a=(s+.02*me/16.)/(w+.02); gl_FragColor=vec4(mix(vec3(a),vec3(1.),.0),1.); }`, { tCor: { value: null }, tProf: P.tProf, uTam: P.uTam, uNF: P.uNF }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });
// poças e chão molhado: espelham o que aparece na imagem (casas, gente, lampiões). O quanto cada ponto espelha já veio no canal que sobra da cena
const mPoca = Q.ssr ? passe(GLSL + PINGOS + /* glsl */`uniform sampler2D tCop; uniform vec4 uTam; uniform mat4 uProj,uInvP,uCamM; vec4 cop(vec2 u){ return textureLod(tCop,u,0.); }
vec3 pv(vec2 u){ vec4 a=uInvP*vec4(u*2.-1.,1.,1.); return a.xyz/-a.z*cop(u).a; }
void main(){ vec4 c=cop(vUv); float z=c.a; if(z>60.||z<.3) discard; vec3 p=pv(vUv); mat3 M=mat3(uCamM); vec3 w=M*p; if(w.y>-.1) discard; vec2 o=uTam.zw*3.;
 float a=abs((M*pv(vUv+vec2(0.,o.y))).y-w.y), b=abs((M*pv(vUv-vec2(0.,o.y))).y-w.y), d=abs((M*pv(vUv+vec2(o.x,0.))).y-w.y), e=abs((M*pv(vUv-vec2(o.x,0.))).y-w.y), pl=z*o.y/uProj[1][1]*2.; if(max(min(a,b),min(d,e))>pl*.55+.006) discard;
 vec2 W=w.xz+uCamM[3].xz; float di=length(w), po=smoothstep(.50,.60,texture2D(uRuido,W*.083).r*.6+texture2D(uRuido,W*.37).g*.4); vec2 j=((textureLod(uRuido,W*2.3,1.).rg-.5)*.16+(textureLod(uRuido,W*7.9,1.).gb-.5)*.10)*mix(1.,.05,po); if(po>.01&&di<24.&&uTemp.x>.01) j+=pingos(W,uTemp.x)*po*smoothstep(24.,8.,di)*.10;
 vec3 R=reflect(w/di,normalize(vec3(j.x,1.,j.y))); R.y=max(R.y,.015); vec3 rv=normalize(R*M); float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), passo=max(.16,z*.045); vec3 q=p+rv*passo*(.35+jt), ant=p; bool fora=true; vec4 r=vec4(0.);
 for(int i=0;i<PASSOS;i++){ vec4 k=uProj*vec4(q,1.); if(k.w<=0.) break; vec2 u=k.xy/k.w*.5+.5; if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))) break; float zz=cop(u).a, dz=-q.z-zz; if(dz>0.){ if(fora&&zz<900.){ vec3 lo=ant, hi=q; float df=dz; for(int n=0;n<5;n++){ vec3 md=(lo+hi)*.5; k=uProj*vec4(md,1.); vec2 uu=k.xy/k.w*.5+.5; float dd=-md.z-cop(uu).a; if(dd>0.){ hi=md; u=uu; df=dd; } else lo=md; } if(df<.25+passo*.2){ vec2 bo=smoothstep(vec2(0.),vec2(.06,.02),u)*smoothstep(vec2(1.),vec2(.94,.90),u); r=vec4(min(cop(u).rgb,vec3(9.)),bo.x*bo.y*(1.-float(i)/float(PASSOS)*.5)); break; } } fora=false; } else fora=true; ant=q; passo*=1.23; q+=rv*passo; }
 if(r.a<.01) discard; gl_FragColor=vec4(mix(c.rgb,r.rgb,r.a*smoothstep(60.,40.,z)),1.); }`.replace(/PASSOS/g, String(Math.max(14, Q.ssr | 0))), Object.assign({ tCop: { value: null }, uTam: P.uTam, uProj: P.uProj, uInvP: P.uInvP, uCamM: P.uCamM }, U), { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstAlphaFactor, blendDst: THREE.DstAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }) : null;
// brilho
const mDesce = passe('uniform sampler2D tCor; uniform vec2 uPx; uniform float uLim; void main(){ vec2 e=uPx; vec3 a=texture2D(tCor,vUv).rgb*4.; a+=texture2D(tCor,vUv+vec2(e.x,e.y)).rgb+texture2D(tCor,vUv+vec2(-e.x,e.y)).rgb+texture2D(tCor,vUv+vec2(e.x,-e.y)).rgb+texture2D(tCor,vUv-e).rgb; a/=8.; a=min(a,vec3(60.)); if(uLim>0.){ float l=max(a.r,max(a.g,a.b)); a*=smoothstep(uLim,uLim*2.6,l); } gl_FragColor=vec4(a,1.); }', { tCor: { value: null }, uPx: { value: V2() }, uLim: { value: 0 } });
const mSobe = passe('uniform sampler2D tCor; uniform vec2 uPx; void main(){ vec2 e=uPx; vec3 a=texture2D(tCor,vUv).rgb*4.+(texture2D(tCor,vUv+vec2(e.x,0.)).rgb+texture2D(tCor,vUv-vec2(e.x,0.)).rgb+texture2D(tCor,vUv+vec2(0.,e.y)).rgb+texture2D(tCor,vUv-vec2(0.,e.y)).rgb)*2.+texture2D(tCor,vUv+e).rgb+texture2D(tCor,vUv-e).rgb+texture2D(tCor,vUv+vec2(e.x,-e.y)).rgb+texture2D(tCor,vUv+vec2(-e.x,e.y)).rgb; gl_FragColor=vec4(a/16.,1.); }', { tCor: { value: null }, uPx: { value: V2() } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
// raios de sol
const mRaio1 = passe(LIN + 'uniform sampler2D tCor; uniform highp sampler2D tProf; uniform vec3 uSolT; uniform vec4 uTam; void main(){ float z=linz(texture2D(tProf,vUv).r); vec2 d=(vUv-uSolT.xy)*vec2(uTam.x/uTam.y,1.); float m=smoothstep(600.,2500.,z)*exp(-dot(d,d)*5.); gl_FragColor=vec4(min(texture2D(tCor,vUv).rgb,vec3(6.))*m,1.); }', { tCor: P.tCor, tProf: P.tProf, uSolT: P.uSolT, uNF: P.uNF, uTam: P.uTam });
const mRaio2 = passe(`uniform sampler2D tCor; uniform vec3 uSolT; void main(){ vec2 d=(uSolT.xy-vUv)*.72/float(${Math.max(1, Q.raios)}); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec2 u=vUv+d*j; vec3 s=vec3(0.); float w=1., t=0.; for(int i=0;i<${Math.max(1, Q.raios)};i++){ s+=texture2D(tCor,u).rgb*w; t+=w; w*=.955; u+=d; } gl_FragColor=vec4(s/t*uSolT.z,1.); }`, { tCor: { value: null }, uSolT: P.uSolT });
// feixes de luz debaixo d'água (pequenos e borrados, para ficarem macios)
const mFeixe = passe(GLSL + LIN + `uniform highp sampler2D tProf; uniform mat4 uInvP,uCamM; void main(){ float z=linz(texture2D(tProf,vUv).r); vec4 a=uInvP*vec4(vUv*2.-1.,1.,1.); vec3 rv=a.xyz/a.w; float dist=min(length(rv)/-rv.z*z,30.); vec3 rd=normalize(mat3(uCamM)*rv); float fe=0., jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); for(int i=0;i<16;i++){ float s=(float(i)+jt)*dist/16.; vec3 p=cameraPosition+rd*s; float h=uMare-p.y; if(h>0.){ vec2 q=p.xz+uSolDir.xz/max(uSolDir.y,.3)*h; float k=textureLod(uCaust,q/8.,1.8).r*.75+textureLod(uCaust,q.yx/19.,1.5).r*.35; fe+=k*k*k*exp(-h*.09-s*.05)*smoothstep(0.,.4,h); } } gl_FragColor=vec4(vec3(fe*dist/16.*(.30+1.5*pow(max(dot(rd,uSolDir),0.),5.))),1.); }`, Object.assign({ tProf: P.tProf, uInvP: P.uInvP, uCamM: P.uCamM, uNF: P.uNF }, U));
const mBorra = passe('uniform sampler2D tCor; uniform vec2 uPx; void main(){ vec3 s=vec3(0.); for(int y=-2;y<=1;y++) for(int x=-2;x<=1;x++) s+=texture2D(tCor,vUv+(vec2(x,y)+.5)*uPx*1.6).rgb; gl_FragColor=vec4(s/16.,1.); }', { tCor: { value: null }, uPx: { value: V2() } });
// adaptação do olho: mede a claridade da cena e ajusta a exposição devagar
const mOlho = passe('uniform sampler2D tCor,tAnt; uniform float uK; void main(){ float s=0., w=0.; for(int y=0;y<9;y++) for(int x=0;x<9;x++){ vec2 u=(vec2(x,y)+.5)/9.; vec3 c=min(textureLod(tCor,u,0.).rgb,vec3(6.)); float k=exp(-dot(u-.5,u-.5)*3.); s+=log(dot(c,vec3(.2126,.7152,.0722))+.003)*k; w+=k; } float a=exp(s/w), b=texture2D(tAnt,vec2(.5)).r; gl_FragColor=vec4(mix(b,a,uK)); }', { tCor: P.tCor, tAnt: { value: null }, uK: { value: 1 } });
let olA = new THREE.WebGLRenderTarget(1, 1, { ...HF, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), olB = olA.clone(), olT = -1; export const OLHO = { ja: true, chave: .30, min: .60, max: 1.30, f: .55 };
// imagem final
const mFinal = passe(GLSL + LIN + /* glsl */`uniform sampler2D tCor,tBri,tRai,tOlho; uniform vec4 uOlho; uniform highp sampler2D tProf; uniform vec4 uTam,uLinha; uniform float uExpo,uSat,uSubV,uGota,uVinh,uVida,uQuente; uniform mat4 uInvP,uCamM; 
vec3 filme(vec3 x){ // curva de filme: escuros firmes, claros suaves, cor viva
  const float P=1.0,a=1.06,m=.24,l=.36,c=1.28,b=.0; float l0=((P-m)*l)/a,S0=m+l0,S1=m+a*l0,C2=(a*P)/(P-S1),CP=-C2/P; vec3 w0=1.-smoothstep(vec3(0.),vec3(m),x),w2=step(vec3(m+l0),x),w1=1.-w0-w2; vec3 T=m*pow(max(x,0.)/m,vec3(c))+b, S=P-(P-S1)*exp(CP*(x-S0)), L=m+a*(x-m); return T*w0+L*w1+S*w2; }
void main(){
  vec2 u=vUv; vec4 q=uInvP*vec4(vUv*2.-1.,-1.,1.); vec3 pn=(uCamM*vec4(q.xyz/q.w,1.)).xyz; float dl=(uLinha.w-dot(uLinha.xyz,pn)); float sub=uSubV>.001?smoothstep(-.0015,.0015,dl):0., men=uSubV>.001?exp(-abs(dl)*260.):0.;
  if(sub>.0) u+=vec2(sin(vUv.y*23.+uT*1.7),cos(vUv.x*19.+uT*1.4))*.0016*sub;
  if(uGota>.01){ vec2 gq=vUv*vec2(uTam.x/uTam.y,1.)*vec2(3.2,2.2)+vec2(0.,uT*.05*0.); vec2 n=texture2D(uRuido,gq*.35).rg-.5; vec2 n2=texture2D(uRuido,gq*.9+vec2(0.,uT*.02)).rg-.5; float gm=smoothstep(.62-uGota*.35,.72-uGota*.3,texture2D(uRuido,gq*.42+vec2(0.,uT*.012)).b); u+=(n*.05+n2*.03)*gm*uGota; }
  vec3 c=texture2D(tCor,u).rgb; float z=linz(texture2D(tProf,u).r); vec4 a=uInvP*vec4(u*2.-1.,1.,1.); vec3 rv=a.xyz/a.w; float dist=length(rv)/-rv.z*z; vec3 rd=normalize(mat3(uCamM)*rv);
  if(sub>0.){ // debaixo d'água: some a cor com a distância, luz em feixes
    float pc=max(uMare-cameraPosition.y,0.); vec3 K=vec3(.17,.060,.040), Tr=exp(-K*dist); vec3 luz=uSolCor*max(uSolDir.y,.12)*.32+ceuEm(vec3(0.,1.,0.),6.)*1.1; float cima=smoothstep(-.8,.9,rd.y); vec3 az=luz*mix(vec3(.003,.045,.085),vec3(.016,.165,.235),cima)*exp(-K*pc*.7)*(1.+.9*pow(max(dot(rd,uSolDir),0.),4.));
    vec3 cu=c*.58*Tr+az*(1.-Tr)*1.45+luz*vec3(.09,.42,.46)*texture2D(tRai,vUv).r*.030; float lc=dot(cu,vec3(.2,.6,.2)); c=mix(c,max(mix(vec3(lc),cu,1.12),0.),sub); }
  c=mix(c,c*.35+vec3(.02,.05,.06)*uExpo,men*.7);
  c+=texture2D(tBri,vUv).rgb*.055*(1.+sub*1.2)+(uSubm>.5?vec3(0.):texture2D(tRai,vUv).rgb*.42*(1.-sub));
  c*=uExpo*clamp(pow(uOlho.x/max(texture2D(tOlho,vec2(.5)).r*uExpo,1e-3),uOlho.w),uOlho.y,uOlho.z); vec2 vv=(vUv-.5)*vec2(1.05,1.); c*=1.-dot(vv,vv)*.62*uVinh;
  float lu=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(lu),c,uSat),0.); c=mix(c*vec3(.955,1.0,1.045),c*mix(vec3(1.03,1.0,.965),vec3(1.10,.965,.80),uQuente),smoothstep(.05,.85,lu));
  c=filme(c); c=pow(c,vec3(1./2.2)); if(uVida>0.) c=mix(c,vec3(c.r*.6+.25,c.g*.3,c.b*.3),uVida*smoothstep(.2,.9,length(vUv-.5)));
  float gr=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5; c+=gr*.011; gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114))); }`,
  Object.assign({ tOlho: { value: null }, uOlho: { value: V4(.3, .6, 1.3, .55) }, tCor: P.tCor, tBri: { value: null }, tRai: { value: null }, tProf: P.tProf, uTam: P.uTam, uLinha: P.uLinha, uExpo: P.uExpo, uSat: P.uSat, uSubV: P.uSubV, uGota: P.uGota, uVinh: P.uVinh, uVida: P.uVida, uQuente: P.uQuente, uInvP: P.uInvP, uCamM: P.uCamM, uNF: P.uNF }, U));
// contornos lisos + nitidez, já na tela
const mTela = passe(/* glsl */`uniform sampler2D tCor; uniform vec2 uPx; uniform float uNit;
void main(){ vec2 e=uPx; vec4 m=texture2D(tCor,vUv); float a=texture2D(tCor,vUv+vec2(-e.x,-e.y)).a,b=texture2D(tCor,vUv+vec2(e.x,-e.y)).a,c=texture2D(tCor,vUv+vec2(-e.x,e.y)).a,d=texture2D(tCor,vUv+e).a; float mn=min(m.a,min(min(a,b),min(c,d))),mx=max(m.a,max(max(a,b),max(c,d)));
 vec3 o=m.rgb; if(mx-mn>max(.045,mx*.11)){ vec2 dir=vec2(-((a+b)-(c+d)),((a+c)-(b+d))); float rd=max((a+b+c+d)*.03125,.0078125), rc=1./(min(abs(dir.x),abs(dir.y))+rd); dir=clamp(dir*rc,-6.,6.)*e; vec3 r1=.5*(texture2D(tCor,vUv+dir*(1./3.-.5)).rgb+texture2D(tCor,vUv+dir*(2./3.-.5)).rgb); vec3 r2=r1*.5+.25*(texture2D(tCor,vUv-dir*.5).rgb+texture2D(tCor,vUv+dir*.5).rgb); float l=dot(r2,vec3(.299,.587,.114)); o=(l<mn||l>mx)?r1:r2; }
 vec3 n=texture2D(tCor,vUv+vec2(0.,e.y)).rgb+texture2D(tCor,vUv-vec2(0.,e.y)).rgb+texture2D(tCor,vUv+vec2(e.x,0.)).rgb+texture2D(tCor,vUv-vec2(e.x,0.)).rgb; float amp=sqrt(clamp(min(mn,1.-mx)/max(mx,.01),0.,1.)); float w=-amp*uNit; o=clamp((o+n*w)/(1.+4.*w),0.,1.); gl_FragColor=vec4(o,1.); }`, { tCor: { value: null }, uPx: { value: V2() }, uNit: { value: .14 } });

let rtSao, rtBri = [], rtR1, rtR2, rtLdr;
export function tamanho(forca) {
  const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2.5), k = Math.min(1, Math.sqrt(Q.px * T.escala * T.escala / (W * H * dpr * dpr))); const w = Math.max(64, Math.round(W * dpr * k)), h = Math.max(64, Math.round(H * dpr * k)); if (!forca && w === T.w && h === T.h) return; T.w = w; T.h = h;
  const sx = Math.min(W * dpr, w * 1.5), cw = Math.round(sx), ch = Math.round(sx * H / W); R.setSize(cw, ch, false); tela.style.width = '100%'; tela.style.height = '100%'; camera.aspect = W / H; camera.updateProjectionMatrix();
  for (const r of [T.cena, T.copia, rtSao, rtR1, rtR2, rtLdr, ...rtBri]) if (r) { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); }
  const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); T.cena = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, samples: Q.msaa, depthBuffer: true, depthTexture: dt, generateMipmaps: false });
  T.copia = new THREE.WebGLRenderTarget(w, h, HF); if (Q.sao) rtSao = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { ...HF, type: THREE.UnsignedByteType }); rtR1 = new THREE.WebGLRenderTarget(w >> 2, h >> 2, HF); rtR2 = new THREE.WebGLRenderTarget(w >> 2, h >> 2, HF); rtLdr = new THREE.WebGLRenderTarget(w, h, { ...HF, type: THREE.UnsignedByteType });
  rtBri = []; let a = w >> 1, b = h >> 1; for (let i = 0; i < Q.bloom && Math.min(a, b) > 6; i++) { rtBri.push(new THREE.WebGLRenderTarget(a, b, HF)); a >>= 1; b >>= 1; }
  P.tCor.value = T.cena.texture; P.tProf.value = dt; P.uTam.value.set(w, h, 1 / w, 1 / h);
}
const _s = V3();
export function desenha() {
  camera.updateMatrixWorld(); P.uInvP.value.copy(camera.projectionMatrixInverse); P.uProj.value.copy(camera.projectionMatrix); P.uCamM.value.copy(camera.matrixWorld); P.uNF.value.set(camera.near, camera.far); P.uExpo.value = HORA.expo * (P.expoMul || 1); P.uSat.value = HORA.sat; P.uQuente.value = HORA.quente || 0; R.info.reset();
  // 1. tudo que é sólido
  R.setRenderTarget(T.cena); R.setClearColor(0, 1); R.clear(true, true, false); R.render(cena, camera);
  // 2. sombra de contato
  if (Q.sao) { roda(mSao, rtSao); mSaoB.uniforms.tCor.value = rtSao.texture; roda(mSaoB, T.cena); }
  // 3. cópia (cor + distância) que a água usa para mostrar o fundo e os reflexos
  roda(mCopia, T.copia); if (mPoca && U.uTemp.value.y > .04 && U.uSubm.value < .5) { mPoca.uniforms.tCop.value = T.copia.texture; roda(mPoca, T.cena); }
  // 4. água e transparências
  R.setRenderTarget(T.cena); R.render(cenaAgua, camera); R.render(cenaTransp, camera);
  // 5. brilho
  let ant = T.cena; rtBri.forEach((r, i) => { mDesce.uniforms.tCor.value = ant.texture; mDesce.uniforms.uPx.value.set(1 / ant.width, 1 / ant.height); mDesce.uniforms.uLim.value = i === 0 ? .55 / P.uExpo.value : 0; roda(mDesce, r); ant = r; });
  for (let i = rtBri.length - 2; i >= 0; i--) { const s = rtBri[i + 1]; mSobe.uniforms.tCor.value = s.texture; mSobe.uniforms.uPx.value.set(1 / s.width, 1 / s.height); roda(mSobe, rtBri[i]); }
  // 6. raios de sol
  let forca = 0; if (U.uSubm.value > .5) { roda(mFeixe, rtR1); mBorra.uniforms.tCor.value = rtR1.texture; mBorra.uniforms.uPx.value.set(1 / rtR1.width, 1 / rtR1.height); roda(mBorra, rtR2); } else if (Q.raios) { _s.copy(U.uSolDir.value).multiplyScalar(4000).add(camera.position).project(camera); const f = Math.max(Math.abs(_s.x), Math.abs(_s.y)); const fr = U.uSolDir.value.dot(camera.getWorldDirection(V3())); forca = fr > 0 ? Math.max(0, 1 - Math.max(0, f - .9) / .7) * Math.min(1, fr * 3) * (.62 - .34 * (HORA.quente || 0)) * (1 - U.uTemp.value.z) : 0; P.uSolT.value.set(_s.x * .5 + .5, _s.y * .5 + .5, forca); }
  if (forca > .01) { roda(mRaio1, rtR1); mRaio2.uniforms.tCor.value = rtR1.texture; roda(mRaio2, rtR2); } else if (U.uSubm.value < .5) { R.setRenderTarget(rtR2); R.setClearColor(0, 1); R.clear(true, false, false); }
  { const t = U.uT.value, dt = Math.abs(t - olT); olT = t; mOlho.uniforms.tAnt.value = olA.texture; mOlho.uniforms.uK.value = OLHO.ja || dt > 2 ? 1 : 1 - Math.exp(-dt * 1.5); OLHO.ja = false; roda(mOlho, olB); [olA, olB] = [olB, olA]; mFinal.uniforms.tOlho.value = olA.texture; mFinal.uniforms.uOlho.value.set(OLHO.chave, OLHO.min, THREE.MathUtils.lerp(OLHO.max, 1.05, HORA.luz || 0), OLHO.f); }
  // 7. imagem final
  mFinal.uniforms.tBri.value = rtBri.length ? rtBri[0].texture : rtR2.texture; mFinal.uniforms.tRai.value = rtR2.texture; roda(mFinal, rtLdr);
  mTela.uniforms.tCor.value = rtLdr.texture; mTela.uniforms.uPx.value.set(1 / T.w, 1 / T.h); roda(mTela, null);
}
