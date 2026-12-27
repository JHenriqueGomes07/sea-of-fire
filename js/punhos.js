// O corpo a corpo do pirata: soco, chute, empurrão, defesa (e a aparada no tempo certo), esquiva e o olho preso em quem luta com ele.
// Quem pode apanhar se apresenta em ADVERS (luta.js). Quem bate no pirata pergunta a recebe() o que foi feito do golpe.
import { THREE, U, V3 } from './nucleo.js';
import { POSE, gira, osso, braco, punho } from './pirata.js';
import { ESP } from './armas.js';
import { JOG, CAM, ENT, age, paraAcao } from './jogador.js';
import { PT as PISTOLA } from './pistola.js';
import { GOLPES, ENCARA, MAOS, aviso } from './acoes.js';
import { bateAco, laminaMinha, contato, riscoMeu, atualizaAco, segura, devagar } from './aco.js';
import { machuca, VIDA } from './feras.js';
import { solta, FUMACA } from './particulas.js';
import { feito } from './perfil.js';
import { toca } from './som.js';
import { treme } from './aparelho.js';
const J = JOG, { sin, cos, min, max, abs, hypot, atan2, random, exp } = Math, cl = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, volta = (a) => atan2(sin(a), cos(a)), sorte = (a, b) => a + random() * (b - a), _a = V3(), _b = V3(), _c = V3(), _d = V3(), _p = V3();

/** ergue: os punhos foram erguidos de propósito (tecla 3); quente: segundos que a briga ainda dura; def: a guarda está levantada, há tD segundos; folego: quanto a guarda ainda aguenta; tonto: sem poder agir */
export const CORPO = { ergue: false, quente: 0, def: false, tD: 9, folego: 1, tonto: 0, combo: 0, tc: 0, fila: '', inv: 0, tEsq: 0, coice: 0, wP: 0, wS: 0, wD: 0, alvo: null, perto: null, /** chamado quando o pirata cairia numa briga; true: a briga cuida disso */ caiu: null, forca: () => 1 };
/** listas de quem pode levar um golpe: cada função devolve [{p, raio, hostil, armado, leva(h) → 'pegou' | 'guarda' | 'aparou' | 'esquiva' | 'choque' | ''}] */
export const ADVERS = [];
const C = CORPO, rumo = (p) => atan2(p.x - J.p.x, p.z - J.p.z), longe = (p) => hypot(p.x - J.p.x, p.z - J.p.z), solo = () => J.modo === 'chao' && J.noChao;
export const brigando = () => C.quente > 0 || C.ergue || !!C.alvo;
export const esquenta = (s = 6) => { C.quente = max(C.quente, s); };
/** quando cada golpe acerta (s), até onde vai o movimento, o alcance e a força */
const G = { soco1: { r: 1.28, bate: .25, ate: .60, alc: 1.22, f: 1 }, soco2: { r: 1.24, bate: .37, ate: .82, alc: 1.26, f: 1.35 }, chute: { r: 1.22, bate: .43, ate: 1.02, alc: 1.42, f: 1.7 }, empurra: { r: 1, bate: .23, ate: .62, alc: 1.20, f: 0 } };
export const BATE = { golpeA: .25, golpeB: .26, golpeC: .68, soco1: .25, soco2: .37, chute: .43, empurra: .23 };

// ---------------------------------------------------------------- escolher em quem
const querDir = () => { if (hypot(ENT.x, ENT.y) > .25) { const c = CAM.yaw; return atan2(sin(c) * ENT.y - cos(c) * ENT.x, cos(c) * ENT.y + sin(c) * ENT.x); } return J.foco ? rumo(J.foco) : CAM.vista < 3 ? CAM.yaw : J.yaw; };
function acha(alc, abre, dir, qual) { let m = null, v = 1e9; for (const f of ADVERS) for (const a of f()) { if (abs(a.p.y - J.p.y) > 1.3 || (qual && !qual(a))) continue; const d = longe(a.p); if (d > alc) continue; const g = abs(volta(rumo(a.p) - dir)); if (g > abre && !(d < .55 && g < 2)) continue; const q = d + g * .8 - (a.hostil ? .9 : 0); if (q < v) { v = q; m = a; } } return m; }
/** um inimigo de verdade por perto (esqueleto, Capitão, alguém com espada): de mãos vazias, o botão de atacar saca a arma */
const armadoPerto = () => ENCARA.some((f) => { if (f.gente) return false; const q = f(); return q && longe(q) < 7 && abs(q.y - J.p.y) < 2; }) || !!acha(6, 9, 0, (a) => a.hostil && a.armado);

