// Os navios que passam pelo mar: mercadores, pescadores, a Marinha Real e os navios negros das Cinzas.
// Só existem perto de quem joga: nascem depois do horizonte (primeiro aparecem as velas), seguem a sua rota desviando das ilhas e somem longe de novo.
// Lugar e rumo são sempre os do mundo inteiro (não os da ilha em uso), por isso nada muda quando a ilha troca.
import { THREE, U, V3, V4, Q, PARAM, cena, camera, dados, imagem, pixels, novoConjunto, poeCamada, fechaConjunto, sombreia, cru } from './nucleo.js';
import { MeshoptDecoder } from 'extras';
import { T as TELA } from './pos.js';
import { materialArranjo, MOB, OBJ } from './objetos.js';
import { FICHAS } from './estaleiro.js';
import { ILHAS, rodasDe } from './mapa.js';
import { JOG } from './jogador.js';
import { NAVIO } from './navio.js';
import { MAR } from './mundo.js';
import { TEMPO, RED, vagasEm, correnteza } from './clima.js';
import { alturaMar, carimba, carimbaLonge, RASTRO } from './agua.js';
import { luz, tiraLuz, noite } from './luzes.js';
import { HORA } from './ceu.js';
import { BANDEIRA } from './marca.js';
import { EMB } from './icones.js';
import { linear } from './perfil.js';
import { carregaMarujos, embarca, atualizaMarujos } from './marujos.js';
const { sin, cos, min, max, abs, hypot, atan2, asin, sqrt, exp, PI, random, floor, sign, round } = Math, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, sorte = (a, b) => a + random() * (b - a), volta = (a) => atan2(sin(a), cos(a)), um = (L) => L[floor(random() * L.length)], hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const LEVE = Q.nome === 'leve';
/** quantos navios ficam por perto, até onde vale a versão detalhada e onde eles nascem e somem (m) */
export const VISTA = { n: { leve: 3, media: 5, alta: 6, ultra: 7 }[Q.nome], perto: { leve: 130, media: 240, alta: 360, ultra: 460 }[Q.nome], nasce: [1480, 1700], some: 1880 };
export const FROTA = [];

