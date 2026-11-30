import Link from "next/link";
import { ChevronLeft, ChevronRight, GraduationCap, Lock, RefreshCw } from "lucide-react";

import { BotaoImagemEscala } from "@/components/escala/botao-imagem-escala";
import { BotaoImprimir } from "@/components/escala/botao-imprimir";
import { BotaoAplicarInstrutores, EditorRodizio } from "@/components/ptrba/editor-rodizio";
import { FolhaPtrba, type NoiteFolha } from "@/components/ptrba/folha-ptrba";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ausenciasEntre, nomesDaEquipe, trocasEntre } from "@/db/painel-dia";
import { limitesDoMes, lerRodizio, programacaoDoMes } from "@/db/ptrba";
import { lerConfiguracoes } from "@/db/repositorio";
import { exigirGestao } from "@/lib/acesso-gestao";
import { DIAS_SEMANA, formatarDataBR, paraData } from "@/lib/calendario";
import { agoraNoFuso, ausenteNaNoite, plantoesDoPainel, programaPtrba, ptrbaEmDestaque } from "@/lib/painel-dia";
import { NOMES_MES, instrutoresDoMes, lerMes, numeroDoAssunto, somarMes } from "@/lib/ptrba";

export const dynamic = "force-dynamic";
export const metadata = { title: "Programação de PTR-BA" };

