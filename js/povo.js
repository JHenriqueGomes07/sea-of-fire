// As pessoas do jogo: vendedores da vila e marinheiros do navio. Aqui ficam o corpo, a roupa, o olhar, a fala e os jeitos de trabalhar.
// Quem fica onde e o que faz está em vendedores.js e tripulacao.js.
import { livroAberto } from './livro.js';
import { THREE, U, Q, V3, camera, conjunto, remenda, sombreia, CHUVA_GENTE } from './nucleo.js';
import { PIR, qv, qde, qm } from './pirata.js';
import { leGente, Boneco } from './gente.js';
import { toca, SOM, naFolha } from './som.js';
import { visto } from './andar.js';
import { JOG } from './jogador.js';
import { LUGAR } from './mundo.js';
import { NAVIO } from './navio.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, sqrt, floor, random, asin } = Math, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mi = (a, b, t) => a + (b - a) * t, volta = (a) => atan2(sin(a), cos(a)), sorte = (a, b) => a + random() * (b - a);
const LEVE = Q.nome === 'leve', QUEM = ['tome', 'rosa', 'quincas', 'bento', 'tico', 'ruivo', 'anselmo', 'domingos', 'nina'], BASE = { h: 0, v: 1, m: 2 }, EXTRA = ['baltazar', 'capitao']; // os dois das missões vêm à parte, só quando o lugar deles aparece
/** nome que aparece na tela e o que cada um faz */
export const NOMES = { tome: ['Mestre Tomé', 'armeiro'], rosa: ['Dona Rosa', 'taberneira'], quincas: ['Seu Quincas', 'feirante'], bento: ['Mestre Bento', 'mestre do estaleiro'], tico: ['Tico', 'grumete'], ruivo: ['Ruivo', 'artilheiro'], anselmo: ['Velho Anselmo', 'marinheiro'], domingos: ['Domingos', 'contramestre'], nina: ['Nina', 'carpinteira de bordo'], baltazar: ['Velho Baltazar', 'faroleiro do Arco'], capitao: ['Capitão Sete-Cinzas', 'o apagador de faróis'] };
const M = { T: {}, c: null, n: null, pronto: false };
export async function carregaPovo() {
  const l = LEVE ? 512 : Q.nome === 'media' ? 768 : 1024, u = (s) => (q) => `povo_${q}_${s}.webp`, pano = ['palha', 'trico', 'penteado'];
  const [c, n, ...T] = await Promise.all([conjunto([...QUEM, ...pano].map(u('c')), true, l), conjunto(['h', 'v', 'm', ...pano].map(u('n')), false, min(l, 768)), ...QUEM.map((q) => leGente('povo_' + q))]); M.c = c; M.n = n; QUEM.forEach((q, i) => { M.T[q] = T[i]; }); M.pronto = true;
}
/** as marcas da pele e dos panos (folhas h, v, m, palha, tricô e penteado): a multidão usa as mesmas */
export const PELE_N = () => M.n;
let _ex = null;
/** Baltazar e o Capitão: corpo e pele próprios, carregados uma vez */
export function carregaExtra() {
  const l = LEVE ? 768 : 1024; return _ex || (_ex = Promise.all([conjunto(EXTRA.map((q) => `povo_${q}_c.webp`), true, l), conjunto(['povo_v_n.webp', 'povo_c_n.webp'], false, l), ...EXTRA.map((q) => leGente('povo_' + q))]).then(([c, n, ...T]) => { M.c2 = c; M.n2 = n; EXTRA.forEach((q, i) => { M.T[q] = T[i]; }); return true; }).catch((e) => { _ex = null; throw e; }));
}

