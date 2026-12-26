// Os oito faróis da história: ruínas que o capitão Sete-Cinzas queimou. Quem carrega a chama do pai acende um por um, e o mar volta a ter luz.
import { THREE, U, V3, cenaTransp, GLSL, modelo, dados, sombreia } from './nucleo.js';
import { leitor, LUGAR, chao, sorteio } from './mundo.js';
import { ILHAS } from './mapa.js';
import { matRuina } from './ilha.js';
import { partes, geoMundo, caixa, alturaSolida } from './fisica.js';
import { Conjunto, matriz } from './objetos.js';
import { fogueira } from './fogo.js';
import { luz } from './luzes.js';
import { HORA } from './ceu.js';
import { poeAcao, aviso } from './acoes.js';
import { age, JOG } from './jogador.js';
import { doMundo, anota } from './mundos.js';
import { ganha, pirata, feitoMax } from './perfil.js';
import { solta, FAISCA, FUMACA } from './particulas.js';
const { sin, cos, random } = Math, PISO = 4.22, BRASA = [-1.31, PISO, .61]; let G = null, L = [];
export const FAROIS = L; export const acesos = () => doMundo('farois');
export async function carregaFarois() { const [g, l] = await Promise.all([modelo('farol'), dados('farois')]); G = {}; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) G[(o.name || o.parent.name).split('|')[0]] = { g: o.geometry, m: o.matrixWorld.clone() }; }); l.forEach(([i, x, z, giro, alt], id) => L.push({ id, i, x, z, giro, alt })); }
/** monta o farol desta ilha, se ela tiver um */
export function poeFarol(l) {
  const f = L.find((q) => q.i === l.i); if (!f || !G) return null; const { x, z, giro } = f, chao = leitor(l.mapa).chao;   /* o chão desta ilha, que pode não ser a ilha onde o pirata está */ let y = chao(x - sin(giro) * 4.1, z - cos(giro) * 4.1); for (let a = 0; a < 12; a++) for (const d of [0, 1.4, 2.8]) y = Math.max(y, chao(x + sin(a / 6 * Math.PI) * d, z + cos(a / 6 * Math.PI) * d)); y += .05;   // o piso fica por cima do chão; o alicerce desce até onde precisar
  const M = matriz(x, y, z, giro, 1), p = V3(...BRASA).applyMatrix4(M), lod = new THREE.LOD(); for (const [n, d] of [['farol_perto', 0], ['farol_longe', 110]]) { const m = new THREE.Mesh(G[n].g, matRuina); m.applyMatrix4(G[n].m); sombreia(m, true, true, false); lod.addLevel(m, d); }
  (l.limpos || (l.limpos = [])).push([x, z, 3.9]); lod.applyMatrix4(M); lod.updateMatrixWorld(true); l.g.add(lod); { const m = new THREE.Mesh(G.farol_colisao.g); m.matrixAutoUpdate = false; m.matrixWorld.copy(M).multiply(G.farol_colisao.m); const g = geoMundo(m); g.userData.tipo = 1; partes.push(g); }
  { // pedras que caíram da torre: espalhadas pelo chão em volta, mais para o lado do mar
    const r = sorteio(1716 + l.i), n = 34, im = new THREE.InstancedMesh(G.farol_bloco.g, matRuina, n), v = V3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V3(), W = new THREE.Matrix4(); let k = 0; for (let t = 0; t < 200 && k < n; t++) { const an = giro + (r() + r() + r() - 1.5) * 2.1, d = 4.5 + r() * r() * 5.5, px = x + sin(an) * d, pz = z + cos(an) * d, h = alturaSolida(px, pz, y + 9, 40, l.solidos), py = Math.max(h.hit ? h.hit.point.y : h.y, chao(px, pz)); if (py < -1.5 || (Math.abs(sin(an + Math.PI - giro) * d) < 1.3 && cos(an - giro) < 0)) continue; const z0 = .62 + r() * .55; e.set((r() - .5) * .8, r() * 6.28, (r() - .5) * .8); W.compose(v.set(px, py + .10 * z0, pz), q.setFromEuler(e), s.set(z0, z0 * (.8 + r() * .4), z0)).multiply(G.farol_bloco.m); im.setMatrixAt(k++, W); if (z0 > .8) caixa(.8 * z0, .5 * z0, .7 * z0, px, py + .08, pz, e.y); }
    im.count = k; im.computeBoundingSphere(); sombreia(im, true, true, false); l.g.add(im); }
  const c = new Conjunto('farol', 30); c.poe('caldeirao', matriz(p.x, p.y + .02, p.z, 1.1, 1.75)); c.poe('galho_a', matriz(p.x, p.y + .62, p.z, .4, .8)); c.poe('galho_b', matriz(p.x, p.y + .66, p.z, 2.1, .8)); c.fecha(undefined, [true, true, false]);
  const v = { f, p: V3(p.x, p.y + .78, p.z), l, on: false }; VIVOS.push(v); if (VIVOS.length > 12) VIVOS.shift(); if (acesos().includes(f.id)) liga(v);
  else poeAcao({ p: V3(p.x, p.y, p.z), r: 2.3, txt: f.id ? 'Acender o farol' : 'Acender o farol do seu pai', pode: () => !v.on && !v.indo, faz: () => acende(v) }); return v;
}
/** acende um farol de longe (as chamas voltaram para casa). Devolve o ouro ganho, ou 0 se ele já estava aceso */
export function acendeFarol(id) { const f = L[id]; if (!f || !anota('farois', id)) return 0; const v = VIVOS.find((q) => q.f === f && q.l.g.parent); if (v && !v.on) liga(v); feitoMax('farois', acesos().length); let ouro = id ? 180 : 90; if (acesos().length === L.length) ouro += 2000; ganha(pirata(), ouro); return ouro; }
const VIVOS = [];
function liga(v) { v.on = true; const a = LUGAR.monta; LUGAR.monta = v.l; fogueira(v.p.x, v.p.y - .12, v.p.z, 1.9); luz({ p: V3(v.p.x, v.p.y + 1.0, v.p.z), cor: [1, .50, .17], raio: 34, forca: () => 7 + 26 * HORA.luz, brilho: 3.4, trem: .22 }); LUGAR.monta = a; }
function acende(v) {
  v.indo = true; JOG.yaw = Math.atan2(v.p.x - JOG.p.x, v.p.z - JOG.p.z); JOG.v.set(0, 0, 0); let f = 0; const pronto = () => { if (f) return; f = 1; liga(v); JOG.som('acende', v.p);
    for (let i = 0; i < 46; i++) solta(FAISCA, v.p.x + (random() - .5) * .7, v.p.y + .2, v.p.z + (random() - .5) * .7, (random() - .5) * 2.4, 2 + random() * 4.6, (random() - .5) * 2.4, .8 + random() * 1.1, .02 + random() * .03, { grav: 2.2, ar: .5 }); for (let i = 0; i < 8; i++) solta(FUMACA, v.p.x, v.p.y + .6, v.p.z, (random() - .5) * .8, 1.4 + random(), (random() - .5) * .8, 2.6, .7, { cresce: 1.2, op: .35 });
    const novo = anota('farois', v.f.id), n = acesos().length; if (!novo) return; feitoMax('farois', n); const ouro = v.f.id ? 180 : 90; ganha(pirata(), ouro); aviso(v.f.id ? `Farol aceso! ${n} de ${L.length} · +${ouro} moedas de ouro` : `A chama do seu pai voltou para casa. ${n} de ${L.length} faróis acesos`); if (n === L.length) { ganha(pirata(), 2000); aviso('Os oito faróis estão acesos. O mar é livre outra vez! +2.000 moedas de ouro'); } else if (n === 1) aviso('Sete-Cinzas apagou outros sete. Eles estão marcados na sua carta'); };
  age('interage', { trava: true, de: .2, ate: 1.9, ritmo: .95, quadro: (t) => { if (t > 1.0) pronto(); }, fim: pronto });
}
// ---- a luz de cada farol aceso, vista de muito longe
let far = null;
export function criaLuzesDoMar() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new THREE.InstancedBufferAttribute(new Float32Array(8 * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', a); g.instanceCount = 0;
  far = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: Object.assign({ uNo: { value: 0 } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 aP; varying vec2 vQ; varying float vD,vF; void main(){ vQ=position.xy; vF=aP.w; vec4 v=viewMatrix*vec4(aP.xyz,1.); vD=-v.z; v.xyz+=normalize(-v.xyz)*6.; v.xy+=position.xy*(5.+vD*.022); gl_Position=projectionMatrix*v; }',
    fragmentShader: GLSL + 'uniform float uNo; varying vec2 vQ; varying float vD,vF; void main(){ float d=length(vQ); if(d>1.) discard; float t=sin(uT*7.+vF*5.)*.08+sin(uT*13.+vF*3.)*.05; float nu=exp(-d*d*180.)*(3.+t*8.)+exp(-d*d*22.)*.22+pow(1.-d,4.)*.05; gl_FragColor=vec4(vec3(1.,.52,.18)*nu*mix(.10,1.25,uNo)*smoothstep(60.,220.,vD)*exp(-vD*uNeb.x*.35),1.); }' })); far.frustumCulled = false; far.renderOrder = 5; cenaTransp.add(far);
}
let tF = 0;
export function atualizaFarois(dt) {
  if (!far) return; far.material.uniforms.uNo.value = HORA.luz; if ((tF -= dt) > 0) return; tF = .5; const a = far.geometry.attributes.aP, o = U.uOrig.value, ja = acesos(); let n = 0;
  for (const f of L) { if (!ja.includes(f.id)) continue; const q = ILHAS[f.i]; if (!q) continue; a.setXYZW(n++, q.x - o.x + f.x, f.alt + .8, q.z - o.y + f.z, f.id); } far.geometry.instanceCount = n; a.needsUpdate = true; far.visible = n > 0;
}
