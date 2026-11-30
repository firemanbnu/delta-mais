/**
 * Rodízio de instrutores de PTR-BA.
 *
 * A cada mês, os instrutores dos assuntos que giram descem uma linha na lista
 * (ordenada pelo número do assunto) e o último volta para o primeiro. Os
 * assuntos fixos mantêm sempre o mesmo instrutor.
 */

export type LinhaRodizio = {
  numero: number;
  titulo: string;
  instrutor: string | null;
  fixo: boolean;
};

/** Diferença em meses entre dois meses (ano e mês 1–12). */
export function mesesEntre(de: { ano: number; mes: number }, ate: { ano: number; mes: number }) {
  return (ate.ano - de.ano) * 12 + (ate.mes - de.mes);
}

/** Instrutores de cada assunto num mês, a partir do mês-base. */
export function instrutoresDoMes(
  rodizio: readonly LinhaRodizio[],
  base: { ano: number; mes: number },
  alvo: { ano: number; mes: number },
): LinhaRodizio[] {
  const ordenado = [...rodizio].sort((a, b) => a.numero - b.numero);
  const giram = ordenado.filter((l) => !l.fixo);
  const n = giram.length;
  const passo = mesesEntre(base, alvo);
  const novo = new Map<number, string | null>();
  giram.forEach((linha, i) => {
    const origem = (((i - passo) % n) + n) % n;
    novo.set(linha.numero, giram[origem].instrutor);
  });
  return ordenado.map((l) => (l.fixo ? l : { ...l, instrutor: novo.get(l.numero) ?? null }));
}

/** Número do assunto no início do texto ("12. Emergência..." → 12). */
export function numeroDoAssunto(assunto: string): number | null {
  const m = /^\s*(\d{1,2})\s*[.)-]/.exec(assunto);
  return m ? Number(m[1]) : null;
}

export const NOMES_MES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

/** Lê ?ano=&mes= da página; sem parâmetros, usa o mês informado como padrão. */
export function lerMes(
  params: { ano?: string | string[]; mes?: string | string[] },
  padrao: { ano: number; mes: number },
) {
  const ano = Number(Array.isArray(params.ano) ? params.ano[0] : params.ano);
  const mes = Number(Array.isArray(params.mes) ? params.mes[0] : params.mes);
  if (Number.isInteger(ano) && ano > 2000 && Number.isInteger(mes) && mes >= 1 && mes <= 12) {
    return { ano, mes };
  }
  return padrao;
}

export function somarMes(m: { ano: number; mes: number }, delta: number) {
  const total = m.ano * 12 + (m.mes - 1) + delta;
  return { ano: Math.floor(total / 12), mes: (total % 12) + 1 };
}
