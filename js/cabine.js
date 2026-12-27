// O fundo vivo do menu: a abertura (pôr do sol, mar em perspectiva, o navio e o nome em chamas) e a cabine do capitão,
// com o mar passando de verdade atrás das janelas, lampião que balança, velas, poeira na luz e o pirata de pé no tapete.
// A foto da cabine vem em camadas de luz (janela, lampião, velas) e é recomposta aqui; tudo sai na mesma tela do jogo.
import { THREE, U, V2, V3, V4, R, Q, NLUZ, cena, tela, modelo, textura, revive, sombreia, base } from './nucleo.js';
import { passe, roda } from './pos.js';
import { PIR, carregaPirata, prende, solta, punho, acalma, detalhe } from './pirata.js';
import { carregaArmas } from './armas.js';
import { TROCA } from './troca.js';
import { VD, PE, POUSO, anima as vive, arrumaTudo, maoDoLampiao, ensaia } from './vida.js';
import { MENU, focado } from './menu.js';
import { AP } from './aparelho.js';
import { pirata, vesteNo } from './perfil.js';
const { sin, cos, tan, atan2, min, max, abs, exp, sqrt, PI, random } = Math, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mi = (a, b, k) => a + (b - a) * k, H = document.documentElement, RAD = PI / 180;
export const CAB = { cena: 'abertura', viva: false, pirata: false, ligada: true, pronta: false, t: 0 };
const POUCO = matchMedia('(prefers-reduced-motion:reduce)').matches ? .25 : 1, LEVE = Q.nome === 'leve';

// ---------------------------------------------------------------- a câmera da foto da cabine: tangente por largura e por altura da imagem, linha do horizonte, lugar e giro
const TX = 1.16129, TY = .653226, HZ = .313333, OLHO = V3(1.20, 1.50, 2.40), GIRO = 19 * RAD, FOCO = .135, PX = 1.374, PY = -2.443;
const PEND = V3(-.10, 2.27, -.85), PRO = -(PE.x - OLHO.x) * sin(GIRO) - (PE.z - OLHO.z) * cos(GIRO), UP = .5 + ((PE.x - OLHO.x) * cos(GIRO) - (PE.z - OLHO.z) * sin(GIRO)) / PRO / TX, ALTM = 1 / PRO / TY; // pés do pirata, prego do lampião, onde o pirata aparece na foto e quanto da altura vale um metro
const VELAS = [[.32774, .51558, .150, .02375], [.35051, .53696, .147, .02134], [.31588, .55066, .146, .0201]];
/** as três horas: cor da janela, força do lampião e das velas, céu, água, sol ou lua [direção, altura, tamanho] e claridade geral */
const HORAS = [
  { jan: [1.62, 1.60, 1.50], fogo: .42, vela: .70, ceu: 1.55, tom: [1, 1, 1], fundo: [.006, .060, .085], crista: [.020, .150, .150], ast: [44, 30, .8], cor: [1.1, 1.05, .95], expo: .98, ar: .030 },
  { jan: [1.95, .84, .33], fogo: 1, vela: 1, ceu: 1.12, tom: [1.30, .74, .40], fundo: [.030, .016, .022], crista: [.22, .075, .030], ast: [3.0, 1.5, .95], cor: [3.4, 1.55, .46], expo: 1.04, ar: .052 },
  { jan: [.150, .255, .52], fogo: 1.22, vela: 1.30, ceu: 1.05, tom: [1, 1, 1], fundo: [.004, .010, .022], crista: [.010, .030, .050], ast: [2.0, 4.4, .62], cor: [1.05, 1.16, 1.32], expo: 1.22, ar: .040 },
];
const RUIDO = /* glsl */`float r1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ru(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(r1(i),r1(i+vec2(1.,0.)),f.x),mix(r1(i+vec2(0.,1.)),r1(i+vec2(1.,1.)),f.x),f.y); }
`, FILME = /* glsl */`vec3 filme(vec3 x){ x=max(x,0.)*1.1; x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); return mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,step(vec3(.0031308),x)); }
`;

// ---------------------------------------------------------------- céu e mar vistos do navio (usados na abertura e nas janelas)
const un = { tN: { value: null }, tF: { value: null }, tV: { value: null }, tM: { value: null }, tP: { value: null }, tRu: U.uRuido, tC0: { value: null }, tC1: { value: null }, tNav: { value: null }, tNo: { value: null },
  uVis: { value: V4(.5, .5, 1, 1) }, uGira: { value: V2() }, uCeuK: { value: V4(0, 1, 1, 1) }, uOlho: { value: V3(0, 3, 0) }, uAst: { value: V3(0, .03, 1) }, uAstK: { value: V2(.9, 1) }, uAstC: { value: V3(1, 1, 1) }, uFundo: { value: V3() }, uCrista: { value: V3() }, uPx: { value: .001 }, uEst: { value: 0 }, uCeuW: { value: V2(1, 1) }, uTom: { value: V3(1, 1, 1) },
  uCorte: { value: V4(0, 0, 1, 1) }, uPar: { value: V3() }, uT2: { value: 0 }, uJan: { value: V3(1, 1, 1) }, uFogo: { value: 1 }, uVela: { value: 1 }, uExpo: { value: 1 }, uAr: { value: .05 }, uTurvo: { value: 0 }, uEsc: { value: 0 }, uAsp: { value: 16 / 9 }, uClaro: { value: 1 }, uLado: { value: 0 },
  uNav: { value: V4(0, 60, 30.4, 34.2) }, uNavK: { value: V4(0, 0, 1, 0) }, uNome: { value: V4(0, 0, 1, 1) }, uFo: { value: 0 }, /** lampião perto da mesa: lugar na foto, clarão e sombra do pé */ uLamp: { value: V4(0, 0, 0, 0) } };
