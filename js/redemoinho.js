// Perigos da tempestade em alto-mar: o redemoinho que suga o navio e o furacão que desce da nuvem e anda sobre a água.
import { THREE, U, V3, V4, Q, cena, cenaTransp, camera, GLSL } from './nucleo.js';
import { T as TELA, P } from './pos.js';
import { TEMPO, RED, correnteza } from './clima.js';
import { TEMPOS } from './tempo.js';
import { MAR } from './mundo.js';
import { NAVIO } from './navio.js';
import { JOG, CAM } from './jogador.js';
import { alturaMar, normalMar, carimba } from './agua.js';
import { solta, GOTA, NEVOA, AREIA } from './particulas.js';
import { OBJ } from './objetos.js';
import { FROTA, livre } from './frota.js';
import { estraga } from './batalha.js';
import { avaria, sacode, machuca, lutaNoMar } from './feras.js';
import { TRIP } from './tripulacao.js';
import { aviso, alerta } from './acoes.js';
import { feito } from './perfil.js';
import { naFolha } from './som.js';
const { min, max, abs, sin, cos, hypot, atan2, random, PI, exp, sign } = Math, cl = (v, a, b) => min(b, max(a, v)), sorte = (a, b) => a + (b - a) * random(), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, volta = (a) => atan2(sin(a), cos(a));
const LEVE = Q.nome === 'leve', ox = () => U.uOrig.value.x, oz = () => U.uOrig.value.y;
/** est: '' nada, 'nasce', 'vive', 'morre'; tipo 1 redemoinho, 2 furacão; perto = distância até o navio; prox = quanto falta para o próximo (s) */
export const VORA = { est: '', tipo: 0, t: 0, dura: 0, prox: 26, ant: 0, perto: 1e9, dir: 0, seed: 0, tD: 0, tG: 0, entrou: false, desce: 0, forca: 0, quer: null };
/** alguém da tripulação grita */
const grita = (k, quem) => { const L = TRIP.L || [], m = L.find((q) => quem.includes(q.quem)) || L[0]; if (m && JOG.aBordo) m.g.diz(naFolha('vozes', m.quem + '_' + k) ? k : 'perigo'); };

