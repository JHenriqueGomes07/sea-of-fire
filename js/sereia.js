// As sereias. Enquanto o farol mais perto está apagado, a de lá é a Sereia das Cinzas (js/cinzas.js); com ele aceso, é a Sereia da Brasa: canta sentada numa pedra perto da praia, aponta o farol apagado mais perto e mergulha quando alguém chega demais. No mar aberto, às vezes nada e salta ao lado do navio.
import { THREE, U, Q, PARAM, cena, textura, remenda } from './nucleo.js';
import { leGente, Boneco } from './gente.js';
import { LUGAR, leitor, sorteio, daqui, CASA } from './mundo.js';
import { ILHAS } from './mapa.js';
import { OBJ, matriz } from './objetos.js';
import { ESP, muda as mudaDe } from './mata.js';
import { partes } from './fisica.js';
import { alturaMar, carimba } from './agua.js';
import { solta, respingo, bolhas, GOTA, NEVOA, FAISCA } from './particulas.js';
import { NAVIO } from './navio.js';
import { JOG } from './jogador.js';
import { toca, CANTO } from './som.js';
import { poeAcao, aviso } from './acoes.js';
import { FAROIS, acesos } from './farois.js';
import { marcaRumo } from './rumo.js';
import { ganha, pirata } from './perfil.js';
import { luz } from './luzes.js';
import { HORA } from './ceu.js';
import { lutaNoMar as MEGLUTA } from './feras.js';
import { CZ, poseCz, sentada, gritando, comecaCaca, cacando, largaCaca } from './cinzas.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random, floor, exp } = Math, V3 = (x, y, z) => new THREE.Vector3(x, y, z), cl = (v, a, b) => min(b, max(a, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mist = (a, b, t) => a + (b - a) * t, ang = (a) => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; }, sorte = (a, b) => a + random() * (b - a);

// ---------------------------------------------------------------- pele, escamas, nadadeiras e cabelo
const VERT = /* glsl */`#include <common>
attribute vec2 uvo; attribute vec3 tp,pisca,boca; #ifdef ESC
attribute vec3 esc; varying vec3 vEsc;
#endif
uniform float uPis,uBoc,uAgi,uTs; uniform vec3 uCab; varying vec2 vUvO; varying vec3 vTp;`.replace('boca; #ifdef', 'boca;\n#ifdef');
const MEXE = /* glsl */`#include <begin_vertex>
vUvO=uvo; vTp=tp; transformed+=pisca*uPis+boca*uBoc;
#ifdef ESC
vEsc=esc; if(abs(tp.x-3.)<.5){ float r=tp.z; transformed+=normal*(sin(uTs*2.3-r*4.6+uvo.x*11.)*.030+sin(uTs*1.2+uvo.x*23.-r*2.)*.016)*pow(r,1.4)*uAgi; } else if(tp.x>3.5&&tp.y>.3) transformed+=normal*sin(uTs*1.7+position.y*22.+position.x*13.)*.0035*uAgi;
#else
if(abs(tp.x-5.)<.5){ float h=tp.z; transformed+=vec3(sin(uTs*1.1+position.y*7.+position.x*9.),0.,cos(uTs*.9+position.y*5.+position.x*4.))*.011*h+uCab*CAB_H; }
#endif`;
const PELE = /* glsl */`uniform sampler2D tS; uniform float uCanta,uUmi,uTs,uNoite,uFer,uOlho; varying vec2 vUvO; varying vec3 vTp;
#ifdef ESC
varying vec3 vEsc;
#endif
vec3 vFio; float pele=0.,membr=0.,rg=.5,cabelo=0.; vec3 lume=vec3(0.);
float hz(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
vec4 escama(vec2 p){ const float R=.655,A=.50; float j0=ceil((p.y-R)/A); for(int k=0;k<4;k++){ float j=j0+float(k), o=.5*mod(j,2.), i=floor(p.x-o+.5); vec2 q=p-vec2(i+o,j*A); float d=length(q); if(d<R) return vec4(d/R,hz(vec2(i,j)),q/R); } return vec4(1.,0.,0.,1.); }
`;
const LUZ = /* glsl */`#define SEM_MOLHADO
#define LUZ_EXTRA { float nl=dot(geometryNormal,directLight.direction); vec3 w=TINTA_W*pele; vec3 sb=clamp((vec3(nl)+w)/(1.+w),0.,1.)-clamp(nl,0.,1.); reflectedLight.directDiffuse+=directLight.color*mix(luzSol,1.,.12*pele)*sb*TINTA_S*BRDF_Lambert(material.diffuseColor); reflectedLight.directDiffuse+=directLight.color*luzSol*membr*max(0.,-nl)*material.diffuseColor*.42; if(cabelo>.5){ vec3 t=normalize(vFio), h=normalize(directLight.direction+geometryViewDir); float th=dot(t,h), sn=sqrt(max(0.,1.-th*th)); reflectedLight.directSpecular+=directLight.color*luzSol*smoothstep(-.5,.5,nl)*(pow(sn,90.)*.05+pow(sn,18.)*material.diffuseColor*.5); } }
`;
const CORPO_CZ = /* glsl */`diffuseColor.rgb*=vColor.rgb;
  if(tipo<1.5){ pele=1.; rg=mix(.52,.25,uUmi); vec2 p=vEsc.xy; float w=max(fwidth(p.x),fwidth(p.y)), pt=smoothstep(.75,.25,w); ec=escama(p); es=vEsc.z>.985?1.:step(ec.y*.96+.03,vEsc.z)*smoothstep(.99,.90,ec.x); vec3 lodo=texture2D(uRuido,vUvO*5.3).rgb; diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.72,.60),smoothstep(.50,.72,lodo.r)*.55);
    if(es>.01){ float so=vTp.z, fre=smoothstep(.2,.9,sin((vEsc.x/22.-.5)*6.2831-1.5708)*-.5+.5), n1=texture2D(uRuido,p*.024).r, n2=texture2D(uRuido,p*.0071+.37).g; vec3 a=mix(vec3(.034,.112,.074),vec3(.008,.044,.046),smoothstep(.10,.75,so)); a=mix(a,vec3(.070,.080,.026),smoothstep(.45,.70,n2)*.65); a=mix(a,a*.5+vec3(.115,.135,.080),fre*.60*(1.-smoothstep(.0,.8,so))); a*=mix(1.,.42+1.05*ec.y,pt)*(.62+.76*n1);
      a=mix(a,vec3(.018,.012,.011),step(.94,ec.y)*pt*.9); a=mix(a,vec3(.165,.180,.130)*(.5+n1),step(.87,ec.y)*step(ec.y,.94)*pt*.75); a=mix(a,a*1.9+vec3(.012,.022,.014),smoothstep(.58,.92,ec.x)*step(0.,ec.w)*pt*.7); a*=mix(1.,smoothstep(1.02,.86,ec.x)*.82+.18,pt); a+=pow(fr,2.4)*vec3(.014,.062,.046); float sol=step(vEsc.z,.985); a=mix(a,mix(diffuseColor.rgb*vec3(.42,.66,.50),vec3(.052,.075,.046),step(.62,ec.y))*(.55+.7*smoothstep(.3,.95,ec.x)),sol*.90); diffuseColor.rgb=mix(diffuseColor.rgb,a,es*(1.-sol*(1.-pt))); pele*=1.-es; rg=mix(rg,mix(.34,.16,uUmi)+.14*(1.-pt)+.2*step(.94,ec.y)*pt,es);
      float bz=smoothstep(.70,.95,ec.x)*smoothstep(1.01,.95,ec.x), on=.3+.7*pow(.5+.5*sin(vEsc.y*.21+uTs*.9),4.); lume+=vec3(.05,.80,.52)*es*escu*(bz*pt*.55+.05)*smoothstep(.56,.74,n1)*on*step(.9,vEsc.z)*smoothstep(.05,.16,so); }
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.012,.010),uFer*.55); }
  else if(tipo<2.5){ rg=.035; diffuseColor.rgb=vec3(.0035,.0040,.0045); float al=1.-length(vEsc.xy); float bri=pow(1.-fr,22.); lume+=vec3(.55,1.0,.72)*bri*escu*escu*(.06+.85*uOlho)+vec3(.018,.022,.020)*smoothstep(.55,.0,al)*.4; }
  else if(tipo<3.5){ float r=vTp.z, q=vUvO.x*8., rl=abs(fract(q+.5)-.5), lr=mix(.17,.045,r); float raio=smoothstep(lr+fwidth(q),lr-fwidth(q)*.5,rl), n1=texture2D(uRuido,vec2(q*.23,r*.6)).r, n2=texture2D(uRuido,vec2(q*.9,r*1.7)+.3).g; vec3 a=mix(vec3(.012,.046,.038),vec3(.020,.090,.066),smoothstep(.05,.6,r)); a=mix(a,vec3(.085,.105,.050),smoothstep(.62,1.,r)*.8); a*=.55+.9*n1; a=mix(a,a*.35,smoothstep(.62,.74,n2)*.7); diffuseColor.rgb=mix(a,mix(vec3(.13,.15,.10),a*.5,r),raio*.75)*vColor.rgb; membr=1.; rg=mix(.36,.17,uUmi); lume+=vec3(.04,.62,.42)*escu*raio*.10*smoothstep(.1,.9,r); }
  else if(tipo<7.5){ rg=.70; }
  else if(tipo<8.5){ rg=.10; }
  else if(tipo<9.5){ rg=.20; }
  else rg=.24;`;
