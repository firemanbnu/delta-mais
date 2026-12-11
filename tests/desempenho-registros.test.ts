import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("@/lib/acesso-gestao", () => ({ exigirGestao: async () => undefined }));

import { adicionarRegistroAction } from "@/app/acoes/desempenho-registros";
import { registrosDesempenho } from "@/db/desempenho";
import { desempenhoRegistros, efetivo } from "@/db/schema";
import { criarBancoDeTeste, type BancoDeTeste } from "./helpers/banco";

let banco: BancoDeTeste;
let anaId = 0;

beforeAll(async () => {
  banco = await criarBancoDeTeste();
});

beforeEach(async () => {
  await banco.db.delete(desempenhoRegistros);
  await banco.db.delete(efetivo);
  const [ana] = await banco.db
    .insert(efetivo)
    .values({ nome: "ANA", equipe: "DELTA" })
    .returning({ id: efetivo.id });
  anaId = ana.id;
});

describe("diário de desempenho", () => {
  it("guarda o fato no ciclo em que foi anotado", async () => {
    const r = await adicionarRegistroAction({
      efetivoId: anaId,
      ciclo: 2025,
      data: "2025-03-10",
      tipo: "POSITIVO",
      competencia: 1,
      texto: "Conduziu bem a ocorrência noturna.",
    });
    expect(r.ok).toBe(true);
  });

  it("o histórico traz os fatos de todos os ciclos, do mais recente ao mais antigo", async () => {
    await adicionarRegistroAction({ efetivoId: anaId, ciclo: 2025, data: "2025-03-10", tipo: "POSITIVO", competencia: null, texto: "Fato de 2025." });
    await adicionarRegistroAction({ efetivoId: anaId, ciclo: 2026, data: "2026-02-01", tipo: "NEGATIVO", competencia: null, texto: "Fato de 2026." });
    await adicionarRegistroAction({ efetivoId: anaId, ciclo: 2026, data: "2026-06-01", tipo: "POSITIVO", competencia: null, texto: "Outro de 2026." });

    const todos = await registrosDesempenho(anaId);
    expect(todos.map((r) => r.texto)).toEqual(["Outro de 2026.", "Fato de 2026.", "Fato de 2025."]);
    expect(todos.map((r) => r.ciclo)).toEqual([2026, 2026, 2025]);
  });
});
