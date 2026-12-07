// Aplica as migrações num Postgres embutido, importa o banco real e testa as regras de acesso.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { montarTabelas, PASTA_BANCO } from "./dados.mjs";

const db = new PGlite();

// Imitação mínima do que o Supabase já fornece
await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean);
  create table storage.objects (bucket_id text, name text);
  grant usage on schema public, auth to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated;
`);

for (const f of readdirSync("supabase/migrations").sort()) {
  await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  console.log("ok  migração", f);
}

const banco = JSON.parse(readFileSync(`${PASTA_BANCO}/banco_completo.json`, "utf8"));
for (const { tabela, linhas } of montarTabelas(banco)) {
  if (!linhas.length) continue;
  const cols = Object.keys(linhas[0]).join(",");
  await db.query(
    `insert into public.${tabela} (${cols}) select ${cols} from jsonb_populate_recordset(null::public.${tabela}, $1::text::jsonb)`,
    [JSON.stringify(linhas)],
  );
  console.log("ok  importou", tabela, linhas.length);
}

const [ana, bia, pai, adm] = [1, 2, 3, 4].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
for (const [id, nome, papel] of [[ana, "Ana", "admin"], [bia, "Bia", "estudante"], [pai, "Pai", "responsavel"], [adm, "Adm", "estudante"]])
  await db.query("insert into auth.users values ($1, $2::text::jsonb)", [id, JSON.stringify({ nome, papel })]);
await db.query("update public.perfis set papel = 'admin' where id = $1", [adm]);

async function como(uid) {
  await db.exec("reset role");
  await db.query("select set_config('test.uid', $1, false)", [uid]);
  await db.exec("set role authenticated");
}
const um = async (sql, p) => (await db.query(sql, p)).rows[0];
const n = async (sql, p) => Number((await um(`select count(*) as n from (${sql}) x`, p)).n);
const falha = (sql, p) => assert.rejects(() => db.query(sql, p));
const teste = async (nome, fn) => { await fn(); console.log("ok ", nome); };

const q = "ifpe_2008_q01";

await teste("cadastro nunca cria admin", async () => {
  await como(ana);
  assert.equal((await um("select papel from public.perfis where id = $1", [ana])).papel, "estudante");
});
await teste("estudante não promove a si mesmo", async () => {
  await falha("update public.perfis set papel = 'admin' where id = $1", [ana]);
  await falha("select public.definir_papel($1, 'admin')", [bia]);
});
await teste("estudante não lê nem escreve gabarito, nem insere resposta direto", async () => {
  assert.equal(await n("select * from public.gabaritos"), 0);
  const r = await db.query("update public.gabaritos set status = 'anulada' returning id");
  assert.equal(r.rows.length, 0);
  await falha("insert into public.respostas (estudante_id, questao_id, letra, correta) values ($1, $2, 'A', true)", [ana, q]);
});
await teste("sem gabarito, a resposta fica sem correção", async () => {
  const r = await um("select * from public.responder_questao($1, 'B')", [q]);
  assert.deepEqual([r.situacao, r.correta, r.gabarito], ["pendente_conferencia", null, null]);
});
await teste("lançar gabarito recorrige e alimenta o caderno de erros", async () => {
  await como(adm);
  await db.query("update public.gabaritos set status = 'oficial', alternativa_correta = 'A' where questao_id = $1", [q]);
  await como(ana);
  assert.equal((await um("select correta from public.respostas")).correta, false);
  assert.equal(await n("select * from public.caderno_erros"), 1);
  assert.equal((await um("select * from public.gabarito_dos_erros()")).alternativa_correta, "A");
  await como(bia);
  assert.equal(await n("select * from public.gabarito_dos_erros()"), 0);
  await como(ana);
});
await teste("corrigir o gabarito remove o erro indevido", async () => {
  await como(adm);
  await db.query("update public.gabaritos set alternativa_correta = 'B' where questao_id = $1", [q]);
  await como(ana);
  assert.equal((await um("select correta from public.respostas")).correta, true);
  assert.equal(await n("select * from public.caderno_erros"), 0);
});
await teste("um estudante não vê nem altera dados de outro", async () => {
  await db.query("insert into public.atividades (semana, dia, titulo) values ('2026-12-07', 1, 'Frações')");
  await como(bia);
  assert.equal(await n("select * from public.atividades"), 0);
  assert.equal(await n("select * from public.respostas"), 0);
  assert.equal(await n("select * from public.perfis"), 1);
  await falha("insert into public.atividades (estudante_id, semana, dia, titulo) values ($1, '2026-12-07', 1, 'x')", [ana]);
});
await teste("gabarito da IA corrige, avisa e o responsável pode trocar", async () => {
  const q2 = "ifpe_2008_q02";
  await db.exec("reset role");
  await db.query("update public.gabaritos set status = 'ia', alternativa_correta = 'C', explicacao = 'teste' where questao_id = $1", [q2]);
  await como(bia);
  const r = await um("select * from public.responder_questao($1, 'D')", [q2]);
  assert.deepEqual([r.situacao, r.correta, r.gabarito, r.explicacao], ["ia", false, "C", "teste"]);
  const { codigo_vinculo } = await um("select codigo_vinculo from public.perfis where id = $1", [bia]);
  await falha("select public.corrigir_gabarito($1, 'D')", [q2]); // estudante não corrige
  await db.exec("reset role");
  await db.query("delete from public.vinculos");
  await como(pai);
  await falha("select public.corrigir_gabarito($1, 'D')", [q2]); // sem vínculo
  await db.query("select public.vincular_estudante($1)", [codigo_vinculo]);
  assert.equal(await n("select * from public.gabaritos_para_revisar()"), 1);
  await db.query("select public.corrigir_gabarito($1, 'D')", [q2]);
  await falha("select public.corrigir_gabarito($1, 'A')", [q]); // não respondida pelo vinculado
  await como(bia);
  assert.equal((await um("select correta from public.respostas where questao_id = $1", [q2])).correta, true);
  await db.exec("reset role");
  await db.query("delete from public.vinculos");
  await como(ana);
});
await teste("cartão sem dia fica na semana; concluir atualiza o assunto", async () => {
  await como(ana);
  await db.query("insert into public.atividades (semana, titulo, assunto_id, plano_ordem) values ('2026-12-14', 'a', 'matematica__algebra', 0), ('2026-12-14', 'b', 'matematica__algebra', 1)");
  const status = async () => (await um("select status from public.progresso_assuntos where assunto_id = 'matematica__algebra'")).status;
  await db.query("update public.atividades set status = 'concluido' where plano_ordem = 0");
  assert.equal(await status(), "estudando");
  await db.query("update public.atividades set status = 'concluido' where plano_ordem = 1");
  assert.equal(await status(), "concluido");
  await falha("insert into public.atividades (semana, titulo, plano_ordem) values ('2026-12-14', 'c', 0)");
  await db.query("update public.perfis set plano_inicio = '2026-12-07' where id = $1", [ana]);
  await db.query("delete from public.atividades where plano_ordem is not null");
});
await teste("semana do plano pode começar em qualquer dia, e os indicadores a seguem", async () => {
  await db.query("update public.perfis set plano_inicio = (now() at time zone 'America/Recife')::date - 9 where id = $1", [ana]);
  await db.query("insert into public.atividades (semana, titulo, plano_ordem) values ((now() at time zone 'America/Recife')::date - 2, 'd', 5)");
  const ind = (await um("select public.indicadores($1) as i", [ana])).i;
  assert.equal(ind.semana.atividades, 1);
  await db.query("delete from public.atividades where plano_ordem = 5");
});
await teste("domingo não aceita atividade", async () => {
  await falha("insert into public.atividades (semana, dia, titulo) values ('2026-12-07', 7, 'x')");
});
await teste("simulado: corrige só na entrega, alimenta o caderno e é privado", async () => {
  await como(adm);
  await db.query("update public.gabaritos set status = 'ia', alternativa_correta = 'A' where questao_id like 'ifpe_2012%'");
  await como(bia);
  const { rows } = await db.query("select id from public.questoes where prova_id = (select min(id) from public.provas where id like 'ifpe_2012%') order by ordem");
  const marcadas = { [rows[0].id]: "A", [rows[1].id]: "B", ifpe_2008_q01: "A", [rows[2].id]: "Z" };
  const antes = {
    respostas: await n("select * from public.respostas"),
    erros: await n("select * from public.caderno_erros"),
    sessoes: await n("select * from public.sessoes_estudo"),
  };
  await falha("select public.finalizar_simulado((select min(id) from public.provas where id like 'ifpe_2012%'), '{}'::jsonb, 100)");
  const { id } = await um("select public.finalizar_simulado((select min(id) from public.provas where id like 'ifpe_2012%'), $1::text::jsonb, 120) as id", [JSON.stringify(marcadas)]);
  const nota = await um("select * from public.notas_simulados($1)", [bia]);
  assert.deepEqual([nota.acertos, nota.total], [1, rows.length]);
  assert.equal(await n("select * from public.respostas"), antes.respostas + 2);
  assert.ok((await n("select * from public.caderno_erros")) >= Math.max(antes.erros, 1));
  assert.equal(await n("select * from public.sessoes_estudo"), antes.sessoes + 1);
  assert.equal(await n("select * from public.correcao_simulado($1)", [id]), rows.length);
  await falha("insert into public.simulados (estudante_id, prova_id, segundos, respostas) values ($1, (select min(id) from public.provas where id like 'ifpe_2012%'), 1, '{}')", [bia]);
  await db.query("insert into public.anotacoes (assunto_id, texto) values ('matematica__algebra', 'x')");
  await db.query("insert into public.revisoes_feitas (referencia, intervalo) values ('a:1', 7)");
  await como(ana);
  assert.equal(await n("select * from public.notas_simulados($1)", [bia]), 0);
  assert.equal(await n("select * from public.correcao_simulado($1)", [id]), 0);
  assert.equal(await n("select * from public.anotacoes"), 0);
  assert.equal(await n("select * from public.revisoes_feitas"), 0);
});
await teste("chamado: cada um vê o seu e só o admin responde", async () => {
  await como(bia);
  await db.query("insert into public.chamados (tipo, titulo, descricao) values ('erro', 'Não abre', 'detalhe')");
  await falha("insert into public.chamados (tipo, titulo, descricao, status) values ('erro', 'abc', 'x', 'resolvido')");
  const r = await db.query("update public.chamados set resposta = 'eu mesma' returning id");
  assert.equal(r.rows.length, 0);
  await como(ana);
  assert.equal(await n("select * from public.chamados"), 0);
  await como(adm);
  await db.query("update public.chamados set status = 'resolvido', resposta = 'ok'");
  await como(bia);
  assert.equal((await um("select resposta from public.chamados")).resposta, "ok");
});
await teste("responsável só vê quem vinculou, e só lê", async () => {
  await como(ana);
  const { codigo_vinculo } = await um("select codigo_vinculo from public.perfis where id = $1", [ana]);
  await como(pai);
  assert.equal(await n("select * from public.atividades"), 0);
  await db.query("select public.vincular_estudante($1)", [codigo_vinculo]);
  assert.equal(await n("select * from public.atividades"), 1);
  const r = await db.query("update public.atividades set titulo = 'x' returning id");
  assert.equal(r.rows.length, 0);
  const ind = (await um("select public.indicadores($1) as i", [ana])).i;
  assert.equal(ind.respondidas, 1);
  assert.equal(ind.acertos, 1);
  assert.equal(await n("select * from public.caderno_erros"), 0);
});
await teste("sorteio respeita filtros e prioridades são calculadas", async () => {
  await como(ana);
  assert.equal(await n("select * from public.sortear_questoes('matematica', p_limite => 5)"), 5);
  assert.equal(await n("select * from public.sortear_questoes(p_situacao => 'erradas')"), 0);
  const p = await db.query("select prioridade, count(*)::int as n from public.assuntos_estatisticas group by 1");
  console.log("    prioridades:", p.rows.map((x) => `${x.prioridade}=${x.n}`).join(" "));
});

console.log("\nTudo certo.");
