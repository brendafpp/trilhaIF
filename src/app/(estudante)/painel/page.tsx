import Link from "next/link";
import { Indicadores } from "@/components/Indicadores";
import { exigirPapel } from "@/lib/auth";
import { diaDaSemana, hoje } from "@/lib/datas";
import { Conquistas, Contagem, Meta } from "./Objetivos";
import { Revisoes } from "./Revisoes";

export const metadata = { title: "Painel" };

export default async function Painel() {
  const perfil = await exigirPapel("estudante");
  const dia = diaDaSemana(hoje());
  const mensagem =
    dia === 7
      ? "Domingo é dia de descansar. A trilha continua amanhã."
      : dia === 6
        ? "Sábado de revisão: retome o que você estudou nesta semana."
        : "Um passo por dia já é caminho andado.";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Olá, {perfil.nome.split(" ")[0]}!</h1>
          <p className="text-salvia">{mensagem}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/semana" className="botao-claro">Ver minha semana</Link>
          <Link href="/praticar" className="botao">Praticar agora</Link>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Contagem perfil={perfil} />
        <Meta perfil={perfil} />
      </div>
      <Revisoes estudanteId={perfil.id} />
      <Indicadores estudanteId={perfil.id} />
      <Conquistas estudanteId={perfil.id} />
      <p className="text-sm text-navy/60">
        Código para seu responsável acompanhar você: <strong>{perfil.codigo_vinculo}</strong>
      </p>
    </>
  );
}
