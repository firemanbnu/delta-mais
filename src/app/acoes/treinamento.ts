"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { efetivo, tafPerfil, tafPrograma, tafRegistros, tafSessoes } from "@/db/schema";
import { exigirGestao } from "@/lib/acesso-gestao";
import { TIPOS_SESSAO } from "@/lib/taf";
import type { Resultado } from "./escala";

const dataISO = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.");
const textoOpcional = (max: number) =>
  z
    .string()
    .max(max, `Texto muito longo (máx. ${max} caracteres).`)
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() !== "" ? v.trim() : null));
const numeroOpcional = (max: number) => z.number().int().min(0).max(max).nullable();

function revalidar() {
  revalidatePath("/treinamento", "layout");
}

export async function definirInicioAction(inicio: string): Promise<Resultado> {
  await exigirGestao();
  const r = dataISO.safeParse(inicio);
  if (!r.success) return { ok: false, erro: "Data inválida." };
  await getDb()
    .insert(tafPrograma)
    .values({ id: 1, inicio: r.data })
    .onConflictDoUpdate({ target: tafPrograma.id, set: { inicio: r.data, atualizadoEm: new Date() } });
  revalidar();
  return { ok: true, mensagem: "Início do programa salvo." };
}

const perfilSchema = z.object({
  efetivoId: z.number().int().positive(),
  sexo: z.enum(["M", "F"]).nullable(),
  nascimento: dataISO.nullable(),
  inicio: dataISO.nullable().optional(),
  adaptado: z.boolean(),
  observacao: textoOpcional(500),
});

export async function salvarPerfilAction(entrada: z.input<typeof perfilSchema>): Promise<Resultado> {
  await exigirGestao();
  const r = perfilSchema.safeParse(entrada);
  if (!r.success) return { ok: false, erro: r.error.issues[0]?.message ?? "Dados inválidos." };
  const db = getDb();
  const [pessoa] = await db.select({ id: efetivo.id }).from(efetivo).where(eq(efetivo.id, r.data.efetivoId)).limit(1);
  if (!pessoa) return { ok: false, erro: "Pessoa não encontrada." };
  const { efetivoId, ...campos } = r.data;
  await db
    .insert(tafPerfil)
    .values({ efetivoId, ...campos })
    .onConflictDoUpdate({ target: tafPerfil.efetivoId, set: { ...campos, atualizadoEm: new Date() } });
  revalidar();
  return { ok: true, mensagem: "Dados salvos." };
}

/** Acompanha junto com a Delta alguém de outra equipe (ex.: ferista). */
export async function incluirNoTreinoAction(efetivoId: number, incluir = true): Promise<Resultado> {
  await exigirGestao();
  if (!Number.isInteger(efetivoId) || efetivoId <= 0) return { ok: false, erro: "Dados inválidos." };
  await getDb()
    .insert(tafPerfil)
    .values({ efetivoId, incluido: incluir })
    .onConflictDoUpdate({ target: tafPerfil.efetivoId, set: { incluido: incluir, atualizadoEm: new Date() } });
  revalidar();
  return { ok: true, mensagem: incluir ? "Pessoa incluída no treinamento." : "Pessoa retirada da lista." };
}

const registroSchema = z.object({
  efetivoId: z.number().int().positive(),
  presente: z.boolean(),
  flexoes: numeroOpcional(200),
  abdominais: numeroOpcional(200),
  corrida: numeroOpcional(5000),
  aerobioMin: numeroOpcional(180),
  adaptado: z.boolean(),
  observacao: textoOpcional(300),
});

const sessaoSchema = z.object({
  id: z.number().int().positive().nullable(),
  data: dataISO,
  tipo: z.enum(TIPOS_SESSAO),
  aplicador: textoOpcional(120),
  observacoes: textoOpcional(1000),
  registros: z.array(registroSchema).max(40),
});

