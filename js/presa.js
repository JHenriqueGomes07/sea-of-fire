// O navio abordado, de corpo inteiro. No mar, os outros navios são desenhos simples; quando um deles para e a gente encosta, ele vira um navio igual ao do jogador:
// convés, escadas, canhões, peças e chão de verdade, com as cores do dono. Só existe um de cada vez, e ele some quando os navios se separam.
import { THREE, V3, Q, R, U, camera, cena, modelo, sombreia } from './nucleo.js';
import { GeoUtil, MeshBVH } from 'extras';
import { OBJ, MOB, matriz, Conjunto, prepara, tiraDeLonge } from './objetos.js';
import { poeMovel, tiraMovel, carona } from './fisica.js';
import { matCasco, corpoSolido, soPos } from './navio.js';
import { materialVela, tipoDe, topoDe, PINTA } from './frota.js';
import { salaDe } from './salas.js';
import { HORA } from './ceu.js';
import { T } from './pos.js';
const { abs, min, max, sin, cos, PI } = Math, HP = PI / 2, LEVE = Q.nome === 'leve', pausa = () => new Promise((ok) => setTimeout(ok, 0));
/** onde uma prancha cabe em cada borda, sem canhão, sem peça e sem corda no caminho: [z, x de fora, altura da borda, x de dentro, altura do convés]; 1 = bombordo (x positivo), -1 = estibordo */
export const BORDAS = {
  galeao: { 1: [[.45, 5.41, 5.47, 4.60, 3.87], [3.20, 5.46, 5.41, 4.67, 3.87], [4.60, 5.80, 5.38, 4.70, 3.87]], '-1': [[1.15, 5.42, 3.92, 5.05, 3.87], [4.60, 5.80, 5.38, 4.70, 3.87]] },
  bergantim: { 1: [[1.00, 3.63, 3.80, 2.73, 2.79], [3.27, 3.63, 3.73, 2.76, 2.75], [4.92, 3.60, 3.73, 2.74, 2.78]], '-1': [[.97, 3.63, 2.80, 3.26, 2.76], [3.27, 3.63, 3.73, 2.76, 2.75], [4.92, 3.60, 3.73, 2.74, 2.78]] },
  chalupa: { 1: [[-3.30, 2.97, 3.67, 1.76, 2.17], [.36, 3.24, 3.29, 2.06, 2.07], [2.60, 2.77, 3.29, 2.12, 1.98]], '-1': [[-3.30, 2.96, 3.67, 1.76, 2.17], [.36, 3.22, 3.29, 2.06, 2.07], [2.60, 2.77, 3.29, 2.10, 1.98]] },
};
/** a arca do capitão em cada navio: [x, y, z, giro, tamanho] */
export const ARCA = { galeao: [2.35, 7.36, -14.15, -HP - .2, 1.2], bergantim: [-1.02, 6.12, -7.2, .55, 1.12], chalupa: [-.05, 5.10, -8.95, .08, 1.05] };
export const PRESA = { n: null, id: '', F: null, g: null, corpo: null, ok: false, vez: 0, vem: null, arca: null, mat: [], tira: () => tiraPresa() };
const uJan = { value: 0 }, uCam = { value: new THREE.Vector2(3.5, -9) };
const DECL = 'uniform highp sampler2DArray tFm; uniform vec4 uTa,uFarda; uniform vec3 uTb,uTc,uRef; uniform float uNP,uQueima;\n';
/** a faixa azul da Marinha por fora do costado (marcada no segundo número de cam), por cima da tinta e por baixo dos veios */
const FARDA = 'if(uFarda.w>.5&&vCam.y>.01){ float y=vLoc.y-uFarda.x*vLoc.z*vLoc.z, b=abs(y-uFarda.y), w=smoothstep(.08,.20,vCam.y)*smoothstep(uFarda.w+.05,uFarda.w-.05,y); vec3 g=sqrt(texture(tOc,vec3(vUvO,vCam.x)).rgb); float f=clamp(dot(g,vec3(.30,.59,.11))/.215,.50,1.45); vec3 p=b<uFarda.z?uTa.rgb*mix(f,1.,.45):b<uFarda.z+.085?uTc*f*1.15:uTb*mix(f,1.,.2); diffuseColor.rgb=mix(diffuseColor.rgb,p*p,w*.93); }';