const MAR = /* glsl */`uniform sampler2D tRu,tC0,tC1; uniform vec4 uVis,uCeuK; uniform vec3 uOlho,uAst,uAstC,uFundo,uCrista; uniform vec2 uGira,uAstK,uCeuW; uniform vec3 uTom; uniform float uT2,uPx,uEst;
vec3 raio(vec2 s){ vec2 a=vec2(s.x-uVis.x,uVis.y-s.y)*uVis.zw; float c=cos(uGira.y),z=sin(uGira.y); a=vec2(c*a.x-z*a.y,z*a.x+c*a.y); c=cos(uGira.x); z=sin(uGira.x); return normalize(vec3(c*a.x+z,a.y,c-z*a.x)); }
vec3 ceuDe(vec3 d,float lod){ float az=(atan(d.x,d.z)-atan(uAst.x,uAst.z))*57.29578, el=asin(clamp(d.y,0.,1.))*57.29578; vec2 v=vec2(az*uCeuW.x/144.+.5,1.-clamp(el*uCeuW.y/52.,.007,.995)); vec3 c=textureLod(tC0,v,lod).rgb; c=c*c*uCeuK.y; if(uCeuK.x>.002){ vec3 b=textureLod(tC1,v,lod).rgb; c=mix(c,b*b*uCeuK.z,uCeuK.x); } return c*uTom; }
vec3 astro(vec3 d,float disco){ float a=acos(clamp(dot(d,uAst),-1.,1.))*57.29578, r=uAstK.x; return uAstC*uAstK.y*(smoothstep(r*1.10,r*.90,a)*disco*1.6+exp(-a*a/(r*r*7.))*.55+exp(-a/(r*6.5))*.20); }
const vec4 ON[6]=vec4[6](vec4(.50,.866,.21,.40),vec4(-.342,.94,.37,.25),vec4(.90,.436,.62,.150),vec4(.174,.985,1.05,.095),vec4(-.78,.626,1.85,.050),vec4(.62,.785,3.1,.026));
float onda(vec2 p,float pe,float fino){ vec4 w=textureLod(tRu,p*.0067+uT2*.0011,0.); vec2 w2=textureLod(tRu,p.yx*.021-uT2*.0022,0.).rg; float h=0.;
  for(int i=0;i<OIT;i++){ vec4 o=ON[i]; float k=dot(o.xy,p)*o.z-uT2*sqrt(9.8*o.z)*.72+(i<3?w.r+w.g*.5:w2.x+w2.y)*7.; float s=1.-abs(sin(k*.5)); h+=o.w*s*sqrt(s)*(1.-smoothstep(.55,2.4,pe*o.z)); }
  if(fino>.5){ h+=(textureLod(tRu,p*.057+vec2(uT2*.011,-uT2*.008),log2(max(pe*44.,1.))).g-.5)*.17; h+=(textureLod(tRu,p*.29-vec2(uT2*.034,uT2*.026),log2(max(pe*230.,1.))).g-.5)*.052; } return h; }
#ifdef NAVIO
uniform sampler2D tNav; uniform vec4 uNav,uNavK;
// o navio é uma figura em pé no mar: "placa" diz onde o olhar a encontra (lado, altura); "figura" devolve cor e cobertura
vec2 placa(vec3 d){ vec3 n=vec3(sin(uNav.x),0.,cos(uNav.x)); float q=dot(d,n); if(q<1e-4) return vec2(999.); float k=uNav.y/q; return vec2((d.x*n.z-d.z*n.x)*k,uOlho.x+d.y*k); }
vec4 figura(vec2 c,float lod){ c.y-=uNavK.y; float a=uNavK.x; c=vec2(cos(a)*c.x-sin(a)*c.y,sin(a)*c.x+cos(a)*c.y); vec2 u=vec2(.525+c.x/uNav.z,.872-c.y/uNav.w); if(u.x<.004||u.x>.996||u.y<.004||u.y>.996) return vec4(0.);
  vec4 t=textureLod(tNav,u,lod); vec3 k=t.rgb*t.rgb; float lu=dot(k,vec3(.35,.5,.15)); vec2 f=vec2((u.x-.44)*1.7,u.y-.56); float tr=smoothstep(.10,.34,lu)*smoothstep(.80,.60,u.y); k=k*vec3(.60,.36,.27)+uAstC*tr*lu*.34*exp(-dot(f,f)*4.5); k+=uAstC*vec3(.05,.035,.03)*smoothstep(.62,.95,u.y)*.35; return vec4(k,t.a); }
float nivel(float x){ return .10-x*.036; }
#endif
vec3 fora(vec2 s,out float lonj){ vec3 d=raio(s), o=vec3(0.,uOlho.x,uOlho.y); lonj=1.;
  vec3 hz=ceuDe(normalize(vec3(d.x,.012,d.z)),2.);
  if(d.y>-.0012){ vec3 c=ceuDe(d,0.)+astro(d,1.);
    #ifdef NAVIO
    vec4 n=figura(placa(d),log2(max(uPx*uNav.y*900./uNav.w,1.))); c=mix(c,n.rgb,n.a);
    #endif
    return c; }
  float t=uOlho.x/-d.y, pe=t*uPx/max(-d.y,.03)*.5; vec2 p=o.xz+d.xz*t; for(int i=0;i<REF;i++){ t=(uOlho.x-onda(p,pe,0.))/-d.y; p=o.xz+d.xz*max(t,.3); }
  float e=max(.045,pe*1.15), h0=onda(p,pe,1.), hx=onda(p+vec2(e,0.),pe,1.), hz2=onda(p+vec2(0.,e),pe,1.); float rug=1.-exp(-t*.0085); vec3 n=normalize(vec3(h0-hx,e*mix(1.05,2.1,rug),h0-hz2));
  float cv=max(dot(n,-d),0.), F=.02+.98*pow(1.-cv,5.); F=min(F,mix(.92,.70,rug)); vec3 r=reflect(d,n); r.y=abs(r.y)+.015+.13*rug; r=normalize(r);
  vec3 re=ceuDe(r,1.5+2.2*rug); float so=1.;
  #ifdef NAVIO
  vec2 pl=placa(d); { float nv0=nivel(pl.x), ab=max(nv0-pl.y,0.); vec2 q=vec2(pl.x+n.x/n.y*(1.5+ab*3.2),nv0+ab*(1.05+.0*rug)+max(-n.z/n.y,-.12)*(1.+ab*2.6)); vec4 nv=figura(vec2(q.x,max(q.y,.25)),1.2+1.6*smoothstep(0.,9.,ab)); re=mix(re,nv.rgb*.60,smoothstep(0.,.8,nv.a)*.95); so=1.-nv.a; }
  #endif
  vec3 ag=uFundo+uCrista*pow(clamp(h0*1.05,0.,1.),2.)*(.35+.65*max(dot(normalize(d.xz),normalize(uAst.xz)),0.));
  vec3 c=mix(ag,re,F); float g=max(dot(normalize(reflect(d,normalize(n*vec3(1.,mix(1.,.62,rug),1.)))),uAst),0.); c+=uAstC*uAstK.y*so*(pow(g,mix(520.,190.,rug))*2.6+pow(g,34.)*.17);
  vec3 dh=normalize(vec3(d.x,0.,d.z)); float az=abs(atan(dh.x,dh.z)-atan(uAst.x,uAst.z))*57.3; float br=textureLod(tRu,vec2(p.x*.050,p.y*.017)+uT2*.012,log2(max(pe*9.,1.))).g; c+=uAstC*uAstK.y*so*rug*exp(-az*az/(18.+240.*exp(-t*.02)))*(.10+.75*smoothstep(.50,.78,br))*.62;
  #ifdef ESTEIRA
  { float x=p.x+(textureLod(tRu,p*.013,0.).r-.5)*3.*smoothstep(0.,60.,t), z=t, w=2.6+z*.036; float m=smoothstep(w,w*.35,abs(x))*.85+smoothstep(w*.28,0.,abs(abs(x)-w))*.9; float q=textureLod(tRu,p*vec2(.13,.075),log2(max(pe*50.,1.))).g*.62+textureLod(tRu,p*.31,log2(max(pe*150.,1.))).b*.38; c=mix(c,(hz*.55+uAstC*.10)*1.1+.04,m*smoothstep(.42,.72,q+.12*exp(-z*.02))*exp(-z*.010)*uEst); }
  #endif
  c=mix(c,hz,1.-exp(-max(t-30.,0.)*.0011)); lonj=0.;
  #ifdef NAVIO
  { vec4 nv=figura(pl,log2(max(uPx*uNav.y*900./uNav.w,1.))); vec3 hh=d*(uNav.y/dot(d,vec3(sin(uNav.x),0.,cos(uNav.x)))); float ag2=onda(hh.xz+vec2(0.,uOlho.y),.1,0.)*.42+nivel(pl.x)-.12, yy=pl.y; c=mix(c,nv.rgb*mix(.40,1.,smoothstep(.0,1.3,yy-ag2)),nv.a*smoothstep(-.06,.10,yy-ag2)); float esp=exp(-pow((yy-ag2+.04)/.11,2.))*smoothstep(.0,.25,nv.a)*smoothstep(.38,.72,br); c=mix(c,hz*.62,esp*.5); }
  #endif
  return c; }
`.replace(/OIT/g, LEVE ? '5' : '6').replace(/REF/g, LEVE ? '1' : '2');

// ---------------------------------------------------------------- a abertura
const mAb = passe(/* glsl */`#define NAVIO
uniform float uClaro,uEsc; uniform float uAsp;
${RUIDO}${FILME}${MAR}void main(){ vec2 s=vec2(vUv.x,1.-vUv.y); float l; vec3 c=fora(s,l); c=c/(1.+max(max(c.r,max(c.g,c.b))-.80,0.)*.62); c=pow(max(c,0.),vec3(.5)); { float l2=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l2),c,1.14); c=mix(c,c*c*(3.-2.*c),.55); } vec2 w=(s-vec2(.5,.52))*vec2(min(uAsp,1.9)/1.78,1.); c*=1.-.78*smoothstep(.10,.60,dot(w,w)); c*=1.-uEsc; c=c*uClaro+(r1(gl_FragCoord.xy*.013+fract(uT2)*7.)-.5)*.012; gl_FragColor=vec4(c,1.); }`, un);

// ---------------------------------------------------------------- a cabine
const mCab = passe(/* glsl */`#define ESTEIRA
uniform sampler2D tN,tF,tV,tM,tP; uniform vec4 uCorte; uniform vec3 uPar,uJan; uniform float uFogo,uVela,uExpo,uAr,uTurvo,uEsc,uAsp,uClaro,uLado; uniform vec4 uLamp;
${RUIDO}${FILME}${MAR}vec3 dec(vec3 c){ return pow(c,vec3(2.4))*3.; }
vec3 pega(sampler2D t,vec2 q){ if(uTurvo<.05) return dec(texture2D(t,q).rgb); float L=uTurvo; vec2 e=vec2(.5625,1.)*exp2(L)*.00072; vec3 a=textureLod(t,q+e*vec2(.38,.92),L).rgb+textureLod(t,q+e*vec2(-.92,.38),L).rgb+textureLod(t,q+e*vec2(-.38,-.92),L).rgb+textureLod(t,q+e*vec2(.92,-.38),L).rgb+textureLod(t,q,L).rgb; return dec(a*.2); }
void main(){
  vec2 s=vec2(vUv.x,1.-vUv.y), u=uCorte.xy+s*uCorte.zw, q=u; for(int i=0;i<4;i++) q=u+uPar.xy*(textureLod(tP,q,0.).r-uPar.z); q=clamp(q,vec2(.0015),vec2(.9985));
  float onda1=1.+.20*(ru(vec2(q.x*5.+uT2*1.7,q.y*4.-uT2*2.9))-.5), vv=1.+.22*(ru(q*vec2(7.,4.)+uT2*vec2(1.3,2.1))-.5);
  float m=uTurvo<.05?texture2D(tM,q).r:(textureLod(tM,q,uTurvo).r+textureLod(tM,q+vec2(.002,.003)*uTurvo,uTurvo).r+textureLod(tM,q-vec2(.002,.003)*uTurvo,uTurvo).r)/3., gl=1.-textureLod(tM,q,5.5).r;
  vec3 cf=pega(tF,q), c=pega(tN,q)*uJan+cf*uFogo*onda1+pega(tV,q)*uVela*vv;
  if(uLamp.z+uLamp.w>.003){ vec2 w=(q-uLamp.xy)*vec2(1.7778,1.); float r2=dot(w,w); vec2 z=w*vec2(1.,2.6); c+=cf*vec3(1.,.90,.75)*uLamp.z*(exp(-r2*70.)*2.4+exp(-r2*11.)*.55); c*=1.-uLamp.w*exp(-dot(z,z)*620.); }
  if(m<.985){ float l; vec3 f=fora(s,l); float fl=dot(f,vec3(.3,.55,.15)); f*=mix(.42,1.12,smoothstep(.02,.95,fl)); c+=f*(1.-m); }
  // claridade que escorre das janelas: soma dos vãos no caminho até o sol
  vec2 dr=(vec2(1.39,-.49)-q)*(.62/float(NR)); float a=0., k=r1(gl_FragCoord.xy*.017)*.9; for(int i=0;i<NR;i++){ vec2 z=q+dr*(float(i)+k); if(z.y<.05||z.x>.999) break; a+=(1.-textureLod(tM,z,3.5).r)*(1.-float(i)/float(NR)); }
  a/=float(NR)*.5; float po=.70+.60*ru(q*vec2(9.,6.)+uT2*vec2(.05,-.03)); c+=uJan*(a*uAr*po*smoothstep(1.02,.55,q.y+(1.-q.x)*.10)+gl*gl*.050);
  c*=uExpo; c=filme(c); float L=smoothstep(.62,.0,s.x)*uLado; c*=1.-.74*L; vec2 w=(s-.5)*vec2(min(uAsp,1.9)/1.78,1.); c*=1.-.72*dot(w,w); c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.,.80,.60),uEsc*.25)*(1.-uEsc); c=c*uClaro+(r1(gl_FragCoord.xy*.013+fract(uT2)*7.)-.5)*.014; gl_FragColor=vec4(c,1.); }`.replace(/NR/g, LEVE ? '6' : '10'), un);

