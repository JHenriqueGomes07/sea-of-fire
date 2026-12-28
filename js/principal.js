// Começo de tudo: abre a cabine do capitão (o menu), prepara a viagem no navio escolhido e roda o jogo quadro a quadro.
import { THREE, U, R, Q, NIVEL, PARAM, cena, cenaAgua, cenaTransp, camera, textura, atualizaSol, antecipa, CHEGOU, progresso as rede, MAGRO, faxina, sobeMalhas, pesado, conta as quedas, tela } from './nucleo.js';
import { ARQ } from './pesos.js';
import { carregaMundo, chao, leitor, LUGAR, PRINCIPAL } from './mundo.js';
import { carregaCeu, atualizaCeu, defineHora, HORA } from './ceu.js';
import { carregaIlha } from './ilha.js';
import { tamanho, desenha, T } from './pos.js';
import { SALAS } from './salas.js';
import { carregaPlantas, planta, atualizaMata, especies, usaPlantas } from './mata.js';
import { junta, ergue, partes, usaSolidos } from './fisica.js';
import { OBJ, carregaObjetos, atualizaObjetos } from './objetos.js';
import { montaCenario } from './cenario.js';
import { criaCachoeira, atualizaCachoeira } from './cachoeira.js';
import { carregaVila, montaVila, VILA, naVila, poePeca } from './vila.js';
import { carregaCidade, montaCidade, atualizaCidade } from './cidade.js';
import { atualizaMontes } from './monte.js';
import { atualizaObra } from './obras.js';
import { carregaFarois, poeFarol, criaLuzesDoMar, atualizaFarois, acesos, FAROIS } from './farois.js';
import { atualizaLuzes } from './luzes.js';
import { atualizaFogo } from './fogo.js';
import { criaBichos, atualizaBichos, ligaBichos, carregaCriacao, montaCriacao } from './bichos.js';
import { carregaAgua, atualizaAgua, alturaMar } from './agua.js';
import { carregaFundo, criaFundo, atualizaFundo, fundoDeCasa, usaFundo } from './fundo.js';
import { carregaNavio, criaNavio, tiraNavio, atualizaNavio, guardaAnterior, aoPorto, NAVIO } from './navio.js';
import { FICHAS } from './estaleiro.js';
import { criaParticulas, atualizaParticulas } from './particulas.js';
import { carregaPirata, PIR } from './pirata.js';
import { carregaArmas } from './armas.js';
import { JOG, CAM, ENT, atualizaJogador, atualizaCamera, coloca, age } from './jogador.js';
import { depoisPunhos } from './punhos.js';
import { ritmoAco } from './aco.js';
import { atualizaTempo, voltaTempo } from './tempo.js';
import { atualizaPerigo, tiraPerigo } from './redemoinho.js';
import { atualizaChuva } from './chuva.js';
import { criaAcoes, acoesNavio, tiraAcoesNavio, atualizaAcoes, depois, guardaTudo, trocaVista, ACAO, CLIQUE, poeAcao } from './acoes.js';
import { novoLugar, trabalha, RITMO } from './ilhas.js';
import { carregaMapa, iniciaMapa, atualizaMapa, viaja, navioAqui, noMundo, ILHAS, esquece } from './mapa.js';
import { atualizaBaus } from './tesouro.js';
import { atualizaMoedas, carregaMoedas, montaMoedas } from './moedas.js';
import { atualizaMapaDoTesouro } from './comercio.js';
import { jaEstou } from './rumo.js';
import { leComandos, CTL, prendeCursor, soltaCursor } from './controles.js';
import { troca, desfaz, guardaModelo, modeloGuardado, buscaModelo } from './troca.js';
import { PERSONAGEM } from './personagem.js';
import { carregaSom, carregaSomMenu, ligaSom, somJogo, somMenu, somPirata, toqueMenu } from './som.js';
import { UI, criaInterface, quadroUI, aviso, limpaAvisos, fechaGestos, mudaHora, dicaCursor, estado, estadoSalvo, recarrega } from './interface.js';
import { MENU, criaMenu, carregouMenu, comecaCarga, progresso, falhou, fimCarga, abrePausa, fechaTudo, voltaCasa, abre, acao, temVolta } from './menu.js';
import { recado, temTroca } from './telas.js';
import { VD } from './vida.js';
import { CAB, carregaCabine, carregaPirataMenu, voltaPirata, largaPirata, acordaCabine, veste, entraNaCabine, direto, quadroMenu } from './cabine.js';
import { PERFIL, NAVIOS, salvaPerfil } from './perfil.js';
import { OPC, guarda, le } from './opcoes.js';
import { mundo, criaMundo, usaMundo, apagaMundo, trocaNavio, guardaViagem } from './mundos.js';
import { filme, FILME } from './filme.js';
import { AP, APP, TOQUE, treme } from './aparelho.js';
import { criaComandos } from './comandos.js';
import { contaFeitos, guardaFeitos } from './feitos.js';
import { carregaFrota, atualizaFrota, enche, tiraFrota, TRAFEGO, bandeiraDe } from './frota.js';
import { atualizaMarinha, limpaMarinha } from './marinha.js';
import { atualizaAbordagem, guardaAbordagem, soltaArpeus } from './abordagem.js';
import { atualizaSaque, limpaSaque, SAQUE } from './saque.js';
import './vigia.js';
import './nove.js';
import { atualizaFeixe } from './farol9.js';
import './brasa.js';
import { atualizaQueima } from './queima.js';
import { atualizaFeras, tiraFeras, lutando, AO as FERA, VIDA } from './feras.js';
import { carregaFauna, criaFauna, atualizaFauna, tiraFauna, cria, bota, zera, fecha } from './fauna.js';
import { atualizaKraken, tiraKraken } from './kraken.js';
import { carregaBichos } from './bicho.js';
import { atualizaSereia, tiraSereia, poeSereia } from './sereia.js';
import { atualizaEsqueletos, tiraEsqueletos, poeEsqueleto } from './esqueleto.js';
import { carregaPovo, atualizaPovo, pessoaEm } from './povo.js';
import { criaVendedores } from './vendedores.js';
import { maisMovimentos } from './pirata.js';
import { carregaMultidao } from './multidao.js';
import { carregaCidadaos, montaCidadaos, atualizaCidadaos } from './cidadaos.js';
import { atualizaLegendas } from './legenda.js';
import './conversas.js';
import './vozescidade.js';
import './oficios.js';
import './musicos.js';
import './brincar.js';
import './abrigo.js';
import { PALCO } from './luta.js';
import './caes.js';
import { montaOficina, criaBento } from './oficina.js';
import { comeDaSacola, naSacola, cheia } from './comida.js';
import './papo.js';
import { CENA } from './cena.js';
import { quadroMissao } from './missao.js';
import { atualizaExplosoes } from './explode.js';
import { atualizaBordada } from './bordada.js';
import { carregaConves, criaTripulacao, tiraTripulacao, atualizaTripulacao, ordens } from './tripulacao.js';
{ const fora = Q.nome === 'leve' ? 'modelos/cidade.json' : 'modelos/cidade_leve.json'; ARQ.mundo = ARQ.mundo.filter((q) => q[0] !== fora); } // cada qualidade baixa só a sua cidade
/** os sons que vêm antes de jogar; as vozes da cidade, os músicos e os trovões só baixam quando fazem falta */ const SOM_CEDO = ARQ.som.filter((q) => !/taverna|pirata|cidade|musicos|tormenta|gente\d/.test(q[0]));
VD.ev = somPirata; ligaBichos({ JOG, NAVIO, cria, bota, zera, fecha, naVila, poePeca, poeAcao, aviso, VIDA, age });
// quem se clica: com a mão livre, o clique (ou o toque do dedo) numa pessoa começa a conversa
CLIQUE.em = (x, y, folga, toque) => { const q = pessoaEm(x, y, folga); if (!q || !q.g.papo) return false; if (q.d > (toque ? 5.5 : 3.6)) { if (toque && q.d < 16) aviso(`Chegue mais perto de ${q.g.nome} para falar.`); return false; } q.g.papo(); return true; };
CLIQUE.come = comeDaSacola; CLIQUE.ordens = ordens; CLIQUE.lb = () => { if (JOG.aBordo && (cheia() || !naSacola())) CLIQUE.ordens(); else comeDaSacola(); };
export const ESTADO = { jogador: true, camera: true };
const H = document.documentElement, FOTO = PARAM.has('foto'), erros = window.ERROS, el = (i) => document.getElementById(i); window.NIVEL_JOGO = NIVEL; addEventListener('unhandledrejection', (e) => erros.push(String(e.reason && e.reason.stack || e.reason)));
R.debug.checkShaderErrors = FOTO || PARAM.has('confere');
R.debug.onShaderError = (gl, p, vs, fs) => { const t = gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(p); const src = gl.getShaderSource(gl.getShaderInfoLog(fs) ? fs : vs).split('\n'); const m = /0:(\d+)/.exec(t); const n = m ? +m[1] : 1; erros.push('EFEITO: ' + t.slice(0, 600) + '\n' + src.slice(Math.max(0, n - 4), n + 3).map((l) => l.slice(0, 400)).join('\n')); };
const ZERO = new THREE.Vector3(), dir = new THREE.Vector3(), espera = (ms) => new Promise((s) => setTimeout(s, ms)), respira = () => FOTO ? null : new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = ok; if (document.hidden) c.port2.postMessage(0); else requestAnimationFrame(() => c.port2.postMessage(0)); });
let t0 = 0;

