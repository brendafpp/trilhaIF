type Numeros = { recorde: number; segundos: number; respondidas: number; simulados: number };

const LISTA: [icone: string, nome: string, campo: keyof Numeros, alvo: number, como: string][] = [
  ["🌱", "Primeiros passos", "recorde", 3, "3 dias seguidos"],
  ["🔥", "Uma semana firme", "recorde", 6, "6 dias seguidos"],
  ["⭐", "Duas semanas", "recorde", 14, "14 dias seguidos"],
  ["🏅", "Um mês na trilha", "recorde", 30, "30 dias seguidos"],
  ["🏆", "Cem dias", "recorde", 100, "100 dias seguidos"],
  ["⏱️", "10 horas", "segundos", 36_000, "10 horas de estudo"],
  ["📚", "50 horas", "segundos", 180_000, "50 horas de estudo"],
  ["✏️", "100 questões", "respondidas", 100, "100 questões respondidas"],
  ["📝", "Primeiro simulado", "simulados", 1, "entregar um simulado"],
  ["🎯", "Cinco simulados", "simulados", 5, "entregar 5 simulados"],
];

export const conquistas = (n: Numeros) =>
  LISTA.map(([icone, nome, campo, alvo, como]) => ({ icone, nome, como, ganha: n[campo] >= alvo }));