// ---------------------------------------------------------------- os três modelos (uma versão de perto e uma de longe, cada uma num desenho só)
const M = {}; let D = null; const bytes = (s) => cru(s);
function geometria(d, cordas) {
  const n = d.n, v = new Uint8Array(n * 20), I = new Uint8Array(d.t * 4); MeshoptDecoder.decodeVertexBuffer(v, n, 20, bytes(d.v)); MeshoptDecoder.decodeIndexBuffer(I, d.t, 4, bytes(d.i)); const W = new DataView(v.buffer), p = new Float32Array(n * 3), q = new Int8Array(n * 4), u = new Float32Array(n * 2), c = new Uint8Array(n * 4), k = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const o = i * 20, f = v[o + 7] === 2; for (let e = 0; e < 3; e++) { p[i * 3 + e] = W.getInt16(o + e * 2, true) / 32767 * d.m; q[i * 4 + e] = W.getInt8(o + 8 + e); } for (let e = 0; e < 2; e++) { const x = W.getUint16(o + 12 + e * 2, true) / 65535; u[i * 2 + e] = f ? x : d.u0 + x * d.du; } for (let e = 0; e < 4; e++) c[i * 4 + e] = v[o + 16 + e]; k[i * 3] = v[o + 6]; k[i * 3 + 1] = v[o + 7]; k[i * 3 + 2] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true)); g.setAttribute('uvo', new THREE.BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('cam', new THREE.BufferAttribute(k, 3)); const i32 = new Uint32Array(I.buffer), A = [], B = []; for (let i = 0; i < i32.length; i += 3) (v[i32[i] * 20 + 7] === 2 ? B : A).push(i32[i], i32[i + 1], i32[i + 2]); g.setIndex(new THREE.BufferAttribute(new (n > 65535 ? Uint32Array : Uint16Array)(cordas ? A.concat(B) : A), 1)); if (cordas) { g.addGroup(0, A.length, 0); g.addGroup(A.length, B.length, 1); } g.computeBoundingBox(); g.computeBoundingSphere(); g.boundingSphere.radius += 2; return g;
}
async function tira(url, srgb, lado) { // uma tira de camadas vira um conjunto de texturas
  const im = await imagem(url), n = min(lado, im.width), k = Math.round(im.height / im.width), d = pixels(im, n, n * k), t = novoConjunto(n, k, srgb, LEVE ? 2 : 6), q = n * n * 4; for (let i = 0; i < k; i++) poeCamada(t, i, d.subarray(i * q, i * q + q)); return fechaConjunto(t);
}
const N_T = 26;
/** até que altura vai a madeira do casco em cada pedaço do comprimento */
function perfil(m) { const g = m.longe.attributes, p = g.position, c = g.cam, [z0, z1, w] = m.F.casco, T = new Float32Array(N_T).fill(m.F.ao + .6); for (let i = 0; i < p.count; i++) { if (c.getY(i) > .5) continue; const x = abs(p.getX(i)), y = p.getY(i), k = floor((p.getZ(i) - z0) / (z1 - z0) * N_T); if (k < 0 || k >= N_T || y > m.F.ao + 7.5) continue; const l = w[min(w.length - 1, round(k / (N_T - 1) * (w.length - 1)))]; if (x > l * .55) T[k] = max(T[k], y); } return T; }
export const topoDe = (id, z) => { const m = M[id], [z0, z1] = m.F.casco, k = floor((z - z0) / (z1 - z0) * N_T); return k < 0 || k >= N_T ? -9 : m.topo[k]; };
const lisa = (k) => { const d = new Uint8Array(4 * k); for (let i = 0; i < k; i++) d.set([128, 128, 215, 255], i * 4); const t = new THREE.DataArrayTexture(d, 1, 1, k); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
/** baixa um tipo de navio (só na primeira vez) */
export function chama(id) { const m = M[id] = M[id] || { id, F: FICHAS[id] }; return m.p = m.p || (async () => { await MeshoptDecoder.ready; D = D || dados('frota'); const j = (await D)[id], l = LEVE ? 256 : +PARAM.get('frota') || 512, [c, n, k] = await Promise.all([tira(`frota_${id}_c.webp`, true, l), LEVE ? lisa(m.F.nTex) : tira(`frota_${id}_n.webp`, false, l), tira(`frota_${id}_m.webp`, false, 256)]); m.perto = geometria(j.perto, true); m.longe = geometria(j.longe, false); m.topo = perfil(m); m.tex = [c, n, k]; m.ref = j.ref; m.np = m.F.pintura.length; m.ok = true; return m; })(); }
export const TIPOS = ['bergantim', 'chalupa', 'galeao'];
export async function carregaFrota() { const g = carregaMarujos(); for (const id of TIPOS) await chama(id); await g; }

// ---------------------------------------------------------------- a cara de cada um: tinta do casco, pano das velas, desenho e bandeira
const CARAS = {
  marinha: { nomes: ['Vigilante', 'Sentinela', 'Soberano', 'Constância', 'Justiceiro'], navios: ['galeao', 'bergantim', 'bergantim'], tintas: [['#d9cda8', '#15284a', '#bf9238']], velas: ['#e6dfcc'], marca: { band: [['ancora', 50, 60, .74], ['coroa', 50, 13, .40]], cor: '#142a52', tinta: '#e9e0c4', vela: [['ancora', 50, 50, .90]], tinta2: '#1a3059' }, vel: [5.6, 6.6], canhoes: true, farda: { galeao: [.0032, 4.72, .60, 5.75], bergantim: [.0110, 2.62, .46, 3.75], chalupa: [.0110, 1.9, .40, 2.9] } },
  mercante: { nomes: ['Boa Esperança', 'Santa Luzia', 'Dona Clara', 'Três Irmãos', 'Flor de Canela', 'Bom Retorno', 'Estrela do Norte'], navios: ['galeao', 'bergantim', 'bergantim', 'chalupa'], tintas: [['#b98a34', '#23201f', '#7d1d15'], ['#c2a35a', '#1f4230', '#7c1c14'], ['#c9b98f', '#4a2a1a', '#2f4a3a'], ['#8c2a1b', '#3a271c', '#cf9d3c'], null], velas: ['#cdbd96', '#d8cba8', '#b99a68', '#c7a98a'], listras: ['#7d231a', '#2f5a40', null, null], marca: { band: [['andorinha', 50, 50, .95]], cor: '#c6a044', tinta: '#23385a' }, vel: [4.4, 5.8], canhoes: true },
  pesca: { nomes: ['Tainha', 'Pé de Vento', 'Linha Fina', 'Maria Sardinha', 'Siri Azul'], navios: ['chalupa'], tintas: [['#c9b98f', '#1f6d74', '#a8371f'], ['#a8371f', '#cbbf9e', '#23385a'], ['#d0b25a', '#5a4632', '#23385a'], null], velas: ['#b8763f', '#9c5a30', '#cdbd96', '#c9a56e'], marca: { band: [['concha', 50, 50, .95]], cor: '#d8ccaa', tinta: '#1f6d74' }, vel: [2.4, 3.6], canhoes: false },
  paz: { marca: { band: [], cor: '#ece7d8', tinta: '#ece7d8' } },
  cinzas: { nomes: ['Fuligem', 'Boca de Fornalha', 'Cinza Viva', 'Último Farol'], navios: ['bergantim', 'galeao', 'bergantim'], tintas: [['#7d2409', '#131214', '#d8651a']], velas: ['#232024'], marca: { band: [['chama', 50, 50, 1]], cor: '#161417', tinta: '#e0661a', vela: [['chama', 50, 50, 1]], tinta2: '#d1521a' }, vel: [6.0, 7.0], canhoes: true, luz: [1.0, .30, .08] },
};
export const NOME = { marinha: 'Marinha Real', mercante: 'Navio mercante', pesca: 'Barco de pesca', cinzas: 'Navio das Cinzas' };
const MARCAS = {}; let mBand = {};
function marcaDe(tipo) { // o desenho da bandeira (metade esquerda) e o da vela (direita) de cada tipo de navio
  if (MARCAS[tipo]) return MARCAS[tipo]; const q = CARAS[tipo].marca, t = document.createElement('canvas'); t.width = 512; t.height = 256; const c = t.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 512, 256); [q.band, q.vela].forEach((L, i) => { for (const [e, x, y, s] of L || []) { c.setTransform(2.32 * s, 0, 0, 2.32 * s, i * 256 + 12 + 2.32 * (x - 50 * s), 12 + 2.32 * (y - 50 * s)); c.fillStyle = '#fff'; c.fill(new Path2D(EMB[e]), 'evenodd'); } });
  const x = new THREE.CanvasTexture(t); x.anisotropy = 4; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; return MARCAS[tipo] = { uMarca: { value: x }, uMk: { value: V4(1, q.vela ? 1 : 0, 0, 0) }, uMkP: { value: V3(...linear(q.cor)) }, uMkT: { value: V3(...linear(q.tinta)) }, uMkV: { value: V3(...linear(q.tinta2 || q.tinta)) } };
}
const DECL = '\nuniform sampler2D uMarca; uniform vec4 uMk; uniform vec3 uMkP,uMkT,uMkV;\n', uPontoF = { value: .002 };
/** as cores do dono na madeira: cada tinta entra na sua parte da máscara e guarda o claro e o escuro da textura */
export const PINTA = 'if(uTa.w>.5&&vCam.x<uNP-.5){ vec3 mk=texture(tFm,vec3(vUvO,vCam.x)).rgb; float s=mk.r+mk.g+mk.b; if(s>.04){ vec3 g=sqrt(diffuseColor.rgb), w=s>1.?mk/s:mk; float sw=w.x+w.y+w.z, f=clamp(dot(g,vec3(.30,.59,.11))/max(dot(w,uRef),.001)*sw,.25,2.1), v=1.-(f>1.55?min(.45,(f-1.55)*.5):.09); vec3 p=(uTa.rgb*w.x+uTb*w.y+uTc*w.z)*f*v+g*(1.-sw*v); diffuseColor.rgb=p*p; } }';
const COR = (perto) => `
  { float tp=vCam.y; if(tp<.5){ ${PINTA} if(uFarda.w>.5&&vColor.a<.99){ float y=vLocF.y-uFarda.x*vLocF.z*vLocF.z, b=abs(y-uFarda.y), w=(1.-vColor.a)*smoothstep(uFarda.w+.05,uFarda.w-.05,y); vec3 g=sqrt(texture(tOc,vec3(vUvO,vCam.x)).rgb); float f=clamp(dot(g,vec3(.30,.59,.11))/.215,.50,1.45); vec3 p=b<uFarda.z?uTa.rgb*mix(f,1.,.45):b<uFarda.z+.085?uTc*f*1.15:uTb*mix(f,1.,.2); diffuseColor.rgb=mix(diffuseColor.rgb,p*p,w*.93); }
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.58,.42),smoothstep(1.4,-.6,vLocF.y)*.7); }
    else if(tp<1.5){ ${perto ? 'if(max(diffuseColor.r,diffuseColor.g)<.012) discard;' : ''} vec2 pl=vColor.r>.5?vLocF.xy:vLocF.zy; if(uFuro>.01&&texture2D(uRuido,pl*.115+.37).g<.20+uFuro*.42) discard; float l_=dot(diffuseColor.rgb,vec3(.30,.55,.15))/uPanoLF; vec3 p_=uPanoF.rgb; if(uPanoF2.w>.5) p_=mix(p_,uPanoF2.rgb,smoothstep(.327,.340,abs(fract(pl.x*.95/3.+.5)-.5))*.85); diffuseColor.rgb=p_*(.22+.78*clamp(l_,.25,1.7)); ${perto ? 'diffuseColor.rgb*=1.-smoothstep(.05,.015,abs(fract(pl.x*.95+.5)-.5))*.16;' : ''}
      if(uMk.y>.5&&vColor.g>.002){ vec2 e=(vColor.gb*255./254.-.5)*2.; if(max(abs(e.x),abs(e.y))<.98){ float m=texture2D(uMarca,(e*.5+.5)*vec2(.5,1.)+vec2(.5,0.)).r, ga=smoothstep(.10,.62,texture2D(uRuido,pl*.23).r+.28*texture2D(uRuido,pl*1.7).g); diffuseColor.rgb=mix(diffuseColor.rgb,uMkV*(.75+diffuseColor.rgb*.4),m*ga*.92); } } diffuseColor.rgb*=1.-uQueima*.75*smoothstep(.35,.8,texture2D(uRuido,pl*.07+.3).r); }
    else if(tp<2.5) diffuseColor.rgb=vec3(.085,.07,.052); else diffuseColor.rgb=vec3(1.); diffuseColor.rgb*=1.-uQueima*.55*smoothstep(.3,.9,texture2D(uRuido,vLocF.zy*.05).g)*step(tp,.5); }`;
