import { desc, eq } from "drizzle-orm";

import { getDb } from "./index";
import { tpVerificacoes } from "./schema";
import type { RegistroTP, RegistroTPEntrada } from "../lib/tp";

type LinhaTP = typeof tpVerificacoes.$inferSelect;

function paraRegistro(linha: LinhaTP): RegistroTP {
  return {
    id: linha.id,
    data: linha.data,
    horario: linha.horario,
    local: linha.local,
    responsavel: linha.responsavel,
    cargo: linha.cargo,
    equipe: linha.equipe as RegistroTP["equipe"],
    integrantes: linha.integrantes,
    itens: linha.itens,
    assinar: linha.assinar,
  };
}

/** Verificações, da mais recente para a mais antiga. */
export async function listarTp(): Promise<RegistroTP[]> {
  const linhas = await getDb()
    .select()
    .from(tpVerificacoes)
    .orderBy(desc(tpVerificacoes.data), desc(tpVerificacoes.horario));
  return linhas.map(paraRegistro);
}

export async function buscarTp(id: number): Promise<RegistroTP | null> {
  const [linha] = await getDb().select().from(tpVerificacoes).where(eq(tpVerificacoes.id, id)).limit(1);
  return linha ? paraRegistro(linha) : null;
}

/** O registro salvo mais recente, usado como ponto de partida do próximo. */
export async function ultimoTp(): Promise<RegistroTP | null> {
  const [linha] = await getDb()
    .select()
    .from(tpVerificacoes)
    .orderBy(desc(tpVerificacoes.criadoEm))
    .limit(1);
  return linha ? paraRegistro(linha) : null;
}

/** Cria (sem id) ou atualiza o registro. Devolve o id salvo. */
export async function salvarTp(id: number | null, dados: RegistroTPEntrada): Promise<number> {
  const valores = {
    data: dados.data,
    horario: dados.horario,
    local: dados.local,
    responsavel: dados.responsavel,
    cargo: dados.cargo,
    equipe: dados.equipe,
    integrantes: dados.integrantes,
    itens: dados.itens,
    assinar: dados.assinar,
  };
  const db = getDb();
  if (id === null) {
    const [criado] = await db.insert(tpVerificacoes).values(valores).returning({ id: tpVerificacoes.id });
    return criado.id;
  }
  const [atualizado] = await db
    .update(tpVerificacoes)
    .set(valores)
    .where(eq(tpVerificacoes.id, id))
    .returning({ id: tpVerificacoes.id });
  if (!atualizado) throw new Error("Verificação não encontrada.");
  return atualizado.id;
}
