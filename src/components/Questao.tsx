/* eslint-disable @next/next/no-img-element -- URLs temporárias do Storage */
import type { Figura, Questao } from "@/lib/questoes";
import { TextoRico } from "./TextoRico";

function Figuras({ lista }: { lista: Figura[] }) {
  return lista.map((f) => (
    <img key={f.url} src={f.url} alt={f.alt} className="mx-auto max-w-full rounded-lg bg-white" />
  ));
}

/** Textos de apoio, enunciado e figuras (sem as alternativas). */
export function Enunciado({ q }: { q: Questao }) {
  return (
    <>
      {q.textos.map((t) => (
        <details key={t.id} open className="rounded-xl bg-creme p-4">
          <summary className="cursor-pointer text-sm font-semibold">Texto de apoio</summary>
          <div className="mt-3 max-h-96 space-y-3 overflow-y-auto text-sm leading-relaxed">
            {t.conteudo && <TextoRico texto={t.conteudo} />}
            <Figuras lista={t.figuras} />
          </div>
        </details>
      ))}
      <p className="leading-relaxed"><TextoRico texto={q.enunciado} /></p>
      <Figuras lista={q.figuras} />
    </>
  );
}

export function Recortes({ q }: { q: Questao }) {
  if (!q.recortes.length) return null;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-salvia">Ver como no caderno original</summary>
      <div className="mt-2 space-y-2"><Figuras lista={q.recortes} /></div>
    </details>
  );
}
