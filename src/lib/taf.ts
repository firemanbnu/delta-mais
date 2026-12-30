/**
 * Treinamento físico da Equipe Delta, preparando para o TAF.
 *
 * Base: "Programa de Recuperação para o Teste de Aptidão Física" (MedMais,
 * PRTAF 1) e as tabelas de índices do TAF (flexão sem tempo, abdominal em
 * 1 minuto e corrida de 12 minutos, por sexo e faixa etária).
 *
 * A empresa prevê treinos 3x por semana; aqui o plano é de UMA sessão leve por
 * semana no plantão (PTR de Atividade Física), em 26 semanas (6 meses), com
 * progressão gradual até todos chegarem ao conceito NOR (Apto). A equipe
 * precisa estar pronta para atender emergência: nenhuma sessão vai até a
 * exaustão.
 *
 * Tudo aqui é puro (sem banco), para poder ser testado e usado na tela.
 */

export const TESTES = ["FLEXAO", "ABDOMINAL", "CORRIDA"] as const;
export type Teste = (typeof TESTES)[number];

export const ROTULO_TESTE: Record<Teste, string> = {
  FLEXAO: "Flexão de braços",
  ABDOMINAL: "Abdominal (1 min)",
  CORRIDA: "Corrida de 12 min",
};

export const ROTULO_CURTO_TESTE: Record<Teste, string> = {
  FLEXAO: "Flexão",
  ABDOMINAL: "Abdominal",
  CORRIDA: "Corrida",
};

export const UNIDADE_TESTE: Record<Teste, string> = {
  FLEXAO: "rep.",
  ABDOMINAL: "rep.",
  CORRIDA: "m",
};

export const CONCEITOS = ["MAB", "ABN", "NOR", "ACN", "MAC"] as const;
export type Conceito = (typeof CONCEITOS)[number];

export const ROTULO_CONCEITO: Record<Conceito, string> = {
  MAB: "Muito abaixo do normal",
  ABN: "Abaixo do normal",
  NOR: "Normal",
  ACN: "Acima do normal",
  MAC: "Muito acima do normal",
};

export function conceitoApto(c: Conceito): boolean {
  return c === "NOR" || c === "ACN" || c === "MAC";
}

export const SEXOS = ["M", "F"] as const;
export type Sexo = (typeof SEXOS)[number];

export const ROTULO_SEXO: Record<Sexo, string> = { M: "Masculino", F: "Feminino" };

export const FAIXAS_ETARIAS = ["≤ 29", "30 – 39", "40 – 49", "50 – 59", "≥ 60"] as const;

export function faixaEtaria(idade: number): number {
  if (idade <= 29) return 0;
  if (idade <= 39) return 1;
  if (idade <= 49) return 2;
  if (idade <= 59) return 3;
  return 4;
}

/** Idade completa em `data` (ISO yyyy-mm-dd) para quem nasceu em `nascimento`. */
export function idadeEm(nascimento: string, data: string): number {
  const [an, mn, dn] = nascimento.slice(0, 10).split("-").map(Number);
  const [a, m, d] = data.slice(0, 10).split("-").map(Number);
  let idade = a - an;
  if (m < mn || (m === mn && d < dn)) idade -= 1;
  return idade;
}

/**
 * Valor mínimo de cada conceito a partir do ABN: [ABN, NOR, ACN, MAC].
 * Abaixo do ABN é MAB. Valores copiados das tabelas de índices do TAF.
 *
 * Duas células da tabela parecem ter erro de digitação; o limite do Apto (NOR)
 * não muda com elas:
 * - corrida masculina 30–39: "MAB < 1880" com "ABN 1810–2040" (usado ABN 1810);
 * - corrida feminina 50–59: "ABN 1290–1540" com "NOR 1460–1850" (usado NOR 1460,
 *   que também é o valor do programa da MedMais).
 */
