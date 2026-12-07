import { CronometroFlutuante } from "@/components/CronometroFlutuante";
import { Navegacao } from "@/components/Navegacao";
import { exigirPapel } from "@/lib/auth";
import { MENUS } from "@/lib/menus";

export default async function LayoutEstudante({ children }: { children: React.ReactNode }) {
  const perfil = await exigirPapel("estudante");
  return (
    <>
      <Navegacao
        nome={perfil.nome}
        itens={MENUS.estudante}
      />
      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 pb-32">{children}</main>
      <CronometroFlutuante usuario={perfil.id} />
    </>
  );
}