// ---------------------------------------------------------------- chamas das velas e do lampião, clarões e poeira: quadradinhos presos na foto
const MAXQ = 96, gq = new THREE.InstancedBufferGeometry(); gq.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); gq.setIndex([0, 1, 2, 0, 2, 3]);
const aP = new THREE.InstancedBufferAttribute(new Float32Array(MAXQ * 4), 4), aT = new THREE.InstancedBufferAttribute(new Float32Array(MAXQ * 3), 3); aP.setUsage(THREE.DynamicDrawUsage); aT.setUsage(THREE.DynamicDrawUsage); gq.setAttribute('aP', aP); gq.setAttribute('aT', aT); gq.instanceCount = 0;
const SOMA = { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const mCh = new THREE.ShaderMaterial({ uniforms: un, ...SOMA, // chama cobre um pouco o fundo; clarão só soma
  vertexShader: /* glsl */`attribute vec4 aP; attribute vec3 aT; uniform sampler2D tM; uniform vec4 uCorte; uniform vec3 uPar,uJan; uniform float uT2,uAsp,uAr; varying vec2 vQ; varying vec4 vI;
void main(){ vQ=position.xy; vec2 c=aP.xy; vec2 meio; float al=aP.w; vI=vec4(aT,1.);
  if(aT.x<.5){ meio=vec2(.62,.95)*al; c.y-=al*.62; } else if(aT.x<1.5){ meio=vec2(al*5.2); c.y-=al*.55; } else if(aT.x<2.5||aT.x>3.5) meio=vec2(al);
  else { float s=aT.y*61.7; c.x=fract(aP.x-uT2*.0045*(.5+fract(s))+.012*sin(uT2*.31+s)); c.y=fract(aP.y+uT2*.003*(.4+fract(s*7.3))+.016*sin(uT2*.23+s*2.)); meio=vec2(al); vec2 dr=(vec2(1.39,-.49)-c)*.07; float a=0.; for(int i=0;i<8;i++){ vec2 z=c+dr*float(i); if(z.y>.05&&z.x<.999) a+=(1.-textureLod(tM,z,3.5).r)*(1.-float(i)/8.); } vec2 e=smoothstep(vec2(0.),vec2(.05),c)*smoothstep(vec2(1.),vec2(.94),c); vI.w=e.x*e.y*a*.30*max(.3+.7*sin(uT2*(.5+fract(s*5.))+s)*sin(uT2*.37+s*2.),0.); }
  vec2 f=vec2(position.x,-position.y)*meio*vec2(9./16.,1.); vec2 s=(c+f-uPar.xy*(aP.z-uPar.z)-uCorte.xy)/uCorte.zw; gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.); }`,
  fragmentShader: /* glsl */`uniform float uT2,uFogo,uVela,uClaro,uEsc; uniform vec3 uJan; varying vec2 vQ; varying vec4 vI; ${RUIDO}
void main(){ float s=vI.y*37., co=0.; vec3 c=vec3(0.);
  if(vI.x<.5){ float y=(vQ.y*.5+.5)*1.55-.08; float t=uT2*1.15+s; float sw=(sin(t*2.3)*.6+sin(t*5.9+s)*.35+(ru(vec2(t*2.,s))-.5)*1.1)*y*y*.13+vI.z*y*y; float x=vQ.x*.62-sw; y/=1.+.09*sin(t*7.3)+.07*sin(t*11.9+s); float w=.215*pow(clamp(y,0.,1.),.42)*pow(clamp(1.-y,0.,1.),.85)*1.75; float d=abs(x)/max(w,1e-3), f=smoothstep(1.12,.30,d)*step(0.,y)*step(y,1.); float n=smoothstep(.95,.0,d)*smoothstep(-.05,.30,y)*smoothstep(1.02,.45,y);
    c=mix(vec3(1.,.40,.06),vec3(1.,.90,.62),n)*f*(.62+.55*n); c=mix(c,vec3(.16,.30,.85)*f*.8,smoothstep(.20,.0,y)*.75); co=.85; }
  else if(vI.x<1.5){ float r=length(vQ); float p=.90+.10*sin(uT2*6.1+s)+.07*sin(uT2*10.7+s*2.); c=vec3(1.,.50,.15)*(exp(-r*r*9.)*.30+pow(max(1.-r,0.),2.)*.13)*p*vI.z; }
  else if(vI.x<2.5){ vec2 a=abs(vQ), d=abs(vec2(vQ.x+vQ.y,vQ.x-vQ.y))*.7071; float r=length(vQ), k=1.-smoothstep(.55,1.,r); c=(vec3(1.,.93,.80)*exp(-r*r*90.)*1.3+(uJan*.35+vec3(.75,.55,.35))*(exp(-a.x*46.)*exp(-a.y*4.6)+exp(-a.y*46.)*exp(-a.x*4.6)+.35*(exp(-d.x*60.)*exp(-d.y*9.)+exp(-d.y*60.)*exp(-d.x*9.))+exp(-r*r*14.)*.10))*k*vI.z; }
  else if(vI.x>3.5){ float r=length(vQ), t=vI.y; vec2 q=vQ*1.6+vec2(t*.3,-t*.5); float n=ru(q*2.2+3.)*.6+ru(q*5.1-t)*.4, a=smoothstep(1.,.15,r+(n-.5)*.9)*smoothstep(.25,.75,n)*vI.z*.34; gl_FragColor=vec4((uJan*.16+vec3(.34,.24,.15)*uFogo)*a,a)*uClaro*(1.-uEsc); return; }
  else { float r=length(vQ); c=(uJan*.42+vec3(.10,.06,.03))*exp(-r*r*3.2)*smoothstep(1.,.5,r)*vI.w*2.2; }
  c=min(c,1.); gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))*max(co,.40))*uClaro*(1.-uEsc); }` });
const cCh = new THREE.Scene(), qCh = new THREE.Mesh(gq, mCh), camF = new THREE.Camera(); qCh.frustumCulled = false; cCh.add(qCh);
const bota = (n, x, y, d, t, tipo, se, z = 0) => { aP.setXYZW(n, x, y, d, t); aT.setXYZ(n, tipo, se, z); };
const NV = VELAS.length * 2 + 4; { let k = 77; const sr = () => (k = (k * 16807 + 11) % 2147483647) / 2147483647; VELAS.forEach(([x, y, d, t], i) => { const s = sr(); bota(i, x, y, d, t * 1.25, 1, s, 1); bota(VELAS.length + i, x, y, d, t * 1.25, 0, s); }); const po = LEVE ? 30 : 64; for (let i = 0; i < po; i++) { const q = sr(); bota(NV + i, sr(), sr(), .10 + q * .10, .0010 + q * q * .0026, 3, sr()); } gq.instanceCount = NV + po; }

// ---------------------------------------------------------------- quadros soltos: chamas do nome, brasas e figuras prontas
const VQUAD = 'uniform vec4 uR; varying vec2 vUv; void main(){ vec2 s=mix(uR.xy,uR.zw,position.xy); vUv=vec2(position.x,position.y); gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.); }';
const gR = new THREE.BufferGeometry(); gR.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); gR.setIndex([0, 2, 1, 0, 3, 2]);
const quad = (frag, uni) => { const m = new THREE.Mesh(gR, new THREE.ShaderMaterial({ vertexShader: VQUAD, fragmentShader: frag, uniforms: uni, side: THREE.DoubleSide, ...SOMA })); m.frustumCulled = false; const c = new THREE.Scene(); c.add(m); return c; };
/** fogo que sobe das letras: soma o que há de letra embaixo de cada ponto, com o ar empurrando para os lados */
const uFN = { tNo: un.tNo, uT2: un.uT2, uR: { value: V4() }, uFo: un.uFo, uClaro: un.uClaro };
const cFN = quad(/* glsl */`uniform sampler2D tNo; uniform float uT2,uFo,uClaro; varying vec2 vUv; ${RUIDO}
void main(){ vec2 p=vUv*vec2(1.118,1.); float t=uT2*1.05, g=0., pe=0.; float n0=ru(vec2(p.x*7.,p.y*3.6+t*1.9)), n1=ru(vec2(p.x*17.+4.,p.y*8.+t*3.3)), n2=ru(vec2(p.x*3.1-7.,p.y*2.+t*.9)); float ar=(n0-.5)*.62+(n1-.5)*.30;
  for(int i=0;i<PASSOS;i++){ float k=(float(i)+.5)/float(PASSOS), d=k*k*.235; vec2 q=vUv+vec2(ar*d*1.05,d); float a=textureLod(tNo,q,1.+k*2.2).r; float f=1.-k; g+=a*f; pe+=f; } g/=pe*.42;
  float alto=smoothstep(0.,.35,vUv.y), l=g*(.46+.92*n0)*(.60+.62*n1)*(.72+.5*n2); float v=smoothstep(.13,.78,l); vec3 c=vec3(1.5,.52,.085)*v+vec3(.35,.62,.30)*smoothstep(.42,1.05,l); c+=vec3(.55,.13,.02)*smoothstep(.0,.55,g)*.34; c*=uFo*alto; c=min(c,1.25); float a=clamp(max(c.r,max(c.g,c.b))*.80,0.,1.); gl_FragColor=vec4(c*(.86+.14*n2),a)*uClaro; }`.replace(/PASSOS/g, LEVE ? '7' : '11'), uFN);
