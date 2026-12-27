// Núcleo: qualidade, variáveis globais dos efeitos, luz do sol com 3 sombras, neblina e carregadores.
import * as THREE from 'three';
import { ROLOS } from './pesos.js';
import { GLTFLoader, MeshoptDecoder } from 'extras';

export const PARAM = new URLSearchParams(location.search);
export const TOQUE = PARAM.has('toque') || matchMedia('(pointer:coarse)').matches;

// ---------------------------------------------------------------- qualidade
const NIVEIS = {
  leve:  { px: 0.62e6, msaa: 0, sombra: 1024, tapS: 4, onda: 128, nOnda: 20, cascOnda: 2, tex: 512,  ceu: 2048, ssr: 0,  sao: 0, raios: 0,  capim: 0.35, mata: 0.55, agua: 150, longeSombra: 1, bloom: 4 },
  media: { px: 1.05e6, msaa: 4, sombra: 1536, tapS: 6, onda: 128, nOnda: 28, cascOnda: 3, tex: 1024, ceu: 4096, ssr: 12, sao: 0, raios: 16, capim: 0.6,  mata: 0.8,  agua: 200, longeSombra: 1, bloom: 5 },
  alta:  { px: 2.2e6,  msaa: 4, sombra: 2048, tapS: 9, onda: 256, nOnda: 40, cascOnda: 3, tex: 1024, ceu: 4096, ssr: 22, sao: 1, raios: 28, capim: 1.0,  mata: 1.0,  agua: 256, longeSombra: 1, bloom: 6 },
  ultra: { px: 4.2e6,  msaa: 4, sombra: 4096, tapS: 12, onda: 256, nOnda: 48, cascOnda: 3, tex: 1024, ceu: 4096, ssr: 32, sao: 1, raios: 40, capim: 1.5, mata: 1.0,  agua: 320, longeSombra: 1, bloom: 6 },
};
// A página que gasta memória demais é derrubada pelo navegador sem aviso nenhum. Fica só esta marca, posta enquanto o jogo abre: se ela ainda estiver aqui, a última tentativa caiu, e esta já vem mais leve.
const leG = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, poeG = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
let quedas = 0; { const [n, d] = String(leG('sof_quedas') || '').split('|'); if (Date.now() - d < 12096e5) quedas = Math.min(3, +n || 0); } const caiu = () => { quedas = Math.min(3, quedas + 1); poeG('sof_quedas', quedas + '|' + Date.now()); }; if (leG('sof_abrindo')) { poeG('sof_abrindo', null); caiu(); } // depois de duas semanas, tenta de novo com a imagem boa
let abre = false; const marcaAbre = () => poeG('sof_abrindo', abre && !document.hidden ? '1' : null); addEventListener('pagehide', () => poeG('sof_abrindo', null)); document.addEventListener('visibilitychange', marcaAbre);
/** começo (true) e fim (false) da parte pesada: carregar a ilha */
export const pesado = (v) => { abre = v; marcaAbre(); };
/** o navegador tomou de volta a placa de vídeo, ou a pessoa escolheu a imagem à mão */
export const conta = { caiu, zera() { quedas = 0; poeG('sof_quedas', null); poeG('sof_quis', '1'); } };
let gpu = ''; try { const c = document.createElement('canvas').getContext('webgl'), e = c && c.getExtension('WEBGL_debug_renderer_info'); gpu = c ? String(c.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : c.RENDERER)) : ''; const p = c && c.getExtension('WEBGL_lose_context'); p && p.loseContext(); } catch (e) {}
/** navegador de videogame ou de TV: a placa pode ser boa, mas a página ganha bem menos memória que num computador */
export const TV = PARAM.has('tv') || /Xbox|PlayStation|Nintendo|SMART-?TV|Tizen|Web0S|webOS|BRAVIA|GoogleTV|Android TV|\bAFT[A-Z]|HbbTV|VIDAA|CrKey/i.test(navigator.userAgent) || /Xbox|SraKmd/i.test(gpu);
const memo = navigator.deviceMemory || 4;
/** 0 = aparelho comum; 1 = pouca memória (videogame, TV, celular simples, ou a página já caiu uma vez); 2 = caiu de novo: só o essencial */
export const MAGRO = PARAM.has('magro') ? +PARAM.get('magro') || 0 : Math.min(2, (TV || (TOQUE && memo <= 3) ? 1 : 0) + quedas);
function escolhe() {
  const q = PARAM.get('q'), g = leG('sof_qualidade'); if (NIVEIS[q]) return q; if (quedas) return 'leve'; if (NIVEIS[g] && (!TV || leG('sof_quis'))) return g;
  if (TV || /swiftshader|llvmpipe|basic render|software/i.test(gpu)) return 'leve';
  if (!TOQUE) return /RTX|Radeon RX|Apple M[2-9]|Arc\b.*[AB]\d/i.test(gpu) ? 'ultra' : /Intel|UHD|Iris|Mali|Adreno/i.test(gpu) ? 'media' : /NVIDIA|GeForce|Radeon|Apple M|Quadro/i.test(gpu) ? 'alta' : 'media'; // placa que não diz o nome: começa pelo meio
  return (memo >= 6 && (navigator.hardwareConcurrency || 4) >= 8) || /iPad|Macintosh|iPhone/.test(navigator.userAgent) ? 'media' : 'leve';
}
export const NIVEL = escolhe();
export const Q = Object.assign({ nome: NIVEL }, NIVEIS[NIVEL]); if (MAGRO && NIVEL === 'leve') Object.assign(Q, MAGRO > 1 ? { px: .5e6, sombra: 768, tex: 256, ceu: 1024 } : { sombra: 768, ...(TV ? { px: .92e6 } : {}) }); window.MAGRO = MAGRO;
for (const k of ['px', 'msaa', 'sombra', 'onda', 'nOnda', 'ssr', 'sao', 'raios', 'capim', 'mata', 'agua', 'tex', 'ceu', 'tapS', 'bloom', 'cascOnda']) if (PARAM.has(k)) Q[k] = parseFloat(PARAM.get(k));

