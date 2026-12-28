// O que aparece por cima do jogo: avisos, dica do que dá para fazer, leme, prêmios e a hora do dia.
import { h, ico, glifo, lacre } from './pecas.js';
import { MEDALHAS, pirata } from './perfil.js';
import { HORA } from './ceu.js';
import { NAVIO, PORTO } from './navio.js';
import { JOG, CAM, ENT, vistaAgora } from './jogador.js';
import { painelCanhoes } from './bordada.js';
import { camera } from './nucleo.js';
import { ACAO, ARMA } from './acoes.js';
import { PT as PISTOLA } from './pistola.js';
import { CTL, GESTOS, prendeCursor, soltaCursor, ligaBotoes, cursorPreso } from './controles.js';
import { AP } from './aparelho.js';
import { OPC } from './opcoes.js';
import { LUGAR } from './mundo.js';
import { criaRumo, quadroRumo } from './rumo.js';
import { VIDA } from './feras.js';
import { CORPO, brigando } from './punhos.js';
import { naSacola } from './comida.js';
import { guardaTempo } from './tempo.js';
const el = (i) => document.getElementById(i), H = document.documentElement, { min, max } = Math;
/** jogando: está na ilha (mesmo com a pausa aberta); menu: pausa aberta */
export const UI = { jogando: false, menu: false };

// ---------------------------------------------------------------- hora do dia
let ciclo = 0, desce = null;
export function mudaHora(v = (Math.round(HORA.alvo) + 1) % 3) { HORA.alvo = v; ciclo = 0; }
function passaTempo(dt) { if (!OPC.ciclo) return; ciclo += dt; const v = Math.round(HORA.alvo), dura = v === 0 ? 300 : v === 1 ? 170 : 210; if (ciclo < dura) return; ciclo = 0; if (v === 0) { HORA.alvo = 1; desce = true; } else if (v === 2) { HORA.alvo = 1; desce = false; } else HORA.alvo = desce === false ? 0 : 2; }

// ---------------------------------------------------------------- montar
const gestos = (v) => { const g = el('gestos'); if (!v === g.hidden) return; g.hidden = !v; CTL.gestos = !!v; if (v) soltaCursor(); else prendeCursor(); };
export function criaInterface() {
  for (const b of document.querySelectorAll('#hud [data-ico]')) b.append(ico(b.dataset.ico)); ligaBotoes(); el('dica').prepend(glifo('usar')); el('v-cor').append(ico('coracao')); document.querySelector('#vida button').append(glifo('lb')); el('b-menu').onclick = () => CTL.ao.menu(); el('b-carta').onclick = () => CTL.ao.carta(); criaRumo();
  CTL.ao.hora = () => { mudaHora(); aviso(['Volta o sol do meio-dia', 'O sol começa a se pôr', 'Cai a noite'][HORA.alvo]); };
  el('gestos').replaceChildren(...GESTOS.map(([k, t], i) => h('button', { type: 'button', ao: () => { ENT.gesto = k; gestos(false); } }, h('kbd', {}, String(i + 1)), h('span', {}, t)))); CTL.ao.gestos = () => gestos(el('gestos').hidden);
}
export const fechaGestos = () => { el('gestos').hidden = true; CTL.gestos = false; };
const botao = (k) => document.querySelector(`#botoes [data-faz=${k}]`); let armaAnt = '-', miraAnt = '';
/** a mira, e os botões das armas: aceso é a que está na mão; o de atacar mostra a arma que ele usa */
function quadroArmas(joga) {
  const a = ARMA.mao, u = JOG.modo === 'leme' ? 'canhao' : a || (CORPO.ergue || brigando() && !(CORPO.alvo && CORPO.alvo.armado) ? 'punho' : ARMA.ult); if (a + u !== armaAnt) { armaAnt = a + u; for (const k of ['espada', 'pistola']) botao(k).classList.toggle('on', a === k); const b = botao('ataca'); b.replaceChildren(ico(u === 'pistola' || u === 'canhao' || u === 'punho' ? u : 'sabres')); b.classList.toggle('grande', !!a || u === 'canhao' || u === 'punho'); }
  const chao = joga && JOG.modo === 'chao', luta = chao && a !== 'pistola' && (brigando() || a === 'espada' || JOG.guarda > .1), some = (k, v) => { const e = el(k); if (e.hidden === v) e.hidden = !v; }; some('b-defende', luta); some('b-empurra', chao && a !== 'pistola' && (brigando() || !!CORPO.perto));
  const v = joga && JOG.mira > .5 && CAM.vista !== 2, c = !v ? '' : PISTOLA.certo > 0 ? 'certo' : PISTOLA.alvo ? 'alvo' : PISTOLA.rl || !PISTOLA.carga ? 'vazia' : 'boa'; if (c !== miraAnt) { miraAnt = c; const m = el('mira'); m.hidden = !v; m.className = c; } if (v) { const m = el('mira'), alto = vistaAgora() > 3; if (alto) { const q = PISTOLA.ponto.clone().project(camera); m.style.left = ((q.x + 1) * 50).toFixed(2) + '%'; m.style.top = ((1 - q.y) * 50).toFixed(2) + '%'; } else if (m.style.left) m.style.left = m.style.top = ''; } if (v) el('mira').style.setProperty('--a', (7 + PISTOLA.rec * 20 + min(1, JOG.velo / 4) * 6).toFixed(1) + 'px');
}

