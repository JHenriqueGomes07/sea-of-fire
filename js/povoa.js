// Povoa uma ilha recém-montada: mato, pedras, conchas, galhos, acampamento, baús, corais e peixes.
// É um gerador: a cada yield quem chama pode descansar e deixar o jogo desenhar um quadro.
import { V3, Q } from './nucleo.js';
import { TAM, LUGAR, sorteio } from './mundo.js';
import { OBJ, Conjunto, matriz } from './objetos.js';
import { ESP, muda, plantasDoLago } from './mata.js';
import { partes, caixa, ergue, alturaSolida, poeTronco } from './fisica.js';
import { semeiaFundo } from './fundo.js';
import { lampiao } from './cenario.js';
import { fogueira } from './fogo.js';
import { luz, noite } from './luzes.js';
import { lugarDeSentar } from './acoes.js';
import { pouso } from './bichos.js';
import { poeBau } from './tesouro.js';
import { FAROIS, poeFarol } from './farois.js';
import { poeSereia } from './sereia.js';
import { poeEsqueleto } from './esqueleto.js';
import { poeLugar, giraLugar } from './lugar.js';
import { naObra, poeObra } from './obras.js';
const { cos, sin, PI, floor, min, max, hypot, round, sqrt } = Math;
/** fartura de cada tipo de mato: arbustos, folhas largas, samambaias, antúrios, bananeiras, flores, corais */
const FARTURA = { tropical: [1, 1, 1, 1, 1, 1, 1], coqueiral: [.55, .7, .45, .5, .8, 1.5, 1.1], selva: [1.25, 1.7, 1.5, 1.6, 1.3, .8, .9], seco: [.55, .12, .10, .12, .05, .7, .9], cinzas: [.28, .1, .22, .1, 0, .15, .45] };
const VIDA = { recife: 1.5, atol: 1.25, banco: .8, ilhote: .7, mangue: .55, vulcao: .6 };
export function* povoa(l, q, F, m) {
  const r = sorteio(q.i * 7919 + 13), f = FARTURA[q.v] || FARTURA.tropical, rai = q.raio + 6, H = l.mapa.H, S = l.mapa.S, chao = m.chao, mata = m.mata, dens = Q.mata; let mt = 0, pr = 0; LUGAR.monta = l; partes.length = 0;
  const pausa = function* () { LUGAR.monta = null; yield; LUGAR.monta = l; }, lagos = l.lagos || [], noLago = (x, z, fo = 1) => lagos.some((g) => hypot(x - g.x, z - g.z) < g.r + 6 && chao(x, z) < g.y + .25 * fo);
  for (let i = 0; i < H.length; i++) { if (S[i] > .5 && H[i] > 1) mt++; else if (H[i] > .25 && H[i] < 1.4) pr++; } yield* pausa();
  // ---- o que não pode ficar em cima de nada: acampamento, baús e trilhas
  const P = F.pontos || {}, ac = (P.acamp || []).map((p) => poeLugar(q, p[0], p[1])).filter((p) => !naObra(q.i, p[0], p[1], 6)), ba = (P.bau || []).map((p) => poeLugar(q, p[0], p[1])).filter((p) => !naObra(q.i, p[0], p[1], 2)), fa = FAROIS.find((f) => f.i === q.i), livre = (x, z, fo = 0) => { if (naObra(q.i, x, z, fo * .5 + .5)) return false; if (fa && hypot(x - fa.x, z - fa.z) < 7 + fo) return false; for (const a of ac) if (hypot(x - a[0], z - a[1]) < 7.5 + fo) return false; for (const b of ba) if (hypot(x - b[0], z - b[1]) < 1.8 + fo) return false; return true; };
  const topo = (x, z) => { const a = alturaSolida(x, z, q.topo + 12, 130, l.solidos); return a.hit ? { y: a.hit.point.y, n: a.hit.face.normal.y } : { y: a.y0 ?? chao(x, z), n: 1 }; };
  const poe = (n, x, y, z, ...a) => { const L = l.plantas.get(n) || l.plantas.set(n, []).get(n), o = muda(x, y, z, ...a); L.push(o); return o; };
  const ponto = () => { const a = r() * 2 * PI, d = sqrt(r()) * rai; return [d * cos(a), d * sin(a)]; };
  // ---- mato: a quantidade acompanha a área de mata da ilha
  const rn = (x, z) => sin(x * .11 + 3 + q.i) * sin(z * .13) + sin(x * .05 - z * .07 + 1);
  const sorte = function* (n, passo, cond, lst, esc, fundo = .03) { n = round(min(n, 1700) * dens); if (n < 2 || !mt) return; const g = new Set(); let c = 0; for (let k = 0, lim = n * 26; k < lim && c < n; k++) { if (k % 500 === 499) yield* pausa(); const [x, z] = ponto(), so = mata(x, z); if (so < .2) continue; const h = chao(x, z); if (h < 1 || !cond(x, z, so, h) || !livre(x, z) || noLago(x, z)) continue; const key = floor(x / passo) * 4096 + floor(z / passo); if (g.has(key)) continue; const t = topo(x, z); if (t.n < .62 || t.y < 1.1) continue; g.add(key); const e = esc[0] + r() * (esc[1] - esc[0]); poe(lst[floor(r() * lst.length)], x, t.y - fundo * e, z, e, r() * 6.28, (r() - .5) * .2, (r() - .5) * .2); c++; } };
  yield* sorte(mt * .045 * f[0], 1.9, (x, z, so) => so > .42 && rn(x, z) > -.95, ['arbus_a', 'arbus_b', 'arbus_c'], [.75, 1.7]); yield* sorte(mt * .010 * f[1], 3, (x, z, so) => so > .7 && rn(x, z) < .5, ['pach_a', 'pach_b'], [1, 2.1]);
  yield* sorte(mt * .045 * f[2], 1.2, (x, z, so) => so > .5, ['samamb_a', 'samamb_b'], [1.3, 2.7]); yield* sorte(mt * .024 * f[3], 1.5, (x, z, so) => so > .6 && rn(x, z) > -.2, ['antur_a', 'antur_b', 'calat_a'], [1.3, 2.4]);
  yield* sorte(mt * .0055 * f[4], 3, (x, z, so, h) => so > .4 && h < 14 && rn(x * 1.7, z * 1.7) > .35, ['bana_a', 'bana_b'], [.95, 1.75], .1); yield* sorte(mt * .010 * f[5], 1.6, (x, z, so) => so > .25 && so < .85, ['flor_a'], [1, 1.7]); yield* pausa();
  if (lagos.length) { plantasDoLago(lagos, chao, r, (n, ...a) => poe(n, ...a), (l.quedas || []).map((k) => [k.pe.x, k.pe.z, 9])); yield* pausa(); }
  // ---- matacões na beira do mar, com colisão
  const poeR = (x, z, e, af = .22) => { const k = floor(r() * 6), o = poe('rocha_' + k, x, chao(x, z) - af * e, z, e, r() * 6.28, (r() - .5) * .5, (r() - .5) * .5); if (e > .75) { const g = OBJ['rocha_' + k].geo[1].clone(); for (const a of ['normal', 'uvo', 'color', 'cam']) g.deleteAttribute(a); g.applyMatrix4(o.m); g.userData.tipo = 1; partes.push(g); } };
  for (let k = 0, n = 0, N = min(46, 6 + pr / 260) * (q.v === 'cinzas' || q.v === 'seco' ? 1.2 : 1); k < 4000 && n < N; k++) { if (k % 200 === 199) yield* pausa(); const [x, z] = ponto(), h = chao(x, z), T = m.chegada(x, z); if (h > .9 || h < -2.2 || T > 14 || !livre(x, z, 5) || noLago(x, z)) continue; const g = m.inclinacao(x, z, 2), ing = hypot(...g), pf = sin(x * .09 + 1 + q.i) * sin(z * .11 + 2); if (ing < .12 && pf < .55) continue; const mm = 1 + floor(r() * 4); for (let i = 0; i < mm; i++) poeR(x + (r() - .5) * 3.4 * (i ? 1 : 0), z + (r() - .5) * 3.4 * (i ? 1 : 0), i ? .35 + r() * .9 : 1.1 + r() * r() * 2.4); n++; } yield* pausa();
  // ---- miudezas da praia
  const linha = (x, z, a, b) => { const h = chao(x, z); if (h <= a || h >= b) return false; const g = m.inclinacao(x, z, 1); return hypot(...g) < .35; };
  const espalha = function* (L, n, fn, esc, op = {}) { n = round(n); for (let k = 0, c = 0, lim = n * 40; k < lim && c < n; k++) { if (k % 500 === 499) yield* pausa(); const [x, z] = ponto(); if (!fn(x, z) || !livre(x, z, -5) || noLago(x, z)) continue; const g = op.grupo ? 1 + floor(r() * op.grupo) : 1; for (let i = 0; i < g; i++) { const px = x + (i ? (r() - .5) * 1.3 : 0), pz = z + (i ? (r() - .5) * 1.3 : 0), e = esc[0] + r() * r() * (esc[1] - esc[0]); poe(L[floor(r() * L.length)], px, chao(px, pz) + (op.y || 0) * e, pz, e, r() * 6.28, (r() - .5) * (op.inc ?? .5), (r() - .5) * (op.inc ?? .5)); c++; } } };
  const beira = min(1.2, pr / 9000), nu = [0, 1, 2, 3, 4].map((k) => 'pedra_' + k), tuf = (x, z) => sin(x * .23 + 2) * sin(z * .29 + 1) + sin(x * .07 - z * .05), galhos = ['galho_a', 'galho_b', 'galho_c'];
  yield* espalha(nu, 620 * beira * dens, (x, z) => tuf(x, z) > .55 && linha(x, z, -.5, 1.35), [.07, .42], { grupo: 7, y: -.10, inc: .8 }); yield* espalha(nu, min(260, mt * .008), (x, z) => { const s = mata(x, z); return s > .3 && s < .9 && chao(x, z) > 1.3; }, [.12, .5], { y: -.14 });
  yield* espalha(['vieira_a', 'vieira_b', 'buzio'], 520 * beira, (x, z) => linha(x, z, .30, .92), [1, 1.9], { grupo: 5, inc: .7, y: .002 }); yield* espalha(['estrela', 'bolacha', 'concha_g'], 110 * beira, (x, z) => linha(x, z, -.6, .80), [1.1, 1.8], { inc: .25, y: .003 });
  yield* espalha(galhos, 200 * beira * dens, (x, z) => linha(x, z, .62, 1.25), [.55, 1.5], { grupo: 3, inc: .16, y: -.03 }); yield* espalha(galhos, min(170, mt * .006) * dens, (x, z) => mata(x, z) > .5, [.6, 1.6], { inc: .2, y: -.02 }); yield* espalha(['coco'], min(70, 60 * beira) * (f[4] > .1 ? 1 : .3), (x, z) => { const s = mata(x, z); return s > .04 && s < .6 && chao(x, z) > 1.1; }, [.85, 1.15], { inc: 2, y: -.02 });
  for (let k = 0, c = 0; k < 900 && c < 7 * beira + 1; k++) { const [x, z] = ponto(); if (!linha(x, z, .75, 1.4) || !livre(x, z, 1)) continue; const e = .8 + r() * .8, ry = r() * 6.28; poe('tronco', x, chao(x, z) - .05, z, e, ry, 0, .04); caixa(2.9 * e, .34 * e, .34 * e, x, chao(x, z) + .1, z, ry); c++; } yield* pausa();
  // ---- acampamentos e baús
  for (const a of ac) { acampamento(l, a[0], a[1], r, chao, q); yield* pausa(); } ba.forEach((b, k) => { const t = topo(b[0], b[1]); poeBau(l, q, k, b[0], t.y, b[1], giraLugar(q, r() * 6.28)); }); yield* pausa(); if (fa) { poeFarol(l); yield* pausa(); } poeObra(l); yield* pausa(); poeSereia(l); yield* pausa();
  // ---- a tripulação queimada guarda os baús e os faróis apagados
  { const k = sorteio(q.i * 131 + 7), guarda = (x, z, d0, d1, o) => { for (let i = 0; i < 40; i++) { const a = k() * 6.283, d = d0 + k() * (d1 - d0), px = x + sin(a) * d, pz = z + cos(a) * d, y = chao(px, pz); if (y > .7 && y < 40 && hypot(...m.inclinacao(px, pz, 1.5)) < .42 && !noLago(px, pz) && topo(px, pz).y < y + .3) return poeEsqueleto(px, pz, { careca: k() < .4, ...o }); } }; ba.forEach((b, i) => { if (i < 3) guarda(b[0], b[1], 2.5, 6); }); if (fa) for (let i = 0; i < 2; i++) guarda(fa.x, fa.z, 8, 15, { farol: q.i }); } yield* pausa();
  if (partes.length) { l.solidos.push(ergue()); partes.length = 0; } yield* pausa();
  // ---- lugares altos para as gaivotas
  for (let k = 0, c = 0; k < 60 && c < 5; k++) { const [x, z] = ponto(), t = topo(x, z); if (t.n > .8 && t.y > 3 && mata(x, z) < .4) { pouso(V3(x, t.y, z)); c++; } } yield* pausa();
  // ---- debaixo d'água
  const mx = TAM / 2 - 8, r1 = min(mx, q.raio + 70), r0 = q.raio * .3, lugar = () => { for (let k = 0; ; k++) { const a = r() * 2 * PI, d = sqrt(r0 * r0 + r() * (r1 * r1 - r0 * r0)), x = d * cos(a), z = d * sin(a); if (k > 40 || !lagos.length || m.doce(x, z) < .2) return [x, z]; } }, funda = (a, b) => { for (let k = 0; k < 90; k++) { const [x, z] = lugar(), h = chao(x, z); if (h < a && h > b) return [x, z]; } return null; };
  const vida = (VIDA[q.m] || 1) * f[6] * .85, bandos = [], vagam = [], bando = (n, k, dep, raio, esc, vel, prof) => { const p = funda(...dep); if (p) bandos.push([n, k, p[0], p[1], raio, esc, vel, prof]); };
  bando('peixe_guaiuba', 44, [-3, -9], 22, .30, 1.7, .55); bando('peixe_guaiuba', 32, [-3, -9], 20, .28, 1.6, .5); bando('peixe_sargento', 13, [-1.8, -6], 7, .24, .8, .5); bando('peixe_sargento', 10, [-1.8, -6], 7, .26, .8, .45); bando('peixe_cirurgiao', 12, [-2, -7], 13, .30, .95, .28); bando('peixe_cirurgiao', 9, [-2, -7], 12, .30, .95, .28); bando('peixe_anjo', 4, [-2, -7], 9, .30, .55, .22); bando('peixe_anjo', 4, [-2, -7], 10, .30, .55, .22); bando('peixe_papagaio', 3, [-2, -7], 14, .58, .75, .22); bando('peixe_papagaio', 3, [-2, -7], 14, .55, .75, .22); bando('peixe_barracuda', 2, [-3, -9], 14, 1.25, .7, .6); bando('peixe_garoupa', 1, [-3, -9], 8, .75, .4, .16); bando('lula', 6, [-2.4, -6], 7);
  for (const [n, dep, e, v, pr1, ra, ri] of [['tartaruga', [-2.6, -9], 1.05, .75, .45, 34, 2.1], ['tartaruga', [-2.6, -9], .85, .8, .45, 26, 2.3], ['arraia', [-3, -10], 1.5, .8, .12, 34, 2.4], ['arraia', [-3, -10], 1.2, .8, .12, 26, 2.6]]) { const p = funda(...dep); if (p) vagam.push([n, p[0], p[1], e, v, pr1, ra, ri]); }
  for (const _ of semeiaFundo(l, m, r, lugar, vida, bandos, vagam)) { void _; yield* pausa(); }
  LUGAR.monta = null;
}
/** acampamento de pirata: fogueira, troncos para sentar, barraca, carga e lampião. Cada ilha sai com um arranjo diferente */
function acampamento(l, cx, cz, r, chao, q) {
  const c = new Conjunto('acamp', 0), g0 = r() * 6.28, e = r() < .5 ? -1 : 1, L = (a, b) => [cx + (a * e) * cos(g0) + b * sin(g0), cz - (a * e) * sin(g0) + b * cos(g0)], b = (o, a, d, ry = 0, esc = 1, dy = 0, op = {}) => { const [x, z] = L(a, d); c.poe(o, matriz(x, chao(x, z) + dy, z, g0 + ry * e, esc, op.rx || 0, op.rz || 0), op); return [x, z]; }, dura = (a, d, w, h, p, ry = 0) => { const [x, z] = L(a, d); caixa(w, h, p, x, chao(x, z) + h / 2, z, g0 + ry * e); };
  const fy = chao(cx, cz), aceso = q.m !== 'banco'; b('fogueira', 0, 0, .4, 1.06, -.03); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = .10 + .16 * ((i * 37 % 10) / 10); c.poe('galho_' + 'abc'[i % 3], matriz(cx + cos(a) * k, fy + .16 + .02 * (i % 4), cz + sin(a) * k, a, .82, .62 + .1 * (i % 3), 0), { cor: [.42, .36, .33] }); }
  if (aceso) { fogueira(cx, fy + .12, cz, 1.05); luz({ p: V3(cx, fy + .75, cz), cor: [1, .42, .11], raio: 15, forca: noite(1.6, 21), brilho: 0, trem: 1 }); }
  const tipo = floor(r() * 3); if (tipo !== 2) { b('tripe', 0, 0, .5, 1.05); b('tripe_corda', 0, 0, .5, 1.05); c.poe('caldeirao', matriz(cx, fy + .62, cz, .8, 1.06)); }
  b('tronco', -.3, 2.35, .12, [.92, 1.35, 1.35], -.05); dura(-.3, 2.35, 2.8, .32, .42, .12); b('tronco', -2.75, -.4, 1.42, [.85, 1.3, 1.3], -.05); dura(-2.75, -.4, 2.6, .32, .42, 1.42); if (r() < .7) { b('tronco', 2.5, .9, -1.2, [.8, 1.3, 1.3], -.05); dura(2.5, .9, 2.4, .32, .42, -1.2); } { const [x, z] = L(-.25, 1.68); lugarDeSentar(cx, cz, x, z); }
  if (tipo === 0) { const [x, z] = L(-4.6, -4.4), M = matriz(x, chao(x, z) - .02, z, g0 + .8 * e, 1.06); c.poe('tenda', M); c.poe('tenda_cordas', M); c.poe('tenda_paus', M); dura(-4.6, -4.4, 2, 1.1, 2.4, .8); } else { const [x, z] = L(2.6, -5.0), M = matriz(x, chao(x, z) - .02, z, g0 + 2.6 * e, 1.02); c.poe('toldo', M); c.poe('toldo_cordas', M); c.poe('toldo_paus', M); if (r() < .6) { b('mesa', 2.6, -4.8, 1.0, [1.35, 1.12, 1.2], -.02); dura(2.6, -4.8, 1.5, .9, .9, 1); const [mx, mz] = L(2.6, -4.8), my = chao(mx, mz) + .80 * 1.12 - .02; c.poe('mapa', matriz(mx, my + .012, mz, g0 + 1.1, 1.08)); c.poe('garrafa_a', matriz(mx + .25, my, mz + .2, 0, 1.15)); lampiao(c, mx - .25, my, mz - .25, { ry: .5, forca: 6, raio: 8, esc: 1.05, dia: .12 }); b('banco', 1.6, -4.0, .7, 1.1); } }
  const carga = [['barril', -.6, -5.4, 1.1, .8, .9], ['barrilb', .4, -5.8, 1.08, .8, .9], ['caixote2', -1.8, -6.0, 1.3, 1.0, .75], ['caixote1', 4.9, -2.0, 1.35, .9, .7], ['caixote2', 5.3, -.7, 1.2, .95, .7], ['barril', -5.6, -.9, 1.1, .8, .9]]; for (const [o, a, d, es, w, h] of carga) if (r() < .72) { b(o, a, d, r() * 6, es); dura(a, d, w, h, w); }
  for (const [o, a, d, es, dy] of [['balde', 1.3, 1.5, 1.1, 0], ['cesto', -2.0, 1.7, 1.3, 0], ['rolo', 4.0, .8, 1.25, 0], ['coco', -1.9, 1.0, 1.1, 0], ['coco', -1.5, 1.2, 1, 0], ['tigela', .5, 2.4, 1, .36], ['garrafa_b', -.9, 2.3, 1.2, .34]]) if (r() < .7) b(o, a, d, r() * 6, es, dy);
  { const [x, z] = L(-4.2, 2.6), ry = g0 + .4, y = chao(x, z); c.poe('poste_lamp', matriz(x, y - .25, z, ry, 1.02)); c.poe('poste_lamp_c', matriz(x, y - .25, z, ry, 1.02)); poeTronco(x, z, .09, 3, l.troncos); lampiao(c, x + cos(ry) * .56, y + 1.55, z - sin(ry) * .56, { ry: x, forca: 8 }); }
  if (r() < .5) { const [x, z] = b('mastro', 4.6, 3.4, 0, 1); poeTronco(x, z, .1, 8, l.troncos); c.poe('bandeira', matriz(x, chao(x, z) + 6.75, z, -Math.atan2(.6, .8), 1.45)); pouso(V3(x, chao(x, z) + 7.4, z)); }
  c.fecha(undefined, [true, true, false]);
}
