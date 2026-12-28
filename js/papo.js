// A conversa com as pessoas: o mundo continua vivo atrás, a câmera enquadra quem fala e um papel ao lado mostra a fala e as escolhas.
import { THREE, V3, camera } from './nucleo.js';
import { h, ico, vinheta } from './pecas.js';
import { MENU, tela, foca, dicas } from './menu.js';
import { JOG, CAM } from './jogador.js';
import { PIR } from './pirata.js';
import { raio } from './fisica.js';
import { pirata } from './perfil.js';
import { toca } from './som.js';
const { sin, cos, min, max, abs, hypot, atan2, tan, PI } = Math, volta = (a) => atan2(sin(a), cos(a)), num = (v) => Math.floor(v).toLocaleString('pt-BR');
/** com quem se está falando agora */
export const PAPO = { g: null, on: false, r: null, /** quem pode ficar na frente da câmera: funções que devolvem listas de pessoas */ gente: [] };
/** começa uma conversa. g: a pessoa (ou null, para falar com todos); r: { nome, oficio, inicio() } e inicio devolve uma página: { fala, voz, ouro, mais (quanto acabou de entrar), vista, op: [{ t, nota, valor, preco, cara, cor, on, faz }] }. vista: () => ({ p, a, f }) leva a câmera para outro lugar (de onde, para onde e a abertura) */
export function conversa(g, r) { if (PAPO.on) return; PAPO.g = g; PAPO.r = r; MENU.ao.papo({ g, r }); }
export const sai = () => { MENU.ao.fechaPausa(); return null; };

const cm = { k: 0, p: V3(), q: new THREE.Quaternion(), f: 58, lado: 1, d: 1.6 }, H = V3(), D = V3(), P = V3(), A = V3(), R = V3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), UP = V3(0, 1, 0);
const livre = (o, d, l) => { const r = raio(o, d, l + .3); return r ? max(.55, r.d - .3) : l; };
function comeca(g) { cm.k = 0; cm.longe = false; cm.p.copy(camera.position); cm.q.copy(camera.quaternion); cm.f = camera.fov; g.cabeca(H); D.set(JOG.p.x - H.x, 0, JOG.p.z - H.z).normalize(); let m = -9; for (const s of [1, -1, 2, -2, 3.1, -3.1, 4.4, -4.4]) { A.copy(D).applyAxisAngle(UP, s * .42); const l = livre(H, A, 1.6); let n = l - abs(s) * .07; for (const f of PAPO.gente) for (const e of f()) { if (e === g || e.dentro || abs(e.p.y + 1.6 - H.y) > 1.5) continue; const x = e.p.x - H.x, z = e.p.z - H.z, t = min(l + .4, max(0, x * A.x + z * A.z)), d = hypot(x - A.x * t, z - A.z * t); if (t > .25 && d < .66) n -= (.66 - d) * 2.6; } if (n > m + .03) { m = n; cm.lado = s; } } CAM.alvo = quadro; PIR.g.visible = false; }
function leva(k, fov) { Q.setFromRotationMatrix(M.lookAt(P, A, UP)); camera.position.lerpVectors(cm.p, P, k); camera.quaternion.slerpQuaternions(cm.q, Q, k); const f = cm.f + (fov - cm.f) * k; if (Math.abs(camera.fov - f) > .01) { camera.fov = f; camera.updateProjectionMatrix(); } }
/** enquadra a pessoa de um lado da tela, porque o papel fica do outro (com o celular em pé, ela fica em cima e o papel embaixo) */
function quadro(dt) {
  const g = PAPO.g; if (!g) return; const v = pag && pag.vista ? pag.vista() : null; cm.k = min(1, cm.k + dt / (cm.longe ? 1.5 : .8)); const k = cm.k * cm.k * (3 - 2 * cm.k), pe = camera.aspect < 1; let fov = pe ? 46 : 38, tf = tan(fov * PI / 360); if (v) { fov = v.f * (pe ? 1.25 : 1); tf = tan(fov * PI / 360); D.subVectors(v.p, v.a); const d = D.length() * (pe ? 1.45 : 1); D.normalize(); P.copy(v.a).addScaledVector(D, d); R.crossVectors(UP, D).normalize(); A.copy(v.a).addScaledVector(R, pe ? 0 : d * tf * camera.aspect * .34); A.y -= pe ? d * tf * .58 : 0; leva(k, fov); return; } g.cabeca(H); D.set(JOG.p.x - H.x, 0, JOG.p.z - H.z).normalize().applyAxisAngle(UP, cm.lado * .42); const l = livre(H, D, 1.62); cm.d += (l - cm.d) * min(1, dt * 6);
  P.copy(H).addScaledVector(D, cm.d); P.y += .05; R.crossVectors(UP, D).normalize(); /* à direita de quem olha */ A.copy(H).addScaledVector(R, pe ? 0 : cm.d * tf * camera.aspect * .42); A.y -= pe ? cm.d * tf * .46 : cm.d * tf * .22; leva(k, fov);
  if (JOG.modo === 'chao') { g.lugarMundo(P); const y = atan2(P.x - JOG.p.x, P.z - JOG.p.z); JOG.yaw += volta(y - JOG.yaw) * min(1, dt * 6); }
}
const linha = (cls, ao, ...f) => { const s = h('span.tx', {}, ...f), e = h('button.linha' + cls, { type: 'button', 'data-f': true, ao }, s); e.mao = s; return e; };
let pag = null;
const pp = tela('papo', { vista: 'jogo',
  monta(t) { t.nm = h('h2'); t.of = h('small'); t.ou = h('p.sub'); t.fl = h('p.fala', { role: 'status' }); t.ls = h('div.escolhas.rola'); return h('section', {}, h('div.folha.papel.papo', {}, h('div.quem', {}, t.nm, t.of, t.ou), t.fl, vinheta(), t.ls)); },
  atualiza(a) { if (!a || pag) return; PAPO.on = true; const { g, r } = a; pp.nm.textContent = r.nome; pp.of.textContent = r.oficio || ''; if (g) { comeca(g); g.conversa(true); } mostra(r.inicio()); },
  fecha() { const g = PAPO.g, r = PAPO.r; pag = null; PAPO.on = false; PAPO.g = null; PIR.g.visible = true; if (g) { g.conversa(false); if (CAM.alvo === quadro) CAM.alvo = null; if (JOG.modo === 'chao') { CAM.yaw = JOG.yaw; CAM.pitch = .12; } if (CAM.vista === 3) { CAM.foco.set(1e3, 1e3, 1e3); CAM.d = 1.3; } } if (r.fim) r.fim(); },
  foco: () => pp.ls.querySelector('.on') || pp.ls.querySelector('[data-f]'), dicas: () => [['sel', 'escolher'], ['volta', pag && pag.volta ? 'voltar' : 'sair da conversa', () => (pag && pag.volta ? mostra(pag.volta()) : sai())]] });
