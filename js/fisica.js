// Colisões: rochas e construções (malha com árvore de busca), troncos (cilindros) e alturas.
import * as THREE from 'three';
import { MeshBVH, GeoUtil } from 'extras';
import { chao, morro } from './mundo.js';
export const partes = [];
/** o que é sólido na ilha em uso: { geo, bvh, cx (caixa) }. Cada ilha tem a sua lista, e a sua malha de troncos (quadros de 4 m) */
let solidos = [], malha = new Map(); export function usaSolidos(l, t) { solidos = l; malha = t; }
export function junta(obj, filtro, tipo = 0) { obj.updateMatrixWorld(true); obj.traverse((o) => { if (!o.isMesh || (filtro && !filtro(o))) return; const g = geoMundo(o); g.userData.tipo = tipo; partes.push(g); }); }
export function geoMundo(o) { const g = o.geometry, p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(a, 3)); const ix = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i); if (o.matrixWorld.determinant() < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } r.setIndex(new THREE.BufferAttribute(ix, 1)); return r; }
export function caixa(w, h, d, x, y, z, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); partes.push(g); }
export function ergue() { const g = partes.length > 1 ? GeoUtil.mergeGeometries(partes.map((p) => { const q = p.index ? p : p; const ix = q.index.array instanceof Uint32Array ? q.index : new THREE.BufferAttribute(new Uint32Array(q.index.array), 1); q.setIndex(ix); if (!q.attributes.tipo) q.setAttribute('tipo', new THREE.BufferAttribute(new Uint8Array(q.attributes.position.count).fill(q.userData.tipo || 0), 1)); return q; })) : partes[0]; return corpoDe(g); }
/** deixa uma malha pronta para bater nela */
export function corpoDe(g) { g.computeBoundingBox(); return { geo: g, bvh: new MeshBVH(g, { maxLeafSize: 8 }), cx: g.boundingBox }; }
const ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
/** altura do que há de sólido abaixo de y0 (rocha, cais, terreno) */
export function alturaSolida(x, z, y0 = 60, lim = 80, L = solidos) { const y = chao(x, z); let o = null; ray.origin.set(x, y0, z); ray.direction.set(0, -1, 0); for (const s of L) { const c = s.cx; if (x < c.min.x || x > c.max.x || z < c.min.z || z > c.max.z) continue; const h = s.bvh.raycastFirst(ray, THREE.DoubleSide, 0, o ? o.distance : lim); if (h) o = h; } return { y, hit: o }; }
export function poeTronco(x, z, r, h = 12, M = malha) { const t = { x, z, r, h }; const k = (Math.floor(x / 4)) + ',' + (Math.floor(z / 4)); if (!M.has(k)) M.set(k, []); M.get(k).push(t); }
/** empurra um círculo (jogador) para fora dos troncos */
export function foraTroncos(p, r) { const i = Math.floor(p.x / 4), j = Math.floor(p.z / 4); let bateu = false; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const L = malha.get((i + a) + ',' + (j + b)); if (L) for (const t of L) { const dx = p.x - t.x, dz = p.z - t.z, m = r + t.r, d = Math.hypot(dx, dz); if (d < m && d > 1e-4 && p.y < morro(t.x, t.z) + t.h && p.y > morro(t.x, t.z) - 2.6) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); bateu = true; } } } return bateu; }
// corpos que se mexem (navio, prancha): malha própria + objeto que diz onde ela está
export const moveis = []; const _inv = new THREE.Matrix4(), _rl = new THREE.Ray(), _pt = new THREE.Vector3();
export function poeMovel(m) { m.ligado = true; m.inv = new THREE.Matrix4(); moveis.push(m); return m; }
/** um corpo que leva junto quem está em cima: guarda() antes de ele se mexer; leva(p) depois, que devolve quanto virou. rumo() = para onde ele aponta */
export function carona(m, rumo) { m.ant = new THREE.Matrix4(); m.tem = false; m.ry = 0; m.guarda = () => { m.ant.copy(m.obj.matrixWorld).invert(); m.ry = rumo ? rumo() : 0; m.tem = true; }; m.leva = (p) => { if (!m.tem) return 0; _pt.copy(p).applyMatrix4(m.ant).applyMatrix4(m.obj.matrixWorld); p.copy(_pt); return rumo ? Math.atan2(Math.sin(rumo() - m.ry), Math.cos(rumo() - m.ry)) : 0; }; return m; }
export function tiraMovel(m) { const i = moveis.indexOf(m); if (i >= 0) moveis.splice(i, 1); if (m) m.geo.dispose(); }
/** o raio (de o, para d, até lim metros) passa perto desta caixa? */
const cruza = (c, o, d, lim) => { for (const k of ['x', 'y', 'z']) { const a = o[k], b = a + d[k] * lim; if (Math.max(a, b) < c.min[k] || Math.min(a, b) > c.max[k]) return false; } return true; };
/** raio contra tudo que é sólido; devolve { d, corpo, p, n } ou null (não inclui o terreno) */
export function raio(o, d, lim) { let r = null; ray.origin.copy(o); ray.direction.copy(d); for (const s of solidos) { const L = r ? r.d : lim; if (!cruza(s.cx, o, d, L)) continue; const h = s.bvh.raycastFirst(ray, THREE.DoubleSide, 0, L); if (h) r = { d: h.distance, corpo: null, p: h.point.clone(), n: h.face.normal.clone(), tipo: s.geo.attributes.tipo ? s.geo.attributes.tipo.array[h.face.a] : 1 }; } for (const m of moveis) { if (!m.ligado || m.obj.getWorldPosition(_pt).distanceTo(o) > m.raio + lim) continue; _inv.copy(m.obj.matrixWorld).invert(); _rl.copy(ray).applyMatrix4(_inv); const h = m.bvh.raycastFirst(_rl, THREE.DoubleSide, 0, r ? r.d : lim); if (h) r = { d: h.distance, corpo: m, p: h.point.clone().applyMatrix4(m.obj.matrixWorld), n: h.face.normal.clone().transformDirection(m.obj.matrixWorld), tipo: 0 }; } return r; }

