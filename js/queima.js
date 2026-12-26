// Encostar na lava queima e devolve o pirata ao último chão firme. Vale para qualquer vulcão do mapa.
import { V3 } from './nucleo.js';
import { JOG, CAM, coloca } from './jogador.js';
import { LAVA, naLava } from './vulcao.js';
import { machuca, VIDA } from './feras.js';
import { solta, FAISCA, FUMACA, FULIGEM } from './particulas.js';
import { toca } from './som.js';
const { random, min } = Math, sorte = (a, b) => a + random() * (b - a);
/** volta(): a missão pode escolher para onde o pirata volta ({ p, yaw }); queimou(): avisa a missão */
export const QUEIMA = { volta: null, queimou: null, t: 0 }; const firme = { p: V3(), yaw: 0, ok: false, l: null }; let tf = 0;
export function atualizaQueima(dt, joga, lugar) {
  if (QUEIMA.t > 0) QUEIMA.t -= dt; if (!LAVA.on) return; if (firme.l !== lugar) { firme.l = lugar; firme.ok = false; } const p = JOG.p;
  if (joga && JOG.modo === 'chao' && JOG.noChao && !JOG.aBordo && p.y > LAVA.y + .7) { if ((tf += dt) > .3) { tf = 0; firme.p.copy(p); firme.yaw = JOG.yaw; firme.ok = true; } } else tf = 0;
  if (!joga || JOG.aBordo || !naLava(p) || VIDA.v <= 0) return;
  for (let i = 0; i < 40; i++) solta(FAISCA, p.x + sorte(-.4, .4), LAVA.y + .1, p.z + sorte(-.4, .4), sorte(-2, 2), sorte(1.5, 5), sorte(-2, 2), sorte(.4, 1.3), sorte(.008, .020), { grav: 6, ar: .6 }); for (let i = 0; i < 8; i++) solta(random() < .5 ? FUMACA : FULIGEM, p.x + sorte(-.3, .3), LAVA.y + .4, p.z + sorte(-.3, .3), sorte(-.4, .4), sorte(.8, 2), sorte(-.4, .4), sorte(1.4, 2.6), .3, { cresce: .8, grav: -.2, ar: .8, op: .6 });
  toca('feras', 'chiado', { p, ref: 10, v: 1.3, t: .8 }); machuca(.24, 0, 0, true); if (VIDA.v <= 0) return; if (QUEIMA.queimou) QUEIMA.queimou(); const q = QUEIMA.volta && QUEIMA.volta() || (firme.ok ? firme : null), f = CAM.foco.clone(); if (q) { coloca(q.p.x, q.p.z, q.yaw, q.p.y + .05); void f; } else coloca(p.x, p.z, JOG.yaw, LAVA.y + 1.2); JOG.v.set(0, 0, 0); void min;
}
