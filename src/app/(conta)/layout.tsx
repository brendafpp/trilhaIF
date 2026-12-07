import { Marca } from "@/components/Marca";

export default function LayoutConta({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-6 px-4 py-10">
      <div className="text-center">
        <Marca />
        <p className="text-sm text-salvia">Sua jornada. Seu ritmo. Sua conquista.</p>
      </div>
      {children}
    </main>
  );
}