/** troca o que está escrito no papel. fica: qual linha continua escolhida */
export function mostra(p, fica = -1) {
  if (pag && pag.vista !== p.vista) { cm.k = 0; cm.longe = true; cm.p.copy(camera.position); cm.q.copy(camera.quaternion); cm.f = camera.fov; }
  pag = p; const g = PAPO.g; pp.el.querySelector('.papo').classList.toggle('compra', !!p.ouro); pp.ou.hidden = !p.ouro; if (p.ouro) pp.ou.replaceChildren(h('i.moedas', {}, ico('moeda'), num(pirata().ouro)), p.mais ? h('b.mais', {}, '+' + num(p.mais)) : ''); if (p.fala) { pp.fl.textContent = p.fala; pp.fl.classList.remove('vem'); void pp.fl.offsetWidth; pp.fl.classList.add('vem'); } if (p.voz && g) g.diz(p.voz); if (p.toca && !g) toca('vozes', p.toca, { v: .9, var: 0 });
  const L = p.op.filter(Boolean), y = pp.ls.scrollTop; pp.ls.replaceChildren(...L.map((o, i) => { const e = linha((o.on ? '.on' : '') + (o.cara ? '.cara' : '') + (o.nota ? '.com-nota' : ''), () => { const n = o.faz(); if (n) mostra(n, n.fica ? i : -1); }, h('b', {}, o.t), o.nota ? h('small', {}, o.nota) : null); if (o.cor || o.des) { e.prepend(h('span.amostra' + (o.des && !(o.cor && o.cor.length) ? '.so' : o.cor.length ? '' : '.nada'), { css: o.cor && o.cor.length ? 'background:' + (o.cor.length > 1 ? `linear-gradient(${o.reta || '100deg'},${o.cor.map((c, j) => `${c} ${j / o.cor.length * 100}% ${(j + 1) / o.cor.length * 100}%`).join(',')})` : o.cor[0]) + (o.tinta ? ';color:' + o.tinta : '') : null }, o.des ? ico(o.des) : null)); e.mao = e.firstChild; } if (o.valor || o.preco) e.append(h('span.valor', {}, o.valor || h('i.moedas', {}, ico('moeda'), num(o.preco)))); return e; }));
  const e = fica >= 0 ? pp.ls.children[fica] : pp.foco(); if (fica >= 0) pp.ls.scrollTop = y; else pp.ls.scrollTop = 0; if (e) foca(e, false); dicas();
}
