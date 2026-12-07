"use client";

import { useActionState } from "react";
import { vincular } from "./acoes";

export function Vincular() {
  const [mensagem, acao, enviando] = useActionState(vincular, "");
  return (
    <form action={acao} className="cartao flex flex-wrap items-end gap-3">
      <label className="grow">
        <span className="rotulo">Código do estudante (aparece no painel dele)</span>
        <input name="codigo" required maxLength={20} className="campo uppercase" />
      </label>
      <button disabled={enviando} className="botao">Vincular</button>
      <p role="status" className="w-full text-sm text-salvia">{mensagem}</p>
    </form>
  );
}
