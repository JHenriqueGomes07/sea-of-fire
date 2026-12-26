// Bichos de criação e bichos soltos na mata. Vacas pastam, ruminam deitadas, bebem no lago e mugem; porcos fuçam a terra e se deitam na lama; galinhas ciscam, andam atrás do galo, botam ovo e dormem no galinheiro; o galo vigia e canta.
import { THREE, U, V3, Q, textura, remenda, sombreia } from './nucleo.js';
import { chao, inclinacao, mata, doce, LUGAR, sorteio } from './mundo.js';
import { HORA } from './ceu.js';
import { foraTroncos, poeTronco } from './fisica.js';
import { Conjunto } from './objetos.js';
import { especies } from './mata.js';
import { solta, respingo, AREIA } from './particulas.js';
import { Bando, PELO } from './bicho.js';
import { Ave } from './voo.js';
import { Quadro4 } from './quadro4.js';
import { cl, ang, mi, ss, sorte, um, vai, visto, BARULHO, VOZ } from './andar.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random, floor } = Math, leve = Q.nome === 'leve';
let JOG, naVila, poePeca, poeAcao, aviso, VIDA, age; export const liga = (m) => { ({ JOG, naVila, poePeca, poeAcao, aviso, VIDA, age } = m); };
const noite = () => HORA.luz > .55, _v = V3(), _w = V3(), _o = V3();
/** pelagens: cor e semente das manchas */
const TOM = { vaca: [[.40, .155, .06, .30], [.035, .030, .028, .55], [.46, .27, .12, .1], [.42, .17, .07, .62], [.30, .12, .05, .82]], porco: [[.075, .065, .06, .1], [.05, .045, .04, .5], [.34, .16, .08, .8]], galinha: [null, [.60, .40, .16, .75], [.05, .045, .05, .80], [.80, .76, .68, .72], [.36, .13, .05, .55]], galo: [null] };
const VOZES = { vaca: { ref: 24, v: 1, longe: true }, porco: { ref: 7, v: .8 }, grito: { ref: 13, v: .95 }, galinha: { ref: 6, v: .75 }, susto: { ref: 11, v: .9 }, galo: { ref: 34, v: 1, longe: true } };
const fala = (b, g, k = 1) => { const o = VOZES[g]; VOZ.toca('criacao', g, { segue: () => b.p, ref: o.ref, v: o.v * k, var: .07, t: b.tn, longe: o.longe }); };
export const CRIA = { G: [], B: {}, S: null, P: null };

