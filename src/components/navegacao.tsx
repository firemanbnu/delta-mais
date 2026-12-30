"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import {
  BookCheck,
  CalendarDays,
  CalendarRange,
  ChartNoAxesCombined,
  ClipboardList,
  Dumbbell,
  FileBarChart,
  FileCheck2,
  Flame,
  House,
  Moon,
  Sun,
  LayoutDashboard,
  Sunrise,
  GraduationCap,
  Settings,
  Truck,
  UserRound,
  UsersRound,
} from "lucide-react";

const ITENS_ESCALAS = [
  { href: "/plantao", rotulo: "Painel", icone: LayoutDashboard },
  { href: "/dia", rotulo: "Painel do dia", icone: Sunrise },
  { href: "/escala", rotulo: "Escalas", icone: CalendarRange },
  { href: "/pessoas", rotulo: "Quadro", icone: UserRound },
  { href: "/ausencias", rotulo: "Férias e atestados", icone: CalendarDays },
  { href: "/postos", rotulo: "Vagas", icone: Truck },
  { href: "/configuracoes", rotulo: "Configurações", icone: Settings },
] as const;

const ITENS_GESTAO = [
  { href: "/gestao", rotulo: "Gestão", icone: LayoutDashboard },
  { href: "/gestao/documentos", rotulo: "Documentos", icone: FileCheck2 },
  { href: "/gestao/relatorios", rotulo: "Relatórios", icone: FileBarChart },
  { href: "/gestao/catalogo", rotulo: "Catálogo", icone: BookCheck },
  { href: "/gestao/efetivo", rotulo: "Efetivo", icone: UsersRound },
] as const;

const ITENS_DIA = [
  { href: "/dia", rotulo: "Painel do dia", icone: Sunrise },
  { href: "/ptrba", rotulo: "PTR-BA", icone: GraduationCap },
  { href: "/plantao", rotulo: "Escalas", icone: CalendarRange },
  { href: "/ausencias", rotulo: "Férias e atestados", icone: CalendarDays },
  { href: "/gestao", rotulo: "Gestão", icone: LayoutDashboard },
] as const;

const ITENS_DESEMPENHO = [
  { href: "/desempenho", rotulo: "Painel da equipe", icone: ChartNoAxesCombined },
  { href: "/desempenho/colegas", rotulo: "Avaliação pelos colegas", icone: UsersRound },
  { href: "/gestao", rotulo: "Gestão", icone: LayoutDashboard },
] as const;

const ITENS_TREINO = [
  { href: "/treinamento", rotulo: "Equipe", icone: Dumbbell },
  { href: "/treinamento/plano", rotulo: "Plano de 6 meses", icone: ClipboardList },
  { href: "/ptrba", rotulo: "PTR-BA", icone: GraduationCap },
  { href: "/gestao", rotulo: "Gestão", icone: LayoutDashboard },
] as const;

/** Item ativo: a rota exata ou uma subrota dela, sem confundir "/gestao" com as filhas. */
function itemAtivo(pathname: string, href: string, itens: readonly { href: string }[]): boolean {
  if (pathname === href) return true;
  if (!pathname.startsWith(`${href}/`)) return false;
  // Se outro item for mais específico para essa rota, ele é o ativo.
  return !itens.some((i) => i.href !== href && i.href.startsWith(href) && pathname.startsWith(i.href));
}

/** Alterna entre o tema escuro e o claro. Renderiza só depois de montar, para não divergir do servidor. */
function AlternarTema() {
  const { resolvedTheme, setTheme } = useTheme();
  const montado = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const escuro = !montado || resolvedTheme !== "light";
  return (
    <button
      type="button"
      onClick={() => setTheme(escuro ? "light" : "dark")}
      aria-label={escuro ? "Mudar para o tema claro" : "Mudar para o tema escuro"}
      title={escuro ? "Tema claro" : "Tema escuro"}
      className="ml-auto flex size-9 shrink-0 items-center justify-center rounded-full border bg-card text-muted-foreground transition-colors hover:text-foreground md:ml-0"
    >
      {escuro ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
    </button>
  );
}

export function Navegacao() {
  const pathname = usePathname();
  const naGestao = pathname.startsWith("/gestao");
  const noDesempenho = pathname.startsWith("/desempenho");
  const noTreino = pathname === "/treinamento" || pathname.startsWith("/treinamento/");
  const noDia =
    pathname === "/dia" ||
    pathname.startsWith("/dia/") ||
    pathname === "/ptrba" ||
    pathname.startsWith("/ptrba/");
  const naEntrada = pathname === "/";
  const itens = noTreino
    ? ITENS_TREINO
    : noDia
    ? ITENS_DIA
    : noDesempenho
      ? ITENS_DESEMPENHO
      : naGestao
        ? ITENS_GESTAO
        : ITENS_ESCALAS;

  // Link de formulário enviado aos colegas: nenhuma navegação para o resto do sistema.
  if (pathname.startsWith("/avaliar")) return null;

  const area = noTreino
    ? "Treinamento físico"
    : noDia
    ? "Painel do dia"
    : noDesempenho
      ? "Avaliação de desempenho"
      : naGestao
        ? "Gestão do efetivo"
        : "Plantão noturno 12x36";

  return (
    <header className="sem-impressao sticky top-0 z-40 border-b bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:gap-5">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 text-white shadow-sm shadow-orange-500/30">
              <Flame className="size-5" aria-hidden />
            </span>
            <span className="leading-tight">
              <span className="block font-semibold tracking-tight">Delta Mais</span>
              <span className="hidden text-xs text-muted-foreground sm:block">{area}</span>
            </span>
          </Link>
          <AlternarTema />
        </div>

        {naEntrada ? null : (
          /* No celular o menu fica numa linha só e rola para o lado. */
          <nav
            aria-label="Principal"
            className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 text-sm [scrollbar-width:none] md:mx-0 md:ml-auto md:flex-wrap md:justify-end md:overflow-visible md:px-0"
          >
            <Link
              href="/"
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <House className="size-4" aria-hidden />
              Início
            </Link>
            {itens.map(({ href, rotulo, icone: Icone }) => {
              const ativo = itemAtivo(pathname, href, itens);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={ativo ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 transition-colors ${
                    ativo
                      ? "bg-primary/15 font-medium text-primary"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <Icone className="size-4" aria-hidden />
                  {rotulo}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
