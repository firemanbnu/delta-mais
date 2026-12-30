import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChartLine, Dumbbell, FileText, History, Target, UserRound } from "lucide-react";

import { BotaoImprimir } from "@/components/escala/botao-imprimir";
import { BotaoLink } from "@/components/ui/link-button";
import { BarraTeste, SeloConceito, SeloSituacao } from "@/components/treinamento/comum";
import { FormPerfil } from "@/components/treinamento/form-perfil";
import { GraficoEvolucao } from "@/components/treinamento/grafico-evolucao";
import { lerInicioPrograma, obterAcompanhado, todosRegistros } from "@/db/treinamento";
import { exigirGestao } from "@/lib/acesso-gestao";
import {
  EXERCICIOS,
  ROTULO_CONCEITO,
  ROTULO_TESTE,
  ROTULO_TIPO_SESSAO,
  SEMANAS_PROGRAMA,
  TESTES,
  UNIDADE_TESTE,
  avaliacoesDe,
  classificar,
  dataBR,
  ehSemanaDeAvaliacao,
  hojeSaoPaulo,
  idadeEm,
  inicioDaPessoa,
  limitesDe,
  mesDaSemana,
  metaDoMes,
  resumoMembro,
  semanaDoPrograma,
  valorDoTeste,
  type TipoSessao,
} from "@/lib/taf";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ficha individual · Treinamento físico" };

