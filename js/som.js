// Som: mar, ondas no tempo certo, maré, vento, folhas, bichos, fogueira, navio, caverna, passos e ações.
// Os arquivos ficam em sons/ (feitos por ferramentas/sons.py). Nada aqui atrapalha o jogo: sem som, ele roda igual.
import { U, V3, Q, camera, arquivoSom, MAGRO } from './nucleo.js';
import { chao, mata, inclinacao, CASA, MAR, daqui, aberto, gruta, doce } from './mundo.js';
import { QUEDA, RIACHO, quedaDaqui } from './cachoeira.js';
import { VILA } from './vila.js';
import { HORA } from './ceu.js';
import { PRAIA, ruidoEm, alturaMar, MARE } from './agua.js';
import { JOG, CAM } from './jogador.js';
import { NAVIO } from './navio.js';
import { SALAS } from './salas.js';
import { GAIV } from './bichos.js';
import { VOZ } from './andar.js';
import { fogos } from './fogo.js';
import { CAIS } from './cenario.js';
import { UI } from './interface.js';
import { OPC } from './opcoes.js';
import { OBRA } from './obras.js';
import { LAVA } from './vulcao.js';
import { TEMPO, RED } from './clima.js';
import { CHUVA } from './chuva.js';

const { min, max, abs, hypot, sin, cos, exp, floor, random, PI } = Math, cl = (x, a, b) => min(b, max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mx = (a, b, t) => a + (b - a) * t;
const AC = window.AudioContext || window.webkitAudioContext, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, LEVE = Q.nome === 'leve', POUCO = MAGRO > 0;
export const SOM = { ctx: null, on: false, prova: null, vozes: 0, lacos: {}, folhas: {}, mundo: {}, conta: {} };
let ctx = null, IND = null, quer = false; const BUF = {}, VEIO = {};

// ---------------------------------------------------------------- carregar
/** folhas com muitos minutos de voz: ficam sempre fechadas */ const LONGA = /^(cidade|musicos|tormenta|bordo|gente\d)$/;
const NOMES = ['menu', 'mar', 'vento', 'assobio', 'folhas', 'fogo', 'noite', 'casco', 'caverna', 'cachoeira', 'riacho', 'proa', 'vela', 'fundo', 'passos', 'agua', 'ondas', 'navio', 'acoes', 'bichos', 'feras', 'taverna', 'sanfona', 'sereia', 'ossos', 'fauna', 'aves', 'criacao', 'gente', 'vozes', 'luta', 'chuva', 'garoa', 'telhado', 'vendaval', 'voragem', 'tufao', 'tormenta'];
const pegaIndice = () => (VEIO.indice = VEIO.indice || arquivoSom('indice.json').then((r) => r.json()).then((j) => { IND = j; if (quer) ligaSom(); }));
let dec = null; const abreMp3 = (a) => new Promise((ok, no) => { const p = dec.decodeAudioData(a, ok, no); if (p && p.catch) p.catch(no); });
// Com pouca memória (videogame, TV, celular simples), a folha fica fechada, do jeito que veio, e só o pedacinho que vai tocar é aberto na hora (leva poucos milésimos de segundo).
const CORTES = new Set(); let cheio = 0, nUso = 0;
/** onde começa cada quadro do MP3 e quanto tempo ele dura */
function quadrosMp3(b) {
  const T = [], K1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], K2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]; let o = b[0] === 73 && b[1] === 68 && b[2] === 51 ? 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127)) : 0, passo = 0;
  while (o + 4 <= b.length) { const v = b[o + 1] >> 3 & 3, k = b[o + 2] >> 4, s = b[o + 2] >> 2 & 3; if (b[o] !== 255 || (b[o + 1] & 224) !== 224 || v === 1 || (b[o + 1] >> 1 & 3) !== 1 || !k || k === 15 || s === 3) { o++; continue; } const m1 = v === 3, hz = [44100, 48000, 32000][s] / (m1 ? 1 : v === 2 ? 2 : 4); passo = (m1 ? 1152 : 576) / hz; T.push(o); o += floor((m1 ? 144 : 72) * (m1 ? K1 : K2)[k] * 1000 / hz) + (b[o + 2] >> 1 & 1); }
  T.push(o = min(o, b.length)); return { T, passo };
}
/** abre só de t0 a t1 (segundos; o quadro 0 é a etiqueta do arquivo e fica de fora) */
async function fatia(F, t0, t1) { const u = F.T.length - 1, a = cl(floor(t0 / F.passo) - 2, 1, u - 1), z = cl(floor(t1 / F.passo) + 3, a + 1, u); return { b: await abreMp3(F.mp3.slice(F.T[a], F.T[z]).buffer), de: (a - 1) * F.passo }; }
/** o pedacinho q da folha F; guarda os últimos que tocaram, até uns 5 MB */
function corta(F, q) {
  if (q.c) { q.c.uso = ++nUso; return q.c; } const t0 = q.ini + F.at, c = q.c = { b: null, de: 0, uso: ++nUso, n: 0, p: null };
  c.p = fatia(F, t0, t0 + q.dur + .06).then((r) => { c.b = r.b; c.de = t0 - r.de; c.n = r.b.length * 4; CORTES.add(q); cheio += c.n; while (cheio > 5e6 && CORTES.size > 1) { let v = null; for (const k of CORTES) if (k !== q && (!v || k.c.uso < v.c.uso)) v = k; CORTES.delete(v); cheio -= v.c.n; v.c = null; } return c; }, () => { q.c = null; return null; }); return c;
}
SOM.corta = corta; async function fecha(n, a) {
  const mp3 = new Uint8Array(a), F = { mp3, ...quadrosMp3(mp3), at: 0, g: {} }, c = await fatia(F, 0, .3), d = c.b.getChannelData(0), f = c.b.sampleRate; let i0 = 0, m = 0; for (let i = 0; i < f * .19; i++) if (abs(d[i]) > m) { m = abs(d[i]); i0 = i; } F.at = m > .1 ? i0 / f - .05 : 0;
  for (const [k, L] of Object.entries(IND.folhas[n])) F.g[k] = L.map(([ini, dur]) => ({ ini, dur, pico: .3 })); SOM.folhas[n] = F;
  if (n === 'ondas') (async () => { for (const k in F.g) for (const q of F.g[k]) { const t0 = q.ini + F.at, r = await fatia(F, t0, t0 + q.dur); q.pico = pico(r.b.getChannelData(0), r.b.sampleRate, t0 - r.de, q.dur); } })().catch(() => {});
}
/** a folha (ou o som contínuo) que falta é pedida na primeira vez que faria barulho */
const ESPERA = new Map(); function pede(n, grupo, o) {
  if (!IND || !(IND.folhas[n] || IND.lacos[n])) return; if (grupo) { const p = o.segue ? o.segue() : o.p; if (p && (o.v ?? 1) * ouve(p, o.ref).g < .004) return; ESPERA.set(n, { grupo, o, t: performance.now() }); } if (VEIO[n]) return;
  carregaSom([n]).then(() => { const q = ESPERA.get(n); ESPERA.delete(n); if (!SOM.folhas[n] && !BUF[n]) { setTimeout(() => { delete VEIO[n]; }, 15000); return; } if (q && performance.now() - q.t < 1200) toca(n, q.grupo, q.o); });
}
/** solta os sons contínuos que ninguém ouve há meio minuto */
let tPoda = 0; function poda(dt) { if ((tPoda += dt) < 5) return; tPoda = 0; for (const n in SOM.lacos) { const l = SOM.lacos[n]; if (!BUF[n] || l.src || l.quer > .002 || n === 'mar' || n === 'vento') { l.frio = 0; continue; } if ((l.frio = (l.frio || 0) + 5) > 30) { l.frio = 0; soltaSom(n); } } }
/** este som existe no jogo? */ export const temSom = (n) => !!(IND && (IND.folhas[n] || IND.lacos[n]));
/** a folha tem este grupo de sons? */ export const naFolha = (n, g) => !!(IND && IND.folhas[n] && IND.folhas[n][g]);
/** quantos segundos dura o som i do grupo g */ export const duracao = (n, g, i = 0) => (naFolha(n, g) && IND.folhas[n][g][i] ? IND.folhas[n][g][i][1] : 0);
const abre = (n) => (VEIO[n] = VEIO[n] || (async () => {
  try {
    const a = await (await arquivoSom(n + '.mp3')).arrayBuffer(); if ((POUCO || LONGA.test(n)) && IND.folhas[n]) { await fecha(n, a); return; } const b = await abreMp3(a); BUF[n] = b;
    if (IND.folhas[n]) { // um estalo no começo do arquivo mostra quanto este navegador atrasa o MP3
      const d = b.getChannelData(0), f = b.sampleRate; let i0 = 0, m = 0; for (let i = 0; i < f * .19; i++) if (abs(d[i]) > m) { m = abs(d[i]); i0 = i; } const at = m > .1 ? i0 / f - .05 : 0, g = {};
      for (const [k, L] of Object.entries(IND.folhas[n])) g[k] = L.map(([ini, dur]) => ({ ini: ini + at, dur, pico: n === 'ondas' ? pico(d, f, ini + at, dur) : 0 })); SOM.folhas[n] = { buf: b, g };
    }
  } catch (e) { /* sem este som */ }
})());
/** baixa e abre os sons; se algum faltar, o jogo segue sem ele */
export async function carregaSom(nomes = POUCO ? ['menu', 'mar', 'vento', 'passos', 'ondas', 'agua', 'navio', 'acoes'] : NOMES) {
  if (!AC || !OAC) return; try { await pegaIndice(); } catch (e) { VEIO.indice = null; return; }
  if (!dec) { try { dec = new OAC(1, 1, MAGRO > 1 ? 16000 : POUCO ? 22050 : LEVE ? 24000 : 44100); } catch (e) { dec = new OAC(1, 1, 44100); } } await Promise.all(nomes.map(abre));
}
/** esquece uma folha que não vai mais tocar (a música de uma cena, por exemplo) */
export function soltaSom(n) { const l = SOM.lacos[n]; if (l && l.src) { l.quer = 0; l.para(); } delete SOM.folhas[n]; delete BUF[n]; delete VEIO[n]; }
/** a música do duelo: toca (sem emenda) enquanto alguém a pedir a cada quadro */
let temaT = 0; export function temaDuelo() { temaT = .3; if (!VEIO.duelo) carregaSom(['duelo']).catch(() => {}); }
/** só o que a cabine do capitão usa: chega primeiro */
export const carregaSomMenu = () => carregaSom(['menu', 'mar', 'casco', 'sanfona', 'vento', 'pirata']);
/** em que instante a onda gravada fica mais forte */
function pico(d, f, ini, dur) { const h = floor(f * .05), n = floor(dur / .05); let m = 0, q = 0, s = 0; for (let i = 0; i < n; i++) { let e = 0, o = floor(ini * f) + i * h; for (let j = 0; j < h; j += 3) { const v = d[o + j] || 0; e += v * v; } s += (e - s) * .22; if (s > m) { m = s; q = i; } } return max(.2, q * .05 - .12); }

