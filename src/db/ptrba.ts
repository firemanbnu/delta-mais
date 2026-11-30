import { and, asc, eq, gte, lte } from "drizzle-orm";

import { getDb } from "@/db";
import { ptrbaProgramacao, ptrbaRodizio, ptrbaRodizioBase } from "@/db/schema";
import type { LinhaRodizio } from "@/lib/ptrba";

export async function lerRodizio(): Promise<{
  linhas: LinhaRodizio[];
  base: { ano: number; mes: number } | null;
}> {
  const db = getDb();
  const [linhas, base] = await Promise.all([
    db.select().from(ptrbaRodizio).orderBy(asc(ptrbaRodizio.numero)),
    db.select().from(ptrbaRodizioBase).where(eq(ptrbaRodizioBase.id, 1)),
  ]);
  const mes = base[0]?.mes ? String(base[0].mes) : null;
  return {
    linhas: linhas.map((l) => ({
      numero: l.numero,
      titulo: l.titulo,
      instrutor: l.instrutor,
      fixo: l.fixo,
    })),
    base: mes ? { ano: Number(mes.slice(0, 4)), mes: Number(mes.slice(5, 7)) } : null,
  };
}

function limitesDoMes(ano: number, mes: number) {
  const inicio = `${ano}-${String(mes).padStart(2, "0")}-01`;
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const fim = `${ano}-${String(mes).padStart(2, "0")}-${String(ultimo).padStart(2, "0")}`;
  return { inicio, fim };
}

/** Programação gravada (cronograma) das noites do mês. */
export async function programacaoDoMes(ano: number, mes: number) {
  const { inicio, fim } = limitesDoMes(ano, mes);
  return getDb()
    .select()
    .from(ptrbaProgramacao)
    .where(and(gte(ptrbaProgramacao.data, inicio), lte(ptrbaProgramacao.data, fim)))
    .orderBy(asc(ptrbaProgramacao.data), asc(ptrbaProgramacao.ordem));
}

export { limitesDoMes };
