"use client";

import { useActionState } from "react";
import { TIPOS } from "@/lib/chamados";
import { abrirChamado, type Estado } from "./acoes";

export function Formulario() {
  const [estado, enviar, pendente] = useActionState(abrirChamado, {} as Estado);
  return (
    <form action={enviar} className="cartao space-y-3">
      <h2 className="text-lg font-bold">Abrir chamado</h2>
      <div>
        <label htmlFor="tipo" className="rotulo">Tipo</label>
        <select id="tipo" name="tipo" className="campo">
          {Object.entries(TIPOS).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="titulo" className="rotulo">Título</label>
        <input id="titulo" name="titulo" required minLength={3} maxLength={120} defaultValue={estado.titulo} className="campo" />
      </div>
      <div>
        <label htmlFor="descricao" className="rotulo">O que aconteceu? Em qual tela?</label>
        <textarea id="descricao" name="descricao" required maxLength={4000} rows={5} defaultValue={estado.descricao} className="campo" />
      </div>
      <button disabled={pendente} className="botao">{pendente ? "Enviando…" : "Enviar chamado"}</button>
      <p role="status" className={`text-sm ${estado.erro ? "text-coral" : "text-salvia"}`}>
        {estado.erro ?? (estado.ok ? "Chamado enviado ✓ A resposta aparece aqui embaixo." : "")}
      </p>
    </form>
  );
}