// ---------------------------------------------------------------- nascer, viver e morrer
const FAIXA = { 1: { r: 78, longe: [235, 290], nasce: 12, vive: [78, 104], morre: 9 }, 2: { r: 34, longe: [430, 560], nasce: 9, vive: [88, 118], morre: 8 } };
/** acha um lugar de mar aberto e fundo mais ou menos à frente do navio (lugar da ilha em uso) */
function acha(d, folga) { const N = NAVIO; for (let k = 0; k < 14; k++) { const a = N.dir + sorte(-.30, .30) * (1 + k * .55), x = N.x + sin(a) * d, z = N.z + cos(a) * d; if (livre(x + ox(), z + oz(), folga)) return [x, z]; } return null; }
/** começa um perigo: tipo 1 (redemoinho) ou 2 (furacão); d = a que distância; em = lugar certo (para as fotos) */
export function chamaPerigo(tipo, d = 0, em = null) {
  const F = FAIXA[tipo], q = em || acha(d || sorte(...F.longe), tipo === 1 ? 130 : 170); if (!q) return false; const V = VORA; Object.assign(V, { est: 'nasce', tipo, t: 0, dura: sorte(...F.vive), entrou: false, tD: 0, tG: 0, desce: 0, forca: 0, seed: random() * 99, dir: atan2(NAVIO.x - q[0], NAVIO.z - q[1]) }); Object.assign(RED, { x: q[0], z: q[1], r: F.r, k: 0, tipo });
  if (tipo === 1) { alerta('Redemoinho à frente! Vire o leme e fuja dele com as velas cheias.'); grita('redemoinho', ['domingos', 'anselmo', 'tico']); } else { alerta('Furacão no mar! Não deixe ele alcançar o navio.'); grita('furacao', ['nina', 'anselmo', 'tico']); } JOG.som('perigo', tipo); return true;
}
export function tiraPerigo() { Object.assign(VORA, { est: '', tipo: 0, forca: 0, desce: 0, perto: 1e9 }); RED.k = 0; RED.tipo = 0; for (const o of LIXO) o.m.visible = false; if (tubo) tubo.g.visible = false; }
/** o navio passou raspando e escapou */
const escapou = () => { if (VORA.entrou) { feito('tormenta'); aviso(VORA.tipo === 1 ? 'Escapamos do redemoinho! Bela manobra, capitão.' : 'O furacão ficou para trás. Bela manobra, capitão!'); const m = (TRIP.L || []).find((q) => q.quem === 'tico' || q.quem === 'nina'); if (m && JOG.aBordo) m.g.diz('pronto'); } };
export function atualizaPerigo(dt, joga) {
  const V = VORA, N = NAVIO, noMar = !N.atracado && !N.manobra && !N.amarra && N.id && (JOG.aBordo || JOG.modo === 'nado'); if (!V.est) { if (joga && noMar && MAR.costa > 330 && TEMPO.mar > .74 && !lutaNoMar()) { if ((V.prox -= dt) <= 0) { const t = V.ant === 1 ? 2 : V.ant === 2 ? 1 : random() < .5 ? 1 : 2; V.prox = chamaPerigo(t) ? 1 : 6; } } else if (TEMPO.mar < .3) V.prox = sorte(18, 40); if (tubo && tubo.g.visible) tubo.g.visible = false; return; }
  const F = FAIXA[V.tipo]; V.t += dt; V.perto = hypot(RED.x - N.x, RED.z - N.z);
  if (V.est === 'nasce') { const k = V.t / F.nasce; V.desce = ss(0, 1, k); RED.k = V.tipo === 1 ? ss(0, 1, k) : ss(.72, 1.15, k); V.forca = RED.k; if (k >= 1.15) { V.est = 'vive'; V.t = 0; } }
  else if (V.est === 'vive') { RED.k = V.forca = V.desce = 1; if (V.t > V.dura || (TEMPO.mar < .5 && !V.fica) || V.perto > 950) { V.est = 'morre'; V.t = 0; } }
  else { const k = V.t / F.morre; RED.k = V.forca = 1 - ss(0, 1, k); V.desce = 1 - ss(.1, 1, k); if (k >= 1) { V.ant = V.tipo; V.prox = sorte(45, 85); escapou(); tiraPerigo(); return; } }
  if (V.tipo === 2) anda(dt); if (joga) sofre(dt); if (V.tipo === 1) { lixo(dt); vapor(dt); } else borrifa(dt); pinta();
}
/** o furacão vagueia, mas tende a vir na direção do navio; desvia das ilhas */
function anda(dt) {
  const V = VORA, t = U.uT.value; if (V.est === 'nasce' && V.t < 7) return; let a = atan2(NAVIO.x - RED.x, NAVIO.z - RED.z) + sin(t * .19 + V.seed) * .95 + sin(t * .067 + V.seed * 3) * .5; if (V.t > V.dura * .72) a += PI * .8; const X = RED.x + ox(), Z = RED.z + oz(); for (let k = 0; k < 6 && !livre(X + sin(a) * 90, Z + cos(a) * 90, 90); k++) a += .7;
  V.dir += cl(volta(a - V.dir), -.28 * dt, .28 * dt); const v = 7.4 * V.forca; RED.x += sin(V.dir) * v * dt; RED.z += cos(V.dir) * v * dt;
}
/** o que ele faz com quem está perto */
const _p = V3(), _d = V3(); function sofre(dt) {
  const V = VORA, N = NAVIO, K = RED.k, d = V.perto, meio = V.tipo === 1 ? RED.r * .24 : 15 + N.f.meia, borda = V.tipo === 1 ? RED.r * .9 : 95; if (N.atracado) return;
  if (!V.entrou && d < borda && K > .5) { V.entrou = true; if (V.tipo === 1) { alerta('O mar está puxando o navio! Aponte a proa para fora e solte as velas.'); grita('puxa', ['anselmo', 'domingos', 'nina']); } else grita('segura', ['domingos', 'ruivo', 'tico']); }
  if (JOG.aBordo && d < borda) CAM.tremor = max(CAM.tremor, K * (.05 + .22 * (1 - d / borda) ** 1.5)); if (d < borda && (V.tG -= dt) < 0) { V.tG = sorte(1.5, 3.2); const k = K * (1 - d / borda); sacode(sorte(-.10, .10) * (.5 + k), sorte(-.03, .03) * (.5 + k), .15 + .25 * k); }
  if (d < meio && K > .45 && (V.tD -= dt) < 0) { V.tD = V.tipo === 1 ? 1.25 : .95; _p.set(N.x + sin(N.dir) * sorte(-9, 11), N.y + N.f.ao * .7, N.z + cos(N.dir) * sorte(-9, 11)); for (let i = 0; i < (LEVE ? 8 : 18); i++) solta(AREIA, _p.x, _p.y, _p.z, sorte(-5, 5), sorte(2, 9), sorte(-5, 5), 1.7, sorte(.06, .15), { cresce: .1, grav: 9, ar: .3, op: 1 }); JOG.som('quebra', _p, V.tipo); sacode(sorte(.16, .30) * (random() < .5 ? 1 : -1), sorte(-.06, .06), .75); if (avaria((V.tipo === 1 ? .066 : .055) * K * sorte(.8, 1.2))) { V.entrou = false; tiraPerigo(); V.prox = 200; return; } }
  if (JOG.modo === 'nado') { const e = hypot(JOG.p.x - RED.x, JOG.p.z - RED.z); if (e < RED.r * .16 && (V.tN = (V.tN || 0) - dt) < 0) { V.tN = 1.1; machuca(.14, sorte(-2, 2), sorte(-2, 2)); } }
  for (const n of FROTA) { const e = hypot(n.x - ox() - RED.x, n.z - oz() - RED.z); if (e < meio && n.vida > 0 && n.est !== 'afunda') estraga(n, .055 * dt * K, null, null); }
}

