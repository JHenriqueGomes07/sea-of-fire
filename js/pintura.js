// A cara do navio: pintura do casco, velas, desenho da vela, bandeira e lanternas. O que se compra vale para qualquer navio; o que se usa fica guardado para cada um.
import { V4, imagem, pixels } from './nucleo.js';
import { pintaMarca } from './marca.js';
import { PERFIL, FAMA_VELA, fama, pirata, salvaPerfil, linear } from './perfil.js';
const { min, max, pow } = Math, hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const o = (id, nome, preco, mais = {}) => ({ id, nome, preco, ...mais });
/** faixa = parte de cima e frisos; costado = tábuas do casco; enfeite = detalhes pequenos (cores em sRGB) */
export const PARTES = {
  casco: { titulo: 'Pintura do casco', fala: 'Qual vai ser a cor?', op: [o('original', 'Original', 0), o('preto', 'Preto de tempestade', 160, { faixa: '#26262a', costado: '#19181b', enfeite: '#8d2119' }), o('vermelho', 'Vermelho de guerra', 180, { faixa: '#86190f', costado: '#2b1a17', enfeite: '#cf9d3c' }), o('azul', 'Azul-marinho', 180, { faixa: '#d3c69f', costado: '#1c3358', enfeite: '#b98a34' }), o('verde', 'Verde-garrafa', 180, { faixa: '#c2a35a', costado: '#1d3f2e', enfeite: '#7c1c14' }), o('ocre', 'Ocre e preto', 200, { faixa: '#b98324', costado: '#1e1c1e', enfeite: '#7d1d15' }), o('mar', 'Turquesa do Caribe', 220, { faixa: '#e0d3ae', costado: '#1f6d74', enfeite: '#a8371f' }), o('osso', 'Branco de osso', 240, { faixa: '#3b3f46', costado: '#c3b898', enfeite: '#741d17' }), o('brasa', 'Cinza e brasa', 480, { faixa: '#c4480f', costado: '#151315', enfeite: '#e9951f' })] },
  vela: { titulo: 'Velas', fala: 'Lona nova, costura dupla. Que cor?', op: [o('original', 'Original', 0), o('crua', 'Lona nova', 90, { cor: '#d9cdab' }), o('curtida', 'Curtida de ocre', 140, { cor: '#8e532c' }), o('negra', 'Vela negra', 220, { cor: '#2a282b', escura: 1 }), o('sangue', 'Vermelho-sangue', 200, { cor: '#8c1f19', escura: 1 }), o('noite', 'Azul-noite', 200, { cor: '#24395e', escura: 1 }), o('mata', 'Verde-mata', 200, { cor: '#2f5a40', escura: 1 }), o('lista_v', 'Listrada de vermelho', 260, { cor: '#cfc19c', cor2: '#7d231a' }), o('lista_a', 'Listrada de azul', 260, { cor: '#cfc19c', cor2: '#274163' }), o('lista_p', 'Listrada de preto', 280, { cor: '#c8bb99', cor2: '#2b292b' })] },
  desenho: { titulo: 'Desenho da vela', fala: 'O que eu pinto na vela mestra?', op: [o('original', 'Original', 0), o('nenhum', 'Sem desenho', 0), o('guilda', 'Brasão da irmandade', 0, { guilda: 1 }), ...[['caveira', 'Caveira'], ['sabres', 'Sabres cruzados'], ['polvo', 'Kraken'], ['barbatana', 'Barbatana'], ['ancora', 'Âncora'], ['tridente', 'Tridente'], ['timao', 'Leme'], ['chama', 'Chama do farol'], ['ampulheta', 'Ampulheta'], ['rosa', 'Rosa dos ventos'], ['coroa', 'Coroa'], ['lua', 'Lua']].map(([e, n]) => o(e, n, 90, { emb: e }))] },
  band: { titulo: 'Bandeira', fala: 'Bandeira é o nome do navio de longe. Qual?', op: [o('original', 'Original', 0), o('guilda', 'Da irmandade', 0, { guilda: 1 }), o('caveira', 'Negra, de caveira', 70, { emb: 'caveira', cor: '#17161a', tinta: '#e3dac2' }), o('sabres', 'Negra, de sabres', 70, { emb: 'sabres', cor: '#17161a', tinta: '#e3dac2' }), o('ampulheta', 'Vermelha: o tempo acabou', 90, { emb: 'ampulheta', cor: '#7d1a14', tinta: '#efe4c4' }), o('chama', 'Da chama', 90, { emb: 'chama', cor: '#1c1a1d', tinta: '#e07a1c' }), o('polvo', 'Do Kraken', 90, { emb: 'polvo', cor: '#143b46', tinta: '#e6dcc0' }), o('barbatana', 'Da barbatana', 90, { emb: 'barbatana', cor: '#22395c', tinta: '#dfe3df' }), o('andorinha', 'Branca, de andorinha', 70, { emb: 'andorinha', cor: '#d8ccaa', tinta: '#22395c' }), o('coroa', 'Do rei de ninguém', 120, { emb: 'coroa', cor: '#4a1f57', tinta: '#e0b04a' })] },
  luz: { titulo: 'Lanternas', fala: 'À noite, é a luz que diz quem vem lá.', op: [o('original', 'Âmbar', 0), o('branca', 'Luz de lua', 90, { cor: [.78, .86, 1.0] }), o('verde', 'Verde de fantasma', 130, { cor: [.24, 1.0, .42] }), o('azul', 'Azul do fundo', 130, { cor: [.20, .52, 1.0] }), o('vermelha', 'Vermelha de aviso', 130, { cor: [1.0, .15, .08] }), o('violeta', 'Violeta', 150, { cor: [.66, .28, 1.0] })] },
};
/** velas: cor (com ligado no quarto número) e segunda cor (listras); quem usa é o efeito das velas em navio.js */
export const PANO = { uPano: { value: V4(0, 0, 0, 0) }, uPano2: { value: V4(0, 0, 0, 0) } };
/** o que se está experimentando agora (ainda não comprado) */
export const PROVA = { on: null };
const guardado = (id) => { const p = pirata(); if (!p.navios || typeof p.navios !== 'object') p.navios = {}; return p.navios[id] = p.navios[id] || {}; };
/** o que vale agora em cada parte; quem não escolheu nada e tem irmandade navega com a bandeira dela */
export const usa = (id, parte) => { const g = PERFIL.guilda, v = (PROVA.on && PROVA.on[parte]) || guardado(id)[parte] || (g && (parte === 'band' || (parte === 'desenho' && g.vela)) ? 'guilda' : 'original'); return v === 'guilda' && !g ? 'original' : v; };
export const opcao = (parte, id) => PARTES[parte].op.find((q) => q.id === id) || PARTES[parte].op[0];
/** o que falta para usar o brasão: '' (nada), 'guilda' (fundar) ou 'patente' */
export const trava = (parte, q) => !q.guilda ? '' : !PERFIL.guilda ? 'guilda' : parte === 'desenho' && fama(pirata()).n < FAMA_VELA ? 'patente' : '';
export const tem = (parte, q) => q.guilda ? !trava(parte, q) : !q.preco || pirata().comprado.includes(`nav:${parte}:${q.id}`);
/** 'usa' (já era sua), 'comprou', 'ouro' ou 'trava' */
export function leva(navio, parte, q) {
  if (trava(parte, q)) return 'trava'; const p = pirata(); let r = 'usa'; if (!tem(parte, q)) { if (p.ouro < q.preco) return 'ouro'; p.ouro -= q.preco; p.comprado.push(`nav:${parte}:${q.id}`); r = 'comprou'; } guardado(navio)[parte] = q.id; if (parte === 'desenho' && PERFIL.guilda) PERFIL.guilda.vela = q.id === 'guilda'; salvaPerfil(); return r;
}