const NB = LEVE ? 34 : 72, gb = new THREE.InstancedBufferGeometry(); gb.setAttribute('position', gq.attributes.position); gb.setIndex(gq.index); { const a = new Float32Array(NB * 4); for (let i = 0; i < NB * 4; i++) a[i] = random(); gb.setAttribute('aB', new THREE.InstancedBufferAttribute(a, 4)); gb.instanceCount = NB; }
const mBr = new THREE.ShaderMaterial({ uniforms: un, ...SOMA, vertexShader: /* glsl */`attribute vec4 aB; uniform vec4 uNome; uniform float uT2,uAsp,uFo; varying vec2 vQ; varying float vF; void main(){ vQ=position.xy; float v=.055+.075*aB.z, k=fract(aB.w+uT2*v), s=aB.x*40.; vec2 c=vec2(mix(uNome.x,uNome.z,aB.y),mix(uNome.w-.03,uNome.y-.42*(uNome.w-uNome.y)-.12,k)); c.x+=(sin(uT2*(.7+aB.z)+s)*.018+sin(uT2*1.9+s*3.)*.006+k*k*(.03+.05*aB.x))*(1.2/uAsp); float g=(.0011+.0022*aB.x*aB.x)*(1.-.5*k); vF=smoothstep(0.,.10,k)*smoothstep(1.,.55,k)*(.45+.55*sin(uT2*(5.+7.*aB.x)+s))*uFo; vec2 e=vec2(position.x/uAsp*(1.),-position.y*1.5)*g*2.2; gl_Position=vec4((c.x+e.x)*2.-1.,1.-(c.y+e.y)*2.,0.,1.); }`, fragmentShader: `uniform float uClaro; varying vec2 vQ; varying float vF; void main(){ float r=length(vQ); vec3 c=(vec3(1.,.36,.06)*exp(-r*r*3.)+vec3(.9,.8,.45)*exp(-r*r*16.))*max(vF,0.)*smoothstep(1.,.6,r); gl_FragColor=vec4(c,max(c.r,0.)*.6)*uClaro; }` });
const cBr = new THREE.Scene(); { const m = new THREE.Mesh(gb, mBr); m.frustumCulled = false; cBr.add(m); }

// ---------------------------------------------------------------- o pirata e o lampião, em cena própria, com a mesma câmera da foto
const cp = new THREE.Scene(), cl2 = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), lz = []; cp.name = 'menu'; cam.rotation.y = GIRO;
for (let i = 0; i < 3; i++) { const l = new THREE.DirectionalLight(0xffffff, 1), s = l.shadow, n = i ? 16 : LEVE ? 1024 : 2048, c = s.camera, r = 1.45; l.castShadow = true; s.mapSize.set(n, n); c.left = c.bottom = -r; c.right = c.top = r; c.near = .5; c.far = 9; c.updateProjectionMatrix(); c.layers.set(i + 1); s.bias = -.0005; s.normalBias = .010; s.radius = 4; s.autoUpdate = false; s.needsUpdate = true; cp.add(l, l.target); lz.push(l); } { const l = new THREE.DirectionalLight(0xffffff, 1); cl2.add(l, l.target); cl2.sol = l; }
const DIRL = V3(.56, .44, -.70).normalize(); // sol da janela, um pouco mais de lado que na foto, para desenhar o contorno do pirata
const LUZES = [ // [lugar, cor, raio, tremor, 0 = fogo / 1 = janela]: lampião do teto, velas da mesa, lampião da mão, claridade de quem olha
  [V3(-.10, 1.86, -.60), [3.2, 1.45, .46], 6, .22, 0], [V3(-.62, 1.10, -.80), [1.4, .58, .16], 5, .6, 0], [V3(), [1.15, .50, .15], 4, .30, 0], [V3(.55, 1.85, .95), [3.3, 2.9, 2.6], 7, 0, 1]];
const MEU = { uMare: -60, uNeb: V4(0, 1, 0, 0), uSubm: 0, uCav: 0, uVento: V4(.7, .7, .10, 0), uSolDir: DIRL.clone(), uSolCor: V3(1, .6, .3), uLuzP: Array.from({ length: NLUZ }, () => V4(0, -99, 0, 0)), uLuzC: Array.from({ length: NLUZ }, () => V3()), uTemp: V4(0, 0, 0, 0), uRed: V4(0, 0, 75, 0), uRaio: V4(0, 1, 0, 0), uT: 0 }, DELE = {};
const entraU = () => { MEU.uT = CAB.t; for (const k in MEU) { DELE[k] = U[k].value; U[k].value = MEU[k]; } }, saiU = () => { for (const k in MEU) U[k].value = DELE[k]; };
const uPi = { tPir: { value: null }, uR: { value: V4() }, uAl: { value: 0 }, uK: { value: V2(1, 1) }, uEx: { value: 1 }, uLado: un.uLado, uBr: { value: 0 } };
const cPi = quad(/* glsl */`uniform sampler2D tPir; uniform float uAl,uEx; uniform vec2 uK; varying vec2 vUv; ${FILME}void main(){ vec4 p=texture2D(tPir,vec2(vUv.x,1.-vUv.y)*uK); if(p.a<.003) discard; float a=min(p.a,1.); gl_FragColor=vec4(filme(p.rgb/p.a*uEx)*a*uAl,a*uAl); }`, uPi);
const uPes = { value: V2(PE.x, PE.z) }, ALVOS = {}; let pend = null, naMao = null, presa = null, Ml = null, chao = null;
function alvoRT(k, w, h) { let rt = ALVOS[k]; if (rt && rt.width >= w && rt.height >= h && rt.width <= w * 1.6 && rt.height <= h * 1.6) return rt; const a = Math.ceil(w / 32) * 32, b = Math.ceil(h / 32) * 32; if (rt) rt.dispose(); return (ALVOS[k] = new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); }

