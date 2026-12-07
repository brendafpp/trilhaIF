"use client";

import { useState } from "react";
import { relogio, useCronometro } from "@/lib/useCronometro";

export function Cronometro({ usuario, assuntos }: { usuario: string; assuntos: { id: string; nome: string }[] }) {
  const { sessao, segundos, mensagem, salvando, comecar, alternar, finalizar, mudarAssunto } = useCronometro(usuario);
  const [assunto, setAssunto] = useState("");

  return (
    <div className="cartao mx-auto max-w-md space-y-4 text-center">
      <p className="font-display text-6xl font-bold tabular-nums">{relogio(segundos)}</p>
      <label className="block text-left">
        <span className="rotulo">Estou estudando</span>
        <select
          value={sessao ? sessao.assunto : assunto}
          onChange={(e) => (sessao ? mudarAssunto(e.target.value) : setAssunto(e.target.value))}
          className="campo"
        >
          <option value="">Estudo geral</option>
          {assuntos.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
        </select>
      </label>
      <div className="flex justify-center gap-2">
        {!sessao ? (
          <button onClick={() => comecar(assunto)} className="botao">Iniciar</button>
        ) : (
          <>
            <button onClick={alternar} disabled={salvando} className="botao-claro">
              {sessao.desde ? "Pausar" : "Retomar"}
            </button>
            <button onClick={finalizar} disabled={salvando} className="botao">
              {salvando ? "Salvando…" : "Finalizar"}
            </button>
          </>
        )}
      </div>
      <p role="status" className="text-sm text-salvia">{mensagem}</p>
    </div>
  );
}
