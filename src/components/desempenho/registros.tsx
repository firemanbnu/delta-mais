"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { NotebookPen, ThumbsDown, ThumbsUp, Trash2 } from "lucide-react";

import { adicionarRegistroAction, removerRegistroAction } from "@/app/acoes/desempenho-registros";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COMPETENCIAS } from "@/lib/desempenho";

export type Registro = {
  id: number;
  ciclo: number;
  data: string;
  tipo: string;
  competencia: number | null;
  texto: string;
};

function dataBR(iso: string) {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

function hojeISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

/**
 * Diário de desempenho: o avaliador anota fatos positivos e negativos ao longo
 * do ciclo e consulta tudo na hora de preencher a avaliação.
 */
export function RegistrosDesempenho({
  efetivoId,
  ciclo,
  registros: todos,
  compacto = false,
}: {
  efetivoId: number;
  ciclo: number;
  /** Todos os fatos da pessoa, de todos os ciclos. */
  registros: Registro[];
  /** Na tela do formulário: lista com rolagem para não empurrar as perguntas. */
  compacto?: boolean;
}) {
  const registros = todos.filter((r) => r.ciclo === ciclo);
  const anteriores = todos.filter((r) => r.ciclo !== ciclo);
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [tipo, setTipo] = useState<"POSITIVO" | "NEGATIVO">("POSITIVO");
  const [data, setData] = useState(hojeISO);
  const [competencia, setCompetencia] = useState("");
  const [texto, setTexto] = useState("");
  const [filtro, setFiltro] = useState<"TODOS" | "POSITIVO" | "NEGATIVO">("TODOS");

  const positivos = registros.filter((r) => r.tipo === "POSITIVO").length;
  const negativos = registros.length - positivos;
  const visiveis = registros.filter((r) => filtro === "TODOS" || r.tipo === filtro);
  const ciclosAnteriores = [...new Set(anteriores.map((r) => r.ciclo))].sort((a, b) => b - a);

  function salvar() {
    iniciar(async () => {
      const r = await adicionarRegistroAction({
        efetivoId,
        ciclo,
        data,
        tipo,
        competencia: competencia ? Number(competencia) : null,
        texto,
      });
      if (r.ok) {
        toast.success(r.mensagem);
        setTexto("");
        setCompetencia("");
        router.refresh();
      } else toast.error(r.erro);
    });
  }

  function remover(id: number) {
    if (!window.confirm("Remover esta anotação?")) return;
    iniciar(async () => {
      const r = await removerRegistroAction(id, efetivoId);
      if (r.ok) {
        toast.success(r.mensagem);
        router.refresh();
      } else toast.error(r.erro);
    });
  }

  return (
    <section className="rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          <NotebookPen className="size-4" aria-hidden /> Diário de desempenho · {ciclo}
        </h2>
        <div className="flex gap-1 text-xs" role="group" aria-label="Filtrar anotações">
          {(
            [
              ["TODOS", `Todos (${registros.length})`],
              ["POSITIVO", `Positivos (${positivos})`],
              ["NEGATIVO", `A melhorar (${negativos})`],
            ] as const
          ).map(([v, rotulo]) => (
            <button
              key={v}
              type="button"
              onClick={() => setFiltro(v)}
              className={`rounded-md px-2 py-1 ${filtro === v ? "bg-secondary font-medium" : "text-muted-foreground hover:bg-secondary/60"}`}
            >
              {rotulo}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Anote os fatos assim que acontecerem. Eles ficam no histórico da pessoa e aparecem nas próximas avaliações, para
        embasar a avaliação. Não vão para a planilha da empresa.
      </p>

      <form
        className="sem-impressao mt-3 space-y-2 rounded-lg bg-secondary/40 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          salvar();
        }}
      >
        <div className="flex flex-wrap gap-2">
          <div className="flex overflow-hidden rounded-md border" role="radiogroup" aria-label="Tipo">
            <button
              type="button"
              role="radio"
              aria-checked={tipo === "POSITIVO"}
              onClick={() => setTipo("POSITIVO")}
              className={`flex items-center gap-1 px-3 py-1.5 text-sm ${tipo === "POSITIVO" ? "bg-emerald-600 text-white" : "hover:bg-secondary"}`}
            >
              <ThumbsUp className="size-3.5" aria-hidden /> Positivo
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={tipo === "NEGATIVO"}
              onClick={() => setTipo("NEGATIVO")}
              className={`flex items-center gap-1 px-3 py-1.5 text-sm ${tipo === "NEGATIVO" ? "bg-red-600 text-white" : "hover:bg-secondary"}`}
            >
              <ThumbsDown className="size-3.5" aria-hidden /> A melhorar
            </button>
          </div>
          <Input
            type="date"
            aria-label="Data do fato"
            value={data}
            onChange={(e) => setData(e.target.value)}
            className="w-auto"
            required
          />
          <select
            aria-label="Competência relacionada"
            value={competencia}
            onChange={(e) => setCompetencia(e.target.value)}
            className="h-8 min-w-0 flex-1 rounded-lg border bg-transparent px-2 text-sm"
          >
            <option value="">Competência (opcional)</option>
            {COMPETENCIAS.map((c) => (
              <option key={c.numero} value={c.numero}>
                {c.numero}. {c.competencia}
              </option>
            ))}
          </select>
        </div>
        <textarea
          aria-label="O que aconteceu"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={2}
          required
          placeholder="O que aconteceu? Ex.: conduziu bem o reabastecimento do CCI no exercício, orientando os colegas."
          className="w-full rounded-lg border bg-transparent px-2.5 py-1.5 text-sm"
        />
        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={pendente || texto.trim().length < 3}>
            Anotar
          </Button>
        </div>
      </form>

      {visiveis.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {registros.length === 0 ? "Nenhuma anotação neste ciclo ainda." : "Nenhuma anotação neste filtro."}
        </p>
      ) : (
        <ul className={`mt-3 divide-y ${compacto ? "max-h-80 overflow-y-auto pr-1" : ""}`}>
          {visiveis.map((r) => {
            const comp = COMPETENCIAS.find((c) => c.numero === r.competencia);
            const positivo = r.tipo === "POSITIVO";
            return (
              <li key={r.id} className="flex items-start gap-2 py-2">
                <span
                  className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${positivo ? "bg-emerald-500/15 text-emerald-600" : "bg-red-500/15 text-red-600"}`}
                  aria-label={positivo ? "Positivo" : "A melhorar"}
                >
                  {positivo ? <ThumbsUp className="size-3.5" /> : <ThumbsDown className="size-3.5" />}
                </span>
                <span className="flex-1 text-sm">
                  <span className="block text-xs text-muted-foreground">
                    {dataBR(r.data)}
                    {comp ? ` · ${comp.numero}. ${comp.competencia}` : ""}
                  </span>
                  <span className="whitespace-pre-line">{r.texto}</span>
                </span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="sem-impressao"
                  disabled={pendente}
                  onClick={() => remover(r.id)}
                  aria-label="Remover anotação"
                >
                  <Trash2 />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      {anteriores.length > 0 ? (
        <details className="mt-4 rounded-lg border bg-secondary/30 p-3">
          <summary className="cursor-pointer text-sm font-medium">
            Histórico de ciclos anteriores ({anteriores.length})
          </summary>
          <div className="mt-2 space-y-4">
            {ciclosAnteriores.map((c) => (
              <div key={c}>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ciclo {c}</h3>
                <ul className="mt-1 divide-y">
                  {anteriores
                    .filter((r) => r.ciclo === c)
                    .map((r) => {
                      const comp = COMPETENCIAS.find((x) => x.numero === r.competencia);
                      const positivo = r.tipo === "POSITIVO";
                      return (
                        <li key={r.id} className="flex items-start gap-2 py-2 text-sm">
                          <span
                            className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${positivo ? "bg-emerald-500/15 text-emerald-600" : "bg-red-500/15 text-red-600"}`}
                            aria-label={positivo ? "Positivo" : "A melhorar"}
                          >
                            {positivo ? <ThumbsUp className="size-3.5" /> : <ThumbsDown className="size-3.5" />}
                          </span>
                          <span className="flex-1">
                            <span className="block text-xs text-muted-foreground">
                              {dataBR(r.data)}
                              {comp ? ` · ${comp.numero}. ${comp.competencia}` : ""}
                            </span>
                            <span className="whitespace-pre-line">{r.texto}</span>
                          </span>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ))}
          </div>
        </details>
      ) : null}
    </section>
  );
}
