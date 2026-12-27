// A pistola de pederneira na mão: sacar da faixa, mirar, atirar, recarregar e guardar. Em primeira pessoa, também ergue o sabre para ele aparecer.
import { THREE, U, V3, Q, camera } from './nucleo.js';
import { treme } from './aparelho.js';
import { PIR, POSE, osso, braco, punho, G, P } from './pirata.js';
import { PIST, ESP, poePistola } from './armas.js';
import { JOG, CAM, vistaAgora } from './jogador.js';
import { TIROS, LUZ, ENCARA, MIRAS } from './acoes.js';
import { raio } from './fisica.js';
import { chao } from './mundo.js';
import { alturaMar } from './agua.js';
import { solta, respingo, FUMACA, FAISCA, AREIA } from './particulas.js';
import { luz } from './luzes.js';
import { feito } from './perfil.js';
import { barulho } from './andar.js';
const toca = (...a) => JOG.toca && JOG.toca(...a); // o som chega por aqui para as partes do jogo não se esperarem em círculo
const { sin, cos, min, max, abs, PI, hypot, exp, random } = Math, cl = (v, a, b) => min(b, max(a, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, QT = () => new THREE.Quaternion();
/** mao: ela está na mão; quer: a pessoa pediu; s: 0 na faixa, 1 mirando; carga: 1 pronta; rec: coice; rl: recarga de 0 a 1; ponto: onde a mira cai; alvo: inimigo na mira */
export const PT = { mao: false, quer: false, s: 0, carga: 1, rec: 0, rl: 0, baixa: 0, fogo: 0, ponto: V3(), alvo: null, n: null, t: 60, tq: 0 };
const ALC = 90, TROCA_S = .42, T_REC = 2.3, OL = V3(), DI = V3(), _a = V3(), _b = V3(), _c = V3(), _x = V3(), _y = V3(), _z = V3(), _m = new THREE.Matrix4(), _q = QT(), _i = QT(), qA = QT(), qF = QT(), qR = QT(), wA = V3(), wF = V3(), wR = V3();
let K = null; const hq = (i, o) => o.set(G[i * 4], G[i * 4 + 1], G[i * 4 + 2], G[i * 4 + 3]), hp = (i, o) => o.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), hh = (i, o) => o.set(PIR.H[i * 3], PIR.H[i * 3 + 1], PIR.H[i * 3 + 2]);
/** medidas que não mudam: do punho para a pistola, da cintura para a pistola guardada, do punho para a lâmina */
function medidas() {
  if (K) return K; if (!PIST.g || !P) return null; const s = V3(); K = { mr: osso('hand_r'), or: osso('upperarm_r'), sp: osso('spine_01'), qN: QT(), pN: V3(), qS: QT(), pS: V3(), qP: QT() };
  PIST.naMao.decompose(K.pN, K.qN, s); K.pN.sub(hh(K.mr, _a)); PIST.naFaixa.decompose(K.pS, K.qS, s); K.pS.sub(hh(K.sp, _a)); punho('r').decompose(_a, K.qP, s); K.pP = _a.clone().sub(hh(K.mr, _b)); K.iN = K.qN.clone().invert(); K.iP = K.qP.clone().invert(); const qL = QT(); punho('l').decompose(_a, qL, s); K.pL = _a.clone().sub(hh(osso('hand_l'), _b)); K.iL = qL.invert(); return K;
}
/** cano virado para z, com o lado de cima para y (no espaço do pirata) */
const base = (z, y, o) => { _z.copy(z).normalize(); _y.copy(y).addScaledVector(_z, -y.dot(_z)).normalize(); _x.crossVectors(_y, _z); return o.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };

// ---------------------------------------------------------------- para onde ele aponta
/** de onde sai o olhar e para que lado: do olho (1ª), da câmera (3ª) ou do rosto dele (2ª, de frente) */
export function olhar(o, d) { const C = CAM, cp = cos(C.pitch); d.set(sin(C.yaw) * cp, -sin(C.pitch), cos(C.yaw) * cp); if (vistaAgora() > 3 && !C.alvo) return deCima(o, d); if (C.vista === 2) { o.set(JOG.p.x, JOG.p.y + 1.5, JOG.p.z); return; } o.copy(camera.position); if (C.vista !== 1) o.addScaledVector(d, max(0, _c.copy(JOG.p).sub(o).setY(0).dot(d)) + .45); }
/** visto de cima não há mira no meio da tela: o tiro sai do peito, para a frente, e procura a altura do inimigo que estiver naquela direção */
function deCima(o, d) {
  const J = JOG, s = sin(CAM.yaw), c = cos(CAM.yaw); o.set(J.p.x + s * .3, J.p.y + 1.42, J.p.z + c * .3); d.set(s, -.02, c); let m = .22; for (const L of [ENCARA, MIRAS]) for (const f of L) { const q = f(); if (!q) continue; const x = q.x - o.x, z = q.z - o.z, l = hypot(x, z); if (l < .6 || l > 60) continue; const a = abs(Math.atan2(x * c - z * s, x * s + z * c)); if (a < m) { m = a; d.set(x, q.y + (L === ENCARA ? 1.15 : 0) - o.y, z).normalize(); } }
}
function procura() {
  olhar(OL, DI); let t = ALC, n = null, alvo = null, onde = ''; const h = raio(OL, DI, ALC); if (h) { t = h.d; n = h.n; onde = 'duro'; }
  let a = 0; for (let d = .5; d < t; d += .5 + d * .05) { const x = OL.x + DI.x * d, z = OL.z + DI.z * d, y = OL.y + DI.y * d; if (y < chao(x, z)) { t = (a + d) / 2; onde = 'chao'; n = null; break; } a = d; }
  if (DI.y < -.01) { const w = alturaMar(OL.x, OL.z), d = (OL.y - w) / -DI.y; if (d > 0 && d < t) { t = d; onde = 'agua'; n = null; } }
  for (const f of TIROS) { const q = f(OL, DI, t); if (q && q.t < t) { t = q.t; alvo = q; onde = 'alvo'; } } PT.ponto.copy(OL).addScaledVector(DI, t); PT.alvo = alvo; PT.n = n; PT.t = t; PT.onde = onde;
}

// ---------------------------------------------------------------- pedidos
export function sacaPistola() { if (PT.quer || !medidas()) return; PT.quer = true; toca('passos', 'pano', { p: JOG.p, ref: 6, v: .6 }); if (!PT.carga && !PT.rl) PT.rl = .001; }
export function guardaPistola(ja) { PT.quer = false; if (ja) { PT.s = PT.rl = PT.rec = PT.baixa = 0; if (PT.mao) { PT.mao = false; poePistola(false); } PIST.vareta && PIST.vareta.position.set(0, 0, 0); JOG.mira = 0; } }
export function recarrega() { if (PT.quer && PT.s > .9 && !PT.carga && !PT.rl) PT.rl = .001; }
export function atira() {
  if (!PT.quer || PT.s < .86 || PT.rl) return; if (!PT.carga) { recarrega(); return; } if (PT.baixa > .5) { PT.tq = .35; PT.espera = .22; return; } procura(); feito('pistola'); barulho(JOG.p, 48);
  PT.carga = 0; PT.rec = 1; PT.fogo = 1; PT.recSo = .55; treme(.85, .6, 170); PIST.cao.rotation.x = 0; const b = boca(_a), d = _b.subVectors(PT.ponto, b).normalize(), v = JOG.v, leve = Q.nome === 'leve';
  const op = CAM.vista === 1 ? .34 : .50; for (let i = 0; i < (leve ? 14 : 30); i++) { const k = random(); solta(FUMACA, b.x + d.x * k * .4, b.y + d.y * k * .4, b.z + d.z * k * .4, d.x * (1 + k * 6.5) + (random() - .5) * .8 + v.x, d.y * (1 + k * 6.5) + random() * .5, d.z * (1 + k * 6.5) + (random() - .5) * .8 + v.z, 1.2 + random() * 1.8, .05 + random() * .12, { cresce: .50 + random() * .45, grav: -.2, ar: 2.6, op }); }
  for (let i = 0; i < 5; i++) solta(FAISCA, b.x + d.x * (.04 + i * .05), b.y + d.y * (.04 + i * .05), b.z + d.z * (.04 + i * .05), d.x * 2, d.y * 2, d.z * 2, .07 + random() * .03, .09 - i * .012, { cresce: .8, ar: 1 }); // a labareda na boca do cano
  { const c = _c.copy(PIST.PINO).applyMatrix4(PIST.g.matrix).applyMatrix4(PIR.g.matrixWorld); for (let i = 0; i < 5; i++) solta(i < 2 ? FAISCA : FUMACA, c.x, c.y + .02, c.z, (random() - .5) * .8 + v.x, .8 + random(), (random() - .5) * .8 + v.z, i < 2 ? .09 : .7, i < 2 ? .035 : .03, { cresce: .3, grav: -.3, ar: 2, op: op * .8 }); }
  for (let i = 0; i < 12; i++) solta(FAISCA, b.x, b.y, b.z, d.x * (5 + random() * 9) + (random() - .5) * 3, d.y * 7 + (random() - .3) * 3, d.z * (5 + random() * 9) + (random() - .5) * 3, .12 + random() * .22, .010 + random() * .014, { grav: 6, ar: 2 }); // e o clarão da caçoleta, ao lado do fecho
  toca('ossos', 'tiro', { p: b, ref: 26, v: 1, t: 1.06, longe: true }); CAM.tremor = max(CAM.tremor, .42); CAM.pitch -= .022; try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {}
  const p = PT.ponto; if (PT.alvo) { PT.alvo.faz(p.clone(), DI.clone()); PT.certo = .25; } else if (PT.onde === 'agua') { respingo(p.x, p.y, p.z, .3); toca('agua', 'respingo', { p, ref: 12, v: .5, t: 1.3, longe: true }); } else if (PT.onde) { const n = PT.n; for (let i = 0; i < 9; i++) solta(AREIA, p.x, p.y + .02, p.z, (n ? n.x * 2 : 0) + (random() - .5) * 1.6, (n ? n.y * 2 : 1.4) + random() * 1.6, (n ? n.z * 2 : 0) + (random() - .5) * 1.6, .5 + random() * .4, .02 + random() * .03, { cresce: .22, grav: 5, ar: 1.5, op: .6 }); toca('acoes', 'impacto', { p, ref: 12, v: .45, t: 1.7, longe: true }); }
}
/** a boca do cano, no mundo */
const boca = (o) => o.set(0, PIST.CANO[0], PIST.CANO[1]).applyMatrix4(PIST.g.matrix).applyMatrix4(PIR.g.matrixWorld);
let lz = null;

// ---------------------------------------------------------------- a cada quadro
/** antes do corpo: anda com o saque, a recarga e a mira */
export function atualizaPistola(dt) {
  if (!medidas()) return; if (!lz) { lz = luz({ p: V3(0, -50, 0), cor: [1, .60, .26], raio: 9, forca: () => PT.fogo * 26, trem: 0, brilho: 1.5 }); lz.lugar = null; } const J = JOG;
  const trava = J.acao && J.acao.trava, corre = J.velo > 4.6 && J.noChao; PT.tq = max(0, PT.tq - dt); PT.baixa += ((corre && !PT.tq && !PT.rl ? 1 : 0) - PT.baixa) * min(1, dt * 7); if (PT.espera > 0 && (PT.espera -= dt) <= 0 && PT.baixa < .5) atira();
  const a = PT.s; PT.s = cl(PT.s + (PT.quer ? dt : -dt) / (PT.quer ? .55 : .5), 0, 1); if (a < TROCA_S && PT.s >= TROCA_S && !PT.mao) { PT.mao = true; poePistola(true); PIST.cao.rotation.x = PT.carga ? -.8 : 0; } if (a >= TROCA_S && PT.s < TROCA_S && PT.mao) { PT.mao = false; poePistola(false); PIST.vareta.position.set(0, 0, 0); toca('passos', 'pano', { p: J.p, ref: 6, v: .5 }); }
  PT.rec = max(0, PT.rec - dt * 2.7); PT.fogo = max(0, PT.fogo - dt * 9); PT.certo = max(0, (PT.certo || 0) - dt); if (PT.recSo > 0 && (PT.recSo -= dt) <= 0) recarrega();
  if (PT.rl > 0) { const r = PT.rl; PT.rl += dt / T_REC; for (const [t, som, v] of [[.16, 'vareta', .7], [.32, 'soca', .8], [.46, 'soca', .8], [.64, 'vareta', .6], [.80, 'clique', .9]]) if (r < t && PT.rl >= t) toca('pirata', som, { p: J.p, ref: 6, v }); if (r < .80 && PT.rl >= .80) { PIST.cao.rotation.x = -.8; PT.carga = 1; } if (PT.rl >= 1) PT.rl = 0; }
  J.mira = PT.quer && PT.s > .5 && !trava ? 1 - PT.baixa : 0; if (PT.quer && PT.s > .4) procura(); else PT.alvo = null; if (PT.fogo > .02) boca(lz.p); else lz.p.y = -50;
}
/** os dedos fecham no cabo (antes de montar o corpo) */
export function dedosDaPistola() { if (PT.s > .15) POSE.dedos(ss(.15, .42, PT.s), { thumb: .55, index: .62, middle: .95, ring: 1, pinky: 1 }, 'r'); if (PT.rl > 0 && !LUZ.on) POSE.dedos(ss(.08, .16, PT.rl) * (1 - ss(.66, .78, PT.rl)), { thumb: .8, index: .92, middle: .95, ring: 1, pinky: 1 }, 'l'); }
/** um ponto a partir do olho (direita, cima, frente), no espaço do pirata; só na primeira pessoa */
function doOlho(d, a, f, o) { const s = sin(CAM.yaw), c = cos(CAM.yaw), cp = cos(CAM.pitch), sp = sin(CAM.pitch); _a.copy(CAM.olho).add(JOG.p); _a.x += s * .115 - c * d + s * sp * a + s * cp * f; _a.z += c * .115 + s * d + c * sp * a + c * cp * f; _a.y += cp * a - sp * f; return paraDentro(_a, o); }
/** uma direção da câmera (direita, cima, frente) no espaço do pirata */
function camEixo(r, u, t, o) { const s = sin(CAM.yaw), c = cos(CAM.yaw), cp = cos(CAM.pitch), sp = sin(CAM.pitch); return o.set(-c * r + s * sp * u + s * cp * t, cp * u - sp * t, s * r + c * sp * u + c * cp * t).applyQuaternion(_i.copy(PIR.g.quaternion).invert()); }
// jeitos da mão com o sabre, vistos do olho: lugar da mão, para onde aponta a lâmina e para onde vai o fio
const PARADO = [.215, -.235, .31, -.34, .84, .42, -.75, -.30, .58], mist = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const CORTES = { golpeA: { h: .16, k: [[.27, .05, .20, .62, .76, .02, -.72, -.55, .40], [.10, -.10, .35, -.12, .34, .93, -.80, -.58, .10], [-.10, -.26, .28, -.88, -.18, .40, -.35, -.80, -.45]] }, golpeB: { h: .22, k: [[-.08, -.10, .26, -.90, .22, .28, .35, -.15, .92], [.10, -.13, .35, .05, .18, .98, .98, -.12, .02], [.26, -.17, .30, .86, .02, .46, .46, -.16, -.86]] }, golpeC: { h: .62, k: [[.15, .12, .14, .10, .86, -.48, -.05, .48, .86], [.12, .02, .32, .02, .62, .78, -.05, -.78, .62], [.06, -.27, .34, -.04, -.42, .90, -.05, -.90, -.42]] } };
const paraDentro = (v, o) => o.copy(v).sub(PIR.g.position).applyQuaternion(_i.copy(PIR.g.quaternion).invert());
JOG.maos = (dt) => {
  if (!medidas()) return; const J = JOG, trava = J.acao && J.acao.trava; void dt;
  if (PT.s > .001 && J.modo === 'chao') {
    // guardada na faixa
    hq(K.sp, _q); wF.copy(K.pS).applyQuaternion(_q); hp(K.sp, _a); wF.add(_a); qF.copy(_q).multiply(K.qS); const deF = QT().copy(qF).multiply(K.iN); _a.copy(K.pN).applyQuaternion(deF); wF.sub(_a);
    // mirando: braço esticado do ombro até o ponto da mira
    paraDentro(_b.copy(OL).addScaledVector(DI, max(PT.t, 5)), _c); hp(K.or, _a); _c.sub(_a); _c.y -= .05; const d = _c.normalize().clone(), k = PT.rec * PT.rec; if (k > 0) d.addScaledVector(_b.set(0, 1, 0), .42 * k).normalize(); base(d, _b.set(-.10, 1, 0), qA); wA.copy(_a).addScaledVector(d, .465 - .085 * k); wA.y -= .035; wA.x += .035;
    if (CAM.vista === 1) { const v = J.velo, b = v > .3 ? min(1, v / 3) : 0, t = U.uT.value; doOlho(.115 + sin(t * 4.6) * .010 * b, -.128 + sin(t * 9.2) * .008 * b + sin(t * 1.5) * .003 + .03 * k, .315 - .075 * k, wA); }
    // recarregando: cano para cima, na altura do peito
    let q = qA, w = wA; if (PT.rl > 0) { const r = ss(0, .13, PT.rl) * (1 - ss(.86, 1, PT.rl)); base(_b.set(.34, .74, .52), _c.set(-.3, .5, -.7), qR); wR.set(-.10, 1.05 + .012 * sin(PT.rl * 60) * r, .30); hp(K.sp, _a); wR.y += _a.y - PIR.H[K.sp * 3 + 1]; if (CAM.vista === 1) doOlho(.075, -.31, .25, wR); qA.slerp(qR, r); wA.lerp(wR, r); }
    const v = ss(TROCA_S, .97, PT.s); if (v < 1) { q = qR.copy(qF).slerp(qA, v); w = wR.copy(wF).lerp(wA, v); w.z += .10 * sin(PI * v); }
    const peso = ss(0, TROCA_S * .85, PT.s) * (trava ? 0 : 1) * (1 - .92 * ss(0, 1, PT.baixa)); _q.copy(q).multiply(K.iN); if (peso > .01) braco('r', w.x, w.y, w.z, -.42, -.85, -.18, [_q.x, _q.y, _q.z, _q.w], peso);
    if (PT.rl > 0 && PT.mao && !LUZ.on) { // a vareta entra e sai do cano, empurrada pela mão esquerda
      const r = PT.rl, em = ss(.10, .18, r) * (1 - ss(.62, .70, r)), z = .175 - .115 * (.5 - .5 * cos(cl((r - .22) / .36, 0, 1) * 2 * PI * 2)); PIST.vareta.position.set(0, (PIST.CANO[0] - PIST.VARA[0]) * em, z * em); hq(K.mr, _q); const pp = _a.copy(K.pN).applyQuaternion(_q).add(hp(K.mr, _b)); _q.multiply(K.qN); _c.set(0, PIST.CANO[0], PIST.VARA[2] + z - .015).applyQuaternion(_q).add(pp); const ma = ss(.05, .16, r) * (1 - ss(.66, .80, r)), eixo = wF.set(0, 0, 1).applyQuaternion(_q); base(_b.set(-.80, -.25, .35).addScaledVector(eixo, -_b.dot(eixo)), eixo, qF); _q.copy(qF).multiply(K.iL); wA.copy(K.pL).applyQuaternion(_q); _c.sub(wA); braco('l', _c.x, _c.y, _c.z, .85, -.45, -.05, [_q.x, _q.y, _q.z, _q.w], ma); // a mão fecha na ponta da vareta
    } else if (PIST.vareta) PIST.vareta.position.set(0, 0, 0);
  }
  // sabre na primeira pessoa: erguido quando ele anda; nos golpes a mão passa na frente dos olhos
  const golpe = J.acao && J.acao.golpe ? J.acao : null, er = CAM.vista === 1 && ESP.mao && J.modo === 'chao' && (!J.acao || golpe) ? 1 : 0; ESP.ergue = (ESP.ergue || 0) + (er - (ESP.ergue || 0)) * min(1, dt * (er ? 9 : 16)); if (ESP.ergue > .01 && CAM.vista === 1) {
    const bal = J.velo > .3 ? sin(U.uT.value * 9.2) * .010 * min(1, J.velo / 3) : sin(U.uT.value * 1.6) * .004; let k = null; if (golpe) { const g = CORTES[golpe.nome] || CORTES.golpeA, t = golpe.t, h = g.h, a = ss(0, h * .55, t), c = ss(h * .55, h * 1.75, t), f = ss(h * 1.9, golpe.T - .02, t); k = c <= 0 ? mist(PARADO, g.k[0], a) : c < .5 ? mist(g.k[0], g.k[1], c * 2) : c < 1 || f <= 0 ? mist(g.k[1], g.k[2], c * 2 - 1) : mist(g.k[2], PARADO, f); } else k = PARADO;
    doOlho(k[0], k[1] + bal, k[2], wA); camEixo(k[3], k[4], k[5], _y).normalize(); camEixo(k[6], k[7], k[8], _z); _z.addScaledVector(_y, -_z.dot(_y)).normalize(); _x.crossVectors(_y, _z); qA.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); _q.copy(qA).multiply(K.iP); braco('r', wA.x, wA.y, wA.z, -.55, -.8, -.2, [_q.x, _q.y, _q.z, _q.w], ESP.ergue);
  }
};
