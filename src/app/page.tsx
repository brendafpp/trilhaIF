import { redirect } from "next/navigation";
import { INICIO, perfilAtual } from "@/lib/auth";

export default async function Raiz() {
  const perfil = await perfilAtual();
  redirect(perfil ? INICIO[perfil.papel] : "/entrar");
}
