import Image from "next/image";

export function Marca({ clara = false }: { clara?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-bold ${clara ? "text-creme" : "text-navy"}`}>
      <Image src="/logo.svg" alt="" width={32} height={32} />
      <span>
        Trilha <span className="text-coral">IF</span>
      </span>
    </span>
  );
}
