// Porto de São Brás: a cidade do reino, no oeste da ilha principal. Ruas tortas, largos, pátios, muralha, porto de pedra e castelo.
// A planta vem de ferramentas/planta.py (modelos/cidade_planta.json); as casas e o resto, de ferramentas/cidade.py.
import { GeoUtil } from 'extras';
import { largaCopia, medeLote, THREE, U, V3, Q, MAGRO, dados, modelo, remenda, sombreia, CHUVA_MOLHA } from './nucleo.js';
import { LUGAR, chao, sorteio } from './mundo.js';
import { OBJ, matriz } from './objetos.js';
import { Monte } from './monte.js';
import { partes, geoMundo, caixa, poeTronco } from './fisica.js';
import { HORA } from './ceu.js';
import { TEXV, poePeca } from './vila.js';
import { lampiao } from './cenario.js';
import { luz, noite } from './luzes.js';
import { fogueira } from './fogo.js';
import { alturaMar } from './agua.js';
import { poeAgua, atualizaChafariz } from './chafariz.js';
const { hypot, min, max, abs, sin, cos, floor, PI } = Math, C = THREE.ShaderChunk;
export let PLANTA = null, PECAS = null, RUA = null; const CX0 = -330, CX1 = -186, CZ0 = -118, CZ1 = 56;
const CAMADAS = ['reboco', 'gasto', 'tabua', 'ripa', 'pedra', 'telha', 'palha', 'piso', 'viga', 'placa', 'cantaria', 'coral', 'tijolo', 'terraco', 'letreiro', 'ferro', 'muro', 'pano'];
const GEO = {}, COL = {}; // GEO[nome] = [perto, média, longe]
/** com pouca memória: depois que a forma está na placa de vídeo, a cópia da página não serve para mais nada */
export async function carregaCidade() {
  let g; [PLANTA, PECAS, RUA, g] = await Promise.all([dados('cidade_planta'), dados('cidade_pecas'), dados('cidade_rua'), modelo(Q.nome === 'leve' ? 'cidade_leve' : 'cidade')]);
  g.scene.updateMatrixWorld(true); const J = {}; g.scene.traverse((o) => { if (!o.isMesh) return; const [nome, mt, l] = (o.name.indexOf('|') < 0 ? o.parent.name : o.name).split('|'); if (mt === 'col') { COL[nome] = o; return; } const k = nome + '|' + l; (J[k] = J[k] || []).push(enxuta(o, CAMADAS.indexOf(mt))); });
  for (const k in J) { const [nome, l] = k.split('|'); (GEO[nome] = GEO[nome] || [])[+l] = J[k].length > 1 ? GeoUtil.mergeGeometries(J[k]) : J[k][0]; }
}
/** geometria pequena: normal e cor em bytes, camada da textura e metal em bytes */
function enxuta(o, camada) {
  const g = o.geometry, p = g.attributes.position, n = p.count, r = new THREE.BufferGeometry(), a = new Float32Array(n * 3), b = new Int8Array(n * 4), u = new Float32Array(n * 2), c = new Uint8Array(n * 4), k = new Uint8Array(n * 4), v = V3(), M = o.matrixWorld, nm = new THREE.Matrix3().getNormalMatrix(M), q = g.attributes.color, w = g.attributes.uv, fe = camada === 15;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(a, i * 3); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); b[i * 4] = v.x * 127; b[i * 4 + 1] = v.y * 127; b[i * 4 + 2] = v.z * 127; u[i * 2] = w.getX(i) * 32 - 16; u[i * 2 + 1] = w.getY(i) * 32 - 16; c[i * 4] = q.getX(i) * 255 + .5; c[i * 4 + 1] = q.getY(i) * 255 + .5; c[i * 4 + 2] = q.getZ(i) * 255 + .5; c[i * 4 + 3] = q.getW(i) * 255 + .5; k[i * 4] = camada; k[i * 4 + 1] = fe ? 140 : 0; }
  r.setAttribute('position', new THREE.BufferAttribute(a, 3)); r.setAttribute('normal', new THREE.BufferAttribute(b, 4, true)); r.setAttribute('uvo', new THREE.BufferAttribute(u, 2)); r.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); r.setAttribute('cam', new THREE.BufferAttribute(k, 4)); r.setIndex(new THREE.BufferAttribute(new Uint32Array(g.index.array), 1)); return r;
}
const dentro = (P, x, z) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, e] = P[j]; if ((b > z) !== (e > z) && x < (c - a) * (z - b) / (e - b) + a) d = !d; } return d; };
/** este ponto está dentro dos muros da cidade, no cais ou no pátio do castelo? m = folga em metros */
export function naCidade(x, z, m = 0) {
  if (!PLANTA) return false; if (x > CX1 - 4 && RUA && RUA.fora) for (const P of RUA.fora.limpo) if (dentro(P, x, z) || (m > 0 && (dentro(P, x + m, z) || dentro(P, x - m, z) || dentro(P, x, z + m) || dentro(P, x, z - m)))) return true;
  if (x > CX1 + m) return false; const P = x < -318 && z > 22 - m ? PLANTA.forte : PLANTA.cerca;
  if (P === PLANTA.cerca && (x < CX0 - m || z < CZ0 - m || z > CZ1 + m)) return false; if (dentro(P, x, z)) return true; if (m <= 0) return false; for (let k = 0; k < 8; k++) if (dentro(P, x + sin(k * PI / 4) * m, z + cos(k * PI / 4) * m)) return true; return false;
}

