// Cenas dentro do jogo: a câmera anda sozinha, as pessoas falam e o mundo continua vivo atrás. Um toque (ou tecla, ou botão) mostra "Pular"; o segundo pula.
import { THREE, U, V3, camera, PARAM } from './nucleo.js';
import { h } from './pecas.js';
import { JOG, CAM, ENT, paraAcao } from './jogador.js';
import { PIR } from './pirata.js';
import { toca, SOM, carregaSom, soltaSom } from './som.js';
import { pegaControle } from './aparelho.js';
import { OLHO } from './pos.js';
import { OBRA } from './obras.js';
const { sin, min, max, tan, atan, PI, abs } = Math, cl = (v, a, b) => (v < a ? a : v > b ? b : v), H = document.documentElement, PROVA = PARAM.has('prova') || PARAM.has('foto');
/** a cena que está passando: t é o tempo dela inteira; plano, o número da tomada; k, de 0 a 1 dentro da tomada */
export const CENA = { on: false, t: 0, plano: 0, k: 0, /** câmera lenta: 1 é o normal */ ritmo: 1, pula: () => {} };
const A = V3(), B = V3(), P = V3(), O = V3(), Z = { x: 0, y: 0, corre: false, anda: false, pula: false, desce: false, camX: 0, camY: 0, zoom: 0 };
/** já deixa as falas e a música prontas */
export const preparaCena = (musica) => carregaSom(musica ? ['cenas', musica] : ['cenas']).catch(() => {});
/** quem manda no jogador durante a cena: só a própria cena */
export function soltaComandos() { for (const k in Z) ENT[k] = Z[k]; for (const k of ['ataca', 'espada', 'pistola', 'guarda', 'vista', 'recarrega', 'come', 'ordens', 'usa', 'lampiao', 'carta', 'menu']) if (k in ENT) ENT[k] = false; }

/** toca uma cena. Cada tomada: { dur, de: [câmera xyz, alvo xyz, abertura], ate: [o mesmo, no fim], curva: 'suave' | 'reta', mao: tremor da mão, abre / fecha: segundos vindo do preto ou indo para ele,
 *  fala: [[quando, quem, texto, voz]], som: [[quando, folha, grupo, {…}]], vai: [[quando, função]], entra(), passo(t, k, dt), sai() }.
 *  em(x, y, z) leva as medidas da construção para o mundo; comeca() roda no preto, antes da primeira tomada; fim(pulou) deixa tudo no lugar certo */
