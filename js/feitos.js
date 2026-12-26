// Conta o que o pirata faz (navegar, mergulhar, andar, lutar...) e entrega medalhas, fama e moedas.
import { JOG } from './jogador.js';
import { NAVIO } from './navio.js';
import { HORA } from './ceu.js';
import { LUZ, pertoDoFogo } from './acoes.js';
import { CASA } from './mundo.js';
import { recife } from './fundo.js';
import { premia, aviso } from './interface.js';
import { LUGARES, NOVAS, confere, feito, feitoLista, feitoMax, pirata, salvaPerfil } from './perfil.js';
const { hypot, min } = Math; let tC = 0, tS = 0, tL = 0, mudou = false;
/** a cada quadro do jogo */
export function contaFeitos(dt) {
  const J = JOG, noite = HORA.v > 1.45, p = J.p, v = min(J.velo, 8);
  if (J.modo === 'leme' && !NAVIO.atracado) { const d = Math.abs(NAVIO.vel) * dt; if (d > 0) { feito('mar', d); if (noite) feito('marnoite', d); mudou = true; } if (feitoLista('navios', NAVIO.id)) mudou = true; }
  else if (J.modo === 'nado') { feito('nado', v * dt); if (J.sub) { feito('fundo', dt); feitoMax('maisfundo', J.fundura - 1.6); } mudou = true; }
  else if (J.modo === 'chao' && J.velo > .3) { feito('pe', v * dt); mudou = true; }
  if (J.modo === 'senta' || (J.modo === 'chao' && pertoDoFogo(p))) { feito('fogo', dt); mudou = true; } if (LUZ.on && noite) { feito('lampiao', dt); mudou = true; }
  if ((tL -= dt) < 0) { tL = .5; if (CASA) for (const [id, nome, x, z, r, teto] of LUGARES) { const la = id === 'recife' ? J.sub && J.fundura > 2.6 && recife(p.x, p.z) > .55 : hypot(p.x - x, p.z - z) < r && (!teto || p.y < teto) && J.modo !== 'leme'; if (la && feitoLista('lugares', id)) { mudou = true; aviso('Novo lugar no mapa: ' + nome); } } }
  if ((tC -= dt) < 0) { tC = .8; if (confere()) mudou = true; while (NOVAS.length) premia(NOVAS.shift()); } if ((tS += dt) > 6) { tS = 0; if (mudou) guardaFeitos(); }
}
export function guardaFeitos() { mudou = false; pirata().jogado = Date.now(); salvaPerfil(); }
addEventListener('visibilitychange', () => { if (document.hidden && mudou) guardaFeitos(); }); addEventListener('pagehide', () => { if (mudou) guardaFeitos(); });
