// Bichos com ossos, muitos de cada vez: todos os da mesma espécie são desenhados juntos, e os ossos de cada um vão numa linha de uma imagem que a placa de vídeo lê.
import { MeshoptDecoder } from 'extras';
import { THREE, V3, Q, cena, camera, dados, textura, remenda, sombreia } from './nucleo.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, sqrt } = Math, leve = Q.nome === 'leve';
let ARQ = null;
/** lê modelos/bichos.json: malhas (três níveis) e esqueletos */
export async function carregaBichos() {
  if (ARQ) return ARQ; const mx = leve ? 1024 : 2048, [j, ac, an, gc, gn] = await Promise.all([dados('bichos'), textura('aves.webp', { srgb: true, max: mx, rep: false }), textura('aves_n.webp', { max: mx, rep: false }), textura('gado.webp', { srgb: true, max: mx, rep: false }), textura('gado_n.webp', { max: mx, rep: false })]), s = atob(j.b), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); j.b = null;
  const vert = ([o, t, st], n, K) => { const d = new Uint8Array(n * st); MeshoptDecoder.decodeVertexBuffer(d, n, st, b.subarray(o, o + t)); return new K(d.buffer); }, ind = ([ni, [o, t]]) => { const d = new Uint8Array(ni * 4); MeshoptDecoder.decodeIndexBuffer(d, ni, 4, b.subarray(o, o + t)); return new Uint32Array(d.buffer); }, E = {};
  for (const nome in j.bichos) {
    const q = j.bichos[nome], a = q.atr, n = q.nv, p = vert(a.pos, n, Int16Array), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = p[i * 4 + k] * q.esc;
    const at = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(vert(a.nor, n, Int8Array), 4, true), uv: new THREE.BufferAttribute(vert(a.uv, n, Uint16Array), 2, true), color: new THREE.BufferAttribute(vert(a.cor, n, Uint8Array), 4, true), oi: new THREE.BufferAttribute(vert(a.ji, n, Uint8Array), 4), op: new THREE.BufferAttribute(vert(a.jw, n, Uint8Array), 4, true) };
    const N = q.ossos.length, H = Float64Array.from(q.H.flat()), ix = {}; q.ossos.forEach((o, i) => { ix[o] = i; }); E[nome] = { nome, N, H, pai: q.pai, ix, meta: q.meta, geo: q.niveis.map((l) => { const g = new THREE.BufferGeometry(), d = ind(l); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(d) : d, 1)); return g; }) };
  }
  return (ARQ = { E, tex: { aves: [ac, an], gado: [gc, gn] } });
}
export const especie = (n) => ARQ && ARQ.E[n];
const VERT = `attribute vec4 oi, op; attribute float aLin; attribute vec4 aTom; uniform highp sampler2D uOssos; varying vec2 vPu; varying vec4 vTom; varying vec3 vPl;
mat4 osso(float i){ int x=int(i+.5)*3, y=int(aLin+.5); vec4 a=texelFetch(uOssos,ivec2(x,y),0), b=texelFetch(uOssos,ivec2(x+1,y),0), c=texelFetch(uOssos,ivec2(x+2,y),0); return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }
mat4 ossos4(){ mat4 m=osso(oi.x)*op.x; if(op.y>0.) m+=osso(oi.y)*op.y; if(op.z>0.) m+=osso(oi.z)*op.z; if(op.w>0.) m+=osso(oi.w)*op.w; return m; }\n`;
// pelo dos bichos de quatro patas: cor própria (vTom.rgb) com malhas e manchas sorteadas pelo número de cada um (vTom.a)
const RUIDO = `float hq(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float rq(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hq(i),hq(i+vec3(1,0,0)),f.x),mix(hq(i+vec3(0,1,0)),hq(i+vec3(1,1,0)),f.x),f.y),mix(mix(hq(i+vec3(0,0,1)),hq(i+vec3(1,0,1)),f.x),mix(hq(i+vec3(0,1,1)),hq(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`;
export const PELO = {
  vaca: { cod: 'vaca', tex: 'gado', rug: .84, glsl: RUIDO, luz: ' ', brilho: 'roughnessFactor=mix(.42,roughnessFactor,vColor.a);', cor: `{ float se=vTom.a, t=floor(se*4.), lu=dot(cB,vec3(.3333))*2.; vec3 q=vPl+vec3(se*91.,se*37.,se*53.); float n=rq(q*2.1)*.62+rq(q*5.3)*.26+rq(q*15.)*.12, ba=smoothstep(.95,.62,vPl.y); float lim=t<.5?-1.:t<1.5?.47:t<2.5?.40:.30; float br=smoothstep(.018,-.018,n-lim-ba*(t<.5?0.:.10)); vec3 pe=vTom.rgb; float es=max(smoothstep(.62,.30,vPl.y),smoothstep(1.18,1.40,vPl.z)*step(vPl.y,1.30)); pe*=1.-.42*es; pe=mix(pe,pe*.72,smoothstep(.45,.75,rq(q*1.3+7.))*.6); vec3 al=vec3(.78,.735,.65)*(1.-.10*rq(q*9.)); al=mix(al,vec3(.42,.32,.22),smoothstep(.50,.12,vPl.y)*.35); cB=mix(cB,mix(pe,al,br)*lu,vColor.a); }` },
  porco: { cod: 'porco', tex: 'gado', rug: .80, glsl: RUIDO, luz: ' ', brilho: 'roughnessFactor=mix(.40,roughnessFactor,vColor.a);', cor: `{ float se=vTom.a, t=floor(se*3.), lu=dot(cB,vec3(.3333))*2.; vec3 q=vPl*2.+vec3(se*91.,se*37.,se*53.); float n=rq(q*2.3)*.60+rq(q*5.9)*.28+rq(q*17.)*.12; float lim=t<.5?-1.:t<1.5?.44:.56; float br=smoothstep(.030,-.030,n-lim); vec3 pe=vTom.rgb, al=mix(vec3(.66,.44,.36),vec3(.60,.43,.33),rq(q*7.)); vec3 co=mix(pe,al,br)*mix(1.,lu,.85); float la=smoothstep(.42,.62,rq(q*3.1+3.)+smoothstep(.34,.06,vPl.y)*.55-.18); co=mix(co,vec3(.25,.175,.115)*(.7+.6*rq(q*22.)),la*.80); cB=mix(cB,co,max(vColor.a,la*.55)); }` },
};
/** a mesma pele para todos; cor do ponto = tinta (dobro) e, no quarto número, quanto a cor própria de cada bicho vale ali */
function pele(cod, im, ossos, o) {
  const uni = { uPele: { value: im[0] }, uPeleN: { value: im[1] }, uOssos: { value: ossos } };
  const m = remenda(new THREE.MeshStandardMaterial({ roughness: o.rug ?? .78, metalness: 0, vertexColors: true, side: o.dupla === false ? THREE.FrontSide : THREE.DoubleSide }), 'bicho_' + cod, (s) => {
    Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <beginnormal_vertex>', 'mat4 mOs=ossos4(); vec3 objectNormal=mat3(mOs)*normal;').replace('#include <begin_vertex>', 'vPu=uv; vTom=aTom; vPl=position; vec3 transformed=(mOs*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPele,uPeleN; varying vec2 vPu; varying vec4 vTom; varying vec3 vPl;\n' + (o.glsl || ''))
      .replace('#include <color_fragment>', `vec4 tC=texture2D(uPele,vPu); if(tC.a<.42) discard; vec3 cB=tC.rgb*vColor.rgb*2.; ${o.cor || 'cB=mix(cB,vTom.rgb*(.25+1.5*dot(cB,vec3(.33))),vTom.a*vColor.a);'} ${o.dupla === false ? '' : 'if(!gl_FrontFacing) cB=mix(cB,vec3(dot(cB,vec3(.4)))+.10,.22);'} diffuseColor.rgb=cB;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.brilho || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${o.luz || 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,.98,.86)*uSolCor*max(0.,-dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize((viewMatrix*vec4(uSolDir,0.)).xyz)))*.10*vColor.a;'}`)
      .replace('#include <normal_fragment_maps>', `{ vec4 nq=texture2D(uPeleN,vPu); vec3 nM=vec3(nq.r*2.-1.,nq.a*2.-1.,0.); nM.z=sqrt(max(.04,1.-dot(nM.xy,nM.xy))); vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vPu), s1=dFdy(vPu); vec3 p1=cross(q1,normal), p0=cross(normal,q0), tT=p1*s0.x+p0*s1.x, tB=p1*s0.y+p0*s1.y; float de=max(dot(tT,tT),dot(tB,tB)), es=de==0.?0.:inversesqrt(de); normal=normalize(mat3(tT*es,tB*es,normal)*nM); }`);
  });
  const d = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); d.onBeforeCompile = (s) => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', 'vPu=uv; vec3 transformed=(ossos4()*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPele; varying vec2 vPu;').replace('#include <map_fragment>', '#include <map_fragment>\nif(texture2D(uPele,vPu).a<.42) discard;'); }; d.customProgramCacheKey = () => 'bicho_s'; return [m, d];
}
const _m = new THREE.Matrix4();
/** um bando de uma espécie. Uso por quadro: zera(); para cada bicho: const M = lin(...) , escreve os ossos em M; fecha() */
export class Bando {
  constructor(nome, cap, o = {}) {
    const E = this.E = ARQ.E[nome]; this.cap = cap; this.N = E.N; this.D = new Float32Array(E.N * 3 * cap * 4); this.tex = new THREE.DataTexture(this.D, E.N * 3, cap, THREE.RGBAFormat, THREE.FloatType); this.tex.magFilter = this.tex.minFilter = THREE.NearestFilter; this.tex.needsUpdate = true; const [mt, ms] = pele(o.cod || 'ave', ARQ.tex[o.tex || 'aves'], this.tex, o); this.mt = mt; this.d = o.d || [5, 16]; this.al = o.alcance || 400; this.L = [];
    E.geo.forEach((g0, l) => { const g = g0.clone(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); const a = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1), t = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aLin', a); g.setAttribute('aTom', t); const im = new THREE.InstancedMesh(g, mt, cap); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.customDepthMaterial = ms; im.name = 'bicho_' + nome + l; sombreia(im, l < 2, l > 0 && !!o.sombraLonge, false); im.visible = false; im.count = 0; cena.add(im); this.L.push({ im, a, t, n: 0 }); });
  }
  zera() { this.n = 0; for (const g of this.L) g.n = 0; }
  /** m: matriz do bicho no mundo; e: tamanho; tom: [r,g,b,quanto]. Devolve a linha onde escrever os ossos (ou -1 se ninguém vai ver) */
  poe(m, p, tom, tam = 1) { const dc = p.distanceTo(camera.position) / tam; if (dc > this.al || this.n >= this.cap) return -1; const k = this.n++, q = leve ? .62 : 1, g = this.L[dc < this.d[0] * q ? 0 : dc < this.d[1] * q ? 1 : 2], i = g.n++; g.im.setMatrixAt(i, m); g.a.array[i] = k; if (tom) g.t.setXYZW(i, tom[0], tom[1], tom[2], tom[3]); else g.t.setXYZW(i, 0, 0, 0, 0); return k; }
  fecha() { let algum = false; for (const g of this.L) { g.im.count = g.n; g.im.visible = g.n > 0; if (g.n) { algum = true; g.im.instanceMatrix.needsUpdate = true; g.a.needsUpdate = true; g.t.needsUpdate = true; } } if (algum) this.tex.needsUpdate = true; }
}
// ---------------------------------------------------------------- contas com matrizes 3x4 (12 números, linha a linha), sem criar objetos
export const nova = () => new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
export function mul(o, a, b) { for (let r = 0; r < 12; r += 4) { const x = a[r], y = a[r + 1], z = a[r + 2], w = a[r + 3], c0 = x * b[0] + y * b[4] + z * b[8], c1 = x * b[1] + y * b[5] + z * b[9], c2 = x * b[2] + y * b[6] + z * b[10], c3 = x * b[3] + y * b[7] + z * b[11] + w; o[r] = c0; o[r + 1] = c1; o[r + 2] = c2; o[r + 3] = c3; } return o; }
/** gira em volta de um eixo que passa pelo ponto (px,py,pz) e depois desloca (dx,dy,dz) */
export function giraEm(o, ax, ay, az, g, px, py, pz, dx = 0, dy = 0, dz = 0) { const c = cos(g), s = sin(g), t = 1 - c; o[0] = t * ax * ax + c; o[1] = t * ax * ay - s * az; o[2] = t * ax * az + s * ay; o[4] = t * ax * ay + s * az; o[5] = t * ay * ay + c; o[6] = t * ay * az - s * ax; o[8] = t * ax * az - s * ay; o[9] = t * ay * az + s * ax; o[10] = t * az * az + c; o[3] = px + dx - (o[0] * px + o[1] * py + o[2] * pz); o[7] = py + dy - (o[4] * px + o[5] * py + o[6] * pz); o[11] = pz + dz - (o[8] * px + o[9] * py + o[10] * pz); return o; }
export const ponto = (m, x, y, z, o) => o.set(m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]);
/** escreve a matriz no lugar do osso i da linha k; espelho = lado direito */
export function grava(B, k, i, m, espelho) { const D = B.D; let o = (k * B.N + i) * 12; if (espelho) { D[o] = m[0]; D[o + 1] = -m[1]; D[o + 2] = -m[2]; D[o + 3] = -m[3]; D[o + 4] = -m[4]; D[o + 5] = m[5]; D[o + 6] = m[6]; D[o + 7] = m[7]; D[o + 8] = -m[8]; D[o + 9] = m[9]; D[o + 10] = m[10]; D[o + 11] = m[11]; } else for (let c = 0; c < 12; c++) D[o + c] = m[c]; }