// ---------------------------------------------------------------- bater
function golpe(nome, tipo) {
  const g = G[nome], al = acha(2.9, 1.5, querDir()); let soou = false, bateu = false; C.tc = 1.5; C.fila = ''; C.quente = max(C.quente, al ? 5 : 3); if (al) { const d = longe(al.p), k = min(4.6, max(0, d - (tipo === 'chute' ? 1.1 : .92)) * 7.5), a = rumo(al.p); J.v.x += sin(a) * k; J.v.z += cos(a) * k; }
  age(nome === 'empurra' ? 'luta' : nome, { golpe: true, corpo: nome, trava: true, ritmo: g.r, entra: .07, sai: .16, ate: g.ate, quadro: (t) => {
    if (al && !bateu) J.yaw += volta(rumo(al.p) - J.yaw) * .26; else if (!bateu && t < .1) J.yaw += volta(querDir() - J.yaw) * .2; if (!soou && t > g.bate - .10) { soou = true; toca('luta', 'vento', { p: J.p, ref: 6, v: tipo === 'chute' ? 1.1 : .8 }); if (random() < .4) toca('luta', 'forca', { p: J.p, ref: 6, v: .55, t: sorte(.94, 1.04) }); }
    if (!bateu && t >= g.bate) { bateu = true; acerta(nome, tipo, g, al); } }, fim: segue });
}
const segue = () => { const f = C.fila; C.fila = ''; if (f && solo() && !C.tonto) f === 'soco' ? soca() : empurra(); };
function acerta(nome, tipo, g, al) {
  const a = al && longe(al.p) < g.alc + (al.raio || .28) ? al : acha(g.alc + .28, .8, J.yaw); if (!a) { treme(.1, .25, 50); return; } const d = longe(a.p) || .01, sx = (a.p.x - J.p.x) / d, sz = (a.p.z - J.p.z) / d, y = J.p.y + (tipo === 'chute' ? .98 : tipo === 'empurra' ? 1.25 : 1.42);
  const r = a.leva({ tipo, nome, forca: g.f * C.forca(), sx, sz, de: J.p, ponto: V3(J.p.x + sx * max(.3, d - .22), y, J.p.z + sz * max(.3, d - .22)), minha: true }); if (r === 'pegou') { feito('socos'); segura(tipo === 'empurra' ? 0 : .035 + .022 * g.f); CAM.tremor = max(CAM.tremor, .14 + .10 * g.f); treme(.45 + .2 * g.f, .5, 90 + 30 * g.f); C.quente = max(C.quente, 7); } else if (r) { treme(.35, .5, 70); if (r === 'aparou') abre(.75, a.p); }
}
/** o botão de atacar com as mãos vazias. true: foi um soco; false: é hora de sacar a arma */
export function soca() {
  if (!solo() || PISTOLA.quer || ESP.mao) return false; if (!C.ergue && armadoPerto()) return false; if (C.tonto > 0) return true; const A = J.acao; if (A) { if (A.corpo) { if (A.t > BATE[A.corpo] * .55) C.fila = 'soco'; } else if (!A.golpe && !A.leva) { paraAcao(); C.fila = 'soco'; C.tFila = .3; } return true; }
  C.def = false; const n = C.tc > 0 ? C.combo % 3 : 0; C.combo = n + 1; golpe(['soco1', 'soco2', 'chute'][n], n < 2 ? 'soco' : 'chute'); return true;
}
/** empurrar com as duas mãos; com a espada na mão, um chute. Desmonta a guarda de quem está se defendendo */
export function empurra() {
  if (!solo() || PISTOLA.quer || C.tonto > 0) return; const A = J.acao; if (A) { if (A.corpo ? A.t > BATE[A.corpo] * .55 : A.golpe && A.t > BATE[A.nome]) C.fila = 'empurra'; else if (!A.golpe && !A.leva && !A.corpo) { paraAcao(); C.fila = 'empurra'; C.tFila = .3; } if (!(A.golpe && !A.corpo && A.t > BATE[A.nome])) return; J.acao = null; C.fila = ''; } C.def = false; if (ESP.mao) golpe('chute', 'chute'); else golpe('empurra', 'empurra');
}
/** as mãos abrem e ele perde um instante: golpe aparado, guarda quebrada */
let des = null; /* perdeu o equilíbrio: {t, T} */ const desaba = (T) => { des = { t: 0, T }; };
function abre(t, p) { desaba(min(t, .9)); C.tonto = max(C.tonto, t); C.def = false; C.fila = ''; const a = rumo(p); J.v.x -= sin(a) * 2.6; J.v.z -= cos(a) * 2.6; age('levaPeito', { trava: true, leva: true, ritmo: .62, entra: .05, sai: .2 }); }

