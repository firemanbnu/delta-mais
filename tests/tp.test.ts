import { describe, expect, it } from "vitest";

import {
  ITENS_TP,
  INTEGRANTES_DELTA,
  ULTIMO_MODELO_TP,
  agoraSP,
  itensVazios,
  novoRegistroTP,
  observacaoItem,
  validarRegistroTP,
  type RegistroTP,
} from "@/lib/tp";

function registroValido(): RegistroTP {
  return {
    id: null,
    data: "2026-12-28",
    horario: "06:35",
    local: "BA ASUR NAVEGANTES",
    responsavel: "MICHAEL ALEXANDRE DE AZEVEDO",
    cargo: "CHEFE DE EQUIPE",
    equipe: "DELTA",
    integrantes: [...INTEGRANTES_DELTA],
    itens: ULTIMO_MODELO_TP.map((i) => ({ ...i, integrantes: [...i.integrantes] })),
    assinar: true,
  };
}

describe("modelo do checklist", () => {
  it("tem 17 itens e 13 posições de integrantes, como no formulário", () => {
    expect(ITENS_TP).toHaveLength(17);
    expect(INTEGRANTES_DELTA).toHaveLength(13);
    expect(itensVazios()).toHaveLength(17);
  });

  it("monta a observação com o número do integrante, como no papel", () => {
    expect(observacaoItem(ULTIMO_MODELO_TP[3])).toBe("8 – ZÍPER JAQUETA DESCOSTURADO");
    expect(observacaoItem(ULTIMO_MODELO_TP[10])).toBe("6 – RESISTÊNCIA NOS PUNHOS (ENCAIXE POLEGAR)");
    expect(observacaoItem(ULTIMO_MODELO_TP[0])).toBe("");
  });

  it("junta vários integrantes na mesma observação, em ordem", () => {
    const item = { numero: 1, situacao: "S" as const, integrantes: [11, 3], descricao: "BOTA COM FORRO SOLTO" };
    expect(observacaoItem(item)).toBe("3, 11 – BOTA COM FORRO SOLTO");
  });
});

describe("novo registro", () => {
  it("copia integrantes e itens do último registro e usa a data e horário do momento", () => {
    const ultimo = { ...registroValido(), id: 7 };
    ultimo.itens[0] = { numero: 1, situacao: "N", integrantes: [2], descricao: "TESTE" };
    const novo = novoRegistroTP(ultimo, new Date("2026-12-28T09:35:00Z"));
    expect(novo.id).toBeNull();
    expect(novo.data).toBe("2026-12-28");
    expect(novo.horario).toBe("06:35");
    expect(novo.local).toBe("BA ASUR NAVEGANTES");
    expect(novo.responsavel).toBe("MICHAEL ALEXANDRE DE AZEVEDO");
    expect(novo.itens[0]).toEqual({ numero: 1, situacao: "N", integrantes: [2], descricao: "TESTE" });
    // a cópia não compartilha listas com o registro original
    novo.itens[0].integrantes.push(9);
    expect(ultimo.itens[0].integrantes).toEqual([2]);
  });

  it("sem registro anterior, parte do modelo de 29/11 e da equipe DELTA", () => {
    const novo = novoRegistroTP(null, new Date("2026-12-28T09:35:00Z"));
    expect(novo.equipe).toBe("DELTA");
    expect(novo.itens[3].integrantes).toEqual([8]);
  });

  it("calcula data e horário em Brasília", () => {
    expect(agoraSP(new Date("2026-12-28T02:05:00Z"))).toEqual({ data: "2026-12-27", horario: "23:05" });
  });
});

describe("validação", () => {
  it("aceita um registro completo", () => {
    const r = validarRegistroTP(registroValido());
    expect(r.ok).toBe(true);
  });

  it("exige descrição quando há integrante apontado", () => {
    const r = registroValido();
    r.itens[3].descricao = "";
    const v = validarRegistroTP(r);
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.erro).toMatch(/Item 4/);
  });

  it("recusa integrante fora de 1 a 13", () => {
    const r = registroValido();
    r.itens[0] = { numero: 1, situacao: "N", integrantes: [14], descricao: "X" };
    expect(validarRegistroTP(r).ok).toBe(false);
  });

  it("recusa integrante repetido no mesmo item", () => {
    const r = registroValido();
    r.itens[0] = { numero: 1, situacao: "N", integrantes: [3, 3], descricao: "X" };
    expect(validarRegistroTP(r).ok).toBe(false);
  });

  it("recusa horário e data mal formados", () => {
    expect(validarRegistroTP({ ...registroValido(), horario: "25:00" }).ok).toBe(false);
    expect(validarRegistroTP({ ...registroValido(), data: "28/12/2026" }).ok).toBe(false);
  });

  it("recusa equipe fora da lista", () => {
    expect(validarRegistroTP({ ...registroValido(), equipe: "EMBAIXADOR" }).ok).toBe(false);
  });

  it("recusa lista de integrantes com tamanho errado", () => {
    expect(validarRegistroTP({ ...registroValido(), integrantes: ["A"] }).ok).toBe(false);
  });

  it("troca nome vazio por nulo", () => {
    const r = registroValido();
    r.integrantes[0] = "   ";
    const v = validarRegistroTP(r);
    expect(v.ok && v.valor.integrantes[0]).toBeNull();
  });
});
