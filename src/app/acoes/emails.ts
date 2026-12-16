"use server";

import { z } from "zod";

import { gestaoLiberada } from "@/lib/acesso-gestao";
import {
  arquivar,
  enviarParaLixeira,
  EmailLinha,
  gmailConfigurado,
  listarCaixa,
  marcarLida,
  responderConversa,
} from "@/lib/gmail";

type Resposta<T = undefined> = { ok: true; dados?: T } | { ok: false; erro: string };

const SEM_ACESSO = "Entre na Gestão para mexer nos e-mails.";
const SEM_CONFIG =
  "Gmail não conectado. Faltam as variáveis GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET e GMAIL_REFRESH_TOKEN na Vercel.";

async function erroDe(f: () => Promise<void>): Promise<Resposta> {
  try {
    await f();
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Falha ao falar com o Gmail." };
  }
}

/** Usado pela tela a cada 30 s para se manter atualizada. */
export async function listarEmailsAction(): Promise<
  Resposta<{ linhas: EmailLinha[]; atualizadoEm: string; podeEditar: boolean }>
> {
  if (!gmailConfigurado()) return { ok: false, erro: SEM_CONFIG };
  try {
    const linhas = await listarCaixa(30);
    return {
      ok: true,
      dados: { linhas, atualizadoEm: new Date().toISOString(), podeEditar: await gestaoLiberada() },
    };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Falha ao ler o Gmail." };
  }
}

const idConversa = z.string().regex(/^[a-f0-9]{8,32}$/i, "Conversa inválida.");

async function exigirAcesso(): Promise<string | null> {
  return (await gestaoLiberada()) ? null : SEM_ACESSO;
}

export async function marcarLidaAction(threadId: string, lida: boolean): Promise<Resposta> {
  const bloqueio = await exigirAcesso();
  if (bloqueio) return { ok: false, erro: bloqueio };
  const id = idConversa.safeParse(threadId);
  if (!id.success) return { ok: false, erro: id.error.issues[0].message };
  return erroDe(() => marcarLida(id.data, lida));
}

export async function arquivarAction(threadId: string): Promise<Resposta> {
  const bloqueio = await exigirAcesso();
  if (bloqueio) return { ok: false, erro: bloqueio };
  const id = idConversa.safeParse(threadId);
  if (!id.success) return { ok: false, erro: id.error.issues[0].message };
  return erroDe(() => arquivar(id.data));
}

/** Vai para a lixeira do Gmail (dá para recuperar por 30 dias). */
export async function lixeiraAction(threadId: string): Promise<Resposta> {
  const bloqueio = await exigirAcesso();
  if (bloqueio) return { ok: false, erro: bloqueio };
  const id = idConversa.safeParse(threadId);
  if (!id.success) return { ok: false, erro: id.error.issues[0].message };
  return erroDe(() => enviarParaLixeira(id.data));
}

export async function responderAction(threadId: string, texto: string): Promise<Resposta> {
  const bloqueio = await exigirAcesso();
  if (bloqueio) return { ok: false, erro: bloqueio };
  const id = idConversa.safeParse(threadId);
  if (!id.success) return { ok: false, erro: id.error.issues[0].message };
  const corpo = z
    .string()
    .trim()
    .min(1, "Escreva a resposta.")
    .max(10000, "Resposta muito longa.")
    .safeParse(texto);
  if (!corpo.success) return { ok: false, erro: corpo.error.issues[0].message };
  return erroDe(() => responderConversa(id.data, corpo.data));
}
