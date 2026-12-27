// Teclado, mouse, controle (gamepad) e toque: tudo vira os mesmos pedidos em ENT (jogador.js).
import { tela } from './nucleo.js';
import { AP, leControle, treme } from './aparelho.js';
import { OPC } from './opcoes.js';
import { ENT, CAM, JOG } from './jogador.js';
const { abs, hypot, min, max, sign } = Math, el = (i) => document.getElementById(i);
export const CTL = { get modo() { return AP.modo; }, sens: 1, inverte: false, ligado: false, ao: { menu() {}, carta() {}, hora() {}, gestos() {} } };
const trocaModo = (m, qual) => AP.troca(m, qual); ENT.aparelho = AP.modo; AP.ouve.add((m) => { ENT.aparelho = m; });
export const GESTOS = [['acena', 'Acenar'], ['continencia', 'Bater continência'], ['festeja', 'Festejar'], ['vitoria', 'Comemorar a vitória'], ['interage', 'Apontar']];

// ---------------------------------------------------------------- teclado
const T = {}, digitando = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
addEventListener('keydown', (e) => {
  if (!CTL.ligado || e.defaultPrevented || digitando(e) || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; trocaModo('teclado'); if (c === 'Escape') { CTL.ao.menu(); e.preventDefault(); return; } if (c === 'KeyM') { if (!e.repeat) CTL.ao.carta(); e.preventDefault(); return; } if (!preso && !e.repeat) prendeCursor();
  if (/^(Space|Arrow|Tab)/.test(c)) e.preventDefault(); if (e.repeat) return; T[c] = true;
  if (c === 'Space') ENT.pula = true; if (c === 'KeyE' || c === 'Enter') ENT.usa = true; if (c === 'KeyF') ENT.ataca = true; if (c === 'KeyL') ENT.lampiao = true; if (c === 'KeyT') CTL.ao.hora(); if (c === 'KeyV') ENT.vista = true; if (c === 'KeyR') ENT.recarrega = true; if (c === 'KeyQ') ENT.come = true; if (c === 'KeyO') ENT.ordens = true; if (c === 'KeyZ') ENT.empurra = true; if (c === 'KeyG') CTL.ao.gestos(); const n = /^Digit([1-9])$/.exec(c); if (n && CTL.gestos) { if (GESTOS[n[1] - 1]) { ENT.gesto = GESTOS[n[1] - 1][0]; CTL.ao.gestos(); } } else if (n && n[1] < 4) ENT[['espada', 'pistola', 'guarda'][n[1] - 1]] = true;
});
addEventListener('keyup', (e) => { T[e.code] = false; });
addEventListener('blur', () => CTL.esquece());
/** esquece o que está apertado (ao abrir o menu, ao voltar para o jogo) */
CTL.esquece = () => { for (const k in T) T[k] = false; for (const k in SEG) SEG[k] = false; for (let i = 0; i < 17; i++) gp.b[i] = true; gp.corre = direito = false; toqueZera(); };

// ---------------------------------------------------------------- mouse: prende o cursor; se o navegador não deixar, arrasta
let preso = false, arrasta = null, semTrava = false, soltou = false;
document.addEventListener('pointerlockchange', () => { preso = document.pointerLockElement === tela; document.documentElement.classList.toggle('preso', preso); if (!preso && !soltou && CTL.ligado) CTL.ao.menu(true); soltou = false; });
const quente = () => !navigator.userActivation || navigator.userActivation.isActive; let falhas = 0; // sem um clique ou tecla recente o navegador recusa: aí é só esperar o próximo
const negou = () => { if (++falhas > 5) semTrava = true; }; document.addEventListener('pointerlockerror', negou);
export function prendeCursor() { if (semTrava || preso || !CTL.ligado || CTL.modo !== 'teclado' || !tela.requestPointerLock || !quente()) return; try { const p = tela.requestPointerLock(); if (p && p.then) p.then(() => { falhas = 0; }, () => {}); } catch (e) { semTrava = true; } }
export const cursorPreso = () => preso || semTrava;
export function soltaCursor() { if (document.pointerLockElement) { soltou = true; document.exitPointerLock(); } }
const giraCam = (dx, dy, k) => { ENT.camX -= dx * k * CTL.sens; ENT.camY += dy * k * CTL.sens * (CTL.inverte ? -1 : 1); };
addEventListener('mousemove', (e) => { if (CTL.ligado && preso) giraCam(max(-160, min(160, e.movementX)), max(-160, min(160, e.movementY)), .0023); });
tela.addEventListener('contextmenu', (e) => e.preventDefault());
tela.addEventListener('wheel', (e) => { if (CTL.ligado) { ENT.zoom += sign(e.deltaY) * min(.12, abs(e.deltaY) * .0012); e.preventDefault(); } }, { passive: false });

/* botão direito: defende enquanto estiver apertado. Com ele apertado, o esquerdo só chega por mousedown */ let direito = false; tela.addEventListener('mousedown', (e) => { if (!CTL.ligado) return; if (e.button === 2) { direito = true; trocaModo('teclado'); } else if (e.button === 0 && direito && preso) ENT.ataca = true; }); addEventListener('mouseup', (e) => { if (e.button === 2) direito = false; });

// ---------------------------------------------------------------- toque: alavanca à esquerda, câmera à direita
const al = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, dedos = new Map(); let pinca = 0;
const raio = () => 58 * (OPC.tamanho || 100) / 100;
function toqueZera() { al.id = null; al.dx = al.dy = 0; dedos.clear(); pinca = 0; solta(); }
/** a alavanca volta para o canto dela quando o dedo sai */
function solta() { const a = el('alavanca'); if (!a) return; a.classList.remove('ativa'); a.style.left = a.style.top = a.firstElementChild.style.transform = ''; }
tela.addEventListener('pointerdown', (e) => {
  if (!CTL.ligado) return;
  if (e.pointerType === 'mouse') { trocaModo('teclado'); if (preso) { if (e.button === 0) ENT.ataca = ENT.clique = true; } else if (e.button === 2) return; else { arrasta = { x: e.clientX, y: e.clientY, id: e.pointerId, m: 0, t: e.timeStamp, x0: e.clientX, y0: e.clientY }; prendeCursor(); } return; }
  trocaModo('toque'); e.preventDefault(); try { tela.setPointerCapture(e.pointerId); } catch (_) {}
  if (al.id === null && (OPC.canhoto ? innerWidth - e.clientX : e.clientX) < innerWidth * .44 && e.clientY > innerHeight * .22) { al.id = e.pointerId; al.t = e.timeStamp; al.x0 = e.clientX; al.y0 = e.clientY; al.x = e.clientX; al.y = e.clientY; al.dx = al.dy = 0; const a = el('alavanca'); a.style.left = al.x + 'px'; a.style.top = al.y + 'px'; a.classList.add('ativa'); a.firstElementChild.style.transform = ''; }
  else dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, x0: e.clientX, y0: e.clientY });
});
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') { if (arrasta && !preso && CTL.ligado && e.pointerId === arrasta.id) { giraCam(e.clientX - arrasta.x, e.clientY - arrasta.y, .0045); arrasta.x = e.clientX; arrasta.y = e.clientY; } return; }
  if (e.pointerId === al.id) { let dx = e.clientX - al.x, dy = e.clientY - al.y; const R = raio(), d = hypot(dx, dy), m = R * 1.35; if (d > m) { al.x += dx * (1 - m / d); al.y += dy * (1 - m / d); dx *= m / d; dy *= m / d; const a = el('alavanca'); a.style.left = al.x + 'px'; a.style.top = al.y + 'px'; } al.dx = dx / R; al.dy = dy / R; el('alavanca').firstElementChild.style.transform = `translate(${dx * 58 / R}px,${dy * 58 / R}px)`; return; }
  const q = dedos.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
  if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = hypot(a.x - b.x, a.y - b.y); if (pinca) ENT.zoom += (pinca - d) * .004; pinca = d; } else giraCam(dx, dy, .0052);
}, { passive: true });
/** encostou e soltou no mesmo lugar: é um toque em alguma coisa da cena */
const foiToque = (q, e) => { if (CTL.ligado && q && e.type === 'pointerup' && e.timeStamp - q.t < 320 && hypot(e.clientX - q.x0, e.clientY - q.y0) < 14) ENT.toque = { x: e.clientX, y: e.clientY }; };
const fim = (e) => { if (arrasta && !preso && e.pointerId === arrasta.id) foiToque(arrasta, e); else if (e.pointerId === al.id) foiToque(al, e); else if (dedos.size === 1) foiToque(dedos.get(e.pointerId), e); if (arrasta && e.pointerId === arrasta.id) arrasta = null; if (e.pointerId === al.id) { al.id = null; al.dx = al.dy = 0; solta(); } dedos.delete(e.pointerId); if (dedos.size < 2) pinca = 0; };
addEventListener('pointerup', fim); addEventListener('pointercancel', fim);
/** botões na tela: data-faz = pedido; data-segura = fica ligado enquanto o dedo está em cima */
export function ligaBotoes() {
  for (const b of document.querySelectorAll('[data-faz]')) { const k = b.dataset.faz, seg = 'segura' in b.dataset; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!CTL.ligado) return; if (e.pointerType !== 'mouse') trocaModo('toque'); try { b.setPointerCapture(e.pointerId); } catch (_) {} b.classList.add('aperta'); if (e.pointerType !== 'mouse') treme(0, .5, 24); if (seg) SEG[k] = true; if (k === 'pula') ENT.pula = true; else if (k !== 'desce' && k !== 'defende') ENT[k] = true; }); const s = () => { b.classList.remove('aperta'); if (seg) SEG[k] = false; }; b.addEventListener('pointerup', s); b.addEventListener('pointercancel', s); b.addEventListener('lostpointercapture', s); }
}
const SEG = {};