// ---------------------------------------------------------------- cápsula (corpo do jogador) contra paredes e objetos
const _cx = new THREE.Box3(), _sg = new THREE.Line3(), _sl = new THREE.Line3(), _tp = new THREE.Vector3(), _cp = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _d0 = new THREE.Vector3();
function empurra(bvh, r) { let bateu = false; _cx.makeEmpty(); _cx.expandByPoint(_sl.start); _cx.expandByPoint(_sl.end); _cx.min.addScalar(-r); _cx.max.addScalar(r); bvh.shapecast({ intersectsBounds: (b) => b.intersectsBox(_cx), intersectsTriangle: (t) => { const d = t.closestPointToSegment(_sl, _tp, _cp); if (d < r) { const f = r - d; if (d > 1e-5) _cp.sub(_tp).multiplyScalar(f / d); else { t.getNormal(_cp); _cp.multiplyScalar(f); } _sl.start.add(_cp); _sl.end.add(_cp); bateu = true; } } }); return bateu; }
/** tira a cápsula (pé em p, de y0 até y1, raio r) de dentro das paredes; muda p e devolve true se encostou */
export function colide(p, y0, y1, r, vertical = false) { let b = false; _sg.start.set(p.x, p.y + y0 + r, p.z); _sg.end.set(p.x, p.y + y1 - r, p.z);
  for (const s of solidos) { const c = s.cx; if (p.x < c.min.x - r || p.x > c.max.x + r || p.z < c.min.z - r || p.z > c.max.z + r || p.y + y1 < c.min.y || p.y + y0 > c.max.y) continue; _sl.copy(_sg); if (empurra(s.bvh, r)) { _d0.subVectors(_sl.start, _sg.start); if (!vertical) _d0.y = 0; p.add(_d0); _sg.start.add(_d0); _sg.end.add(_d0); b = true; } }
  for (const m of moveis) { if (!m.ligado || m.obj.getWorldPosition(_pt).distanceTo(p) > m.raio + 3) continue; _inv.copy(m.obj.matrixWorld).invert(); _sl.copy(_sg).applyMatrix4(_inv); if (empurra(m.bvh, r)) { _sl.applyMatrix4(m.obj.matrixWorld); _d0.subVectors(_sl.start, _sg.start); if (!vertical) _d0.y = 0; p.add(_d0); _sg.start.add(_d0); _sg.end.add(_d0); b = true; } }
  return b; }