function pinta(tex, uni, cz) {
  const mk = (corpo) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), df = (corpo ? '#define ESC\n' : '') + (cz ? '#define CAB_H h*(.45+.55*h)\n#define TINTA_W vec3(.16,.20,.14)\n#define TINTA_S vec3(.80,1.,.72)\n' : '#define CAB_H h*h\n#define TINTA_W vec3(.42,.16,.09)\n#define TINTA_S vec3(1.,.55,.42)\n'); if (!corpo) { m.alphaToCoverage = Q.msaa > 0; m.alphaTest = Q.msaa > 0 ? .25 : .40; }
    remenda(m, 'sereia' + corpo + (Q.msaa > 0) + (cz ? 'cz' : ''), (s) => {
      Object.assign(s.uniforms, uni); s.vertexShader = df + s.vertexShader.replace('#include <common>', VERT).replace('#include <begin_vertex>', MEXE); let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PELE);
      if (corpo) f = f.replace('#include <map_fragment>', 'float tipo=floor(vTp.x+.5); vec3 tx=tipo<2.5?texture2D(tS,vUvO).rgb:vec3(1.); diffuseColor.rgb=tx; float fr=1.-clamp(dot(normalize(vNormal)*(gl_FrontFacing?1.:-1.),normalize(vViewPosition)),0.,1.), escu=uNoite, es=0.; vec4 ec=vec4(0.);')
        .replace('#include <color_fragment>', cz ? CORPO_CZ : /* glsl */`diffuseColor.rgb*=vColor.rgb;
  if(tipo<1.5){ pele=1.; rg=mix(.50,.24,uUmi); vec2 p=vEsc.xy; float w=max(fwidth(p.x),fwidth(p.y)), pt=smoothstep(.75,.25,w); ec=escama(p); es=vEsc.z>.985?1.:step(ec.y*.96+.03,vEsc.z)*smoothstep(.99,.90,ec.x);
    if(es>.01){ float so=vTp.z, fre=smoothstep(.2,.9,sin((vEsc.x/30.-.5)*6.2831-1.5708)*-.5+.5), n1=texture2D(uRuido,p*.021).r; vec3 a=mix(vec3(.010,.062,.070),vec3(.016,.030,.082),smoothstep(.12,.48,so)); a=mix(a,vec3(.110,.018,.040),smoothstep(.45,.80,so)); a=mix(a,vec3(.34,.085,.018),smoothstep(.78,1.,so)); a=mix(a,a*.6+vec3(.10,.115,.075),fre*.55*(1.-smoothstep(.0,.7,so)));
      a*=mix(1.,.62+.76*ec.y,pt)*(.75+.5*n1); a=mix(a,a*2.1+vec3(.012,.014,.010),smoothstep(.55,.92,ec.x)*step(0.,ec.w)*pt*.75); a*=mix(1.,smoothstep(1.02,.90,ec.x)*.72+.28,pt); a+=pow(fr,2.2)*mix(vec3(.020,.075,.060),vec3(.085,.030,.090),ec.y); float sol=step(vEsc.z,.985); a=mix(a,mix(diffuseColor.rgb*vec3(.50,.95,1.05)+vec3(.0,.012,.016),vec3(.20,.17,.09),step(.80,ec.y))*(.7+.6*smoothstep(.3,.95,ec.x)),sol*.88); diffuseColor.rgb=mix(diffuseColor.rgb,a,es*(1.-sol*(1.-pt))); pele*=1.-es; rg=mix(rg,mix(.30,.17,uUmi)+.12*(1.-pt),es);
      float bz=smoothstep(.80,.94,ec.x)*smoothstep(1.01,.95,ec.x), on=.35+.65*pow(.5+.5*sin(vEsc.y*.16+uTs*1.1),3.); lume+=vec3(2.6,.72,.10)*es*escu*(bz*pt+.08*(1.-pt))*(smoothstep(.52,.70,texture2D(uRuido,p*.033+.2).g)+.16)*on*(.30+1.5*uCanta)*step(.9,vEsc.z); } }
  else if(tipo<2.5){ rg=.05; lume+=tx*vec3(.35,.60,.50)*escu*.10; }
  else if(tipo<3.5){ float r=vTp.z, q=vUvO.x*8., rl=abs(fract(q+.5)-.5), lr=mix(.20,.055,r); float raio=smoothstep(lr+fwidth(q),lr-fwidth(q)*.5,rl); vec3 a=mix(vec3(.014,.040,.062),vec3(.120,.020,.045),smoothstep(.05,.55,r)); a=mix(a,vec3(.52,.150,.030),smoothstep(.50,1.,r)); a*=.75+.5*texture2D(uRuido,vec2(q*.21,r*.55)).r; diffuseColor.rgb=mix(a,a*.42,raio*.8); membr=1.; rg=mix(.34,.20,uUmi); lume+=vec3(2.4,.60,.08)*escu*(raio*.30+.05)*smoothstep(.1,.9,r)*(.25+1.2*uCanta)*(.6+.4*sin(uTs*1.6-r*5.)); }
  else if(tipo>6.5){ rg=.12; diffuseColor.rgb=vec3(.82,.20,.018); float pu=.75+.25*sin(uTs*1.5); lume+=vec3(2.8,.72,.07)*(.10+.95*escu)*pu*(.55+1.1*uCanta); }
  else { rg=vTp.y>.3?mix(.55,.22,uUmi):.38; membr=vTp.y>.3?.6:0.; }`)
        .replace('#include <normal_fragment_maps>', /* glsl */`if(es>.01){ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vEsc.xy), s1=dFdy(vEsc.xy); vec3 a=cross(q1,normal), b=cross(normal,q0), tt=a*s0.x+b*s1.x, bb=a*s0.y+b*s1.y; float dt=max(dot(tt,tt),dot(bb,bb)), sc=dt==0.?0.:inversesqrt(dt), k=es*smoothstep(.75,.2,max(fwidth(vEsc.x),fwidth(vEsc.y))); vec2 g=(ec.zw*.62+vec2(0.,-.30))*k; normal=normalize(normal+(tt*g.x+bb*g.y)*sc); }`)
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=min(1.,dot(diffuseColor.rgb,vec3(3.))+.35);');
      else f = f.replace('#include <map_fragment>', '\n#define REDE ' + (cz ? 'tx.rgb' : 'vec3(1.)') + '\nvec4 tx=texture2D(tS,vUvO); float t5=step(vTp.x,5.5); vec2 dq=fwidth(vUvO)*1024.; tx.a*=1.+.28*max(0.,log2(max(dq.x,dq.y)+.5)); diffuseColor.rgb=mix(REDE,tx.rgb*1.9,t5); diffuseColor.a=tx.a; cabelo=t5; rg=mix(.55,.34,uUmi);').replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb;')
        .replace('#include <normal_fragment_maps>', '{ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vUvO), s1=dFdy(vUvO); vFio=normalize(cross(q1,normal)*s0.y+cross(normal,q0)*s1.y+1e-5); }').replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=.45;');
      s.fragmentShader = df + LUZ + f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rg;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=lume;');
    });
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); if (!corpo) d.alphaTest = .4; remenda(d, 'sereiaS' + corpo + (cz ? 'cz' : ''), (s) => { Object.assign(s.uniforms, uni); s.vertexShader = df + s.vertexShader.replace('#include <common>', VERT).replace('#include <begin_vertex>', MEXE); if (!corpo) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tS; varying vec2 vUvO;').replace('#include <map_fragment>', 'diffuseColor.a=texture2D(tS,vUvO).a;'); }); m.userData.sombra = d; return m;
  }; return { corpo: mk(true), pelos: mk(false) };
}

