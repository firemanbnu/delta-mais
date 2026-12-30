import Link from "next/link";
import { CalendarCheck, ChevronRight, ClipboardList, Dumbbell, HeartPulse, ShieldCheck } from "lucide-react";

import { Indicador } from "@/components/desempenho/comum";
import { BotaoImprimir } from "@/components/escala/botao-imprimir";
import { SeloConceito, SeloSituacao } from "@/components/treinamento/comum";
import { FormInicio } from "@/components/treinamento/form-inicio";
import { AdicionarPessoa } from "@/components/treinamento/adicionar-pessoa";
import { BotaoLink } from "@/components/ui/link-button";
import { listarEfetivo } from "@/db/gestao";
import { lerInicioPrograma, listarAcompanhados, listarSessoes, todosRegistros } from "@/db/treinamento";
import { exigirGestao } from "@/lib/acesso-gestao";
import {
  EXERCICIOS,
  ORIENTACOES,
  ROTULO_CURTO_TESTE,
  ROTULO_TIPO_SESSAO,
  SEMANAS_PROGRAMA,
  TESTES,
  UNIDADE_TESTE,
  dataBR,
  duracaoDaSessao,
  ehSemanaDeAvaliacao,
  faseDaSemana,
  hojeSaoPaulo,
  inicioDaPessoa,
  periodoDaSemana,
  resumoMembro,
  rotuloAvaliacao,
  roteiroDaSemana,
  semanaDoPrograma,
  situacaoDaSemana,
  textoPrescricao,
  type TipoSessao,
} from "@/lib/taf";

export const dynamic = "force-dynamic";
export const metadata = { title: "Treinamento físico" };