// ---------------------------------------------------------------- um passo do mundo
/** está valendo: ninguém no menu nem no meio de uma cena */
const JOGA = () => ESTADO.jogador && UI.jogando && !UI.menu && !CENA.on;
function passo(dt, n, mudo) {
  atualizaMapa(dt, ESTADO.jogador ? JOG.p : camera.position); U.uT.value = t0 += dt; atualizaTempo(dt); camera.getWorldDirection(dir); dir.y = 0; dir.normalize(); camera.updateMatrixWorld(); atualizaMata(n < 3); atualizaObjetos(camera.position); atualizaCidade(camera.position); atualizaMontes(camera.position); atualizaAgua(dt); guardaAnterior(); guardaAbordagem(); atualizaNavio(dt); atualizaPerigo(dt, JOGA()); atualizaFrota(dt, ESTADO.jogador ? JOG.p : camera.position, JOGA()); atualizaMarinha(dt, JOGA()); atualizaAbordagem(dt, JOGA());
  if (ESTADO.jogador) { atualizaAcoes(dt); atualizaJogador(dt); depois(); depoisPunhos(dt); if (ESTADO.camera) atualizaCamera(dt); else PIR.prim.value = 0; camera.getWorldDirection(dir); dir.y = 0; dir.normalize(); camera.updateMatrixWorld(); }
  atualizaObra(dt); atualizaExplosoes(dt); atualizaLuzes(U.uT.value); atualizaFogo(); atualizaCachoeira(dt); atualizaFarois(dt); atualizaFeixe(dt); atualizaQueima(dt, JOGA(), LUGAR.aqui); atualizaBichos(dt, ESTADO.jogador ? JOG.p : camera.position); atualizaFundo(dt, camera.position); atualizaBaus(dt); atualizaMoedas(dt, JOGA()); atualizaMapaDoTesouro(dt, JOGA()); atualizaFeras(dt, JOGA()); atualizaFauna(dt, JOGA(), lutando()); atualizaKraken(dt, JOGA()); atualizaSereia(dt, JOGA()); atualizaEsqueletos(dt, JOGA()); atualizaTripulacao(dt); atualizaBordada(dt); atualizaPovo(dt); atualizaCidadaos(dt); atualizaSaque(dt, JOGA()); atualizaLegendas(dt); atualizaParticulas(dt, alturaMar); if (ESTADO.jogador && ESTADO.camera && CAM.sol) atualizaSol(CAM.sol, ZERO); else atualizaSol(camera.position, dir); atualizaChuva(dt, dir); if (!mudo) { const some = SALAS.fechado ? [LUGAR.aqui && LUGAR.aqui.g, cenaAgua].filter((o) => o && o.visible) : []; for (const o of some) o.visible = false; desenha(); for (const o of some) o.visible = true; }
}

