"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { desempenhoRegistros, efetivo } from "@/db/schema";
import { exigirGestao } from "@/lib/acesso-gestao";
import { COMPETENCIAS } from "@/lib/desempenho";
import type { Resultado } from "./escala";

const registroSchema = z.object({
  efetivoId: z.number().int().positive(),
  ciclo: z.number().int().min(2020).max(2100),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
  tipo: z.enum(["POSITIVO", "NEGATIVO"]),
  competencia: z
    .number()
    .int()
    .nullable()
    .refine((n) => n === null || COMPETENCIAS.some((c) => c.numero === n), "Competência inválida."),
  texto: z.string().trim().min(3, "Descreva o fato.").max(2000, "Texto muito longo (máx. 2000 caracteres)."),
});

function revalidar(efetivoId: number) {
  revalidatePath(`/desempenho/${efetivoId}`);
  revalidatePath(`/desempenho/${efetivoId}/avaliar`);
  revalidatePath("/desempenho");
}

/** Anota um fato positivo ou negativo para usar na próxima avaliação. */
export async function adicionarRegistroAction(entrada: z.input<typeof registroSchema>): Promise<Resultado> {
  await exigirGestao();
  const r = registroSchema.safeParse(entrada);
  if (!r.success) return { ok: false, erro: r.error.issues[0]?.message ?? "Dados inválidos." };
  const db = getDb();
  const [pessoa] = await db.select({ id: efetivo.id }).from(efetivo).where(eq(efetivo.id, r.data.efetivoId)).limit(1);
  if (!pessoa) return { ok: false, erro: "Pessoa não encontrada." };
  await db.insert(desempenhoRegistros).values(r.data);
  revalidar(r.data.efetivoId);
  return { ok: true, mensagem: r.data.tipo === "POSITIVO" ? "Ponto positivo anotado." : "Ponto de atenção anotado." };
}

export async function removerRegistroAction(id: number, efetivoId: number): Promise<Resultado> {
  await exigirGestao();
  await getDb().delete(desempenhoRegistros).where(eq(desempenhoRegistros.id, id));
  revalidar(efetivoId);
  return { ok: true, mensagem: "Anotação removida." };
}
