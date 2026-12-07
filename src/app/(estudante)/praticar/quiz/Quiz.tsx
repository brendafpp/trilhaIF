"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { AvisoGabarito } from "@/components/AvisoGabarito";
import { TextoRico } from "@/components/TextoRico";
import { Enunciado, Recortes } from "@/components/Questao";
import type { Questao } from "@/lib/questoes";
import { responder, type Correcao } from "../acoes";

export function Quiz({ questoes }: { questoes: Questao[] }) {
  // congela o conjunto sorteado, mesmo que o servidor renderize de novo
  const [lista] = useState(questoes);
  const [indice, setIndice] = useState(0);
  const [marcada, setMarcada] = useState("");
  const [correcao, setCorrecao] = useState<Correcao | null>(null);
  const [placar, setPlacar] = useState({ certas: 0, corrigidas: 0 });
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();

  if (indice >= lista.length) {
    return (
      <div className="cartao space-y-3 text-center">
        <h2 className="text-2xl font-bold">Treino concluído!</h2>
        <p>
          {placar.corrigidas
            ? `Você acertou ${placar.certas} de ${placar.corrigidas} questões corrigidas.`
            : "Suas respostas foram salvas e serão corrigidas quando o gabarito for lançado."}
        </p>
        <div className="flex justify-center gap-2">
          <Link href="/praticar" className="botao">Novo treino</Link>
          <Link href="/erros" className="botao-claro">Caderno de erros</Link>
        </div>
      </div>
    );
  }

  const q = lista[indice];

  function enviar() {
    iniciar(async () => {
      const r = await responder(q.id, marcada).catch(() => null);
      if (!r) return setErro("Sua resposta não foi salva. Tente enviar novamente.");
      setErro("");
      setCorrecao(r);
      if (r.correta !== null) {
        setPlacar((p) => ({ certas: p.certas + (r.correta ? 1 : 0), corrigidas: p.corrigidas + 1 }));
      }
    });
  }

  function avancar() {
    setIndice(indice + 1);
    setMarcada("");
    setCorrecao(null);
    setErro("");
    window.scrollTo({ top: 0 });
  }

  return (
    <article key={q.id} className="cartao mx-auto max-w-3xl space-y-4">
      <header className="flex flex-wrap justify-between gap-2 text-xs font-semibold text-salvia">
        <span>{q.origem} · {q.assunto}</span>
        <span>{indice + 1} de {lista.length}</span>
      </header>

      <Enunciado q={q} />

      <fieldset disabled={enviando || !!correcao} className="space-y-2">
        <legend className="sr-only">Alternativas</legend>
        {q.alternativas.map((a) => {
          const certa = correcao?.gabarito === a.letra;
          const errada = correcao?.correta === false && marcada === a.letra;
          return (
            <label
              key={a.letra}
              className={`flex gap-3 rounded-xl border p-3 ${
                certa
                  ? "border-salvia bg-salvia/20"
                  : errada
                    ? "border-coral bg-coral/20"
                    : marcada === a.letra
                      ? "border-navy bg-navy/5"
                      : "border-navy/15"
              }`}
            >
              <input type="radio" name="alternativa" checked={marcada === a.letra} onChange={() => setMarcada(a.letra)} />
              <span className="font-bold">{a.letra})</span>
              <TextoRico texto={a.texto} />
              {certa && <span className="ml-auto text-sm font-semibold">✓ correta</span>}
              {errada && <span className="ml-auto text-sm font-semibold">✗ sua resposta</span>}
            </label>
          );
        })}
      </fieldset>

      <Recortes q={q} />

      {erro && <p role="alert" className="rounded-xl bg-coral/25 p-3 text-sm">{erro}</p>}
      {correcao && (
        <p role="status" className="rounded-xl bg-areia/40 p-3 text-sm font-semibold">
          {correcao.correta === true && "Muito bem, você acertou!"}
          {correcao.correta === false && "Não foi dessa vez. A questão foi para seu caderno de erros."}
          {correcao.situacao === "anulada" && "Questão anulada: não conta no seu desempenho."}
          {correcao.correta === null && correcao.situacao !== "anulada" &&
            "Resposta salva. O gabarito desta questão ainda não foi lançado."}
        </p>
      )}

      {correcao?.gabarito && <AvisoGabarito situacao={correcao.situacao} explicacao={correcao.explicacao} />}

      <div className="flex justify-end gap-2">
        {!correcao ? (
          <>
            <button onClick={avancar} disabled={enviando} className="botao-claro">Pular</button>
            <button onClick={enviar} disabled={!marcada || enviando} className="botao">
              {enviando ? "Salvando…" : "Responder"}
            </button>
          </>
        ) : (
          <button onClick={avancar} className="botao">
            {indice + 1 === lista.length ? "Ver resultado" : "Próxima →"}
          </button>
        )}
      </div>
    </article>
  );
}
