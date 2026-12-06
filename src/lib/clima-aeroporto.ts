/**
 * Condições atuais do Aeroporto de Navegantes (SBNF) para o painel do dia.
 * Vento e observação: METAR oficial (NOAA, aviationweather.gov), com a Open-Meteo
 * como reserva. A consulta é feita a cada abertura do painel, sem cache.
 */

/** Coordenadas aproximadas do SBNF; conferir antes de usar em operação. */
export const LOCAL_AEROPORTO = {
  nome: "Aeroporto de Navegantes (SBNF)",
  latitude: -26.875,
  longitude: -48.651,
} as const;

/** Código WMO (campo weather_code) para texto em português. */
const TEMPO: Record<number, string> = {
  0: "Céu limpo",
  1: "Poucas nuvens",
  2: "Parcialmente nublado",
  3: "Nublado",
  45: "Nevoeiro",
  48: "Nevoeiro com geada",
  51: "Garoa fraca",
  53: "Garoa",
  55: "Garoa forte",
  56: "Garoa congelante",
  57: "Garoa congelante forte",
  61: "Chuva fraca",
  63: "Chuva",
  65: "Chuva forte",
  66: "Chuva congelante",
  67: "Chuva congelante forte",
  71: "Neve fraca",
  73: "Neve",
  75: "Neve forte",
  77: "Grãos de neve",
  80: "Pancadas fracas",
  81: "Pancadas de chuva",
  82: "Pancadas fortes",
  85: "Pancadas de neve",
  86: "Pancadas de neve fortes",
  95: "Trovoada",
  96: "Trovoada com granizo fraco",
  99: "Trovoada com granizo forte",
};

const DIRECOES = [
  "norte",
  "nordeste",
  "leste",
  "sudeste",
  "sul",
  "sudoeste",
  "oeste",
  "noroeste",
] as const;

export function direcaoCardeal(graus: number): string {
  return DIRECOES[Math.round((((graus % 360) + 360) % 360) / 45) % 8];
}

/**
 * Pista do SBNF: 08/26, confirmada pelo responsável. Os rumos verdadeiros
 * (58° e 238°) batem com as coordenadas das cabeceiras. A estimativa pelo
 * vento não é a cabeceira em uso oficial.
 */
export const CABECEIRAS = [
  { nome: "08", rumo: 58 },
  { nome: "26", rumo: 238 },
] as const;

export type EstimativaCabeceira = {
  cabeceira: string;
  componenteVento: number;
  componenteTravesso: number;
};

/** Cabeceira sugerida pelo vento: a de maior componente de vento de frente. */
export function cabeceiraPeloVento(direcao: number, velocidade: number): EstimativaCabeceira {
  const estimativas = CABECEIRAS.map((c) => {
    const angulo = ((direcao - c.rumo) * Math.PI) / 180;
    return {
      cabeceira: c.nome,
      componenteVento: Math.round(velocidade * Math.cos(angulo)),
      componenteTravesso: Math.round(Math.abs(velocidade * Math.sin(angulo))),
    };
  });
  return estimativas.reduce((melhor, atual) =>
    atual.componenteVento > melhor.componenteVento ? atual : melhor,
  );
}

export type CondicoesAeroporto = {
  /** Horário da observação ou da medição, no formato HH:MM. */
  medidoEm: string;
  /** De onde veio o vento: METAR oficial ou Open-Meteo (reserva). */
  fonteVento: "METAR" | "Open-Meteo";
  /** Vento em nós (METAR) ou km/h (Open-Meteo, na reserva). */
  unidadeVento: "kt" | "km/h";
  temperatura: number | null;
  umidade: number | null;
  vento: number | null;
  rajada: number | null;
  direcaoVento: number | null;
  precipitacao: number;
  tempo: string;
  /** Menor visibilidade prevista para as próximas 6 horas, em km. */
  visibilidadeMinKm: number | null;
  /** Maior probabilidade de precipitação nas próximas 6 horas, em %. */
  probChuvaProx6h: number | null;
  /** Estimativa de cabeceira pelo vento, ou `null` se o vento for calmo ou desconhecido. */
  cabeceiraSugerida: EstimativaCabeceira | null;
  /** Texto bruto do METAR, quando disponível. */
  metarBruto: string | null;
};

