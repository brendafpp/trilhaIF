// Envia o banco de questões, as imagens e os PDFs para o Supabase.
// Uso: npm run importar -- "C:/caminho/da/pasta/com/os/PDFs"
// Pode rodar de novo: gabaritos já lançados não são sobrescritos.
import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { montarTabelas, PASTA_BANCO } from "./dados.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SECRET_KEY;
if (!url || !chave) {
  console.error("Preencha NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY no arquivo .env.local");
  process.exit(1);
}
const supabase = createClient(url, chave, { auth: { persistSession: false } });
const banco = JSON.parse(readFileSync(join(PASTA_BANCO, "banco_completo.json"), "utf8"));

for (const { tabela, linhas } of montarTabelas(banco)) {
  for (let i = 0; i < linhas.length; i += 500) {
    const { error } = await supabase
      .from(tabela)
      .upsert(linhas.slice(i, i + 500), { ignoreDuplicates: tabela === "gabaritos" });
    if (error) throw new Error(`${tabela}: ${error.message}`);
  }
  console.log(`✓ ${tabela}: ${linhas.length}`);
}

const falhas = [];
async function enviar(destino, origem, contentType) {
  const { error } = await supabase.storage
    .from("banco")
    .upload(destino, readFileSync(origem), { contentType, upsert: true });
  if (error) falhas.push(`${destino}: ${error.message}`);
}

const imagens = [...new Set(banco.imagens.map((i) => i.arquivo))];
for (let i = 0; i < imagens.length; i += 8) {
  await Promise.all(imagens.slice(i, i + 8).map((a) => enviar(a, join(PASTA_BANCO, a), "image/png")));
  process.stdout.write(`\r  imagens: ${Math.min(i + 8, imagens.length)}/${imagens.length}`);
}
console.log("");

const pastaPdf = process.argv[2];
if (!pastaPdf) console.log("PDFs não enviados (informe a pasta como argumento).");
else {
  for (const p of banco.provas) {
    const origem = join(pastaPdf, p.arquivo_origem);
    if (existsSync(origem)) await enviar(`pdf/${p.arquivo_origem}`, origem, "application/pdf");
    else falhas.push(`PDF não encontrado: ${origem}`);
  }
  console.log("✓ PDFs processados");
}

if (falhas.length) {
  console.error(`\n${falhas.length} falha(s):\n${falhas.join("\n")}`);
  process.exit(1);
}
console.log("Importação concluída.");
