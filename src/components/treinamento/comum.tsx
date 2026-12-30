import { ROTULO_CONCEITO, conceitoApto, type Conceito } from "@/lib/taf";

export function corConceito(c: Conceito | null | undefined): string {
  switch (c) {
    case "MAC":
      return "bg-emerald-500/25 text-emerald-800 dark:text-emerald-200";
    case "ACN":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    case "NOR":
      return "bg-sky-500/15 text-sky-700 dark:text-sky-300";
    case "ABN":
      return "bg-orange-500/20 text-orange-700 dark:text-orange-300";
    case "MAB":
      return "bg-red-500/20 text-red-700 dark:text-red-300";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function SeloConceito({ conceito, valor, unidade }: { conceito?: Conceito | null; valor?: number | null; unidade?: string }) {
  if (!conceito) {
    return <span className="text-xs text-muted-foreground">{valor ?? "—"}</span>;
  }
  return (
    <span
      title={`${ROTULO_CONCEITO[conceito]} · ${conceitoApto(conceito) ? "Apto" : "Não apto"}`}
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums ${corConceito(conceito)}`}
    >
      {valor !== null && valor !== undefined ? (
        <span>
          {valor}
          {unidade ? <span className="font-normal"> {unidade}</span> : null}
        </span>
      ) : null}
      <span className="font-semibold">{conceito}</span>
    </span>
  );
}

export function SeloSituacao({ situacao }: { situacao: "APTO" | "NAO_APTO" | "INCOMPLETO" | "SEM_DADOS" }) {
  const mapa = {
    APTO: ["Apto", "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"],
    NAO_APTO: ["Não apto", "bg-orange-500/20 text-orange-700 dark:text-orange-300"],
    INCOMPLETO: ["Faltam testes", "bg-muted text-muted-foreground"],
    SEM_DADOS: ["Sem avaliação", "bg-muted text-muted-foreground"],
  } as const;
  const [rotulo, cor] = mapa[situacao];
  return <span className={`inline-flex rounded-md px-1.5 py-0.5 text-xs font-medium ${cor}`}>{rotulo}</span>;
}

/** Barra de 0 até o MAC, com marcador do NOR (Apto) e da meta do mês. */
export function BarraTeste({
  valor,
  nor,
  mac,
  meta,
  conceito,
}: {
  valor: number | null | undefined;
  nor: number;
  mac: number;
  meta?: number | null;
  conceito?: Conceito | null;
}) {
  const topo = Math.max(mac, valor ?? 0) * 1.05;
  const pct = (n: number) => `${Math.min(100, (n / topo) * 100)}%`;
  const cor =
    conceito && conceitoApto(conceito) ? "bg-emerald-500" : conceito === "ABN" ? "bg-orange-500" : conceito ? "bg-red-500" : "bg-muted";
  return (
    <div className="relative mt-1 h-2.5 rounded-full bg-muted">
      {valor !== null && valor !== undefined ? (
        <div className={`h-2.5 rounded-full ${cor}`} style={{ width: pct(valor) }} />
      ) : null}
      <div
        className="absolute -top-1 h-4.5 w-0.5 rounded bg-foreground/70"
        style={{ left: `calc(${pct(nor)} - 1px)` }}
        title={`Apto (NOR) a partir de ${nor}`}
      />
      {meta !== null && meta !== undefined && meta < nor ? (
        <div
          className="absolute -top-1 h-4.5 w-0.5 rounded bg-sky-500"
          style={{ left: `calc(${pct(meta)} - 1px)` }}
          title={`Meta do mês: ${meta}`}
        />
      ) : null}
    </div>
  );
}
