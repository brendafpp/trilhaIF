/* eslint-disable @next/next/no-img-element -- URLs temporárias do Storage */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Navegacao } from "@/components/Navegacao";
import { TextoRico } from "@/components/TextoRico";
import { exigirPapel } from "@/lib/auth";
import { carregarQuestoes } from "@/lib/questoes";
import { MENUS } from "@/lib/menus";
import { criarCliente } from "@/lib/supabase/server";

export const metadata = { title: "Conferir gabaritos" };

type Pendente = {
  questao_id: string;
  alternativa_correta: string;
  explicacao: string | null;
  situacao: "ia" | "revisado";
  baixa_confianca: boolean;
  estudante: string;
  marcada: string;
};

async function corrigir(form: FormData) {
  "use server";
  await exigirPapel("responsavel");
  const supabase = await criarCliente();
  const { error } = await supabase.rpc("corrigir_gabarito", {
    p_questao: String(form.get("questao")),
    p_letra: String(form.get("letra")),
  });
  if (error) redirect("/responsavel/gabaritos?falha=1");
  revalidatePath("/responsavel/gabaritos");
  redirect("/responsavel/gabaritos");
}

export default async function Conferir({ searchParams }: PageProps<"/responsavel/gabaritos">) {
  const perfil = await exigirPapel("responsavel");
  const { falha } = await searchParams;
  const supabase = await criarCliente();
  const { data, error } = await supabase.rpc("gabaritos_para_revisar");
  if (error) throw new Error(error.message);

  // primeiro o que a IA marcou como duvidoso, depois o que o estudante "errou"
  const nota = (p: Pendente) => (p.baixa_confianca ? 2 : 0) + (p.marcada !== p.alternativa_correta ? 1 : 0);
  const todas = data as Pendente[];
  const lista = todas
    .filter((p) => p.situacao === "ia")
    .sort((a, b) => nota(b) - nota(a))
    .slice(0, 20);
  const questoes = new Map((await carregarQuestoes(lista.map((p) => p.questao_id))).map((q) => [q.id, q]));

  return (
    <>
      <Navegacao nome={perfil.nome} itens={MENUS.responsavel} />
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-6">
        <div>
          <h1 className="text-3xl font-bold">Conferir gabaritos</h1>
          <p className="text-salvia">
            Questões que seus estudantes responderam e cujo gabarito foi gerado por IA. Confirme ou troque a
            resposta correta.
          </p>
        </div>
        {falha && <p role="alert" className="rounded-xl bg-coral/25 p-3 text-sm">Não foi possível salvar.</p>}
        {lista.length === 0 && <p className="cartao">Nada para conferir por enquanto.</p>}
        {lista.map((p) => {
          const q = questoes.get(p.questao_id);
          if (!q) return null;
          return (
            <article key={p.questao_id} className="cartao space-y-3">
              <div className="flex flex-wrap justify-between gap-2 text-xs font-semibold text-salvia">
                <span>{q.origem} · {q.assunto}</span>
                {p.baixa_confianca && <span className="selo bg-coral/25">IA em dúvida</span>}
              </div>
              {q.textos.map((t) => (
                <details key={t.id} className="rounded-xl bg-creme p-3 text-sm">
                  <summary className="cursor-pointer font-semibold">Texto de apoio</summary>
                  {t.conteudo && <TextoRico texto={t.conteudo} />}
                  {t.figuras.map((f) => <img key={f.url} src={f.url} alt={f.alt} className="max-w-full" />)}
                </details>
              ))}
              <p><TextoRico texto={q.enunciado} /></p>
              {q.figuras.map((f) => <img key={f.url} src={f.url} alt={f.alt} className="max-w-full" />)}
              <form action={corrigir} className="space-y-2">
                <input type="hidden" name="questao" value={p.questao_id} />
                {q.alternativas.map((a) => (
                  <label key={a.letra} className="flex gap-2 text-sm">
                    <input type="radio" name="letra" value={a.letra} defaultChecked={a.letra === p.alternativa_correta} />
                    <strong>{a.letra})</strong>
                    <TextoRico texto={a.texto} />
                  </label>
                ))}
                <p className="rounded-lg bg-areia/30 p-2 text-sm">
                  IA indicou <strong>{p.alternativa_correta}</strong>
                  {p.explicacao ? `: ${p.explicacao}` : ""}
                  <br />
                  {p.estudante} marcou <strong>{p.marcada}</strong>.
                </p>
                <button className="botao">Salvar resposta correta</button>
              </form>
            </article>
          );
        })}
      </main>
    </>
  );
}
