import { diaDaSemana, somarDias } from "./datas.ts";

/**
 * Sequência atual e recorde de dias estudados.
 * Domingo é descanso: não quebra a sequência (mas conta se houver estudo).
 * O dia de hoje ainda sem estudo também não quebra.
 */
export function calcularConstancia(dias: string[], hoje: string) {
  const estudados = new Set(dias);
  if (!estudados.size) return { atual: 0, recorde: 0 };

  let atual = 0;
  let recorde = 0;
  let corrida = 0;
  for (let d = [...estudados].sort()[0]; d <= hoje; d = somarDias(d, 1)) {
    if (estudados.has(d)) corrida++;
    else if (diaDaSemana(d) !== 7 && d !== hoje) corrida = 0;
    recorde = Math.max(recorde, corrida);
  }
  atual = corrida;
  return { atual, recorde };
}
