import { FormularioConta } from "../FormularioConta";

export const metadata = { title: "Criar conta" };

export default function Pagina() {
  return <FormularioConta modo="cadastrar" />;
}
