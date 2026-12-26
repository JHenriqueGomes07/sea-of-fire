// A gente no convés dos outros navios: pessoas leves, já em pose, numa malha só por navio. Balançam de leve e, quando o navio afunda, correm para a borda e pulam no mar.
// Os corpos vêm das pessoas do jogo (ferramentas/marujada.mjs -> modelos/marujada.json); a Marinha usa casaca azul e chapéu de três bicos, por cima da roupa.
import { THREE, U, V3, V4, dados, remenda, sombreia } from './nucleo.js';
import { linear } from './perfil.js';
import { FICHAS } from './estaleiro.js';
import { respingo } from './particulas.js';
import { toca } from './som.js';
import { alturaMar } from './agua.js';
const { sin, cos, abs, max, min, sqrt, PI, random } = Math, HP = PI / 2;
let D = null; const G = {}, bytes = (s, K) => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return new K(b.buffer); };
export async function carregaMarujos() { const j = await dados('marujada'); D = {}; for (const k in j) { const q = j[k]; D[k] = { p: bytes(q.p, Int16Array), n: bytes(q.n, Int8Array), c: bytes(q.c, Uint8Array), i: bytes(q.i, Uint16Array) }; } }
/** onde fica cada um: [pose, x, altura do chão, z, para onde olha] */
const LUGAR = {
  galeao: [['leme', 0, 7.38, -12.82, 0], ['acena', -2.7, 7.40, -11.2, -1.2], ['borda', 4.70, 3.87, 4.1, HP], ['borda2', -4.70, 3.87, 4.5, -HP], ['borda2', 3.90, 6.53, -5.6, HP], ['borda', -3.90, 6.53, -5.6, -HP], ['parado', 1.15, 6.08, 13.5, .2], ['cruza', -1.5, 6.50, -4.9, -.4], ['parado2', 1.6, 3.87, .4, -.5], ['parado', -2.9, 3.87, 8.2, -1.9], ['parado2', 2.9, 3.87, 7.2, 1.7]],
  bergantim: [['leme', 0, 4.56, -3.59, 0], ['cruza', -1.3, 4.55, -3.9, -.6], ['borda', 2.52, 2.90, 3.3, HP], ['borda2', -2.52, 2.78, 4.9, -HP], ['parado', .6, 4.22, 8.5, .1], ['acena', -.7, 2.93, 1.9, -1.0], ['parado2', 1.1, 2.90, 5.6, 1.4]],
  chalupa: [['leme', 0, 3.90, -7.11, 0], ['parado2', -.6, 3.80, 5.1, .1], ['cruza', 1.0, 2.23, .9, 1.4]],
};
const TINTAS = [[1, 1, 1], [.62, .74, 1.05], [1.05, .72, .60], [.70, .92, .70], [1.1, 1.0, .74], [.62, .60, .62]], CORRE = 2.5;
/** largura do casco na altura z */
const largura = (F, z) => { const [z0, z1, w] = F.casco, u = min(w.length - 1.001, max(0, (z - z0) / (z1 - z0) * (w.length - 1))), i = u | 0; return w[i] + (w[i + 1] - w[i]) * (u - i); };
function monta(id) {
  if (G[id]) return G[id]; const L = LUGAR[id], F = FICHAS[id]; let nv = 0, ni = 0; for (const [k] of L) { nv += D[k].p.length / 3; ni += D[k].i.length; } const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4), E = new Float32Array(nv * 4), I = new Uint16Array(ni), Q = []; let o = 0, oi = 0;
  L.forEach(([k, x, y, z, dir], q) => { const d = D[k], n = d.p.length / 3, s = sin(dir), c = cos(dir), lado = x < 0 ? -1 : 1, beira = max(.2, largura(F, z) - abs(x) + .25), fase = ((q * .618 + .13) % 1), t = TINTAS[(q * 5 + 2) % TINTAS.length], e = .95 + ((q * .37) % 1) * .09;
    for (let i = 0; i < n; i++) { const a = d.p[i * 3] / 1e4 * e, b = d.p[i * 3 + 1] / 1e4 * e, f = d.p[i * 3 + 2] / 1e4 * e, j = o + i, zo = Math.round(d.c[i * 4 + 3] / 32), m = zo === 1 || zo === 2; P[j * 3] = x + a * c + f * s; P[j * 3 + 1] = y + b; P[j * 3 + 2] = z - a * s + f * c; N[j * 4] = d.n[i * 3] * c + d.n[i * 3 + 2] * s; N[j * 4 + 1] = d.n[i * 3 + 1]; N[j * 4 + 2] = -d.n[i * 3] * s + d.n[i * 3 + 2] * c; for (let h = 0; h < 3; h++) C[j * 4 + h] = min(255, d.c[i * 4 + h] * (m ? sqrt(t[h]) : 1)); C[j * 4 + 3] = d.c[i * 4 + 3]; E[j * 4] = y; E[j * 4 + 1] = fase; E[j * 4 + 2] = lado; E[j * 4 + 3] = beira; }
    for (let i = 0; i < d.i.length; i++) I[oi + i] = d.i[i] + o; o += n; oi += d.i.length; const t0 = fase * 5 + beira / CORRE, h = y - .6; Q.push({ x: x + lado * (beira + 1.9), z, t: t0 + (2.4 + sqrt(2.4 * 2.4 + 2 * 9.8 * h)) / 9.8 }); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('cor', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('pe', new THREE.BufferAttribute(E, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.boundingSphere.radius += 8; return G[id] = { g, Q };
}
/** farda de cada tipo de navio: casaca, calção e meias; null = cada um com a sua roupa */
const FARDA = { marinha: ['#1d376b', '#d6cdb4', '#cfc8b6'], cinzas: ['#26232a', '#34201a', '#1b191c'], mercante: null, pesca: null };
function material(u) {
  const m = new THREE.MeshStandardMaterial({ roughness: .86, metalness: 0, side: THREE.DoubleSide }); remenda(m, 'marujos', (s) => { Object.assign(s.uniforms, u, { uT: U.uT });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cor,pe; uniform vec4 uRo; uniform vec3 uRo1,uRo2; uniform float uPula,uT; varying vec3 vCorM;\n').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float zo=floor(cor.a*255./32.+.5), veste=uRo.w, h=max(0.,position.y-pe.x); vCorM=cor.rgb*cor.rgb; if(veste>.5&&zo>.5) vCorM=(zo<1.5||zo>5.5)?uRo.rgb*(.55+.9*max(max(vCorM.r,vCorM.g),vCorM.b)):zo<2.5?uRo1:zo<3.5?uRo2:zo<4.5?vec3(.013,.012,.012):vCorM*mix(vec3(1.),vec3(.8,.3,.1),step(1.5,veste)); if(veste>.5&&zo>1.5&&zo<3.5) vCorM*=.80+.2*sin(position.y*21.+pe.y*9.);
        transformed.x+=h*.020*sin(uT*.9+pe.y*6.28); transformed.z+=h*.016*sin(uT*.7+pe.y*19.); if(veste<.5&&zo>4.5) transformed=vec3(0.);
        float q=uPula-pe.y*5.; if(q>0.){ float q1=pe.w/${CORRE.toFixed(1)}, a=min(q,q1), b=max(0.,q-q1); transformed.x+=pe.z*(a*${CORRE.toFixed(1)}+b*1.9); transformed.y+=abs(sin(a*9.))*.09+b*2.4-4.9*b*b; if(b>0.) transformed.z+=h*.25*sin(b*7.+pe.y*20.); if(b>2.4) transformed=vec3(0.); } }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCorM;\n').replace('#include <map_fragment>', 'diffuseColor.rgb=vCorM;'); }); return m;
}
/** a tripulação de um navio n (js/frota.js) */
export function embarca(n) {
  if (!D) return; const q = monta(n.id), f = FARDA[n.tipo], c = f && f.map(linear), u = { uRo: { value: c ? V4(...c[0], n.tipo === 'cinzas' ? 2 : 1) : V4(0, 0, 0, 0) }, uRo1: { value: c ? V3(...c[1]) : V3() }, uRo2: { value: c ? V3(...c[2]) : V3() }, uPula: { value: -1 } }; n.mg = new THREE.Mesh(q.g, material(u)); n.mg.name = 'marujos'; sombreia(n.mg, false, false, false); n.g.add(n.mg); n.pula = -1; n.uPula = u.uPula; n.caiu = 0; n.quem = q.Q.slice().sort((a, b) => a.t - b.t);
}
const _p = V3();
/** a cada quadro: quem se vê, e quem já pulou */
export function atualizaMarujos(n, dt, visto) {
  if (!n.mg) return; n.mg.visible = visto && n.pula < 13; if (n.pula < 0) return; n.pula += dt; n.uPula.value = n.pula; while (n.caiu < n.quem.length && n.quem[n.caiu].t < n.pula) { const q = n.quem[n.caiu++]; if (n.d > 260) continue; _p.set(q.x, 0, q.z).applyMatrix4(n.g.matrixWorld); _p.y = alturaMar(_p.x, _p.z); respingo(_p.x, _p.y, _p.z, .9, 0, 0); toca('agua', 'respingo', { p: _p.clone(), ref: 10, v: .8 }); }
}
void random;
