import type { Papel } from "./auth";

const PERFIL: [string, string] = ["/perfil", "Meu perfil"];
const AJUDA: [string, string] = ["/ajuda", "Ajuda"];

export const MENUS: Record<Papel, [string, string][]> = {
  estudante: [
    ["/painel", "Painel"],
    ["/semana", "Minha semana"],
    ["/conteudos", "Conteúdos"],
    ["/praticar", "Praticar"],
    ["/provas", "Provas"],
    ["/erros", "Cadernos"],
    ["/cronometro", "Cronômetro"],
    AJUDA,
    PERFIL,
  ],
  responsavel: [["/responsavel", "Acompanhamento"], ["/responsavel/gabaritos", "Conferir gabaritos"], AJUDA, PERFIL],
  admin: [["/admin/gabaritos", "Gabaritos"], ["/admin/usuarios", "Usuários"], ["/admin/chamados", "Feedback e erros"], PERFIL],
};