const VERT = (perto) => `vUvO=uvo; vCam=cam; vCobF=1.;
  if(abs(cam.y-1.)<.5){ float pw=color.a; ${perto ? 'float fz=position.x*.55+position.y*.38; float on=sin(uT*1.15+fz)*.17+sin(uT*2.7+position.x*1.2-position.y*.8)*.060;' : 'float on=0.;'} if(color.r>.5){ transformed.z+=pw*(uVelF.x*.75+on*uVelF.y); transformed.x+=pw*on*.25; } else transformed.x+=pw*(.8*(uVelF.z*(.42+.55*uVelF.x)-1.)+on); transformed.y+=uVelF.w*pw*.0; }
  else if(abs(cam.y-2.)<.5){ vec3 pv=(modelViewMatrix*vec4(position,1.)).xyz, tv=(modelViewMatrix*vec4(normal,0.)).xyz, la=normalize(cross(tv,pv)); float r0=max(color.a*.12,.004), px=max(0.,-pv.z)*uPontoF*.6, r=max(r0,px); vCobF=clamp(r0/max(px,1e-5)*2.1+.10,.0,1.); transformed+=(vec4(la,0.)*modelViewMatrix).xyz*(uvo.x*2.-1.)*r; }
  else if(cam.y>3.5&&uCanF<.5) transformed=vec3(0.); vLocF=position;\n`;
