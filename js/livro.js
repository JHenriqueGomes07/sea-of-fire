// O Livro dos Faróis: fechado (em cima da mesa) e aberto (nas mãos do velho Baltazar).
import { THREE, textura, sombreia, Q } from './nucleo.js';
const PG = 1400 / 2048, { sin, cos, abs, exp, PI } = Math; let mat = null, liso = null;
const material = () => { if (mat) return mat; mat = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: .82, side: THREE.DoubleSide }); liso = new THREE.MeshStandardMaterial({ color: 0xc9b083, roughness: .95 }); textura('texturas/livro.webp', { srgb: true, rep: false, aniso: 8, max: Q.nome === 'leve' ? 1024 : 2048 }).then((t) => { mat.map = t; mat.color.set(0xffffff); mat.needsUpdate = true; }).catch(() => {}); return mat; };
const uv = (g, f) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const [a, b] = f(u.getX(i), u.getY(i)); u.setXY(i, a, b); } return g; }, m = (g, k, o) => { const q = new THREE.Mesh(g, k); sombreia(q, true, false, false); o.add(q); return q; };
/** fechado, deitado: .20 x .055 x .28, a capa para cima, a lombada em -x */
export function COISA_LIVRO() {
  const o = new THREE.Group(), M = material(), W = .20, L = .28, A = .050; const capa = (y) => { const g = new THREE.BoxGeometry(W, .007, L); uv(g, (a, b) => [PG + a * (1 - PG), 1 - b]); m(g, M, o).position.y = y; }; capa(.0035); capa(A + .0035); m(new THREE.BoxGeometry(W - .012, A - .006, L - .012), liso, o).position.set(-.001, .003 + A / 2, 0);
  const lo = new THREE.CylinderGeometry(A * .56, A * .56, L, 10, 1, false, PI, PI); lo.rotateX(PI / 2); lo.scale(.45, 1, 1); uv(lo, (a, b) => [PG + (.03 + .05 * a) * (1 - PG), b]); m(lo, M, o).position.set(-W / 2, .003 + A / 2, 0); const fe = new THREE.MeshStandardMaterial({ color: 0xa87f3a, roughness: .4, metalness: .9 }); for (const z of [-.075, .075]) m(new THREE.BoxGeometry(.05, A + .016, .018), fe, o).position.set(W / 2 - .02, .003 + A / 2, z); return o;
}
/** aberto: a costura em z, as páginas viradas para +y, o pé da página em +z */
export function livroAberto() {
  const o = new THREE.Group(), M = material(), W = .40, L = .275, g = new THREE.PlaneGeometry(W, L, 28, 6); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), a = abs(x) / (W / 2); p.setY(i, .026 * (1 - exp(-a * 16)) * (1 - .55 * a * a) + .004 + .0025 * sin(x * 30 + p.getZ(i) * 9) * a); } g.computeVertexNormals(); uv(g, (a, b) => [a * PG, 1 - b]); m(g, M, o);
  for (const s of [-1, 1]) { const c = new THREE.BoxGeometry(W / 2 + .008, .006, L + .016); uv(c, (a, b) => [PG + a * (1 - PG), 1 - b]); const q = m(c, M, o); q.position.set(s * (W / 4 + .003), -.003, 0); q.rotation.z = s * .05; const f = new THREE.BoxGeometry(W / 2 - .004, .014, L - .004); m(f, liso, o).position.set(s * W / 4, .004, 0); } return o;
}
void cos;
