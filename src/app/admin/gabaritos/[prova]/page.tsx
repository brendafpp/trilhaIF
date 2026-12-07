import { notFound } from "next/navigation";
import { exigirPapel } from "@/lib/auth";
import { criarCliente } from "@/lib/supabase/server";
import { Formulario } from "./Formulario";

export const metadata = { title: "Lançar gabarito" };

type Linha = {
  id: string;
  numero_original: number;
  gabaritos: { status: string; alternativa_correta: string | null; fonte: string | null } | null;
};

export default async function Pagina({ params }: PageProps<"/admin/gabaritos/[prova]">) {
  await exigirPapel("admin");
  const { prova } = await params;
  const supabase = await criarCliente();
  const [dados, questoes] = await Promise.all([
    supabase.from("provas").select("edicao, arquivo_origem").eq("id", prova).maybeSingle(),
    supabase
      .from("questoes")
      .select("id, numero_original, gabaritos(status, alternativa_correta, fonte)")
      .eq("prova_id", prova)
      .order("ordem"),
  ]);
  if (dados.error || questoes.error) throw new Error("Falha ao carregar a prova");
  if (!dados.data) notFound();
  const { data: pdf } = await supabase.storage.from("banco").createSignedUrl(`pdf/${dados.data.arquivo_origem}`, 3600);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Gabarito IFPE {dados.data.edicao}</h1>
        {pdf && <a href={pdf.signedUrl} target="_blank" rel="noreferrer" className="botao-claro">Abrir PDF</a>}
      </div>
      <Formulario
        key={prova}
        linhas={(questoes.data as unknown as Linha[]).map((q) => ({
          questao: q.id,
          numero: q.numero_original,
          valor: q.gabaritos?.status === "anulada" ? "X" : (q.gabaritos?.alternativa_correta ?? ""),
          situacao: q.gabaritos?.status ?? "pendente_conferencia",
          fonte: q.gabaritos?.fonte ?? null,
        }))}
      />
    </>
  );
}
