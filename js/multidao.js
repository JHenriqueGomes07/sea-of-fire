// A multidão: os moradores da cidade são desenhados todos juntos em dois lotes (corpos e cabelos), e não um por um.
// Cada pessoa é uma linha de uma tabela na placa de vídeo: ali vão os ossos, a cor da roupa, a pele, o piscar e a fala. O corpo vem em 4 níveis de detalhe.
import { MeshoptDecoder } from 'extras';
import { THREE, Q, U, MAGRO, devolve, dados, conjunto, remenda, sombreia, largaCopia, medeLote, cru } from './nucleo.js';
import { PIR, qv, qm } from './pirata.js';
import { Boneco } from './gente.js';
import { fragCorpo, fragPelos, PELE_N } from './povo.js';
const LEVE = Q.nome === 'leve', NO = 53, SL = NO * 3, TI = SL + 6, PE = TI + 8, W = PE + 6, KC = 4, KP = 2, { min, max, sqrt } = Math;
/** quantas pessoas cabem ao mesmo tempo na rua */
export const CABEM = { leve: 24, media: 56, alta: 72, ultra: 100 }[Q.nome];
export const PELES = ['h1', 'h2', 'h3', 'h4', 'h5', 'v1', 'v2', 'm1', 'm2', 'm3', 'm4', 'w1', 'w2', 'k1', 'k2', 'k3'];
const CORPOS = ['guarda', 'sargento', 'mercador', 'nobre', 'estivador', 'pescador', 'vendeiro', 'velho', 'frade', 'moca', 'quitandeira', 'senhora', 'velha', 'gravida', 'mae', 'rapaz', 'mocinha', 'menino', 'menina', 'pequeno'], BASE = { h: 0, v: 1, m: 2 };
export const MULT = { T: {}, G: {}, corpo: null, pelos: null, tab: null, a: null, livre: [], pronta: false, gente: new Set() };

/** lê um arquivo de ferramentas/empacota_povo.mjs; os pontos ficam apertados (40 bytes cada) */
async function le(nome) {
  const j = await dados('cid_' + nome), b = cru(j.b); j.b = null; const de = LEVE ? 1 : 0, R = {};
  for (const g in j.grupos) {
    const q = j.grupos[g], n = q.nv[0], nv = q.nv[de], a = {}, v = (k, K) => { if (!q.atr[k]) return new K(nv * 4); const [o, t, st] = q.atr[k], d = new Uint8Array(n * st); MeshoptDecoder.decodeVertexBuffer(d, n, st, b.subarray(o, o + t)); return new K(d.buffer, 0, nv * st / K.BYTES_PER_ELEMENT); };
    a.position = [v('pos', Int16Array), 4, false]; a.normal = [v('nor', Int8Array), 4, true]; a.uvo = [v('uv', Int16Array), 2, false]; a.color = [v('cor', Uint8Array), 4, true]; a.tp = [v('tp', Uint8Array), 4, false]; a.ji = [v('ji', Uint8Array), 4, false]; a.jw = [v('jw', Uint8Array), 4, true]; a.pisca = [v('pi', Int8Array), 4, true]; a.boca = [v('bo', Int8Array), 4, true];
    const L = q.niveis.slice(de).map(([ni, [o, t]]) => { const d = new Uint8Array(ni * 4); MeshoptDecoder.decodeIndexBuffer(d, ni, 4, b.subarray(o, o + t)); return new Uint32Array(d.buffer); }); if (de) L.unshift(L[0]); R[g] = { a, L, nv, de };
  }
  devolve(b.buffer); return { j, R };
}
/** formas apertadas → um lote só; cada nível de detalhe vira um pedaço da mesma lista */
function lote(nome, P, vagas, mat, sombra) {
  let nv = 0, ni = 0; for (const [, , r] of P) { nv += r.nv; for (let l = r.de; l < 4; l++) ni += r.L[l].length; }
  const B = new THREE.BatchedMesh(vagas, nv, ni, mat); B.name = nome; B.sortObjects = false; B.frustumCulled = false; B.matrixAutoUpdate = false; B.customDepthMaterial = sombra;
  for (const [t, g, r] of P) {
    const geo = new THREE.BufferGeometry(); for (const k in r.a) geo.setAttribute(k, new THREE.BufferAttribute(...r.a[k])); let n = 0; for (let l = r.de; l < 4; l++) n += r.L[l].length; const ix = new Uint32Array(n); n = 0; for (let l = r.de; l < 4; l++) { ix.set(r.L[l], n); n += r.L[l].length; } geo.setIndex(new THREE.BufferAttribute(ix, 1));
    const p = r.a.position[0], c = new THREE.Vector3(), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < r.nv; i++) for (let k = 0; k < 3; k++) { const x = p[i * 4 + k] / 12000; if (x < a[k]) a[k] = x; if (x > b[k]) b[k] = x; } const coisa = t === 'coisas', esf = coisa ? new THREE.Sphere(c.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .9, (a[2] + b[2]) / 2), 2.2) : new THREE.Sphere(c.set(0, .85, 0), 1.75);
    geo.boundingSphere = esf; geo.boundingBox = new THREE.Box3(new THREE.Vector3(-2, -1, -2), new THREE.Vector3(2, 3, 2)); const id = B.addGeometry(geo), inf = B._geometryInfo[id]; inf.boundingSphere = esf; const ids = []; let o = inf.indexStart; for (let l = 0; l < 4; l++) { if (l < r.de) continue; const q = r.L[l].length; B._geometryInfo.push({ ...inf, start: o, count: q }); ids.push(B._geometryCount++); o += q; } while (ids.length < 4) ids.unshift(ids[0]); (MULT.G[t] = MULT.G[t] || {})[g] = ids; for (const k in r.a) devolve(r.a[k][0].buffer); for (const q of r.L) devolve(q.buffer); devolve(ix.buffer); r.a = r.L = null;
  }
  for (let i = 0; i < vagas; i++) { B.addInstance(0); B.setVisibleAt(i, false); } medeLote(B); if (MAGRO) for (const a of [...Object.values(B.geometry.attributes), B.geometry.index]) a.onUpload(largaCopia); return B;
}

