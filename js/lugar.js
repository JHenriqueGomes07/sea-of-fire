// Do molde para o mundo: cada ilha usa um molde girado, às vezes espelhado, e um pouco menor ou maior.
const { cos, sin, PI } = Math;
/** leva um ponto do molde para a ilha q */
export function poeLugar(q, x, z) { const a = x * q.s * (q.e ? -1 : 1), b = z * q.s, c = cos(q.g), s = sin(q.g); return [a * c + b * s, -a * s + b * c]; }
/** o giro (em volta do eixo de pé) de uma coisa que no molde estava virada para t; 0 = olhando para +z, como o jogador */
export const giraLugar = (q, t) => (q.e ? -t : t) + q.g;
/** o giro de uma planta: em planta tanto faz o espelho, só importa que saia sempre igual */
export const giraPlanta = (q, t) => (q.e ? PI - t : t) + q.g;
