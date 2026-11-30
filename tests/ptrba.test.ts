import { describe, expect, it } from "vitest";

import { instrutoresDoMes, lerMes, numeroDoAssunto, somarMes } from "@/lib/ptrba";

const novembro = [
  [1, "ATAIDE"],
  [2, "MONTANARO"],
  [3, "FERNANDO"],
  [4, "ALEXANDRE"],
  [5, "ADALTO"],
  [6, "ALEXANDRE"],
  [7, "MASSEN"],
  [8, "ADALTO"],
  [9, "ALEXANDRE"],
  [10, "ALEXANDRE"],
  [11, "ALEXANDRE"],
  [12, "ADALTO"],
  [13, "VANZELLA"],
  [14, "SERRA"],
  [15, "DOUGLAS"],
  [16, "CATIA"],
  [18, "ALEXANDRE"],
].map(([numero, instrutor]) => ({ numero: numero as number, titulo: `T${numero}`, instrutor: instrutor as string, fixo: false }));
const rodizio = [...novembro, { numero: 21, titulo: "Exercício de Maneabilidade", instrutor: "ALEXANDRE", fixo: true }];

describe("rodízio de instrutores", () => {
  it("em dezembro cada um desce uma linha e o último volta ao primeiro", () => {
    const dez = instrutoresDoMes(rodizio, { ano: 2026, mes: 11 }, { ano: 2026, mes: 12 });
    const por = new Map(dez.map((l) => [l.numero, l.instrutor]));
    expect(por.get(1)).toBe("ALEXANDRE");
    expect(por.get(2)).toBe("ATAIDE");
    expect(por.get(3)).toBe("MONTANARO");
    expect(por.get(16)).toBe("DOUGLAS");
    expect(por.get(18)).toBe("CATIA");
    expect(por.get(21)).toBe("ALEXANDRE");
  });

  it("no mês-base fica igual e volta ao começo depois de uma volta completa", () => {
    const mesmo = instrutoresDoMes(rodizio, { ano: 2026, mes: 11 }, { ano: 2026, mes: 11 });
    expect(mesmo.map((l) => l.instrutor)).toEqual(rodizio.map((l) => l.instrutor));
    const volta = instrutoresDoMes(rodizio, { ano: 2026, mes: 11 }, somarMes({ ano: 2026, mes: 11 }, 17));
    expect(volta.map((l) => l.instrutor)).toEqual(rodizio.map((l) => l.instrutor));
  });

  it("meses anteriores giram ao contrário", () => {
    const out = instrutoresDoMes(rodizio, { ano: 2026, mes: 11 }, { ano: 2026, mes: 10 });
    expect(out.find((l) => l.numero === 1)?.instrutor).toBe("MONTANARO");
    expect(out.find((l) => l.numero === 18)?.instrutor).toBe("ATAIDE");
  });
});

it("número do assunto e leitura do mês", () => {
  expect(numeroDoAssunto("12. Emergência com Artigos Perigosos")).toBe(12);
  expect(numeroDoAssunto("Educação Física")).toBeNull();
  expect(somarMes({ ano: 2026, mes: 12 }, 1)).toEqual({ ano: 2027, mes: 1 });
  expect(lerMes({ ano: "2027", mes: "2" }, { ano: 2026, mes: 11 })).toEqual({ ano: 2027, mes: 2 });
  expect(lerMes({}, { ano: 2026, mes: 11 })).toEqual({ ano: 2026, mes: 11 });
});
