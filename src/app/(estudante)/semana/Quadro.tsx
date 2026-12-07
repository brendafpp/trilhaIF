"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { diasDoCiclo } from "@/lib/datas";
import { salvarAssunto } from "../conteudos/acoes";
import { atualizarAtividade, reagendarPendentes, removerAtividade, type Resultado } from "./acoes";

export type Atividade = {
  id: string;
  dia: number | null;
  titulo: string;
  tipo: "estudo" | "exercicios" | "revisao";
  status: "a_fazer" | "em_andamento" | "concluido";
  dificuldade: string | null;
  assunto_id: string;
  plano_ordem: number | null;
  area: string;
  assuntoStatus: string;
  assuntoDificuldade: number | null;
};

type Coluna = "semana" | "a_fazer" | "em_andamento" | "concluido";

const COLUNAS: [Coluna, string][] = [
  ["semana", "Conteúdos da semana"],
  ["a_fazer", "A fazer"],
  ["em_andamento", "Em andamento"],
  ["concluido", "Concluído"],
];

const TIPOS = { estudo: "Estudo", exercicios: "Exercícios", revisao: "Revisão" };

const colunaDe = (a: Atividade): Coluna => (a.status === "a_fazer" && !a.dia ? "semana" : a.status);

export function Quadro({
  semana,
  dias,
  atividades,
}: {
  semana: string;
  dias: ReturnType<typeof diasDoCiclo>;
  atividades: Atividade[];
}) {
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<{ erro: boolean; texto: string } | null>(null);

  function executar(acao: () => Promise<Resultado>) {
    iniciar(async () => {
      try {
        const r = await acao();
        setAviso(r.erro ? { erro: true, texto: r.erro } : { erro: false, texto: "Salvo ✓" });
      } catch {
        setAviso({ erro: true, texto: "Falha de conexão. Sua alteração não foi salva." });
      }
    });
  }

  const salvarDoAssunto = (a: Atividade, status: string, dificuldade: number | null) =>
    executar(async () =>
      (await salvarAssunto(a.assunto_id, status, dificuldade)) ? {} : { erro: "Não foi possível salvar." },
    );

  function soltar(id: string, destino: Coluna) {
    const a = atividades.find((x) => x.id === id);
    if (!a || colunaDe(a) === destino) return;
    if (destino === "semana") executar(() => atualizarAtividade(id, { status: "a_fazer", dia: null }));
    else if (destino === "a_fazer" && !a.dia) setAviso({ erro: true, texto: "Escolha o dia no cartão." });
    else executar(() => atualizarAtividade(id, { status: destino }));
  }

  function cartao(a: Atividade) {
    return (
      <li
        key={a.id}
        draggable
        onDragStart={(e) => e.dataTransfer.setData("text/plain", a.id)}
        className="space-y-2 rounded-xl border border-navy/10 bg-white p-3"
      >
        <div>
          <p className="font-semibold">{a.titulo}</p>
          <p className="text-xs text-salvia">{a.area}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="selo">{TIPOS[a.tipo]}</span>
          <select
            aria-label={`Dia de ${a.titulo}`}
            value={a.dia ?? ""}
            disabled={pendente}
            onChange={(e) => executar(() => atualizarAtividade(a.id, { dia: Number(e.target.value) || null }))}
            className={`rounded-lg border px-1 py-1 text-xs ${a.dia ? "border-navy/20" : "border-navy bg-areia/40 font-semibold"}`}
          >
            <option value="">Escolher dia</option>
            {dias.map((d) => <option key={d.dia} value={d.dia}>{d.nome} {d.data}</option>)}
          </select>
        </div>

        {a.assunto_id && (
          <details className="text-sm">
            <summary className="cursor-pointer text-salvia">Como estou neste conteúdo</summary>
            <div className="mt-2 space-y-2">
              <select
                aria-label="Status de aprendizagem do assunto"
                value={a.assuntoStatus}
                disabled={pendente}
                onChange={(e) => salvarDoAssunto(a, e.target.value, a.assuntoDificuldade)}
                className="campo"
              >
                <option value="nao_iniciado">Não iniciado</option>
                <option value="estudando">Estudando</option>
                <option value="concluido">Concluído</option>
              </select>
              <select
                aria-label="Minha dificuldade no assunto"
                value={a.assuntoDificuldade ?? ""}
                disabled={pendente}
                onChange={(e) => salvarDoAssunto(a, a.assuntoStatus, Number(e.target.value) || null)}
                className="campo"
              >
                <option value="">Dificuldade?</option>
                <option value="1">Tranquilo</option>
                <option value="2">Com dúvidas</option>
                <option value="3">Difícil</option>
              </select>
              <textarea
                key={a.dificuldade ?? ""}
                defaultValue={a.dificuldade ?? ""}
                maxLength={500}
                placeholder="Minhas dúvidas"
                aria-label={`Dúvidas em ${a.titulo}`}
                onBlur={(e) => {
                  if (e.target.value !== (a.dificuldade ?? "")) {
                    executar(() => atualizarAtividade(a.id, { dificuldade: e.target.value }));
                  }
                }}
                className="campo"
              />
              <Link href={`/praticar/quiz?assunto=${a.assunto_id}`} className="font-semibold text-salvia underline">
                Praticar questões
              </Link>
              <Link href={`/erros?aba=anotacoes&assunto=${a.assunto_id}`} className="ml-3 font-semibold text-salvia underline">
                Meu caderno
              </Link>
            </div>
          </details>
        )}

        <div className="flex flex-wrap items-center gap-1 text-xs">
          {a.status === "concluido" ? (
            <button
              disabled={pendente}
              onClick={() => executar(() => atualizarAtividade(a.id, { status: "a_fazer" }))}
              className="botao-claro"
            >
              Reabrir
            </button>
          ) : (
            <>
              {a.status === "a_fazer" && a.dia && (
                <button
                  disabled={pendente}
                  onClick={() => executar(() => atualizarAtividade(a.id, { status: "em_andamento" }))}
                  className="botao-claro"
                >
                  Começar
                </button>
              )}
              <button
                disabled={pendente}
                onClick={() => executar(() => atualizarAtividade(a.id, { status: "concluido" }))}
                className="botao-claro"
              >
                Concluir ✓
              </button>
            </>
          )}
          {a.plano_ordem === null && (
            <button
              disabled={pendente}
              onClick={() => confirm(`Remover "${a.titulo}"?`) && executar(() => removerAtividade(a.id))}
              className="ml-auto cursor-pointer font-semibold text-coral hover:underline"
            >
              Remover
            </button>
          )}
        </div>
      </li>
    );
  }

  return (
    <div className="space-y-4" aria-busy={pendente}>
      <p
        role="status"
        className={`min-h-6 text-sm ${aviso?.erro ? "rounded-xl bg-coral/25 p-3" : "text-salvia"}`}
      >
        {pendente ? "Salvando…" : aviso?.texto}
      </p>

      <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-4">
        {COLUNAS.map(([coluna, nome]) => {
          const cartoes = atividades.filter((a) => colunaDe(a) === coluna);
          return (
            <section
              key={coluna}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => soltar(e.dataTransfer.getData("text/plain"), coluna)}
              className={`rounded-2xl p-3 ${coluna === "semana" ? "bg-areia/30" : "bg-navy/5"}`}
            >
              <h2 className="mb-3 font-bold">{nome} <span className="selo">{cartoes.length}</span></h2>
              {coluna === "a_fazer" ? (
                dias.map(({ dia, nome, data }) => {
                  const doDia = cartoes.filter((a) => a.dia === dia);
                  return doDia.length ? (
                    <div key={dia} className="mb-3">
                      <h3 className="mb-1 text-xs font-bold text-salvia">{nome} · {data}</h3>
                      <ul className="space-y-2">{doDia.map(cartao)}</ul>
                    </div>
                  ) : null;
                })
              ) : (
                <ul className="space-y-2">{cartoes.map(cartao)}</ul>
              )}
              {cartoes.length === 0 && (
                <p className="text-sm text-navy/50">
                  {coluna === "semana" && atividades.length ? "Tudo distribuído!" : "Nada por aqui."}
                </p>
              )}
            </section>
          );
        })}
      </div>

      {atividades.some((a) => a.status !== "concluido") && (
        <button disabled={pendente} onClick={() => executar(() => reagendarPendentes(semana))} className="botao-claro">
          Reagendar pendentes para a próxima semana
        </button>
      )}
    </div>
  );
}
