"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { Enunciado, Recortes } from "@/components/Questao";
import { TextoRico } from "@/components/TextoRico";
import type { Questao } from "@/lib/questoes";
import { finalizarSimulado } from "../acoes";

type Andamento = { inicio: number; indice: number; respostas: Record<string, string> };

const AVISO = "simulado-mudou";

/** O simulado fica salvo no aparelho: fechar ou atualizar a página não perde as respostas. */
function useAndamento(chave: string) {
  const assinar = useCallback((avisar: () => void) => {
    window.addEventListener(AVISO, avisar);
    window.addEventListener("storage", avisar);
    return () => {
      window.removeEventListener(AVISO, avisar);
      window.removeEventListener("storage", avisar);
    };
  }, []);
  const texto = useSyncExternalStore(assinar, () => localStorage.getItem(chave), () => undefined);
  const salvar = (a: Andamento | null) => {
    if (a) localStorage.setItem(chave, JSON.stringify(a));
    else localStorage.removeItem(chave);
    window.dispatchEvent(new Event(AVISO));
  };
  const carregando = texto === undefined;
  return { carregando, andamento: texto ? (JSON.parse(texto) as Andamento) : null, salvar };
}

function Relogio({ inicio }: { inicio: number }) {
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    const atualizar = () => setAgora(Date.now());
    const primeiro = setTimeout(atualizar, 0);
    const intervalo = setInterval(atualizar, 1000);
    return () => {
      clearTimeout(primeiro);
      clearInterval(intervalo);
    };
  }, []);
  const s = agora ? Math.max(0, Math.floor((agora - inicio) / 1000)) : 0;
  const dois = (n: number) => String(n).padStart(2, "0");
  return (
    <span role="timer" className="font-display text-2xl font-bold tabular-nums">
      {dois(Math.floor(s / 3600))}:{dois(Math.floor((s % 3600) / 60))}:{dois(s % 60)}
    </span>
  );
}

export function Simulado({
  usuario,
  prova,
  titulo,
  questoes,
}: {
  usuario: string;
  prova: string;
  titulo: string;
  questoes: Questao[];
}) {
  const router = useRouter();
  const { carregando, andamento, salvar } = useAndamento(`simulado:${usuario}:${prova}`);
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();

  if (carregando) return <p className="cartao">Carregando…</p>;

  if (!andamento) {
    return (
      <div className="cartao mx-auto max-w-xl space-y-4 text-center">
        <h1 className="text-3xl font-bold">Simulado {titulo}</h1>
        <p>
          <strong>{questoes.length} questões</strong>. O tempo começa a contar quando você clicar no botão, e a correção só
          aparece depois que você entregar.
        </p>
        <p className="text-sm text-salvia">Se fechar a página, as respostas ficam salvas e o tempo continua correndo.</p>
        <div className="flex justify-center gap-2">
          <Link href="/provas" className="botao-claro">Voltar</Link>
          <button onClick={() => salvar({ inicio: Date.now(), indice: 0, respostas: {} })} className="botao">
            Começar simulado
          </button>
        </div>
      </div>
    );
  }

  const indice = Math.min(andamento.indice, questoes.length - 1);
  const q = questoes[indice];
  const respondidas = questoes.filter((x) => andamento.respostas[x.id]).length;
  const ir = (i: number) => {
    salvar({ ...andamento, indice: i });
    window.scrollTo({ top: 0 });
  };

  function entregar() {
    if (!andamento) return;
    const faltam = questoes.length - respondidas;
    const pergunta = faltam
      ? `${faltam} questão(ões) em branco contarão como erro. Entregar mesmo assim?`
      : "Entregar o simulado?";
    if (!confirm(pergunta)) return;
    iniciar(async () => {
      const id = await finalizarSimulado(prova, andamento.respostas, (Date.now() - andamento.inicio) / 1000).catch(() => null);
      if (!id) return setErro("Não foi possível entregar. Suas respostas continuam salvas; tente novamente.");
      salvar(null);
      router.push(`/provas/resultado/${id}`);
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-navy p-3 text-creme">
        <span className="font-semibold">{titulo}</span>
        <Relogio inicio={andamento.inicio} />
        <span className="text-sm">{respondidas} de {questoes.length} respondidas</span>
      </div>

      <nav aria-label="Questões" className="flex flex-wrap gap-1">
        {questoes.map((x, i) => (
          <button
            key={x.id}
            onClick={() => ir(i)}
            aria-current={i === indice ? "true" : undefined}
            aria-label={`Questão ${i + 1}${andamento.respostas[x.id] ? ", respondida" : ""}`}
            className={`size-9 cursor-pointer rounded-lg border text-sm font-semibold ${
              andamento.respostas[x.id] ? "border-salvia bg-salvia text-white" : "border-navy/20 bg-white"
            } ${i === indice ? "ring-2 ring-navy" : ""}`}
          >
            {i + 1}
          </button>
        ))}
      </nav>

      <article key={q.id} className="cartao space-y-4">
        <p className="text-xs font-semibold text-salvia">Questão {indice + 1} · {q.assunto.split(" · ")[0]}</p>
        <Enunciado q={q} />
        <fieldset disabled={enviando} className="space-y-2">
          <legend className="sr-only">Alternativas</legend>
          {q.alternativas.map((a) => (
            <label
              key={a.letra}
              className={`flex cursor-pointer gap-3 rounded-xl border p-3 ${
                andamento.respostas[q.id] === a.letra ? "border-navy bg-navy/5" : "border-navy/15"
              }`}
            >
              <input
                type="radio"
                name={q.id}
                checked={andamento.respostas[q.id] === a.letra}
                onChange={() => salvar({ ...andamento, respostas: { ...andamento.respostas, [q.id]: a.letra } })}
              />
              <span className="font-bold">{a.letra})</span>
              <TextoRico texto={a.texto} />
            </label>
          ))}
        </fieldset>
        <Recortes q={q} />
        <div className="flex justify-between gap-2">
          <button onClick={() => ir(indice - 1)} disabled={indice === 0} className="botao-claro">← Anterior</button>
          <button onClick={() => ir(indice + 1)} disabled={indice === questoes.length - 1} className="botao-claro">
            Próxima →
          </button>
        </div>
      </article>

      {erro && <p role="alert" className="rounded-xl bg-coral/25 p-3 text-sm">{erro}</p>}
      <div className="flex justify-between gap-2">
        <button
          onClick={() => confirm("Desistir apaga as respostas deste simulado. Continuar?") && salvar(null)}
          disabled={enviando}
          className="cursor-pointer text-sm font-semibold text-coral hover:underline"
        >
          Desistir
        </button>
        <button onClick={entregar} disabled={!respondidas || enviando} className="botao">
          {enviando ? "Entregando…" : "Entregar prova"}
        </button>
      </div>
    </div>
  );
}
