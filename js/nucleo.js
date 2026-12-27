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
  uOrig: { value: V4(0, 0, 0, 0) }, uMapa: { value: V4(0, 0, 1 / 512, 512) }, uPasso: { value: .5 }, // onde fica no mundo a ilha em uso; centro, 1/tamanho e tamanho do mapa dela; distância entre os pontos
};
export const NLUZ = Q.nome === 'leve' ? 4 : 7; for (let i = 0; i < NLUZ; i++) { U.uLuzP.value.push(V4(0, -999, 0, 0)); U.uLuzC.value.push(V3()); U.uLuzS.value.push(V4(-1e4, 1e4, -1e4, 1e4)); }
{ const t = new THREE.Data3DTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1); t.needsUpdate = true; U.uPorao.value = t; }

// ---------------------------------------------------------------- funções comuns dos efeitos (GLSL)
export const GLSL = /* glsl */`
uniform float uT, uMare, uAmb, uSubm, uCav; uniform vec4 uLuzP[NLUZ]; uniform vec3 uLuzC[NLUZ]; uniform vec3 uSolDir, uSolCor, uAgK; uniform vec4 uNeb, uVento, uJog, uOrig, uLava, uVul, uMapa; uniform float uPasso;
uniform sampler2D uCeu, uCaust, uRuido, uMundo; uniform vec4 uLuzS[NLUZ]; uniform highp sampler3D uPorao; uniform mat4 uPoraoM; uniform float uPoraoOn; uniform vec3 uPorao0,uPoraoT;
vec2 noMapa(vec2 p){ return (p-uMapa.xy)*uMapa.z+.5; }
vec4 mundoEm(vec2 p){ return textureLod(uMundo, noMapa(p), 0.); }
vec3 ceuEm(vec3 d, float lod){ float az=atan(d.z,d.x)*.15915494; float el=asin(clamp(d.y,0.,1.))*.63661977; vec3 v=textureLod(uCeu, vec2(az,max(el,.004)), lod).rgb; return v; }
float nuvemSombra(vec2 p){ vec2 q=(p+uOrig.xy)*.0017+uT*vec2(.0011,.0006); float n=textureLod(uRuido,q,0.).r*.65+textureLod(uRuido,q*2.7+.3,0.).r*.35; return mix(1.,.62,smoothstep(.50,.66,n)); }
float caustica(vec3 p, float prof){ vec2 q=p.xz+uSolDir.xz/max(uSolDir.y,.3)*prof; float a=textureLod(uCaust,q/7.3,clamp(prof*.35,0.,3.)).r; float b=textureLod(uCaust,q.yx/11.9+.37,clamp(prof*.3,0.,3.)).r; float c=a*b*1.35+a*.2; return mix(1.,.42+c*1.25,smoothstep(0.,.5,prof)*exp(-prof*.10)); }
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
C.fog_pars_fragment = 'varying vec3 vMundo;\n' + GLSL;
C.fog_fragment = `{ float pa=uMare-vMundo.y; if(pa>0.) gl_FragColor.rgb*=exp(-uAgK*vec3(.52,.95,1.)*pa*1.1); gl_FragColor.rgb=neblina(gl_FragColor.rgb,vMundo); }\n`;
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
#endif
`.replace(/TAP_S2/g, String(Math.max(4, Math.round(Q.tapS * .6)))).replace(/TAP_S/g, String(Q.tapS));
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
const SOLTAS = new WeakSet(), PROVA = PARAM.has('prova'), VOLTOU = []; if (PROVA) window.VOLTOU = VOLTOU; let alvoB = 0;
function larga(a) {
  const v = a.array; if (!v || a.leu > 2 || a.isInstancedBufferAttribute || a.usage !== THREE.StaticDrawUsage || v.byteLength < 1024) return;
  const g = gLis, b = g.getParameter(alvoB === g.ELEMENT_ARRAY_BUFFER ? g.ELEMENT_ARRAY_BUFFER_BINDING : g.ARRAY_BUFFER_BINDING), C = v.constructor, n = v.length; if (!b) return;
  const poe = (x) => { SOLTAS.delete(b); Object.defineProperty(a, 'array', { value: x, writable: true, configurable: true, enumerable: true }); }; SOLTAS.add(b);
  Object.defineProperty(a, 'array', { configurable: true, enumerable: true, set: poe, get() { const x = new C(n); a.leu = (a.leu || 0) + 1; if (PROVA) VOLTOU.push([n * x.BYTES_PER_ELEMENT, String(new Error().stack).split('\n').slice(2, 7).map((l) => l.trim().replace(/https?:\/\/[^/]+\//, '')).join(' < ')]); g.bindBuffer(g.COPY_READ_BUFFER, b); g.getBufferSubData(g.COPY_READ_BUFFER, 0, x); g.bindBuffer(g.COPY_READ_BUFFER, null); poe(x); return x; } });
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
export const leGLB = (buf) => new Promise((ok, no) => gl.parse(buf, '', ok, no));
export function modelo(nome) {
  return passoC(vez(async () => { let j = await (await busca('modelos/' + nome + '.json')).json(), s = atob(j.glb); j = null; const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); s = null; return leGLB(b.buffer); }));
}
export const dados = (nome) => passoC(vez(() => busca('modelos/' + nome + '.json').then((r) => r.json())));
export { THREE, V2, V3, V4 };