const LIMITES: Record<Sexo, Record<Teste, [number, number, number, number][]>> = {
  M: {
    FLEXAO: [
      [10, 18, 35, 49],
      [6, 14, 28, 37],
      [5, 10, 22, 31],
      [3, 7, 18, 29],
      [2, 6, 17, 26],
    ],
    ABDOMINAL: [
      [21, 30, 42, 50],
      [15, 23, 35, 43],
      [10, 19, 31, 37],
      [8, 15, 26, 35],
      [3, 9, 22, 27],
    ],
    CORRIDA: [
      [1880, 2080, 2600, 2840],
      [1810, 2050, 2500, 2730],
      [1740, 1960, 2420, 2670],
      [1550, 1820, 2280, 2550],
      [1280, 1580, 2080, 2500],
    ],
  },
  F: {
    // Flexão feminina com os joelhos no chão.
    FLEXAO: [
      [3, 11, 26, 38],
      [2, 10, 25, 37],
      [2, 7, 23, 33],
      [1, 7, 18, 31],
      [1, 4, 16, 30],
    ],
    ABDOMINAL: [
      [12, 22, 35, 44],
      [7, 16, 28, 35],
      [1, 10, 24, 29],
      [1, 5, 18, 27],
      [1, 4, 16, 21],
    ],
    CORRIDA: [
      [1430, 1740, 2130, 2340],
      [1410, 1650, 2070, 2250],
      [1330, 1550, 1970, 2170],
      [1280, 1460, 1860, 2100],
      [1200, 1360, 1720, 1910],
    ],
  },
};

export type Limites = { ABN: number; NOR: number; ACN: number; MAC: number };

export function limitesDe(sexo: Sexo, idade: number, teste: Teste): Limites {
  const [ABN, NOR, ACN, MAC] = LIMITES[sexo][teste][faixaEtaria(idade)];
  return { ABN, NOR, ACN, MAC };
}

/** Tabela inteira de um teste (para mostrar na tela). */
export function tabelaDe(sexo: Sexo, teste: Teste): Limites[] {
  return LIMITES[sexo][teste].map(([ABN, NOR, ACN, MAC]) => ({ ABN, NOR, ACN, MAC }));
}

export function classificar(sexo: Sexo, idade: number, teste: Teste, valor: number): Conceito {
  const l = limitesDe(sexo, idade, teste);
  if (valor >= l.MAC) return "MAC";
  if (valor >= l.ACN) return "ACN";
  if (valor >= l.NOR) return "NOR";
  if (valor >= l.ABN) return "ABN";
  return "MAB";
}

export type ResultadoTAF = Partial<Record<Teste, number | null>>;
export type ConceitosTAF = Partial<Record<Teste, Conceito>>;

export function classificarTudo(sexo: Sexo, idade: number, r: ResultadoTAF): ConceitosTAF {
  const saida: ConceitosTAF = {};
  for (const t of TESTES) {
    const v = r[t];
    if (v !== null && v !== undefined) saida[t] = classificar(sexo, idade, t, v);
  }
  return saida;
}

/**
 * Situação global: Apto só com os três testes em NOR ou acima; Não apto se
 * qualquer teste ficou abaixo; Incompleto se falta teste e nenhum está abaixo.
 */
export function situacaoGlobal(c: ConceitosTAF): "APTO" | "NAO_APTO" | "INCOMPLETO" {
  const valores = TESTES.map((t) => c[t]);
  if (valores.some((v) => v !== undefined && !conceitoApto(v))) return "NAO_APTO";
  if (valores.some((v) => v === undefined)) return "INCOMPLETO";
  return "APTO";
}

/* ------------------------------------------------------------------------ */
/* Plano de 26 semanas                                                       */
/* ------------------------------------------------------------------------ */

export const SEMANAS_PROGRAMA = 26;

/** Semanas de avaliação: inicial, fim de cada mês e final. */
export const SEMANAS_AVALIACAO = [1, 4, 8, 13, 17, 22, 26] as const;

export type Fase = {
  numero: number;
  nome: string;
  inicio: number;
  fim: number;
  foco: string;
  /** Séries de flexão e de abdominal. */
  series: number;
  /** Repetições de cada série, como fração da referência da pessoa. */
  fracao: number;
  aerobio: string;
  aerobioMinutos: number;
  complemento: string | null;
};

