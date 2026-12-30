import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("@/lib/acesso-gestao", () => ({ exigirGestao: async () => undefined }));

import {
  adicionarPessoaTreinoAction,
  definirInicioAction,
  incluirNoTreinoAction,
  salvarPerfilAction,
  salvarSessaoAction,
} from "@/app/acoes/treinamento";
import { efetivo, tafPerfil, tafPrograma, tafSessoes } from "@/db/schema";
import { lerInicioPrograma, listarAcompanhados, listarSessoes, todosRegistros } from "@/db/treinamento";
import {
  FASES,
  INICIO_PADRAO,
  SEMANAS_PROGRAMA,
  classificar,
  faseDaSemana,
  idadeEm,
  limitesDe,
  metaDoMes,
  prescricaoIndividual,
  resumoMembro,
  roteiroDaSemana,
  semanaDoPrograma,
  situacaoGlobal,
} from "@/lib/taf";
import { criarBancoDeTeste, type BancoDeTeste } from "./helpers/banco";

describe("tabelas do TAF", () => {
  it("classifica flexão masculina 30–39 nas faixas da tabela", () => {
    expect(classificar("M", 35, "FLEXAO", 5)).toBe("MAB");
    expect(classificar("M", 35, "FLEXAO", 6)).toBe("ABN");
    expect(classificar("M", 35, "FLEXAO", 13)).toBe("ABN");
    expect(classificar("M", 35, "FLEXAO", 14)).toBe("NOR");
    expect(classificar("M", 35, "FLEXAO", 28)).toBe("ACN");
    expect(classificar("M", 35, "FLEXAO", 37)).toBe("MAC");
  });

  it("usa a faixa etária e o sexo certos", () => {
    expect(limitesDe("M", 29, "CORRIDA").NOR).toBe(2080);
    expect(limitesDe("M", 30, "CORRIDA").NOR).toBe(2050);
    expect(limitesDe("F", 45, "ABDOMINAL").NOR).toBe(10);
    expect(limitesDe("F", 61, "FLEXAO")).toEqual({ ABN: 1, NOR: 4, ACN: 16, MAC: 30 });
    expect(classificar("F", 52, "CORRIDA", 1459)).toBe("ABN");
    expect(classificar("F", 52, "CORRIDA", 1460)).toBe("NOR");
  });

  it("calcula a idade na data do teste", () => {
    expect(idadeEm("1990-06-15", "2027-06-14")).toBe(36);
    expect(idadeEm("1990-06-15", "2027-06-15")).toBe(37);
  });

  it("só dá Apto com os três testes em NOR ou acima", () => {
    expect(situacaoGlobal({ FLEXAO: "NOR", ABDOMINAL: "ACN", CORRIDA: "MAC" })).toBe("APTO");
    expect(situacaoGlobal({ FLEXAO: "NOR", ABDOMINAL: "ABN", CORRIDA: "MAC" })).toBe("NAO_APTO");
    expect(situacaoGlobal({ FLEXAO: "NOR" })).toBe("INCOMPLETO");
  });
});

describe("plano de 26 semanas", () => {
  it("cobre as 26 semanas com 6 fases sem buracos", () => {
    expect(FASES[0].inicio).toBe(1);
    expect(FASES[FASES.length - 1].fim).toBe(SEMANAS_PROGRAMA);
    for (let i = 1; i < FASES.length; i++) expect(FASES[i].inicio).toBe(FASES[i - 1].fim + 1);
    expect(faseDaSemana(9).nome).toBe("Construção");
  });

  it("conta as semanas a partir do início", () => {
    expect(semanaDoPrograma("2027-01-02", "2027-01-01")).toBe(0);
    expect(semanaDoPrograma("2027-01-02", "2027-01-02")).toBe(1);
    expect(semanaDoPrograma("2027-01-02", "2027-01-08")).toBe(1);
    expect(semanaDoPrograma("2027-01-02", "2027-01-09")).toBe(2);
  });

  it("prescreve séries leves que sobem até perto do NOR", () => {
    const inicio = prescricaoIndividual(2, "M", 35, {});
    expect(inicio[0]).toEqual({ teste: "FLEXAO", series: 2, repeticoes: 7 });
    const fim = prescricaoIndividual(24, "M", 35, {});
    expect(fim[0].repeticoes).toBe(13);
    expect(fim[0].repeticoes).toBeLessThan(limitesDe("M", 35, "FLEXAO").NOR);
    // Quem já passou do NOR treina sobre o próprio resultado.
    expect(prescricaoIndividual(2, "M", 35, { FLEXAO: 30 })[0].repeticoes).toBe(15);
  });

  it("nenhuma sessão passa de uma hora (cabe no PTR)", () => {
    for (let s = 1; s <= SEMANAS_PROGRAMA; s++) {
      const total = roteiroDaSemana(s).reduce((t, b) => t + b.minutos, 0);
      expect(total).toBeLessThanOrEqual(50);
    }
  });

  it("meta do mês vai do inicial ao NOR em 6 passos", () => {
    expect(metaDoMes(6, 18, 0)).toBe(6);
    expect(metaDoMes(6, 18, 3)).toBe(12);
    expect(metaDoMes(6, 18, 6)).toBe(18);
    expect(metaDoMes(25, 18, 3)).toBe(25);
  });
});

let banco: BancoDeTeste;
let anaId = 0;
let beto = 0;

beforeAll(async () => {
  banco = await criarBancoDeTeste();
});