// ---------------------------------------------------------------- o terreiro da vila: chiqueiro, lama, cocho e galinheiro
const CH = { x: 48.7, z: -30.3, l: 3.1, a: 3.1 }, GAL = { x: 53.1, z: -24.4, ry: -PI / 2 }, LAMA = [[49.6, -31.4, 1.75, 1.35]], NINHOS = [[51.9, -26.55], [50.0, -21.6]];
export const TERREIRO = { x: 48.4, z: -27.4 };
const dentroCh = (x, z, m = 0) => abs(x - CH.x) < CH.l - m && abs(z - CH.z) < CH.a - m;
/** a altura do chão para as galinhas: conta a rampinha do galinheiro */
const RP = { x: -.41, z0: .72, z1: 1.97, y: .56 };
function rampa(x, z, h) { const dx = x - GAL.x, dz = z - GAL.z, c = cos(GAL.ry), s = sin(GAL.ry), lx = dx * c - dz * s, lz = dx * s + dz * c; if (abs(lx - RP.x) > .24 || lz > RP.z1 || lz < .3) return h; return max(h, GAL.y + .045 + RP.y * cl((RP.z1 - lz) / (RP.z1 - RP.z0), 0, 1)); }
const noGal = (lx, lz) => { const c = cos(GAL.ry), s = sin(GAL.ry); return [GAL.x + lx * c + lz * s, GAL.z - lx * s + lz * c]; };
const chaoG = (x, z) => rampa(x, z, chao(x, z));
let texL = null;
/** mancha de lama: acompanha o chão e some debaixo dele na beirada */
function poeLama(pai, x0, z0, a, b, sem) {
  const n = 30, m = 9, P = [], U2 = [], I = [], C = []; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const t = i / n * 2 * PI, r = j / m, w = 1 + .16 * sin(t * 3 + sem) + .09 * sin(t * 5 + sem * 2), x = x0 + cos(t) * a * r * w * 1.25, z = z0 + sin(t) * b * r * w * 1.25, q = r * 1.25; P.push(x, chao(x, z) + .07 - .05 * ss(.62, 1.25, q) + .012 * sin(x * 5.1) * sin(z * 4.3) * (1 - r), z); U2.push(x * .55, z * .55); C.push(1 - ss(.35, 1.2, q)); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = j * n + i, q = j * n + (i + 1) % n; I.push(p, p + n, q, q, p + n, q + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); g.setAttribute('aMeio', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I); g.computeVertexNormals(); { const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); }
  if (!poeLama.m) { poeLama.m = remenda(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'lama', (s) => { s.uniforms.uLc = { value: texL[0] }; s.uniforms.uLn = { value: texL[1] }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMeio; varying float vMe; varying vec2 vLu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMe=aMeio; vLu=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLc,uLn; varying float vMe; varying vec2 vLu; float poc;')
    .replace('#include <color_fragment>', 'vec4 lc=texture2D(uLc,vLu); float gr=texture2D(uLc,vLu*.31+.4).a; poc=smoothstep(.07,-.07,lc.a*.35+gr*.65-.10-.30*vMe); diffuseColor.rgb=pow(lc.rgb,vec3(2.2))*mix(vec3(2.6,1.75,1.0),vec3(1.75,1.10,.58),vMe); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.062,.030),poc*.7); diffuseColor.a=smoothstep(.02,.34,vMe+(lc.a*.5+gr*.5-.5)*.62*(1.-vMe));').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nradiance*=vec3(.62,.44,.28)*mix(.55,.85,poc);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.95,.62,vMe),.16,poc);')
    .replace('#include <normal_fragment_maps>', '{ vec4 q=texture2D(uLn,vLu); vec2 e=(vec2(q.r,q.a)*2.-1.)*1.3*(1.-poc*.95); normal=normalize(normal+(viewMatrix*vec4(e.x,0.,-e.y,0.)).xyz); }'); }); }
  const o = new THREE.Mesh(g, poeLama.m); o.name = 'lama'; sombreia(o, false, false, false); o.receiveShadow = true; o.matrixAutoUpdate = false; o.renderOrder = -5; pai.add(o); return o;
}
const PASTOS = [[31, -67, 17], [-9.5, -78, 9.5]], hq = (x, z) => abs(sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, tufo = (x, z) => sin(x * 1.9 + sin(z * 1.3)) * sin(z * 1.7 + 1.1 * sin(x * .9)) + .35 * sin(x * 4.3 + z * 3.1);
/** onde as galinhas já ciscaram tudo (sobra um tufo ou outro) e onde as vacas já comeram o capim alto */
const ciscado = (x, z) => { const d = hypot((x - 47.6) / 6.9, (z + 24) / 3.7); return d < 1.12 && tufo(x, z) < 1.02 - ss(.55, 1.12, d) * 1.3; }, roido = (x, z) => { for (const p of PASTOS) { const d = hypot(x - p[0], z - p[1]) / p[2]; if (d < 1.15 && tufo(x * .8, z * .8) < .42 - ss(.5, 1.15, d) * 1.2) return true; } return false; };
export async function carregaCriacao() { const [a, b] = await Promise.all([textura('lama_c.webp', { max: 512 }), textura('lama_n.webp', { max: 512 })]); texL = [a, b]; }
/** monta as peças do terreiro da ilha principal (depois da vila) */
export function montaCriacao(l) {
  const y = (x, z, r = 1) => (chao(x - r, z - r) + chao(x + r, z - r) + chao(x - r, z + r) + chao(x + r, z + r)) / 4, c = new Conjunto('criacao', 14); GAL.y = y(GAL.x, GAL.z, .8); poePeca(c, 'galinheiro', GAL.x, GAL.y, GAL.z, GAL.ry);
  for (let i = 0; i < 4; i++) { const ry = i * PI / 2, s = sin(ry), k = cos(ry), lon = i % 2 ? CH.a : CH.l, r = i % 2 ? CH.l : CH.a; for (const q of [-1, 1]) { const x = CH.x + s * r + k * q * lon / 2, z = CH.z + k * r - s * q * lon / 2; poePeca(c, 'cerca', x, chao(x, z), z, ry); } }
  poePeca(c, 'chiqueiro', CH.x + 1.45, y(CH.x + 1.45, CH.z + 1.85, .9), CH.z + 1.95, PI); poePeca(c, 'cocho', CH.x - 2.15, y(CH.x - 2.15, CH.z - .3, .4) - .02, CH.z - .3, PI / 2); { const x = 40.6, z = -65.5; poePeca(c, 'feno', x, y(x, z, .7) - .05, z, 1.2); const u = 26.5, w = -60.5; poePeca(c, 'feno', u, y(u, w, .7) - .05, w, 2.7, .92); poeTronco(x, z, 1.05, 1.6); poeTronco(u, w, .96, 1.6); }
  for (const [x, z] of NINHOS) poePeca(c, 'ninho', x, chao(x, z) - .012, z, x * 3, 1, false); c.fecha(l.g, [true, true, true], leve ? 9 : undefined);
  for (const [x, z, a, b] of LAMA) poeLama(l.g, x, z, a, b, x); poeLama(l.g, CH.x - 1.75, CH.z + .1, .95, 1.2, 4.1); (l.limpos || (l.limpos = [])).push((x, z) => dentroCh(x, z, .15) || hypot(x - GAL.x, z - GAL.z) < 1.9 || ciscado(x, z) || roido(x, z) || NINHOS.some((n) => hypot(x - n[0], z - n[1]) < .5) || hypot(x - 40.6, z + 65.5) < 1.5 || hypot(x - 26.5, z + 60.5) < 1.4);
  const fora = (x, z) => dentroCh(x, z, -1) || (x > 40 && x < 55.4 && z > -27.4 && z < -20.6) || PASTOS.some((p) => { const d = hypot(x - p[0], z - p[1]) / p[2]; return d < 1 && hq(x * 1.7, z * 1.3) > d * .55; }) || hypot(x - 40.6, z + 65.5) < 2.4 || hypot(x - 26.5, z + 60.5) < 2.4; for (const e of especies) if (!/^(arv|coq)_/.test(e.nome)) e.lista = e.lista.filter((o) => !fora(o.x, o.z)); ovos(l);
  l.criacao = [
    { n: 'vaca', k: leve ? 2 : 3, c: [31, -67], r: 21, manso: true }, { n: 'vaca', k: 2, c: [-9.5, -78], r: 13, agua: [-38, -66], manso: true },
    { n: 'porco', k: leve ? 2 : 3, c: [CH.x, CH.z], r: 3, cerca: true, manso: true }, { n: 'porco', k: leve ? 2 : 4, c: [-25, -27], r: 13 },
    { n: 'galinha', k: leve ? 4 : 6, galo: 1, c: [47.2, -24], r: 6.2, casa: true, manso: true }, { n: 'galinha', k: leve ? 2 : 3, c: [22.5, -33], r: 7.5, rua: true, manso: true }, { n: 'galinha', k: leve ? 2 : 4, galo: 1, c: [-22, -13], r: 9 }]; for (const G of l.criacao) nasce(G, true);
}
let ovoM = null; const OVOS = [];
function ovos(l) { ovoM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), remenda(new THREE.MeshStandardMaterial({ roughness: .48 }), 'ovo', () => {}), 8); ovoM.name = 'ovos'; ovoM.frustumCulled = false; sombreia(ovoM, true, false, false); l.g.add(ovoM); NINHOS.forEach(([x, z], i) => { const q = { p: V3(x, chao(x, z), z), n: 2 - i }; OVOS.push(q); poeAcao({ p: q.p, r: 1.25, txt: 'Pegar um ovo', pode: () => q.n > 0, faz: () => age('pega', { trava: true, ritmo: 1.2, quadro: (t) => { if (t > .8 && !q.ja) { q.ja = true; q.n--; mostraOvos(); come(.25, 'Ovo fresquinho! Você recuperou um pouco de vida.'); } }, fim: () => { q.ja = false; } }) }); }); mostraOvos(); }
function mostraOvos() { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V3(.0205, .0265, .0205), c = new THREE.Color(); let i = 0; for (const o of OVOS) for (let k = 0; k < o.n; k++) { const a = k * 2.2 + o.p.x; e.set(1.35 + .2 * k, a * 3, 0); m.compose(_v.set(o.p.x + cos(a) * .036, o.p.y + .040, o.p.z + sin(a) * .036), q.setFromEuler(e), s); ovoM.setMatrixAt(i, m); ovoM.setColorAt(i++, c.setRGB(...(k % 2 ? [.72, .47, .30] : [.80, .66, .50]))); } ovoM.count = i; ovoM.instanceMatrix.needsUpdate = true; if (ovoM.instanceColor) ovoM.instanceColor.needsUpdate = true; }
const come = (q, t) => { const cheia = VIDA.v > .995; VIDA.v = min(1, VIDA.v + q); VIDA.mostra = 5; aviso(cheia ? t.replace(/ Você recuperou.*/, ' Você está com a vida cheia.') : t); };