// ---------------------------------------------------------------- a pedra dela, em cada ilha que ela visita
const PEDRA = [1.75, 1.15, 1.55];
/** acha um ponto raso perto da praia, com mar aberto em volta, e põe a pedra lá */
export function poeSereia(l) {
  if (!l.mapa || !(l.casa || l.i % 4 === 2 || l.i % 7 === 3 || PARAM.has('sereia'))) return; const { chao, doce } = leitor(l.mapa), r = sorteio(l.i * 31 + 1717), fa = FAROIS.find((f) => f.i === l.i); let mel = null, nota = -1e9; const R = min(236, (l.raio || 200) + 40);
  for (let k = 0; k < 5200; k++) { const a = r() * 2 * PI, d = l.casa ? sqrtD(r()) * 90 : sqrtD(r()) * R, x = cos(a) * d + (l.casa ? 5 : 0), z = sin(a) * d + (l.casa ? 30 : 0), h = chao(x, z); if (h > -.62 || h < -1.25 || doce(x, z) > .5) continue; if (l.casa && (abs(x - 24) < 17 && z > -10)) continue; let terra = 99, dt = 0, fora = 0; for (let i = 0; i < 12; i++) { const b = i / 12 * 2 * PI; for (const e of [5, 7, 9, 12, 16]) if (chao(x + cos(b) * e, z + sin(b) * e) > .35) { if (e < terra) { terra = e; dt = b; } break; } if (chao(x + cos(b) * 26, z + sin(b) * 26) < -2.6) fora++; } if (terra < 6 || terra > 16 || fora < 3) continue; const n = fora * .5 - abs(terra - 9) * .25 - (l.casa ? hypot(x - 4, z - 16) * .06 : 0) - (fa ? max(0, 25 - hypot(x - fa.x, z - fa.z)) * .2 : 0) + r() * .4; if (n > nota) { nota = n; mel = { x, z, h, dt }; } }
  if (!mel) return; const { x, z, h, dt } = mel, giro = atan2(cos(dt), sin(dt)) + PI + .9; /* de lado para a praia, com a cauda para o mar */ const k = 2 + l.i % 3, M = matriz(x, max(h + .55, -.25), z, giro + .6, PEDRA, 0, 0), poe = (n, m, e) => { const v = m.elements, o = mudaDe(v[12], v[13], v[14], e, 0); o.m.copy(m); (l.casa ? ESP[n].lista : l.plantas.get(n) || l.plantas.set(n, []).get(n)).push(o); }; poe('rocha_' + k, M, 1.7); poe('rocha_' + (k + 1) % 6, matriz(x - sin(giro + 1.9) * 1.7, h + .12, z - cos(giro + 1.9) * 1.7, giro * 2, .95), .95); poe('rocha_' + (k + 3) % 6, matriz(x + sin(giro + 1.7) * 1.5, h + .2, z + cos(giro + 1.7) * 1.5, giro, .7), .7);
  const g = OBJ['rocha_' + k].geo[1].clone(); for (const a of ['normal', 'uvo', 'color', 'cam']) g.deleteAttribute(a); g.applyMatrix4(M); g.userData.tipo = 1; const q = g.attributes.position; let y = -9; for (let i = 0; i < q.count; i++) if (hypot(q.getX(i) - x, q.getZ(i) - z) < .30) y = max(y, q.getY(i)); partes.push(g);
  const s = l.sereia = { l, p: V3(x, y, z), giro, praia: dt, volta: 0 }; s.perola = poePerola(l, s); luz({ p: V3(x + sin(giro) * .85, y + .55, z + cos(giro) * .85), cor: [1, .42, .12], raio: 7, forca: () => (E.no === s && E.est !== 'longe' && !E.cz ? (.25 + 1.1 * E.canta) * 1.3 * HORA.luz : 0), brilho: 0, trem: .08 });
  poeAcao({ p: V3(x - sin(giro + PI * .5) * .4, y - .6, z), r: 4.6, txt: 'Ouvir a sereia', pode: () => E.no === s && E.est === 'senta' && !E.fala && !E.cz, faz: () => conversa() }); return s;
}
const sqrtD = Math.sqrt;
let geoP = null, matP = null; function poePerola(l, s) { geoP = geoP || new THREE.SphereGeometry(.075, 18, 12); matP = matP || new THREE.MeshStandardMaterial({ color: 0xefe6da, roughness: .16, metalness: .1, emissive: 0x553a22, emissiveIntensity: .35 }); const m = new THREE.Mesh(geoP, matP); m.position.set(s.p.x, s.p.y + .06, s.p.z); m.castShadow = true; m.receiveShadow = true; m.visible = false; l.g.add(m); poeAcao({ p: V3(s.p.x, s.p.y - .3, s.p.z), r: 2.4, txt: 'Pegar a pérola', pode: () => m.visible, faz: () => { m.visible = false; ganha(pirata(), 60); JOG.som('moedas', s.p); aviso('Uma pérola do fundo do mar! +60 moedas de ouro'); for (let i = 0; i < 12; i++) solta(FAISCA, s.p.x, s.p.y + .1, s.p.z, (random() - .5) * 1.2, 1 + random() * 1.4, (random() - .5) * 1.2, .7, .016, { grav: 4, ar: .6 }); } }); return m; }

