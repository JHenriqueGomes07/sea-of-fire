// O povo na chuva: nos primeiros pingos cada um larga o que está fazendo. Quem mora perto corre para casa, os outros se encostam debaixo de um beiral,
// de uma varanda ou de um arco, os velhos entram na igreja, alguns homens vão para a taverna, e quando estia todo mundo volta aos poucos.
import { V3 } from './nucleo.js';
import { TEMPO } from './clima.js';
import { RAIOS } from './tempo.js';
import { CID } from './cidadaos.js';
import { PONTOS } from './cidade.js';
import { REDE, ponto, folga } from './caminhos.js';
import { raio } from './fisica.js';
import { chaoEm } from './jogador.js';
import { CARGA, med } from './jeitos.js';
import { pega, dedos, inclina } from './povo.js';
import { cl, sorte, um } from './andar.js';
import { PASSOS, casaDe, escondido, separa, turno, banca } from './oficios.js';
const { ir, faz, leva, f, gesto } = PASSOS, { sin, cos, min, abs, PI, hypot, random } = Math, sim = (p) => random() < p;
/** on = está chovendo para o povo; L = lugares cobertos onde cabe uma pessoa em pé; dentro = lugares dentro da igreja */
export const CHOVE = { on: false, forte: false, L: [], dentro: [], pronto: false };

// ---------------------------------------------------------------- onde não chove: acha uma vez, aos poucos, olhando para cima de cada canto encostado na parede
let fila = null; const _o = V3(), _d = V3();
const coberto = (x, y, z) => { _o.set(x, y + 1.95, z); const c = TEMPO.cima; _d.set(c[0], c[1], c[2]).normalize(); return !!raio(_o, _d, 16); };
function prepara() {
  fila = []; for (const q of PONTOS.porta) { const s = sin(q.ry), o = cos(q.ry); for (const l of [1.0, -1.0, 1.6, -1.6, 2.3, -2.3, 3.0, -3.0]) fila.push([0, q.p.x + o * l, q.p.z - s * l, q.p.y, q.ry, s, o]); }
  for (let i = 0; i < REDE.n; i++) { const q = ponto(i); if (q.t === 1 || q.t === 2) fila.push([1, q.x, q.z, q.y]); else if (q.t === 3 && hypot(q.x + 292, q.z + 66) < 9 && folga(q.x, q.z) > .5) CHOVE.dentro.push({ x: q.x, z: q.z, y: q.y, dir: PI, dono: null }); }
}
const cabe = (x, z) => CHOVE.L.every((q) => hypot(q.x - x, q.z - z) > .72);
function acha(n) {
  while (n-- > 0 && fila.length) {
    const q = fila.pop(); if (q[0] === 0) { const [, x0, z0, y, ry, s, o] = q; for (let d = -.5; d < .75; d += .1) { const x = x0 + s * d, z = z0 + o * d, g = folga(x, z); if (g < .27 || g > .62) continue; if (cabe(x, z)) { const c = chaoEm(x, y, z, .7, 1.4), yy = abs(c.y - y) < 1.3 ? c.y : y; if (coberto(x, yy, z)) CHOVE.L.push({ x, z, y: yy, dir: ry, dono: null, beiral: true }); } break; } }
    else { const [, x, z, y] = q, g = folga(x, z); if (g < .75 || !cabe(x, z) || !coberto(x, y, z)) continue; CHOVE.L.push({ x, z, y, dir: random() * 6.28, dono: null, beiral: false }); }
  } if (!fila.length) { fila = null; CHOVE.pronto = true; }
}
/** o lugar coberto mais perto (e perto da casa dela, se der) que está vazio */
export function abrigoPerto(e, r = 70) { let m = null, mv = 1e9; for (const q of CHOVE.L) { if (q.dono && q.dono !== e) continue; const d = hypot(q.x - e.p.x, q.z - e.p.z); if (d > r) continue; const v = d * (.75 + random() * .5) + (q.beiral ? 0 : 6) + abs(q.y - e.p.y) * 2; if (v < mv) { mv = v; m = q; } } return m; }