// ---------------------------------------------------------------- materiais: pele, olhos, lã, linho, couro, metal, palha e tricô no mesmo desenho; o cabelo em outro
const NORMAL = (z) => `{ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vUvO), s1=dFdy(vUvO); vec3 a=cross(q1,normal), b=cross(normal,q0); vec3 tt=a*s0.x+b*s1.x, bb=a*s0.y+b*s1.y; float dt=max(dot(tt,tt),dot(bb,bb)); float sc=dt==0.?0.:inversesqrt(dt); vFio=normalize(bb*sc+1e-5); vec2 nx=obN.xy*2.-1.; vec3 nn=vec3(nx.x,-nx.y,sqrt(max(1.-dot(nx,nx),.05))); normal=normalize(tt*sc*nn.x*${z}+bb*sc*nn.y*${z}+normal*nn.z); }`;
/** na sombra, a luz do céu não pinta tanto de azul a pele, o linho e os cabelos brancos */
const SOMBRA = (k) => `{ vec3 d_=max(material.diffuseColor,vec3(.004)), i_=reflectedLight.indirectDiffuse/d_; float l_=dot(i_,vec3(.30,.52,.18)); reflectedLight.indirectDiffuse=d_*mix(i_,l_*vec3(1.05,1.,.93)*mix(vec3(1.),vec3(1.07,1.,.86),step(.8,${k})),${k}*smoothstep(-.10,.10,(i_.b-i_.r)/max(l_,.002))); }`;
/** a pele, os panos, o couro e o metal (serve ao povo da vila e à multidão da cidade). c: declarações; olhar e cara: de onde vêm; k: conta que dá a folha dos panos novos */
export const fragCorpo = (fs, { c, olhar, cara, k, avesso = '' }) => `#define SEM_MOLHADO\n#define LUZ_EXTRA { float nl=dot(geometryNormal,directLight.direction); vec3 w=vec3(.42,.16,.09)*pele; vec3 sb=clamp((vec3(nl)+w)/(1.+w),0.,1.)-clamp(nl,0.,1.); float so=mix(luzSol,1.,.12*pele); reflectedLight.directDiffuse+=directLight.color*so*sb*vec3(1.,.55,.42)*BRDF_Lambert(material.diffuseColor); float rim=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),3.5); reflectedLight.directDiffuse+=directLight.color*luzSol*rim*tecido*clamp(nl+.35,0.,1.)*(material.diffuseColor*.5+.012)*.55; }\n` + fs
      .replace('#include <common>', '#include <common>\nuniform highp sampler2DArray tOc,tOn,tPc,tPn; varying vec2 vUvO; flat varying vec3 vCam; ' + c + ' vec3 vFio; float pele, tecido;\n')
      .replace('#include <map_fragment>', `float tipo=floor(vCam.x+.5), novo=step(9.5,tipo), olho=step(1.5,tipo)*step(tipo,2.5), k_=min(tipo,9.); pele=step(tipo,1.5)+novo*step(tipo,10.5); tecido=step(2.5,tipo)*step(tipo,4.5)+step(5.5,tipo)*step(tipo,6.5)+step(8.5,tipo)*step(tipo,9.5)+step(10.5,tipo);
        vec2 uvf=vUvO+${olhar}*olho; float eN=step(10.5,tipo); vec4 obC=mix(texture(tOc,vec3(uvf,k_)),texture(tPc,vec3(uvf,mix(${cara}.x,tipo${k},eN))),novo); vec3 obN=mix(texture(tOn,vec3(uvf,k_)).rgb,texture(tPn,vec3(uvf,mix(${cara}.y,tipo-8.,eN))).rgb,novo); diffuseColor.rgb=obC.rgb;${avesso}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(obN.z*vCam.z,.06,1.);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(4.6,1.25,.12)*smoothstep(.5,.8,vColor.r)*step(vColor.g*2.,vColor.r)*step(vColor.b*6.,vColor.r)*(.75+.25*sin(uT*5.+vMundo.y*60.+vMundo.x*40.));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vCam.y;' + CHUVA_GENTE)
      .replace('#include <normal_fragment_maps>', `if(olho<.5) ${NORMAL('1.')}`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=min(1.,dot(vColor.rgb,vec3(1.3))+.22+olho*.4);' + SOMBRA('.45'));
/** cabelos, barbas e penas. pega: como ler a mecha (obC e obN) */
export const fragPelos = (fs, ms, { c = '', pega } = {}) => `#define SEM_MOLHADO\n#define LUZ_EXTRA { vec3 t=normalize(vFio+geometryNormal*(obN.x-.5)*.9), h=normalize(directLight.direction+geometryViewDir); float th=dot(t,h), sn=sqrt(max(0.,1.-th*th)); float th2=dot(normalize(t+geometryNormal*.18),h), s2=sqrt(max(0.,1.-th2*th2)); float at=smoothstep(-.6,.5,dot(geometryNormal,directLight.direction)); reflectedLight.directSpecular+=directLight.color*luzSol*at*(pow(sn,110.)*.035+pow(s2,26.)*material.diffuseColor*.42)*cabelo; reflectedLight.directDiffuse+=directLight.color*luzSol*material.diffuseColor*.10*clamp(1.-dot(geometryNormal,directLight.direction),0.,1.); }\n` + fs
      .replace('#include <common>', '#include <common>\nuniform highp sampler2DArray tOc,tOn; varying vec2 vUvO; flat varying vec3 vCam; vec3 vFio; float cabelo; ' + c + '\n')
      .replace('#include <map_fragment>', (pega || 'vec4 obC=texture(tOc,vec3(vUvO,8.)); vec2 dq=fwidth(vUvO)*float(textureSize(tOc,0).x); obC.a*=1.+.28*max(0.,log2(max(dq.x,dq.y)+.5)); vec3 obN=texture(tOn,vec3(vUvO,8.)).rgb; cabelo=step(vUvO.x,.5);') + ' diffuseColor.rgb=obC.rgb; diffuseColor.a=obC.a*mix(' + (ms ? '.80' : '.56') + ',1.,cabelo);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=.88;').replace('#include <normal_fragment_maps>', `normal*=faceDirection; ${NORMAL('.6')}`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=.35*min(1.,dot(vColor.rgb,vec3(3.))+.2);' + SOMBRA('.85'));
const VERT = (s) => s.replace('#include <common>', '#include <common>\nattribute vec3 tp, pisca, boca; attribute vec2 uvo; uniform float uPisca, uBoca; varying vec2 vUvO; flat varying vec3 vCam;\n').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUvO=uvo; vCam=tp; transformed+=pisca*uPisca+boca*uBoca;\n');
function materiais(quem, base) {
  const [tC, tN] = PIR.tex, ex = EXTRA.indexOf(quem), uni = { tOc: { value: tC }, tOn: { value: tN }, tPc: { value: ex < 0 ? M.c : M.c2 }, tPn: { value: ex < 0 ? M.n : M.n2 }, uPisca: { value: 0 }, uBoca: { value: 0 }, uOlhar: { value: new THREE.Vector2() }, uCara: { value: ex < 0 ? new THREE.Vector2(QUEM.indexOf(quem), BASE[base] || 0) : new THREE.Vector2(ex, ex) } }, op = { roughness: 1, metalness: 0, vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide };
  const corpo = new THREE.MeshStandardMaterial(op); remenda(corpo, 'povo_corpo', (s) => { Object.assign(s.uniforms, uni); s.vertexShader = VERT(s.vertexShader);
    s.fragmentShader = fragCorpo(s.fragmentShader, { c: 'uniform vec2 uOlhar,uCara;', olhar: 'uOlhar', cara: 'uCara', k: '-2.' }); });
  const ms = Q.msaa > 0, pelos = new THREE.MeshStandardMaterial(op); pelos.alphaToCoverage = ms; pelos.alphaTest = ms ? .22 : .38;
  remenda(pelos, 'povo_pelos' + ms, (s) => { Object.assign(s.uniforms, uni); s.vertexShader = VERT(s.vertexShader);
    s.fragmentShader = fragPelos(s.fragmentShader, ms); });
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.alphaTest = .4; remenda(d, 'povo_pelos_s', (s) => { Object.assign(s.uniforms, uni); s.vertexShader = VERT(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray tOc; varying vec2 vUvO;\n').replace('#include <map_fragment>', 'diffuseColor.a=texture(tOc,vec3(vUvO,8.)).a;'); }); pelos.userData.sombra = d;
  return { corpo, pelos, uni };
}

// ---------------------------------------------------------------- mãos, pernas e olhar
const _m = new THREE.Matrix4(), _m0 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _a = V3(), _b = V3(), _c = V3(), _d = V3(), T3 = new Float64Array(3), T3b = new Float64Array(3), q1 = new Float64Array(4);
/** o que se mede uma vez por corpo: eixos das mãos no descanso, dedos e altura das pernas */
function medidas(b) {
  const H = b.T.H, P = (n) => { const i = b.osso(n) * 3; return V3(H[i], H[i + 1], H[i + 2]); }, R = {}; for (const l of ['l', 'r']) { const m = P('hand_' + l), d = P('middle_01_' + l).sub(m).normalize(), s = P('index_01_' + l).sub(P('pinky_01_' + l)).normalize(), n = V3().crossVectors(d, s).normalize(); if (n.y > 0) n.negate(); const a = V3().crossVectors(d, n).normalize(), dd = []; b.T.nomes.forEach((q, i) => { const g = /^(thumb|index|middle|ring|pinky)_0(\d)_(l|r)$/.exec(q); if (g && g[3] === l) dd.push({ i, polegar: g[1] === 'thumb', k: +g[2] }); }); const tb = P('thumb_03_' + l).sub(P('thumb_01_' + l)).normalize(), at = V3().crossVectors(tb, V3().copy(s).negate().addScaledVector(n, .8)).normalize(); R[l] = { i: b.osso('hand_' + l), d, n, a, at, dd, m0: new THREE.Matrix4().makeBasis(d, n, a).transpose() }; } return R;
}
/** vira a mão: d = para onde apontam os dedos, n = para onde olha a palma (no espaço do corpo) */
export function palma(b, h, dx, dy, dz, nx, ny, nz, w = 1) {
  if (w < .01) return; _a.set(dx, dy, dz).normalize(); _b.set(nx, ny, nz); _b.addScaledVector(_a, -_b.dot(_a)).normalize(); _c.crossVectors(_a, _b); _q.setFromRotationMatrix(_m.makeBasis(_a, _b, _c).multiply(h.m0)); const o = h.i * 4, G = b.G; _p.set(G[o], G[o + 1], G[o + 2], G[o + 3]).slerp(_q, w); G[o] = _p.x; G[o + 1] = _p.y; G[o + 2] = _p.z; G[o + 3] = _p.w; b.refaz(h.L || (h.L = h.dd.map((q) => q.i)));
}
/** fecha os dedos (antes de monta): 0 aberta, 1 punho */
export function dedos(b, h, k, w = 1, po = k) { for (const q of h.dd) { b.solta(q.i, w); if (q.polegar) { if (q.k > 1) b.gira(q.i, h.at.x, h.at.y, h.at.z, .75 * po * w); else b.gira(q.i, h.at.x, h.at.y, h.at.z, .25 * po * w); } else b.gira(q.i, h.a.x, h.a.y, h.a.z, [0, 1.25, 1.45, .9][q.k] * k * w); } }
/** leva o tornozelo até (x,y,z), com o joelho para (kx,ky,kz) */
export function perna(b, l, x, y, z, kx, ky, kz) {
  const { G, P, T } = b, D = T.D, I = (b.PE = b.PE || {})[l] || (b.PE[l] = ['thigh_', 'calf_', 'foot_', 'ball_'].map((n) => b.osso(n + l))), [a, c, f, bl] = I, A = a * 3, B = c * 3, F = f * 3, l1 = hypot(D[B], D[B + 1], D[B + 2]), l2 = hypot(D[F], D[F + 1], D[F + 2]), vx = x - P[A], vy = y - P[A + 1], vz = z - P[A + 2], m = hypot(vx, vy, vz) || 1e-6, mm = min(m, (l1 + l2) * .998), ux = vx / m, uy = vy / m, uz = vz / m, pr = kx * ux + ky * uy + kz * uz, ex = kx - ux * pr, ey = ky - uy * pr, ez = kz - uz * pr, el = hypot(ex, ey, ez) || 1, h = (l1 * l1 - l2 * l2 + mm * mm) / (2 * mm), r = sqrt(max(l1 * l1 - h * h, 0)), jx = ux * h + ex / el * r, jy = uy * h + ey / el * r, jz = uz * h + ez / el * r;
  qde(q1, P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2], jx, jy, jz); b.giraG(a, q1); b.giraG(c, q1); qv(T3b, 0, G, c * 4, D[F], D[F + 1], D[F + 2]); qde(q1, T3b[0], T3b[1], T3b[2], ux * mm - jx, uy * mm - jy, uz * mm - jz); b.giraG(c, q1); b.segue(c); b.segue(f); for (let k = 0; k < 4; k++) G[f * 4 + k] = k === 3 ? 1 : 0; b.refaz([bl]);
}

// ---------------------------------------------------------------- uma pessoa
export const PESSOAS = new Set();
export class Gente {
  /** quem: nome; pai: grupo onde ela vive (a ilha ou o navio); p, dir: lugar e para onde olha; jeito: o que ela faz (JEITO); corpo: uma Figura da multidão (js/multidao.js), que já tem quem a desenhe */
  constructor({ quem, pai, p, dir = 0, jeito = null, onde = 'terra', corpo = null, nome, oficio }) {
    const T = corpo ? corpo.T : M.T[quem], mt = corpo ? null : materiais(quem, T.j.base); this.quem = quem; this.nome = corpo ? nome : NOMES[quem][0]; this.oficio = corpo ? oficio : NOMES[quem][1]; this.uni = (corpo || mt).uni; this.esc = corpo ? corpo.esc : 1; const b = this.b = corpo || new Boneco(T, mt, ['corpo', 'pelos'], 1.7); if (LEVE && !corpo) sombreia(b.malhas[1], false, false, false); this.pai = pai; if (!corpo) pai.add(b.g); this.p = b.g.position; this.p.copy(p); this.dir = dir; this.onde = onde; this.h = medidas(b);
    this.I = Object.fromEntries(['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r', 'upperarm_l', 'upperarm_r'].map((n) => [n, b.osso(n)])); this.alt = T.j.altura; this.kP = T.H[this.I.pelvis * 3 + 1] / PIR.H[PIR.nomes.indexOf('pelvis') * 3 + 1]; this.olhoY = T.H[this.I.head * 3 + 1] + .07;
    this.t = random() * 40; this.rit = sorte(.88, 1.08); this.v = 0; this.an = 0; this.fase = random(); this.ol = { y: 0, x: 0, ay: 0, ax: 0, t: 0 }; this.tp = sorte(1, 4); this.falaT = 0; this.w = {}; this.lp = 0; this.eu = V3(); this.d = 99; this.base = dir; this.pula = 0; this.jeito = null; this.prox = null; this.jw = 0; this.ges = null; this.caminho = null; this.atento = 0; if (jeito) this.faz(jeito, true); b.g.name = 'pessoa_' + quem; b.g.rotation.y = dir; PESSOAS.add(this);
  }
  /** troca o que ela está fazendo; o corpo passa de um jeito ao outro aos poucos */
  faz(j, ja) { if (typeof j === 'string') j = { k: j }; if (ja) { this.jeito = j; this.jw = 1; this.jt = 0; this.traz(); } else this.prox = j || { k: 'nada' }; }
  /** coisas na mão: aparecem com o jeito que usa */
  traz() { const q = this.jeito && JEITO[this.jeito.k]; if (this.obj) { this.pai.remove(this.obj); this.b.g.remove(this.obj); this.obj = null; } if (q && q.obj) { this.obj = q.obj(this); if (this.obj) this.b.g.add(this.obj); } }
  /** fala com voz e boca mexendo; k: qual fala (ola, compra, sim…) */
  diz(k, v = 1) { if (this.falaT > .1 && k === this.falou) return; const n = this.quem + '_' + k, voz = toca(naFolha('vozes', n) ? 'vozes' : 'cenas', n, { segue: () => this.cabeca(_d), ref: this.alcance || 6, v, var: 0 }); this.falou = k; this.falaT = this.falaL = voz && SOM.ctx ? max(.6, voz.fim - SOM.ctx.currentTime) : 1.3; }
  /** só mexe a boca por d segundos: a voz é tocada pela cena */
  mexe(d) { this.falou = ''; this.falaT = this.falaL = max(.3, d); }
  /** lugar da cabeça no mundo */
  cabeca(out = V3()) { return out.set(0, this.olhoY + this.lp, .06).multiplyScalar(this.esc).applyQuaternion(this.b.g.quaternion).add(this.p).applyMatrix4(this.pai.matrixWorld); }
  gesto(clipe, op = {}) { this.ges = { c: clipe, t: op.de || 0, T: op.ate || PIR.clipes[clipe].t, r: op.ritmo || 1, w: 0, cima: op.cima !== false }; }
  lugarMundo(out = V3()) { return out.copy(this.p).applyMatrix4(this.pai.matrixWorld); }
  /** começou (ou acabou) uma conversa com ela: larga o serviço, olha para o jogador e depois volta ao que fazia */
  conversa(v) { this.conv = v; if (v) { this.antes = this.prox || this.jeito; this.faz(this.jConv || 'nada'); } else { if (!this.caminho) { this.faz(this.antes || 'nada'); this.vira = this.base; } this.antes = null; if (this.rot) this.rot.t = max(this.rot.t, 6); this.atento = 4; } }
  /** rotina: lista de postos { p, dir, j, t: [de, até], via } por onde ela vai trocando */
  rotina(L) { this.rot = { L, i: 0, t: sorte(L[0].t[0], L[0].t[1]) }; this.base = L[0].dir; }
  proximo(dt) { const r = this.rot; if (this.conv || this.caminho || (r.t -= dt) > 0) return; if (r.L.length < 2) { r.t = 60; return; } const a = r.i; r.i = (r.i + 1 + floor(random() * (r.L.length - 1))) % r.L.length; const q = r.L[r.i], de = r.L[a]; this.faz('nada'); this.vai([...(de.sai || []), ...(q.via || []), q.p], () => { this.base = q.dir; this.vira = q.dir; this.faz(q.j); r.t = sorte(q.t[0], q.t[1]); }, q.v || .95); r.t = 1; }
  tira() { PESSOAS.delete(this); this.pai.remove(this.b.g); for (const m of this.b.malhas) { m.material.dispose(); m.skeleton && m.skeleton.dispose(); } }
  /** eu: olhos do jogador no espaço do pai; pode: deixa olhar para ele */
  passo(dt, eu, dCam) {
    this.t += dt * this.rit; this.jt = (this.jt || 0) + dt; this.eu.copy(eu); if (this.rot) this.proximo(dt); const j = this.jeito; this.d = hypot(eu.x - this.p.x, eu.y - 1.6 - this.p.y, eu.z - this.p.z);
    if (this.prox) { this.jw = max(0, this.jw - dt * 3); if (!this.jw) { this.jeito = this.prox; this.prox = null; this.jt = 0; this.traz(); } } else this.jw = min(1, this.jw + dt * 2.6);
    this.anda(dt); if (this.falaT > 0) this.falaT -= dt; this.tp -= dt; if (this.tp < 0) this.tp = sorte(1.4, 5.4); this.uni.uPisca.value = this.tp < .15 ? sin(this.tp / .15 * PI) : 0; const f = this.falaT > 0 ? ss(0, .12, this.falaT) * ss(0, .1, this.falaL - this.falaT) : 0, tt = this.t * 9.; this.uni.uBoca.value += (f * (.32 + .30 * sin(tt * 2.1) + .28 * sin(tt * 3.7 + 1)) - this.uni.uBoca.value) * min(1, dt * 24); if (this.uni.uBoca.value < 0) this.uni.uBoca.value = 0;
    if (j && JEITO[j.k].passo) JEITO[j.k].passo(this, dt, j);
    const nv = LEVE ? (dCam < 4.5 ? 0 : dCam < 11 ? 1 : 2) : dCam < 10 ? 0 : dCam < 26 ? 1 : 2; this.b.nivel(nv); this.dtA = (this.dtA || 0) + dt; if (++this.pula < (dCam > 40 ? 4 : dCam > 16 ? 2 : 1)) return; this.pula = 0; this.cabeca(_d); if (!visto(_d, 1.6)) { this.dtA = min(this.dtA, .2); return; } this.pose(this.dtA); this.dtA = 0;
  }
  /** segue os pontos de caminho: [[x,y,z]...]; ao chegar chama fim */
  vai(L, fim, v = 1.25) { this.caminho = L.map((q) => (q.isVector3 ? q : V3(...q))); this.ate = fim; this.vm = v; }
  anda(dt) {
    if (this.manda) { this.manda(this, dt); this.b.g.rotation.y = this.dir; return; } // o duelo leva o corpo
    let quer = 0, alvo = null; const C = this.conv ? null : this.caminho; if (this.conv) { const y = atan2(this.eu.x - this.p.x, this.eu.z - this.p.z), l = this.preso ?? 4; alvo = l > 3 ? y : this.base + cl(volta(y - this.base), -l, l); } if (C && this.fecha_) { const e = this.eu, dx = e.x - this.p.x, dz = e.z - this.p.z, d = hypot(dx, dz); this.trava = d < .85 && abs(e.y - 1.6 - this.p.y) < 1.2 && (dx * sin(this.dir) + dz * cos(this.dir)) > .3 * d ? (this.trava || 0) + dt : max(0, (this.trava || 0) - dt * 2); } if (C) { const q = C[0], dx = q.x - this.p.x, dz = q.z - this.p.z, d = hypot(dx, dz); if (d < (C.length > 1 ? .28 : .06)) { C.shift(); if (!C.length) { this.caminho = null; const f = this.ate; this.ate = null; if (f) f(this); } } else { alvo = atan2(dx, dz); const g = abs(volta(alvo - this.dir)); quer = this.vm * (C.length > 1 ? 1 : min(1, .25 + d * 1.6)) * cl(1.25 - g * .9, 0, 1) * (this.trava > 0 && this.trava < 2.6 ? 0 : 1); const k = min(1, this.v * dt / max(d, 1e-4)); this.p.x += sin(this.dir) * this.v * dt * .35 + dx * k * .65; this.p.z += cos(this.dir) * this.v * dt * .35 + dz * k * .65; this.p.y += (q.y - this.p.y) * k; } }
    if (alvo === null && this.vira !== undefined && this.vira !== null) { alvo = this.vira; if (abs(volta(alvo - this.dir)) < .02) this.vira = null; } if (alvo !== null) { const g = volta(alvo - this.dir), m = dt * (C ? 5.5 : 3.2); this.dir += cl(g, -m, m) * (C ? 1 : min(1, .35 + abs(g))); this.b.g.rotation.y = this.dir; } this.gv = alvo !== null && !C ? min(1, abs(volta(alvo - this.dir)) * 2) : 0; this.v += (quer - this.v) * min(1, dt * 7);
  }
  pose(dt) {
    if (this.posa) return this.posa(this, dt);
    const b = this.b, I = this.I, t = this.t, j = this.jeito, J = j ? JEITO[j.k] : null, w = this.jw * (1 - min(1, this.v * 2.2)), P = b.P; b.zera(); const mo = this.an += (max(ss(.05, .7, this.v), this.gv * .55) - this.an) * min(1, dt * 7);
    b.soma('parado', t, 1 - mo); if (mo > .001) { const cor = ss(1.7, 2.8, this.v); this.fase += dt * max(this.v, .7 * this.gv) / mi(1.62, 2.55, cor); b.soma('andar', this.fase * PIR.clipes.andar.t, mo * (1 - cor)); b.soma('trote', this.fase * PIR.clipes.trote.t, mo * cor); }
    if (J && J.clipe && w > .001) { const T = b.w, k = w * (J.clipeW ?? 1); for (let i = 0; i < b.a.length; i++) b.a[i] *= 1 - k; for (let c = 0; c < 3; c++) b.ap[c] *= 1 - k; b.w = T * (1 - k); b.soma(J.clipe, J.tempo ? J.tempo(this, j) : t, k, J.laco !== false); }
    const g = this.ges; if (g) { g.t += dt * g.r; g.w = ss(0, .25, g.t) * ss(0, .3, g.T - g.t); if (g.t >= g.T) this.ges = null; else { const k = g.w; for (let i = 0; i < b.T.N; i++) { const n = b.T.nomes[i], q = g.cima && !/spine_0[23]|neck|clav|arm|hand|thumb|index|middle|ring|pinky/.test(n) ? 0 : k; for (let c = 0; c < 4; c++) b.a[i * 4 + c] *= 1 - q; } b.somaCima(g.c, g.t, k, g.cima); } }
    b.fecha(); for (let c = 0; c < 3; c++) b.Lp[c] *= this.kP; b.gira(I.spine_01, 1, 0, 0, sin(t * 1.35) * .008); if (J && J.corpo) J.corpo(this, t, w, j); { const k = 1 - (J && J.corpo ? w : 0); if (k > .02 && !this.ges) { dedos(b, this.h.r, .34, k, .5); dedos(b, this.h.l, .28, k, .45); } } /* mão solta: dedos meio abertos */
    this.encara(dt, w, J); b.monta();
    if (!(J && J.senta && w > .5)) { const lo = min(P[I.ball_l * 3 + 1] - b.T.H[I.ball_l * 3 + 1], P[I.ball_r * 3 + 1] - b.T.H[I.ball_r * 3 + 1], P[I.foot_l * 3 + 1] - b.T.H[I.foot_l * 3 + 1] + .01, P[I.foot_r * 3 + 1] - b.T.H[I.foot_r * 3 + 1] + .01); this.lp += (-lo - this.lp) * min(1, dt * 16); } else this.lp += (0 - this.lp) * min(1, dt * 9); if (abs(this.lp) > 1e-4) for (let i = 0; i < b.T.N; i++) P[i * 3 + 1] += this.lp;
    if (J && J.maos && w > .001) J.maos(this, t, w, j); if (this.leva) this.leva(this, t); b.envia();
  }
  /** para onde ela olha: quem está perto, ou o trabalho, ou em volta */
  encara(dt, w, J) {
    const o = this.ol, I = this.I, b = this.b; let ay = 0, ax = 0, r = 3.2; const e = this.eu, perto = this.alvo || (this.d < (this.atento > 0 ? 9 : 4.2) ? e : null); let ve = 0; if (this.atento > 0) this.atento -= dt;
    if (perto) { const dx = perto.x - this.p.x, dz = perto.z - this.p.z, y = volta(atan2(dx, dz) - this.dir), i = I.head * 3 + 1, cai = b.P[i] > .3 ? b.P[i] - b.T.H[i] : 0, q = I.spine_03 * 4, tomba = b.P[i] > .3 ? asin(cl(2 * (b.G[q + 3] * b.G[q] - b.G[q + 1] * b.G[q + 2]), -1, 1)) : 0, p = atan2(perto.y - this.p.y - (this.olhoY + cai) * this.esc, hypot(dx, dz)); ve = 1 - ss(1.5, 2.0, abs(y)); ay = cl(y, -1.35, 1.35) * ve; ax = cl(-p - tomba * .85, -.72, .5) * ve; r = 5; }
    const ocupa = J && J.olha && ve < .5 ? J.olha(this, this.t, this.jeito) : null; if (ocupa) { ay = mi(ay, ocupa[0], w); ax = mi(ax, ocupa[1], w); } else if (ve < .5) { if ((o.t -= dt) < 0) { o.t = sorte(1.6, 5.5); o.ry = random() < .4 ? 0 : sorte(-.8, .8); o.rx = sorte(-.08, .16); } ay += (o.ry || 0) * (1 - ve); ax += (o.rx || 0) * (1 - ve); r = 2.4; }
    o.y += (ay - o.y) * min(1, dt * r); o.x += (ax - o.x) * min(1, dt * r); const f = this.falaT > 0 ? 1 : 0, fx = f * (.05 * sin(this.t * 5.1) + .04 * sin(this.t * 3.3)), fy = f * .06 * sin(this.t * 2.6), y = o.y + fy, x = o.x + fx; b.gira(I.spine_03, 0, 1, 0, y * .16); b.gira(I.neck_01, 0, 1, 0, y * .34); b.gira(I.head, 0, 1, 0, y * .50); b.gira(I.neck_01, 1, 0, 0, x * .4); b.gira(I.head, 1, 0, 0, x * .6); this.uni.uOlhar.value.set(cl((ay - o.y) * .035, -.02, .02), 0);
  }
}
/** soma só a parte de cima de um movimento (braços, mãos e peito), ou o corpo todo */
Boneco.prototype.somaCima = function (clipe, t, w, cima) { const a0 = this.a.slice(), p0 = this.ap.slice(), w0 = this.w; this.a.fill(0); this.ap.fill(0); this.w = 0; this.soma(clipe, t, 1, false); const n = this.a, m = this.T.mCima || (this.T.mCima = this.T.nomes.map((q) => /spine_0[23]|neck|clav|arm|hand|thumb|index|middle|ring|pinky/.test(q))); for (let i = 0; i < this.T.N; i++) { const k = !cima || m[i] ? w : 0; let s = 0; for (let c = 0; c < 4; c++) s += a0[i * 4 + c] * n[i * 4 + c]; s = s < 0 ? -1 : 1; for (let c = 0; c < 4; c++) n[i * 4 + c] = a0[i * 4 + c] + n[i * 4 + c] * k * s; } if (!cima) for (let c = 0; c < 3; c++) this.ap[c] = p0[c] * (1 - w) + this.ap[c] * w; else this.ap.set(p0); this.w = cima ? w0 : 1; };

// ---------------------------------------------------------------- coisas que elas seguram
const mSimples = {}; const cor = (k, c, r, m = 0) => mSimples[k] || (mSimples[k] = remenda(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide }), 'povo_simples', () => {}));
const malha = (g, m, s = true) => { const o = new THREE.Mesh(g, m); sombreia(o, s, false, false); return o; };
export const COISA = {
  pano(c = 0xb9ab92) { const g = new THREE.PlaneGeometry(.26, .20, 9, 7); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = hypot(x, z); p.setXYZ(i, x * (1 + .12 * sin(z * 40)), .010 + .016 * abs(sin(x * 46 + z * 23)) * ss(.16, .02, r) + .008 * sin(z * 61 + 2), z * (1 + .16 * sin(x * 33 + 1))); } g.computeVertexNormals(); return malha(g, cor('pano' + c, c, .95), false); },
  pedra() { const g = new THREE.BoxGeometry(.15, .030, .045, 3, 1, 1); return malha(g, cor('pedra', 0x5d5f60, .85)); },
  vassoura() { const o = new THREE.Group(), c = new THREE.CylinderGeometry(.013, .015, 1.36, 8); c.translate(0, .68 + .16, 0); o.add(malha(c, cor('cabo', 0x7a5530, .7))); const p = new THREE.CylinderGeometry(.030, .105, .30, 14, 3, true); const q = p.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), k = (.15 - y) / .30; q.setXYZ(i, q.getX(i) * (1 + .5 * k), y, q.getZ(i) * (.55 + .1 * sin(i * 7)) + .006 * sin(i * 13) * k); } p.translate(0, .15, 0); p.computeVertexNormals(); o.add(malha(p, cor('palha', 0x9a7b3e, .95))); const a = new THREE.CylinderGeometry(.033, .037, .05, 10); a.translate(0, .295, 0); o.add(malha(a, cor('amarra', 0x4a3420, .9), false)); return o; },
  luneta() { const o = new THREE.Group(), l = cor('latao', 0xa9803a, .32, 1), c = cor('courinho', 0x3a2214, .7); [[.030, .16, 0, c], [.026, .13, .14, l], [.022, .11, .255, l], [.033, .016, -.075, l], [.029, .014, .075, l], [.025, .012, .20, l], [.026, .02, .31, l]].forEach(([r, h, z, m]) => { const g = new THREE.CylinderGeometry(r, r, h, 14); g.rotateX(PI / 2); g.translate(0, 0, z); o.add(malha(g, m)); }); return o; },
  /** corda que passa pelas mãos: passa([[x,y,z]...]) põe os pontos */
  corda() { const o = new THREE.Group(), L = []; for (let i = 0; i < 4; i++) { const g = new THREE.CylinderGeometry(.016, .016, 1, 7, 1, true); g.translate(0, .5, 0); const m = malha(g, cor('corda', 0x8f7a55, .95), i < 2); o.add(m); L.push(m); } o.passa = (P) => { for (let i = 0; i < 4; i++) { const a = P[i], b = P[i + 1]; _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _a.length() || 1e-3; L[i].position.set(...a); L[i].quaternion.setFromUnitVectors(_b.set(0, 1, 0), _a.divideScalar(l)); L[i].scale.set(1, l, 1); } }; return o; },
  martelo() { const o = new THREE.Group(), c = new THREE.CylinderGeometry(.012, .015, .30, 8); c.translate(0, .05, 0); o.add(malha(c, cor('cabo', 0x7a5530, .7))); const h = new THREE.BoxGeometry(.034, .036, .12); h.translate(0, .205, .008); o.add(malha(h, cor('ferro', 0x4b4b4d, .45, 1))); return o; },
  caneca() { const g = new THREE.CylinderGeometry(.045, .050, .11, 14, 1, true), o = new THREE.Group(); o.add(malha(g, cor('caneca', 0x6b4a2b, .75))); const f = new THREE.CircleGeometry(.05, 14); f.rotateX(PI / 2); f.translate(0, -.054, 0); o.add(malha(f, cor('caneca', 0x6b4a2b, .75), false)); const a = new THREE.TorusGeometry(.032, .007, 6, 12, PI); a.rotateZ(-PI / 2); a.translate(.048, 0, 0); o.add(malha(a, cor('caneca', 0x6b4a2b, .75), false)); return o; },
};
/** encaixa uma vara entre dois pontos do corpo: base no primeiro, apontando para o segundo */
const poeVara = (o, x, y, z, dx, dy, dz, giro = 0) => { _a.set(dx, dy, dz).normalize(); _q.setFromUnitVectors(_b.set(0, 1, 0), _a); if (giro) _q.multiply(_p.setFromAxisAngle(_b, giro)); o.quaternion.copy(_q); o.position.set(x, y, z); };