// ---------------------------------------------------------------- variáveis globais dos efeitos
const V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z), V4 = (x, y, z, w) => new THREE.Vector4(x, y, z, w);
const vazio = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); vazio.needsUpdate = true;
export const U = {
  uT: { value: 0 }, uMare: { value: 0 }, uSolDir: { value: V3(-.5, .6, .6).normalize() }, uSolCor: { value: V3(9, 8.4, 7.2) }, uAmb: { value: 1 },
  uCeu: { value: vazio }, uNeb: { value: V4(1 / 2600, 1 / 60, .96, 0) }, uCaust: { value: vazio }, uRuido: { value: vazio }, uMundo: { value: vazio },
  uVento: { value: V4(.8, .6, 1, 0) }, uSubm: { value: 0 }, uJog: { value: V4(0, -99, 0, 0) }, uAgK: { value: V3(.31, .058, .040) }, uCav: { value: 0 },
  uLuzP: { value: [] }, uLuzC: { value: [] }, uLuzS: { value: [] }, // lampiões: lugar e alcance, cor, sala do navio até onde a luz vai (z0, z1, y0, y1)
  tMapaL: { value: null }, uMapaL: { value: V4(0, 0, 0, 0) }, // mapa de luz que a lente da cripta joga no teto
  uPorao: { value: null }, uPoraoM: { value: new THREE.Matrix4() }, uPoraoOn: { value: 0 }, uPorao0: { value: V3(-6, .6, -23.2) }, uPoraoT: { value: V3(12, 10.8, 40.8) }, // quanto do céu chega em cada canto do navio
  uLava: { value: V4(0, 0, 21, 0) }, uVul: { value: V4(0, 30, 22, 54) }, // lava da cratera (altura, força da luz, raio); ilha de vulcão (quanto, altura da cinza, raio da cratera, altura da lava)
  uCorte: { value: V4(0, 0, 0, 0) }, uCorteC: { value: V3(0, 0, 0) }, // visão de cima: o que fica entre a câmera e o pirata some num círculo (lugar dele com a altura do corte, raio); de onde se olha
  uTemp: { value: V4(0, 0, 0, 0) }, uMarF: { value: V3(1, 1, 1) }, uMarH: { value: V3(1, 1, 1) }, uRed: { value: V4(0, 0, 75, 0) }, uRaio: { value: V4(0, 1, 0, 0) }, // o tempo: chuva, chão molhado, nuvens, clarão do relâmpago; quanto cada família de ondas cresce; redemoinho (lugar, raio, força); de onde vem o relâmpago
  uOrig: { value: V4(0, 0, 0, 0) }, uMapa: { value: V4(0, 0, 1 / 512, 512) }, uPasso: { value: .5 }, // onde fica no mundo a ilha em uso; centro, 1/tamanho e tamanho do mapa dela; distância entre os pontos
};
export const NLUZ = Q.nome === 'leve' ? 4 : 7; for (let i = 0; i < NLUZ; i++) { U.uLuzP.value.push(V4(0, -999, 0, 0)); U.uLuzC.value.push(V3()); U.uLuzS.value.push(V4(-1e4, 1e4, -1e4, 1e4)); }
{ const t = new THREE.Data3DTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1); t.needsUpdate = true; U.uPorao.value = t; }

// ---------------------------------------------------------------- funções comuns dos efeitos (GLSL)
export const GLSL = /* glsl */`
uniform float uT, uMare, uAmb, uSubm, uCav; uniform vec4 uLuzP[NLUZ]; uniform vec3 uLuzC[NLUZ]; uniform vec3 uSolDir, uSolCor, uAgK; uniform vec4 uNeb, uVento, uJog, uOrig, uLava, uVul, uMapa, uCorte, uTemp, uRed, uRaio; uniform vec3 uCorteC, uMarF, uMarH; uniform float uPasso;
uniform sampler2D uCeu, uCaust, uRuido, uMundo; uniform vec4 uLuzS[NLUZ]; uniform highp sampler3D uPorao; uniform mat4 uPoraoM; uniform float uPoraoOn; uniform vec3 uPorao0,uPoraoT;
vec2 noMapa(vec2 p){ return (p-uMapa.xy)*uMapa.z+.5; }
vec4 mundoEm(vec2 p){ return textureLod(uMundo, noMapa(p), 0.); }
vec3 ceuEm(vec3 d, float lod){ float az=atan(d.z,d.x)*.15915494; float el=asin(clamp(d.y,0.,1.))*.63661977; vec3 v=textureLod(uCeu, vec2(az,max(el,.004)), lod).rgb; return v; }
float nuvemSombra(vec2 p){ vec2 q=(p+uOrig.xy)*.0017+uT*vec2(.0011,.0006); float n=textureLod(uRuido,q,0.).r*.65+textureLod(uRuido,q*2.7+.3,0.).r*.35; return mix(1.,.62,smoothstep(.50,.66,n)*(1.-uTemp.z)); }
float caustica(vec3 p, float prof){ vec2 q=p.xz+uSolDir.xz/max(uSolDir.y,.3)*prof; float a=textureLod(uCaust,q/7.3,clamp(prof*.35,0.,3.)).r; float b=textureLod(uCaust,q.yx/11.9+.37,clamp(prof*.3,0.,3.)).r; float c=a*b*1.35+a*.2; return mix(1.,.42+c*1.25,smoothstep(0.,.5,prof)*exp(-prof*.10)*(1.-.92*uTemp.z)); }
vec3 neblina(vec3 c, vec3 p){
  if(uSubm>.5) return c; vec3 v=p-cameraPosition; float d=length(v); vec3 r=v/max(d,1e-3); if(p.y<uMare-.08) return c;
  float a=v.y*uNeb.y; float g=abs(a)>1e-3?(1.-exp(-a))/a:1.; float od=uNeb.x*d*g*exp(-cameraPosition.y*uNeb.y); float f=(1.-exp(-od))*uNeb.z;
  vec3 h=ceuEm(normalize(vec3(r.x,max(r.y,0.)*.5+.012,r.z)),4.5); float mx=max(h.r,max(h.g,h.b)); if(mx>1.45) h*=(1.45+(mx-1.45)*.16)/mx; return mix(c,h,f); } // o mesmo limite de claridade do céu: senão a ilha ao longe fica mais clara que ele
`.replace(/NLUZ/g, String(NLUZ));

// ---------------------------------------------------------------- remendos nos materiais prontos
const C = THREE.ShaderChunk;
C.fog_pars_vertex = 'varying vec3 vMundo;\n';
C.fog_vertex = `{ vec4 mw=vec4(transformed,1.);
#ifdef USE_BATCHING
 mw=batchingMatrix*mw;
#endif
#ifdef USE_INSTANCING
 mw=instanceMatrix*mw;
#endif
 vMundo=(modelMatrix*mw).xyz; }\n`;