/** um material por navio (as cores mudam), mas todos usam a mesma conta na placa de vídeo */
function material(m, uni, perto, cordas) {
  const mt = materialArranjo('frota', m.tex[0], m.tex[1], { dupla: true, transluz: .55, mais: uni, extraF: { cor: COR(perto) } }), a = mt.onBeforeCompile;
  mt.onBeforeCompile = (s) => { a(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uPontoF,uCanF; uniform vec4 uVelF; varying vec3 vLocF; varying float vCobF;\n').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif(abs(cam.y-2.)<.5) objectNormal=normalize((vec4(-(modelViewMatrix*vec4(position,1.)).xyz,0.)*modelViewMatrix).xyz+vec3(0.,1e-3,0.));').replace('vUvO=uvo; vCam=cam;', VERT(perto));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocF; varying float vCobF; uniform highp sampler2DArray tFm; uniform vec4 uTa,uPanoF,uPanoF2; uniform vec3 uTb,uTc,uRef; uniform float uNP,uPanoLF,uQueima; uniform vec4 uFarda; uniform float uFuro;' + DECL).replace('#define TRANSLUZ 0.55', '#define TRANSLUZ (abs(vCam.y-1.)<.5?.55:0.)').replace('float metalnessFactor=vCam.y;', 'float metalnessFactor=vCam.y>3.5?.5:0.;').replace('diffuseColor.rgb*=vColor.rgb;', `if(abs(vCam.y-1.)>.5) diffuseColor.rgb*=vColor.rgb; ${cordas ? 'diffuseColor.a=vCobF;' : ''}`); };
  mt.customProgramCacheKey = () => 'frota_' + (cordas ? 'cordas' : perto ? 'perto' : 'longe'); if (cordas) mt.transparent = mt.forceSinglePass = true; return mt;
}
/** para o navio abordado (presa.js): as velas com o pano e o desenho do dono, e o que cada tipo de navio já tem na placa de vídeo */
export const materialVela = (m, uni, tex) => material({ ...m, tex: tex || m.tex }, uni, true, false), tipoDe = (id) => M[id];
function bandeira(tipo) { if (mBand[tipo]) return mBand[tipo]; const [gC, gN] = MOB.texG, m = materialArranjo('band', gC, gN, { dupla: true, transluz: .35, pano: 2, extraF: { cor: BANDEIRA } }), a = m.onBeforeCompile, k = marcaDe(tipo); m.onBeforeCompile = (s) => { a(s); Object.assign(s.uniforms, k); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + DECL); }; m.customProgramCacheKey = () => 'frota_band'; return mBand[tipo] = m; }