// ---------------------------------------------------------------- a mesa de som
let mestre, abafa, seco, baixo, eco, saida;
function monta() {
  ctx = SOM.ctx = SOM.prova || new AC({ latencyHint: 'interactive' }); const t = ctx.currentTime;
  saida = ctx.createDynamicsCompressor(); saida.threshold.value = -9; saida.knee.value = 8; saida.ratio.value = 6; saida.attack.value = .004; saida.release.value = .28; mestre = ctx.createGain(); mestre.gain.setValueAtTime(0, t); mestre.connect(saida); saida.connect(ctx.destination); SOM.saida = saida;
  abafa = ctx.createBiquadFilter(); abafa.type = 'lowpass'; abafa.frequency.value = 19000; abafa.Q.value = .4; abafa.connect(mestre); seco = ctx.createGain(); seco.connect(abafa); baixo = ctx.createGain(); baixo.connect(mestre);
  // eco da caverna: pedra molhada, uns dois segundos
  const conv = ctx.createConvolver(), f = ctx.sampleRate, n = floor(f * 2.1), ir = ctx.createBuffer(2, n, f); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const s = i / f, k = .08 + .72 * exp(-s * 2.6); l += ((random() * 2 - 1) - l) * k; d[i] = l * exp(-s * 2.9) * (s < .012 ? s / .012 : 1); } for (const [q, g] of [[.021, .7], [.037, .5], [.052, .42], [.079, .3]]) d[floor(f * (q + c * .004))] += g * (c ? .8 : 1); }
  conv.buffer = ir; eco = ctx.createGain(); eco.gain.value = 0; eco.connect(conv); const re = ctx.createGain(); re.gain.value = .55; conv.connect(re); re.connect(abafa);
  for (const [k, [largo, onde]] of Object.entries({ mar: [1], vento: [1], folhas: [1], noite: [1], assobio: [1], caverna: [1], cachoeira: [1], riacho: [1], fogo: [0], casco: [0], proa: [0], vela: [0], fundo: [1, 1], taverna: [1], sanfona: [0], lava: [1], duelo: [0], povo: [1], chuva: [1], garoa: [1], telhado: [1], vendaval: [1], voragem: [0], tufao: [0] })) SOM.lacos[k] = new Laco(k, largo, onde ? baixo : seco);
}
const alvo = (p, v, k = .1) => { if (Number.isFinite(v)) p.setTargetAtTime(v, ctx.currentTime, k); };
/** som contínuo que emenda sem falha. 'largo' toca dois pedaços diferentes, um em cada ouvido */
class Laco {
  constructor(nome, largo, vai) { this.nome = nome; this.largo = largo; this.v = 0; this.quer = 0; this.pan = 0; this.lp = 20000; this.taxa = 1; this.g = ctx.createGain(); this.g.gain.value = 0; this.f = ctx.createBiquadFilter(); this.f.type = 'lowpass'; this.f.Q.value = .3; this.f.frequency.value = 20000; this.p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); this.f.connect(this.p); this.p.connect(this.g); this.g.connect(vai); this.src = null; this.quieto = 0; }
  liga() { const b = BUF[this.nome], L = IND.lacos[this.nome]; if (!b || !L) return false; this.src = []; const n = this.largo ? 2 : 1, o0 = this.nome === 'duelo' ? 0 : random() * L; for (let i = 0; i < n; i++) { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .12; s.loopEnd = .12 + L; s.playbackRate.value = this.taxa * (i ? .985 : 1); const q = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (q.pan) q.pan.value = this.largo ? (i ? .85 : -.85) : 0; s.connect(q); q.connect(this.f); s.start(0, .12 + (o0 + i * L * .43) % L); this.src.push(s); } return true; }
  para() { for (const s of this.src) { try { s.stop(); s.disconnect(); } catch (e) {} } this.src = null; }
  passo(dt) { if (this.quer > .002) { this.quieto = 0; if (!this.src && !this.liga()) { if (POUCO) pede(this.nome); return; } } else if (this.src && (this.quieto += dt) > 4) { this.para(); return; } if (!this.src) return; alvo(this.g.gain, this.quer, .22); alvo(this.f.frequency, cl(this.lp, 120, 20000), .15); if (this.p.pan) alvo(this.p.pan, cl(this.pan, -1, 1), .15); for (const s of this.src) alvo(s.playbackRate, this.taxa, .3); }
}

