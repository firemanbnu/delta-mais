import { CloudRain, Eye, Thermometer, TriangleAlert, Wind } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LOCAL_AEROPORTO, type CondicoesAeroporto } from "@/lib/clima-aeroporto";

/** Canal oficial da Defesa Civil de SC (link encontrado em fonte pública). */
const CANAL_DEFESA_CIVIL = "https://www.whatsapp.com/channel/0029VagXA5V3GJP04QTwmx0j";

export function ClimaAeroporto({ clima }: { clima: CondicoesAeroporto | null }) {
  const vento = clima?.vento !== null && clima?.vento !== undefined;
  const unidade = clima?.unidadeVento ?? "kt";
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wind className="size-4" aria-hidden /> Clima e vento no aeroporto
        </CardTitle>
        <CardDescription>
          {LOCAL_AEROPORTO.nome}
          {clima ? ` · vento do ${clima.fonteVento} às ${clima.medidoEm}` : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {!clima ? (
          <p className="text-muted-foreground">Não foi possível consultar o clima agora. Tente abrir o painel de novo.</p>
        ) : (
          <>
            <div>
              <p className="text-base font-medium">{clima.tempo}</p>
              {clima.temperatura !== null ? (
                <p className="flex items-center gap-1.5 text-muted-foreground">
                  <Thermometer className="size-3.5" aria-hidden /> {clima.temperatura}°C · umidade {clima.umidade}%
                </p>
              ) : null}
            </div>

            <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 p-3">
              <span className="block text-xs text-muted-foreground">Cabeceira sugerida pelo vento (estimativa)</span>
              {clima.cabeceiraSugerida ? (
                <>
                  <p className="text-lg font-semibold">RWY {clima.cabeceiraSugerida.cabeceira}</p>
                  <p className="text-xs text-muted-foreground">
                    Componente de frente {clima.cabeceiraSugerida.componenteVento} kt · travesso{" "}
                    {clima.cabeceiraSugerida.componenteTravesso} kt
                  </p>
                </>
              ) : (
                <p className="text-sm">Vento fraco ou sem dado; não há preferência pelo vento.</p>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                Não é a cabeceira em uso. Confirme no ATIS ou com a torre. A pista da estimativa é 08/26; há fontes com 07/25.
              </p>
            </div>

            <ul className="grid grid-cols-2 gap-2">
              <li className="rounded-lg border p-2">
                <span className="block text-xs text-muted-foreground">Vento</span>
                <span className="font-medium">
                  {vento
                    ? `${clima.vento} ${unidade}${clima.direcaoVento !== null ? ` de ${clima.direcaoVento}°` : ""}`
                    : "—"}
                </span>
              </li>
              <li className="rounded-lg border p-2">
                <span className="block text-xs text-muted-foreground">Rajada</span>
                <span className="font-medium">{clima.rajada !== null ? `${clima.rajada} ${unidade}` : "—"}</span>
              </li>
              <li className="rounded-lg border p-2">
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Eye className="size-3" aria-hidden /> Visibilidade mín. 6h
                </span>
                <span className="font-medium">
                  {clima.visibilidadeMinKm !== null ? `${clima.visibilidadeMinKm} km` : "—"}
                </span>
              </li>
              <li className="rounded-lg border p-2">
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <CloudRain className="size-3" aria-hidden /> Chuva máx. 6h
                </span>
                <span className="font-medium">
                  {clima.probChuvaProx6h !== null ? `${clima.probChuvaProx6h}%` : "—"}
                </span>
              </li>
            </ul>

            {clima.metarBruto ? (
              <p className="break-all font-mono text-[11px] text-muted-foreground">{clima.metarBruto}</p>
            ) : null}
          </>
        )}

        <div className="rounded-lg border border-dashed p-3">
          <p className="flex items-center gap-1.5 font-medium">
            <TriangleAlert className="size-3.5 text-amber-500" aria-hidden /> Alertas da Defesa Civil
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            O painel ainda não recebe alertas automaticamente para Navegantes e Itajaí. Confira o canal oficial da
            Defesa Civil de SC ou o SMS 40199.
          </p>
          <a
            href={CANAL_DEFESA_CIVIL}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-block text-xs text-primary underline-offset-4 hover:underline"
          >
            Abrir canal oficial da Defesa Civil de SC
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
