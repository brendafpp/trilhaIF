"use client";

import { useState, useTransition } from "react";
import { salvarGabarito } from "./acoes";

type Linha = { questao: string; numero: number; valor: string; situacao: string; fonte: string | null };

const OPCOES = ["A", "B", "C", "D", "E", "X"];

export function Formulario({ linhas }: { linhas: Linha[] }) {
  const [valores, setValores] = useState(() => linhas.map((l) => l.valor));
  const [fonte, setFonte] = useState(() => linhas.find((l) => l.situacao === "oficial")?.fonte ?? "");
  const [oficial, setOficial] = useState(false);
  const [sequencia, setSequencia] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [salvando, iniciar] = useTransition();

  const letras = sequencia.toUpperCase().replace(/[^A-EX-]/g, "");

  function preencher() {
    setValores(valores.map((v, i) => (letras[i] ? letras[i].replace("-", "") : v)));
  }

  function salvar() {
    iniciar(async () => {
      // com documento oficial, tudo que está preenchido vira oficial; sem ele, só o que mudou
      const itens = linhas
        .map((l, i) => ({ questao: l.questao, valor: valores[i], mudou: valores[i] !== l.valor }))
        .filter((i) => i.mudou || (oficial && i.valor))
        .map(({ questao, valor }) => ({ questao, valor }));
      setMensagem(await salvarGabarito(itens, oficial, fonte).catch(() => "Falha de conexão. Nada foi confirmado."));
    });
  }

  return (
    <div className="space-y-4">
      <div className="cartao space-y-3">
        <label className="block">
          <span className="rotulo">Preenchimento rápido: cole as letras em ordem (X = anulada, - = pular)</span>
          <input value={sequencia} onChange={(e) => setSequencia(e.target.value)} placeholder="ABCDE…" className="campo font-mono uppercase" />
        </label>
        <button onClick={preencher} disabled={!letras} className="botao-claro">
          Preencher {Math.min(letras.length, linhas.length)} de {linhas.length}
        </button>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={oficial} onChange={(e) => setOficial(e.target.checked)} />
          Estou lançando a partir do gabarito oficial do IFPE
        </label>
        {oficial && (
          <label className="block">
            <span className="rotulo">Fonte oficial (documento ou link)</span>
            <input value={fonte} onChange={(e) => setFonte(e.target.value)} className="campo" />
          </label>
        )}
      </div>

      <div className="cartao space-y-2">
        {linhas.map((l, i) => (
          <fieldset key={l.questao} className="flex flex-wrap items-center gap-3 border-b border-navy/10 pb-2">
            <legend className="sr-only">Questão {l.numero}</legend>
            <span className="w-16 font-bold" aria-hidden>
              {l.numero} {l.situacao === "ia" && <span className="selo bg-coral/25">IA</span>}
            </span>
            {["", ...OPCOES].map((o) => (
              <label key={o} className="flex items-center gap-1 text-sm">
                <input
                  type="radio"
                  name={l.questao}
                  checked={valores[i] === o}
                  onChange={() => setValores(valores.map((v, j) => (j === i ? o : v)))}
                />
                {o === "" ? "—" : o === "X" ? "Anulada" : o}
              </label>
            ))}
          </fieldset>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={salvar} disabled={salvando} className="botao">
          {salvando ? "Salvando…" : "Salvar gabarito"}
        </button>
        <p role="status" className="text-sm">{mensagem}</p>
      </div>
    </div>
  );
}