// ---------------------------------------------------------------- esquivar
function esquiva() {
  if (C.tEsq > 0 || C.tonto > 0 || !solo()) return; const m = hypot(ENT.x, ENT.y), c = CAM.yaw; let ux = -sin(J.yaw), uz = -cos(J.yaw); if (m > .25) { ux = sin(c) * ENT.y - cos(c) * ENT.x; uz = cos(c) * ENT.y + sin(c) * ENT.x; const l = hypot(ux, uz) || 1; ux /= l; uz /= l; }
  const a = volta(atan2(ux, uz) - J.yaw), nome = abs(a) > 2.1 ? 'esquivaT' : a > 0 ? 'esquivaE' : 'esquivaD'; C.tEsq = .72; C.inv = .40; C.fila = ''; C.folego = min(1, C.folego + .05); toca('luta', 'vento', { p: J.p, ref: 6, v: .8, t: .8 }); toca('passos', 'areia', { p: J.p, ref: 6, v: .6 }); C.quente = max(C.quente, 3); let ta = 0;
  age(nome, { trava: true, esq: true, ritmo: 1.55, entra: .05, sai: .22, ate: .86, quadro: (t, dt) => { ta += dt; const k = 5.4 * (1 - ss(.10, .34, ta)); if (k > .05) { J.v.x = ux * k; J.v.z = uz * k; } } });
}

// ---------------------------------------------------------------- receber um golpe
/** ponto onde a lâmina dele encontra a minha */
function ondeBate(h) { if (h.lamina && laminaMinha(_a, _b)) { const d = contato(_a, _b, h.lamina[0], h.lamina[1], _p); if (d < .5 && abs(_p.y - J.p.y - 1.2) < .75) return _p; } return _p.set((h.p.x + J.p.x) / 2, J.p.y + 1.32, (h.p.z + J.p.z) / 2); }
/**
 * Alguém acertaria o pirata agora. h: {p: onde ele está, tipo: 'corte' | 'soco' | 'chute' | 'empurra' | 'pesado', arma, lamina: [cabo, ponta]}
 * '' o golpe pegou · 'esquiva' · 'aparou' (na hora certa: quem bateu fica aberto) · 'guarda' · 'quebrou' (a guarda cedeu) · 'choque' (os dois bateram juntos)
 */