// ---------------------------------------------------------------- corre com o braço por cima da cabeça
CARGA.cobre = { v: 1, dobra(e) { inclina(e, .16, 1); dedos(e.b, e.h.r, .22, 1, .3); }, maos(e, t) { const b = e.b, i = e.I.head * 3, P = b.P, y = P[i + 1] + .185 * med(e).k + .008 * sin(t * 9), x = P[i], z = P[i + 2]; pega(e, 'r', x + .03, y, z + .13, [1, .10, .05], [0, -1, -.15], 1, [-1, .35, .5]); } };

// ---------------------------------------------------------------- o que cada um faz
const FICA = /^(ronda|sentinela|cela|taverneira|taverna|servente|igreja|palacio)$/, SEGURA = /^(bebe|bengala|lanterna|mosquete|alabarda)$/;
const corre = (e, q, o) => ({ ...ir(q, o), corre: true }), solta = (e) => (e.cgN && !SEGURA.test(e.cgN) ? [leva(null)] : []);
const vai = (e) => (!e.cgN && !e.idoso && !e.crianca && sim(e.mulher ? .75 : .45) ? [leva('cobre')] : []);
/** debaixo do telhado, vendo a chuva cair */
const espera = (e, q) => [...solta(e), faz(um(e.cgN ? ['nada'] : e.crianca ? ['nada', 'agacha', 'nada'] : ['cruza', 'cruza', 'nada']), [24, 60], { dir: q.dir + sorte(-.25, .25), solta: q })];
export function naChuva(e) {
  const p = e.posto; if (FICA.test(p)) return null; if (e.abr && e.abr.dono === e && hypot(e.abr.x - e.p.x, e.abr.z - e.p.z) < .8) return espera(e, e.abr);
  // quem vende na feira fica embaixo do toldo da banca, sem gritar pregão
  if (p === 'banca' || p === 'peixe') { const b = p === 'banca' ? e.lug || (e.lug = banca(+e.arg || 0)) : e.lug; if (b && (b.cob ?? (b.cob = coberto(b.x, b.y, b.z)))) return [corre(e, b), faz(um(['cruza', 'cruza', { k: 'arruma', y: b.h || .9, z: b.hz || .56 }, { k: 'apoia', y: b.h || .9, z: b.hz || .56 }]), [14, 34], { dir: b.dir, rec: b.rec })]; }
  // criança alegre brinca na chuva boa; quando arma tempestade, corre para casa também
  if (e.crianca && !CHOVE.forte && e.genio === 'a' && sim(.6)) { const c = turno() === 2 ? null : um([[-258, -14], [-291, -49]]); if (c) { const a = random() * 6.28, r = sorte(2, 7), x = c[0] + sin(a) * r, z = c[1] + cos(a) * r; if (folga(x, z) > .5) return [corre(e, { x, z }), faz(um(['danca', 'viva', 'danca2']), [6, 14])]; } }
  const c = casaDe(e), d = hypot(c.x - e.p.x, c.z - e.p.z), longe = e.crianca || e.tipo === 'gravida' || e.tipo === 'mae' ? 85 : 21;
  if (d < longe || e.casa < 0) return [...vai(e), corre(e, c), ...solta(e), faz('nada', 40, { dir: c.dir + PI, ate: (m) => escondido(m) || m.ta > 40 }), f((m) => { if (m.cgN === 'cobre') m.leva2(null); m.some(); }), faz('nada', [40, 90]), faz('nada', 999, { ate: (m) => m.dC > 42 || escondido(m) }), f((m) => { m.dentro = false; m.dir = c.dir; })];
  if ((e.idoso || sim(.12)) && CHOVE.dentro.length) { const q = um(CHOVE.dentro.filter((o) => !o.dono)); if (q) { q.dono = e; return [...vai(e), corre(e, q, { perto: .3 }), ...solta(e), f((m) => { if (m.cgN === 'cobre') m.leva2(null); }), faz(sim(.6) ? 'reza' : 'nada', [50, 110], { dir: PI, solta: q })]; } }
  const q = abrigoPerto(e); if (!q) return null; if (e.abr && e.abr.dono === e) e.abr.dono = null; q.dono = e; e.abr = q; return [...vai(e), corre(e, q, { perto: .14 }), f((m) => { if (m.cgN === 'cobre') m.leva2(null); }), ...espera(e, q)];
}
const rotina = CID.rotina; CID.rotina = (e) => { if (!CHOVE.on) return rotina(e); const L = CHOVE.pronto ? naChuva(e) : null; return L && L.length ? L : rotina(e); };

