// Testes das regras de constância e da limpeza do texto das questões.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { calcularConstancia } from "../src/lib/constancia.ts";
import { montarPlano } from "../src/lib/plano.ts";
import { conquistas } from "../src/lib/conquistas.ts";
import { evolucao } from "../src/lib/relatorio.ts";
import { revisoesDeHoje } from "../src/lib/revisoes.ts";
import { textoRico } from "../src/lib/texto.ts";

// 2026-12-07 é segunda-feira
test("domingo não quebra a sequência", () => {
  const r = calcularConstancia(["2026-12-04", "2026-12-05", "2026-12-07"], "2026-12-07");
  assert.deepEqual(r, { atual: 3, recorde: 3 });
});

test("dia útil sem estudo quebra, e o recorde permanece", () => {
  const r = calcularConstancia(["2026-12-01", "2026-12-02", "2026-12-04"], "2026-12-04");
  assert.deepEqual(r, { atual: 1, recorde: 2 });
});

test("hoje ainda sem estudo não zera a sequência", () => {
  assert.equal(calcularConstancia(["2026-12-07"], "2026-12-08").atual, 1);
  assert.equal(calcularConstancia(["2026-12-07"], "2026-12-09").atual, 0);
});

test("plano: 52 semanas de 5, estudo antes da revisão, sem repetir na semana", () => {
  const b = JSON.parse(readFileSync("banco_trilha_if/banco_trilha_if/banco_completo.json", "utf8"));
  const topicos = b.subassuntos.map((s) => {
    const provas = new Set(b.questoes.filter((q) => q.assunto_id === s.assunto_id).map((q) => q.prova_id));
    return {
      id: s.id, nome: s.nome, assunto_id: s.assunto_id,
      questoes: b.questoes.filter((q) => q.subassunto_id === s.id).length,
      disciplina_id: b.assuntos.find((a) => a.id === s.assunto_id).disciplina_id,
      frequencia: Math.round((provas.size / b.provas.length) * 100),
    };
  });
  const plano = montarPlano(topicos);
  assert.equal(plano.length, 260);
  const estudados = new Set();
  for (let semana = 0; semana < 52; semana++) {
    const itens = plano.filter((i) => i.semana === semana);
    assert.equal(itens.length, 5);
    assert.equal(new Set(itens.map((i) => i.subassunto_id)).size, 5, `repetido na semana ${semana + 1}`);
    for (const i of itens) {
      if (i.tipo === "estudo") estudados.add(i.subassunto_id);
      else assert.ok(estudados.has(i.subassunto_id), "revisão antes do estudo");
    }
  }
  assert.equal(estudados.size, topicos.length);
});

test("texto das questões não permite HTML além da marcação do banco", () => {
  assert.equal(textoRico("x<sup>2</sup>"), "x<sup>2</sup>");
  assert.equal(textoRico("<http://a.com>"), "&lt;http://a.com&gt;");
  assert.equal(textoRico('<img src=x onerror=1><b onclick="1">'), '&lt;img src=x onerror=1&gt;&lt;b onclick="1"&gt;');
});

test("revisões voltam em 1, 7 e 30 dias, sem acumular", () => {
  const o = [{ chave: "a", data: "2026-12-01" }];
  const em = (dia, feitas = []) => revisoesDeHoje(o, new Set(feitas), dia).map((r) => r.intervalo);
  assert.deepEqual(em("2026-12-01"), []);
  assert.deepEqual(em("2026-12-02"), [1]);
  assert.deepEqual(em("2026-12-02", ["a|1"]), []);
  assert.deepEqual(em("2026-12-10"), [7]);
  assert.deepEqual(em("2026-12-31", ["a|7"]), [30]);
});

test("evolução separa as respostas em blocos de 7 dias que terminam hoje", () => {
  const r = (data, correta) => ({ data, correta, disciplina: "Matemática" });
  const [m] = evolucao([r("2026-12-07", true), r("2026-12-01", false), r("2026-11-30", true), r("2026-12-07", null)], "2026-12-07", 2);
  assert.deepEqual(m.serie.map((s) => [s.inicio, s.acertos, s.total]), [["2026-11-24", 1, 1], ["2026-12-01", 1, 2]]);
});

test("medalhas dependem do recorde, das horas, das questões e dos simulados", () => {
  const ganhas = conquistas({ recorde: 6, segundos: 36_000, respondidas: 0, simulados: 1 }).filter((c) => c.ganha);
  assert.equal(ganhas.length, 4);
});
