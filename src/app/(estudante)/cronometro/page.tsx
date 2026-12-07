import { exigirPapel } from "@/lib/auth";
import { formatarDuracao } from "@/lib/datas";
import { criarCliente } from "@/lib/supabase/server";
import { Cronometro } from "./Cronometro";

export const metadata = { title: "Cronômetro" };

export default async function Pagina() {
  const perfil = await exigirPapel("estudante");
  const supabase = await criarCliente();
  const [assuntos, sessoes] = await Promise.all([
    supabase.from("assuntos").select("id, nome").order("nome"),
    supabase
      .from("sessoes_estudo")
      .select("id, inicio, segundos, assuntos(nome)")
      .order("inicio", { ascending: false })
      .limit(10),
  ]);
  if (assuntos.error || sessoes.error) throw new Error("Falha ao carregar o cronômetro");
  const data = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Recife",
    dateStyle: "short",
    timeStyle: "short",
  });

  return (
    <>
      <h1 className="text-3xl font-bold">Cronômetro de estudos</h1>
      <Cronometro usuario={perfil.id} assuntos={assuntos.data} />
      {sessoes.data.length > 0 && (
        <section className="cartao mx-auto max-w-md">
          <h2 className="mb-2 font-bold">Últimas sessões</h2>
          <ul className="divide-y divide-navy/10 text-sm">
            {sessoes.data.map((s) => (
              <li key={s.id} className="flex justify-between gap-3 py-2">
                <span>
                  {(s.assuntos as unknown as { nome: string } | null)?.nome ?? "Estudo geral"}
                  <span className="block text-xs text-navy/50">{data.format(new Date(s.inicio))}</span>
                </span>
                <strong>{formatarDuracao(s.segundos)}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
