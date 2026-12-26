// Baús de tesouro espalhados pelas ilhas: abrir, ganhar moedas e lembrar quais já foram abertos.
import { THREE, V3, sombreia } from './nucleo.js';
import { LUGAR, daqui, sorteio } from './mundo.js';
import { OBJ, matriz } from './objetos.js';
import { caixa } from './fisica.js';
import { solta, FAISCA, AREIA } from './particulas.js';
import { JOG, age } from './jogador.js';
import { poeAcao, aviso } from './acoes.js';
import { luz, noite } from './luzes.js';
import { pirata, feito, ganha } from './perfil.js';
import { doMundo, anota } from './mundos.js';
const { sin, cos, min, max, hypot, atan2, round } = Math, BAUS = [], ESC = 1.25, ABERTA = -1.75, _t = new THREE.Matrix4();
const peca = (n, M, l) => { const g = OBJ[n].geo[0], m = new THREE.Mesh(g, OBJ[n].mat); g.userData.molde = true; m.matrixAutoUpdate = false; m.matrix.copy(M); sombreia(m, true, true, false); l.g.add(m); m.updateMatrixWorld(true); return m; };
const poeTampa = (b) => { const k = b.a; b.tampa.matrix.copy(b.M).multiply(matriz(0, .42, -.27, 0, 1, ABERTA * (k < 1 ? k * k * (3 - 2 * k) + .06 * sin(k * 9.4) * (1 - k) : 1))); b.tampa.updateMatrixWorld(true); };
const abertos = () => doMundo('baus');
/** quanto ouro há no baú: as ilhas mais longe do porto guardam mais */
const ouroDe = (q, r) => round((18 + r() * 26) * (1 + min(2.2, hypot(q.x || 0, q.z || 0) / 6000)));
/** põe o baú número k da ilha q no lugar l */
export function poeBau(l, q, k, x, y, z, ry) {
  const r = sorteio(q.i * 97 + k * 13 + 5), id = q.i * 8 + k, M = matriz(x, y - .05, z, ry, ESC, 0, 0), ja = abertos().includes(id), b = { lugar: l, id, M, p: V3(x, y, z), a: ja ? 1 : 0, vai: ja, ouro: ouroDe(q, r) };
  peca('bau', M, l); b.tampa = peca('bau_tampa', M, l); b.moedas = peca('moedas', matriz(x, y + .06, z, ry, [1.22, 1.25, 1.2]), l); b.moedas.visible = false; poeTampa(b); caixa(1.2, .55, .65, x, y + .27, z, ry); BAUS.push(b);
  b.luz = luz({ p: V3(x, y + .75, z), cor: [1, .72, .28], raio: 5, forca: () => (b.a > .1 && !b.vazio ? noite(.5, 3)() * b.a : 0), brilho: 0, trem: .1 }); b.vazio = ja;
  if (!ja) poeAcao({ p: V3(x + sin(ry) * .15, y, z + cos(ry) * .15), r: 1.95, txt: 'Abrir o baú', pode: () => !b.vai, faz: () => abre(b, ry) }); return b;
}
function abre(b, ry) {
  const J = JOG; b.vai = true; J.yaw = atan2(b.p.x - J.p.x, b.p.z - J.p.z); J.v.set(0, 0, 0); let f = 0; void ry; b.moedas.visible = true;
  age('interage', { trava: true, de: .2, ate: 1.9, ritmo: 1.05, quadro: (t) => { if (f === 0 && t > .55) { f = 1; b.sobe = true; J.som('bau', b.p); for (let i = 0; i < 10; i++) solta(AREIA, b.p.x + (Math.random() - .5) * .9, b.p.y + .5, b.p.z + (Math.random() - .5) * .5, (Math.random() - .5) * .8, .5 + Math.random() * .8, (Math.random() - .5) * .8, .9, .06, { cresce: .3, grav: 1.6, ar: 1.4, op: .5 }); } if (f === 1 && t > 1.25) { f = 2; paga(b); } }, fim: () => { if (f < 2) { b.sobe = true; paga(b); } } });
}
function paga(b) {
  if (!anota('baus', b.id)) return; const p = pirata(); ganha(p, b.ouro); feito('abriu'); JOG.som('moedas', b.p); aviso(`Tesouro! +${b.ouro} moedas de ouro`);
  for (let i = 0; i < 16; i++) solta(FAISCA, b.p.x + (Math.random() - .5) * .6, b.p.y + .62, b.p.z + (Math.random() - .5) * .35, (Math.random() - .5) * 1.1, 1 + Math.random() * 1.7, (Math.random() - .5) * 1.1, .5 + Math.random() * .5, .016 + Math.random() * .016, { grav: 4.5, ar: .6 }); setTimeout(() => { b.vazio = true; }, 60000);
}
export function atualizaBaus(dt) { for (const b of BAUS) if (b.sobe && b.a < 1 && daqui(b)) { b.a = min(1, b.a + dt * 1.15); poeTampa(b); } void max; void _t; }
export function tiraBaus(l) { for (let i = BAUS.length - 1; i >= 0; i--) if (BAUS[i].lugar === l) BAUS.splice(i, 1); }
export const bausDe = (i) => BAUS.filter((b) => b.lugar && b.lugar.i === i);
export { BAUS };
void LUGAR;
