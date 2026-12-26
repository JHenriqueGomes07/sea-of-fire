// O filme de abertura, a história dos oito faróis: toca quando nasce um mundo novo. Um toque (ou tecla, ou botão) mostra "Pular"; o segundo pula.
import { h } from './pecas.js';
import { OPC } from './opcoes.js';
import { APP, pegaControle } from './aparelho.js';
const VIDEO = 'filme/abertura.mp4', FALAS = 'filme/legendas.json'; let v = null, url = null, falas = null, inteiro = false;
export const FILME = { tocando: false, toca: () => {} };
async function porInteiro() { inteiro = true; const r = await fetch(VIDEO); if (!r.ok) throw new Error('filme ' + r.status); const b = new Blob([await r.arrayBuffer()], { type: 'video/mp4' }); if (!v) return; url = URL.createObjectURL(b); v.src = url; }
/** começa a trazer o filme antes da hora, enquanto a pessoa escolhe o nome e o navio */
export function preparaFilme() {
  if (v) return; v = h('video', { preload: 'auto', playsinline: '', 'webkit-playsinline': '', disablepictureinpicture: '', tabindex: '-1' }); inteiro = false;
  if (!falas) falas = fetch(FALAS).then((r) => r.json()).catch(() => { falas = null; return []; });
  if (APP) porInteiro().catch(() => { inteiro = false; if (v) v.src = VIDEO; }); else { v.src = VIDEO; v.load(); } // no aplicativo o arquivo já está no celular: entra inteiro
}
/** mostra o filme; termina quando ele acaba ou quando a pessoa pula. cheio: chamado quando o filme já chegou inteiro (a rede fica livre para a ilha) */
export function filme(cheio = null) {
  preparaFilme(); FILME.tocando = true;
  return new Promise((pronto) => {
    const V = v, leg = h('p.f-fala'), esp = h('p.f-espera', { role: 'status' }, 'Abrindo o filme'), bot = h('button.f-pular', { type: 'button', ao: () => fim() }, 'Pular'), palco = h('div.f-palco', {}, V, leg, esp, bot), tela = h('div', { id: 'filme' }, palco); let L = [], txt = '', some = 0, acabou = false, antes = true, parado = 0, ult = performance.now(); falas.then((l) => { L = Array.isArray(l) ? l : []; });
    const mostra = () => { tela.classList.add('mostra'); clearTimeout(some); some = setTimeout(() => { if (!parado) tela.classList.remove('mostra'); }, 3600); if (V.muted && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) V.muted = false; }, visivel = () => tela.classList.contains('mostra');
    const toca = () => { const p = V.play(); if (p && p.catch) p.catch((e) => { if (acabou || !e || e.name !== 'NotAllowedError') return; V.muted = true; V.play().catch(() => {}); mostra(); }); };
    const tecla = (e) => { if (/^F\d+$/.test(e.key) || e.ctrlKey || e.metaKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type !== 'keydown' || e.repeat || /^(Shift|Alt|Control|Meta|Audio|Volume)/.test(e.key)) return; if (visivel() && /^(Enter|NumpadEnter|Space|Escape|Backspace)$/.test(e.code)) fim(); else mostra(); };
    const dedo = (e) => { if (!e.target.closest || !e.target.closest('.f-pular')) mostra(); }, some_ = () => { if (document.hidden) V.pause(); else if (!acabou) toca(); }, erro = () => { if (acabou) return; if (inteiro) fim(); else porInteiro().then(toca).catch(() => fim()); };
    function fim() { if (acabou) return; acabou = true; clearTimeout(some); removeEventListener('keydown', tecla, true); removeEventListener('keyup', tecla, true); document.removeEventListener('visibilitychange', some_); tela.classList.add('acaba'); const v0 = V.volume, t0 = performance.now(), baixa = () => { const k = Math.max(0, 1 - (performance.now() - t0) / 380); V.volume = v0 * k; if (k > 0 && !V.ended) requestAnimationFrame(baixa); else { V.pause(); V.removeAttribute('src'); V.load(); if (url) URL.revokeObjectURL(url); url = null; v = null; FILME.tocando = false; FILME.toca = () => {}; pronto(); setTimeout(() => tela.classList.add('some'), 90); setTimeout(() => tela.remove(), 700); } }; baixa(); }
    function quadro(t) {
      if (acabou) return; requestAnimationFrame(quadro); const s = V.currentTime, q = L.find((f) => s >= f[0] - .05 && s < f[1] + .35), n = q ? q[3] : ''; if (n !== txt) { txt = n; leg.textContent = n; leg.className = 'f-fala' + (q ? ' f-' + q[2] : ''); }
      if (cheio && V.duration && V.buffered.length && V.buffered.end(V.buffered.length - 1) > V.duration - .6) { const f = cheio; cheio = null; f(); }
      const travado = V.readyState < 3 && !V.ended; parado = travado ? parado + (t - ult) : 0; ult = t; tela.classList.toggle('espera', parado > 700); if (parado > 6000 && !visivel()) mostra();
      const g = pegaControle(), a = !!g && g.buttons.some((b) => b.pressed); if (a && !antes) { if (visivel()) fim(); else mostra(); } antes = a;
    }
    FILME.toca = () => { if (visivel()) fim(); else mostra(); }; addEventListener('keydown', tecla, true); addEventListener('keyup', tecla, true); tela.addEventListener('pointerdown', dedo); tela.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 2) mostra(); }); document.addEventListener('visibilitychange', some_); V.addEventListener('ended', fim); V.addEventListener('error', erro);
    document.body.append(tela); try { if (document.activeElement) document.activeElement.blur(); } catch (e) {} V.muted = false; V.volume = Math.min(1, (OPC.vol / 100) ** 1.2 * 1.05); if (V.error) erro(); else toca(); requestAnimationFrame(quadro);
  });
}