// ---------------------------------------------------------------- nascer
const FEITIO = { vaca: { med: .62, lad: .24 }, porco: { med: .34, lad: .20 }, galinha: { med: .12, lad: .2 }, galo: { med: .14, lad: .2 } };
/** o ponto serve para um bicho destes pisar? */
function serve(G, x, z, r) { const h = chao(x, z); if (G.cerca) return dentroCh(x, z, .62) && hypot(x - CH.x + 2.15, z - CH.z + .3) > (abs(z - CH.z + .3) < 1.2 ? .75 : .5) && !(x > CH.x - .05 && z > CH.z + .85); if (h < (G.beira ? .02 : .9) || h > 60) return false; const g = inclinacao(x, z, .8); if (hypot(g[0], g[1]) > (G.n === 'vaca' ? .34 : .46)) return false; if (naVila(x, z, G.rua ? -1.3 : .2) && !(G.rua && hypot(x - 24, z + 37) > 1.9 && (hypot(x - 24, z + 37) < 9 || abs(x - 20.8) < 3.2))) return false; if (!G.casa && dentroCh(x, z, -.5)) return false; if (G.casa && (dentroCh(x, z, -.3) || hypot(x - GAL.x, z - GAL.z) < 1.35)) return false; return !foraTroncos(_w.set(x, h, z), r); }
/** dá para ir andando em linha reta? */
function rumoLivre(G, a, x, z, r) { const d = hypot(x - a.x, z - a.z), n = 1 + floor(d / .9); for (let i = 1; i <= n; i++) if (!serve(G, a.x + (x - a.x) * i / n, a.z + (z - a.z) * i / n, r)) return false; return true; }
function novoLugar(b, r0, r1, cx = b.p.x, cz = b.p.z) { const G = b.G, m = FEITIO[b.nome].med; for (let k = 0; k < 26; k++) { const a = random() * 6.283, d = sorte(r0, r1), x = cx + sin(a) * d, z = cz + cos(a) * d; if (!G.cerca && hypot(x - G.x, z - G.z) > G.raio * (k > 16 ? 1.5 : 1)) continue; if (!serve(G, x, z, m) || (k < 22 && !rumoLivre(G, b.p, x, z, m * .8))) continue; b.w.set(x, 0, z); return true; } return false; }
function nasce(G, ja) {
  G.x = G.c[0]; G.z = G.c[1]; G.raio = G.r * .62; G.t = sorte(30, 80); G.fase = 'come'; G.L = []; const nomes = [...Array(G.k).fill(G.n), ...(G.galo ? ['galo'] : [])]; nomes.forEach((n, i) => {
    const e = n === 'vaca' ? sorte(.94, 1.06) : n === 'porco' ? sorte(.86, 1.08) : sorte(.94, 1.08), b = n === 'vaca' || n === 'porco' ? new Quadro4(n, e, um(TOM[n])) : new Ave(n, e); b.tom = n === 'vaca' ? TOM.vaca[(i + (G.agua ? 3 : 0)) % 5] : n === 'porco' ? TOM.porco[(i + (G.cerca ? 1 : 0)) % 3] : um(TOM[n]); Object.assign(b, { G, i, w: V3(), est: 'para', t: sorte(.2, 3), tn: n === 'galo' ? 1 : 1 + (1 - e) * 1.2, tv: sorte(3, 20), aj: 0, lado: 0, susto: 0, passo: 0, tp: sorte(0, 3), u: 0, tl: sorte(-9, 40), pa: V3() });
    let ok = false; for (let k = 0; k < 90 && !ok; k++) { const a = random() * 6.283, d = Math.sqrt(random()) * (G.cerca ? 2.4 : G.raio), x = G.x + sin(a) * d, z = G.z + cos(a) * d; if (serve(G, x, z, FEITIO[n].med) && G.L.every((o) => hypot(o.p.x - x, o.p.z - z) > FEITIO[n].med * 2.4)) { b.poeEm(x, chao(x, z), z); ok = true; } } if (!ok) b.poeEm(G.x, chao(G.x, G.z), G.z); if (b.dePe) { b.dePe(); b.ab = b.rec = 0; b.am = 0; b.r.p1 = b.r.p2 = b.r.p3 = 15; } G.L.push(b);
    if (n === 'vaca' && G.manso && ja) poeAcao({ p: b.pa, r: 1.35, txt: 'Tomar leite fresco', pode: () => LUGAR.aqui && LUGAR.aqui.criacao && !b.deita && b.v < .1 && b.tl <= 0 && b.est !== 'foge', faz: () => { b.est = 'olha'; b.t = 6; b.alvo = JOG.p; age('interage', { trava: true, de: .2, ate: 1.9, ritmo: .8, fim: () => { b.tl = 150; come(.5, 'Leite fresco! Você recuperou metade da vida.'); fala(b, 'vaca', .6); } }); } });
  }); return G;
}
/** outras ilhas grandes: rebanhos que os navios deixaram soltos */
const PODE = { serra: 1, pico: 1, mesa: 1, enseada: 1, gemeas: 1, vulcao: .5, mangue: .5 };
function nascemNaIlha(l) {
  l.criacao = []; const q = l.q || {}, r = sorteio((q.i || 1) * 733 + 5), R = q.raio || 0; if (R < 95) return; const pasto = (min0, lim, tenta = 420) => { for (let k = 0; k < tenta; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * R * .8, x = cos(a) * d, z = sin(a) * d, h = chao(x, z); if (h < min0 || h > 32 || mata(x, z) < .3) continue; let ok = true; for (let i = 0; i < 6 && ok; i++) { const g = inclinacao(x + sin(i) * lim * .5, z + cos(i) * lim * .5, 2); ok = hypot(g[0], g[1]) < .3 && chao(x + sin(i) * lim * .5, z + cos(i) * lim * .5) > 1; } if (ok && l.criacao.every((G) => hypot(G.c[0] - x, G.c[1] - z) > 38)) return [x, z]; } return null; };
  const poe = (G) => { if (G.c) { l.criacao.push(G); nasce(G, false); } }; if (r() < .72) poe({ n: 'porco', k: leve ? 2 : 3 + floor(r() * 2), c: pasto(1.4, 9), r: 13 }); if (r() < .5 && R > 130) poe({ n: 'vaca', k: 2 + (leve ? 0 : floor(r() * 2)), c: pasto(1.6, 13), r: 20 }); if (r() < .6) poe({ n: 'galinha', k: leve ? 2 : 3, galo: 1, c: pasto(1.3, 7), r: 9 }); if (R > 170 && r() < .6) poe({ n: 'porco', k: leve ? 2 : 3, c: pasto(1.4, 9), r: 13 });
}
export function criaCriacao() { CRIA.B = { vaca: new Bando('vaca', leve ? 4 : 6, { d: [14, 34], alcance: 190, ...PELO.vaca }), porco: new Bando('porco', leve ? 5 : 8, { d: [9, 24], alcance: 130, ...PELO.porco }), galinha: new Bando('galinha', leve ? 9 : 14, { d: [6, 15], alcance: 75 }), galo: new Bando('galo', 3, { d: [6, 16], alcance: 85 }) }; }
/** trocou de ilha */
let porNascer = null; export function usaCriacao(l) { porNascer = l.criacao ? null : l; CRIA.G = l.criacao || []; } // o rebanho nasce no primeiro passo, quando o chão da ilha nova já é o que vale

