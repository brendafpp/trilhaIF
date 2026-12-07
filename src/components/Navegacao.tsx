"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { sair } from "@/app/(conta)/acoes";
import { Marca } from "./Marca";

export function Navegacao({ itens, nome }: { itens: [string, string][]; nome: string }) {
  const caminho = usePathname();
  return (
    <header className="bg-navy text-creme">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Marca clara />
        <form action={sair} className="flex items-center gap-3 text-sm">
          <span className="text-creme/70">{nome}</span>
          <button className="cursor-pointer font-semibold text-areia hover:underline">Sair</button>
        </form>
      </div>
      <nav className="mx-auto flex max-w-6xl flex-wrap gap-1 px-2 pb-2">
        {itens.map(([href, rotulo]) => {
          // o item mais específico vence (ex.: /responsavel e /responsavel/gabaritos)
          const combina = (h: string) => caminho === h || caminho.startsWith(`${h}/`);
          const ativo = combina(href) && !itens.some(([h]) => h.length > href.length && combina(h));
          return (
            <Link
              key={href}
              href={href}
              aria-current={ativo ? "page" : undefined}
              className={`rounded-lg px-2.5 py-1.5 text-sm sm:px-3 sm:py-2 font-semibold ${
                ativo ? "bg-creme text-navy" : "text-creme/80 hover:bg-white/10"
              }`}
            >
              {rotulo}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