// ---------------------------------------------------------------- estado
const E = { est: 'longe', t: 0, no: null, canta: 0, fala: 0, aponta: 0, ap: V3(), olha: V3(), ow: 0, umi: 0, pis: 0, prox: 2.5, folga: 0, nav: sorte(150, 260), lado: 1 }; export const SEREIA = E;
let T = null, B = null, uni = null, I = null; const FORMAS = {}, VEM = {}; const eu = V3(), _v = V3(), _w = V3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _x = V3(), _y = V3(), _z = V3(), _i = new THREE.Quaternion(), LV = Q.nome === 'leve';
async function pega(f) { const cz = f === 'cinzas', nome = cz ? 'cinzas' : 'sereia', [T, x] = await Promise.all([leGente(nome), textura(nome + '.webp', { srgb: true, rep: false })]), uni = { tS: { value: x }, uPis: { value: 0 }, uBoc: { value: 0 }, uAgi: { value: 1 }, uTs: { value: 0 }, uCab: { value: V3() }, uCanta: { value: 0 }, uUmi: { value: 0 }, uNoite: { value: 0 }, uFer: { value: 0 }, uOlho: { value: 0 } }, B = new Boneco(T, pinta(x, uni, cz), undefined, 2.8); B.g.visible = false; B.g.name = nome; cena.add(B.g); const o = (n) => B.osso(n), dedos = (l) => T.nomes.map((n, i) => (/^(index|middle|ring|pinky)_0\d_/.test(n) && n.endsWith(l) ? i : -1)).filter((i) => i >= 0), I = { pel: o('pelvis'), s1: o('spine_01'), s2: o('spine_02'), s3: o('spine_03'), ne: o('neck_01'), he: o('head'), cl: o('clavicle_l'), cr: o('clavicle_r'), mr: o('hand_r'), ml: o('hand_l'), c: [...Array(10).keys()].map((k) => o('cauda_' + k)), n0: o('nad_0'), n1: o('nad_1'), dr: dedos('_r'), dl: dedos('_l') }; FORMAS[f] = { T, B, uni, I }; }
/** quem mora neste ponto do mundo: com o farol mais perto apagado, a Sereia das Cinzas; onde ele foi aceso, ninguém ('' : a luz a espantou) */
export function formaEm(x, z) { const q = PARAM.get('sereia'); if (q === 'cinzas') return q; let m = null, d0 = 1e12; for (const f of FAROIS) { const i = ILHAS[f.i]; if (!i) continue; const d = hypot(i.x + f.x - x, i.z + f.z - z); if (d < d0) { d0 = d; m = f; } } return m && acesos().includes(m.id) ? '' : 'cinzas'; }
const formaDaqui = (s) => (s ? formaEm(ILHAS[s.l.i].x + s.p.x, ILHAS[s.l.i].z + s.p.z) : formaEm(U.uOrig.value.x + NAVIO.x, U.uOrig.value.y + NAVIO.z));
/** põe em cena a forma pedida; devolve false se ela ainda está chegando */
function usa(f) { const q = FORMAS[f]; if (!q) return false; if (B && B !== q.B) B.g.visible = false; ({ T, B, uni, I } = q); E.uni = uni; E.cz = f === 'cinzas'; E.forma = f; return true; }
export const carregaSereia = (f = formaDaqui(LUGAR.aqui && LUGAR.aqui.sereia)) => (!f ? Promise.resolve() : VEM[f] = VEM[f] || pega(f).catch(() => { VEM[f] = null; }));