// ---------------------------------------------------------------- vacas e porcos
/** encosta a boca no chão (ou na água), qualquer que seja a ladeira */
function encosta(b, dt, folga, agua) { if (!b.P.mCabeca) return; b.boca(_o); const h = max(chao(_o.x, _o.z), agua ? -.02 : -99) + folga * b.e, e = _o.y - h; b.aj = cl(b.aj - e * dt * (b.nome === 'vaca' ? 1.5 : 3), -.5, .6); }
const mastiga = (b, k = 1) => { const t = U.uT.value * 6.4 + b.s; b.A.q = (.07 + .05 * sin(t)) * k; b.A.ql = .17 * sin(t + .9) * k; };
const olhaPara = (b, p, k = 1) => { const a = ang(atan2(p.x - b.p.x, p.z - b.p.z) - b.dir); return cl(a, -1.5, 1.5) * k; };
const QUER = {
  para(b, dt) { b.anda(dt, 0); b.cabeca(b.vz ? .05 : -.10, 0, -.05, b.lado); if (b.nome === 'vaca') mastiga(b); if ((b.tp -= dt) < 0) { b.tp = sorte(1.5, 5); b.lado = random() < .4 ? 0 : sorte(-.9, .9); } if (b.t < 0) escolhe(b); },
  olha(b, dt) { b.anda(dt, 0); const a = olhaPara(b, b.alvo || JOG.p); b.cabeca(b.nome === 'vaca' ? .10 : .05, .06, -.10, cl(a, -1.2, 1.2)); b.oa[0] = b.oa[1] = .45; if (abs(a) > 1.3) b.vira(dt, b.dir + a * .5, .5); if (b.t < 0) { b.alvo = null; escolhe(b); } },
  /** pastar: a boca fica na grama, puxa o tufo e dá um passinho */
  pasta(b, dt) {
    if ((b.tp -= dt) < 0) { b.passo = b.passo ? 0 : 1; b.tp = b.passo ? sorte(.9, 2.2) : sorte(2.4, 6); b.lado = sorte(-.55, .55); if (b.passo) { b.dr = b.dir + sorte(-.45, .45); const x = b.p.x + sin(b.dr) * 1.5, z = b.p.z + cos(b.dr) * 1.5; if (!serve(b.G, x, z, .5) || hypot(x - b.G.x, z - b.G.z) > b.G.raio * 1.15) { b.passo = 0; b.dr = atan2(b.G.x - b.p.x, b.G.z - b.p.z); b.tp = .8; b.vir = 1; } } }
    if (b.passo || b.vir) b.vira(dt, b.dr, .45); if (!b.passo) b.vir = max(0, (b.vir || 0) - dt * .3); b.anda(dt, b.passo ? .30 : 0); const t = U.uT.value * 1.15 + b.s, k = t % 1, pu = ss(0, .25, k) * (1 - ss(.35, .7, k)); encosta(b, dt, .035); b.cabeca(-1.25 + b.aj * .8, -.55 + b.aj * .4, 1.0 - b.aj * .3 + .10 * pu, b.lado + .10 * pu, .10 * pu * sin(b.s), .05 + .11 * abs(sin(t * 5.5)), .10 * sin(t * 5.5)); b.A.inc = -.03; if (b.t < 0) escolhe(b);
  },
  anda(b, dt) { const d = b.para(b.w.x, b.w.z, dt, b.J.anda * b.e * (b.vz ? .9 : .8)); b.cabeca(b.nome === 'vaca' ? -.16 : -.10, -.06, .02, cl(ang(atan2(b.w.x - b.p.x, b.w.z - b.p.z) - b.dir), -.8, .8) * .5); if (b.nome === 'vaca') mastiga(b, .4); if (d < .7 * b.e || b.t < 0 || preso(b, dt)) { if (b.G.fase === 'bebe' && b.bebe && d < 1.2) { b.est = 'bebe'; b.t = sorte(9, 17); return; } escolhe(b); } },
  bebe(b, dt) { b.anda(dt, 0); encosta(b, dt, .0, true); b.boca(_o); const t = U.uT.value * 3.6 + b.s; b.cabeca(-1.30 + b.aj * .9, -.55 + b.aj * .4, .85 - b.aj * .3, 0, 0, .05 + .05 * abs(sin(t)), 0); b.A.inc = -.05; if (random() < dt * 1.6 && _o.y < .12) respingo(_o.x, 0, _o.z, .10); if (b.t < 0) { b.bebe = false; escolhe(b); } },
  deita(b, dt) { b.deita = true; b.anda(dt, 0); if ((b.tp -= dt) < 0) { b.tp = sorte(2, 7); b.lado = random() < .5 ? 0 : sorte(-1, 1); b.sono = random() < (noite() ? .75 : .25); } const s = b.sono ? 1 : 0; if (b.nome === 'vaca') { b.cabeca(.10 - .75 * s, .05 - .30 * s, -.10 + .75 * s, s ? .25 : b.lado, 0); if (!s) mastiga(b); } else { b.cabeca(-.10 - .42 * s, -.05 - .16 * s, -.05 + .28 * s, s ? .2 : b.lado * .6); b.A.rol = b.G.cerca && !s ? .16 * sin(U.uT.value * 1.1 + b.s) * ss(.9, 1, b.k[1]) : 0; } if (b.t < 0 && !noite()) { b.deita = false; b.A.rol = 0; b.est = 'para'; b.t = sorte(2.5, 4); } },
  muge(b, dt) { b.anda(dt, 0); const T = 2.3, k = 1 - b.t / T, a = ss(.05, .25, k) * (1 - ss(.75, 1, k)); b.cabeca(.05 + .22 * a, .05 + .16 * a, -.05 + .34 * a, b.lado * .4, 0, .34 * a, .03 * a * sin(U.uT.value * 21)); if (!b.disse && k > .13) { b.disse = true; fala(b, 'vaca'); } if (b.t < 0) escolhe(b); },
  /** a vaca lambe o próprio lado */
  lambe(b, dt) { b.anda(dt, 0); const k = ss(0, .9, b.t0 - b.t) * ss(0, .8, b.t), t = U.uT.value * 5; b.cabeca(-.10 - .12 * k, -.15 * k, -.10 * k, 2.05 * k * b.sg + .10 * sin(t) * k, 0, .06 * k * (1 + sin(t)), 0); if (b.t < 0) escolhe(b); },
  /** o porco revira a terra com o focinho */
  fuca(b, dt, dj) {
    if ((b.tp -= dt) < 0) { b.passo = random() < .62 ? 1 : 0; b.tp = b.passo ? sorte(1, 3) : sorte(1, 3.2); b.lado = sorte(-.6, .6); b.dr = b.dir + sorte(-.8, .8); const x = b.p.x + sin(b.dr) * .9, z = b.p.z + cos(b.dr) * .9; if (!serve(b.G, x, z, .3) || (!b.G.cerca && hypot(x - b.G.x, z - b.G.z) > b.G.raio * 1.2)) { b.dr = atan2(b.G.x - b.p.x, b.G.z - b.p.z); b.passo = 0; } } b.vira(dt, b.dr, .5); b.anda(dt, b.passo ? .24 : 0);
    const t = U.uT.value + b.s, c = sin(t * 5.6), k = .5 + .5 * sin(t * 1.3); encosta(b, dt, .012); b.cabeca(-.40 + b.aj * .6 + .04 * c * k, -.34 + b.aj * .4 + .07 * c * k, -.28 + b.aj * .3 + .16 * max(0, c) * k, b.lado + .12 * sin(t * 2.1), .06 * sin(t * 3.1)); b.A.inc = -.05; if (dj < 16 && c > .6 && k > .5 && random() < dt * 14) { b.boca(_o); solta(AREIA, _o.x, _o.y + .02, _o.z, sin(b.dir) * .5 + sorte(-.4, .4), sorte(.4, 1), cos(b.dir) * .5 + sorte(-.4, .4), .55, .028, { cresce: .2, grav: 3.4, ar: 1, op: .6 }); } if (b.t < 0) escolhe(b);
  },
  /** come no cocho */
  cocho(b, dt) { if (!b.ali) { const d = b.para(b.w.x, b.w.z, dt, .5); b.cabeca(-.05, 0, 0, 0); if (d < .22) b.ali = 1; else if (b.t < 0 || preso(b, dt)) return escolhe(b); return; } b.anda(dt, 0); const e = b.vira(dt, b.dr, .8), t = U.uT.value * 6 + b.s; b.cabeca(-.36 + .04 * sin(t * .4), -.26, -.10 + .10 * sin(t), .15 * sin(t * .23), 0, .06 + .07 * sin(t * 1.4)); if (random() < dt * .35) fala(b, 'porco', .6); if (b.t < 0 && e < 9) escolhe(b); },
  foge(b, dt) { b.deita = false; b.A.rol = 0; const a = atan2(b.p.x - b.fx, b.p.z - b.fz); if ((b.tp -= dt) < 0) { b.tp = .45; let m = a, mv = -9; for (let k = 0; k < 9; k++) { const q = a + (k - 4) * .42, x = b.p.x + sin(q) * 3.4, z = b.p.z + cos(q) * 3.4, v = (serve(b.G, x, z, .5) ? 1 : -3) + (serve(b.G, b.p.x + sin(q) * 1.6, b.p.z + cos(q) * 1.6, .4) ? 1 : -3) - abs(k - 4) * .14 - abs(ang(q - b.dir)) * .16; if (v > mv) { mv = v; m = q; } } b.dr = m; b.ruim = mv < -1; } b.vira(dt, b.dr, 2.2); b.anda(dt, b.ruim ? .4 : b.J.corre * b.e * (b.G.cerca ? .55 : 1)); b.cabeca(.05, .10, -.10, 0); if (b.t < 0) { b.est = 'olha'; b.t = sorte(2.5, 5); b.alvo = _w.set(b.fx, 0, b.fz).clone(); } },
};
/** andou e não saiu do lugar? */
function preso(b, dt) { b.tq = (b.tq || 0) + dt; if (b.tq > 1.2) { const d = hypot(b.p.x - (b.ox || 0), b.p.z - (b.oz || 0)); b.ox = b.p.x; b.oz = b.p.z; b.tq = 0; return d < .12; } return false; }
/** o que fazer agora: acompanha o que o rebanho está fazendo */
function escolhe(b) {
  const G = b.G, r = random(); b.dr = b.dir; b.vir = 0; b.deita = false; b.A.inc = 0; b.A.rol = 0; b.lado = sorte(-.5, .5); b.passo = 0; b.tp = sorte(0, 1); b.vz = random() < .5; b.tq = 0; b.ox = 1e6; b.alvo = null;
  if (b.nome === 'vaca') {
    if (noite() && r < .8) { b.est = 'deita'; b.t = sorte(60, 160); return; } if (G.fase === 'bebe' && b.bebe && G.aguaP) { const p = um(G.aguaP); b.w.set(p[0], 0, p[1]); b.est = 'anda'; b.t = 40; return; }
    const longe = hypot(b.p.x - G.x, b.p.z - G.z) > G.raio; if (longe || r < .16) { if (novoLugar(b, longe ? 0 : 3, longe ? G.raio * .8 : 9, longe ? G.x : b.p.x, longe ? G.z : b.p.z)) { b.est = 'anda'; b.t = 30; return; } }
    if (G.fase === 'descansa' && r < .72) { b.est = 'deita'; b.t = sorte(35, 90); return; } if (r < .70) { b.est = 'pasta'; b.t = sorte(16, 45); } else if (r < .80) { b.est = 'para'; b.t = sorte(5, 12); } else if (r < .87) { b.est = 'muge'; b.t = 2.3; b.disse = false; } else { b.est = 'lambe'; b.t = b.t0 = sorte(3.4, 5.5); b.sg = random() < .5 ? -1 : 1; } return;
  }
  if (noite() && r < .85) { b.est = 'deita'; b.t = sorte(60, 160); return; } if (G.cerca && r < .20 && !G.L.some((o) => o !== b && o.est === 'cocho')) { const lx = CH.x - 1.36, lz = CH.z - .3 + sorte(-.45, .45); if (rumoLivre(G, b.p, lx, lz, .2)) { b.w.set(lx, 0, lz); b.dr = -PI / 2; b.est = 'cocho'; b.ali = 0; b.t = sorte(12, 24); return; } }
  if (r < .34 && novoLugar(b, 1.2, G.cerca ? 4 : 8, ...(hypot(b.p.x - G.x, b.p.z - G.z) > G.raio ? [G.x, G.z] : []))) { b.est = 'anda'; b.t = 14; return; } if (r < (G.cerca ? .56 : .44)) { if (G.cerca && random() < .8) { const q = LAMA[0]; if (hypot(b.p.x - q[0], b.p.z - q[1]) > 1.1) { b.w.set(q[0] + sorte(-.7, .7), 0, q[1] + sorte(-.5, .5)); b.est = 'anda'; b.t = 9; b.lama = true; return; } } b.est = 'deita'; b.t = sorte(20, 60); return; } if (b.lama) { b.lama = false; b.est = 'deita'; b.t = sorte(25, 60); return; } if (r < .92) { b.est = 'fuca'; b.t = sorte(9, 26); } else { b.est = 'para'; b.t = sorte(2, 5); }
}
function rebanho(G, dt) { // o ritmo do grupo: comer, mudar de lugar, descansar, beber
  if ((G.t -= dt) > 0) return; const r = random(); G.t = sorte(45, 110); if (G.cerca) return; if (G.agua && G.fase !== 'bebe' && r < .5) { if (!G.aguaP) { G.aguaP = []; const a = atan2(G.agua[0] - G.x, G.agua[1] - G.z); for (let k = 0; k < 40 && G.aguaP.length < 5; k++) { const q = a + sorte(-.55, .55); G.beira = true; for (let d = 1; d < 40; d += .4) { const x = G.x + sin(q) * d, z = G.z + cos(q) * d, h = chao(x + sin(q) * 1.15, z + cos(q) * 1.15); if (h < .10) { if (doce(x + sin(q) * 1.5, z + cos(q) * 1.5) > .5 && serve(G, x, z, .5) && rumoLivre(G, _v.set(G.x, 0, G.z), x, z, .4)) G.aguaP.push([x, z]); break; } } G.beira = false; } } if (G.aguaP.length) { G.fase = 'bebe'; for (const b of G.L) { b.bebe = random() < .85; if (b.bebe && b.est !== 'foge') b.t = min(b.t, sorte(0, 9)); } return; } }
  if (r < .75 && G.fase !== 'muda') { G.fase = 'muda'; G.t = sorte(20, 50); for (let k = 0; k < 40; k++) { const a = random() * 6.283, d = Math.sqrt(random()) * G.r * .6, x = G.c[0] + sin(a) * d, z = G.c[1] + cos(a) * d; if (hypot(x - G.x, z - G.z) > G.r * .25 && serve(G, x, z, .6)) { G.x = x; G.z = z; break; } } } else G.fase = random() < .4 ? 'descansa' : 'come';
}
function quatro(b, dt, dj, jv) {
  const G = b.G; b.t -= dt; b.tl -= dt; if (b.est !== 'foge') { const m = b.nome === 'vaca' ? (G.manso ? .4 : 3) : G.manso ? .55 : 3.4; if (dj < m + (jv > 4.2 ? 2.1 : 0)) assusta(b, JOG.p.x, JOG.p.z, jv > 4.2 || !G.manso ? sorte(2.5, 4.5) : 1.2, jv > 3); else if (dj < m + 3.2 && b.est !== 'olha' && b.est !== 'deita' && b.est !== 'bebe' && random() < dt * .5) { b.est = 'olha'; b.t = sorte(1.8, 4); b.alvo = null; } }
  (QUER[b.est] || QUER.para)(b, dt, dj); if ((b.tv -= dt) < 0) { b.tv = b.nome === 'vaca' ? sorte(20, 60) : sorte(3, 11); if (b.nome === 'porco' && b.est !== 'deita' && dj < 45) fala(b, 'porco'); }
  // não atravessa os outros, nem árvores
  const F = FEITIO[b.nome]; for (const o of G.L) if (o !== b) { const dx = b.p.x - o.p.x, dz = b.p.z - o.p.z, d = hypot(dx, dz), m = F.med * 1.75; if (d < m && d > .01) { const k = (m - d) * dt * 1.6; b.p.x += dx / d * k; b.p.z += dz / d * k; } } if (b.v > .02) { _w.copy(b.p); if (foraTroncos(_w, F.med * .7)) { b.p.x = _w.x; b.p.z = _w.z; } if (G.cerca) { b.p.x = cl(b.p.x, CH.x - CH.l + .55, CH.x + CH.l - .55); b.p.z = cl(b.p.z, CH.z - CH.a + .55, CH.z + CH.a - .55); } }
  if (dj < 3 && JOG.modo === 'chao') barra(b); b.pa.set(b.p.x + cos(b.dir) * .8 * b.e, b.p.y, b.p.z - sin(b.dir) * .8 * b.e);
}
/** o pirata não atravessa a vaca nem o porco */
function barra(b) { const F = FEITIO[b.nome], c = b.J.comp * b.e, s = sin(b.dir), k = cos(b.dir), p = JOG.p; if (p.y > b.p.y + b.E.meta.alt * b.e * .95 || p.y < b.p.y - 1.5) return; const dx = p.x - b.p.x, dz = p.z - b.p.z, t = cl(dx * s + dz * k, -c, c), ex = dx - s * t, ez = dz - k * t, d = hypot(ex, ez), m = F.lad * b.e + .27; if (d < m && d > .001) { const q = min(.08, m - d); p.x += ex / d * q; p.z += ez / d * q; } }
/** correr de alguma coisa que está em x, z */
function assusta(b, x, z, t, grita) { if (b.est === 'foge' && b.t > .5) { b.fx = x; b.fz = z; return; } b.est = 'foge'; b.fx = x; b.fz = z; b.t = t; b.tp = 0; b.deita = false; if (grita) fala(b, b.nome === 'vaca' ? 'vaca' : b.nome === 'porco' ? 'grito' : 'susto'); }