const PARS = (k) => `#include <batching_pars_vertex>
attribute vec4 tp, ji, jw, pisca, boca; attribute vec2 uvo; uniform highp sampler2D tGente; varying vec2 vUvO; flat varying vec3 vCam; flat varying vec4 vPes; int li_, vg_;
vec4 gT(int c){ return texelFetch(tGente,ivec2(c,li_),0); } mat3x4 gM(int c){ return mat3x4(gT(c),gT(c+1),gT(c+2)); }
mat3x4 corpo_(){ int id=int(getIndirectIndex(gl_DrawID)+.5); li_=id/${k}; vg_=id-li_*${k}; if(vg_>1) return gM(${SL}+(vg_-2)*3); mat3x4 m=gM(int(ji.x)*3)*jw.x; if(jw.y>0.) m+=gM(int(ji.y)*3)*jw.y; if(jw.z>0.) m+=gM(int(ji.z)*3)*jw.z; if(jw.w>0.) m+=gM(int(ji.w)*3)*jw.w; return m; }
// saias, aventais e abas de casaca abrem com o joelho e com a canela: a perna empurra o pano, em vez de furar; o forro (que olha para dentro) fica sempre um dedo atrás, e botões, beiras e abas de bolso um pouco na frente
void empurra_(inout vec3 p, vec3 n0, vec3 A, vec3 B, int osso, float ra, float rb, float f){ vec3 n=normalize(vec4(n0,0.)*gM(osso*3)), v=B-A, w=p-A; float vv=dot(v,v), vn=dot(v,n), wv=dot(w,v), wn=dot(w,n), t=clamp((wv-wn*vn)/max(vv-vn*vn,1e-4),0.,1.); vec3 q=A+v*t; float s=dot(q-p,n), l=length(p+n*s-q), R=mix(ra,rb,t), e=s+R-l*l/(1.6*R); p+=n*min(.012*log(1.+exp(min(e/.012,40.))),.34)*f; }
void pano_(inout vec3 p, vec3 r){ float pv=(int(ji.x)==1?jw.x:0.)+(int(ji.y)==1?jw.y:0.)+(int(ji.z)==1?jw.z:0.)+(int(ji.w)==1?jw.w:0.); if(pv<.24||(tp.z>1.&&tp.z<3.)) return; vec4 A=gT(${PE}), B=gT(${PE + 1}), C=gT(${PE + 2}), D=gT(${PE + 3}), E=gT(${PE + 4}), F=gT(${PE + 5}); vec3 n0=normalize(vec3(r.x,0.,r.z-B.w)); /* de casaca e com a coxa levantada (sentado, ajoelhado), a barriga do colete também sobe por cima da perna */ vec3 ua=B.xyz-A.xyz, ud=E.xyz-D.xyz; float le=D.w*max(n0.z,0.)*smoothstep(-.80,-.25,max(ua.y/length(ua),ud.y/length(ud))), hq=r.y-A.w-.13*le; float f=smoothstep(.24,.36,pv)*smoothstep(-.08+.09*D.w,-.20+.14*D.w,hq); if(f<=0.) return; float g=.016*le+C.w+(tp.x==4.?.024:0.)-(dot(normal,n0)<-.05?.020:0.)+(tp.z>2.?.010:0.);
  empurra_(p,n0,A.xyz,B.xyz,26,.088+g,.070+g,f); empurra_(p,n0,D.xyz,E.xyz,49,.088+g,.070+g,f); empurra_(p,n0,B.xyz,C.xyz,27,.070+g,.050+g,f); empurra_(p,n0,E.xyz,F.xyz,50,.070+g,.050+g,f);
  float ch=.012+(tp.x==4.?.012:0.)-p.y; if(ch>0.){ float on=atan(n0.x,n0.z); p.xz+=n0.xz*ch*(.50+.10*sin(on*7.+r.y*9.)); p.y+=ch+.010*(1.+sin(on*11.))*min(ch*4.,1.); } }`; // o que passaria do chão se espalha em volta