/** a pose inteira. k: 0 sentada .. 1 nadando; c: dez dobras da cauda; o: pequenos ajustes */
const CS = [-1.18, -.30, .10, .42, .50, .46, .30, .05, -.18, -.30];
function pose(t, sent, nado, fase) {
  if (E.cz) { poseCz(B, I, uni, t, sent, nado, fase); return; }
  const b = B, a = uni; b.limpa(); const resp = sin(t * 1.25) * .012, ca = E.canta, bal = sin(t * .62) * .05 + sin(t * .37 + 1) * .03; a.uTs.value = t;
  // cauda: sentada ela dobra sobre a pedra e cai para o mar, com a ponta batendo de leve; nadando ela ondula como a de um golfinho
  for (let k = 0; k < 10; k++) { const on = sin(fase - k * .62) * (.05 + .035 * k), sb = CS[k] + sin(t * 1.05 - k * .55) * .030 * (k > 3 ? 1 : .2) - ss(.75, 1, sin(t * .55 + 2)) * (k > 6 ? .22 : 0); b.gira(I.c[k], 1, 0, 0, sb * sent + on * nado); b.gira(I.c[k], 0, 0, 1, (k === 1 ? .16 : k > 4 ? .07 : 0) * sent + sin(t * .8 - k * .5) * .02 * (k > 2 ? 1 : 0)); }
  b.gira(I.n0, 1, 0, 0, -.38 * sent - .16 * sin(t * 1.05 - 5.8) * sent + sin(fase - 6.6) * .42 * nado); b.gira(I.n1, 1, 0, 0, -.30 * sent - .20 * sin(t * 1.05 - 6.5) * sent + sin(fase - 7.4) * .46 * nado);
  // tronco
  b.gira(I.s1, 1, 0, 0, (-.05 + resp) * sent - .06 * nado); b.gira(I.s1, 0, 0, 1, (.05 + bal * .6) * sent); b.gira(I.s2, 0, 0, 1, (-.06 - bal * .3) * sent); b.gira(I.s2, 0, 1, 0, .10 * sent); b.gira(I.s3, 1, 0, 0, -.06 * sent - .03 * ca - .10 * nado + resp); b.gira(I.s3, 0, 1, 0, .06 * sent + bal * .5);
  // cabeça: olha para onde E.olha manda, no espaço dela
  let yw = 0, pt = 0; if (E.ow > .01) { _v.copy(E.olha).sub(B.g.position).applyQuaternion(_i.copy(B.g.quaternion).invert()); yw = cl(atan2(_v.x, _v.z) - .16 * sent, -1.15, 1.15) * E.ow; pt = cl(atan2(_v.y - 1.52, hypot(_v.x, _v.z)), -.5, .45) * E.ow; } const sv = 1 - E.ow; yw += (sin(t * .31) * .22 + bal * 2 * ca) * sv; pt += (.05 + .10 * ca + sin(t * .43) * .04) * sv * sent; b.gira(I.ne, 0, 1, 0, yw * .42); b.gira(I.he, 0, 1, 0, yw * .58); b.gira(I.ne, 1, 0, 0, -pt * .4 - .55 * nado); b.gira(I.he, 1, 0, 0, -pt * .6 - .62 * nado); b.gira(I.he, 0, 0, 1, .07 * sin(t * .5) * sent);
  // dedos soltos
  for (const i of I.dr) b.gira(i, 0, 0, 1, (.16 + .12 * nado) * (1 - .8 * E.aponta)); for (const i of I.dl) b.gira(i, 0, 0, 1, -(.14 + .12 * nado));
  b.monta();
  // braços: um apoiado na pedra, o outro no colo ou acompanhando o canto; para nadar, os dois colados ao corpo
  const P = b.P, sh = I.s3 * 3, mao = .5 + .5 * sin(t * .7), wx = P[sh], wy = P[sh + 1], wz = P[sh + 2]; void wx; void wz;
  if (sent > .01) { b.braco('l', .40, wy - .46 + .005 * mao, -.10, 1, .1, -.55, sent); const ux = mist(-.17, -.34 - .05 * mao, ca), uy = mist(wy - .33, wy - .02 + .07 * mao, ca), uz = mist(.27, .36 + .04 * sin(t * .9), ca); let x = ux, y = uy, z = uz, ey = -.7, ez = -.2; if (E.aponta > .01) { _v.copy(E.ap).applyQuaternion(_i.copy(B.g.quaternion).invert()).normalize(); const o = b.osso('upperarm_r') * 3, g = E.aponta; x = mist(x, P[o] + _v.x * .52, g); y = mist(y, P[o + 1] + _v.y * .52 + .05, g); z = mist(z, P[o + 2] + _v.z * .52, g); ey = mist(ey, -1, g); } b.braco('r', x, y, z, -.75, ey, ez, sent); }
  if (nado > .01) { b.braco('l', .23, wy - .42, .02 + sin(fase) * .03, 1, 0, -.4, nado); b.braco('r', -.23, wy - .42, .02 + sin(fase) * .03, -1, 0, -.4, nado); }
}
/** boca, olhos, água na pele */
function rosto(dt) { uni.uNoite.value = HORA.luz; uni.uFer.value = max(0, uni.uFer.value - dt * 2.2); if (E.cz) { const k = min(1, dt * 14); uni.uBoc.value += (CZ.boca - uni.uBoc.value) * k; uni.uPis.value += (CZ.leque - uni.uPis.value) * k; uni.uOlho.value += (E.ow - uni.uOlho.value) * min(1, dt * 2); uni.uUmi.value += (max(.7, E.umi) - uni.uUmi.value) * min(1, dt * 3); return; } E.pis -= dt; if (E.pis < -.16) E.pis = sorte(1.8, 5); uni.uPis.value = E.pis < 0 ? sin(cl(-E.pis / .16, 0, 1) * PI) : .06 + .22 * E.canta * (1 - E.ow); uni.uBoc.value += ((E.canta * (.07 + .13 * abs(sin(E.t * 1.9) * sin(E.t * .83 + 1))) + (E.fala > 0 ? .13 * abs(sin(E.t * 9)) * abs(sin(E.t * 3.1)) : 0)) - uni.uBoc.value) * min(1, dt * 9); uni.uCanta.value += (E.canta - uni.uCanta.value) * min(1, dt * 1.5); uni.uUmi.value += (E.umi - uni.uUmi.value) * min(1, dt * (E.umi > uni.uUmi.value ? 6 : .06)); }
export const espirra = (x, z, f) => { const y = alturaMar(x, z); respingo(x, y, z, 1.3 * f); for (let i = 0; i < 14 * f; i++) { const a = random() * 6.28, v = 1 + random() * 2.4; solta(NEVOA, x, y + .1, z, cos(a) * v * .7, 1 + random() * 2.6, sin(a) * v * .7, .8, .16, { cresce: .6, grav: 5, ar: 1, op: .5 }); } for (let i = 0; i < 16 * f; i++) { const a = random() * 6.28, v = .6 + random() * 2; solta(GOTA, x, y + .05, z, cos(a) * v, 2 + random() * 3.6, sin(a) * v, 1.3, .028); } carimba(x, z, 1.3 * f, 1.3 * f, 0, .95); toca('agua', 'coluna', { p: { x, y, z }, ref: 9, v: .55 * f }); };