/** a barra da vida: aparece quando falta vida, quando ela acabou de mudar ou quando há fruta na sacola */
/** o contador de moedas: sobe ou desce contando, e mostra por um instante quanto mudou */
let oMostra = null, oAlvo = 0, oDif = 0, oT = 0; const milhar = (v) => Math.round(v).toLocaleString('pt-BR');
function quadroOuro(dt, joga) {
  const v = pirata().ouro, e = el('ouro'); if (e.hidden === joga) e.hidden = !joga; if (oMostra === null) { oMostra = oAlvo = v; el('o-moeda').append(ico('moeda')); el('o-n').textContent = milhar(v); return; } if (!joga) return;
  if (v !== oAlvo) { oDif += v - oAlvo; oAlvo = v; oT = 2.6; e.classList.toggle('menos', oDif < 0); el('o-mais').textContent = (oDif > 0 ? '+' : '−') + milhar(Math.abs(oDif)); e.classList.toggle('vai', oDif !== 0); }
  if (oMostra !== oAlvo) { const d = oAlvo - oMostra, p = Math.max(12, Math.abs(d) * 3.2) * dt; oMostra = Math.abs(d) <= p ? oAlvo : oMostra + Math.sign(d) * p; el('o-n').textContent = milhar(oMostra); }
  if (oT > 0 && (oT -= dt) <= 0) { oDif = 0; e.classList.remove('vai'); }
}
let vidaV = 1, vidaA = -1, tSac = 0, nSac = -1, folA = -1; function quadroVida(dt) {
  { const v = CORPO.folego < .995 && JOG.modo === 'chao', f = el('folego'); if (f.hidden === v) f.hidden = !v; const q = Math.round(CORPO.folego * 100) / 100; if (v && q !== folA) { folA = q; f.firstChild.style.transform = `scaleX(${q})`; f.classList.toggle('fim', q < .3); } if (v || brigando()) VIDA.mostra = max(VIDA.mostra || 0, .2); }
  if (VIDA.mostra > 0) VIDA.mostra -= dt; vidaV += (VIDA.v - vidaV) * min(1, dt * 7); if ((tSac -= dt) < 0) { tSac = .3; const n = naSacola(); if (n !== nSac) { nSac = n; const b = document.querySelector('#vida button'); b.hidden = !n; el('v-n').textContent = n; } }
  const v = VIDA.v < .985 || VIDA.mostra > 0 || nSac > 0; if (v === el('vida').hidden) el('vida').hidden = !v; const q = Math.round(vidaV * 200) / 200; if (v && q !== vidaA) { vidaA = q; el('v-barra').style.transform = `scaleX(${q})`; el('vida').classList.toggle('mal', q < .35); } if (el('b-ordens').hidden !== !JOG.aBordo) el('b-ordens').hidden = !JOG.aBordo;
}

