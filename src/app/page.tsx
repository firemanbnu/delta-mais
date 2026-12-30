import Link from "next/link";
import { CalendarRange, ChartNoAxesCombined, ChevronRight, ClipboardList, Dumbbell, GraduationCap, Lock, Sunrise } from "lucide-react";

import { lerConfiguracoes } from "@/db/repositorio";
import {
  ehNoiteDeServico,
  formatarDataBR,
  proximaNoiteDeServico,
  somarDias,
} from "@/lib/calendario";

export const dynamic = "force-dynamic";
export const metadata = { title: "Delta Mais" };

/** Entrada do app: o usuário escolhe se vai trabalhar nas escalas ou na gestão. */
export default async function Entrada() {
  const config = await lerConfiguracoes();
  const hoje = new Date();
  const emServico = ehNoiteDeServico(hoje, config.dataAncora, config.noiteDeServico);
  const proxima = proximaNoiteDeServico(
    emServico ? somarDias(hoje, 1) : hoje,
    config.dataAncora,
    config.noiteDeServico,
  );

  const areas = [
    {
      href: "/dia",
      titulo: "Painel do dia",
      descricao:
        "Plantão atual e os próximos 3: PTR-BA, trocas de serviço e atestados.",
      detalhe: "Área protegida por senha.",
      icone: Sunrise,
      cor: "text-amber-500 bg-amber-500/10",
    },
    {
      href: "/ptrba",
      titulo: "Programação de PTR-BA",
      descricao:
        "Cronograma mensal dos treinamentos e rodízio dos instrutores: cada mês todos descem uma linha.",
      detalhe: "Área protegida por senha.",
      icone: GraduationCap,
      cor: "text-lime-500 bg-lime-500/10",
    },
    {
      href: "/plantao",
      titulo: "Escalas",
      descricao:
        "Escala mensal das viaturas, rádio, faxina e abastecimento; férias, atestados e impressão.",
      detalhe: emServico
        ? "A Delta está de plantão hoje."
        : `Próxima noite de serviço: ${formatarDataBR(proxima)}.`,
      icone: CalendarRange,
      cor: "text-orange-500 bg-orange-500/10",
    },
    {
      href: "/gestao",
      titulo: "Gestão",
      descricao:
        "Efetivo de todas as equipes e controle de vencimento e entrega de documentos.",
      detalhe: "Área protegida por senha.",
      icone: ClipboardList,
      cor: "text-sky-500 bg-sky-500/10",
    },
    {
      href: "/desempenho",
      titulo: "Avaliação de desempenho",
      descricao:
        "Formulário da empresa para a Equipe Delta, painéis individuais e da equipe e sugestões de desenvolvimento.",
      detalhe: "Área protegida por senha.",
      icone: ChartNoAxesCombined,
      cor: "text-emerald-500 bg-emerald-500/10",
    },
    {
      href: "/treinamento",
      titulo: "Treinamento físico",
      descricao:
        "Uma sessão leve por semana para a Delta chegar aos índices do TAF em 6 meses: visão da equipe, ficha individual e registro das sessões.",
      detalhe: "Área protegida por senha.",
      icone: Dumbbell,
      cor: "text-rose-500 bg-rose-500/10",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:py-14">
      <header>
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
            emServico
              ? "bg-orange-500/15 text-orange-600 dark:text-orange-300"
              : "bg-secondary text-muted-foreground"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${emServico ? "animate-pulse bg-orange-500" : "bg-muted-foreground"}`}
            aria-hidden
          />
          {emServico ? "Equipe Delta de plantão hoje" : `Próxima noite de serviço: ${formatarDataBR(proxima)}`}
        </span>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">No que você vai trabalhar?</h1>
        <p className="mt-2 text-muted-foreground">SESCINC SBNF · Equipe Delta</p>
      </header>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {areas.map(({ href, titulo, descricao, detalhe, icone: Icone, cor }) => (
          <Link
            key={href}
            href={href}
            className="group flex flex-col rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-lg"
          >
            <span className={`flex size-12 items-center justify-center rounded-xl ring-1 ring-inset ring-current/15 ${cor}`}>
              <Icone className="size-6" aria-hidden />
            </span>
            <span className="mt-5 flex items-center gap-1 text-lg font-semibold">
              {titulo}
              <ChevronRight
                className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </span>
            <span className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{descricao}</span>
            <span className="mt-5 flex items-center gap-1.5 border-t pt-4 text-xs text-muted-foreground">
              {href !== "/plantao" ? <Lock className="size-3" aria-hidden /> : null}
              {detalhe}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
