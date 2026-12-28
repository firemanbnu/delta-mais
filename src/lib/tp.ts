/**
 * Checklist de verificação de Trajes de Proteção (TPs), formulário
 * MMS.BR.ST.FOR.007.
 *
 * Puro (sem banco), para ser testado. A numeração dos integrantes (1 a 13) é
 * a mesma do formulário impresso: a observação de cada item aponta para o
 * número de quem tem a não conformidade.
 */
import { z } from "zod";

/** Equipes do formulário. ALPHA = Alfa e BETA = Bravo, como no papel. */
export const EQUIPES_TP = ["ALFA", "BRAVO", "CHARLIE", "DELTA"] as const;
export type EquipeTP = (typeof EQUIPES_TP)[number];

export const ROTULO_EQUIPE_TP: Record<EquipeTP, string> = {
  ALFA: "ALPHA",
  BRAVO: "BETA",
  CHARLIE: "CHARLIE",
  DELTA: "DELTA",
};

export const NUMERO_INTEGRANTES = 13;

export const LOCAL_PADRAO = "BA ASUR NAVEGANTES";
export const RESPONSAVEL_PADRAO = "MICHAEL ALEXANDRE DE AZEVEDO";
export const CARGO_PADRAO = "CHEFE DE EQUIPE";

/** Os 17 itens de verificação, na ordem do formulário. */
export const ITENS_TP = [
  "Todos os TP’s estão com etiquetas legíveis?",
  "Todos os TP’s estão com CA legível?",
  "Os capacetes possuem sinais de avarias, exposição a agentes térmicos, químicos, desgastes ou qualquer outro dano que possam comprometer a integridade física dos bombeiros?",
  "As vestimentas possuem sinais de avarias, deformidades, defeitos, gambiarras nos botões de pressão, no mosquetão, zíper e fecho de argolas e ganchos que possam comprometer a integridade física dos bombeiros?",
  "As vestimentas possuem rasgos, desgastes excessivos, manchas ou qualquer tipo de variação fora do usual?",
  "As faixas reflexivas das vestimentas estão danificadas, rasgadas ou perderam a reflexibilidade?",
  "As vestimentas possuem sinais de avarias nos bolsos ou em qualquer dispositivo instalado nas mesmas?",
  "Os bolsos das vestimentas estão funcionando perfeitamente?",
  "As costuras possuem algum tipo de dano?",
  "Existem buracos, manchas, rasgos que possam comprometer a barreira de umidade das vestimentas?",
  "Existe resistência das malhas dos punhos das vestimentas? A elasticidade está dentro da normalidade? O sistema de encaixe do polegar, quando existente, está em perfeitas condições?",
  "Todas as costuras estão seladas e em perfeitas condições?",
  "As botas apresentam algum tipo de mudança de cor, rasgos, desgastes excessivos, manchas ou qualquer tipo de variação fora do usual?",
  "As botas apresentam algum tipo de alteração na sola ou qualquer outro dano, desgaste que interfira na performance do equipamento?",
  "As luvas apresentam algum tipo de mudança de cor, rasgos, desgastes excessivos, manchas ou qualquer tipo de variação fora do usual?",
  "As luvas apresentam algum tipo de dano nas costuras ou qualquer desgaste que interfira na performance do equipamento?",
  "Os capuzes balaclavas apresentam algum tipo de mudança de cor, rasgos, desgastes excessivos, manchas ou qualquer tipo de variação fora do usual ou dano que interfira na performance do equipamento?",
] as const;

export type Situacao = "S" | "N";

export type ItemTP = {
  /** 1 a 17, na ordem do formulário. */
  numero: number;
  /** Resposta à pergunta: S (sim) ou N (não). Vazia enquanto não verificada. */
  situacao: Situacao | null;
  /** Números dos integrantes (1 a 13) ligados à não conformidade. */
  integrantes: number[];
  /** Texto da não conformidade, como no formulário (ex.: ZÍPER JAQUETA DESCOSTURADO). */
  descricao: string;
};

export type RegistroTP = {
  id: number | null;
  data: string;
  horario: string;
  local: string;
  responsavel: string;
  cargo: string;
  equipe: EquipeTP;
  /** Nomes dos integrantes 1 a 13; vazio onde não há ninguém. */
  integrantes: (string | null)[];
  itens: ItemTP[];
  /** Imprimir a assinatura do responsável no campo ASSINATURA. */
  assinar: boolean;
};

export function itensVazios(): ItemTP[] {
  return ITENS_TP.map((_, i) => ({ numero: i + 1, situacao: null, integrantes: [], descricao: "" }));
}

/** Integrantes da DELTA, na numeração do formulário (13 posições). */
export const INTEGRANTES_DELTA: (string | null)[] = [
  "ANDREY DE ARAÚJO MONTANARO",
  "ATAÍDE MARINHO PEREIRA DA SILVA",
  "CÁTIA CIRICO (FÉRIAS)",
  "DOUGLAS AGUIAR ROSA",
  "FERNANDO TEMÍSTOCLES CIRICO",
  "GUILHERME SERRA CARDIAS",
  "JORGE RICARDO DOS PASSOS MASSEN",
  "MARCELO RODRIGO VANZELLA",
  "MICHAEL ALEXANDRE DE AZEVEDO",
  "RAFAEL ADALTO DOS SANTOS",
  "EMANUEL FELIPE PACHECO",
  null,
  null,
];