// ---------------------------------------------------------------- conversa: ela aponta o farol apagado mais perto
function proximoFarol() { const ja = acesos(), o = U.uOrig.value; let m = null, d0 = 1e9; for (const f of FAROIS) { if (ja.includes(f.id)) continue; const q = ILHAS[f.i]; if (!q) continue; const x = q.x + f.x - o.x, z = q.z + f.z - o.y, d = hypot(x - E.no.p.x, z - E.no.p.z) * (f.i === 0 ? .2 : 1); if (d < d0) { d0 = d; m = { f, q, x, z, d }; } } return m; }
const RUMOS = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];
export function conversa() {
  if (!E.no || E.est !== 'senta') return; const m = proximoFarol(); E.fala = 9; E.ftmp = 0; if (!m) { E.ap.set(0, .7, .7); aviso('“Oito luzes no mar… Meu povo voltou a cantar por sua causa.”'); return; }
  const dx = m.x - E.no.p.x, dz = m.z - E.no.p.z, k = hypot(dx, dz) || 1; E.ap.set(dx / k, .10, dz / k); const r = RUMOS[(Math.round(atan2(dx, -dz) / (PI / 4)) + 8) % 8];
  if (m.f.i === LUGAR.aqui.i) aviso(m.f.id ? `“O farol daqui está frio. Suba, ao ${r}, e dê a ele a sua chama.”` : `“O farol do seu pai ainda espera, ao ${r}. Leve a chama até ele.”`); else { marcaRumo(m.f.i); aviso(`“Ao ${r} dorme um farol, em ${m.q.n}. Siga a minha mão.”`); }
}