export default async function FichaTreinamento({ params }: PageProps<"/treinamento/[id]">) {
  const id = Number((await params).id);
  await exigirGestao(`/treinamento/${id}`);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [membro, registros, { inicio }] = await Promise.all([obterAcompanhado(id), todosRegistros(id), lerInicioPrograma()]);
  if (!membro) notFound();
  const { pessoa, perfil } = membro;
  const nascimento = perfil?.nascimento ? String(perfil.nascimento) : null;
  const hoje = hojeSaoPaulo();
  const inicioPessoa = inicioDaPessoa(perfil?.inicio ? String(perfil.inicio) : null, inicio);
  const semanaReal = semanaDoPrograma(inicioPessoa, hoje);
  const semana = Math.min(Math.max(semanaReal, 1), SEMANAS_PROGRAMA);
  const mes = semanaReal < 1 ? 0 : mesDaSemana(semana);
  const resumo = resumoMembro(perfil ? { sexo: perfil.sexo, nascimento } : null, registros, hoje, semana);
  const avaliacoesEmOrdem = avaliacoesDe(registros);
  const avaliacoes = [...avaliacoesEmOrdem].reverse();
  const treinos = registros.filter((r) => r.tipo === "TREINO").reverse();
  const completo = resumo.sexo !== null && resumo.idade !== null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <Link href="/treinamento" className="sem-impressao inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Equipe
      </Link>
      <header className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">
            {[
              pessoa.funcao,
              pessoa.equipe,
              resumo.idade !== null ? `${resumo.idade} anos` : null,
              `início ${dataBR(inicioPessoa)}${inicioPessoa !== inicio ? " (individual)" : ""}`,
              semanaReal >= 1 && semanaReal <= SEMANAS_PROGRAMA ? `semana ${semanaReal} de ${SEMANAS_PROGRAMA}` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">{pessoa.nome}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <SeloSituacao situacao={resumo.situacao} />
            {perfil?.adaptado ? <span className="rounded-md bg-violet-500/15 px-1.5 py-0.5 text-xs font-medium text-violet-700 dark:text-violet-300">Versão adaptada</span> : null}
            <span className="text-muted-foreground">
              Presença: {resumo.presenca.total > 0 ? `${resumo.presenca.presente} de ${resumo.presenca.total} sessões` : "nenhuma sessão ainda"}
            </span>
          </div>
        </div>
        <div className="sem-impressao flex flex-wrap gap-2">
          <BotaoLink size="sm" href={`/treinamento/${pessoa.id}/plano`}>
            <FileText data-icon="inline-start" />
            Plano da pessoa
          </BotaoLink>
          <BotaoImprimir />
        </div>
      </header>

      <section className="mt-5 rounded-xl border bg-card p-4">
        <h2 className="mb-3 flex items-center gap-2 font-semibold">
          <UserRound className="size-4 text-primary" aria-hidden /> Dados para o treinamento
        </h2>
        <FormPerfil
          efetivoId={pessoa.id}
          sexo={perfil?.sexo ?? null}
          nascimento={nascimento}
          inicio={perfil?.inicio ? String(perfil.inicio) : null}
          inicioGeral={inicio}
          adaptado={perfil?.adaptado ?? false}
          observacao={perfil?.observacao ?? null}
          incluido={Boolean(perfil?.incluido) && pessoa.equipe !== "DELTA"}
        />
      </section>

      {completo && resumo.sexo && resumo.idade !== null ? (
        <>
          <section className="mt-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <ChartLine className="size-4 text-primary" aria-hidden /> Evolução nas avaliações
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Cada ponto é uma avaliação (roxo: feita na versão adaptada). As faixas coloridas são as da tabela do TAF para a
              idade atual; a linha escura é o NOR (Apto) e a tracejada azul, a meta do mês.
            </p>
            <div className="mt-2 grid gap-3 md:grid-cols-3">
              {TESTES.map((t) => {
                const l = limitesDe(resumo.sexo!, resumo.idade!, t);
                const pontos = avaliacoesEmOrdem.flatMap((a) => {
                  const v = valorDoTeste(a, t);
                  return v === null ? [] : [{ data: a.data, valor: v, adaptado: a.adaptado }];
                });
                return (
                  <GraficoEvolucao
                    key={t}
                    titulo={ROTULO_TESTE[t]}
                    unidade={UNIDADE_TESTE[t]}
                    limites={l}
                    pontos={pontos}
                    meta={mes > 0 ? metaDoMes(resumo.inicial[t], l.NOR, mes) : null}
                  />
                );
              })}
            </div>
          </section>

          <section className="mt-5 rounded-xl border bg-card p-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <Target className="size-4 text-primary" aria-hidden /> Metas e evolução
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Traço escuro: índice NOR (Apto). Traço azul: meta deste mês, que sobe em passos iguais do resultado inicial até o
              NOR no 6º mês.
            </p>
            <div className="mt-3 grid gap-5 md:grid-cols-3">
              {TESTES.map((t) => {
                const l = limitesDe(resumo.sexo!, resumo.idade!, t);
                const meta = mes > 0 ? metaDoMes(resumo.inicial[t], l.NOR, mes) : null;
                const valor = resumo.ultimo[t];
                return (
                  <div key={t}>
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium">{ROTULO_TESTE[t]}</span>
                      <SeloConceito conceito={resumo.conceitos[t]} valor={valor} unidade={UNIDADE_TESTE[t]} />
                    </div>
                    <BarraTeste valor={valor} nor={l.NOR} mac={l.MAC} meta={meta} conceito={resumo.conceitos[t]} />
                    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                      <dt className="text-muted-foreground">Inicial</dt>
                      <dd className="text-right tabular-nums">{resumo.inicial[t] ?? "—"}</dd>
                      <dt className="text-muted-foreground">Meta do mês {mes > 0 ? mes : ""}</dt>
                      <dd className="text-right tabular-nums">{meta ?? "—"}</dd>
                      <dt className="text-muted-foreground">Apto (NOR)</dt>
                      <dd className="text-right tabular-nums">a partir de {l.NOR}</dd>
                      <dt className="text-muted-foreground">ACN / MAC</dt>
                      <dd className="text-right tabular-nums">
                        {l.ACN} / {l.MAC}
                      </dd>
                    </dl>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="mt-5 rounded-xl border bg-card p-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <Dumbbell className="size-4 text-primary" aria-hidden /> Semana {semana}
            </h2>
            {semanaReal < 1 ? (
              <p className="mt-1 text-sm text-muted-foreground">Começa em {dataBR(inicioPessoa)}, com a avaliação inicial.</p>
            ) : ehSemanaDeAvaliacao(semana) ? (
              <p className="mt-1 text-sm text-muted-foreground">Semana de avaliação: os três testes, sem treino extra.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {resumo.prescricao?.map((p) => (
                  <li key={p.teste}>
                    <span className="font-medium">{EXERCICIOS[p.teste].nome}:</span> {p.series} séries de {p.repeticoes}
                    {perfil?.adaptado ? <span className="text-muted-foreground"> (na versão adaptada: {EXERCICIOS[p.teste].alternativas[1].toLowerCase()})</span> : null}
                  </li>
                ))}
              </ul>
            )}
            {perfil?.observacao ? <p className="mt-2 text-sm text-muted-foreground">Adaptação: {perfil.observacao}</p> : null}
          </section>
        </>
      ) : (
        <p className="mt-5 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Preencha sexo e data de nascimento para ver as metas, a classificação e as repetições da semana.
        </p>
      )}

      <section className="mt-5 rounded-xl border bg-card p-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <History className="size-4 text-primary" aria-hidden /> Avaliações
        </h2>
        {avaliacoes.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Nenhuma avaliação registrada.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="text-left">
                  <th className="py-1.5 pr-2 font-medium">Data</th>
                  {TESTES.map((t) => (
                    <th key={t} className="px-2 py-1.5 font-medium">
                      {ROTULO_TESTE[t]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {avaliacoes.map((a) => (
                  <tr key={a.data} className="border-t">
                    <td className="py-1.5 pr-2 tabular-nums">
                      {dataBR(a.data)}
                      {a.adaptado ? <span className="ml-1 text-xs text-muted-foreground">adaptado</span> : null}
                    </td>
                    {TESTES.map((t) => {
                      const v = valorDoTeste(a, t);
                      const c =
                        v !== null && resumo.sexo && nascimento ? classificar(resumo.sexo, idadeEm(nascimento, a.data), t, v) : null;
                      return (
                        <td key={t} className="px-2 py-1.5" title={c ? ROTULO_CONCEITO[c] : undefined}>
                          <SeloConceito conceito={c} valor={v} unidade={UNIDADE_TESTE[t]} />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <h3 className="mt-4 text-sm font-medium">Treinos</h3>
        {treinos.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">Nenhum treino registrado.</p>
        ) : (
          <ul className="mt-1 divide-y text-sm">
            {treinos.map((r) => (
              <li key={`${r.sessaoId}`} className="flex flex-wrap gap-x-3 py-1.5">
                <Link href={`/treinamento/sessao?id=${r.sessaoId}`} className="tabular-nums hover:underline">
                  {dataBR(r.data)}
                </Link>
                <span className={r.presente ? "" : "text-muted-foreground"}>
                  {r.presente ? ROTULO_TIPO_SESSAO[r.tipo as TipoSessao] : "Ausente"}
                </span>
                {r.presente ? (
                  <span className="text-muted-foreground">
                    {[r.flexoes !== null ? `${r.flexoes} flexões` : null, r.abdominais !== null ? `${r.abdominais} abdominais` : null, r.aerobioMin !== null ? `${r.aerobioMin} min aeróbio` : null, r.adaptado ? "adaptado" : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                ) : null}
                {r.observacao ? <span className="text-muted-foreground">({r.observacao})</span> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