export const FASES: Fase[] = [
  {
    numero: 1,
    nome: "Adaptação",
    inicio: 1,
    fim: 4,
    foco: "Aprender a técnica certa e acostumar o corpo, sem cansar.",
    series: 2,
    fracao: 0.5,
    aerobio: "15 min de caminhada rápida (dá para conversar).",
    aerobioMinutos: 15,
    complemento: null,
  },
  {
    numero: 2,
    nome: "Base",
    inicio: 5,
    fim: 8,
    foco: "Criar resistência com volume baixo e técnica firme.",
    series: 2,
    fracao: 0.6,
    aerobio: "18 min: 1 min de trote leve + 2 min de caminhada, 6 vezes.",
    aerobioMinutos: 18,
    complemento: "20 polichinelos no fim do aquecimento.",
  },
  {
    numero: 3,
    nome: "Construção",
    inicio: 9,
    fim: 13,
    foco: "Uma série a mais, mesma carga leve por série.",
    series: 3,
    fracao: 0.6,
    aerobio: "20 min: 2 min de trote + 1 min de caminhada, 7 vezes.",
    aerobioMinutos: 20,
    complemento: "30 polichinelos e 15 abdominais remador (itens do TAF da ACOP).",
  },
  {
    numero: 4,
    nome: "Desenvolvimento",
    inicio: 14,
    fim: 17,
    foco: "Séries um pouco maiores, sempre parando antes de falhar.",
    series: 3,
    fracao: 0.7,
    aerobio: "20 min: 3 min de trote + 1 min de caminhada, 5 vezes.",
    aerobioMinutos: 20,
    complemento: "30 polichinelos e 20 abdominais remador.",
  },
  {
    numero: 5,
    nome: "Aproximação",
    inicio: 18,
    fim: 22,
    foco: "Menos séries e mais perto da meta, para treinar o ritmo do teste.",
    series: 2,
    fracao: 0.8,
    aerobio: "12 min contínuos em ritmo confortável + 5 min de caminhada.",
    aerobioMinutos: 17,
    complemento: "30 polichinelos e 30 abdominais remador.",
  },
  {
    numero: 6,
    nome: "Consolidação",
    inicio: 23,
    fim: 26,
    foco: "Manter o que foi ganho e chegar descansado à avaliação final.",
    series: 2,
    fracao: 0.9,
    aerobio: "12 min contínuos no ritmo da meta (trote ou caminhada) + 5 min de caminhada.",
    aerobioMinutos: 17,
    complemento: "30 polichinelos e 30 abdominais remador.",
  },
];

export function faseDaSemana(semana: number): Fase {
  return FASES.find((f) => semana >= f.inicio && semana <= f.fim) ?? FASES[FASES.length - 1];
}

export function ehSemanaDeAvaliacao(semana: number): boolean {
  return (SEMANAS_AVALIACAO as readonly number[]).includes(semana);
}

export function rotuloAvaliacao(semana: number): string {
  if (semana === 1) return "Avaliação inicial";
  if (semana === SEMANAS_PROGRAMA) return "Avaliação final";
  const mes = SEMANAS_AVALIACAO.indexOf(semana as (typeof SEMANAS_AVALIACAO)[number]);
  return `Avaliação do ${mes}º mês`;
}

function diasEntre(de: string, ate: string): number {
  const a = Date.UTC(...(de.slice(0, 10).split("-").map(Number) as [number, number, number]));
  const b = Date.UTC(...(ate.slice(0, 10).split("-").map(Number) as [number, number, number]));
  return Math.round((b - a) / 86_400_000);
}

/** Semana do programa (1 a 26) em que cai `data`; 0 antes do início, 27+ depois do fim. */
export function semanaDoPrograma(inicio: string, data: string): number {
  const dias = diasEntre(inicio, data);
  if (dias < 0) return 0;
  return Math.floor(dias / 7) + 1;
}

export function somarDiasISO(data: string, dias: number): string {
  const [a, m, d] = data.slice(0, 10).split("-").map(Number);
  const t = new Date(Date.UTC(a, m - 1, d + dias));
  return t.toISOString().slice(0, 10);
}