// ---------------------------------------------------------------- de onde vem o som
const O = { p: V3(), d: V3(1, 0, 0), f: V3(0, 0, -1) }, _q = { g: 0, pan: 0, lp: 0, d: 0 }, _p = V3();
/** o canto da sereia: de onde vem e com que força (js/sereia.js) */ export const CANTO = { p: V3(), v: 0, t: 1 };
/** força, lado e brilho de um som na posição p. ref = distância em que ele cai à metade */
function ouve(p, ref = 4) { const x = p.x - O.p.x, y = p.y - O.p.y, z = p.z - O.p.z, d = hypot(x, y, z), lado = x * O.d.x + y * O.d.y + z * O.d.z, fr = x * O.f.x + y * O.f.y + z * O.f.z, tras = cl(-fr / (d + 1), 0, 1); _q.d = d; _q.pan = cl(lado / (d + 1.6), -1, 1) * .88; _q.g = (1 - .22 * tras) / (1 + (d / ref) ** 1.4); _q.lp = max(420, 19000 * exp(-d / 105) * (1 - .42 * tras)); return _q; }
/** o mesmo, para quem está fora daqui: { d, pan, g, lp } */ export const escuta = (p, ref) => ({ ...ouve(p, ref) });
const ult = {}, SEG = [];
/** toca um som curto. o: { p: lugar, ref, v: força, t: altura, var, atraso, lp, longe: atrasa como som de verdade, segue: função que devolve o lugar } */
export function toca(folha, grupo, o = {}) {
  if (!SOM.on) return null; const F = SOM.folhas[folha], L = F && F.g[grupo]; if (!L || !L.length) { if ((POUCO || LONGA.test(folha)) && !F) pede(folha, grupo, o); return null; } let v = o.v ?? 1, pan = o.pan ?? 0, lp = o.lp ?? 0, at = o.atraso || 0; const p = o.segue ? o.segue() : o.p;
  if (p) { const q = ouve(p, o.ref); v *= q.g; pan = q.pan; lp = lp ? min(lp, q.lp) : q.lp; if (o.longe) at += q.d / 343; } if (v < .004 || SOM.vozes > (LEVE ? 26 : 44)) return null;
  const ch = folha + grupo; let i = o.i ?? floor(random() * L.length); if (L.length > 1 && o.i === undefined && i === ult[ch]) i = (i + 1 + floor(random() * (L.length - 1))) % L.length; ult[ch] = i; const q = L[i]; if (!q) return null; const s = ctx.createBufferSource(), g = ctx.createGain(); if (F.buf) s.buffer = F.buf; const taxa = (o.t ?? 1) * (1 + (random() - .5) * 2 * (o.var ?? .05)); s.playbackRate.value = taxa; g.gain.value = v; let n = s, fi = null, pn = null;
  if (lp && lp < 15000) { fi = ctx.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.value = lp; fi.Q.value = .3; n.connect(fi); n = fi; } n.connect(g); n = g; if (ctx.createStereoPanner && (abs(pan) > .01 || o.segue)) { pn = ctx.createStereoPanner(); pn.pan.value = pan; n.connect(pn); n = pn; } n.connect(o.submerso ? baixo : seco);
  SOM.vozes++; SOM.conta[ch] = (SOM.conta[ch] || 0) + 1; const voz = { g, pn, v: o.v ?? 1, o, fim: ctx.currentTime + at + q.dur / taxa }; if (o.segue) SEG.push(voz); const cala = s.onended = () => { SOM.vozes--; g.disconnect(); s.disconnect(); fi && fi.disconnect(); pn && pn.disconnect(); }, t0 = ctx.currentTime + at; if (F.buf) s.start(t0, max(0, q.ini - .001), q.dur + .02); else { const c = corta(F, q), vai = () => { s.buffer = c.b; const t1 = max(t0, ctx.currentTime); s.start(t1, max(0, c.de - .001), q.dur + .02); voz.ini = t1; voz.fim = t1 + q.dur / taxa; }; if (c.b) vai(); else c.p.then((r) => { if (r && ctx.currentTime < t0 + 1.5) vai(); else cala(); }); } return voz;
}

