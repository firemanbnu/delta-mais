import { CloudRain, Eye, Thermometer, TriangleAlert, Wind } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { direcaoCardeal, LOCAL_AEROPORTO, type CondicoesAeroporto } from "@/lib/clima-aeroporto";

/** Canal oficial da Defesa Civil de SC (link encontrado em fonte pública). */
const CANAL_DEFESA_CIVIL = "https://www.whatsapp.com/channel/0029VagXA5V3GJP04QTwmx0j";

export function ClimaAeroporto({ clima }: { clima: CondicoesAeroporto | null }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wind className="size-4" aria-hidden /> Clima no aeroporto
        </CardTitle>
        <CardDescription>
          {LOCAL_AEROPORTO.nome}
          {clima ? ` · medido às ${clima.medidoEm.slice(11, 16)}` : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {!clima ? (
          <p className="text-muted-foreground">Não foi possível consultar o clima agora. Tente abrir o painel de novo.</p>
        ) : (
          <>
            <div>
              <p className="text-base font-medium">{clima.tempo}</p>
              <p className="flex items-center gap-1.5 text-muted-foreground">
                <Thermometer className="size-3.5" aria-hidden /> {clima.temperatura}°C · umidade {clima.umidade}%
              </p>
            </div>

            <ul className="grid grid-cols-2 gap-2">
              <li className="rounded-lg border p-2">
                <span className="block text-xs text-muted-foreground">Vento</span>
                <span className="font-medium">
                  {clima.vento} km/h {direcaoCardeal(clima.direcaoVento)}
                </span>
              </li>
              <li className="rounded-lg border p-2">
                <span className="block text-xs text-muted-foreground">Rajada</span>
                <span className="font-medium">{clima.rajada} km/h</span>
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
