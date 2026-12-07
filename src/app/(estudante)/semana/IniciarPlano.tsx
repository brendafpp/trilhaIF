"use client";

import { useActionState } from "react";
import { iniciarPlano } from "./acoes";

export function IniciarPlano() {
  const [estado, acao, pendente] = useActionState(iniciarPlano, {});
  return (
    <section className="mx-auto max-w-xl space-y-4 rounded-2xl bg-white p-6 text-center">
      <h1 className="text-3xl font-bold">Minha semana</h1>
      <p>
        Seu plano tem <strong>52 semanas</strong> (1 ano), com 5 conteúdos em cada uma. A semana 1 começa no dia em que você
        clicar no botão.
      </p>
      <p className="text-sm text-salvia">Você só escolhe o dia de cada conteúdo. Domingo é descanso.</p>
      <form action={acao}>
        <button disabled={pendente} className="botao">{pendente ? "Montando seu plano…" : "Iniciar plano"}</button>
      </form>
      {estado.erro && <p role="alert" className="rounded-xl bg-coral/25 p-3 text-sm">{estado.erro}</p>}
    </section>
  );
}