/** peças de tábua feitas aqui: L = [largura, altura, fundura, x, y, z, claridade, giro] de cada tábua; veio = para que lado correm os veios */
export function tabuado(L) {
  const p = [], n = [], u = [], c = [], q = [], v = V3(), M = new THREE.Matrix4(); L.forEach(([w, h, d, x, y, z, t = 1, ry = 0], k) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, deita = w > h; M.makeRotationY(ry); for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), a = abs(N.getX(i)) > .5, b = abs(N.getY(i)) > .5; v.set(X, Y, Z).applyMatrix4(M); p.push(v.x + x, v.y + y, v.z + z); v.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix4(M); n.push(v.x, v.y, v.z); u.push((deita ? (a ? Z : X) : b ? Z : Y) * .8 + k * .37, (deita ? (b ? Z : Y) : a ? Z : X) * .8 + k * .23); const s = t * (.88 + .24 * ((k * 7919 % 97) / 97)); c.push(s, s, s, 1); q.push(q.length); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c.map((e) => min(1, e)), 4)); g.setIndex(q); return prepara(new THREE.Mesh(g), 7, 0, 1);
}
/** parede de tábuas em pé, com uma porta de duas folhas no meio: fecha as salas do galeão abordado */
function anteparo(z, frente, meia, y0, y1, porta = .82) {
  const L = [], w = .27, H = y0 + 1.98, s = frente; for (let x = -meia + w / 2; x < meia; x += w) { const naPorta = abs(x) < porta + .04, a = naPorta ? H : y0; if (y1 - a > .05) L.push([w * .985, y1 - a, .07, x, (a + y1) / 2, z, .78]); }
  for (const l of [-1, 1]) { for (let i = 0; i < 3; i++) L.push([porta / 3 * .97, H - y0 - .05, .05, l * (porta / 3 * (i + .5)), (y0 + H) / 2, z + s * .015, .62]); for (const y of [.35, 1.55]) L.push([porta * .9, .13, .035, l * porta / 2, y0 + y, z + s * .055, .30]); L.push([.13, H - y0 + .10, .13, l * (porta + .06), (y0 + H) / 2 + .05, z + s * .02, .55]); L.push([.045, .17, .045, l * .10, y0 + 1.02, z + s * .085, .18]); }
  L.push([porta * 2 + .38, .15, .15, 0, H + .06, z + s * .02, .55], [meia * 2, .14, .13, 0, y0 + .07, z + s * .03, .5], [meia * 2, .15, .13, 0, y1 - .07, z + s * .03, .5]); return tabuado(L);
}
/** tampa de grade da escotilha */
function grade(x, y, z, w, d) { const L = [[w, .10, .12, x, y, z - d / 2, .6], [w, .10, .12, x, y, z + d / 2, .6], [.12, .10, d, x - w / 2, y, z, .6], [.12, .10, d, x + w / 2, y, z, .6]]; const nw = Math.round(w / .237), nd = Math.round(d / .229); for (let i = 1; i < nw; i++) L.push([.075, .07, d, x - w / 2 + w * i / nw, y + .005, z, .5]); for (let i = 1; i < nd; i++) L.push([w, .05, .075, x, y + .02, z - d / 2 + d * i / nd, .52]); L.push([w * .98, .02, d * .98, x, y - .05, z, .07]); return tabuado(L); }
const FECHA = { galeao: (F) => [anteparo(-3.05, 1, 5.02, F.ao, 6.14), anteparo(8.72, -1, 4.62, F.ao, 5.98), grade(0, F.ao + .235, 3.45, 2.62, 3.2), grade(0, F.ao + .235, 6.10, 2.62, 2.06)] };
/** pontos do lado de fora do casco, onde a Marinha pinta a faixa */
function marcaFarda(g, n) { const p = g.attributes.position.array, q = g.attributes.normal.array, c = g.attributes.cam.array, N = p.length / 3; for (let i = 0; i < N; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], a = q[i * 3]; if (a * x > 0 && Math.hypot(a, q[i * 3 + 2]) > .55 && abs(a) > .3 && abs(x) > n.largura(z) * .80 && y < topoDe(n.id, z) + .03) c[i * 3 + 1] = .25; } }