const FORMA = `#include <begin_vertex>\nvec3 rE_=transformed/12000.+(pisca.xyz*gT(${TI + 2}).w+boca.xyz*gT(${TI + 3}).w)*.03; transformed=vec4(rE_,1.)*mE_; if(vg_<2) pano_(transformed,rE_); vUvO=uvo/4096.;`;
const VERT = (s, k) => s.replace('#include <batching_pars_vertex>', PARS(k)).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat3x4 mE_=corpo_(); objectNormal=vec4(objectNormal,0.)*mE_;').replace('#include <begin_vertex>', FORMA + `\n{ int cn=int(tp.y+.5); vec3 c_=color.rgb*color.rgb; if(cn>0){ vec3 t_=vg_>1?gT(${TI + 4}+vg_-1).rgb:gT(${TI}+cn-1).rgb; if(t_.x<0.){ float l_=dot(c_,vec3(.25,.6,.15))/gT(${TI + 7})[cn-1]; c_=mix(-t_*min(l_,1.25),c_,.58*smoothstep(1.2,2.8,l_)); } else c_*=t_; } vColor.rgb=c_; vCam=vec3(tp.x,tp.z/255.,color.a); vPes=vec4(gT(${TI}).w,gT(${TI + 1}).w,gT(${TI + 4}).xy); }`);
const VERTS = (s, k) => s.replace('#include <batching_pars_vertex>', PARS(k)).replace('#include <begin_vertex>', 'mat3x4 mE_=corpo_();\n' + FORMA + '\nvCam=vec3(tp.x,0.,0.); vPes=vec4(0.);');
const FIO = `vec4 obC; vec3 obN; if(vCam.x>19.5){ obC=texture(tCab,vec3(vUvO,vCam.x-20.)); vec2 dq=fwidth(vUvO)*float(textureSize(tCab,0).x); obC.a*=1.+.30*max(0.,log2(max(dq.x,dq.y)+.5)); obN=vec3(.5,.5,.8); cabelo=1.; } else { obC=texture(tOc,vec3(vUvO,8.)); vec2 dq=fwidth(vUvO)*float(textureSize(tOc,0).x); obC.a*=1.+.28*max(0.,log2(max(dq.x,dq.y)+.5)); obN=texture(tOn,vec3(vUvO,8.)).rgb; cabelo=step(vUvO.x,.5); }`;
function materiais(uni) {
  const op = { roughness: 1, metalness: 0, vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }, ms = Q.msaa > 0, corpo = new THREE.MeshStandardMaterial(op), pelos = new THREE.MeshStandardMaterial(op), prof = (k, nome, alfa) => { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); if (alfa) d.alphaTest = .4; return remenda(d, nome, (s) => { Object.assign(s.uniforms, uni); s.vertexShader = VERTS(s.vertexShader, k); if (alfa) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray tOc,tCab; varying vec2 vUvO; flat varying vec3 vCam;\n').replace('#include <map_fragment>', 'diffuseColor.a=vCam.x>19.5?texture(tCab,vec3(vUvO,vCam.x-20.)).a:texture(tOc,vec3(vUvO,8.)).a;'); }); };
  remenda(corpo, 'mult_corpo', (s) => { Object.assign(s.uniforms, uni); s.vertexShader = VERT(s.vertexShader, KC); s.fragmentShader = '#define PERTO_SOME\n' + fragCorpo(s.fragmentShader, { c: 'flat varying vec4 vPes;', olhar: 'vPes.zw', cara: 'vPes', k: '+5.', avesso: 'if(!gl_FrontFacing) diffuseColor.rgb*=mix(1.,.46,tecido);' }); });
  pelos.alphaToCoverage = ms; pelos.alphaTest = ms ? .22 : .38; remenda(pelos, 'mult_pelos' + ms, (s) => { Object.assign(s.uniforms, uni); s.vertexShader = VERT(s.vertexShader, KP); s.fragmentShader = '#define PERTO_SOME\n' + fragPelos(s.fragmentShader, ms, { c: 'uniform highp sampler2DArray tCab;', pega: FIO }); });
  return [corpo, pelos, prof(KC, 'mult_corpo_s'), prof(KP, 'mult_pelos_s', true)];
}
let _c = null;
export function carregaMultidao() {
  const l = { leve: 384, media: 512, alta: 768, ultra: 1024 }[Q.nome], w = (n) => `povo_${n}.webp`;
  return _c || (_c = (async () => {
    const [pc, cab, ...F] = await Promise.all([conjunto([...PELES.map((p) => w(p + '_c')), w('palha_c'), w('trico_c'), w('penteado_c')], true, l), conjunto([0, 1, 2, 3, 4, 5, 6].map((i) => w(`cab${i}_c`)), true, LEVE ? 256 : 512), ...[...CORPOS, 'coisas'].map(le)]);
    const tab = MULT.tab = new THREE.DataTexture(MULT.a = new Float32Array(W * CABEM * 4), W, CABEM, THREE.RGBAFormat, THREE.FloatType); tab.needsUpdate = true; const uni = { tOc: { value: PIR.tex[0] }, tOn: { value: PIR.tex[1] }, tPc: { value: pc }, tPn: { value: PELE_N() }, tCab: { value: cab }, tGente: { value: tab } }, [mc, mp, sc, sp] = materiais(uni), C = [], Pe = [];
    const nomes = PIR.nomes, H0 = null; F.forEach(({ j, R }, i) => { const t = CORPOS[i] || 'coisas'; for (const g in R) (g.startsWith('pelos') ? Pe : C).push([t, g, R[g]]); if (t === 'coisas') { MULT.cores = j.cores; return; } const N = j.ossos.length, pai = Int16Array.from(j.pai), H = Float64Array.from(j.H.flat()), D = new Float64Array(N * 3); for (let a = 0; a < N; a++) for (let k = 0; k < 3; k++) D[a * 3 + k] = H[a * 3 + k] - (pai[a] >= 0 ? H[pai[a] * 3 + k] : 0); MULT.T[t] = { nome: t, j, nomes: j.ossos, N, pai, H, D, geo: {}, dele: null, base: BASE[j.base], esc: j.esc || 1, altura: j.altura, cores: j.cores, variantes: j.variantes }; });
    MULT.corpo = lote('multidao', C, CABEM * KC, mc, sc); MULT.pelos = lote('multidao_pelos', Pe, CABEM * KP, mp, sp); sombreia(MULT.corpo, true, true, false); sombreia(MULT.pelos, true, !LEVE, false, true); for (let i = CABEM - 1; i >= 0; i--) MULT.livre.push(i); MULT.pronta = true;
  })());
}
/** a multidão vive junto da ilha principal */
export function montaMultidao(l) { l.g.add(MULT.corpo, MULT.pelos); }

const FOFO = { vendeiro: .034, menino: .02, rapaz: .02, estivador: .03, pescador: .03, mercador: .078, nobre: .078, guarda: .078, sargento: .078 }; // quem usa calção fofo por baixo
/** quem usa casaca por cima do calção cheio: quanto o meio da coxa fica atrás do osso (no quadril e no joelho) */
const COXA = { mercador: [-.022, -.045], nobre: [-.022, -.045], guarda: [-.020, -.045], sargento: [-.020, -.045] };
const PERNAS = [26, 27, 28, 49, 50, 51]; // coxa, joelho e tornozelo de cada lado
const T3 = new Float64Array(3), QA = new Float64Array(4), COR = ['1', '2', '3', '4'], _M = new THREE.Matrix4();
/** um corpo da multidão. Tem os mesmos comandos de Boneco (gente.js), mas não tem malha própria */
export class Figura extends Boneco {
  /** tipo: um de CORPOS; variante: cabeça (a, b, c...); pele: nome em PELES; cores: { 1: [r,g,b] ... } em luz linear; esc: tamanho */
  constructor(tipo, { variante, pele = 'h1', cores = {}, esc = 1 } = {}) { super(MULT.T[tipo], null); this.tipo = tipo; this.g.scale.setScalar(this.esc = this.T.esc * esc); this.pele = PELES.indexOf(pele); this.variante = variante || this.T.variantes[0]; this.cores = cores; this.uni = { uPisca: { value: 0 }, uBoca: { value: 0 }, uOlhar: { value: new THREE.Vector2() } }; this.co = [null, null]; this.linha = -1; this.nv = 3; this.ve = false; }
  /** entra em cena: ganha uma linha da tabela (devolve false se a rua está cheia) */
  entra() { if (this.linha >= 0) return true; if (!MULT.livre.length) return false; this.linha = MULT.livre.pop(); MULT.gente.add(this); this.arruma(); return true; }
  sai() { if (this.linha < 0) return; const r = this.linha; for (let k = 0; k < KC; k++) MULT.corpo.setVisibleAt(r * KC + k, false); for (let k = 0; k < KP; k++) MULT.pelos.setVisibleAt(r * KP + k, false); MULT.livre.push(r); MULT.gente.delete(this); this.linha = -1; }
  /** escolhe as formas (corpo, cabeça, o que tem nas mãos) e escreve as cores */
  arruma() {
    const r = this.linha; if (r < 0) return; const G = MULT.G[this.tipo], v = this.variante, C = MULT.corpo, P = MULT.pelos, nv = this.nv, poe = (B, id, ids) => { B.setVisibleAt(id, !!ids); if (ids) B.setGeometryIdAt(id, ids[nv]); };
    poe(C, r * KC, G.corpo); poe(C, r * KC + 1, G['corpo_' + v]); this.co.forEach((c, i) => poe(C, r * KC + 2 + i, c && c.v !== false && MULT.G.coisas[c.nome])); poe(P, r * KP, nv < 3 && G.pelos); poe(P, r * KP + 1, G['pelos_' + v]);
    const a = MULT.a, o = (r * W + TI) * 4, b = this.T.cores; COR.forEach((c, i) => { const q = this.cores[c], z = b[c]; for (let k = 0; k < 3; k++) a[o + i * 4 + k] = q && z ? -max(q[k], .0006) : 1; a[o + 28 + i] = z ? max(.006, z[0] * .25 + z[1] * .6 + z[2] * .15) : 1; }); a[o + 3] = this.pele; a[o + 7] = this.T.base;
    this.co.forEach((c, i) => { const k = o + 20 + i * 4, bc = c && c.cor && MULT.cores[c.nome] && Object.values(MULT.cores[c.nome])[0]; for (let q = 0; q < 3; q++) a[k + q] = bc ? c.cor[q] / max(bc[q], .004) : 1; }); this.suja();
  }
  suja() { if (this.linha >= 0) MULT.tab.addUpdateRange(this.linha * W * 4, W * 4), MULT.tab.needsUpdate = true; }
  nivel(n) { if (n === this.nv) return; this.nv = n; this.arruma(); }
  /** segura uma coisa: vaga 0 ou 1; osso: nome do osso (ou null: no espaço do corpo); p e q: lugar e giro */
  segura(vaga, nome, { osso = 'hand_r', p = [0, 0, 0], q = [0, 0, 0, 1], cor, e = 1 } = {}) { const c = this.co[vaga]; if (!nome) { if (c) { this.co[vaga] = null; this.arruma(); } return null; } this.co[vaga] = { nome, i: osso ? this.osso(osso) : -1, p, q, cor, e }; this.arruma(); return this.co[vaga]; }
  /** escreve ossos, coisas, olhar e fala na linha dela */
  envia() {
    const r = this.linha; if (r < 0) return; const { G, P } = this, { N, H } = this.T, M = MULT.a, o0 = r * W * 4;
    for (let i = 0; i < N; i++) { const x = G[i * 4], y = G[i * 4 + 1], z = G[i * 4 + 2], w = G[i * 4 + 3], o = o0 + i * 12, hx = H[i * 3], hy = H[i * 3 + 1], hz = H[i * 3 + 2], a = 1 - 2 * (y * y + z * z), b = 2 * (x * y + z * w), c = 2 * (x * z - y * w), d = 2 * (x * y - z * w), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z + x * w), g = 2 * (x * z + y * w), h = 2 * (y * z - x * w), k = 1 - 2 * (x * x + y * y); M[o] = a; M[o + 1] = d; M[o + 2] = g; M[o + 3] = P[i * 3] - (a * hx + d * hy + g * hz); M[o + 4] = b; M[o + 5] = e; M[o + 6] = h; M[o + 7] = P[i * 3 + 1] - (b * hx + e * hy + h * hz); M[o + 8] = c; M[o + 9] = f; M[o + 10] = k; M[o + 11] = P[i * 3 + 2] - (c * hx + f * hy + k * hz); }
    for (let s = 0; s < 2; s++) { const c = this.co[s]; if (!c) continue; let q = c.q, px = c.p[0], py = c.p[1], pz = c.p[2]; if (c.i >= 0) { qv(T3, 0, G, c.i * 4, px, py, pz); px = P[c.i * 3] + T3[0]; py = P[c.i * 3 + 1] + T3[1]; pz = P[c.i * 3 + 2] + T3[2]; qm(QA, 0, G, c.i * 4, c.q, 0); q = QA; } const [x, y, z, w] = q, E = c.e, o = o0 + (SL + s * 3) * 4; M[o] = E * (1 - 2 * (y * y + z * z)); M[o + 1] = E * 2 * (x * y - z * w); M[o + 2] = E * 2 * (x * z + y * w); M[o + 3] = px; M[o + 4] = E * 2 * (x * y + z * w); M[o + 5] = E * (1 - 2 * (x * x + z * z)); M[o + 6] = E * 2 * (y * z - x * w); M[o + 7] = py; M[o + 8] = E * 2 * (x * z - y * w); M[o + 9] = E * 2 * (y * z + x * w); M[o + 10] = E * (1 - 2 * (x * x + y * y)); M[o + 11] = pz; }
    const t = o0 + TI * 4, u = this.uni; M[t + 11] = u.uPisca.value; M[t + 15] = u.uBoca.value; M[t + 16] = u.uOlhar.value.x; M[t + 17] = u.uOlhar.value.y; const cx = COXA[this.tipo]; for (let k = 0; k < 6; k++) { const i = PERNAS[k] * 3, o = o0 + (PE + k) * 4; if (cx && k % 3 < 2) qv(T3, 0, G, (k < 3 ? 26 : 49) * 4, 0, 0, cx[k % 3]); else T3.fill(0); M[o] = P[i] + T3[0]; M[o + 1] = P[i + 1] + T3[1]; M[o + 2] = P[i + 2] + T3[2]; M[o + 3] = k === 0 ? H[i + 1] : k === 1 ? (H[5] + H[8]) / 2 : k === 2 ? FOFO[this.tipo] || 0 : k === 3 && cx ? 1 : 0; } this.suja();
  }
  /** põe o corpo no lugar dele no mundo (depois de mexer em g) */
  poe() { const r = this.linha; if (r < 0) return; const g = this.g; g.updateMatrix(); for (let k = 0; k < KC; k++) if (k < 2 || this.co[k - 2]) MULT.corpo.setMatrixAt(r * KC + k, g.matrix); for (let k = 0; k < KP; k++) MULT.pelos.setMatrixAt(r * KP + k, g.matrix); }
  onde(i, out, dx = 0, dy = 0, dz = 0) { qv(T3, 0, this.G, i * 4, dx, dy, dz); return out.set(this.P[i * 3] + T3[0], this.P[i * 3 + 1] + T3[1], this.P[i * 3 + 2] + T3[2]).multiplyScalar(this.esc).applyQuaternion(this.g.quaternion).add(this.g.position); }
}