// ---------------------------------------------------------------- jeitos: o que cada um fica fazendo. corpo(e, t, w, j) dobra o tronco; maos(e, t, w, j) leva as mãos
export const inclina = (e, a, w, y = 0) => { const b = e.b, I = e.I; for (const [n, k] of [['spine_01', .34], ['spine_02', .36], ['spine_03', .30]]) { b.gira(I[n], 1, 0, 0, a * k * w); if (y) b.gira(I[n], 0, 1, 0, y * k * w); } };
/** leva a mão com a palma junto: l lado, (x,y,z) meio da palma, dedos d, palma n */
/** perdeu o equilíbrio: o tronco vai para trás, os braços abrem e giram, e ele se recompõe. k: de 0 a 1 no tempo */
export function desequilibra(e, k, f = 1) {
  const b = e.b, I = e.I, w = ss(0, .10, k) * (1 - ss(.66, 1, k)) * f, vai = ss(0, .10, k) * (1 - ss(.24, .56, k)) * f, volta_ = ss(.36, .60, k) * (1 - ss(.70, 1, k)) * f, a = k * 9.5; inclina(e, -.62 * vai + .34 * volta_, 1, .16 * sin(a) * w);
  b.gira(I.upperarm_l, 0, 0, 1, (.95 + .40 * sin(a)) * w); b.gira(I.upperarm_l, 1, 0, 0, -.55 * cos(a) * w); b.gira(I.lowerarm_l, 1, 0, 0, -.35 * w); b.gira(I.upperarm_r, 0, 0, 1, -(.80 + .40 * sin(a + 1.4)) * w); b.gira(I.upperarm_r, 1, 0, 0, -.55 * cos(a + 1.4) * w); b.gira(I.lowerarm_r, 1, 0, 0, -.35 * w); b.gira(I.head, 1, 0, 0, .34 * vai - .12 * volta_);
}
export const pega = (e, l, x, y, z, d, n, w = 1, cot = [l === 'l' ? .9 : -.9, -.55, -.5]) => { const h = e.h[l], L = .075; _a.set(...d).normalize(); _b.set(...n).normalize(); const px = x - _a.x * L - _b.x * .018, py = y - _a.y * L - _b.y * .018, pz = z - _a.z * L - _b.z * .018; e.b.braco(l, px, py, pz, ...cot, w); palma(e.b, h, ...d, ...n, w); };
/** barulhinho do serviço a cada volta do movimento, só para quem está perto */
const ouve = (e, c, g, v) => { const n = floor(c); if (n === e.vez) return; e.vez = n; if (e.d < 15 && e.jw > .7) toca('gente', g, { p: e.cabeca(V3()), ref: 3, v }); };
export const JEITO = {
  nada: {},
  /** atrás do balcão, passando o pano. j.y altura do tampo, j.z distância */
  limpa: { obj: () => COISA.pano(), olha: (e, t) => [-.18 + .10 * sin(t * .5), .42],
    corpo(e, t, w, j) { inclina(e, .20 + .03 * sin(t * 2.2), w, -.05 + .05 * sin(t * 2.2)); dedos(e.b, e.h.r, .18, w); dedos(e.b, e.h.l, .10, w); },
    maos(e, t, w, j) { const a = t * 2.2, lon = ss(-.2, .6, sin(t * .23)), x = -.20 + .13 * cos(a) + .10 * sin(t * .31), z = j.z + .07 * sin(a) - .03 * lon, y = j.y; pega(e, 'r', x, y + .035, z, [.25, -.12, 1], [0, -1, 0], w); pega(e, 'l', .27, y + .018, j.z - .05, [-.35, -.1, 1], [0, -1, 0], w); e.obj.position.set(x + .02, y + .004, z + .02); e.obj.rotation.y = .3 * sin(a) + .5; e.obj.visible = w > .3; } },
  /** amola uma lâmina deitada no balcão */
  afia: { obj: () => COISA.pedra(), passo: (e) => ouve(e, e.t * .5 + .02, 'amola', .8), olha: (e, t) => [-.10, .48],
    corpo(e, t, w, j) { inclina(e, .24, w, .05 * sin(t * 3.1)); dedos(e.b, e.h.r, .62, w, .5); dedos(e.b, e.h.l, .55, w, .5); },
    maos(e, t, w, j) { const c = t * .5 % 1, vai = ss(0, .62, c), s = c < .62 ? 0 : sin((c - .62) / .38 * PI) * .05, x = mi(.10, -.30, c < .62 ? vai : 1 - ss(.62, 1, c)), z = j.z + (j.inc || 0) * x; pega(e, 'r', x, j.y + .055 + s, z - .01, [.35, -.15, 1], [0, -1, -.1], w); pega(e, 'l', .30, j.y + .035, j.z + (j.inc || 0) * .30, [-.75, -.15, .6], [0, -1, .2], w); e.obj.position.set(x, j.y + .028 + s, z + .01); e.obj.rotation.set(0, .5, .06); e.obj.visible = w > .3; } },
  /** arruma a mercadoria: leva coisas de um lado a outro da banca */
  arruma: { olha: (e, t) => [.45 * sin(t * .55), .36],
    corpo(e, t, w, j) { const s = sin(t * .55); inclina(e, .20, w, .30 * s); dedos(e.b, e.h.r, .34, w); dedos(e.b, e.h.l, .34, w); },
    maos(e, t, w, j) { const c = (t * .55 / PI) % 2, s = -cos(c * PI), h = abs(sin(c * PI)) * .14, x = .34 * s, z = j.z + .06 * cos(t * .9); pega(e, 'r', x - .075, j.y + .07 + h, z, [.55, -.3, 1], [.85, -.5, 0], w); pega(e, 'l', x + .075, j.y + .07 + h, z, [-.55, -.3, 1], [-.85, -.5, 0], w); } },
  /** mãos apoiadas no balcão, conversando */
  apoia: { corpo(e, t, w) { inclina(e, .16, w, .03 * sin(t * .7)); dedos(e.b, e.h.r, .08, w); dedos(e.b, e.h.l, .08, w); }, maos(e, t, w, j) { pega(e, 'r', -.29, j.y + .018, j.z - .06, [.30, -.1, 1], [0, -1, 0], w); pega(e, 'l', .29, j.y + .018, j.z - .06, [-.30, -.1, 1], [0, -1, 0], w); } },
  /** varre o convés: as duas mãos no cabo, de um lado para o outro */
  varre: { obj: () => COISA.vassoura(), passo: (e) => ouve(e, e.t * 2.6 / PI + .5, 'varre', .7), olha: () => [0, .55],
    corpo(e, t, w) { const s = sin(t * 2.6); inclina(e, .20, w, .22 * s); dedos(e.b, e.h.r, .86, w, .7); dedos(e.b, e.h.l, .86, w, .7); },
    maos(e, t, w) { const s = sin(t * 2.6), c = cos(t * 2.6), bx = .34 * s, bz = .62 - .05 * abs(s), by = .012 + .05 * max(0, c) * abs(s), tx = -.10 * s + .05, ty = 1.36 * e.kP, tz = .22, dx = tx - bx, dy = ty - by, dz = tz - bz, n = hypot(dx, dy, dz), ux = dx / n, uy = dy / n, uz = dz / n, pt = (k) => [bx + ux * k, by + uy * k, bz + uz * k]; poeVara(e.obj, bx, by, bz, ux, uy, uz, .3 * s); const a = pt(1.30), b = pt(.86); pega(e, 'l', a[0], a[1], a[2], [-1, .15, .25], [0, uz, -uy].map((v, i) => v + [ux, uy, uz][i] * 0), w, [1, -.35, -.3]); pega(e, 'r', b[0], b[1], b[2], [1, .1, .35], [0, uz, -uy], w, [-1, -.5, -.3]); e.obj.visible = w > .3; } },
  /** vigia o horizonte com a luneta; de vez em quando baixa e descansa */
  vigia: { obj: () => COISA.luneta(), olha: (e, t) => [0, -.02],
    corpo(e, t, w) { const k = e.lun = ss(-.35, .15, sin(t * .21)), g = .35 * sin(t * .13); inclina(e, -.03, w, g * k); dedos(e.b, e.h.r, .70, w, .6); dedos(e.b, e.h.l, .62 * k + .15, w * k, .5); },
    maos(e, t, w) { const b = e.b, k = e.lun, P = b.P, i = e.I.head * 3, o = e.I.head * 4; qv(T3, 0, b.G, o, -.032, .085, .11); const x = P[i] + T3[0], y = P[i + 1] + T3[1], z = P[i + 2] + T3[2]; qv(T3b, 0, b.G, o, 0, .02, 1); const [ux, uy, uz] = T3b, bx = mi(-.24, x, k), by = mi(P[i + 1] - .62, y, k), bz = mi(.20, z, k), dx = mi(-.05, ux, k), dy = mi(-.75, uy, k), dz = mi(.66, uz, k), n = hypot(dx, dy, dz); pega(e, 'r', bx + dx / n * .09, by + dy / n * .09, bz + dz / n * .09, [.75, .15, .6], [.55, -.2, -.6], w * mi(.8, 1, k), [-1, -.45 + .2 * k, -.1]); if (k > .02) pega(e, 'l', bx + dx / n * .27, by + dy / n * .27 - .01, bz + dz / n * .27, [-.75, .15, .6], [-.2, 1, -.2], w * k, [1, -.5, .1]); _a.set(dx, dy, dz).normalize(); e.obj.quaternion.setFromUnitVectors(_b.set(0, 0, 1), _a); e.obj.position.set(bx + dx / n * .085, by + dy / n * .085, bz + dz / n * .085); e.obj.visible = w > .3; } },
  /** encostado, braços cruzados */
  cruza: { corpo(e, t, w) { inclina(e, -.04, w, .04 * sin(t * .4)); dedos(e.b, e.h.r, .30, w); dedos(e.b, e.h.l, .35, w); }, maos(e, t, w) { const b = e.b, y = b.P[e.I.spine_03 * 3 + 1] + .015 + .006 * sin(t * 1.4), z = .20 + .02 * (e.alt - 1.7); pega(e, 'r', .13, y - .01, z, [1, .10, .12], [0, -.25, -1], w, [-1, -.55, .25]); pega(e, 'l', -.13, y + .035, z + .045, [-1, .02, .10], [0, -.25, -1], w, [1, -.55, .25]); } },
  /** de joelhos, com as mãos presas à frente (j.cabeca: 0 baixa … 1 erguida) */
  joelho: { senta: true, olha: (e, t, j) => [.06 * sin(t * .5), .42 - .42 * ((j && j.cabeca) || 0)],
    corpo(e, t, w) { const b = e.b; for (const l of ['l', 'r']) { b.solta(b.osso('thigh_' + l), w); b.solta(b.osso('calf_' + l), w); b.solta(b.osso('foot_' + l), w); } b.Lp[1] = mi(b.Lp[1], .47 - b.T.H[e.I.pelvis * 3 + 1], w); b.Lp[2] = mi(b.Lp[2], -.06, w); inclina(e, .26 + .025 * sin(t * 1.5), w, .035 * sin(t * .43)); dedos(e.b, e.h.r, .62, w); dedos(e.b, e.h.l, .60, w); },
    maos(e, t, w) { const b = e.b; if (w > .4) for (const [l, s] of [['l', 1], ['r', -1]]) { perna(b, l, s * .135, .075, -.44, s * .22, -.6, 1); const [, , f, bl] = b.PE[l], a = 1.36; b.G[f * 4] = sin(a); b.G[f * 4 + 1] = b.G[f * 4 + 2] = 0; b.G[f * 4 + 3] = cos(a); b.refaz([bl]); } const P = b.P, y = P[e.I.pelvis * 3 + 1] + .07, z = P[e.I.pelvis * 3 + 2] + .31 + .006 * sin(t * 1.5); pega(e, 'r', -.030, y, z, [.30, -.52, 1], [1, .1, .1], w, [-1, -.35, -.35]); pega(e, 'l', .030, y + .015, z + .02, [-.30, -.52, 1], [-1, .1, .1], w, [1, -.35, -.35]); } },
  /** lê o livro aberto que segura nas duas mãos (j.cabeca: 1 = olha para cima; j.vazio: as mãos ficam assim, mas sem o livro) */
  le: { obj: () => { const g = new THREE.Group(), l = livroAberto(); l.rotation.y = PI; g.add(l); return g; }, olha: (e, t, j) => [.10 * sin(t * .7), .50 - .42 * ((j && j.cabeca) || 0)],
    corpo(e, t, w) { inclina(e, .07 + .012 * sin(t * 1.3), w, .03 * sin(t * .3)); dedos(e.b, e.h.r, .32, w); dedos(e.b, e.h.l, .32, w); },
    maos(e, t, w, j) { const y = 1.115 + .004 * sin(t * 1.3), z = .335; pega(e, 'r', -.175, y, z - .02, [.45, .10, 1], [0, 1, -.1], w, [-1, -.6, -.2]); pega(e, 'l', .175, y, z - .02, [-.45, .10, 1], [0, 1, -.1], w, [1, -.6, -.2]); e.obj.position.set(0, y + .035, z + .03); e.obj.rotation.set(-.42, 0, 0); e.obj.visible = w > .3 && !(j && j.vazio); } },
  /** puxa os braços de um sarilho: eixo de lado, a j.y do chão e j.z à frente; e.giro diz quanto ele já rodou */
  manivela: { olha: (e, t) => [0, .10 + .12 * sin(t * 3.4)],
    corpo(e, t, w) { const p = t * .62 % 1, d = ss(0, .72, p) * (1 - ss(.78, 1, p)); inclina(e, .10 + .46 * d, w, 0); b2(e, .10 * d, w); dedos(e.b, e.h.r, .9, w, .7); dedos(e.b, e.h.l, .9, w, .7); e.puxando = p < .72; },
    maos(e, t, w, j) { const p = t * .62 % 1, a = mi(1.18, -.42, ss(0, .72, p) * (1 - ss(.76, 1, p))), r = .62 + .05 * (p > .74 ? sin((p - .74) / .26 * PI) : 0), y = j.y + r * sin(a), z = j.z - r * cos(a) + (p > .74 ? -.10 * sin((p - .74) / .26 * PI) : 0); pega(e, 'r', -.15, y, z, [.95, .1, .3], [0, -cos(a), -sin(a)], w, [-1, -.5, -.3]); pega(e, 'l', .15, y, z, [-.95, .1, .3], [0, -cos(a), -sin(a)], w, [1, -.5, -.3]); } },
  /** o Capitão parado: pés afastados, a mão esquerda no cinto. j.aponta: 0..1 levanta o braço direito para j.para = [x, y, z] */
  capitao: { corpo(e, t, w) { const b = e.b; b.gira(b.osso('thigh_l'), 0, 0, 1, .075 * w); b.gira(b.osso('thigh_r'), 0, 0, 1, -.075 * w); inclina(e, -.03 + .012 * sin(t * 1.2), w, .05 * sin(t * .27)); dedos(e.b, e.h.l, .55, w); dedos(e.b, e.h.r, .42, w); },
    maos(e, t, w, j) { const k = e.alt / 1.74, r = .008 * sin(t * 1.2); pega(e, 'l', .205 * k, 1.045 * k + r, .115 * k, [-.75, -.25, .5], [-.3, -.2, -1], w, [1, -.15, -.5]); const a = e.apo = (e.apo || 0) + ((j.aponta || 0) - (e.apo || 0)) * .08; if (a > .02) { const [x, y, z] = j.para || [-.30, 1.42, .62]; pega(e, 'r', mi(-.26 * k, x * k, a), mi(.92 * k, y * k, a), mi(.06, z * k, a), [mi(-.1, x, a), mi(-1, .06, a), mi(.2, z * 1.6, a)], [mi(1, .2, a), -.9 * a, 0], w * a, [-1, -.6, -.2]); } } },
  /** sentado num barril ou caixote (j.y = altura do assento), pé no chão, cachimbo ou caneca na mão */
  senta: { senta: true, olha: (e, t) => [.5 * sin(t * .17), .05],
    corpo(e, t, w, j) { const b = e.b; for (const l of ['l', 'r']) { b.solta(b.osso('thigh_' + l), w); b.solta(b.osso('calf_' + l), w); b.solta(b.osso('foot_' + l), w); } b.Lp[1] = mi(b.Lp[1], j.y + .085 - b.T.H[e.I.pelvis * 3 + 1], w); b.Lp[2] = mi(b.Lp[2], -.02, w); inclina(e, .13 + .02 * sin(t * .8), w, .05 * sin(t * .33)); dedos(e.b, e.h.l, .28, w); dedos(e.b, e.h.r, .55, w, .6); },
    maos(e, t, w, j) { const b = e.b, P = b.P; if (w > .4) for (const [l, s] of [['l', 1], ['r', -1]]) perna(b, l, s * .15, b.T.H[e.I['foot_' + l] * 3 + 1], j.pe ?? .42, s * .22, .9, 1); const kx = P[b.osso('calf_l') * 3], ky = P[b.osso('calf_l') * 3 + 1], kz = P[b.osso('calf_l') * 3 + 2], i = e.I.head * 3, o = e.I.head * 4, f = e.fuma = j.quieto ? 0 : ss(.55, .9, sin(t * .37)); pega(e, 'l', kx - .01, ky + .085, kz - .07, [-.2, -.35, 1], [0, -1, -.2], w); qv(T3, 0, b.G, o, .055, -.005, .175); const x = mi(-kx + .02, P[i] + T3[0], f), y = mi(ky + .085, P[i + 1] + T3[1] - .02, f), z = mi(kz - .10, P[i + 2] + T3[2], f); pega(e, 'r', x, y, z, mi3([.2, -.35, 1], [.75, .75, -.1], f), mi3([0, -1, -.2], [.4, .0, -1], f), w, [-1, -.7, .2]); } },
  /** esfrega o canhão com um pano */
  esfrega: { obj: () => COISA.pano(0x7d6a50), olha: (e, t) => [-.15, .38],
    corpo(e, t, w) { inclina(e, .26, w, .12 * sin(t * 1.9)); dedos(e.b, e.h.r, .25, w); dedos(e.b, e.h.l, .15, w); },
    maos(e, t, w, j) { const x = -.10 + .22 * sin(t * 1.9), z = j.z + .03 * cos(t * 3.8); pega(e, 'r', x, j.y + .03, z, [.2, -.35, 1], [0, -1, .25], w); pega(e, 'l', .32, j.y + .02, j.z - .03, [-.25, -.35, 1], [0, -1, .25], w); e.obj.position.set(x, j.y + .004, z); e.obj.visible = w > .3; } },
  /** martela uma tábua ou o casco */
  martela: { obj: () => COISA.martelo(), olha: () => [-.12, .30],
    corpo(e, t, w) { const c = t * 1.5 % 1, b = c < .55 ? ss(0, .55, c) : 1 - ss(.55, .68, c); inclina(e, .20 - .10 * b, w, -.10 * b); dedos(e.b, e.h.r, .92, w, .8); dedos(e.b, e.h.l, .30, w); },
    maos(e, t, w, j) { const c = t * 1.5 % 1, b = c < .55 ? ss(0, .55, c) : 1 - ss(.55, .68, c), y = j.y + .10 + .26 * b, z = j.z - .10 - .10 * b, x = -.14, an = mi(1.5, .35, b); pega(e, 'r', x, y, z, [.55, .1, .55], [1, 0, -.35], w, [-1, -.5, -.4]); pega(e, 'l', .14, j.y + .01, j.z - .02, [-.5, -.05, 1], [0, -.6, 1], w); poeVara(e.obj, x + .01, y - .02, z + .02, 0, cos(an), sin(an)); e.obj.visible = w > .3; if (e.batida !== (t * 1.5 | 0) && c > .66) { e.batida = t * 1.5 | 0; if (e.d < 22 && j.som !== false) e.bate && e.bate(); } } },
  /** puxa uma corda do mastro */
  puxa: { clipe: 'puxa', obj: () => COISA.corda(), tempo: (e) => e.t * .9, corpo(e, t, w) { dedos(e.b, e.h.r, .9, w, .7); dedos(e.b, e.h.l, .9, w, .7); },
    maos(e, t, w) { const P = e.b.P, r = e.h.r.i * 3, l = e.h.l.i * 3; _c.set(P[r] + .02, P[r + 1], P[r + 2] + .06); _d.set(P[l] - .02, P[l + 1], P[l + 2] + .06); const [hi, lo] = _c.y > _d.y ? [_c, _d] : [_d, _c]; e.obj.passa([[.15, 7.5, 1.5], hi.toArray(), lo.toArray(), [.12, .03, .62], [-.25, .02, .80]]); e.obj.visible = w > .3; } },
  /** debruçado na borda do navio, olhando o mar */
  borda: { olha: (e, t) => [.5 * sin(t * .19), .10], corpo(e, t, w) { inclina(e, .34, w, .04 * sin(t * .3)); dedos(e.b, e.h.r, .30, w); dedos(e.b, e.h.l, .30, w); }, maos(e, t, w, j) { const y = (j.y ?? 1.06) + .02, z = (j.z ?? .50) + .02; pega(e, 'r', -.17, y, z, [.75, -.08, .65], [0, -1, 0], w, [-1, -.25, -.25]); pega(e, 'l', .19, y, z - .01, [-.75, -.08, .65], [0, -1, 0], w, [1, -.25, -.25]); } },
  /** segura o leme: as mãos pegam os punhos da roda e trocam de punho quando ela gira; y, z = centro da roda */
  leme: { olha: (e, t) => [.3 * sin(t * .23), -.02], corpo(e, t, w) { inclina(e, .10, w, 0); dedos(e.b, e.h.r, .85, w, .7); dedos(e.b, e.h.l, .85, w, .7); },
    maos(e, t, w, j) { const g = NAVIO.leme * 4.2, S = PI / 4, M = e.lm || (e.lm = { r: null, l: null }), dt = min(.1, max(0, t - (e.lmT ?? t))); e.lmT = t; for (const [l, A] of [['r', PI * .72], ['l', PI * .28]]) { const a = Math.round((A - g) / S) * S + g, m = M[l] = M[l] === null || abs(a - M[l]) > 1.2 ? a : M[l] + (a - M[l]) * min(1, dt * 9), s = sin(m), c = cos(m), q = l === 'r' ? 1 : -1; pega(e, l, c * .71, (j.y ?? .92) + s * .71, (j.z ?? .55) - .02 - .10 * min(1, abs(a - M[l]) * 2), [0, 0, 1], [s * q, -c * q, 0], w); } } },
};
const b2 = (e, a, w) => { e.b.Lp[1] -= a * w; };
const mi3 = (a, b, k) => [mi(a[0], b[0], k), mi(a[1], b[1], k), mi(a[2], b[2], k)];