type MetarNoaa = {
  rawOb: string;
  reportTime: string;
  wdir: number | string | null;
  wspd: number | null;
  wgst: number | null;
  visib?: string | number | null;
};

/** METAR mais recente do SBNF na NOAA. `null` se a consulta falhar. */
async function metarDoAeroporto(): Promise<MetarNoaa | null> {
  try {
    const res = await fetch("https://aviationweather.gov/api/data/metar?ids=SBNF&format=json", {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const lista = (await res.json()) as MetarNoaa[];
    return lista[0] ?? null;
  } catch {
    return null;
  }
}

function horaDoMetar(reportTime: string): string {
  // reportTime vem em UTC; mostra no horário de Brasília (UTC-3).
  const data = new Date(reportTime.replace(" ", "T") + (reportTime.includes("Z") ? "" : "Z"));
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(data);
}

type RespostaOpenMeteo = {
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
  };
  hourly: {
    time: string[];
    visibility: number[];
    precipitation_probability: number[];
  };
};

/** Devolve `null` se a consulta falhar; o painel mostra então um aviso. */
export async function condicoesDoAeroporto(): Promise<CondicoesAeroporto | null> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(LOCAL_AEROPORTO.latitude),
    longitude: String(LOCAL_AEROPORTO.longitude),
    current:
      "temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
    hourly: "visibility,precipitation_probability",
    timezone: "America/Sao_Paulo",
    wind_speed_unit: "kmh",
  }).toString();

  let dados: RespostaOpenMeteo | null = null;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) dados = (await res.json()) as RespostaOpenMeteo;
  } catch {
    dados = null;
  }

  const metar = await metarDoAeroporto();
  if (!dados && !metar) return null;

  const c = dados?.current ?? null;
  const horaMedida = c ? c.time.slice(11, 16) : "—";

  // Chuva e visibilidade previstas vêm da Open-Meteo.
  let visibilidadeMinKm: number | null = null;
  let probChuvaProx6h: number | null = null;
  if (dados && c) {
    const idx = dados.hourly.time.findIndex((t) => t >= c.time);
    const inicio = idx < 0 ? 0 : idx;
    const visib = dados.hourly.visibility.slice(inicio, inicio + 6);
    const chuva = dados.hourly.precipitation_probability.slice(inicio, inicio + 6);
    visibilidadeMinKm = visib.length ? Math.round((Math.min(...visib) / 1000) * 10) / 10 : null;
    probChuvaProx6h = chuva.length ? Math.max(...chuva) : null;
  }

  // Vento: METAR oficial primeiro, Open-Meteo como reserva.
  const dirMetar = typeof metar?.wdir === "number" ? metar.wdir : null;
  let fonteVento: "METAR" | "Open-Meteo" = "Open-Meteo";
  let vento: number | null = c ? Math.round(c.wind_speed_10m) : null;
  let rajada: number | null = c ? Math.round(c.wind_gusts_10m) : null;
  let direcaoVento: number | null = c ? Math.round(c.wind_direction_10m) : null;
  let unidadeVento: "kt" | "km/h" = "km/h";
  let medidoEm = horaMedida;
  if (metar && typeof metar.wspd === "number") {
    fonteVento = "METAR";
    unidadeVento = "kt";
    vento = metar.wspd;
    // A NOAA omite o campo quando não há rajada; normaliza para null.
    rajada = typeof metar.wgst === "number" ? metar.wgst : null;
    direcaoVento = dirMetar;
    medidoEm = horaDoMetar(metar.reportTime);
  }

  const cabeceiraSugerida =
    direcaoVento !== null && vento !== null && vento >= 3
      ? cabeceiraPeloVento(direcaoVento, unidadeVento === "kt" ? vento : vento / 1.852)
      : null;

  return {
    medidoEm,
    fonteVento,
    unidadeVento,
    temperatura: c ? Math.round(c.temperature_2m) : null,
    umidade: c ? Math.round(c.relative_humidity_2m) : null,
    vento,
    rajada,
    direcaoVento,
    precipitacao: c ? c.precipitation : 0,
    tempo: c ? (TEMPO[c.weather_code] ?? "Sem descrição") : "Sem descrição",
    visibilidadeMinKm,
    probChuvaProx6h,
    cabeceiraSugerida,
    metarBruto: metar?.rawOb ?? null,
  };
}