// ---------------------------------------------------------------- a cada instante
export const muda = (e) => { E.est = e; E.t0 = E.t; }, desde = () => E.t - E.t0; const faz = desde;
function senta(s) { largaCaca(); E.no = s; muda('senta'); E.umi = 1; E.canta = 0; E.fala = 0; E.espanto = 0; B.g.visible = true; }
export function some(ja) { if (E.cz) largaCaca(); muda('longe'); if (B) B.g.visible = false; E.canta = 0; E.aponta = 0; E.fala = 0; if (!ja) E.folga = sorte(70, 130); }
export const poeCorpo = (x, y, z, dir, arf, rol = 0) => { /* dir: para onde ela olha; arf: 0 de pé, PI/2 deitada de bruços com a cabeça para a frente */ B.g.position.set(x, y, z); B.g.quaternion.setFromAxisAngle(_y.set(0, 1, 0), dir).multiply(_q.setFromAxisAngle(_x.set(1, 0, 0), arf)); if (rol) B.g.quaternion.multiply(_q.setFromAxisAngle(_z.set(0, 1, 0), rol)); };
export function atualizaSereia(dt, joga) {
  const aqui = LUGAR.aqui, s = aqui && aqui.sereia; E.t += dt; if (!s && E.est === 'longe' && !(joga && NAVIO.vel > 2)) { calaCanto(dt); return; } if (JOG && JOG.p) eu.copy(JOG.p); const ds = s ? hypot(eu.x - s.p.x, eu.z - s.p.z) : 999;
  if ((E.tf = (E.tf || 0) - dt) < 0 || !T) { E.tf = 1; const f = E.est === 'longe' ? formaDaqui(s && ds < 260 ? s : null) : E.forma; if (s && ds < 260 || (joga && NAVIO.vel > 2 && E.nav < 40)) carregaSereia(f); if (E.est === 'longe') E.tem = usa(f); if (E.est === 'senta' && E.no === s && formaDaqui(s) !== E.forma) { muda('mergulha'); E.fez = 0; E.trocou = 1; if (joga) aviso('A luz do farol espantou a Sereia das Cinzas.'); } } if (!T || !E.tem) { E.nav -= joga && !NAVIO.atracado ? dt : 0; return; }
  if (E.est === 'longe') { E.folga -= dt; if (s && E.folga <= 0 && ds < 230 && (ds > 26 || PARAM.has('sereia') || E.t < 6)) senta(s); else if (joga) navega(dt); } else if (E.no && E.no !== s && E.est !== 'nada') some(true);
  const g = B.g, t = E.t; if (E.cz && (E.est === 'senta' || E.est === 'grita')) { const p = E.no.p; if (E.est === 'senta') sentada(dt, E.no, ds, joga); else gritando(dt, E.no, ds); poeCorpo(p.x, p.y - .961 + .075, p.z, E.no.giro, 0); pose(t, 1, 0, 0); if (E.est === 'senta' && joga && NAVIO.vel > 3 && hypot(NAVIO.x - p.x, NAVIO.z - p.z) < 16) muda('grita'); }
  else if (E.cz && !['mergulha', 'nada', 'longe'].includes(E.est)) { cacando(dt, joga); if (E.est !== 'longe') pose(t, 0, 1, t * (4 + CZ.vel * 1.1)); }
  else if (E.est === 'senta') {
    const p = E.no.p, perto = ds < 13, dy = abs(eu.y - p.y); E.ow += ((perto || E.fala > 0 ? 1 : 0) - E.ow) * min(1, dt * 2); E.canta += ((ds > 11 && !E.fala ? 1 : 0) - E.canta) * min(1, dt * .8); if (E.fala > 0) { E.fala -= dt; E.ftmp += dt; if (E.fala <= 0) { E.fala = 0; E.cansou = 1.2; } } const ap = E.fala > 0 ? ss(.3, 1.2, E.ftmp) * ss(0, .8, E.fala) : 0; E.aponta += (ap - E.aponta) * min(1, dt * 6);
    E.olha.set(eu.x, eu.y + 1.55, eu.z); if (E.fala > 0 && E.ftmp > 1 && E.ftmp < 4.6) { const k = ss(1, 1.6, E.ftmp) * ss(4.6, 4, E.ftmp); E.olha.lerp(_w.copy(p).addScaledVector(E.ap, 30).setY(p.y + 4), k); } E.umi = .15; poeCorpo(p.x, p.y - .86 + .055, p.z, E.no.giro, -.03); pose(t, 1, 0, 0); if (E.cansou) { E.cansou -= dt; if (E.cansou <= 0) { E.cansou = 0; E.espanto = 1; } } if ((ds < 2.5 && dy < 2.6 && !E.fala) || E.espanto || (joga && NAVIO.vel > 3 && hypot(NAVIO.x - p.x, NAVIO.z - p.z) < 16)) { muda('mergulha'); E.espanto = 0; E.fez = 0; E.aponta = 0; }
  } else if (E.est === 'mergulha') { /* escorrega da pedra num arco e entra de cabeça */
    const p = E.no.p, k = faz() / 1.35, d = E.no.giro, u = cl(k, 0, 1.6), x = p.x + sin(d) * 2.9 * u, z = p.z + cos(d) * 2.9 * u, y = p.y - (E.cz ? .89 : .80) + 3.1 * u - 4.7 * u * u; E.canta *= .9; E.ow *= .92; if (E.cz) { CZ.grito *= .9; CZ.boca = .6; CZ.leque *= .97; } poeCorpo(x, y + .25 * sin(min(1, u) * PI), z, d, mist(-.03, 2.55, ss(.05, 1.05, u))); pose(t, 1 - ss(.0, .55, u), ss(.1, .7, u), t * 8); if (!E.fez && u > .74) { E.fez = 1; espirra(x + sin(d) * .7, z + cos(d) * .7, 1.1); E.umi = 1; } if (u >= 1.3) { bolhas(x, min(-.4, y + 1), z, 12, .4); if (E.cz && !E.trocou) { comecaCaca(x, y + .5, z, d); } else { if (E.no.perola && !E.no.deu && !E.cz) { E.no.deu = 1; E.no.perola.visible = true; } some(); if (E.trocou) { E.trocou = 0; E.folga = 9; } } }
  } else if (E.est === 'nada') nada(dt);
  if (E.est !== 'longe') { rosto(dt); const dc = g.position.distanceTo(eu); B.nivel(LV ? (dc < (E.cz ? 3.6 : 7) ? 0 : dc < 18 ? 1 : 2) : dc < 14 ? 0 : dc < 45 ? 1 : 2); B.envia(); } calaCanto(dt);
}
/** o canto acompanha o lugar dela */
function calaCanto() { if (E.est === 'senta' && E.canta > .02) { CANTO.p.copy(E.no.p); CANTO.t = E.cz ? .70 : 1; CANTO.v = E.canta * ss(210, 130, hypot(eu.x - E.no.p.x, eu.z - E.no.p.z)); } else CANTO.v = 0; }

