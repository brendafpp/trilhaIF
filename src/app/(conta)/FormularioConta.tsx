"use client";

import Link from "next/link";
import { useActionState } from "react";
import { cadastrar, entrar, type Estado } from "./acoes";

export function FormularioConta({ modo }: { modo: "entrar" | "cadastrar" }) {
  const novo = modo === "cadastrar";
  const [estado, acao, enviando] = useActionState<Estado, FormData>(novo ? cadastrar : entrar, {});

  return (
    <form action={acao} className="cartao space-y-4">
      <h1 className="text-2xl font-bold">{novo ? "Criar conta" : "Entrar"}</h1>
      {novo && (
        <>
          <label className="block">
            <span className="rotulo">Nome</span>
            <input name="nome" required maxLength={80} autoComplete="name" className="campo" />
          </label>
          <label className="block">
            <span className="rotulo">Eu sou</span>
            <select name="papel" className="campo">
              <option value="estudante">Estudante</option>
              <option value="responsavel">Responsável</option>
            </select>
          </label>
        </>
      )}
      <label className="block">
        <span className="rotulo">E-mail</span>
        <input name="email" type="email" required autoComplete="email" className="campo" />
      </label>
      <label className="block">
        <span className="rotulo">Senha</span>
        <input
          name="senha"
          type="password"
          required
          minLength={novo ? 8 : undefined}
          autoComplete={novo ? "new-password" : "current-password"}
          className="campo"
        />
      </label>
      {estado.erro && <p role="alert" className="rounded-lg bg-coral/20 p-2 text-sm">{estado.erro}</p>}
      {estado.aviso && <p role="status" className="rounded-lg bg-areia/40 p-2 text-sm">{estado.aviso}</p>}
      <button disabled={enviando} className="botao w-full">
        {enviando ? "Aguarde…" : novo ? "Criar conta" : "Entrar"}
      </button>
      <p className="text-center text-sm">
        {novo ? "Já tem conta? " : "Primeira vez? "}
        <Link href={novo ? "/entrar" : "/cadastrar"} className="font-semibold text-salvia underline">
          {novo ? "Entrar" : "Criar conta"}
        </Link>
      </p>
    </form>
  );
}
