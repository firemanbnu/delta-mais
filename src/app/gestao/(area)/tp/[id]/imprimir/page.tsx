import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { BotaoPdfRelatorio } from "@/components/gestao/botao-pdf-relatorio";
import { DocumentoTP } from "@/components/gestao/documento-tp";
import { dataBR } from "@/components/gestao/comum";
import { buscarTp } from "@/db/tp";
import { exigirGestao } from "@/lib/acesso-gestao";

export const dynamic = "force-dynamic";
export const metadata = { title: "PDF da verificação de TPs" };

export default async function ImprimirVerificacaoTP({ params }: PageProps<"/gestao/tp/[id]/imprimir">) {
  await exigirGestao();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const registro = await buscarTp(id);
  if (!registro) notFound();

  const nome = `TPs ${dataBR(registro.data).replaceAll("/", "-")} ${registro.horario.replace(":", "h")} ${registro.equipe}.pdf`;

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6">
      <Link href="/gestao/tp" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        Verificação de TPs
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <BotaoPdfRelatorio alvoId="documento-tp" nomeArquivo={nome} titulo="Checklist de TPs" paisagem />
        <Link href={`/gestao/tp/${registro.id}`} className="text-sm underline underline-offset-4">
          Editar
        </Link>
      </div>
      <div className="mt-4 overflow-x-auto rounded-xl border bg-white">
        <DocumentoTP registro={registro} />
      </div>
    </div>
  );
}
