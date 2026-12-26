// O Nono Farol, dentro da cratera da Boca da Brasa. Aqui fica o que se mexe: as rodas e as comportas, a lava, os jatos de fogo dos arcos, as chamas, a lente e o facho que sobe até o céu.
import { THREE, U, V3, Q, GLSL, camera, cenaTransp } from './nucleo.js';
import { LAVA } from './vulcao.js';
import { luz, tiraLuz } from './luzes.js';
import { HORA } from './ceu.js';
import { OBRA } from './obras.js';
import { Chama, lente, ss } from './cripta.js';
import { COPIA, quads } from './fogo.js';
import { P as PP } from './pos.js';
import { solta, FAISCA, FUMACA, FULIGEM } from './particulas.js';
import { toca } from './som.js';
import { fez } from './missao.js';
import { ILHAS } from './mapa.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random } = Math, LEVE = Q.nome === 'leve', sorte = (a, b) => a + random() * (b - a), G = PI / 180;
/** medidas: galeria, arena, portal e lanterna (alturas); centro da torre; raio da arena */
export const YG = 57.6, YA = 52.2, YP = 64.6, YL = 67.6, ZT = -10.4, RA = 7.7;
/** altura da lava com nenhuma, uma e duas comportas abertas */
export const NIVEL = [53.78, 52.75, 50.9];
export const pd = (R, f, y, cz = 0) => [R * sin(f), y, cz + R * cos(f)];
/** ângulos (graus) dos postes da arena; o nono lugar é o da torre */
export const POSTES = [20, 60, 100, 140, 220, 260, 300, 340];

// ---------------------------------------------------------------- jato de fogo: golfadas de chama que nascem na boca, incham e se desmancham no caminho
let gJ = null; const V_J = /* glsl */`attribute vec4 aR; uniform vec3 uD; uniform float uL,uR1,uK; varying vec2 vQ; varying vec4 vA; varying float vZ;
  void main(){ vQ=position.xy; float k=fract(uT*mix(1.05,1.7,aR.y)+aR.x), s=uR1*mix(.17,.80,pow(k,.8))*mix(.75,1.25,aR.z); vA=vec4(aR.xyz,k); vec3 j=normalize(aR.yzw-.497)*uR1*.42*k*aR.w; vec3 c=modelMatrix[3].xyz+uD*uL*k*min(1.,uK*1.2)+j+vec3(0.,.32*k*k,0.); vec4 p=viewMatrix*vec4(c,1.);
    vec2 e=(viewMatrix*vec4(uD,0.)).xy; float m=length(e); vec2 ex=m>.05?e/m:vec2(1.,0.), ey=vec2(-ex.y,ex.x); p.xy+=ex*position.x*s*(1.+.85*m)+ey*position.y*s; vZ=-p.z; gl_Position=projectionMatrix*p; }`;
const F_J = /* glsl */`varying vec2 vQ; varying vec4 vA; varying float vZ; uniform float uK,uExp; uniform sampler2D tCop; uniform vec4 uTam;
  void main(){ float d=length(vQ), k=vA.w; if(d>1.) discard; vec2 n=textureLod(uRuido,vQ*.15+vA.xy*3.-vec2(uT*.30,0.),0.).rg-.5, m=textureLod(uRuido,vQ*vec2(.34,.50)+vA.yz*5.-vec2(uT*.85,0.),0.).gb-.5;
    float f=smoothstep(1.,.12,d+n.x*.95+m.x*.80+.10)*smoothstep(0.,.07,k)*smoothstep(1.,.50,k)*uK; f*=smoothstep(.4,1.8,vZ)*clamp((texture2D(tCop,gl_FragCoord.xy*uTam.zw).a-vZ)/.30,0.,1.);
    float h=f*(1.25-k*.95)-m.y*.42-.05; vec3 c=mix(vec3(.55,.030,.004),vec3(2.5,.44,.030),smoothstep(.06,.46,h)); c=mix(c,vec3(4.6,1.95,.30),smoothstep(.46,.95,h)); float al=smoothstep(.02,.50,f); gl_FragColor=vec4(c*al*.62*mix(1.,.62/uExp,.7),al*mix(.62,.44,k)); }`;