C.fog_pars_fragment = '#define CORTE_OK\nvarying vec3 vMundo;\n' + GLSL;
// visão de cima: telhado, copa de árvore e vela que tapam o pirata ficam abertos num círculo de borda pontilhada
C.clipping_planes_fragment += /* glsl */`
#if defined(CORTE_OK) && !defined(SEM_CORTE)
 #ifdef PERTO_SOME
 if(uCorte.w<0.&&smoothstep(.75,1.75,distance(vMundo,uCorteC))<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+.004) discard;
 #endif
 if(uCorte.w>0.&&vMundo.y>uCorte.y){ vec3 fa=uCorteC-uCorte.xyz, fb=vMundo-uCorte.xyz; float fl=length(fa), ft=dot(fb,fa)/(fl*fl); if(ft<1.){ float fr=length(fb-fa*ft)/max(uCorte.w*(1.-ft),.05); if(fr<.86+.22*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; } }
#endif
`;
C.fog_fragment = `{ float pa=uMare-vMundo.y; if(pa>0.) gl_FragColor.rgb*=exp(-uAgK*vec3(.52,.95,1.)*pa*1.1); gl_FragColor.rgb=neblina(gl_FragColor.rgb,vMundo); }\n`;
export const PINGOS = /* glsl */`/** as rodinhas que os pingos abrem numa poça (inclinação da água) */
vec2 pingos(vec2 p, float q){ vec2 s=vec2(0.); for(int i=0;i<2;i++){ vec2 g=p*(i==0?5.3:7.9)+float(i)*3.7, c=floor(g), f=fract(g); vec3 h=fract(sin(vec3(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9)))+float(i)*17.)*43758.5453); float t=fract(uT*(1.1+.5*h.z)+h.x), v=step(h.z,q); vec2 e=f-(.3+.4*h.xy); float r=length(e), w=r-t*.34; s+=e/max(r,.02)*sin(w*58.)*exp(-w*w*420.)*(1.-t)*v; } return s; }
`;
C.shadowmap_pars_fragment += /* glsl */`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
float amS(sampler2DShadow m, vec3 c, float r, int n, float phi){ float s=0.; for(int i=0;i<n;i++) s+=texture(m,vec3(c.xy+vogelDiskSample(i,n,phi)*r,c.z)); return s/float(n); }
float sombraSol(){
  float phi=interleavedGradientNoise(gl_FragCoord.xy)*6.2831853, s=1.;
  vec3 a=vDirectionalShadowCoord[0].xyz; vec2 d=abs(a.xy-.5); float t=smoothstep(.40,.48,max(d.x,d.y));
  if(t<1.&&a.z<1.) s=amS(directionalShadowMap[0],a+vec3(0.,0.,directionalLightShadows[0].shadowBias),directionalLightShadows[0].shadowRadius/directionalLightShadows[0].shadowMapSize.x,TAP_S,phi);
  if(t>0.){
    vec3 b=vDirectionalShadowCoord[1].xyz; d=abs(b.xy-.5); float t2=smoothstep(.42,.49,max(d.x,d.y)); float s2=1.;
    if(t2<1.&&b.z<1.) s2=amS(directionalShadowMap[1],b+vec3(0.,0.,directionalLightShadows[1].shadowBias),directionalLightShadows[1].shadowRadius/directionalLightShadows[1].shadowMapSize.x,TAP_S2,phi);
    #if NUM_DIR_LIGHT_SHADOWS > 2
    if(t2>0.){ vec3 e=vDirectionalShadowCoord[2].xyz; d=abs(e.xy-.5); float s3=1.; if(max(d.x,d.y)<.5&&e.z<1.) s3=amS(directionalShadowMap[2],e+vec3(0.,0.,directionalLightShadows[2].shadowBias),directionalLightShadows[2].shadowRadius/directionalLightShadows[2].shadowMapSize.x,TAP_S2,phi); s2=mix(s2,s3,t2); }
    #endif
    s=mix(s,s2,t); }
  return s; }
/** 1 = chove aqui; 0 = debaixo de telhado, toldo ou copa. Com o céu fechado a luz do sol cai junto com a chuva: a sombra dela diz onde a chuva não chega */
float abrigo(){
  float phi=interleavedGradientNoise(gl_FragCoord.xy)*6.2831853; vec3 a=vDirectionalShadowCoord[0].xyz; vec2 d=abs(a.xy-.5); if(max(d.x,d.y)<.47) return a.z<1.?amS(directionalShadowMap[0],a+vec3(0.,0.,directionalLightShadows[0].shadowBias),6./directionalLightShadows[0].shadowMapSize.x,4,phi):1.;
  a=vDirectionalShadowCoord[1].xyz; d=abs(a.xy-.5); if(max(d.x,d.y)<.485) return a.z<1.?amS(directionalShadowMap[1],a+vec3(0.,0.,directionalLightShadows[1].shadowBias),2.5/directionalLightShadows[1].shadowMapSize.x,4,phi):1.;
  #if NUM_DIR_LIGHT_SHADOWS > 2
  a=vDirectionalShadowCoord[2].xyz; d=abs(a.xy-.5); if(max(d.x,d.y)<.49) return a.z<1.?texture(directionalShadowMap[2],vec3(a.xy,a.z+directionalLightShadows[2].shadowBias)):1.;
  #endif
  return 1.; }
#define TEM_ABRIGO
#endif
${PINGOS}`.replace(/TAP_S2/g, String(Math.max(4, Math.round(Q.tapS * .6)))).replace(/TAP_S/g, String(Q.tapS));
{ // troca o laço das luzes direcionais por: um sol, três sombras, nuvens e luz dançando debaixo d'água
  const L = C.lights_fragment_begin, i = L.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), f = L.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  C.lights_fragment_begin = L.slice(0, i) + /* glsl */`
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  DirectionalLight directionalLight = directionalLights[0]; getDirectionalLightInfo( directionalLight, directLight );
  float luzSol = nuvemSombra(vMundo.xz);
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if(receiveShadow) luzSol *= sombraSol();
  #endif
  { float pa=uMare-vMundo.y; if(pa>0.) luzSol*=caustica(vMundo,pa)*(1.-.9*pow(1.-clamp(uSolDir.y,0.,1.),5.)); }
  #ifdef LUZ_EXTRA
    LUZ_EXTRA
  #endif
  directLight.color *= luzSol;
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  #ifdef TRANSLUZ
  #ifndef TLCOR
  #define TLCOR vec3(1.05,1.12,.45)
  #endif
  { float tl=TRANSLUZ; vec3 vd=geometryViewDir; float atras=max(dot(-geometryNormal,directLight.direction),0.)*.55+.45*pow(max(dot(-vd,directLight.direction),0.),3.); reflectedLight.directDiffuse += directLight.color*material.diffuseColor*TLCOR*atras*tl*RECIPROCAL_PI; }
  #endif
  // fogueira e lanternas
  for(int iL=0;iL<NLUZ;iL++){ vec4 lp=uLuzP[iL]; if(lp.w<=0.) continue; vec3 lv=lp.xyz-vMundo; float d2=dot(lv,lv), r2=lp.w*lp.w; if(d2<r2){ vec4 sa=uLuzS[iL]; bool sala=sa.x>-9e3; if(sala){ vec3 pn=(uPoraoM*vec4(vMundo,1.)).xyz; if(pn.z<sa.x||pn.z>sa.y||pn.y<sa.z||pn.y>(sa.w>50.?sa.w-100.+max(0.,-2.7-pn.z)*.1144:sa.w)) continue; } float jan=1.-d2*d2/(r2*r2); directLight.direction=normalize((viewMatrix*vec4(lv,0.)).xyz); directLight.color=uLuzC[iL]*jan*jan/(d2+.12); if(sala) reflectedLight.indirectDiffuse+=uLuzC[iL]*jan*vec3(1.,.86,.70)*material.diffuseColor*(.026+.13/(d2+4.))*(uPoraoOn>1.5?smoothstep(-.45,.45,dot(geometryNormal,directLight.direction)):1.); 
    #ifdef TRANSLUZ
    reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*max(dot(-geometryNormal,directLight.direction),0.)*.6*RECIPROCAL_PI;
    #endif
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } }
  // a lava ilumina a cratera inteira por baixo
  if(uLava.y>0.){ float rl=length(vMundo.xz), hl=max(vMundo.y-uLava.x,0.); if(rl<uLava.z+7.&&hl<60.){ float D2=uLava.z*uLava.z, F=D2/(D2+hl*hl*1.25)*smoothstep(uLava.z+7.,uLava.z+3.,rl); if(uPoraoOn>1.5){ vec3 ql=((uPoraoM*vec4(vMundo+(vec4(geometryNormal,0.)*viewMatrix).xyz*.45,1.)).xyz-uPorao0)/uPoraoT, fl=abs(ql-.5); if(max(fl.x,max(fl.y,fl.z))<.5){ float al=textureLod(uPorao,ql,0.).a; F*=mix(.10,1.,smoothstep(.0,.05,al*al*1.25)); } F*=mix(.36,1.32,exp(-hl*.27)); } directLight.direction=normalize((viewMatrix*vec4(-vMundo.x*.5,-(hl+2.2),-vMundo.z*.5,0.)).xyz); directLight.color=vec3(1.,.335,.075)*uLava.y*F; reflectedLight.indirectDiffuse+=directLight.color*material.diffuseColor*(.075+.14*clamp(dot(geometryNormal,directLight.direction)*.6+.4,0.,1.)); RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } }
#endif
`.replace(/NLUZ/g, String(NLUZ)) + L.slice(f);
}
// dentro do navio chega menos luz do céu, e ela vem das janelas e da escotilha: uma malha de pontos pronta diz quanto e de que lado
C.lights_fragment_end = /* glsl */`
#if defined( RE_IndirectDiffuse )
if(uTemp.w>.001){ vec3 nr=(vec4(geometryNormal,0.)*viewMatrix).xyz; irradiance+=vec3(.72,.84,1.)*uTemp.w*(.55+.45*nr.y+.55*max(dot(nr,uRaio.xyz),0.)); } // relâmpago
#endif
#ifndef SEM_PORAO
  if(uPoraoOn>.5){ vec3 pn=(uPoraoM*vec4(vMundo,1.)).xyz; vec3 nn=normalize(mat3(uPoraoM)*((vec4(geometryNormal,0.)*viewMatrix).xyz)); vec3 ps=pn+nn*(uPoraoOn>1.5?.32:.16); float fo_=6.13+max(0.,-2.7-pn.z)*.1144; // 1 = navio, 2 = construção de missão, 3 = debaixo da terra // cada lado de um assoalho olha só para o seu lado (senão a luz de cima vaza para baixo)
    if(uPoraoOn>1.5) {} else if(pn.y<3.83||(pn.z<-4.&&pn.z>-9.&&pn.y<3.87)) ps.y=min(ps.y,3.56); else { ps.y=max(ps.y,4.); if(pn.z<-17.1){ if(pn.y<7.56) ps.y=min(ps.y,7.2); else ps.y=max(ps.y,7.85); } else if(pn.z<-2.8){ if(pn.y<fo_+.05) ps.y=min(ps.y,fo_-.30); else ps.y=max(ps.y,fo_+.55); } else if(pn.z>8.2){ if(pn.y<5.98) ps.y=min(ps.y,5.62); else ps.y=max(ps.y,6.4); } }
    vec3 q=(ps-uPorao0)/uPoraoT; vec3 fo=abs(q-.5); if(max(fo.x,max(fo.y,fo.z))<.5){
    vec4 e4=textureLod(uPorao,q,0.); vec3 e=e4.rgb*2.-1.; float m=uPoraoOn>1.5?e4.a*e4.a*1.25:pow(e4.a,1.5)*1.18; float k=clamp(m*(1.+1.55*dot(e,nn)),0.,1.15); if(uPoraoOn>1.5) k=max(k,uPoraoOn>2.5?.026+.012*nn.y:.040+.022*nn.y); k=mix(1.,k,smoothstep(0.,.03,.5-max(fo.x,max(fo.y,fo.z)))); vec3 tom=uPoraoOn>2.5?mix(vec3(1.62,.92,.52),vec3(1.),smoothstep(.02,.30,k)):mix(vec3(1.12,.92,.72),vec3(1.),smoothstep(.0,.7,k));
    #if defined( RE_IndirectDiffuse )
    irradiance*=k*tom;
    #endif
    #if defined( USE_ENVMAP ) && defined( STANDARD )
    iblIrradiance*=k*tom; radiance*=min(1.,k*1.1)*tom;
    #endif
  } }
#endif
` + C.lights_fragment_end;
C.roughnessmap_fragment += /* glsl */`
#ifndef SEM_MOLHADO
{ float mo=smoothstep(.62,.05,vMundo.y-uMare-.18*texture2D(uRuido,(vMundo.xz+vMundo.y)*.31).g)*step(uMare-3.,vMundo.y); diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.54,.52),mo); roughnessFactor=mix(roughnessFactor,roughnessFactor*.38,mo); }
#endif
`;
// chuva: chão, telhado, madeira, roupa e pele molhados ficam mais escuros e lustrosos; nas baixadas, poça com os pingos abrindo rodinhas
/** o que a chuva faz com a cor e o brilho (para quem troca o pedaço do metal: casas, objetos, navio) */
export const CHUVA_MOLHA = /* glsl */`
#ifndef SEM_CHUVA
#define TEM_POCA
float poca=0., molha=0.;
#ifndef FLAT_SHADED
if(uTemp.y>.004&&vMundo.y>uMare-.1){ vec3 nC=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz); if(!gl_FrontFacing) nC=-nC; float ab=1.;
  #ifdef TEM_ABRIGO
  #ifndef UMIDO
  #define UMIDO .08
  #endif
  ab=mix(UMIDO,1.,abrigo());
  #endif
  #ifndef POCA_K
  #define POCA_K 1.
  #endif
  #ifndef ESCURO
  #define ESCURO .50
  #endif
  float n1=texture2D(uRuido,vMundo.xz*.083).r*.6+texture2D(uRuido,vMundo.xz*.37).g*.4, es=texture2D(uRuido,vec2((vMundo.x+vMundo.z)*.9,vMundo.y*.11)).g; float mo=uTemp.y*ab*mix(.30+.45*smoothstep(.42,.62,es),1.,smoothstep(.05,.6,nC.y))*smoothstep(-.35,.05,nC.y)*smoothstep(uMare-.1,uMare+.1,vMundo.y);
  float po=1.-metalnessFactor; diffuseColor.rgb*=mix(1.,mix(.86,ESCURO,smoothstep(.25,.85,roughnessFactor)),mo*po); roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor*.42,.12,.40),mo); poca=smoothstep(.965,.992,nC.y)*smoothstep(.50,.60,n1)*smoothstep(.45,.95,mo)*(POCA_K); diffuseColor.rgb*=1.-.28*poca*po; roughnessFactor=mix(roughnessFactor,.045,poca); molha=mo*smoothstep(.94,.99,nC.y); }
#endif
#endif
`;
C.metalnessmap_fragment += CHUVA_MOLHA;
/** gente e bichos na chuva: o pano escurece e gruda, a pele e o couro brilham (precisa de pele e olho já calculados) */
export const CHUVA_GENTE = /* glsl */`
#ifndef FLAT_SHADED
if(uTemp.y>.004&&vMundo.y>uMare-.1){ vec3 nC=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz); if(!gl_FrontFacing) nC=-nC; float es=texture2D(uRuido,vec2((vMundo.x+vMundo.z)*1.9,vMundo.y*.45)).g, mg=uTemp.y*mix(.35+.5*smoothstep(.40,.62,es),1.,smoothstep(-.1,.65,nC.y))*(1.-olho);
  #ifdef TEM_ABRIGO
  mg*=mix(.35,1.,abrigo());
  #endif
  mg*=1.-metalnessFactor; diffuseColor.rgb*=mix(1.,mix(.60,.90,pele),mg); roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor*mix(.62,.50,pele),.20,.62),mg); }
#endif
`;
// quanto cada ponto molhado espelha vai no canal que sobra da imagem (1 = nada); o passo das poças, em pos.js, usa isso
C.opaque_fragment += /* glsl */`
#if defined(TEM_POCA)&&defined(OPAQUE)&&!defined(FLAT_SHADED)
if(molha>.01){ float nv_=abs(dot(normalize(vNormal),normalize(vViewPosition))); gl_FragColor.a=1.-clamp(.06+1.2*pow(1.-nv_,4.),0.,.90)*max(poca,molha*.34); }
#endif
`;
export const NORMAL_POCA = /* glsl */`
#if defined(TEM_POCA) && !defined(FLAT_SHADED)
if(poca>.004){ vec3 nP=normalize(vNormal); if(dot(nP,normal)<0.) nP=-nP; float dP=distance(vMundo,cameraPosition); vec2 rp=uTemp.x>.01&&dP<24.?pingos(vMundo.xz,uTemp.x)*smoothstep(24.,8.,dP)*.30:vec2(0.); normal=normalize(mix(normal,normalize(nP+(viewMatrix*vec4(rp.x,0.,rp.y,0.)).xyz),poca)); }
#endif
`;
C.normal_fragment_maps += NORMAL_POCA;
/** depois de subir para a placa de vídeo, a cópia da lista sai da memória da página (usar em a.onUpload) */
/** no aparelho com pouca memória: manda já para a placa as malhas prontas que estão à vista, sem esperar o primeiro desenho; assim a cópia da página sai antes de o resto chegar (moldes: malhas que ainda vão ser copiadas, e que por isso ficam; matas: também as plantas, que só podem ir depois de fotografadas para o mapa) */
const SUBIU = new WeakSet(); export async function sobeMalhas(moldes, matas, ...raizes) {
  if (!MAGRO) return 0; const G = [], olha = (o) => { if (!o.visible) return; const g = o.isMesh && o.geometry, a = g && g.attributes.position; if (a && !SUBIU.has(g) && !moldes.has(g) && (matas || !o.isInstancedMesh) && (a.data || a).usage === THREE.StaticDrawUsage) { SUBIU.add(g); G.push(g); } for (const f of o.children) olha(f); }; raizes.forEach(olha); if (!G.length) return 0;
  const peso = (g) => { let s = 0; for (const a of [...Object.values(g.attributes), g.index]) if (a && !Object.getOwnPropertyDescriptor(a, 'array')?.get) s += (a.data || a).array.byteLength; return s; }, n = G.length;
  const c = new THREE.Scene(), cam = new THREE.Camera(), bola = new THREE.Sphere(new THREE.Vector3(), 1), mat = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=vec4(position*0.,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }', depthTest: false, depthWrite: false }), alvo = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  while (G.length) { const leva = []; for (let q = 0; G.length && (q < 9e6 || !leva.length);) { const g = G.pop(); q += peso(g); leva.push([g, g.drawRange.start, g.drawRange.count]); g.setDrawRange(0, 0); const m = new THREE.Mesh(g, mat); m.boundingSphere = bola; m.frustumCulled = false; m.matrixAutoUpdate = false; c.add(m); } // em levas pequenas: a estrada até a placa também ocupa memória
    const antes = R.getRenderTarget(); try { R.setRenderTarget(alvo); R.render(c, cam); } finally { for (const [g, a, b] of leva) g.setDrawRange(a, b); c.clear(); R.setRenderTarget(antes); } R.getContext().flush(); await new Promise((ok) => setTimeout(ok, 0)); }
  mat.dispose(); alvo.dispose(); return n;
}
/** no aparelho com pouca memória: apressa a faxina do navegador. Pedaços vazios, que ninguém guarda, fazem ele jogar fora o que já não serve; para assim que a faxina acontece */
const VIGIAS = [], FOI = new Set(); if (MAGRO && window.FinalizationRegistry) { const r = window.VIGIA_FAXINA = new FinalizationRegistry((n) => { FOI.add(n); }); for (let i = 0; i < 60; i++) { const o = { n: i, sobra: [i] }; r.register(o, i); VIGIAS.push(o); } } // nasceram com a página: só a faxina grande consegue levar uma delas (a pequena, que roda toda hora, só mexe no que é novo)
export async function faxina(voltas = 1, mb = 72, prazo = 450) {
  if (!MAGRO || !VIGIAS.length || !window.ArrayBuffer) return; const pausa = (t) => new Promise((ok) => setTimeout(ok, t)), t0 = performance.now(), tira = () => VIGIAS.pop().n, solta = (b) => { if (b.transfer) b.transfer(0); };
  for (let v = 1; v <= voltas && VIGIAS.length; v++) { const k = tira(), fila = [], t = performance.now(); await pausa(0);
    for (let i = 0; !FOI.has(k) && performance.now() - t < prazo; i++) { try { if (i < mb / 8) fila.push(new ArrayBuffer(8 << 20)); else solta(new ArrayBuffer(256 << 10)); /* os grandes acordam a limpeza; os pequenos só a empurram até o fim */ } catch (e) { break; } await pausa(i < mb / 8 ? 2 : 6); }
    fila.forEach(solta); if (!FOI.has(k)) return -1; await pausa(40); }
  return Math.round(performance.now() - t0);
}
export function largaCopia() { const v = this.array; this.array = new v.constructor(0); if (MAGRO && v.byteLength === v.buffer.byteLength) devolve(v.buffer); }
export function base(s) { Object.assign(s.uniforms, U); }
THREE.Material.prototype.onBeforeCompile = base;

