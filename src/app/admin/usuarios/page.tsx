import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirPapel } from "@/lib/auth";
import { criarCliente } from "@/lib/supabase/server";

export const metadata = { title: "Usuários" };

async function alterarPapel(form: FormData) {
  "use server";
  await exigirPapel("admin");
  const supabase = await criarCliente();
  const { error } = await supabase.rpc("definir_papel", {
    p_usuario: String(form.get("usuario")),
    p_papel: String(form.get("papel")),
  });
  if (error) redirect("/admin/usuarios?falha=1");
  revalidatePath("/admin/usuarios");
  redirect("/admin/usuarios");
}

export default async function Usuarios({ searchParams }: PageProps<"/admin/usuarios">) {
  const eu = await exigirPapel("admin");
  const { falha } = await searchParams;
  const supabase = await criarCliente();
  const { data, error } = await supabase.from("perfis").select("id, nome, papel").order("nome").limit(500);
  if (error) throw new Error(error.message);

  return (
    <>
      <h1 className="text-3xl font-bold">Usuários</h1>
      {falha && <p role="alert" className="rounded-xl bg-coral/25 p-3 text-sm">Não foi possível alterar o papel.</p>}
      <ul className="cartao divide-y divide-navy/10">
        {data.map((u) => (
          <li key={u.id} className="py-2">
            <form action={alterarPapel} className="flex flex-wrap items-center gap-3">
              <span className="grow font-semibold">{u.nome}</span>
              <input type="hidden" name="usuario" value={u.id} />
              <select key={u.papel} name="papel" defaultValue={u.papel} disabled={u.id === eu.id} aria-label={`Papel de ${u.nome}`} className="campo !w-auto">
                <option value="estudante">Estudante</option>
                <option value="responsavel">Responsável</option>
                <option value="admin">Administrador</option>
              </select>
              <button disabled={u.id === eu.id} className="botao-claro">Salvar</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