// ---------------------------------------------------------------- luz ambiente do pirata: refeita quando muda a hora
let pm = null, tLuz = null, rtLuz = null, cenaLuz = null; const uLz = { t: { value: null }, a: { value: V3(1, 1, 1) }, b: { value: 1 } };
function fazLuz() { if (!tLuz) return; if (!cenaLuz) { pm = new THREE.PMREMGenerator(R); cenaLuz = new THREE.Scene(); uLz.t.value = tLuz; cenaLuz.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uLz, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D t; uniform vec3 a; uniform float b; varying vec3 vD; vec3 p(vec2 v){ vec3 c=textureLod(t,v,0.).rgb; c*=c; return c/max(1.-c,.03); } void main(){ vec3 d=normalize(vD); float x=atan(d.x,-d.z)*.15915494+.5, y=clamp(.5-asin(clamp(d.y,-1.,1.))*.31830989,.006,.994)*.5; gl_FragColor=vec4(p(vec2(x,y))*a+p(vec2(x,y+.5))*b,1.); }' }))); }
  uLz.a.value.copy(un.uJan.value); uLz.b.value = ATUAL.fogo; const v = rtLuz; rtLuz = pm.fromScene(cenaLuz, 0, .1, 50); cp.environment = cl2.environment = rtLuz.texture; if (v) v.dispose(); }

// ---------------------------------------------------------------- hora do dia na cabine
const ATUAL = { v: 1, de: 1, k: 1, fogo: 1, refaz: 0 }, S = {}; const ceuDaHora = (i) => S['ceu' + i] || S.ceu1;
function poeHora(k) { const a = HORAS[ATUAL.de], b = HORAS[ATUAL.v], v = (n, i) => mi(a[n][i], b[n][i], k), f = (n) => mi(a[n], b[n], k); un.uJan.value.set(v('jan', 0), v('jan', 1), v('jan', 2)); ATUAL.fogo = f('fogo'); ATUAL.vela = f('vela'); un.uFundo.value.set(v('fundo', 0), v('fundo', 1), v('fundo', 2)); un.uCrista.value.set(v('crista', 0), v('crista', 1), v('crista', 2)); un.uExpo.value = f('expo'); un.uAr.value = f('ar'); un.uAstC.value.set(v('cor', 0), v('cor', 1), v('cor', 2)); un.tC0.value = ceuDaHora(ATUAL.de); un.tC1.value = ceuDaHora(ATUAL.v); un.uCeuK.value.set(k, a.ceu, b.ceu, 1); const ab = CAB.cena === 'abertura'; un.uCeuW.value.set(ab ? 1.2 : 2.3, ab ? 1.62 : 4.4); if (ab) un.uTom.value.set(1.06, .84, .74); else un.uTom.value.set(v('tom', 0), v('tom', 1), v('tom', 2));
  const q = k < .5 ? a : b, fo = abs(k * 2 - 1), [az, el, r] = CAB.cena === 'abertura' ? [0, 1.35, .85] : q.ast; un.uAst.value.set(sin(az * RAD) * cos(el * RAD), sin(el * RAD), cos(az * RAD) * cos(el * RAD)); un.uAstK.value.set(r, ATUAL.de === ATUAL.v ? 1 : fo); }
function mudaHora(i, ja) { i = i ?? 1; if (i === ATUAL.v && !ja) return; if (i && !S['ceu' + i] && S.ceu1) i = i; ATUAL.de = ja ? i : ATUAL.v; ATUAL.v = i; ATUAL.k = ja ? 1 : 0; ATUAL.refaz = 0; poeHora(ATUAL.k); }

// ---------------------------------------------------------------- enquadramentos: que pedaço da foto aparece na tela
const ZOOM = { casaco: [1.80, .42], forro: [1.76, .62], camisa: [1.72, .95], faixa: [1.46, .72], calcao: [1.24, .10], bota: [.86, -.04], chapeu: [2.10, 1.38], pena: [2.12, 1.42], lenco: [2.0, 1.32], cabelo: [2.02, 1.36], pele: [2.0, 1.32], pecas: [2.06, -.06] };
const Vi = { nome: '', al: 0, yaw: 0, c: null, turvo: 0, esc: 0, lado: 0 }, cmp = [0, 0, 1, 1];
function corteBase(extra = 1) { const W = innerWidth, A = innerHeight, a = W / A, b = 16 / 9, k = 1 / (1.035 * extra); let w = 1, h = 1; if (a > b) h = b / a; else w = a / b; const x0 = a > b ? 0 : a < 1.02 ? cl(UP + .004 - .122 * VD.lado - w / 2, 0, 1 - w) : (1 - w) * (.78 - .12 * VD.lado), y0 = (1 - h) * (.72 - .40 * VD.sobe); return [x0 + w * (1 - k) / 2, y0 + h * (1 - k) / 2, w * k, h * k]; }
function corteDe(v) { // roupa: aproxima da peça escolhida, no lugar que a tela deixou livre para o pirata
  const W = innerWidth, A = innerHeight; if (v.nome !== 'pirata' || !v.alvo) return corteBase(v.nome === 'folha' ? 1.05 : 1); const r = v.alvo.getBoundingClientRect(); if (r.width < 8 || r.height < 8) return corteBase(); const z = ZOOM[v.foco] || ZOOM.pecas, alt = z[0] - z[1], esc = min(r.height / alt, r.width / (alt < 1 ? .66 : .98)), a = W / A, kmax = 1 / 1.02; let h = A / esc * ALTM, w = h * a * 9 / 16; const q = min(1, kmax / max(w, h)); h *= q; w *= q; const vm = HZ - ((z[0] + z[1]) / 2 - OLHO.y + PE.y * .5) * ALTM; return [cl(UP - (r.left + r.width / 2) / W * w, .004, .996 - w), cl(vm - (r.top + r.height / 2) / A * h, .004, .996 - h), w, h]; }

// ---------------------------------------------------------------- vida do pirata: olha para o que está escolhido e, de vez em quando, faz alguma coisa (vida.js)
const vida = { mouse: -9, mx: 0, my: 0, roda: 0 };
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { vida.mouse = CAB.t; vida.mx = e.clientX; vida.my = e.clientY; } }, { passive: true });
/** ponto do mundo da cabine -> ponto da tela (0 a 1) no quadro atual */
const _v = V3(), naTela = (p) => { const s = _v.copy(p).sub(OLHO), f = -s.x * sin(GIRO) - s.z * cos(GIRO), r = s.x * cos(GIRO) - s.z * sin(GIRO), u = .5 + r / f / TX, v = HZ - s.y / f / TY; return [(u - cmp[0]) / cmp[2], (v - cmp[1]) / cmp[3], u, v, f]; };
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _h = V3(), _l = V3(), CT = { t: 0, giro: 0, ax: 0, ay: 0, livre: false, forma: '' }; let lam = null;
function anima(dt) {
  const t = CAB.t, v = vida, [hx, hy] = naTela(_h.set(PE.x, 1.70, PE.z)); let ax = 0, ay = 0; if (t - v.mouse < 4 && AP.modo === 'teclado') { ax = v.mx / innerWidth - hx; ay = v.my / innerHeight - hy; } else { const f = focado(); if (f && Vi.nome !== 'pirata') { const r = f.getBoundingClientRect(); ax = (r.left + r.width / 2) / innerWidth - hx; ay = (r.top + r.height / 2) / innerHeight - hy; } }
  ax *= 1.5; ay *= .8; if (Vi.nome === 'pirata') { ax *= .5; ay *= .5; } const giro = Vi.yaw + v.roda; ax = cl(ax, -.62, .62) - giro; ax = abs(giro) > 1.25 ? 0 : cl(ax, -.80, .80);
  CT.t = t; CT.giro = giro; CT.ax = ax; CT.ay = cl(ay, -.25, .28); CT.livre = Vi.nome === 'casa' && MENU.fase === 'casa' && POUCO === 1 && Vi.al > .95 && !!presa; CT.forma = MENU.forma; vive(dt, CT); if (presa) balancaLampiao(dt, giro);
}
/** o lampião fica sempre em pé: pendurado na argola, com atraso, ou pousado na mesa */
const LB = { p: V3(), a: V3(), v: V3(), x: 0, z: 0, vx: 0, vz: 0, k: 0, novo: true, bate: 9 };
function balancaLampiao(dt, giro) {
  const m = naMao.matrixWorld; PIR.g.updateMatrixWorld(true); _l.setFromMatrixPosition(m); const na = VD.mesa ? 1 : 0, chegou = na && !LB.k; LB.k = na; if (na) { if (chegou) { LB.bate = 0; LB.p.copy(_l); LB.y = LB.gy || 0; } LB.bate += dt; const e = exp(-LB.bate * 14), b = exp(-LB.bate * 5.5) * .035; lam.position.copy(POUSO).addScaledVector(_l.copy(LB.p).sub(POUSO), e); lam.quaternion.setFromEuler(_e.set(LB.x * exp(-LB.bate * 9) + b * sin(LB.bate * 34), LB.y, LB.z * exp(-LB.bate * 9) + b * .7 * cos(LB.bate * 29), 'YXZ')); LB.novo = true; }
  else { LB.bate = 9; if (LB.novo) { LB.novo = false; LB.a.copy(_l); LB.v.set(0, 0, 0); LB.x = LB.z = LB.vx = LB.vz = 0; } const n = max(1, Math.ceil(dt / .012)), h = dt / n, i = 1 / max(dt, 1e-3), vx = (_l.x - LB.a.x) * i, vz = (_l.z - LB.a.z) * i, ax = cl((vx - LB.v.x) * i, -14, 14), az = cl((vz - LB.v.z) * i, -14, 14); LB.v.set(vx, 0, vz); LB.a.copy(_l); const bx = pd.x * .5 + sin(CAB.t * 1.3 + 1) * .02, bz = pd.z * .5 + sin(CAB.t * 1.7) * .02; for (let q = 0; q < n; q++) { LB.vx += (-(LB.x - bx) * 32 - LB.vx * 2.6 + az * 2.1) * h; LB.vz += (-(LB.z - bz) * 32 - LB.vz * 2.6 - ax * 2.1) * h; LB.x = cl(LB.x + LB.vx * h, -.5, .5); LB.z = cl(LB.z + LB.vz * h, -.5, .5); }
    _q.setFromRotationMatrix(m); const gm = PIR.g.rotation.y + .5; LB.gy = LB.gy === undefined ? gm : LB.gy + Math.atan2(sin(gm - LB.gy), cos(gm - LB.gy)) * (1 - exp(-dt * 7)); lam.position.copy(_l); lam.quaternion.setFromEuler(_e.set(LB.x, LB.gy, LB.z, 'XZY')); }
  lam.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- carregar
const foto = (n, op) => textura(`img/menu/${n}.webp`, { rep: false, aniso: 1, max: 2048, ...op }), espelha = { repS: THREE.MirroredRepeatWrapping };
/** primeiro a abertura, depois a cabine, por último os outros céus */
export async function carregaCabine(ao = () => {}) {
  const [c, n, m, r] = await Promise.all([foto('ceu', espelha), foto('navio'), foto('nome_m'), textura('ruido.webp', { aniso: 1 })]); S.ceu1 = c; un.tNav.value = S.nav = n; un.tNo.value = S.nome = m; U.uRuido.value = r; mudaHora(1, true); await compila(mAb); CAB.viva = true; ao(.4);
  const [a, b, d, e, f] = await Promise.all(['noite', 'fogo', 'velas', 'vidro', 'prof'].map((k) => foto('cab_' + k))); un.tN.value = S.n = a; un.tF.value = S.f = b; un.tV.value = S.v = d; un.tM.value = S.m = e; un.tP.value = S.p = f; await compila(mCab); await compila(mCh, cCh); CAB.cabine = true; ao(1);
  Promise.all([foto('ceu_d', espelha), foto('ceu_n', espelha)]).then(([d1, n1]) => { S.ceu0 = d1; S.ceu2 = n1; if (MENU.fase === 'jogo') { d1.dispose(); n1.dispose(); } else poeHora(ATUAL.k); }).catch(() => {});
}
/** as imagens da cabine são soltas quando o jogo começa: na volta, abrem de novo */
export const acordaCabine = () => Promise.all(Object.keys(S).filter((k) => k !== 'nav' && k !== 'nome').map((k) => revive(S[k])));
const _cc = new THREE.Scene(); async function compila(m, c) { try { if (!c) { c = _cc; c.clear(); c.add(new THREE.Mesh(gR, m)); } await Promise.race([R.compileAsync(c, camF), new Promise((s) => setTimeout(s, 6000))]); } catch (e) {} }
const noMenu = () => MENU.fase === 'titulo' || MENU.fase === 'casa';
export async function carregaPirataMenu(corpo = carregaArmas(carregaPirata())) {
  const [, luz, j] = await Promise.all([corpo, textura('img/menu/luz.webp', { rep: false, aniso: 1, mip: false }), modelo('lampiao')]); tLuz = luz; fazLuz(); cp.environmentIntensity = cl2.environmentIntensity = 1.15;
  // lampião de latão: um na mão do pirata, outro pendurado na viga por uma corrente
  const G = {}; j.scene.updateMatrixWorld(true); j.scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); G[o.name] = g; } }); const lat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.50, .30, .11), roughness: .40, metalness: .92 }), cera = new THREE.MeshStandardMaterial({ color: new THREE.Color(.72, .56, .36), roughness: .8, metalness: 0, emissive: new THREE.Color(.9, .34, .07), emissiveIntensity: .8 });
  const faz = (corr) => { const g = new THREE.Group(); for (const [k, m] of [['lampiao', lat], ['vela', cera], ...(corr ? [['corrente', lat]] : [])]) { const q = new THREE.Mesh(G[k], m); q.frustumCulled = false; q.castShadow = q.receiveShadow = false; g.add(q); } return g; };
  pend = new THREE.Group(); const l1 = faz(true); l1.position.y = -.745; pend.add(l1); pend.position.copy(PEND); cl2.add(pend); naMao = new THREE.Group(); lam = new THREE.Group(); const l2 = faz(false); l2.position.y = -.366; lam.add(l2); lam.visible = false; cp.add(lam); sombreia(lam, true, false, false);
  // mão esquerda segurando a argola: polegar para cima, dedos para a frente; o lampião fica sempre em pé, como um pêndulo
  { const M = punho('l'), y = V3(.10, .98, -.12).normalize(), z = V3(.42, 0, .90), x = V3(); z.addScaledVector(y, -z.dot(y)).normalize(); x.crossVectors(y, z); const F = new THREE.Matrix4().makeBasis(x, y, z), R0 = new THREE.Matrix4().extractRotation(M); const q = new THREE.Quaternion().setFromRotationMatrix(F.multiply(R0.transpose())); maoDoLampiao([q.x, q.y, q.z, q.w]); Ml = M.clone(); }
  // sombra dele no tapete
  const mS = new THREE.ShadowMaterial({ opacity: .62, color: 0x0a0402 }); mS.onBeforeCompile = (s) => { base(s); s.uniforms.uPes = uPes; s.uniforms.tP = un.tP; s.fragmentShader = 'uniform vec2 uPes; uniform sampler2D tP;\n' + s.fragmentShader.replace('getShadowMask()', 'sombraSol()').replace('#include <fog_fragment>', `{ float r=length(vMundo.xz-uPes), c=.72*exp(-r*r*15.); gl_FragColor.a=1.-(1.-gl_FragColor.a*smoothstep(1.55,.45,r))*(1.-c);
      vec3 s=vMundo-vec3(${OLHO.x},${OLHO.y.toFixed(3)},${OLHO.z}); float f=-s.x*${sin(GIRO).toFixed(6)}-s.z*${cos(GIRO).toFixed(6)}, h=s.x*${cos(GIRO).toFixed(6)}-s.z*${sin(GIRO).toFixed(6)}; vec2 q=vec2(.5+h/f/${TX},${HZ}-s.y/f/${TY}); gl_FragColor.a*=1.-smoothstep(.006,.020,textureLod(tP,q,0.).r-(1./f-.0167)/1.596); }`); }; mS.customProgramCacheKey = () => 'sombra_cabine'; chao = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), mS); chao.rotation.x = -PI / 2; chao.position.set(PE.x, .050, PE.z); chao.receiveShadow = true; chao.renderOrder = -5; chao.updateMatrixWorld(); cp.add(chao);
  CAB.pronta = true; if (!noMenu()) return; await voltaPirata(); try { await Promise.race([Promise.all([R.compileAsync(cp, cam), R.compileAsync(cl2, cam)]), new Promise((s) => setTimeout(s, 9000))]); } catch (e) {} if (CAB.ligada) { CAB.pirata = true; H.classList.add('com-pirata'); }
}
/** o pirata vem para a cabine (na primeira vez e quando a pessoa sai do jogo) */
export function voltaPirata() { if (!PIR.malhas.length || !Ml) return; cp.add(PIR.g); PIR.g.visible = true; CAB.pirata = true; H.classList.add('com-pirata'); detalhe(true); if (!presa) presa = prende(naMao, 'hand_l', Ml); lam.visible = true; LB.novo = true; veste(); arrumaTudo(); acalma(); PIR.molha.value.set(-9, 0, 0, 0); Vi.al = 0; Vi.nome = ''; CAB.ligada = true; H.classList.add('com-cabine'); tamanhoMenu(); }
/** ... e volta para o jogo */
export function largaPirata() { arrumaTudo(); if (lam) lam.visible = false; if (presa) { solta(presa); presa = null; } cena.add(PIR.g); PIR.g.visible = true; PIR.boca.value = 0; detalhe(false); acalma(); CAB.ligada = CAB.pirata = false; H.classList.remove('com-cabine'); for (const k in ALVOS) { ALVOS[k].dispose(); delete ALVOS[k]; } for (const k in S) S[k].dispose(); }
export function veste(v) { vesteNo(PIR, v || pirata().vis); }