// ---------------------------------------------------------------- a cada quadro
const _i = new THREE.Matrix4(), _e = V3(), _w = V3(), _prumo = new THREE.Quaternion(), _um = new THREE.Quaternion(), _y = new THREE.Quaternion(), CIMA = V3(0, 1, 0); let paiAnt = null;
export function atualizaPovo(dt, joga = true) {
  paiAnt = null; for (const g of PESSOAS) { if (g.cidadao || (g.lugar && g.lugar !== LUGAR.aqui)) continue; if (g.pai !== paiAnt) { paiAnt = g.pai; _i.copy(g.pai.matrixWorld).invert(); _e.set(JOG.p.x, JOG.p.y + 1.6, JOG.p.z).applyMatrix4(_i); if (g.onde === 'navio') { _w.copy(CIMA).transformDirection(_i); _prumo.setFromUnitVectors(CIMA, _w); _prumo.slerp(_um, .3); } } g.lugarMundo(_w); g.passo(dt, _e, _w.distanceTo(camera.position)); if (g.onde === 'navio') g.b.g.quaternion.copy(_prumo).multiply(_y.setFromAxisAngle(CIMA, g.dir)); /* no balanço, a pessoa fica quase a prumo */
    if (JOG.modo === 'chao' && g.d < 1.6 && abs(_e.y - 1.6 - g.p.y) < 1.4) { const dx = JOG.p.x - _w.x, dz = JOG.p.z - _w.z, d = hypot(dx, dz) || .01; if (d < .52) { const k = (.52 - d) * min(1, dt * 14) / d; JOG.p.x += dx * k; JOG.p.z += dz * k; } } }
}
/** tira todas as pessoas de um grupo (a tripulação, quando o navio muda) */
export function tiraPovo(pai) { for (const g of [...PESSOAS]) if (!pai || g.pai === pai) g.tira(); }
/** quem está sob este ponto da tela (o toque do dedo ou o centro da mira): { g, d } ou null */
export function pessoaEm(x, y, folga = 46) { let m = null, mv = 1e9; for (const g of PESSOAS) { if ((g.cidadao && !g.tem) || (g.lugar && g.lugar !== LUGAR.aqui)) continue; g.lugarMundo(_w); const d = _w.distanceTo(camera.position); if (d > 30) continue; _c.copy(_w); _c.y += g.alt * .55; _c.project(camera); if (_c.z > 1) continue; const px = (_c.x * .5 + .5) * innerWidth, py = (.5 - _c.y * .5) * innerHeight, h = innerHeight / (2 * Math.tan(camera.fov * PI / 360) * d), fx = max(0, abs(x - px) - h * .30), fy = max(0, abs(y - py) - h * g.alt * .55), f = hypot(fx, fy); if (f < folga && f * 9 + d < mv) { mv = f * 9 + d; m = { g, d: hypot(_w.x - JOG.p.x, _w.y - JOG.p.y, _w.z - JOG.p.z) }; } } return m; }
