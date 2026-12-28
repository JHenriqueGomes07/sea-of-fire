// As feras do mar: tubarões em volta das ilhas e o megalodonte do mar aberto.
import { FORCA } from './forca.js';
import { THREE, U, Q, PARAM, cena, modelo, remenda, textura } from './nucleo.js';
import { MAR, CASA, chao } from './mundo.js';
import { alturaMar, carimba } from './agua.js';
import { solta, respingo, bolhas, GOTA, NEVOA, AREIA } from './particulas.js';
import { NAVIO } from './navio.js';
import { JOG, CAM } from './jogador.js';
import { toca } from './som.js';
import { pirata, ganha, feito, salvaPerfil } from './perfil.js';
import { aviso, ALVOS, TIROS, MIRAS, naBola } from './acoes.js';
import { h } from './pecas.js';
const { sin, cos, min, max, abs, PI, hypot, atan2, random, floor, exp } = Math, V3 = (x, y, z) => new THREE.Vector3(x, y, z), cl = (v, a, b) => min(b, max(a, v)), ang = (a) => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; }, sorte = (a, b) => a + random() * (b - a);
export { cl, sorte, estoura, sacode, machuca, solto, pele, noMar, meioC, lutando };
/** quem está lutando além do megalodonte (o kraken): nome e fôlego para a faixa da luta */
export const LUTA = { nome: '', v: 0, on: false, nau: null, /** quantas chamas mostrar no lugar da barra (0: a barra comum) */ chamas: 0, livre: () => (!MEG || MEG.est === 'longe') && !LUTA.nau };
export const espera = (s) => { if (MEG) MEG.prox = max(MEG.prox, s); else INI.prox = max(INI.prox, s); };
/** ligações com o resto do jogo: o que acontece quando o pirata desmaia ou o navio não aguenta */
export const AO = { desmaia: () => {}, naufraga: () => {} };
export const VIDA = { v: 1, t: 99 }, CASCO_N = { v: 1, t: 99 };

// ---------------------------------------------------------------- corpo: a mesma pele para os dois, com cores diferentes; a água, a sombra e a luz são as do jogo
const FICHA = {
  tubarao: { tam: 3.6, boca: [.300, -.022], olho: [.392, .010, .0605, .0078], costas: [.090, .135, .175], barriga: [.60, .60, .56], brasa: 0 },
  megalodonte: { tam: 30, boca: [.205, -.030], couro: 1, lume: [3.4, 1.0, .10] }, // "Goela de Brasa": engoliu o fogo de um farol
};
const VERT = /* glsl */`#include <common>
uniform vec4 uNado; uniform float uBoca,uTam; uniform vec2 uDobra; varying vec3 vPl; varying vec2 vTp;
float ond(float s){ return (sin(uNado.x-s*4.4)*(.010+.030*s+.150*s*s*s)*uNado.y+uNado.z*(s-.36)*abs(s-.36)*.9)*uTam; }`;
const DOBRA = /* glsl */`#include <beginnormal_vertex>
vec3 pF=position; { float a=uBoca*uv.x, c=cos(a), n=sin(a); vec2 q=pF.xy-uDobra*uTam; pF.xy=uDobra*uTam+vec2(q.x*c+q.y*n,-q.x*n+q.y*c); objectNormal.xy=vec2(objectNormal.x*c+objectNormal.y*n,-objectNormal.x*n+objectNormal.y*c); }
{ float s=.5-pF.x/uTam, d=-(ond(s+.01)-ond(s-.01))/(.02*uTam), k=1./sqrt(1.+d*d), n=d*k; pF=vec3(pF.x-pF.z*n,pF.y,ond(s)+pF.z*k); objectNormal=vec3(objectNormal.x*k-objectNormal.z*n,objectNormal.y,objectNormal.x*n+objectNormal.z*k); }`;
const PELE = /* glsl */`
  vec3 pQ=vPl; float kF=vTp.y, n1=texture2D(uRuido,pQ.xy*2.1+pQ.z*.9).r, vo=atan(pQ.y+.004,abs(pQ.z)+.012), n2=texture2D(uRuido,vec2(pQ.x*7.3,vo*.92)).r, n3=texture2D(uRuido,vec2(pQ.x*23.,vo*2.7)).r, bar=smoothstep(.34,.66,vColor.b+(n1-.5)*.6);
  vec3 pl=uCostas*(.62+.80*n1); pl=mix(pl,uCostas*2.1,smoothstep(.52,.74,n2)*.45); pl=mix(pl,uBarriga*(.78+.44*n2),bar); pl*=.74+.52*n3; pl*=mix(.30,1.,vColor.r); pl=mix(pl,vec3(.16,.022,.026)*(.35+.9*n2),1.-vColor.a); float rg=mix(.30,.46,n2), brilha=0.;
  if(uBrasa>.5){ float v1=texture2D(uRuido,pQ.xy*vec2(3.1,4.3)+pQ.z*2.7).r, v2=texture2D(uRuido,pQ.xz*vec2(5.2,6.1)+1.7).r; brilha=smoothstep(.026,.003,abs(v1-.5))*smoothstep(.44,.60,v2)*(1.-bar)*smoothstep(-.44,-.20,pQ.x)*vColor.a*step(kF,.1); pl*=1.-.6*brilha; }
  if(kF>.1){ if(kF<.3){ pl=mix(vec3(.46,.38,.25),vec3(.80,.76,.64),smoothstep(.2,.9,n1+.3))*vColor.r; rg=.26; } else if(kF<.7){ vec3 e=vec3(pQ.xy,abs(pQ.z))-uOlho.xyz; if(uBrasa>.5){ vec2 q=vec2(dot(e.xz,uEixo),e.y)/uOlho.w; float r=length(q); if(uBrasa>1.5) q=vec2(q.y*1.15,q.x*.95); float f=smoothstep(.26,.14,abs(q.x+q.y*.30*step(uBrasa,1.5)))*smoothstep(1.02,.72,abs(q.y)); pl=mix(uLume*.30,uLume*vec3(.18,.08,.09),smoothstep(.35,.95,r)); pl=mix(pl,vec3(.004),f); olho=(1.-f)*(1.-.55*r); } else pl=vec3(.006,.007,.008); rg=.05; } else if(kF<.9){ pl=vec3(.40,.36,.28)*(.55+.7*n3)*vColor.r; rg=.8; } else { pl=vec3(.10,.062,.034)*(.6+.8*n2); rg=.75; } }
  pl=mix(pl,vec3(.75,.10,.05),uFer*.55); diffuseColor.rgb=pl;`;
