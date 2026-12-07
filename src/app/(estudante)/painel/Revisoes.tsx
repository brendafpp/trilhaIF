import Link from "next/link";
import { dataLocal, hoje, somarDias } from "@/lib/datas";
import { revisoesDeHoje, type Origem } from "@/lib/revisoes";
import { criarCliente } from "@/lib/supabase/server";
import { marcarRevisao } from "./acoes";

type Estudo = { id: string; titulo: string; assunto_id: string | null; concluido_em: string; assuntos: { nome: string } | null };
type Erro = {
  questao_id: string;
  atualizado_em: string;
  questoes: { numero_original: number; assuntos: { nome: string }; provas: { edicao: string } };
};

/** O que foi estudado ou errado volta aqui 1, 7 e 30 dias depois. */
export async function Revisoes({ estudanteId }: { estudanteId: string }) {
  const supabase = await criarCliente();
  const desde = somarDias(hoje(), -60);
  const [estudos, erros, feitas] = await Promise.all([
    supabase
      .from("atividades")
      .select("id, titulo, assunto_id, concluido_em, assuntos(nome)")
      .eq("estudante_id", estudanteId)
      .eq("tipo", "estudo")
      .eq("status", "concluido")
      .gte("concluido_em", desde),
    supabase
      .from("caderno_erros")
      .select("questao_id, atualizado_em, questoes(numero_original, assuntos(nome), provas(edicao))")
      .eq("estudante_id", estudanteId)
      .gte("atualizado_em", desde),
    supabase.from("revisoes_feitas").select("referencia, intervalo").gte("feita_em", desde),
  ]);
  if (estudos.error || erros.error || feitas.error) throw new Error("Falha ao carregar as revisões");

  // a data entra na chave: errar ou estudar de novo reinicia o ciclo
  const origens: Origem[] = [
    ...(estudos.data as unknown as Estudo[]).map((e) => {
      const data = dataLocal(e.concluido_em);
      return {
        chave: `a:${e.id}:${data}`,
        data,
        titulo: e.titulo,
        detalhe: e.assuntos?.nome ?? "Conteúdo estudado",
        link: e.assunto_id ? `/praticar/quiz?assunto=${e.assunto_id}&quantidade=5` : "/semana",
      };
    }),
    ...(erros.data as unknown as Erro[]).map((e) => {
      const data = dataLocal(e.atualizado_em);
      return {
        chave: `e:${e.questao_id}:${data}`,
        data,
        titulo: `Questão errada: ${e.questoes.assuntos.nome}`,
        detalhe: `IFPE ${e.questoes.provas.edicao}, questão ${e.questoes.numero_original}`,
        link: "/erros",
      };
    }),
  ];
  const marcadas = new Set(feitas.data.map((f) => `${f.referencia}|${f.intervalo}`));
  const pendentes = revisoesDeHoje(origens, marcadas, hoje());

  return (
    <section className="cartao space-y-3">
      <h2 className="text-lg font-bold">
        Revisões de hoje <span className="selo">{pendentes.length}</span>
      </h2>
      {pendentes.length === 0 && (
        <p className="text-sm text-navy/60">
          Nada para revisar agora. O que você concluir ou errar volta aqui depois de 1, 7 e 30 dias.
        </p>
      )}
      <ul className="divide-y divide-navy/10">
        {pendentes.slice(0, 8).map((r) => (
          <li key={r.chave} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <div>
              <p className="text-sm font-semibold">{r.titulo}</p>
              <p className="text-xs text-salvia">
                {r.detalhe} · revisão de {r.intervalo} {r.intervalo === 1 ? "dia" : "dias"}
              </p>
            </div>
            <div className="flex gap-2">
              <Link href={r.link} className="botao-claro">Revisar</Link>
              <form action={marcarRevisao}>
                <input type="hidden" name="referencia" value={r.chave} />
                <input type="hidden" name="intervalo" value={r.intervalo} />
                <button className="botao-claro">Feito ✓</button>
              </form>
            </div>
          </li>
        ))}
      </ul>
      {pendentes.length > 8 && <p className="text-xs text-navy/60">E mais {pendentes.length - 8} depois destas.</p>}
    </section>
  );
}