// ---------------------------------------------------------------- começou, parou, trovejou
const RAPIDO = { m: .5, t: .6, f: 1.1, p: 1.8, o: .8, a: 1.3 }; let tVoz = 0, tDentro = 0;
const larga = (e) => { if (e.fuga || e.acode || e.conv || e.guiando || e.luta || e.des) return false; if (e.prosa) separa(e.prosa, true); e.guiaF = null; e.pronto = false; e.larga(); return true; };
CID.passo.push(function chuva(dt) {
  if (!CHOVE.pronto && (TEMPO.nuvem > .25 || CHOVE.on)) { if (!fila) prepara(); acha(24); }
  const c = TEMPO.chuva, vira = !CHOVE.on && c > .07 && CHOVE.pronto ? 1 : CHOVE.on && c < .03 ? -1 : 0; tVoz -= dt;
  if (vira) { CHOVE.on = vira > 0; for (const e of CID.L) e.mudaC = vira > 0 ? sorte(.3, 5.5) * [1.6, 1, .7][e.juizo] * (RAPIDO[e.genio] || 1) : sorte(3, 45); }
  const forte = c > .62; if (forte && !CHOVE.forte && CHOVE.on) for (const e of CID.L) if (e.crianca && !e.dentro) e.mudaC = sorte(.5, 5); CHOVE.forte = forte ? true : c < .5 ? false : CHOVE.forte;
  for (const e of CID.L) if (e.mudaC > 0 && (e.mudaC -= dt) <= 0) {
    if (e.dentro) continue; if (FICA.test(e.posto) && CHOVE.on) continue; if (!larga(e)) { e.mudaC = 4; continue; } if (!CHOVE.on) { if (e.abr) { if (e.abr.dono === e) e.abr.dono = null; e.abr = null; } if (e.cgN === 'cobre') e.leva2(null); continue; }
    if (e.tem && e.d < 22 && tVoz <= 0 && CID.voz && sim(.7)) { tVoz = sorte(2.2, 5); if (!CID.voz(e, 'chuva')) tVoz = .4; else if (!e.cgN && sim(.5)) e.gesto(um(['bracos', 'recusa', 'raiva']), { ate: 1.1, cima: true }); }
  }
  // quem já está em casa só sai depois que estiar
  if ((tDentro -= dt) < 0) { tDentro = 1.5; if (CHOVE.on) for (const e of CID.L) if (e.dentro && e.ato && e.ato.a === 'faz' && e.ato.T > 15 && e.ato.T < 900 && !FICA.test(e.posto)) e.ta = min(e.ta, e.ato.T - sorte(5, 45)); }
  for (let i = SUSTO.length - 1; i >= 0; i--) if ((SUSTO[i][0] -= dt) <= 0) { const [, d] = SUSTO[i]; SUSTO.splice(i, 1); assusta(d); }
});
const SUSTO = [], MEDROSO = { t: .85, m: .95, x: .4, s: .15, b: .12, c: .2 }; RAIOS.push((x, z, d, so) => { if (!so && d < 620 && CID.ok) SUSTO.push([d / 343 + .08, d]); });
/** o trovão estourou perto: uns se encolhem, um grita */
function assusta(d) { const k = cl(1.25 - d / 620, .2, 1), L = CID.L.filter((e) => e.tem && !e.dentro && e.d < 32 && !e.conv && !e.luta && !e.fuga && !(e.jeito && /dorme|reza|ajoelha/.test(e.jeito.k))); let fala = 1; for (const e of L) { if (!sim((e.crianca ? .7 : MEDROSO[e.genio] ?? .35) * k)) continue; e.gesto(sim(.6) ? 'treme' : 'confuso', { ate: sorte(.6, 1.3), cima: true }); if (fala && CID.voz && sim(.5) && CID.voz(e, 'trovao')) fala = 0; } }
