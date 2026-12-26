// Construções de missão: fortes e criptas nas ilhas. Os arquivos só são baixados quando a ilha delas está por perto.
// Cada construção tem partes (fora, dentro, torre...), peças que se mexem (grade, portas) e uma malha que diz quanta luz do céu chega em cada canto.
import { GeoUtil } from 'extras';
import { THREE, U, V3, Q, camera, conjunto, imagem, pixels, modelo, sombreia } from './nucleo.js';
import { prepara, materialArranjo, matriz } from './objetos.js';
import { LUGAR, leitor, COVA, morro } from './mundo.js';
import { SECO } from './agua.js';
import { CENA } from './cena.js';
import { corpoDe, geoMundo, poeMovel, tiraMovel } from './fisica.js';
import { OLHO } from './pos.js';
import { SALAS } from './salas.js';
import { JOG } from './jogador.js';
const { sin, cos, min, max, abs, hypot, floor } = Math, LEVE = Q.nome === 'leve', NQ = Math.max(0, ['leve', 'media', 'alta', 'ultra'].indexOf(Q.nome)), CAM = ['muro', 'cantaria', 'patio', 'laje', 'tijolo', 'reboco', 'madeira', 'ferro', 'relevo', 'relevo2'];
/** piso da cripta em cada lugar (medidas dela): a passagem aberta, a escada, o salão, o corredor e a câmara */
const pisoCripta = (x, z, on) => { if (z > -.7 && z < 8.4 && abs(x) < 3.05) return 3.38; if (!on || z > .3) return null; const a = abs(x); if (z > -9.9) return a < 2.7 ? (z > -2.2 ? 3.38 : max(-.02, 3.35 + (z + 2.2) * .4595)) : null; if (z > -22.7) return a < 7.6 ? -.02 : null; if (z > -36.4) return a < 3 ? (z > -30.4 ? -.02 : min(2.78, (-30.4 - z) * .5833 - .04)) : null; return hypot(x, z + 42.6) < 7.6 ? 2.78 : null; };
/** i: ilha; x, z, ry: lugar e para onde olha a frente; y: altura do piso (quando não vem do terreno); luz: malha de claridade; meio: [x, z, meia largura, meio comprimento, altura]; cabe(x, z, m): onde não nasce mato (medidas dela);
 * salas: [nome, x0, x1, z0, z1, y0, y1]; furos: contornos abertos no terreno; piso(x, z, on): construção enterrada */
