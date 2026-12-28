import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { FormTp } from "@/components/gestao/form-tp";
import { ultimoTp } from "@/db/tp";
import { exigirGestao } from "@/lib/acesso-gestao";
import { novoRegistroTP } from "@/lib/tp";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nova verificação de TPs" };

export default async function NovaVerificacaoTP() {
  await exigirGestao();
  const base = novoRegistroTP(await ultimoTp());

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <Link href="/gestao/tp" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        Verificação de TPs
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Nova verificação</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Começa com os integrantes e os itens da última verificação. Ajuste o que mudou e salve.
      </p>
      <FormTp inicial={base} />
    </div>
  );
}
