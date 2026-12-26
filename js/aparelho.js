// Que aparelho a pessoa está usando agora: teclado, toque ou controle (PlayStation, Xbox, Nintendo ou joystick comum). O menu e o jogo usam a mesma resposta.
// Todo controle, de qualquer modelo, vira aqui o mesmo controle padrão: 17 botões e 4 eixos, sempre na mesma ordem (a que os navegadores combinaram entre si).
import { OPC, guarda, le } from './opcoes.js';
const P = new URLSearchParams(location.search), H = document.documentElement, UA = navigator.userAgent, { abs, max, min, round, sign } = Math;
export const TOQUE = P.has('toque') || matchMedia('(pointer:coarse)').matches;
/** o jogo está rodando dentro do aplicativo de Android (e não no navegador) */
export const APP = /SeaOfFireApp/.test(UA);
const ANDROID = /Android/.test(UA), LINUX = /Linux|CrOS/.test(UA) && !ANDROID, FOX = /Firefox/.test(UA);
export const NOMES = { ps: 'PlayStation', xbox: 'Xbox', nintendo: 'Nintendo', joystick: 'Joystick' };
/** modo: teclado, controle ou toque; real: a marca do controle ligado; marca: os botões que o jogo desenha (a pessoa pode escolher) */
export const AP = { modo: TOQUE ? 'toque' : 'teclado', real: 'xbox', marca: 'xbox', nome: '', indice: -1, ouve: new Set(),
  troca(m, real = AP.real) { const q = NOMES[OPC.botoes] ? OPC.botoes : real; AP.real = real; if (AP.modo === m && AP.marca === q) return; AP.modo = m; AP.marca = q; H.dataset.modo = m; AP.avisa(); },
  avisa() { for (const f of AP.ouve) f(AP.modo, AP.marca); } };
H.dataset.modo = AP.modo; if (NOMES[OPC.botoes]) AP.marca = OPC.botoes;

// ---------------------------------------------------------------- de que marca é
const modelo = (id) => { const m = /vendor:\s*([0-9a-f]{4})\s*product:\s*([0-9a-f]{4})/i.exec(id) || /^([0-9a-f]{1,4})-([0-9a-f]{1,4})-/i.exec(id); return m ? (m[1].padStart(4, '0') + m[2].padStart(4, '0')).toLowerCase() : ''; };
const ehPadrao = (g) => g.mapping === 'standard' || (ANDROID && g.buttons.length >= 15); // no Android os botões já chegam na ordem certa, mesmo sem o nome "standard"
const marcaDe = (g) => { const id = g.id || '', v = modelo(id).slice(0, 4); return v === '054c' || /playstation|dualshock|dualsense|ps[2345]\b|sony|^wireless controller/i.test(id) ? 'ps' : v === '057e' || /nintendo|switch|joy-?con|pro controller/i.test(id) ? 'nintendo' : v === '045e' || /x-?box|xinput|microsoft/i.test(id) || ehPadrao(g) ? 'xbox' : 'joystick'; };

