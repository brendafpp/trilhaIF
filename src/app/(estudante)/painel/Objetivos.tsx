import Link from "next/link";
import { buscarIndicadores } from "@/components/Indicadores";
import type { Perfil } from "@/lib/auth";
import { conquistas } from "@/lib/conquistas";
import { calcularConstancia } from "@/lib/constancia";
import { formatarDuracao, hoje, somarDias } from "@/lib/datas";
import { SEMANAS } from "@/lib/plano";
import { criarCliente } from "@/lib/supabase/server";
import { salvarMeta } from "./acoes";

/** Quantos dias faltam para o plano de estudos acabar. */
export async function Contagem({ perfil }: { perfil: Perfil }) {
  if (!perfil.plano_inicio) {
    return (
      <section className="cartao space-y-3">
        <h2 className="text-lg font-bold">Seu plano de estudos</h2>
        <p className="text-sm">São {SEMANAS} semanas. Inicie quando for começar de verdade.</p>
        <Link href="/semana" className="botao">Iniciar plano</Link>
      </section>
    );
  }
  const supabase = await criarCliente();
  const doPlano = () =>
    supabase
      .from("atividades")
      .select("semana", { count: "exact" })
      .eq("estudante_id", perfil.id)
      .not("plano_ordem", "is", null);
  const [ultima, feitos] = await Promise.all([
    doPlano().order("semana", { ascending: false }).limit(1),
    doPlano().eq("status", "concluido").limit(1),
  ]);
  if (ultima.error || feitos.error) throw new Error("Falha ao carregar o plano");

  // a última semana pode ter sido empurrada por reagendamentos
  const fim = somarDias(ultima.data[0]?.semana ?? somarDias(perfil.plano_inicio, (SEMANAS - 1) * 7), 6);
  const faltam = Math.max(0, Math.round((Date.parse(fim) - Date.parse(hoje())) / 86_400_000));

  return (
    <section className="cartao space-y-1">
      <h2 className="text-lg font-bold">Seu plano de estudos</h2>
      <p>
        <span className="font-display text-4xl font-bold">{faltam}</span> {faltam === 1 ? "dia" : "dias"} para concluir
      </p>
      <p className="text-sm text-salvia">
        Termina em {fim.split("-").reverse().join("/")} · {feitos.count ?? 0} de {ultima.count ?? 0} cartões concluídos
      </p>
    </section>
  );
}

export async function Meta({ perfil }: { perfil: Perfil }) {
  const d = await buscarIndicadores(perfil.id);
  const pct = Math.min(100, Math.round((d.semana.segundos / (perfil.meta_horas * 3600)) * 100));
  return (
    <section className="cartao space-y-3">
      <h2 className="text-lg font-bold">Meta da semana</h2>
      <p className="text-sm">
        <strong>{formatarDuracao(d.semana.segundos)}</strong> de {perfil.meta_horas}h
        {pct >= 100 && " · meta batida! 🎉"}
      </p>
      <div
        role="progressbar"
        aria-label="Meta de horas da semana"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-3 overflow-hidden rounded-full bg-navy/10"
      >
        <div className="h-full rounded-full bg-salvia" style={{ width: `${pct}%` }} />
      </div>
      <form action={salvarMeta} className="flex items-center gap-2 text-sm">
        <label htmlFor="meta">Minha meta (horas)</label>
        <input
          key={perfil.meta_horas}
          id="meta"
          name="horas"
          type="number"
          min={1}
          max={60}
          defaultValue={perfil.meta_horas}
          className="campo !w-20"
        />
        <button className="botao-claro">Salvar</button>
      </form>
    </section>
  );
}

export async function Conquistas({ estudanteId }: { estudanteId: string }) {
  const supabase = await criarCliente();
  const [d, simulados] = await Promise.all([
    buscarIndicadores(estudanteId),
    supabase.from("simulados").select("id", { count: "exact", head: true }).eq("estudante_id", estudanteId),
  ]);
  if (simulados.error) throw new Error(simulados.error.message);
  const lista = conquistas({
    recorde: calcularConstancia(d.dias, hoje()).recorde,
    segundos: d.segundos,
    respondidas: d.respondidas,
    simulados: simulados.count ?? 0,
  });

  return (
    <section className="cartao space-y-3">
      <h2 className="text-lg font-bold">
        Medalhas <span className="selo">{lista.filter((c) => c.ganha).length} de {lista.length}</span>
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {lista.map((c) => (
          <li key={c.nome} className={`rounded-xl p-3 text-center ${c.ganha ? "bg-areia/40" : "bg-navy/5"}`}>
            <span aria-hidden className={`text-3xl ${c.ganha ? "" : "opacity-30 grayscale"}`}>{c.icone}</span>
            <p className="text-sm font-semibold">{c.nome}</p>
            <p className="text-xs text-navy/60">{c.ganha ? "Conquistada" : `Falta: ${c.como}`}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