/** cria um remendo com nome (o nome evita que dois materiais diferentes dividam o mesmo programa) */
export function remenda(mat, nome, fn) { mat.onBeforeCompile = (s) => { base(s); fn(s); }; mat.customProgramCacheKey = () => nome; return mat; }

// ---------------------------------------------------------------- desenhista
export const tela = document.getElementById('tela');
export const R = new THREE.WebGLRenderer({ canvas: tela, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false, preserveDrawingBuffer: PARAM.has('foto') });
R.setPixelRatio(1); R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; R.autoClear = false; R.info.autoReset = false;
export const ANISO = Math.min(Q.nome === 'leve' ? 2 : 8, R.capabilities.getMaxAnisotropy());

export const cena = new THREE.Scene(); cena.matrixWorldAutoUpdate = true;
export const cenaAgua = new THREE.Scene();     // superfície do mar (desenhada depois do que é sólido)
export const cenaTransp = new THREE.Scene();   // fogo, fumaça, respingos, bolhas
export const camera = new THREE.PerspectiveCamera(58, 1, .12, 9000);

// ---------------------------------------------------------------- sol e as três sombras
export const SOL = { luzes: [], raios: [13, 58, 215], prof: [140, 260, 620], quadro: 0, centro: [6, 0, 4] };
for (let i = 0; i < 3; i++) {
  const l = new THREE.DirectionalLight(0xffffff, 1); l.castShadow = true; const s = l.shadow, r = SOL.raios[i], n = i === 2 ? Math.min(2048, Q.sombra) : Q.sombra;
  s.mapSize.set(n, n); const c = s.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = SOL.prof[i]; c.updateProjectionMatrix();
  s.bias = [-.00012, -.00035, -.0011][i]; s.normalBias = [.018, .07, .32][i]; s.radius = [2.2, 1.7, 1.5][i]; s.autoUpdate = false; s.needsUpdate = true; c.layers.set(i + 1); cena.add(l, l.target); SOL.luzes.push(l);
}
/** diz em quais das três sombras (perto, médio, longe) o objeto aparece */
export function sombreia(o, a = true, b = true, c = false, rec = true) { o.traverse((m) => { if (m.isMesh) { m.castShadow = a || b || c; if (a) m.layers.enable(1); else m.layers.disable(1); if (b) m.layers.enable(2); else m.layers.disable(2); if (c) m.layers.enable(3); else m.layers.disable(3); m.receiveShadow = rec; } }); return o; }
const _x = V3(), _y = V3(), _z = V3(), _c = V3();
export function atualizaSol(foco, camDir) {
  const d = U.uSolDir.value, k = SOL.quadro++; _z.copy(d); _x.set(0, 1, 0).cross(_z).normalize(); _y.copy(_z).cross(_x);
  for (let i = 0; i < 3; i++) {
    const l = SOL.luzes[i], r = SOL.raios[i], n = l.shadow.mapSize.x, passo = 2 * r / n;
    l.color.setRGB(U.uSolCor.value.x, U.uSolCor.value.y, U.uSolCor.value.z); l.intensity = 1;
    const faz = i === 0 || (i === 1 ? k % (Q.nome === 'leve' ? 4 : 2) === 0 || k < 4 : k % 240 === 3 || SOL.forca > 0); if (!faz) continue; l.shadow.needsUpdate = true;
    if (i < 2) _c.copy(foco).addScaledVector(camDir, r * .52); else _c.fromArray(SOL.centro);
    const a = Math.round(_c.dot(_x) / passo) * passo, b = Math.round(_c.dot(_y) / passo) * passo, e = _c.dot(_z); _c.set(0, 0, 0).addScaledVector(_x, a).addScaledVector(_y, b).addScaledVector(_z, e);
    l.target.position.copy(_c); l.position.copy(_c).addScaledVector(d, SOL.prof[i] * .55); l.target.updateMatrixWorld(); l.updateMatrixWorld();
  }
  if (SOL.forca > 0) SOL.forca--; R.shadowMap.needsUpdate = true;
}
SOL.forca = 3;

