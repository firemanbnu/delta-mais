import { and, asc, desc, eq, inArray, or } from "drizzle-orm";

import { compararNomes } from "../lib/gestao";
import { INICIO_PADRAO, type RegistroHistorico } from "../lib/taf";
import { getDb } from "./index";
import { efetivo, tafPerfil, tafPrograma, tafRegistros, tafSessoes, type Efetivo, type TafPerfil } from "./schema";

/** O treinamento é da Equipe Delta (mais quem for incluído, como o ferista). */
export const EQUIPE_TREINO = "DELTA" as const;

export type Acompanhado = { pessoa: Efetivo; perfil: TafPerfil | null };

export async function lerInicioPrograma(): Promise<{ inicio: string; definido: boolean }> {
  const [linha] = await getDb().select().from(tafPrograma).where(eq(tafPrograma.id, 1)).limit(1);
  return linha ? { inicio: String(linha.inicio), definido: true } : { inicio: INICIO_PADRAO, definido: false };
}

/** Integrantes ativos da Delta e os incluídos de outras equipes, em ordem alfabética. */
export async function listarAcompanhados(): Promise<Acompanhado[]> {
  const db = getDb();
  const perfis = await db.select().from(tafPerfil);
  const incluidos = perfis.filter((p) => p.incluido).map((p) => p.efetivoId);
  const daDelta = and(eq(efetivo.equipe, EQUIPE_TREINO), eq(efetivo.situacao, "ATIVO"));
  const pessoas = await db
    .select()
    .from(efetivo)
    .where(incluidos.length > 0 ? or(daDelta, inArray(efetivo.id, incluidos)) : daDelta);
  const porId = new Map(perfis.map((p) => [p.efetivoId, p]));
  return pessoas
    .sort((a, b) => compararNomes(a.nome, b.nome))
    .map((pessoa) => ({ pessoa, perfil: porId.get(pessoa.id) ?? null }));
}

export async function obterAcompanhado(id: number): Promise<Acompanhado | null> {
  const db = getDb();
  const [pessoa] = await db.select().from(efetivo).where(eq(efetivo.id, id)).limit(1);
  if (!pessoa) return null;
  const [perfil] = await db.select().from(tafPerfil).where(eq(tafPerfil.efetivoId, id)).limit(1);
  return { pessoa, perfil: perfil ?? null };
}

export type RegistroComPessoa = RegistroHistorico & {
  efetivoId: number;
  sessaoId: number;
  aerobioMin: number | null;
  observacao: string | null;
};

/** Todos os registros de todas as sessões (a equipe é pequena). */
export async function todosRegistros(efetivoId?: number): Promise<RegistroComPessoa[]> {
  const linhas = await getDb()
    .select({
      efetivoId: tafRegistros.efetivoId,
      sessaoId: tafRegistros.sessaoId,
      data: tafSessoes.data,
      tipo: tafSessoes.tipo,
      presente: tafRegistros.presente,
      flexoes: tafRegistros.flexoes,
      abdominais: tafRegistros.abdominais,
      corrida: tafRegistros.corrida,
      aerobioMin: tafRegistros.aerobioMin,
      adaptado: tafRegistros.adaptado,
      observacao: tafRegistros.observacao,
    })
    .from(tafRegistros)
    .innerJoin(tafSessoes, eq(tafRegistros.sessaoId, tafSessoes.id))
    .where(efetivoId ? eq(tafRegistros.efetivoId, efetivoId) : undefined)
    .orderBy(asc(tafSessoes.data));
  return linhas.map((l) => ({ ...l, data: String(l.data) }));
}

export async function listarSessoes() {
  const db = getDb();
  const sessoes = await db.select().from(tafSessoes).orderBy(desc(tafSessoes.data), desc(tafSessoes.id));
  const regs = await db
    .select({ sessaoId: tafRegistros.sessaoId, presente: tafRegistros.presente })
    .from(tafRegistros);
  const contagem = new Map<number, { presentes: number; total: number }>();
  for (const r of regs) {
    const c = contagem.get(r.sessaoId) ?? { presentes: 0, total: 0 };
    c.total += 1;
    if (r.presente) c.presentes += 1;
    contagem.set(r.sessaoId, c);
  }
  return sessoes.map((s) => ({
    ...s,
    data: String(s.data),
    ...(contagem.get(s.id) ?? { presentes: 0, total: 0 }),
  }));
}

export async function obterSessao(id: number) {
  const db = getDb();
  const [sessao] = await db.select().from(tafSessoes).where(eq(tafSessoes.id, id)).limit(1);
  if (!sessao) return null;
  const registros = await db.select().from(tafRegistros).where(eq(tafRegistros.sessaoId, id));
  return { sessao: { ...sessao, data: String(sessao.data) }, registros };
}
