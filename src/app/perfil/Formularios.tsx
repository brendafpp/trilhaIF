"use client";

import { useActionState } from "react";
import type { Estado } from "@/app/(conta)/acoes";
import { salvarNome, trocarSenha } from "./acoes";

function Retorno({ estado }: { estado: Estado }) {
  return (
    <p role="status" className={`text-sm ${estado.erro ? "rounded-xl bg-coral/25 p-3" : "text-salvia"}`}>
      {estado.erro ?? estado.aviso}
    </p>
  );
}

export function FormularioNome({ nome }: { nome: string }) {
  const [estado, acao, pendente] = useActionState(salvarNome, {});
  return (
    <form action={acao} className="space-y-3">
      <label className="block text-sm font-semibold">
        Nome
        <input name="nome" defaultValue={nome} key={nome} required maxLength={100} className="campo mt-1" />
      </label>
      <button disabled={pendente} className="botao">Salvar nome</button>
      <Retorno estado={estado} />
    </form>
  );
}

export function FormularioSenha() {
  const [estado, acao, pendente] = useActionState(trocarSenha, {});
  return (
    <form action={acao} className="space-y-3">
      <label className="block text-sm font-semibold">
        Senha atual
        <input name="atual" type="password" required autoComplete="current-password" className="campo mt-1" />
      </label>
      <label className="block text-sm font-semibold">
        Nova senha
        <input name="nova" type="password" required minLength={8} autoComplete="new-password" className="campo mt-1" />
      </label>
      <button disabled={pendente} className="botao">Trocar senha</button>
      <Retorno estado={estado} />
    </form>
  );
}
