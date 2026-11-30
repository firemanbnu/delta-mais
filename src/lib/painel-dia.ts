import { type NoiteDeServico } from "./dominio";
import { ehNoiteDeServico, paraISO, somarDias } from "./calendario";

/** Fuso do SESCINC SBNF: o servidor da Vercel roda em UTC. */
export const FUSO_PLANTAO = "America/Sao_Paulo";

/** Data (AAAA-MM-DD) e minutos do dia no fuso do plantão. */
export function agoraNoFuso(agora: Date = new Date(), fuso = FUSO_PLANTAO) {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: fuso,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(agora)
      .map((p) => [p.type, p.value]),
  );
  return {
    dataISO: `${partes.year}-${partes.month}-${partes.day}`,
    minutos: Number(partes.hour) * 60 + Number(partes.minute),
  };
}

function minutosDe(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export type SituacaoPlantao = "EM_ANDAMENTO" | "HOJE" | "PROXIMO";

export type PlantaoDoPainel = {
  /** Data em que o plantão começa (a noite). */
  data: string;
  situacao: SituacaoPlantao;
};

/**
 * Plantão atual e os seguintes.
 *
 * O plantão vai das 19h às 7h do dia seguinte. Antes das 7h, o plantão em
 * andamento é o que começou na noite anterior.
 */
export function plantoesDoPainel(opcoes: {
  dataISO: string;
  minutos: number;
  ancora: string;
  noite: NoiteDeServico;
  turnoInicio: string;
  turnoFim: string;
  quantidade?: number;
}): PlantaoDoPainel[] {
  const { dataISO, minutos, ancora, noite } = opcoes;
  const quantidade = opcoes.quantidade ?? 4;
  const inicio = minutosDe(opcoes.turnoInicio);
  const fim = minutosDe(opcoes.turnoFim);
  const servico = (d: Date | string) => ehNoiteDeServico(d, ancora, noite);

  const ontem = somarDias(dataISO, -1);
  let primeiro: Date;
  let situacao: SituacaoPlantao;
  if (minutos < fim && servico(ontem)) {
    primeiro = ontem;
    situacao = "EM_ANDAMENTO";
  } else if (servico(dataISO)) {
    primeiro = somarDias(dataISO, 0);
    situacao = minutos >= inicio ? "EM_ANDAMENTO" : "HOJE";
  } else {
    primeiro = somarDias(dataISO, 1);
    situacao = "PROXIMO";
  }
  return Array.from({ length: quantidade }, (_, i) => ({
    data: paraISO(somarDias(primeiro, i * 2)),
    situacao: i === 0 ? situacao : "PROXIMO",
  }));
}

export const ROTULO_SITUACAO_PLANTAO: Record<SituacaoPlantao, string> = {
  EM_ANDAMENTO: "Plantão atual",
  HOJE: "Hoje à noite",
  PROXIMO: "Próximo",
};

/** Horário de cada PTR-BA no SCI NVT: 1ª 20h, 2ª 21h, 3ª (ou atividade física) 22h. */
export const HORARIOS_PTRBA = ["20h às 21h", "21h às 22h", "22h às 23h"] as const;

export type LinhaPtrba = { ordem: number; assunto: string; instrutor: string | null };

export type ProgramaPtrba = {
  instrucoes: {
    horario: string;
    /** Coluna da folha: 0 = 20h, 1 = 21h, 2 = 22h. */
    coluna: number;
    assunto: string;
    instrutor: string | null;
    destaque: boolean;
    atividade: boolean;
  }[];
  atividadeFisica: string | null;
};

/** Educação física ou atividade física (vem às vezes como PTR "17. Atividade Física"). */
export function ehAtividadeFisica(assunto: string): boolean {
  return /atividade f[ií]sica|educa\S* f[ií]sica/i.test(assunto);
}

/**
 * Monta o programa da noite. As instruções ocupam 20h e 21h (e 22h, se houver
 * uma 3ª); a atividade física fica sempre por último, às 22h, mesmo quando a
 * tabela do mês a coloca como 1ª ou 2ª PTR-BA.
 */
export function programaPtrba(linhas: readonly LinhaPtrba[]): ProgramaPtrba {
  const instr = linhas
    .filter((l) => l.ordem >= 1 && l.ordem <= 3)
    .sort((a, b) => a.ordem - b.ordem);
  const reais = instr.filter((l) => !ehAtividadeFisica(l.assunto));
  const atividadeComoPtr = instr.find((l) => ehAtividadeFisica(l.assunto)) ?? null;
  const atividadeFisica = linhas.find((l) => l.ordem === 0)?.assunto ?? null;
  const instrucoes: ProgramaPtrba["instrucoes"] = reais.slice(0, 3).map((l, i) => ({
    horario: HORARIOS_PTRBA[i] ?? "",
    coluna: i,
    assunto: l.assunto,
    instrutor: l.instrutor,
    destaque: ptrbaEmDestaque(l.assunto),
    atividade: false,
  }));
  if (instrucoes.length < 3) {
    const base = atividadeFisica ?? atividadeComoPtr?.assunto ?? null;
    instrucoes.push({
      horario: HORARIOS_PTRBA[2],
      coluna: 2,
      assunto: !base
        ? "Atividade física"
        : /educa\S* f[ií]sica/i.test(base)
          ? "Educação Física"
          : ehAtividadeFisica(base)
            ? "Atividade física"
            : `Atividade física: ${base}`,
      instrutor: null,
      destaque: false,
      atividade: true,
    });
  }
  return { instrucoes, atividadeFisica };
}

/**
 * Assuntos de PTR-BA que aparecem em destaque (verde) no painel:
 * familiarização com o aeródromo e com as aeronaves, sistemas de comunicação e
 * alarme, artigos perigosos, PLEM e PCINC.
 */
const ASSUNTOS_DESTAQUE = [
  /familiariza\S* com (o )?aer[oó]dromo/,
  /familiariza\S* com as aeronaves/,
  /sistemas? de comunica\S* e alarme/,
  /artigos perigosos/,
  /plano de emerg\S+ em aer[oó]dromo|\bplem\b/,
  /plano contra.?inc\S+ de aer[oó]dromo|\bpcinc\b/,
];

export function ptrbaEmDestaque(assunto: string): boolean {
  const texto = assunto.toLowerCase();
  return ASSUNTOS_DESTAQUE.some((r) => r.test(texto));
}

/** Ausência que alcança a noite `data` (inclusive). */
export function ausenteNaNoite(a: { inicio: string; fim: string }, data: string): boolean {
  return a.inicio <= data && a.fim >= data;
}

/**
 * Blocos do painel. Para criar um novo, acrescente aqui e faça o cartão na
 * página `/dia`; os marcados como "planejado" aparecem como espaço reservado.
 */
export const MODULOS_PAINEL = [
  { id: "plantoes", titulo: "Plantões e trocas de serviço", estado: "ativo" },
  { id: "ptrba", titulo: "Programação de PTR-BA", estado: "ativo" },
  { id: "atestados", titulo: "Atestados e afastamentos", estado: "ativo" },
  { id: "emails", titulo: "E-mails", estado: "ativo" },
] as const;
