import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { FormTp } from "@/components/gestao/form-tp";
import { buscarTp } from "@/db/tp";
import { exigirGestao } from "@/lib/acesso-gestao";

export const dynamic = "force-dynamic";
export const metadata = { title: "Editar verificação de TPs" };

export default async function EditarVerificacaoTP({ params }: PageProps<"/gestao/tp/[id]">) {
  await exigirGestao();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const registro = await buscarTp(id);
  if (!registro) notFound();

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <Link href="/gestao/tp" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        Verificação de TPs
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Editar verificação</h1>
      <FormTp inicial={registro} />
    </div>
  );
}