// a pele do megalodonte vem pintada em imagem (cor + brilho, e o relevo); a cor de cada ponto diz o quanto ele segue a mandíbula, o focinho e a brasa
let IMG = null; const FECHADA = .62;
const DOBRA_C = /* glsl */`#include <beginnormal_vertex>
vec3 pF=position; { float a=(uBoca*1.11-${FECHADA})*color.r-uBoca*.236*color.g, c=cos(a), n=sin(a); vec2 q=pF.xy-uDobra*uTam; pF.xy=uDobra*uTam+vec2(q.x*c+q.y*n,-q.x*n+q.y*c); objectNormal.xy=vec2(objectNormal.x*c+objectNormal.y*n,-objectNormal.x*n+objectNormal.y*c); }
{ float s=.5-pF.x/uTam, d=-(ond(s+.01)-ond(s-.01))/(.02*uTam), k=1./sqrt(1.+d*d), n=d*k; pF=vec3(pF.x-pF.z*n,pF.y,ond(s)+pF.z*k); objectNormal=vec3(objectNormal.x*k-objectNormal.z*n,objectNormal.y,objectNormal.x*n+objectNormal.z*k); }`;
function couro(F) {
  const uni = { uNado: { value: new THREE.Vector4() }, uBoca: { value: 0 }, uFer: { value: 0 }, uFogo: { value: 0 }, uTam: { value: F.tam }, uDobra: { value: new THREE.Vector2(...F.boca) }, uLume: { value: V3(...F.lume) }, uCouro: { value: IMG[0] }, uCouroN: { value: IMG[1] } };
  const m = remenda(new THREE.MeshStandardMaterial({ roughness: .4, metalness: 0, vertexColors: true }), 'couro', (s) => {
    Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', VERT).replace('#include <beginnormal_vertex>', DOBRA_C).replace('#include <begin_vertex>', 'vec3 transformed=pF; vPl=position/uTam; vTp=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nuniform sampler2D uCouro,uCouroN; uniform vec4 uNado; uniform vec3 uLume; uniform float uFer,uTam,uFogo; varying vec3 vPl; varying vec2 vTp;' + (/uniform sampler2D[^;]*uRuido/.test(THREE.ShaderChunk.fog_pars_fragment + THREE.ShaderChunk.common + THREE.ShaderChunk.lights_pars_begin) ? '' : '\nuniform sampler2D uRuido;'))
      .replace('#include <color_fragment>', `vec4 tC=texture2D(uCouro,vTp); float pe=step(.5,vColor.a), g1=texture2D(uRuido,vPl.xy*33.+vPl.z*19.).r, g2=texture2D(uRuido,vec2(vPl.x*10.,(vPl.y+vPl.z)*27.)).r;
  diffuseColor.rgb=tC.rgb*mix(1.,(.68+.40*g1)*(.78+.44*g2),pe); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.10,.05),uFer*.45*pe); float rg=clamp(tC.a*mix(1.,.78,pe),.06,1.), fogo=smoothstep(.20,.50,tC.r-tC.g)*vColor.b;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rg;')
      .replace('#include <normal_fragment_maps>', `{ vec4 nq=texture2D(uCouroN,vTp); vec3 nM=vec3(nq.r*2.-1.,nq.a*2.-1.,0.); nM.z=sqrt(max(.04,1.-dot(nM.xy,nM.xy))); vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vTp), s1=dFdy(vTp); vec3 p1=cross(q1,normal), p0=cross(normal,q0), tT=p1*s0.x+p0*s1.x, tB=p1*s0.y+p0*s1.y; float de=max(dot(tT,tT),dot(tB,tB)), es=de==0.?0.:inversesqrt(de); vec3 nP=normalize(mat3(tT*es,tB*es,normal)*nM);
  float hq=g1*.6+g2*.4; vec3 r1=cross(q1,nP), r2=cross(nP,q0); float dt=dot(q0,r1); vec3 gr=sign(dt)*(dFdx(hq)*r1+dFdy(hq)*r2); normal=normalize(abs(dt)*nP-gr*uTam*.0011*pe); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uLume*vec3(1.,.95+.3*tC.g,1.)*fogo*(.78+.22*sin(uNado.w*2.6+vPl.x*24.+vPl.y*11.))*(mix(1.5,.30,smoothstep(.5,4.,uSolCor.r))+uFer*1.8+uFogo);');
  }); m.userData.uni = uni; return m;
}
function pele(F) {
  if (F.couro) return couro(F);
  const uni = { uNado: { value: new THREE.Vector4() }, uBoca: { value: 0 }, uFer: { value: 0 }, uTam: { value: F.tam }, uDobra: { value: new THREE.Vector2(...F.boca) }, uOlho: { value: new THREE.Vector4(...F.olho) }, uCostas: { value: V3(...F.costas) }, uBarriga: { value: V3(...F.barriga) }, uBrasa: { value: F.brasa }, uLume: { value: V3(...(F.lume || [0, 0, 0])) }, uEixo: { value: new THREE.Vector2(...(F.eixo || [1, 0])) } };
  const m = remenda(new THREE.MeshStandardMaterial({ roughness: .4, metalness: 0, vertexColors: true }), 'fera', (s) => {
    Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', VERT).replace('#include <beginnormal_vertex>', DOBRA).replace('#include <begin_vertex>', 'vec3 transformed=pF; vPl=position/uTam; vTp=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nuniform vec3 uCostas,uBarriga,uLume; uniform vec2 uEixo; uniform vec4 uOlho; uniform float uFer,uBrasa; varying vec3 vPl; varying vec2 vTp;' + (/uniform sampler2D[^;]*uRuido/.test(THREE.ShaderChunk.fog_pars_fragment + THREE.ShaderChunk.common + THREE.ShaderChunk.lights_pars_begin) ? '' : '\nuniform sampler2D uRuido;'))
      .replace('#include <color_fragment>', 'float olho=0.;' + PELE).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rg;')
      .replace('#include <normal_fragment_maps>', '{ float hq=n3*.7+n2*.5; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dFdx(hq)*r1+dFdy(hq)*r2); normal=normalize(abs(dt)*normal-gr*uTam*.0030*vColor.a); }')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uBrasa*(uLume*vec3(.81,.59,.58)*brilha*(.55+.45*sin(uNado.w*2.1+pQ.x*9.))*(.35*mix(1.,.18,step(1.5,uBrasa)*smoothstep(.02,.25,uSolDir.y))+uFer*3.)+uLume*olho*.85);');
    s.fragmentShader = s.fragmentShader.replace('uniform vec3 uCostas', 'uniform vec4 uNado; uniform float uTam; uniform vec3 uCostas');
  }); m.userData.uni = uni; return m;
}
function solto(g) { // tira a compactação do arquivo: posições em metros
  let o = null; g.scene.updateMatrixWorld(true); g.scene.traverse((q) => { if (q.isMesh) o = q; }); const A = o.geometry.attributes, n = A.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2), C = new Float32Array(n * 4), v = V3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize().toArray(N, i * 3); T[i * 2] = A.uv.getX(i); T[i * 2 + 1] = A.uv.getY(i); C[i * 4] = A.color.getX(i); C[i * 4 + 1] = A.color.getY(i); C[i * 4 + 2] = A.color.getZ(i); C[i * 4 + 3] = A.color.itemSize > 3 ? A.color.getW(i) : 1; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.BufferAttribute(T, 2)); r.setAttribute('color', new THREE.BufferAttribute(C, 4)); r.setIndex(o.geometry.index); r.computeBoundingSphere(); r.boundingSphere.radius *= 1.25; return r;
}
let GEO = null, vindo = null, falhas = 0;
/** os dois modelos chegam em segundo plano, com o jogo já aberto */
export const carregaFeras = () => (vindo = vindo || Promise.all([modelo('tubarao'), modelo('megalodonte'), textura('mega.webp', { srgb: true, rep: false, max: Q.nome === 'leve' ? 1024 : 2048 }), textura('mega_n.webp', { rep: false, max: Q.nome === 'leve' ? 1024 : 2048 })]).then(([t, m, a, n]) => { IMG = [a, n]; GEO = { tubarao: solto(t), megalodonte: solto(m) }; }).catch(() => { if (++falhas < 4) setTimeout(() => { vindo = null; }, 9000); }));
function cria(nome) { const F = FICHA[nome], mat = pele(F), m = new THREE.Mesh(GEO[nome], mat); m.matrixAutoUpdate = false; m.visible = false; cena.add(m); return { F, m, u: mat.userData.uni, p: V3(), dir: 0, arf: 0, rol: 0, vel: 0, giro: 0, fase: random() * 6, boca: 0, est: '', t: 0 }; }
const _f = V3(), _u = V3(), _z = V3(), _m = new THREE.Matrix4(), _q = V3(), _s = V3();
/** frente, cima e lado do bicho no mundo; e a matriz dele */
function posa(b, dt) {
  const ar = b.arf + (b.emp || 0), ca = cos(ar); _f.set(sin(b.dir) * ca, sin(ar), cos(b.dir) * ca); _z.set(-cos(b.dir), 0, sin(b.dir)); _u.crossVectors(_z, _f); if (b.rol) { const c = cos(b.rol), s = sin(b.rol); _q.copy(_u); _u.multiplyScalar(c).addScaledVector(_z, s); _z.multiplyScalar(c).addScaledVector(_q, -s); }
  b.m.matrix.makeBasis(_f, _u, _z).setPosition(b.p); b.m.matrixWorld.copy(b.m.matrix); b.fase += dt * (b.F.tam > 9 ? 1.2 + b.vel * .16 : 2.4 + b.vel * 1.15); b.u.uNado.value.set(b.fase, cl(.55 + b.vel * (b.F.tam > 9 ? .035 : .07), .5, 1.25), cl(-b.giro * (b.F.tam > 9 ? 1.5 : .8), -1.1, 1.1), U.uT.value); b.u.uBoca.value += ((b.boca || 0) - b.u.uBoca.value) * min(1, dt * (b.boca > .1 ? 7 : 11)); b.u.uFer.value = max(0, b.u.uFer.value - dt * 2.4); if (b.u.uFogo) b.u.uFogo.value += ((b.boca > .4 ? .7 : 0) - b.u.uFogo.value) * min(1, dt * 4);
}
/** vira aos poucos para o rumo e anda */
function nada(b, rumo, vel, y, dt, viraMax = 1.2, sobe = 1.1) {
  const d = ang(rumo - b.dir), g = cl(d * 1.8, -viraMax, viraMax); b.giro += (g - b.giro) * min(1, dt * 3); b.dir = ang(b.dir + b.giro * dt); b.vel += (vel - b.vel) * min(1, dt * 1.6); b.p.x += sin(b.dir) * b.vel * dt; b.p.z += cos(b.dir) * b.vel * dt; const vy = cl((y - b.p.y) * sobe, -b.vel * .75 - .5, b.vel * .75 + .5); b.p.y += vy * dt; b.arf += (atan2(vy, max(b.vel, 1)) * .8 - b.arf) * min(1, dt * 3); b.rol += (-b.giro * .35 - b.rol) * min(1, dt * 2.5);
}