// ---------------------------------------------------------------- carregadores
export const progresso = { ao: null, bytes: 0 }; const passoC = (p) => p;
const VERSAO = window.VERSAO_JOGO || '1';
/** na página, as texturas que sempre entram juntas viajam num "rolo": um WebP de vários quadros, um por textura (ferramentas/pagina.py) */
const DENTRO = new Map(), ABERTO = new Map(); for (const r in ROLOS) ROLOS[r].forEach((n, i) => DENTRO.set('texturas/' + n + '.webp', [r, i]));
function quadros(buf) { // separa os quadros e devolve cada um como um WebP comum
  const v = new DataView(buf), id = (o) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3)), L = []; for (let o = 12; o + 8 <= buf.byteLength;) { const t = v.getUint32(o + 4, true); if (id(o) === 'ANMF') { const a = o + 24, b = o + 8 + t, alfa = id(a) === 'ALPH', c = new Uint8Array(alfa ? 30 : 12), d = new DataView(c.buffer), poe = (w, k) => { for (let i = 0; i < 4; i++) c[k + i] = w.charCodeAt(i); }; poe('RIFF', 0); d.setUint32(4, c.length - 8 + b - a, true); poe('WEBP', 8); if (alfa) { poe('VP8X', 12); d.setUint32(16, 10, true); c[20] = 16; for (let i = 0; i < 6; i++) c[24 + i] = v.getUint8(o + 14 + i); } L.push(new Blob([c, new Uint8Array(buf, a, b - a)], { type: 'image/webp' })); } o += 8 + t + (t & 1); } return L;
}
async function doRolo(r, i) { let a = ABERTO.get(r); if (!a) { a = { p: busca(r).then((x) => x.arrayBuffer()).then(quadros), falta: ROLOS[r].length }; ABERTO.set(r, a); } try { const L = await a.p; if (--a.falta <= 0) ABERTO.delete(r); return new Response(L[i]); } catch (e) { ABERTO.delete(r); throw e; } }
const ADIANTE = new Map(); /** quanto já chegou de cada arquivo */ export const CHEGOU = new Map();
/** baixa em segundo plano (enquanto a pessoa está no menu); depois busca() entrega na hora */
export async function antecipa(lista, juntos = 4) { const f = lista.filter((u) => !CHEGOU.has(u) && !ADIANTE.has(u)); let i = 0; await Promise.all(Array.from({ length: juntos }, async () => { while (i < f.length) { const u = f[i++]; if (CHEGOU.has(u) || ADIANTE.has(u)) continue; const p = MAGRO ? passa(u) : baixa(u).then((r) => r.blob()); ADIANTE.set(u, p); try { await p; } catch (e) { ADIANTE.delete(u); } } })); }
export const busca = (url) => { const d = DENTRO.get(url); if (d) return doRolo(d[0], d[1]); const p = ADIANTE.get(url); if (p) { ADIANTE.delete(url); return p.then((b) => (b ? new Response(b) : baixa(url)), () => baixa(url)); } return baixa(url); };
/** com pouca memória, o que chega adiantado fica só na gaveta do navegador (no disco), e não na memória da página */
const passa = async (u) => { const r = await fetch(u + '?v=' + VERSAO); if (!r.ok) throw new Error(u + ' ' + r.status); if (r.body && r.body.getReader) { const l = r.body.getReader(); while (!(await l.read()).done); } else await r.arrayBuffer(); return null; };
/** baixa um arquivo contando o que chegou (para a barra de carregamento) */
async function baixa(url) { if (!CHEGOU.has(url)) CHEGOU.set(url, 0); for (let i = 0; ; i++) { let n = 0; try { const r = await fetch(url + '?v=' + VERSAO); if (!r.ok) throw new Error(url + ' ' + r.status); if (!r.body || !r.body.getReader) { const b = await r.blob(); soma(url, b.size); return new Response(b); } const l = r.body.getReader(), partes = []; for (;;) { const { done, value } = await l.read(); if (done) break; partes.push(value); n += value.length; soma(url, value.length); } return new Response(new Blob(partes)); } catch (e) { soma(url, -n); if (i >= 3) throw e; await new Promise((s) => setTimeout(s, 400 * (i + 1))); } } }
const soma = (u, n) => { CHEGOU.set(u, (CHEGOU.get(u) || 0) + n); progresso.bytes += n; if (progresso.ao) progresso.ao(progresso.bytes); };
export const arquivoSom = (n) => busca('sons/' + n);
// --- imagens sem cópia: abre poucas por vez, manda cada uma para a placa de vídeo na hora e solta a cópia da memória. (Guardar a cópia de todas passava de 1 GB, e navegador de videogame e de celular derruba a página.)
const VAGAS = { livres: MAGRO ? 3 : 8, fila: [] };
/** trabalho pesado (abrir imagem ou modelo): só alguns ao mesmo tempo. Nunca chamar vez() dentro de vez() */
export async function vez(fn) { if (VAGAS.livres > 0) VAGAS.livres--; else await new Promise((ok) => VAGAS.fila.push(ok)); try { return await fn(); } finally { const p = VAGAS.fila.shift(); if (p) p(); else VAGAS.livres++; } }
const CRUA = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
const fecha = (im) => { if (im.close) im.close(); else if (im.getContext) im.width = im.height = 0; };
const abreImagem = (url) => busca(url.includes('/') ? url : 'texturas/' + url).then((r) => r.blob()).then((b) => createImageBitmap(b, CRUA));
/** muda o tamanho (de metade em metade, para não serrilhar) e solta a de antes */
async function ajusta(im, w, h) {
  while (im.width !== w || im.height !== h) {
    const a = im.width >= w * 2 ? Math.max(w, im.width >> 1) : w, b = im.height >= h * 2 ? Math.max(h, im.height >> 1) : h; let r = null;
    try { r = await createImageBitmap(im, { ...CRUA, resizeWidth: a, resizeHeight: b, resizeQuality: 'high' }); } catch (e) { r = null; }
    if (!r || r.width !== a || r.height !== b) { r = document.createElement('canvas'); r.width = a; r.height = b; const x = r.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, a, b); } fecha(im); im = r;
  } return im;
}
/** com pouca memória, nada do mundo passa de 512 pontos e o relevo fino (as texturas _n) entra pela metade: quase não se vê a diferença */
const teto = (url, max) => (!MAGRO || /menu\/|ceu_|livro/.test(url) ? max : /_n\.webp$/.test(url) ? Math.min(max, 768) >> 1 : Math.min(max, 512));
const cabe = (im, max) => { const k = Math.min(1, max / Math.max(im.width, im.height)); return ajusta(im, Math.max(1, Math.round(im.width * k)), Math.max(1, Math.round(im.height * k))); };
/** a imagem já está na placa de vídeo: fica só o tamanho dela. Depois disto não se pode mais pedir needsUpdate */
export function solta(t) { const s = t.source, d = s && s.data; if (!d || d.solta) return; s.data = { width: d.width, height: d.height, depth: d.depth, solta: true }; fecha(d); }
const naPlaca = (t) => !!R.properties.get(t).__webglTexture;
/** a textura foi jogada fora (dispose) e vai ser usada de novo: abre a imagem outra vez */
export const revive = async (t) => { if (t && t.userData.volta && !naPlaca(t)) await t.userData.volta(); return t; };
export const imagem = (url) => passoC(vez(() => abreImagem(url)));
/** textura comum: srgb=true para cores. (imagens entram sem inverter: v cresce para baixo, igual ao glTF) */
export const textura = (url, { srgb = false, max = Q.tex, rep = true, repS = 0, mip = true, aniso = ANISO } = {}) => vez(async () => {
  const abre = async () => cabe(await abreImagem(url), teto(url, max)), t = new THREE.Texture(await abre()); t.flipY = false; t.userData.volta = () => vez(async () => { if (naPlaca(t)) return; t.source.data = await abre(); t.needsUpdate = true; R.initTexture(t); solta(t); }); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; if (repS) t.wrapS = repS;
  t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; R.initTexture(t); solta(t); return t;
});
/** os pontos da imagem, para fazer conta com eles; a imagem é solta em seguida */
export function pixels(im, w = im.width, h = im.height) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; fecha(im); fecha(c); return d; }
/** um conjunto de n x n com k camadas, vazio, já com lugar na placa de vídeo */
export function novoConjunto(n, k, srgb, aniso = ANISO) {
  const t = new THREE.DataArrayTexture(null, n, n, k); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.source.dataReady = false; t.needsUpdate = true; R.initTexture(t); return t;
}
const gLis = R.getContext(), liga = (t) => { const s = R.state, u = R.properties.get(t).__webglTexture; s.bindTexture(gLis.TEXTURE_2D_ARRAY, u); return s; };
/** põe uma imagem (ou pontos soltos) na camada k do conjunto, direto na placa de vídeo */
export function poeCamada(t, k, im) {
  const s = liga(t), n = t.image.width, g = gLis; for (const [c, v] of [[g.UNPACK_FLIP_Y_WEBGL, false], [g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE], [g.UNPACK_ALIGNMENT, 4], [g.UNPACK_ROW_LENGTH, 0], [g.UNPACK_IMAGE_HEIGHT, 0], [g.UNPACK_SKIP_PIXELS, 0], [g.UNPACK_SKIP_ROWS, 0], [g.UNPACK_SKIP_IMAGES, 0]]) s.pixelStorei(c, v);
  const d = im instanceof Uint8ClampedArray ? new Uint8Array(im.buffer, im.byteOffset, im.length) : im; g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, k, n, n, 1, g.RGBA, g.UNSIGNED_BYTE, d); s.unbindTexture();
}
/** depois de pôr as camadas: refaz as versões pequenas, que se veem de longe */
export function fechaConjunto(t) { const s = liga(t); gLis.generateMipmap(gLis.TEXTURE_2D_ARRAY); s.unbindTexture(); return t; }
/** várias imagens num único conjunto (economiza vagas de textura) */
export async function conjunto(urls, srgb, max = Q.tex) {
  let t = null; const poe = async (im, i) => { const n = t.image.width; im = await ajusta(im, n, n); poeCamada(t, i, im); fecha(im); };
  await vez(async () => { const im = await abreImagem(urls[0]); t = novoConjunto(Math.min(teto(urls[0], max), im.width), urls.length, srgb); await poe(im, 0); }); // a primeira diz o tamanho de todas
  await Promise.all(urls.slice(1).map((u, i) => vez(async () => poe(await abreImagem(u), i + 1)))); return fechaConjunto(t);
}
// --- formas sem cópia: depois que os pontos de uma malha chegam à placa de vídeo, a lista deles sai da memória da página. Se alguém ainda precisar dela (é raro), ela é lida de volta da placa.
/** devolve na hora a memória de uma lista que ninguém mais vai ler (sem esperar a faxina do navegador, que demora a passar) */
export const devolve = (b) => { if (MAGRO && b && b.transfer && b.byteLength) try { b.transfer(0); } catch (e) { /* lista presa: a faxina leva depois */ } };
const DONO = new WeakMap(); function marcaDono(a) { const q = a && (a.data || a), d = q && Object.getOwnPropertyDescriptor(q, 'array'); if (!d || !d.value || !d.value.buffer) return; const b = d.value.buffer, x = DONO.get(b); if (x === undefined) DONO.set(b, q); else if (x !== q) DONO.set(b, null); }
/** a esfera que envolve os pontos de uma lista, medida antes de a cópia sair da memória */
function medeEsfera(a) { const n = a.count, x0 = [1e9, 1e9, 1e9], x1 = [-1e9, -1e9, -1e9], v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(a, i); if (v.x < x0[0]) x0[0] = v.x; if (v.x > x1[0]) x1[0] = v.x; if (v.y < x0[1]) x0[1] = v.y; if (v.y > x1[1]) x1[1] = v.y; if (v.z < x0[2]) x0[2] = v.z; if (v.z > x1[2]) x1[2] = v.z; } const c = new THREE.Vector3((x0[0] + x1[0]) / 2, (x0[1] + x1[1]) / 2, (x0[2] + x1[2]) / 2); let r = 0; for (let i = 0; i < n; i++) r = Math.max(r, v.fromBufferAttribute(a, i).distanceToSquared(c)); return new THREE.Sphere(c, Math.sqrt(r)); }
{ // quem já entregou os pontos à placa responde com a medida guardada, sem ler tudo de volta
  const G = THREE.BufferGeometry.prototype, poe = G.setAttribute, poeI = G.setIndex, mede = G.computeBoundingSphere; G.setAttribute = function (n, a) { if (n === 'position' && a) a.pontos = true; marcaDono(a); return poe.call(this, n, a); }; G.setIndex = function (x) { const r = poeI.call(this, x); marcaDono(this.index); return r; };
  G.computeBoundingSphere = function () { const p = this.attributes.position; if (p && p.esfera && !this.morphAttributes.position) { (this.boundingSphere ||= new THREE.Sphere()).copy(p.esfera); return; } mede.call(this); };
  const K = THREE.SkinnedMesh.prototype, ossos = K.computeBoundingSphere; K.computeBoundingSphere = function () { if (this.frustumCulled) return ossos.call(this); const g = this.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); (this.boundingSphere ||= new THREE.Sphere()).copy(g.boundingSphere); };
  const B = THREE.BatchedMesh.prototype, desenho = B._updateDrawParameters; B._updateDrawParameters = function (...r) { const x = this.geometry.index; if (x) x.soTamanho = true; try { return desenho.apply(this, r); } finally { if (x) x.soTamanho = false; } };
}
/** mede cada pedaço de um lote enquanto os pontos ainda estão na memória */
export function medeLote(B) { const e = new THREE.Sphere(); for (let i = 0; i < B._geometryCount; i++) B.getBoundingSphereAt(i, e); B.computeBoundingSphere(); B.geometry.attributes.position.pontos = false; return B; }
const SOLTAS = new WeakSet(), PROVA = PARAM.has('prova'), VOLTOU = []; if (PROVA) window.VOLTOU = VOLTOU; let alvoB = 0;
const TAMANHO = { 1: { BYTES_PER_ELEMENT: 1 }, 2: { BYTES_PER_ELEMENT: 2 }, 4: { BYTES_PER_ELEMENT: 4 } };
function larga(a) {
  const v = a.array; if (!v || a.leu > 2 || a.isInstancedBufferAttribute || a.usage !== THREE.StaticDrawUsage || v.byteLength < 1024) return;
  if (a.pontos && !a.esfera && a.itemSize === 3) a.esfera = medeEsfera(a); const g = gLis, b = g.getParameter(alvoB === g.ELEMENT_ARRAY_BUFFER ? g.ELEMENT_ARRAY_BUFFER_BINDING : g.ARRAY_BUFFER_BINDING), C = v.constructor, n = v.length; if (!b) return;
  const poe = (x) => { SOLTAS.delete(b); Object.defineProperty(a, 'array', { value: x, writable: true, configurable: true, enumerable: true }); }; SOLTAS.add(b);
  Object.defineProperty(a, 'array', { configurable: true, enumerable: true, set: poe, get() { if (a.soTamanho) return TAMANHO[C.BYTES_PER_ELEMENT]; const x = new C(n); a.leu = (a.leu || 0) + 1; if (PROVA) VOLTOU.push([n * x.BYTES_PER_ELEMENT, String(new Error().stack).split('\n').slice(2, 9).map((l) => l.trim().replace(/https?:\/\/[^/]+\//, '')).join(' < ')]); g.bindBuffer(g.COPY_READ_BUFFER, b); g.getBufferSubData(g.COPY_READ_BUFFER, 0, x); g.bindBuffer(g.COPY_READ_BUFFER, null); poe(x); return x; } });
  if (MAGRO && DONO.get(v.buffer) === a && v.byteLength === v.buffer.byteLength) devolve(v.buffer);
}
if (!PARAM.has('guarda')) {
  const f = gLis.bufferData, h = gLis.bufferSubData, d = gLis.deleteBuffer; gLis.bufferData = function (a, ...r) { alvoB = a; return f.call(this, a, ...r); }; gLis.bufferSubData = function (a, ...r) { alvoB = a; return h.call(this, a, ...r); };
  gLis.deleteBuffer = function (b) { if (!SOLTAS.has(b)) d.call(this, b); }; // a única cópia está ali: o navegador a joga fora sozinho quando ninguém mais usar a malha
  THREE.BufferAttribute.prototype.onUploadCallback = THREE.InterleavedBuffer.prototype.onUploadCallback = function () { larga(this); };
}
const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
gl.register((p) => ({ name: 'SOF_IMAGEM', loadTexture(i) { // decodifica imagens embutidas sem criar endereço temporário (mais compatível)
  const d = p.json.textures[i], e = d.extensions || {}, si = (e.EXT_texture_webp || e.KHR_texture_basisu || d).source, im = p.json.images && p.json.images[si]; if (!im || im.bufferView === undefined) return null;
  return p.getDependency('bufferView', im.bufferView).then((b) => createImageBitmap(new Blob([b], { type: im.mimeType }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).then((bm) => { const t = new THREE.Texture(bm); t.flipY = false; const s = (p.json.samplers || [])[d.sampler] || {}; t.wrapS = s.wrapS === 33071 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = s.wrapT === 33071 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = ANISO; t.needsUpdate = true; t.onUpdate = solta; p.associations.set(t, { textures: i }); return t; });
} }));
// --- os modelos viajam em letras dentro de um arquivo de texto. Aqui os pedaços compridos viram números direto do que chegou da rede: nenhum texto gigante passa pela memória (eram três cópias de cada arquivo)
const LETRA = new Uint8Array(256); { const s = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; for (let i = 0; i < 64; i++) LETRA[s.charCodeAt(i)] = i; LETRA[61] = 0; }
function abre64(u, a, b) { while (b > a && u[b - 1] === 61) b--; const n = b - a, r = n & 3, f = b - r, o = new Uint8Array(Math.floor(n * 3 / 4)), T = LETRA; let k = 0, i = a; for (; i < f; i += 4) { const v = T[u[i]] << 18 | T[u[i + 1]] << 12 | T[u[i + 2]] << 6 | T[u[i + 3]]; o[k++] = v >> 16; o[k++] = v >> 8; o[k++] = v; } if (r > 1) { const v = T[u[i]] << 18 | T[u[i + 1]] << 12 | (r > 2 ? T[u[i + 2]] << 6 : 0); o[k++] = v >> 16; if (r > 2) o[k++] = v >> 8; } return o; }
/** bytes de um pedaço de dados: já pronto (veio de leDados) ou ainda em letras */
export const cru = (s) => { if (s instanceof Uint8Array) return s; const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };
/** lê um arquivo de dados; cada texto com mais de 3000 letras que seja só dado puro já sai como bytes */
export async function leDados(url) {
  let u = new Uint8Array(await (await busca(url)).arrayBuffer()); const L = [], dec = new TextDecoder(); let txt = '', c = 0, p = 0;
  for (;;) { const a = u.indexOf(34, p); if (a < 0) break; let b = u.indexOf(34, a + 1); while (b > 0 && u[b - 1] === 92) b = u.indexOf(34, b + 1); if (b < 0) break; if (b - a > 3000) { let ok = true; for (let i = a + 1; i < a + 400 && ok; i++) ok = LETRA[u[i]] > 0 || u[i] === 65; if (ok) { txt += dec.decode(u.subarray(c, a + 1)) + '@@' + L.length; L.push(abre64(u, a + 1, b)); c = b; } } p = b + 1; }
  txt += dec.decode(u.subarray(c)); devolve(u.buffer); u = null; const j = JSON.parse(txt); if (!L.length) return j;
  let falta = L.length; const poe = (o) => { for (const k of Array.isArray(o) ? o.keys() : Object.keys(o)) { if (!falta) return; const v = o[k]; if (typeof v === 'string') { if (v.charCodeAt(0) === 64 && v.charCodeAt(1) === 64) { o[k] = L[+v.slice(2)]; falta--; } } else if (v && typeof v === 'object' && !(Array.isArray(v) && typeof v[0] === 'number' && typeof v[v.length - 1] === 'number')) poe(v); } }; poe(j); return j;
}
export const leGLB = (buf) => new Promise((ok, no) => gl.parse(buf, '', ok, no));
export function modelo(nome) {
  return passoC(vez(async () => { const j = await leDados('modelos/' + nome + '.json'), b = cru(j.glb); j.glb = null; const g = await leGLB(b.buffer); if (MAGRO) { devolve(b.buffer); const x = g.parser && g.parser.extensions.KHR_binary_glTF; if (x && x.body) { devolve(x.body); x.body = null; } } return g; }));
}
export const dados = (nome) => passoC(vez(() => leDados('modelos/' + nome + '.json')));
export { THREE, V2, V3, V4 };
