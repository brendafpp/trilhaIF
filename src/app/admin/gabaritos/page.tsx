import Link from "next/link";
import { exigirPapel } from "@/lib/auth";
import { criarCliente } from "@/lib/supabase/server";

export const metadata = { title: "Gabaritos" };

export default async function Gabaritos() {
  await exigirPapel("admin");
  const supabase = await criarCliente();
  const [provas, gabaritos] = await Promise.all([
    supabase.from("provas").select("id, edicao, total_questoes_extraidas").order("edicao", { ascending: false }),
    supabase.from("gabaritos").select("status, questoes(prova_id)").neq("status", "pendente_conferencia").range(0, 999),
  ]);
  if (provas.error || gabaritos.error) throw new Error("Falha ao carregar gabaritos");

  const feitas = new Map<string, number>();
  const ia = new Map<string, number>();
  for (const g of gabaritos.data as unknown as { status: string; questoes: { prova_id: string } }[]) {
    const mapa = g.status === "ia" ? ia : feitas;
    mapa.set(g.questoes.prova_id, (mapa.get(g.questoes.prova_id) ?? 0) + 1);
  }

  return (
    <>
      <div>
        <h1 className="text-3xl font-bold">Gabaritos</h1>
        <p className="text-salvia">Respostas marcadas como IA foram resolvidas por inteligência artificial e podem conter erros.</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-3">
        {provas.data.map((p) => (
          <li key={p.id}>
            <Link href={`/admin/gabaritos/${p.id}`} className="cartao block hover:border-salvia">
              <h2 className="text-lg font-bold">IFPE {p.edicao}</h2>
              <p className="text-sm">{feitas.get(p.id) ?? 0} de {p.total_questoes_extraidas} conferidas</p>
              <p className="text-sm text-salvia">{ia.get(p.id) ?? 0} por IA</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