// ---------------------------------------------------------------- galinhas e galo
const ATO = {
  para(b, dt) { b.anda(dt, 0, b.h); b.dePe(); b.olha(dt, 1); if (b.t < 0) decide(b); },
  /** andar com a cabeça que fica para trás e depois alcança o corpo */
  anda(b, dt) { const d = segue(b, dt, b.w.x, b.w.z, b.cor || .42); if (d < .16 || b.t < 0 || preso(b, dt)) { if (b.dep) { b.est = b.dep; b.dep = null; b.t = b.td; b.t0 = b.t; b.ini = 0; } else decide(b); } },
  /** ciscar: uma pata, a outra, um passinho para trás e olha o que apareceu */
  cisca(b, dt, dj) {
    b.tc = (b.tc || 0) + dt; const T = .30, n = b.nc, k = b.tc / T, i = floor(k), f = k - i; b.anda(dt, 0, b.h); const A = b.A; b.dePe(); A.inc = b.J.inc - .28; b.cabeca(-.05, .10, -.10, .1 * sin(b.tc * 3), .25 * sin(b.tc * 2)); if (i < n) { const l = (i >> 1) & 1, q = b.ps.L[l], fr = ss(0, .35, f), tr = ss(.35, .9, f), z = (.10 * fr - .20 * tr) * b.e, y = .05 * sin(PI * min(1, f / .45)) * b.e; b.ps.alvo(l, b.p, b.dir, b.e); q.x = b.ps.ax + sin(b.dir) * z; q.z = b.ps.az + cos(b.dir) * z; q.y = b.h(q.x, q.z) + max(0, y); q.up = f < .45 ? .8 : 0; q.sw = false; A.rol = 0; if (dj < 13 && f > .5 && !b.pj) { b.pj = true; for (let j = 0; j < 2; j++) solta(AREIA, q.x, q.y + .02, q.z, -sin(b.dir) * sorte(.5, 1.2) + sorte(-.2, .2), sorte(.3, .7), -cos(b.dir) * sorte(.5, 1.2) + sorte(-.2, .2), .5, .016, { cresce: .25, grav: 3, ar: 1.5, op: .55 }); } if (f < .4) b.pj = false; }
    else if (k < n + 1.6) { b.anda(dt, -.30, b.h); } else { b.tc = 0; b.est = 'bica'; b.nb = 1 + floor(random() * 4); b.t = 9; b.tb2 = -.25; }
  },
  bica(b, dt) { b.anda(dt, 0, b.h); b.tb2 = (b.tb2 || 0) + dt; const T = b.tbT || .52, k = b.tb2 / T, i = floor(k), f = k - i, q = b.tb2 < 0 ? .35 : ss(0, .24, f) * (1 - .72 * ss(.52, .9, f)); b.dePe(); bico(b, q, b.lb || 0); if (i >= b.nb) { b.tb2 = 0; b.lb = sorte(-.5, .5); if (random() < .45 && b.nome === 'galinha') { b.est = 'cisca'; b.tc = 0; b.nc = 2 * (1 + floor(random() * 2.3)); } else decide(b); } },
  limpa(b, dt) { b.anda(dt, 0, b.h); const t = b.t0 - b.t, k = ss(0, .5, t) * ss(0, .5, b.t), c = sin(t * 9); b.dePe(); b.cabeca(-.35 * k, -.5 * k, (-.55 + .10 * c) * k, 1.25 * k * b.sg, 1.15 * k * b.sg, .5 * k * b.sg, .12 * k * max(0, c)); if (b.t < 0) decide(b); },
  /** banho de poeira */
  poeira(b, dt, dj) { b.anda(dt, 0, b.h); const t = b.t0 - b.t, k = ss(0, .8, t) * ss(0, .7, b.t), c = sin(t * 11) * (.5 + .5 * sin(t * 1.7)); b.dePe(); b.A.y = -.115 * k * b.agE; b.A.rol = 0; b.cabeca(-.2 * k, -.1 * k, .1 * k, .4 * sin(t * 1.3) * k, 0, .5 * k * sin(t * 1.9)); b.abA = .34 * k; b.am = .16 * k * abs(c); b.f += dt * 26; b.deit = k * (.35 + .18 * sin(t * 2.2)); if (dj < 16 && k > .7 && random() < dt * 9 * abs(c)) solta(AREIA, b.p.x + sorte(-.12, .12), b.p.y + .06, b.p.z + sorte(-.12, .12), sorte(-.5, .5), sorte(.3, .8), sorte(-.5, .5), .8, .05, { cresce: .6, grav: 1.4, ar: 2, op: .35 }); if (b.t < 0) { b.deit = 0; b.am = 0; b.est = 'sacode'; b.t = b.t0 = .9; } },
  sacode(b, dt) { b.anda(dt, 0, b.h); const t = b.t0 - b.t, k = ss(0, .2, t) * ss(0, .3, b.t); b.dePe(); b.abA = .45 * k; b.am = .4 * k; b.f += dt * 44; b.cabeca(.1, .05, 0, .35 * sin(t * 26) * k, .3 * sin(t * 26 + 1) * k); if (b.t < 0) { b.am = 0; decide(b); } },
  /** sentada: no ninho ou dormindo */
  choca(b, dt) { b.anda(dt, 0, b.h); b.vira2 && b.vira2(dt); const s = b.dorme ? 1 : 0; b.dePe(); b.A.y = -.125 * b.agE; b.cabeca(-.10 - .25 * s, -.05 - .35 * s, .05 + .1 * s); if (!s) b.olha(dt, .6); if (b.t < 0 && !(noite() && s)) { if (b.nin) { const q = b.nin; b.nin = null; if (q.n < 3) { q.n++; mostraOvos(); fala(b, 'susto', .8); } b.nh = null; } b.dorme = false; decide(b); } },
  foge(b, dt) { const a = atan2(b.p.x - b.fx, b.p.z - b.fz); if ((b.tp -= dt) < 0) { b.tp = .3; let m = a, mv = -9; for (let k = 0; k < 9; k++) { const q = a + (k - 4) * .45 + sorte(-.15, .15), v = (serve(b.G, b.p.x + sin(q) * 1.6, b.p.z + cos(q) * 1.6, .1) ? 1 : -3) + (serve(b.G, b.p.x + sin(q) * .7, b.p.z + cos(q) * .7, .1) ? 1 : -3) - abs(k - 4) * .12 - abs(ang(q - b.dir)) * .1; if (v > mv) { mv = v; m = q; } } b.dr = m; b.ruim = mv < -1; } b.dir += cl(ang(b.dr - b.dir) * 6, -7, 7) * dt; b.vc = mi(b.vc || 0, b.ruim ? .5 : 2.7, vai(dt, 7)); b.anda(dt, b.vc, b.h); b.dePe(); b.A.inc = b.J.inc + .16; const k = ss(0, .5, b.t); b.abA = .72 * k; b.am = .5 * k; b.f += dt * 34; b.cabeca(.18, .12, -.12); if (b.t < 0) { b.am = 0; b.vc = 0; b.est = 'para'; b.t = sorte(1.5, 3.5); } },
  /** o canto do galo: bate as asas, estica o pescoço e abre o bico */
  canta(b, dt) { b.anda(dt, 0, b.h); const t = b.t0 - b.t, as = ss(0, .15, t) * (1 - ss(.75, .95, t)), c = ss(.8, 1.15, t) * (1 - ss(2.7, 3.1, t)); b.dePe(); b.A.inc = b.J.inc + .16 * as + .26 * c; b.abA = .85 * as; b.am = .75 * as; b.f += dt * 30; b.cabeca(.05 - .08 * c, .05 - .04 * c, -.10 + .36 * c, .05 * sin(t * 17) * c, 0, 0, c * (.42 + .10 * sin(t * 23))); if (!b.disse && t > .95) { b.disse = true; fala(b, 'galo'); } if (b.t < 0) { b.am = 0; decide(b); } },
  /** entrar no galinheiro ao anoitecer, um de cada vez, e sair de manhã */
  entra(b, dt) { const [x1, z1] = noGal(RP.x, 2.25), [x2, z2] = noGal(RP.x, .45), a = b.ini ? [x2, z2] : [x1, z1], d = segue(b, dt, a[0], a[1], .38, true); if (d < .13) { if (!b.ini) b.ini = 1; else { b.est = 'dentro'; b.t = sorte(2, 14); } } if (b.t < 0) { b.ini = 0; decide(b); } },
  dentro(b, dt) { if (!noite() && b.t < 0) { const [x, z] = noGal(RP.x, .5); b.poeEm(x, chaoG(x, z), z, GAL.ry); b.est = 'sai'; b.t = 14; } },
  sai(b, dt) { const [x, z] = noGal(RP.x, 2.5), d = segue(b, dt, x, z, .4, true); if (d < .2 || b.t < 0) decide(b); },
};
/** a cabeça desce até o chão; q de 0 a 1 */
const BICA = { galinha: [-.53, -.77, -.79, .47, -.07], galo: [-.68, -.83, -.82, .39, -.07] };
function bico(b, q, lado) { const B = BICA[b.nome]; b.A.inc = b.J.inc + B[0] * q; b.A.y = B[4] * q; b.cabeca(b.J.p[0] + B[1] * q, b.J.p[1] + B[2] * q, b.J.p[2] + B[3] * q, lado * q, 0, 0, q > .8 ? .2 : 0); b.r.inc = 20; b.r.p1 = b.r.p2 = b.r.p3 = 24; }
function segue(b, dt, x, z, v, reto) { const dx = x - b.p.x, dz = z - b.p.z, d = hypot(dx, dz), a = ang(atan2(dx, dz) - b.dir); b.dir += cl(a * 5, -4, 4) * dt; b.vc = mi(b.vc || 0, abs(a) > 1.2 ? .08 : v, vai(dt, 6)); b.anda(dt, b.vc, b.h); b.dePe(); const ph = (b.ps.t * 2 + .1) % 1, bo = ph < .3 ? ph / .3 : 1 - (ph - .3) / .7, k = cl(b.vc / .35, 0, 1); b.cabeca(b.J.p[0] - .20 * k + .42 * bo * k, b.J.p[1], b.J.p[2] + .16 * k - .40 * bo * k); if (!reto && b.vc < .5) b.A.gc = .25 * sin(U.uT.value * 1.7 + b.i * 3); return d; }
function vaiPara(b, x, z, dep, td, cor) { b.w.set(x, 0, z); b.est = 'anda'; b.t = 12; b.dep = dep || null; b.td = td || 1; b.cor = cor || sorte(.34, .5) * b.e; b.tq = 0; b.ox = 1e6; }
function decide(b) {
  const G = b.G, galo = b.nome === 'galo'; let r = random(); b.vc = 0; b.abA = 0; b.am = 0; b.deit = 0; b.t0 = b.t = sorte(1, 3.2); b.sg = random() < .5 ? -1 : 1; b.A.rol = 0; b.agE = 1; b.h = G.casa ? chaoG : chao; b.lb = sorte(-.5, .5);
  if (noite()) { if (G.casa) { b.est = 'entra'; b.ini = 0; b.t = 40; } else { b.est = 'choca'; b.dorme = true; b.t = sorte(30, 90); } return; }
  const f = G.L[G.L.length - 1], chefe = f.nome === 'galo' ? f : G.L[0], longe = b === chefe ? hypot(b.p.x - G.x, b.p.z - G.z) > G.raio : hypot(b.p.x - chefe.p.x, b.p.z - chefe.p.z) > (G.casa ? 4 : 2.8) + b.i * .3 && chefe.est !== 'dentro';
  if (longe && novoLugar(b, 0, b === chefe ? G.raio * .7 : 2.2, b === chefe ? G.x : chefe.p.x, b === chefe ? G.z : chefe.p.z)) { vaiPara(b, b.w.x, b.w.z, null, 0, .52); return; }
  if (galo && r < .055) { b.est = 'canta'; b.t = b.t0 = 3.3; b.disse = false; return; } if (galo && r < .34) { b.est = 'para'; b.t = sorte(2, 5); return; } if (galo) r = random();
  if (!galo && G.casa && r < .035) { const q = um(OVOS); if (q && q.n < 3 && !G.L.some((o) => o.nin === q) && rumoLivre(G, b.p, q.p.x, q.p.z, .1)) { vaiPara(b, q.p.x, q.p.z, 'choca', sorte(22, 45)); b.nin = q; return; } }
  if (r < .40 && novoLugar(b, .5, 2.6)) { vaiPara(b, b.w.x, b.w.z); return; } if (r < .60 && !galo) { b.est = 'cisca'; b.tc = 0; b.nc = 2 * (1 + floor(random() * 2.4)); return; } if (r < .80) { b.est = 'bica'; b.tb2 = 0; b.nb = 1 + floor(random() * 5); b.tbT = sorte(.46, .62); return; } if (r < .88) { b.est = 'limpa'; b.t = b.t0 = sorte(2.5, 5); return; } if (r < .92 && !galo) { b.est = 'poeira'; b.t = b.t0 = sorte(6, 13); return; } if (r < .95 && galo) { b.est = 'sacode'; b.t = b.t0 = .9; return; } b.est = 'para';
}
function duas(b, dt, dj, jv) {
  const G = b.G; b.t -= dt; if (b.est !== 'foge' && b.est !== 'dentro' && b.est !== 'entra' && b.est !== 'sai') { const m = (G.manso ? .85 : 2.2) + (jv > 3.6 ? 1.5 : 0); if (dj < m) { b.nin = null; b.dorme = false; assusta(b, JOG.p.x, JOG.p.z, sorte(.9, 1.9), jv > 2.5 || !G.manso); } } if (!b.h) b.h = G.casa ? chaoG : chao;
  if (b.est !== 'bica') { b.r.p1 = b.r.p2 = b.r.p3 = 15; b.r.inc = 6; } (ATO[b.est] || ATO.para)(b, dt, dj); if (b.est === 'dentro') return false; if ((b.tv -= dt) < 0) { b.tv = sorte(5, 18); if (!noite() && dj < 40 && b.est !== 'canta') fala(b, 'galinha', b.nome === 'galo' ? .7 : 1); }
  if (b.est !== 'entra' && b.est !== 'sai' && b.est !== 'choca') for (const o of G.L) if (o !== b && o.est !== 'dentro') { const dx = b.p.x - o.p.x, dz = b.p.z - o.p.z, d = hypot(dx, dz); if (d < .30 && d > .01) { const k = (.30 - d) * dt * 2; b.p.x += dx / d * k; b.p.z += dz / d * k; } } b.quadro(dt); if (b.deit) b.P.rol = b.deit * b.sg; return true;
}
// ---------------------------------------------------------------- tudo junto
BARULHO.push((p, r) => { for (const G of CRIA.G) for (const b of G.L) { const d = hypot(b.p.x - p.x, b.p.z - p.z); if (d < r && b.est !== 'dentro' && b.est !== 'entra') { const q = b.nome === 'vaca' ? sorte(4, 8) : b.nome === 'porco' ? sorte(3, 6) : sorte(1.6, 3.2); assusta(b, p.x, p.z, q * (d < 3 ? .6 : 1), random() < .5); } } });
export function atualizaCriacao(dt, jog) {
  if (porNascer && LUGAR.aqui === porNascer) { nascemNaIlha(porNascer); CRIA.G = porNascer.criacao; porNascer = null; }
  const B = CRIA.B; for (const n in B) B[n].zera(); const jv = JOG.velo || 0;
  for (const G of CRIA.G) { const dg = hypot(G.c[0] - jog.x, G.c[1] - jog.z); if (dg > 190) continue; const sim = dg < 150; if (sim) rebanho(G, dt); const av = G.n === 'galinha'; if (av && dg > 90) continue;
    for (const b of G.L) { const dj = hypot(b.p.x - jog.x, b.p.z - jog.z) + max(0, abs(jog.y - b.p.y) - 1.5); if (av) { if (!(sim ? duas(b, dt, dj, jv) : b.est !== 'dentro')) continue; if (visto(b.p, .5)) b.desenha(B[b.nome], b.tom); } else { if (sim) { quatro(b, dt, dj, jv); b.quadro(dt); } if (visto(b.p, 1.6)) b.desenha(B[b.nome]); } } }
  for (const n in B) B[n].fecha();
}
export const PROVA_C = { QUER, ATO, escolhe, decide, serve, nasce, assusta, OVOS, BICA, CH, GAL, TERREIRO, noGal, chaoG, nascemNaIlha };
