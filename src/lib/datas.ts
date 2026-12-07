// Datas como "AAAA-MM-DD", no fuso de Pernambuco. Domingo é descanso.

/** Data em Pernambuco de um instante (ex.: um timestamp do banco). */
export const dataLocal = (instante: string | Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Recife" }).format(new Date(instante));

export const hoje = () => dataLocal(new Date());

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);

export function somarDias(iso: string, n: number): string {
  const d = utc(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 1 = segunda ... 7 = domingo */
export const diaDaSemana = (iso: string) => utc(iso).getUTCDay() || 7;

export const segundaDaSemana = (iso: string) => somarDias(iso, 1 - diaDaSemana(iso));

/** Primeiro dia da semana do plano que contém a data (semanas contadas a partir do início). */
export function inicioDoCiclo(inicio: string, data: string): string {
  const dias = (utc(data).getTime() - utc(inicio).getTime()) / 86_400_000;
  return somarDias(inicio, Math.floor(dias / 7) * 7);
}

/** Dias de estudo da semana, na ordem em que acontecem (sem domingo). */
export function diasDoCiclo(inicio: string) {
  return Array.from({ length: 7 }, (_, i) => somarDias(inicio, i))
    .filter((data) => diaDaSemana(data) !== 7)
    .map((data) => ({ dia: diaDaSemana(data), nome: DIAS[diaDaSemana(data) - 1], data: formatarDia(data) }));
}

export const dataValida = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s).getTime());

export const formatarDia = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export function formatarDuracao(segundos: number): string {
  const h = Math.floor(segundos / 3600);
  const m = Math.floor((segundos % 3600) / 60);
  return h ? `${h}h ${String(m).padStart(2, "0")}min` : `${m}min`;
}