export async function salvarSessaoAction(
  entrada: z.input<typeof sessaoSchema>,
): Promise<Resultado & { id?: number }> {
  await exigirGestao();
  const r = sessaoSchema.safeParse(entrada);
  if (!r.success) return { ok: false, erro: r.error.issues[0]?.message ?? "Dados inválidos." };
  const { id, registros, ...cabecalho } = r.data;
  const db = getDb();

  const [repetida] = await db
    .select({ id: tafSessoes.id })
    .from(tafSessoes)
    .where(
      and(
        eq(tafSessoes.data, cabecalho.data),
        eq(tafSessoes.tipo, cabecalho.tipo),
        id ? ne(tafSessoes.id, id) : undefined,
      ),
    )
    .limit(1);
  if (repetida) return { ok: false, erro: "Já existe uma sessão desse tipo nessa data. Abra a sessão salva para editar." };

  let sessaoId = id;
  if (sessaoId) {
    const atual = await db.update(tafSessoes).set(cabecalho).where(eq(tafSessoes.id, sessaoId)).returning({ id: tafSessoes.id });
    if (atual.length === 0) return { ok: false, erro: "Sessão não encontrada." };
  } else {
    const [nova] = await db.insert(tafSessoes).values(cabecalho).returning({ id: tafSessoes.id });
    sessaoId = nova.id;
  }

  // Sem transação (driver HTTP do Neon): troca a ficha inteira da sessão.
  await db.delete(tafRegistros).where(eq(tafRegistros.sessaoId, sessaoId));
  if (registros.length > 0) {
    await db.insert(tafRegistros).values(registros.map((reg) => ({ ...reg, sessaoId })));
  }
  revalidar();
  const presentes = registros.filter((x) => x.presente).length;
  return { ok: true, mensagem: `Sessão salva: ${presentes} de ${registros.length} presentes.`, id: sessaoId };
}

export async function excluirSessaoAction(id: number): Promise<Resultado> {
  await exigirGestao();
  if (!Number.isInteger(id) || id <= 0) return { ok: false, erro: "Dados inválidos." };
  await getDb().delete(tafSessoes).where(eq(tafSessoes.id, id));
  revalidar();
  return { ok: true, mensagem: "Sessão apagada." };
}

const novaPessoaSchema = z
  .object({
    /** Pessoa já cadastrada no efetivo (de outra equipe) ou nova (só o nome). */
    efetivoId: z.number().int().positive().nullable(),
    nome: z.string().trim().max(120, "Nome muito longo.").optional(),
    sexo: z.enum(["M", "F"]).nullable(),
    nascimento: dataISO.nullable(),
    inicio: dataISO.nullable(),
  })
  .refine((v) => v.efetivoId !== null || (v.nome ?? "").length >= 3, "Escolha alguém da lista ou digite o nome completo.");

/**
 * Coloca uma pessoa na lista do treinamento. Quem ainda não está no efetivo
 * entra no cadastro como integrante ativo da Delta.
 */
export async function adicionarPessoaTreinoAction(
  entrada: z.input<typeof novaPessoaSchema>,
): Promise<Resultado & { id?: number }> {
  await exigirGestao();
  const r = novaPessoaSchema.safeParse(entrada);
  if (!r.success) return { ok: false, erro: r.error.issues[0]?.message ?? "Dados inválidos." };
  const db = getDb();
  let efetivoId = r.data.efetivoId;
  if (efetivoId) {
    const [p] = await db.select({ id: efetivo.id }).from(efetivo).where(eq(efetivo.id, efetivoId)).limit(1);
    if (!p) return { ok: false, erro: "Pessoa não encontrada." };
  } else {
    const nome = (r.data.nome ?? "").toUpperCase();
    const [existe] = await db.select({ id: efetivo.id }).from(efetivo).where(eq(efetivo.nome, nome)).limit(1);
    if (existe) {
      efetivoId = existe.id;
    } else {
      const [novo] = await db
        .insert(efetivo)
        .values({ nome, nomeGuerra: nome.split(" ")[0], equipe: "DELTA", situacao: "ATIVO" })
        .returning({ id: efetivo.id });
      efetivoId = novo.id;
    }
  }
  const campos = { sexo: r.data.sexo, nascimento: r.data.nascimento, inicio: r.data.inicio, incluido: true };
  await db
    .insert(tafPerfil)
    .values({ efetivoId, ...campos })
    .onConflictDoUpdate({ target: tafPerfil.efetivoId, set: { ...campos, atualizadoEm: new Date() } });
  revalidar();
  revalidatePath("/gestao", "layout");
  return { ok: true, mensagem: "Pessoa adicionada ao treinamento.", id: efetivoId };
}