// ---------------------------------------------------------------- onde fica cada botão: [tipo, número, sentido]; b = botão, e = eixo, t = gatilho que descansa na ponta, c = cruz de um eixo só
const PADRAO = { b: Array.from({ length: 17 }, (_, i) => ['b', i, 1]), e: [0, 1, 2, 3].map((i) => ['e', i, 1]) }, COMUM = '1203456789ab', planos = new Map(), inicios = new Map(); let tabela = null, pediu = false;
/** o que a pessoa ensinou, por controle */
export const ENSINO = (() => { try { const o = JSON.parse(le('sof_controles') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } })();
export const chave = (g) => (g.id || 'controle').slice(0, 90);
export function ensina(id, q) { if (q) ENSINO[id] = q; else delete ENSINO[id]; guarda('sof_controles', JSON.stringify(ENSINO)); planos.clear(); AP.avisa(); }
/** a lista dos modelos conhecidos (só baixa quando aparece um joystick que o navegador não conhece) */
async function pedeTabela() { if (pediu) return; pediu = true; try { const t = await (await fetch('modelos/controles.json')).json(), abre = (o) => { const r = new Map(); for (const c in o) for (let i = 0; i < o[c].length; i += 8) r.set(o[c].substr(i, 8), c); return r; }; tabela = { w: abre(t.w), l: abre(t.l) }; planos.clear(); AP.avisa(); } catch (e) { pediu = false; } }
function plano(g) {
  const id = chave(g), k = id + g.mapping + g.axes.length + '.' + g.buttons.length; let p = planos.get(k); if (p) return p; const n = g.axes.length, solto = (i) => abs(g.axes[i] || 0) < .5;
  if (ehPadrao(g)) p = { b: PADRAO.b.slice(), e: PADRAO.e.slice(), padrao: true };
  else {
    if (!tabela) pedeTabela(); const vp = modelo(id), c = (tabela && ((LINUX && tabela.l.get(vp)) || tabela.w.get(vp))) || COMUM, b = [...c].map((q) => (q === '-' ? null : ['b', parseInt(q, 36), 1])), usa = new Set(b.filter(Boolean).map((q) => q[1])), pontas = []; for (let i = 2; i < min(n, 6); i++) if (!solto(i)) pontas.push(i);
    for (const i of [6, 7]) if (!b[i]) b[i] = !usa.has(i) && g.buttons.length > 10 ? ['b', i, 1] : pontas.length > i - 6 ? ['t', pontas[i - 6], g.axes[pontas[i - 6]] < 0 ? 1 : -1] : null;
    const nb = g.buttons.length; b.push(...(!LINUX && n >= 10 ? [['c', 9, 0], ['c', 9, 4], ['c', 9, 6], ['c', 9, 2]] : LINUX && n >= 6 ? [['e', n - 1, -1], ['e', n - 1, 1], ['e', n - 2, -1], ['e', n - 2, 1]] : FOX && nb >= 14 ? [4, 3, 2, 1].map((q) => ['b', nb - q, 1]) : [null, null, null, null]), null);
    const d = n < 4 ? null : LINUX ? (n < 8 ? [2, 3] : solto(2) && solto(5) ? [2, 5] : [3, 4]) : n < 6 ? [2, 3] : !(solto(2) && solto(5)) && solto(3) && solto(4) ? [3, 4] : [2, 5];
    p = { b, e: [['e', 0, 1], ['e', 1, 1], d && ['e', d[0], 1], d && ['e', d[1], 1]], padrao: false, livre: true, ...(inicios.get(k) || (inicios.set(k, { zero: [...g.axes], andou: [] }), inicios.get(k))) };
  }
  const q = ENSINO[id]; if (q) { const dados = new Set(Object.values(q.b).map(String)); p.b.forEach((w, i) => { if (!(i in q.b) && dados.has(String(w))) p.b[i] = null; }); for (const i in q.b) p.b[i] = q.b[i]; for (const i in q.e) { p.e[i] = q.e[i]; p.livre = false; } } planos.set(k, p); return p;
}
const vale = (g, q) => { if (!q) return 0; const [t, i, s] = q; if (t === 'b') { const w = g.buttons[i]; return w ? max(w.value || 0, w.pressed ? 1 : 0) : 0; } const v = g.axes[i] || 0; if (t === 'e') return max(0, v * s); if (t === 't') return max(0, min(1, (1 + v * s) / 2)); return v === 0 || abs(v) > 1.05 ? 0 : abs((round((v + 1) * 3.5) - s + 12) % 8 - 4) <= 1 ? 1 : 0; };
/** joystick sem padrão: eixo parado fora do meio não conta até mexer, e a alavanca direita é a que a pessoa mexer */
function eixo(g, p, k) { const q = p.e[k]; if (!q) return 0; const v = g.axes[q[1]] || 0; if (p.padrao) return v * q[2]; if (!p.andou[q[1]]) { if (abs(v - (p.zero[q[1]] || 0)) < .12) return 0; p.andou[q[1]] = true; } return v * q[2]; }
function acha(g, p) { for (let i = 2; i < min(g.axes.length, 6); i++) if (!p.andou[i] && abs(p.zero[i] || 0) < .5 && abs((g.axes[i] || 0) - (p.zero[i] || 0)) > .6) p.andou[i] = true; const l = [2, 3, 4, 5].filter((i) => p.andou[i] && abs(p.zero[i] || 0) < .5 && !p.b.some((q) => q && q[0] !== 'b' && q[1] === i)); if (!l.length || (p.e[2] && l.includes(p.e[2][1]) && l.includes(p.e[3][1]))) return; const d = l.length > 1 ? l : l[0] === 3 && g.axes.length > 4 ? [3, 4] : l[0] === 4 ? [3, 4] : null; if (d) { p.e[2] = ['e', d[0], 1]; p.e[3] = ['e', d[1], 1]; } }

// ---------------------------------------------------------------- ler
const LIDO = { cru: null, id: '', marca: 'xbox', padrao: true, b: new Float32Array(17), e: new Float32Array(4) }, aperta = (g) => { for (const b of g.buttons) if (b.pressed) return true; return false; };
/** o controle em uso, como o navegador entrega (ou null); com mais de um ligado, vale o último que foi apertado */
export function pegaControle() { let g = null, a = null; try { for (const q of navigator.getGamepads ? navigator.getGamepads() : []) { if (!q || !q.connected || q.axes.length < 2 || q.buttons.length < 4) continue; if (!g || q.index === AP.indice) g = q; if (q.index !== AP.indice && aperta(q)) a = q; } } catch (e) { return null; } if (a && !(g.index === AP.indice && aperta(g))) g = a; return g; }
/** o mesmo controle, já na ordem padrão: { b: 17 valores de 0 a 1, e: 4 eixos de -1 a 1, marca } (ou null) */
export function leControle() { const g = pegaControle(); if (!g) { AP.indice = -1; return null; } const p = plano(g); if (g.index !== AP.indice || LIDO.id !== g.id) { AP.indice = g.index; LIDO.id = g.id; LIDO.marca = marcaDe(g); AP.nome = nomeDe(g); } if (p.livre) acha(g, p); LIDO.cru = g; LIDO.padrao = p.padrao; for (let i = 0; i < 17; i++) LIDO.b[i] = vale(g, p.b[i]); for (let i = 0; i < 4; i++) LIDO.e[i] = eixo(g, p, i); return LIDO; }
/** o nome que veio de fábrica, sem os números */
export const nomeDe = (g) => (g.id || '').replace(/\(.*$/, '').replace(/^[0-9a-f]{1,4}-[0-9a-f]{1,4}-/i, '').replace(/extended gamepad/i, '').replace(/\s+/g, ' ').trim() || 'Controle';
export const marcaCrua = marcaDe;
/** o número pintado no botão de um joystick comum (o de fábrica começa em 1) */
export function numero(i) { const g = pegaControle(), q = g ? plano(g).b[i] : null; return q && q[0] === 'b' ? q[1] + 1 : g ? i + 1 : (parseInt(COMUM[i], 36) || 0) + 1; }
/** lê um aperto cru, para ensinar: o que mudou desde "antes" ([tipo, número, sentido]) ou null */
export const retrato = (g) => ({ b: g.buttons.map((b) => b.pressed || b.value > .6), a: [...g.axes] });
export function novidade(g, antes, soEixo = false) {
  if (!soEixo) for (let i = 0; i < g.buttons.length; i++) if ((g.buttons[i].pressed || g.buttons[i].value > .6) && !antes.b[i]) return ['b', i, 1];
  for (let i = 0; i < g.axes.length; i++) { const v = g.axes[i], z = antes.a[i] || 0; if (abs(z) > 1.05 || (!LINUX && g.mapping !== 'standard' && i === 9)) { if (!soEixo && abs(v) <= 1.05 && v !== 0 && abs(v - z) > .1) { const d = round((v + 1) * 3.5); if (d % 2 === 0) return ['c', i, d]; } continue; } if (abs(v - z) > .62) { if (abs(z) > .8) { if (!soEixo) return ['t', i, z < 0 ? 1 : -1]; } else return ['e', i, sign(v - z)]; } } return null;
}

// ---------------------------------------------------------------- vibrar
/** treme o controle em uso, ou o celular no toque: força do motor grande e do pequeno (0 a 1) e tempo em milissegundos */
export function treme(forte, fraco, ms) {
  if (!OPC.vibra) return; try { if (AP.modo === 'controle') { const g = pegaControle(), v = g && (g.vibrationActuator || (g.hapticActuators && g.hapticActuators[0])); if (!v) return; const p = v.playEffect ? v.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: min(1, forte), weakMagnitude: min(1, fraco) }) : v.pulse && v.pulse(min(1, max(forte, fraco)), ms); if (p && p.catch) p.catch(() => {}); } else if (AP.modo === 'toque' && navigator.vibrate) navigator.vibrate(round(min(ms, 260) * min(1, max(forte, fraco)))); } catch (e) {}
}
