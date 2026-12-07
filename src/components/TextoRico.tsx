import { textoRico } from "@/lib/texto";

export function TextoRico({ texto, className = "" }: { texto: string; className?: string }) {
  return (
    <span
      className={`whitespace-pre-line ${className}`}
      dangerouslySetInnerHTML={{ __html: textoRico(texto) }}
    />
  );
}