// ---------------------------------------------------------------- tamanho da tela no menu
let cw = 0, ch = 0, esc = 1; export function tamanhoMenu() { const W = innerWidth, A = innerHeight, d = min(devicePixelRatio || 1, 2.5), lim = { leve: 1.0e6, media: 1.9e6, alta: 3.8e6, ultra: 8.4e6 }[Q.nome], k = min(1, sqrt(lim / (W * A * d * d))); esc = d * k; cw = Math.round(W * esc); ch = Math.round(A * esc); R.setSize(cw, ch, false); tela.style.width = tela.style.height = '100%'; }
addEventListener('resize', () => { if (CAB.ligada) { tamanhoMenu(); Vi.c = null; } });

// ---------------------------------------------------------------- um quadro do menu
let px = 0, py = 0, tx = 0, ty = 0, entra = -1, chega = 1, primeira = true, tHora = 0; const pd = { x: 0, z: 0, vx: 0, vz: 0 };
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
/** da abertura para a cabine: a câmera avança até as janelas da popa, escurece e clareia do lado de dentro */
export function entraNaCabine() { if (CAB.cena === 'cabine' || entra >= 0 || !CAB.cabine) return; entra = 0; }
export function direto() { CAB.cena = 'cabine'; entra = -1; chega = 1; Vi.c = null; mudaHora(1, true); }
const POPA = [8.7, 5.3]; // janelas da popa no desenho do navio, em metros a partir do meio dele
export function quadroMenu(real) {
  if (!CAB.viva) return; const dt = min(real, 1 / 15), t = CAB.t += dt; if (!cw) tamanhoMenu(); un.uT2.value = t % 3600; un.uAsp.value = innerWidth / innerHeight; const mar = sin(t * .43) * .62 + sin(t * .71 + 1.3) * .38, arf = sin(t * .37 + .8) * .6 + sin(t * .59) * .4;
  const s1 = sin(t * .21) * .55 + sin(t * .37 + 1) * .3, s2 = sin(t * .17 + 2) * .5; px += ((tx * .8 + s1 * .5) * POUCO - px) * (1 - exp(-dt * 2.2)); py += ((ty * .5 + s2 * .4) * POUCO - py) * (1 - exp(-dt * 2.2));
  if (CAB.cena === 'abertura') { abertura(dt, t, mar, arf); if (primeira) { primeira = false; H.classList.add('com-cabine'); } return; }
  // --- que horas são na cabine e que pedaço dela aparece
  const vista = MENU.vista, quer = vista.hora ?? 1; if (quer !== ATUAL.v && (ATUAL.k >= 1 || quer === ATUAL.de)) mudaHora(quer); if (ATUAL.k < 1) { ATUAL.k = min(1, ATUAL.k + dt / .8); poeHora(ss(0, 1, ATUAL.k)); ATUAL.refaz -= dt; if (ATUAL.refaz < 0 || ATUAL.k >= 1) { ATUAL.refaz = .16; fazLuz(); } if (ATUAL.k >= 1) { ATUAL.de = ATUAL.v; poeHora(1); } }
  chega = min(1, chega + dt / 1.15); const z = 1 - (1 - chega) ** 3, m = corteDe(vista), novo = !Vi.c || Vi.nome === ''; if (novo) Vi.c = m.slice(); const kk = 1 - exp(-dt * 5.5); for (let i = 0; i < 4; i++) Vi.c[i] += (m[i] - Vi.c[i]) * kk; Vi.nome = vista.nome; const alvoT = vista.nome === 'folha' ? 1 : 0; Vi.turvo += (alvoT - Vi.turvo) * (1 - exp(-dt * 6)); Vi.lado += ((vista.nome === 'casa' && MENU.forma !== 'pe' ? 1 : 0) - Vi.lado) * (1 - exp(-dt * 5));
  { const f = mi(1.55, 1, z), [a, b, c, d] = Vi.c, cx = mi(.80, a + c / 2, z), cy = mi(.36, b + d / 2, z); cmp[2] = c / f; cmp[3] = d / f; cmp[0] = cl(cx - cmp[2] / 2, .002, .998 - cmp[2]); cmp[1] = cl(cy - cmp[3] / 2, .002, .998 - cmp[3]); } un.uCorte.value.fromArray(cmp);
  const dx = px * .10, dy = -py * .045; un.uPar.value.set(PX * dx, PY * dy, FOCO); un.uVis.value.set((.5 - cmp[0]) / cmp[2], (HZ - cmp[1]) / cmp[3], TX * cmp[2], TY * cmp[3]); un.uGira.value.set(-GIRO, mar * 1.5 * RAD * POUCO); un.uVis.value.y += arf * .011 * POUCO / cmp[3]; un.uOlho.value.set(4.6 + arf * .35, t * 2.6, 0); un.uPx.value = TY * cmp[3] / ch; un.uEst.value = 1;
  un.uFogo.value = ATUAL.fogo * (1 + .06 * sin(t * 7.1) * sin(t * 2.3) + .04 * sin(t * 12.7 + 1)); un.uVela.value = ATUAL.vela * (1 + .05 * sin(t * 5.7) * sin(t * 1.9) + .045 * sin(t * 9.1)); un.uClaro.value = ss(0, .5, chega); un.uTurvo.value = Vi.turvo * 2.6; un.uEsc.value = Vi.turvo * .46; un.uLado.value = Vi.lado;
  // --- o lampião do teto balança com atraso, como um pêndulo
  { const f = 9.2, a = -mar * .055 * POUCO, b = arf * .040 * POUCO, n = max(1, Math.ceil(dt / .02)), h = dt / n; for (let i = 0; i < n; i++) { pd.vz += (-(pd.z - a) * f - pd.vz * .55) * h; pd.vx += (-(pd.x - b) * f - pd.vx * .55) * h; pd.z += pd.vz * h; pd.x += pd.vx * h; } if (pend) { pend.rotation.set(pd.x, 0, pd.z); pend.updateMatrixWorld(); } }
  // --- pirata: calcula antes de desenhar a cabine
  const temP = CAB.pirata && MENU.fase === 'casa'; let ve = temP && (vista.nome === 'casa' || vista.nome === 'pirata'); if (ve && vista.nome === 'pirata' && (VD.ato || VD.vez)) { if (Vi.al < .02) { arrumaTudo(); LB.novo = true; } else ve = false; } if (ve) { if (Vi.al < .02) { Vi.yaw = vista.nome === 'pirata' ? .02 : -.26; MENU.giro = vida.roda = 0; acalma(); } Vi.yaw += ((vista.nome === 'pirata' ? .02 : -.26) - Vi.yaw) * (1 - exp(-dt * 4)); if (vista.nome !== 'pirata') MENU.giro *= exp(-dt * 3); vida.roda += (MENU.giro - vida.roda) * (1 - exp(-dt * 9)); Vi.al = min(1, Vi.al + dt * 3.2); } else { Vi.al = max(0, Vi.al - dt * 5); if (!temP) MENU.giro = vida.roda = 0; }
  if (Vi.al > 0) anima(dt); if (lam && presa) { const q = naTela(_m.set(POUSO.x, POUSO.y - .366, POUSO.z)), d = _l.copy(lam.position).sub(POUSO).length(), k = Vi.al * ss(.85, .0, d); un.uLamp.value.set(q[2], q[3], k * un.uFogo.value, .80 * Vi.al * ss(.10, .0, d)); } let lp = null; if (Vi.al > .004) lp = desenhaPirata(dx, dy); const pp = pend && CAB.pronta ? desenhaPend(dx, dy) : null;
  R.info.reset(); roda(mCab, null); if (pp) { uPi.uAl.value = un.uClaro.value * (1 - Vi.turvo * .75); poeRT('pend', pp); } R.render(cCh, camF); if (lp) { uPi.uAl.value = ss(0, 1, Vi.al) * un.uClaro.value; poeRT('pir', lp); chamaDaMao(); }
  if (primeira) { primeira = false; H.classList.add('com-cabine'); }
}
function poeRT(k, [x0, y0, x1, y1, a, b]) { const rt = ALVOS[k], W = innerWidth, A = innerHeight; uPi.tPir.value = rt.texture; uPi.uR.value.set(x0 / W, y0 / A, x1 / W, y1 / A); uPi.uK.value.set(a / rt.width, b / rt.height); uPi.uEx.value = un.uExpo.value; R.render(cPi, camF); }

