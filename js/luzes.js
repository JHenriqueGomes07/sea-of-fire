// Luzes pequenas (fogueira, lampiões): só as mais importantes para quem olha são calculadas a cada quadro.
import { THREE, U, Q, NLUZ, camera, cenaTransp, GLSL } from './nucleo.js';
import { HORA } from './ceu.js';
import { LUGAR, daqui } from './mundo.js';
export const fontes = [];
/** f: { p: Vector3, cor: [r,g,b], raio, forca: n | () => n, trem: 0..1 (tremor da chama), brilho: tamanho do halo, so: 1 = só o halo, sem clarear em volta, ate: distância em que some } */
export function luz(f) { f.fase = Math.random() * 100; f.v = 0; f.trem = f.trem ?? .25; f.brilho = f.brilho ?? .5; f.lugar = LUGAR.monta; fontes.push(f); return f; }
/** apaga as luzes de uma ilha que foi desmontada */
export const tiraLuzes = (l) => { for (let i = fontes.length - 1; i >= 0; i--) if (fontes[i].lugar === l) fontes.splice(i, 1); };
export const tiraLuz = (f) => { const i = fontes.indexOf(f); if (i >= 0) fontes.splice(i, 1); };
const MAXB = 240, geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
const aP = new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 4), 4), aC = new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 3), 3); aP.setUsage(THREE.DynamicDrawUsage); aC.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aP', aP); geo.setAttribute('aC', aC); geo.instanceCount = 0;
const halo = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 aP; attribute vec3 aC; varying vec2 vQ; varying vec3 vC; varying float vD; void main(){ vQ=position.xy; vC=aC; vec4 v=viewMatrix*vec4(aP.xyz,1.); vD=-v.z; v.xyz+=normalize(-v.xyz)*.13; v.xy+=position.xy*aP.w; gl_Position=projectionMatrix*v; }',
  fragmentShader: GLSL + 'varying vec2 vQ; varying vec3 vC; varying float vD; void main(){ float d=length(vQ); if(d>1.) discard; float nu=exp(-d*d*220.)*5.+exp(-d*d*26.)*.30+pow(1.-d,3.)*.055; gl_FragColor=vec4(vC*nu*exp(-vD*uNeb.x*2.),1.); }' })); halo.frustumCulled = false; halo.renderOrder = 5; cenaTransp.add(halo);
const sel = [];
export function atualizaLuzes(t) {
  sel.length = 0; let nb = 0; const cp = camera.position;
  for (const f of fontes) { if (!daqui(f)) continue; const b = typeof f.forca === 'function' ? f.forca() : f.forca; const n = Math.sin(t * 11.3 + f.fase) * .4 + Math.sin(t * 17.9 + f.fase * 2.1) * .3 + Math.sin(t * 5.1 + f.fase * .7) * .5; f.v = b * (1 + n * f.trem * .32); const d = f.p.distanceTo(cp); if (f.ate && d > f.ate) continue; f.imp = !f.so && f.v > .004 && d < f.raio + 90 ? f.v / (1 + Math.max(0, d - 4) ** 1.5 * .06) * (f.peso ?? 1) : 0; if (f.imp > 0) sel.push(f); if (f.v > .004 && f.brilho > 0 && nb < MAXB && f.peso !== 0) { const k = nb++; aP.setXYZW(k, f.p.x, f.p.y, f.p.z, f.brilho * (1 + n * .04)); aC.setXYZ(k, f.cor[0] * f.v * .5, f.cor[1] * f.v * .5, f.cor[2] * f.v * .5); } }
  geo.instanceCount = nb; aP.needsUpdate = aC.needsUpdate = true; halo.visible = nb > 0; sel.sort((a, b) => b.imp - a.imp);
  const borda = sel.length > NLUZ ? sel[NLUZ].imp : 0; // some aos poucos quando troca de luz, para não piscar
  for (let i = 0; i < NLUZ; i++) { const f = sel[i], P = U.uLuzP.value[i], C = U.uLuzC.value[i]; if (!f) { P.w = 0; continue; } const S = f.sala; if (S) U.uLuzS.value[i].set(S[0], S[1], S[2], S[3]); else U.uLuzS.value[i].set(-1e4, 1e4, -1e4, 1e4); const s = borda > 0 ? Math.min(1, (f.imp - borda) / (borda * .35)) : 1; P.set(f.p.x, f.p.y, f.p.z, f.raio); C.set(f.cor[0] * f.v * s, f.cor[1] * f.v * s, f.cor[2] * f.v * s); }
}
export const noite = (min = 0, max = 1) => () => min + (max - min) * HORA.luz;
