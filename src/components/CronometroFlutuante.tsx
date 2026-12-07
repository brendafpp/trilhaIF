"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { relogio, useCronometro } from "@/lib/useCronometro";

/** Aparece em todas as telas enquanto houver uma sessão em andamento. */
export function CronometroFlutuante({ usuario }: { usuario: string }) {
  const { sessao, segundos, mensagem, salvando, alternar, finalizar } = useCronometro(usuario);
  const caminho = usePathname();
  if (!sessao || caminho === "/cronometro") return null;

  return (
    <aside
      aria-label="Cronômetro em andamento"
      className="fixed right-3 bottom-3 z-50 w-60 rounded-2xl bg-navy p-3 text-creme shadow-xl"
    >
      <Link href="/cronometro" className="flex items-baseline justify-between">
        <span className="font-display text-2xl font-bold text-areia tabular-nums">{relogio(segundos)}</span>
        <span className="text-xs text-creme/70">{sessao.desde ? "estudando" : "pausado"}</span>
      </Link>
      <div className="mt-2 flex gap-2">
        <button onClick={alternar} disabled={salvando} className="botao-claro flex-1">
          {sessao.desde ? "Pausar" : "Retomar"}
        </button>
        <button onClick={finalizar} disabled={salvando} className="botao-claro flex-1">
          {salvando ? "Salvando…" : "Finalizar"}
        </button>
      </div>
      {mensagem && <p role="status" className="mt-2 text-xs">{mensagem}</p>}
    </aside>
  );
}