export const FICHAS = {
  forte: { i: 5, x: 24, z: 2, ry: 2.95, sobe: .92, cal: true, meio: [0, 0, 17, 15, 12], luz: { de: [-19.5, -.5, -17.5], n: [78, 26, 70], passo: .5, cols: 16 }, raio: 27, mundo: ['fora', 'dentro'],
    cabe: (x, z, m = 0) => (abs(x) < 18.2 + m && abs(z) < 16.2 + m) || hypot(x + 13.6, z + 11.6) < 6.2 + m || (abs(x) < 2.8 + m && z > 0 && z < 26 + m) || (x > 16 && x < 23.5 + m && abs(z + 6.2) < 2.4 + m),
    salas: [['celas', 11.1, 15.9, -8.2, 8.2, 0, 4.4], ['guarda', 3.4, 10, 9.3, 13.5, 0, 4.2], ['passagem', -1.9, 1.9, 8.6, 15, 0, 4], ['sarilho', -8.6, -2.7, 9.3, 13.5, 0, 4.2], ['armazem', -15.9, -11.1, -6.4, 8.2, 0, 4.4]], rodas: [['paiol', -13.6, -11.6, 3.05, 0, 4.4], ['comandante', -13.6, -11.6, 3.15, 4.9, 9.4]] },
  cripta: { i: 3, x: -88, z: 2, y: .5, ry: Math.PI, luz: { de: [-7.5, -1, -50], n: [30, 28, 126], passo: .5, cols: 14 }, raio: 34, meio: [0, -18, 6, 31, 11], mundo: ['fora', 'dentro', 'capa'],
    cabe: (x, z, m = 0) => (abs(x) < 4.6 + m && z > -2.6 - m && z < 14.6 + m) || hypot(x, z + 42.6) < 2.9 + m || (z > 14 && z < 25 && abs(x - .7 * sin(z * .55)) < 2.3 + .5 * sin(z * 1.7) + m * .8), furos: [[[-3.05, -.7], [3.05, -.7], [3.05, 8.4], [-3.05, 8.4]], Array.from({ length: 16 }, (_, k) => [1.86 * cos(k * Math.PI / 8), -42.6 + 1.86 * sin(k * Math.PI / 8)])], piso: pisoCripta,
    salas: [['escada', -1.7, 1.7, -10, -.5, -.3, 7.6], ['salao', -6.8, 6.8, -22.4, -10, -.5, 6.9], ['corredor', -2, 2, -36.5, -22.4, -.5, 8.4]], rodas: [['camara', 0, -42.6, 6.9, 2.3, 21]] },
  farol9: { i: 1, x: 0, z: 0, y: 0, ry: .66323, alto: 58, raso: 45, modo: 2, luz: { de: [-24, 49, -24], n: [48, 28, 68], passo: 1, cols: 16 }, raio: 48, meio: [0, 8, 21, 34, 82], mundo: ['anel', 'ilha', 'torre', 'portal', 'tunel', 'trilha'],
    cabe: (x, z, m = 0) => hypot(x, z) < 23 + m || (abs(x) < 5.5 + m && z > 17 && z < 47 + m) || (x > -46.5 - m && x < -36.5 + m && abs(z - 48.4 - (x + 41.4) * .256) < 1.9 + m),
    furos: [Object.assign([[-4.4, 36.3], [4.4, 36.3], [4.4, 41.95], [-4.4, 41.95]], { rocha: true }), Object.assign([[-4.0, 41.9], [4.0, 41.9], [4.0, 43.6], [-4.0, 43.6]], { rocha: true, y: [62.6, 90] }), Object.assign([[-4.2, 43.5], [4.2, 43.5], [4.6, 47.4], [-4.6, 47.4]], { rocha: true, y: [61.6, 90] }), Object.assign([[-1.75, 26], [1.75, 26], [1.75, 36.4], [-1.75, 36.4]], { rocha: true, y: [57, 69.2] }), Object.assign([[-3.1, 17], [3.1, 17], [3.1, 26.2], [-3.1, 26.2]], { rocha: true, y: [56.6, 62.2] })],
    piso: (x, z, on) => { const a = abs(x); if (z > 36.7 && z < 43.6 && a < 4.1) return 64.58 - .28 * max(0, Math.ceil((z - 42.4) / .4 - .02)); if (!on || z < 17.4 || z > 38.3) return null; if (z > 34.5) return a < 1.8 ? 64.58 : null; if (z > 26) return a < 1.8 ? 57.58 + (z - 26) * .8235 : null; return a < 3.2 ? 57.58 : null; },
    salas: [['tunel', -1.6, 1.6, 26, 37.4, 57.3, 69.2], ['vestibulo', -3.1, 3.1, 17.7, 26, 57.3, 62], ['atrio', -2.2, 2.2, 14.6, 17.7, 57.3, 62.4]], rodas: [['torre', 0, -10.4, 2.6, 52, 67.4], ['lanterna', 0, -10.4, 4.5, 67.4, 74]] },
};
const DA = {}; for (const n in FICHAS) DA[FICHAS[n].i] = n;
export const nomeDaObra = (i) => DA[i];
/** aqui: a construção da ilha em uso; onde: sala em que a câmera está; dentro: 0..1 (som); escuro: 0..1 (olho) */
export const OBRA = { aqui: null, onde: '', dentro: 0, escuro: 0, usa: false };
/** quem mobília cada construção (cada arquivo se inscreve aqui): nome -> (obra) => {} */
export const MONTA = {};
const _v = V3(), _c = V3(), PRONTO = new Map(); let mat = null, folhas = null;
/** paredes de fora: a cal velha ainda cobre pedaços da pedra (o número da camada .25 marca essas paredes) */
const REBOCO = `if(vCam.x>.1&&vCam.x<.4){ vec2 pc=vec2(vMundo.x+vMundo.z*.93,vMundo.y*1.25); float ra=texture2D(uRuido,pc*.052).r*.62+texture2D(uRuido,pc*.19+.3).g*.27+texture2D(uRuido,pc*.83).r*.11; float rb=smoothstep(.515,.545,ra+.05*smoothstep(1.,5.,vMundo.y)); if(rb>0.){ vec4 rc=texture(tOc,vec3(vUvO*.86+.37,5.)); vec3 rn=texture(tOn,vec3(vUvO*.86+.37,5.)).rgb; float bo=smoothstep(.505,.53,ra)*(1.-smoothstep(.53,.58,ra)); diffuseColor.rgb=mix(diffuseColor.rgb,rc.rgb*vec3(1.16,1.08,.93)*(1.-.30*bo),rb); obN=mix(obN,rn,rb); } else diffuseColor.rgb*=1.-.28*smoothstep(.47,.515,ra); }`;
/** na câmara da cripta, a lente joga um mapa de luz nos tijolos do teto */
const MAPA_LUZ = `if(uMapaL.x>0.){ vec3 pl=(uPoraoM*vec4(vMundo,1.)).xyz; vec2 dl=pl.xz-vec2(0.,-42.6); if(pl.y>5.7&&dot(dl,dl)<41.){ vec2 tr=(texture2D(uRuido,dl*.09+uT*.017).rg-.5)*.0055; float rl=min(length(dl)/6.2,1.); vec2 du=normalize(dl+1e-5)*asin(rl)*.31831; vec3 ml=texture2D(tMapaL,vec2(.5+du.x,.5-du.y)+tr).rgb*smoothstep(.243,.262,rl); float on=smoothstep(-.02,.16,uMapaL.x*1.25-rl+(texture2D(uRuido,dl*.05).b-.5)*.18), ch=.82+.36*texture2D(uRuido,dl*.21+vec2(uT*.05,-uT*.035)).r; float nn=uMapaL.y*(.86+.14*sin(uT*7.+rl*9.)); vec3 al=mix(vec3(.13),diffuseColor.rgb,.55)*1.8; totalEmissiveRadiance+=al*uMapaL.z*ch*(on*(vec3(1.,.60,.24)*(.045+3.4*ml.r)+vec3(1.35,.50,.09)*ml.g*4.4)+vec3(2.3,1.05,.30)*ml.b*nn*3.6)*smoothstep(5.7,6.5,pl.y); } }`;
async function material() { if (mat) return mat; if (!folhas) folhas = (async () => { const l = LEVE ? 256 : min(1024, Q.tex), L = CAM.map((_, i) => 'forte0' + i), [c, n] = await Promise.all([conjunto(L.map((x) => x + '_c.webp'), true, l), conjunto(L.map((x) => x + '_n.webp'), false, l)]); mat = materialArranjo('obra', c, n, { rugMin: .22, extraF: { cor: REBOCO + MAPA_LUZ, nor: '' } }); const antes = mat.onBeforeCompile; mat.onBeforeCompile = (q) => { antes(q); q.fragmentShader = 'uniform sampler2D tMapaL; uniform vec4 uMapaL;\n' + q.fragmentShader; }; if (!U.tMapaL.value) { const v = new THREE.DataTexture(new Uint8Array(4), 1, 1); v.needsUpdate = true; U.tMapaL.value = v; } return mat; })().catch((e) => { folhas = null; throw e; }); return folhas; }
function malhaDeLuz(im, { n: [nx, ny, nz], cols }) {
  const lin = Math.ceil(nz / cols), w = nx * cols, h = ny * lin * 2, px = pixels(im, w, h), v = new Uint8Array(nx * ny * nz * 4); let o = 0; for (let z = 0; z < nz; z++) { const X = (z % cols) * nx, Y = floor(z / cols) * ny; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, o += 4) { const a = ((Y + y) * w + X + x) * 4, b = a + ny * lin * w * 4; v[o] = px[a]; v[o + 1] = px[a + 1]; v[o + 2] = px[a + 2]; v[o + 3] = px[b]; } }
  const t = new THREE.Data3DTexture(v, nx, ny, nz); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.needsUpdate = true; t.userData.v = v; return t;
}
/** baixa e prepara a construção (uma vez só); devolve as peças dela */
export function carregaObra(nome) {
  if (PRONTO.has(nome)) return PRONTO.get(nome).p; const d = { P: {}, luz: null, pronta: false }; d.p = (async () => {
    const F = FICHAS[nome], [m, im] = await Promise.all([modelo(nome), imagem(nome + '_luz.webp'), material()]); d.luz = malhaDeLuz(im, F.luz); const J = {}; m.scene.updateMatrixWorld(true);
    m.scene.traverse((o) => { if (!o.isMesh) return; const [p, c, l] = (o.name.indexOf('|') < 0 ? o.parent.name : o.name).split('|'), q = d.P[p] = d.P[p] || { g: [], col: null }; if (c === 'col') { q.col = { geometry: o.geometry, matrixWorld: o.matrixWorld.clone() }; return; } const k = p + '|' + l; (J[k] = J[k] || []).push(prepara(o, F.cal && c === 'muro' && /^(fora|torre)/.test(p) ? .25 : CAM.indexOf(c), c === 'ferro' ? .5 : 0)); });
    for (const k in J) { const [p, l] = k.split('|'); d.P[p].g[+l] = J[k].length > 1 ? GeoUtil.mergeGeometries(J[k]) : J[k][0]; d.P[p].g[+l].userData.molde = true; d.P[p].g[+l].computeBoundingSphere(); } d.pronta = true; return d; })().catch((e) => { PRONTO.delete(nome); throw e; });
  PRONTO.set(nome, d); return d.p;
}
/** contornos (nas medidas da ilha) onde o terreno da ilha i precisa ser aberto */
export function furosDe(i) { const F = FICHAS[DA[i]]; if (!F || !F.furos) return null; const c = cos(F.ry), s = sin(F.ry); return F.furos.map((P) => Object.assign(P.map(([x, z]) => [F.x + x * c + z * s, F.z - x * s + z * c]), { rocha: P.rocha, y: P.y && P.y.map((h) => h + (F.y || 0)) })); }
/** este ponto da ilha i (medidas da ilha) cai em cima de uma construção? m = folga */
export function naObra(i, x, z, m = 0) { const n = DA[i]; if (!n) return false; const F = FICHAS[n], c = cos(F.ry), s = sin(F.ry), a = x - F.x, b = z - F.z; return F.cabe(a * c - b * s, a * s + b * c, m); }
class Obra {
  constructor(nome, l) {
    const F = this.F = FICHAS[nome], ch = leitor(l.mapa).chao; this.nome = nome; this.l = l; this.D = PRONTO.get(nome); let y = -99; const [mx, mz, hx, hz] = F.meio; if (F.y === undefined) for (let a = -hx; a <= hx; a += 2) for (let b = -hz; b <= hz; b += 2) { const p = this.solo(mx + a, mz + b); y = max(y, ch(p[0], p[1])); }
    this.y = F.y ?? y + F.sobe; this.agua = null; { const p = this.solo(mx, mz); this.centro = V3(p[0], this.y + (F.alto ?? 3), p[1]); } this.M = matriz(F.x, this.y, F.z, F.ry); this.inv = this.M.clone().invert(); this.deFora = [...l.g.children]; this.g = new THREE.Group(); this.g.name = 'obra_' + nome; this.g.applyMatrix4(this.M); this.g.updateMatrixWorld(true); l.g.add(this.g); this.limpa = []; this.partes = {}; this.moveis = {}; this.dentro = []; this.dc = 0; for (const p of F.mundo) this.liga(p);
  }
  solo(x, z) { const F = this.F, c = cos(F.ry), s = sin(F.ry); return [F.x + x * c + z * s, F.z - x * s + z * c]; }
  /** ponto da construção no lugar da ilha, e um giro dela */
  em(x, y, z, o = V3()) { return o.set(x, y, z).applyMatrix4(this.M); } giro(a = 0) { return this.F.ry + a; } daqui(p, o = _v) { return o.copy(p).applyMatrix4(this.inv); }
  /** põe uma parte fixa: malha de perto, de longe e a batida dela */
  liga(p) {
    if (this.partes[p]) return; const q = this.D.P[p]; if (!q) return; const r = this.partes[p] = { m: [], corpo: null }; q.g.forEach((g, i) => { if (!g) return; const m = new THREE.Mesh(g, mat); m.name = 'obra_' + p + (i ? '_longe' : ''); m.matrixAutoUpdate = false; if (p === 'capa') { sombreia(m, true, true, true, false); m.layers.disable(0); } else if (i) sombreia(m, false, p !== 'dentro', p !== 'dentro'); else sombreia(m, true, !q.g[1], false); this.g.add(m); r.m[i] = m; }); this.g.updateMatrixWorld(true);
    if (q.col) { const m = new THREE.Mesh(q.col.geometry); m.matrixAutoUpdate = false; m.matrixWorld.copy(this.M).multiply(q.col.matrixWorld); const g = geoMundo(m); g.setAttribute('tipo', new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count).fill(1), 1)); r.corpo = corpoDe(g); this.l.solidos.push(r.corpo); } this.dc = -1;
  }
  desliga(p) { const r = this.partes[p]; if (!r) return; for (const m of r.m) if (m) m.removeFromParent(); if (r.corpo) { const i = this.l.solidos.indexOf(r.corpo); if (i >= 0) this.l.solidos.splice(i, 1); r.corpo.geo.dispose(); } delete this.partes[p]; }
  /** põe uma peça que se mexe: id, malha p, lugar da dobradiça e giro. Muda-se o.rotation / o.position e chama-se arruma(id) */
  movel(id, p, x, y, z, ry = 0, bate = true) {
    const q = this.D.P[p], o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = ry; const m = new THREE.Mesh(q.g[0], mat); sombreia(m, true, true, false); o.add(m); this.g.add(o); o.updateMatrixWorld(true); const r = this.moveis[id] = { o, m, corpo: null }; if (bate && q.col) { const t = new THREE.Mesh(q.col.geometry); t.matrixAutoUpdate = false; t.matrixWorld.copy(q.col.matrixWorld); const g = geoMundo(t), c = corpoDe(g); g.computeBoundingSphere(); r.corpo = poeMovel({ nome: 'obra_' + id, geo: g, bvh: c.bvh, obj: o, raio: g.boundingSphere.radius + g.boundingSphere.center.length() }); r.corpo.ligado = this.l === LUGAR.aqui; } return r;
  }
  tiraPeca(id) { const r = this.moveis[id]; if (!r) return; r.o.removeFromParent(); if (r.corpo) tiraMovel(r.corpo); delete this.moveis[id]; }
  sala(x, y, z) { for (const s of this.F.salas) if (x > s[1] && x < s[2] && z > s[3] && z < s[4] && y > s[5] && y < s[6]) return s[0]; for (const s of this.F.rodas || []) if (hypot(x - s[1], z - s[2]) < s[3] && y > s[4] && y < s[5]) return s[0]; return ''; }
  /** quanto do céu chega neste ponto (0..1.25) */
  claridade(x, y, z) { const t = this.D.luz, L = this.F.luz, [nx, ny, nz] = L.n, i = floor((x - L.de[0]) / L.passo), j = floor((y - L.de[1]) / L.passo), k = floor((z - L.de[2]) / L.passo); if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return 1; const q = t.userData.v[((k * ny + j) * nx + i) * 4 + 3] / 255; return q * q * 1.25; }
  /** o ponto (medidas dela) está lá dentro, debaixo do terreno? */
  enterrado(x, y, z) { const F = this.F; if (!F.piso || z > (F.raso ?? 9) || F.piso(x, z, true) === null) return false; const p = this.solo(x, z); return y < morro(p[0], p[1]) - this.y - .9; }
  tira() { if (this.fim) this.fim(); for (const f of this.limpa) f(); this.limpa.length = 0; for (const p in this.partes) this.desliga(p); for (const k in this.moveis) this.tiraPeca(k); this.g.removeFromParent(); }
}
/** monta a construção desta ilha, se ela tiver uma e os arquivos já estiverem aqui */
export function poeObra(l) { const n = DA[l.i]; if (!n || !PRONTO.has(n) || !PRONTO.get(n).pronta) return null; const o = l.obra = new Obra(n, l); (l.limpos || (l.limpos = [])).push((x, z) => naObra(l.i, x, z)); if (MONTA[n]) MONTA[n](o); return o; }
export function tiraObra(l) { if (!l.obra) return; if (OBRA.aqui === l.obra) OBRA.aqui = null; l.obra.tira(); l.obra = null; }
const PERTO = [58, 90, 130, 180][NQ], SALA = [30, 48, 70, 90][NQ];
/** a cada quadro: o que se desenha, e a claridade de dentro (que divide a mesma malha com as salas do navio: vale a de quem está mais perto) */
export function atualizaObra(dt) {
  const l = LUGAR.aqui, o = l && l.obra; if (OBRA.aqui !== o) { const a = OBRA.aqui; if (a && OBRA.usa && a.l && a.l.obra === a) { if (a.larga) a.larga(); if (a.saiu) a.saiu(); } for (const k in (OBRA.aqui || {}).moveis || {}) { const c = OBRA.aqui.moveis[k].corpo; if (c) c.ligado = false; } OBRA.aqui = o || null; if (o) for (const k in o.moveis) if (o.moveis[k].corpo) o.moveis[k].corpo.ligado = true;
    COVA.on = false; if (o && o.F.piso) { const F = o.F, c = cos(F.ry), s = sin(F.ry); COVA.f = (x, z, on) => { const a = x - F.x, b = z - F.z, h = F.piso(a * c - b * s, a * s + b * c, on); return h === null ? null : h + o.y; }; COVA.ve = (x, y, z) => { const q = o.daqui(_c.set(x, y, z), _c); COVA.on = o.enterrado(q.x, q.y, q.z); }; SECO.g = (x, y, z) => { const a = x - F.x, b = z - F.z, u = a * c - b * s, w = a * s + b * c; if (!o.enterrado(u, y - o.y, w)) return null; const h = o.agua ? o.agua(u, w) : null; return h === null ? -99 : h + o.y; }; } else { COVA.f = COVA.ve = null; SECO.g = null; } }
  if (o && COVA.f) { const q = o.daqui(JOG.p, _c); COVA.on = !JOG.aBordo && o.enterrado(q.x, q.y, q.z); if (!COVA.on && CENA.on) { o.daqui(camera.position, _c); COVA.on = o.enterrado(_c.x, _c.y, _c.z); } }
  const usa = !!o && !JOG.aBordo && l.g.visible && camera.position.distanceTo(o.centro) < 72;
  if (!usa) { if (OBRA.usa) { OBRA.usa = false; if (o && o.larga) o.larga(); if (o && o.saiu) o.saiu(); U.uPorao.value = SALAS.luz || U.uPorao.value; U.uPoraoOn.value = 0; OBRA.onde = ''; OLHO.max = 1.3; } OBRA.dentro += (0 - OBRA.dentro) * min(1, dt * 2.5); OBRA.escuro = 0; if (o) for (const p in o.partes) { if (p === 'capa') continue; const m = o.partes[p].m; if (m[0]) m[0].visible = p !== 'dentro' && !m[1]; if (m[1]) m[1].layers.enable(0); } if (o) for (const k in o.moveis) o.moveis[k].o.visible = k !== 'sarilho'; return; }
  const c = o.daqui(camera.position, _c), L = o.F.luz, [mx, mz, hx, hz, al] = o.F.meio, d = max(0, hypot(max(0, abs(c.x - mx) - hx), max(0, abs(c.z - mz) - hz), max(0, c.y - al))); OBRA.usa = true; OBRA.onde = o.sala(c.x, c.y, c.z); if (o.passo) { const { x, y, z } = c; o.passo(dt); c.set(x, y, z); }
  U.uPoraoM.value.copy(o.inv); U.uPorao.value = o.D.luz; U.uPoraoOn.value = o.F.modo ?? (o.F.piso ? 3 : 2); U.uPorao0.value.set(...L.de); U.uPoraoT.value.set(L.n[0] * L.passo, L.n[1] * L.passo, L.n[2] * L.passo);
  for (const p in o.partes) { if (p === 'capa') continue; const m = o.partes[p].m, v = o.ve ? o.ve(p) : p === 'dentro' ? d < SALA && !o.fechada : d < PERTO; if (m[0]) m[0].visible = v; if (m[1]) m[1].layers[v || p === 'dentro' ? 'disable' : 'enable'](0); } for (const k in o.moveis) o.moveis[k].o.visible = d < PERTO; for (const q of o.dentro) q.visible = d < SALA;
  const k = o.claridade(c.x, c.y, c.z), alvo = OBRA.onde ? min(1, max(0, 1 - k * 1.7)) : 0; OBRA.escuro += (alvo - OBRA.escuro) * (OBRA.ja ? 1 : min(1, dt * 1.6)); OBRA.dentro += ((OBRA.onde ? 1 : 0) - OBRA.dentro) * min(1, dt * 2.5); OBRA.ja = false; OLHO.max = 1.3 + 1.1 * OBRA.escuro;
}