// ---------------------------------------------------------------- tubarões
const TUB = [], NTUB = Q.nome === 'leve' ? 2 : 3; let tNasce = 2, dono = null, avisou = 0, tSusto = 0;
const perigo = (x, z) => CASA && x > -30 && x < 58 && z < 92; // perto do cais e do acampamento eles não chegam
const fundura = (x, z) => alturaMar(x, z) - chao(x, z);
function poeTubarao(b, c) { for (let i = 0; i < 14; i++) { const a = random() * 6.283, r = sorte(42, 74), x = c.x + sin(a) * r, z = c.z + cos(a) * r; if (perigo(x, z) || fundura(x, z) < 4.2) continue; b.p.set(x, alturaMar(x, z) - sorte(1, 3), z); b.dir = random() * 6.283; b.rumo = b.dir; b.est = 'ronda'; b.t = 0; b.fina = random() < .6 ? sorte(8, 20) : 0; b.m.visible = true; return true; } b.m.visible = false; b.est = ''; return false; }
function tubaroes(dt, joga) {
  const J = JOG, nado = joga && J.modo === 'nado' && J.surf - J.p.y > .4 && J.surf - chao(J.p.x, J.p.z) > 1.7 && !perigo(J.p.x, J.p.z), c = J.p; tNasce -= dt; tSusto = max(0, tSusto - dt);
  if (MAR.costa > 620) { for (const b of TUB) { b.m.visible = false; b.est = ''; } dono = null; return; }
  if (tNasce <= 0) { tNasce = 2.5; while (TUB.length < NTUB) TUB.push(cria('tubarao')); for (const b of TUB) if (!b.est) { poeTubarao(b, c); break; } }
  for (const b of TUB) {
    if (!b.est) continue; b.t += dt; const p = b.p, dx = c.x - p.x, dz = c.z - p.z, d = hypot(dx, dz), w = alturaMar(p.x, p.z), g = chao(p.x, p.z); if (d > 170) { b.est = ''; b.m.visible = false; if (dono === b) dono = null; continue; }
    let rumo = b.rumo, vel = 1.9, y = w - 2.2; b.boca = .05;
    if (b.est === 'ronda') { b.rumo = ang(b.rumo + (random() - .5) * dt * 1.8); rumo = b.rumo; if ((b.fina -= dt) > 0) y = w - .36; else { y = w - min(5, (w - g) * .5); if (b.fina < -14) b.fina = sorte(8, 18); } if (d > 95) rumo = atan2(dx, dz); if (nado && d < 48 && tSusto <= 0) { b.est = 'cerca'; b.t = 0; b.T = sorte(6, 11); b.lado = random() < .5 ? -1 : 1; b.R = sorte(9, 13); if (avisou++ < 3) aviso('Tubarão por perto! Volte para o navio ou para a areia.'); toca('feras', 'tambor', { v: .5 }); } }
    else if (!nado && b.est !== 'foge') { b.est = 'ronda'; b.rumo = atan2(-dx, -dz); if (dono === b) dono = null; }
    else if (b.est === 'cerca') { const R = max(5, b.R - b.t * .5); rumo = atan2(dx, dz) + b.lado * (PI / 2 - cl((d - R) * .16, -1, 1.2)); vel = d > 20 ? 5.2 : 3.4; y = c.y > J.surf - 1.6 ? w - .36 : c.y - .2; if (b.t > b.T && (!dono || dono === b)) { b.est = 'bote'; b.t = 0; dono = b; toca('feras', 'geme', { p, ref: 14, v: .6, t: 1.7 }); } }
    else if (b.est === 'bote') { rumo = atan2(dx, dz); vel = 8.6; y = c.y + .35; b.boca = d < 7 ? .62 : .1; if (d < 1.75 && abs(p.y - c.y) < 1.9) { b.boca = 0; b.u.uBoca.value = .1; b.est = 'foge'; b.t = 0; b.T = sorte(7, 12); b.rumo = ang(b.dir + sorte(-.7, .7)); dono = null; machuca(.34, sin(b.dir), cos(b.dir)); } else if (b.t > 4.5) { b.est = 'foge'; b.t = 0; b.T = 4; b.rumo = b.dir; dono = null; } }
    else { rumo = b.rumo; vel = 5.5; y = w - min(4, (w - g) * .55); if (b.t > b.T) { b.est = 'ronda'; b.fina = 6; } }
    if (b.est !== 'bote' || d > 5) { // desvia da areia, das pedras e do casco
      const L = 5 + b.vel * 1.3, ve = (a) => { const x = p.x + sin(b.dir + a) * L, z = p.z + cos(b.dir + a) * L; return perigo(x, z) ? 0 : fundura(x, z); }; if (ve(0) < 2.3) { const e = ve(.9), f = ve(-.9); rumo = b.dir + (e > f ? 1.5 : -1.5); b.rumo = rumo; if (max(e, f) < 2.3) b.rumo = rumo = b.dir + PI * .9; } const nx = NAVIO.x - p.x, nz = NAVIO.z - p.z, nd = hypot(nx, nz); if (nd < 15) { rumo = atan2(-nx, -nz); if (b.est === 'ronda') b.rumo = rumo; }
    }
    nada(b, rumo, vel, cl(y, g + .55, w - .34), dt, b.est === 'bote' ? 2.6 : 1.5, b.est === 'bote' ? 2.4 : 1.1); posa(b, dt); b.m.visible = true;
    if (p.y > w - .66 && b.vel > 1 && (b.tE = (b.tE || 0) - dt) <= 0) { b.tE = .09; carimba(p.x + sin(b.dir) * .1, p.z + cos(b.dir) * .1, .55 + b.vel * .06, .15, atan2(cos(b.dir), sin(b.dir)), .22 + b.vel * .03); if (b.vel > 3 && random() < .4) solta(GOTA, p.x, w + .05, p.z, (random() - .5) * .8, .8 + random(), (random() - .5) * .8, .5, .02, { grav: 9, ar: .3 }); }
  }
}
let dor = null, apagou = false;
function machuca(q, fx, fz, seco, briga) {
  VIDA.v = max(0, VIDA.v - q); VIDA.t = 0; CAM.tremor = briga ? max(CAM.tremor, .55) : 1; JOG.v.x += fx * 5; JOG.v.z += fz * 5; if (!briga) toca('feras', 'mordida', { p: JOG.p, ref: 8, v: 1.1 }); if (!seco) { bolhas(JOG.p.x, JOG.p.y + 1, JOG.p.z, 16, .22); respingo(JOG.p.x, JOG.surf, JOG.p.z, 1.3); } try { if (navigator.vibrate) navigator.vibrate(160); } catch (e) {}
  if (VIDA.v <= 0 && !apagou) { apagou = true; tSusto = 25; feito('mordido'); Promise.resolve(AO.desmaia()).finally(() => { VIDA.v = 1; VIDA.t = 9; apagou = false; }); }
}
function painel(dt) { // vermelho nas bordas quando o pirata está ferido; a faixa da luta quando há fera ou casco avariado
  VIDA.t += dt; if (VIDA.t > 6 && VIDA.v < 1) VIDA.v = min(1, VIDA.v + dt * (VIDA.v < .4 ? .04 : .003)); /* sozinha a vida só volta até quase metade: o resto é com comida */ CASCO_N.t += dt; if (CASCO_N.t > 12 && CASCO_N.v < 1) CASCO_N.v = min(1, CASCO_N.v + dt * (NAVIO.atracado ? .10 : .012));
  if (!dor) { const hud = document.getElementById('hud'); if (!hud) return; dor = h('div', { id: 'dor' }); hud.prepend(dor); FX.el = h('div.tira', { id: 'fera', hidden: true }, FX.nome = h('b', {}, 'Goela de Brasa'), h('i.calha.viva', {}, FX.vida = h('i')), FX.linha = h('span.casco', {}, 'Casco', h('i.calha', {}, FX.casco = h('i')))); hud.append(FX.el); }
  const a = cl((1 - VIDA.v) * .85 + max(0, .7 - VIDA.t) * .8, 0, 1); if (abs(a - (dor._a ?? -1)) > .01) { dor._a = a; dor.style.opacity = a.toFixed(2); }
  const mg = lutando() && MEG.est !== 'foge', luta = mg || LUTA.on, mostra = luta || CASCO_N.v < .985; if (mostra === FX.el.hidden) FX.el.hidden = !mostra; if (mostra) { const chao = luta && !mg && !LUTA.nau && !JOG.aBordo && JOG.modo === 'chao' && LUTA.nome !== 'Kraken'; if (chao !== FX.linha.hidden) FX.linha.hidden = chao; FX.nome.hidden = !luta; FX.vida.parentNode.hidden = !luta; const v = mg ? MEG.vida / MEG.cheia : LUTA.v, nm = mg ? 'Goela de Brasa' : LUTA.nome; if (luta && nm !== FX.nm) { FX.nm = nm; FX.nome.textContent = nm; } const bg = luta && !mg && !!LUTA.briga; if (bg !== FX.bg) { FX.bg = bg; FX.el.classList.toggle('briga', bg); } if (LUTA.chamas !== FX.nc) { FX.nc = LUTA.chamas; FX.v = -1; const p = FX.vida.parentNode; FX.el.classList.toggle('sete', !!FX.nc); while (FX.ch && FX.ch.length) FX.ch.pop().remove(); FX.ch = Array.from({ length: FX.nc }, () => { const i = h('em', { html: '<svg viewBox="0 0 20 28"><path d="M10 1c1.200 5.500 7.600 8.200 7.600 16.200 0 6-3.700 9.600-7.600 9.600s-7.600-3.600-7.600-9.300c0-3.500 1.700-5.700 3.300-7.900.6 1.900 1.300 2.900 2.500 3.500C7.700 8.800 8.200 4.700 10 1z"/><path d="M10.200 14.500c.7 2.700 3.300 3.900 3.300 7.300 0 2.700-1.700 4.300-3.500 4.300s-3.500-1.600-3.500-4.100c0-3 2.700-4.300 3.700-7.500z"/></svg>' }); p.before(i); return i; }); } if (FX.nc && v !== FX.v) FX.ch.forEach((e, i) => { const k = min(1, max(0, v * FX.nc - i)); e.className = k <= 0 ? 'foi' : k < .999 ? 'meia' : ''; e.style.setProperty('--k', k.toFixed(2)); }); if (v !== FX.v) { FX.v = v; FX.vida.style.transform = `scaleX(${v.toFixed(3)})`; } const c = +CASCO_N.v.toFixed(2); if (c !== FX.c) { FX.c = c; FX.casco.style.transform = `scaleX(${c})`; FX.el.classList.toggle('mal', c < .35); } }
}
const FX = {};

