// Bichos: aqui ficam os caranguejos, que correm de lado e se enterram; as gaivotas estão em gaivota.js, as aves da mata em passaros.js e os bichos de criação em criacao.js.
import { THREE, U, V3, Q, cena, camera, sombreia } from './nucleo.js';
import { chao, inclinacao, sorteio, ACAMP, LUGAR } from './mundo.js';
import { OBJ, MOB, materialArranjo } from './objetos.js';
import { olhaDaqui } from './andar.js';
import { liga as ligaG, GAIV, pouso, tiraPouso, tiraPousos, criaGaivotas, atualizaGaivotas, deslocaGaivotas, espalhaGaivotas } from './gaivota.js';
import { liga as ligaP, criaPassaros, atualizaPassaros, espalhaPassaros, largaPassaros } from './passaros.js';
import { liga as ligaC, carregaCriacao, montaCriacao, criaCriacao, usaCriacao, atualizaCriacao, CRIA } from './criacao.js';
export { GAIV, pouso, tiraPouso, tiraPousos, carregaCriacao, montaCriacao };
/** recebe de principal.js as partes do jogo de que os bichos precisam */
export const ligaBichos = (m) => { ligaG(m); ligaP(m); ligaC(m); };
const C = { L: [], im: null }; const _m = new THREE.Matrix4(), _p = V3(), _x = V3(), _y = V3(), _z = V3(), _s = V3();
export function criaBichos() {
  const r = sorteio(4242), g = OBJ.caranguejo.geo[Q.nome === 'leve' ? 1 : 0], n = Q.nome === 'leve' ? 14 : 26, mt = materialArranjo('crab', MOB.texP[0], MOB.texP[1], { extraV: 'attribute vec2 aAnda;\n' });
  const ant = mt.onBeforeCompile; mt.onBeforeCompile = (s) => { ant(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
   { float pt=floor(color.a*20.+.5); float an=aAnda.x, ve=aAnda.y; transformed.y+=.002*sin(an*2.)*ve; if(pt>=1.&&pt<=8.){ float k=pt-1.; float fa=an+k*2.4; float w=smoothstep(.03,.11,abs(position.x)); transformed.y+=max(0.,sin(fa))*.020*w*ve; transformed.x+=cos(fa)*.016*w*ve; transformed.z+=sin(k*3.)*.002; } else if(pt>=9.){ float w=smoothstep(.03,.09,position.z); float sg=pt>9.5?1.:-1.; transformed.y+=(.012+.012*sin(uT*1.7+sg*1.4+instanceMatrix[3].x*3.))*w*(1.-ve*.5); transformed.x+=sg*.004*sin(uT*2.3+instanceMatrix[3].z)*w; } }`); }; mt.customProgramCacheKey = () => 'caranguejo';
  C.an = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); C.an.setUsage(THREE.DynamicDrawUsage); const ge = g.clone(); ge.setAttribute('aAnda', C.an); C.im = new THREE.InstancedMesh(ge, mt, n); C.im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); C.im.frustumCulled = false; sombreia(C.im, true, false, false); cena.add(C.im);
  C.n = n; for (let i = 0; i < n; i++) C.L.push(novo({ r }, r)); criaGaivotas(); criaPassaros(); criaCriacao(); CRIA.G = (LUGAR.monta && LUGAR.monta.criacao) || []; novos = true;
}
/** o navio chegou a outra ilha: os caranguejos passam a ser os dela; o resto anda junto com a origem do mapa */
export function usaBichos(l, dx = 0, dz = 0) {
  const r = Math.random, casa = l.casa, raio = l.raio || 150; C.L = l.carang = l.carang || Array.from({ length: C.n }, () => novo({ r }, r, casa ? 0 : raio)).filter((c) => c.x !== undefined); deslocaGaivotas(dx, dz); largaPassaros(); usaCriacao(l);
}
function novo(c, r, raio = 0) { for (let k = 0; k < 400; k++) { const cl = k % 5, x = raio ? (r() * 2 - 1) * raio : cl < 3 ? -60 + r() * 130 : -146 + r() * 292, z = raio ? (r() * 2 - 1) * raio : cl < 3 ? -4 + r() * 26 : -100 + r() * 210, h = chao(x, z), g = inclinacao(x, z, 1); if (h > .28 && h < 1.7 && Math.hypot(g[0], g[1]) < .4 && (raio || Math.hypot(x - ACAMP.x, z - ACAMP.z) > 9)) { Object.assign(c, { x, z, dx: 1, dz: 0, v: 0, alvo: 0, an: r() * 9, t: r() * 3, e: 1.15 + r() * .8, ry: r() * 6.28, fundo: 0, est: 'para', som: 0 }); break; } } return c; }
let novos = false;
export function atualizaBichos(dt, jog) {
  olhaDaqui(); if (novos) { novos = false; espalhaGaivotas(jog); espalhaPassaros(jog); }
  const L = C.L; let i = 0; for (const c of L) {
    const dx = c.x - jog.x, dz = c.z - jog.z, d = Math.hypot(dx, dz), perto = d < 26; c.t -= dt;
    if (c.est === 'enterra') { c.fundo = Math.min(1, c.fundo + dt * 1.6); if (c.t < 0 && d > 7) { c.est = 'sai'; } } else if (c.est === 'sai') { c.fundo = Math.max(0, c.fundo - dt * .7); if (c.fundo === 0) c.est = 'para'; }
    else { if (d < 3.4) { c.est = 'foge'; c.t = .9 + Math.random(); const a = Math.atan2(dz, dx) + (Math.random() - .5) * .9 * dt * 8; c.dx = Math.cos(a); c.dz = Math.sin(a); c.alvo = 1.9; if (d < 1.1 && Math.random() < dt * 3) { c.est = 'enterra'; c.t = 4 + Math.random() * 5; c.alvo = 0; } } else if (c.t < 0) { if (c.est === 'para') { c.est = 'anda'; c.t = .5 + Math.random() * 1.6; const a = Math.random() * 6.28; c.dx = Math.cos(a); c.dz = Math.sin(a); c.alvo = .25 + Math.random() * .5; } else { c.est = 'para'; c.t = .7 + Math.random() * 3.5; c.alvo = 0; } }
      c.v += (c.alvo - c.v) * Math.min(1, dt * 9); const nx = c.x + c.dx * c.v * dt, nz = c.z + c.dz * c.v * dt, h = chao(nx, nz); if (h > U.uMare.value + .02 && h < 2.1) { c.x = nx; c.z = nz; } else { c.dx = -c.dx + (Math.random() - .5); c.dz = -c.dz + (Math.random() - .5); const q = Math.hypot(c.dx, c.dz) || 1; c.dx /= q; c.dz /= q; } c.an += c.v * dt * 34; const ry = Math.atan2(c.dx, c.dz) + Math.PI / 2; let a = ry - c.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > Math.PI / 2) a = a > 0 ? a - Math.PI : a + Math.PI; c.ry += a * Math.min(1, dt * 7); }
    if (!perto && camera.position.distanceToSquared(_p.set(c.x, 1, c.z)) > 1600) { continue; }
    const g = inclinacao(c.x, c.z); _y.set(-g[0], 1, -g[1]).normalize(); _z.set(Math.sin(c.ry), 0, Math.cos(c.ry)); _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z).scale(_s.setScalar(c.e)); _m.setPosition(c.x, chao(c.x, c.z) - c.fundo * .075 * c.e, c.z); C.im.setMatrixAt(i, _m); C.an.setXY(i, c.an, Math.min(1, c.v / .5)); i++;
  }
  C.im.count = i; C.im.instanceMatrix.needsUpdate = true; C.an.needsUpdate = true; atualizaGaivotas(dt, jog); atualizaPassaros(dt, jog); atualizaCriacao(dt, jog);
}