// ---------------------------------------------------------------- abertura: enquadra o navio e o nome conforme a tela
function abertura(dt, t, mar, arf) {
  if (entra >= 0) entra = min(1, entra + dt / 1.05); const W = innerWidth, A = innerHeight, a = W / A, pe = a < 1.02, k = entra < 0 ? 0 : entra, z = k * k * (3 - 2 * k), dist = 66; let w, cx, cy, az, yaw = 0;
  if (pe) { const h = .92; w = h * a; cx = .5; cy = .735; az = .5; } else { w = a > 1.78 ? 1.10 : 1.10 * max(a / 1.78, .72); cx = .5; cy = a > 1.9 ? .70 : .672; az = 0; } const h = w / a; if (!pe) { yaw = -atan2((.655 - .5) * w, 1); az = 5.2; }
  const S0 = az * RAD, L = 1; un.uNav.value.set(S0, dist, 30.4, 34.2); un.uNavK.value.set(mar * 1.35 * RAD * POUCO, arf * .28 * POUCO, 1, 0); un.uOlho.value.set(3.1 + arf * .22 * POUCO, t * .35, 0);
  // avança para a popa: abre menos o ângulo e leva as janelas do navio para o meio da tela
  const X = sin(S0) * dist + cos(S0) * POPA[0], Z = cos(S0) * dist - sin(S0) * POPA[0], y = POPA[1] - un.uOlho.value.x, c = cos(yaw), s = sin(yaw), f = c * Z + s * X, tx0 = (c * X - s * Z) / f, ty0 = y / f, zoom = Math.pow(9.5, z), sx0 = cx + tx0 / w, sy0 = cy - ty0 / h, sx = mi(sx0, .5, min(1, z * 1.5)), sy = mi(sy0, .5, min(1, z * 1.5)), w2 = w / zoom, h2 = h / zoom; un.uVis.value.set(sx - tx0 / w2 + px * .010, sy + ty0 / h2 - py * .008, w2, h2); un.uGira.value.set(yaw, -mar * .5 * RAD * POUCO * (1 - z)); un.uPx.value = h2 / ch;
  un.uClaro.value = 1; un.uEsc.value = ss(.62, 1, k); roda(mAb, null); const e = document.getElementById('nome'); un.uFo.value += ((k > .05 ? 0 : MENU.pode ? 1 : .55) - un.uFo.value) * (1 - exp(-dt * (k > .05 ? 9 : 1.6)));
  if (e && un.uFo.value > .02) { const r = e.getBoundingClientRect(), nw = r.width, nh = r.height; if (nw > 8) { uFN.uR.value.set((r.left - nw * .04286) / W, (r.top - nh * .2381) / A, (r.right + nw * .04286) / W, (r.bottom + nh * .05714) / A); R.render(cFN, camF); un.uNome.value.set((r.left + nw * .08) / W, r.top / A, (r.right - nw * .08) / W, r.bottom / A); R.render(cBr, camF); } }
  if (k >= 1) { CAB.cena = 'cabine'; entra = -1; chega = 0; Vi.c = null; mudaHora(1, true); un.uEsc.value = 0; for (const q of ['nav', 'nome']) S[q].dispose(); }
}

