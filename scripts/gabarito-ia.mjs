// Envia para o Supabase os gabaritos gerados por IA (scripts/gabarito_ia/<prova>.txt)
// e as imagens que faltavam no banco original (scripts/imagens_extras).
// Uso: npm run gabarito-ia          (precisa da migração 006)
//      node scripts/gabarito-ia.mjs --conferir   (só valida os arquivos)
// Pode rodar de novo: gabarito oficial ou revisado por uma pessoa nunca é sobrescrito.
// Linha dos arquivos: numero|LETRA|explicação  ("?" depois da letra = confiança baixa)
import { createClient } from "@supabase/supabase-js";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PASTA_BANCO } from "./dados.mjs";

const banco = JSON.parse(readFileSync(join(PASTA_BANCO, "banco_completo.json"), "utf8"));
const alternativas = new Map(banco.alternativas.map((a) => [`${a.questao_id}|${a.letra}`, a.id]));

const gabaritos = new Map();
const erros = [];
for (const arquivo of readdirSync("scripts/gabarito_ia")) {
  const prova = arquivo.replace(/\.txt$/, "");
  for (const linha of readFileSync(join("scripts/gabarito_ia", arquivo), "utf8").split(/\r?\n/)) {
    if (!linha.trim()) continue;
    const m = linha.match(/^(\d+)\|([A-E])(\?)?\|(.+)$/);
    const qid = m && `${prova}_q${m[1].padStart(2, "0")}`;
    if (!m) erros.push(`${arquivo}: linha inválida: ${linha}`);
    else if (!alternativas.has(`${qid}|${m[2]}`)) erros.push(`${qid}: não existe alternativa ${m[2]}`);
    else if (gabaritos.has(qid)) erros.push(`${qid}: repetida`);
    else gabaritos.set(qid, { letra: m[2], baixa: Boolean(m[3]), explicacao: m[4].trim() });
  }
}
const oficiais = new Set(banco.gabaritos.filter((g) => g.alternativa_correta).map((g) => g.questao_id));
for (const q of banco.questoes)
  if (!oficiais.has(q.id) && !gabaritos.has(q.id)) erros.push(`${q.id}: sem gabarito`);
if (erros.length) {
  console.error(erros.join("\n"));
  process.exit(1);
}
const baixas = [...gabaritos.values()].filter((g) => g.baixa).length;
console.log(`${gabaritos.size} gabaritos conferidos (${baixas} com confiança baixa).`);

// Nome do arquivo: prova_<edição>_questao_<n>.ext ou prova_<edição>_texto_<n>.ext
const extras = readdirSync("scripts/imagens_extras").map((nome) => {
  const [, edicao, alvo, numero, ext] = nome.match(/^prova_(.+)_(questao|texto)_(\d+)\.(png|jpg)$/);
  const prova = `ifpe_${edicao}`;
  const lista = alvo === "questao" ? banco.questoes : banco.textos_base;
  const id = `${prova}_${alvo === "questao" ? "q" : "t"}${numero.padStart(2, "0")}`;
  if (!lista.some((x) => x.id === id)) throw new Error(`${nome}: ${id} não existe no banco`);
  return {
    origem: join("scripts/imagens_extras", nome),
    contentType: ext === "png" ? "image/png" : "image/jpeg",
    linha: {
      id: `${id}_extra`,
      prova_id: prova,
      questao_id: alvo === "questao" ? id : null,
      texto_base_id: alvo === "texto" ? id : null,
      arquivo: `imagens/${edicao}/${nome}`,
      ordem: 1,
      tipo: "figura",
      origem: "recuperada do PDF",
      status: "ok",
    },
  };
});

if (process.argv.includes("--conferir")) process.exit(0);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SECRET_KEY;
if (!url || !chave) {
  console.error("Preencha NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY no arquivo .env.local");
  process.exit(1);
}
const supabase = createClient(url, chave, { auth: { persistSession: false } });
const ok = ({ error }, onde) => {
  if (error) throw new Error(`${onde}: ${error.message}`);
};

ok(await supabase.from("gabaritos").select("explicacao").limit(1), "Rode antes a migração 006");

let enviados = 0;
const todos = [...gabaritos];
for (let i = 0; i < todos.length; i += 8) {
  await Promise.all(
    todos.slice(i, i + 8).map(async ([qid, g]) => {
      const resposta = await supabase
        .from("gabaritos")
        .update({
          status: "ia",
          alternativa_correta: g.letra,
          alternativa_id: alternativas.get(`${qid}|${g.letra}`),
          explicacao: g.explicacao,
          fonte: "Gerado por IA",
          observacao: g.baixa ? "confiança baixa" : null,
        })
        .eq("questao_id", qid)
        .in("status", ["pendente_conferencia", "ia"])
        .select("questao_id");
      ok(resposta, qid);
      enviados += resposta.data.length;
    }),
  );
}
console.log(`✓ gabaritos gravados: ${enviados}`);

for (const { origem, contentType, linha } of extras) {
  ok(await supabase.storage.from("banco").upload(linha.arquivo, readFileSync(origem), { contentType, upsert: true }), linha.arquivo);
  ok(await supabase.from("imagens").upsert(linha), linha.id);
  const marca = linha.questao_id
    ? supabase.from("questoes").update({ tem_imagem: true, tem_imagem_propria: true }).eq("id", linha.questao_id)
    : supabase.from("questoes").update({ tem_imagem: true, tem_imagem_no_texto_base: true }).in(
        "id",
        banco.questoes.filter((q) => q.textos_base_ids.includes(linha.texto_base_id)).map((q) => q.id),
      );
  ok(await marca, linha.id);
}
console.log(`✓ imagens recuperadas: ${extras.length}`);