export function recebe(h) {
  C.quente = max(C.quente, 7); if (C.inv > 0) { toca('luta', 'vento', { p: J.p, ref: 6, v: 1 }); if (C.inv > .16) devagar(.22, .45); return 'esquiva'; }
  const de = abs(volta(rumo(h.p) - J.yaw)), A = J.acao, a = rumo(h.p), d = { x: -sin(a), z: -cos(a) }, aco = h.arma && ESP.mao;
  if (A && A.golpe && de < 1.25 && (h.arma ? ESP.mao && !A.corpo : A.corpo && A.corpo !== 'empurra') && A.t > BATE[A.nome] - .17 && A.t < BATE[A.nome] + .12) { if (aco) bateAco(ondeBate(h), 1.25, null); else pele(ondeBate(h), .8); recua(a, 2.4); A.sai = .2; A.T = min(A.T, A.t + .22); return 'choque'; }
  if (!(C.def && C.wD > .30 && de < 1.3)) return ''; if (h.tipo === 'chute' || h.tipo === 'empurra') { C.folego = max(0, C.folego - .25); abre(.85, h.p); return 'quebrou'; }
  if (h.arma && !ESP.mao) { recua(a, 2.2); C.coice = 1; return ''; } if (C.tD < .27 && h.tipo !== 'pesado') { if (aco) { bateAco(ondeBate(h), 1.4, d); toca('luta', 'desliza', { p: J.p, ref: 8, v: .7, atraso: .06 }); } else pele(ondeBate(h), .7); devagar(.34, .38); C.coice = .5; C.folego = min(1, C.folego + .25); feito('aparadas'); return 'aparou'; }
  C.folego -= h.tipo === 'pesado' ? .5 : h.arma ? .27 : .20; C.tR = 0; if (aco) bateAco(ondeBate(h), h.tipo === 'pesado' ? 1.1 : .75, d); else pele(ondeBate(h), .6); if (C.folego <= 0) { C.folego = 0; abre(1.05, h.p); aviso('A guarda cedeu! Afaste-se e recupere o fôlego.'); return 'quebrou'; } C.coice = 1; recua(a, 1.5); return 'guarda';
}
const recua = (a, k) => { J.v.x -= sin(a) * k; J.v.z -= cos(a) * k; };
/** braço contra braço, ou o punho no corpo: um baque e um bafo de poeira da roupa */
export function pele(p, v = 1, som = 'soco') { p = p.clone(); toca('luta', som, { p, ref: 9, v: .9 * v, t: sorte(.93, 1.07) }); for (let i = 0; i < 4; i++) solta(FUMACA, p.x, p.y, p.z, sorte(-.8, .8), sorte(-.2, .7), sorte(-.8, .8), sorte(.3, .55), .03, { cresce: .32, grav: 0, ar: 3, op: .13 }); }
/** o golpe pegou: dói, empurra e corta o que ele ia fazer. q: quanto tira da vida */
export function apanha(q, p, tipo = 'soco') {
  const a = rumo(p); C.fila = ''; C.quente = max(C.quente, 9); C.combo = 0; _p.set(J.p.x + sin(a) * .22, J.p.y + 1.4, J.p.z + cos(a) * .22); if (tipo === 'corte') { toca('acoes', 'golpe', { p: J.p, ref: 6, v: .9, t: .8 }); toca('luta', 'lamina', { p: J.p, ref: 7, v: .8 }); } else pele(_p, 1.15, tipo === 'chute' ? 'chute' : 'soco'); toca('luta', 'dor', { p: J.p, ref: 6, v: .9, atraso: .04 }); segura(.05); treme(1, .8, 160);
  if (VIDA.v - q <= .012 && C.caiu && C.caiu(p)) return 'caiu'; machuca(q, -sin(a) * .45, -cos(a) * .45, true, true); if (tipo === 'chute') recua(a, 2); C.def = false; C.tonto = max(C.tonto, .22); age(tipo === 'corte' || random() < .45 ? 'levaPeito' : 'levaCabeca', { trava: true, leva: true, ritmo: 1.05, entra: .04, sai: .16 }); return 'pegou';
}

/** levou um empurrão: tropeça para trás, sem se machucar */
export function empurrado(p, k = 1) { const a = rumo(p); C.fila = ''; C.quente = max(C.quente, 5); C.def = false; pele(_p.set(J.p.x + sin(a) * .22, J.p.y + 1.3, J.p.z + cos(a) * .22), .5); recua(a, 5.2 * k); C.tonto = max(C.tonto, .45); CAM.tremor = max(CAM.tremor, .4); treme(.6, .4, 120); desaba(.85); age('tras', { trava: true, leva: true, ritmo: 1.6, entra: .06, sai: .25, ate: .95 }); }

