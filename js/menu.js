// O menu do jogo: abertura, lista da cabine, navegação (teclado, controle, mouse e toque) e tela de carregamento.
// Não sabe nada de 3D: conversa com o resto do jogo por MENU.ao (o que fazer) e MENU.vista (o que a cabine deve mostrar). MENU.le espia o controle a cada quadro; MENU.captura fica com ele só para si (testar e ensinar os botões).
import { h, ico, glifo, mao, vinheta, bandeira } from './pecas.js';
import { AP, leControle } from './aparelho.js';
import { mundo, mundos } from './mundos.js';
import { PERFIL, pirata, NAVIOS, fama, confere, NOVAS } from './perfil.js';
const H = document.documentElement, el = (i) => document.getElementById(i), { abs, max, min } = Math, nada = () => {};
export const MENU = { aberto: true, fase: 'titulo', forma: 'amplo', u: 1, vista: { nome: 'titulo', alvo: null }, viagem: null, novoMundo: nada, pode: false, giro: 0, hora: () => 1, onde: () => null,
  ao: { entra: nada, zarpa: nada, veste: nada, som: nada, volume: nada, arquivo: nada, original: nada, sai: nada, fechaPausa: nada, hora: nada, gesto: nada, acampamento: nada, tela: nada, qualidade: nada, bandeira: nada } };
const som = (n) => MENU.ao.som(n);
export const IMG = (n) => `img/menu/${n}.webp`;

// ---------------------------------------------------------------- medida: 1rem = 100 pontos de uma tela 1920x1080 (deitada), ou de uma tela 640 de largura (celular em pé)
export function mede() {
  const w = innerWidth, a = innerHeight; let f, q;
  if (a > w * 1.02) { f = 'pe'; q = min(w / 640, a / 1060); } else if (min(w / 1920, a / 1080) < .5) { f = 'baixo'; q = min(a / 640, w / 1120); } else { f = 'amplo'; q = min(w / 1920, a / 1080); }
  MENU.u = q; MENU.forma = f; H.dataset.forma = f; H.style.fontSize = (q * 100).toFixed(3) + 'px';
}

// ---------------------------------------------------------------- pilha de telas
const T = {}, pilha = []; let FOCO = null, raiz = null; const topo = () => pilha[pilha.length - 1];
/** registra uma tela: { monta, atualiza, foco, dicas, vista, hora, alvo, sobre, fecha, acao, pronto } */
export const tela = (id, d) => (T[id] = Object.assign({ id }, d));
function pronta(id) { const t = T[id]; if (!t.el) { t.el = t.monta(t); t.el.classList.add('tela', 't-' + id); if (t.sobre) t.el.classList.add('sobre'); raiz.append(t.el); } return t; }
export function abre(id, arg) { const a = topo(); if (a) a.ult = FOCO; const t = pronta(id); t.arg = arg; pilha.push(t); mostra(false); som('abre'); }
export function volta() { if (pilha.length > 1) { const t = pilha.pop(); if (t.fecha) t.fecha(); mostra(true); som('volta'); } else if (MENU.fase === 'pausa') { som('volta'); MENU.ao.fechaPausa(); } }
/** ainda tem para onde voltar dentro do menu? (o botão voltar do Android pergunta) */
export const temVolta = () => MENU.fase === 'pausa' || pilha.length > 1;
/** volta para o começo do menu e, se pedir, abre uma tela */
export function casa(id, arg) { while (pilha.length) { const t = pilha.pop(); if (t.fecha) t.fecha(); } pilha.push(pronta('inicio')); if (id) { const t = pronta(id); t.arg = arg; pilha.push(t); } mostra(false); }
export function mostra(voltou) {
  const t = topo(); if (!t) return; let b = pilha.length - 1; while (b > 0 && pilha[b].sobre) b--; const base = pilha[b], vis = new Set(pilha.slice(b)), v = (k, d) => typeof base[k] === 'function' ? base[k]() : d;
  for (const k in T) { const q = T[k]; if (!q.el) continue; q.el.classList.toggle('ativa', vis.has(q)); q.el.inert = q !== t; } H.classList.toggle('com-veu', !!t.sobre); H.dataset.tela = base.id; H.classList.toggle('dentro', pilha.length > 1);
  if (t.atualiza) t.atualiza(t.arg, voltou); MENU.vista = { nome: base.vista || 'folha', alvo: v('alvo', null), foco: base.olha || null, hora: v('hora', undefined) };
  dicas(); FOCO = null; for (const e of t.el.querySelectorAll('.sel')) e.classList.remove('sel'); const l = alvos(); salta = true; foca(voltou && t.ult && l.includes(t.ult) ? t.ult : (t.foco && t.foco(t.arg)) || l[0], false); if (!voltou) t.el.scrollTop = 0;
}
/** letrinhas no canto: o que cada botão faz agora (só com teclado ou controle) */
export function dicas() {
  const t = topo(); if (!t) return; const d = (t.dicas ? t.dicas() : [['sel', 'escolher'], ['volta', 'voltar', volta]]).filter(Boolean);
  el('ajudas').replaceChildren(...d.filter((q) => q[1]).map(([a, x, , b]) => h('span', {}, glifo(a), b ? glifo(b) : null, x))); MENU.atalhos = Object.fromEntries(d.filter((q) => q[2]).map((q) => [q[0], q[2]]));
}

