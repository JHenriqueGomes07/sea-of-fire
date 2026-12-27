// O tempo lá fora, em números. O céu, o mar, a chuva, o navio e a gente da cidade olham para cá; quem manda é o js/tempo.js.
export const TEMPO = {
  est: 'limpo', alvo: 'limpo', // como está e para onde vai
  nuvem: 0, chuva: 0, mar: 0, vento: 0, molhado: 0, // 0 = nada, 1 = o pior que existe
  clarao: 0, raio: [0, 1, 0, 0], // relâmpago: quanto clareia tudo agora; de que lado do céu ele vem e com que força
  cima: [-.139, .985, -.104], // de onde a chuva cai (contra o vento)
  F: [1, 1, 1], H: [1, 1, 1], // quanto cresce cada família de ondas: na altura e no bico da crista
  n: 0, // muda quando o céu precisa ser refeito na hora
};
/** cada jeito de o tempo estar */
export const JEITOS_T = {
  limpo: { nome: 'Tempo bom', nuvem: 0, chuva: 0, mar: 0, vento: 0 },
  nublado: { nome: 'Nublado', nuvem: .42, chuva: 0, mar: .22, vento: .3 },
  chuva: { nome: 'Chuva', nuvem: .86, chuva: .55, mar: .42, vento: .45 },
  tempestade: { nome: 'Tempestade', nuvem: 1, chuva: 1, mar: 1, vento: 1 },
};
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** quanto do sol passa pelas nuvens, quanto da luz baça vem de cima e de que lado está a luz */
export const luzDoSol = (c = TEMPO.nuvem) => 1 - ss(.2, .6, c), luzDeCima = (c = TEMPO.nuvem) => ss(.64, .80, c), chovendo = (c = TEMPO.nuvem) => c > .62;
// ---------------------------------------------------------------- redemoinho e tromba d'água: o mesmo desenho na placa de vídeo e aqui
/** lugar (na ilha em uso), raio, força (0 a 1); tipo 0 = nenhum, 1 = redemoinho, 2 = furacão (na placa de vídeo a força dele vai negativa) */
export const RED = { x: 0, z: 0, r: 75, k: 0, tipo: 0, t: 0 };
export const GLSL_RED = /* glsl */`
/** vagalhões da tempestade: ondas compridas e altas que o navio sobe e desce (xy: inclinação, z: altura). a: quanto o lugar é aberto e fundo */
vec3 vagas(vec2 p, float a){ float k=clamp((uMarF.x-1.)/1.95,0.,1.); k*=k*a; if(k<=.002) return vec3(0.); vec2 q=p+uOrig.xy; k*=.82+.32*sin(dot(q,vec2(.0043,-.0069))+uT*.023); vec3 s=vec3(0.);
  #define VAGA(X,Z,W,A,F) { vec2 K=vec2(X,Z); float t=dot(q,K)-uT*W+F; s.z+=A*(cos(t)+.20*cos(2.*t)); s.xy-=A*K*(sin(t)+.40*sin(2.*t)); }
  VAGA(.02497,.02666,.5986,2.10,0.) VAGA(.05675,.01507,.759,1.15,1.7) VAGA(.02963,.09048,.9664,.50,4.1) return s*k; }
/** x: quanto o mar afunda aqui (m); y: quanto sobra das ondas; z: 0 na beira, 1 no meio */
vec3 funil(vec2 p){ if(abs(uRed.w)<=.001) return vec3(0.,1.,0.); vec2 q=p-uRed.xy; float r=length(q), R=uRed.z, u=r/R; if(u>=1.) return vec3(0.,1.,0.);
  if(uRed.w<0.) return vec3(-uRed.w*(1.5*exp(-r*r/46.)-.5*exp(-(r-13.)*(r-13.)/40.)),1.+uRed.w*.55*smoothstep(1.,.35,u),1.-u); float rc=R*.19, f=smoothstep(1.,.45,u), h=-uRed.w*R*.27*rc*rc/(r*r+rc*rc)*f;
  float a=atan(q.y,q.x), lr=log(max(u,.02)), s=sin(a*4.+lr*7.5+uT*1.15)*.60+sin(a*7.+lr*11.+uT*2.3)*.26; h+=s*uRed.w*R*.0125*smoothstep(1.,.70,u)*smoothstep(.05,.24,u); return vec3(h,1.-uRed.w*.82*smoothstep(1.,.35,u),1.-u); }
/** espuma riscada em espiral, que corre mais depressa perto do meio */
float espFunil(vec2 p){ vec2 q=p-uRed.xy; float r=length(q), R=uRed.z, u=r/R; if(abs(uRed.w)<=.001||u>=1.) return 0.; float tr=uRed.w<0.?1.:0.; float a=atan(q.y,q.x)*.15915494, lr=log(max(u,.02)), s=0., t=0., fi=0., om=mix(.62,1.5,tr)*min(.30/max(u,.05),2.6);
  for(int i=0;i<2;i++){ float f=fract(uT/7.+.5*float(i)), w=1.-abs(2.*f-1.), b=a+om*(f-.5)*7.*.15915494; s+=w*(textureLod(uRuido,vec2(b*4.+lr*1.25,lr*.42+uT*.020),0.).r*.55+textureLod(uRuido,vec2(b*9.+lr*3.1,lr*1.3+uT*.045+.37),0.).g*.45); fi+=w*textureLod(uRuido,vec2(b*13.+lr*8.5,lr*6.3+uT*.05+.11),0.).r; t+=w; } s/=t; fi/=t;
  float br=.5+.5*sin((a*4.*6.2831853+lr*7.5+uT*1.15)); float k=smoothstep(mix(.50,.42,tr),mix(.70,.66,tr),s+mix(.24,.17,tr)*(br-.5)+.12*smoothstep(.55,.12,u))*smoothstep(1.,.74,u)*mix(smoothstep(.05,.14,u),1.,tr), an=(1.-tr)*smoothstep(.055,.10,u)*smoothstep(.20,.12,u)*smoothstep(.30,.62,s); k*=mix(mix(.40,.92,smoothstep(.36,.66,fi)),1.,tr); return clamp(max(max(k*.94,an*(.45+.5*fi)),tr*smoothstep(.62,.22,u+(s-.5)*.55)),0.,1.)*abs(uRed.w); }
`;
const VAGA = [[.02497, .02666, .5986, 2.10, 0], [.05675, .01507, .759, 1.15, 1.7], [.02963, .09048, .9664, .50, 4.1]];
/** altura dos vagalhões no lugar (X, Z) do mundo, no instante t; em mar aberto e fundo */
export function vagasEm(X, Z, t) { let k = Math.min(1, Math.max(0, (TEMPO.F[0] - 1) / 1.95)); k *= k; if (k <= .002) return 0; let s = 0; for (const [a, b, w, A, f] of VAGA) { const u = X * a + Z * b - t * w + f; s += A * (Math.cos(u) + .20 * Math.cos(2 * u)); } return s * k * (.82 + .32 * Math.sin(X * .0043 - Z * .0069 + t * .023)); }
/** quanto o mar afunda em (x, z) e quanto sobra das ondas ali */
const _r = [0, 1]; export function funilEm(x, z) { if (RED.k < .001) { _r[0] = 0; _r[1] = 1; return _r; } const r = Math.hypot(x - RED.x, z - RED.z), u = r / RED.r; if (u >= 1) { _r[0] = 0; _r[1] = 1; return _r; } if (RED.tipo === 2) { _r[0] = RED.k * (1.5 * Math.exp(-r * r / 46) - .5 * Math.exp(-(r - 13) * (r - 13) / 40)); _r[1] = 1 - RED.k * .55 * ss(1, .35, u); return _r; } const rc = RED.r * .19, a = Math.atan2(z - RED.z, x - RED.x), lr = Math.log(Math.max(u, .02)), t = RED.t; _r[0] = -RED.k * RED.r * .27 * rc * rc / (r * r + rc * rc) * ss(1, .45, u) + (Math.sin(a * 4 + lr * 7.5 + t * 1.15) * .60 + Math.sin(a * 7 + lr * 11 + t * 2.3) * .26) * RED.k * RED.r * .0125 * ss(1, .70, u) * ss(.05, .24, u); _r[1] = 1 - RED.k * .82 * ss(1, .35, u); return _r; }
/** a correnteza dele: roda e puxa para o meio (m/s) */
const _c = [0, 0]; export function correnteza(x, z) { _c[0] = _c[1] = 0; if (RED.k < .01) return _c; const dx = x - RED.x, dz = z - RED.z, r = Math.hypot(dx, dz), u = r / RED.r; if (RED.tipo === 2) { if (r > 105 || r < .5) return _c; const e = ss(105, 14, r), g = RED.k * 7.2 * e * Math.min(1, r / 9), p = RED.k * 5.4 * e * e * Math.min(1, r / 9); _c[0] = (-dx * p + dz * g) / r; _c[1] = (-dz * p - dx * g) / r; return _c; } if (u >= 1.25 || r < .5) return _c; const e = ss(1.25, .25, u), roda = RED.k * (1.2 + 8.6 * e) * Math.min(1, r / (RED.r * .12)), puxa = RED.k * (.5 + 4.6 * e * e) * Math.min(1, r / (RED.r * .10)), a = dx / r, b = dz / r; _c[0] = (-a * puxa + b * roda) * ss(1.25, 1.05, u); _c[1] = (-b * puxa - a * roda) * ss(1.25, 1.05, u); return _c; }
/** a origem do mundo andou (dx, dz) */
export function deslocaRed(dx, dz) { RED.x += dx; RED.z += dz; }