// ---------------------------------------------------------------- um navio
const _e = new THREE.Euler(), _v = V3();
const bandeiraDe = (n, tipo) => { n.band.material = bandeira(tipo); };
export { bandeiraDe };
export class Nau {
  constructor(tipo, id, x, z, dir) {
    const m = M[id], F = m.F, C = CARAS[tipo], t = um(C.tintas), pano = um(C.velas), li = C.listras ? um(C.listras) : null, mk = marcaDe(tipo); Object.assign(this, { tipo, id, F, C, x, z, dir, vel: 0, giro: 0, y: 0, arf: 0, bal: 0, vy: 0, va: 0, vb: 0, vida: 1, pano: 1, est: 'rota', t: 0, cruz: sorte(...C.vel), pede: 1, nome: um(C.nomes.filter((n) => !FROTA.some((o) => o.nome === n))) || C.nomes[0], fase: random() * 100, lado: 0, desvio: -1, d: 9e3, q: 0 });
    this.uni = Object.assign({ tFm: { value: m.tex[2] }, uRef: { value: V3(...m.ref) }, uNP: { value: m.np }, uTa: { value: t ? V4(...hex(t[0]), 1) : V4(0, 0, 0, 0) }, uTb: { value: V3(...hex(t ? t[1] : '#000000')) }, uTc: { value: V3(...hex(t ? t[2] : '#000000')) }, uPanoF: { value: V4(...linear(pano), 1) }, uPanoF2: { value: li ? V4(...linear(li), 1) : V4(0, 0, 0, 0) }, uPanoLF: { value: F.panoL || .4 }, uVelF: { value: V4(.9, .7, 0, 0) }, uQueima: { value: 0 }, uFuro: { value: 0 }, uFarda: { value: C.farda ? V4(...C.farda[id]) : V4(0, 0, 0, 0) }, uCanF: { value: C.canhoes ? 1 : 0 }, uPontoF }, mk);
    const g = this.g = new THREE.Group(); g.name = 'nau_' + tipo; this.mp = new THREE.Mesh(m.perto, [material(m, this.uni, true), material(m, this.uni, true, true)]); this.ml = new THREE.Mesh(m.longe, material(m, this.uni, false)); sombreia(this.mp, false, false, false); sombreia(this.ml, false, true, true); this.mp.castShadow = false; g.add(this.mp, this.ml);
    const b = this.band = new THREE.Mesh(OBJ.bandeira.geo[0], bandeira(tipo)); b.position.set(...F.bandeira.slice(0, 3)); b.scale.setScalar(F.bandeira[3] * 1.25); sombreia(b, false, false, false); g.add(b); g.rotation.order = 'YXZ'; cena.add(g);
    this.luzes = [...F.luzes, ...(F.lampioes.slice(0, 2).map((q) => [q[0], q[1] + .2, q[2], q[3] * .8, q[4], 1.1, .02]))].map(([lx, ly, lz, f, r, br]) => { const l = luz({ p: V3(), cor: C.luz || [1.0, .56, .20], raio: r, forca: 0, brilho: br || 1.6, trem: .16 }); l.lugar = null; l.loc = V3(lx, ly, lz); l.f0 = noite(0, f); return l; }); embarca(this); this.poe(0, true); FROTA.push(this);
  }
  /** meia largura do casco na altura z do navio */
  largura(z) { const [z0, z1, w] = this.F.casco, u = cl((z - z0) / (z1 - z0) * (w.length - 1), 0, w.length - 1.001), i = floor(u); return w[i] + (w[i + 1] - w[i]) * (u - i); }
  tira() { if (this.presa && this.presa.tira) this.presa.tira(); cena.remove(this.g); if (this.mg) this.mg.material.dispose(); for (const o of this.mp.material) o.dispose(); this.ml.material.dispose(); for (const l of this.luzes) tiraLuz(l); const i = FROTA.indexOf(this); if (i >= 0) FROTA.splice(i, 1); this.fora = true; }
  /** vira para o rumo pedido e ganha ou perde velocidade: rumo em radianos, v em m/s */
  navega(dt, rumo, v) { const F = this.F, g = volta(rumo - this.dir), k = min(1, .25 + this.vel / 4), q = cl(g * 1.3, -1, 1) * (F.giro[0] + F.giro[1]) * .55 * k; this.giro += (q - this.giro) * min(1, dt * .9); this.dir = volta(this.dir + this.giro * dt); v *= this.pano; const a = v > this.vel ? .55 : .8; this.vel += cl(v - this.vel, -a * dt, a * dt) + (v - this.vel) * dt * .06; this.x += sin(this.dir) * this.vel * dt; this.z += cos(this.dir) * this.vel * dt; if (RED.k > .01) { const q = correnteza(this.x - U.uOrig.value.x, this.z - U.uOrig.value.y); this.x += q[0] * dt; this.z += q[1] * dt; } }
  /** boia nas ondas e põe o desenho no lugar */
  poe(dt, ja) {
    const ox = U.uOrig.value.x, oz = U.uOrig.value.y, x = this.x - ox, z = this.z - oz, F = this.F, s = sin(this.dir), c = cos(this.dir), d = this.d = hypot(x - camera.position.x, z - camera.position.z), t = U.uT.value + this.fase; let ay, aa, ab; const vira = this.giro * min(1, this.vel / 5) * .32;
    if (d < 420 || ja) { const [bz, bx] = F.boia, h = (a, b) => alturaMar(x + a * c + b * s, z - a * s + b * c); if (d < 420 && (d < 160 || (this.q++ & 1))) { const pr = h(0, bz), po = h(0, -bz), ee = h(bx, 0), dd = h(-bx, 0); this.ay = (pr + po + ee + dd) / 4; this.aa = -Math.atan((pr - po) / (2 * bz)) * .8; this.ab = Math.atan((ee - dd) / (2 * bx)) * .55; } ay = this.ay ?? 0; aa = this.aa ?? 0; ab = (this.ab ?? 0) + vira; }
    else { ay = U.uMare.value + sin(t * .62) * .22 + vagasEm(this.x, this.z, U.uT.value); aa = sin(t * .55 + 1) * .022; if (TEMPO.mar > .2) { const b = F.boia[0]; aa -= Math.atan((vagasEm(this.x + b * s, this.z + b * c, U.uT.value) - vagasEm(this.x - b * s, this.z - b * c, U.uT.value)) / (2 * b)); } ab = sin(t * .43 + 2) * .035 + vira; }
    ab += this.tomba || 0; aa += this.afoc || 0; ay -= this.fundo || 0; if (ja) { this.y = ay; this.arf = aa; this.bal = ab; } else { const B = F.balanco; this.vy += ((ay - this.y) * B[0] - this.vy * B[1]) * dt; this.va += ((aa - this.arf) * B[2] - this.va * B[3]) * dt; this.vb += ((ab - this.bal) * B[4] - this.vb * B[5]) * dt; this.y += this.vy * dt; this.arf += this.va * dt; this.bal += this.vb * dt; }
    const baixa = ss(860, 1720, d) * 47 * (1 - ss(16, 48, camera.position.y)), g = this.g; g.position.set(x, this.y - .02 - baixa, z); g.quaternion.setFromEuler(_e.set(this.arf, this.dir, this.bal, 'YXZ')); g.updateMatrixWorld(true); this.baixa = baixa;
    const perto = !!this.presa || d < VISTA.perto * (this.mp.visible ? 1.06 : 1); this.mp.visible = perto && !this.presa; this.ml.layers[perto ? 'disable' : 'enable'](0); const sb = d < 210; this.ml.visible = !perto || sb; this.band.visible = d < 900; atualizaMarujos(this, dt, perto && !this.presa && d < (LEVE ? 120 : 260));
    const w = U.uVento.value, l = (w.x * c - w.y * s) / max(hypot(w.x, w.y), .01), V = this.uni.uVelF.value; V.x += ((this.pede > .1 ? .35 + .65 * min(1, this.vel / 5) : .12) - V.x) * min(1, dt * .6); V.z += (cl(l * 3, -1, 1) - V.z) * min(1, dt); this.band.rotation.y = -atan2(w.y, w.x) - this.dir;
    for (const f of this.luzes) { f.p.copy(f.loc).applyMatrix4(g.matrixWorld); f.forca = this.apaga ? 0 : f.f0() * (1 - ss(1100, 1650, d)) * (1 + ss(120, 700, d) * 2.4); }
  }
  /** espuma da proa e do rastro */
  espuma() {
    if (this.vel < .5 || this.baixa > 3) return; const ox = U.uOrig.value.x, oz = U.uOrig.value.y, x = this.x - ox, z = this.z - oz, s = sin(this.dir), c = cos(this.dir), k = min(1, this.vel / 6), F = this.F, [e0, , e2] = F.esteira, L = F.meia / 4.3, em = (b, a) => [x + a * c + b * s, z - a * s + b * c], dir = atan2(c, s); carimbaLonge(...em(-e0, 0), 5.5 * L, 3.6 * L, dir, .30 + .55 * k); for (const q of [-1, 1]) carimbaLonge(...em(e2 - 4, q * this.largura(e2 - 4)), 4.5 * L, 2.0 * L, dir + q * .3, .22 + .42 * k);
    if (hypot(x - RASTRO.foco.x, z - RASTRO.foco.y) > 100) return; carimba(...em(-e0, 0), 2.0 * L, (2.3 + k * .9) * L, dir, .42 + .42 * k); for (const q of [-1, 1]) { carimba(...em(e2 - 2, q * (this.largura(e2 - 2) + .55 * L)), 2.0 * L, .8 * L, dir + q * .4, .34 + .6 * k); carimba(...em(0, q * F.meia * 1.02), 3.4 * L, .55 + .4 * k, dir, .3 + .5 * k); }
  }
}