// ---------------------------------------------------------------- controle
const gp = { b: [], corre: false }; const zona = (v) => abs(v) < .16 ? 0 : (v - sign(v) * .16) / .84;
function controle(dt) {
  const g = leControle(); if (!g) return null; const m = g.marca, A = m === 'nintendo' ? 1 : 0, B = 1 - A, X = 2, Y = 3; // na marca Nintendo, o A fica à direita
  const b = (i) => g.b[i] > .5, novo = (i) => { const v = b(i), q = v && !gp.b[i]; gp.b[i] = v; return q; }, x = zona(g.e[0]), y = zona(g.e[1]), cx = zona(g.e[2]), cy = zona(g.e[3]); if (abs(x) + abs(y) + abs(cx) + abs(cy) > .2 || g.b.some((q) => q > .5)) trocaModo('controle', m); if (CTL.modo !== 'controle' || !CTL.ligado) { for (let i = 0; i < 17; i++) gp.b[i] = b(i); return CTL.modo === 'controle' ? { x: 0, y: 0 } : null; }
  if (novo(9)) { CTL.ao.menu(); return { x: 0, y: 0 }; } giraCam(cx * abs(cx), cy * abs(cy), dt * 2.7);
  if (novo(A)) ENT.pula = true; if (novo(X)) ENT.usa = true; if (novo(Y)) ENT.lampiao = true; if (novo(7)) ENT.ataca = true; if (novo(B) && JOG.modo === 'chao') ENT.empurra = true; if (novo(8)) { CTL.ao.carta(); return { x: 0, y: 0 }; } if (novo(11)) ENT.vista = true; if (novo(10)) gp.corre = !gp.corre; if (novo(12)) ENT.gesto = GESTOS[gp.gesto = ((gp.gesto ?? -1) + 1) % GESTOS.length][0]; if (novo(4)) ENT.lb = true; if (novo(13)) ENT.guarda = true; if (novo(14)) ENT.espada = true; if (novo(15)) ENT.pistola = true; if (hypot(x, y) < .2) gp.corre = false; return { x, y: -y, corre: gp.corre || b(6), sobe: b(A), desce: b(B), defende: b(5) };
}
export function leComandos(dt) {
  const g = controle(dt); if (!CTL.ligado) { ENT.x = ENT.y = 0; ENT.corre = ENT.desce = ENT.sobe = ENT.pula = ENT.usa = ENT.ataca = ENT.espada = ENT.pistola = ENT.guarda = ENT.vista = ENT.recarrega = ENT.come = ENT.ordens = ENT.lb = ENT.defende = ENT.empurra = ENT.clique = false; ENT.toque = null; ENT.camX = ENT.camY = 0; return; }
  if (g) { ENT.x = g.x; ENT.y = g.y; ENT.corre = g.corre; ENT.sobe = g.sobe; ENT.desce = g.desce; ENT.defende = g.defende; ENT.anda = false; return; }
  if (CTL.modo === 'toque') { const m = hypot(al.dx, al.dy); ENT.x = al.dx; ENT.y = -al.dy; if (m > 1) { ENT.x /= m; ENT.y /= m; } if (m < .14) ENT.x = ENT.y = 0; ENT.corre = m > 1.22 || !!SEG.corre; ENT.sobe = !!SEG.pula; ENT.desce = !!SEG.desce; ENT.defende = !!SEG.defende; ENT.anda = false; return; }
  ENT.x = (T.KeyD || T.ArrowRight ? 1 : 0) - (T.KeyA || T.ArrowLeft ? 1 : 0); ENT.y = (T.KeyW || T.ArrowUp ? 1 : 0) - (T.KeyS || T.ArrowDown ? 1 : 0); ENT.corre = !!(T.ShiftLeft || T.ShiftRight); ENT.anda = !!T.KeyX; ENT.sobe = !!T.Space; ENT.desce = !!T.KeyC; ENT.defende = direito || !!T.KeyC;
}