// ---------------------------------------------------------------- megalodonte
export const lutaNoMar = () => lutando() || LUTA.on; let MEG = null; const lutando = () => !!MEG && !['longe', 'sombra', 'some'].includes(MEG.est), VIDAS = { galeao: 10, bergantim: 8, chalupa: 6 }, DANO = { galeao: .16, bergantim: .20, chalupa: .25 }, INI = { prox: PARAM.has('fera') ? 6 : sorte(26, 40) }, BOCA_M = 12.4; // distância do meio do corpo até a boca
function muda(b, e, T = 0) { b.est = e; b.t = 0; b.T = T; b.fez = 0; }
const meioC = () => { const c = NAVIO.f && NAVIO.f.casco; return c ? (c[1] - c[0]) / 2 : 14; }; // metade do comprimento do casco
const noMar = (c = 0) => !NAVIO.atracado && !NAVIO.manobra && !NAVIO.amarra && (JOG.aBordo || hypot(JOG.p.x - NAVIO.x, JOG.p.z - NAVIO.z) < 60) && MAR.costa > (c || (MEG && MEG.est !== 'longe' ? 110 : 220));
function sacode(rola, arfa, k = 1) { NAVIO.vb = cl(NAVIO.vb + rola, -.9, .9); NAVIO.va = cl(NAVIO.va + arfa, -.3, .3); NAVIO.vy = cl(NAVIO.vy + abs(rola) * 1.6, -2, 2); if (JOG.aBordo) CAM.tremor = max(CAM.tremor, k); }
function estoura(x, z, f) { // a água explode em coroa: gotas grossas e um véu fino de borrifo
  const w = alturaMar(x, z), lv = Q.nome === 'leve' ? .4 : 1; for (let i = 0; i < 130 * lv; i++) { const a = random() * 6.283, r = 1 + random() * 4.5 * f, v = 2.5 + random() * 6.5; solta(GOTA, x + sin(a) * r, w + .1, z + cos(a) * r, sin(a) * v, 4 + random() * random() * 17 * f, cos(a) * v, 1.3 + random() * 1.1, .035 + random() * random() * .10, { grav: 9.8, ar: .28 }); }
  for (let i = 0; i < 70 * lv; i++) { const a = random() * 6.283, r = random() * 6.5 * f, v = 1 + random() * 4; solta(NEVOA, x + sin(a) * r, w + .2 + random(), z + cos(a) * r, sin(a) * v, 2 + random() * 10 * f, cos(a) * v, .9 + random() * 1.3, .35 + random() * .55, { cresce: 1.5, grav: 7, ar: 1.1, op: .13 + random() * .16 }); }
  for (let i = 0; i < 6; i++) { const a = i * 1.047; carimba(x + sin(a) * 4 * f, z + cos(a) * 4 * f, 5 * f, 4 * f, a, 1); }
}
function apanha(p, v, agua) { // uma bala de canhão passou perto?
  const b = MEG; if (!lutando() || b.est === 'foge') return false; _s.set(sin(b.dir) * cos(b.arf), sin(b.arf), cos(b.dir) * cos(b.arf)); const k = cl(_q.copy(p).sub(b.p).dot(_s), -12, 13.5), d = _q.addScaledVector(_s, -k).length(); if (d > (agua ? 7.6 : 6.4)) return false; return fereMeg(b, FORCA.canhao, p);
}
function fereMeg(b, q, p) {
  b.vida -= q; b.u.uFer.value = 1; for (let i = 0; i < 26; i++) solta(random() < .5 ? GOTA : AREIA, p.x, p.y + .3, p.z, (random() - .5) * 9, 3 + random() * 7, (random() - .5) * 9, 1.1, .09, { cresce: .6, grav: 9, ar: .7, op: .9 }); toca('feras', 'rugido', { p: b.p, ref: 60, v: 1.25, t: 1.12, longe: true }); toca('feras', 'quebra', { p, ref: 40, v: .5, longe: true });
  if (b.vida <= 0) { muda(b, 'foge', 8); const q = floor(sorte(260, 420)); b.ouro = q; feito('megalodonte'); setTimeout(() => { ganha(pirata(), q); salvaPerfil(); JOG.som('moedas'); aviso(`Você venceu o megalodonte! O tesouro que ele engoliu é seu: ${q} moedas de ouro.`); }, 1900); } else if (b.est === 'bote' && random() < .6) muda(b, 'passa', 3.5); return true;
}
ALVOS.push(apanha); MIRAS.push(() => (lutando() && MEG.est !== 'foge' ? MEG.p : null));
TIROS.push((o, d, mx) => { // tubarão perto da superfície foge; no megalodonte a pistola só arranha
  let m = null; for (const b of TUB) if (b.est && b.est !== 'foge' && b.m.visible) { const w = alturaMar(b.p.x, b.p.z); if (w - b.p.y > 1.3) continue; const t = naBola(o, d, b.p.x, min(b.p.y + .3, w), b.p.z, .8); if (t !== null && t < mx + 1.6 && (!m || t < m.t)) m = { t: min(t, mx - .01), b }; }
  const G = MEG; if (G && lutando() && G.est !== 'foge') { _s.set(sin(G.dir) * cos(G.arf), sin(G.arf), cos(G.dir) * cos(G.arf)); for (let k = -10; k < 12; k += 2.5) { const x = G.p.x + _s.x * k, y = G.p.y + _s.y * k, z = G.p.z + _s.z * k, t = naBola(o, d, x, y, z, 2.1); if (t !== null && t < mx + 1.5 && (!m || t < m.t)) m = { t: min(t, mx - .01), g: G }; } }
  return m && { t: m.t, faz: (p) => { if (m.g) { if (m.g.vida > .15) { m.g.vida -= FORCA.pistola * .05; m.g.u.uFer.value = .7; for (let i = 0; i < 8; i++) solta(AREIA, p.x, p.y, p.z, (random() - .5) * 3, 1 + random() * 3, (random() - .5) * 3, .7, .04, { cresce: .3, grav: 8, ar: 1, op: .8 }); toca('feras', 'mordida', { p, ref: 26, v: .6, t: 1.3 }); } else fereMeg(m.g, FORCA.pistola * .2, p); return; } const b = m.b; b.est = 'foge'; b.t = 0; b.T = sorte(16, 26); b.rumo = atan2(b.p.x - o.x, b.p.z - o.z); if (dono === b) dono = null; b.u.uFer.value = 1; for (let i = 0; i < 12; i++) solta(GOTA, p.x, p.y + .05, p.z, (random() - .5) * 2.4, 1.5 + random() * 2.6, (random() - .5) * 2.4, .8, .03, { grav: 9.8, ar: .3 }); toca('feras', 'geme', { p, ref: 16, v: .7, t: 1.9 }); } };
});
/** o casco perde força; quando não aguenta, o navio é rebocado para o porto (devolve true) */
export function avaria(dano) {
  CASCO_N.v = max(0, CASCO_N.v - dano * FORCA.casco); CASCO_N.t = 0; try { if (navigator.vibrate) navigator.vibrate([200, 60, 120]); } catch (e) {} if (CASCO_N.v > 0 || apagou) return false;
  apagou = true; const p = pirata(), q = min(150, floor(p.ouro * .1)); p.ouro -= q; salvaPerfil(); Promise.resolve(AO.naufraga(q)).finally(() => { CASCO_N.v = 1; CASCO_N.t = 99; apagou = false; }); return true;
}
function mordeNavio(b, lado) {
  const N = NAVIO, dano = (DANO[N.id] || .2) * sorte(.85, 1.15); b.boca = 0; b.u.uBoca.value = .25; sacode(lado * .62, .12, 1); N.vel *= .3; _q.copy(b.p).addScaledVector(_s, BOCA_M); toca('feras', 'mordida', { p: _q, ref: 40, v: 1.3, t: .62 }); toca('feras', 'quebra', { p: _q, ref: 40, v: 1.2 }); toca('feras', 'rugido', { p: _q, ref: 60, v: .9, atraso: .35 }); estoura(_q.x, _q.z, .8);
  for (let i = 0; i < 26; i++) solta(AREIA, _q.x, _q.y + 1.5 + random() * 2, _q.z, (random() - .5) * 9, 3 + random() * 7, (random() - .5) * 9, 1.8, .10, { cresce: .1, grav: 9, ar: .3, op: 1 });
  if (avaria(dano)) muda(b, 'some', 6); else if (b.mordidas++ === 0) aviso('Ele mordeu o casco! Vá para os canhões e atire quando ele passar ao lado.');
}
function megalodonte(dt, joga) {
  if (!MEG) { MEG = cria('megalodonte'); MEG.est = 'longe'; MEG.prox = INI.prox; MEG.vida = MEG.cheia = 10; } const b = MEG, N = NAVIO, sN = sin(N.dir), cN = cos(N.dir), p = b.p;
  if (b.est === 'longe') { b.m.visible = false; if (joga && noMar() && !LUTA.on) { b.prox -= dt; if (b.prox < 9 && !b.calou) { b.calou = 1; aviso(b.vezes ? 'O mar ficou quieto outra vez… ele voltou.' : 'As gaivotas sumiram. O mar ficou quieto demais…'); toca('feras', 'geme', { v: .35, t: .72 }); } } if (b.prox > 0) return; muda(b, 'sombra'); b.vezes = (b.vezes || 0) + 1; b.lado = random() < .5 ? -1 : 1; p.set(N.x - sN * 95 + cN * 14 * b.lado, -20, N.z - cN * 95 - sN * 14 * b.lado); b.dir = N.dir; b.vel = 12; b.cheia = b.vida = VIDAS[N.id] || 8; b.mordidas = b.botes = 0; b.tT = 0; b.arf = b.rol = b.emp = 0; toca('feras', 'geme', { p, ref: 60, v: 1.1 }); }
  b.t += dt; const w = alturaMar(p.x, p.z), rx = p.x - N.x, rz = p.z - N.z, ao = rx * sN + rz * cN, de = rx * cN - rz * sN, d = hypot(rx, rz); b.boca = .13; b.m.visible = true; if (b.est !== 'bote') b.emp = (b.emp || 0) * max(0, 1 - dt * 2.5);
  if (joga && !noMar() && !['some', 'foge'].includes(b.est)) { muda(b, 'some', 7); if (b.mordidas) aviso('O megalodonte desistiu e voltou para o fundo.'); }
  if (lutando() && b.est !== 'foge' && (b.tT -= dt) <= 0) { b.tT = 2.35; toca('feras', 'tambor', { v: .62 }); }
  if (b.est === 'sombra') { // passa por baixo do navio, sem pressa: só uma sombra
    const ax = N.x + sN * 74, az = N.z + cN * 74; nada(b, atan2(ax - p.x, az - p.z), N.vel + 10, d < 60 ? -12.8 - (N.f.calado || 2) * .5 : -18, dt, .5, .6); if (!b.fez && ao > -12) { b.fez = 1; toca('feras', 'geme', { p, ref: 50, v: 1.3 }); sacode(.13 * b.lado, .03, .45); if (JOG.aBordo) aviso('Uma sombra enorme passou por baixo do navio…'); } if (ao > 46) { muda(b, 'salto'); b.lado = de > 0 ? 1 : -1; }
  } else if (b.est === 'ronda') {
    const R = 50, a = atan2(rx, rz), al = a + b.lado * .55, ax = N.x + sin(al) * R, az = N.z + cos(al) * R; nada(b, atan2(ax - p.x, az - p.z), 11 + N.vel * .7 + max(0, d - 60) * .25, w - 5.3, dt, .75, .9); if (b.t > b.T && d < 68) { b.botes++; if (b.botes > 8) { muda(b, 'some', 7); aviso('O megalodonte cansou de você… por enquanto.'); } else if (b.botes % 3 === 0) muda(b, 'salto'); else { muda(b, 'bote'); b.alvo = sorte(-.5, .5) * meioC(); toca('feras', 'rugido', { p, ref: 60, v: 1, longe: true }); } }
  } else if (b.est === 'bote') { // vem de lado, abre a boca e morde o casco
    const ax = N.x + sN * b.alvo, az = N.z + cN * b.alvo; const q = hypot(ax - p.x, az - p.z); b.boca = q < 42 ? .72 : .15; b.emp += ((q < 38 ? .34 : 0) - b.emp) * min(1, dt * 2.6); nada(b, atan2(ax - p.x, az - p.z), 16.5, q < 40 ? w - 2.3 : w - 5.4, dt, 1.4, 1.6); _s.set(sin(b.dir), .22, cos(b.dir)); const bx = p.x + _s.x * BOCA_M - N.x, bz = p.z + _s.z * BOCA_M - N.z, la = abs(bx * cN - bz * sN); if (la < N.f.meia + 1.6 && abs(bx * sN + bz * cN) < meioC() + 4 && !b.fez) { b.fez = 1; mordeNavio(b, de > 0 ? -1 : 1); if (b.est === 'bote') muda(b, 'passa', 4.5); } else if (b.t > 11) muda(b, 'ronda', sorte(5, 9));
  } else if (b.est === 'passa') { nada(b, b.dir, 12, b.t < b.T * .7 ? -19 : -9, dt, .4, 1.5); if (b.t > b.T) { muda(b, 'ronda', sorte(7, 12)); b.lado = random() < .5 ? -1 : 1; } }
  else if (b.est === 'salto') { // mergulha fundo e salta inteiro para fora d'água, ao lado do navio
    if (!b.fez) { const ax = N.x + sN * 30 + cN * 31 * b.lado, az = N.z + cN * 30 - sN * 31 * b.lado, q = hypot(ax - p.x, az - p.z); nada(b, atan2(ax - p.x, az - p.z), cl(q * .6, 13, 24), -19, dt, 1.6, 1.2); if (q < 9 || b.t > 9) { b.fez = 1; b.dir = ang(N.dir + PI * .97 + sorte(-.12, .12)); b.giro = 0; p.y = max(p.y, -18.5); b.vy = 23.6; b.vh = 10.5; b.fora = 0; toca('feras', 'geme', { p, ref: 60, v: 1, t: 1.5 }); } }
    else { b.vy -= 9.8 * dt; b.vel = b.vh; p.y += b.vy * dt; p.x += sin(b.dir) * b.vh * dt + sN * N.vel * dt; p.z += cos(b.dir) * b.vh * dt + cN * N.vel * dt; b.arf += (atan2(b.vy, b.vh) * .92 - b.arf) * min(1, dt * 7); b.rol += (.75 * b.lado * (b.fora ? 1 : 0) - b.rol) * min(1, dt * 1.2); b.giro = .25 * b.lado; b.boca = p.y > -7 ? .72 : .13;
      if (!b.fora && p.y > w - 8) { b.fora = 1; estoura(p.x + sin(b.dir) * 6, p.z + cos(b.dir) * 6, 1.5); toca('feras', 'salto', { p, ref: 50, v: 1.2, longe: true }); toca('feras', 'rugido', { p, ref: 70, v: 1.3, atraso: .25, longe: true }); if (!b.visto) { b.visto = 1; aviso('GOELA DE BRASA, o megalodonte! Todos aos canhões!'); } }
      if (b.fora === 1) { for (let i = 0; i < (Q.nome === 'leve' ? 4 : 11); i++) { const k = sorte(-12.5, 12.5); solta(GOTA, p.x + sin(b.dir) * k, p.y + sorte(-3.6, .6) + sin(b.arf) * k, p.z + cos(b.dir) * k, (random() - .5) * 2, -1, (random() - .5) * 2, 1, .03 + random() * .05, { grav: 9.8, ar: .3 }); } if (b.vy < 0 && p.y < w - 1.5) { b.fora = 2; estoura(p.x + sin(b.dir) * 8, p.z + cos(b.dir) * 8, 2); toca('feras', 'salto', { p, ref: 60, v: 1.5, t: .86, longe: true }); setTimeout(() => sacode(-.34 * b.lado, .06, .8), 700); } }
      if (b.fora === 2 && p.y < -12) { muda(b, 'ronda', sorte(8, 13)); b.vy = 0; } }
  } else { nada(b, atan2(rx, rz), b.est === 'foge' ? 5 : 11, -46, dt, .4, .4); if (b.est === 'foge') { b.rol += dt * .3; if (random() < dt * 14) bolhas(p.x + sorte(-5, 5), min(p.y + 3, w - .5), p.z + sorte(-5, 5), 6, .5); } if (b.t > b.T) { b.est = 'longe'; b.prox = b.vida <= 0 ? sorte(420, 640) : sorte(150, 240); b.visto = b.calou = 0; b.m.visible = false; } }
  if (b.est !== 'longe') { posa(b, dt); const s = p.y > w - 7.6 && b.fora !== 1; if (s && (b.tE = (b.tE || 0) - dt) <= 0) { b.tE = .08; const fx = p.x + sin(b.dir) * .6, fz = p.z + cos(b.dir) * .6, k = cl(b.vel / 14, .3, 1); carimba(fx, fz, 4.4, 1.3, atan2(cos(b.dir), sin(b.dir)), .75 * k); for (const l of [-1, 1]) carimba(fx - sin(b.dir) * 8 + cos(b.dir) * 4.2 * l, fz - cos(b.dir) * 8 - sin(b.dir) * 4.2 * l, 5.6, .9, atan2(cos(b.dir), sin(b.dir)) + l * .25, .5 * k); for (let i = 0; i < 5; i++) solta(GOTA, fx + sin(b.dir) * 1.6 + (random() - .5), w + .1, fz + cos(b.dir) * 1.6 + (random() - .5), (random() - .5) * 3.4 + sin(b.dir) * 2, 1 + random() * 2.6 * k, (random() - .5) * 3.4 + cos(b.dir) * 2, .6, .02 + random() * .03, { grav: 9.8, ar: .3 }); if (random() < .4) solta(NEVOA, fx + sin(b.dir) * 1.4, w + .1, fz + cos(b.dir) * 1.4, sin(b.dir) * 1.5, .5, cos(b.dir) * 1.5, .7, .3, { cresce: 1.1, grav: 1.5, ar: 1, op: .16 }); } }
}

