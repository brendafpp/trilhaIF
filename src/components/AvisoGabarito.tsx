/** Deixa claro quando a resposta não vem do gabarito oficial. */
export function AvisoGabarito({ situacao, explicacao }: { situacao: string; explicacao: string | null }) {
  return (
    <div className="space-y-1 text-sm">
      {explicacao && (
        <p>
          <strong>Explicação:</strong> {explicacao}
        </p>
      )}
      {situacao === "ia" && (
        <p className="rounded-lg border border-coral bg-white p-2">
          ⚠ <strong>Gabarito gerado por IA</strong> — pode conter erros. Seu responsável pode conferir e corrigir.
        </p>
      )}
      {situacao === "revisado" && (
        <p className="text-navy/60">Gabarito conferido por uma pessoa (não é o documento oficial do IFPE).</p>
      )}
    </div>
  );
}
