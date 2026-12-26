// Abre um buraco de verdade no terreno de uma ilha: corta os triângulos que caem dentro de um contorno (visto de cima), para a entrada de uma construção enterrada.
import { THREE } from './nucleo.js';
const EPS = 1e-4;
/** corta o polígono P (vértices com x, y, z) onde lado(v) troca de sinal; devolve [o lado de fora, o lado de dentro] */
function divide(P, lado) {
  const F = [], D = [], n = P.length; let a = P[n - 1], la = lado(a);
  for (const b of P) { const lb = lado(b); if ((la > EPS && lb < -EPS) || (la < -EPS && lb > EPS)) { const t = la / (la - lb), m = {}; for (const k in a) m[k] = a[k] + (b[k] - a[k]) * t; F.push(m); D.push(m); } if (lb >= -EPS) D.push(b); if (lb <= EPS) F.push(b); a = b; la = lb; }
  return [F.length > 2 ? F : null, D.length > 2 ? D : null];
}
/** g: malha do terreno ou de pedra; M: do lugar dela para o da ilha; contornos: polígonos convexos [[x, z], ...] nas medidas da ilha (com .y = [de baixo, de cima] só abre uma janela). Devolve a malha furada, ou null se nada caiu dentro */
export function fura(g, M, contornos) {
  const inv = M.clone().invert(), v = new THREE.Vector3(), C = contornos.map((c) => { const Y = c.y ? c.y.map((h) => v.set(0, h, 0).applyMatrix4(inv).y) : null, p = c.map(([x, z]) => { v.set(x, 0, z).applyMatrix4(inv); return [v.x, v.z]; }); let s = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }); if (s < 0) p.reverse(); return { p, Y, x0: Math.min(...p.map((q) => q[0])), x1: Math.max(...p.map((q) => q[0])), z0: Math.min(...p.map((q) => q[1])), z1: Math.max(...p.map((q) => q[1])) }; });
  const P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color, I = g.index.array, bb = g.boundingBox || (g.computeBoundingBox(), g.boundingBox); if (!C.some((c) => c.x0 < bb.max.x && c.x1 > bb.min.x && c.z0 < bb.max.z && c.z1 > bb.min.z)) return null;
  const novo = [], ix = []; let base = P.count, cortou = false; const pega = (i) => ({ i, x: P.getX(i), y: P.getY(i), z: P.getZ(i), nx: N.getX(i), ny: N.getY(i), nz: N.getZ(i), ...(K ? { ca: K.getX(i), cb: K.getY(i), cc: K.getZ(i) } : null) });
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2], xs = [P.getX(a), P.getX(b), P.getX(c)], zs = [P.getZ(a), P.getZ(b), P.getZ(c)], x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), L = C.filter((q) => q.x0 < x1 && q.x1 > x0 && q.z0 < z1 && q.z1 > z0);
    if (!L.length) { ix.push(a, b, c); continue; } let resto = [[pega(a), pega(b), pega(c)]], mexeu = false;
    for (const q of L) { const fica = []; for (const T of resto) { let D = T; const fora = []; for (let k = 0; k < q.p.length && D; k++) { const A = q.p[k], B = q.p[(k + 1) % q.p.length], [f, d] = divide(D, (v) => (B[0] - A[0]) * (v.z - A[1]) - (B[1] - A[1]) * (v.x - A[0])); if (f) fora.push(f); D = d; } if (q.Y) for (const lado of [(v) => v.y - q.Y[0], (v) => q.Y[1] - v.y]) if (D) { const [f, d] = divide(D, lado); if (f) fora.push(f); D = d; } if (D) { mexeu = true; fica.push(...fora); } else fica.push(T); } resto = fica; }
    if (!mexeu) { ix.push(a, b, c); continue; } cortou = true; for (const T of resto) { const id = T.map((m) => { if (Number.isInteger(m.i) && m.x === P.getX(m.i) && m.z === P.getZ(m.i)) return m.i; novo.push(m); return base++; }); for (let k = 1; k + 1 < id.length; k++) ix.push(id[0], id[k], id[k + 1]); }
  }
  if (!cortou) return null; const n = P.count, p = new Float32Array((n + novo.length) * 3), q = new Float32Array((n + novo.length) * 3); for (let i = 0; i < n; i++) { p[i * 3] = P.getX(i); p[i * 3 + 1] = P.getY(i); p[i * 3 + 2] = P.getZ(i); q[i * 3] = N.getX(i); q[i * 3 + 1] = N.getY(i); q[i * 3 + 2] = N.getZ(i); } novo.forEach((m, k) => { const o = (n + k) * 3, l = Math.hypot(m.nx, m.ny, m.nz) || 1; p[o] = m.x; p[o + 1] = m.y; p[o + 2] = m.z; q[o] = m.nx / l; q[o + 1] = m.ny / l; q[o + 2] = m.nz / l; });
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.BufferAttribute(q, 3)); if (K) { const c = new Uint8Array((n + novo.length) * 4).fill(255), po = (o, a, b, d) => { c[o] = a * 255; c[o + 1] = b * 255; c[o + 2] = d * 255; }; for (let i = 0; i < n; i++) po(i * 4, K.getX(i), K.getY(i), K.getZ(i)); novo.forEach((m, k) => po((n + k) * 4, m.ca, m.cb, m.cc)); r.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); }
  r.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); r.computeBoundingSphere(); return r;
}
