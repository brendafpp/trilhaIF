"use client";

import { useActionState, useState } from "react";
import { salvarErro } from "./acoes";

export function Registro(props: { questao: string; motivo: string; anotacao: string; revisado: boolean }) {
  const [mensagem, acao, salvando] = useActionState(salvarErro, "");
  const [motivo, setMotivo] = useState(props.motivo);
  const [anotacao, setAnotacao] = useState(props.anotacao);
  const [revisado, setRevisado] = useState(props.revisado);

  return (
    <form action={acao} className="space-y-2">
      <input type="hidden" name="questao" value={props.questao} />
      <label className="block">
        <span className="rotulo">Por que errei?</span>
        <input name="motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={500} className="campo" />
      </label>
      <label className="block">
        <span className="rotulo">Anotações e explicação</span>
        <textarea name="anotacao" value={anotacao} onChange={(e) => setAnotacao(e.target.value)} maxLength={4000} rows={3} className="campo" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="revisado" checked={revisado} onChange={(e) => setRevisado(e.target.checked)} />
          Já revisei
        </label>
        <button disabled={salvando} className="botao-claro">Salvar</button>
        <span role="status" className="text-xs text-salvia">{mensagem}</span>
      </div>
    </form>
  );
}
