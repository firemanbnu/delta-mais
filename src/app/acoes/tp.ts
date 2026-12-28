"use server";

import { revalidatePath } from "next/cache";

import { salvarTp } from "@/db/tp";
import { exigirGestao } from "@/lib/acesso-gestao";
import { validarRegistroTP } from "@/lib/tp";

export type ResultadoTP = { ok: true; id: number } | { ok: false; erro: string };

/** Salva a verificação de TPs. `registro` chega como JSON do formulário. */
export async function salvarTpAction(_estado: ResultadoTP | null, dados: FormData): Promise<ResultadoTP> {
  await exigirGestao();

  let bruto: unknown;
  try {
    bruto = JSON.parse(String(dados.get("registro") ?? ""));
  } catch {
    return { ok: false, erro: "Os dados do formulário não chegaram. Tente de novo." };
  }

  const validado = validarRegistroTP(bruto);
  if (!validado.ok) return { ok: false, erro: validado.erro };

  try {
    const id = await salvarTp(validado.valor.id, validado.valor);
    revalidatePath("/gestao/tp");
    return { ok: true, id };
  } catch {
    return { ok: false, erro: "Não foi possível salvar. Tente de novo." };
  }
}