/** nada fica por cima de nada: o botão das ordens e a coluna da esquerda descem para baixo da bússola ou da faixa da luta, e o aviso desce para baixo de tudo */
const PRESOS = ['b-menu', 'b-carta', 'b-vista', 'bussola', 'fera']; let tDv = 0;
export function desvia(dt) {
  if ((tDv -= dt) > 0) return; tDv = .3; const J = (i) => { const e = el(i); if (!e || e.hidden || !e.offsetWidth || +getComputedStyle(e).opacity < .05 && i !== 'aviso') return null; return e; }, cx = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const F = PRESOS.map(J).filter(Boolean).map(cx), por = (e, mais, fixo) => { const antes = parseFloat(e.style.marginTop) || 0; let d = 0; const Q = (fixo || [e]).map(cx).map(([a, b, c, f]) => [a, b - antes, c, f - antes]); for (let v = 0; v < 5; v++) { let s = 0; for (const [a, b, c, f] of Q) for (const o of mais) if (c > o[0] + 1 && a < o[2] - 1 && f + d > o[1] + 1 && b + d < o[3] - 1) s = max(s, o[3] + 7 - b - d); if (!s) break; d += s; } d = min(Math.round(d), innerHeight * .4); if (Math.abs(d - antes) > .6) e.style.marginTop = d ? d + 'px' : ''; return Q.map(([a, b, c, f]) => [a, b + d, c, f + d]); };
  const o = J('b-ordens'); if (o) F.push(...por(o, F)); const l = el('lado'), G = [...l.children].filter((e) => !e.hidden && e.offsetWidth), so = H.dataset.forma === 'pe' ? G.filter((e) => e.id !== 'vida') : G; const v = G.filter((e) => !so.includes(e)).map(cx); F.push(...v); if (so.length) F.push(...por(l, F, so));
  const a = el('aviso'); if (a.classList.contains('vai')) { const r = cx(a), k = a.offsetTop - (parseFloat(a.style.marginTop) || 0), h = a.offsetHeight, antes = parseFloat(a.style.marginTop) || 0; let d = 0; for (let v = 0; v < 6; v++) { let s = 0; for (const q of F) if (r[2] > q[0] + 1 && r[0] < q[2] - 1 && k + d + h > q[1] + 1 && k + d < q[3] - 1) s = max(s, q[3] + 7 - k - d); if (!s) break; d += s; } d = min(Math.round(d), innerHeight * .4); if (Math.abs(d - antes) > .6) a.style.marginTop = d ? d + 'px' : ''; }
}
// ---------------------------------------------------------------- avisos e prêmios
const fila = [], premios = []; let tAv = 0, tPr = 0, dica = '', nav = null;
export function aviso(t) { fila.push(t); }
/** medalha ganha ou patente nova: aparece no canto, uma de cada vez, com lacre de cera */
export function premia(q) { premios.push(q); }
export const limpaAvisos = () => { fila.length = 0; };
function mostraPremio(q) { const m = q.tipo === 'medalha', s = m ? lacre(MEDALHAS.indexOf(q.m)) : h('i.lacre.selo-pat'), e = h('div.premio.tira', {}, s, h('span.pt', {}, h('small', {}, m ? 'Medalha ganha' : 'Nova patente'), h('b', {}, m ? q.m.nome : q.titulo), h('small.pago', {}, ico('moeda'), `+${m ? q.m.ouro : 25} moedas`))); el('premios').replaceChildren(e); void e.offsetWidth; e.classList.add('vai'); }
export function quadroUI(dt) {
  while (ACAO.avisos.length) fila.push(ACAO.avisos.shift()); const a = el('aviso'), joga = UI.jogando && !UI.menu; tAv -= dt; if (ACAO.logo.length) { while (ACAO.logo.length) fila.unshift(ACAO.logo.pop()); if (tAv > .8 && joga) tAv = .8; }
  if (ACAO.urgente && joga) { const t = ACAO.urgente; ACAO.urgente = ''; el('aviso-texto').textContent = t; a.classList.add('vai', 'urgente'); tAv = 3.2 + t.length * .05; }
  if (tAv <= 0) { if (a.classList.contains('vai')) { a.classList.remove('vai'); tAv = .5; } else if (fila.length && joga) { let t = fila.shift(); while (Array.isArray(t)) t = t[1]() ? t[0] : fila.shift(); if (!t) { tAv = 0; } else { a.classList.remove('urgente'); el('aviso-texto').textContent = t; a.classList.add('vai'); tAv = 2.4 + t.length * .055; } } }
  if ((tPr -= dt) <= 0) { const c = el('premios').firstElementChild; if (c && c.classList.contains('vai')) { c.classList.remove('vai'); tPr = .5; } else if (premios.length && joga) { mostraPremio(premios.shift()); tPr = 4.4; if (UI.aoPremio) UI.aoPremio(); } }
  const d = joga && ACAO.agora && !(JOG.acao && JOG.acao.trava) ? ACAO.agora.txt : ''; if (d !== dica) { dica = d; el('dica').hidden = !d; if (d) el('dica-texto').textContent = d; }
  const n = JOG.modo === 'leme'; if (n !== nav) { nav = n; H.classList.toggle('navegando', n); el('navegar').hidden = !n; } if (n) { el('n-velas').style.transform = `scaleX(${NAVIO.vela.toFixed(3)})`; el('n-leme').style.transform = `translateX(${(NAVIO.leme * 100).toFixed(1)}%)`; painelCanhoes(el('n-canhoes')); }
  el('b-desce').hidden = JOG.modo !== 'nado'; quadroArmas(joga); quadroOuro(dt, joga); quadroVida(dt); quadroRumo(dt, joga); if (joga) { desvia(dt); passaTempo(dt); }
}
/** dica do começo da viagem, conforme o aparelho */
export const dicaCursor = () => { if (AP.modo === 'teclado' && !cursorPreso()) aviso('Clique na tela para olhar em volta com o mouse.'); };