// ---------------------------------------------------------------- começo da viagem: a câmera sai da mesma vista da tela de carregamento e voa até o pirata
/** no cais, de frente para o navio; e a primeira vista: [câmera, para onde olha, abertura] */
const CHEGADA = { p: [21.6, 27.5], yaw: .30, cam: .26, vista: [[6.5, 3.4, 33], [31, 7.2, 57], 58], pe: [[4, 3.6, 27], [31, 6.5, 57], 74] };
let VOO = null;
function voo(cam, dura = 3.6) {
  if (cam) { camera.position.fromArray(cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
  const p0 = camera.position.clone(), q0 = camera.quaternion.clone(), f0 = camera.fov, p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(); let t = 0; VOO = (dt) => { t = Math.min(1, t + dt / dura); const k = t * t * t * (t * (6 * t - 15) + 10); CAM.alvo = null; atualizaCamera(dt); if (t < .985) PIR.prim.value = 0; p1.copy(camera.position); q1.copy(camera.quaternion); const f1 = camera.fov; if (t < 1 && JOG.modo === 'chao') { camera.position.lerpVectors(p0, p1, k); camera.position.y += Math.sin(k * Math.PI) * .9; const g = Math.max(chao(camera.position.x, camera.position.z), alturaMar(camera.position.x, camera.position.z)) + .7; if (camera.position.y < g) camera.position.y = g; camera.quaternion.slerpQuaternions(q0, q1, k); camera.fov = f0 + (f1 - f0) * k; camera.updateProjectionMatrix(); CAM.fov = f1; CAM.alvo = VOO; } }; CAM.alvo = VOO;
}

// ---------------------------------------------------------------- resolução que se ajusta sozinha ao aparelho
let mq = 16, tBom = 0, tRuim = 0, calma = 4, teto = 1, avisou = false;
function adapta(real) { calma -= real; if (calma > 0) return; mq += (Math.min(real * 1000, 120) - mq) * .05; if (mq > 24.5) { tRuim += real; tBom = 0; } else if (mq < 17.6) { tBom += real; tRuim = 0; } else tBom = tRuim = 0;
  if (tRuim > 1.4) { tRuim = 0; if (T.escala > .56) { teto = T.escala - .02; T.escala = Math.max(.55, T.escala * (mq > 36 ? .78 : .88)); tamanho(); calma = 1.2; } else if (!avisou && mq > 34 && Q.nome !== 'leve') { avisou = true; aviso('O jogo está pesado neste aparelho. Nos ajustes, escolha uma imagem mais leve.'); } } if (tBom > 14 && T.escala < teto - .05) { tBom = 0; T.escala = Math.min(teto, T.escala * 1.08); tamanho(); calma = 1.2; } }

// ---------------------------------------------------------------- quadro a quadro: a cabine no menu, a ilha no jogo
const TRABALHO = { leve: 5, media: 5, alta: 6, ultra: 7 }[Q.nome]; // milissegundos por quadro para montar a próxima ilha
/** todo tranco da câmera (canhão, mordida, batida, trovão) vira vibração no controle e no celular */
let trancoAnt = 0; const vibra = () => { const k = CAM.tremor || 0; if (k > trancoAnt + .09 && !UI.menu) treme(Math.min(1, k * .95), Math.min(1, .25 + k * .6), 110 + 330 * Math.min(1, k)); trancoAnt = k; };
let ult = 0, nQ = 0, tRed = 0; addEventListener('resize', () => { clearTimeout(tRed); tRed = setTimeout(() => { tRed = -1; }, 120); });
function quadro(agora) {
  requestAnimationFrame(quadro); const real = Math.min(.12, (agora - ult) / 1000 || 0); ult = agora; if (document.hidden) return; const f = MENU.fase;
  if (f === 'titulo' || f === 'casa') { quadroMenu(real); somMenu(real, f === 'casa'); return; } if (f === 'carrega' || !UI.jogando) { somMenu(real, false); return; }
  if (!CENA.on) leComandos(real); const dt = Math.min(real, 1 / 18) * CENA.ritmo * (CENA.on ? 1 : ritmoAco(real)); atualizaCeu(dt); ESTADO.jogador = true; adapta(real); if (tRed < 0) { tRed = 0; tamanho(true); } passo(dt, nQ++); vibra(); if (!UI.menu) contaFeitos(dt); quadroUI(real); quadroMissao(real, JOGA()); somJogo(dt); trabalha(TRABALHO); if ((tGuarda += real) > 20) { tGuarda = 0; if (!UI.menu) guardaMundo(); }
}

// ---------------------------------------------------------------- baixar e montar
let montado = false, corpo = null, sons = null, temSons = false, casa = null, ocupado = false, lista = [], etapa = '', piso = 0;
const TETO_REDE = .62, conta = () => { let a = 0, b = 0; for (const [u, n] of lista) { b += n; a += Math.min(n, CHEGOU.get(u) || 0); } return b ? a / b : 1; };
const diz = (f, t) => { piso = Math.max(piso, f); if (t) etapa = t; progresso(piso, etapa); if (window.ETAPAS) window.ETAPAS.push([Math.round(performance.now()), piso, etapa]); };
rede.ao = () => { if (MENU.fase === 'carrega' && lista.length) { const f = conta() * TETO_REDE; if (f > piso + .004) diz(f); } };
const pegaCorpo = () => (corpo = corpo || carregaArmas(carregaPirata())), pegaSons = () => (sons = sons || carregaSom().then(() => { temSons = true; })), pegaCasa = () => (casa = casa || Promise.all([carregaCabine(carregouMenu), carregaPirataMenu(pegaCorpo())]));
/** pouca memória, entre uma etapa e outra: o que está pronto vai para a placa de vídeo e o que sobrou sai da página */
const enxuga = async (n, matas = true) => { if (!MAGRO) return; FX(n + ' (malhas)', await sobeMalhas(new Set(Object.values(OBJ).flatMap((o) => o.geo)), matas, cena, cenaAgua, cenaTransp)); };
const FX = (n, i) => { if (window.ETAPAS) window.ETAPAS.push([Math.round(performance.now()), i === undefined ? 0 : i, 'faxina ' + n]); };
/** a ilha: uma vez só */
async function montaIlha() {
  const povo = carregaPovo(), gente = Promise.all([pegaCorpo(), povo]).then(() => Promise.all([carregaMultidao(), maisMovimentos(), carregaCidadaos()]));
  let ilha, n = 0; const mais = (p) => p.then((v) => { n++; diz(TETO_REDE + n * .0145); return v; }), l = LUGAR.monta = novoLugar({ i: 0, n: 'Ilha da Brasa', m: 'principal' }, { casa: true }); l.g.visible = true; U.uRuido.value = await textura('ruido.webp', { aniso: 1 });
  await Promise.all([mais(carregaMapa()), mais(MAGRO ? carregaMundo() : Promise.all([carregaMundo(), carregaCidade()])), mais(carregaCeu()), mais(carregaIlha().then((i) => { ilha = i; })), mais(carregaPlantas()), mais(carregaObjetos().then(carregaVila)), mais(carregaAgua()), mais(carregaFauna()), mais(Promise.all([carregaBichos(), carregaCriacao()])), mais(carregaFundo()), mais(carregaFarois()), pegaCorpo(), mais(povo), carregaConves(), carregaMoedas(), mais(carregaFrota())]); await gente; if (MAGRO) { FX('dados', await faxina()); await carregaCidade(); }
  LUGAR.monta = l; l.mapa = PRINCIPAL; usaSolidos(l.solidos, l.troncos); junta(ilha.penhascos, null, 1); diz(.77, 'Plantando os coqueiros'); await respira(); l.solidos[0] = ergue(); planta(); diz(.80, 'Montando o acampamento'); await respira(); montaCenario(); montaVila(l); await enxuga('vila', false); montaCidade(l, bandeiraDe); montaOficina(l); montaCriacao(l); criaCachoeira(); poeFarol(l); poeSereia(l); poeEsqueleto(73, 9); poeEsqueleto(101.5, 31, { careca: true, farol: 0 }); criaLuzesDoMar(); diz(.82); await respira(); await enxuga('cidade', false);
  criaBichos(); criaFauna(); criaFundo(); criaParticulas(); l.solidos[0] = ergue(); partes.length = 0; criaAcoes(); criaVendedores(l); criaBento(l); montaCidadaos(l); montaMoedas(l); for (const e of especies) if (e.lista.length) l.plantas.set(e.nome, e.lista); diz(.83, 'Espalhando as ilhas pelo mar'); await respira();
  fundoDeCasa(l, leitor(PRINCIPAL)); usaFundo(l); usaPlantas(l.plantas, l.capim); LUGAR.aqui = l; LUGAR.monta = null; l.pronto = true; iniciaMapa(l); montado = true; await enxuga('ilha');
}
async function montaNavio(id, pacote) { if (NAVIO.id === id) return; const p = await pacote; largaAbordo(); tiraAcoesNavio(); tiraTripulacao(); tiraNavio(); JOG.corpo = null; await respira(); criaNavio(p); acoesNavio(); criaTripulacao(); await enxuga('navio'); }
async function aquece() { // prepara os efeitos antes de mostrar, para o jogo não travar no começo
  R.setRenderTarget(T.cena); let ok = false; const t = performance.now(); (async () => { while (!ok) { await espera(120); if (!ok) diz(.90 + .085 * (1 - Math.exp(-(performance.now() - t) / 7000))); } })();
  try { await Promise.race([Promise.all([R.compileAsync(cena, camera), R.compileAsync(cenaAgua, camera), R.compileAsync(cenaTransp, camera)]), espera(25000)]); } catch (e) { erros.push(String(e)); } ok = true;
}

// ---------------------------------------------------------------- zarpar, pausar, voltar ao mar e sair para a cabine
const cortina = async (fn, t = '') => { el('cortina-txt').textContent = t; H.classList.add('cortina'); await espera(320); try { await fn(); await respira(); await respira(); await espera(60); } finally { H.classList.remove('cortina'); } };
/** o pirata em pé no convés, perto do leme */
function noConves() { const N = NAVIO, q = N.rodaPos.clone(); q.x += .75; q.z += .35; N.g.updateMatrixWorld(true); N.g.localToWorld(q); JOG.modo = 'chao'; CAM.alvo = null; coloca(q.x, q.z, N.dir, q.y + .35); CAM.yaw = N.dir + .5; CAM.pitch = .16; }
/** leva o navio e o pirata para a ilha i, com a cortina fechada */
// o que o mar faz com quem perde: o pirata acorda no convés (ou na areia do porto); o navio avariado é rebocado para o cais
SAQUE.noConves = noConves;
FERA.desmaia = async () => { if (ocupado) return; { const v = LUGAR.aqui && LUGAR.aqui.obra && LUGAR.aqui.obra.v; if (v && v.acorda) { ocupado = true; CTL.ligado = false; let ok = false; try { await cortina(async () => { guardaTudo(); JOG.corpo = null; ok = v.acorda(); if (ok) for (let i = 0; i < 4; i++) passo(1 / 60, 0, true); }, 'A chama não deixou você dormir'); } finally { ocupado = false; CTL.ligado = true; } if (ok) { aviso('Respire fundo e tente outra vez.'); return; } } } const N = NAVIO, perto = !N.atracado && Math.hypot(JOG.p.x - N.x, JOG.p.z - N.z) < 400; if (perto) { ocupado = true; CTL.ligado = false; try { await cortina(async () => { guardaTudo(); JOG.modo = 'chao'; JOG.corpo = null; JOG.v.set(0, 0, 0); const y = N.f.ao || 3; coloca(N.x, N.z, N.dir, N.y + y + 1.2); CAM.yaw = N.dir; for (let i = 0; i < 4; i++) passo(1 / 60, 0, true); }, 'O mar te devolveu ao convés'); } finally { ocupado = false; CTL.ligado = true; } aviso('Cuidado com os tubarões: eles rondam as ilhas.'); } else { await levaPara(0, () => { aoPorto(); JOG.modo = 'chao'; CAM.alvo = null; coloca(...CHEGADA.p, CHEGADA.yaw); CAM.yaw = CHEGADA.cam; }); aviso('A maré te devolveu à areia. Cuidado com os tubarões!'); } };
PALCO.cortina = async (fn, t) => { if (ocupado) return fn(); ocupado = true; CTL.ligado = false; try { await cortina(async () => { await fn(); for (let i = 0; i < 4; i++) passo(1 / 60, 0, true); }, t); } finally { ocupado = false; CTL.ligado = true; } };
FERA.naufraga = async (q) => { await levaPara(0, () => { aoPorto(); Object.assign(NAVIO, { vb: 0, va: 0, vy: 0, bal: 0, arf: 0 }); JOG.modo = 'chao'; CAM.alvo = null; coloca(...CHEGADA.p, CHEGADA.yaw); CAM.yaw = CHEGADA.cam; }); aviso(`O casco não aguentou! Rebocaram você até o porto${q ? ` e o conserto custou ${q} moedas` : ''}.`); };
/** corta as cordas e tira a gente da abordagem, na hora */
const largaAbordo = () => { soltaArpeus(true); limpaSaque(); };
async function levaPara(i, quem) { if (ocupado) return; ocupado = true; CTL.ligado = false; CTL.esquece(); try { await cortina(async () => { largaAbordo(); guardaTudo(); limpaAvisos(); await viaja(i); navioAqui(); limpaMarinha(); tiraPerigo(); enche(NAVIO); JOG.corpo = null; JOG.p.set(NAVIO.x, 3, NAVIO.z); passo(1 / 60, 0, true); quem(); jaEstou(-1); tamanho(true); }, i ? 'Rumo a ' + ILHAS[i].n : 'De volta à Ilha da Brasa'); } catch (e) { erros.push(String(e && e.stack || e)); aviso('O mar não deixou chegar lá agora. Tente de novo daqui a pouco.'); } finally { ocupado = false; calma = 4; if (UI.menu) retoma(); else CTL.ligado = true; } }
/** a tripulação busca de bote quem ficou longe do navio */
async function busca(longe) { if (ocupado) return; ocupado = true; CTL.ligado = false; CTL.esquece(); try { await cortina(async () => { guardaTudo(); if (JOG.p.distanceTo(NAVIO.g.position) > 1500) navioAqui(); passo(1 / 60, 0, true); noConves(); }); aviso(longe === true ? 'Era longe demais para nadar: a tripulação buscou você de bote.' : 'A tripulação buscou você de bote.'); } finally { ocupado = false; CTL.ligado = true; } }
ACAO.recolhe = busca;
// a viagem de cada mundo fica guardada: ao pausar, ao sair, ao esconder a página e a cada 20 segundos
let noMundoDe = null, tGuarda = 0; const guardaMundo = () => { if (UI.jogando && !ocupado && noMundoDe && mundo() && mundo().id === noMundoDe && NAVIO.id) { try { guardaViagem(estado()); } catch (e) { erros.push(String(e)); } } };
addEventListener('pagehide', guardaMundo); document.addEventListener('visibilitychange', () => { if (document.hidden) guardaMundo(); });
async function abreMundo(id) { const m = usaMundo(id); if (!m || ocupado) return; ligaSom(); if (!m.est) { PERFIL.navio = m.navio; PERFIL.hora = m.hora; salvaPerfil(); } if (montado && noMundoDe !== m.id) { recarrega({ v: 2, onde: 'mundo' }); return; } const volta = montado && MENU.viagem === m.navio && m.est; noMundoDe = m.id; await zarpa(m.navio, volta ? null : m.est); guardaMundo(); }
async function passaFilme(cheio = null) { const f = MENU.fase; MENU.fase = H.dataset.fase = 'filme'; try { await filme(typeof cheio === 'function' ? cheio : null); } catch (e) { erros.push(String(e && e.stack || e)); } MENU.fase = H.dataset.fase = f; }
/** nasce um mundo: primeiro o filme, depois o cais */
async function novoMundo(d) { if (ocupado || MENU.fase === 'filme') return; const m = criaMundo(d.nome, d.navio, d.hora); if (!m) return; ligaSom(); await passaFilme(montado ? null : () => antecipa([...ARQ[d.navio], ...ARQ.mundo, ...SOM_CEDO].map((q) => q[0]), 3)); if (montado) { recarrega({ v: 2, onde: 'mundo' }); return; } await abreMundo(m.id); }
function solta() { UI.jogando = true; UI.menu = false; CTL.ligado = true; CTL.esquece(); el('hud').hidden = false; MENU.viagem = NAVIO.id; calma = 5; ult = performance.now(); prendeCursor(); }
async function zarpa(id, sv = null) {
  if (ocupado || !FICHAS[id]) return; ocupado = true;
  try {
    if (montado && NAVIO.id === id && !sv) { await cortina(() => { largaPirata(); tamanho(true); fechaTudo(); solta(); }); return; } // a viagem estava parada: continua de onde ficou
    piso = 0; lista = [...(montado ? [] : [...ARQ.mundo, ...ARQ.menu.filter((q) => /pir/.test(q[0])), ]), ...(temSons ? [] : SOM_CEDO), ...ARQ[id]]; pegaSons(); etapa = montado ? 'Trazendo o navio para o cais' : 'Abrindo o mapa da ilha'; comecaCarga(id); diz(.01); await respira(); await respira(); UI.jogando = false; el('hud').hidden = true; if (MAGRO && !montado && CAB.ligada) { await espera(480); largaPirata(); FX('menu', await faxina()); } /* pouca memória: a cabine do menu sai antes de a ilha chegar */
    if (!montado) pesado(true); const pacote = carregaNavio(id); pacote.catch(() => {}); if (!montado) { HORA.v = HORA.alvo = sv ? sv.hora || 0 : PERFIL.hora; tamanho(true); await montaIlha(); } await pegaCorpo(); diz(.85, 'Içando as velas'); await respira(); if (LUGAR.aqui.i) await viaja(0); esquece(); await montaNavio(id, pacote); const ig = sv && ILHAS[sv.ilha] ? sv.ilha : 0; if (ig) { diz(.87, 'Navegando até ' + ILHAS[ig].n); await respira(); await viaja(ig); navioAqui(); }
    largaPirata(); voltaTempo(sv && sv.tempo); defineHora(sv ? sv.hora || 0 : PERFIL.hora, true); HORA.alvo = HORA.v; tamanho(true); CAM.alvo = null; if (sv && sv.nav && !sv.nav[3]) { [NAVIO.x, NAVIO.z, NAVIO.dir] = sv.nav; NAVIO.atracado = false; } else if (sv && sv.nav && sv.nav[3] > 1) aoPorto(sv.nav[3] - 1);
    if (sv) { coloca(sv.x, sv.z, sv.yaw, sv.bordo ? sv.y + .6 : null); CAM.yaw = sv.cy; } else { coloca(...CHEGADA.p, CHEGADA.yaw); CAM.yaw = CHEGADA.cam; CAM.pitch = .06; voo(camera.aspect < 1 ? CHEGADA.pe : CHEGADA.vista); }
    diz(.90, 'Acendendo os lampiões'); await respira(); t0 = Math.max(t0, 12); passo(1 / 60, 0, true); enche(JOG.p); await aquece(); diz(.99, 'Tudo pronto'); await respira(); for (let i = 0; i < 3; i++) { passo(1 / 60, i); await respira(); }
    await Promise.race([pegaSons(), espera(5000)]); ligaSom(); if (!sv) voo(innerWidth < innerHeight ? CHEGADA.pe : CHEGADA.vista); limpaAvisos(); diz(1); await espera(260); fimCarga(); solta(); toqueMenu('entra'); jaEstou(sv ? ig : -1); setTimeout(() => pesado(false), 20000); if (MAGRO) setTimeout(async () => FX('depois', await faxina()), 2200); /* o que a abertura deixou para trás */
    if (!sv) setTimeout(() => { if (UI.jogando) { const n = NAVIOS.find((q) => q.id === id); aviso(`${n.art} ${n.nome} está no cais. Suba pela prancha e pegue o leme.`); if (!le('sof_dica_armas')) { guarda('sof_dica_armas', '1'); aviso({ toque: 'Os botões do sabre e da pistola sacam e guardam a arma. O olho troca a câmera.', controle: 'Na cruz: esquerda saca o sabre, direita saca a pistola, para baixo guarda. Aperte a alavanca direita para trocar a câmera.' }[AP.modo] || 'Tecla 1 saca o sabre, 2 a pistola e 3 guarda tudo. V troca a câmera.'); } }; }, 4300); dicaCursor();
  } catch (e) { pesado(false); erros.push(String(e && e.stack || e)); falhou('Não consegui preparar a viagem. Verifique a internet e tente de novo.'); } finally { ocupado = false; }
}
// o aparelho tomou a placa de vídeo de volta (pouca memória, ou o jogo ficou muito tempo escondido): abre de novo no mesmo lugar, mais leve
let perdeu = false; tela.addEventListener('webglcontextlost', () => {
  if (perdeu) return; perdeu = true; pesado(false); const f = MENU.fase, s = UI.jogando ? estado() : f === 'carrega' && mundo() ? { v: 2, onde: 'mundo' } : { v: 2, onde: 'casa' }; if (UI.jogando) guardaMundo(); let n = 0; try { const [k, d] = (sessionStorage.getItem('sof_perdas') || '').split('|'); n = Date.now() - d < 18e4 ? +k : 0; sessionStorage.setItem('sof_perdas', n + 1 + '|' + Date.now()); } catch (e) {}
  if (!document.hidden) quedas.caiu(); if (n >= 3) { falhou('Este aparelho ficou sem memória para o jogo. Feche outros aplicativos e tente de novo.'); return; } if (document.hidden) document.addEventListener('visibilitychange', () => { if (!document.hidden) recarrega(s); }); else recarrega(s);
});
function pausa() { if (!UI.jogando || UI.menu || ocupado) return; if (!el('gestos').hidden) { fechaGestos(); prendeCursor(); return; } UI.menu = true; CTL.ligado = false; CTL.esquece(); soltaCursor(); guardaFeitos(); guardaMundo(); abrePausa(); }
function retoma() { fechaTudo(); UI.menu = false; CTL.ligado = true; CTL.esquece(); prendeCursor(); }
async function sai() { if (ocupado) return; guardaMundo(); if (MAGRO) { guardaFeitos(); recarrega({ v: 2, onde: 'casa' }); return; } ocupado = true; try { guardaFeitos(); await cortina(async () => { UI.jogando = UI.menu = false; CTL.ligado = false; el('hud').hidden = true; soltaCursor(); limpaAvisos(); guardaTudo(); largaAbordo(); limpaMarinha(); tiraPerigo(); tiraFrota(); tiraFeras(); tiraFauna(); tiraKraken(); tiraSereia(); tiraEsqueletos(); MENU.viagem = NAVIO.id; MENU.pode = true; MENU.fase = 'casa'; await pegaCasa(); await acordaCabine(); direto(); voltaPirata(); voltaCasa(); }); } finally { ocupado = false; } }

// ---------------------------------------------------------------- o que o menu pede
CAM.vista = [1, 2, 3, 4, 5].includes(OPC.cam) ? OPC.cam : 3; const aplica = () => { CTL.sens = OPC.sens / 100; CTL.inverte = OPC.inv; }, telaCheia = () => { const d = document; try { if (d.fullscreenElement) d.exitFullscreen(); else { const p = H.requestFullscreen && H.requestFullscreen({ navigationUI: 'hide' }); if (p && p.catch) p.catch(() => recado('O navegador não deixou usar a tela cheia.')); } } catch (e) {} };
MENU.hora = () => Math.round(HORA.alvo); MENU.onde = () => (NAVIO.id && LUGAR.aqui ? { ...noMundo(JOG.p), g: Math.atan2(Math.sin(JOG.yaw), -Math.cos(JOG.yaw)), ilha: LUGAR.aqui.i, navio: noMundo(NAVIO) } : null);
let jaCheia = false; const primeiroToque = () => { ligaSom(); if (jaCheia || !TOQUE || APP || AP.modo !== 'toque' || !H.requestFullscreen || document.fullscreenElement) return; try { const p = H.requestFullscreen({ navigationUI: 'hide' }); if (p && p.then) p.then(() => { jaCheia = true; }, () => {}); } catch (e) {} };
Object.assign(MENU.ao, {
  toca: primeiroToque, entra() { entraNaCabine(); primeiroToque(); adianta(); }, zarpa: (id) => { primeiroToque(); zarpa(id); }, mundoNovo: (...a) => { primeiroToque(); return novoMundo(...a); }, mundoAbre: (...a) => { primeiroToque(); return abreMundo(...a); }, mundoTroca(id, navio, hora) { if (trocaNavio(id, navio, hora)) abreMundo(id); }, mundoApaga(id) { apagaMundo(id); if (noMundoDe === id) { noMundoDe = null; MENU.viagem = null; } }, filme: () => passaFilme(), viaja: (i) => { fechaTudo(); levaPara(i, noConves); }, veste, som: toqueMenu, volume: aplica, sai, fechaPausa: retoma, tela: telaCheia,
  hora(v) { if (UI.jogando) mudaHora(v); }, gesto(k) { ENT.gesto = k; }, vista(v) { if (NAVIO.id) trocaVista(v); else CAM.vista = v; }, acampamento() { levaPara(0, () => { aoPorto(); JOG.modo = 'chao'; CAM.alvo = null; coloca(...CHEGADA.p, CHEGADA.yaw); CAM.yaw = CHEGADA.cam; }); },
  qualidade(q) { quedas.zera(); guarda('sof_qualidade', q); recarrega(UI.jogando ? estado() : { v: 2, onde: 'casa', abre: 'imagem' }); }, bandeira() { if (NAVIO.id && NAVIO.pinta) NAVIO.pinta(); },
  async arquivo(f) { recado('Vestindo o seu modelo…'); try { const b = await f.arrayBuffer(); recado(await troca(b)); temTroca(true); if (!(await guardaModelo(b))) recado('Pronto! Mas este navegador não deixa guardar o modelo para a próxima vez.'); } catch (e) { recado(String(e.message || e)); } },
  async original() { desfaz(); await guardaModelo(null); temTroca(false); recado('O pirata original voltou.'); if (PERSONAGEM) buscaModelo(PERSONAGEM).then(troca).then(recado).catch(() => {}); },
});
/** o botão voltar do Android, no aplicativo: responde se o jogo já cuidou dele; se não, o aplicativo vai para trás */
window.VOLTAR = () => { const f = MENU.fase; if (f === 'titulo') return false; if (f === 'filme') { FILME.toca(); return true; } if (f === 'carrega' || ocupado) return true; if (UI.jogando && !UI.menu) { pausa(); return true; } if (!temVolta()) return false; acao('volta'); return true; };
/** enquanto a pessoa olha o menu, a ilha e o último navio usado já vêm chegando */
let adiantou = false; async function adianta() { if (adiantou || (navigator.connection && navigator.connection.saveData)) return; adiantou = true; await pegaCasa().catch(() => {}); await espera(400); const n = (g) => ARQ[g].map((q) => q[0]); await antecipa([...n('mundo'), ...n(PERFIL.navio)], TOQUE || MAGRO ? 2 : 4); if (!MAGRO) pegaSons(); }
async function modeloMeu() { const g = await modeloGuardado().catch(() => null); if (!g && !PERSONAGEM) return; try { recado(await troca(g || await buscaModelo(PERSONAGEM))); temTroca(!!g); } catch (e) { recado(String(e.message || e)); } }

// ---------------------------------------------------------------- abrir
/** abre uma folha por cima do jogo, sem a lista da pausa piscar antes dela */
function porCima(id, a) { pausa(); if (!UI.menu) return; H.classList.add('direto'); abre(id, a); requestAnimationFrame(() => requestAnimationFrame(() => H.classList.remove('direto'))); }
async function inicia(hot) {
  criaMenu(); criaInterface(); criaComandos(); aplica(); CTL.ao.menu = pausa; CTL.ao.carta = () => porCima('carta'); MENU.ao.loja = () => porCima('loja'); MENU.ao.papo = (a) => porCima('papo', a); if (PARAM.has('prova')) window.SOF = { JOG, coloca, VILA, MENU, NAVIO, UI, acesos, FAROIS, passo }; const sv = FOTO ? null : estadoSalvo(hot), direta = PARAM.get('zarpa'); if (window.claude?.hot?.snapshot) window.claude.hot.snapshot(() => (UI.jogando ? estado() : MENU.fase === 'casa' ? { v: 2, onde: 'casa' } : {}));
  if (FOTO) { TRAFEGO.liga = PARAM.has('frota'); const id = FICHAS[PARAM.get('navio')] ? PARAM.get('navio') : 'galeao'; MENU.aberto = false; MENU.fase = H.dataset.fase = 'jogo'; HORA.v = HORA.alvo = parseFloat(PARAM.get('hora') || '0'); tamanho(true); const p = carregaNavio(id); await montaIlha(); await montaNavio(id, p); cena.add(PIR.g); if (PARAM.has('veste')) veste(); const m = await import('./estudio.js'); coloca(-9, 4.5, -.4); RITMO.pressa = true; { const v = PARAM.get('ilha'), k = v ? ILHAS.findIndex((q) => q.n === v || String(q.i) === v || q.m === v) : 0; if (k > 0) { await viaja(k); navioAqui(); console.warn('ilha ' + ILHAS[k].n + ' ' + ILHAS[k].m); } } m.estudio({ passo, ESTADO, tempo: (v) => { t0 = v; } }); window.PRONTO = true; return; }
  requestAnimationFrame(quadro); if (sv && sv.onde === 'mundo' && mundo()) { MENU.pode = true; pegaCorpo().then(modeloMeu).catch(() => {}); await abreMundo(mundo().id); window.PRONTO = true; return; } if (sv && sv.onde === 'jogo' && mundo()) noMundoDe = mundo().id;
  if ((sv && sv.onde === 'jogo') || FICHAS[direta]) { MENU.pode = true; pegaCorpo().then(modeloMeu).catch(() => {}); await zarpa(direta || sv.navio, sv); window.PRONTO = true; return; }
  if (sv) { MENU.pode = true; voltaCasa(); } const c = pegaCasa(); carregaSomMenu(); c.then(modeloMeu).catch(() => {}); if (sv) { await c; direto(); voltaCasa(); if (sv.abre) abre('ajustes', sv.abre); } else await c; window.PRONTO = true;
}
window.LIGOU = true; const liga = (d) => inicia(d).catch((e) => { erros.push(String(e.stack || e)); window.PRONTO = true; const t = el('faixa-txt'); if (t) t.textContent = 'Não consegui abrir o jogo. Toque para tentar de novo.'; el('titulo').onclick = () => location.reload(); });
if (window.claude?.hot?.ready) window.claude.hot.ready(liga); else liga(window.claude?.hot?.data ?? {});
