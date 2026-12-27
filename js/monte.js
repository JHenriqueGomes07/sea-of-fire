// Montes de coisas repetidas (barris, caixotes, canhões, lampiões...): um desenho só para centenas de peças, cada uma com a versão certa para a distância e sumindo quando está longe.
import { THREE, Q, V3, sombreia, medeLote } from './nucleo.js';
import { OBJ, MOB } from './objetos.js';
import { LUGAR } from './mundo.js';
const { max } = Math, PERTO = { leve: 7, media: 16, alta: 30, ultra: 48 }[Q.nome], SOME = { leve: 45, media: 85, alta: 140, ultra: 220 }[Q.nome], MONTES = [], _p = V3(1e9, 0, 0);
export class Monte {
  /** some = distância em que as peças deixam de aparecer; sombra = [perto, meio, longe] */
  constructor(nome, { perto = PERTO, some = SOME, sombra = [true, true, false] } = {}) { this.nome = nome; this.perto = perto; this.some = some; this.sombra = sombra; this.L = {}; this.T = []; this.lugar = LUGAR.monta; }
  poe(nome, M, { cor = null, some = 0 } = {}) { const O = OBJ[nome]; if (!O) throw new Error('objeto ' + nome); const o = { nome, M: M.clone(), cor, some }; (this.L[O.tipo] = this.L[O.tipo] || []).push(o); return o; }
  fecha(pai) {
    for (const t in this.L) {
      const L = this.L[t], tipos = [...new Set(L.map((o) => o.nome))]; let nv = 0, ni = 0; for (const n of tipos) for (const g of OBJ[n].geo.slice(0, 2)) if (g) { nv += g.attributes.position.count; ni += g.index.count; }
      const B = new THREE.BatchedMesh(L.length, nv, ni, MOB[t]), G = {}; B.name = this.nome + '_' + t; for (const n of tipos) { const a = B.addGeometry(OBJ[n].geo[0]), b = OBJ[n].geo[1] ? B.addGeometry(OBJ[n].geo[1]) : a; G[n] = [a, b]; }
      const tem = L.some((o) => o.cor), c = new THREE.Color(); for (const o of L) { const g = OBJ[o.nome].geo[0]; if (!g.boundingSphere) g.computeBoundingSphere(); o.c = g.boundingSphere.center.clone().applyMatrix4(o.M); o.r = g.boundingSphere.radius * o.M.getMaxScaleOnAxis(); o.G = G[o.nome]; o.k = 1; o.v = true; o.id = B.addInstance(o.G[1]); B.setMatrixAt(o.id, o.M); if (tem) B.setColorAt(o.id, o.cor ? c.setRGB(...o.cor) : c.setRGB(1, 1, 1)); }
      sombreia(B, ...this.sombra); if (MOB[t].userData.sombra) B.customDepthMaterial = MOB[t].userData.sombra; B.matrixAutoUpdate = false; B.frustumCulled = false; medeLote(B); pai.add(B); this.T.push({ B, L, i: 0 });
    }
    this.L = {}; MONTES.push(this); return this;
  }
  atualiza(cp, tudo) { for (const T of this.T) { const n = T.L.length, m = tudo ? n : max(8, n >> 4); for (let e = 0; e < m; e++) { const o = T.L[T.i = (T.i + 1) % n], d = o.c.distanceTo(cp) - o.r, k = d < this.perto * (o.k ? 1 : 1.06) ? 0 : 1, v = d < (o.some || this.some) * (o.v ? 1.04 : 1) && !o.sumiu; if (v !== o.v) { o.v = v; T.B.setVisibleAt(o.id, v); } if (v && k !== o.k) { o.k = k; T.B.setGeometryIdAt(o.id, o.G[k]); } } } }
}
/** esconde ou mostra uma peça (quebrada, apanhada) */
export function some(o, sim = true) { o.sumiu = sim; }
export function atualizaMontes(cp) { const tudo = _p.distanceTo(cp) > 12; _p.copy(cp); for (const m of MONTES) if (!m.lugar || m.lugar === LUGAR.aqui) m.atualiza(cp, tudo); }