/** começa a montar o navio n de corpo inteiro, aos poucos, sem travar o jogo. Devolve uma promessa: true quando ele pode aparecer */
export function preparaPresa(n) { const P = PRESA; if (P.n === n) return P.vem; tiraPresa(); P.n = n; const v = ++P.vez; return P.vem = monta(n, v).catch((e) => { console.warn('navio abordado', e); if (P.vez === v) tiraPresa(); return false; }); }
async function monta(n, v) {
  const P = PRESA, F = n.F, m = tipoDe(n.id), G = new THREE.Group(), geo = {}, X = (q) => (q.startsWith('n_') ? 'x_' + q : q), vivo = () => P.vez === v && !n.fora; G.name = 'presa'; let gm = await modelo(F.modelo); if (!vivo()) return false;
  gm.scene.updateMatrixWorld(true); const L = []; gm.scene.traverse((o) => { if (o.isMesh) L.push(o); }); let t = performance.now();
  for (const o of L) { const [q, mt, l] = (o.name.indexOf('|') < 0 ? o.parent.name : o.name).split('|'); if (+l) continue; const mad = mt === 'madeira', lat = mt === 'latao'; geo[q] = [lat ? prepara(o, 17, 'cor', .40) : prepara(o, mad ? 7 : +mt.slice(3), q === F.velas ? 1 : 0, 1)]; if (mad || lat) OBJ['x_' + q] = { geo: geo[q], mat: mad ? MOB.g : MOB.p, tipo: mad ? 'g' : 'p' }; if (performance.now() - t > 9) { await pausa(); if (!vivo()) return false; t = performance.now(); } } gm = null;
  // ---- casco e cordas com as cores do dono
  if (n.uni.uFarda.value.w > .5) for (const q of F.solidas) if (geo[q]) marcaFarda(geo[q][0], n); uCam.value.set(...F.camadas); const w = n.uni, { mMad, mCor, solta } = matCasco(m.tex[0], m.tex[1], uJan, uCam, { chave: '_presa', decl: DECL, tinta: PINTA + FARDA, fim: ' diffuseColor.rgb*=1.-uQueima*.55*smoothstep(.3,.9,texture2D(uRuido,vLoc.zy*.05).g);', mais: { tFm: w.tFm, uTa: w.uTa, uTb: w.uTb, uTc: w.uTc, uRef: w.uRef, uNP: w.uNP, uFarda: w.uFarda, uQueima: w.uQueima } });
  { const a = mMad.onBeforeCompile, b = (s) => { a(s); s.fragmentShader = s.fragmentShader.replace('float metalnessFactor=vCam.y;', 'float metalnessFactor=0.;'); }; mMad.onBeforeCompile = b; if (mCor !== mMad) mCor.onBeforeCompile = b; }
  const cria = (g, mt, nome, s) => { const o = new THREE.Mesh(g, mt); o.name = nome; sombreia(o, ...s); G.add(o); return o; }, junta = (f) => GeoUtil.mergeGeometries([...F.solidas, F.cordame, 'n_cordas'].filter((q) => geo[q] && f(q)).map((q) => geo[q][0])), cordas = (q) => q === F.cordame, fina = (q) => cordas(q) || q === 'n_cordas'; P.mat = [mMad, mCor];
  if (solta) { cria(junta((q) => !fina(q)), mMad, 'presa_casco', [true, false, false]); cria(junta(cordas), mCor, 'presa_cordas', [false, false, false]); } else cria(junta(() => true), mMad, 'presa_casco', [true, false, false]); await pausa(); if (!vivo()) return false;
  { const mv = materialVela(m, n.uni); P.mat.push(mv); cria(geo[F.velas][0], mv, 'presa_velas', [true, false, false]); }
  // ---- peças, canhões, leme, lampiões e paredes
  const c = new Conjunto('presa'), cs = new Conjunto('presa_solto'), b = (o, x, y, z, ry = 0, e = 1) => { if (F.dentro && salaDe(x, y + .3, z)) return; c.poe(X(o), matriz(x, y, z, ry, e)); }, AO = F.ao, [pMol, pTam, pY] = F.porta, solCan = [];
  for (const q of F.pecas) { if (/^(bau|bau_tampa|moedas|bussola)$/.test(q[0])) continue; if (q[0] === 'n_escadas') cs.poe(X(q[0]), matriz(...q.slice(1))); else b(...q); } if (geo.n_roda) c.poe('x_n_roda', matriz(...F.roda)); for (const [x, y, z] of F.lampioes) b('lanterna', x, y, z, x * 3, 1.25);
  if (n.C.canhoes) { const k = new Conjunto('presa_canhao'); for (const [s, z, y = AO, x = F.carreta] of F.canhoes) { if (y > AO) c.poe('estrado', matriz(s * x, y, z)); else { if (geo.n_moldura) c.poe('x_n_moldura', matriz(s * pMol, pY, z, s > 0 ? 0 : PI)); if (geo.n_tampa) c.poe('x_n_tampa', matriz(s * pTam, pY, z, s > 0 ? 0 : PI)); } const M = matriz(s * x, y, z, s * HP, F.canhao); k.poe('canhao_tubo', M); k.poe('canhao_carro', M); } for (const [s, z, y = AO, x0 = F.carreta] of F.pilhas) for (let i = 0; i < 6; i++) c.poe('bala', matriz(s * (x0 + .24 + (i < 5 ? (i % 3) * .15 : .07)), y + (i > 4 ? .13 : 0), z + (i > 4 ? .06 : i > 2 ? .13 : 0), i, 1.05)); k.fecha(G, [true, false, false]); solCan.push(...k.malhas); }
  c.fecha(G, [true, false, false]); cs.fecha(G, [true, false, false]); await pausa(); if (!vivo()) return false; const pecas = [...c.malhas]; for (const g of (FECHA[n.id] || (() => []))(F)) { const o = cria(g, MOB.g, 'presa_parede', [true, false, false]); pecas.push(o); }
  // ---- a arca do capitão: o corpo é sólido, a tampa abre
  { const [x, y, z, ry, e] = ARCA[n.id], A = P.arca = { M: matriz(x, y, z, ry, e), a: 0, abre: false, vazia: false, p: V3(x, y, z), ry }, poe = (q) => { const o = new THREE.Mesh(OBJ[q].geo[0], OBJ[q].mat); o.userData.emprestada = true; o.matrixAutoUpdate = false; o.matrix.copy(A.M); sombreia(o, true, false, false); G.add(o); return o; }; A.bau = poe('bau'); A.tampa = poe('bau_tampa'); A.moedas = poe('moedas'); A.moedas.matrix.multiply(matriz(0, .06, 0)); A.moedas.visible = false; tampa(); }
  // ---- chão de verdade
  await pausa(); if (!vivo()) return false; const caixa = new THREE.BoxGeometry(1.05, .56, .62); caixa.translate(0, .28, 0); const arca = new THREE.Mesh(caixa); arca.matrix.copy(P.arca.M); const g = corpoSolido(F, geo, pecas, [...solCan.map((o) => { o.updateMatrix(); return o; }), arca], null); caixa.dispose(); await pausa(); if (!vivo()) { g.dispose(); return false; }
  P.corpo = carona(poeMovel({ nome: 'presa', geo: g, bvh: new MeshBVH(g, { maxLeafSize: 8 }), obj: n.g, raio: F.raio }), () => n.dir); P.corpo.ligado = false; for (const q in OBJ) if (q.startsWith('x_')) delete OBJ[q]; // só valiam para montar
  // ---- a placa de vídeo aprende os desenhos novos antes de eles aparecerem
  P.g = G; P.id = n.id; P.F = F; await pausa(); if (!vivo()) return false; { const antes = R.getRenderTarget(); let p; R.setRenderTarget(T.cena); try { p = R.compileAsync(G, camera, cena); } finally { R.setRenderTarget(antes); } await Promise.race([p, new Promise((ok) => setTimeout(ok, 5000))]).catch(() => {}); } if (!vivo()) return false; P.ok = true; return true;
}
const _t = new THREE.Matrix4();
/** põe a tampa da arca no ângulo certo */
function tampa() { const A = PRESA.arca; if (!A) return; const k = A.a; A.tampa.matrix.copy(A.M).multiply(matriz(0, .42, -.27, 0, 1, -1.75 * (k < 1 ? k * k * (3 - 2 * k) + .06 * sin(k * 9.4) * (1 - k) : 1))); }
/** troca o desenho simples pelo navio inteiro (só quando estiver pronto) */
export function mostraPresa() { const P = PRESA, n = P.n; if (!P.ok || n.presa) return !!(n && n.presa); n.g.add(P.g); n.presa = P; P.corpo.ligado = true; n.poe(0); return true; }
/** a cada quadro: janelas acesas à noite e a tampa da arca */
export function atualizaPresa(dt) { const P = PRESA; if (!P.n || !P.n.presa) return; uJan.value = P.n.apaga ? 0 : HORA.luz * 1.15; const A = P.arca; if (A && A.abre && A.a < 1) { A.a = min(1, A.a + dt * 1.25); A.moedas.visible = !A.vazia; tampa(); } }
/** o navio volta a ser um desenho simples e devolve tudo o que ocupava */
export function tiraPresa() {
  const P = PRESA, n = P.n; P.vez++; for (const q in OBJ) if (q.startsWith('x_')) delete OBJ[q]; if (P.corpo) { tiraMovel(P.corpo); P.corpo = null; } if (P.g) { tiraDeLonge(P.g); P.g.removeFromParent(); P.g.traverse((o) => { if (o.isMesh && !o.userData.emprestada && o.geometry) o.geometry.dispose(); }); P.g = null; } for (const m of P.mat) m.dispose(); P.mat = []; if (n) n.presa = null; P.n = null; P.arca = null; P.ok = false; P.vem = null; P.id = ''; P.F = null;
}
PRESA.tira = tiraPresa; void U; void max; void cos; void soPos; void LEVE;
