// Os esqueletos: marujos que queimaram nos faróis apagados pelo Sete-Cinzas. Saem da areia com uma pistola de brasa e um escudo velho.
// O escudo lasca e se desfaz em poucos golpes. A mão que segura a arma quebra: ele larga o escudo, abaixa e pega a pistola com a mão que sobrou. Sem as duas, ataca com a cabeça.
import { THREE, U, Q, cena, camera, remenda, textura, V3, PARAM, CHUVA_MOLHA } from './nucleo.js';
import { chao, LUGAR, daqui } from './mundo.js';
import { alturaMar } from './agua.js';
import { raio, colide, foraTroncos } from './fisica.js';
import { solta, FUMACA, AREIA, FAISCA } from './particulas.js';
import { JOG, CAM, chaoEm } from './jogador.js';
import { toca } from './som.js';
import { luz } from './luzes.js';
import { aviso, ALVOS, GOLPES, TIROS, naBola } from './acoes.js';
import { machuca, LUTA, espera as seguraMeg } from './feras.js';
import { FORCA } from './forca.js';
import { ganha, pirata, feito, salvaPerfil } from './perfil.js';
import { leGente, Boneco } from './gente.js';
import { FAROIS, acesos } from './farois.js';
import { BARULHO } from './andar.js';
import { recebe } from './punhos.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random, floor, sqrt, acos } = Math, cl = (v, a, b) => min(b, max(a, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mist = (a, b, t) => a + (b - a) * t, ang = (a) => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; }, sorte = (a, b) => a + random() * (b - a), segue = (a, b, k) => a + (b - a) * min(1, k), sino = (a, b, c, d, x) => ss(a, b, x) * (1 - ss(c, d, x));
const eu = JOG.p, QT = () => new THREE.Quaternion(), _a = V3(), _b = V3(), _c = V3(), _d = V3(), _q = QT(), _p = QT(), _r = QT(), _i = QT(), _m = new THREE.Matrix4(), _e = new THREE.Euler(), CIMA = V3(0, 1, 0), LEVE = Q.nome === 'leve';
const NOME = 'Marujo queimado', VE = 17, LARGA = 36, ESCUDO = 3, CORPO = 4, MAO = 2;
/** guarda: os lugares onde eles dormem; vivos: os que estão de pé agora */
export const ESQ = { postos: [], vivos: [], livres: [], tTiro: 0, disse: {}, brasas: [], pronto: false };