// ---------------------------------------------------------------- o que há em volta: praia, mata, navio, caverna
const NR = [2.5, 5, 8, 12, 17, 23, 30, 39, 50, 64, 82, 104], ND = 12, COSTA = Array.from({ length: ND }, (_, k) => ({ a: k / ND * 2 * PI, r: 999, x: 0, z: 0, ing: 0 }));
const W = SOM.mundo; Object.assign(W, { perto: 999, noMar: 0, panMar: 0, forcaMar: 0, verde: 0, verde2: 0, panVerde: 0, caverna: 0, sala: 0, raj: .5, bordo: 0, alt: 0, noite: 0, dNavio: 99 });
function costa() { // acha a beira d'água em doze direções
  const x0 = O.p.x, z0 = O.p.z, ma = U.uMare.value, mar0 = chao(x0, z0) < ma; W.noMar = mar0 && doce(x0, z0) < .5 ? 1 : 0; let le = 0, ld = 0; W.perto = W.lago = 999;
  for (const c of COSTA) { const dx = cos(c.a), dz = sin(c.a); let a = 0, b = -1; for (const r of NR) { if ((chao(x0 + dx * r, z0 + dz * r) < ma) !== mar0) { b = r; break; } a = r; } if (b < 0) { c.r = 999; continue; } for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if ((chao(x0 + dx * m, z0 + dz * m) < ma) !== mar0) b = m; else a = m; } c.r = b; c.x = x0 + dx * b; c.z = z0 + dz * b; if (doce(c.x, c.z) > .5) { W.lago = min(W.lago, b); c.r = 999; continue; } const g = inclinacao(c.x, c.z, 1.2); c.ing = hypot(g[0], g[1]); W.perto = min(W.perto, b); const e = 1 / (b + 6) ** 2, l = dx * O.d.x + dz * O.d.z; le += e * (1 - l); ld += e * (1 + l); }
  W.panMar = le + ld > 0 ? (ld - le) / (ld + le) : 0; let v = 0, v2 = 0, pl = 0; for (let i = 0; i < 8; i++) { const a = i * PI / 4, m1 = cl(mata(x0 + cos(a) * 7, z0 + sin(a) * 7), 0, 1), m2 = cl(mata(x0 + cos(a) * 24, z0 + sin(a) * 24), 0, 1), l = cos(a) * O.d.x + sin(a) * O.d.z; v += m1; v2 += m2; pl += (m1 + m2 * .6) * l; } W.verde += (v / 8 - W.verde) * .5; W.verde2 += (v2 / 8 - W.verde2) * .5; W.panVerde = cl(pl / 5, -.6, .6);
}
const CV0 = [78.5, 17.5], CV1 = [100.5, 1.5]; function naCaverna(p) { if (CASA && p.z < -103 && gruta(p.x, p.z, p.y) !== null) return ss(-103.4, -108, p.z); return naGruta(p); } function naGruta(p) { if (!CASA || p.y > 8.4 || p.y < .3) return 0; const dx = CV1[0] - CV0[0], dz = CV1[1] - CV0[1], t = cl(((p.x - CV0[0]) * dx + (p.z - CV0[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = hypot(p.x - CV0[0] - dx * t, p.z - CV0[1] - dz * t), rr = 3.2 + 2.2 * ss(.6, 1, t); return ss(rr + 2, rr - .6, d) * ss(-.02, .22, t); }

// ---------------------------------------------------------------- ondas: cada quebra na tela toca uma gravação, com o ponto mais forte na hora certa
const VAGA = [0, 1, 2].map(() => ({ on: false, x: 0, z: 0, r: 0, ing: 0, n: -1e9, i: 0 })); let tVaga = 0; SOM.vagas = VAGA;
/** o quanto o mar é aberto em frente a este pedaço de praia (0 abrigado, 1 aberto): olha uns metros mar adentro */
function foraDa(v) { if (v.fo !== undefined && v.fx === v.x && v.fz === v.z) return v.fo; const [a, b] = inclinacao(v.x, v.z, 4), l = hypot(a, b) || 1; let m = 0, n = 0; for (const d of [14, 24, 36]) { const x = v.x - a / l * d, z = v.z - b / l * d; if (chao(x, z) < -1.6) { m += aberto(x, z); n++; } } v.fx = v.x; v.fz = v.z; return v.fo = n ? m / n : .3; }
function escolheVagas() { const L = COSTA.filter((c) => c.r < 75).sort((a, b) => a.r - b.r), es = []; for (const c of L) if (es.length < 3 && es.every((e) => { let d = abs(e.a - c.a); d = min(d, 2 * PI - d); return d > .95; })) es.push(c); VAGA.forEach((v, i) => { const c = es[i]; if (!c) { v.on = false; v.n = -1e9; return; } const longe = !v.on || hypot(c.x - v.x, c.z - v.z) > 14; v.x = c.x; v.z = c.z; v.r = c.r; v.ing = c.ing; if (longe) v.n = -1e9; v.on = true; }); }
function ondas(dt) {
  tVaga -= dt; if (tVaga < 0) { tVaga = .5; escolheVagas(); } const t = U.uT.value, ma = U.uMare.value, P = PRAIA.P, T0 = ma > 0 ? -8.3 * ma : -11.6 * ma, G = SOM.folhas.ondas; if (!G) return;
  for (const v of VAGA) { if (!v.on) continue; const jt = (ruidoEm(v.x * .0046, v.z * .0046, 0) - .5) * 6.5, fs = (t + T0 + jt) / P, prox = floor(fs) + 1, falta = (prox - fs) * P; if (v.n === -1e9) { v.n = falta < 2.2 ? prox : prox - 1; continue; } if (v.n >= prox) continue;
    const as = mx(.22, 1, ss(.32, .68, ruidoEm(v.x * .0088 + prox * .317, v.z * .0088 + prox * .531, 1))), fora = foraDa(v), pedra = v.ing > .85, g = pedra ? 'rocha' : as > .5 ? 'onda' : 'ondinha', L = G.g[g]; if (!L) continue; if (!v.w || v.wn !== prox) { v.wn = prox; let i = floor(random() * L.length); if (i === ult['ondas' + g]) i = (i + 1) % L.length; v.w = [g, i]; } const pc = (L[v.w[1]] || L[0]).pico - (pedra ? .1 : .45); if (falta > pc + dt * 1.6) continue; v.n = prox; v.w = null;
    const p = { x: v.x, y: ma + .3, z: v.z }, i = ult['ondas' + g] = v.w ? v.w[1] : (v.ui = floor(random() * L.length)), cheia = 1 + ma * .5, forte = (pedra ? .55 + .6 * fora + .35 * as : .34 + .80 * as) * cheia; toca('ondas', g, { p, ref: pedra ? 17 : 12, v: forte, atraso: max(0, falta - pc), var: .06, t: pedra ? .95 : 1 });
    if (!pedra && v.r < 26) { const desce = cos(t * 2 * PI / MARE.per + .5) < 0 ? 1.35 : .85; toca('ondas', 'escoa', { p, ref: 6, v: (.30 + .75 * as) * desce, atraso: max(0, falta) + 2.3 + random() * .4, var: .08 }); } void i; }
}

// ---------------------------------------------------------------- a cada instante
let tL = 0, tC = 0, tGaiv = 3, tPass = 4, tRange = 2, tCorda = 5, tCabo = 4, tPoca = 5, tGota = 2, tPano = 5, tCaisR = 8, sub0 = 0, tSub = 0, lemeAnt = 0, lemeAc = 0, jsub = false, tEnc = 0, atr = true, ecoOn = false, tEco = 0; const _l = V3(), _w = V3();
const noNavio = (x, y, z) => _w.set(x, y, z).applyMatrix4(NAVIO.g.matrixWorld);
/** o tamanho do navio escolhido em relação ao Galeão: comprimento, largura e altura */
const ECO = { tunel: .50, vestibulo: .46, atrio: .34, torre: .52, lanterna: .16, escada: .30, salao: .62, corredor: .46, camara: .78, celas: .40, paiol: .50, passagem: .22, guarda: .14, sarilho: .16, armazem: .24, comandante: .12 }; // pedra por todo lado: goteiras e eco dentro do forte
const FECHA = { coberta: 1, cabine: .74, mapas: .70, proa: .46, salao: .34 }; // o quanto cada sala do navio abafa o som de fora
const F0 = { meia: 4.3, casco: [-16.4, 13.6], roda: [0, 6.58, -9.52], sino: [0, 4.66, 7.55], mastros: [[0, 0, -1.7], [0, 0, 9.1], [0, 0, -11.4]], bandeira: [0, 28.7, 0] }, FI = () => NAVIO.f || F0, umDe = (L) => L[floor(random() * L.length)];
function ambiente(dt) {
  const L = SOM.lacos, t = U.uT.value, N = NAVIO, w = U.uVento.value; if ((tC -= dt) < 0) { tC = .22; costa(); }
  // rajada: a mesma que balança os coqueiros
  const rj = ss(.28, .78, ruidoEm(O.p.x * .0045 - w.x * t * .030, O.p.z * .0045 - w.y * t * .030, 0)); const te = TEMPO, sv = te.vento; W.raj += (min(1.3, rj * (1 + .35 * sv) + .34 * sv) - W.raj) * min(1, dt * 2.5); W.noite = ss(1.15, 1.85, HORA.v); W.alt = cl((O.p.y - 3.5) / 15, 0, 1); W.bordo += ((JOG.aBordo ? 1 : 0) - W.bordo) * min(1, dt * 2.5); W.caverna += (max(naCaverna(O.p), (ECO[OBRA.onde] || 0) * OBRA.dentro) - W.caverna) * min(1, dt * 3);
  W.sala += ((JOG.aBordo ? FECHA[SALAS.onde] || 0 : OBRA.dentro * .55) - W.sala) * min(1, dt * 2.6); const sl = W.sala, cv = W.caverna, ar = (1 - .86 * cv) * (1 - .80 * sl), longe = W.perto > 900 ? (W.noMar ? 0 : .12) : 0, praia = W.perto < 900 ? exp(-max(0, W.perto - 3) / 38) : longe, sub = U.uSubm.value;
  L.mar.quer = (W.noMar ? .10 + .16 * praia : .055 + .20 * praia) * (1 - .30 * W.alt) * (1 - .72 * cv) * (1 - .55 * sl); L.mar.pan = W.noMar && W.perto > 60 ? 0 : W.panMar * .8; L.mar.quer *= 1 + (W.noMar ? 1.15 : .55) * te.mar; L.mar.taxa = 1 - .10 * te.mar; L.mar.lp = (W.noMar ? 9000 : 2600 + 13000 * praia) * (1 - .88 * sl);
  L.vento.quer = (.025 + .11 * W.raj ** 1.5 + .16 * W.alt * (.4 + W.raj) + .05 * W.noMar + .05 * W.bordo) * ar; L.vento.lp = 2200 + 8000 * W.raj; L.assobio.quer = (W.bordo * (.02 + .13 * W.raj ** 2) + W.alt ** 2 * .20 * (.15 + W.raj)) * ar; L.assobio.taxa = .92 + .16 * W.raj;
  L.folhas.quer = cl(W.verde * 1.25 + W.verde2 * .35, 0, 1) * (.025 + .27 * W.raj ** 1.6 * (.72 + .56 * ruidoEm(t * .021, .37, 1))) * ar; L.folhas.pan = W.panVerde; L.folhas.lp = 7000 + 9000 * W.raj; L.noite.quer = (1 - min(1, te.chuva * 1.6)) * W.noite * cl(.12 + W.verde * .9 + W.verde2 * .6, 0, 1) * .42 * (W.noMar ? exp(-W.perto / 30) : 1) * (1 - .8 * cv); L.noite.pan = W.panVerde * .7;
  { // chuva no chão, chuva no telhado (ou no convés, para quem está embaixo) e o vento da tempestade
    const c = te.chuva, fo = CHUVA.fora * (1 - sl) * (1 - cv), perto = SALAS.fechado || sl > .2 || CHUVA.fora < .5 ? 1 : 0, den = (1 - fo) * (1 - .93 * cv), forte = ss(.18, .85, c);
    L.garoa.quer = ss(.01, .20, c) * (1 - .75 * forte) * .34 * (.25 + .75 * fo) * (1 - .8 * sl) * (1 - .9 * cv); L.garoa.lp = 3200 + 15000 * fo; L.chuva.quer = forte * (.16 + .34 * c) * (.22 + .78 * fo) * (1 - .72 * sl) * (1 - .90 * cv); L.chuva.lp = 1500 + 17000 * fo; L.telhado.quer = perto * ss(.05, .7, c) * den * (.30 + .16 * c);
    const ab = (1 - .62 * sl) * (1 - .86 * cv); L.vendaval.quer = ss(.32, 1, sv) * (.12 + .30 * W.raj + .10 * W.bordo + .08 * W.noMar) * ab * (.38 + .62 * CHUVA.fora); L.vendaval.lp = (2600 + 11000 * min(1, W.raj)) * (1 - .82 * sl) * (.35 + .65 * fo); L.vendaval.taxa = .92 + .13 * W.raj;
    let v1 = 0, v2 = 0; if (RED.k > .01) { _p.set(RED.x, U.uMare.value + (RED.tipo === 2 ? 12 : -4), RED.z); const q = ouve(_p, RED.tipo === 2 ? 120 : 62), g = min(1.15, q.g * RED.k * 1.25); if (RED.tipo === 1) v1 = g; else v2 = g; const l = RED.tipo === 1 ? L.voragem : L.tufao; l.pan = q.pan * .8 * ss(4, 60, q.d); l.lp = max(520, 15000 * exp(-q.d / 260)) * (1 - .8 * sl); l.taxa = RED.tipo === 1 ? 1.12 - .22 * ss(10, 110, q.d) : 1.08 - .14 * ss(20, 300, q.d); } L.voragem.quer = v1 * .95 * (1 - .45 * sl); L.tufao.quer = v2 * 1.0 * (1 - .45 * sl); }
  { let q = null, g = 0; for (const f of fogos) { if (!daqui(f)) continue; const a = ouve(f.p, 3.4); if (a.g > g) { g = a.g; q = { ...a }; } } L.fogo.quer = q && q.d < 60 ? q.g * .92 : 0; if (q) { L.fogo.pan = q.pan; L.fogo.lp = q.lp; } }
  const F = FI(), [zp, zq] = F.casco; L.caverna.quer = !CASA ? 0 : cv * .42 + .13 * ss(16, 4, hypot(O.p.x - CV0[0], O.p.z - CV0[1])) * (O.p.y < 9 ? 1 : 0) * (1 - cv);
  if (L.sereia) { const a = ouve(CANTO.p, 17); L.sereia.quer = CANTO.v > .01 ? CANTO.v * a.g * .95 : 0; L.sereia.pan = a.pan; L.sereia.taxa = CANTO.t; L.sereia.lp = Math.max(1100, a.lp) * (CANTO.t < .9 ? .45 : 1); }
  if (CASA && VILA[0].M) { // taverna: vozes e sanfona, abafadas para quem está do lado de fora
    _p.set(VILA[0][1], VILA[0].y + 1.4, VILA[0][2]); const a = ouve(_p, 6.5), dn = Math.abs(O.p.z - _p.z) < 5.4 && Math.abs(O.p.x - _p.x) < 3.8 && O.p.y < VILA[0].y + 3.2, g = dn ? 1 : a.g * .85; L.taverna.quer = g * .50; L.taverna.pan = dn ? 0 : a.pan * .8; L.taverna.lp = dn ? 9000 : Math.min(a.lp, 1500); L.sanfona.quer = g * (OPC.musica ? .34 : .12); L.sanfona.pan = dn ? .25 : a.pan * .8; L.sanfona.lp = dn ? 8000 : Math.min(a.lp, 1700); }
  { // cachoeira e riacho: só na ilha principal
    let c = 0, k = 0; if (CASA) { _p.set(QUEDA.x, cl(O.p.y, .5, 26), QUEDA.pe.z); const a = ouve(_p, 17); c = a.g * (1 - .35 * cv); L.cachoeira.pan = a.pan * .8; L.cachoeira.lp = cv > .4 ? 2600 : a.lp; let m = 1e9, bx = 0, bz = 0; for (let i = 1; i < RIACHO.length; i++) { const [ax, az] = RIACHO[i - 1], [dx, dz] = [RIACHO[i][0] - ax, RIACHO[i][1] - az], f = cl(((O.p.x - ax) * dx + (O.p.z - az) * dz) / (dx * dx + dz * dz), 0, 1), x = ax + dx * f, z = az + dz * f, d = hypot(O.p.x - x, O.p.z - z); if (d < m) { m = d; bx = x; bz = z; } } _p.set(bx, .3, bz); const b = ouve(_p, 4.5); k = b.g * .5; L.riacho.pan = b.pan * .8; L.riacho.lp = b.lp; } else { const q = quedaDaqui(); if (q) { _p.set(q.pe.x, cl(O.p.y, .5, q.D.y * .75), q.pe.z); const a = ouve(_p, 17 * Math.sqrt(q.D.y / 34)); c = a.g; L.cachoeira.pan = a.pan * .8; L.cachoeira.lp = a.lp; } } if (OBRA.jorro) { const q = OBRA.jorro, a = ouve(q.p, q.ref); if (a.g * q.v > c) { c = min(1.1, a.g * q.v); L.cachoeira.pan = a.pan * .8; L.cachoeira.lp = a.lp; } } L.cachoeira.quer = c * .95 * (1 - sub * .5); L.riacho.quer = k; }
  { // a lava dos vulcões: borbulha grossa e um ronco fundo; fora da cratera a pedra abafa
    let g = 0; if (LAVA.on) { const h = hypot(O.p.x, O.p.z), r = LAVA.r; if (h < r + 70 && O.p.y > LAVA.y - 30) { if (!VEIO.lava) carregaSom(['lava']).catch(() => {}); const q = h > .01 ? min(1, r * .7 / h) : 0, fora = ss(r + 2, r + 13, h); _p.set(O.p.x * q, LAVA.y, O.p.z * q); const a = ouve(_p, 13); g = a.g * (1 - .86 * fora) * (1 + .3 * LAVA.brava); L.lava.pan = a.pan * .5 * ss(4, 16, h); L.lava.lp = min(a.lp, 15000 - 14000 * fora); L.lava.taxa = .94 + .10 * LAVA.brava; } } L.lava.quer = g * .95; L.duelo.quer = (temaT -= dt) > 0 && !UI.menu ? .60 : 0; }
  // água batendo nas estacas do cais e no casco
  { _l.copy(O.p).applyMatrix4(_m4.copy(N.g.matrixWorld).invert()); const nx = cl(_l.x, -F.meia, F.meia), nz = cl(_l.z, zp + 1.4, zq + .4); const p2 = noNavio(nx, .2, nz), a2 = { ...ouve(p2, 4.5) }; W.dNavio = hypot(_l.x - cl(_l.x, -F.meia, F.meia), _l.y - cl(_l.y, 0, F.roda[1] + 2.4), _l.z - cl(_l.z, zp - .6, zq + 1.4)); _p.set(CAIS.x + cl(O.p.x - CAIS.x, -1.5, 1.5), .25, cl(O.p.z, 6, CAIS.z1)); const a1 = { ...ouve(_p, 4.2) }, a = CASA && a1.g > a2.g ? a1 : a2; L.casco.quer = a.g * .62 * (1 + .5 * sl); L.casco.pan = a.pan * .8; L.casco.lp = a.lp * (1 - .80 * sl);
    const k = cl(abs(N.vel) / 6.5, 0, 1.2), pr = ouve(noNavio(0, .4, zq - .6), 13); L.proa.quer = k > .02 ? max(pr.g, W.bordo * .5) * k ** 1.3 * 1.45 : 0; L.proa.pan = pr.pan; L.proa.taxa = .82 + .28 * k; L.proa.lp = pr.lp * (1 - .82 * sl);
    const ve = ouve(noNavio(0, F.bandeira[1] * .38, 0), 15); L.vela.quer = ve.g * (.05 + .42 * W.raj) * (N.atracado ? .75 : .55 + .6 * abs(N.vela - .5)); L.vela.pan = ve.pan; L.vela.lp = min(ve.lp, 7000) * (1 - .8 * sl); L.vela.quer *= 1 - .5 * sl; }
  L.fundo.quer = sub * .55; for (const k in L) L[k].passo(dt);
  // debaixo d'água tudo fica abafado; no menu o jogo fala mais baixo
  const vol = (OPC.vol / 100) ** 1.5 * 1.9 * (UI.menu ? .32 : 1); alvo(mestre.gain, document.hidden ? 0 : vol, sub !== sub0 ? .04 : .18); alvo(abafa.frequency, sub ? 430 : UI.menu ? 1500 : 19000, .06); alvo(seco.gain, sub ? .62 : 1, .06); alvo(eco.gain, cv * .55, .3); if (cv > .01) { tEco = 3; if (!ecoOn) { ecoOn = true; seco.connect(eco); } } else if (ecoOn && (tEco -= dt) < 0) { ecoOn = false; seco.disconnect(eco); } sub0 = sub;
  for (let i = SEG.length - 1; i >= 0; i--) { const v = SEG[i]; if (ctx.currentTime > v.fim) { SEG.splice(i, 1); continue; } const q = ouve(v.o.segue(), v.o.ref); alvo(v.g.gain, v.v * q.g, .06); if (v.pn) alvo(v.pn.pan, q.pan, .06); }
}
const _m4 = NAVIO.g.matrixWorld.clone();
function acasos(dt) { // sons que acontecem de vez em quando
  const N = NAVIO, seca = 1 - min(1, TEMPO.chuva * 1.7), dia = (1 - W.noite) * (.10 + .90 * seca), cv = W.caverna, fora = 1 - cv, F = FI(), comp = (F.casco[1] - F.casco[0]) / 30, meio = (F.casco[1] + F.casco[0]) / 2, larg = F.meia / 4.3, mastro = () => umDe(F.mastros)[2];
  if ((tGaiv -= dt) < 0) { tGaiv = (3 + random() * 9.5) / (.12 + .88 * dia); const L = GAIV.L.filter((b) => !b.some && b.est !== 'dentro' && b.p.distanceTo(O.p) < 130); if (L.length && fora > .5) { const b = L[floor(random() * L.length)]; grita(b, .75); } }
  if ((tPass -= dt) < 0) { tPass = (3 + random() * 8) / (.15 + dia); if (dia > .3 && fora > .5) for (let k = 0; k < 6; k++) { const a = random() * 2 * PI, r = 9 + random() * 28, x = O.p.x + cos(a) * r, z = O.p.z + sin(a) * r; if (mata(x, z) > .35 && chao(x, z) > 1.5) { const y = chao(x, z) + 4 + random() * 4, i = floor(random() * 12), n = random() < .35 ? 2 : 1; for (let j = 0; j < n; j++) toca('bichos', 'passaro', { p: { x, y, z }, ref: 11, v: .75, i, atraso: j * (1.1 + random() * .7), var: .04 }); break; } } }
  // madeira do navio: range mais quando balança ou navega
  const mexe = cl(abs(N.vb || 0) * 9 + abs(N.va || 0) * 9 + abs(N.vel) * .10 + abs(N.giro) * 2 + .5 * TEMPO.mar, 0, 1.4); if ((tRange -= dt) < 0) { tRange = (2.6 + random() * 6.5) / (.75 + mexe) / (1 + .9 * W.sala); if (W.dNavio < 45) { const p = noNavio((random() - .5) * 6 * larg, 1.5 + random() * 5 * larg, meio + (random() - .5) * 24 * comp).clone(); toca('navio', 'range', { segue: () => p, ref: 7.5, t: 1 + (1 - larg) * .35, v: (.42 + .5 * random()) * (.7 + .5 * mexe) * (1 + .35 * W.sala), var: .12 }); } }
  if ((tCorda -= dt) < 0) { tCorda = 4 + random() * 9; if (W.dNavio < 26) { const p = noNavio((random() < .5 ? -4 : 4) * larg, 4 + random() * 6, (random() - .5) * 16 * comp).clone(); toca('navio', 'corda', { p, ref: 6, v: .55 + .4 * random(), var: .12 }); } }
  if ((tCabo -= dt) < 0) { tCabo = (2.5 + random() * 8) / (.4 + W.raj); if (W.dNavio < 34) { const p = noNavio((random() - .5) * 2, F.bandeira[1] * (.28 + random() * .28), mastro()).clone(), n = 1 + floor(random() * 3); for (let k = 0; k < n; k++) toca('navio', 'cabo', { p, ref: 9, v: .5 + .3 * random(), atraso: k * (.35 + random() * .3), var: .1 }); } }
  if ((tPano -= dt) < 0) { tPano = (3 + random() * 9) / (.3 + W.raj); if (W.dNavio < 60 && W.raj > .25) { const p = noNavio((random() - .5) * 5, F.bandeira[1] * (.30 + random() * .25), mastro()).clone(); toca('navio', 'pano', { p, ref: 13, v: (.35 + .5 * W.raj) * (N.atracado ? .8 : 1), var: .12 }); } }
  if ((tCaisR -= dt) < 0) { tCaisR = 5 + random() * 11; const noCais = CASA && abs(O.p.x - CAIS.x) < 9 && O.p.z > CAIS.z0 && O.p.z < CAIS.z1 + 5; if (noCais) toca('navio', 'range', { p: { x: CAIS.x + (random() - .5) * 3, y: 1.4, z: O.p.z + (random() - .5) * 14 }, ref: 5, v: .30, t: 1.35, var: .15 }); }
  if ((tPoca -= dt) < 0) { tPoca = 1.6 + random() * 4.5; const c = COSTA.filter((q) => q.r < 17 && q.ing > .32); if (c.length) { const q = c[floor(random() * c.length)]; toca('ondas', 'poca', { p: { x: q.x, y: U.uMare.value, z: q.z }, ref: 4.5, v: .55 + .5 * cl(-U.uMare.value * 2, 0, 1), var: .1 }); } }
  if (cv > .3 && (tGota -= dt) < 0) { tGota = .5 + random() * 3.2; const a = random() * 6.28, r = 1.5 + random() * 4; toca('agua', 'gota', { p: { x: O.p.x + cos(a) * r, y: O.p.y - 1, z: O.p.z + sin(a) * r }, ref: 5, v: .5 * cv * (.4 + random()), var: .12 }); }
  // encostou no fundo, voltou para o cais
  if (N.encalhou) { N.encalhou = 0; if (tEnc <= 0) { tEnc = 3; toca('navio', 'zarpa', { p: noNavio(0, 1, 4), ref: 22, v: 1.1, t: .8 }); toca('passos', 'queda', { p: noNavio(0, 1, 6), ref: 26, v: 1.5, t: .55, lp: 900 }); } } tEnc -= dt;
  if (N.atracado !== atr) { atr = N.atracado; if (atr) { toca('navio', 'zarpa', { p: noNavio(-4 * larg, 2, 0), ref: 16, v: .8, t: .92 }); for (let i = 0; i < 3; i++) toca('navio', 'corda', { p: noNavio(-4 * larg, 3, (8 - i * 8) * comp), ref: 12, v: .9, atraso: .3 + i * .7, var: .12 }); } }
  // roda do leme e mergulho
  if (JOG.modo === 'leme') { lemeAc += abs(N.leme - lemeAnt); if (lemeAc > .34) { lemeAc = 0; toca('navio', 'leme', { p: noNavio(F.roda[0], F.roda[1] - .7, F.roda[2]), ref: 7, v: .75, var: .08 }); } } lemeAnt = N.leme;
  const s = JOG.modo === 'nado' && JOG.sub; if (s !== jsub) { jsub = s; const p = _p.copy(JOG.p); p.y = JOG.surf; toca('agua', 'borrifo', { p, ref: 6, v: .6, var: .1 }); if (s) { tSub = 0; toca('agua', 'bolhas', { v: .8, submerso: true }); } else if (tSub > 3.2) toca('acoes', 'folego', { p, ref: 5, v: .8, atraso: .12 }); } if (s) { tSub += dt; if (random() < dt * (.35 + JOG.velo * .35)) toca('agua', 'bolhas', { v: .30 + .35 * random(), submerso: !!U.uSubm.value, var: .18, p: U.uSubm.value ? null : JOG.p, ref: 3 }); }
}
function grita(b, v = 1) { const n = naFolha('bichos', 'gaivota') ? IND.folhas.bichos.gaivota.length : 0; if (n) toca('bichos', 'gaivota', { segue: () => b.p || b, ref: 17, v, i: floor(random() * n), var: .05 }); }
GAIV.grita = (p) => { if (!SOM.on) return; const d = p.distanceTo(O.p); if (d < 60) toca('bichos', 'gaivota', { segue: () => p, ref: 15, v: .95, var: .06 }); if (d < 22) toca('bichos', 'asas', { segue: () => p, ref: 5, v: .9, var: .1 }); };

// ---------------------------------------------------------------- o que o pirata faz
const PISO = { areia: 'areia', mato: 'mato', madeira: 'doca', pedra: 'pedra', metal: 'pedra', pano: 'pano', agua: 'agua', fundo: 'agua' };
const EV = {
  passo(f, tipo, vel = 1) {
    let g = PISO[tipo] || 'areia', v = .40 + .125 * min(vel, 6.6), t = 1; const p = JOG.p; if (g === 'areia' && !JOG.corpo && p.y - U.uMare.value < .62) g = 'molhada'; if (g === 'doca' && JOG.corpo && (JOG.corpo.nome === 'navio' || JOG.corpo.nome === 'presa' || JOG.corpo.nome === 'passagem')) g = vel > 3.2 ? 'conves_corre' : 'conves'; if (tipo === 'fundo') { v *= .55; t = .85; } if (tipo === 'metal') t = 1.2; if (vel > 5) t *= 1.04; v *= min(1.5, .55 + .45 * f);
    toca('passos', g, { v: v * .95, t, var: .07, p, ref: 9 }); if (vel > 2.2) toca('passos', 'pano', { v: .16 + .05 * vel, p, ref: 6, var: .12 }); if ((g === 'doca' || g.startsWith('conves')) && random() < .10) toca('passos', 'tabua', { v: .5, p, ref: 5, var: .12, atraso: .03 });
  },
  pulo() { toca('passos', 'pano', { v: .9, p: JOG.p, ref: 7, t: .9 }); toca('acoes', 'esforco', { v: .42, p: JOG.p, ref: 6 }); },
  queda(f) { const k = cl((f - 2) / 9, .15, 1); toca('passos', 'queda', { v: .35 + .75 * k, p: JOG.p, ref: 9 }); if (k > .55) toca('acoes', 'esforco', { v: .5, p: JOG.p, ref: 6, atraso: .05 }); },
  respingo(f, p) { const q = p || { x: JOG.p.x, y: JOG.surf, z: JOG.p.z }; if (f > 2) toca('agua', 'coluna', { p: { x: q.x, y: q.y, z: q.z }, ref: 40, v: 1, longe: true }); else toca('agua', 'respingo', { p: { x: q.x, y: q.y, z: q.z }, ref: 12, v: .45 + .5 * f, t: 1.12 - .14 * f }); },
  bracada(vel) { toca('agua', 'bracada', { p: { x: JOG.p.x, y: JOG.surf, z: JOG.p.z }, ref: 8, v: .28 + .30 * min(vel, 2.6), var: .09 }); },
  escada(f, tipo) { if (tipo === 'corda') { toca('navio', 'corda', { p: JOG.p, ref: 7, v: .75, var: .15 }); toca('passos', 'pano', { p: JOG.p, ref: 6, v: .6 }); } else toca('passos', 'conves', { p: JOG.p, ref: 8, v: .55, t: 1.12, var: .1 }); },
  esforco() { toca('acoes', 'esforco', { v: .8, p: JOG.p, ref: 7 }); toca('passos', 'pano', { v: .8, p: JOG.p, ref: 6 }); },
  vela() { toca('navio', 'vela', { p: noNavio(0, FI().bandeira[1] * .35, 0), ref: 22, v: 1 }); toca('navio', 'corda', { p: noNavio(2, 6, -2), ref: 10, v: .8 }); }, zarpa() { toca('navio', 'zarpa', { p: noNavio(-2, 3, 0), ref: 18, v: 1 }); },
  canhao(f, p) { const q = { x: p.x, y: p.y, z: p.z }; toca('acoes', 'canhao', { p: q, ref: 46, v: 1.25, var: .05 }); const e = CASA ? [-34, -128] : [0, 0]; if (MAR.costa < 420) toca('acoes', 'canhao', { p: { x: e[0], y: 30, z: e[1] }, ref: 60, v: .55, lp: 620, atraso: .25 + (hypot(p.x - e[0], p.z - e[1]) + hypot(O.p.x - e[0], O.p.z - e[1])) / 343, t: .82, var: .04 }); }, // o morro da ilha devolve o estrondo
  impacto(f, p) { toca('acoes', 'impacto', { p: { x: p.x, y: p.y, z: p.z }, ref: 34, v: 1.1, longe: true }); }, sino() { const F = FI(); toca('navio', 'sino', { p: noNavio(F.sino[0], F.sino[1] + 1.7, F.sino[2] - .6), ref: 30, v: .95, t: 1 + (4.3 - F.meia) * .16, var: .004 }); },
  desembainha() { toca('acoes', 'saca', { v: .85, p: JOG.p, ref: 8, var: .04 }); }, embainha() { toca('acoes', 'guarda', { v: .8, p: JOG.p, ref: 8, var: .04 }); }, golpe() { toca('acoes', 'golpe', { v: .85, p: JOG.p, ref: 9, var: .08 }); if (random() < .5) toca('acoes', 'esforco', { v: .5, p: JOG.p, ref: 7, atraso: .05 }); },
  descobre() { toca('menu', 'medalha', { v: .8 }); EV.sino(); },
  bau(p) { toca('navio', 'range', { p, ref: 8, v: .85, t: 1.5, i: 2 }); toca('passos', 'tabua', { p, ref: 8, v: .8, atraso: .25 }); }, moedas(p) { toca('menu', 'moeda', { p, ref: 9, v: .95 }); toca('menu', 'moeda', { p, ref: 9, v: .8, t: 1.12, atraso: .28 }); toca('menu', 'moeda', { p, ref: 9, v: .65, t: .94, atraso: .62 }); },
  acende() { toca('acoes', 'fosforo', { v: .75, p: JOG.p, ref: 7 }); }, apaga() { toca('acoes', 'sopra', { v: .75, p: JOG.p, ref: 7 }); },
};
/** quanto o trovão perde de força e de agudos até chegar aqui */
Object.assign(EV, {
  trovao(p, d, longe) { const q = ouve(p, 1e4), pan = q.pan * .8, ab = 1 - .5 * W.sala - .45 * W.caverna; if (longe || d > 900) toca('tormenta', 'longe', { v: cl(1.15 - d / 5200, .25, 1.05) * ab, pan, lp: max(260, 2600 * exp(-d / 2600)) * (1 - .6 * W.sala), atraso: d / 343, var: .06 }); else { toca('tormenta', 'perto', { v: cl(1.42 - d / 900, .5, 1.35) * ab, pan, lp: max(900, 17000 * exp(-d / 420)) * (1 - .8 * W.sala), atraso: d / 343, var: .05 }); if (d < 420) toca('tormenta', 'longe', { v: .75 * ab, pan: -pan * .6, atraso: d / 343 + 1.6 + random(), lp: 900, var: .06 }); } },
  /** o marujo toca o sino depressa: perigo no mar */ perigo() { if (JOG.aBordo) { const F = FI(), p = noNavio(F.sino[0], F.sino[1] + 1.7, F.sino[2] - .6).clone(); for (let i = 0; i < 6; i++) toca('navio', 'sino', { segue: () => p, ref: 26, v: .8 - i * .06, t: 1 + (4.3 - F.meia) * .16, var: .006, atraso: .5 + i * .34 + (i > 2 ? .5 : 0) }); } toca('tormenta', 'longe', { v: .85, t: .72, lp: 420 }); },
  quebra(p, tipo) { const q = { x: p.x, y: p.y, z: p.z }; toca('acoes', 'impacto', { p: q, ref: 26, v: .95, t: .86, var: .08 }); toca('navio', 'range', { p: q, ref: 16, v: 1.2, t: .62, var: .1, atraso: .05 }); if (tipo === 1) toca('tormenta', 'vaga', { p: q, ref: 24, v: .8, var: .08 }); },
  vaga(f) { const F = FI(), p = noNavio(0, 1.2, F.casco[1] - 1); toca('tormenta', 'vaga', { p: { x: p.x, y: p.y, z: p.z }, ref: 22, v: .45 + .65 * cl(f, 0, 1), t: 1.08 - .2 * cl(f, 0, 1), var: .07, lp: W.sala > .3 ? 900 : 0 }); if (random() < .5 * f) toca('navio', 'range', { p: { x: p.x, y: p.y, z: p.z }, ref: 13, v: .8, t: .72, atraso: .2, var: .1 }); },
});
/** ganchos, pranchas, cascos que se encostam, carga, chave e pavio */
const fixo = (p) => ({ x: p.x, y: p.y, z: p.z }), PESO = { caixote: ['tabua', .88], saco: ['pano', .72], barrilete: ['tabua', .74] };
Object.assign(EV, {
  arpeu(f, p) { const q = fixo(p || JOG.p); if (f === 0) for (let i = 0; i < 4; i++) { toca('luta', 'vento', { p: q, ref: 14, v: .9, t: .72, var: .1, atraso: .16 * i }); toca('navio', 'corda', { p: q, ref: 12, v: .7, t: 1.15, var: .12, atraso: .16 * i + .05 }); } else if (f === 1) { toca('ossos', 'ferro', { p: q, ref: 20, v: 1.1, t: .8, var: .08 }); toca('feras', 'quebra', { p: q, ref: 12, v: .38, t: 1.5, var: .1 }); toca('navio', 'corda', { p: q, ref: 14, v: .8, atraso: .12 }); } else for (let i = 0; i < 3; i++) { toca('navio', 'corda', { p: q, ref: 14, v: .9, t: .85, var: .1, atraso: .18 * i }); toca('ossos', 'ferro', { p: q, ref: 14, v: .6, t: 1.1, atraso: .18 * i + .1 }); } },
  prancha(p) { const q = fixo(p); toca('passos', 'queda', { p: q, ref: 18, v: 1.1, t: .78, var: .06 }); toca('passos', 'tabua', { p: q, ref: 16, v: 1.1, t: .7, var: .08, atraso: .04 }); toca('navio', 'range', { p: q, ref: 12, v: .7, t: 1.1, atraso: .22 }); },
  encosta(p) { const q = fixo(p); toca('navio', 'zarpa', { p: q, ref: 32, v: 1.1, t: .74 }); toca('passos', 'queda', { p: q, ref: 30, v: 1.25, t: .52 }); toca('navio', 'range', { p: q, ref: 26, v: 1.2, t: .58, atraso: .08 }); toca('navio', 'range', { p: q, ref: 22, v: .9, t: .72, atraso: .7 }); toca('tormenta', 'vaga', { p: q, ref: 18, v: .5, t: 1.2, atraso: .15 }); },
  chave() { toca('ossos', 'ferro', { p: JOG.p, ref: 6, v: .45, t: 1.7 }); toca('menu', 'trava', { v: .7, t: 1.1, atraso: .12 }); }, trancado() { toca('menu', 'trava', { v: .85, t: .85 }); toca('passos', 'tabua', { p: JOG.p, ref: 6, v: .5, t: 1.1, atraso: .06 }); },
  carga(p, c = 'caixote') { const q = fixo(p), [g, t] = PESO[c] || PESO.caixote; toca('passos', g, { p: q, ref: 11, v: 1, t, var: .1 }); toca('passos', 'pano', { p: q, ref: 7, v: .7, atraso: .05 }); if (c !== 'saco') toca('passos', 'queda', { p: q, ref: 9, v: .5, t: 1.25, var: .1, atraso: .05 }); },
  tibum(p) { const q = fixo(p); toca('agua', 'coluna', { p: q, ref: 26, v: .8, t: 1.15, var: .08 }); toca('agua', 'respingo', { p: q, ref: 16, v: .9, var: .1, atraso: .05 }); },
  pavio(p) { const q = fixo(p); toca('acoes', 'fosforo', { p: q, ref: 12, v: 1.1 }); toca('acoes', 'fosforo', { p: q, ref: 12, v: .8, t: .8, atraso: .5 }); }, tique(p) { toca('menu', 'trava', { p: fixo(p), ref: 20, v: .5, t: 1.5 }); },
  vitoria() { toca('luta', 'torcida', { p: JOG.p, ref: 16, v: 1 }); toca('luta', 'torcida', { p: JOG.p, ref: 16, v: .8, t: .92, atraso: .35 }); EV.sino(); },
});
NAVIO.aoJato = (f) => { if (SOM.on && W.dNavio < 60) EV.vaga(f); }; JOG.toca = VOZ.toca = toca; JOG.som = (nome, ...a) => { if (SOM.on && EV[nome]) EV[nome](...a); };

// ---------------------------------------------------------------- a cabine do menu: madeira que range, mar batendo no casco, vento e gaivotas lá fora, e o toque dos botões
let tM = 0, tR = 4, tG = 7; const calaJogo = () => { for (const k in SOM.lacos) if (!/^(mar|casco|vento|sanfona)$/.test(k)) SOM.lacos[k].quer = 0; };
/** chamado a cada quadro do menu; dentro = já entrou na cabine */
export function somMenu(dt, dentro = true) {
  if (!SOM.on || ctx.state === 'suspended') return; if ((tM += dt) < .07) return; const L = SOM.lacos, la = document.documentElement.dataset.fase === 'casa'; calaJogo();
  L.mar.quer = dentro ? .13 : .34; L.mar.pan = 0; L.mar.lp = dentro ? 900 : 6000; L.casco.quer = dentro ? .34 : .12; L.casco.pan = -.18; L.casco.lp = 9000; L.vento.quer = dentro ? .030 : .09; L.vento.pan = .1; L.vento.lp = dentro ? 700 : 5000; L.sanfona.quer = dentro && la && OPC.musica ? .27 : 0; L.sanfona.lp = 5600; L.sanfona.pan = .34;
  if (la) { if ((tR -= tM) < 0) { tR = 5 + random() * 9; toca('navio', random() < .7 ? 'range' : 'corda', { v: .10 + random() * .10, pan: random() * 1.4 - .7, lp: 5200, t: .92, var: .1 }); } if ((tG -= tM) < 0) { tG = 9 + random() * 15; if (HORA.alvo < 1.6) toca('bichos', 'gaivota', { v: .035 + random() * .03, pan: random() * 1.6 - .8, lp: 1900 }); } }
  for (const k in L) L[k].passo(tM); tM = 0; alvo(mestre.gain, document.hidden ? 0 : (OPC.vol / 100) ** 1.5 * 1.9 * .8, .25); alvo(abafa.frequency, 19000, .1); alvo(seco.gain, 1, .1); alvo(eco.gain, 0, .1);
}
const TOQ = { passa: [['menu', 'passa'], .30], escolhe: [['menu', 'escolhe'], .62], abre: [['menu', 'abre'], .60], volta: [['menu', 'volta'], .52], aba: [['menu', 'aba'], .60], entra: [['menu', 'entra'], 1.0], zarpa: [['menu', 'zarpa'], 1.0], trava: [['menu', 'trava'], .75], moeda: [['menu', 'moeda'], .80], medalha: [['menu', 'medalha'], .9] }; let ultT = -1;
/** o som de cada gesto no menu */
export function toqueMenu(nome) { const q = TOQ[nome]; if (!q || !SOM.on) return; const t = ctx.currentTime; if (nome === 'passa' && t - ultT < .045) return; ultT = t; toca(q[0][0], q[0][1], { v: q[1], var: .05 }); }

/** o pirata da cabine: passos, lampião, espada, pistola e chapéu, sempre mais baixos que os botões */
const VP = { passo: .50, pano: .55, pousa: .75, pega: .70, cabo: .60, saca: .62, guarda: .60, corta: .55, clique: .80, vareta: .60, soca: .65, bate: .70 };
export function somPirata(nome, v = 1) { if (!VP[nome] || !SOM.on || !SOM.folhas.pirata) return; toca('pirata', nome, { v: VP[nome] * v, pan: document.documentElement.dataset.forma === 'pe' ? 0 : .28, var: .06 }); }

// ---------------------------------------------------------------- ligar (só depois de um toque ou clique, regra dos navegadores)
function acorda() { if (ctx && ctx.state !== 'running' && !document.hidden) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } }
export function ligaSom() { quer = true; if (!IND || ctx) return acorda(); try { monta(); } catch (e) { ctx = null; return; } SOM.on = true; acorda(); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, acorda, { passive: true }); document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } else acorda(); }); }
/** chamado a cada quadro do jogo: a escuta fica entre a câmera e o pirata */
export function somJogo(dt) {
  if (!SOM.on || ctx.state === 'suspended' && !SOM.prova) return; SOM.lacos.taverna.quer = SOM.lacos.sanfona.quer = 0; const e = camera.matrixWorld.elements; O.d.set(e[0], e[1], e[2]); O.f.set(-e[8], -e[9], -e[10]); O.p.setFromMatrixPosition(camera.matrixWorld); if (!U.uSubm.value) { _p.copy(JOG.p); _p.y += 1.5; O.p.lerp(_p, CAM.sol ? .92 : JOG.modo === 'leme' ? .8 : .55); }
  ondas(dt); if ((tL += dt) > .07) { ambiente(tL); tL = 0; } if (!UI.menu) acasos(dt); if (POUCO) poda(dt);
}