/** Primeiro e último dia de uma semana do programa. */
export function periodoDaSemana(inicio: string, semana: number): { de: string; ate: string } {
  const de = somarDiasISO(inicio, (semana - 1) * 7);
  return { de, ate: somarDiasISO(de, 6) };
}

/**
 * Referência para as repetições: o NOR da pessoa ou, se ela já passou do NOR,
 * o último resultado dela (para manter o que conquistou).
 */
export function referencia(nor: number, ultimo: number | null | undefined): number {
  return Math.max(nor, ultimo ?? 0);
}

/** Repetições por série na fase (nunca menos de 3). */
export function repeticoesDaFase(fase: Fase, ref: number): number {
  return Math.max(3, Math.round(ref * fase.fracao));
}

/**
 * Meta parcial do mês: sai do resultado inicial e chega ao NOR no 6º mês,
 * em passos iguais. Quem já começou no NOR fica com o próprio resultado.
 */
export function metaDoMes(inicial: number | null | undefined, nor: number, mes: number): number {
  if (inicial === null || inicial === undefined) return nor;
  if (inicial >= nor) return inicial;
  const m = Math.min(Math.max(mes, 0), 6);
  return Math.round(inicial + ((nor - inicial) * m) / 6);
}

/** Mês do programa (1 a 6) de uma semana. */
export function mesDaSemana(semana: number): number {
  return faseDaSemana(Math.min(Math.max(semana, 1), SEMANAS_PROGRAMA)).numero;
}

export type Prescricao = {
  teste: Exclude<Teste, "CORRIDA">;
  series: number;
  repeticoes: number;
};

export function prescricaoIndividual(
  semana: number,
  sexo: Sexo,
  idade: number,
  ultimo: ResultadoTAF,
): Prescricao[] {
  const fase = faseDaSemana(semana);
  return (["FLEXAO", "ABDOMINAL"] as const).map((teste) => {
    const nor = limitesDe(sexo, idade, teste).NOR;
    return {
      teste,
      series: fase.series,
      repeticoes: repeticoesDaFase(fase, referencia(nor, ultimo[teste])),
    };
  });
}

/* ------------------------------------------------------------------------ */
/* Execução e alternativas                                                   */
/* ------------------------------------------------------------------------ */

export type Exercicio = {
  nome: string;
  execucao: string;
  /** Versões mais leves, da mais leve para a mais próxima do teste. */
  alternativas: string[];
};

export const EXERCICIOS: Record<Teste, Exercicio> = {
  FLEXAO: {
    nome: "Flexão de braços",
    execucao:
      "Mãos um pouco além da linha dos ombros, corpo reto, descer até as costas passarem a linha dos cotovelos (cotovelos a 45°) e estender tudo. Mulheres com os joelhos no chão, sem encostar as coxas.",
    alternativas: [
      "Flexão em pé na parede",
      "Flexão inclinada (mãos num banco ou mesa firme)",
      "Flexão com os joelhos no chão",
    ],
  },
  ABDOMINAL: {
    nome: "Abdominal (flexão do tronco)",
    execucao:
      "Deitado, joelhos a 90°, pés presos por um colega, mãos cruzadas no peito. Subir até os cotovelos tocarem o terço final das coxas e voltar até as escápulas tocarem o chão.",
    alternativas: [
      "Prancha com os joelhos apoiados (20 a 30 s)",
      "Abdominal curto, subindo só as escápulas",
      "Abdominal com amplitude reduzida, sem puxar o pescoço",
    ],
  },
  CORRIDA: {
    nome: "Aeróbio (corrida de 12 min)",
    execucao:
      "Terreno plano, ritmo estável. No teste pode alternar corrida e caminhada, mas não pode parar, sentar ou voltar no percurso. Depois, 2 min caminhando.",
    alternativas: [
      "Caminhada rápida no plano, pelo mesmo tempo",
      "Bicicleta ergométrica, pelo mesmo tempo",
      "Caminhada e trote alternados, no ritmo que der",
    ],
  },
};

