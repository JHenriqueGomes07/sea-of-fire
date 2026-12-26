// Brasão da guilda: desenha o emblema escolhido numa imagem pequena e entrega as cores para a bandeira e para a vela.
import { THREE, V3, V4 } from './nucleo.js';
import { EMB, ICO } from './icones.js';
import { linear } from './perfil.js';
export const MARCA = { uMarca: { value: null }, uMk: { value: V4(0, 0, 0, 0) }, uMkP: { value: V3(.05, .05, .05) }, uMkT: { value: V3(1, 1, 1) }, uMkV: { value: V3() } }; // desenhos, [bandeira nova, vela nova, vela lisa], pano, tinta, tinta na vela
const DECL = '\nuniform sampler2D uMarca; uniform vec4 uMk; uniform vec3 uMkP,uMkT,uMkV;\n';
const feita = ['', '']; let tela = null;
/** refaz os desenhos. band e vela: { emb, cor, tinta } ou nada (fica o desenho original); sem: vela lisa; clara: o pano da vela é claro? O desenho da bandeira fica na metade esquerda da imagem e o da vela na direita */
export function pintaMarca({ band, vela, sem, clara = true }) {
  const l = (c) => c[0] * .3 + c[1] * .59 + c[2] * .11; MARCA.uMk.value.set(band ? 1 : 0, vela ? 1 : 0, sem ? 1 : 0, 0); if (band) { MARCA.uMkP.value.set(...linear(band.cor)); MARCA.uMkT.value.set(...linear(band.tinta)); }
  if (vela) { let a = [.020, .018, .020], b = [.62, .55, .40]; if (vela.cor) { const p = linear(vela.cor), t = linear(vela.tinta); [a, b] = l(p) < l(t) ? [p, t] : [t, p]; a = a.map((v) => Math.min(v, .12)); } MARCA.uMkV.value.set(...(clara ? a : b)); }
  if (!tela) { tela = document.createElement('canvas'); tela.width = 512; tela.height = 256; } const c = tela.getContext('2d'); let mudou = !MARCA.uMarca.value; [band, vela].forEach((q, i) => { const e = q ? q.emb : ''; if (feita[i] === e && !mudou) return; feita[i] = e; mudou = true; c.setTransform(1, 0, 0, 1, i * 256, 0); c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); if (!e) return; c.translate(12, 12); c.scale(2.32, 2.32); c.fillStyle = '#fff'; c.fill(new Path2D(EMB[e] || ICO[e] || ''), 'evenodd'); }); if (!mudou) return;
  if (!MARCA.uMarca.value) { const x = MARCA.uMarca.value = new THREE.CanvasTexture(tela); x.anisotropy = 4; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; } MARCA.uMarca.value.needsUpdate = true;
}
/** põe as contas do brasão num efeito de pano */
export function comMarca(m) { const a = m.onBeforeCompile; m.onBeforeCompile = (s) => { a(s); Object.assign(s.uniforms, MARCA); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + DECL); }; return m; }
/** pintura da bandeira (o pano original fica quando não há guilda) */
export const BANDEIRA = `if(uMk.x>.5){ vec2 fu=vec2((vUvO.x-.004)/.49,(vUvO.y-.004)/.3234), fe=vec2((fu.x-.47)*1.9,(fu.y-.5)*1.25)/.50; float fm=max(abs(fe.x),abs(fe.y))<.99?texture2D(uMarca,(vec2(fe.x,-fe.y)*.5+.5)*vec2(.5,1.)).r:0.; vec3 fp=texture(tOc,vec3(fu*vec2(1.7,1.1),6.)).rgb/.42; diffuseColor.rgb=mix(uMkP,uMkT,fm*.94)*mix(vec3(1.),fp,.62); float fb=min(min(fu.y,1.-fu.y)*1.25,(1.-fu.x)*1.9); diffuseColor.rgb*=mix(.62,1.,smoothstep(.0,.05,fb)); }`;
