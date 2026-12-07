import Link from "next/link";
import { exigirPapel } from "@/lib/auth";
import { dataLocal, formatarDia } from "@/lib/datas";
import { pct, type Nota } from "@/lib/simulados";
import { criarCliente } from "@/lib/supabase/server";

export const metadata = { title: "Provas anteriores" };

export default async function Provas() {
  const supabase = await criarCliente();
  const { data: provas, error } = await supabase
    .from("provas")
    .select("id, edicao, titulo, modalidade, arquivo_origem, total_questoes_extraidas, prova_completa")
    .order("edicao", { ascending: false });
  if (error) throw new Error(error.message);

  const perfil = await exigirPapel("estudante");
  const notas = await supabase.rpc("notas_simulados", { p_estudante: perfil.id });
  if (notas.error) throw new Error(notas.error.message);
  // vem do mais novo para o mais antigo: o primeiro de cada prova é a última tentativa
  const ultima = new Map<string, Nota>();
  for (const n of notas.data as Nota[]) if (!ultima.has(n.prova_id)) ultima.set(n.prova_id, n);

  const { data: pdfs } = await supabase.storage
    .from("banco")
    .createSignedUrls(provas.map((p) => `pdf/${p.arquivo_origem}`), 60 * 60);
  const url = new Map(pdfs?.filter((x) => x.signedUrl).map((x) => [x.path, x.signedUrl]));

  return (
    <>
      <div>
        <h1 className="text-3xl font-bold">Provas anteriores</h1>
        <p className="text-salvia">Cada prova é um simulado: tempo contando e correção só no final.</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {provas.map((p) => (
          <li key={p.id} className="cartao flex flex-col gap-3">
            <div>
              <h2 className="text-xl font-bold">IFPE {p.edicao}</h2>
              <p className="text-sm text-navy/70">{p.modalidade}</p>
              <p className="text-sm">{p.total_questoes_extraidas} questões</p>
              {!p.prova_completa && <span className="selo bg-areia/50">Parcial: só Matemática</span>}
            </div>
            <div className="mt-auto flex flex-wrap gap-2">
              <Link href={`/provas/${p.id}`} className="botao">Fazer simulado</Link>
              {ultima.has(p.id) && (
                <Link href={`/provas/resultado/${ultima.get(p.id)!.id}`} className="botao-claro">
                  {pct(ultima.get(p.id)!)}% em {formatarDia(dataLocal(ultima.get(p.id)!.criado_em))}
                </Link>
              )}
              {url.has(`pdf/${p.arquivo_origem}`) && (
                <a href={url.get(`pdf/${p.arquivo_origem}`)!} target="_blank" rel="noreferrer" className="botao-claro">
                  PDF
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
