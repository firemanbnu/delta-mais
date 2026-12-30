import { dataBR, type Limites } from "@/lib/taf";

export type PontoEvolucao = { data: string; valor: number; adaptado?: boolean };

const L = 34; // margem esquerda (eixo)
const R = 8;
const T = 8;
const B = 22;
const W = 320;
const H = 170;

/**
 * Evolução de um teste ao longo das avaliações, sobre as faixas da tabela do
 * TAF da pessoa (MAB, ABN, NOR, ACN, MAC). Desenho estático (SVG no servidor).
 */
export function GraficoEvolucao({
  titulo,
  unidade,
  limites,
  pontos,
  meta,
}: {
  titulo: string;
  unidade: string;
  limites: Limites;
  pontos: PontoEvolucao[];
  /** Meta do mês (linha tracejada azul), se estiver abaixo do NOR. */
  meta?: number | null;
}) {
  const maxValor = Math.max(...pontos.map((p) => p.valor), 0);
  const topo = Math.max(limites.MAC * 1.12, maxValor * 1.08);
  const base = 0;
  const larg = W - L - R;
  const alt = H - T - B;
  const y = (v: number) => T + alt - ((v - base) / (topo - base)) * alt;
  const x = (i: number) => (pontos.length <= 1 ? L + larg / 2 : L + (i / (pontos.length - 1)) * larg);

  const faixas = [
    { de: base, ate: limites.ABN, cls: "fill-red-500/15", rotulo: "MAB" },
    { de: limites.ABN, ate: limites.NOR, cls: "fill-orange-500/15", rotulo: "ABN" },
    { de: limites.NOR, ate: limites.ACN, cls: "fill-sky-500/15", rotulo: "NOR" },
    { de: limites.ACN, ate: limites.MAC, cls: "fill-emerald-500/15", rotulo: "ACN" },
    { de: limites.MAC, ate: topo, cls: "fill-emerald-500/25", rotulo: "MAC" },
  ];
  const caminho = pontos.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.valor).toFixed(1)}`).join(" ");
  const ultimo = pontos[pontos.length - 1];

  return (
    <figure className="rounded-xl border bg-card p-3">
      <figcaption className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{titulo}</span>
        <span className="text-xs text-muted-foreground">
          {ultimo ? `último: ${ultimo.valor} ${unidade}` : "sem avaliação"}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full" role="img" aria-label={`Evolução: ${titulo}`}>
        {faixas.map((f) => (
          <g key={f.rotulo}>
            <rect x={L} y={y(f.ate)} width={larg} height={Math.max(0, y(f.de) - y(f.ate))} className={f.cls} />
            <text
              x={W - R - 2}
              y={Math.min(y(f.de) - 3, (y(f.de) + y(f.ate)) / 2 + 3)}
              textAnchor="end"
              className="fill-muted-foreground text-[9px]"
            >
              {f.rotulo}
            </text>
          </g>
        ))}
        {[limites.ABN, limites.NOR, limites.ACN, limites.MAC].map((v) => (
          <text key={v} x={L - 4} y={y(v) + 3} textAnchor="end" className="fill-muted-foreground text-[9px] tabular-nums">
            {v}
          </text>
        ))}
        <line x1={L} x2={W - R} y1={y(limites.NOR)} y2={y(limites.NOR)} className="stroke-foreground/50" strokeWidth={1} />
        {meta !== null && meta !== undefined && meta < limites.NOR ? (
          <line x1={L} x2={W - R} y1={y(meta)} y2={y(meta)} className="stroke-sky-500" strokeWidth={1} strokeDasharray="4 3" />
        ) : null}
        {pontos.length > 1 ? <path d={caminho} fill="none" className="stroke-primary" strokeWidth={2} /> : null}
        {pontos.map((p, i) => (
          <g key={`${p.data}-${i}`}>
            <circle cx={x(i)} cy={y(p.valor)} r={3.5} className={p.adaptado ? "fill-violet-500" : "fill-primary"}>
              <title>{`${dataBR(p.data)}: ${p.valor} ${unidade}${p.adaptado ? " (adaptado)" : ""}`}</title>
            </circle>
            <text x={x(i)} y={y(p.valor) - 7} textAnchor="middle" className="fill-foreground text-[9px] tabular-nums">
              {p.valor}
            </text>
            <text x={x(i)} y={H - 6} textAnchor="middle" className="fill-muted-foreground text-[9px] tabular-nums">
              {dataBR(p.data).slice(0, 5)}
            </text>
          </g>
        ))}
        {pontos.length === 0 ? (
          <text x={L + larg / 2} y={T + alt / 2} textAnchor="middle" className="fill-muted-foreground text-[10px]">
            Aparece depois da primeira avaliação
          </text>
        ) : null}
      </svg>
    </figure>
  );
}
