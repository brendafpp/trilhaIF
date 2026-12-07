"use client";

export default function Erro({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Algo deu errado</h1>
      <p>Não conseguimos carregar esta página. Verifique sua conexão e tente de novo.</p>
      <button onClick={reset} className="botao">Tentar novamente</button>
    </main>
  );
}
