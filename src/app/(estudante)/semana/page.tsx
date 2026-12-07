import Link from "next/link";
import { exigirPapel } from "@/lib/auth";
import { SEMANAS } from "@/lib/plano";
import { dataValida, diasDoCiclo, formatarDia, hoje, inicioDoCiclo, somarDias } from "@/lib/datas";
import { criarCliente } from "@/lib/supabase/server";
import { IniciarPlano } from "./IniciarPlano";
import { Quadro, type Atividade } from "./Quadro";

export const metadata = { title: "Minha semana" };

export default async function Semana({ searchParams }: PageProps<"/semana">) {
  const { semana: pedida } = await searchParams;
  const perfil = await exigirPapel("estudante");
  const inicio = perfil.plano_inicio;
  if (!inicio) return <IniciarPlano />;

  const atual = inicioDoCiclo(inicio, hoje());
  const semana = dataValida(pedida) && pedida >= inicio ? inicioDoCiclo(inicio, pedida) : atual;
  const numero = Math.round((Date.parse(semana) - Date.parse(inicio)) / (7 * 86_400_000)) + 1;

  const supabase = await criarCliente();
  const [atividades, progresso] = await Promise.all([
    supabase
      .from("atividades")
      .select("id, dia, titulo, tipo, status, dificuldade, assunto_id, plano_ordem, assuntos(nome, disciplinas(nome))")
      .eq("semana", semana)
      .order("dia")
      .order("plano_ordem")
      .order("criado_em"),
    supabase.from("progresso_assuntos").select("assunto_id, status, dificuldade").eq("estudante_id", perfil.id),
  ]);
  if (atividades.error || progresso.error) throw new Error("Falha ao carregar a semana");
  const meu = new Map(progresso.data.map((p) => [p.assunto_id, p]));

  type Linha = Omit<Atividade, "area" | "assuntoStatus" | "assuntoDificuldade"> & {
    assuntos: { nome: string; disciplinas: { nome: string } } | null;
  };
  const cartoes: Atividade[] = (atividades.data as unknown as Linha[]).map(({ assuntos, ...a }) => ({
    ...a,
    area: assuntos ? `${assuntos.disciplinas.nome} · ${assuntos.nome}` : "",
    assuntoStatus: meu.get(a.assunto_id)?.status ?? "nao_iniciado",
    assuntoDificuldade: meu.get(a.assunto_id)?.dificuldade ?? null,
  }));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Minha semana</h1>
          <p className="text-salvia">
            {numero <= SEMANAS && <strong>Semana {numero} de {SEMANAS} · </strong>}
            {formatarDia(semana)} a {formatarDia(somarDias(semana, 6))} · sábado é revisão, domingo é descanso
          </p>
        </div>
        <nav className="flex gap-2">
          {numero > 1 && (
            <Link href={`/semana?semana=${somarDias(semana, -7)}`} className="botao-claro">← Anterior</Link>
          )}
          {semana !== atual && <Link href="/semana" className="botao-claro">Hoje</Link>}
          <Link href={`/semana?semana=${somarDias(semana, 7)}`} className="botao-claro">Próxima →</Link>
        </nav>
      </div>
      <Quadro key={semana} semana={semana} dias={diasDoCiclo(semana)} atividades={cartoes} />
    </>
  );
}
