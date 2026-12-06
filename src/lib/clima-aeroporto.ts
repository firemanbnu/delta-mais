/**
 * Condições atuais do Aeroporto de Navegantes (SBNF) para o painel do dia.
 * Fonte: Open-Meteo (sem chave para uso não comercial). A consulta é feita a
 * cada abertura do painel, sem cache.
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

const DIRECOES = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"] as const;

export function direcaoCardeal(graus: number): string {
  return DIRECOES[Math.round((((graus % 360) + 360) % 360) / 45) % 8];
}

export type CondicoesAeroporto = {
  /** Horário em que a Open-Meteo mediu, no fuso de São Paulo. */
  medidoEm: string;
  temperatura: number;
  umidade: number;
  vento: number;
  rajada: number;
  direcaoVento: number;
  precipitacao: number;
  tempo: string;
  /** Menor visibilidade prevista para as próximas 6 horas, em km. */
  visibilidadeMinKm: number | null;
  /** Maior probabilidade de precipitação nas próximas 6 horas, em %. */
  probChuvaProx6h: number | null;
};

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

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const dados = (await res.json()) as RespostaOpenMeteo;
    const c = dados.current;

    // As próximas 6 horas a partir da medição atual.
    const idx = dados.hourly.time.findIndex((t) => t >= c.time);
    const inicio = idx < 0 ? 0 : idx;
    const visib = dados.hourly.visibility.slice(inicio, inicio + 6);
    const chuva = dados.hourly.precipitation_probability.slice(inicio, inicio + 6);

    return {
      medidoEm: c.time,
      temperatura: Math.round(c.temperature_2m),
      umidade: Math.round(c.relative_humidity_2m),
      vento: Math.round(c.wind_speed_10m),
      rajada: Math.round(c.wind_gusts_10m),
      direcaoVento: Math.round(c.wind_direction_10m),
      precipitacao: c.precipitation,
      tempo: TEMPO[c.weather_code] ?? "Sem descrição",
      visibilidadeMinKm: visib.length ? Math.round((Math.min(...visib) / 1000) * 10) / 10 : null,
      probChuvaProx6h: chuva.length ? Math.max(...chuva) : null,
    };
  } catch {
    return null;
  }
}