// ---------------------------------------------------------------- no mar aberto: acompanha o navio, saltando
function navega(dt) { if (NAVIO.atracado || NAVIO.vel < 2.2 || MEGLUTA()) return; E.nav -= dt; if (E.nav > 0 && !E.chama) return; if (LUGAR.aqui && LUGAR.aqui.mapa && hypot(NAVIO.x, NAVIO.z) < (LUGAR.aqui.raio || 200) + 90 && !E.chama) return; E.chama = 0; E.nav = sorte(240, 420); E.lado = random() < .5 ? -1 : 1; E.no = null; muda('nada'); E.dur = sorte(34, 48); E.salto = 1.5; E.ny = -3; E.vy = 0; E.ar = 0; E.dist = 9; E.umi = 1; E.canta = 0; B.g.visible = true; aviso(E.cz ? 'Alguma coisa pálida nada ao lado do navio…' : 'Uma sereia nada ao lado do navio'); }
function nada(dt) {
  const N = NAVIO, k = faz(), fim = k > E.dur || N.vel < 1.2 || MEGLUTA(), u = ss(0, 3, k); E.dist += ((fim ? 26 : 5.2 + N.f.meia + 1.6 * sin(k * .35)) - E.dist) * min(1, dt * .8); const fz = mist(-14, 5, u) + 3 * sin(k * .23) - (fim ? (k - E.dur) * 3 : 0), sx = cos(N.dir) * E.lado, sz = -sin(N.dir) * E.lado, x = N.x + sx * E.dist + sin(N.dir) * fz, z = N.z + sz * E.dist + cos(N.dir) * fz, w = alturaMar(x, z); const vx = sin(N.dir) * N.vel, vz = cos(N.dir) * N.vel, vh = max(3.4, N.vel);
  if (E.ar) { E.vy -= 9.8 * dt; E.ny += E.vy * dt; if (E.vy < 0 && E.ny < w - .15) { E.ar = 0; espirra(x + vx * .06, z + vz * .06, 1); E.salto = sorte(2.2, 4.2); } } else { const alvo = w - (fim ? 4 : 1.05); E.vy += ((alvo - E.ny) * 5 - E.vy * 3.2) * dt; E.salto -= dt; if (!fim && E.salto < .55 && u > .9) E.vy += 11 * dt; E.ny += E.vy * dt; if (E.salto <= 0 && !fim) { E.ar = 1; E.vy = sorte(5.6, 6.8); E.ny = max(E.ny, w - .7); respingo(x, w, z, 1.3, vx, vz); toca('agua', 'coluna', { p: { x, y: w, z }, ref: 9, v: .4 }); } } if (abs(E.ny - w) < .7) { carimba(x, z, .9, .3, atan2(cos(N.dir), sin(N.dir)), .4); if (random() < dt * 22) solta(GOTA, x, w + .1, z, vx * .5 + (random() - .5), 1 + random() * 1.6, vz * .5 + (random() - .5), .7, .022); }
  const inc = atan2(E.vy, vh); E.arf = E.arf === undefined ? PI / 2 : E.arf + ((PI / 2 - inc * (E.ar ? 1 : .6)) - E.arf) * min(1, dt * 8); const c = cos(E.arf), s = sin(E.arf); E.ow = 0; if (E.cz) { CZ.seco = CZ.ergue = CZ.teme = CZ.dor = CZ.grito = 0; CZ.bote += ((E.ar ? 1 : 0) - CZ.bote) * min(1, dt * 7); CZ.boca = CZ.leque = CZ.bote; if (E.ar && !E.berrou) { E.berrou = 1; toca('feras', 'grito', { p: { x, y: w + 1, z }, ref: 24, v: .9, t: sorte(.95, 1.2) }); } if (!E.ar) E.berrou = 0; } poeCorpo(x - sin(N.dir) * s * .9, E.ny - c * .9, z - cos(N.dir) * s * .9, N.dir, E.arf, E.ar ? E.lado * .25 : 0); pose(E.t, 0, 1, E.t * (E.ar ? 5 : 8.5)); uni.uCab.value.set(0, -.10, -.02); if (k > E.dur + 5 || (fim && E.ny < w - 3)) { uni.uCab.value.set(0, 0, 0); some(); E.folga = 5; }
}
export function deslocaSereia(dx, dz) { if (E.est !== 'longe' && E.est !== 'nada') some(true); void dx; void dz; }
export function tiraSereia() { some(true); CZ.vida = 3; if (uni) uni.uCab.value.set(0, 0, 0); E.folga = 3; CANTO.v = 0; }
/** depois de uma volta ela pode deixar outra pérola */
export const novaPerola = () => { const s = LUGAR.aqui && LUGAR.aqui.sereia; if (s) s.deu = 0; }; void daqui; void CASA; void _m; void floor; void exp;
