// Monta uma ilha do mundo de perto: mapa do chão, terreno, penhascos, troncos e plantas.
// O trabalho é dividido em pedacinhos (folga) para o jogo não travar enquanto o navio chega.
import { FAROIS } from './farois.js';
import { nomeDaObra, carregaObra, naObra, tiraObra, furosDe } from './obras.js';
import { fura } from './furo.js';
import { THREE, U, imagem, pixels, dados, R, cena, sombreia } from './nucleo.js';
import { tiraDeLonge } from './objetos.js';
import { tiraLuzes } from './luzes.js';
import { tiraFogos } from './fogo.js';
import { tiraPousos } from './bichos.js';
import { tiraAcoes } from './acoes.js';
import { tiraBaus } from './tesouro.js';
import { tiraEsqueletosDe } from './esqueleto.js';
import { MeshoptDecoder } from 'extras';
import { TAM, novoMapa, texturaDoMapa, pontoDaTextura, leitor, LUGAR } from './mundo.js';
import { matTerreno, matRocha } from './ilha.js';
import { corpoDe, poeTronco } from './fisica.js';
import { abreMalha } from './longe.js';
import { muda, TRONCO } from './mata.js';
import { poeQuedas, tiraQuedas } from './cachoeira.js';
import { povoa } from './povoa.js';
import { poeVulcao } from './vulcao.js';
import { poeLugar, giraPlanta } from './lugar.js';
const { cos, sin, PI, floor, min, max } = Math;

// ---------------------------------------------------------------- trabalho aos pouquinhos
let limite = 0, fila = []; export const RITMO = { pressa: false };
/** há tempo neste quadro? se não houver, espera o próximo (usar: const f = folga(); if (f) await f;) */
export const folga = () => (RITMO.pressa || performance.now() < limite ? null : new Promise((ok) => fila.push(ok)));
/** chamado no fim de cada quadro: libera ms milissegundos de trabalho */
export function trabalha(ms) { limite = performance.now() + ms; if (fila.length) { const f = fila; fila = []; for (const ok of f) ok(); } }

// ---------------------------------------------------------------- moldes: guardados abertos enquanto forem úteis
const MOLDES = new Map(), MN = 512, HA = -34, HB = 90;
export const arquivosDo = (m) => ['modelos/ilha_' + m + '.json', 'texturas/ilha_' + m + '_a.webp', 'texturas/ilha_' + m + '_o.webp'];
async function molde(m) {
  if (MOLDES.has(m)) { const v = MOLDES.get(m); MOLDES.delete(m); MOLDES.set(m, v); return v; } const p = abreMolde(m); MOLDES.set(m, p); p.catch(() => MOLDES.delete(m)); for (const k of MOLDES.keys()) if (MOLDES.size > 3) MOLDES.delete(k); return p;
}
async function abreMolde(m) {
  await MeshoptDecoder.ready; const [j, a, o] = await Promise.all([dados('ilha_' + m), imagem('ilha_' + m + '_a.webp'), imagem('ilha_' + m + '_o.webp')]); let f = folga(); if (f) await f; const pa = pixels(a); f = folga(); if (f) await f; const pb = pixels(o); f = folga(); if (f) await f;
  const n = MN * MN, H = new Float32Array(n), T = new Float32Array(n), S = new Float32Array(n), A = new Float32Array(n); for (let i = 0; i < n; i++) { const k = i * 4; H[i] = HA + (pa[k] * 256 + pa[k + 1]) / 65535 * (HB - HA); S[i] = pa[k + 2] / 255; T[i] = -10 + (pb[k] * 256 + pb[k + 1]) / 65535 * 100; A[i] = pb[k + 2] / 255; if ((i & 65535) === 65535) { f = folga(); if (f) await f; } }
  const chao = []; for (const c of j.chao) { const { nv, a: b, i } = abreMalha(c, 8), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int16Array(b.buffer), 4), 3, 0, false)); g.setIndex(new THREE.BufferAttribute(i, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); g.userData.molde = true; chao.push(g); void nv; f = folga(); if (f) await f; }
  return { H, T, S, A, chao, rocha: j.rocha };
}

