"use client";

import { useActionState } from "react";
import { salvarProgresso } from "./acoes";

export function Progresso({
  assunto,
  status,
  dificuldade,
}: {
  assunto: string;
  status: string;
  dificuldade: number | null;
}) {
  const [mensagem, acao, salvando] = useActionState(salvarProgresso, "");
  return (
    <form action={acao} key={`${status}-${dificuldade}`} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="assunto" value={assunto} />
      <select name="status" defaultValue={status} aria-label="Status de aprendizagem" className="campo !w-auto">
        <option value="nao_iniciado">Não iniciado</option>
        <option value="estudando">Estudando</option>
        <option value="concluido">Concluído</option>
      </select>
      <select name="dificuldade" defaultValue={dificuldade ?? ""} aria-label="Minha dificuldade" className="campo !w-auto">
        <option value="">Dificuldade?</option>
        <option value="1">Tranquilo</option>
        <option value="2">Com dúvidas</option>
        <option value="3">Difícil</option>
      </select>
      <button disabled={salvando} className="botao-claro">Salvar</button>
      <span role="status" className="text-xs text-salvia">{mensagem}</span>
    </form>
  );
}