/** Regras que valem em todas as sessões. */
export const ORIENTACOES = [
  "A sessão é no plantão (PTR de Atividade Física) e para na hora se houver acionamento.",
  "Intensidade moderada: dá para falar frases curtas. Ninguém treina até a exaustão.",
  "Parar antes de falhar a repetição. Técnica certa vale mais que número.",
  "Dor, tontura ou desconforto: para, avisa o chefe de equipe e registra.",
  "Quem está marcado como adaptado faz a alternativa combinada, sem impacto se for o caso.",
  "Água antes, durante e depois. Evitar horário de calor e piso irregular.",
];

export type BlocoSessao = { titulo: string; minutos: number; descricao: string };

/** Roteiro da sessão da semana (comum a todos; as repetições são individuais). */
export function roteiroDaSemana(semana: number): BlocoSessao[] {
  const fase = faseDaSemana(semana);
  const aquecimento: BlocoSessao = {
    titulo: "Aquecimento",
    minutos: 8,
    descricao:
      "5 min de caminhada leve e 3 min de mobilidade (ombros, quadril, joelhos e tornozelos)." +
      (fase.complemento && !ehSemanaDeAvaliacao(semana) ? ` ${fase.complemento}` : ""),
  };
  const volta: BlocoSessao = {
    titulo: "Volta à calma",
    minutos: 5,
    descricao: "Caminhada leve e alongamento sem forçar.",
  };
  if (ehSemanaDeAvaliacao(semana)) {
    return [
      aquecimento,
      {
        titulo: "Flexão (sem tempo)",
        minutos: 5,
        descricao: "Uma tentativa, contando só as repetições bem feitas. Anotar o número.",
      },
      {
        titulo: "Abdominal (1 min)",
        minutos: 5,
        descricao: "Intervalo de 3 min depois da flexão. Um colega segura os pés e conta.",
      },
      {
        titulo: "Corrida de 12 min",
        minutos: 14,
        descricao:
          "Percurso plano medido. Pode intercalar com caminhada. Anotar a distância. Quem está adaptado faz a alternativa e registra só o tempo.",
      },
      volta,
    ];
  }
  return [
    aquecimento,
    {
      titulo: "Flexão",
      minutos: 6,
      descricao: `${fase.series} séries com as repetições de cada um (tabela abaixo). Intervalo de 90 s.`,
    },
    {
      titulo: "Abdominal",
      minutos: 6,
      descricao: `${fase.series} séries com as repetições de cada um. Intervalo de 60 a 90 s.`,
    },
    { titulo: "Aeróbio", minutos: fase.aerobioMinutos, descricao: fase.aerobio },
    volta,
  ];
}

export function duracaoDaSessao(semana: number): number {
  return roteiroDaSemana(semana).reduce((s, b) => s + b.minutos, 0);
}

/* ------------------------------------------------------------------------ */
/* Histórico de cada pessoa                                                  */
/* ------------------------------------------------------------------------ */

export const TIPOS_SESSAO = ["TREINO", "AVALIACAO"] as const;
export type TipoSessao = (typeof TIPOS_SESSAO)[number];

export const ROTULO_TIPO_SESSAO: Record<TipoSessao, string> = {
  TREINO: "Treino",
  AVALIACAO: "Avaliação (TAF)",
};

export type RegistroHistorico = {
  data: string;
  tipo: string;
  presente: boolean;
  flexoes: number | null;
  abdominais: number | null;
  corrida: number | null;
  adaptado: boolean;
};

export function valorDoTeste(r: RegistroHistorico, teste: Teste): number | null {
  if (teste === "FLEXAO") return r.flexoes;
  if (teste === "ABDOMINAL") return r.abdominais;
  return r.corrida;
}

/** Avaliações em que a pessoa esteve presente, da mais antiga para a mais recente. */
export function avaliacoesDe(registros: RegistroHistorico[]): RegistroHistorico[] {
  return registros
    .filter((r) => r.tipo === "AVALIACAO" && r.presente)
    .filter((r) => TESTES.some((t) => valorDoTeste(r, t) !== null))
    .sort((a, b) => a.data.localeCompare(b.data));
}

