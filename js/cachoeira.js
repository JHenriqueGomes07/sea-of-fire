// Cachoeiras. Na ilha principal a água desce do alto da montanha, cai no lago e segue pelo riacho até o mar; atrás dela há uma gruta.
// Outras ilhas também têm a sua: a boca, o rumo e a altura vêm do molde da ilha.
import { THREE, U, V3, Q, GLSL, cenaTransp, camera } from './nucleo.js';
import { LUGAR, daqui, chao, leitor } from './mundo.js';
import { poeLugar, giraLugar } from './lugar.js';
import { solta, NEVOA, GOTA } from './particulas.js';
import { carimba } from './agua.js';
const { sin, cos, min, max, hypot, sqrt, random, PI } = Math, G9 = 9.81, LEVE = Q.nome === 'leve';
/** de onde a água cai, com que pressa ela sai da beirada, e onde ela bate no lago */
export const QUEDA = { x: -30, y: 34, z: -103.7, v: 2.3, pe: V3(-30, 0, -97.8) };
/** por onde corre o riacho: do lago até o mar */
export const RIACHO = [[-16, -60], [-7, -47], [-10, -30], [-3, -14], [-7, 1], [-9, 13]];
const ALTO = [[-22, 47, -138], [-24.6, 43.6, -133], [-27, 40.5, -128], [-29.2, 38.4, -123.4], [-31, 36.6, -119], [-30.8, 35.4, -115], [-30, 34.6, -111], [-29.8, 34.25, -107.4], [-30, 34.0, -103.7]];
const TODAS = [];
/** faixa de água: P(t) devolve [x, y, z, meia largura, tempo de viagem]; cada camada tem uma semente e um avanço */
function faixa(v, L, n, m, sem, tipo) {
  const b = v.p.length / 3; for (let j = 0; j <= n; j++) { const [x, y, z, w, t, dx = 1, dz = 0, av = 0, cu = .32] = L(j / n); for (let i = 0; i <= m; i++) { const u = i / m * 2 - 1, k = cu * cos(u * PI / 2); v.p.push(x + dx * u * w - dz * (k + av), y, z + dz * u * w + dx * (k + av)); v.a.push(u, t, w, sem); v.k.push(tipo, j / n); } }
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = b + j * (m + 1) + i, c = a + m + 1; v.i.push(a, c, a + 1, a + 1, c, c + 1); }
}
/** D: { x, y, z = boca; v = pressa; giro = para onde cai; larg = largura (1 = a da ilha principal); alto = leito de cima, da nascente até a boca (no lugar da ilha) } */
function cria(D, lugar, chaoD) {
  const TQ = sqrt(2 * D.y / G9), kl = D.larg || 1, gc = cos(D.giro || 0), gs = sin(D.giro || 0), v = { p: [], a: [], k: [], i: [] }, cai = (x0, w0, w1, av, atraso = 0, fim = 1, vz = D.v) => (f) => { const t = atraso + (TQ * fim - atraso) * f, y = D.y + .12 - G9 * t * t / 2; return [x0 * kl * (1 + .12 * f), max(y, -.25), -.3 + vz * t, (w0 + (w1 - w0) * f ** .7) * kl, t, 1, 0, av, .42 * w0 * .4]; };
  const nq = LEVE ? 18 : 34; faixa(v, cai(0, 1.7, 2.35, 0), nq, 6, .13, 0); faixa(v, cai(.25, 1.15, 1.75, .34, 0, 1, 2.62), nq, 5, .57, 0); if (!LEVE) faixa(v, cai(-.45, .8, 1.35, .62, .05, 1, 2.9), nq, 4, .81, 0);
  faixa(v, cai(-2.35, .28, .62, -.30, .12, 1, 1.75), nq >> 1, 3, .29, 0); faixa(v, cai(2.2, .22, .50, -.34, .16, 1, 1.6), nq >> 1, 3, .41, 0); // fios finos dos lados
  { // o riacho de cima, correndo até a beirada
    let d = 0; const A = D.alto.map(([x, y, z]) => [(x - D.x) * gc - (z - D.z) * gs, y, (x - D.x) * gs + (z - D.z) * gc]), solo = (x, z) => chaoD(D.x + x * gc + z * gs, D.z - x * gs + z * gc), S = A.map((p, i) => (d += i ? hypot(p[0] - A[i - 1][0], p[2] - A[i - 1][2]) : 0)), em = (s) => { let i = 1; while (i < A.length - 1 && S[i] < s) i++; const f = (s - S[i - 1]) / (S[i] - S[i - 1]), a = A[i - 1], b = A[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
    faixa(v, (f) => { const s = f * d, p = em(s), q = em(min(d, s + .6)), o = em(max(0, s - .6)), l = hypot(q[0] - o[0], q[2] - o[2]) || 1; return [p[0], max(p[1] + .10, solo(p[0], p[2]) + .10), p[2], (1.0 + .7 * f) * kl, s / 2.4, -(q[2] - o[2]) / l * -1, (q[0] - o[0]) / l * -1, 0, 0]; }, LEVE ? 20 : 36, 3, .7, 1);
  }
  const noLugar = (P) => { for (let i = 0; i < P.length; i += 3) { const x = P[i], z = P[i + 2]; P[i] = D.x + x * gc + z * gs; P[i + 2] = D.z - x * gs + z * gc; } return P; }, un = { ...U, uLx: { value: new THREE.Vector2(gc, -gs) }, uBo: { value: new THREE.Vector2(D.x, D.z) } };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(noLugar(v.p), 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(v.a, 4)); g.setAttribute('aK', new THREE.Float32BufferAttribute(v.k, 2)); g.setIndex(v.i); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: GLSL + /* glsl */`uniform vec2 uLx; attribute vec4 aA; attribute vec2 aK; varying vec4 vA; varying vec2 vK; varying vec3 vMundo, vN;
    void main(){ vA=aA; vK=aK; vec3 p=position; vN=normal; if(aK.x<.5){ float n=textureLod(uRuido,vec2(aA.x*.11+aA.w*3.,(aA.y-uT)*.35+aA.w),0.).r-.5, n2=textureLod(uRuido,vec2(aA.x*.27+aA.w*5.,(aA.y-uT)*.9+aA.w),0.).g-.5; p.xz+=vec2(n*1.5+n2*.6,n*1.6+n2*.9)*smoothstep(.03,.7,aK.y); p.xz+=uLx*aA.x*aA.z*n2*.7; p.x+=uVento.x*uVento.z*.35*aK.y*aK.y; } vMundo=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: GLSL + /* glsl */`uniform vec2 uLx; varying vec4 vA; varying vec2 vK; varying vec3 vMundo, vN;
    void main(){ float u=vA.x, xm=u*vA.z, s=vA.y-uT, S=vA.w, vK2=step(vA.z,.9); // s: cada gota leva o seu desenho enquanto cai
      float n1=texture2D(uRuido,vec2(xm*.085+S*3.1,s*.21+S)).r, n2=texture2D(uRuido,vec2(xm*.31+S*1.7,s*.47)).g, n3=texture2D(uRuido,vec2(xm*.93-S,s*1.15+.3)).r; float d=(n1*.40+n2*.34+n3*.26-.5)*2.3+.5;
      vec3 ceu=ceuEm(vec3(0.,1.,0.),6.), N=normalize(vN); if(N.z*uLx.x-N.x*uLx.y<0.) N=-N; float som=nuvemSombra(vMundo.xz), sol=clamp(dot(N,uSolDir)*.75+.35,0.,1.); vec3 luz=uSolCor*som*sol*.3183+ceu*.80+vec3(.006,.008,.011); vec3 V=normalize(cameraPosition-vMundo); float tr=pow(max(dot(-V,uSolDir),0.),4.);
      float a; vec3 c;
      if(vK.x<.5){ float p=vK.y, bo=1.-smoothstep(.34,1.,abs(u)+(n1-.5)*1.5+(n2-.5)*.9), ab=mix(.10,.44,smoothstep(.0,.75,p))+.16*vK2; a=bo*smoothstep(ab,ab+.34,d); a*=mix(.62,1.,smoothstep(0.,.14,p))*mix(1.,.86,p);
        float br=smoothstep(.0,.13,p)*smoothstep(.12,.86,d); c=mix(vec3(.10,.24,.27),vec3(.80,.86,.88),br)*luz*mix(.86,.72,p)*(.72+.42*n2)+uSolCor*tr*.06*vec3(.8,.95,1.)*a; }
      else { float bo=1.-smoothstep(.60,1.,abs(u)+(n1-.5)*.6), es=smoothstep(.50,.66,d+.10*vK.y); a=bo*mix(.58,.95,es); c=mix(vec3(.055,.15,.14),vec3(.88,.93,.94),es)*luz; vec3 R=reflect(-V,vec3(0.,1.,0.)); c+=ceuEm(vec3(R.x,abs(R.y),R.z),3.)*.10*(1.-es); }
      if(a<.01) discard; for(int i=0;i<${U.uLuzP.value.length};i++){ vec4 lp=uLuzP[i]; if(lp.w<=0.) continue; vec3 lv=lp.xyz-vMundo; float d2=dot(lv,lv); if(d2<lp.w*lp.w) c+=uLuzC[i]/(d2+.5)*.28*pow(1.-d2/(lp.w*lp.w),2.); }
      c=neblina(c,vMundo); gl_FragColor=vec4(c*a,a); }` });
  const ms = new THREE.Mesh(g, m); ms.renderOrder = 3; ms.name = 'cachoeira'; cenaTransp.add(ms);
  // arco-íris: só aparece onde a luz do sol volta das gotinhas para o olho de quem vê, a 42 graus
  const alc = D.v * TQ, ga = new THREE.PlaneGeometry(26, 20); ga.translate(0, 8.5, alc + 2.4); noLugar(ga.attributes.position.array); const ma = new THREE.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vMundo; void main(){ vMundo=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: GLSL + `uniform vec2 uLx,uBo; varying vec3 vMundo; void main(){ vec3 v=normalize(vMundo-cameraPosition); float an=degrees(acos(clamp(dot(v,-uSolDir),-1.,1.))); vec3 x=(vec3(42.4,41.2,40.2)-an)/vec3(.75,.80,.85); vec3 c=exp(-x*x); vec2 q=vec2(dot(vMundo.xz-uBo,uLx),vMundo.y-3.5)/vec2(11.,9.); float ne=smoothstep(1.,.2,length(q)); gl_FragColor=vec4(c*ne*uSolCor*.018*smoothstep(.02,.15,uSolDir.y)*nuvemSombra(vMundo.xz),1.); }` });
  const ar = new THREE.Mesh(ga, ma); ar.renderOrder = 4; cenaTransp.add(ar); const A = { m: [ms, ar], lugar, D, TQ, kl, gc, gs, pe: V3(D.x + alc * gs, 0, D.z + alc * gc), nev: 0, got: 0, esp: 0 }; TODAS.push(A); return A;
}
export function criaCachoeira() { cria({ ...QUEDA, giro: 0, larg: 1, alto: ALTO }, LUGAR.monta, chao); }
/** as cachoeiras de uma ilha recém-montada. F.quedas = [[x, y, z, rumo, meia largura, comprimento do leito, subida do leito, pressa]] no molde */
export function poeQuedas(l, q, F) {
  l.quedas = (F.quedas || []).map(([x, y, z, ru, w, le, so, v]) => { const [X, Z] = poeLugar(q, x, z), giro = giraLugar(q, ru), e = q.s, L = le * e * .92; return cria({ x: X, y: y * e, z: Z, v: v * sqrt(e), giro, larg: w * e / 1.75, alto: [1, .75, .5, .25, 0].map((f) => [X - sin(giro) * L * f, y * e + so * L * f, Z - cos(giro) * L * f]) }, l, leitor(l.mapa).chao); });
}
export function tiraQuedas(l) { for (let i = TODAS.length - 1; i >= 0; i--) if (TODAS[i].lugar === l) { for (const m of TODAS[i].m) { cenaTransp.remove(m); m.geometry.dispose(); m.material.dispose(); } TODAS.splice(i, 1); } l.quedas = []; }
/** a cachoeira da ilha onde o jogador está (para o som) */
export const quedaDaqui = () => TODAS.find((A) => daqui(A));
export function atualizaCachoeira(dt) { for (const A of TODAS) corre(A, dt); }
function corre(A, dt) {
  const { D, TQ, gc, gs } = A, P = A.pe, d = camera.position.distanceTo(P), v = daqui(A) && d < 1100, k = A.kl, joga = (tipo, a, y, b, vx, vy, vz, ...r) => solta(tipo, D.x + a * gc + b * gs, y, D.z - a * gs + b * gc, vx * gc + vz * gs, vy, -vx * gs + vz * gc, ...r), pz = D.v * TQ; A.m[0].visible = v; A.m[1].visible = v && d < 160 && U.uSolDir.value.y > .03; if (!v || U.uSubm.value > .5) return;
  if (d < 90) carimba(P.x + sin(U.uT.value * 1.7) * .5, P.z + .4 * gc, 2.9 * k, 1.7 * k, D.giro, .95, .9);
  const q = LEVE ? .5 : 1; if (d < 150) { for (A.nev += dt * 15 * q; A.nev > 1; A.nev--) { const a = random() * 6.283, r = random(); joga(NEVOA, cos(a) * r * 2.4 * k, .3 + random() * .8, pz + sin(a) * r * 1.2, cos(a) * (.5 + random()), .7 + random() * 1.7, .5 + sin(a) * .8 + random() * .5, 2.6 + random() * 1.6, 1.1 + random() * .8, { cresce: 1.35, grav: .22, ar: .9, op: .22 }); } }
  if (d < 150) for (A.esp += dt * 7 * q; A.esp > 1; A.esp--) { const t = .5 + random() * (TQ - .6); joga(NEVOA, (random() - .5) * 3.4 * k, D.y - G9 * t * t / 2, D.v * t + random() * .8, (random() - .5) * 1.2, -G9 * t * .55, .6 + random(), 1.5 + random(), .7 + random() * .6, { cresce: 1.1, grav: 1.2, ar: .8, op: .13 }); } // borrifo que se solta no caminho
  if (d < 45) for (A.got += dt * 60 * q; A.got > 1; A.got--) { const a = random() * 6.283, s = .8 + random() * 2.2; joga(GOTA, (random() - .5) * 3.6 * k, .1, pz + (random() - .5) * 1.4, cos(a) * s, 1.6 + random() * 3.4, sin(a) * s + .5, 1.1, .02 + random() * .025, { grav: 9.8, ar: .4 }); }
}
