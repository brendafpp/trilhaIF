import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";

const titulo = Bricolage_Grotesque({ variable: "--font-titulo", subsets: ["latin"] });
const corpo = Figtree({ variable: "--font-corpo", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Trilha IF", template: "%s · Trilha IF" },
  description: "Sua jornada. Seu ritmo. Sua conquista. Preparação para o IFPE.",
};

export const viewport: Viewport = { themeColor: "#172d43" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${corpo.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
