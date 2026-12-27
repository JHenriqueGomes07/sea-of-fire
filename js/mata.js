// Mata: coqueiros, árvores, arbustos, samambaias, bananeiras e capim. Vento, luz atravessando as folhas e níveis de detalhe.
import { THREE, U, Q, SOL, cena, camera, textura, modelo, remenda, base } from './nucleo.js';
import { chao, mata, chegada, inclinacao, sorteio, ACAMP, CASA, doce, limpo } from './mundo.js';
import { alturaSolida, poeTronco } from './fisica.js';
import { naVila } from './vila.js';
import { naCidade, RUA } from './cidade.js';
const VENTO = /* glsl */`
#include <begin_vertex>
{
#ifdef USE_INSTANCING
  mat4 im=instanceMatrix;
#else
  mat4 im=mat4(1.);
#endif
  vec3 ib=(modelMatrix*im*vec4(0.,0.,0.,1.)).xyz; float es2=max(dot(im[0].xyz,im[0].xyz),1e-4), es=sqrt(es2); vec2 wd=uVento.xy; float raj=smoothstep(.28,.78,textureLod(uRuido,ib.xz*.0045-wd*uT*.030,0.).r)*uVento.z, fs=dot(ib.xz,vec2(.73,.57)); vec3 ds=vec3(0.); float w=color.a;
#if TIPO==0
  float k=position.y/10.; k*=k; ds.xz+=wd*k*(.08+.40*raj+.09*sin(uT*1.1+fs)); 
  #ifndef TRONCO
   float ph=floor(atan(position.z,position.x)*2.6)*1.7+fs; float w2=w*w; ds.y+=(sin(uT*1.8+ph)*.15+sin(uT*3.6+ph*1.7)*.06)*w2*(.35+raj); ds.xz+=vec2(sin(uT*2.2+ph*1.3),cos(uT*1.9+ph))*.09*w2*(.3+raj)+wd*w2*.42*raj; ds+=normal*sin(uT*8.5+position.x*9.+position.z*7.+fs)*.013*w*(.25+raj);
  #endif
#elif TIPO==1
  float k=position.y/8.; k=k*k/(1.+.35*k*k); ds.xz+=wd*k*(.05+.22*raj+.05*sin(uT*1.4+fs));
  #ifndef TRONCO
   float ph=dot(position,vec3(1.7,2.3,1.9))+fs; ds+=vec3(sin(uT*2.3+ph),cos(uT*2.9+ph)*.6,sin(uT*1.9+ph*1.3))*.045*(.3+raj)+normal*sin(uT*6.5+ph*5.)*.012*raj;
  #endif
#elif TIPO==2
  float al=position.y*es; ds.xz+=wd*w*w*al*(.06+.26*raj)+vec2(sin(uT*2.7+fs+position.x*4.),cos(uT*2.3+fs+position.z*4.))*w*al*.05*(.4+raj); ds.y-=w*w*al*.05*raj; vec2 dj=ib.xz+(mat3(im)*position).xz*.6-uJog.xz; float dd=length(dj); float em=smoothstep(.95,.15,dd)*w*step(abs(ib.y-uJog.y),1.6); ds.xz+=dj/max(dd,.05)*em*.42; ds.y-=em*.22*al;
#elif TIPO==4
  ds.y+=uMare+.010*sin(uT*.8+fs*3.+position.x*2.5); ds.xz+=vec2(sin(uT*.31+fs),cos(uT*.27+fs*1.3))*.05;
#else
  float ph=fs+position.y*2.4; ds.xz+=vec2(sin(uT*.85+ph),cos(uT*.7+ph*1.2))*w*w*.20+wd*sin(uT*.42+fs*.3)*w*w*.24;
#endif
  transformed+=(vec4(ds,0.)*im).xyz/es2;
#ifndef SO_SOMBRA
  float hs=fract(sin(dot(ib.xz,vec2(12.9898,78.233)))*43758.5453); vTin=mix(vec3(.80,.90,.78),vec3(1.14,1.08,.90),hs)*mix(.88,1.10,fract(hs*7.13)); vPeso=w;
#endif
}`;
const PARS = 'uniform float uT; uniform vec4 uVento,uJog; uniform sampler2D uRuido;\n#if TIPO==4\nuniform float uMare;\n#endif\n';
export function materialFolha(nome, tipo, { map, alphaMap, normalMap = null, tronco = false, transluz = .55, rug = .62, corMul = 1, tam = 512, metal = 0, reforco = .20 }) {
  const def = `#define TIPO ${tipo}\n` + (tronco ? '#define TRONCO\n' : '');
  const m = new THREE.MeshStandardMaterial({ map, alphaMap: alphaMap || null, normalMap, roughness: rug, metalness: metal, vertexColors: true, side: tronco ? THREE.FrontSide : THREE.DoubleSide, alphaTest: alphaMap ? .42 : 0, alphaToCoverage: !!alphaMap && Q.msaa > 0 });
  remenda(m, `folha_${nome}_${tipo}`, (s) => {
    s.vertexShader = def + s.vertexShader.replace('#include <common>', '#include <common>\n' + PARS + 'varying vec3 vTin; varying float vPeso;').replace('#include <begin_vertex>', VENTO);
    let f = def + (tronco ? '' : `#define TRANSLUZ ${transluz.toFixed(2)}\n`) + s.fragmentShader; f = f.replace('#include <common>', '#include <common>\nvarying vec3 vTin; varying float vPeso;').replace('#include <color_fragment>', `diffuseColor.rgb*=vColor.rgb*vTin*${corMul.toFixed(3)};`);
    if (alphaMap) f = f.replace('#include <alphamap_fragment>', `{ float al=texture2D(alphaMap,vAlphaMapUv).g; vec2 px=max(abs(dFdx(vAlphaMapUv)),abs(dFdy(vAlphaMapUv)))*${tam.toFixed(1)}; al*=1.+max(0.,log2(max(px.x,px.y)))*${reforco.toFixed(2)}; diffuseColor.a*=min(al,1.); }`);
    if (!tronco) f = f.replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=.16*vColor.g; reflectedLight.directSpecular*=.55;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
    s.fragmentShader = f; });
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: alphaMap || null, alphaTest: alphaMap ? .42 : 0, side: THREE.DoubleSide }); d.vertexColors = true;
  remenda(d, `sombra_${nome}_${tipo}`, (s) => { s.vertexShader = def + '#define SO_SOMBRA\n' + s.vertexShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <begin_vertex>', VENTO); });
  m.userData.sombra = d; Object.assign(m.userData, { cor: corMul, tronco }); return m;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _f = new THREE.Frustum(), _pv = new THREE.Matrix4(), _es = new THREE.Sphere();
export const especies = [], ESP = {}; /** grossura do tronco (m) das árvores novas */ export const TRONCO = { flam: .40, ceiba: 1.05, mangue: .55, pinho: .30, vento: .34, seca: .30, figo: .80, bambu: .85 }; const VAZIA = [];
/** de longe, as árvores grandes viram figuras planas (longe.js): até esta distância (m) elas são de verdade */
export const ARV_PERTO = { leve: 150, media: 240, alta: 380, ultra: 560 }[Q.nome];
/** muitas cópias de uma planta, escolhendo o nível de detalhe pela distância. A lista de cópias troca quando o navio troca de ilha */
export class Especie {
  constructor(nome, partes, { d0 = 24, d1 = 90, raio = 1, cy = .5, sombra = [1, 0], procSombra = false, arvore = false }) { Object.assign(this, { nome, partes, d0, d1, raio, cy, sombra, procSombra, arvore }); this.lista = []; this.cap = 0; this.mal = [[], []]; this.som = []; this.med = []; especies.push(this); ESP[nome] = this; }
  poe(x, y, z, esc, ry, rx = 0, rz = 0) { this.lista.push(muda(x, y, z, esc, ry, rx, rz)); }
  prepara(cn = cena) { this.cn = cn; this.usa(this.lista); }
  /** passa a mostrar esta lista de cópias */
  usa(L) {
    this.lista = L; const n = L.length; if (n > this.cap) this.cresce(n); for (const im of this.som) { for (let i = 0; i < n; i++) im.setMatrixAt(i, L[i].m); im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; } if (!n) for (const M of this.mal) for (const im of M) { im.count = 0; im.visible = false; }
  }
  cresce(n) {
    const cn = this.cn || cena; for (const im of [...this.mal[0], ...this.mal[1], ...this.som, ...this.med]) { cn.remove(im); im.dispose(); } this.mal = [[], []]; this.som = []; this.med = []; this.cap = n = this.cap ? Math.ceil(n * 1.15) : n; const cria = (g, mt, cap) => { const im = new THREE.InstancedMesh(g, mt, cap); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.customDepthMaterial = mt.userData.sombra; im.receiveShadow = true; im.count = 0; cn.add(im); return im; };
    for (const p of this.partes) for (let l = 0; l < 2; l++) if (p.geo[l]) { const im = cria(p.geo[l], p.mat, n); const s0 = l === 0 && this.sombra[0], s1 = this.sombra[1]; im.castShadow = !!(s0 || s1); if (s0) im.layers.enable(1); if (s1) im.layers.enable(2); im.name = this.nome + '_' + l; this.mal[l].push(im); }
    if (this.procSombra) for (const p of this.partes) for (const c of [2, 3]) { const im = cria(p.geo[1] || p.geo[0], p.mat, n); im.castShadow = true; im.layers.set(c); im.name = this.nome + '_s' + c; (c === 3 ? this.som : this.med).push(im); }
  }
  /** só as árvores que cabem na sombra do meio (a que é redesenhada toda hora) */
  meio() { const r = SOL.raios[1] + 14; let c = 0; for (const o of this.lista) { const x = o.x - mC.x, y = o.y + 4 - mC.y, z = o.z - mC.z; if (Math.abs(x * mX.x + y * mX.y + z * mX.z) > r || Math.abs(x * mY.x + y * mY.y + z * mY.z) > r) continue; for (const im of this.med) o.m.toArray(im.instanceMatrix.array, c * 16); c++; } for (const im of this.med) { im.count = c; im.visible = c > 0; im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, c * 16); im.instanceMatrix.needsUpdate = true; } }
  atualiza(cp, k0, k) {
    if (!this.lista.length) return; const c = [0, 0], d0 = this.d0 * k0, d1 = this.d1 * k, L = this.lista, M = this.mal, dA = this.arvore ? ARV_PERTO * ARV_PERTO : 1e12;
    for (let i = 0; i < L.length; i++) { const o = L[i], dx = o.x - cp.x, dy = o.y - cp.y, dz = o.z - cp.z, dd = dx * dx + dy * dy + dz * dz; if (dd > dA) continue; const d = Math.sqrt(dd) / Math.max(.6, Math.sqrt(o.esc)); if (d > d1) continue; if (d > 15) { _es.center.set(o.x, o.y + this.cy * o.esc, o.z); _es.radius = this.raio * o.esc * 1.25 + 1; if (!_f.intersectsSphere(_es)) continue; } const l = d < d0 && M[0].length ? 0 : (M[1].length ? 1 : 0); for (const im of M[l]) o.m.toArray(im.instanceMatrix.array, c[l] * 16); c[l]++; }
    for (let l = 0; l < 2; l++) for (const im of M[l]) { im.count = c[l]; im.visible = c[l] > 0; im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, c[l] * 16); im.instanceMatrix.needsUpdate = true; }
  }
}
/** uma planta no lugar: posição, tamanho e giro (rx, rz = inclinação) */
export const muda = (x, y, z, esc, ry, rx = 0, rz = 0) => ({ x, y, z, esc, ry, m: new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.setScalar(esc)) });
/** troca todas as plantas de uma vez: listas = Map(nome da espécie -> lista) e o capim guardado daquela ilha */
export function usaPlantas(listas, capim) { for (const e of especies) if (e.cn) e.usa(listas.get(e.nome) || VAZIA); Capim.mem = capim; Capim.chave = ''; conta = 99; up.set(1e9, 0, 0); mC.set(1e9, 0, 0); }
// ---------------------------------------------------------------- capim: ladrilhos que acompanham a câmera
const LAD = 6; const Capim = { mem: new Map(), chave: '' };
function ladrilho(i, j) {
  const k = i + ',' + j; let t = Capim.mem.get(k); if (t) return t; const r = sorteio((i * 73856093) ^ (j * 19349663)), n = Math.round(LAD * LAD * 5.2 * Q.capim), a = [], b = [];
  for (let q = 0; q < n; q++) { const x = (i + r()) * LAD, z = (j + r()) * LAD, so = mata(x, z), h = chao(x, z), e = r(), g = r(), rot = r() * 6.283; if (h < 1.0 || (CASA && Math.hypot(x - ACAMP.x, z - ACAMP.z) < 7) || limpo(x, z)) continue; const g1 = inclinacao(x, z); if (Math.hypot(g1[0], g1[1]) > 1.25) continue;
    if (so > .42 && g < so * 1.05) { _m.compose(_p.set(x, h - .02, z), _q.setFromEuler(_e.set(-g1[1] * .5, rot, g1[0] * .5, 'YXZ')), _s.set(1, .7 + e * .75, 1).multiplyScalar(.95 + .5 * e)); a.push(..._m.elements); } else if (so > .04 && so < .5 && h > 1.35 && g < .10) { _m.compose(_p.set(x, h - .03, z), _q.setFromEuler(_e.set(0, rot, 0)), _s.setScalar(.7 + e * .6)); b.push(..._m.elements); } }
  t = [new Float32Array(a), new Float32Array(b)]; Capim.mem.set(k, t); return t;
}
export function atualizaCapim(cp) {
  if (!Capim.im) return; const R = Q.nome === 'leve' ? 20 : 34, ci = Math.floor(cp.x / LAD), cj = Math.floor(cp.z / LAD), ch = ci + ',' + cj; if (ch === Capim.chave) return; Capim.chave = ch; const n = Math.ceil(R / LAD); const [A, B] = Capim.im; let na = 0, nb = 0; const ca = A.instanceMatrix.array, cb = B.instanceMatrix.array;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const d = Math.hypot(i, j) * LAD; if (d > R + 3) continue; const t = ladrilho(ci + i, cj + j), f = d < 13 ? 1 : d < 23 ? .55 : .28; let q = Math.min(Math.floor(t[0].length / 16 * f), A.userData.cap - na); if (q > 0) { ca.set(t[0].subarray(0, q * 16), na * 16); if (f < 1) for (let k = 0; k < q; k++) { const o = (na + k) * 16, e = f < .5 ? 1.45 : 1.2; for (let c = 0; c < 11; c++) if (c % 4 !== 3) ca[o + c] *= e; } na += q; } q = Math.min(t[1].length / 16, B.userData.cap - nb); if (q > 0) { cb.set(t[1].subarray(0, q * 16), nb * 16); nb += q; } }
  A.count = na; B.count = nb; for (const im of [A, B]) { im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, im.count * 16); im.instanceMatrix.needsUpdate = true; }
}
// ---------------------------------------------------------------- plantio
export const MATS = {}, GEOS = {};
export async function carregaPlantas() {
  const T = {}; const pega = async (n, alfa = true, max = 1024) => { const [c, a] = await Promise.all([textura(n + '_c.webp', { srgb: true, max: Math.min(max, Q.tex) }), alfa ? textura(n + '_a.webp', { max: Math.min(max, Q.tex) }) : null]); T[n] = { map: c, alphaMap: a, tam: c.image.width }; };
  const [g] = await Promise.all([modelo('plantas'), ...['palma', 'samamb', 'antur', 'calat', 'arbus', 'pach', 'flor', 'arv_a', 'arv_b'].map((n) => pega(n)), pega('copas', true, 1536), pega('galho', false, 512), textura('galho_n.webp', { max: 512 }).then((t) => { T.gn = t; }), pega('casca', false), pega('tronco1', false), textura('casca_n.webp').then((t) => { T.cn = t; }), textura('tronco1_n.webp').then((t) => { T.tn = t; })]);
  g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (!o.isMesh) return; const [e, p, l] = (o.parent && o.name.indexOf('|') < 0 ? o.parent.name : o.name).split('|'); const ge = o.geometry; ge.applyMatrix4 && o.updateMatrixWorld(); GEOS[e] = GEOS[e] || {}; GEOS[e][p] = GEOS[e][p] || [null, null]; GEOS[e][p][+l] = desquantiza(ge, o.matrixWorld); });
  const M = MATS; M.palma0 = materialFolha('palma', 0, { ...T.palma, transluz: .75, rug: .50, corMul: 1.55, reforco: .34 }); M.casca0 = materialFolha('casca', 0, { map: T.casca.map, normalMap: T.cn, tronco: true, rug: .9 }); M.palma2 = materialFolha('palma', 2, { ...T.palma, transluz: .8, rug: .48, corMul: 1.5 });
  M.tronco1 = materialFolha('tronco1', 1, { map: T.tronco1.map, normalMap: T.tn, tronco: true, rug: .9 }); M.arv_a = materialFolha('arv_a', 1, { ...T.arv_a, transluz: .6, corMul: 1.25 }); M.arv_b = materialFolha('arv_b', 1, { ...T.arv_b, transluz: .6, corMul: 1.25 });
  M.galho = materialFolha('galho', 1, { map: T.galho.map, normalMap: T.gn, tronco: true, rug: .92 }); M.copas = materialFolha('copas', 1, { ...T.copas, transluz: .62, corMul: .62, reforco: .09, rug: .82 });
  for (const n of ['samamb', 'antur', 'calat', 'arbus', 'pach', 'flor']) M[n] = materialFolha(n, 2, { ...T[n], transluz: .6, corMul: { samamb: 1.35, antur: 1.35, calat: 1.3, arbus: 1.15, pach: 1.3, flor: 1.15 }[n], rug: { antur: .42, calat: .5 }[n] || .62 }); M.troncoP = materialFolha('troncoP', 2, { map: T.tronco1.map, normalMap: null, tronco: true, rug: .9 });
  const br = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); br.needsUpdate = true; M.capim = materialFolha('capim', 2, { map: br, alphaMap: null, transluz: .7, rug: .7, corMul: 1 }); M.nenufar = materialFolha('nenufar', 4, { map: br, alphaMap: null, transluz: .35, rug: .42, corMul: 1 }); M.alga = materialFolha('alga', 3, { map: br, alphaMap: null, transluz: .6, rug: .6, corMul: 1 });
}
function desquantiza(g, m) { const r = new THREE.BufferGeometry(), p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); v.toArray(a, i * 3); } r.setAttribute('position', new THREE.BufferAttribute(a, 3)); const nn = g.attributes.normal, b = new Float32Array(n * 3), nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < n; i++) { v.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize(); v.toArray(b, i * 3); } r.setAttribute('normal', new THREE.BufferAttribute(b, 3)); for (const k of ['uv', 'color']) if (g.attributes[k]) r.setAttribute(k, g.attributes[k]); r.setIndex(g.index); r.computeBoundingSphere(); return r; }
const especie = (n, mats, op) => new Especie(n, Object.entries(GEOS[n]).map(([p, geo]) => ({ geo, mat: MATS[mats[p] || p] })), op);
export function planta() {
  let r = sorteio(20261), fase = 0; const r2 = sorteio(4711), pt = { casca: 'casca0', palma: 'palma0' }, RES = []; let noRes = true; const evita = (x, z, m = 0) => (fase ? x > -104 : x < -104) || naCidade(x, z, m) || (noRes && RES.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2] + m)) || Math.hypot((x - ACAMP.x) / 1.25, z - ACAMP.z) < 7.2 + m || (Math.abs(x - 21) < 4 + m && z > -14 && z < 16) || Math.hypot(x - 103, z + 1) < 6 || (x > -3 - m && x < 69 + m && z > -73 - m && z < -5 + m && (naVila(x, z, m + .7) || Math.abs(Math.sin(Math.floor(x * 2.3) * 12.9898 + Math.floor(z * 2.3) * 78.233) * 43758.5453) % 1 > (z < -56 ? .5 : .24))) || doce(x, z) > .75 || Math.hypot(x - 76, z - 19) < 5 + m || Math.hypot(x + 14, z + 114) < 9 + m || Math.hypot(x + 40.5, z + 152.4) < 5 + m || Math.hypot(x + 31, z + 103) < 9 || Math.hypot(x - 97.2, z - 51) < 6.6 + m, // acampamento, cais, grutas, vila, lago, mirante e topo
    AREA = [[-188, 376, -218, 318], [-470, 366, -232, 356]], acha = () => { const a = AREA[fase]; return [a[0] + r() * a[1], a[2] + r() * a[3]]; }; // primeiro o lado antigo da ilha; depois, com outro sorteio, a terra do oeste
  const nasDuas = (f) => { const g = r; fase = 0; f(1); fase = 1; r = sorteio(77031 + especies.length * 13); f(1.05); fase = 0; r = g; };
  const rn = (x, z) => Math.sin(x * .11 + 3) * Math.sin(z * .13) + Math.sin(x * .05 - z * .07 + 1); // onde o mato fecha e onde abre em clareira
  const coq = ['coq_a', 'coq_b', 'coq_c', 'coq_d'].map((n, i) => especie(n, pt, { d0: Q.nome === 'leve' ? 12 : Q.nome === 'media' ? 18 : 30, d1: 900, raio: [7, 7.5, 6.5, 4][i], cy: [6, 7, 5, 2.4][i], sombra: [1, 0], procSombra: true, arvore: true }));
  const topo = (x, z) => { const a = alturaSolida(x, z, 122, 140); if (!a.hit) return { y: a.y, n: 1 }; return { y: a.hit.point.y, n: a.hit.face.normal.y }; };
  const pos = []; const longe = (x, z, d) => { for (const p of pos) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < d * d) return false; return true; };
  // as árvores de forma diferente: cada uma procura o chão bom mais perto do ponto escolhido
  const lv = Q.nome === 'leve', nova = Object.fromEntries(Object.entries({ flam: [7.6, 4.6], ceiba: [12.8, 11], mangue: [4.6, 3.2], pinho: [8.8, 8], vento: [6.6, 2.4], seca: [4, 3], figo: [9.8, 5], bambu: [6.8, 4.4] }).map(([n, [raio, cy]]) => [n, especie('arv_' + n, {}, { d0: lv ? 17 : 44, d1: 900, raio, cy, sombra: [1, 0], procSombra: true, arvore: true })]));
  const planta1 = (n, x0, z0, esc, folga = 3, ha = 1.2, hb = 60, ry = r2() * 6.28) => { for (let k = 0; k < 260; k++) { const a = k * 2.39996, d = .62 * Math.sqrt(k) * 1.5, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d, h = chao(x, z); if (h < ha || h > hb) continue; const g = inclinacao(x, z, 1.5); if (Math.hypot(g[0], g[1]) > (hb < 1 ? 1 : .42)) continue; if (hb > 1) { noRes = false; const e = evita(x, z, folga); noRes = true; if (e) continue; } if (RES.some((q) => Math.hypot(x - q[0], z - q[1]) < q[3] + folga)) continue; const y = hb < 1 ? h : topo(x, z).y; if (hb > 1 && Math.abs(y - h) > .6) continue; nova[n].poe(x, y - .1, z, esc, ry, 0, 0); RES.push([x, z, folga, folga]); pos.push([x, z]); poeTronco(x, z, TRONCO[n] * esc, 6); return [x, z]; } return null; };
  const VRY = Math.atan2(-U.uVento.value.y, U.uVento.value.x);
  for (const [n, x, z, e, f, a, b, ry] of [['ceiba', -22, -34, 1.05, 5], ['ceiba', 74, -84, .95, 5], ['ceiba', -92, -46, 1.1, 5], ['figo', -66, -46, 1.0, 5], ['figo', -8, -84, .92, 5], ['figo', 84, -36, .9, 5], ['flam', 5, -11, .92, 4], ['flam', 41, -11, .85, 4], ['flam', -6, -48, .95, 4], ['flam', 66, -34, 1.0, 4], ['flam', 12, -72, 1.05, 4], ['flam', 52, -72, .95, 4], ['flam', -52, -20, .95, 4], ['flam', -76, 6, 1.0, 4],
    ['bambu', -13, -70, 1.0, 3], ['bambu', -16, -44, .9, 3], ['bambu', -4, -22, .85, 3], ['bambu', -57, -84, 1.05, 3], ['mangue', -64, -62, 1.0, 2.6, -.75, -.12], ['mangue', -60, -72, .85, 2.6, -.75, -.12], ['mangue', -50, -79, 1.05, 2.6, -.75, -.12], ['mangue', -17, -72, .8, 2.6, -.75, -.12], ['mangue', -44, -50, .9, 2.6, -.75, -.12],
    ['vento', 90, 57, 1.0, 3, 1.4, 60, VRY], ['vento', 104, 42, .85, 3, 1.4, 60, VRY + .15], ['vento', 112, 30, .95, 3, 1.4, 60, VRY - .12], ['vento', -88, 74, 1.0, 3, 1.1, 60, VRY], ['vento', -6, -121, .8, 3, 1.4, 60, VRY], ['seca', -92, 84, 1.0, 3, 1.0], ['seca', 82, 62, .9, 3], ['seca', -46, -146, .8, 3, 1.4, 120]]) planta1(n, x, z, e, f, a, b, ry);
  const poeCoq = (x, z, q, dir, esc) => { const t = topo(x, z); if (t.y < 1.05 || t.n < .7) return; const e = coq[q]; e.poe(x, t.y - .12, z, esc, dir, (r() - .5) * .10, (r() - .5) * .10); pos.push([x, z]); poeTronco(x, z, .24 * esc, 9); };
  // árvores das praças e dos quintais da cidade
  if (RUA) for (const [n, x, z, e, d] of RUA.arvores) { if (n === 'coq') { const q = r2() * 4 | 0, g = r2() * 6.28; poeCoq(x, z, q, d ?? g, e); continue; } const y = topo(x, z).y; nova[n].poe(x, y - .1, z, e, r2() * 6.28, 0, 0); pos.push([x, z]); poeTronco(x, z, TRONCO[n] * e, y + 5); }
  // coqueiros em volta do acampamento, escolhidos à mão para emoldurar a praia
  for (const [x, z, q, d] of [[-40.5, -9, 0, -.6], [-38.2, -12.8, 1, .3], [-21.8, -10.6, 2, -1.0], [-19.4, -7.2, 0, -.9], [-45.5, -1.8, 2, -1.3], [-28, -14.5, 1, .8], [10.8, -8.5, 2, -1.25], [13.6, -11.6, 0, -.7], [32, -9.4, 2, -1.8], [35.2, -13, 1, -2.2]]) poeCoq(x, z, q, d, .92 + r() * .2);
  // coqueiros na beira da areia, inclinados para o mar
  const praia = (N) => { for (let k = 0, n = 0; k < 16000 && n < N; k++) { const [x, z] = acha(), so = mata(x, z), h = chao(x, z), T = chegada(x, z); if (h < 1.45 || h > 7 || so > .75 || so < .02 || evita(x, z, 1) || T > -5 || !longe(x, z, 4.6 + r() * 5)) continue; const g = inclinacao(x, z, 3), dir = Math.atan2(g[1], -g[0]) + (r() - .5) * 1.3; const q = r(); poeCoq(x, z, q < .34 ? 0 : q < .56 ? 1 : q < .84 ? 2 : 3, dir, .82 + r() * .34); n++; } }, dentroMata = (N) => { for (let k = 0, n = 0; k < 16000 && n < N; k++) { const [x, z] = acha(), so = mata(x, z), h = chao(x, z); if (so < .8 || h < 2 || h > 46 || evita(x, z, 2) || !longe(x, z, 7)) continue; const q = r(); poeCoq(x, z, q < .3 ? 0 : q < .8 ? 1 : 2, r() * 6.28, .9 + r() * .35); n++; } }; praia(86); dentroMata(104);
  for (const [x, z] of [[172, -40], [136, 74], [-452, -172], [98, -196], [-62, -224]]) for (let i = 0; i < 2; i++) poeCoq(x + (r() - .5) * 4, z + (r() - .5) * 4, i ? 0 : 2, r() * 6.28, .7 + r() * .2);
  // árvores de copa: enchem o morro
  const arv = ['arv_a', 'arv_b'].map((n, i) => especie(n, {}, { d0: Q.nome === 'leve' ? 16 : 42, d1: 900, raio: 5.5, cy: 4.5, sombra: [1, 0], procSombra: true, arvore: true }));
  const copas = (N) => { for (let k = 0, n = 0; k < 42000 && n < N * Q.mata; k++) { const [x, z] = acha(), so = mata(x, z), h = chao(x, z); if (so < .78 || h < 2 || h > 82 || (h < 9 && rn(x * .6, z * .6) < -.15) || evita(x, z, 5) || !longe(x, z, 4.6 + r() * 2)) continue; const t = topo(x, z); if (t.n < .75 || t.y < 2) continue; const e = .72 + r() * .55, sp = r() < .55 ? 0 : 1, f = r2(), al = h > 26 ? Math.min(.72, (h - 26) / 34) : 0; (f < al ? nova.pinho : h < 40 && f > .955 ? nova.flam : h < 24 && f > .925 ? nova.bambu : h > 14 && f > .945 ? nova.seca : arv[sp]).poe(x, t.y - .1, z, e, r() * 6.28, (r() - .5) * .12, (r() - .5) * .12); pos.push([x, z]); poeTronco(x, z, .26 * e, 5); n++; } }; copas(430); fase = 1; { const g = r; r = sorteio(9157); praia(64); dentroMata(70); copas(250); r = g; } fase = 0;
  const dens = Q.mata, sorte = (n0, tent, passo, cond, lst, esc, fundo = .03, sob = null) => nasDuas((q) => { const n = n0 * (fase ? .62 : 1), g = new Map(); let c = 0; for (let k = 0; k < tent && c < n * dens; k++) { const [x, z] = acha(); if (evita(x, z)) continue; const so = mata(x, z), h = chao(x, z); if (!cond(x, z, so, h)) continue; const key = Math.floor(x / passo) + ',' + Math.floor(z / passo); if (g.has(key)) continue; const t = topo(x, z); if (t.n < .6 || t.y < 1.2) continue; g.set(key, 1); const e = esc[0] + r() * (esc[1] - esc[0]); lst[Math.floor(r() * lst.length)].poe(x, t.y - fundo * e, z, e, r() * 6.28, (r() - .5) * .2, (r() - .5) * .2); c++; } });
  const arb = ['arbus_a', 'arbus_b', 'arbus_c'].map((n) => especie(n, {}, { d0: 17, d1: 130, raio: 1.3, cy: .8, sombra: [1, 1] })); sorte(1900, 70000, 1.9, (x, z, so) => so > .42 && rn(x, z) > -.95, arb, [.75, 1.7]);
  const pac = ['pach_a', 'pach_b'].map((n) => especie(n, { tronco1: 'troncoP' }, { d0: 16, d1: 110, raio: 1.2, cy: 1, sombra: [1, 1] })); sorte(420, 28000, 3, (x, z, so) => so > .7 && rn(x, z) < .5, pac, [1.0, 2.1]);
  const sam = ['samamb_a', 'samamb_b'].map((n) => especie(n, {}, { d0: 13, d1: 60, raio: .8, cy: .3, sombra: [1, 0] })); sorte(1900, 54000, 1.2, (x, z, so) => so > .5, sam, [1.3, 2.7]);
  const ant = ['antur_a', 'antur_b', 'calat_a'].map((n) => especie(n, {}, { d0: 12, d1: 55, raio: .8, cy: .3, sombra: [1, 0] })); sorte(1000, 42000, 1.5, (x, z, so) => so > .6 && rn(x, z) > -.2, ant, [1.3, 2.4]);
  const ban = ['bana_a', 'bana_b'].map((n) => especie(n, { palma: 'palma2' }, { d0: 40, d1: 160, raio: 2.6, cy: 1.6, sombra: [1, 1] })); sorte(200, 34000, 3.0, (x, z, so, h) => so > .4 && h < 12 && rn(x * 1.7, z * 1.7) > .35, ban, [.95, 1.75], .1);
  const flo = [especie('flor_a', {}, { d0: 9, d1: 34, raio: .5, cy: .2, sombra: [0, 0] })]; sorte(460, 20000, 1.6, (x, z, so) => so > .25 && so < .8, flo, [1.0, 1.7]);
  especie('nenufar', {}, { d0: lv ? 7 : 14, d1: 95, raio: 1.3, cy: 0, sombra: [0, 0] }); especie('taboa', {}, { d0: lv ? 7 : 13, d1: 105, raio: 1.2, cy: 1, sombra: [1, 0] }); plantasDoLago([{ x: -38, z: -66, r: 31 }], chao, r2, (n, ...a) => ESP[n].poe(...a), [[-30, -98, 13]]);
  especies.forEach((e) => e.prepara());
  const cap = Math.round(24000 * Q.capim); Capim.im = ['capim_a', 'capim_b'].map((n, i) => { const c = i ? 3000 : cap, im = new THREE.InstancedMesh(GEOS[n].capim[0], MATS.capim, c); im.userData.cap = c; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.receiveShadow = true; im.count = 0; im.name = 'capim'; cena.add(im); return im; });
}
/** nenúfares nas águas paradas e taboa na beirada. lagos = [{x, z, r}]; poe(espécie, x, y, z, esc, ry); longeDe = [[x, z, raio]] (ao pé da cachoeira a água mexe demais) */
export function plantasDoLago(lagos, chaoL, rnd, poe, longeDe = []) {
  for (const L of lagos) {
    const A = Math.PI * L.r * L.r * .5, acha = (n, a, b, passo, fn) => { const P = []; for (let k = 0, c = 0; k < n * 60 && c < n; k++) { const an = rnd() * 6.283, d = Math.sqrt(rnd()) * (L.r + 5), x = L.x + Math.cos(an) * d, z = L.z + Math.sin(an) * d, h = chaoL(x, z); if (h < a || h > b || longeDe.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2]) || P.some((q) => Math.hypot(x - q[0], z - q[1]) < passo)) continue; P.push([x, z]); c++; fn(x, z, h); } };
    acha(Math.min(26, 4 + A / 55), -1.9, -.55, 2.1, (x, z) => { for (let i = 0, n = 1 + Math.floor(rnd() * 2.6); i < n; i++) { const px = x + (i ? (rnd() - .5) * 2.6 : 0), pz = z + (i ? (rnd() - .5) * 2.6 : 0); if (chaoL(px, pz) < -.45) poe('nenufar', px, .035, pz, .75 + rnd() * .6, rnd() * 6.283); } });
    acha(Math.min(30, 5 + A / 45), -.42, .10, 1.6, (x, z) => { for (let i = 0, n = 2 + Math.floor(rnd() * 4); i < n; i++) { const px = x + (i ? (rnd() - .5) * 1.9 : 0), pz = z + (i ? (rnd() - .5) * 1.9 : 0), h = chaoL(px, pz); if (h > -.55 && h < .2) poe('taboa', px, h + .28, pz, .72 + rnd() * .45, rnd() * 6.283); } });
  }
}
const mX = new THREE.Vector3(), mXa = new THREE.Vector3(), mY = new THREE.Vector3(), mC = new THREE.Vector3(1e9, 0, 0), mN = new THREE.Vector3();
let conta = 0; const up = new THREE.Vector3(1e9, 0, 0), ud = new THREE.Vector3(), dv = new THREE.Vector3();
export function atualizaMata(forca) {
  camera.getWorldDirection(dv); const cp = camera.position; if (!forca && ++conta < 10 && up.distanceToSquared(cp) < .6 && dv.dot(ud) > .9985) return; conta = 0; up.copy(cp); ud.copy(dv);
  _pv.multiplyMatrices(camera.projectionMatrix, _m.copy(camera.matrixWorld).invert()); _f.setFromProjectionMatrix(_pv); const [k0, k] = { leve: [.40, .62], media: [.70, .85], alta: [1.1, 1.1], ultra: [1.5, 1.5] }[Q.nome]; for (const e of especies) if (e.mal) e.atualiza(cp, k0, k); atualizaCapim(cp);
  mX.set(0, 1, 0).cross(U.uSolDir.value).normalize(); mY.copy(U.uSolDir.value).cross(mX); mN.set(dv.x, 0, dv.z).normalize().multiplyScalar(SOL.raios[1] * .52).add(cp); if (forca || mN.distanceToSquared(mC) > 20 || mX.distanceToSquared(mXa) > .0004) { mC.copy(mN); mXa.copy(mX); for (const e of especies) if (e.med.length) e.meio(); }
}
