import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { BotaoImprimir } from "@/components/escala/botao-imprimir";
import { corConceito } from "@/components/treinamento/comum";
import { lerInicioPrograma } from "@/db/treinamento";
import { exigirGestao } from "@/lib/acesso-gestao";
import {
  CONCEITOS,
  EXERCICIOS,
  FAIXAS_ETARIAS,
  FASES,
  ORIENTACOES,
  ROTULO_SEXO,
  ROTULO_TESTE,
  SEMANAS_PROGRAMA,
  SEXOS,
  TESTES,
  dataBR,
  ehSemanaDeAvaliacao,
  faseDaSemana,
  hojeSaoPaulo,
  periodoDaSemana,
  rotuloAvaliacao,
  semanaDoPrograma,
  tabelaDe,
} from "@/lib/taf";

export const dynamic = "force-dynamic";
export const metadata = { title: "Plano de 6 meses · Treinamento físico" };

export default async function PlanoTreinamento() {
  await exigirGestao("/treinamento/plano");
  const { inicio } = await lerInicioPrograma();
  const atual = semanaDoPrograma(inicio, hojeSaoPaulo());
  const semanas = Array.from({ length: SEMANAS_PROGRAMA }, (_, i) => i + 1);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/treinamento" className="sem-impressao inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Treinamento físico
      </Link>
      <header className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Equipe Delta · início em {dataBR(inicio)}</p>
          <h1 className="text-2xl font-semibold tracking-tight">Plano de 6 meses (1 sessão por semana)</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Adaptado do Programa de Recuperação para o TAF (PRTAF 1, MedMais), que prevê treinos 3x por semana. Aqui o
            volume é menor e cresce em 6 fases, com avaliação no início, no fim de cada mês e no fim do programa. As
            repetições de cada pessoa saem do índice NOR da sua tabela (sexo e faixa etária).
          </p>
        </div>
        <div className="sem-impressao">
          <BotaoImprimir />
        </div>
      </header>

      <section className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {FASES.map((f) => (
          <div key={f.numero} className="rounded-xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">
              Mês {f.numero} · semanas {f.inicio} a {f.fim}
            </p>
            <h2 className="font-semibold">{f.nome}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{f.foco}</p>
            <ul className="mt-2 space-y-0.5 text-sm">
              <li>
                Flexão e abdominal: {f.series} séries de {Math.round(f.fracao * 100)}% do NOR
              </li>
              <li>Aeróbio: {f.aerobio}</li>
              {f.complemento ? <li>Complemento: {f.complemento}</li> : null}
            </ul>
          </div>
        ))}
      </section>

      <section className="mt-6">
        <h2 className="font-semibold">Semana a semana</h2>
        <div className="mt-2 overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr className="text-left">
                <th className="px-3 py-2 font-medium">Semana</th>
                <th className="px-2 py-2 font-medium">Período</th>
                <th className="px-2 py-2 font-medium">Fase</th>
                <th className="px-2 py-2 font-medium">Sessão</th>
              </tr>
            </thead>
            <tbody>
              {semanas.map((s) => {
                const p = periodoDaSemana(inicio, s);
                const f = faseDaSemana(s);
                return (
                  <tr key={s} className={`border-t ${s === atual ? "bg-primary/10" : ""}`}>
                    <td className="px-3 py-1.5 tabular-nums">{s}</td>
                    <td className="px-2 py-1.5 tabular-nums text-muted-foreground">
                      {dataBR(p.de)} a {dataBR(p.ate)}
                    </td>
                    <td className="px-2 py-1.5">{f.nome}</td>
                    <td className="px-2 py-1.5">
                      {ehSemanaDeAvaliacao(s) ? (
                        <span className="font-medium">{rotuloAvaliacao(s)}</span>
                      ) : (
                        `${f.series} séries × ${Math.round(f.fracao * 100)}% do NOR · ${f.aerobio}`
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Orientações</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {ORIENTACOES.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Execução e versões mais leves</h2>
          <dl className="mt-2 space-y-2 text-sm">
            {TESTES.map((t) => (
              <div key={t}>
                <dt className="font-medium">{EXERCICIOS[t].nome}</dt>
                <dd className="text-muted-foreground">{EXERCICIOS[t].execucao}</dd>
                <dd className="mt-0.5">Mais leve: {EXERCICIOS[t].alternativas.join(" → ")}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="font-semibold">Tabelas de índices do TAF</h2>
        <p className="text-xs text-muted-foreground">Valor mínimo de cada conceito. Abaixo do ABN é MAB. Apto a partir do NOR.</p>
        <div className="mt-2 grid gap-4 lg:grid-cols-2">
          {SEXOS.flatMap((sexo) =>
            TESTES.map((t) => (
              <div key={`${sexo}-${t}`} className="overflow-x-auto rounded-xl border">
                <p className="bg-muted/50 px-3 py-1.5 text-xs font-medium">
                  {ROTULO_TESTE[t]} · {ROTULO_SEXO[sexo]}
                  {sexo === "F" && t === "FLEXAO" ? " (joelhos no chão)" : ""}
                </p>
                <table className="w-full text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-1 text-left font-medium">Idade</th>
                      {CONCEITOS.slice(1).map((c) => (
                        <th key={c} className="px-2 py-1 font-medium">
                          <span className={`rounded px-1 ${corConceito(c)}`}>{c}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tabelaDe(sexo, t).map((l, i) => (
                      <tr key={i} className="border-t">
                        <td className="px-3 py-1">{FAIXAS_ETARIAS[i]}</td>
                        <td className="px-2 py-1 text-center tabular-nums">{l.ABN}</td>
                        <td className="px-2 py-1 text-center font-semibold tabular-nums">{l.NOR}</td>
                        <td className="px-2 py-1 text-center tabular-nums">{l.ACN}</td>
                        <td className="px-2 py-1 text-center tabular-nums">{l.MAC}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )),
          )}
        </div>
      </section>
    </div>
  );
}