// ---------------------------------------------------------------- destroços que rodam no redemoinho
const LIXO = []; function criaLixo() { for (const [n, e, dy, rx] of [['barril', 1.2, -.28, PI / 2], ['caixote1', 1.1, -.4, .3], ['barril', 1.15, -.28, PI / 2], ['caixote1', .95, -.35, .7], ['barrilb', 1.2, -.28, PI / 2], ['remo', 1, 0, 0], ['caixote1', 1.05, -.4, 1.2], ['barril', 1.2, -.28, PI / 2]]) { const o = OBJ[n]; if (!o) continue; const m = new THREE.Mesh(o.geo[0], o.mat); m.visible = false; m.rotation.order = 'YXZ'; m.frustumCulled = false; cena.add(m); LIXO.push({ m, e, dy, rx, a: random() * 6.28, r: 0, vr: sorte(-.7, .7), y: 0 }); }
  const g = new THREE.CylinderGeometry(.24, .30, 9, 9, 1), mt = new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: .9 }); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(g, mt); m.visible = false; m.rotation.order = 'YXZ'; cena.add(m); LIXO.push({ m, e: 1 - i * .22, dy: .02, rx: PI / 2, a: random() * 6.28, r: 0, vr: sorte(-.4, .4), y: 0, tora: true }); } }