beforeEach(async () => {
  await banco.db.delete(tafSessoes);
  await banco.db.delete(tafPerfil);
  await banco.db.delete(tafPrograma);
  await banco.db.delete(efetivo);
  const [ana] = await banco.db.insert(efetivo).values({ nome: "ANA", equipe: "DELTA" }).returning({ id: efetivo.id });
  const [b] = await banco.db.insert(efetivo).values({ nome: "BETO", equipe: "FERISTA" }).returning({ id: efetivo.id });
  anaId = ana.id;
  beto = b.id;
});

describe("treinamento no banco", () => {
  it("lista a Delta e quem foi incluído de outra equipe", async () => {
    expect((await listarAcompanhados()).map((m) => m.pessoa.nome)).toEqual(["ANA"]);
    await incluirNoTreinoAction(beto);
    expect((await listarAcompanhados()).map((m) => m.pessoa.nome)).toEqual(["ANA", "BETO"]);
    await incluirNoTreinoAction(beto, false);
    expect((await listarAcompanhados()).map((m) => m.pessoa.nome)).toEqual(["ANA"]);
  });

  it("guarda o início do programa", async () => {
    expect((await lerInicioPrograma()).inicio).toBe(INICIO_PADRAO);
    await definirInicioAction("2027-01-04");
    expect(await lerInicioPrograma()).toEqual({ inicio: "2027-01-04", definido: true });
  });

  it("registra avaliação e calcula a situação de cada um", async () => {
    await salvarPerfilAction({ efetivoId: anaId, sexo: "F", nascimento: "1990-03-01", adaptado: true, observacao: "sem impacto" });
    const r = await salvarSessaoAction({
      id: null,
      data: "2027-01-02",
      tipo: "AVALIACAO",
      aplicador: "Alexandre",
      observacoes: null,
      registros: [
        { efetivoId: anaId, presente: true, flexoes: 12, abdominais: 20, corrida: 1500, aerobioMin: null, adaptado: true, observacao: null },
      ],
    });
    expect(r.ok).toBe(true);

    const repetida = await salvarSessaoAction({ id: null, data: "2027-01-02", tipo: "AVALIACAO", registros: [] });
    expect(repetida.ok).toBe(false);

    const regs = await todosRegistros(anaId);
    const resumo = resumoMembro({ sexo: "F", nascimento: "1990-03-01" }, regs, "2027-01-03", 1);
    expect(resumo.conceitos).toEqual({ FLEXAO: "NOR", ABDOMINAL: "NOR", CORRIDA: "ABN" });
    expect(resumo.situacao).toBe("NAO_APTO");

    // Editar a sessão troca a ficha, sem duplicar.
    await salvarSessaoAction({
      id: (r as { id: number }).id,
      data: "2027-01-02",
      tipo: "AVALIACAO",
      registros: [
        { efetivoId: anaId, presente: true, flexoes: 12, abdominais: 20, corrida: 1700, aerobioMin: null, adaptado: true, observacao: null },
      ],
    });
    const sessoes = await listarSessoes();
    expect(sessoes).toHaveLength(1);
    expect(sessoes[0]).toMatchObject({ presentes: 1, total: 1 });
    const depois = resumoMembro({ sexo: "F", nascimento: "1990-03-01" }, await todosRegistros(anaId), "2027-01-03", 1);
    expect(depois.situacao).toBe("APTO");
  });
});

describe("início individual e pessoa nova", () => {
  it("adiciona pessoa nova na Delta com a data de início dela", async () => {
    const r = await adicionarPessoaTreinoAction({
      efetivoId: null,
      nome: "Carlos Novo da Silva",
      sexo: "M",
      nascimento: "1995-05-05",
      inicio: "2027-02-01",
    });
    expect(r.ok).toBe(true);
    const lista = await listarAcompanhados();
    const carlos = lista.find((m) => m.pessoa.nome === "CARLOS NOVO DA SILVA");
    expect(carlos?.pessoa.equipe).toBe("DELTA");
    expect(String(carlos?.perfil?.inicio)).toBe("2027-02-01");
  });

  it("conta a semana a partir do início da pessoa", async () => {
    const { inicioDaPessoa, situacaoDaSemana } = await import("@/lib/taf");
    expect(inicioDaPessoa(null, "2027-01-02")).toBe("2027-01-02");
    const ini = inicioDaPessoa("2027-02-01", "2027-01-02");
    expect(semanaDoPrograma(ini, "2027-01-20")).toBe(0);
    expect(situacaoDaSemana(semanaDoPrograma(ini, "2027-01-20"))).toBe("ANTES");
    expect(situacaoDaSemana(semanaDoPrograma(ini, "2027-02-01"))).toBe("AVALIACAO");
    expect(situacaoDaSemana(semanaDoPrograma(ini, "2027-02-09"))).toBe("TREINO");
  });
});

describe("plano individual", () => {
  it("monta o texto com metas, semana e versão adaptada", async () => {
    const { textoPlanoIndividual } = await import("@/lib/taf");
    const t = textoPlanoIndividual({
      nome: "ANA",
      sexo: "F",
      idade: 40,
      ultimo: {},
      semana: 2,
      inicio: "2027-01-02",
      adaptado: true,
      observacao: "sem impacto",
    });
    expect(t).toContain("Flexão de braços: 7 rep.");
    expect(t).toContain("Flexão: 2 séries de 4");
    expect(t).toContain("Você faz a versão adaptada");
    expect(t).toContain("sem impacto");
  });
});
