import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Trilha IF",
    short_name: "Trilha IF",
    description: "Preparação para o processo seletivo do IFPE",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f1e9",
    theme_color: "#172d43",
    icons: [
      { src: "/icone.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