// ---------------------------------------------------------------- a cada quadro
export function atualizaPunhos(dt) {
  const chao_ = solo() && !J.sub, livre = chao_ && !PISTOLA.quer; for (const k of ['quente', 'tonto', 'inv', 'tEsq', 'tc']) C[k] = max(0, C[k] - dt); C.coice = max(0, C.coice - dt * 4.5); C.tR = (C.tR ?? 9) + dt; if (C.tFila > 0 && (C.tFila -= dt) <= 0) C.fila = ''; if (!livre || ESP.mao) C.ergue = false;
  let al = null, dm = 5.6, pt = null, dp = 1.7; for (const f of ADVERS) for (const a of f()) { const d = longe(a.p); if (abs(a.p.y - J.p.y) > 1.6) continue; if (a.hostil) { const q = d - (a === C.alvo ? 1.1 : 0); if (q < dm) { dm = q; al = a; } } if (d < dp) { dp = d; pt = a; } } C.alvo = al; C.perto = pt; if (al) C.quente = max(C.quente, 2);
  if (C.fila && C.tFila > 0 && !J.acao) { C.tFila = 0; segue(); }
  if (ENT.empurra) { ENT.empurra = false; empurra(); }
  if (ENT.pula && chao_ && (C.def || (J.foco && C.quente > 0))) { ENT.pula = false; esquiva(); }
  // a guarda: vale enquanto o botão está apertado
  const quer = ENT.defende && livre && !(C.tonto > 0) && !(J.acao && J.acao.esq); if (quer && !C.def) { const A = J.acao; if (!A || !A.golpe || A.t < BATE[A.nome] * .5 || A.t > BATE[A.nome] + .06) { if (A) { A.sai = .12; paraAcao(); } C.def = true; C.tD = 0; C.fila = ''; toca('luta', ESP.mao ? 'lamina' : 'vento', { p: J.p, ref: 5, v: .35, t: 1.2 }); } } else if (!quer) C.def = false; if (C.def) { C.tD += dt; C.quente = max(C.quente, 1.2); } if (C.tR > 1.1) C.folego = min(1, C.folego + dt * (C.def ? .10 : .34)); J.guarda = C.wD;
  // o olho fica em quem luta com ele (ou no inimigo mais perto, com a guarda erguida)
  let olho = al && !ENT.corre && livre ? al.p : null; if (!olho && C.def) { let d = 5; for (const f of ENCARA) { const q = f(); if (q && longe(q) < d && abs(q.y - J.p.y) < 1.8) { d = longe(q); olho = q; } } if (!olho && pt) olho = pt.p; } J.foco = olho;
}
/** depois do corpo pronto: o risco da lâmina, as faíscas e o clarão */
export function depoisPunhos(dt) { const A = J.acao, k = A && A.golpe && ESP.mao && !A.corpo ? A.t - BATE[A.nome] : 9; riscoMeu(dt, k > -.13 && k < .15 && CAM.vista !== 1); atualizaAco(dt); }

// ---------------------------------------------------------------- o corpo: punhos no peito, espada pronta, guarda erguida
const sua = (a, b, k, dt) => a + (b - a) * (1 - exp(-dt * k));
JOG.poseBase = (dt) => {
  const ok = J.modo === 'chao' && J.noChao && !PISTOLA.quer, pun = ok && !ESP.mao && (C.ergue || C.quente > 0 && (C.def || !!C.alvo || C.quente > 2 || !!J.acao)), esp = ok && ESP.mao && (C.quente > 0 || !!J.foco); C.wP = sua(C.wP, pun ? 1 : 0, pun ? 11 : 5, dt); C.wS = sua(C.wS, esp ? 1 : 0, 6, dt); C.wD = sua(C.wD, C.def ? 1 : 0, C.def ? 24 : 11, dt);
  const t = U.uT.value, q = 1 - cl(J.velo / 1.1, 0, 1), anda = cl(1.6 - J.velo / 3.6, 0, 1); for (const [w, nome] of [[C.wP, 'luta'], [C.wS, 'sabreP']]) if (w > .01) { if (q > .01) POSE.cobre(nome, t, w * q, null, true); POSE.cobre(nome, t, w * (nome === 'luta' ? .35 + .65 * anda : .9 * anda), 'cima', true); } if (C.wP > .05) for (const l of 'lr') POSE.dedos(C.wP * .96, { thumb: .8, index: 1, middle: 1, ring: 1, pinky: 1 }, l);
  if (C.wD > .01) { if (ESP.mao) POSE.cobre('defesa', .30 + .035 * sin(t * 2.3), C.wD, 'cima', false); else POSE.cobre('soco1', .045 + .02 * sin(t * 2.1), C.wD, 'cima', false); const k = C.coice * C.coice; if (k > .01) { gira(osso('spine_01'), 1, 0, 0, -.13 * k); gira(osso('spine_03'), 1, 0, 0, -.12 * k); gira(osso('neck_01'), 1, 0, 0, .10 * k); } }
  if (des) { des.t += dt; const k = des.t / des.T; if (k >= 1 || !ok) des = null; else { const w = ss(0, .10, k) * (1 - ss(.66, 1, k)), vai = ss(0, .10, k) * (1 - ss(.24, .56, k)), vo = ss(.36, .60, k) * (1 - ss(.70, 1, k)), a = k * 9.5, l = -.62 * vai + .34 * vo; for (const [n, q] of [['spine_01', .34], ['spine_02', .36], ['spine_03', .30]]) gira(osso(n), 1, 0, 0, l * q); gira(osso('upperarm_l'), 0, 0, 1, (.95 + .40 * sin(a)) * w); gira(osso('upperarm_l'), 1, 0, 0, -.55 * cos(a) * w); gira(osso('upperarm_r'), 0, 0, 1, -(.80 + .40 * sin(a + 1.4)) * w); gira(osso('upperarm_r'), 1, 0, 0, -.55 * cos(a + 1.4) * w); gira(osso('head'), 1, 0, 0, .34 * vai - .12 * vo); } }
  const A = J.acao; if (A && A.nome === 'golpeB') gira(osso('upperarm_r'), 1, 0, 0, -.55 * ss(.14, .24, A.t) * (1 - ss(.27, .36, A.t))); if (A && A.corpo === 'empurra') { const k = ss(.02, .13, A.t) * (1 - ss(.13, .22, A.t)), f = ss(.13, .23, A.t) * (1 - ss(.36, .58, A.t)); gira(osso('spine_01'), 1, 0, 0, .20 * f - .08 * k); gira(osso('spine_02'), 1, 0, 0, .10 * f - .05 * k); }
};
let mao = null; const maosAntes = JOG.maos;
JOG.maos = (dt) => {
  if (maosAntes) maosAntes(dt); const A = J.acao; if (!A || A.corpo !== 'empurra') return; if (!mao) { mao = {}; const m = new THREE.Matrix4(), q0 = new THREE.Quaternion(); for (const l of 'lr') { const n = _c.set(l === 'l' ? .10 : -.10, .16, 1).normalize().multiplyScalar(l === 'r' ? 1 : -1).clone(), z = _d.set(l === 'l' ? .22 : -.22, .95, .12); z.addScaledVector(n, -z.dot(n)).normalize(); const y = V3().crossVectors(z, n); mao[l] = new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(n, y, z)).multiply(q0.setFromRotationMatrix(punho(l)).invert()); } }
  const t = A.t, w = ss(0, .08, t) * (1 - ss(.42, .60, t)), k = ss(.12, .23, t) * (1 - ss(.34, .52, t)); if (w < .01) return; for (const [l, s] of [['l', 1], ['r', -1]]) { const m = mao[l]; braco(l, s * (.17 - .03 * k), 1.20 + .09 * k, .20 + .40 * k, s * .8, -.75, -.25, [m.x, m.y, m.z, m.w], w); }
};