// ---------------------------------------------------------------- figuras em 3D no lugar certo da foto
function camera(x0, y0, x1, y1, dx, dy) { // recorta da câmera da foto o pedaço de tela pedido, já com o balanço de lado
  const W = innerWidth, A = innerHeight, n = .1, f = 20, ox = un.uPar.value.x * FOCO, oy = un.uPar.value.y * FOCO, u = (x) => cmp[0] + x / W * cmp[2] - ox, v = (y) => cmp[1] + y / A * cmp[3] - oy; cam.position.set(OLHO.x + dx * cos(GIRO), OLHO.y + dy, OLHO.z - dx * sin(GIRO)); cam.updateMatrixWorld(); cam.projectionMatrix.makePerspective((u(x0) - .5) * TX * n, (u(x1) - .5) * TX * n, (HZ - v(y0)) * TY * n, (HZ - v(y1)) * TY * n, n, f); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.near = n; cam.far = f; }
function luzes() { const t = CAB.t, J = un.uJan.value, fg = un.uFogo.value; LUZES.forEach(([p, c, raio, tr, tipo], i) => { const v = (1 + tr * .30 * (sin(t * 8.3 + i * 2) * .5 + sin(t * 13.1 + i) * .4)) * (tipo ? 1 : fg); if (i < NLUZ) { MEU.uLuzP[i].set(p.x, p.y, p.z, raio); MEU.uLuzC[i].set(c[0] * v * (tipo ? J.x * .52 + .14 : 1), c[1] * v * (tipo ? J.y * .52 + .10 : 1), c[2] * v * (tipo ? J.z * .52 + .07 : 1)); } }); }
function pinta(k, cenaQ, a, b, sombra) { const rt = alvoRT(k, a, b); entraU(); rt.viewport.set(0, 0, a, b); rt.scissor.set(0, 0, a, b); R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(true, true, false); if (sombra) R.shadowMap.needsUpdate = true; R.render(cenaQ, cam); R.setRenderTarget(null); saiU(); R.setClearColor(0, 1); }
const _m = V3();
function desenhaPirata(dx, dy) {
  const W = innerWidth, A = innerHeight, casa = Vi.nome === 'casa', x0 = max(0, ((casa ? .520 : UP - .185) - cmp[0]) / cmp[2] * W), x1 = min(W, (UP + .165 - cmp[0]) / cmp[2] * W), y0 = max(0, ((casa ? .0 : .06) - cmp[1]) / cmp[3] * A), y1 = A, w = x1 - x0, h = y1 - y0; if (w < 6 || h < 6) return null; const k = min(esc, sqrt({ leve: .55e6, media: 1.1e6, alta: 1.9e6, ultra: 3.6e6 }[Q.nome] / (w * h))), a = max(8, Math.round(w * k)), b = max(8, Math.round(h * k));
  camera(x0, y0, x1, y1, dx, dy); preparaLuz(); pinta('pir', cp, a, b, true); return [x0, y0, x1, y1, a, b];
}
function preparaLuz() { const J = un.uJan.value; lz[0].color.setRGB(J.x * 3.4, J.y * 3.4, J.z * 3.4); lz.forEach((L, i) => { L.target.position.set(PIR.g.position.x, 1.02, PIR.g.position.z); L.position.copy(DIRL).multiplyScalar(4.5).add(L.target.position); L.target.updateMatrixWorld(); L.updateMatrixWorld(); if (!i) L.shadow.needsUpdate = true; });
  uPes.value.set(PIR.g.position.x, PIR.g.position.z); if (lam && presa) LUZES[2][0].copy(_m.set(0, -.24, 0).applyMatrix4(lam.matrixWorld)); luzes(); }
function desenhaPend(dx, dy) {
  const W = innerWidth, A = innerHeight, [cx, cy] = naTela(_h.set(PEND.x, 1.72, PEND.z)); const lw = .085 / cmp[2] * W, x0 = max(0, cx * W - lw), x1 = min(W, cx * W + lw), y0 = 0, y1 = min(A, (cy + .115 / cmp[3]) * A), w = x1 - x0, h = y1 - y0; if (w < 6 || h < 6) return null; const a = max(8, Math.round(w * esc)), b = max(8, Math.round(h * esc));
  camera(x0, y0, x1, y1, dx, dy); const J = un.uJan.value, L = cl2.sol; L.color.setRGB(J.x * 2.6, J.y * 2.6, J.z * 2.6); L.target.position.set(0, 1, 0); L.position.copy(DIRL).multiplyScalar(4.5).add(L.target.position); L.target.updateMatrixWorld(); L.updateMatrixWorld(); luzes(); MEU.uLuzP[0].set(PEND.x, 1.70, PEND.z + .02, 1.2); MEU.uLuzC[0].set(.10, .045, .014); pinta('pend', cl2, a, b, false);
  const q = _m.set(0, -.745 + .10, 0).applyMatrix4(pend.matrixWorld), r = naTela(q), n = VELAS.length * 2; bota(n, r[2], r[3], .166, .040, 1, .31, 1.5 * ATUAL.fogo); bota(n + 1, r[2], r[3], .166, .0225, 0, .31, -pd.vz * .4); return [x0, y0, x1, y1, a, b];
}
/** por cima do pirata: chama do lampião, faísca de luz na lâmina e a poeira do chapéu */
const gM = new THREE.InstancedBufferGeometry(); gM.setAttribute('position', gq.attributes.position); gM.setIndex(gq.index); const mP = new THREE.InstancedBufferAttribute(new Float32Array(16), 4), mT = new THREE.InstancedBufferAttribute(new Float32Array(12), 3); gM.setAttribute('aP', mP); gM.setAttribute('aT', mT); gM.instanceCount = 2; const cMa = new THREE.Scene(); { const m = new THREE.Mesh(gM, mCh); m.frustumCulled = false; cMa.add(m); }
const naFoto = (n, p, tam, tipo, se, z) => { const r = naTela(p); mP.setXYZW(n, r[2], r[3], (1 / r[4] - .0167) / 1.596, tam); mT.setXYZ(n, tipo, se, z); return n + 1; };
function chamaDaMao() {
  if (!presa || Vi.al < .5 || !lam.visible) return; const p = _m.set(0, -.366 + .100, 0).applyMatrix4(lam.matrixWorld); let n = naFoto(0, p, .042, 1, .7, 1.15 * ATUAL.fogo); n = naFoto(n, p, .0225, 0, .7, 0); const b = VD.brilho, o = VD.poeira; if (o) n = naFoto(n, _m.set(...o.p).applyMatrix4(PIR.g.matrixWorld), .030 + .050 * ss(0, 1.3, o.t), 4, o.t, o.k * ss(0, .06, o.t) * (1 - ss(.25, 1.3, o.t))); if (b) n = naFoto(n, _m.set(...b.p).applyMatrix4(PIR.g.matrixWorld), .052, 2, .3, b.k); gM.instanceCount = n; mP.needsUpdate = mT.needsUpdate = true; aP.needsUpdate = aT.needsUpdate = true; R.render(cMa, camF); }

// ---------------------------------------------------------------- só para testes: roda a vida do pirata sem desenhar e fotografa de qualquer lado
export const PROVA = { cp, vida, Vi, VD, anima, ensaia, arrumaTudo, foto(x, y, z, ax, ay, az, fov, w, h, fundo = .16) { if (cw !== w || ch !== h) { cw = w; ch = h; R.setSize(w, h, false); } cam.position.set(x, y, z); cam.lookAt(ax, ay, az); cam.fov = fov; cam.aspect = w / h; cam.near = .05; cam.far = 20; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); preparaLuz(); pinta('prova', cp, w, h, true); cam.rotation.set(0, GIRO, 0); R.setClearColor(new THREE.Color(fundo, fundo, fundo * 1.05), 1); R.clear(true, true, false); R.setClearColor(0, 1); const W = innerWidth, A = innerHeight; uPi.uAl.value = 1; poeRT('prova', [0, 0, W, A, w, h]); return tela.toDataURL('image/jpeg', .9); } };
