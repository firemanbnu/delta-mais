"use server";

import { revalidatePath } from "next/cache";
import { and, eq, gt } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { lerRodizio, programacaoDoMes } from "@/db/ptrba";
import { ptrbaProgramacao, ptrbaRodizio, ptrbaRodizioBase } from "@/db/schema";
import { exigirGestao } from "@/lib/acesso-gestao";
import { instrutoresDoMes, numeroDoAssunto } from "@/lib/ptrba";
import type { Resultado } from "./escala";

const mesSchema = z.object({ ano: z.number().int().min(2000).max(2100), mes: z.number().int().min(1).max(12) });

const esquemaRodizio = mesSchema.extend({
  linhas: z
    .array(
      z.object({
        numero: z.number().int().min(1).max(99),
        titulo: z.string().trim().min(1).max(200),
        instrutor: z.string().trim().max(60),
        fixo: z.boolean(),
      }),
    )
    .min(1)
    .max(60),
});

/**
 * Grava a lista de assuntos e instrutores como vale no mês escolhido; esse mês
 * passa a ser a base do rodízio.
 */
export async function salvarRodizioAction(entrada: z.input<typeof esquemaRodizio>): Promise<Resultado> {
  await exigirGestao("/ptrba");
  const r = esquemaRodizio.safeParse(entrada);
  if (!r.success) return { ok: false, erro: r.error.issues[0]?.message ?? "Dados inválidos." };
  const numeros = new Set(r.data.linhas.map((l) => l.numero));
  if (numeros.size !== r.data.linhas.length) return { ok: false, erro: "Há número de assunto repetido." };

  const db = getDb();
  await db.delete(ptrbaRodizio);
  await db.insert(ptrbaRodizio).values(
    r.data.linhas.map((l) => ({
      numero: l.numero,
      titulo: l.titulo,
      instrutor: l.instrutor ? l.instrutor.toUpperCase() : null,
      fixo: l.fixo,
    })),
  );
  const mes = `${r.data.ano}-${String(r.data.mes).padStart(2, "0")}-01`;
  await db
    .insert(ptrbaRodizioBase)
    .values({ id: 1, mes })
    .onConflictDoUpdate({ target: ptrbaRodizioBase.id, set: { mes } });
  revalidatePath("/ptrba");
  return { ok: true, mensagem: "Rodízio salvo." };
}

/** Preenche o instrutor de cada PTR-BA do mês conforme o rodízio. */
export async function aplicarInstrutoresAction(entrada: z.input<typeof mesSchema>): Promise<Resultado> {
  await exigirGestao("/ptrba");
  const r = mesSchema.safeParse(entrada);
  if (!r.success) return { ok: false, erro: "Mês inválido." };
  const { linhas, base } = await lerRodizio();
  if (!base || linhas.length === 0) return { ok: false, erro: "Cadastre o rodízio primeiro." };

  const porNumero = new Map(instrutoresDoMes(linhas, base, r.data).map((l) => [l.numero, l.instrutor]));
  const programacao = (await programacaoDoMes(r.data.ano, r.data.mes)).filter((p) => p.ordem > 0);
  if (programacao.length === 0) return { ok: false, erro: "Não há cronograma de PTR-BA gravado neste mês." };

  const db = getDb();
  let preenchidas = 0;
  for (const p of programacao) {
    const numero = numeroDoAssunto(p.assunto);
    if (numero === null || !porNumero.has(numero)) continue;
    const instrutor = porNumero.get(numero) ?? null;
    await db
      .update(ptrbaProgramacao)
      .set({ instrutor, atualizadoEm: new Date() })
      .where(and(eq(ptrbaProgramacao.id, p.id), gt(ptrbaProgramacao.ordem, 0)));
    preenchidas += 1;
  }
  revalidatePath("/ptrba");
  revalidatePath("/dia");
  return { ok: true, mensagem: `Instrutores aplicados em ${preenchidas} PTR-BA do mês.` };
}