// ---------------------------------------------------------------- a pintura das casas
/** cores das paredes (cal, ocre, rosa, anil, verde-água, barro...) por bairro, e das portas e janelas */
const PAREDES = { rico: ['f3ead8', 'e9c987', 'd99b7c', '9fb9c4', 'e6d3a8', 'c9d3b4', 'dfa88a', 'f0e4c8'], meio: ['f1e8d6', 'e0b56c', 'cf8d6a', '8fb0bb', 'd8c79e', 'b6c6a6', 'e8d9bb', 'c97f63'], pobre: ['d9cbb0', 'cbb994', 'c2a684', 'b9b59c', 'd3b48c', 'a9a68f'] };
/** os prédios grandes têm cor certa: [parede, porta] */
const FIXAS = { igreja: ['f7efdd', 2], palacio: ['ecd9a6', 0], alfandega: ['e3b56a', 1], estalagem: ['d88f6c', 0], cabildo: ['f3e9d2', 5], quartel: ['efe4cb', 1], armazem: ['ffffff', 7] };
const FOLHAS = ['#3f8a6e', '#3f7fa6', '#a05c3a', '#c08a48', '#6f9a58', '#a8443a', '#efe6cc', '#5d7480'], linear = (h) => { const c = new THREE.Color(h[0] === '#' ? h : '#' + h); return [c.r, c.g, c.b]; };
const NOITE = { value: 0 }, CURVA = { value: 0 }, LEVE = Q.nome === 'leve';
// roupa no varal, toldo e flor balançam: o quanto cada ponto mexe vem guardado junto com a tinta
const VENTO = `#ifdef USE_BATCHING
 if(cam.x>16.5){ float pw=color.a>.9?(1.-color.a)/.08:(color.a-.5)/.08; if(pw>.02){ vec3 wp=(modelMatrix*batchingMatrix*vec4(transformed,1.)).xyz; float rj=smoothstep(.28,.78,textureLod(uRuido,wp.xz*.0045-uVento.xy*uT*.030,0.).r)*uVento.z; float on=sin(uT*2.1+wp.x*1.9+wp.z*1.6)*.6+sin(uT*4.3+wp.x*4.1-wp.z*3.3+wp.y*2.)*.3+rj*1.1; transformed+=normalize(vec3(batchingMatrix[0].x*uVento.x+batchingMatrix[0].z*uVento.y,.12*on,batchingMatrix[2].x*uVento.x+batchingMatrix[2].z*uVento.y))*pw*pw*on*(.035+.09*rj); } }
#endif
`;
let MAT = null, SOMBRA = null;
/** a sombra do pano mexe junto com ele */
function materialSombra() { if (SOMBRA) return SOMBRA; const d = SOMBRA = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.vertexColors = true; remenda(d, 'cidade_sombra', (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cam; uniform float uT; uniform vec4 uVento; uniform sampler2D uRuido;\n').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VENTO); }); return d; }
export function materialCidade() {
  if (MAT) return MAT; const m = MAT = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true }), f3 = (h) => `vec3(${linear(h).map((v) => v.toFixed(4)).join(',')})`;
  remenda(m, 'cidade', (s) => { Object.assign(s.uniforms, { tOc: { value: TEXV[0] }, tOn: { value: TEXV[1] }, uNo: NOITE, uCurva: CURVA });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
uniform float uT, uCurva; uniform vec4 uVento; uniform sampler2D uRuido; attribute vec4 cam; attribute vec2 uvo; varying vec2 vUvO; varying vec4 vCam; varying vec4 vTin; const vec3 FOL[8]=vec3[8](${FOLHAS.map(f3).join(',')});\n`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vUvO=uvo; vCam=vec4(cam.x,cam.y/255.,color.a,0.);
${VENTO}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nif(uCurva>0.){ mvPosition.xyz-=viewMatrix[1].xyz*dot(mvPosition.xyz,mvPosition.xyz)*uCurva; gl_Position=projectionMatrix*mvPosition; }')
      .replace('#include <color_vertex>', `vec4 ci=vec4(1.);
#ifdef USE_BATCHING_COLOR
 ci=getBatchingColor(getIndirectIndex(gl_DrawID));
#endif
 { float k=color.a; vec3 t=k>.9?vec3(1.):k>.6?pow(ci.rgb,vec3(1.7))*.62:k>.4?ci.rgb:k>.1?FOL[int(ci.a*255.+.5)&7]:vec3(1.); vCam.w=float(int(ci.a*255.+.5)>>3)/3.; vColor=vec4(color.rgb*t,1.); vTin=vec4(color.rgb,fract(ci.r*7.3+ci.g*3.1+ci.b*5.7)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray tOc,tOn; uniform float uNo; varying vec2 vUvO; varying vec4 vCam; varying vec4 vTin;\n')
      .replace('#include <map_fragment>', `float cm=floor(vCam.x+.5), vao=step(vCam.z,.1); vec4 obC=texture(tOc,vec3(vUvO,cm)); vec3 obN=texture(tOn,vec3(vUvO,cm)).rgb; diffuseColor.rgb=obC.rgb;`)
      .replace('#include <color_fragment>', `diffuseColor.rgb*=vColor.rgb; float som=vTin.g;
 float cort=0.; if(vao>.5){ float id=fract(vTin.r*7.13+vTin.a*5.7), ld=id<.5?vUvO.x:1.-vUvO.x, lg=.16+.34*fract(id*17.3); cort=step(.38,fract(id*9.7))*smoothstep(lg+.02,lg-.02,ld+.05*(1.-vUvO.y)); diffuseColor.rgb=mix(vec3(.013,.011,.010)*(.4+.9*vUvO.y),mix(vec3(.42,.37,.29),vec3(.34,.16,.11),step(.7,fract(id*23.1)))*(.45+.55*sin(ld*70.+sin(vUvO.y*5.)*1.5)*.5+.25)*(.35+.5*vUvO.y),cort); obN=vec3(.5,.5,.95); }
 ${LEVE ? '' : `else { vec3 pm=vMundo; vec4 r1=texture2D(uRuido,vec2(pm.x+pm.z*.7,pm.y*.8-pm.z*.3)*.071), r2=texture2D(uRuido,vec2(pm.x-pm.z*.6,pm.y+pm.z*.2)*.31);
  if(cm<.5&&vCam.z>.3){ // a pintura descasca e o tijolo aparece; a água da chuva escorre
   float n=r1.r*.62+r2.g*.38+(1.-som)*.16+(vCam.w-.5)*.17+(vTin.a-.5)*.04, q=smoothstep(.690,.712,n); vec4 rr=texture2D(uRuido,vec2(vUvO.x*.9,vUvO.y*.07)); float esc=smoothstep(.45,.85,rr.r)*(1.-som)*1.25;
   diffuseColor.rgb*=(1.-.42*esc)*mix(.90,1.06,r2.r); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.84,.66),smoothstep(.55,.8,r1.g)*(1.-som)*1.3);
   if(q>.01){ vec4 g=texture(tOc,vec3(vUvO*1.12,1.)); vec3 gn=texture(tOn,vec3(vUvO*1.12,1.)).rgb; float gt=smoothstep(.20,.42,g.r-g.b*1.25+.10); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.36,.31,.24)*(.5+g.g),g.rgb*1.1,gt)*som,q); obN=mix(obN,gn,q); } float bo=smoothstep(.675,.690,n)*(1.-q); diffuseColor.rgb*=1.-.30*bo; }
  else if(abs(cm-5.)<.5){ diffuseColor.rgb*=mix(vec3(.72,.70,.70),vec3(1.12,1.05,1.),r1.r); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.088,.058),smoothstep(.56,.80,r1.g*.7+r2.r*.3)*.62); }
  else if(cm>9.5){ diffuseColor.rgb*=mix(.80,1.10,r1.r); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.68,.52),smoothstep(.52,.80,r1.b*.7+r2.g*.3)*.55); } }`}`)
      .replace('#include <roughnessmap_fragment>', C.roughnessmap_fragment.replace('float roughnessFactor = roughness;', 'float roughnessFactor=vao>.5?.95:clamp(obN.z*(vCam.y>.1?1.:1.05),.12,1.);')).replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vCam.y;' + CHUVA_MOLHA)
      .replace('#include <normal_fragment_maps>', `if(vao<.5){ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vUvO), s1=dFdy(vUvO); vec3 a=cross(q1,normal), b=cross(normal,q0); vec3 tt=a*s0.x+b*s1.x, bb=a*s0.y+b*s1.y; float dt=max(dot(tt,tt),dot(bb,bb)); float sc=dt==0.?0.:inversesqrt(dt); vec2 nx=obN.xy*2.-1.; vec3 nn=vec3(nx.x,-nx.y,sqrt(max(1.-dot(nx,nx),.05))); normal=normalize(tt*sc*nn.x+bb*sc*nn.y+normal*nn.z); }`)
      .replace('#include <emissivemap_fragment>', `if(vao>.5&&uNo>0.){ float id=fract(vTin.r*7.13+vTin.a*5.7), ac=step(.42,id), tr=.95+.05*sin(uT*6.+id*40.)*sin(uT*3.7+id*17.); vec2 q=vUvO-vec2(.5,.45); totalEmissiveRadiance+=uNo*ac*vec3(1.,.50,.16)*(.30+1.35*exp(-dot(q,q)*5.))*tr*mix(1.9,.55,cort); }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=vao>.5?0.:min(1.,dot(diffuseColor.rgb,vec3(1.6))+.25);'); });
  return m;
}

// ---------------------------------------------------------------- o lote: muitas casas num desenho só, cada uma com a versão certa para a distância
const LONGE = { leve: [9, 60], media: [30, 95], alta: [48, 140], ultra: [80, 220] }[Q.nome], LOTES = [], _c = V3();
export class Lote {
  constructor(nome, pano = false) { this.nome = nome; this.L = []; this.i = 0; this.pano = pano; }
  /** cor = [r, g, b] da parede, folha = número da cor das portas; some = distância em que deixa de aparecer */
  poe(nome, M, { cor = [1, 1, 1], folha = 0, gasto = 1, some = 0, puxa = 1 } = {}) { if (!GEO[nome]) throw new Error('peça da cidade ' + nome); const o = { nome, M, cor, folha: folha + 8 * gasto, some, puxa, nv: 2 }; this.L.push(o); return o; }
  fecha(pai) {
    const T = {}, tipos = [...new Set(this.L.map((o) => o.nome))]; let nv = 0, ni = 0; for (const t of tipos) for (const g of GEO[t]) if (g) { nv += g.attributes.position.count; ni += g.index.count; }
    const B = this.B = new THREE.BatchedMesh(this.L.length, nv, ni, materialCidade()); B.name = this.nome; for (const t of tipos) { const G = GEO[t].map((g) => (g ? B.addGeometry(g) : -1)); T[t] = [0, 1, 2].map((k) => G[k] >= 0 ? G[k] : G.find((x) => x >= 0)); }
    for (const o of this.L) { const g = GEO[o.nome].find((x) => x); if (!g.boundingSphere) g.computeBoundingSphere(); o.T = T[o.nome]; o.c = g.boundingSphere.center.clone().applyMatrix4(o.M); o.r = g.boundingSphere.radius * o.M.getMaxScaleOnAxis(); o.id = B.addInstance(o.T[2]); B.setMatrixAt(o.id, o.M); const [r, gg, b] = o.cor, f = o.folha / 255; B.setColorAt(o.id, { isColor: true, r, g: gg, b, toArray(a, i) { a[i] = r; a[i + 1] = gg; a[i + 2] = b; a[i + 3] = f; return a; } }); }
    sombreia(B, true, true, !this.pano); if (this.pano && !LEVE) B.customDepthMaterial = materialSombra(); B.matrixAutoUpdate = false; B.frustumCulled = false; medeLote(B); if (MAGRO) for (const a of [...Object.values(B.geometry.attributes), B.geometry.index]) a.onUpload(largaCopia); pai.add(B); LOTES.push(this); return this;
  }
  atualiza(cp, tudo) { const n = this.L.length, m = tudo ? n : max(6, n >> 3); for (let e = 0; e < m; e++) { const o = this.L[this.i = (this.i + 1) % n], d = (o.c.distanceTo(cp) - o.r) * o.puxa, h = 1.04, k = d < LONGE[0] * (o.nv < 1 ? h : 1) ? 0 : d < LONGE[1] * (o.nv < 2 ? h : 1) ? 1 : 2; if (k !== o.nv) { o.nv = k; this.B.setGeometryIdAt(o.id, o.T[k]); } if (o.some) { const v = d < o.some; if (v !== (o.v !== false)) { o.v = v; this.B.setVisibleAt(o.id, v); } } } }
}
let _p0 = V3(1e9, 0, 0); const BOTES = [], PAS = [], _mb = new THREE.Matrix4(), _mc = new THREE.Matrix4();
/** as pás do moinho giram com o vento */
function giraPas(cp) { const dt = min(.1, max(0, U.uT.value - tPas)); tPas = U.uT.value; for (const m of PAS) { const v = .32 + .5 * U.uVento.value.z; m.a -= dt * v; m.W.B.setMatrixAt(m.o.id, _mb.copy(matriz(m.p.x, m.p.y, m.p.z, m.ry, 1, -.10)).multiply(_mc.makeRotationZ(m.a))); } }
let tPas = 0;
/** os botes amarrados sobem e descem com o mar */
function balanca(cp) { for (const b of BOTES) { if (hypot(b.x - cp.x, b.z - cp.z) > 140) continue; const s = sin(b.ry), c = cos(b.ry), h = (a, d) => alturaMar(b.x + a * c + d * s, b.z - a * s + d * c), f = h(0, 1.6), t = h(0, -1.6), e = h(-.6, 0), q = h(.6, 0), k = .12; b.y += ((f + t + e + q) / 4 - .16 - b.y) * k; b.rx += (Math.atan2(t - f, 3.2) - b.rx) * k; b.rz += (Math.atan2(q - e, 1.2) * .6 - b.rz) * k; b.L.B.setMatrixAt(b.o.id, matriz(b.x, b.y, b.z, b.ry, 1, b.rx, b.rz)); } }
/** a balança grande do porto (o ver-o-peso): a travessa balança no eixo e os pratos ficam sempre em pé. a: inclinação de agora (positiva = o prato da carga no alto); eq: para onde ela vai; quem põe carga nela é comercio.js */
export const BALANCA = { L: null, o: [], p: V3(), ry: 0, a: .15, va: 0, eq: .15, t: 0, /** onde fica o meio da tábua do prato da carga */ prato: new THREE.Matrix4(), visto: false };
const MEIA = .95, PRATO = 1.86, _me = new THREE.Matrix4(), _md = new THREE.Matrix4(); // iguais em ferramentas/cid_rua.py
function mexeBalanca(cp) {
  const b = BALANCA, t = U.uT.value, dt = min(.05, max(0, t - b.t)); b.t = t; if (hypot(b.p.x - cp.x, b.p.z - cp.z) > 95 && b.visto) return; b.visto = true; for (let k = 0; k < 2; k++) { const h = dt / 2; b.va += ((b.eq + sin(t * .9) * .003 - b.a) * 8.5 - b.va * 1.05) * h; b.a += b.va * h; } if (abs(b.a) > .17) { b.a = .17 * Math.sign(b.a); b.va *= -.3; }
  const B = b.L.B, W = _mb.makeRotationY(b.ry).setPosition(b.p), c = Math.cos(b.a), s = sin(b.a), g = max(-.09, min(.09, b.va * .11)); B.setMatrixAt(b.o[0].id, _me.multiplyMatrices(W, _mc.makeRotationZ(b.a)));
  for (const l of [1, -1]) { _md.makeRotationZ(-g).setPosition(l * MEIA * c + .078 * s, l * MEIA * s - .078 * c, 0); _me.multiplyMatrices(W, _md); if (l > 0) { B.setMatrixAt(b.o[1].id, _me); b.prato.copy(_me).multiply(_mc.makeTranslation(0, .023 - PRATO, 0)); } else { B.setMatrixAt(b.o[2].id, _me); B.setMatrixAt(b.o[3].id, _me); } }
}
/** quando a ilha vira paisagem, vista do mar, as mesmas casas (na versão mais simples) vão junto com ela */
const FORA = V3(1e6, 0, 0); let LCASA = null, deLonge = false, FIXOS = [];
function aoLonge() { const q = LCASA && LCASA.q; if (!q || !q.lo) return; const lg = !LCASA.g.visible; if (lg === deLonge) return; deLonge = lg; CURVA.value = lg ? 1.1e-6 : 0; for (const l of FIXOS) { if (lg) l.atualiza(FORA, true); (lg ? q.lo : LCASA.g).add(l.B); l.B.castShadow = !lg; l.B.updateMatrixWorld(true); } }
export function atualizaCidade(cp) { NOITE.value = HORA.luz; aoLonge(); atualizaChafariz(cp, LUGAR.aqui); if (BOTES.length && (!LUGAR.aqui || LUGAR.aqui.casa)) balanca(cp); if (PAS.length) giraPas(cp); if (BALANCA.L && (!LUGAR.aqui || LUGAR.aqui.casa)) mexeBalanca(cp); if (!LOTES.length || LUGAR.aqui && !LUGAR.aqui.casa) return; const tudo = _p0.distanceTo(cp) > 25; _p0.copy(cp); for (const l of LOTES) l.atualiza(cp, tudo); }

// ---------------------------------------------------------------- levantar a cidade
export const CASAS = [], APOIOS = [], PONTOS = {}; // PONTOS: lugares marcados nas peças (guarda, luz, mirante, cela...) já no mundo
const _w = V3(), _q = V3();
/** guarda as beiradas da peça (para escalar) no lugar do mundo */
function apoia(nome, M) { const A = PECAS[nome] && PECAS[nome].ap; if (!A) return; const nm = new THREE.Matrix3().setFromMatrix4(M); for (const a of A) { _w.set(a[0], a[1], a[2]).applyMatrix4(M); const x = _w.x, y = _w.y, z = _w.z; _w.set(a[3], a[4], a[5]).applyMatrix4(M); _q.set(a[6], 0, a[7]).applyMatrix3(nm); APOIOS.push([x, y, z, _w.x, _w.y, _w.z, _q.x, _q.z, a[8]]); } }
function bate(nome, M, tipo = 0) { if (!COL[nome]) return; const m = new THREE.Mesh(COL[nome].geometry); m.matrixAutoUpdate = false; m.matrixWorld.copy(M).multiply(COL[nome].matrixWorld); const g = geoMundo(m); g.userData.tipo = tipo; partes.push(g); }
/** os pontos marcados na peça vão para o mundo: [V3, giro] */
function marca(nome, M, ry) { const P = PECAS[nome]; for (const k in P) if (k !== 'ap' && k !== 'em') for (const p of P[k]) (PONTOS[k] = PONTOS[k] || []).push({ p: V3(p[0], p[1], p[2]).applyMatrix4(M), ry: ry + (p[3] || 0), de: nome }); }
export function montaCidade(l = LUGAR.monta, bandeiraDe) {
  const r = sorteio(1717), L = new Lote('cidade'), ult = {}; let n = 0; for (const k in PONTOS) delete PONTOS[k]; for (const k in LUGARES) delete LUGARES[k]; CASAS.length = APOIOS.length = BOTES.length = PAS.length = 0; BALANCA.L = null;
  for (const [t, x, z, ry, w, d, h, y, te, b] of PLANTA.casas) {
    const k = n++, nome = RUA.nomes[k], P = PAREDES[b] || PAREDES.meio; if (!GEO[nome]) continue; let c = floor(r() * P.length); if (c === ult.c) c = (c + 1 + floor(r() * (P.length - 1))) % P.length; ult.c = c; let f = floor(r() * 8); if (f === ult.f) f = (f + 3) % 8; ult.f = f;
    const M = matriz(x, y + .02, z, ry * PI / 180), F = FIXAS[t], cor = linear(F ? F[0] : P[c]).map((v) => v * (F ? 1 : .94 + r() * .1)); if (F) f = F[1]; L.poe(nome, M, { cor, folha: f, gasto: F && t !== 'armazem' ? 0 : b === 'rico' ? 1 : b === 'meio' ? 1 + (r() < .4) : 2 + (r() < .5) }); for (const p of (PECAS[nome].sino || [])) L.poe('sino', new THREE.Matrix4().multiplyMatrices(M, matriz(...p, t === 'igreja' ? .5 : 0, t === 'igreja' ? 1.25 : .9))); bate(nome, M, /^(taipa|madeira)/.test(t) ? 0 : 1); apoia(nome, M); marca(nome, M, ry * PI / 180); CASAS.push({ k, t, nome, x, z, ry: ry * PI / 180, w, d, h, y: y + .02, te, b, M });
  }
  L.fecha(l.g); LCASA = l; deLonge = false; FIXOS = [L];
  const W = new Lote('cerca'); FIXOS.push(W); for (const nome in PECAS) { const e = PECAS[nome].em; if (!e) continue; const [x, y, z, ry = 0] = e[0], M = matriz(x, y, z, ry); W.poe(nome, M); bate(nome, M, /^pier/.test(nome) ? 0 : 1); apoia(nome, M); marca(nome, M, ry); }
  for (const q of PONTOS.cela_porta || []) { const M = matriz(q.p.x, q.p.y, q.p.z, q.ry - PI / 2); W.poe('cela_porta', M, { some: 60 }); bate('cela_porta', M, 2); }
  coisas(l, bandeiraDe); arrumaRua(l, W); W.fecha(l.g); for (const g of [GEO, COL]) for (const k in g) delete g[k];
  if (RUA.fora) { const K = RUA.fora.capim.map((P) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of P) { a = min(a, x); b = max(b, x); c = min(c, z); d = max(d, z); } return [a, b, c, d, P]; }); (l.limpos || (l.limpos = [])).push((x, z) => { if (x < -192 || x > -84) return false; for (const [a, b, c, d, P] of K) if (x > a && x < b && z > c && z < d && dentro(P, x, z)) return true; return false; }); }
  (l.limpos || (l.limpos = [])).push((x, z) => dentro(PLANTA.forte, x, z) && !dentro(PLANTA.patio, x, z)); (l.limpos || (l.limpos = [])).push((x, z) => { for (const c of CASAS) { const a = x - c.x, b = z - c.z, s = sin(c.ry), k = cos(c.ry); if (abs(a * k - b * s) < c.w / 2 + .25 && abs(a * s + b * k) < c.d / 2 + .25) return true; } return false; });
}

/** canhões, bandeiras e o que mais fica solto pela cidade */
function coisas(l, bandeiraDe) {
  const r = sorteio(1720), c = new Monte('cidade_coisas');
  for (const q of PONTOS.canhao || []) { const M = matriz(q.p.x, q.p.y, q.p.z, q.ry, 1.12); c.poe('canhao_carro', M); c.poe('canhao_tubo', M); }
  for (const q of PONTOS.mastro || []) { const e = q.de === 'menagem' ? 1.5 : .85; c.poe('mastro', matriz(q.p.x, q.p.y - .2, q.p.z, 0, e), { some: 900 }); const m = new THREE.Mesh(OBJ.bandeira.geo[0], null); bandeiraDe({ band: m }, 'marinha'); m.position.set(q.p.x, q.p.y + 6.6 * e, q.p.z); m.scale.setScalar(e * 2.0); m.rotation.y = -Math.atan2(U.uVento.value.y, U.uVento.value.x); sombreia(m, false, true, false); l.g.add(m); }
  velas(); c.fecha(l.g);
}
/** a igreja por dentro: velas do altar, tocheiros, coroas de velas e a lâmpada vermelha que nunca se apaga */
function velas() {
  const C = [1, .62, .26], k = (PONTOS.altar || [])[0]; if (!k) return; const s = sin(k.ry), q = cos(k.ry), em = (x, y, z) => new THREE.Vector3(k.p.x + x * q + z * s, k.p.y + y, k.p.z - x * s + z * q), sala = [k.p.x - 7.2, k.p.x + 7.2, k.p.z - 4.8, k.p.z + 21];
  for (const v of PONTOS.vela || []) luz({ p: v.p.clone(), cor: C, raio: 1, forca: 2.2, brilho: .55, trem: .5, so: 1, ate: 45 });
  for (const v of PONTOS.coroa || []) { luz({ p: v.p.clone(), cor: C, raio: 12, forca: noite(7, 11), brilho: 0, trem: .12, sala }); for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8 + v.ry; luz({ p: new THREE.Vector3(v.p.x + .92 * cos(a), v.p.y - .08, v.p.z - .92 * sin(a)), cor: C, raio: 1, forca: 1.8, brilho: .5, trem: .5, so: 1, ate: 45 }); } }
  luz({ p: em(0, 2.6, -1.0), cor: C, raio: 11, forca: noite(9, 13), brilho: 0, trem: .15, sala }); for (const v of PONTOS.lampada_altar || []) luz({ p: v.p.clone(), cor: [1, .13, .05], raio: 2.5, forca: 2.4, brilho: .7, trem: .3, sala, ate: 60 });
}

/** lugares que o povo usa: barracas, bancos, poços, fornos... LUGARES.banca = [{ p, ry, tem }] */
export const LUGARES = {};
const CHEIO = { barril: .82, barrilb: .82, caixote1: 1, caixote2: 1, caixote2a: 1, mesa: 1, bau: 1, canhao_carro: .9 }, SOZINHAS = new Set(['poco', 'galinheiro', 'chiqueiro', 'feno', 'cocho']), DE_PERTO = new Set(['coco', 'bananas', 'garrafa_a', 'garrafa_b', 'concha_g', 'estrela', 'vieira_a', 'pote1', 'balde', 'cesto']);
/** as coisas da rua, no lugar que ferramentas/cid_arruma.py escolheu */
/** a taverna do porto por dentro: mesas com tamboretes, garrafas e tigelas, prateleiras cheias atrás do balcão e barris */
function mobiliaTaverna(c, miudo) {
  const T = (PONTOS.taberneiro || [])[0]; if (!T) return; let g = 1716; const r = () => (g = (g * 16807) % 2147483647) / 2147483647, alto = (n) => OBJ[n].geo[0].boundingBox.max.y, s = sin(T.ry), o = cos(T.ry), dentro = (x, z) => { const a = x + 3.2, b = z + 3; return [T.p.x + a * o + b * s, T.p.z - a * s + b * o]; }, L = LUGARES.tamborete = [], y0 = T.p.y, garrafa = () => (r() < .5 ? 'garrafa_a' : 'garrafa_b');
  (PONTOS.mesa || []).filter((q) => q.de === 'estalagem').forEach((q, i) => {
    const { x, y, z } = q.p, a = T.ry + [.12, -.16, .10, PI / 2 + .08, -.10][i % 5], S = sin(a), C = cos(a), em = (u, v) => [x + u * C + v * S, z - u * S + v * C], yt = y + alto('mesa') * 1.1; c.poe('mesa', matriz(x, y, z, a, 1.1)); caixa(1.20, alto('mesa') * 1.1, .76, x, y + alto('mesa') * .55, z, a);
    for (const [u, v] of [[-.36, .74], [.36, .78], [-.34, -.78], [.38, -.74]]) { if (i === 3 && u > 0 && v > 0) continue; const [X, Z] = em(u + (r() - .5) * .08, v), e = 1.08; c.poe('banco', matriz(X, y, Z, r() * 6.28, e)); L.push({ p: V3(X, y, Z), dir: a + (v > 0 ? PI : 0), h: alto('banco') * e, mesa: i }); }
    for (let k = 0; k < 2 + (r() * 2 | 0); k++) { const [X, Z] = em((r() - .5) * .8, (r() - .5) * .30); miudo.poe(garrafa(), matriz(X, yt, Z, r() * 6.28, 1.05)); } { const [X, Z] = em(.18 - .4 * (i % 2), .12); c.poe('tigela', matriz(X, yt, Z, r() * 6.28, .8)); }
  });
  for (const h of [1.225, 1.825, 2.425]) for (let k = 0; k < 17; k++) if (r() < .88) { const [X, Z] = dentro(-5.86 + k * .325 + (r() - .5) * .08, -4.70 + (r() - .5) * .08); miudo.poe(garrafa(), matriz(X, y0 + h, Z, r() * 6.28, 1 + r() * .22)); }
  for (const [x, z, n] of [[-5.2, -1.62, 'tigela'], [-4.5, -1.7, 'garrafa_a'], [-4.3, -1.52, 'garrafa_b'], [-1.9, -1.66, 'tigela'], [-1.2, -1.72, 'garrafa_b']]) { const [X, Z] = dentro(x, z); (n === 'tigela' ? c : miudo).poe(n, matriz(X, y0 + 1.07, Z, r() * 6.28, n === 'tigela' ? .85 : 1.1)); }
  for (const [x, z] of [[.55, -4.35], [1.42, -4.42], [-5.45, -3.85]]) { const [X, Z] = dentro(x, z); c.poe('barrilb', matriz(X, y0, Z, r() * 6.28, 1.05)); caixa(.70, .95, .70, X, y0 + .47, Z, T.ry); }
  for (const q of PONTOS.fogo || []) if (q.de === 'estalagem') { fogueira(q.p.x, q.p.y - .02, q.p.z, .70); luz({ p: V3(q.p.x + s * .55, q.p.y + .62, q.p.z + o * .55), cor: [1, .46, .15], raio: 8, forca: () => 7, brilho: 0, trem: .5 }); }
}
function arrumaRua(l, W) {
  const L = new Lote('rua', true), c = new Monte('cidade_rua'), miudo = new Monte('cidade_miudo', { some: LEVE ? 22 : 45, sombra: [true, false, false] }), v = V3(), lado = V3();
  for (const [n, x, z, ry, dy, e, ab, k = {}] of RUA.coisas) {
    const y = ab === 1 ? dy : ab === 2 ? 0 : chao(x, z) + dy, inc = k.inc || [0, 0], M = matriz(x, y, z, ry, k.escx ? [k.escx * e, e, e] : e, inc[0], inc[1]), tipo = n.replace(/\d+$/, ''); (LUGARES[tipo] = LUGARES[tipo] || []).push({ p: V3(x, y, z), ry, tem: k.oficio, nome: n });
    if (n === 'luz_parede' || n === 'luz_teto') { const s = sin(ry), q = cos(ry); L.poe(n === 'luz_teto' ? 'corrente' : 'braco', M, { some: 60 }); lampiao(c, x, y, z, { ry, forca: k.dentro ? 9 : 7, raio: k.dentro ? 10 : 9, esc: .98, dia: k.dentro ? 3.2 : .05 }); continue; }
    if (/^(taipa|madeira|terrea|quartel|moinho|farolete|molhe|trapiche)/.test(n)) { W.poe(n, M, { cor: k.cor ? linear(k.cor) : [1, 1, 1], folha: k.folha || 0, gasto: /^(taipa|madeira)/.test(n) ? 3 : 1 }); bate(n, M, /^(taipa|madeira|trapiche)/.test(n) ? 0 : 1); apoia(n, M); marca(n, M, ry); if (n === 'farolete') { const p = PONTOS.luz[PONTOS.luz.length - 1].p; luz({ p, cor: [1, .62, .26], raio: 30, forca: noite(0, 26), brilho: 1.7, trem: .3 }); } continue; }
    if (GEO[n]) { const cor = k.cor ? linear(k.cor) : [1, 1, 1], o = L.poe(n, M, { cor, gasto: 1, folha: 1, puxa: 1.6, some: /^(placa|toldo|saco|pote|vaso|banco|lenha|frutas|paes|peixes|tecidos|estaca|escadinha|bebedouro)/.test(n) ? (LEVE ? 60 : 170) : 0 }); if (n === 'balanca_pe') { const q = PECAS[n].fiel[0]; Object.assign(BALANCA, { L, o: ['balanca_trave', 'balanca_prato', 'balanca_prato', 'balanca_pesos'].map((k) => L.poe(k, matriz(x, y + q[1], z, ry), { gasto: 1, folha: 1, puxa: 1.6 })), p: V3(q[0], q[1], q[2]).applyMatrix4(M), ry, visto: false }); } if (ab === 2) BOTES.push({ L, o, x, z, ry, y: 0, rx: 0, rz: 0 }); else { bate(n, M, /^(chafariz|cruzeiro|banco_pedra|bebedouro|quartel|forno)/.test(n) ? 1 : 0); apoia(n, M); marca(n, M, ry); } continue; }
    if (SOZINHAS.has(n)) { poePeca(c, n, x, y, z, ry, e); continue; }
    (DE_PERTO.has(n) ? miudo : c).poe(n, M); if (n === 'poste_lamp') { c.poe('poste_lamp_c', M); poeTronco(x, z, .09, y + 3); lampiao(c, x + cos(ry) * .56, y + 1.80, z - sin(ry) * .56, { ry, forca: 9, raio: 12 }); }
    if (CHEIO[n]) { const b = OBJ[n].geo[0].boundingBox, f = CHEIO[n] * e; b.getSize(lado); v.addVectors(b.min, b.max).multiplyScalar(.5).applyMatrix4(M); caixa(lado.x * f, lado.y * e, lado.z * f, v.x, v.y, v.z, ry); }
  }
  for (const q of PONTOS.pas || []) PAS.push({ o: W.poe('pas_moinho', matriz(q.p.x, q.p.y, q.p.z, q.ry)), W, p: q.p, ry: q.ry, a: 0 });
  mobiliaTaverna(c, miudo); L.fecha(l.g); c.fecha(l.g); miudo.fecha(l.g);
  for (const q of PONTOS.agua || []) if (q.de === 'chafariz') poeAgua(l, { p: q.p, ry: q.ry, bicas: (PONTOS.bica || []).filter((b) => b.de === 'chafariz').map((b) => b.p) });
}