export default async function PaginaPtrba({ searchParams }: PageProps<"/ptrba">) {
  await exigirGestao("/ptrba");
  // Sem mês escolhido, abre no mês do próximo plantão que ainda não começou
  // (no fim do mês, já mostra o mês seguinte).
  const config = await lerConfiguracoes();
  const agora = agoraNoFuso();
  const plantoes = plantoesDoPainel({
    dataISO: agora.dataISO,
    minutos: agora.minutos,
    ancora: String(config.dataAncora),
    noite: config.noiteDeServico,
    turnoInicio: String(config.turnoInicio),
    turnoFim: String(config.turnoFim),
    quantidade: 2,
  });
  const proximoPlantao = plantoes[0].situacao === "EM_ANDAMENTO" ? plantoes[1].data : plantoes[0].data;
  const padrao = { ano: Number(proximoPlantao.slice(0, 4)), mes: Number(proximoPlantao.slice(5, 7)) };
  const alvo = lerMes(await searchParams, padrao);

  const limites = limitesDoMes(alvo.ano, alvo.mes);
  const [{ linhas, base }, programacao, nomes, ausencias, trocas] = await Promise.all([
    lerRodizio(),
    programacaoDoMes(alvo.ano, alvo.mes),
    nomesDaEquipe(),
    ausenciasEntre(limites.inicio, limites.fim),
    trocasEntre(limites.inicio, limites.fim),
  ]);
  const doMes = base ? instrutoresDoMes(linhas, base, alvo) : linhas;
  const porNumero = new Map(doMes.map((l) => [l.numero, l]));

  const noites = [...new Set(programacao.map((p) => String(p.data)))];
  const folha: NoiteFolha[] = noites.map((data) => ({
    data,
    linhas: programacao
      .filter((p) => String(p.data) === data)
      .map((p) => ({ ordem: p.ordem, assunto: p.assunto, instrutor: p.instrutor })),
    fora: [
      ...ausencias.filter((a) => ausenteNaNoite(a, data)).map((a) => a.nome.toUpperCase()),
      ...trocas.filter((t) => String(t.data) === data).map((t) => t.sai.toUpperCase()),
    ],
  }));
  const nomeMes = `${NOMES_MES[alvo.mes - 1]} ${alvo.ano}`;
  const anterior = somarMes(alvo, -1);
  const proximo = somarMes(alvo, 1);
  const link = (m: { ano: number; mes: number }) => `/ptrba?ano=${m.ano}&mes=${m.mes}`;

  const divergentes = programacao.filter((p) => {
    if (p.ordem === 0) return false;
    const n = numeroDoAssunto(p.assunto);
    const previsto = n !== null ? porNumero.get(n)?.instrutor : undefined;
    return previsto !== undefined && (previsto ?? null) !== (p.instrutor ?? null);
  }).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <header className="sem-impressao flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Equipe Delta · treinamentos recorrentes</p>
          <h1 className="text-2xl font-semibold tracking-tight">Programação de PTR-BA</h1>
        </div>
        <nav className="flex items-center gap-1" aria-label="Mês">
          <Link
            href={link(anterior)}
            className="rounded-md p-1.5 hover:bg-secondary"
            aria-label={`${NOMES_MES[anterior.mes - 1]} de ${anterior.ano}`}
          >
            <ChevronLeft className="size-4" />
          </Link>
          <span className="min-w-36 text-center font-medium">
            {NOMES_MES[alvo.mes - 1]} de {alvo.ano}
          </span>
          <Link
            href={link(proximo)}
            className="rounded-md p-1.5 hover:bg-secondary"
            aria-label={`${NOMES_MES[proximo.mes - 1]} de ${proximo.ano}`}
          >
            <ChevronRight className="size-4" />
          </Link>
        </nav>
      </header>

      <section className="sem-impressao mt-5 grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="size-4 text-orange-500" aria-hidden /> Instrutores do mês
            </CardTitle>
            <CardDescription>
              Todo mês cada instrutor desce uma linha; o último volta para o primeiro. Os assuntos
              fixos não mudam.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {doMes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum assunto cadastrado.</p>
            ) : (
              <table className="w-full text-sm">
                <tbody className="divide-y">
                  {doMes.map((l) => (
                    <tr key={l.numero}>
                      <td className="w-8 py-1.5 align-top text-xs tabular-nums text-muted-foreground">
                        {l.numero}.
                      </td>
                      <td
                        className={`py-1.5 pr-2 align-top ${
                          ptrbaEmDestaque(`${l.numero}. ${l.titulo}`)
                            ? "font-semibold text-green-700 dark:text-[#39ff14]"
                            : ""
                        }`}
                      >
                        {l.titulo}
                      </td>
                      <td className="py-1.5 text-right align-top font-medium whitespace-nowrap">
                        {l.instrutor ?? "—"}
                        {l.fixo ? (
                          <Badge variant="outline" className="ml-1.5 h-4 px-1 text-[10px]">
                            <Lock className="size-2.5" aria-hidden /> fixo
                          </Badge>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <EditorRodizio ano={alvo.ano} mes={alvo.mes} linhas={doMes} nomes={nomes} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="size-4 text-orange-500" aria-hidden /> Cronograma das noites
            </CardTitle>
            <CardDescription>
              PTR-BA de cada plantão da Delta no mês, como aparece no Painel do dia.
              {divergentes > 0
                ? ` ${divergentes} PTR-BA estão com instrutor diferente do rodízio.`
                : ""}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {noites.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Ainda não há cronograma gravado para este mês. Mande o cronograma ao Claude para
                carregar.
              </p>
            ) : (
              <>
                <div className="flex justify-end">
                  <BotaoAplicarInstrutores ano={alvo.ano} mes={alvo.mes} />
                </div>
                <ul className="divide-y">
                  {noites.map((data) => {
                    const linhasNoite = programacao.filter((p) => String(p.data) === data);
                    const prog = programaPtrba(linhasNoite);
                    return (
                      <li key={data} className="grid gap-1 py-2 sm:grid-cols-[7.5rem_1fr]">
                        <span className="text-sm font-medium">
                          {formatarDataBR(data)}
                          <span className="block text-xs font-normal text-muted-foreground">
                            {DIAS_SEMANA[paraData(data).getDay()]}
                          </span>
                        </span>
                        <ol className="space-y-0.5 text-sm">
                          {prog.instrucoes.map((x) => (
                            <li key={x.horario}>
                              <span className="mr-1.5 text-xs tabular-nums text-muted-foreground">
                                {x.horario}
                              </span>
                              <span
                                className={
                                  x.destaque ? "font-semibold text-green-700 dark:text-[#39ff14]" : undefined
                                }
                              >
                                {x.assunto}
                              </span>
                              {x.instrutor ? (
                                <span className="ml-1 text-xs font-medium text-orange-600 dark:text-orange-400">
                                  · {x.instrutor}
                                </span>
                              ) : null}
                            </li>
                          ))}
                        </ol>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </CardContent>
        </Card>
      </section>

      {folha.length > 0 ? (
        <section className="mt-6">
          <div className="sem-impressao mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold">Folha do mês para o WhatsApp</h2>
              <p className="text-sm text-muted-foreground">
                Uma página com todas as noites. Gere a imagem para mandar no grupo ou imprima/salve em PDF.
              </p>
            </div>
            <div className="flex gap-2">
              <BotaoImagemEscala
                alvoId="folha-ptrba"
                nomeArquivo={`PTR-BA-Delta-${alvo.ano}-${String(alvo.mes).padStart(2, "0")}.png`}
                titulo={`PTR-BA ${nomeMes}`}
              />
              <BotaoImprimir />
            </div>
          </div>
          {/* A margem automática fica num envoltório: na imagem, ela empurrava a folha para o lado. */}
          <div className="mx-auto max-w-4xl">
            <div id="folha-ptrba">
              <FolhaPtrba titulo={nomeMes} noites={folha} />
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