/** Resultado mais recente de cada teste (cada teste pode vir de uma avaliação diferente). */
export function ultimoResultado(registros: RegistroHistorico[]): {
  valores: ResultadoTAF;
  datas: Partial<Record<Teste, string>>;
} {
  const valores: ResultadoTAF = {};
  const datas: Partial<Record<Teste, string>> = {};
  for (const r of avaliacoesDe(registros)) {
    for (const t of TESTES) {
      const v = valorDoTeste(r, t);
      if (v !== null) {
        valores[t] = v;
        datas[t] = r.data;
      }
    }
  }
  return { valores, datas };
}

/** Primeiro resultado de cada teste (ponto de partida). */
export function resultadoInicial(registros: RegistroHistorico[]): ResultadoTAF {
  const valores: ResultadoTAF = {};
  for (const r of avaliacoesDe(registros)) {
    for (const t of TESTES) {
      const v = valorDoTeste(r, t);
      if (v !== null && valores[t] === undefined) valores[t] = v;
    }
  }
  return valores;
}

export function presencas(registros: RegistroHistorico[]): { presente: number; total: number } {
  return { presente: registros.filter((r) => r.presente).length, total: registros.length };
}

export const INICIO_PADRAO = "2027-01-02";

export function hojeSaoPaulo(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

export function dataBR(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

export type ResumoMembro = {
  idade: number | null;
  sexo: Sexo | null;
  ultimo: ResultadoTAF;
  datasUltimo: Partial<Record<Teste, string>>;
  inicial: ResultadoTAF;
  conceitos: ConceitosTAF;
  situacao: "APTO" | "NAO_APTO" | "INCOMPLETO" | "SEM_DADOS";
  presenca: { presente: number; total: number };
  prescricao: Prescricao[] | null;
};

/**
 * Resumo de uma pessoa para a tela: últimos resultados com conceito (pela
 * idade na data de cada teste), situação, presença e as repetições da semana.
 */
export function resumoMembro(
  perfil: { sexo: string | null; nascimento: string | null } | null,
  registros: RegistroHistorico[],
  hoje: string,
  semana: number,
): ResumoMembro {
  const sexo = perfil?.sexo === "M" || perfil?.sexo === "F" ? perfil.sexo : null;
  const nascimento = perfil?.nascimento ?? null;
  const idade = nascimento ? idadeEm(nascimento, hoje) : null;
  const { valores: ultimo, datas: datasUltimo } = ultimoResultado(registros);
  const inicial = resultadoInicial(registros);
  const conceitos: ConceitosTAF = {};
  if (sexo && nascimento) {
    for (const t of TESTES) {
      const v = ultimo[t];
      const d = datasUltimo[t];
      if (v !== null && v !== undefined && d) conceitos[t] = classificar(sexo, idadeEm(nascimento, d), t, v);
    }
  }
  const temAvaliacao = TESTES.some((t) => ultimo[t] !== undefined);
  return {
    idade,
    sexo,
    ultimo,
    datasUltimo,
    inicial,
    conceitos,
    situacao: !temAvaliacao || !sexo || !nascimento ? "SEM_DADOS" : situacaoGlobal(conceitos),
    presenca: presencas(registros),
    prescricao:
      sexo && idade !== null && semana >= 1 && semana <= SEMANAS_PROGRAMA
        ? prescricaoIndividual(semana, sexo, idade, ultimo)
        : null,
  };
}

export function textoPrescricao(p: Prescricao[] | null): string | null {
  if (!p) return null;
  return p.map((x) => `${ROTULO_CURTO_TESTE[x.teste]} ${x.series}×${x.repeticoes}`).join(" · ");
}

/* ------------------------------------------------------------------------ */
/* Plano individual (para mandar à pessoa)                                   */
/* ------------------------------------------------------------------------ */

export type FasePessoa = {
  fase: Fase;
  flexao: { series: number; repeticoes: number };
  abdominal: { series: number; repeticoes: number };
};

/** Repetições de cada fase para a pessoa, a partir do NOR dela (ou do último resultado). */
export function fasesDaPessoa(sexo: Sexo, idade: number, ultimo: ResultadoTAF): FasePessoa[] {
  return FASES.map((fase) => {
    const reps = (teste: "FLEXAO" | "ABDOMINAL") =>
      repeticoesDaFase(fase, referencia(limitesDe(sexo, idade, teste).NOR, ultimo[teste]));
    return {
      fase,
      flexao: { series: fase.series, repeticoes: reps("FLEXAO") },
      abdominal: { series: fase.series, repeticoes: reps("ABDOMINAL") },
    };
  });
}

/** Texto simples do plano da pessoa, para colar no WhatsApp. */
export function textoPlanoIndividual(p: {
  nome: string;
  sexo: Sexo;
  idade: number;
  ultimo: ResultadoTAF;
  semana: number;
  inicio: string;
  adaptado: boolean;
  observacao: string | null;
}): string {
  const fases = fasesDaPessoa(p.sexo, p.idade, p.ultimo);
  const sem = Math.min(Math.max(p.semana, 1), SEMANAS_PROGRAMA);
  const atual = faseDaSemana(sem);
  const daSemana = fases.find((f) => f.fase.numero === atual.numero)!;
  const metas = TESTES.map((t) => `• ${ROTULO_TESTE[t]}: ${limitesDe(p.sexo, p.idade, t).NOR} ${UNIDADE_TESTE[t]}`);
  const linhas: string[] = [
    `*Treinamento físico – Equipe Delta*`,
    `${p.nome}`,
    ``,
    `Uma sessão leve por semana no plantão, durante 6 meses, começando em ${dataBR(p.inicio)}. Ninguém treina até a exaustão.`,
    ``,
    `*Sua meta no TAF (conceito NOR, Apto)*`,
    ...metas,
    ``,
    ehSemanaDeAvaliacao(sem)
      ? `*Semana ${sem}: ${rotuloAvaliacao(sem)}*\nFlexão sem tempo, abdominal em 1 minuto e corrida de 12 minutos.`
      : `*Semana ${sem} (fase ${atual.numero}, ${atual.nome})*\n• Flexão: ${daSemana.flexao.series} séries de ${daSemana.flexao.repeticoes}\n• Abdominal: ${daSemana.abdominal.series} séries de ${daSemana.abdominal.repeticoes}\n• Aeróbio: ${atual.aerobio}`,
    ``,
    `*Seu plano mês a mês*`,
    ...fases.map(
      (f) =>
        `${f.fase.numero}. ${f.fase.nome}: flexão ${f.flexao.series}×${f.flexao.repeticoes}, abdominal ${f.abdominal.series}×${f.abdominal.repeticoes}; ${f.fase.aerobio}`,
    ),
    `Avaliações nas semanas ${SEMANAS_AVALIACAO.join(", ")}.`,
  ];
  if (p.adaptado) {
    linhas.push(
      ``,
      `*Você faz a versão adaptada*`,
      ...(p.observacao ? [p.observacao] : []),
      ...TESTES.map((t) => `• ${ROTULO_CURTO_TESTE[t]}: ${EXERCICIOS[t].alternativas.join(" ou ")}`),
    );
  }
  linhas.push(``, `*Cuidados*`, ...ORIENTACOES.map((o) => `• ${o}`));
  return linhas.join("\n");
}

/** Data de início que vale para a pessoa: a dela, se tiver, ou a geral. */
export function inicioDaPessoa(inicioIndividual: string | null | undefined, inicioGeral: string): string {
  return inicioIndividual ? inicioIndividual.slice(0, 10) : inicioGeral;
}

/** O que a pessoa faz na semana: ainda não começou, avaliação, treino ou programa concluído. */
export function situacaoDaSemana(semana: number): "ANTES" | "AVALIACAO" | "TREINO" | "CONCLUIDO" {
  if (semana < 1) return "ANTES";
  if (semana > SEMANAS_PROGRAMA) return "CONCLUIDO";
  return ehSemanaDeAvaliacao(semana) ? "AVALIACAO" : "TREINO";
}