// ---------------------------------------------------------------- da folha do molde para o lugar no mundo
async function mapaDe(q, M, temLago) {
  const vul = q.m === 'vulcao', m = novoMapa(MN), d = new Uint16Array(MN * MN * 4), c = cos(q.g), s = sin(q.g), ex = q.e ? -1 : 1, k = 1 / q.s, lim = MN - 1.001;
  for (let j = 0, i = 0; j < MN; j++) {
    const Z = j + .5 - TAM / 2; for (let l = 0; l < MN; l++, i++) {
      const X = l + .5 - TAM / 2, u = (X * c - Z * s) * k * ex + TAM / 2 - .5, v = (X * s + Z * c) * k + TAM / 2 - .5, u1 = u < 0 ? 0 : u > lim ? lim : u, v1 = v < 0 ? 0 : v > lim ? lim : v, a = u1 | 0, b = v1 | 0, f = u1 - a, g = v1 - b, o = b * MN + a, w0 = (1 - f) * (1 - g), w1 = f * (1 - g), w2 = (1 - f) * g, w3 = f * g;
      m.H[i] = (M.H[o] * w0 + M.H[o + 1] * w1 + M.H[o + MN] * w2 + M.H[o + MN + 1] * w3) * q.s; { const t = M.T[o] * w0 + M.T[o + 1] * w1 + M.T[o + MN] * w2 + M.T[o + MN + 1] * w3; m.T[i] = temLago && t < -8.8 ? t : max(t * q.s, -8.75); } /* abaixo de -8.9 e agua doce */ m.S[i] = M.S[o] * w0 + M.S[o + 1] * w1 + M.S[o + MN] * w2 + M.S[o + MN + 1] * w3; m.A[i] = M.A[o] * w0 + M.A[o + 1] * w1 + M.A[o + MN] * w2 + M.A[o + MN + 1] * w3; if (vul && m.H[i] > 14) m.S[i] *= 1 - min(1, max(0, (m.H[i] - 21 + 5 * sin(X * .09) * sin(Z * .08 + 1)) / 11)); /* perto da cratera não nasce nada */ pontoDaTextura(m, d, i);
    }
    if ((j & 15) === 15) { const f = folga(); if (f) await f; }
  }
  m.tex = texturaDoMapa(m, d); m.P = new Float32Array(256 * 256).fill(-99); return m;
}
/** um pedaço de penhasco: posições já no lugar (para desenhar e para bater nele); marca no mapa a pedra que sai da água */
function pedaco(q, r, P) {
  const { nv, a, i } = abreMalha(r, 12), s = new Int16Array(a.buffer), n8 = new Int8Array(a.buffer), p = new Float32Array(nv * 3), n = new Int8Array(nv * 4), c = new Uint8Array(nv * 4), co = cos(q.g), se = sin(q.g), k = q.s / 128, ex = q.e ? -1 : 1;
  for (let v = 0; v < nv; v++) { const x = s[v * 6] * k * ex, z = s[v * 6 + 2] * k, X = x * co + z * se, Z = -x * se + z * co, y = s[v * 6 + 1] * k, o = v * 12, nx = n8[o + 8] * ex, nz = n8[o + 10]; p[v * 3] = X; p[v * 3 + 1] = y; p[v * 3 + 2] = Z; n[v * 4] = nx * co + nz * se; n[v * 4 + 1] = n8[o + 9]; n[v * 4 + 2] = -nx * se + nz * co; c[v * 4] = a[o + 6]; c[v * 4 + 1] = a[o + 7]; c[v * 4 + 3] = 255; }
  if (q.e) for (let t = 0; t < i.length; t += 3) { const x = i[t]; i[t] = i[t + 1]; i[t + 1] = x; }
  const marca = (x, y, z) => { const a1 = floor((x + TAM / 2) / 2), b1 = floor((z + TAM / 2) / 2); if (a1 >= 0 && b1 >= 0 && a1 < 256 && b1 < 256) { const o = b1 * 256 + a1; if (y > P[o]) P[o] = y; } };
  for (let t = 0; t < i.length; t += 3) { const A = i[t] * 3, B = i[t + 1] * 3, C = i[t + 2] * 3; if (max(p[A + 1], p[B + 1], p[C + 1]) < -7 || min(p[A + 1], p[B + 1], p[C + 1]) > 7) continue; for (const [u, v, w] of [[1, 0, 0], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [.334, .333, .333]]) marca(p[A] * u + p[B] * v + p[C] * w, p[A + 1] * u + p[B + 1] * v + p[C + 1] * w, p[A + 2] * u + p[B + 2] * v + p[C + 2] * w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(n, 4), 3, 0, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setIndex(new THREE.BufferAttribute(i, 1)); return g;
}
const ESPECIES = ['coq_a', 'coq_b', 'coq_c', 'coq_d', 'arv_a', 'arv_b', 'arv_mangue', 'arv_ceiba', 'arv_figo', 'arv_bambu', 'arv_pinho', 'arv_vento', 'arv_seca', 'arv_flam'];
/** cada ilha tem as suas árvores: a comum, uma que é a cara dela e outra mais rara (assim nenhuma fica igual à outra e o celular desenha poucas por vez) */
const JEITO = {
  tropical: [['arv_a', 'arv_b'], ['arv_flam', 'arv_bambu', 'arv_figo', 'arv_ceiba', 'arv_pinho']], selva: [['arv_b', 'arv_a'], ['arv_figo', 'arv_bambu', 'arv_ceiba', 'arv_flam']], coqueiral: [['arv_a', 'arv_b'], ['arv_vento', 'arv_flam', 'arv_bambu']],
  seco: [['arv_vento', 'arv_a', 'arv_pinho'], ['arv_seca', 'arv_flam', 'arv_vento', 'arv_pinho']], cinzas: [['arv_seca', 'arv_pinho'], ['arv_seca', 'arv_vento', 'arv_pinho']] };
const LARGA = { arv_figo: .30, arv_ceiba: .22 }; /* copa enorme: só algumas */ const meio = (v) => v - floor(v);
/** as árvores grandes da ilha q (o lugar delas já vem escolhido no molde): serve para a versão de perto e para a de longe */
export function arvoresDe(q, F) {
  const [B, C] = JEITO[q.v] || JEITO.tropical, base = B[q.i % B.length], cara = C[(q.i * 7 + 3) % C.length], rara = C[(q.i * 7 + 4 + (q.i >> 2)) % C.length], vry = Math.atan2(-U.uVento.value.y, U.uVento.value.x);
  return (F.arvores || []).filter(([x, z]) => !naObra(q.i, ...poeLugar(q, x / 10, z / 10), 2)).map(([x, z, h, g, e, t]) => {
    const [X, Z] = poeLugar(q, x / 10, z / 10), k = meio(x * .7131 + z * .3719), k2 = meio(x * .1973 + z * .8317); let n = ESPECIES[t], esc = e / 100, ry = giraPlanta(q, g / 255 * 2 * PI);
    if (t === 4 || t === 5) { n = k < .54 ? base : k < .90 ? cara : rara; if (LARGA[n] && k2 > LARGA[n]) n = base; if (n === 'arv_pinho' || n === 'arv_flam') esc *= .9; } if (q.m === 'vulcao' && h / 10 * q.s > 27) { n = 'arv_seca'; esc *= .6 + .35 * k; } if (n === 'arv_vento') ry = vry + (k2 - .5) * .5;
    return { e: n, x: X, y: h / 10 * q.s, z: Z, esc, ry };
  });
}
/** o lugar vazio, com as listas onde tudo o que nasce nele fica guardado */
export const novoLugar = (q, op = {}) => { const g = new THREE.Group(); g.name = 'lugar_' + q.n; g.visible = false; cena.add(g); return { i: q.i, q, nome: q.n, g, casa: false, raio: q.raio, topo: q.topo, solidos: [], troncos: new Map(), plantas: new Map(), capim: new Map(), pedacos: [], pronto: false, ...op }; };
/** monta a ilha q inteira. F = ficha do molde (ilhas.json) */
export async function montaLugar(q, F) {
  const M = await molde(q.m), l = novoLugar(q, { lagos: (F.lagos || []).map(([x, z, r]) => { const [X, Z] = poeLugar(q, x, z); return { x: X, z: Z, r: r * q.s, y: 0 }; }) }), rest = async () => { const f = folga(); if (f) await f; }; await rest(); l.mapa = await mapaDe(q, M, !!(F.lagos || F.quedas)); R.initTexture(l.mapa.tex); await rest();
  const furos = furosDe(q.i), naPedra = furos ? furos.filter((f) => f.rocha) : [], parado = new THREE.Matrix4();
  for (const g of M.chao) { const o = new THREE.Mesh(g, matTerreno); o.scale.set(q.s / 128 * (q.e ? -1 : 1), q.s / 128, q.s / 128); o.rotation.y = q.g; o.updateMatrix(); if (furos) { const h = fura(g, o.matrix, furos.filter((f) => f.chao !== false)); if (h) o.geometry = h; } o.matrixAutoUpdate = false; sombreia(o, false, true, true); o.visible = false; l.g.add(o); l.pedacos.push(o); }
  for (const r of M.rocha) { let g = pedaco(q, r, l.mapa.P); if (naPedra.length) { const h = fura(g, parado, naPedra); if (h) { g.dispose(); g = h; } } await rest(); const c = corpoDe(g); g.computeBoundingSphere(); l.solidos.push(c); const o = new THREE.Mesh(g, matRocha); o.matrixAutoUpdate = false; sombreia(o, true, true, true); o.visible = false; l.g.add(o); l.pedacos.push(o); await rest(); }
  const fa = FAROIS.find((f) => f.i === q.i); for (const t of arvoresDe(q, F)) { if (fa && Math.hypot(t.x - fa.x, t.z - fa.z) < 7.5) continue; const L = l.plantas.get(t.e) || l.plantas.set(t.e, []).get(t.e), k = Math.abs(t.x * 7.13 + t.z * 3.71) % 1; L.push(muda(t.x, t.y - .1, t.z, t.esc, t.ry, (k - .5) * .12, ((k * 13) % 1 - .5) * .12)); poeTronco(t.x, t.z, (TRONCO[t.e.slice(4)] || .25) * t.esc, 9, l.troncos); } await rest();
  if (nomeDaObra(q.i)) { try { await carregaObra(nomeDaObra(q.i)); } catch (e) { console.warn('construção', e); } }
  poeVulcao(l, q, F); poeQuedas(l, q, F); for (const _ of povoa(l, q, F, leitor(l.mapa))) { void _; await rest(); } LUGAR.monta = null; l.pronto = true; return l;
}
/** desmonta uma ilha que ficou para trás */
export function largaLugar(l) {
  tiraQuedas(l); tiraDeLonge(l.g); tiraLuzes(l); tiraFogos(l); tiraPousos(l); tiraAcoes(l); tiraBaus(l); tiraEsqueletosDe(l); tiraObra(l); cena.remove(l.g); if (l.mapa && l.mapa.tex) l.mapa.tex.dispose(); l.g.traverse((o) => { if (o.isMesh && !o.geometry.userData.molde) o.geometry.dispose(); }); l.pronto = false; l.solidos.length = 0;
}
