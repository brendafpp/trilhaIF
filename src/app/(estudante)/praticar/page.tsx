import { criarCliente } from "@/lib/supabase/server";

export const metadata = { title: "Praticar" };

export default async function Praticar() {
  const supabase = await criarCliente();
  const [disciplinas, assuntos, provas] = await Promise.all([
    supabase.from("disciplinas").select("id, nome").order("nome"),
    supabase.from("assuntos").select("id, nome, disciplina_id").order("nome"),
    supabase.from("provas").select("ano").order("ano", { ascending: false }),
  ]);
  if (disciplinas.error || assuntos.error || provas.error) throw new Error("Falha ao carregar filtros");
  const anos = [...new Set(provas.data.map((p) => p.ano))];

  return (
    <>
      <div>
        <h1 className="text-3xl font-bold">Praticar</h1>
        <p className="text-salvia">Monte um treino com questões das provas anteriores.</p>
      </div>
      <form action="/praticar/quiz" className="cartao grid max-w-2xl gap-4 sm:grid-cols-2">
        <label>
          <span className="rotulo">Disciplina</span>
          <select name="disciplina" className="campo">
            <option value="">Todas</option>
            {disciplinas.data.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
          </select>
        </label>
        <label>
          <span className="rotulo">Assunto</span>
          <select name="assunto" className="campo">
            <option value="">Todos</option>
            {disciplinas.data.map((d) => (
              <optgroup key={d.id} label={d.nome}>
                {assuntos.data.filter((a) => a.disciplina_id === d.id).map((a) => (
                  <option key={a.id} value={a.id}>{a.nome}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          <span className="rotulo">Ano</span>
          <select name="ano" className="campo">
            <option value="">Todos</option>
            {anos.map((a) => <option key={a}>{a}</option>)}
          </select>
        </label>
        <label>
          <span className="rotulo">Dificuldade</span>
          <select name="dificuldade" className="campo">
            <option value="">Todas</option>
            <option value="fácil">Fácil</option>
            <option value="médio">Média</option>
            <option value="difícil">Difícil</option>
          </select>
        </label>
        <label>
          <span className="rotulo">Meu desempenho</span>
          <select name="situacao" className="campo">
            <option value="">Todas as questões</option>
            <option value="ineditas">Ainda não respondidas</option>
            <option value="erradas">Que já errei</option>
          </select>
        </label>
        <label>
          <span className="rotulo">Quantidade</span>
          <select name="quantidade" defaultValue="10" className="campo">
            <option>5</option>
            <option>10</option>
            <option>20</option>
            <option>30</option>
          </select>
        </label>
        <button className="botao sm:col-span-2">Começar</button>
      </form>
    </>
  );
}