// ---------------------------------------------------------------- seleção e a mão que aponta para ela
const alvos = () => { const t = topo(); return t ? [...t.el.querySelectorAll('[data-f]')].filter((e) => !e.disabled && e.getClientRects().length) : []; };
export function foca(e, comSom = true) {
  if (!e || e === FOCO) return; if (FOCO) FOCO.classList.remove('sel'); FOCO = e; e.classList.add('sel'); if (document.activeElement !== e) { try { e.focus({ preventScroll: true }); } catch (_) {} }
  const c = e.closest('.rola'); if (c) { const a = e.getBoundingClientRect(), b = c.getBoundingClientRect(), m = 30 * MENU.u; if (a.top < b.top + m) c.scrollTop -= b.top + m - a.top; else if (a.bottom > b.bottom - m) c.scrollTop += a.bottom - b.bottom + m; if (a.left < b.left + m) c.scrollLeft -= b.left + m - a.left; else if (a.right > b.right - m) c.scrollLeft += a.right - b.right + m; }
  if (e.aoFocar) e.aoFocar(); if (comSom) som('passa');
}
export const focado = () => FOCO;
let salta = true, ultMao = '', maoOn = false;
/** segue o que está escolhido, quadro a quadro; e.mao = elemento onde ela encosta, ou false para não aparecer */
function poeMao() {
  const m = el('mao'), e = FOCO, ok = MENU.aberto && e && e.isConnected && AP.modo !== 'toque' && (MENU.fase === 'casa' || MENU.fase === 'pausa') && e.mao !== false; let r = null; if (ok) { r = (e.mao || e).getBoundingClientRect(); if (!r.width) r = null; }
  if (!r) { if (maoOn) { maoOn = false; m.classList.remove('on'); salta = true; } return; } const lar = 74 * MENU.u, p = `translate(${(r.left - lar - 9 * MENU.u).toFixed(1)}px,${(r.top + r.height * .5).toFixed(1)}px)`; if (p !== ultMao) { ultMao = p; m.classList.toggle('ja', salta); m.style.transform = p; } if (!maoOn) { maoOn = true; m.classList.add('on'); } m.classList.toggle('clara', !e.closest('.papel')); salta = false;
}
function move(dx, dy) {
  const l = alvos(); if (!FOCO || !l.includes(FOCO)) { foca(l[0]); return; } const r = FOCO.getBoundingClientRect(), rx = (r.left + r.right) / 2, ry = (r.top + r.bottom) / 2; let m = null, mv = 1e9;
  for (const e of l) { if (e === FOCO) continue; const q = e.getBoundingClientRect(), qx = (q.left + q.right) / 2, qy = (q.top + q.bottom) / 2; let d, fora, lat;
    if (dx) { if ((qx - rx) * dx <= 2) continue; d = dx > 0 ? q.left - r.right : r.left - q.right; fora = max(0, q.top - r.bottom, r.top - q.bottom); lat = abs(qy - ry); if (fora > 0 && d < -4) continue; } else { if ((qy - ry) * dy <= 2) continue; d = dy > 0 ? q.top - r.bottom : r.top - q.bottom; fora = max(0, q.left - r.right, r.left - q.right); lat = abs(qx - rx); if (fora > 0 && d < -4) continue; }
    const v = max(0, d) + fora * 2.6 + lat * .32; if (v < mv) { mv = v; m = e; } }
  if (m) foca(m); else if (dy && /^(inicio|pausa)$/.test(topo().id)) foca(dy > 0 ? l[0] : l[l.length - 1]); // lista do começo: do fim volta para o alto
}
/** tudo que a pessoa aperta vira uma destas palavras: cima baixo esq dir sel volta extra opc info lb rb lt rt */
export function acao(a) {
  if (MENU.fase === 'titulo') { sobe(); return; } if (MENU.fase !== 'casa' && MENU.fase !== 'pausa') return; const t = topo(); if (!t || (t.acao && t.acao(a))) return;
  if (a === 'cima') move(0, -1); else if (a === 'baixo') move(0, 1); else if (a === 'esq' || a === 'dir') { const s = a === 'dir' ? 1 : -1; if (FOCO && FOCO.aoLado) FOCO.aoLado(s); else move(s, 0); }
  else if (a === 'sel') { if (FOCO) FOCO.click(); } else if (MENU.atalhos && MENU.atalhos[a]) MENU.atalhos[a](); else if (a === 'volta') volta();
}