// ---------------------------------------------------------------- modelo e pintura
let T = null, IMG = null, VEM = null, I = null, PUN = null;
const carrega = () => VEM = VEM || (async () => {
  const mx = LEVE ? 1024 : 2048, [t, c, n] = await Promise.all([leGente('esqueleto'), textura('texturas/esqueleto.webp', { srgb: true, max: mx, aniso: 4 }), textura('texturas/esqueleto_n.webp', { max: mx, aniso: 2 })]); IMG = [c, n]; const o = (k) => t.nomes.indexOf(k), dedos = (l) => t.nomes.map((k, i) => (/^(thumb|index|middle|ring|pinky)_/.test(k) && k.endsWith('_' + l) ? i : -1)).filter((i) => i >= 0);
  I = { pe: o('pelvis'), s1: o('spine_01'), s2: o('spine_02'), s3: o('spine_03'), ne: o('neck_01'), he: o('head'), ma: o('mandibula'), le: o('lenco'), fa: o('faixa'), ar: o('arma'), esc: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => o('esc' + k)), l: { m: o('hand_l'), d: dedos('l'), b: o('upperarm_l'), a: o('lowerarm_l'), co: o('thigh_l'), ca: o('calf_l'), f: o('foot_l') }, r: { m: o('hand_r'), d: dedos('r'), b: o('upperarm_r'), a: o('lowerarm_r'), co: o('thigh_r'), ca: o('calf_r'), f: o('foot_r') } };
  const h = (k) => { const i = o(k) * 3; return V3(t.H[i], t.H[i + 1], t.H[i + 2]); }; PUN = {}; for (const l of 'lr') { // jeito da mão no descanso: y sobe pelo polegar, z sai pelos dedos
    const m = h('hand_' + l), y = h('index_01_' + l).sub(h('pinky_01_' + l)).normalize(), z = h('middle_01_' + l).sub(m); z.addScaledVector(y, -z.dot(y)).normalize(); const x = V3().crossVectors(y, z), pal = l === 'l' ? -1 : 1, c0 = h('index_01_' + l).add(h('pinky_01_' + l)).multiplyScalar(.5).lerp(m, .10).addScaledVector(x, pal * .026).sub(m), B = QT().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), inc = QT().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(1, 0, 0), V3(0, .817, .577), V3(0, -.577, .817)));
    PUN[l] = { eixo: y.clone().multiplyScalar(pal), pega: B.clone().multiply(inc.invert()).invert(), fecha: B.clone().invert(), o: c0 }; }
  T = t; ESQ.pronto = true;
})().catch((e) => { VEM = null; console.warn('esqueleto', e); });
function pele() {
  const uni = { uCorE: { value: IMG[0] }, uNorE: { value: IMG[1] }, uQuei: { value: 0 }, uFer: { value: 0 }, uAceso: { value: 1 }, uFase: { value: random() * 9 }, uBrasa: { value: V3(3.6, .98, .09) } };
  const m = remenda(new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, vertexColors: true }), 'esqueleto', (s) => {
    Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uvo; attribute vec3 tp; varying vec2 vUvO; varying vec3 vTp;').replace('#include <begin_vertex>', 'vec3 transformed=vec3(position); vUvO=uvo; vTp=tp;');
    s.fragmentShader = s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nuniform sampler2D uCorE,uNorE; uniform float uQuei,uFer,uAceso,uFase; uniform vec3 uBrasa; varying vec2 vUvO; varying vec3 vTp;' + (/uniform sampler2D[^;]*uRuido/.test(THREE.ShaderChunk.fog_pars_fragment + THREE.ShaderChunk.common + THREE.ShaderChunk.lights_pars_begin) ? '' : '\nuniform sampler2D uRuido;'))
      .replace('#include <color_fragment>', /* glsl */`vec4 tC=texture2D(uCorE,vUvO); float qn=0., arde=0.; if(uQuei>.001){ qn=texture2D(uRuido,vUvO*7.).r*.62+texture2D(uRuido,vUvO*29.).g*.38; if(qn<uQuei) discard; arde=smoothstep(.060,.0,qn-uQuei); }
  diffuseColor.rgb=tC.rgb*(1.-.85*smoothstep(.34,.10,qn-uQuei)*step(.001,uQuei)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.62,.42),uFer*.35); float rg=clamp(tC.a,.10,1.), fogo=smoothstep(.20,.50,tC.r-tC.g)*vColor.r, met=vColor.g;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rg;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;' + CHUVA_MOLHA)
      .replace('#include <normal_fragment_maps>', /* glsl */`{ vec4 nq=texture2D(uNorE,vUvO); vec3 nM=vec3(nq.r*2.-1.,nq.a*2.-1.,0.); nM.z=sqrt(max(.04,1.-dot(nM.xy,nM.xy))); vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vUvO), s1=dFdy(vUvO); vec3 p1=cross(q1,normal), p0=cross(normal,q0), tT=p1*s0.x+p0*s1.x, tB=p1*s0.y+p0*s1.y; float de=max(dot(tT,tT),dot(tB,tB)), es=de==0.?0.:inversesqrt(de); normal=normalize(mat3(tT*es,tB*es,normal)*nM); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */`{ float dia=smoothstep(.5,4.,uSolCor.r), tr=.80+.13*sin(uT*7.3+uFase)+.07*sin(uT*17.1+uFase*2.); vec3 br=uBrasa; totalEmissiveRadiance+=br*fogo*mix(1.25,.55,dia)*uAceso*(.75+.25*sin(uT*2.3+vUvO.x*40.+vUvO.y*23.)); float ol=max(vTp.y,0.); totalEmissiveRadiance+=br*(ol*ol*.85+ol*.12)*mix(1.05,.60,dia)*tr*uAceso; totalEmissiveRadiance+=br*.8*arde*mix(1.2,.8,dia); }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=vTp.z; reflectedLight.indirectDiffuse*=mix(.55,1.,vTp.z);');
  }); m.userData.uni = uni; return m;
}
function novo() {
  const mat = pele(), b = new Boneco(T, { corpo: mat }, ['corpo', 'lenco', 'escudo', 'arma'], 4); b.g.visible = false; cena.add(b.g); const e = { b, mat, uni: mat.userData.uni, p: V3(), v: V3(), olha: V3(), mira: V3(), boca: V3(), cano: V3(), solto: new Map(), w: {} };
  e.luz = luz({ p: V3(0, -90, 0), cor: [1, .40, .09], raio: 4.2, forca: () => (e.est && b.g.visible ? e.brasa * mist(1.6, 5.2, ss(4, .5, U.uSolCor.value.x)) : 0), trem: .7, brilho: 0 }); e.luz.lugar = null; e.tiroL = 0; e.fogo = luz({ p: V3(0, -90, 0), cor: [1, .62, .26], raio: 13, forca: () => e.tiroL * 46, trem: 0, brilho: 1.1 }); e.fogo.lugar = null; return e;
}

// ---------------------------------------------------------------- onde eles dormem
/** põe um guarda enterrado neste ponto da ilha que está sendo montada. Numa construção: y é o piso; ronda, o caminho [[x, z, parada, olhar]...]; vida, escudo e brasa (cor) mudam o guarda; ve(e), fim(e) e pode() são da missão */
export function poeEsqueleto(x, z, o = {}) { ESQ.postos.push({ x, z, lugar: LUGAR.monta, volta: 0, e: null, solo: true, ...o }); }
export function tiraEsqueletosDe(l) { for (let i = ESQ.postos.length - 1; i >= 0; i--) if (ESQ.postos[i].lugar === l) { if (ESQ.postos[i].e) some(ESQ.postos[i].e); ESQ.postos.splice(i, 1); } }
export function tiraEsqueletos() { while (ESQ.vivos.length) some(ESQ.vivos[0]); for (const p of ESQ.postos) p.volta = 0; for (const q of ESQ.brasas) cena.remove(q.m); ESQ.brasas.length = 0; if (LUTA.on && LUTA.nome === NOME) LUTA.on = false; }
function some(e) { e.b.g.visible = false; e.est = ''; e.tiroL = 0; if (e.posto) e.posto.e = null; e.posto = null; const i = ESQ.vivos.indexOf(e); if (i >= 0) ESQ.vivos.splice(i, 1); ESQ.livres.push(e); }
const muda = (e, s) => { e.est = s; e.t = 0; e.fez = 0; };
function arruma(posto, y) {
  const e = ESQ.livres.pop() || novo(); Object.assign(e, { posto, vel: 0, dir: atan2(eu.x - posto.x, eu.z - posto.z), esc: 1, escV: posto.escudo ?? ESCUDO, mao: { l: posto.mao ?? MAO, r: posto.mao ?? MAO }, vida: posto.vida ?? CORPO, ri: 0, para: 0, susto: 0, olhaR: 0, arma: 'r', carga: 1, brasa: 0, fs: random() * 9, t: 0, tq: 0, lado: random() < .5 ? -1 : 1, tl: 0, longe: 0, tranco: 0, boca_: 0, seca: 0, cor: 0, tb: 0, desce: 1, bal: 0, balV: 0, tonto: 0 }); e.p.set(posto.x, y, posto.z); e.v.set(0, 0, 0); e.solto.clear(); e.w = { g: 0, m: 0, r: 0, a: 0, c: 0 }; e.uni.uQuei.value = 0; e.uni.uFer.value = 0; e.uni.uAceso.value = 1; e.mira.set(eu.x, eu.y + 1.1, eu.z); e.lz = 0; { const c = posto.brasa || [3.6, .98, .09]; e.uni.uBrasa.value.set(...c); e.luz.cor = posto.brasa ? c.map((v) => v / max(...c)) : [1, .40, .09]; }
  for (const m of e.b.malhas) { m.visible = true; m.castShadow = true; if (m.userData.k === 'lenco') m.visible = !posto.careca; } return e;
}
function levanta(posto) {
  const e = arruma(posto, chaoEm(posto.x, (posto.y ?? chao(posto.x, posto.z)) + .5, posto.z).y); posto.e = e; ESQ.vivos.push(e); if (posto.ronda) { muda(e, 'ronda'); e.desce = 0; e.brasa = .6; e.dir = posto.dir ?? random() * 6; return e; } muda(e, 'sobe'); som(e, 'ossos', 'chacoalho', { v: 1, ref: 16 }); toca('feras', 'garganta', { p: e.p, ref: 12, v: .8, t: 1.25 });
  fala('a', 'A tripulação queimada do Sete-Cinzas! Saia da mira dele e quebre o escudo velho com a espada.');
  return e;
}
const som = (e, f, g, o = {}) => toca(f, g, { p: _d.set(e.p.x, e.p.y + 1.2, e.p.z).clone(), ref: 14, v: 1, ...o });
const poeira = (x, y, z, n, f = 1, t = AREIA) => { for (let i = 0; i < n; i++) solta(t, x + (random() - .5) * .5 * f, y + random() * .2, z + (random() - .5) * .5 * f, (random() - .5) * 2.6 * f, 1 + random() * 3 * f, (random() - .5) * 2.6 * f, .7 + random() * .6, .035 + random() * .05, { cresce: .5, grav: 8, ar: 1, op: .85 }); };
const lascas = (p, n) => { for (let i = 0; i < n; i++) solta(AREIA, p.x + (random() - .5) * .15, p.y + (random() - .5) * .15, p.z + (random() - .5) * .15, (random() - .5) * 4.5, 1 + random() * 3.4, (random() - .5) * 4.5, .5 + random() * .5, .010 + random() * .016, { cresce: .02, grav: 11, ar: .5, op: 1 }); };
const faisca = (p, n, f = 1) => { for (let i = 0; i < n; i++) solta(FAISCA, p.x, p.y, p.z, (random() - .5) * 5 * f, (random() - .2) * 4 * f, (random() - .5) * 5 * f, .25 + random() * .5, .014 + random() * .02, { grav: 6, ar: 1.6 }); };

// ---------------------------------------------------------------- pedaços soltos: cada osso, tábua ou a pistola vira uma coisa que cai, quica e para no chão
const meioDe = (i) => { const o = T.nomes[i], H = T.H; if (o === 'head') return V3(0, .085, .035); if (o === 'arma') return V3(0, .02, .10); if (/^esc/.test(o)) return V3(); let c = -1; for (let k = 0; k < T.N; k++) if (T.pai[k] === i) { c = k; break; } return c < 0 ? V3() : V3(H[c * 3] - H[i * 3], H[c * 3 + 1] - H[i * 3 + 1], H[c * 3 + 2] - H[i * 3 + 2]).multiplyScalar(.5); };
function larga(e, i, vx, vy, vz, gira = 6, r = .02, chato = 0) { // chato: 1 deita de lado (pistola), 2 deita de face (tábua)
  if (e.solto.has(i)) return; const { G, P, g } = e.b, c = meioDe(i), q = QT().set(G[i * 4], G[i * 4 + 1], G[i * 4 + 2], G[i * 4 + 3]).premultiply(g.quaternion), p = V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyQuaternion(g.quaternion).add(g.position).add(c.clone().applyQuaternion(q)); e.solto.set(i, { c, q, p, v: V3(vx, vy, vz), w: V3((random() - .5) * gira, (random() - .5) * gira, (random() - .5) * gira), r, chato, t: 0, ch: 0, dorme: 0 });
}
function cai(e, dt) {
  for (const [i, o] of e.solto) { o.t += dt; if (o.dorme > .5) { if (o.t > 9 && i !== I.ar && e.est !== 'cai') o.p.y -= dt * .05; continue; }
    o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); const w = o.w.length(); if (w > .01) { _q.setFromAxisAngle(_a.copy(o.w).multiplyScalar(1 / w), w * dt); o.q.premultiply(_q); }
    const y = chao(o.p.x, o.p.z) + o.r, y1 = o.piso ?? (o.piso = abs(e.p.y - chao(e.p.x, e.p.z)) > .12 ? e.p.y + o.r : -1e9), yy = max(y, y1); if (o.p.y < yy) { const q = -o.v.y; o.p.y = yy; o.v.y = q > 1 ? q * .34 : 0; o.v.x *= .62; o.v.z *= .62; o.w.multiplyScalar(.55); if (q > 1.4 && o.ch++ < 2) toca('ossos', o.chato === 2 ? 'tabua' : o.chato ? 'ferro' : 'estalo', { p: o.p, ref: 7, v: cl(q * .14, .1, .6), var: .2 }); if (o.chato) { _a.set(o.chato === 1 ? 1 : 0, 0, o.chato === 2 ? 1 : 0).applyQuaternion(o.q); _b.set(0, _a.y < 0 ? -1 : 1, 0); _q.setFromUnitVectors(_a, _b); _r.identity().slerp(_q, min(1, dt * 12)); o.q.premultiply(_r); } if (o.v.length() < .35 && o.w.length() < 1.2) o.dorme += dt; } }
}
/** escreve no boneco os pedaços soltos (eles vivem no espaço do mundo) */
function poeSoltos(e) { const { G, P, g } = e.b; _i.copy(g.quaternion).invert(); for (const [i, o] of e.solto) { _q.copy(_i).multiply(o.q); _a.copy(o.c).applyQuaternion(o.q).negate().add(o.p).sub(g.position).applyQuaternion(_i); G[i * 4] = _q.x; G[i * 4 + 1] = _q.y; G[i * 4 + 2] = _q.z; G[i * 4 + 3] = _q.w; P[i * 3] = _a.x; P[i * 3 + 1] = _a.y; P[i * 3 + 2] = _a.z; }
  const s = e.solto, junto = (m, L) => { if (s.has(m)) e.b.refaz(L.filter((i) => !s.has(i))); }; junto(I.he, [I.ma, I.le]); junto(I.l.m, I.l.d); junto(I.r.m, I.r.d); }
const POR_GOLPE = [[0, 5, 6], [1, 4], [2, 3, 7]];
/** arranca do escudo as peças de uma leva (0: beiradas e aro, 1: tábuas do meio, 2: o resto) */
function lasca(e, k, fx, fz, f = 1) { for (const j of POR_GOLPE[k]) { const i = I.esc[j]; if (e.solto.has(i)) continue; larga(e, i, fx * sorte(.5, 2.4) * f + (random() - .5) * 2.4 * f, sorte(1, 3) * f, fz * sorte(.5, 2.4) * f + (random() - .5) * 2.4 * f, j === 6 ? 4 : 11 * f, .025, 2); } }
function largaEscudo(e, f = .3) { if (!e.esc) return; for (let k = 0; k < 3; k++) lasca(e, k, 0, 0, f); e.esc = 0; }
function quebraMao(e, l, fx, fz) {
  const o = I[l], m = e.b.onde(o.m, V3()); e.mao[l] = 0; for (const i of [o.m, ...o.d]) larga(e, i, fx * sorte(.4, 2.2) + (random() - .5) * 2.6, sorte(1.2, 3.8), fz * sorte(.4, 2.2) + (random() - .5) * 2.6, 26, .012); lascas(m, 22); som(e, 'ossos', 'quebra', { p: m, v: 1.1 });
  if (e.arma === l) { larga(e, I.ar, fx * 1.1 + (random() - .5) * 1.2, 3.1, fz * 1.1 + (random() - .5) * 1.2, 13, .028, 1); e.arma = ''; if (!e.mao.l && !e.mao.r) fala('c', 'Sem as duas mãos, ele ainda morde! Cuidado com a cabeçada.'); else fala('b', `A mão ${l === 'r' ? 'direita' : 'esquerda'} dele quebrou! Acerte antes que ele pegue a pistola com a ${l === 'r' ? 'esquerda' : 'direita'}.`); }
  if (l === 'l' && e.esc) largaEscudo(e); e.tonto = .75; muda(e, 'dor');
}
const fala = (k, t) => { if (!ESQ.disse[k]) { ESQ.disse[k] = 1; aviso(t); } };

// ---------------------------------------------------------------- golpes que ele leva
/** onde o golpe pega: escudo, mão da arma ou corpo (o tiro já sabe onde bateu: onde) */
function leva(e, q, c, fx, fz, onde = '') {
  if (['cai', 'enterra', ''].includes(e.est) || (e.est === 'sobe' && e.t < .9)) return false; const cara = cos(ang(atan2(-fx, -fz) - e.dir)); e.v.x += fx * 1.5; e.v.z += fz * 1.5; e.uni.uFer.value = .8; e.tranco = 1;
  if (onde ? onde === 'escudo' : e.esc && cara > .15 && e.w.m < .55 && e.est !== 'busca' && e.est !== 'pega') { // no escudo
    e.escV -= q; const p = e.b.onde(I.esc[7], V3()), n = e.escV <= 0 ? 3 : e.escV <= ESCUDO - 2 ? 2 : 1; for (let k = 0; k < n; k++) lasca(e, k, -fx, -fz); som(e, 'ossos', 'lasca', { p, v: 1.1 }); toca('acoes', 'impacto', { p, ref: 9, v: .5, t: 1.5 }); lascas(p, 26); faisca(p, 10); if (e.escV <= 0) { e.esc = 0; fala('d', 'O escudo se desfez! Agora mire na mão que segura a pistola.'); e.tonto = .5; muda(e, 'dor'); } return true;
  }
  const l = e.arma, m = l ? e.b.onde(I[l].m, V3()) : null; if (l && e.mao[l] > 0 && (onde ? onde === 'mao' : cara > -.2 && m.distanceTo(c) < 1.35 && (e.w.m > .3 || !e.esc))) { // na mão da pistola
    e.mao[l] -= q; if (e.mao[l] <= 0) quebraMao(e, l, fx, fz); else { const d = I[l].d.filter((i) => /pinky|ring/.test(T.nomes[i])); for (const i of d) larga(e, i, fx * sorte(.5, 2) + (random() - .5) * 2.4, sorte(1.5, 3.5), fz * sorte(.5, 2) + (random() - .5) * 2.4, 26, .010); som(e, 'ossos', 'estalo', { p: m, v: 1.2 }); lascas(m, 12); e.carga = min(e.carga, 1); if (e.est === 'mira') muda(e, 'anda'); e.tonto = .25; } return true;
  }
  e.vida -= q; const p = e.b.onde(I.s2, V3(), 0, .1, .1); som(e, 'ossos', 'quebra', { p, v: .95 }); lascas(p, 18); faisca(p, 9); if (e.vida <= CORPO - 2 && !e.solto.has(I.ma)) { larga(e, I.ma, fx * 1.6, 2.2, fz * 1.6, 14, .02); }
  if (e.vida <= 0) return desmonta(e, fx, fz), true; e.tonto = .35; if (e.est !== 'pega' && e.est !== 'busca') muda(e, 'dor'); return true;
}
/** os ossos se soltam, queimam e viram cinza */
function desmonta(e, fx, fz) {
  if (e.est === 'cai') return; muda(e, 'cai'); som(e, 'ossos', 'desaba', { v: 1.2, ref: 18 }); const f = (a) => (random() - .5) * a; if (!e.solto.has(I.he)) larga(e, I.he, fx * 1.2 + f(1), 3.0, fz * 1.2 + f(1), 7, .085); for (const l of 'lr') { const o = I[l]; for (const i of [o.b, o.a, o.m]) larga(e, i, fx * .7 + f(2), sorte(.6, 1.8), fz * .7 + f(2), 7, .025); } if (e.arma) larga(e, I.ar, fx + f(1), 1.6, fz + f(1), 8, .028, 1); e.arma = ''; largaEscudo(e, .35); e.piso0 = e.p.y; e.cq = null; e.fx = fx; e.fz = fz;
}
function vence(e) { const q = floor(sorte(38, 66)), p = pirata(); ganha(p, q); feito('esqueletos'); salvaPerfil(); JOG.som('moedas', e.p); aviso(`Virou cinza! +${q} moedas de ouro`); if (e.posto?.fim) e.posto.fim(e); }
GOLPES.push(() => { _c.set(eu.x + sin(JOG.yaw) * 1.05, eu.y + 1.05, eu.z + cos(JOG.yaw) * 1.05); let m = null, d = 1.12; for (const e of ESQ.vivos) { const k = hypot(_c.x - e.p.x, _c.z - e.p.z); if (k < d && abs(eu.y - e.p.y) < 1.3) { d = k; m = e; } } return !!m && leva(m, FORCA.espada, _c.clone(), sin(JOG.yaw), cos(JOG.yaw)); });
TIROS.push((o, d, mx) => { // a bala da pistola: escudo na frente, mão da arma ou corpo
  let m = null; const v = V3(); for (const e of ESQ.vivos) { if (['cai', 'enterra', ''].includes(e.est) || (e.est === 'sobe' && e.t < .9) || hypot(e.p.x - o.x, e.p.z - o.z) > mx + 1) continue; const tenta = (onde, x, y, z, r) => { const t = naBola(o, d, x, y, z, r); if (t !== null && t < mx && (!m || t < m.t)) m = { t, e, onde }; };
    if (e.esc && e.est !== 'busca' && e.est !== 'pega') { e.b.onde(I.esc[7], v); tenta('escudo', v.x, v.y, v.z, .36); } const l = e.arma; if (l && e.mao[l] > 0) { e.b.onde(I[l].m, v); tenta('mao', v.x, v.y, v.z, .15); } for (const [h, r] of [[1.60, .16], [1.25, .23], [.92, .20], [.45, .17]]) tenta('corpo', e.p.x, e.p.y + h, e.p.z, r); }
  return m && { t: m.t, faz: (p, q) => { const n = hypot(q.x, q.z) || 1; leva(m.e, FORCA.pistola, p, q.x / n, q.z / n, m.onde); } };
});
ALVOS.push((p, v, agua) => { if (agua) return false; for (const e of ESQ.vivos) if (e.est !== 'cai' && hypot(p.x - e.p.x, p.y - e.p.y - 1, p.z - e.p.z) < 2) { const n = hypot(v.x, v.z) || 1; e.vida = 0; desmonta(e, v.x / n * 3, v.z / n * 3); return true; } return false; });

// ---------------------------------------------------------------- a bala de brasa
let gB = null, mB = null;
function atira(e) {
  e.carga = 0; e.tiroL = 1; const o = e.cano.clone(), d = V3().subVectors(e.mira, o).normalize(); d.x += (random() - .5) * .025; d.y += (random() - .5) * .018; d.z += (random() - .5) * .025; d.normalize(); if (!gB) { gB = new THREE.SphereGeometry(.034, 10, 8); mB = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 2.6, .35) }); } const m = new THREE.Mesh(gB, mB); m.position.copy(o); cena.add(m); ESQ.brasas.push({ m, v: d.clone().multiplyScalar(25), t: 0, e }); alarma(e.p, 15); e.fogo.p.copy(o); ESQ.tTiro = 1.5;
  for (let i = 0; i < 20; i++) { const k = random(); solta(FUMACA, o.x + d.x * k * .2, o.y + d.y * k * .2, o.z + d.z * k * .2, d.x * (1 + k * 4) + (random() - .5) * .7, d.y * 2 + (random() - .2) * .7, d.z * (1 + k * 4) + (random() - .5) * .7, 1 + random() * 1.6, .06 + random() * .14, { cresce: .55 + random() * .4, grav: -.22, ar: 2.6, op: .42 }); } for (let i = 0; i < 16; i++) solta(FAISCA, o.x, o.y, o.z, d.x * (4 + random() * 9) + (random() - .5) * 3, d.y * 6 + (random() - .4) * 3, d.z * (4 + random() * 9) + (random() - .5) * 3, .18 + random() * .3, .016 + random() * .02, { grav: 6, ar: 2 });
  toca('ossos', 'tiro', { p: o, ref: 26, v: 1.15, longe: true }); CAM.tremor = max(CAM.tremor, cl(.5 - o.distanceTo(eu) / 30, 0, .4));
}
function brasas(dt) {
  for (let i = ESQ.brasas.length - 1; i >= 0; i--) { const b = ESQ.brasas[i], p = b.m.position, l = b.v.length() * dt; b.t += dt; _a.copy(b.v).normalize(); let fim = b.t > 2.4; const h = raio(p, _a, l); _b.set(eu.x, eu.y + .95, eu.z).sub(p); const k = cl(_b.dot(_a), 0, l), px = p.x + _a.x * k - eu.x, py = p.y + _a.y * k - eu.y, pz = p.z + _a.z * k - eu.z, sob = JOG.sub || JOG.modo === 'nado'; if (!sob && py > -.05 && py < 1.85 && hypot(px, pz) < .34 && (!h || h.d > k)) { machuca(.22, _a.x * .6, _a.z * .6, true); toca('acoes', 'golpe', { p: eu, ref: 6, v: .8, t: .7 }); faisca(_c.set(eu.x, eu.y + 1.1, eu.z), 18); fim = true; } else if (h) { faisca(h.p, 16); poeira(h.p.x, h.p.y, h.p.z, 6, .5); toca('acoes', 'impacto', { p: h.p, ref: 6, v: .4, t: 1.7 }); fim = true; }
    p.addScaledVector(b.v, dt); b.v.y -= 1.6 * dt; if (p.y < chao(p.x, p.z)) { faisca(p, 12); poeira(p.x, p.y + .05, p.z, 12, .7); fim = true; } if (random() < dt * 80) solta(FAISCA, p.x, p.y, p.z, (random() - .5) * .6, random() * .5, (random() - .5) * .6, .3, .014, { grav: 2, ar: 1 }); if (fim) { cena.remove(b.m); ESQ.brasas.splice(i, 1); } }
}
const livreAte = (e) => { _a.set(e.p.x, e.p.y + 1.4, e.p.z); _b.set(eu.x, eu.y + 1.1, eu.z).sub(_a); const d = _b.length(); const h = raio(_a, _b.multiplyScalar(1 / d), d); if (h) return false; for (let k = 1; k < 6; k++) { const t = k / 6 * d; if (chao(_a.x + _b.x * t, _a.z + _b.z * t) > _a.y + _b.y * t) return false; } return true; };

/** o guarda percebeu alguém; os que estão por perto também viram */
function desperta(e) { muda(e, 'alerta'); e.susto = 0; for (const o of ESQ.vivos) if (o !== e && o.est === 'ronda' && hypot(o.p.x - e.p.x, o.p.z - e.p.z) < 8 && abs(o.p.y - e.p.y) < 2) o.susto = .45; }
/** barulho forte: os guardas do mesmo andar vêm ver */
export function alarma(p, r) { for (const e of ESQ.vivos) if (e.est === 'ronda' && hypot(p.x - e.p.x, p.z - e.p.z) < r && abs(p.y - e.p.y) < 3) desperta(e); }
/** uma explosão desmonta quem está perto */
export function derruba(p, r) { for (const e of [...ESQ.vivos]) { const x = e.p.x - p.x, z = e.p.z - p.z, d = hypot(x, z); if (d < r && abs(p.y - e.p.y) < 3.4 && e.est !== 'cai') { e.vida = 0; desmonta(e, x / (d || 1) * 3, z / (d || 1) * 3); } } }
/** um figurante das cenas: { x, y, z, dir, escudo, careca, brasa }. Não luta: passoAtor(e, dt, { vai: [x, z], v, olha: V3, dir, guarda, mira, boca }) diz o que ele faz */
export function ator(o) { if (!T) return null; const e = arruma(o, o.y); e.est = 'ator'; e.desce = 0; e.brasa = .9; e.dir = o.dir || 0; if (o.escudo === 0) e.esc = 0; e.b.g.visible = true; return e; }
export function passoAtor(e, dt, { vai = null, v = .8, olha = null, dir = null, guarda = 0, mira = 0, boca = 0, giro = 3 } = {}) {
  let vx = 0, vz = 0, d = dir ?? e.dir; if (vai) { const x = vai[0] - e.p.x, z = vai[1] - e.p.z, l = hypot(x, z); if (l > .15) { const q = min(v, l * 2); vx = x / l * q; vz = z / l * q; if (dir === null) d = atan2(x, z); } } const k = min(1, dt * 6); e.v.x += (vx - e.v.x) * k; e.v.z += (vz - e.v.z) * k; e.p.x += e.v.x * dt; e.p.z += e.v.z * dt; e.vel = hypot(e.v.x, e.v.z); e.dir += cl(ang(d - e.dir), -1.2, 1.2) * min(1, dt * giro); e.t += dt;
  if (olha) e.olha.copy(olha); else e.olha.set(e.p.x + sin(e.dir) * 5, e.p.y + 1.45, e.p.z + cos(e.dir) * 5); e.w.g = segue(e.w.g, guarda, dt * 5); e.w.m = segue(e.w.m, mira, dt * 5); e.boca_ = segue(e.boca_, boca, dt * 10); posa(e, dt); e.b.g.visible = true; e.b.onde(I.s3, e.luz.p, 0, .02, .16); const c = hypot(camera.position.x - e.p.x, camera.position.z - e.p.z); e.b.nivel(LEVE ? (c < 6 ? 0 : c < 12 ? 1 : 2) : c < 10 ? 0 : c < 22 ? 1 : 2);
}
export const tiraAtor = (e) => { if (e && e.est === 'ator') some(e); };
/** já deixa o modelo pronto (para as cenas) */
export const carregaEsqueleto = () => carrega();
BARULHO.push((p, r) => alarma(p, r > 30 ? 24 : r + 1));
/** some com quem está de pé e adormece os postos (cenas); com l, só os desta ilha. fora = true: não voltam */
export function recolhe(fora = false, qual = () => true) { for (const e of [...ESQ.vivos]) if (qual(e.posto)) { const s = e.posto; some(e); s.volta = fora ? 1e9 : 0; } if (fora) for (const s of ESQ.postos) if (qual(s)) s.volta = 1e9; if (LUTA.on && !ESQ.vivos.length) LUTA.on = false; }

// ---------------------------------------------------------------- o que ele decide
function anda(e, dt, rumo, vel, olha, giro = 5) { // rumo do passo e para onde o peito aponta
  e.dir += cl(ang(olha - e.dir), -1.2, 1.2) * min(1, dt * giro); const vx = sin(rumo) * vel, vz = cos(rumo) * vel, k = min(1, dt * 7); e.v.x += (vx - e.v.x) * k; e.v.z += (vz - e.v.z) * k; const x0 = e.p.x, z0 = e.p.z; e.p.x += e.v.x * dt; e.p.z += e.v.z * dt; const mar = U.uMare.value; if (e.posto?.y === undefined && mar - chao(e.p.x, e.p.z) > .32 && chao(e.p.x, e.p.z) < chao(x0, z0)) { e.p.x = x0; e.p.z = z0; e.v.multiplyScalar(.2); e.lado *= -1; e.tl = 1; }
  colide(e.p, .36, 1.7, .28); foraTroncos(e.p, .30); for (const o of ESQ.vivos) if (o !== e) { const dx = e.p.x - o.p.x, dz = e.p.z - o.p.z, d = hypot(dx, dz); if (d < .9 && d > .01) { e.p.x += dx / d * (.9 - d) * .5; e.p.z += dz / d * (.9 - d) * .5; } }
  const c = chaoEm(e.p.x, e.p.y, e.p.z, .6, 3); if (c.y - e.p.y > .55 || c.y - e.p.y < -.8) { e.p.x = x0; e.p.z = z0; e.v.multiplyScalar(.2); if (e.tl < 1) { e.lado *= -1; e.tl = 2; } } else e.p.y = segue(e.p.y, c.y, dt * 14); e.vel = hypot(e.v.x, e.v.z);
}
function decide(e, dt, joga) {
  const dx = eu.x - e.p.x, dz = eu.z - e.p.z, d = hypot(dx, dz), ru = atan2(dx, dz), po = hypot(e.p.x - e.posto.x, e.p.z - e.posto.z), W = e.w, k = (n, v, r) => { W[n] = segue(W[n], v, dt * r); }; e.d = d; let g = 0, m = 0, r = 0, a = 0, c = 0, corre = 0; e.t += dt; e.tl -= dt; if (e.tl < 0) { e.tl = sorte(1.4, 3); if (random() < .6) e.lado *= -1; } e.tonto = max(0, e.tonto - dt);
  e.longe = !joga || d > LARGA || JOG.aBordo && d > 20 ? e.longe + dt : 0; const R = e.posto.ronda; if (e.longe > 3 && !['cai', 'enterra', 'sobe'].includes(e.est)) { if (R) { if (d > LARGA) { e.posto.volta = 0; return some(e), false; } } else muda(e, 'enterra'); } if (R && e.est === 'anda' && abs(eu.y - e.p.y) > 2.8) { e.susto = 0; muda(e, 'ronda'); } const calmo = e.est === 'ronda', vivo = !['cai', 'enterra', 'sobe', 'ronda'].includes(e.est); if (vivo) {  LUTA.nome = NOME; LUTA.on = d < 26; { const s = e.posto, a = s.vida ?? CORPO, b = s.escudo ?? ESCUDO, c = s.mao ?? MAO; LUTA.v = cl((max(0, e.vida) * 2 + (e.esc ? max(0, e.escV) : 0) + max(0, e.mao.l) + max(0, e.mao.r)) / (a * 2 + b + c * 2), 0, 1); LUTA.nome = s.nome || NOME; } }
  if (vivo && d < .62 && d > .01) { const q = (.62 - d) * .8; eu.x += dx / d * q; eu.z += dz / d * q; }
  const olho = () => e.olha.set(eu.x, eu.y + 1.5, eu.z); olho();
  if (e.est === 'sobe') { e.desce = 1 - ss(.15, 1.75, e.t); e.brasa = ss(.6, 2, e.t); e.dir += ang(ru - e.dir) * min(1, dt * 2); if (random() < dt * 40 * (1 - ss(1.4, 1.9, e.t))) poeira(e.p.x + (random() - .5) * .7, e.p.y, e.p.z + (random() - .5) * .7, 2, .8); g = ss(1.7, 2.2, e.t); if (!e.fez && e.t > 1.7) { e.fez = 1; som(e, 'ossos', 'dentes', { v: 1 }); } e.boca_ = sino(1.5, 1.7, 2.3, 2.6, e.t) * (.5 + .5 * sin(e.t * 42)); if (e.t > 2.5) muda(e, 'anda'); }
  else if (e.est === 'enterra') { e.desce = ss(0, 1.5, e.t); if (random() < dt * 24) poeira(e.p.x, e.p.y, e.p.z, 2, .8); if (LUTA.on && LUTA.nome === NOME) LUTA.on = false; if (e.t > 1.6) { e.posto.volta = 4; return some(e), false; } }
  else if (e.est === 'cai') return true;
  else if (calmo) { // de guarda: anda devagar de um ponto a outro, para, olha em volta. Vê quem passa na frente e ouve quem chega muito perto
    const q = R[e.ri % R.length], x = q[0] - e.p.x, z = q[1] - e.p.z, l = hypot(x, z), rr = atan2(x, z); if (e.para > 0) { anda(e, dt, rr, 0, e.olhaR, 1.6); if ((e.para -= dt) <= 0 && R.length > 1) { e.ri++; e.t = 0; } } else { anda(e, dt, rr, .82, l > .3 ? rr : e.dir, 3); if (l < .32 || e.t > 26) { e.para = q[2] ?? sorte(1.6, 3.6); e.olhaR = q[3] ?? e.dir + sorte(-1.1, 1.1); } }
    const v = .55 * sin(e.t * .8 + e.fs), o = e.dir + v; e.olha.set(e.p.x + sin(o) * 5, e.p.y + 1.42, e.p.z + cos(o) * 5); e.boca_ = segue(e.boca_, .04, dt * 4); const p = abs(ang(ru - o)), al = abs(eu.y - e.p.y) < 2.3 && joga && (d < 12 && p < 1.25 || d < 2.6) && livreAte(e); e.susto = al ? e.susto + dt * (d < 6 ? 3.2 : 1.5) : max(0, e.susto - dt * .4); if (e.susto > .6) desperta(e);
  } else if (e.est === 'alerta') { anda(e, dt, ru, 0, ru, 4.5); g = e.esc; if (!e.fez && e.t > .12) { e.fez = 1; som(e, 'ossos', 'dentes', { v: 1 }); toca('feras', 'garganta', { p: e.p, ref: 12, v: .8, t: 1.25 }); if (e.posto.ve) e.posto.ve(e); fala('a', 'A tripulação queimada do Sete-Cinzas! Saia da mira dele e quebre o escudo velho com a espada.'); } e.boca_ = sino(.1, .25, .7, .95, e.t) * (.5 + .5 * sin(e.t * 42)); if (e.t > .9) muda(e, 'anda'); }
  else if (e.est === 'dor') { g = 0; const f = e.dir + PI; anda(e, dt, f, e.t < .25 ? 1.7 : 0, ru, 2); if (e.tonto <= 0) muda(e, !e.arma ? (e.mao.l || e.mao.r ? 'busca' : 'cabeca') : 'anda'); }
  else if (e.est === 'busca') { // atrás da pistola caída
    const o = e.solto.get(I.ar); if (!o) { muda(e, 'anda'); return true; } const x = o.p.x - e.p.x, z = o.p.z - e.p.z, q = hypot(x, z), rr = atan2(x, z); if (e.esc && e.mao.l && !e.mao.r) { largaEscudo(e, .35); som(e, 'ossos', 'tabua', { v: .8 }); } anda(e, dt, rr, q > .62 ? min(2.5, q * 3 + .5) : 0, rr, 7); corre = 1; e.olha.copy(o.p); if ((q < .66 && abs(ang(rr - e.dir)) < .35 && o.t > .5) || e.t > 5) muda(e, 'pega'); }
  else if (e.est === 'pega') { const l = e.mao.l ? 'l' : 'r', o = e.solto.get(I.ar); anda(e, dt, 0, 0, e.dir, 1); a = 1 - ss(1.15, 1.75, e.t); if (o) { e.olha.copy(o.p); o.p.lerp(_a.set(e.p.x + sin(e.dir) * .42 + cos(e.dir) * (l === 'l' ? .16 : -.16), o.p.y, e.p.z + cos(e.dir) * .42 - sin(e.dir) * (l === 'l' ? .16 : -.16)), e.t > .3 ? min(1, dt * 5) : 0); } if (o && e.t > .92) { e.solto.delete(I.ar); e.arma = l; e.pegou = 0; som(e, 'ossos', 'ferro', { v: .7 }); fala('e', 'Ele pegou a pistola com a outra mão!'); } if (e.t > 1.8) { e.carga = 1; muda(e, 'anda'); } }
  else if (e.est === 'cabeca') { corre = 1; const b = e.t > .1 && d < 1.5; if (!e.fez && b) { e.fez = 1; e.t = 0; som(e, 'ossos', 'dentes', { v: 1.1 }); } if (e.fez) { c = sino(.0, .28, .42, .8, e.t); anda(e, dt, ru, e.t < .45 ? 2.6 : e.t < 1.3 ? -1.2 : 0, ru, 3); if (e.fez === 1 && e.t > .36) { e.fez = 2; if (d < 1.25) { const q = recebe({ p: e.p, tipo: 'soco', arma: false }); if (q === 'aparou') { e.tonto = 1.1; muda(e, 'dor'); return true; } if (q !== 'esquiva') { machuca(q && q !== 'quebrou' ? .05 : .15, sin(e.dir) * .7, cos(e.dir) * .7, true); toca('acoes', 'golpe', { p: eu, ref: 6, v: .9, t: .75 }); } } } if (e.t > 1.7) muda(e, 'cabeca'); } else anda(e, dt, ru, 3.1, ru, 5); e.boca_ = .35 + .35 * sin(e.t * 26); }
  else if (e.est === 'bate') { // empurra com o escudo, ou com o cabo da pistola
    g = 1; c = 0; e.tb = sino(.30, .48, .58, .95, e.t); anda(e, dt, ru, e.t > .32 && e.t < .55 ? 2.4 : 0, ru, 3); if (!e.fez && e.t > .46) { e.fez = 1; if (d < 1.55) { const q = recebe({ p: e.p, tipo: 'soco', arma: true }); if (q === 'aparou') { e.tonto = 1.0; e.tb = 0; muda(e, 'dor'); return true; } if (q !== 'esquiva') { if (!q || q === 'quebrou') machuca(e.esc ? .10 : .13, sin(e.dir) * 1.1, cos(e.dir) * 1.1, true); som(e, 'ossos', e.esc ? 'tabua' : 'estalo', { v: 1.1 }); } } } if (e.t > 1.05) { e.tb = 0; muda(e, 'anda'); } }
  else if (e.est === 'mira') { m = 1; anda(e, dt, ru + PI / 2 * e.lado, 0, ru, 6); if (e.t < .98) { _a.set(eu.x + JOG.v.x * .10, eu.y + 1.12, eu.z + JOG.v.z * .10); e.mira.lerp(_a, min(1, dt * 7)); } if (!e.fez && e.t > .22) { e.fez = 1; som(e, 'ossos', 'clique', { v: .9 }); } if (d < 1.35 && e.t < .8) muda(e, 'bate'); else if (e.t > 1.2) { atira(e); e.seca = 1; muda(e, 'recua'); } }
  else if (e.est === 'recua') { m = 1 - ss(.25, .5, e.t); anda(e, dt, ru + PI, .7, ru, 4); if (e.t > .55) muda(e, 'carrega'); }
  else if (e.est === 'carrega') { r = 1; g = e.esc; const q = e.esc ? 4.2 : 3.4; anda(e, dt, d < 4 ? ru + PI : ru + PI / 2 * e.lado, d < 4 ? .95 : .25, ru, 4); if ((e.tc = (e.tc || 0) - dt) < 0) { e.tc = .55; som(e, 'ossos', random() < .5 ? 'clique' : 'estalo', { v: .35 }); } if (e.t > q) { e.carga = 1; muda(e, 'anda'); } else if (d < 1.5 && e.t > .9 && e.t % 1.9 < dt) muda(e, 'bate'); }
  else { // andando em volta de quem ele caça
    g = e.esc; const quer = e.esc ? 5.2 : 6.6; let rr = ru, v = 1.25; if (d > quer + 1.6) { rr = ru + .25 * e.lado; v = d > 13 ? 2.4 : 1.5; corre = d > 13; } else if (d < quer - 1.8) { rr = ru + PI - .3 * e.lado; v = 1.05; } else { rr = ru + PI / 2 * e.lado; v = .85; } if (po > 26) { rr = atan2(e.posto.x - e.p.x, e.posto.z - e.p.z); } anda(e, dt, rr, v, ru); e.mira.lerp(_a.set(eu.x, eu.y + 1.1, eu.z), min(1, dt * 5)); if (d < 1.45 && e.t > .5) muda(e, 'bate'); else if (!e.carga) muda(e, 'carrega'); else if (e.t > 1.1 && d < 24 && ESQ.tTiro <= 0 && livreAte(e)) { ESQ.tTiro = 1.3; muda(e, 'mira'); e.mira.set(eu.x, eu.y + 1.1, eu.z); } }
  if (e.est !== 'sobe' && e.est !== 'enterra') { e.desce = segue(e.desce, 0, dt * 6); e.brasa = segue(e.brasa, calmo ? .6 : 1, dt * 3); if (e.est !== 'cabeca') e.boca_ = segue(e.boca_, e.est === 'mira' ? .12 : .06 + .05 * sin(e.fs * 3), dt * 6); }
  k('g', g, 7); k('m', m, m ? 7 : 6); k('r', r, 5); k('a', a, a ? 6 : 5); k('c', c, 16); e.cor = segue(e.cor, corre, dt * 5); return true;
}

// ---------------------------------------------------------------- as poses
const naMao = (e, l, q) => { const b = e.b, G = b.G, i = I[l].m; G[i * 4] = q.x; G[i * 4 + 1] = q.y; G[i * 4 + 2] = q.z; G[i * 4 + 3] = q.w; b.refaz(I[l].d); };
const qDe = (yaw, pit, rol, o) => o.setFromEuler(_e.set(-pit, yaw, rol, 'YXZ'));
function fecha(b, l, k, gat) { const e = PUN[l].eixo; for (const i of I[l].d) { const n = T.nomes[i], j = +n.slice(-3, -2), po = n[0] === 't', a = po ? [.25, .35, .30][j - 1] : [1.05, 1.30, .85][j - 1] * (gat && n[0] === 'i' ? .55 : 1); b.L[i * 4] = b.L[i * 4 + 1] = b.L[i * 4 + 2] = 0; b.L[i * 4 + 3] = 1; b.gira(i, e.x, e.y, e.z, a * k); } }
function posa(e, dt) {
  const b = e.b, t = U.uT.value + e.uni.uFase.value, W = e.w, g = b.g, v = e.vel, H = T.H; e.uni.uFer.value = max(0, e.uni.uFer.value - dt * 3.4); e.tranco = max(0, e.tranco - dt * 3.2); e.tiroL = max(0, e.tiroL - dt * 9); e.seca = max(0, e.seca - dt * 3);
  // o passo: para a frente, de lado ou de costas, com um andar meio bambo
  const fr = e.v.x * sin(e.dir) + e.v.z * cos(e.dir), mo = ss(.05, .5, v), co = ss(1.7, 2.7, v), tr = fr < -.15 ? 1 : 0; e.fs += dt * (co > .5 ? v / 4.6 * 1.05 : v / 1.42) * (tr ? .9 : 1); b.zera(); b.soma('parado', t, 1 - mo); b.soma('bebado', e.fs * 1.62, mo * (1 - co) * (1 - tr) * .45); b.soma('andar', e.fs * 1.375, mo * (1 - co) * (1 - tr) * .55); b.soma('tras', e.fs * .96, mo * (1 - co) * tr); b.soma('trote', e.fs * 1.1667, mo * co); b.fecha();
  const cai_ = e.est === 'cai', do_ = e.est === 'dor' ? sino(0, .10, .2, .7, e.t) : 0, res = sin(t * 1.3) * .03, sb = e.desce, ag = max(W.r * .15 + W.a * .50 + W.m * .045, e.tb * .06) + sb * .10, tre = sin(t * 23) * .012 + sin(t * 37) * .008; // ossos tremem de leve, sem parar
  // agacha: coxas para a frente, canelas para trás
  const A = acos(cl(1 - ag / .857, .2, 1)); b.Lp[1] -= ag; b.Lp[2] -= W.a * .06; for (const l of 'lr') { const o = I[l], k = l === 'l' ? 1 : -1; b.gira(o.co, 1, 0, 0, -A * (k > 0 ? 1.12 : .86)); b.gira(o.co, 0, 0, 1, k * .10 * W.r + k * .16 * W.a + k * .11 * W.m); b.gira(o.f, 0, 0, 1, -k * .10 * W.m); b.gira(o.ca, 1, 0, 0, A * (k > 0 ? 1.98 : 1.92)); b.gira(o.f, 1, 0, 0, -A * (k > 0 ? .86 : 1.06)); }
  const cu = W.r * .16 + W.a * 1.28 + W.c * .42 + do_ * -.30 + sb * .55 + .10 + e.tb * .22 - e.seca * .10; b.gira(I.s1, 1, 0, 0, cu * .40 + res * .3); b.gira(I.s2, 1, 0, 0, cu * .34 + res); b.gira(I.s3, 1, 0, 0, cu * .26 + tre); const tw = W.m * (e.arma === 'r' ? .30 : -.30) - do_ * .35 * e.lado + e.tb * (e.esc ? -.35 : .4) + e.tranco * .10 * sin(e.tranco * 9); b.gira(I.s1, 0, 1, 0, tw * .4); b.gira(I.s2, 0, 1, 0, tw * .35); b.gira(I.s3, 0, 1, 0, tw * .25); b.gira(I.s2, 0, 0, 1, sin(t * .9) * .035 + sb * .22 * sin(t * 6));
  g.position.set(e.p.x, e.p.y - sb * 1.86 + .012, e.p.z); g.quaternion.setFromAxisAngle(CIMA, e.dir); if (cai_) return tomba(e, dt);
  // cabeça: segue quem ele caça; o queixo bate
  _a.copy(e.olha).sub(g.position).applyQuaternion(_i.copy(g.quaternion).invert()); const yw = cl(atan2(_a.x, _a.z) - tw * .8, -1.1, 1.1), pt = cl(atan2(_a.y - 1.62 + ag, hypot(_a.x, _a.z)), -1.0, .6); b.gira(I.ne, 0, 1, 0, yw * .42); b.gira(I.he, 0, 1, 0, yw * .55); b.gira(I.ne, 1, 0, 0, -pt * .4 - cu * .45 - W.c * .1); b.gira(I.he, 1, 0, 0, -pt * .55 - cu * .45 + W.c * .75 + tre * 2); b.gira(I.he, 0, 0, 1, .10 * sin(t * .7) + W.m * (e.arma === 'r' ? .12 : -.12) + do_ * .3 + sin(t * 31) * .03 * e.tranco); b.gira(I.ma, 1, 0, 0, .05 + .42 * cl(e.boca_ + do_ * .8 + e.tranco * .5, 0, 1));
  // pano solto: lenço e pontas da faixa balançam com o passo
  e.balV += ((-fr * .16 - e.bal) * 60 - e.balV * 6) * dt + (random() - .5) * .3; e.bal = cl(e.bal + e.balV * dt, -.9, .9); b.gira(I.le, 1, 0, 0, -e.bal * .9 - .06); b.gira(I.le, 0, 0, 1, sin(t * 2.1) * .07); b.gira(I.fa, 1, 0, 0, e.bal * .7 + cu * .5 + .05 * sin(t * 1.7)); b.gira(I.fa, 0, 0, 1, sin(e.fs * PI * 2) * .10 * mo);
  if (e.arma) fecha(b, e.arma, 1, true); if (e.esc) fecha(b, 'l', .95, false); for (const l of 'lr') if (e.arma !== l && !(e.esc && l === 'l')) fecha(b, l, .28 + .25 * W.c, false); b.monta();
  const P = b.P, om = (l) => I[l].b * 3;
  // escudo no braço esquerdo
  if (e.esc) { const gu = W.g * (1 - W.m), k = e.tb * (e.esc ? 1 : 0), x = mist(mist(.33, .08, gu), .31, W.m) + sin(t * 1.1) * .012, y = mist(mist(1.06, 1.25, gu), 1.24, W.m) - ag * .86 + sin(t * 1.7) * .012 - e.tranco * .05, z = mist(mist(.24, .40, gu), .30, W.m) + k * .14 - e.tranco * .11; qDe(mist(mist(.95, .10, gu), .85, W.m) + e.tranco * .25 * e.lado, mist(-.10, .06, gu) + k * -.22 + e.tranco * .30, mist(.18, 0, gu) + sin(t * 1.3) * .03, _q); _a.set(x, y, z); for (const i of I.esc) { const j = i * 3; if (e.solto.has(i)) continue; _b.set(H[j], H[j + 1] - 1, H[j + 2]).applyQuaternion(_q).add(_a); P[j] = _b.x; P[j + 1] = _b.y; P[j + 2] = _b.z; b.G.set([_q.x, _q.y, _q.z, _q.w], i * 4); } _b.set(-.016, 0, -.052).applyQuaternion(_q).add(_a); b.braco('l', _b.x, _b.y, _b.z, 1, -.55, -.15); _p.setFromRotationMatrix(_m.makeBasis(_b.set(0, 0, 1), _c.set(0, 1, 0), _d.set(-1, 0, 0))).premultiply(_q).multiply(PUN.l.fecha); naMao(e, 'l', _p); }
  // braço livre: equilíbrio, garra ou apoio
  for (const l of 'lr') { if (e.arma === l || (e.esc && l === 'l')) continue; const s = l === 'l' ? 1 : -1, o = om(l), pe = e.est === 'pega' && (e.mao.l ? 'l' : 'r') === l, w = sb * .9 + W.r * .8 * (e.arma ? 1 : 0) + W.c * .8; if (pe) { const q = e.solto.get(I.ar); if (q) e.ondeP = q.p.clone(); _a.copy(e.ondeP || e.p).sub(g.position).applyQuaternion(_i.copy(g.quaternion).invert()); b.braco(l, _a.x, _a.y + .07, _a.z - .05, s, .1, -.5, sino(.25, .85, 1.05, 1.5, e.t)); } else if (sb > .05) b.braco(l, s * .30, P[o + 1] + .30 + .10 * sin(t * 5 + s), P[o + 2] + .30, s, -.3, -.4, min(1, w)); else if (W.r > .05 && e.arma) { const q = .5 + .5 * sin(e.t * 9); b.braco(l, s * .07, 1.30 - ag + .10 * q, .37, s, -.7, -.2, W.r * (e.mao[l] ? 1 : .7)); } else if (W.c > .05) b.braco(l, s * .46, P[o + 1] - .14, P[o + 2] - .26, s, .2, -.6, W.c); }
  // pistola na mão boa
  if (e.arma) { const l = e.arma, s = l === 'l' ? 1 : -1, o = om(l), M = W.m, R = W.r, pe = e.est === 'pega' ? 1 - ss(1.0, 1.5, e.t) : 0; _a.copy(e.mira).sub(g.position).applyQuaternion(_i.copy(g.quaternion).invert()); const hx = P[o], hy = P[o + 1] + .015, hz = P[o + 2], yy = atan2(_a.x - hx * .9, _a.z), pp = atan2(_a.y - hy - .06, hypot(_a.x - hx, _a.z)), rec = e.seca; // recuo do tiro
    let x = mist(mist(s * .25, hx * .78 + sin(yy) * .44, M), s * .13, R), y = mist(mist(1.10 - ag * .8, hy + sin(pp) * .44, M), 1.24 - ag, R) + rec * .10, z = mist(mist(.30, cos(yy) * .45 + hz * .4, M), .29, R) - rec * .10 + tre; const yq = mist(mist(-s * .12, yy, M), -s * .35, R), pq = mist(mist(.42 + .06 * sin(t * 1.9), pp, M), 1.15 + .08 * sin(e.t * 9), R) + rec * .65 + tre * (1 - M * .7) + e.tb * (e.esc ? 0 : -.5); if (!e.esc && e.tb) { x = mist(x, 0, e.tb); y = mist(y, 1.36, e.tb); z = mist(z, .50, e.tb); }
    if (pe > 0 && e.ondeP) { _b.copy(e.ondeP).sub(g.position).applyQuaternion(_i); x = mist(x, _b.x, pe); y = mist(y, _b.y + .07, pe); z = mist(z, _b.z - .05, pe); } b.braco(l, x, y, z, s, mist(-.9, -.55, M), -.25); qDe(yq, mist(pq, -.3, pe), s * .10 * (1 - M), _q); _p.copy(_q).multiply(PUN[l].pega); naMao(e, l, _p); _b.copy(PUN[l].o).applyQuaternion(_p); const i = I.ar, j = I[l].m * 3; P[i * 3] = P[j] + _b.x; P[i * 3 + 1] = P[j + 1] + _b.y; P[i * 3 + 2] = P[j + 2] + _b.z; b.G.set([_q.x, _q.y, _q.z, _q.w], i * 4); b.onde(i, e.cano, 0, .083, .375); }
  poeSoltos(e); b.envia();
}
/** o corpo desaba como se tivessem cortado as cordas; os pedaços soltos caem por conta própria */
function tomba(e, dt) {
  const b = e.b, t = e.t, k = ss(0, .46, t) * .5 + min(1, t / .46) ** 2 * .5, q = ss(.22, .95, t), G = b.G; if (!e.cq) e.cq = [sorte(.5, 1.1), sorte(.6, 1.2), random() < .5 ? 1 : -1]; const [a1, a2, s] = e.cq; b.Lp[0] = 0; b.Lp[2] = 0; b.Lp[1] = -k * .85; b.gira(I.pe, 1, 0, 0, q * s * -.25); b.gira(I.s1, 1, 0, 0, q * 1.05 * s); b.gira(I.s2, 1, 0, 0, q * .32 * s); b.gira(I.s3, 1, 0, 0, q * .18 * s); b.gira(I.s1, 0, 0, 1, q * .25);
  for (const l of 'lr') { const o = I[l], x = l === 'l' ? 1 : -1; b.gira(o.co, 1, 0, 0, -k * 1.50); b.gira(o.co, 0, 1, 0, x * k * (l === 'l' ? a1 : a2)); b.gira(o.ca, 1, 0, 0, k * (l === 'l' ? .04 : -.03)); } b.monta(); void G; poeSoltos(e); b.envia();
  if (!e.fez && t > 1.05) { e.fez = 1; vence(e); LUTA.on = false; } const u = ss(1.0, 3.1, t) * 1.12; e.uni.uQuei.value = u; e.uni.uAceso.value = 1 + 1.4 * sino(.9, 1.4, 2.2, 3, t); e.brasa = sino(-1, 0, 2, 3, t) * 1.3; if (u > .6) for (const m of b.malhas) m.castShadow = false; if (t > .9 && t < 3 && random() < dt * (LEVE ? 26 : 60)) { _a.set(e.p.x + (random() - .5) * 1.5, e.p.y + .1 + random() * .25, e.p.z + (random() - .5) * 1.5); if (random() < .6) solta(FAISCA, _a.x, _a.y, _a.z, (random() - .5) * .5, .7 + random() * 1.4, (random() - .5) * .5, 1 + random(), .012 + random() * .012, { grav: -.5, ar: .6 }); else solta(FUMACA, _a.x, _a.y, _a.z, (random() - .5) * .4, .5 + random() * .7, (random() - .5) * .4, 1.6, .12, { cresce: .5, grav: -.2, ar: .8, op: .20 }); }
}

// ---------------------------------------------------------------- a cada quadro
export function atualizaEsqueletos(dt, joga) {
  dt = min(dt, .06); ESQ.tTiro -= dt; if (ESQ.brasas.length) brasas(dt); let perto = 1e9, luta = false;
  for (const s of ESQ.postos) { if (!daqui(s)) { if (s.e) some(s.e); continue; } const d = hypot(eu.x - s.x, eu.z - s.z); perto = min(perto, d); if (s.volta > 0) s.volta -= dt; if (!s.e && s.farol !== undefined && d < VE + 4 && acesos().includes(FAROIS.find((f) => f.i === s.farol)?.id)) continue; if (!s.e && T && joga && s.volta <= 0 && d < (s.ronda ? 25 : VE) && d > 3.5 && !JOG.aBordo && JOG.modo === 'chao' && abs(eu.y - (s.y ?? chao(s.x, s.z))) < (s.ronda ? 3 : 5) && (!s.pode || s.pode()) && ESQ.vivos.length < (LEVE ? 2 : 3) + (s.chefe || s.ronda ? 1 : 0)) { s.volta = 0; levanta(s); } }
  if (perto < 150 && !T) carrega(); for (const e of [...ESQ.vivos]) { if (!decide(e, dt, joga)) continue; cai(e, dt); posa(e, dt); if (!['cai', 'enterra', 'ronda'].includes(e.est) && e.d < 26) luta = true; e.b.g.visible = true; e.b.onde(I.s3, e.luz.p, 0, .02, .16); const d = camDist(e); e.b.nivel(LEVE ? (d < 8 ? 1 : 2) : d < 8 ? 0 : d < 20 ? 1 : 2); if (e.est === 'cai' && e.t > 3.4) { e.posto.volta = e.posto.ronda || e.posto.unico ? 1e9 : 260; some(e); } }
  if (luta) seguraMeg(20); else if (LUTA.on && (LUTA.nome === NOME || ESQ.postos.some((s) => s.nome === LUTA.nome))) LUTA.on = false;
}
const camDist = (e) => hypot(CAM.pos.x - e.p.x, CAM.pos.z - e.p.z);
if (PARAM.has('fera') || PARAM.has('prova')) window.ESQ = Object.assign(ESQ, { carrega, levanta, leva, muda, desmonta, quebraMao, atira, I: () => I, V3 }); void sqrt; void alturaMar;
