"use client";

import { useState, useTransition } from "react";
import { salvarAnotacao } from "./acoes";

/** Salva sozinho ao sair do campo; o botão serve para salvar sem sair. */
export function Anotacao({ assunto, texto }: { assunto: string; texto: string }) {
  const [valor, setValor] = useState(texto);
  const [salvo, setSalvo] = useState(texto);
  const [aviso, setAviso] = useState("");
  const [pendente, iniciar] = useTransition();

  const salvar = () => {
    if (valor === salvo) return;
    iniciar(async () => {
      const ok = await salvarAnotacao(assunto, valor).catch(() => false);
      if (ok) setSalvo(valor);
      setAviso(ok ? "Salvo ✓" : "Não foi possível salvar. Copie o texto antes de sair.");
    });
  };

  return (
    <div className="space-y-2">
      <textarea
        value={valor}
        onChange={(e) => {
          setValor(e.target.value);
          setAviso("");
        }}
        onBlur={salvar}
        maxLength={10000}
        rows={16}
        aria-label="Minhas anotações"
        placeholder="Escreva aqui resumos, fórmulas, dúvidas…"
        className="campo leading-relaxed"
      />
      <div className="flex items-center gap-3">
        <button onClick={salvar} disabled={pendente || valor === salvo} className="botao">Salvar</button>
        <p role="status" className="text-sm text-salvia">
          {pendente ? "Salvando…" : aviso || (valor !== salvo ? "Alterações ainda não salvas" : "")}
        </p>
      </div>
    </div>
  );
}