// ---------------------------------------------------------------- entradas
const TEC = { ArrowUp: 'cima', KeyW: 'cima', ArrowDown: 'baixo', KeyS: 'baixo', ArrowLeft: 'esq', KeyA: 'esq', ArrowRight: 'dir', KeyD: 'dir', Enter: 'sel', NumpadEnter: 'sel', Space: 'sel', Escape: 'volta', Backspace: 'volta', KeyX: 'extra', KeyC: 'opc', KeyI: 'info', KeyQ: 'lb', PageUp: 'lb', KeyE: 'rb', PageDown: 'rb', KeyP: 'rt', Digit1: 'lt' };
let ultMouse = '';
function ligaEntradas() {
  addEventListener('keydown', (e) => { if (!MENU.aberto || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target, txt = t.tagName === 'INPUT' && t.type === 'text'; if (txt && AP.modo === 'toque') { if (e.key === 'Enter') { e.preventDefault(); t.blur(); } return; } if (txt && !/^(Enter|NumpadEnter|Escape|ArrowUp|ArrowDown)$/.test(e.code)) return; AP.troca('teclado');
    if (MENU.fase === 'titulo') { if (/^(F\d+|Shift|Control|Alt|Meta)/.test(e.key)) return; e.preventDefault(); if (!e.repeat) acao('sel'); return; } const a = TEC[e.code]; if (!a) { if (e.code === 'Tab') { e.preventDefault(); acao(e.shiftKey ? 'lb' : 'rb'); } return; } if (e.repeat && !/^(cima|baixo|esq|dir)$/.test(a)) { e.preventDefault(); return; } if (txt && a === 'sel') { e.preventDefault(); const q = topo(); if (q && q.pronto) q.pronto(); else move(0, 1); return; } e.preventDefault(); acao(a); });
  addEventListener('pointermove', (e) => { if (!MENU.aberto || e.pointerType !== 'mouse') return; const p = e.clientX + ',' + e.clientY; if (p === ultMouse) return; ultMouse = p; if (AP.modo !== 'teclado' && (abs(e.movementX) + abs(e.movementY)) > 1) AP.troca('teclado'); const q = e.target.closest && e.target.closest('[data-f]'); if (q && q !== FOCO && topo() && topo().el.contains(q) && !q.disabled) foca(q); }, { passive: true });
  addEventListener('pointerdown', (e) => { if (!MENU.aberto) return; AP.troca(e.pointerType === 'mouse' ? 'teclado' : 'toque'); }, { capture: true, passive: true });
  // no celular o teclado cobre a parte de baixo: a tela sobe até a caixa de texto aparecer
  const sobe = () => { const t = document.activeElement; raiz.style.transform = ''; if (AP.modo !== 'toque' || !t || t.tagName !== 'INPUT' || t.type !== 'text') return; const d = t.getBoundingClientRect().bottom - innerHeight * (innerHeight < innerWidth ? .36 : .42); if (d > 0) raiz.style.transform = `translateY(${-d.toFixed(0)}px)`; };
  raiz.addEventListener('focusin', sobe); raiz.addEventListener('focusout', () => setTimeout(sobe, 60));
  raiz.addEventListener('click', (e) => { const q = e.target.closest('[data-f]'); if (q && q !== FOCO && topo() && topo().el.contains(q)) foca(q, false); }, true);
}
const G = { b: [], d: null, t: 0 }; let antes = 0;
function controle(agora) {
  requestAnimationFrame(controle); const dt = min(.1, (agora - antes) / 1000 || 0); antes = agora; poeMao(); if (!MENU.aberto) { G.b.length = 0; G.pronto = false; return; } const g = leControle(); if (MENU.le) MENU.le(g, dt); if (!g) return; if (MENU.captura) { MENU.captura(g, dt); G.b = [...g.b].map((q) => q > .5); G.d = null; G.pronto = false; return; } const m = g.marca, b = (i) => g.b[i] > .5, n = (i) => { const v = b(i), q = v && !G.b[i]; G.b[i] = v; return q && G.pronto; };
  const x = g.e[0], y = g.e[1], rx = abs(g.e[2]) > .2 ? g.e[2] : 0; if (abs(x) > .5 || abs(y) > .5 || g.b.some((q) => q > .5)) AP.troca('controle', m); MENU.giro += rx * dt * 2.6;
  if (MENU.fase === 'titulo') { let algum = false; for (let i = 0; i < 17; i++) if (n(i)) algum = true; G.pronto = true; if (algum) acao('sel'); return; }
  const A = m === 'nintendo' ? 1 : 0, B = 1 - A, X = 2, Y = 3; for (const [i, a] of [[A, 'sel'], [B, 'volta'], [X, 'extra'], [Y, 'opc'], [9, 'info'], [4, 'lb'], [5, 'rb'], [6, 'lt'], [7, 'rt']]) if (n(i)) acao(a);
  const d = b(12) || y < -.55 ? 'cima' : b(13) || y > .55 ? 'baixo' : b(14) || x < -.55 ? 'esq' : b(15) || x > .55 ? 'dir' : null; if (d !== G.d) { G.d = d; G.t = .40; if (d && G.pronto) acao(d); } else if (d) { G.t -= dt; if (G.t <= 0) { G.t = .115; acao(d); } } G.pronto = true;
}

// ---------------------------------------------------------------- abertura
export function entra() { if (MENU.fase !== 'titulo') return; MENU.fase = 'casa'; som('entra'); MENU.ao.entra(); H.dataset.fase = 'casa'; H.classList.add('entrando'); setTimeout(() => H.classList.remove('entrando'), 1900); casa(); }
export function textoTitulo() { const t = el('faixa-txt'); if (t) t.textContent = !MENU.pode ? (MENU.quer ? 'Subindo a bordo' : 'Abrindo as velas') : AP.modo === 'toque' ? 'Toque para subir a bordo' : AP.modo === 'controle' ? 'Aperte um botão para subir a bordo' : 'Aperte qualquer tecla para subir a bordo'; }
/** quanto da cabine já chegou (0 a 1); em 1 libera a entrada */
export function carregouMenu(f) { const r = el('faixa-risco'); if (r) r.style.transform = `scaleX(${max(.02, min(1, f)).toFixed(3)})`; if (f >= 1 && !MENU.pode) { MENU.pode = true; el('faixa').classList.add('pronta'); if (MENU.quer) setTimeout(entra, 200); } textoTitulo(); }
/** tocou no título: se o jogo ainda está abrindo, o toque fica guardado e a entrada acontece sozinha */
function sobe() { if (MENU.pode) { entra(); return; } if (MENU.quer) return; MENU.quer = true; MENU.ao.toca(); textoTitulo(); }

// ---------------------------------------------------------------- começo: a lista da cabine e o nome do pirata
export const rota = (txt, ao, extra) => { const s = h('span', {}, txt), e = h('button.rota', { type: 'button', 'data-f': true, ao }, s, extra); e.mao = s; return e; };
/** etiqueta de papel com quem está jogando */
export function etiqueta() { const p = pirata(), f = fama(p); return h('div.etiqueta.papel', {}, PERFIL.guilda ? bandeira(PERFIL.guilda) : null, h('span', {}, h('b', {}, p.nome), h('small', {}, f.titulo, h('i.moedas', {}, ico('moeda'), p.ouro.toLocaleString('pt-BR'))))); }
tela('inicio', { vista: 'casa',
  monta(t) {
    const L = [['Voltar ao mar', 'Sua viagem está parada, do jeito que você deixou.', () => { som('zarpa'); MENU.ao.zarpa(MENU.viagem); }], ['Continuar', () => { const m = mundo(); return m ? `${m.nome}: volte para onde parou.` : ''; }, () => { const m = mundo(); if (m) { som('zarpa'); MENU.ao.mundoAbre(m.id); } }], ['Novo mundo', 'Dê um nome ao seu mundo e veja como a história começa.', () => MENU.novoMundo()], ['Meus mundos', 'Volte a um mundo guardado, troque de navio ou reveja a abertura.', () => abre('mundos')], ['Meu pirata', 'A roupa, as cores e o nome de quem manda no convés.', () => abre('pirata')], ['Diário de bordo', 'Seus ofícios, suas medalhas e os lugares que você já viu.', () => abre('diario')], ['Irmandade', 'Um estandarte só seu, no alto do mastro.', () => abre('irmandade')], ['Ajustes', 'Som, câmera, imagem e tempo.', () => abre('ajustes')], ['Controles', 'PlayStation, Xbox, joystick, toque do celular e teclado.', () => abre('controles')], ['Como jogar', 'Os comandos e alguns segredos do mar.', () => abre('ajuda')]];
    t.fr = h('p.frase', { 'aria-live': 'polite' }); t.it = L.map(([n, d, f]) => { const e = rota(n, f); e.aoFocar = () => { t.fr.textContent = typeof d === 'function' ? d() : d; }; return e; }); t.et = h('div.lugar-etiqueta'); return h('section', {}, h('nav.rotas', { 'aria-label': 'Menu' }, t.it), t.fr, t.et);
  },
  atualiza() { const t = T.inicio, v = !!MENU.viagem, m = !!mundo(); t.it[0].hidden = !v; t.it[1].hidden = v || !m; t.it[3].hidden = !mundos().length; t.el.classList.toggle('tem-viagem', v); const n = t.it.filter((e) => !e.hidden).length; t.el.style.setProperty('--n', n); t.el.classList.toggle('cheia', n > 7); t.et.replaceChildren(etiqueta()); }, foco: () => T.inicio.it[MENU.viagem ? 0 : mundo() ? 1 : 2], dicas: () => [['sel', 'escolher']] });
/** arrastar em cima do pirata faz ele girar */
export function arrasta(e) { let x = null; e.addEventListener('pointerdown', (q) => { x = q.clientX; try { e.setPointerCapture(q.pointerId); } catch (_) {} }); e.addEventListener('pointermove', (q) => { if (x === null) return; MENU.giro += (q.clientX - x) * .010; x = q.clientX; }); const f = () => { x = null; }; e.addEventListener('pointerup', f); e.addEventListener('pointercancel', f); }

// ---------------------------------------------------------------- carregamento da viagem: a gravura do navio ganha cor
const DICAS = ['Segure o leme com calma: o navio demora a virar, mas também demora a parar.', 'Um tiro de canhão assusta as gaivotas de toda a ilha.', 'Debaixo d\'água, os corais ficam mais vivos perto do meio-dia.', 'A maré sobe e desce: um banco de areia de agora pode sumir mais tarde.', 'À noite, leve o lampião. A gruta é escura até de dia.', 'Cada medalha paga em moedas de ouro, que valem no guarda-roupa.', 'Suas pegadas ficam na areia até a onda apagar.', 'Recolha as velas antes de chegar ao cais, ou o casco vai reclamar.'];
let nD = Math.floor(Math.random() * DICAS.length), relD = 0;
export function comecaCarga(id) {
  MENU.fase = 'carrega'; H.dataset.fase = 'carrega'; const n = NAVIOS.find((q) => q.id === id) || NAVIOS[0], c = el('carga'); for (const k in T) if (T[k].el) T[k].el.classList.remove('ativa'); H.classList.remove('com-veu', 'dentro');
  c.replaceChildren(h('div.folha.papel', {}, h('div.gravura.enche', {}, h('img', { src: IMG(`e_${n.id}_t`), alt: '' }), h('img.cor', { id: 'c-cor', src: IMG(`e_${n.id}_c`), alt: '' }), h('i', { id: 'c-fio' })), h('div.c-lado', {}, h('small', {}, n.tipo), h('b.c-nome', {}, n.nome), vinheta(), h('p.c-dica', { id: 'c-dica' }), h('div.c-pe', {}, h('span', { id: 'c-etapa', role: 'status' }), h('span', { id: 'c-pct' }, '0%'), h('i.trilho', {}, h('i', { id: 'c-risco' }))), h('button.rota', { id: 'c-de-novo', type: 'button', hidden: true }, h('span', {}, 'Tentar de novo')))));
  dicaNova(); clearInterval(relD); relD = setInterval(dicaNova, 7000); progresso(0, '');
}
function dicaNova() { nD = (nD + 1) % DICAS.length; const e = el('c-dica'); if (e) e.textContent = DICAS[nD]; }
/** quanto da viagem já chegou (f de 0 a 1) */
export function progresso(f, texto) { f = max(0, min(1, f)); const c = el('c-cor'); if (!c) return; const p = (f * 100).toFixed(1); c.style.clipPath = `inset(0 ${(100 - p).toFixed(1)}% 0 0)`; el('c-fio').style.left = p + '%'; el('c-risco').style.transform = `scaleX(${f.toFixed(4)})`; el('c-pct').textContent = Math.round(f * 100) + '%'; if (texto) el('c-etapa').textContent = texto; }
export function falhou(t) { clearInterval(relD); if (!el('c-etapa')) comecaCarga(PERFIL.navio); clearInterval(relD); el('c-etapa').textContent = t; el('c-pct').textContent = ''; const b = el('c-de-novo'); b.hidden = false; b.onclick = () => location.reload(); b.focus(); }
export function fimCarga() { clearInterval(relD); MENU.fase = 'jogo'; MENU.aberto = false; H.classList.add('dissolve'); H.dataset.fase = 'jogo'; setTimeout(() => { H.classList.remove('dissolve'); if (MENU.fase !== 'carrega') el('carga').replaceChildren(); }, 1100); if (document.activeElement) document.activeElement.blur(); }

// ---------------------------------------------------------------- pausa e volta
export function abrePausa() { MENU.fase = 'pausa'; MENU.aberto = true; H.dataset.fase = 'pausa'; pilha.length = 0; abre('pausa'); }
export function fechaTudo() { while (pilha.length) { const t = pilha.pop(); if (t.fecha) t.fecha(); t.el.classList.remove('ativa'); } H.classList.remove('com-veu', 'dentro'); MENU.fase = 'jogo'; MENU.aberto = false; H.dataset.fase = 'jogo'; if (document.activeElement) document.activeElement.blur(); }
export function voltaCasa(id, arg) { MENU.fase = 'casa'; MENU.aberto = true; H.dataset.fase = 'casa'; casa(id, arg); }

// ---------------------------------------------------------------- montagem
export function criaMenu() {
  raiz = el('telas'); H.dataset.fase = 'titulo'; mede(); addEventListener('resize', mede); if (typeof visualViewport !== 'undefined' && visualViewport) visualViewport.addEventListener('resize', mede);
  el('mao').append(mao()); const v = el('voltar'); v.append(mao('vira'), h('span', {}, 'Voltar')); v.onclick = () => volta();
  el('casa').addEventListener('click', () => { if (MENU.fase === 'titulo') sobe(); }); if (window.TOCOU) MENU.quer = true; AP.ouve.add(textoTitulo); AP.ouve.add(() => { if (MENU.aberto && MENU.fase !== 'titulo') dicas(); }); textoTitulo(); confere(); NOVAS.length = 0; ligaEntradas(); requestAnimationFrame(controle);
}