// ---------------------------------------------------------------- o caminho: linha reta até o destino, contornando as ilhas
let PERTO = [], tPerto = 0;
/** água livre neste ponto do mundo? m = folga em metros em volta das ilhas */
export const livre = (x, z, m = 80) => { for (const q of PERTO) if (hypot(x - q.x, z - q.z) < q.raio + m) return false; return true; };
/** para onde apontar a proa para ir de n até (tx, tz) sem bater em nenhuma ilha; menos = ilha que não conta (o próprio destino) */
const VO = { i: 99999, k: 0, x: 0, z: 0, raio: 80 }; /* o redemoinho ou o furacão: todos desviam dele */
export function desvia(n, tx, tz, m = 80, menos = -1) {
  const dx = tx - n.x, dz = tz - n.z, d = max(1, hypot(dx, dz)), a = atan2(dx, dz); let p = null, pd = 1e9; if (RED.k > .05) { VO.x = RED.x + U.uOrig.value.x; VO.z = RED.z + U.uOrig.value.y; VO.raio = RED.tipo === 2 ? 90 : RED.r * 1.1; } for (const q of RED.k > .05 ? [...PERTO, VO] : PERTO) { if (q.i === menos) continue; const cx = q.x - n.x, cz = q.z - n.z, c = hypot(cx, cz), R = q.raio + m; if (c - R > min(d, 1500)) continue; const t = cl((cx * dx + cz * dz) / (d * d), 0, 1), e = hypot(cx - dx * t, cz - dz * t); if (e < R && c - R < pd) { pd = c - R; p = q; } }
  if (!p) { n.lado = 0; n.desvio = -1; return a; } const cx = p.x - n.x, cz = p.z - n.z, c = hypot(cx, cz), R = p.raio + m, b = atan2(cx, cz), s = n.desvio === p.i * 8 + p.k && n.lado ? n.lado : (sign(volta(a - b)) || 1); n.desvio = p.i * 8 + p.k; n.lado = s; if (c <= R) return b + s * (PI / 2 + cl((R - c) / 60, 0, 1) * .9); return b + s * asin(R / c) * 1.02;
}
/** não bate nos outros navios: devolve quanto virar a mais */
function espaco(n, rumo) { let a = 0; const L = FROTA.length + 1; for (let i = 0; i < L; i++) { const o = i < FROTA.length ? FROTA[i] : EU; if (o === n || (o === EU && !NAVIO.id) || o === n.alvo) continue; const dx = o.x - n.x, dz = o.z - n.z, d = hypot(dx, dz); if (d > 230) continue; const rx = sin(o.dir) * o.vel - sin(n.dir) * n.vel, rz = cos(o.dir) * o.vel - cos(n.dir) * n.vel, v2 = rx * rx + rz * rz, t = v2 > .05 ? cl(-(dx * rx + dz * rz) / v2, 0, 26) : 0, px = dx + rx * t, pz = dz + rz * t, e = hypot(px, pz), f = 34 + (n.F.casco[1] + o.F.casco[1]) * .7; if (e < f) { const b = volta(atan2(dx, dz) - rumo), k = (1 - e / f) * (1 - d / 260) * 1.5; a += (b > 0 ? -1 : 1) * k; } } return cl(a, -1.3, 1.3); }
/** o navio do jogador, com as mesmas contas dos outros (lugar no mundo) */
export const EU = { eu: true, get x() { return NAVIO.x + U.uOrig.value.x; }, get z() { return NAVIO.z + U.uOrig.value.y; }, get dir() { return NAVIO.dir; }, get vel() { return NAVIO.atracado ? 0 : NAVIO.vel; }, get F() { return NAVIO.f || FICHAS.galeao; }, get id() { return NAVIO.id; } };

