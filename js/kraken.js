// O kraken: o mar escurece, os tentáculos sobem em volta do navio, batem no convés e, quando apanham, a cabeça vem ver quem é.
import { THREE, U, Q, PARAM, cena, modelo, remenda, base } from './nucleo.js';
import { alturaMar, carimba, UA } from './agua.js';
import { solta, bolhas, GOTA, NEVOA, AREIA, FUMACA } from './particulas.js';
import { NAVIO } from './navio.js';
import { JOG, CAM } from './jogador.js';
import { toca } from './som.js';
import { pirata, ganha, feito, salvaPerfil } from './perfil.js';
import { aviso, ALVOS, GOLPES, TIROS, MIRAS, naBola } from './acoes.js';
import { FORCA } from './forca.js';
import { cl, sorte, estoura, sacode, machuca, avaria, solto, pele, LUTA, noMar, meioC, espera as seguraMeg } from './feras.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random, floor, exp } = Math, V3 = (x, y, z) => new THREE.Vector3(x, y, z), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const M = 12, L = 20.5, FUNDO = 4.4, LV = Q.nome === 'leve', NT = LV ? 4 : 6, raioT = (s) => 1.12 * max(0, 1 - s) ** .92 + .06;

// ---------------------------------------------------------------- o braço: um tubo com duas fileiras de ventosas, que a placa de vídeo dobra por uma curva
function geoBraco() {
  const P = [], N = [], T = [], I = [], NR = LV ? 34 : 60, NS = LV ? 8 : 13, v = (x, z, s, nx, nz, ns, k, g) => { P.push(x, z, s); N.push(nx, nz, ns); T.push(k, g); return P.length / 3 - 1; };
  for (let i = 0; i <= NR; i++) { const s = i / NR, r = raioT(s), dr = (raioT(min(1, s + .01)) - raioT(max(0, s - .01))) / (.02 * L); for (let j = 0; j <= NS; j++) { const a = j / NS * 2 * PI + PI, c = cos(a), z = sin(a), ch = c > 0 ? .74 : 1; v(c * r * ch, z * r * 1.06, s, c, z, -dr, 0, a / (2 * PI)); if (i && j) { const q = i * (NS + 1) + j, w = q - NS - 1; I.push(w - 1, q, q - 1, w - 1, w, q); } } }
  const perfil = [[1.0, -.10, .9, .2, 0], [1.02, .30, .8, .6, 0], [.86, .46, .1, 1, .5], [.62, .34, -.7, .7, 1], [.30, .10, -.3, .95, 1], [0, .06, 0, 1, 1]], K = LV ? 7 : 11; let s = .03;
  while (s < .965) { const r = raioT(s), e = r * .40; for (const l of [-1, 1]) { const a = l * .50 + (l > 0 ? .0 : 0), cx = cos(a) * r * .74, cz = sin(a) * r * 1.06, s0 = s + (l > 0 ? e * .8 / L : 0), n0 = P.length / 3; for (const [q, h, nq, nh, k] of perfil) for (let j = 0; j < K; j++) { const b = j / K * 2 * PI, u = cos(b), w = sin(b); v(cx + cos(a) * h * e - sin(a) * u * q * e, cz + sin(a) * h * e + cos(a) * u * q * e, s0 + w * q * e / L, cos(a) * nh - sin(a) * u * nq, sin(a) * nh + cos(a) * u * nq, w * nq, .4 + k * .5, 0); } for (let m = 0; m < perfil.length - 1; m++) for (let j = 0; j < K; j++) { const A = n0 + m * K + j, B = n0 + m * K + (j + 1) % K; I.push(A, B, B + K, A, B + K, A + K); } } s += e * 2.15 / L; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
}
const VT = /* glsl */`#include <common>
uniform vec3 uP[${M}],uN[${M}]; varying vec3 vPl; varying vec2 vTp;
vec3 cr(vec3 a,vec3 b,vec3 c,vec3 d,float t){ return .5*((2.*b)+(c-a)*t+(2.*a-5.*b+4.*c-d)*t*t+(3.*b-a-3.*c+d)*t*t*t); }
vec3 crd(vec3 a,vec3 b,vec3 c,vec3 d,float t){ return .5*((c-a)+2.*(2.*a-5.*b+4.*c-d)*t+3.*(3.*b-a-3.*c+d)*t*t); }`;
const CURVA = /* glsl */`float f_=clamp(position.z,0.,1.)*${(M - 1).toFixed(1)}; int i_=int(min(floor(f_),${(M - 2).toFixed(1)})); float t_=f_-float(i_); vec3 a_=uP[max(i_-1,0)], b_=uP[i_], c_=uP[i_+1], d_=uP[min(i_+2,${M - 1})]; vec3 Ce=cr(a_,b_,c_,d_,t_), Te=normalize(crd(a_,b_,c_,d_,t_)), Ne=mix(uN[i_],uN[i_+1],t_); Ne=normalize(Ne-Te*dot(Ne,Te)); vec3 Be=cross(Te,Ne);`;
function pinta(uni) {
  const m = remenda(new THREE.MeshStandardMaterial({ roughness: .3, metalness: 0 }), 'braco', (s) => {
    Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', VT).replace('#include <beginnormal_vertex>', CURVA + ' vec3 objectNormal=normalize(Ne*normal.x+Be*normal.y+Te*normal.z);').replace('#include <begin_vertex>', 'vec3 transformed=Ce+Ne*position.x+Be*position.y; vPl=position; vTp=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nuniform float uFer; uniform vec3 uLume; varying vec3 vPl; varying vec2 vTp;' + (/uniform sampler2D[^;]*uRuido/.test(THREE.ShaderChunk.fog_pars_fragment + THREE.ShaderChunk.common + THREE.ShaderChunk.lights_pars_begin) ? '' : '\nuniform sampler2D uRuido;'))
      .replace('#include <color_fragment>', /* glsl */`float cs=vPl.z*${L.toFixed(1)}, an=atan(vPl.y,vPl.x), n1=texture2D(uRuido,vec2(cs*.11,an*.16)).r, n2=texture2D(uRuido,vec2(cs*.47,an*.48+.3)).r, n3=texture2D(uRuido,vec2(cs*1.7,an*1.6)).r, baixo=smoothstep(1.25,.75,abs(an)+(n2-.5)*.5), rg=mix(.24,.42,n2);
  vec3 pl=vec3(.062,.013,.022)*(.55+.9*n1); pl=mix(pl,vec3(.135,.034,.034),smoothstep(.52,.70,n2)*.7); pl=mix(pl,vec3(.016,.006,.014),smoothstep(.55,.72,n1)*.6); pl=mix(pl,vec3(.30,.150,.125)*(.6+.6*n2),baixo); pl*=.72+.56*n3; pl=mix(pl,pl*1.7+.02,smoothstep(.80,1.,vPl.z));
  if(vTp.x>.2){ float k=(vTp.x-.4)*2.; pl=mix(vec3(.56,.40,.33)*(.8+.4*n3),vec3(.10,.030,.034),smoothstep(.45,.95,k)); rg=.30; } pl=mix(pl,vec3(.75,.10,.05),uFer*.55); diffuseColor.rgb=pl;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rg;')
      .replace('#include <normal_fragment_maps>', '{ float hq=(n3*.22+n2*.9)*step(vTp.x,.2); vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dFdx(hq)*r1+dFdy(hq)*r2); normal=normalize(abs(dt)*normal-gr*.045); }')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uLume*(.10*smoothstep(.62,.70,n2)*smoothstep(.55,.40,abs(abs(an)-1.35))*(.5+.5*sin(cs*1.3-uT*2.4))*step(vTp.x,.2))*(.25*mix(1.,.2,smoothstep(.02,.25,uSolDir.y))+uFer*2.);');
  }); const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = (s) => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', VT).replace('#include <begin_vertex>', CURVA + ' vec3 transformed=Ce+Ne*position.x+Be*position.y;'); }; d.customProgramCacheKey = () => 'bracoS'; m.userData.sombra = d; return m;
}

// ---------------------------------------------------------------- estado
export const KRAKEN = { est: 'longe', prox: PARAM.has('kraken') ? 5 : sorte(420, 640), t: 0, B: [], cab: null, tinta: 0, vivos: 0, golpes: 0, n: NT, luta: false };
let geo = null, geoCab = null, vem = null; const F0 = UA.uFundo.value.clone(), A0 = U.uAgK.value.clone(), PRETO = V3(.0016, .0014, .0028), TURVO = V3(1.15, .62, .52), LUME = V3(.30, 2.6, 1.7);
const LUGAR = [[1, -.62], [-1, -.22], [1, .20], [-1, .52], [1, .80], [-1, -.86]];
function novoBraco(i) { const uni = { uP: { value: Array.from({ length: M }, () => V3()) }, uN: { value: Array.from({ length: M }, () => V3()) }, uFer: { value: 0 }, uLume: { value: LUME } }, mat = pinta(uni), m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = mat.userData.sombra; m.visible = false; m.name = 'braco'; cena.add(m); return { i, m, uni, P: uni.uP.value, N: uni.uN.value, lado: LUGAR[i][0], z: LUGAR[i][1], est: 'fundo', t: 0, T: 0, e: 0, a: 1, r: 0, s: 0, vida: 2, corte: 3, f: random() * 9, agita: 1 }; }
const _d = V3(), _n = V3(), _p = V3();
function curva(b, dt, lb) {
  const N = NAVIO, sN = sin(N.dir), cN = cos(N.dir), x = b.lado * (N.f.meia + 2.5), z = b.z * meioC() * .82, bx = N.x + cN * x + sN * z, bz = N.z - sN * x + cN * z, w = alturaMar(bx, bz), h = L / (M - 1), px = -cN * b.lado, pz = sN * b.lado, t = U.uT.value, E = b.e, P = b.P, Nn = b.N; b.bx = bx; b.bz = bz; b.w = w; P[0].set(bx, w - FUNDO - (1 - E) * (L - FUNDO + 1.5), bz); let an = null;
  for (let i = 0; i < M; i++) {
    const u = i / (M - 1), l = u * L, on = (.22 * sin(t * 1.25 + b.f - 5.2 * u) + .10 * sin(t * 2.7 + b.f * 2 - 9 * u)) * u * b.agita, th = b.a * (b.i % 2 ? -.52 + .85 * u + (2.6 + .5 * sin(b.f * 5)) * u ** 4 + on : -.34 + .30 * u + (3.3 + .7 * sin(b.f * 3)) * u ** 5 + on) + b.r * (-.42 - 1.05 * u + 2.9 * u ** 4 + on * .5) + b.s * (1.62 * ss(lb - 1.9, lb + 1.5, l) + .33 * ss(lb + 1.1, lb + 2.4, l) - .33 * ss(lb + 3.3, lb + 5.0, l) + .5 * u ** 9 + .04 * sin(t * 5 + b.f) * u), fi = (.34 * sin(t * .9 + b.f * 1.7 - 4 * u) * u + .06 * sin(t * 3.1 + b.f)) * (1 - b.s * .8) * b.agita;
    const c = cos(th), s = sin(th), cf = cos(fi), sf = sin(fi); if (i) { _d.set((s * px * cf + pz * sf), c * cf, (s * pz * cf - px * sf)).normalize(); if (an) _p.copy(an).add(_d).normalize(); else _p.copy(_d); P[i].copy(P[i - 1]).addScaledVector(_p, h); an = (an || V3()).copy(_d); } else an = V3(s * px * cf + pz * sf, c * cf, s * pz * cf - px * sf).normalize(); Nn[i].set(c * px, -s, c * pz);
  }
}
/** distância de um ponto até o braço (menos a grossura) */
function longeDo(b, p) { let r = 99; for (let i = 0; i < M - 1; i++) { _d.subVectors(b.P[i + 1], b.P[i]); const k = cl(_n.subVectors(p, b.P[i]).dot(_d) / _d.lengthSq(), 0, 1), d = _n.addScaledVector(_d, -k).length() - raioT((i + k) / (M - 1)); if (d < r) r = d; } return r; }
const muda = (b, e, T = 0) => { b.est = e; b.t = 0; b.T = T; b.fez = 0; };
function sangra(p, n = 18) { for (let i = 0; i < n; i++) solta(random() < .6 ? AREIA : FUMACA, p.x, p.y, p.z, (random() - .5) * 6, 1 + random() * 5, (random() - .5) * 6, 1, random() < .6 ? .06 : .30, { cresce: .7, grav: 8, ar: .6, op: .85 }); }
function perde(b) { muda(b, 'morre', 2.6); b.agita = 3.4; KRAKEN.vivos--; toca('feras', 'rugido', { p: b.P[3], ref: 60, v: 1, t: .82, longe: true }); }
function tiro(p, v, agua) {
  if (!KRAKEN.luta) return false; const C = KRAKEN.cab; if (C && C.e > .5 && hypot(p.x - C.p.x, (p.y - C.p.y - 3.6) * .8, p.z - C.p.z) < 5) { KRAKEN.golpes += FORCA.canhao; C.uni.uFer.value = 1; sangra(p, 26); toca('feras', 'rugido', { p: C.p, ref: 60, v: 1.3, t: .74, longe: true }); if (KRAKEN.golpes >= 4) vence(); return true; }
  if (agua) return false; for (const b of KRAKEN.B) if (b.e > .4 && b.est !== 'morre' && b.est !== 'fundo' && longeDo(b, p) < 1.5) { b.uni.uFer.value = 1; sangra(p); if ((b.vida -= FORCA.canhao) <= 0) perde(b); else { b.s = min(b.s, .2); muda(b, 'solta', 1.2); toca('feras', 'mordida', { p, ref: 30, v: .7 }); } return true; } return false;
}
function espada() { // o golpe do pirata alcança um braço que esteja perto?
  if (!KRAKEN.luta) return false; _p.set(JOG.p.x + sin(JOG.yaw) * 1.0, JOG.p.y + 1.1, JOG.p.z + cos(JOG.yaw) * 1.0); const q = _p.clone(); for (const b of KRAKEN.B) if (b.e > .4 && b.est !== 'morre' && b.est !== 'fundo' && longeDo(b, q) < 1.15) { b.uni.uFer.value = 1; sangra(q, 12); toca('feras', 'mordida', { p: q, ref: 10, v: .8, t: 1.4 }); if ((b.corte -= FORCA.espada) <= 0) perde(b); return true; } return false;
}
ALVOS.push(tiro); GOLPES.push(espada); const _k = _p.clone(); MIRAS.push(() => { if (!KRAKEN.luta) return null; const C = KRAKEN.cab; if (C && C.e > .5) return _k.copy(C.p).setY(C.p.y + 3.6); for (const b of KRAKEN.B) if (b.e > .4 && b.est !== 'morre' && b.est !== 'fundo') return b.P[M >> 1]; return null; });
TIROS.push((o, d, mx) => { // a pistola fura um braço ou arranha a cabeça
  if (!KRAKEN.luta) return null; let m = null; const tenta = (x, y, z, r, b) => { const t = naBola(o, d, x, y, z, r); if (t !== null && t < mx && (!m || t < m.t)) m = { t, b }; }; for (const b of KRAKEN.B) if (b.e > .4 && b.est !== 'morre' && b.est !== 'fundo') for (let i = 1; i < M; i++) { const q = b.P[i]; tenta(q.x, q.y, q.z, raioT(i / (M - 1)) * 1.15 + .05, b); } const C = KRAKEN.cab; if (C && C.e > .5) tenta(C.p.x, C.p.y + 3.6, C.p.z, 3.2, null);
  return m && { t: m.t, faz: (p) => { sangra(p, 10); toca('feras', 'mordida', { p, ref: 18, v: .8, t: 1.3 }); const b = m.b; if (b) { b.uni.uFer.value = 1; if ((b.corte -= FORCA.pistola * .6) <= 0) perde(b); } else { C.uni.uFer.value = .8; KRAKEN.golpes += FORCA.pistola * .1; if (KRAKEN.golpes >= 4) vence(); } } };
});
function vence() { const K = KRAKEN; if (!K.luta) return; K.luta = false; K.est = 'vai'; K.t = 0; for (const b of K.B) if (b.est !== 'fundo') { muda(b, 'morre', 3); b.agita = 3; } const q = floor(sorte(420, 640)); feito('kraken'); toca('feras', 'rugido', { p: K.cab ? K.cab.p : JOG.p, ref: 80, v: 1.4, t: .62, longe: true }); setTimeout(() => { ganha(pirata(), q); salvaPerfil(); JOG.som('moedas'); aviso(`O kraken fugiu ferido! Ele largou ${q} moedas de ouro no convés.`); }, 2600); }
function embora(txt) { const K = KRAKEN; K.luta = false; K.est = 'vai'; K.t = 0; for (const b of K.B) if (b.est !== 'fundo') muda(b, 'morre', 2.4); if (txt) aviso(txt); }

function comeca() {
  const K = KRAKEN; if (!geo) geo = geoBraco(); while (K.B.length < NT) K.B.push(novoBraco(K.B.length)); if (!K.cab && geoCab) { const mat = pele(CAB), m = new THREE.Mesh(geoCab, mat); m.matrixAutoUpdate = false; m.visible = false; m.castShadow = true; m.frustumCulled = false; cena.add(m); K.cab = { m, uni: mat.userData.uni, p: V3(), e: 0, dir: 0 }; K.cab.uni.uNado.value.set(0, 0, 0, 0); }
  K.est = 'tinta'; K.t = 0; K.vivos = NT; K.golpes = 0; K.luta = true; K.lado = random() < .5 ? -1 : 1; K.ataque = 7.5; K.tT = 5; K.dito = 0; for (const b of K.B) { b.est = 'espera'; b.t = 0; b.T = 3.2 + b.i * .62; b.e = 0; b.a = 1; b.r = b.s = 0; b.vida = 2; b.corte = 3; b.agita = 1; b.f = random() * 9; } if (K.cab) K.cab.e = 0;
  toca('feras', 'geme', { p: _p.set(NAVIO.x, -14, NAVIO.z), ref: 60, v: 1.4, t: .8 }); aviso('O mar ficou preto como tinta. Alguma coisa segurou o navio…');
}
const CAB = { tam: 13, boca: [0, 0], olho: [.1554, .1662, .1277, .0615], eixo: [-.622, .783], costas: [.085, .020, .032], barriga: [.40, .24, .21], brasa: 2, lume: [.10, 1.05, .68] };
export const carregaKraken = () => (vem = vem || modelo('kraken').then((g) => { geoCab = solto(g); }).catch(() => { setTimeout(() => { vem = null; }, 9000); }));

export function atualizaKraken(dt, joga) {
  const K = KRAKEN, N = NAVIO; dt = min(dt, .06); if (K.est === 'longe') { if (K.tinta > 0) { K.tinta = max(0, K.tinta - dt * .25); tinge(K.tinta); } if (joga && noMar(430)) { if (LUTA.livre()) K.prox -= dt; if (K.prox < 40) carregaKraken(); if (K.prox <= 0 && geoCab && LUTA.livre()) comeca(); } return; }
  K.t += dt; seguraMeg(150); K.tinta = cl(K.tinta + dt * (K.luta ? .34 : -.22), 0, 1); tinge(K.tinta); const ativos = K.B.reduce((n, b) => n + (b.e > .5 ? 1 : 0), 0); if (K.luta) { N.vel *= exp(-dt * .9 * min(1, .25 + ativos / NT)); LUTA.nome = 'Kraken'; LUTA.v = (K.vivos + max(0, 4 - K.golpes)) / (NT + 4); LUTA.on = K.t > 3; } else LUTA.on = false;
  if (K.luta && joga && !noMar(170)) embora('O kraken soltou o navio e voltou para o fundo.'); if (K.luta && K.t > 170) embora('O kraken cansou e afundou na escuridão.');
  if (K.luta && (K.tT -= dt) <= 0) { K.tT = 2.35; toca('feras', 'tambor', { v: .62 }); }
  const am = N.y + N.f.ao + 1.05, lb = FUNDO + am + .12; let livre = [];
  for (const b of K.B) {
    if (b.est === 'fundo') { b.m.visible = false; continue; } b.t += dt; const ir = (a, r, s, v) => { const k = 1 - exp(-dt * v); b.a += (a - b.a) * k; b.r += (r - b.r) * k; b.s += (s - b.s) * k; }; b.uni.uFer.value = max(0, b.uni.uFer.value - dt * 2.2);
    if (b.est === 'espera') { if (b.t > b.T) { muda(b, 'sobe'); } else { b.m.visible = false; continue; } }
    if (b.est === 'sobe') { if (!b.fez) { b.fez = 1; const N_ = N, x = b.lado * (N_.f.meia + 2.5), z = b.z * meioC() * .82, sx = N_.x + cos(N_.dir) * x + sin(N_.dir) * z, sz = N_.z - sin(N_.dir) * x + cos(N_.dir) * z; estoura(sx, sz, .55); toca('feras', 'salto', { p: _p.set(sx, 1, sz), ref: 40, v: .8, t: 1.25 }); if (JOG.aBordo) CAM.tremor = max(CAM.tremor, .3); } b.e += (1.02 - b.e) * min(1, dt * 1.9); if (b.e > .97) { b.e = 1; muda(b, 'balanca'); } }
    else if (b.est === 'balanca') { ir(1, 0, 0, 2.2); livre.push(b); }
    else if (b.est === 'recua') { ir(0, 1, 0, 2.6); if (b.t > b.T) { muda(b, 'bate'); toca('feras', 'rugido', { p: b.P[6], ref: 40, v: .55, t: .8 }); } }
    else if (b.est === 'bate') { ir(0, 0, 1, 9.5); if (b.s > .955 && !b.fez) { b.fez = 1; batida(b, am); muda(b, 'deitado', sorte(3.2, 5)); } }
    else if (b.est === 'deitado') { ir(0, 0, 1, 9); N.vb += b.lado * .05 * dt; if (b.t > b.T) muda(b, 'solta', 1.5); }
    else if (b.est === 'solta') { ir(1, 0, 0, 1.8); if (b.t > b.T) muda(b, 'balanca'); }
    else if (b.est === 'morre') { ir(.6, .4, 0, 3); if (b.t > .9) b.e -= dt * .62; if (b.e <= 0) { b.e = 0; b.est = 'fundo'; b.m.visible = false; continue; } }
    b.m.visible = true; curva(b, dt, lb); if ((b.tE = (b.tE || 0) - dt) <= 0) { b.tE = .12; carimba(b.bx, b.bz, 1.5, 1.5, random() * 6, .5); if (random() < .3) bolhas(b.bx, b.w - 1, b.bz, 3, .6); }
  }
  if (K.luta && livre.length && (K.ataque -= dt) <= 0) { const b = livre[floor(random() * livre.length)]; muda(b, 'recua', 1.15); K.ataque = sorte(2.4, 4.2); }
  cabeca(dt, K, N);
  if (K.luta && K.vivos <= 0) vence(); if (K.est === 'vai' && K.t > 6 && K.B.every((b) => b.est === 'fundo') && (!K.cab || K.cab.e <= 0)) { K.est = 'longe'; K.prox = sorte(700, 1100); }
}
function batida(b, am) { // o braço cai atravessado no convés
  const K = KRAKEN; sacode(b.lado * .42, .05, .9); toca('feras', 'quebra', { p: b.P[7], ref: 30, v: 1.1 }); toca('feras', 'mordida', { p: b.P[7], ref: 30, v: .8, t: .7 }); for (let i = 5; i < M; i++) { const p = b.P[i]; for (let k = 0; k < (LV ? 2 : 5); k++) solta(random() < .6 ? AREIA : GOTA, p.x, p.y, p.z, (random() - .5) * 5, 1.5 + random() * 4, (random() - .5) * 5, 1.2, random() < .6 ? .06 : .035, { cresce: .1, grav: 9, ar: .3, op: 1 }); solta(NEVOA, p.x, p.y, p.z, (random() - .5) * 3, 1, (random() - .5) * 3, .8, .45, { cresce: 1.2, grav: 2, ar: 1.2, op: .2 }); }
  _p.set(JOG.p.x, JOG.p.y + .9, JOG.p.z); if (JOG.aBordo && longeDo(b, _p) < 1.0) { const c = cos(NAVIO.dir), s = sin(NAVIO.dir); machuca(.34, random() < .5 ? s : -s, random() < .5 ? c : -c); } if (avaria(({ galeao: .09, bergantim: .11, chalupa: .14 })[NAVIO.id] || .1, 'O kraken esmagou o casco!')) { embora(); return; } if (!K.dito) { K.dito = 1; aviso('Golpeie o tentáculo com a espada ou acerte com os canhões!'); }
}
function cabeca(dt, K, N) {
  const C = K.cab; if (!C) return; const sobe = K.luta && (K.vivos <= NT / 2 || K.t > 48); if (sobe && C.e === 0) { const sN = sin(N.dir), cN = cos(N.dir), x = K.lado * (N.f.meia + 18); C.p.set(N.x + cN * x + sN * 3, 0, N.z - sN * x + cN * 3); C.dir = atan2(N.x - C.p.x, N.z - C.p.z); estoura(C.p.x, C.p.z, 1.6); toca('feras', 'salto', { p: C.p, ref: 70, v: 1.4, t: .8, longe: true }); toca('feras', 'rugido', { p: C.p, ref: 80, v: 1.3, t: .66, atraso: .8, longe: true }); aviso('A cabeça do kraken! Mire nela: quatro tiros e ele foge.'); }
  if (C.e === 0 && !sobe) { C.m.visible = false; return; } C.e = cl(C.e + dt * (K.luta ? .46 : -.30), .0001, 1); if (!K.luta && C.e <= .001) { C.e = 0; C.m.visible = false; return; }
  const w = alturaMar(C.p.x, C.p.z), t = U.uT.value, k = C.e * C.e * (3 - 2 * C.e), al = atan2(N.x - C.p.x, N.z - C.p.z); let g = al - C.dir; g = (g + PI * 3) % (2 * PI) - PI; C.dir += g * min(1, dt * .8); const y = w - 13.5 * (1 - k) - .25 + .35 * sin(t * .8), a = .07 * sin(t * .55) - (1 - k) * .25, f = _d.set(sin(C.dir) * cos(a), sin(a), cos(C.dir) * cos(a)), z = V3(-cos(C.dir), 0, sin(C.dir)), u = _n.crossVectors(z, f); C.m.matrix.makeBasis(f, u, z); const e = 1 + .012 * sin(t * 1.6); C.m.matrix.scale(_p.set(e * 1.22, 1.22, e * 1.22)).setPosition(C.p.x, y, C.p.z); C.m.matrixWorld.copy(C.m.matrix); C.m.visible = true; C.uni.uNado.value.w = t; C.uni.uFer.value = max(0, C.uni.uFer.value - dt * 1.6);
  if ((C.tE = (C.tE || 0) - dt) <= 0) { C.tE = .1; for (let i = 0; i < 2; i++) { const q = random() * 6.283; carimba(C.p.x + sin(q) * 4.4, C.p.z + cos(q) * 4.4, 2.4, 1.8, q, .5); } }
}
function tinge(k) { UA.uTinta.value = k; UA.uFundo.value.copy(F0).lerp(PRETO, k); U.uAgK.value.copy(A0).lerp(TURVO, k); }
export function deslocaKraken(dx, dz) { const K = KRAKEN; if (K.est === 'longe') return; for (const b of K.B) for (const p of b.P) { p.x += dx; p.z += dz; } if (K.cab) { K.cab.p.x += dx; K.cab.p.z += dz; } }
export function tiraKraken() { const K = KRAKEN; if (K.est === 'longe') return; K.est = 'longe'; K.prox = sorte(300, 500); K.luta = false; LUTA.on = false; for (const b of K.B) { b.est = 'fundo'; b.e = 0; b.m.visible = false; } if (K.cab) { K.cab.e = 0; K.cab.m.visible = false; } K.tinta = 0; tinge(0); }
if (PARAM.has('fera')) window.KRAKEN = Object.assign(KRAKEN, { comeca, tiro, espada, vence, muda, passa: (s) => { for (let i = 0; i < s * 20; i++) atualizaKraken(.05, true); } }); void abs, base;
