import { redirect } from "next/navigation";
import { Marca } from "@/components/Marca";
import { configurado, SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

export const metadata = { title: "Configuração" };

export default function Configurar() {
  // com o banco já ligado, quem ficou neste endereço volta para o sistema
  if (configurado) redirect("/");

  const faltando = [
    !SUPABASE_URL && "NEXT_PUBLIC_SUPABASE_URL",
    !SUPABASE_KEY && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ].filter(Boolean);

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-16">
      <Marca />
      <div className="cartao space-y-3">
        <h1 className="text-2xl font-bold">Falta ligar o banco de dados</h1>
        <p>
          Esta publicação não recebeu: <code className="break-all">{faltando.join(", ")}</code>
        </p>
        <p className="text-sm">
          No seu computador, preencha o arquivo <code>.env.local</code> e reinicie o servidor. No site publicado, cadastre as
          variáveis na hospedagem e publique de novo.
        </p>
        <p className="text-sm text-salvia">O passo a passo está no README.md.</p>
      </div>
    </main>
  );
}