/**
 * Último preenchimento conhecido (verificação de 29/11/2026). Serve de ponto de
 * partida quando ainda não há nenhum registro salvo no app.
 */
export const ULTIMO_MODELO_TP: ItemTP[] = (() => {
  const base = itensVazios();
  const marca = (numero: number, situacao: Situacao, integrantes: number[] = [], descricao = "") => {
    base[numero - 1] = { numero, situacao, integrantes, descricao };
  };
  marca(1, "S");
  marca(2, "S");
  marca(3, "N");
  marca(4, "S", [8], "ZÍPER JAQUETA DESCOSTURADO");
  marca(5, "N");
  marca(6, "N");
  marca(7, "N");
  marca(8, "S");
  marca(9, "N");
  marca(10, "N");
  marca(11, "S", [6], "RESISTÊNCIA NOS PUNHOS (ENCAIXE POLEGAR)");
  marca(12, "S");
  marca(13, "S", [3], "BOTAS 3 NÚMEROS ACIMA DO CORRETO");
  marca(14, "N", [11], "BOTA COM FORRO SOLTO");
  marca(15, "N", [3], "LUVAS EXCESSIVAMENTE GRANDES, 3 NÚMEROS MAIOR QUE O CORRETO");
  marca(16, "N", [3], "LUVAS EXCESSIVAMENTE GRANDES, 3 NÚMEROS MAIOR QUE O CORRETO");
  return base;
})();

/** Texto da observação de um item, como sai no formulário: "8 – ZÍPER JAQUETA DESCOSTURADO". */
export function observacaoItem(item: ItemTP): string {
  const numeros = [...item.integrantes].sort((a, b) => a - b).join(", ");
  if (!item.descricao) return "";
  return numeros ? `${numeros} – ${item.descricao}` : item.descricao;
}

/** Data e horário de Brasília em "YYYY-MM-DD" e "HH:MM". */
export function agoraSP(agora: Date = new Date()): { data: string; horario: string } {
  const partes = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(agora);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "00";
  return {
    data: `${valor("year")}-${valor("month")}-${valor("day")}`,
    horario: `${valor("hour")}:${valor("minute")}`,
  };
}

/**
 * Formulário de um novo registro: copia o último (integrantes e itens), como
 * o mês anterior copiado no papel. Sem registro anterior, usa o modelo de 29/11.
 */
export function novoRegistroTP(ultimo: RegistroTP | null, agora: Date = new Date()): RegistroTP {
  const { data, horario } = agoraSP(agora);
  return {
    id: null,
    data,
    horario,
    local: LOCAL_PADRAO,
    responsavel: RESPONSAVEL_PADRAO,
    cargo: CARGO_PADRAO,
    equipe: ultimo?.equipe ?? "DELTA",
    integrantes: ultimo ? [...ultimo.integrantes] : [...INTEGRANTES_DELTA],
    itens: ultimo ? ultimo.itens.map((i) => ({ ...i, integrantes: [...i.integrantes] })) : ULTIMO_MODELO_TP.map((i) => ({ ...i, integrantes: [...i.integrantes] })),
    assinar: false,
  };
}

const texto = (min = 1) => z.string().trim().min(min, "Preencha os campos obrigatórios.");

const itemSchema = z
  .object({
    numero: z.number().int(),
    situacao: z.enum(["S", "N"]).nullable(),
    integrantes: z.array(z.number().int().min(1).max(NUMERO_INTEGRANTES)),
    descricao: z.string().trim(),
  })
  .superRefine((item, ctx) => {
    if (new Set(item.integrantes).size !== item.integrantes.length) {
      ctx.addIssue({ code: "custom", message: `Item ${item.numero}: integrante repetido.`, path: ["integrantes"] });
    }
    if (item.integrantes.length > 0 && !item.descricao) {
      ctx.addIssue({ code: "custom", message: `Item ${item.numero}: descreva a não conformidade.`, path: ["descricao"] });
    }
  });

const registroSchema = z.object({
  id: z.number().int().positive().nullable(),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
  horario: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário inválido."),
  local: texto(),
  responsavel: texto(),
  cargo: texto(),
  equipe: z.enum(EQUIPES_TP, { message: "Escolha a equipe." }),
  integrantes: z
    .array(z.string().trim().nullable())
    .length(NUMERO_INTEGRANTES, "A lista precisa ter 13 posições.")
    .transform((lista) => lista.map((nome) => (nome ? nome : null))),
  itens: z.array(itemSchema).length(ITENS_TP.length, "O formulário precisa ter 17 itens."),
  assinar: z.boolean(),
});

export type RegistroTPEntrada = Omit<RegistroTP, "id"> & { id: number | null };

/** Valida o que veio do formulário. Devolve a mensagem do primeiro erro. */
export function validarRegistroTP(
  entrada: unknown,
): { ok: true; valor: RegistroTPEntrada } | { ok: false; erro: string } {
  const r = registroSchema.safeParse(entrada);
  if (!r.success) return { ok: false, erro: r.error.issues[0]?.message ?? "Dados inválidos." };
  const d = r.data;
  // A numeração dos itens precisa vir na ordem do formulário (1 a 17).
  if (d.itens.some((item, i) => item.numero !== i + 1)) {
    return { ok: false, erro: "Os itens precisam estar na ordem do formulário." };
  }
  return { ok: true, valor: d };
}