// ---------------------------------------------------------------- a espada também acerta quem se apresentou
GOLPES.push(() => { const a = acha(1.75, .95, J.yaw); if (!a) return false; const d = longe(a.p) || .01, sx = (a.p.x - J.p.x) / d, sz = (a.p.z - J.p.z) / d, A = J.acao; C.quente = max(C.quente, 7); const r = a.leva({ tipo: 'corte', nome: A ? A.nome : 'golpeA', forca: (A && A.nome === 'golpeC' ? 2.1 : 1.35) * C.forca(), sx, sz, de: J.p, ponto: V3(J.p.x + sx * (d - .25), J.p.y + 1.25, J.p.z + sz * (d - .25)), minha: true }); if (r === 'pegou') segura(.055); else if (A && (r === 'guarda' || r === 'choque')) { A.sai = .18; A.T = min(A.T, A.t + .13); A.ritmo = .6; ESP.fila = r === 'guarda' && ESP.fila; if (r === 'choque') recua(rumo(a.p), 2.2); } else if (r === 'aparou') abre(.95, a.p); return !!r && r !== 'esquiva'; });
{ const f = () => { const a = acha(2.8, 1.9, J.yaw, (q) => q.hostil); return a ? a.p : null; }; f.gente = true; ENCARA.push(f); }
MAOS.soca = soca; MAOS.briga = brigando; MAOS.quadro = atualizaPunhos; MAOS.solta = () => soltaPunhos(); MAOS.punhos = () => { if (!solo() || ESP.mao || PISTOLA.quer) return; C.ergue = !(C.ergue || C.wP > .5); C.quente = 0; toca('passos', 'pano', { p: J.p, ref: 5, v: .5 }); };
/** esquece a briga (viagem, cena, conversa) */
export function soltaPunhos() { Object.assign(C, { ergue: false, quente: 0, def: false, fila: '', tonto: 0, inv: 0, combo: 0, alvo: null, folego: 1 }); J.foco = null; }