export class Jato {
  /** boca (x, y, z) e direção (dx, dy, dz) nas medidas da construção; comp: até onde chega; per: [aviso, fogo, calma] em segundos */
  constructor(o, x, y, z, dx, dy, dz, { comp = 3.5, r1 = 1.0, per = [1.0, 1.5, 2.0], fase = 0, anda = true, forca = 26 } = {}) {
    if (!gJ) gJ = quads(LEVE ? 15 : 26);
    this.o = o; this.t = fase; this.per = per; this.anda = anda; this.k = 0; this.quer = 0; this.comp = comp; this.p = o.em(x, y, z); const n = o.em(x + dx, y + dy, z + dz).sub(this.p); this.d = n.normalize();
    const m = new THREE.Mesh(gJ, new THREE.ShaderMaterial({ uniforms: Object.assign({ uK: { value: 0 }, uD: { value: this.d }, uL: { value: comp }, uR1: { value: r1 }, tCop: COPIA, uTam: PP.uTam, uExp: PP.uExpo }, U), transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: GLSL + V_J, fragmentShader: GLSL + F_J })); m.position.copy(this.p); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; cenaTransp.add(m); this.m = [m];
    this.q = luz({ p: this.p.clone().addScaledVector(this.d, comp * .45), cor: [1, .42, .12], raio: 11, forca: () => this.k * forca, brilho: 0, trem: .5, peso: 1.6 }); this.q.lugar = null;
  }
  /** queima quem está em p? (medidas do mundo) */
  pega(p, folga = 0) { if (this.k < .55) return false; const a = p.x - this.p.x, b = p.y + .9 - this.p.y, c = p.z - this.p.z, s = a * this.d.x + b * this.d.y + c * this.d.z; if (s < -.3 || s > this.comp * .95) return false; return hypot(a - this.d.x * s, (b - this.d.y * s) * .55, c - this.d.z * s) < .55 + .30 * s / this.comp + folga; }
  passo(dt, ve = true) {
    if (this.anda) { const [a, f, c] = this.per, T = a + f + c, t0 = this.t; this.t = (this.t + dt) % T; if (this.t < t0) this.avisou = this.foi = 0; this.quer = this.t > a && this.t < a + f ? 1 : 0; if (this.t < a) { if (!this.avisou) { this.avisou = 1; toca('acoes', 'fosforo', { p: this.p, ref: 9, v: 1, t: .5 }); } if (ve && random() < dt * (LEVE ? 22 : 50)) { const v = sorte(1.5, 5), p = this.p, d = this.d; solta(FAISCA, p.x, p.y, p.z, d.x * v + sorte(-.7, .7), d.y * v + sorte(.2, 1.4), d.z * v + sorte(-.7, .7), sorte(.3, .8), sorte(.008, .018), { grav: 3, ar: .6 }); } } else if (this.quer && !this.foi) { this.foi = 1; toca('feras', 'chiado', { p: this.p, ref: 11, v: 1.2, t: .62 }); toca('acoes', 'sopra', { p: this.p, ref: 11, v: 1.4, t: .5 }); } }
    this.k += (this.quer - this.k) * min(1, dt * (this.quer ? 9 : 4.5)); const v = ve && OBRA.usa && this.k > .02; for (const m of this.m) { m.visible = v; m.material.uniforms.uK.value = this.k; } if (v && random() < dt * (LEVE ? 8 : 20)) { const s = random() * this.comp, p = this.p, d = this.d; solta(FAISCA, p.x + d.x * s, p.y + d.y * s, p.z + d.z * s, d.x * 2 + sorte(-1, 1), sorte(.5, 2.4), d.z * 2 + sorte(-1, 1), sorte(.5, 1.2), sorte(.008, .016), { grav: -.6, ar: .6 }); }
  }
  tira() { for (const m of this.m) { cenaTransp.remove(m); m.material.dispose(); } tiraLuz(this.q); }
}