export default async function PainelTreinamento() {
  await exigirGestao("/treinamento");
  const [{ inicio, definido }, membros, registros, sessoes, efetivoTodo] = await Promise.all([
    lerInicioPrograma(),
    listarAcompanhados(),
    todosRegistros(),
    listarSessoes(),
    listarEfetivo(),
  ]);

  const hoje = hojeSaoPaulo();
  const semanaReal = semanaDoPrograma(inicio, hoje);
  const semana = Math.min(Math.max(semanaReal, 1), SEMANAS_PROGRAMA);
  const fase = faseDaSemana(semana);
  const avaliacao = ehSemanaDeAvaliacao(semana);
  const periodo = periodoDaSemana(inicio, semana);
  const tipoDaSemana: TipoSessao = avaliacao ? "AVALIACAO" : "TREINO";
  const sessaoDaSemana = sessoes.find((s) => s.data >= periodo.de && s.data <= periodo.ate);

  const porPessoa = new Map<number, typeof registros>();
  for (const r of registros) {
    const lista = porPessoa.get(r.efetivoId) ?? [];
    lista.push(r);
    porPessoa.set(r.efetivoId, lista);
  }
  const linhas = membros.map((m) => {
    const inicioPessoa = inicioDaPessoa(m.perfil?.inicio ? String(m.perfil.inicio) : null, inicio);
    const semanaPessoa = semanaDoPrograma(inicioPessoa, hoje);
    return {
      ...m,
      inicioPessoa,
      individual: inicioPessoa !== inicio,
      semanaPessoa,
      resumo: resumoMembro(
        m.perfil ? { sexo: m.perfil.sexo, nascimento: m.perfil.nascimento ? String(m.perfil.nascimento) : null } : null,
        porPessoa.get(m.pessoa.id) ?? [],
        hoje,
        semanaPessoa,
      ),
    };
  });

  const aptos = linhas.filter((l) => l.resumo.situacao === "APTO").length;
  const semCadastro = linhas.filter((l) => !l.resumo.sexo || l.resumo.idade === null).length;
  const totalPresencas = linhas.reduce((s, l) => s + l.resumo.presenca.presente, 0);
  const totalFichas = linhas.reduce((s, l) => s + l.resumo.presenca.total, 0);
  const naLista = new Set(membros.map((m) => m.pessoa.id));
  const outros = efetivoTodo
    .filter((p) => p.situacao === "ATIVO" && !naLista.has(p.id))
    .map((p) => ({ id: p.id, nome: p.nome, detalhe: [p.funcao, p.equipe].filter(Boolean).join(" · ") }));

  const statusSemana =
    semanaReal < 1
      ? `Começa em ${dataBR(inicio)}`
      : semanaReal > SEMANAS_PROGRAMA
        ? "Programa de 6 meses concluído"
        : `Semana ${semana} de ${SEMANAS_PROGRAMA} · ${dataBR(periodo.de)} a ${dataBR(periodo.ate)}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Equipe Delta · {statusSemana}</p>
          <h1 className="text-2xl font-semibold tracking-tight">Treinamento físico</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Uma sessão leve por semana no plantão, baseada no Programa de Recuperação para o TAF da MedMais, para todos
            chegarem ao conceito NOR (Apto) nos três testes em 6 meses, sem tirar ninguém da prontidão.
          </p>
        </div>
        <div className="sem-impressao flex flex-wrap items-center gap-2">
          <BotaoLink
            size="sm"
            href={
              sessaoDaSemana
                ? `/treinamento/sessao?id=${sessaoDaSemana.id}`
                : `/treinamento/sessao?tipo=${tipoDaSemana}&data=${hoje >= periodo.de && hoje <= periodo.ate ? hoje : periodo.de}`
            }
          >
            <CalendarCheck data-icon="inline-start" />
            {sessaoDaSemana ? "Abrir sessão da semana" : avaliacao ? "Registrar avaliação" : "Registrar sessão"}
          </BotaoLink>
          <BotaoLink size="sm" variant="outline" href="/treinamento/plano">
            <ClipboardList data-icon="inline-start" />
            Plano de 6 meses
          </BotaoLink>
          <BotaoImprimir />
        </div>
      </header>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <FormInicio inicio={inicio} definido={definido} />
        {!definido ? (
          <p className="text-xs text-muted-foreground">
            Sugestão: semana 1 no primeiro plantão de janeiro. Confirme ou escolha outra data.
          </p>
        ) : null}
      </div>

      <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador rotulo="Aptos nos 3 testes" valor={`${aptos} de ${linhas.length}`} detalhe="pela última avaliação de cada um" />
        <Indicador
          rotulo="Presença"
          valor={totalFichas > 0 ? `${Math.round((totalPresencas / totalFichas) * 100)}%` : "—"}
          detalhe={`${sessoes.length} ${sessoes.length === 1 ? "sessão registrada" : "sessões registradas"}`}
        />
        <Indicador rotulo="Fase atual" valor={`${fase.numero}. ${fase.nome}`} detalhe={`semanas ${fase.inicio} a ${fase.fim}`} />
        <Indicador
          rotulo="Cadastro pendente"
          valor={String(semCadastro)}
          detalhe={semCadastro > 0 ? "sem sexo ou nascimento" : "todos com sexo e nascimento"}
        />
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border bg-card p-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <Dumbbell className="size-4 text-primary" aria-hidden />
            {avaliacao ? `${rotuloAvaliacao(semana)} (semana ${semana})` : `Sessão da semana ${semana}`}
            <span className="text-sm font-normal text-muted-foreground">· cerca de {duracaoDaSessao(semana)} min</span>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{avaliacao ? "Semana de avaliação: sem treino extra." : fase.foco}</p>
          <ol className="mt-3 space-y-2">
            {roteiroDaSemana(semana).map((b) => (
              <li key={b.titulo} className="flex gap-3 text-sm">
                <span className="w-14 shrink-0 text-right tabular-nums text-muted-foreground">{b.minutos} min</span>
                <span>
                  <span className="font-medium">{b.titulo}:</span> {b.descricao}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="size-4 text-primary" aria-hidden />
            Segurança e versões adaptadas
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {ORIENTACOES.slice(0, 4).map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1.5 text-sm">
            {TESTES.map((t) => (
              <div key={t}>
                <dt className="font-medium">{ROTULO_CURTO_TESTE[t]}</dt>
                <dd className="text-muted-foreground">{EXERCICIOS[t].alternativas.join(" · ")}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold">
            <HeartPulse className="size-4 text-primary" aria-hidden />
            Equipe
          </h2>
          <AdicionarPessoa opcoes={outros} inicioGeral={inicio} />
        </div>
        <div className="mt-2 overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr className="text-left">
                <th className="px-3 py-2 font-medium">Nome</th>
                <th className="px-2 py-2 font-medium">Idade</th>
                {TESTES.map((t) => (
                  <th key={t} className="px-2 py-2 font-medium">
                    {ROTULO_CURTO_TESTE[t]}
                  </th>
                ))}
                <th className="px-2 py-2 font-medium">Situação</th>
                <th className="px-2 py-2 font-medium">Presença</th>
                <th className="px-2 py-2 font-medium">Repetições desta semana</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map(({ pessoa, perfil, resumo, inicioPessoa, individual, semanaPessoa }) => (
                <tr key={pessoa.id} className="border-t">
                  <td className="px-3 py-2">
                    <Link href={`/treinamento/${pessoa.id}`} className="group inline-flex items-center gap-1 font-medium hover:underline">
                      {pessoa.nomeGuerra ?? pessoa.nome}
                      <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      {[
                        pessoa.funcao,
                        pessoa.equipe !== "DELTA" ? pessoa.equipe : null,
                        perfil?.adaptado ? "adaptado" : null,
                        individual ? `início ${dataBR(inicioPessoa)}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </td>
                  <td className="px-2 py-2 tabular-nums">
                    {resumo.idade !== null && resumo.sexo ? (
                      `${resumo.idade} · ${resumo.sexo}`
                    ) : (
                      <Link href={`/treinamento/${pessoa.id}`} className="text-xs text-amber-600 hover:underline dark:text-amber-400">
                        preencher
                      </Link>
                    )}
                  </td>
                  {TESTES.map((t) => (
                    <td key={t} className="px-2 py-2">
                      <SeloConceito conceito={resumo.conceitos[t]} valor={resumo.ultimo[t]} unidade={t === "CORRIDA" ? UNIDADE_TESTE[t] : undefined} />
                    </td>
                  ))}
                  <td className="px-2 py-2">
                    <SeloSituacao situacao={resumo.situacao} />
                  </td>
                  <td className="px-2 py-2 tabular-nums text-muted-foreground">
                    {resumo.presenca.total > 0 ? `${resumo.presenca.presente}/${resumo.presenca.total}` : "—"}
                  </td>
                  <td className="px-2 py-2 text-xs">
                    {(() => {
                      const s = situacaoDaSemana(semanaPessoa);
                      if (s === "ANTES") return <span className="text-muted-foreground">começa em {dataBR(inicioPessoa)}</span>;
                      if (s === "CONCLUIDO") return <span className="text-muted-foreground">programa concluído</span>;
                      if (s === "AVALIACAO") return <span className="text-muted-foreground">{rotuloAvaliacao(semanaPessoa).toLowerCase()}</span>;
                      return (
                        <>
                          {textoPrescricao(resumo.prescricao) ?? "—"}
                          {individual ? <span className="block text-muted-foreground">semana {semanaPessoa}</span> : null}
                        </>
                      );
                    })()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          As repetições de cada série são uma fração do índice NOR da pessoa (ou do último resultado, para quem já passou
          dele) e sobem devagar a cada fase. Quem não alcança faz o que conseguir com boa técnica.
        </p>
      </section>

      <section className="mt-6">
        <h2 className="font-semibold">Sessões registradas</h2>
        {sessoes.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Nenhuma sessão ainda. A primeira é a avaliação inicial, que dá o ponto de partida de cada um.
          </p>
        ) : (
          <ul className="mt-2 divide-y rounded-xl border">
            {sessoes.map((s) => {
              const sem = semanaDoPrograma(inicio, s.data);
              return (
                <li key={s.id}>
                  <Link href={`/treinamento/sessao?id=${s.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm hover:bg-secondary/50">
                    <span className="font-medium tabular-nums">{dataBR(s.data)}</span>
                    <span>{ROTULO_TIPO_SESSAO[s.tipo as TipoSessao] ?? s.tipo}</span>
                    {sem >= 1 && sem <= SEMANAS_PROGRAMA ? <span className="text-xs text-muted-foreground">semana {sem}</span> : null}
                    <span className="ml-auto text-xs text-muted-foreground">
                      {s.presentes} de {s.total} presentes
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
