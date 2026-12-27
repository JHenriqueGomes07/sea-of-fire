// Por dentro do navio: cabine do capitão, salão, sala de mapas, quartos dos marinheiros e depósito da proa.
// É tudo aberto: entra-se andando, sem botão e sem tela de espera. Cada sala só é desenhada quando dá para vê-la.
import { THREE, U, V3, Q, PARAM, camera, cenaTransp, conjunto, imagem, pixels, modelo, sombreia, GLSL } from './nucleo.js';
import { prepara, materialArranjo } from './objetos.js';
import { GeoUtil } from 'extras';
import { HORA } from './ceu.js';
import { OLHO } from './pos.js';
import { SECO } from './agua.js';
const LEVE = Q.nome === 'leve', FOTO = PARAM.has('foto'), CAMADA = { piso: 0, viga: 1, painel: 2, pano: 3, arte: 4, tijolo: 5, folha0: 6, folha1: 7, folha2: 8, folha3: 9, corda: 10 };
/** a malha de pontos com a claridade que entra em cada canto: de -6 a 6 m, .6 a 11.4 m, -23.2 a 17.6 m */
const NX = 30, NY = 27, NZ = 102, P0 = [-6, .6, -23.2], PASSO = .4;
/** onde: sala em que a câmera está ('' = fora); escuro: 0 lá fora, 1 no canto mais fechado; dentro: 0..1, para o som e a câmera */
export const SALAS = { on: false, onde: '', escuro: 0, dentro: 0, L: {}, F: null, vidro: null, tex: [], luz: null };
const n2 = (i) => String(i).padStart(2, '0'), _p = V3(), _s = V3(), _m = new THREE.Matrix4();
export async function carregaSalas(F) {
  if (!F.dentro) return null; const [pre, n] = F.texDentro, l = Math.min(1024, Q.tex), nm = [...Array(n).keys()].map((i) => pre + n2(i));
  const [c, no, m, im] = await Promise.all([conjunto(nm.map((x) => x + '_c.webp'), true, l), conjunto(nm.map((x) => x + '_n.webp'), false, l), modelo(F.dentro), imagem(F.luzDentro + '.webp')]); return { c, no, m, im };
}
function malhaDeLuz(im) {
  const w = NX * 18, h = NY * 12, px = pixels(im, w, h), v = new Uint8Array(NX * NY * NZ * 4); let o = 0;
  for (let z = 0; z < NZ; z++) { const X = (z % 18) * NX, Y = Math.floor(z / 18) * NY; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++, o += 4) { const a = ((Y + y) * w + X + x) * 4, b = a + NY * 6 * w * 4; v[o] = px[a]; v[o + 1] = px[a + 1]; v[o + 2] = px[a + 2]; v[o + 3] = px[b]; } }
  const t = new THREE.Data3DTexture(v, NX, NY, NZ); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.needsUpdate = true; t.userData.v = v; return t;
}
/** quanto do céu chega neste ponto do navio (0..1.25) */
function claridade(x, y, z) { const t = SALAS.luz; if (!t) return 1; const i = Math.floor((x - P0[0]) / PASSO), j = Math.floor((y - P0[1]) / PASSO), k = Math.floor((z - P0[2]) / PASSO); if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ) return 1; const q = t.userData.v[((k * NY + j) * NX + i) * 4 + 3] / 255; return q * q * 1.25; }
/** vidro das janelas: de perto dá para ver o outro lado; de longe fica escuro de dia e aceso de noite */
const uV = { uLonge: { value: 0 }, uAcesa: { value: 0 } };
const mVidro = new THREE.ShaderMaterial({ uniforms: Object.assign(uV, U), side: THREE.DoubleSide, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'varying vec3 vN,vW; varying vec2 vQ; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; vQ=uv; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: GLSL + `uniform float uLonge,uAcesa; varying vec3 vN,vW; varying vec2 vQ; void main(){ vec3 V=normalize(vW-cameraPosition), n=normalize(vN); float fora=dot(n,V)<0.?1.:0.; if(fora<.5) n=-n; vec4 r1=texture2D(uRuido,vQ*.9+.13), r2=texture2D(uRuido,vQ*3.1); n=normalize(n+vec3(r1.r-.5,r1.g-.5,r2.r-.5)*.10);
    float fr=.04+.80*pow(1.-max(dot(-V,n),0.),5.); vec3 r=reflect(V,n); vec3 c=mix(ceuEm(normalize(vec3(r.x,abs(r.y)+.02,r.z)),3.)*(r.y<0.?.35:1.),uSolCor*.02,.0)*fr*mix(.35,1.,fora); c+=uSolCor*pow(max(dot(r,uSolDir),0.),340.)*2.*fora;
    float suja=smoothstep(.45,.75,r1.r*.6+r2.g*.4), a=mix(.06+.16*suja,.93,uLonge*fora); vec3 pano=vec3(.020,.026,.022)*ceuEm(vec3(0.,1.,0.),6.); pano+=uAcesa*vec3(1.,.47,.14)*(.30+.55*r1.g)*mix(.0,1.,uLonge)*fora; c+=pano*a+uAcesa*vec3(1.,.47,.14)*.05*(.4+r1.g)*fora; a=clamp(a+fr*.8,0.,1.); gl_FragColor=vec4(neblina(c,vW),a); }` });
/** monta as salas dentro do grupo do navio; devolve o corpo sólido delas (caixas) */
export function montaSalas(G, F, d, pecas = {}) {
  tiraSalas(); if (!d) return null; const S = SALAS; S.on = true; SECO.f = (x, y, z) => { _s.set(x, y, z).applyMatrix4(_m); return noPorao(_s.x, _s.y, _s.z); }; S.F = F; S.tex = [d.c, d.no]; S.luz = malhaDeLuz(d.im); U.uPorao.value = S.luz; const mt = S.mat = materialArranjo('salas', d.c, d.no, { dupla: true, rugMin: .16 }), P = {}; let col = null, vid = null;
  d.m.scene.updateMatrixWorld(true); d.m.scene.traverse((o) => { if (!o.isMesh) return; const [sala, c, , l] = (o.name.indexOf('|') < 0 ? o.parent.name : o.name).split('|'); if (sala === 'col') { col = prepara(o, 0); return; } if (sala === 'vidro') { const g = prepara(o, 0); g.setAttribute('uv', g.attributes.uvo); for (const k of ['uvo', 'color', 'cam']) g.deleteAttribute(k); vid = g; return; } const q = P[sala] = P[sala] || [[], []]; q[+l].push(prepara(o, CAMADA[c] ?? 0, 'cor', 1)); });
  for (const n in P) { const g = P[n].map((L) => L.length ? GeoUtil.mergeGeometries(L) : null); for (const q of g) q.computeBoundingSphere(); const m = g.map((q, i) => { const o = new THREE.Mesh(q, mt); o.name = 'sala_' + n + (i ? '_longe' : ''); sombreia(o, i === 1 && !LEVE, false, false); if (i) o.layers.disable(0); o.visible = false; G.add(o); return o; }); g[0].computeBoundingBox(); S.L[n] = { m, b: g[0].boundingBox, perto: false, pecas: pecas[n] ? [...pecas[n].malhas, ...pecas[n].longes].filter(Boolean) : [] }; }
  S.vidro = new THREE.Mesh(vid, mVidro); S.vidro.name = 'vidros_navio'; S.vidro.matrixAutoUpdate = false; S.vidro.renderOrder = 2; S.vidro.frustumCulled = false; cenaTransp.add(S.vidro); return col;
}
export function tiraSalas() {
  const S = SALAS; if (!S.on) return; for (const n in S.L) for (const m of S.L[n].m) { m.removeFromParent(); m.geometry.dispose(); } if (S.vidro) { cenaTransp.remove(S.vidro); S.vidro.geometry.dispose(); } for (const t of S.tex) t.dispose(); if (S.luz) S.luz.dispose(); if (S.mat) S.mat.dispose(); Object.assign(S, { on: false, fechado: false, onde: '', escuro: 0, dentro: 0, L: {}, F: null, vidro: null, tex: [], luz: null }); U.uPoraoOn.value = 0; OLHO.max = 1.3; SECO.f = null;
}
/** o convés de cima (tombadilho) sobe para a popa: altura da parte de baixo dele */
const forro = (z) => 6.13 + Math.max(0, -2.7 - z) * .1144;
/** em que sala do navio fica este ponto (medidas do navio) */
export const salaEm = (x, y, z) => SALAS.on ? salaDe(x, y, z) : '';
export function salaDe(x, y, z) {
  const a = Math.abs(x); if (z < -17.02 && z > -23.4 && y > 4.6 && y < 7.58 && a < 5.3) return 'cabine'; if (z < -17.2 && z > -23.4 && y >= 7.58 && y < 10.5 && a < 3.6) return 'mapas'; if (z <= -2.9 && z >= -17.02 && y > 3.6 && y < forro(z) && a < 5.2) return 'salao';
  if (y > .6 && y < 3.80 && z > -8.8 && z < 10.8 && a < 5.5) return 'coberta'; if (z > 8.35 && z < 17.2 && y > 3.6 && y < 5.98 && a < 5.2) return 'proa'; return '';
}
const D = LEVE ? { cabine: 17, salao: 17, mapas: 13, proa: 10, coberta: 5.5 } : { cabine: 34, salao: 30, mapas: 26, proa: 18, coberta: 9 }, LOD = LEVE ? 0 : 11;
/** a cada quadro, depois que o navio se mexeu: M = lugar do navio no mundo */
export function atualizaSalas(dt, M, luzes) {
  const S = SALAS; if (!S.on) return; _m.copy(M).invert(); U.uPoraoM.value.copy(_m); const furo = U.uCorte.value.w > 0, cima = furo && camera.position.y > U.uCorte.value.y; if (cima) _p.set(U.uCorte.value.x, U.uCorte.value.y - .65, U.uCorte.value.z); else _p.copy(camera.position); const c = _p.applyMatrix4(_m), d0 = c.length(); /* na visão de cima vale a sala onde o pirata está */ U.uPoraoOn.value = d0 < 70 ? 1 : 0; U.uPorao.value = S.luz; U.uPorao0.value.set(...P0); U.uPoraoT.value.set(NX * PASSO, NY * PASSO, NZ * PASSO); const on = S.onde = salaEm(c.x, c.y, c.z);
  for (const n in S.L) {
    const q = S.L[n], b = q.b, dx = Math.max(b.min.x - c.x, 0, c.x - b.max.x), dy = Math.max(b.min.y - c.y, 0, c.y - b.max.y), dz = Math.max(b.min.z - c.z, 0, c.z - b.max.z), d = Math.hypot(dx, dy, dz); let ve;
    if (on === n) ve = true; else if (on === 'coberta' || on === 'mapas') ve = false; else if (on === 'cabine') ve = n === 'salao'; else if (on === 'salao') ve = n === 'cabine' || (n === 'proa' && !LEVE); else if (on === 'proa') ve = n === 'salao' && !LEVE;
    else if (n === 'coberta') ve = c.y > 3.6 && Math.hypot(Math.max(0, Math.abs(c.x) - 1.2), Math.max(0, Math.abs(c.z - 4.6) - 2.4)) < D.coberta && c.y < 14; else if (n === 'proa') ve = d < D.proa && c.z < 8.6 && c.y < 8; else if (n === 'mapas') ve = d < D.mapas && c.y > 5.5; else ve = d < D[n];
    const l = d > LOD && on !== n ? 1 : 0; q.ve = ve; q.d = d; q.m[0].visible = ve && l === 0; q.m[1].visible = ve && (l === 1 || !LEVE); q.m[1].layers[l === 1 ? 'enable' : 'disable'](0); for (const o of q.pecas) o.visible = ve;
  }
  S.fechado = !cima && on === 'coberta' && c.y < 3.7; // nos quartos dos marinheiros só se vê o céu pela escotilha: a ilha e o mar nem são desenhados
  S.vidro.matrix.copy(M); S.vidro.matrixWorldNeedsUpdate = true; S.vidro.visible = d0 < 260; { const a = S.L.cabine, lim = D.cabine; uV.uLonge.value = a ? Math.min(1, Math.max(0, (a.d - lim * .72) / (lim * .22))) : 1; uV.uAcesa.value = HORA.luz; }
  // lampiões das salas: valem pela sala em que se está; as outras só quando dá para vê-las
  for (const f of luzes) if (f.nomeSala) { const n = f.nomeSala; f.peso = on === n ? 6 : on === 'coberta' || on === 'mapas' ? 0 : S.L[n] && S.L[n].ve ? (on ? (n === 'cabine' && c.z < -11 ? 8 : 1.2) : (n === 'cabine' || n === 'mapas') && c.z < -17 ? 4 : 1) : 0; } else f.peso = !on ? 1 : on === 'salao' && f.loc.z > -6 && f.loc.z < 0 ? 1.5 : .12; // os lampiões de fora quase não contam para quem está dentro
  const k = claridade(c.x, c.y, c.z), alvo = on ? Math.min(1, Math.max(0, 1 - k * 1.6)) : 0; S.escuro += (alvo - S.escuro) * (FOTO ? 1 : Math.min(1, dt * 1.6)); S.dentro += ((on ? 1 : 0) - S.dentro) * Math.min(1, dt * 2.5); OLHO.max = 1.3 + 1.15 * S.escuro;
}
/** este ponto (medidas do navio) está dentro do casco, abaixo do convés? ali não há mar */
export function noPorao(x, y, z) { if (!SALAS.on) return false; return y > .3 && y < 3.9 && z > -9.5 && z < 11.5 && Math.abs(x) < 5.4; }