// ---------------------------------------------------------------- ligação com o jogo
export function atualizaFeras(dt, joga) { if (!GEO) { if (joga) carregaFeras(); return; } dt = min(dt, .06); if (!joga && !lutando() && !TUB.length) return; tubaroes(dt, joga); megalodonte(dt, joga); painel(dt); }
export function deslocaFeras(dx, dz) { for (const b of MEG ? [...TUB, MEG] : TUB) { b.p.x += dx; b.p.z += dz; b.m.matrix.setPosition(b.p); b.m.matrixWorld.copy(b.m.matrix); } }
export function tiraFeras() { for (const b of TUB) { b.est = ''; b.m.visible = false; } dono = null; if (MEG && MEG.est !== 'longe') { MEG.est = 'longe'; MEG.prox = sorte(60, 110); MEG.calou = 0; MEG.m.visible = false; } }
export const PROVA_F = { tub: TUB, VIDA, CASCO_N, fere: machuca, morde: () => mordeNavio(MEG, 1), acerta: () => apanha(MEG.p.clone(), null, false), get meg() { return MEG; }, chama(e) { if (!MEG) return; if (e) { MEG.prox = 0; if (MEG.est === 'longe') return; muda(MEG, e, 9); MEG.alvo = 0; } else MEG.prox = 0; } };
if (PARAM.has('fera')) window.FERAS = PROVA_F; void exp;
