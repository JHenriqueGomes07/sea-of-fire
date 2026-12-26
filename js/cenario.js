// Cenário: cais, acampamento, lampiões, pedras, conchas, galhos e troncos trazidos pelo mar.
import { THREE, U, V3, Q, cena } from './nucleo.js';
import { chao, mata, chegada, inclinacao, sorteio, ACAMP, doce, gruta, LUGAR } from './mundo.js';
import { poeBau } from './tesouro.js';
import { OBJ, MOB, Conjunto, matriz } from './objetos.js';
import { Especie } from './mata.js';
import { luz, noite } from './luzes.js';
import { fogueira } from './fogo.js';
import { pouso } from './bichos.js';
import { junta, caixa, partes, poeTronco, geoMundo } from './fisica.js';
export const CAIS = { x: 22, y: 1.95, z0: -3, z1: 58.2, meia: 1.62 };
const LAMP = [1.0, .56, .20], PI2 = Math.PI / 2; export const ALTO_MORRO = [-40.5, -152.4];
/** lampião pendurado (peça + luz). alcance e força só pesam quando escurece */
export function lampiao(c, x, y, z, { ry = 0, forca = 7, raio = 11, esc = 1.25, dia = .05 } = {}) { c.poe('lanterna', matriz(x, y, z, ry, esc)); return luz({ p: V3(x, y + .16 * esc, z), cor: LAMP, raio, forca: noite(dia, forca), brilho: 1.1, trem: .18 }); }
const _pt = V3();
function cais() {
  const r = sorteio(77), c = new Conjunto('cais', 15), X = CAIS.x, Y = CAIS.y, L = 2.915, n = Math.round((CAIS.z1 - CAIS.z0) / L), est = (h) => (v) => { if (v.y < -1) v.y = -1 + (v.y + 1) * ((h - .5 - Y) + 1) / -2.5; };
  const tramo = (x, z, ry, tipo, lx) => { const h = Math.min(chao(x, z), chao(x + Math.sin(ry) * 1.4, z + Math.cos(ry) * 1.4)), e = r() < .5 ? -1 : 1, t = .86 + r() * .2; c.poe(`cais_${tipo}_planks`, matriz(x, Y, z, ry, [lx * e, 1, 1]), { cor: [t, t * .99, t * .97] }); const f0 = est(h), M = matriz(x, Y, z, ry, [lx * e, 1, 1]), noMeio = x < X - 1.7; c.poe(`cais_${tipo}_poles`, M, { fn: (v) => { if (noMeio && v.y > -.03) { const w = _pt.copy(v).applyMatrix4(M); if (Math.abs(w.z - (CAIS.z1 - 3.34)) < .7) v.y = -.03; } f0(v); } }); }; // no meio da plataforma as estacas param no assoalho, para não atrapalhar a oficina
  for (let i = 0; i < n; i++) tramo(X, CAIS.z0 + (i + .5) * L, r() < .5 ? 0 : Math.PI, r() < .55 ? 'a' : 'b', 1.28);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) tramo(X - 1.7 - (i + .5) * L, CAIS.z1 - 1.75 - j * 3.18, Math.PI / 2 * (r() < .5 ? 1 : -1), r() < .5 ? 'a' : 'b', 1.26); // plataforma
  c.poe('cais_r_planks', matriz(X, Y, CAIS.z0 - 1.46, 0, [1.28, .42, 1])); c.poe('cais_r_poles', matriz(X, Y, CAIS.z0 - 1.46, 0, [1.28, .6, 1]), { fn: (v) => { if (v.y < -1) v.y = -1 + (v.y + 1) * .5; } });
  for (const p of ['planks', 'poles']) c.poe(`cais_p_${p}`, matriz(X, Y - .02, CAIS.z0 + .3, 0, [1.30, .86, 1]), { fn: (v) => { if (v.y < -1) v.y = -1 + (v.y + 1) * .42; } });
  caixa(CAIS.meia * 2 + .05, .24, CAIS.z1 - CAIS.z0, X, Y - .12, (CAIS.z0 + CAIS.z1) / 2); caixa(5.9, .24, 6.4, X - 1.6 - 2.95, Y - .12, CAIS.z1 - 3.3); { const g = new THREE.BoxGeometry(3.2, .2, 3.4); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.applyMatrix4(matriz(X, Y - .43, CAIS.z0 - 1.45, 0, 1, -.235)); partes.push(g); }
  // carga na plataforma
  const b = (o, x, z, ry, e = 1, dy = 0, op) => c.poe(o, matriz(x, Y + dy, z, ry, e), op); b('barril', 19.75, 57.5, .3, 1.12); b('barrilb', 18.95, 57.72, 1.7, 1.08); b('caixote1', 19.72, 52.25, 1.7, 1.25); b('rolo', 19.72, 52.25, .4, .92, .50); b('balde', 18.72, 56.75, 1.1, 1.1); b('barril', 23.05, 27.6, .9, 1.05); b('caixote1', 20.95, 14.2, 1.5, 1.35); b('rolo', 23.0, 6.6, 0, 1.1); b('barrilb', 20.95, 45.2, 2.2, 1.05); b('garrafa_b', 19.0, 57.7, 1, 1.1, 1.02);
  for (const [x, z, h, w] of [[19.75, 57.5, 1, .5], [18.95, 57.72, 1, .5], [19.72, 52.25, .55, .75], [23.05, 27.6, .95, .45], [20.95, 45.2, .95, .45]]) caixa(w * 1.35, h, w * 1.35, x, Y + h / 2, z);
  for (const [z, s] of [[2.5, 1], [13.2, -1], [24.6, 1], [35.8, -1], [47.2, 1], [54.2, 1]]) { const x = X + s * 1.5, ry = s > 0 ? Math.PI : 0; c.poe('poste_lamp', matriz(x, Y - .05, z, ry, 1)); c.poe('poste_lamp_c', matriz(x, Y - .05, z, ry, 1)); lampiao(c, x - s * .55, Y + 1.72, z, { ry: r() * 6, forca: 8 }); }
  c.fecha(undefined, [true, true, false]);
  { // gaivotas gostam das pontas das estacas: acha os topos na própria malha do cais
    const tops = new Map(); for (const m of c.malhas) if (m.name === 'cais_g') for (let i = 0, p = m.geometry.attributes.position, k = m.geometry.attributes.cam; i < p.count; i++) { if (k.getX(i) !== 1) continue; const y = p.getY(i); if (y < Y + .22) continue; const c1 = Math.round(p.getX(i) / .4) + ',' + Math.round(p.getZ(i) / .4), o = tops.get(c1); if (!o || y > o[1] + .02) tops.set(c1, [p.getX(i), y, p.getZ(i), 1]); else if (y > o[1] - .03) { o[0] += p.getX(i); o[2] += p.getZ(i); o[3]++; } }
    let q = 0; for (const o of tops.values()) if (o[3] > 3 && o[0] / o[3] > 10 && (q++ % 3) === 0) pouso(V3(o[0] / o[3], o[1] - .01, o[2] / o[3])); }
}
function acampamento() {
  const c = new Conjunto('acamp', 9), ax = ACAMP.x, az = ACAMP.z, h = (x, z) => chao(x, z); const b = (o, x, z, ry = 0, e = 1, dy = 0, op = {}) => c.poe(o, matriz(x, h(x, z) + dy, z, ry, e, op.rx || 0, op.rz || 0), op);
  const fx = -31, fz = -4.1, fy = h(fx, fz); b('fogueira', fx, fz, .4, 1.06, -.03); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .10 + .16 * ((i * 37 % 10) / 10); c.poe('galho_' + 'abc'[i % 3], matriz(fx + Math.cos(a) * q, fy + .16 + .02 * (i % 4), fz + Math.sin(a) * q, a, .82, .62 + .1 * (i % 3), 0), { cor: [.42, .36, .33] }); }
  b('tripe', fx, fz, .5, 1.05); b('tripe_corda', fx, fz, .5, 1.05); c.poe('caldeirao', matriz(fx, fy + .62, fz, .8, 1.06));
  fogueira(fx, fy + .12, fz, 1.12); luz({ p: V3(fx, fy + .75, fz), cor: [1, .42, .11], raio: 15, forca: noite(1.6, 21), brilho: 0, trem: 1 });
  b('tronco', -31.3, -1.75, .12, [.92, 1.35, 1.35], -.05); b('tronco', -33.75, -4.5, 1.42, [.85, 1.3, 1.3], -.05); b('tronco', -28.5, -3.2, -1.2, [.8, 1.3, 1.3], -.05); caixa(2.8, .4, .42, -31.3, h(-31.3, -1.75) + .12, -1.75, .12); caixa(2.6, .4, .42, -33.75, h(-33.75, -4.5) + .12, -4.5, 1.42); caixa(2.4, .4, .42, -28.5, h(-28.5, -3.2) + .12, -3.2, -1.2);
  const tenda = (x, z, ry, e) => { const M = matriz(x, Math.min(h(x, z), 2.6) - .02, z, ry, e); c.poe('tenda', M); c.poe('tenda_cordas', M); c.poe('tenda_paus', M); return M; }; tenda(-36.1, -8.7, .83, 1.06);
  { const M = matriz(-26.9, h(-26.9, -9.6) - .02, -9.6, 2.55, 1.02); c.poe('toldo', M); c.poe('toldo_cordas', M); c.poe('toldo_paus', M); }
  { const M = matriz(-39.35, 2.62, -10.9, Math.atan2(3.8, 2.3), .93); c.poe('rede', M); c.poe('rede_cordas', M); }
  // mesa do capitão: mapa, bússola, lampião, garrafa
  const mx = -27.1, mz = -9.3, my = h(mx, mz) + .80 * 1.12 - .02; b('mesa', mx, mz, 1.02, [1.35, 1.12, 1.2], -.02); c.poe('mapa', matriz(mx + .06, my + .012, mz + .02, 1.02 + .12, 1.08)); c.poe('bussola', matriz(mx - .16, my + .03, mz + .30, .4, 1.9)); lampiao(c, mx + .30, my, mz - .52, { ry: .5, forca: 6, raio: 8, esc: 1.05, dia: .12 }); c.poe('garrafa_a', matriz(mx + .22, my, mz + .47, 0, 1.15)); c.poe('garrafa_b', matriz(mx - .30, my, mz - .33, 0, 1.1)); c.poe('sabre', matriz(mx - .02, my + .045, mz + .22, 2.4, .85, Math.PI / 2)); b('banco', -27.9, -8.2, .7, 1.1); b('banco', -26.0, -10.5, 2.1, 1.1); caixa(1.5, .9, .9, mx, my - .45, mz, 1.02);
  // carga
  b('barril', -31.6, -10.5, .4, 1.12); b('barrilb', -30.7, -10.8, 2.2, 1.1); b('barril', -32.4, -11.2, 1.2, 1.1); c.poe('barrilb', matriz(-32.7, h(-32.7, -9.5) + .40, -9.5, .5, 1.08, Math.PI / 2)); b('caixote2', -29.3, -11.3, 1.4, 1.35); b('caixote2', -29.35, -11.25, 1.7, 1.15, .60); b('caixote1', -24.4, -10.9, .3, 1.4); b('caixote2', -24.0, -9.7, 1.3, 1.3); b('caixote1', -24.05, -9.65, 1.6, 1.3, .57); b('caixote1', -34.6, -6.0, .9, 1.35); b('balde', -29.9, -2.9, .3, 1.1); b('cesto', -33.0, -2.5, .8, 1.3); b('bananas', -33.0, -2.5, 1.9, 1.35, .10); b('tigela', -30.5, -1.72, 0, 1, .36); b('garrafa_a', -32.0, -1.55, 0, 1.2, .34); b('garrafa_b', -28.9, -4.9, .6, 1.2, .06, { rz: 1.45 }); b('garrafa_a', -33.8, -5.3, .2, 1.15, .36); b('rolo', -24.9, -8.4, .7, 1.25); b('coco', -32.9, -3.1, 0, 1.1); b('coco', -32.6, -2.9, 1, 1.05); b('coco', -25.7, -7.9, 2, 1.1);
  for (const [x, z, k, w] of [[-31.6, -10.7, 1, 2.0], [-32.7, -9.5, .8, .9], [-29.3, -11.3, 1.1, 1.1], [-24.1, -10.2, .9, 1.3], [-34.6, -6, .45, .9]]) caixa(w, k, .9, x, h(x, z) + k / 2, z);
  { const x = -29.2, z = -8.0, ry = -.62, y = h(x, z) - .05; c.poe('bau', matriz(x, y, z, ry, 1.25)); c.poe('moedas', matriz(x, y + .06, z, ry, [1.22, 1.25, 1.2])); const M = matriz(x, y, z, ry, 1.25).multiply(matriz(0, .42, -.27, 0, 1, -1.75)); c.poe('bau_tampa', M); caixa(1.2, .55, .65, x, y + .27, z, ry); }
  b('pa', -25.2, -2.0, 1.9, 1.25, .72, { rx: .16 }); b('sabre', -29.55, -1.55, .7, 1.12, .60, { rx: Math.PI + .18 }); b('mastro', -37.4, -2.4, 0, 1); poeTronco(-37.4, -2.4, .1, 8); { const y = h(-37.4, -2.4) + 6.75; c.poe('bandeira', matriz(-37.4, y, -2.4, -Math.atan2(U.uVento.value.y, U.uVento.value.x), 1.45)); }
  for (const [x, z, e] of [[-37.2, -7.0, 1], [-37.8, -7.3, .9], [-35.1, -10.7, 1]]) b('caixote1', x, z, x, e * 1.2);
  // lampiões no caminho até o cais
  for (const [x, z, ry] of [[-22.6, -.4, .4], [-11.2, -3.1, 2.9], [.7, -3.2, .2], [11, -2.6, 3.0], [-34.6, .4, 1.2], [-31.2, -13.6, .5]]) { const y = h(x, z); c.poe('poste_lamp', matriz(x, y - .25, z, ry, 1.02)); c.poe('poste_lamp_c', matriz(x, y - .25, z, ry, 1.02)); poeTronco(x, z, .09, 3); lampiao(c, x + Math.cos(ry) * .56, y + 1.55, z - Math.sin(ry) * .56, { ry: x, forca: 8 }); }
  lampiao(c, -35.5, h(-35.5, -8.1) + .02, -8.1, { forca: 5, raio: 7, dia: .15 }); lampiao(c, -24.0, h(-24, -9.7) + .97, -9.6, { forca: 5, raio: 7 });
  c.fecha(undefined, [true, true, false]);
}
/** ponte de tábuas onde o caminho do acampamento cruza o riacho */
function ponte() {
  const c = new Conjunto('ponte', 15), z = -1.5, y = 1.42, L = 2.915; for (let i = 0; i < 3; i++) { const x = -9.55 + (i + .5) * L; c.poe('cais_' + 'aba'[i] + '_planks', matriz(x, y, z, PI2 * (i % 2 ? -1 : 1), [.86, 1, 1]), { cor: [.93, .92, .90] }); c.poe('cais_' + 'aba'[i] + '_poles', matriz(x, y, z, PI2 * (i % 2 ? -1 : 1), [.86, .62, 1]), { fn: (v) => { if (v.y < -1) v.y = -1 + (v.y + 1) * .35; } }); }
  caixa(3 * L + .1, .22, 2.2, -9.55 + 1.5 * L, y - .11, z); for (const [x, s] of [[-9.55 - .75, 1], [-9.55 + 3 * L + .75, -1]]) { const g = new THREE.BoxGeometry(1.75, .16, 2.1); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.applyMatrix4(matriz(x, y - .24, z, 0, 1, 0, s * .23)); partes.push(g); c.poe('cais_r_planks', matriz(x + s * .02, y - .02, z, s * -PI2, [.86, .30, .55])); }
  c.fecha(undefined, [true, true, false]);
}
/** o mirante da trilha, o alto da montanha e o segredo atrás da cachoeira */
function altos() {
  const c = new Conjunto('altos', 60), h = chao, l = LUGAR.monta, q = { i: 0, x: 0, z: 0 }, poste = (x, z, ry) => { const y = h(x, z); c.poe('poste_lamp', matriz(x, y - .25, z, ry, 1.02)); c.poe('poste_lamp_c', matriz(x, y - .25, z, ry, 1.02)); poeTronco(x, z, .09, 3); lampiao(c, x + Math.cos(ry) * .56, y + 1.55, z - Math.sin(ry) * .56, { ry: x, forca: 8 }); };
  poste(-11.6, -119.0, 2.5); c.poe('banco', matriz(-15.9, h(-15.9, -115.2), -115.2, 2.9, 1.15)); c.poe('caixote2', matriz(-12.3, h(-12.3, -119.6), -119.6, .7, 1.3)); // mirante
  { const [x, z] = ALTO_MORRO, px = x - 1.7, pz = z + 1.5, y = h(px, pz); c.poe('mastro', matriz(px, y - .1, pz, 0, 1)); poeTronco(px, pz, .1, 8); c.poe('bandeira', matriz(px, y + 6.65, pz, -Math.atan2(U.uVento.value.y, U.uVento.value.x), 1.45)); pouso(V3(px, y + 7.3, pz)); poste(x + 2.0, z + 1.4, 1.9); poeBau(l, q, 1, x + 1.0, h(x + 1.0, z - 1.3), z - 1.3, -.94); }
  poeBau(l, q, 0, -28.3, gruta(-28.3, -122.4, 1.6) ?? 1.24, -122.4, -.15); lampiao(c, -30.6, (gruta(-30.6, -121.6, 1.6) ?? 1.24) + .02, -121.6, { forca: 6, raio: 10, dia: 1.6 });
  c.fecha(undefined, [true, true, false]);
}
/** pedras, conchas, galhos: espalhados onde o mar os deixaria */
function praia() {
  const r = sorteio(909), livre = (x, z, m = 0) => Math.hypot(x - ACAMP.x, z - ACAMP.z) > 8 + m && !(Math.abs(x - 22) < 3 + m && z > -8 && z < 62) && !(x > 12 && x < 36 && z > 30 && z < 90);
  const esp = (n, op) => new Especie(n, [{ geo: OBJ[n].geo, mat: OBJ[n].mat }], op), fim = [];
  // matacões na água e na beira dos penhascos
  const ro = [0, 1, 2, 3, 4, 5].map((k) => esp('rocha_' + k, { d0: 34, d1: 700, raio: .9, cy: .4, sombra: [1, 1], procSombra: true })); const v0 = V3(); const poeR = (x, z, e, af = .22) => { const k = Math.floor(r() * 6), y = chao(x, z) - af * e, ry = r() * 6.28; ro[k].poe(x, y, z, e, ry, (r() - .5) * .5, (r() - .5) * .5); const o = ro[k].lista[ro[k].lista.length - 1]; if (e > .75) { const g = OBJ['rocha_' + k].geo[1].clone(); for (const a of ['normal', 'uvo', 'color', 'cam']) g.deleteAttribute(a); g.applyMatrix4(o.m); partes.push(g); } };
  for (let k = 0, n = 0; k < 11000 && n < 74; k++) { const x = -188 + r() * 376, z = -222 + r() * 326, h = chao(x, z), T = chegada(x, z); if (h > .9 || h < -2.2 || T > 14 || !livre(x, z, 6)) continue; const g = inclinacao(x, z, 2), ing = Math.hypot(g[0], g[1]), pf = Math.sin(x * .09 + 1) * Math.sin(z * .11 + 2); if (ing < .12 && pf < .55) continue; const m = 1 + Math.floor(r() * 4); for (let q = 0; q < m; q++) { const e = q ? .35 + r() * .9 : 1.1 + r() * r() * 2.6; poeR(x + (r() - .5) * 3.4 * (q ? 1 : 0), z + (r() - .5) * 3.4 * (q ? 1 : 0), e); } n++; }
  for (const [x, z, e] of [[-52, 13, 2.6], [-54.3, 11.4, 1.3], [-50.2, 14.6, .8], [46, 10.5, 1.9], [48, 12, 1.0], [44.5, 12.2, .6], [68, 22, 2.8], [70.5, 20.4, 1.5], [66.2, 24, 1.0], [73, 24.5, 1.9], [-8, 14.5, .55], [-6.9, 15.1, .35]]) poeR(x, z, e, .3);
  const linha = (x, z, a, b) => { const h = chao(x, z), g = inclinacao(x, z, 1); return h > a && h < b && Math.hypot(g[0], g[1]) < .35; };
  const espalha = (L, n, tent, fn, esc, op = {}) => { for (let k = 0, c = 0; k < tent && c < n; k++) { const x = -186 + r() * 372, z = -216 + r() * 318; if (!livre(x, z, op.m || -6) || !fn(x, z)) continue; const q = op.grupo ? 1 + Math.floor(r() * op.grupo) : 1; for (let i = 0; i < q; i++) { const px = x + (i ? (r() - .5) * 1.3 : 0), pz = z + (i ? (r() - .5) * 1.3 : 0), e = esc[0] + r() * r() * (esc[1] - esc[0]); L[Math.floor(r() * L.length)].poe(px, chao(px, pz) + (op.y || 0) * e, pz, e, r() * 6.28, (r() - .5) * (op.inc ?? .5), (r() - .5) * (op.inc ?? .5)); c++; } } };
  const pe = [0, 1, 2, 3, 4].map((k) => esp('pedra_' + k, { d0: 7, d1: 46, raio: .6, cy: .2, sombra: [1, 0] })); const tuf = (x, z) => Math.sin(x * .23 + 2) * Math.sin(z * .29 + 1) + Math.sin(x * .07 - z * .05); espalha(pe, 1050 * Q.mata, 100000, (x, z) => linha(x, z, -.5, 1.35) && tuf(x, z) > .55, [.07, .42], { grupo: 7, y: -.10, inc: .8 }); espalha(pe, 200, 30000, (x, z) => chao(x, z) > 1.5 && mata(x, z) > .3 && mata(x, z) < .9, [.12, .5], { y: -.14 });
  const co = ['vieira_a', 'vieira_b', 'buzio', 'estrela', 'bolacha', 'concha_g'].map((k) => esp(k, { d0: 6, d1: 26, raio: .12, cy: 0, sombra: [1, 0] })); espalha(co.slice(0, 3), 900, 100000, (x, z) => linha(x, z, .30, .92) && doce(x, z) < .2, [1.0, 1.9], { grupo: 5, inc: .7, y: .002 }); espalha([co[3], co[4], co[5]], 170, 70000, (x, z) => linha(x, z, -.6, .80) && doce(x, z) < .2, [1.1, 1.8], { inc: .25, y: .003 });
  const ga = ['galho_a', 'galho_b', 'galho_c'].map((k) => esp(k, { d0: 10, d1: 60, raio: .8, cy: .1, sombra: [1, 0] })); espalha(ga, 330 * Q.mata, 70000, (x, z) => linha(x, z, .62, 1.25), [.55, 1.5], { grupo: 3, inc: .16, y: -.03 }); espalha(ga, 280 * Q.mata, 36000, (x, z) => mata(x, z) > .5, [.6, 1.6], { inc: .2, y: -.02 });
  const tr = [esp('tronco', { d0: 24, d1: 160, raio: 1.7, cy: .1, sombra: [1, 1] })]; for (const [x, z, ry, e] of [[-14, 6.6, .5, 1.25], [5.5, 5.4, -.35, 1.05], [-49, 6.2, 1.9, 1.5], [38, 4.5, .2, 1.3], [-70, 36, 1.2, 1.4], [57, 5.6, -.5, 1.0]]) { tr[0].poe(x, chao(x, z) - .05, z, e, ry, 0, .04); caixa(2.9 * e, .34 * e, .34 * e, x, chao(x, z) + .1, z, ry); } espalha(tr, 9, 9000, (x, z) => linha(x, z, .75, 1.4), [.7, 1.5], { inc: .08, y: -.04 });
  const cc = [esp('coco', { d0: 12, d1: 50, raio: .2, cy: .1, sombra: [1, 0] })]; espalha(cc, 100, 36000, (x, z) => mata(x, z) > .04 && mata(x, z) < .6 && chao(x, z) > 1.2, [.85, 1.15], { inc: 2, y: -.02 });
  for (const e of [...ro, ...pe, ...co, ...ga, ...tr, ...cc]) e.prepara();
}
export function montaCenario() { cais(); acampamento(); ponte(); altos(); praia(); for (const [x, y, z] of [[-37.38, 9.98, -2.4], [23.5, 4.52, 2.5], [20.5, 4.52, 13.2], [23.5, 4.52, 24.6]]) pouso(V3(x, y, z)); }
