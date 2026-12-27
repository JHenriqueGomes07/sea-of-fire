// A música dos músicos de rua: começa quando a roda está pronta, as mãos batem no compasso, acaba, e quem assiste bate palmas.
// As quatro músicas são próprias e nascem em ferramentas/musica_rua.py (folha sons/musicos.mp3).
import { V3 } from './nucleo.js';
import { HORA } from './ceu.js';
import { SOM, toca, temSom, duracao } from './som.js';
import { CID } from './cidadaos.js';
import { MUSICAS, TOCANDO } from './compasso.js';
import { chamaRoda, paraVer } from './oficios.js';
const { max, min, hypot, floor, random } = Math, um = (L) => L[floor(random() * L.length)], agora = () => (SOM.ctx ? SOM.ctx.currentTime : 0);
const pronta = () => !temSom('musicos') || !!SOM.folhas.musicos; let ult = '';
const toca_ = (e, s, k) => e.ato && e.ato.show === s && !e.dentro && !e.conv && (!k || e.ato.j === k) && e.ato.a === 'faz';
/** começa a próxima (a que pediram, ou uma que combina com a hora) */
function comeca(s) {
  const dia = HORA.v < 1.4, L = Object.keys(MUSICAS).filter((k) => !!MUSICAS[k].dia === dia && k !== ult), k = s.pedido || um(L); s.pedido = null; ult = k; const M = MUSICAS[k], v = toca('musicos', k, { segue: () => s.p, ref: 10, v: .72, var: 0 });
  s.mus = { k, M, voz: v, t0: CID.t }; s.est = 'toca'; TOCANDO.M = M; TOCANDO.tau = 0; const n = CID.L.filter((e) => e.ato && e.ato.roda === s || e.plano.some((k) => k.roda === s)).length; chamaRoda(s, 4 + floor(random() * 4) - n);
}
function acaba(s, palmas) {
  const m = s.mus; if (m && m.voz) m.voz.v = 0; s.mus = null; s.est = 'pausa'; s.tp = palmas ? 6 + random() * 6 : 2; if (!palmas) return; let n = 0; for (const e of CID.L) if (e.tem && !e.dentro && !e.conv && !s.por.includes(e) && hypot(e.p.x - s.x, e.p.z - s.z) < 7 && e.ato && e.ato.roda === s) { n++; e.gesto && e.gesto('palmas', { de: random() * .5, ate: 1.46, ritmo: 1 }); e.aplaude = 2.2 + random() * 1.8; }
  if (n) toca('musicos', 'palmas', { p: s.p, ref: 6, v: min(.9, .25 + n * .12), var: .04, atraso: .25 }); for (const e of s.por) if (toca_(e, s)) { e.gesto && random() < .6 && e.gesto('acenaSim', { ritmo: .8 }); if (random() < .4) CID.voz(e, 'ri'); }
}
function musica(dt) {
  const s = CID.musica; for (const e of CID.L) if (e.aplaude > 0) { e.aplaude -= dt; if (!e.ges && e.aplaude > 0 && e.gesto) e.gesto('palmas', { ate: 1.46 }); } if (!s) return; (s.p ||= V3()).set(s.x, s.y + 1.1, s.z); s.est ||= 'pausa'; s.tp ??= 1.5; const vai = s.por.some((e) => toca_(e, s, 'viola')); TOCANDO.w = max(0, min(1, TOCANDO.w + (s.est === 'toca' && vai ? dt * 2.2 : -dt * 2.6)));
  if (s.est === 'toca') { const m = s.mus, som = m.voz && SOM.on && SOM.ctx.state === 'running' && !window.PARADO; const tau = TOCANDO.tau = som ? agora() - (m.voz.ini ?? m.voz.fim - duracao('musicos', m.k)) : CID.t - m.t0; if (!vai) { m.voz && (m.voz.v = max(0, m.voz.v - dt * .9)); if (!m.voz || m.voz.v <= 0) acaba(s); return; } if ((s.tv = (s.tv || 0) - dt) < 0) { s.tv = 1.3; paraVer(s); } if (tau > m.M.T) acaba(s, true); return; }
  if (!vai) return; if ((s.tp -= dt) > 0) return; const falta = s.por.filter((e) => !toca_(e, s)).length; s.esp = (s.esp || 0) + dt; if (falta && s.esp < 9) return; if (SOM.on && !pronta() && s.esp < 20) return; s.esp = 0; comeca(s);
}
CID.passo.push(musica); musica.dorme = () => { const s = CID.musica; if (s && s.mus) { s.mus.voz && (s.mus.voz.v = 0); s.mus = null; s.est = 'pausa'; s.tp = 2; } };
