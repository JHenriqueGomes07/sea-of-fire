// O que todos os bichos usam para se mexer: contas curtas, passos com o pé plantado no chão e "será que dá para ver daqui?".
import { V3, camera } from './nucleo.js';
import { chao } from './mundo.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, sqrt, exp, floor, random } = Math;
export const cl = (x, a, b) => x < a ? a : x > b ? b : x, ang = (a) => atan2(sin(a), cos(a)), mi = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, sorte = (a, b) => a + random() * (b - a), um = (L) => L[floor(random() * L.length)], vai = (dt, r) => 1 - exp(-dt * r);
/** barulho forte (canhão, pistola): cada grupo de bichos põe aqui o que faz ao ouvir. O som dos bichos chega por VOZ, ligado em som.js */
export const BARULHO = [], barulho = (p, r) => { for (const f of BARULHO) f(p, r); }, VOZ = { toca: () => {} };
const _d = V3(), _c = V3(); let cosF = 0;
/** uma vez por quadro: para onde a câmera olha */
export function olhaDaqui() { camera.getWorldDirection(_d); const t = Math.tan(camera.fov * PI / 360); cosF = cos(min(1.45, Math.atan(t * hypot(1, camera.aspect)) + .12)); }
/** o ponto p (com este raio) aparece na tela, ou está perto o bastante para fazer sombra nela? */
export function visto(p, r = 1) { _c.copy(p).sub(camera.position); const d = _c.length(); return d < 9 + r || (_c.dot(_d) + r * 1.4) / d > cosF; }
export const naFrente = (p) => { _c.copy(p).sub(camera.position); return _c.dot(_d) > 0; };
/** cada pé fica onde pisou; só levanta para dar o próximo passo. base: [[x,z]...] com o bicho parado; fase: a vez de cada um; o: { passo(v) comprimento da passada, dur(v) parte do tempo no chão, alt altura, arruma tempo do passinho parado } */
export class Passos {
  constructor(base, fase, o) { this.b = base; this.f = fase; this.o = o; this.t = random(); this.L = base.map(() => ({ x: 0, y: 0, z: 0, x0: 0, y0: 0, z0: 0, k: 1, up: 0, sw: false })); this.ult = 0; }
  alvo(i, p, dir, e, ad = 0) { const b = this.b[i], s = sin(dir), c = cos(dir); this.ax = p.x + (b[0] * c + b[1] * s) * e + s * ad; this.az = p.z + (b[1] * c - b[0] * s) * e + c * ad; }
  planta(p, dir, e = 1, h = chao) { this.L.forEach((q, i) => { this.alvo(i, p, dir, e); q.x = this.ax; q.z = this.az; q.y = h(q.x, q.z); q.k = 1; q.up = 0; q.sw = false; }); }
  anda(dt, p, dir, v, e = 1, h = chao) {
    const o = this.o, r = abs(v) / e, L = this.L; let pisou = 0;
    if (r > .05) {
      const T = o.passo(r) * e / max(abs(v), .05), du = o.dur(r), sw = 1 - du; this.t += dt / T;
      for (let i = 0; i < L.length; i++) { const q = L[i], ph = (this.t + this.f[i]) % 1; if (ph < sw) { if (!q.sw) { q.sw = true; q.x0 = q.x; q.y0 = q.y; q.z0 = q.z; } const k = q.k = ph / sw, kk = k * k * (3 - 2 * k); this.alvo(i, p, dir, e, v * ((1 - k) * sw * T + T * du * .5)); q.x = mi(q.x0, this.ax, kk); q.z = mi(q.z0, this.az, kk); q.up = sin(PI * min(1, k * 1.12)); q.y = mi(q.y0, h(this.ax, this.az), kk) + max(0, q.up) * o.alt * e * min(1, .45 + r * o.vivo); } else if (q.sw) { q.sw = false; q.up = 0; q.k = 1; q.y = h(q.x, q.z); pisou |= 1 << i; } }
    } else {
      let algum = false; for (const q of L) if (q.sw) algum = true;
      for (let i = 0; i < L.length; i++) { const q = L[i]; this.alvo(i, p, dir, e); if (q.sw) { q.k = min(1, q.k + dt / o.arruma); const k = q.k, kk = k * k * (3 - 2 * k); q.x = mi(q.x0, this.ax, kk); q.z = mi(q.z0, this.az, kk); q.up = sin(PI * k); q.y = mi(q.y0, h(this.ax, this.az), kk) + q.up * o.alt * e * .6; if (k >= 1) { q.sw = false; q.up = 0; q.y = h(q.x, q.z); pisou |= 1 << i; } } else if (!algum && hypot(q.x - this.ax, q.z - this.az) > o.folga * e) { algum = true; q.sw = true; q.k = 0; q.x0 = q.x; q.y0 = q.y; q.z0 = q.z; } }
    }
    this.ult = pisou; return pisou;
  }
  /** pé i nas medidas do próprio bicho (origem em p, olhando para dir) */
  em(i, p, dir, e, out) { const q = this.L[i], s = sin(dir), c = cos(dir), dx = q.x - p.x, dz = q.z - p.z; out[0] = (dx * c - dz * s) / e; out[1] = (q.y - p.y) / e; out[2] = (dx * s + dz * c) / e; return out; }
  muda(dx, dz) { for (const q of this.L) { q.x += dx; q.z += dz; q.x0 += dx; q.z0 += dz; } }
}