const _n = V3(), _up = V3(0, 1, 0), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
function lixo(dt) { if (!LIXO.length) criaLixo(); const vis = RED.k > .25 && V_perto(560); for (const o of LIXO) { o.m.visible = vis; if (!vis) continue; if (o.r <= RED.r * .07) { o.r = RED.r * sorte(.55, .92); o.a = random() * 6.28; } const x = RED.x + sin(o.a) * o.r, z = RED.z + cos(o.a) * o.r, c = correnteza(x, z), v = hypot(c[0], c[1]); o.r -= dt * (.7 + 2.2 * (1 - o.r / RED.r)); o.a -= dt * v / max(o.r, 4) * .95; const y = alturaMar(x, z) + o.dy; o.y = o.y ? o.y + (y - o.y) * min(1, dt * 6) : y; o.m.position.set(x, o.y, z); o.m.scale.setScalar(o.e * min(1, RED.k * 1.4)); normalMar(x, z, 1.2, _n); _q1.setFromUnitVectors(_up, _n); _e.set(o.rx, o.a + PI / 2 + o.vr * U.uT.value * .3, 0); o.m.quaternion.copy(_q1).multiply(_q2.setFromEuler(_e)); } }
const V_perto = (d) => hypot(camera.position.x - RED.x, camera.position.z - RED.z) < d;
/** névoa arrancada das paredes d'água e a coluna de borrifo no meio */
let tV = 0; function vapor(dt) { if (!V_perto(230) || U.uSubm.value > .5) return; tV += dt * (LEVE ? 14 : 34) * RED.k; while (tV > 1) { tV--; const no = random() < .4, a = random() * 6.283, r = RED.r * (no ? sorte(.02, .13) : sorte(.16, .85)), x = RED.x + sin(a) * r, z = RED.z + cos(a) * r, y = alturaMar(x, z), c = correnteza(x, z); solta(NEVOA, x, y + .3, z, c[0] * .8, no ? sorte(3, 7.5) : sorte(.4, 1.6), c[1] * .8, no ? sorte(1.4, 2.4) : sorte(.9, 1.7), no ? sorte(.8, 1.7) : sorte(.4, 1.0), { cresce: no ? 1.6 : 1.1, grav: no ? 1.6 : .8, ar: .35, op: no ? .38 : .26 }); if (!no && random() < .3) solta(GOTA, x, y + .2, z, c[0], sorte(1, 3.4), c[1], .9, sorte(.03, .07), { grav: 9.8, ar: .3 }); } }

