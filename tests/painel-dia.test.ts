import { describe, expect, it } from "vitest";

import { agoraNoFuso, ausenteNaNoite, plantoesDoPainel, programaPtrba, ptrbaEmDestaque } from "@/lib/painel-dia";

const base = { ancora: "2026-10-02", noite: "PAR" as const, turnoInicio: "19:00:00", turnoFim: "07:00:00" };

describe("plantões do painel", () => {
  it("antes das 7h o plantão atual é o da noite anterior", () => {
    const p = plantoesDoPainel({ ...base, dataISO: "2026-11-18", minutos: 5 * 60 + 57 });
    expect(p.map((x) => x.data)).toEqual(["2026-11-17", "2026-11-19", "2026-11-21", "2026-11-23"]);
    expect(p[0].situacao).toBe("EM_ANDAMENTO");
    expect(p[1].situacao).toBe("PROXIMO");
  });

  it("de dia, em dia de serviço, o primeiro é o de hoje à noite", () => {
    const p = plantoesDoPainel({ ...base, dataISO: "2026-11-19", minutos: 10 * 60 });
    expect(p[0]).toEqual({ data: "2026-11-19", situacao: "HOJE" });
    const noite = plantoesDoPainel({ ...base, dataISO: "2026-11-19", minutos: 20 * 60 });
    expect(noite[0].situacao).toBe("EM_ANDAMENTO");
  });

  it("depois das 7h na folga, mostra o próximo", () => {
    const p = plantoesDoPainel({ ...base, dataISO: "2026-11-18", minutos: 8 * 60 });
    expect(p[0]).toEqual({ data: "2026-11-19", situacao: "PROXIMO" });
  });
});

describe("programa de PTR-BA", () => {
  it("põe a atividade física às 22h quando não há 3ª instrução", () => {
    const p = programaPtrba([
      { ordem: 2, assunto: "B", instrutor: "ADALTO" },
      { ordem: 1, assunto: "A", instrutor: "ALEXANDRE" },
      { ordem: 0, assunto: "CORRIDA", instrutor: null },
    ]);
    expect(p.instrucoes.map((x) => [x.horario, x.assunto])).toEqual([
      ["20h às 21h", "A"],
      ["21h às 22h", "B"],
      ["22h às 23h", "Atividade física: CORRIDA"],
    ]);
  });

  it("com 3 instruções não acrescenta atividade física", () => {
    const p = programaPtrba([1, 2, 3].map((o) => ({ ordem: o, assunto: `X${o}`, instrutor: null })));
    expect(p.instrucoes).toHaveLength(3);
  });
});

it("ausência inclui início e fim", () => {
  expect(ausenteNaNoite({ inicio: "2026-11-01", fim: "2026-11-30" }, "2026-11-30")).toBe(true);
  expect(ausenteNaNoite({ inicio: "2026-11-01", fim: "2026-11-30" }, "2026-12-01")).toBe(false);
});

it("data e hora no fuso de São Paulo", () => {
  const r = agoraNoFuso(new Date("2026-11-18T08:57:00Z"));
  expect(r).toEqual({ dataISO: "2026-11-18", minutos: 5 * 60 + 57 });
});

it("destaca os assuntos de familiarização, comunicação, artigos perigosos, PLEM e PCINC", () => {
  const sim = [
    "1. Familiarização com Aeródromo",
    "2. Familiarização com as aeronaves que operam no aeródromo",
    "6. Sistemas de comunicação e alarme",
    "12. Emergência com Artigos Perigosos",
    "13. Plano de Emergência em Aeródromo (PLEM)",
    "14. Plano Contraincêndio de Aeródromo (PCINC)",
  ];
  const nao = [
    "3. Familiarização com os CCI e carros de apoio em operação no aeródromo",
    "7. Sistema de Combate a incêndio",
    "17. Atividade Física",
    "10. Procedimentos para assistência na evacuação de aeronaves",
  ];
  expect(sim.map(ptrbaEmDestaque)).toEqual(sim.map(() => true));
  expect(nao.map(ptrbaEmDestaque)).toEqual(nao.map(() => false));
});

it("atividade física que vem como 1ª ou 2ª PTR-BA vai para a última coluna", () => {
  const p = programaPtrba([
    { ordem: 1, assunto: "17. Atividade Física", instrutor: null },
    { ordem: 2, assunto: "1. Familiarização com Aeródromo", instrutor: "ATAIDE" },
    { ordem: 0, assunto: "MUSCULAÇÃO CIRCUITO", instrutor: null },
  ]);
  expect(p.instrucoes.map((x) => [x.coluna, x.horario, x.assunto])).toEqual([
    [0, "20h às 21h", "1. Familiarização com Aeródromo"],
    [2, "22h às 23h", "Atividade física: MUSCULAÇÃO CIRCUITO"],
  ]);
  const ef = programaPtrba([
    { ordem: 1, assunto: "16. Práticas", instrutor: "CATIA" },
    { ordem: 2, assunto: "17. Atividade Física", instrutor: null },
    { ordem: 0, assunto: "EDUCAÇÃO FÍSICA", instrutor: null },
  ]);
  expect(ef.instrucoes.at(-1)).toMatchObject({ coluna: 2, assunto: "Educação Física", atividade: true });
});
