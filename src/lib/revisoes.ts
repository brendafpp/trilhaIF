import { somarDias } from "./datas.ts";

export const INTERVALOS = [1, 7, 30];

export type Origem = { chave: string; data: string; titulo: string; detalhe: string; link: string };

/**
 * O que revisar hoje: cada item volta 1, 7 e 30 dias depois.
 * Só vale o intervalo mais recente já vencido, para atrasos não se acumularem.
 * `feitas` contém "chave|intervalo".
 */
export function revisoesDeHoje(origens: Origem[], feitas: Set<string>, hoje: string) {
  return origens
    .flatMap((o) => {
      const intervalo = [...INTERVALOS].reverse().find((i) => somarDias(o.data, i) <= hoje);
      return intervalo && !feitas.has(`${o.chave}|${intervalo}`) ? [{ ...o, intervalo }] : [];
    })
    .sort((a, b) => b.data.localeCompare(a.data));
}