export function cena(planos, { em = (x, y, z) => V3(x, y, z), comeca = () => {}, cada = () => {}, fim = () => {}, titulo = null, volta = null, musica = null } = {}) {
  if (CENA.on) return Promise.resolve(false);
  return new Promise((pronto) => {
    const preto = h('div.c-preto'), fala = h('p.c-fala', { role: 'status' }), bot = h('button.f-pular', { type: 'button', ao: () => pula() }, 'Pular'), tit = titulo ? h('div.c-titulo', {}, h('b', {}, titulo[0]), h('small', {}, titulo[1] || '')) : null, tela = h('div', { id: 'cena' }, h('i.c-barra.cima'), h('i.c-barra.baixo'), preto, fala, tit, bot), vozes = [], tt = planos.map((p) => p.dur), total = tt.reduce((a, b) => a + b, 0);
    let fase = 'sai', tf = 0, n = -1, t = 0, cai = 0, some = 0, ate = 0, ev = [], ultR = 0, acabou = false, antes = true, esc = 0; const pr = { m: PIR.g.visible };
    CENA.on = true; CENA.t = 0; CENA.plano = 0; soltaComandos(); paraAcao(); H.classList.add('em-cena'); document.body.append(tela); try { if (document.activeElement) document.activeElement.blur(); } catch (e) {}
    const visivel = () => tela.classList.contains('mostra'), mostra = () => { tela.classList.add('mostra'); clearTimeout(some); some = setTimeout(() => tela.classList.remove('mostra'), 3600); };
    const pula = () => { if (fase === 'cena' || fase === 'sai') { fase = 'pula'; tf = 0; tela.classList.remove('mostra'); } };
    const tecla = (e) => { if (/^F\d+$/.test(e.key) || e.ctrlKey || e.metaKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type !== 'keydown' || e.repeat || /^(Shift|Alt|Control|Meta|Audio|Volume)/.test(e.key)) return; if (visivel() && /^(Enter|NumpadEnter|Space|Escape|Backspace)$/.test(e.code)) pula(); else mostra(); };
    const dorme = () => { const c = SOM.ctx; if (!c || SOM.prova) return; if (document.hidden) c.suspend && c.suspend(); else c.resume && c.resume(); };
    tela.addEventListener('pointerdown', (e) => { if (!e.target.closest('.f-pular')) mostra(); }); tela.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && abs(e.movementX) + abs(e.movementY) > 2) mostra(); }); addEventListener('keydown', tecla, true); addEventListener('keyup', tecla, true); document.addEventListener('visibilitychange', dorme); CENA.pula = pula;
    const diz = (q) => { const [, quem, txt, voz, op = {}] = q; let d = max(1.6, txt.length * .062); if (voz) { const f = SOM.folhas.cenas, g = f && f.g[voz]; if (g && g[0]) d = g[0].dur / (op.t || 1); const v = toca('cenas', voz, { v: 1.15, var: 0, ...op }); if (v) vozes.push(v); } fala.textContent = txt; fala.className = 'c-fala vai c-' + quem; ate = CENA.t + d + .35; if (op.ao) op.ao(d); };
    const abre = (i) => { const p = planos[i]; n = i; t = 0; CENA.plano = i; OLHO.ja = OBRA.ja = true; /* no corte, o olho já chega acostumado */ ev = [...(p.fala || []).map((q) => [q[0], () => diz(q)]), ...(p.som || []).map(([a, f, g, op]) => [a, () => { const v = toca(f, g, op || {}); if (v && op && op.cena) vozes.push(v); }]), ...(p.vai || [])].sort((a, b) => a[0] - b[0]); if (p.entra) p.entra(); };
    /** onde a câmera está nesta tomada */
    const enquadra = (p, k) => {
      const s = p.curva === 'suave' ? k * k * (3 - 2 * k) : p.curva === 'freia' ? 1 - (1 - k) ** 3 : k, a = p.de, b = p.ate || a, m = (i) => a[i] + (b[i] - a[i]) * s; let f = m(6); if (p.segue) { const q = p.segue(k); A.copy(q[0]); B.copy(q[1]); f = q[2] ?? f; } else { A.copy(em(m(0), m(1), m(2))); B.copy(em(m(3), m(4), m(5))); }
      const T = U.uT.value, q = (p.mao ?? .35) * .0042 * A.distanceTo(B); B.x += (sin(T * 1.1) + sin(T * 2.3 + 1) * .5) * q; B.y += (sin(T * .9 + 2) + sin(T * 2.7) * .45) * q; B.z += sin(T * 1.3 + 4) * q; if (CAM.tremor > 0) { const z = CAM.tremor * CAM.tremor * .10 * A.distanceTo(B) / 3; B.x += sin(T * 47) * z; B.y += sin(T * 39 + 1) * z; }
      const as = camera.aspect * (camera.aspect > 1.2 ? 1 / .84 : 1), larg = cl(1.7 / as, 1, 1.75); if (larg > 1) f = 2 * atan(tan(f * PI / 360) * larg) * 180 / PI; camera.position.copy(A); camera.lookAt(B); if (abs(camera.fov - f) > .005) { camera.fov = f; camera.updateProjectionMatrix(); }
    };
    const termina = (pulou) => {
      if (acabou) return; acabou = true; const p = planos[n]; if (p && p.sai) p.sai(); for (const v of vozes) { try { if (pulou) v.g.gain.setTargetAtTime(0, SOM.ctx.currentTime, .07); } catch (e) {} } clearTimeout(some); removeEventListener('keydown', tecla, true); removeEventListener('keyup', tecla, true); document.removeEventListener('visibilitychange', dorme); soltaComandos(); if (musica) setTimeout(() => soltaSom(musica), 2500); PIR.g.visible = pr.m; CENA.on = false; CENA.ritmo = 1; CENA.pula = () => {}; CAM.tremor = 0;
      if (CAM.alvo === roda) CAM.alvo = null; fim(pulou); if (CAM.alvo === null) { CAM.yaw = JOG.yaw; CAM.pitch = .10; if (volta) volta(); if (CAM.vista !== 1) { CAM.foco.set(1e3, 1e3, 1e3); CAM.d = 2.4; } CAM.novo = true; } H.classList.remove('em-cena'); tela.classList.add('acaba'); fala.textContent = ''; preto.style.opacity = 0; preto.style.transition = 'opacity .7s'; setTimeout(() => tela.remove(), 900); pronto(!pulou);
    };
    function roda(dt) {
      const r = performance.now(), real = PROVA || !ultR ? dt / CENA.ritmo : cl((r - ultR) / 1000, dt, .25); ultR = r; CAM.tremor = max(0, CAM.tremor - real * 1.1); soltaComandos();
      { const g = pegaControle(), a = !!g && g.buttons.some((b) => b.pressed); if (a && !antes) { if (visivel()) pula(); else mostra(); } antes = a; }
      if (fase === 'sai') { tf += real; esc = min(1, tf / .45); preto.style.opacity = esc; if (volta0) volta0(dt); if (tf > .5) { fase = 'cena'; tela.classList.add('vai'); PIR.g.visible = false; comeca(); abre(0); enquadra(planos[0], 0); } return; }
      if (fase === 'pula') { tf += real; esc = max(esc, min(1, tf / .32)); preto.style.opacity = esc; if (n >= 0) enquadra(planos[n], min(1, t / planos[n].dur)); if (tf > .36) termina(true); return; }
      t += real; CENA.t += real; let p = planos[n]; while (ev.length && t >= ev[0][0]) ev.shift()[1](); if (ate && CENA.t > ate) { ate = 0; fala.classList.remove('vai'); }
      if (t >= p.dur) { if (n + 1 >= planos.length) { enquadra(p, 1); preto.style.opacity = 1; termina(false); return; } if (p.sai) p.sai(); const so = t - p.dur; abre(n + 1); t = min(so, .1); p = planos[n]; }
      CENA.k = min(1, t / p.dur); CENA.ritmo = p.ritmo ? p.ritmo(t) : 1; cada(dt, p); if (p.passo) p.passo(t, CENA.k, dt); enquadra(p, CENA.k); cai = 0; const a0 = p.abre ?? (n === 0 ? .8 : 0), f0 = p.fecha ?? (n === planos.length - 1 ? .6 : 0); if (a0 > 0 && t < a0) cai = 1 - t / a0; if (f0 > 0 && t > p.dur - f0) cai = max(cai, 1 - (p.dur - t) / f0); esc = cai; preto.style.opacity = cai.toFixed(3);
      if (tit) tit.classList.toggle('vai', CENA.t > 1.2 && CENA.t < 5.2);
    }
    // enquanto a tela escurece, a câmera continua onde estava
    const p0 = camera.position.clone(), q0 = camera.quaternion.clone(), volta0 = () => { camera.position.copy(p0); camera.quaternion.copy(q0); }; void O; void P; void total; void THREE; CAM.alvo = roda; preparaCena(musica);
  });
}