// ---------------------------------------------------------------- estado para voltar ao mesmo lugar depois de abrir de novo
export const estado = (P = (JOG.lugar && JOG.lugar()) || JOG.p) => ({ v: 2, onde: 'jogo', ilha: LUGAR.aqui ? LUGAR.aqui.i : 0, navio: NAVIO.id, x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), yaw: +JOG.yaw.toFixed(2), cy: +CAM.yaw.toFixed(2), hora: Math.round(HORA.alvo), tempo: guardaTempo(), bordo: JOG.aBordo || P !== JOG.p, nav: [NAVIO.x, NAVIO.z, NAVIO.dir, NAVIO.atracado ? 1 + PORTO.k : 0] });
export function recarrega(s) { try { sessionStorage.setItem('sof_estado', JSON.stringify(s)); } catch (e) {} location.reload(); }
export function estadoSalvo(d) { let s = d && d.v === 2 ? d : null; if (!s) { try { s = JSON.parse(sessionStorage.getItem('sof_estado') || 'null'); sessionStorage.removeItem('sof_estado'); } catch (e) { s = null; } } return s && s.v === 2 && (s.onde === 'casa' || s.onde === 'mundo' || [s.x, s.y, s.z, s.yaw, s.cy].every(Number.isFinite)) ? s : null; }