// ---------------------------------------------------------------- casco: troca a cor direto na textura, sem pesar no desenho
const REF = {}; let vez = 0;
/** pinta (ou desfaz) as camadas do casco. t: textura em camadas; F: ficha. Depois que a textura já foi para a placa de vídeo, só as camadas mudadas sobem de novo */
export async function tingeCasco(t, F, id) {
  if (!t.onUpdate) t.onUpdate = () => { t.userData.subiu = true; }; const q = opcao('casco', usa(id, 'casco')); if (t.userData.tinta === q.id || (!t.userData.tinta && q.id === 'original')) return; const eu = ++vez, n = t.image.width, d = t.image.data, T = q.costado ? [q.faixa, q.costado, q.enfeite].map(hex) : null, W = [];
  for (const k of F.pintura) { const [im, mk] = await Promise.all([imagem(`${F.tex}${k}_c.webp`), T ? imagem(`pint_${id}_${k}.webp`) : null]); if (eu !== vez) return; W.push([k, pixels(im, n, n), T && pixels(mk, n, n)]); }
  if (T && !REF[id]) { const s = [0, 0, 0], w = [1e-3, 1e-3, 1e-3]; for (const [, a, m] of W) for (let i = 0; i < a.length; i += 16) { const l = a[i] * .30 + a[i + 1] * .59 + a[i + 2] * .11; for (let c = 0; c < 3; c++) { s[c] += l * m[i + c]; w[c] += m[i + c]; } } REF[id] = s.map((v, c) => max(18, v / w[c])); }
  for (const [k, a, m] of W) {
    if (T) { const R = REF[id], [A, B, C] = T; for (let i = 0; i < a.length; i += 4) { const x = m[i], y = m[i + 1], z = m[i + 2], s = x + y + z; if (s < 10) continue; const r = a[i], g = a[i + 1], b = a[i + 2], l = r * .30 + g * .59 + b * .11, u = s > 255 ? 1 / s : 1 / 255, wx = x * u, wy = y * u, wz = z * u, f = l / (wx * R[0] + wy * R[1] + wz * R[2]) * (wx + wy + wz), e = f < .25 ? .25 : f > 2.1 ? 2.1 : f, gasto = f > 1.55 ? min(.45, (f - 1.55) * .5) : .09, v = (1 - gasto), fora = 1 - (wx + wy + wz) * v; a[i] = min(255, (A[0] * wx + B[0] * wy + C[0] * wz) * e * v + r * fora); a[i + 1] = min(255, (A[1] * wx + B[1] * wy + C[1] * wz) * e * v + g * fora); a[i + 2] = min(255, (A[2] * wx + B[2] * wy + C[2] * wz) * e * v + b * fora); } }
    d.set(a, k * n * n * 4); if (t.userData.subiu) t.addLayerUpdate(k);
  }
  t.userData.tinta = q.id; t.needsUpdate = true;
}
/** passa para o navio tudo o que está escolhido (ou sendo experimentado) */
export function veste(N, t) {
  const F = N.f; if (!F) return; const id = N.id, v = opcao('vela', usa(id, 'vela')), l = opcao('luz', usa(id, 'luz')), g = PERFIL.guilda, U1 = PANO.uPano.value, U2 = PANO.uPano2.value; if (v.cor) { const a = linear(v.cor), b = v.cor2 ? linear(v.cor2) : a; U1.set(a[0], a[1], a[2], 1); U2.set(b[0], b[1], b[2], v.cor2 ? 1 : 0); } else { U1.w = 0; U2.w = 0; }
  const clara = v.cor ? !v.escura : F.panoClaro; if (N.tin) { const [a, b] = v.cor ? (clara ? [[.020, .018, .020], [.23, .014, .012]] : [[.60, .53, .38], [.30, .030, .022]]) : F.brasao; N.tin[0].value.set(...a); N.tin[1].value.set(...b); }
  const de = opcao('desenho', usa(id, 'desenho')), ba = opcao('band', usa(id, 'band'));
  pintaMarca({ band: ba.guilda && g ? { emb: g.emb, cor: g.cor, tinta: g.tinta } : ba.emb ? ba : null, vela: de.guilda && g ? { emb: g.emb, cor: g.cor, tinta: g.tinta } : de.emb ? { emb: de.emb } : null, sem: de.id === 'nenhum', clara });
  for (const f of N.luzes || []) { if (!f.brilho || f.nomeSala) continue; f.cor0 = f.cor0 || f.cor; f.forca0 = f.forca0 || f.forca; f.cor = l.cor || f.cor0; f.forca = PROVA.on && PROVA.on.luz ? () => max(f.forca0(), 8) : f.forca0; } return t ? tingeCasco(t, F, id).catch((e) => console.warn('pintura', e)) : null;
}
