import { Navegacao } from "@/components/Navegacao";
import { exigirPapel } from "@/lib/auth";
import { MENUS } from "@/lib/menus";

export default async function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  const perfil = await exigirPapel("admin");
  return (
    <>
      <Navegacao
        nome={perfil.nome}
        itens={MENUS.admin}
      />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">{children}</main>
    </>
  );
}
