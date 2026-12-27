// Ilha: areia, fundo do mar, chão da mata e penhascos.
import { THREE, U, V3, V4, Q, cena, conjunto, modelo, textura, remenda, sombreia, NORMAL_POCA } from './nucleo.js';
import { LUGAR } from './mundo.js';
export const CH = { tChC: { value: null }, tChN: { value: null }, tRoC: { value: null }, tRoN: { value: null }, tPraia: { value: null }, uPraia: { value: 0 }, tPeg: { value: null }, uPegA: { value: V4(0, 0, 0, 0) }, tPiso: { value: null }, uPiso: { value: V4(-404, -124, 1 / 320, 1 / 256) }, uEspT: { value: null }, uPA: { value: V3(1, 1, 1) }, uPR: { value: V3(1, 1, 1) }, uPV: { value: V3(1, 1, 1) }, uPS: { value: V3(0, 0, 1) } };
/** as cores de cada ilha: areia, rocha e mato (multiplicam a cor da foto) e quanto a areia e a rocha perdem de cor antes disso */
export const PALETAS = {
  clara: { a: [1, 1, 1], r: [1, 1, 1], v: [1, 1, 1], s: [0, 0] },
  branca: { a: [1.22, 1.24, 1.27], r: [1.16, 1.18, 1.20], v: [1, 1.03, .95], s: [.5, .35] },
  dourada: { a: [1.02, .86, .62], r: [1.18, 1.03, .84], v: [1.08, 1, .85], s: [0, 0] },
  rosa: { a: [1.10, .93, 1.04], r: [1.10, 1.0, 1.12], v: [1, 1.02, .95], s: [.2, .25] },
  preta: { a: [.085, .084, .092], r: [.150, .152, .162], v: [.92, .98, .85], s: [.75, .7] },
  vermelha: { a: [.80, .45, .33], r: [1.02, .53, .44], v: [1.15, .98, .72], s: [0, 0] },
  sal: { a: [1.30, 1.32, 1.34], r: [1.72, 1.80, 1.84], v: [1.12, 1.02, .78], s: [.85, .75] },
  esmeralda: { a: [.98, .98, .96], r: [.80, .88, .80], v: [.78, 1.12, .78], s: [0, .3] },
  escura: { a: [.37, .38, .40], r: [.40, .43, .47], v: [.80, .90, .82], s: [.5, .6] },
  cinza: { a: [.71, .755, .82], r: [.74, .83, .95], v: [.92, .96, .88], s: [.5, .6] },
  vulcao: { a: [.30, .295, .31], r: [1, 1, 1], v: [.90, .98, .84], s: [.65, .1] },
};
/** cada tipo de mato puxa o capim para um lado: seco amarelo, selva escura */
export const TINTA_MATO = { tropical: [1, 1, 1], coqueiral: [1.10, 1.06, .86], selva: [.84, 1.0, .84], seco: [1.75, 1.22, .58], cinzas: [1.05, .98, .80] };
export const corMato = (p, v) => PALETAS[p].v.map((x, i) => x * (TINTA_MATO[v] || TINTA_MATO.tropical)[i]);
/** pinta o chão e as rochas com as cores da ilha em uso */
export function usaPaleta(p = 'clara', v = 'tropical', trilha = 0) { const q = PALETAS[p]; CH.uPA.value.fromArray(q.a); CH.uPR.value.fromArray(q.r); CH.uPV.value.fromArray(corMato(p, v)); CH.uPS.value.set(q.s[0], q.s[1], trilha); }
// ---- como a areia e o chão são pintados (usado pelo terreno e pela base das rochas)
/** pedra de vulcão: escura, com ferrugem perto da borda e tudo queimado dentro da cratera. V = quanto, altura da cinza, raio da cratera, altura da lava */
export const GLSL_VUL = /* glsl */`
vec3 basalto(vec3 c, vec3 P, vec4 a, vec4 b, vec4 V){ float lu=mix(.36,dot(c,vec3(.3,.6,.1)),.62)*mix(.74,1.24,smoothstep(.25,.75,b.g*.6+a.g*.4)), al=smoothstep(V.y*.30,V.y*1.1,P.y+9.*(a.g-.5)); vec3 k=lu*mix(vec3(.31,.288,.280),vec3(.150,.137,.137),al); float ox=smoothstep(.50,.70,b.g*.55+a.b*.45)*smoothstep(V.y*1.0,V.y*1.9,P.y); k=mix(k,lu*vec3(.31,.118,.070),ox*.50); float de=smoothstep(V.z+6.,V.z-1.,length(P.xz))*smoothstep(V.w-7.,V.w-1.,P.y); k=mix(k,lu*vec3(.135,.112,.108),de*.8); return mix(c,k,V.x); }
float queimado(vec3 P, vec4 a, vec4 b, vec4 V){ return V.x*smoothstep(V.y*.55,V.y*1.05,P.y+10.*(a.g-.5)+4.*(b.r-.5)); }
`;
export const GLSL_CHAO = GLSL_VUL + /* glsl */`
uniform highp sampler2DArray tChC,tChN; uniform vec3 uPA,uPR,uPV,uPS;
vec3 tinge(vec3 c, vec3 t, float s){ return mix(c,vec3(dot(c,vec3(.3,.6,.1))),s)*t; }
void amostraCh(float l, vec2 uv, vec2 dx, vec2 dy, out vec3 c, out vec3 n){
  float k=textureLod(uRuido,uv*.031,0.).r*9.; float i=floor(k), f=fract(k); vec2 oa=sin(vec2(3.1,7.7)*i)*.5, ob=sin(vec2(3.1,7.7)*(i+1.))*.5;
  vec3 ca=textureGrad(tChC,vec3(uv+oa,l),dx,dy).rgb, cb=textureGrad(tChC,vec3(uv+ob,l),dx,dy).rgb; float s=smoothstep(.2,.8,f-.12*dot(ca-cb,vec3(1.)));
  c=mix(ca,cb,s); n=mix(textureGrad(tChN,vec3(uv+oa,l),dx,dy).rgb,textureGrad(tChN,vec3(uv+ob,l),dx,dy).rgb,s); }
`;
const FRAG_TERRENO = GLSL_CHAO + /* glsl */`
uniform sampler2D tPraia,tPeg,uEspT,tPiso; uniform float uPraia; uniform vec4 uPegA,uPiso;
vec3 chC,chN; float chR,chA,chMolh,chP;
vec4 pegadaEm(vec2 p){ if(uPegA.z<=0.) return vec4(0.); vec2 q=(p-uPegA.xy)/uPegA.z+.5; if(any(lessThan(q,vec2(.01)))||any(greaterThan(q,vec2(.99)))) return vec4(0.); return textureLod(tPeg,q,0.); }
void fazChao(vec3 P){
  float pn=uPasso*(1.+3.*smoothstep(26.,60.,P.y)); vec2 p=P.xz, e=vec2(pn,0.); vec4 m=mundoEm(p); float hl=mundoEm(p-e.xy).r,hr=mundoEm(p+e.xy).r,hu=mundoEm(p-e.yx).r,hd=mundoEm(p+e.yx).r; vec3 N=normalize(vec3(hl-hr,2.*pn,hu-hd));
  vec2 dx=dFdx(p),dy=dFdy(p); float dist=length(P-cameraPosition); float perto=smoothstep(70.,12.,dist);
  vec4 r1=texture2D(uRuido,p*.0113), r2=texture2D(uRuido,p*.071), r3=texture2D(uRuido,p*.43); float h=P.y, prof=uMare-h, lg=smoothstep(-8.6,-9.7,m.g);
  // areia fina + ondulação do vento
  vec3 c0,n0,c1,n1; amostraCh(0.,p*.46,dx*.46,dy*.46,c0,n0); float od=smoothstep(.42,.62,r1.g)*smoothstep(.75,1.25,h)+smoothstep(.15,.9,prof)*1.0; od=clamp(od,0.,1.);
  vec2 g0=(n0.xy*2.-1.)*.85; vec3 c=c0; float alt=n0.z;
  if(od>.01){ vec2 q=prof>0.?mat2(.96,.28,-.28,.96)*p*.105:p*.27; float s=prof>0.?.105:.27; amostraCh(1.,q,dx*s,dy*s,c1,n1); vec2 g=(n1.xy*2.-1.)*(prof>0.?1.5:1.15); g0=mix(g0,g0*.55+g,od); c=mix(c,c1*.55+c*.45,od*.8)*mix(1.,.80+.42*n1.z,od); alt=mix(alt,n1.z,od*.5); }
  c*=mix(.86,1.10,smoothstep(.2,.8,r1.r))*mix(.94,1.05,r2.g); c=mix(c,c*vec3(1.05,.97,.90),smoothstep(.5,.8,r1.b)*.6);
  // conchinhas e pedrinhas na linha da maré, e no fundo
  float faixa=exp(-pow((h-.62-.30*(r2.r-.5))/.17,2.))*smoothstep(.40,.66,r2.r)*.95+smoothstep(.60,.74,r2.r)*smoothstep(.2,1.2,prof)*.75+smoothstep(.70,.80,r2.b)*smoothstep(1.2,.8,h)*.35; faixa*=1.-lg*.8;
  if(faixa>.02){ vec3 c2,n2; amostraCh(2.,p*.62,dx*.62,dy*.62,c2,n2); float w=smoothstep(.25,.75,faixa+(n2.z-.5)*.7); c=mix(c,c2*1.02,w); g0=mix(g0,(n2.xy*2.-1.)*1.2,w); alt=mix(alt,n2.z,w); }
  // cascalho de coral no fundo
  float coral=smoothstep(.50,.68,r1.g*.55+r2.r*.45)*smoothstep(.9,2.2,prof)*(1.-lg); if(coral>.02){ vec3 c3,n3; amostraCh(3.,p*.33,dx*.33,dy*.33,c3,n3); float w=smoothstep(.3,.7,coral+(n3.z-.5)*.8); c=mix(c,c3*mix(vec3(1.),vec3(.72,.80,.62),r2.b),w); g0=mix(g0,(n3.xy*2.-1.)*1.5,w); }
  c=tinge(c,uPA,uPS.x);
  float qz=uVul.x>0.?queimado(P,r1,r2,uVul):0.; if(qz>0.) c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*mix(vec3(.40,.375,.37),vec3(.52,.30,.22),smoothstep(.55,.72,r2.b*.6+r1.r*.4)*.6),qz*step(.5,uPA.r)+qz*step(uPA.r,.5)*.35);
  // prado de algas: manchas escuras no fundo, que se veem de longe
  float prado=smoothstep(.50,.60,r1.b*.6+r2.g*.4+(alt-.5)*.12)*smoothstep(1.0,2.4,prof)*(1.-coral)*smoothstep(26.,9.,prof)*(1.-lg); c=mix(c,vec3(.050,.085,.040)*(.6+.9*r3.r),prado*.80); c=mix(c,c*vec3(.62,.66,.56),smoothstep(3.,9.,prof)*.75); c=mix(c,c*vec3(.50,.55,.46),coral*.55);
  // beira e fundo de lago: barro escuro, com um pouco de limo
  if(lg>.01){ vec3 bc=c*mix(vec3(.60,.50,.36),vec3(.46,.44,.27),r2.g); c=mix(c,bc,lg*smoothstep(1.6,.2,h+.5*(r2.r-.5))); c=mix(c,vec3(.060,.075,.030)*(.6+.8*r3.r),lg*smoothstep(.15,1.1,prof)*smoothstep(.40,.66,r2.g*.5+r1.b*.5)*.75); }
  // a cidade: o chão entre as casas e as ruas pobres são de terra batida (ilha principal)
  vec3 piso=vec3(0.); if(uPS.z>.5){ vec2 u=(p-uPiso.xy)*uPiso.zw; if(u.x>.002&&u.x<.998&&u.y>.002&&u.y<.998) piso=texture2D(tPiso,u).rgb;
    if(piso.b>.02){ vec3 te=mix(vec3(.265,.188,.116),vec3(.42,.325,.21),smoothstep(.25,.75,r2.g*.5+r1.b*.5))*(.66+.60*alt)*mix(.84,1.08,r3.g); float q=smoothstep(.18,.72,piso.b+(alt-.5)*.35+(r3.r-.5)*.3); c=mix(c,te,q); g0*=mix(1.,.62,q); } }
  // mata: capim, folhas secas; a borda entra em línguas na areia
  float so=m.b*(1.-qz); chR=.96; float w=0.;
  if(so>.02){ vec3 c4,n4,c5,n5; amostraCh(4.,p*.40,dx*.40,dy*.40,c4,n4); amostraCh(5.,p*.52,dx*.52,dy*.52,c5,n5); float fo=smoothstep(.30,.72,r2.g*.45+r1.b*.35+r3.r*.2+(n5.z-n4.z)*.25); vec3 cm=mix(c4,c5,fo*.85); vec3 nm=mix(n4,n5,fo); w=smoothstep(.30,.72,so+(nm.z-alt)*.42+(r3.g-.5)*.45+(r2.g-.5)*.4);
    cm*=mix(vec3(.74,.80,.66),vec3(1.12,1.16,.92),r1.r)*uPV; c=mix(c,cm,w); g0=mix(g0,(nm.xy*2.-1.)*1.2,w); alt=mix(alt,nm.z,w); }
  // barranco: onde a ladeira e forte demais para o capim aparece a terra e a pedra (ilha principal)
  if(uPS.z>.5){ float ing=smoothstep(.80,.60,N.y+(r2.g-.5)*.16)*smoothstep(1.4,2.8,h); if(ing>.01){ float ca=texture2D(uRuido,vec2(P.x-P.z,P.y*3.)*.05).r; vec3 te=mix(vec3(.225,.165,.105),vec3(.50,.41,.28),smoothstep(.3,.7,ca*.6+r3.g*.4))*(.72+.5*alt); c=mix(c,te,ing*.92); w*=1.-ing; } }
  // calçamento de pedra e lajes grandes
  float calc=0.; { vec3 k=piso; {
    if(k.r>.02){ vec2 v=p*.285; vec3 c6=textureGrad(tChC,vec3(v,6.),dx*.285,dy*.285).rgb, n6=textureGrad(tChN,vec3(v,6.),dx*.285,dy*.285).rgb; float q=smoothstep(.22,.70,k.r+(n6.z-.5)*.45+(r2.r-.5)*.25); c=mix(c,c6*mix(.80,1.10,r1.r)*mix(vec3(1.),vec3(.80,.84,.72),smoothstep(.55,.75,r2.b)*.6),q); g0=mix(g0,(n6.xy*2.-1.)*1.25,q); alt=mix(alt,n6.z,q); w*=1.-q; calc=q; }
    if(k.g>.02){ vec2 v=vec2(p.x*.94+p.y*.34,p.y*.94-p.x*.34)*.235; vec3 c7=textureGrad(tChC,vec3(v,7.),dx*.235,dy*.235).rgb, n7=textureGrad(tChN,vec3(v,7.),dx*.235,dy*.235).rgb; float q=smoothstep(.25,.65,k.g+(n7.z-.5)*.35+(r3.r-.5)*.2); c=mix(c,c7*mix(.78,1.10,r1.g)*mix(vec3(1.),vec3(.78,.80,.70),smoothstep(.5,.75,r2.r)*.55),q); g0=mix(g0,(n7.xy*2.-1.)*vec2(.94,.94)*1.1,q); alt=mix(alt,n7.z,q); w*=1.-q; calc=max(calc,q); }
    chR=mix(chR,.80,calc); } }
  float bord=so*(1.-w)*(1.-calc)*2.; c=mix(c,c*vec3(.70,.66,.58),clamp(bord*smoothstep(.45,.7,r3.r),0.,.7));
  // areia molhada
  vec4 est=uPraia>.5?textureLod(tPraia,noMapa(p),0.):vec4(uMare+.26,0.,0.,0.); float nm2=est.r+.055*(r3.g-.5)+.05*(r2.g-.5); chMolh=smoothstep(nm2+.075,nm2-.03,h)*(1.-w); float enx=smoothstep(.10,.0,h-uMare-.02); 
  vec3 cmo=c*mix(vec3(.60,.555,.50),vec3(.50,.455,.41),r2.g); c=mix(c,cmo,chMolh*smoothstep(1.2,-.1,prof)); chR=mix(chR,mix(.34,.15,smoothstep(.02,.16,nm2-h)),chMolh); g0*=mix(1.,.42,chMolh*smoothstep(.3,-.05,prof));
  // pegadas
  vec4 pg=pegadaEm(p); if(uPegA.z>0.){ float px=uPegA.z/uPegA.w; float a=pegadaEm(p+vec2(px,0.)).r-pegadaEm(p-vec2(px,0.)).r, b=pegadaEm(p+vec2(0.,px)).r-pegadaEm(p-vec2(0.,px)).r; vec2 gp=vec2(a,b)*1.0/(2.*px); g0+=vec2(-gp.x,gp.y)*1.35*(1.-w); c*=mix(1.,.70,clamp(-pg.r*22.,0.,1.)*(1.-w)); c*=1.+clamp(pg.r*8.,0.,.16); chMolh=max(chMolh,0.); }
  chP=max(max(calc,piso.b),w*.35)*(1.-chMolh); chC=c; chN=normalize(N+vec3(g0.x,0.,-g0.y)*mix(.55,.95,perto)); chA=mix(1.,m.a,smoothstep(-.45,.0,h))*mix(1.,.55+.45*alt,.6)*mix(1.,.72,w*r2.r);
}
`;
// ---- penhascos: calcário claro em camadas, musgo em cima, faixa molhada embaixo
const FRAG_ROCHA = GLSL_CHAO + /* glsl */`
uniform highp sampler2DArray tRoC,tRoN; vec3 roC,roN; float roR,roA;
void tri(float l, vec3 P, vec3 N, float s, vec3 dX, vec3 dY, out vec3 c, out vec3 dn, out float al){
  vec3 w=pow(abs(N),vec3(4.)); w/=w.x+w.y+w.z; vec3 dx=dX*s,dy=dY*s; P*=s; c=vec3(0.); dn=vec3(0.); al=0.; vec3 a,b;
  if(w.x>.04){ vec2 u=vec2(P.z,-P.y); a=textureGrad(tRoC,vec3(u,l),vec2(dx.z,-dx.y),vec2(dy.z,-dy.y)).rgb; b=textureGrad(tRoN,vec3(u,l),vec2(dx.z,-dx.y),vec2(dy.z,-dy.y)).rgb; c+=a*w.x; dn+=vec3(0.,b.y*2.-1.,b.x*2.-1.)*w.x; al+=b.z*w.x; }
  if(w.y>.04){ vec2 u=P.xz; a=textureGrad(tRoC,vec3(u,l),dx.xz,dy.xz).rgb; b=textureGrad(tRoN,vec3(u,l),dx.xz,dy.xz).rgb; c+=a*w.y; dn+=vec3(b.x*2.-1.,0.,1.-b.y*2.)*w.y; al+=b.z*w.y; }
  if(w.z>.04){ vec2 u=vec2(P.x,-P.y); a=textureGrad(tRoC,vec3(u,l),vec2(dx.x,-dx.y),vec2(dy.x,-dy.y)).rgb; b=textureGrad(tRoN,vec3(u,l),vec2(dx.x,-dx.y),vec2(dy.x,-dy.y)).rgb; c+=a*w.z; dn+=vec3(b.x*2.-1.,b.y*2.-1.,0.)*w.z; al+=b.z*w.z; } }
void fazRocha(vec3 P, vec3 N, vec3 cv){
  vec3 q=P+.35*(texture2D(uRuido,P.xz*.05).rgb-.5); vec3 c,d,c2=vec3(.42),d2=vec3(0.),qx=dFdx(P),qy=dFdy(P); float a,a2=.5; tri(0.,q,N,.135,qx,qy,c,d,a);
  // de perto entra o detalhe miudo; de longe, um desenho bem maior, para a pedra nao parecer azulejo
  float lo=smoothstep(16.,75.,length(P-cameraPosition)); if(lo<.98){ vec3 e,f; float g; tri(1.,q.zyx,N.zyx,.42,qx.zyx,qy.zyx,e,f,g); c2=mix(e,c2,lo); d2=f.zyx*(1.-lo); a2=mix(g,a2,lo); }
  if(lo>.02){ vec3 e,f; float g; tri(0.,q.zyx+vec3(7.3,2.1,4.7),N.zyx,.031,qx.zyx,qy.zyx,e,f,g); float k=lo*.70; c=mix(c,e,k); d=mix(d,f.zyx*1.5,k*.85); a=mix(a,g,k); }
  vec4 r1=texture2D(uRuido,vec2(P.x+P.z,P.y*.6)*.021), r2=texture2D(uRuido,(P.xz+P.y*.7)*.09); float y0=P.y+2.*(r1.g-.5);
  float lu=dot(c2,vec3(.3,.6,.1))/.42; c*=mix(1.,lu,.55); 
  // camadas: faixas mais claras e mais quentes
  float f1=texture2D(uRuido,vec2(.37,y0*.055)).g, f2=texture2D(uRuido,vec2(.81,y0*.17)).r; c*=mix(vec3(.80,.77,.74),vec3(1.18,1.12,1.02),smoothstep(.3,.7,f1)); c=mix(c,c*vec3(1.10,.94,.76),smoothstep(.52,.72,f2)*.55);
  c*=mix(.80,1.13,smoothstep(.32,.68,texture2D(uRuido,vec2(P.x-P.z,P.y*1.4)*.0061+.17).r));
  // escorridos escuros da chuva
  float esc=texture2D(uRuido,vec2((P.x+P.z)*.11,P.y*.012)).g; c*=mix(1.,.62,smoothstep(.54,.70,esc)*smoothstep(.75,.25,abs(N.y))*.8); c=tinge(c,uPR,uPS.y); float qz=0.; if(uVul.x>0.){ qz=queimado(P,r1,r2,uVul); c=basalto(c,P,r1,r2,uVul); }
  float cav=cv.g; roN=normalize(N+d*.85+d2*.42); roR=.93; roA=cv.r*mix(1.,.45+.55*a,.75);
  // musgo e capim em cima
  float topo=smoothstep(.52,.80,roN.y*.6+N.y*.4+(r2.g-.5)*.34+(a2-.5)*.2)*smoothstep(3.2,5.2,P.y+1.5*(r2.r-.5))*(1.-cav); vec2 p=P.xz, dx=dFdx(p), dy=dFdy(p);
#ifdef RUINA
  topo*=smoothstep(.42,.05,cv.b)*.85;
#endif
  topo*=1.-qz; if(topo>.01){ vec3 c4,n4; amostraCh(4.,p*.40,dx*.40,dy*.40,c4,n4); vec3 cm=c4*mix(vec3(.70,.76,.62),vec3(1.02,1.06,.84),r2.r)*uPV; c=mix(c,cm,topo); roN=normalize(mix(roN,normalize(N+vec3(n4.x*2.-1.,0.,1.-n4.y*2.)),topo)); }
  c=mix(c,c*vec3(.60,.70,.42),smoothstep(.56,.74,r2.r)*smoothstep(-.1,.45,N.y)*smoothstep(2.4,5.,P.y)*(1.-cav)*.75*(1.-qz));
  // a trilha da montanha continua por cima da pedra (só na ilha principal)
  if(uPS.z>.5&&N.y>.55){ vec4 mp=mundoEm(P.xz); float tr=smoothstep(.55,.80,N.y)*(1.-cav)*smoothstep(1.5,.7,abs(P.y-mp.r))*smoothstep(2.4,3.6,P.y)*smoothstep(.66,.36,mp.b+(a2-.5)*.30+(r2.g-.5)*.45); if(tr>.01){ vec3 c0,n0; amostraCh(0.,p*.46,dx*.46,dy*.46,c0,n0); c=mix(c,tinge(c0,uPA,uPS.x)*mix(.90,1.06,r2.g),tr); roN=normalize(mix(roN,normalize(N+vec3(n0.x*2.-1.,0.,1.-n0.y*2.)*.7),tr)); } }
  // areia acumulada nos degraus baixos e no chão da caverna
  float ar=smoothstep(.62,.86,N.y+(a2-.5)*.25)*smoothstep(1.9,1.0,P.y+.7*(r2.g-.5)); 
  if(ar>.01){ vec3 c0,n0; amostraCh(0.,p*.46,dx*.46,dy*.46,c0,n0); c0=tinge(c0,uPA,uPS.x)*mix(.90,1.06,r2.g); float mo=smoothstep(uMare+.42,uMare+.24,P.y); c0*=mix(vec3(1.),vec3(.56,.52,.47),mo); c=mix(c,c0,ar); roN=normalize(mix(roN,normalize(N+vec3(n0.x*2.-1.,0.,1.-n0.y*2.)*.7),ar)); roR=mix(roR,mix(.95,.3,mo),ar); }
  // faixa da maré: algas e rocha escura
  float mz=smoothstep(uMare+.95+.5*(r2.r-.5),uMare+.15,P.y)*(1.-ar); c=mix(c,c*vec3(.40,.44,.34),mz*.85); c=mix(c,vec3(.10,.13,.05),mz*smoothstep(.5,.75,r2.g)*.55*smoothstep(uMare-2.5,uMare-.2,P.y)); roR=mix(roR,.42,mz*.8);
  roC=c;
}
`;
export let matTerreno, matRocha, matRuina; export const colisoes = [];
export async function carregaIlha() {
  const [cC, cN, rC, rN, gT, gP, ps] = await Promise.all([conjunto([0, 1, 2, 3, 4, 5, 6, 7].map((i) => `chao${i}_c.webp`), true), conjunto([0, 1, 2, 3, 4, 5, 6, 7].map((i) => `chao${i}_n.webp`), false), conjunto(['rocha0_c.webp', 'rocha1_c.webp'], true), conjunto(['rocha0_n.webp', 'rocha1_n.webp'], false), modelo('terreno'), modelo('penhascos'), textura('mapa_piso.webp')]); ps.wrapS = ps.wrapT = THREE.ClampToEdgeWrapping; CH.tPiso.value = ps;
  CH.tChC.value = cC; CH.tChN.value = cN; CH.tRoC.value = rC; CH.tRoN.value = rN;
  matTerreno = remenda(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), 'terreno', (s) => { Object.assign(s.uniforms, CH);
    s.fragmentShader = '#define SEM_MOLHADO\n#define SEM_CORTE\n#define UMIDO .62\n#define ESCURO .33\n#define POCA_K chP\n' + s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + FRAG_TERRENO).replace('#include <map_fragment>', 'fazChao(vMundo); diffuseColor.rgb=chC;').replace('float roughnessFactor = roughness;', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=chR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(chN,0.)).xyz);' + NORMAL_POCA).replace('#include <aomap_fragment>', '{ float mw=max(chMolh,max(uTemp.y*.75,poca)); reflectedLight.indirectDiffuse*=chA; reflectedLight.indirectSpecular*=mix(chA,1.,mw)*mix(.25,1.,mw); }'); });
  const pedra = (nome, antes, fim) => remenda(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true }), nome, (s) => { Object.assign(s.uniforms, CH);
    s.fragmentShader = antes + '#define SEM_MOLHADO\n' + s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + FRAG_ROCHA).replace('#include <map_fragment>', 'vec3 nW=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz); fazRocha(vMundo,nW,vColor.rgb); diffuseColor.rgb=roC' + fim + ';').replace('#include <color_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(roN,0.)).xyz);' + NORMAL_POCA)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=max(roA,.05); reflectedLight.indirectSpecular*=roA*mix(.5,.9,uTemp.y);
      { float cv=vColor.g; if(cv>.01){ float ca=textureLod(uCaust,vMundo.xz/6.1+vMundo.y*.21,1.).r*textureLod(uCaust,vMundo.zx/8.3-vMundo.y*.17,1.).r; reflectedLight.indirectDiffuse+=diffuseColor.rgb*cv*(uSolCor*(.010+.075*ca)*vec3(.55,.95,1.)+vec3(.004,.006,.007))*(.4+.6*roA); } }`); });
  matRocha = pedra('rocha', '', ''); matRuina = pedra('ruina', '#define RUINA\n', '*mix(vec3(1.),vec3(.085,.075,.070),vColor.b)');   // a ruína do farol: a mesma pedra, com fuligem
  gT.scene.traverse((o) => { if (o.isMesh) { o.material = matTerreno; } }); gP.scene.traverse((o) => { if (o.isMesh) { o.material = matRocha; colisoes.push(o); } });
  sombreia(gT.scene, false, true, true); sombreia(gP.scene, true, true, true); LUGAR.monta.g.add(gT.scene, gP.scene); return { terreno: gT.scene, penhascos: gP.scene };
}