// ---------------------------------------------------------------- o facho do nono farol: sobe reto e se vê de qualquer lugar do mar
const FX = { m: null, k: 0, u: null }; /** 0..1: quanto o facho está aceso; nas cenas, a própria cena manda */ export const FEIXE = { alvo: null, k: 0 };
function criaFeixe() {
  const g = new THREE.PlaneGeometry(2, 1, 1, 24); g.translate(0, .5, 0); g.boundingSphere = new THREE.Sphere(V3(), 1e5); const u = FX.u = Object.assign({ uK: { value: 0 }, uAl: { value: 1250 }, tCop: COPIA, uTam: PP.uTam, uExp: PP.uExpo }, U);
  FX.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: GLSL + /* glsl */`varying vec2 vQ; varying float vZ,vW; uniform float uAl; void main(){ vec3 o=modelMatrix[3].xyz; vec2 d=cameraPosition.xz-o.xz; float L=length(d); d/=max(L,.01); float h=position.y*position.y; vec3 p=o+vec3(0.,h*uAl,0.); float w=mix(.62,15.,h)+.25*smoothstep(0.,.004,h); vW=max(w,L*.0021)/w; w*=vW; p+=vec3(d.y,0.,-d.x)*position.x*w; vec2 e=p.xz-cameraPosition.xz; p.y-=dot(e,e)*1.1e-6; vQ=vec2(position.x,h); vec4 v=viewMatrix*vec4(p,1.); vZ=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: GLSL + /* glsl */`varying vec2 vQ; varying float vZ,vW; uniform float uK,uExp; uniform sampler2D tCop; uniform vec4 uTam; void main(){ float x=abs(vQ.x), n=textureLod(uRuido,vec2(vQ.x*.10,vQ.y*3.-uT*.06),0.).r*.5+textureLod(uRuido,vec2(vQ.x*.23+.4,vQ.y*9.-uT*.17),0.).g*.5; float a=pow(1.-x,2.2)*(.55+.9*n)+exp(-x*x*60.)*.9; a*=smoothstep(1.,.10,vQ.y)*uK/sqrt(vW); float d=texture2D(tCop,gl_FragCoord.xy*uTam.zw).a; a*=clamp((d-vZ)/.4,0.,1.); gl_FragColor=vec4(mix(vec3(1.,.52,.17),vec3(1.,.80,.46),exp(-x*x*22.))*a*1.5*mix(1.,.62/uExp,.35),1.); }` })); FX.m.renderOrder = -4; FX.m.visible = false; FX.m.matrixAutoUpdate = false; FX.m.name = 'feixe'; cenaTransp.add(FX.m);
}
export function atualizaFeixe(dt) {
  const q = ILHAS[1], quer = FEIXE.alvo ?? (fez(127) ? 1 : 0); FX.k += (quer - FX.k) * min(1, dt * (FEIXE.alvo === null ? 4 : 1.6)); FEIXE.k = FX.k; if (FX.k < .004) { if (FX.m) FX.m.visible = false; return; } if (!FX.m) criaFeixe(); const m = FX.m, x = q.px + ZT * sin(.66323), z = q.pz + ZT * cos(.66323); m.visible = U.uSubm.value < .5; m.position.set(x, YL + 2.42, z); m.updateMatrix(); m.updateMatrixWorld(true); FX.u.uK.value = FX.k * (.30 + .70 * HORA.luz) * (1 + .05 * sin(U.uT.value * 7)); void hypot;
}

// ---------------------------------------------------------------- o lugar
/** e: { roda: [fez, fez], duelo, venceu, fim } */
export function montaFarol(o, e) {
  const S = o.S = { roda: [e.roda[0] ? 1 : 0, e.roda[1] ? 1 : 0], comp: [e.roda[0] ? 1 : 0, e.roda[1] ? 1 : 0], cerca: 0, vela: 0 };
  LAVA.y = LAVA.alvo = NIVEL[(e.roda[0] ? 1 : 0) + (e.roda[1] ? 1 : 0)]; LAVA.vel = .5; LAVA.brava = 0; LAVA.anel = 14.3; if (o.l.lava) o.l.lava.y = LAVA.y;
  // as rodas e as comportas
  for (const i of [0, 1]) {
    const q = i ? -1 : 1, fe = q * 119.5 * G, nx = -q * cos(fe), nz = q * sin(fe); o.movel('roda' + i, 'roda', 16.35 * sin(fe) + nx * .52, YG + 1.44, 16.35 * cos(fe) + nz * .52, atan2(nx, nz), false); S['p' + i] = o.em(16.35 * sin(fe) + nx * 1.2, YG + .9, 16.35 * cos(fe) + nz * 1.2);
    const f = q * 138 * G, R = 17.0; o.movel('comporta' + i, 'comporta', (R - .45) * sin(f), 49.4, (R - .45) * cos(f), atan2(-sin(f), -cos(f)), false); S['c' + i] = o.em((R - .8) * sin(f), 53, (R - .8) * cos(f));
  }
  // a porta da torre
  o.movel('porta0', 'porta', -.75, YA, -7.55, 0); o.movel('porta1', 'porta', .75, YA, -7.55, PI); if (e.venceu) abrePorta(o);
  // chamas: portal, vestíbulo, os postes da arena e o altar
  const C = o.chamas = [], poe = (x, y, z, t, op) => { const c = new Chama(o, x, y, z, t, '', op); C.push(c); return c; }; o.portal = [-1, 1].map((q) => poe(q * 3.72, YP + 1.24, 38.98, .62, { forca: 9, raio: 11, brilho: .42, acesa: e.cena1, peso: 1.2 })); o.vestibulo = [-1, 1].map((q) => poe(q * 2.42, YG + 1.10, 21.0, .46, { forca: 5, raio: 8, brilho: .30, acesa: e.cena1 })); o.postes = POSTES.map((a) => { const p = pd(RA - .62, a * G, YA + 1.16); return poe(...p, .46, { forca: 5.5, raio: 8.5, brilho: .32, acesa: e.venceu }); }); o.altar = poe(0, YL + 1.16, ZT, 1.05, { forca: 15, raio: 12, brilho: .22, peso: 2.4, acesa: e.fim });
  // a lente, no pé dela sobre a bacia do altar
  o.lente = lente(); o.lente.scale.setScalar(1.3); o.lente.position.set(0, YL + 2.42, ZT); o.g.add(o.lente); o.lente.visible = !!e.fim; o.lente.userData.vidro.emissiveIntensity = e.fim ? 1.6 : .1; o.lente.traverse((m) => { if (m.isMesh) m.userData.farol = 1; });
  // jatos que saem da lava e atravessam dois arcos do lado esquerdo
  o.jatos = [-25.5, -49.5].map((a, i) => { const f = a * G, p = pd(13.9, f, 58.5); return new Jato(o, ...p, sin(f), .02, cos(f), { fase: i * 1.9, comp: 3.7, per: [1.0, 1.45, 2.1 - i * .3] }); });
  // a cerca de fogo que fecha a escada durante o duelo
  o.cerca = [-1.30, -.86, -.43, 0, .43, .86, 1.30].map((x, i) => new Chama(o, x, YA + .02, 7.95 + .10 * (i % 2), [1.25, 1.6, 1.4, 1.75, 1.35, 1.65, 1.2][i], '', { forca: 8, raio: 8, brilho: i % 3 ? 0 : .20, peso: 1.3, semLuz: i % 3 > 0 }));
  o.limpa.push(() => { for (const c of [...o.chamas, ...o.cerca]) c.tira(); for (const j of o.jatos) j.tira(); if (o.lente) o.lente.removeFromParent(); LAVA.anel = 0; LAVA.brava = 0; o.S = null; });
  o.larga = () => { for (const c of [...o.chamas, ...o.cerca]) { c.ve = false; c.f.m.visible = false; } for (const j of o.jatos) { j.k = 0; for (const m of j.m) m.visible = false; } };
  o.ve = (p) => { const s = OBRA.onde, c = o.camera || _z; if (p === 'torre') return s === 'torre' || s === 'lanterna' || (hypot(c.x, c.z) < 14 && c.y < 60 && c.z > ZT); if (p === 'tunel') return s === 'tunel' || s === 'vestibulo' || s === 'atrio' || (c.z > 30 && c.y > 60) || (hypot(c.x, c.z) < 19 && c.z > -6 && c.y < 66); if (p === 'trilha') return c.z > 38 && !s; if (p === 'portal') return c.z > 26; if (p === 'anel') return s !== 'torre' && (c.z < 27 || c.y > 72); return s !== 'tunel' && (c.z < 34 || c.y > 70); };
}
const _z = { x: 0, y: 0, z: 0 };
/** a porta arrebentada: uma folha pendurada, a outra caída lá dentro */
export function abrePorta(o) { const a = o.moveis.porta0; if (a) { a.o.rotation.set(0, 1.95, .05); a.o.position.y = YA - .02; } o.tiraPeca('porta1'); }
export function atualizaFarol(o, dt) {
  const S = o.S; if (!S) return; o.camera = o.camera || V3(); o.daqui(camera.position, o.camera);
  for (const i of [0, 1]) { const r = o.moveis['roda' + i], c = o.moveis['comporta' + i], q = S.roda[i]; if (r) r.o.rotation.z = -(i ? -1 : 1) * q * 11; S.comp[i] = q; if (c) c.o.position.y = 49.4 + 3.3 * ss(.52, 1, q); if (S['corre' + i] > 0) { S['corre' + i] -= dt; const p = S['c' + i]; if (random() < dt * (LEVE ? 30 : 70)) solta(FAISCA, p.x + sorte(-1.3, 1.3), LAVA.y + .3, p.z + sorte(-1.3, 1.3), sorte(-1, 1), sorte(1, 4.5), sorte(-1, 1), sorte(.8, 2), sorte(.012, .03), { grav: 4, ar: .4 }); if (random() < dt * 9) solta(FULIGEM, p.x + sorte(-1, 1), LAVA.y + .4, p.z + sorte(-1, 1), 0, 1.4, 0, 2, .3, { cresce: .5, grav: -.2, ar: .3, op: .3 }); } }
  for (const c of o.chamas) c.passo(dt); for (const j of o.jatos) j.passo(dt); const k = S.cerca; for (const c of o.cerca) { if (k && !c.on) c.acende(); else if (!k && c.on) c.apaga(); c.passo(dt); if (k && random() < dt * 1.2) solta(FAISCA, c.p.x, c.p.y + .8, c.p.z, sorte(-.3, .3), sorte(.8, 2.2), sorte(-.3, .3), sorte(.6, 1.4), .010, { grav: -.3, ar: .5 }); }
  const v = o.lente && o.lente.userData.vidro; if (v) { const a = o.altar.k; v.emissiveIntensity = .1 + 1.6 * a; } void abs; void max;
}