// ---------------------------------------------------------------- o furacão: uma coluna de vapor que gira, do mar até a nuvem
const ALT = 330; let tubo = null;
const FORMA = /* glsl */`uniform vec4 uTr,uTv; uniform float uTk; const float ALT=${ALT.toFixed(1)};
vec2 eixo(float y){ float u=clamp(y/ALT,0.,1.2); return uTr.xy+uTv.xy*u*u+vec2(sin(y*.021-uT*.62+uTv.w),cos(y*.017-uT*.51+uTv.w*1.7))*(17.*u*(1.-.45*u)+.9); }
float raio(float y){ float u=max(y,0.)/ALT, ponta=1.-uTr.w; float r=5.6+10.*u+78.*pow(u,3.1)+5.*exp(-max(y,0.)/5.); return r*clamp((u-ponta)/.26+4.*smoothstep(.84,1.,uTr.w),0.,1.); }
float cobre(float y){ return raio(y)*1.75+1.5+31.*exp(-max(y,0.)/14.)*uTk; }
`;
function criaTubo() {
  const NA = LEVE ? 18 : 28, NY = LEVE ? 26 : 44, p = [], ix = []; for (let j = 0; j <= NY; j++) { const u = (j / NY) ** 1.55; for (let i = 0; i <= NA; i++) { const a = i / NA * 2 * PI; p.push(cos(a), u, sin(a)); } } for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); const un = Object.assign({ tCop: { value: null }, uTam: P.uTam, uTr: { value: V4() }, uTv: { value: V4() }, uTk: { value: 0 }, uDentro: { value: 0 } }, U), PASSOS = { leve: 10, media: 22, alta: 34, ultra: 44 }[Q.nome] || 22;
  const op = { uniforms: un, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const mt = new THREE.ShaderMaterial({ ...op, vertexShader: GLSL + FORMA + 'varying vec3 vMundo; void main(){ float y=-3.+position.y*(ALT*1.06); vec2 c=eixo(y); vMundo=vec3(c.x+position.x*cobre(y),uMare+y,c.y+position.z*cobre(y)); gl_Position=projectionMatrix*viewMatrix*vec4(vMundo,1.); }',
    fragmentShader: GLSL + FORMA + /* glsl */`varying vec3 vMundo; uniform sampler2D tCop; uniform vec4 uTam; uniform float uDentro;
    void main(){ vec3 rd=vMundo-cameraPosition; float te=length(rd); rd/=te; float y0=vMundo.y-uMare, Rp=cobre(y0); vec2 n=(vMundo.xz-eixo(y0))/max(Rp,.1); float lh=max(length(rd.xz),.12), cd=abs(dot(n,rd.xz/lh))*2.*Rp/lh, t0=te, t1=te+cd; if(uDentro>.5){ t1=te; t0=max(te-cd,.3); }
     float cz=dot(rd,-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])); t1=min(t1,texture2D(tCop,gl_FragCoord.xy*uTam.zw).a/max(cz,.05)); if(t1<=t0) discard;
     float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), ds=(t1-t0)/float(PASSOS), T=1.; vec3 C=vec3(0.), am=ceuEm(vec3(0.,1.,0.),6.), ho=ceuEm(normalize(vec3(rd.x,max(rd.y,.05),rd.z)),4.); am=mix(am,vec3(dot(am,vec3(.3,.59,.11))),.62)*(1.+uTemp.w*1.6); vec2 sl=normalize(uSolDir.xz+vec2(.001,.7)); float tq=smoothstep(.93,1.,uTr.w);
     for(int i=0;i<PASSOS;i++){ vec3 p=cameraPosition+rd*(t0+(float(i)+jt)*ds); float y=p.y-uMare; if(y<-1.5||y>ALT*1.04) continue; vec2 q=p.xz-eixo(y); float r=length(q), R=max(raio(y),.05), a=atan(q.y,q.x)*.15915494, u=y/ALT, gi=uT*.40*min(11./(R+4.),1.);
      float n1=textureLod(uRuido,vec2(a*2.+gi*2.-y*.0052,y*.0056+uT*.085+r/R*.09),0.).r, n2=textureLod(uRuido,vec2(a*5.+gi*5.-y*.016,y*.021+uT*.19),0.).g, x=r/R+(n1-.5)*.95+(n2-.5)*.42;
      float fx=.5+.5*sin(6.2831853*(a*2.+gi*2.-y*.0135)+n1*7.), fg=.5+.5*sin(6.2831853*(a*5.+gi*5.-y*.041)+n2*8.), ba=fx*.62+fg*.38; float d=smoothstep(1.18,.70,x)*(.50+.95*smoothstep(.20,.80,x))*(.40+.9*n2)*(.55+.80*ba)*smoothstep(1.02,.70,u)*step(.06,R)*3.1/max(R,3.5);
      float sa=exp(-max(y,0.)/10.)*smoothstep(34.,9.,r+(n1-.5)*24.)*(.06+2.3*n2*n2)*tq*.25; d+=sa; if(d<.0006) continue;
      float lado=.5+.5*dot(q/max(r,.1),sl), fio=.72+.55*n2*n1*2.; vec3 c=am*mix(vec3(.15,.165,.185),vec3(.80,.84,.88),clamp(lado*.52+.16*fio+(ba-.5)*.62,0.,1.))*mix(.80,1.35,exp(-max(y,0.)/26.)); c=mix(c,am*vec3(.92,.98,1.03)*(.72+.75*n2),clamp(sa/max(d,.0005),0.,1.)*.85); c=mix(c,ho*(.52+.34*lado),smoothstep(.30,.86,u)); c+=uRaio.w*vec3(.5,.6,.8)*uTemp.w*.4; float al=1.-exp(-d*ds); C+=T*al*c; T*=1.-al; if(T<.015) break; }
     float A=(1.-T); if(A<.004) discard; C=neblina(C/A,vMundo)*A; gl_FragColor=vec4(C*uTr.z,A*uTr.z); }`.replace(/PASSOS/g, String(PASSOS)) });
  const m = new THREE.Mesh(g, mt); m.frustumCulled = false; m.renderOrder = 4;
  // a nuvem de onde ele sai: uma roda escura que gira devagar, da cor do céu atrás dela
  const gn = new THREE.CylinderGeometry(250, 34, 26, 48, 5, true), mn = new THREE.ShaderMaterial({ ...op, side: THREE.DoubleSide, vertexShader: GLSL + FORMA + 'varying vec3 vMundo,vL; void main(){ vL=position; vec2 c=uTr.xy+uTv.xy*.92; vMundo=vec3(c.x+position.x,uMare+ALT*.90+position.y+13.,c.y+position.z); gl_Position=projectionMatrix*viewMatrix*vec4(vMundo,1.); }',
    fragmentShader: GLSL + /* glsl */`varying vec3 vMundo,vL; uniform vec4 uTr; void main(){ vec3 rd=normalize(vMundo-cameraPosition); float r=length(vL.xz), a=atan(vL.z,vL.x)*.15915494, w=uT*.010*min(120./r,2.4), l=log(r)*.62; float n=textureLod(uRuido,vec2(a*2.+w*2.+l,l*.6-uT*.004),0.).r*.62+textureLod(uRuido,vec2(a*6.+w*6.+l*2.2,l*1.9+uT*.006),0.).g*.38; float al=smoothstep(250.,90.,r+(n-.5)*190.)*smoothstep(28.,64.,r+(n-.5)*20.); vec3 c=ceuEm(normalize(vec3(rd.x,max(rd.y,.05),rd.z)),2.5)*mix(.46,.86,smoothstep(.30,.72,n)); c*=1.+uTemp.w*.8; al*=uTr.z*.86*smoothstep(0.,.45,uTr.w); if(al<.004) discard; c=neblina(c,vMundo); gl_FragColor=vec4(c*al,al); }` });
  const nv = new THREE.Mesh(gn, mn); nv.frustumCulled = false; nv.renderOrder = 3; const gr = new THREE.Group(); gr.add(nv, m); gr.visible = false; cenaTransp.add(gr); tubo = { g: gr, m, nv, un };
}
function pinta() { if (VORA.tipo !== 2) { if (tubo) tubo.g.visible = false; return; } if (!tubo) criaTubo(); const u = tubo.un, w = U.uVento.value; tubo.g.visible = VORA.forca > .002 || VORA.est === 'nasce'; u.tCop.value = TELA.copia && TELA.copia.texture; const al = VORA.est === 'morre' ? ss(1, .55, VORA.t / FAIXA[2].morre) : ss(0, .25, VORA.t / FAIXA[2].nasce + (VORA.est === 'vive' ? 9 : 0)); u.uTr.value.set(RED.x, RED.z, al, VORA.desce); u.uTv.value.set(w.x * 62, w.y * 62, 0, VORA.seed); u.uTk.value = ss(.9, 1, VORA.desce); const d = hypot(camera.position.x - RED.x, camera.position.z - RED.z), y = max(camera.position.y - U.uMare.value, 0), R = (5.6 + 10 * y / ALT + 78 * (y / ALT) ** 3.1 + 5 * exp(-y / 5)) * 1.75 + 1.5 + 31 * exp(-y / 14) * u.uTk.value + 1.5, de = d < R + 9 ? 1 : 0; if (de !== u.uDentro.value) { u.uDentro.value = de; tubo.m.material.side = de ? THREE.BackSide : THREE.FrontSide; tubo.m.material.depthTest = !de; tubo.m.material.needsUpdate = true; } }
/** a água que ele arranca do mar */
let tB = 0; function borrifa(dt) { if (VORA.desce < .97 || !V_perto(260) || U.uSubm.value > .5) return; tB += dt * (LEVE ? 16 : 42) * VORA.forca; while (tB > 1) { tB--; const a = random() * 6.283, r = sorte(4, 17), x = RED.x + sin(a) * r, z = RED.z + cos(a) * r, y = alturaMar(x, z), v = sorte(9, 15); solta(random() < .45 ? GOTA : NEVOA, x, y + .3, z, cos(a) * v + sin(a) * 2, sorte(3, 11), -sin(a) * v + cos(a) * 2, sorte(.9, 1.8), random() < .45 ? sorte(.04, .10) : sorte(.6, 1.5), { cresce: 1.2, grav: 6.5, ar: .5, op: .4 }); if (random() < .12) carimba(x, z, 3.2, 2.2, a, 1); } }
