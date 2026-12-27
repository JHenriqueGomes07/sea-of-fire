// O lugar que um morador ensinou: aparece na bússola até o jogador chegar. p: função que devolve o ponto (pessoas andam)
export const PISTA = { on: false, p: null, nome: '' };
export function marcaPista(p, nome) { PISTA.on = true; PISTA.p = typeof p === 'function' ? p : () => p; PISTA.nome = nome; }