// ---------------------------------------------------------------- quem passa por aqui
export const TRAFEGO = { liga: true, quer: null, t: 2, jeito: {}, peso: () => ({ mercante: 5, pesca: MAR.costa < 900 ? 2.5 : .8, marinha: 2.6, cinzas: 0 }) };
const sorteiaTipo = () => { const P = TRAFEGO.peso(), n = (t) => FROTA.filter((o) => o.tipo === t).length; if (n('marinha') >= 2) P.marinha = 0; else if (!n('marinha')) P.marinha *= 1.8; if (n('pesca') >= 2) P.pesca = 0; if (n('cinzas')) P.cinzas = 0; let s = 0; for (const k in P) s += P[k]; let r = random() * s; for (const k in P) if ((r -= P[k]) < 0) return k; return 'mercante'; };
/** põe um navio novo: ini = já espalhados pelo mar (começo do jogo); senão, depois do horizonte */
export function nasce(e, ini, tipo = sorteiaTipo(), id = um(CARAS[tipo].navios)) {
  if (!M[id] || !M[id].ok) { chama(id); id = CARAS[tipo].navios.find((k) => M[k] && M[k].ok); if (!id) return null; }
  for (let k = 0; k < 30; k++) { const a = random() * 2 * PI, d = ini ? sorte(330, 1250) : sorte(...VISTA.nasce), x = e.x + sin(a) * d, z = e.z + cos(a) * d; if (hypot(x, z) > 13300 || !livre(x, z, 120) || FROTA.some((o) => hypot(o.x - x, o.z - z) < 280)) continue; const n = new Nau(tipo, id, x, z, 0); destino(n, e, ini); n.dir = desvia(n, n.tx, n.tz); n.vel = n.cruz; n.poe(0, true); return n; } return null;
}
/** escolhe para onde ir: passa perto de quem joga e vai embora pelo outro lado */
export function destino(n, e, ini) { const a = ini ? random() * 2 * PI : atan2(e.x - n.x, e.z - n.z), f = sorte(190, 640) * (random() < .5 ? -1 : 1); n.tx = (ini ? n.x : e.x) + cos(a) * f * (ini ? 0 : 1) + sin(a) * 2700; n.tz = (ini ? n.z : e.z) - sin(a) * f * (ini ? 0 : 1) + cos(a) * 2700; n.para = 0; }
/** o jeito de cada tipo quando não há briga; a Marinha e as brigas entram por TRAFEGO.jeito */
function rota(n, dt) { if (n.tipo === 'pesca') { n.pausa = (n.pausa ?? sorte(20, 60)) - dt; if (n.pausa < -sorte(50, 110)) n.pausa = sorte(30, 80); n.pede = n.pausa > 0 ? 1 : 0; } else n.pede = 1; const r = desvia(n, n.tx, n.tz); n.navega(dt, r + espaco(n, r), n.pede ? n.cruz * (1 + .35 * MAR.livre) : .25); }
/** quem está nadando não atravessa o casco dos outros navios */
function foraDoCasco(p) { const ox = U.uOrig.value.x, oz = U.uOrig.value.y; for (const n of FROTA) { const dx = p.x + ox - n.x, dz = p.z + oz - n.z; if (abs(dx) + abs(dz) > 60 || (n.fundo || 0) > 3) continue; const s = sin(n.dir), c = cos(n.dir), x = dx * c - dz * s, z = dx * s + dz * c, [z0, z1] = n.F.casco; if (z < z0 - .4 || z > z1 + .3 || p.y < n.y - n.F.calado - .8 || p.y > n.y + n.F.ao) continue; const q = n.largura(z) + .42 - abs(x); if (q <= 0) continue; const k = x < 0 ? -1 : 1; p.x += k * q * c; p.z -= k * q * s; } }
const _r = { x: 0, z: 0 };
export function atualizaFrota(dt, ref, joga) {
  if (JOG.modo === 'nado') foraDoCasco(JOG.p);
  const ox = U.uOrig.value.x, oz = U.uOrig.value.y; _r.x = ref.x + ox; _r.z = ref.z + oz; if ((tPerto -= dt) <= 0 || !PERTO.length) { tPerto = 1.5; PERTO = ILHAS.filter((q) => hypot(q.x - _r.x, q.z - _r.z) < 4600 + q.raio).flatMap(rodasDe); } uPontoF.value = 2 * Math.tan(camera.fov * PI / 360) / max(TELA.h, 1);
  if (TRAFEGO.liga && (TRAFEGO.t -= dt) <= 0) { TRAFEGO.t = sorte(4, 11); if (FROTA.length < (TRAFEGO.quer ?? VISTA.n)) nasce(_r); }
  for (let i = FROTA.length - 1; i >= 0; i--) { const n = FROTA[i]; n.t += dt; n.de = hypot(n.x - _r.x, n.z - _r.z); const j = TRAFEGO.jeito[n.est]; if (j) j(n, dt, joga); else rota(n, dt); if (n.fora) continue; if (n.de > VISTA.some && n.est === 'rota') { n.tira(); continue; } n.poe(dt); n.espuma(); }
}
export { rota as segueRota, espaco };
/** no começo da viagem: o mar já tem gente */
export function enche(ref) { const e = { x: ref.x + U.uOrig.value.x, z: ref.z + U.uOrig.value.y }; PERTO = ILHAS.filter((q) => hypot(q.x - e.x, q.z - e.z) < 4600 + q.raio).flatMap(rodasDe); while (FROTA.length) FROTA[0].tira(); for (let k = 0; k < (TRAFEGO.quer ?? VISTA.n); k++) nasce(e, true); }
export function tiraFrota() { while (FROTA.length) FROTA[0].tira(); }
void sqrt; void exp; void abs; void _v; void HORA;
