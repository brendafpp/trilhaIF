import { Marca } from "@/components/Marca";

export const metadata = { title: "Configuração" };

export default function Configurar() {
  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-16">
      <Marca />
      <div className="cartao space-y-3">
        <h1 className="text-2xl font-bold">Falta ligar o banco de dados</h1>
        <p>
          Crie o arquivo <code>.env.local</code> a partir de <code>.env.example</code> com os dados do
          seu projeto Supabase e reinicie o servidor.
        </p>
        <p className="text-sm text-salvia">O passo a passo está no README.md.</p>
      </div>
    </main>
  );
}
