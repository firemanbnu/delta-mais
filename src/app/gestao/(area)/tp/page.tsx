import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";

import { listarTp } from "@/db/tp";
import { dataBR } from "@/components/gestao/comum";
import { exigirGestao } from "@/lib/acesso-gestao";
import { ROTULO_EQUIPE_TP } from "@/lib/tp";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verificação de TPs" };

export default async function VerificacoesTP() {
  await exigirGestao();
  const registros = await listarTp();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <Link href="/gestao" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        Gestão
      </Link>

      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Verificação de TPs</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Checklist MMS.BR.ST.FOR.007. A nova verificação começa com os integrantes e os itens da última.
          </p>
        </div>
        <Link
          href="/gestao/tp/nova"
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"
        >
          <Plus className="size-4" aria-hidden />
          Nova verificação
        </Link>
      </div>

      {registros.length === 0 ? (
        <p className="mt-6 rounded-xl border p-4 text-sm text-muted-foreground">Nenhuma verificação salva ainda.</p>
      ) : (
        <ul className="mt-6 divide-y rounded-xl border">
          {registros.map((r) => {
            const nao = r.itens.filter((i) => i.situacao === "S" || i.situacao === "N").length;
            const naoConformes = r.itens.filter((i) => i.integrantes.length > 0).length;
            return (
              <li key={r.id ?? `${r.data}-${r.horario}`} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium">
                    {dataBR(r.data)} · {r.horario} · {ROTULO_EQUIPE_TP[r.equipe]}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {r.local} · {naoConformes} {naoConformes === 1 ? "item com observação" : "itens com observação"}
                    {nao === 0 ? " · sem respostas" : ""}
                  </p>
                </div>
                <div className="flex gap-2 text-sm">
                  <Link className="underline underline-offset-4" href={`/gestao/tp/${r.id}`}>
                    Editar
                  </Link>
                  <Link className="underline underline-offset-4" href={`/gestao/tp/${r.id}/imprimir`}>
                    Imprimir / PDF
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
