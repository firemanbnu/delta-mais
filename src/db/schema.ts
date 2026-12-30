import { relations, sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { FUNCOES, NOITES_DE_SERVICO } from "../lib/dominio";
import type { ItemTP as ItemTPSalvo } from "../lib/tp";
import {
  EQUIPES_EFETIVO,
  FORMAS_DOCUMENTO,
  FUNCOES_EFETIVO,
  GRUPOS_DOCUMENTO,
  SITUACOES_DOCUMENTO,
  SITUACOES_EFETIVO,
} from "../lib/gestao";

/*
 * Valores das tabelas `automacao_*`, do antigo agente de assinaturas no
 * Autentique. O recurso foi removido do app; as tabelas continuam no banco
 * para não apagar dados sem decisão explícita.
 */
const TIPOS_TAREFA = ["CONECTAR", "DETECTAR", "POSICIONAR", "FECHAR"] as const;
const STATUS_TAREFA = ["PENDENTE", "EXECUTANDO", "CONCLUIDO", "FALHOU"] as const;
const CAMPOS_AUTOMACAO = ["ASSINATURA", "DATA"] as const;
const FONTES_AUTOMACAO = ["TEXTO", "OCR", "MANUAL"] as const;

export const enumFuncao = pgEnum("funcao", FUNCOES);
export const enumUnidade = pgEnum("unidade", ["F2", "F3", "CRS"]);
export const enumGrupoPosto = pgEnum("grupo_posto", ["MC", "BA_RE", "FIXO"]);
export const enumStatusPeriodo = pgEnum("status_periodo", ["RASCUNHO", "PUBLICADO"]);
export const enumOrigem = pgEnum("origem", ["AUTO", "MANUAL"]);
export const enumTipoAusencia = pgEnum("tipo_ausencia", [
  "FERIAS",
  "ATESTADO",
  "DISPENSA",
]);
export const enumNoiteDeServico = pgEnum("noite_de_servico", NOITES_DE_SERVICO);
export const enumTipoTarefaAutomacao = pgEnum("tipo_tarefa_automacao", TIPOS_TAREFA);
export const enumStatusTarefaAutomacao = pgEnum("status_tarefa_automacao", STATUS_TAREFA);
export const enumCampoAutomacao = pgEnum("campo_automacao", CAMPOS_AUTOMACAO);
export const enumFonteAutomacao = pgEnum("fonte_automacao", FONTES_AUTOMACAO);

export const teams = pgTable("teams", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  nome: text("nome").notNull(),
  descricao: text("descricao"),
  ativo: boolean("ativo").notNull().default(true),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("teams_nome_idx").on(t.nome)]);

export const people = pgTable(
  "people",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    equipeId: integer("equipe_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    nome: text("nome").notNull(),
    matricula: text("matricula"),
    funcao: enumFuncao("funcao").notNull(),
    telefone: text("telefone"),
    postoFixo: text("posto_fixo"),
    ativo: boolean("ativo").notNull().default(true),
    ordem: integer("ordem").notNull().default(0),
    observacoes: text("observacoes"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("people_equipe_idx").on(t.equipeId),
    index("people_funcao_idx").on(t.funcao),
  ],
);

export const posts = pgTable(
  "posts",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    codigo: text("codigo").notNull(),
    unidade: enumUnidade("unidade").notNull(),
    rotulo: text("rotulo").notNull(),
    grupo: enumGrupoPosto("grupo").notNull(),
    posicaoNoCiclo: integer("posicao_no_ciclo"),
    ordem: integer("ordem").notNull(),
    comunicacao: boolean("comunicacao").notNull().default(false),
    funcoes: enumFuncao("funcoes").array().notNull(),
    ativo: boolean("ativo").notNull().default(true),
  },
  (t) => [
    uniqueIndex("posts_codigo_idx").on(t.codigo),
    uniqueIndex("posts_ordem_idx").on(t.ordem),
  ],
);

export const periods = pgTable(
  "periods",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    ano: integer("ano").notNull(),
    mes: integer("mes").notNull(),
    status: enumStatusPeriodo("status").notNull().default("RASCUNHO"),
    observacoes: text("observacoes"),
    publicadoEm: timestamp("publicado_em", { withTimezone: true }),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("periods_ano_mes_idx").on(t.ano, t.mes),
    index("periods_ano_idx").on(t.ano),
  ],
);

export const assignments = pgTable(
  "assignments",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    periodoId: integer("periodo_id")
      .notNull()
      .references(() => periods.id, { onDelete: "cascade" }),
    postoId: integer("posto_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    pessoaId: integer("pessoa_id").references(() => people.id, { onDelete: "set null" }),
    origem: enumOrigem("origem").notNull().default("AUTO"),
    observacao: text("observacao"),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("assignments_periodo_posto_idx").on(t.periodoId, t.postoId),
    index("assignments_pessoa_idx").on(t.pessoaId),
  ],
);

export const absences = pgTable(
  "absences",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    pessoaId: integer("pessoa_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    inicio: date("inicio").notNull(),
    fim: date("fim").notNull(),
    tipo: enumTipoAusencia("tipo").notNull(),
    /**
     * Nome de quem cobre as férias. É só texto: o ferista pode não ter
     * cadastro no quadro.
     */
    ferista: text("ferista"),
    /**
     * Quem assume a função do ausente na viatura. `null` quando o próprio
     * ferista cobre a função. Ver `src/lib/cobertura.ts`.
     *
     * Sem relação do Drizzle de propósito: uma segunda relação de `absences`
     * para `people` deixaria ambígua a `many(absences)` de `peopleRelations`.
     */
    cobreFuncaoId: integer("cobre_funcao_id").references(() => people.id, {
      onDelete: "set null",
    }),
    observacoes: text("observacoes"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("absences_pessoa_idx").on(t.pessoaId),
    index("absences_periodo_idx").on(t.inicio, t.fim),
  ],
);

export const settings = pgTable("settings", {
  id: integer("id").primaryKey(),
  turnoInicio: time("turno_inicio").notNull().default("19:00:00"),
  turnoFim: time("turno_fim").notNull().default("07:00:00"),
  dataAncora: date("data_ancora").notNull().default("2026-10-02"),
  noiteDeServico: enumNoiteDeServico("noite_de_servico").notNull().default("PAR"),
  radioAncora: date("radio_ancora").notNull().default("2026-10-02"),
  equipeId: integer("equipe_id").references(() => teams.id, { onDelete: "set null" }),
  observacoes: text("observacoes"),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * Posição de cada operador de rádio no seu anel.
 *
 * O anel é a ordem do rodízio (1 e 2) e `ordem` é a posição dentro dele, de 0
 * a 3. A escala em si não é guardada: ela é recalculada a partir daqui, e só
 * as trocas manuais ficam em `radio_excecao`.
 */
export const radioAnel = pgTable(
  "radio_anel",
  {
    pessoaId: integer("pessoa_id")
      .primaryKey()
      .references(() => people.id, { onDelete: "cascade" }),
    anel: integer("anel").notNull(),
    ordem: integer("ordem").notNull(),
  },
  (t) => [
    uniqueIndex("radio_anel_anel_ordem_idx").on(t.anel, t.ordem),
    index("radio_anel_anel_idx").on(t.anel),
  ],
);

/** Troca manual de operador numa faixa de uma noite específica. */
export const radioExcecao = pgTable(
  "radio_excecao",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    periodoId: integer("periodo_id")
      .notNull()
      .references(() => periods.id, { onDelete: "cascade" }),
    data: date("data").notNull(),
    slot: text("slot").notNull(),
    pessoaId: integer("pessoa_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("radio_excecao_periodo_data_slot_idx").on(t.periodoId, t.data, t.slot),
    index("radio_excecao_periodo_idx").on(t.periodoId),
  ],
);

/**
 * Fila de comandos entre a página `/assinaturas` e o agente local.
 *
 * A página só grava a linha (PENDENTE); quem retoma é o agente, que faz o
 * UPDATE ... RETURNING num statement único — compatível com o driver HTTP do
 * Neon, que não tem transação. O resultado do trabalho volta em `resultado`.
 */
export const automacaoComando = pgTable(
  "automacao_comando",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    tipo: enumTipoTarefaAutomacao("tipo").notNull(),
    status: enumStatusTarefaAutomacao("status").notNull().default("PENDENTE"),
    payload: text("payload"),
    resultado: text("resultado"),
    erro: text("erro"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("automacao_comando_status_idx").on(t.status),
    index("automacao_comando_criado_idx").on(t.criadoEm),
  ],
);

/**
 * Uma linha da tabela de revisão da UI: onde cai assinatura/data de cada nome.
 *
 * `xPct`/`yPct` são percentuais da página do documento (0–100), o mesmo
 * sistema de coordenadas que o Autentique usa internamente.
 */
export const automacaoPosicao = pgTable(
  "automacao_posicao",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    nome: text("nome").notNull(),
    campo: enumCampoAutomacao("campo").notNull(),
    pagina: integer("pagina").notNull().default(1),
    xPct: text("x_pct").notNull(),
    yPct: text("y_pct").notNull(),
    fonte: enumFonteAutomacao("fonte").notNull().default("MANUAL"),
    confianca: text("confianca"),
    ordem: integer("ordem").notNull().default(0),
  },
  (t) => [index("automacao_posicao_ordem_idx").on(t.ordem)],
);

/** Heartbeat do agente local: a UI lê isto para mostrar online/offline. */
export const automacaoAgente = pgTable("automacao_agente", {
  id: integer("id").primaryKey(),
  urlAtual: text("url_atual"),
  navegadorAberto: boolean("navegador_aberto").notNull().default(false),
  batidoEm: timestamp("batido_em", { withTimezone: true }).notNull().defaultNow(),
});

/*
 * Gestão: efetivo de todas as equipes e controle de documentos.
 *
 * O efetivo é separado de `people` (o quadro da escala da Delta): ele cobre as
 * quatro equipes, os feristas e a gerência, e vem do cadastro do SCI NVT.
 */
export const enumEquipeEfetivo = pgEnum("equipe_efetivo", EQUIPES_EFETIVO);
export const enumFuncaoEfetivo = pgEnum("funcao_efetivo", FUNCOES_EFETIVO);
export const enumSituacaoEfetivo = pgEnum("situacao_efetivo", SITUACOES_EFETIVO);
export const enumGrupoDocumento = pgEnum("grupo_documento", GRUPOS_DOCUMENTO);
export const enumFormaDocumento = pgEnum("forma_documento", FORMAS_DOCUMENTO);
export const enumSituacaoDocumento = pgEnum("situacao_documento", SITUACOES_DOCUMENTO);

export const efetivo = pgTable(
  "efetivo",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    nome: text("nome").notNull(),
    nomeGuerra: text("nome_guerra"),
    matricula: text("matricula"),
    funcao: enumFuncaoEfetivo("funcao"),
    equipe: enumEquipeEfetivo("equipe"),
    situacao: enumSituacaoEfetivo("situacao").notNull().default("ATIVO"),
    /** Nome da pasta da pessoa no Drive "Controle Documentos". */
    pastaDrive: text("pasta_drive"),
    /** WhatsApp (com DDD), usado para enviar links de formulários. */
    telefone: text("telefone"),
    observacoes: text("observacoes"),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("efetivo_nome_idx").on(t.nome),
    index("efetivo_equipe_idx").on(t.equipe),
  ],
);

export const tiposDocumento = pgTable(
  "tipos_documento",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    codigo: text("codigo").notNull(),
    nome: text("nome").notNull(),
    grupo: enumGrupoDocumento("grupo").notNull(),
    forma: enumFormaDocumento("forma").notNull().default("REALIZACAO"),
    /** Meses de validade a partir da realização. `null` = não definida. */
    validadeMeses: integer("validade_meses"),
    /** Funções que precisam do documento. Vazio = todas. */
    funcoesObrigatorias: enumFuncaoEfetivo("funcoes_obrigatorias").array().notNull().default([]),
    ordem: integer("ordem").notNull().default(0),
    ativo: boolean("ativo").notNull().default(true),
  },
  (t) => [uniqueIndex("tipos_documento_codigo_idx").on(t.codigo)],
);

export const documentosPessoa = pgTable(
  "documentos_pessoa",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    efetivoId: integer("efetivo_id")
      .notNull()
      .references(() => efetivo.id, { onDelete: "cascade" }),
    tipoId: integer("tipo_id")
      .notNull()
      .references(() => tiposDocumento.id, { onDelete: "cascade" }),
    /** Realização ou vencimento, conforme a `forma` do tipo. */
    data: date("data"),
    situacao: enumSituacaoDocumento("situacao").notNull().default("ENTREGUE"),
    arquivoUrl: text("arquivo_url"),
    observacao: text("observacao"),
    /** De onde veio a última informação: PLANILHA, MANUAL ou DRIVE. */
    origem: text("origem").notNull().default("MANUAL"),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("documentos_pessoa_efetivo_tipo_idx").on(t.efetivoId, t.tipoId),
    index("documentos_pessoa_tipo_idx").on(t.tipoId),
  ],
);

/**
 * Avaliação de desempenho: uma por pessoa e ciclo (ano). As notas ficam por
 * número do item da planilha da empresa (1 a 24, sem o 6).
 */
export const avaliacoesDesempenho = pgTable(
  "avaliacoes_desempenho",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    efetivoId: integer("efetivo_id")
      .notNull()
      .references(() => efetivo.id, { onDelete: "cascade" }),
    ciclo: integer("ciclo").notNull(),
    notas: jsonb("notas").$type<Record<string, number>>().notNull().default({}),
    /** Anotações do avaliador (fatos observados). Não vão para a planilha. */
    observacoes: text("observacoes"),
    /** Plano de desenvolvimento combinado com a pessoa. Não vai para a planilha. */
    planoAcao: text("plano_acao"),
    dataAvaliacao: date("data_avaliacao"),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("avaliacoes_desempenho_efetivo_ciclo_idx").on(t.efetivoId, t.ciclo),
    index("avaliacoes_desempenho_ciclo_idx").on(t.ciclo),
  ],
);

/**
 * Avaliação pelos colegas (anônima). A rodada define quem aparece no
 * formulário; cada convite é um link de uso único para um respondente.
 */
export const avaliacoesParesRodadas = pgTable("avaliacoes_pares_rodadas", {
  ciclo: integer("ciclo").primaryKey(),
  /** Ids do efetivo avaliados no formulário (o respondente não avalia a si mesmo). */
  avaliados: jsonb("avaliados").$type<number[]>().notNull().default([]),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const avaliacoesParesConvites = pgTable(
  "avaliacoes_pares_convites",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    ciclo: integer("ciclo").notNull(),
    efetivoId: integer("efetivo_id")
      .notNull()
      .references(() => efetivo.id, { onDelete: "cascade" }),
    token: text("token").notNull(),
    /** Hash do segredo do aparelho que abriu o link primeiro. */
    aparelhoHash: text("aparelho_hash"),
    abertoEm: timestamp("aberto_em", { withTimezone: true }),
    respondidoEm: timestamp("respondido_em", { withTimezone: true }),
    revogadoEm: timestamp("revogado_em", { withTimezone: true }),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("avaliacoes_pares_convites_token_idx").on(t.token),
    index("avaliacoes_pares_convites_ciclo_idx").on(t.ciclo),
  ],
);

/**
 * Notas dadas pelos colegas. Propositalmente sem respondente, sem convite e
 * sem horário: não há como ligar uma resposta a quem respondeu.
 */
export const avaliacoesParesNotas = pgTable(
  "avaliacoes_pares_notas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ciclo: integer("ciclo").notNull(),
    avaliadoId: integer("avaliado_id")
      .notNull()
      .references(() => efetivo.id, { onDelete: "cascade" }),
    notas: jsonb("notas").$type<Record<string, number>>().notNull().default({}),
  },
  (t) => [index("avaliacoes_pares_notas_ciclo_avaliado_idx").on(t.ciclo, t.avaliadoId)],
);

/**
 * Diário de desempenho: fatos positivos ou negativos anotados ao longo do
 * ciclo, para servir de base na próxima avaliação. Não vão para a planilha.
 */
export const desempenhoRegistros = pgTable(
  "desempenho_registros",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    efetivoId: integer("efetivo_id")
      .notNull()
      .references(() => efetivo.id, { onDelete: "cascade" }),
    ciclo: integer("ciclo").notNull(),
    data: date("data").notNull(),
    /** POSITIVO ou NEGATIVO. */
    tipo: text("tipo").notNull(),
    /** Número da competência da planilha a que o fato se refere (opcional). */
    competencia: integer("competencia"),
    texto: text("texto").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("desempenho_registros_efetivo_ciclo_idx").on(t.efetivoId, t.ciclo)],
);

/**
 * Checklist de verificação de TPs (MMS.BR.ST.FOR.007). Cada registro guarda
 * o cabeçalho, os 13 integrantes da lista e os 17 itens, para o PDF sair
 * igual ao papel e para copiar o mês anterior.
 */
export const tpVerificacoes = pgTable(
  "tp_verificacoes",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    data: date("data").notNull(),
    horario: text("horario").notNull(),
    local: text("local").notNull(),
    responsavel: text("responsavel").notNull(),
    cargo: text("cargo").notNull(),
    equipe: text("equipe").notNull(),
    integrantes: jsonb("integrantes").$type<(string | null)[]>().notNull(),
    itens: jsonb("itens").$type<ItemTPSalvo[]>().notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("tp_verificacoes_data_idx").on(t.data)],
);

/**
 * Painel do dia: trocas de serviço combinadas para cada noite de plantão.
 * Os nomes são texto livre porque quem entra pode ser de outra equipe.
 */
export const trocasServico = pgTable(
  "trocas_servico",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    data: date("data").notNull(),
    sai: text("sai").notNull(),
    entra: text("entra").notNull(),
    observacao: text("observacao"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("trocas_servico_data_idx").on(t.data)],
);

/**
 * Programação de PTR-BA por noite (tabela "Escala Delta" do mês).
 * `ordem` 1 a 3 são as instruções; `ordem` 0 guarda a atividade física do dia.
 */
export const ptrbaProgramacao = pgTable(
  "ptrba_programacao",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    data: date("data").notNull(),
    ordem: integer("ordem").notNull(),
    assunto: text("assunto").notNull(),
    instrutor: text("instrutor"),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("ptrba_programacao_data_ordem_idx").on(t.data, t.ordem)],
);

/**
 * Rodízio de instrutores de PTR-BA: um assunto por linha com o instrutor do
 * mês-base. Todo mês os instrutores descem uma linha (o último volta ao
 * primeiro); os assuntos marcados como fixos não mudam.
 */
export const ptrbaRodizio = pgTable("ptrba_rodizio", {
  numero: integer("numero").primaryKey(),
  titulo: text("titulo").notNull(),
  instrutor: text("instrutor"),
  fixo: boolean("fixo").notNull().default(false),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
});

/** Mês ao qual os instrutores gravados em `ptrba_rodizio` se referem (uma linha só). */
export const ptrbaRodizioBase = pgTable("ptrba_rodizio_base", {
  id: integer("id").primaryKey(),
  mes: date("mes").notNull(),
});

/** E-mails do Gmail da equipe, copiados por uma tarefa agendada do Claude. */
export const painelEmails = pgTable(
  "painel_emails",
  {
    id: text("id").primaryKey(),
    threadId: text("thread_id"),
    de: text("de").notNull(),
    assunto: text("assunto").notNull(),
    trecho: text("trecho"),
    recebidoEm: timestamp("recebido_em", { withTimezone: true }).notNull(),
    link: text("link"),
    naoLido: boolean("nao_lido").notNull().default(false),
    importante: boolean("importante").notNull().default(false),
    importadoEm: timestamp("importado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("painel_emails_recebido_idx").on(t.recebidoEm)],
);

/** Quando cada fonte externa do painel foi atualizada pela última vez. */
export const painelSincronizacao = pgTable("painel_sincronizacao", {
  fonte: text("fonte").primaryKey(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  detalhe: text("detalhe"),
});

/**
 * Treinamento físico (preparação para o TAF). Dados de cada integrante
 * acompanhado: sexo e nascimento escolhem a linha da tabela do TAF. Não há
 * campo de diagnóstico: só se a pessoa faz versão adaptada e uma observação
 * livre do chefe de equipe sobre o que adaptar.
 */
export const tafPerfil = pgTable("taf_perfil", {
  efetivoId: integer("efetivo_id")
    .primaryKey()
    .references(() => efetivo.id, { onDelete: "cascade" }),
  sexo: text("sexo"),
  nascimento: date("nascimento"),
  /** Início individual (ex.: voltou de férias, entrou depois). Vazio = início geral. */
  inicio: date("inicio"),
  adaptado: boolean("adaptado").notNull().default(false),
  observacao: text("observacao"),
  /** Pessoa de outra equipe acompanhada junto com a Delta (ex.: ferista). */
  incluido: boolean("incluido").notNull().default(false),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
});

/** Configuração do programa (uma linha só, id = 1). */
export const tafPrograma = pgTable("taf_programa", {
  id: integer("id").primaryKey(),
  inicio: date("inicio").notNull(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
});

/** Sessões semanais: TREINO ou AVALIACAO (os três testes do TAF). */
export const tafSessoes = pgTable(
  "taf_sessoes",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    data: date("data").notNull(),
    tipo: text("tipo").notNull(),
    aplicador: text("aplicador"),
    observacoes: text("observacoes"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("taf_sessoes_data_tipo_idx").on(t.data, t.tipo)],
);

/** Ficha de cada pessoa na sessão (modelo do Anexo A do PRTAF 1). */
export const tafRegistros = pgTable(
  "taf_registros",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    sessaoId: integer("sessao_id")
      .notNull()
      .references(() => tafSessoes.id, { onDelete: "cascade" }),
    efetivoId: integer("efetivo_id")
      .notNull()
      .references(() => efetivo.id, { onDelete: "cascade" }),
    presente: boolean("presente").notNull().default(true),
    flexoes: integer("flexoes"),
    abdominais: integer("abdominais"),
    /** Distância da corrida de 12 min, em metros (avaliação). */
    corrida: integer("corrida"),
    /** Minutos de aeróbio feitos no treino. */
    aerobioMin: integer("aerobio_min"),
    adaptado: boolean("adaptado").notNull().default(false),
    observacao: text("observacao"),
  },
  (t) => [
    uniqueIndex("taf_registros_sessao_efetivo_idx").on(t.sessaoId, t.efetivoId),
    index("taf_registros_efetivo_idx").on(t.efetivoId),
  ],
);

export const teamsRelations = relations(teams, ({ many }) => ({
  people: many(people),
}));

export const peopleRelations = relations(people, ({ one, many }) => ({
  equipe: one(teams, { fields: [people.equipeId], references: [teams.id] }),
  assignments: many(assignments),
  absences: many(absences),
  radioAnel: one(radioAnel),
  radioExcecoes: many(radioExcecao),
}));

export const postsRelations = relations(posts, ({ many }) => ({
  assignments: many(assignments),
}));

export const periodsRelations = relations(periods, ({ many }) => ({
  assignments: many(assignments),
}));

export const assignmentsRelations = relations(assignments, ({ one }) => ({
  periodo: one(periods, { fields: [assignments.periodoId], references: [periods.id] }),
  posto: one(posts, { fields: [assignments.postoId], references: [posts.id] }),
  pessoa: one(people, { fields: [assignments.pessoaId], references: [people.id] }),
}));

export const absencesRelations = relations(absences, ({ one }) => ({
  pessoa: one(people, { fields: [absences.pessoaId], references: [people.id] }),
}));

export const radioAnelRelations = relations(radioAnel, ({ one }) => ({
  pessoa: one(people, { fields: [radioAnel.pessoaId], references: [people.id] }),
}));

export const radioExcecaoRelations = relations(radioExcecao, ({ one }) => ({
  periodo: one(periods, { fields: [radioExcecao.periodoId], references: [periods.id] }),
  pessoa: one(people, { fields: [radioExcecao.pessoaId], references: [people.id] }),
}));

export type Efetivo = typeof efetivo.$inferSelect;
export type TipoDocumento = typeof tiposDocumento.$inferSelect;
export type DocumentoPessoa = typeof documentosPessoa.$inferSelect;
export type AvaliacaoDesempenho = typeof avaliacoesDesempenho.$inferSelect;
export type ConvitePares = typeof avaliacoesParesConvites.$inferSelect;
export type TafPerfil = typeof tafPerfil.$inferSelect;
export type TafSessao = typeof tafSessoes.$inferSelect;
export type TafRegistro = typeof tafRegistros.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type Person = typeof people.$inferSelect;
export type NewPerson = typeof people.$inferInsert;
export type Post = typeof posts.$inferSelect;
export type Period = typeof periods.$inferSelect;
export type Assignment = typeof assignments.$inferSelect;
export type Absence = typeof absences.$inferSelect;
export type Settings = typeof settings.$inferSelect;
export type RadioAnel = typeof radioAnel.$inferSelect;
export type RadioExcecao = typeof radioExcecao.$inferSelect;
export type AutomacaoComando = typeof automacaoComando.$inferSelect;
export type NewAutomacaoComando = typeof automacaoComando.$inferInsert;
export type AutomacaoPosicao = typeof automacaoPosicao.$inferSelect;
export type AutomacaoAgente = typeof automacaoAgente.$inferSelect;

export const VERSAO_PADRAO = sql`1`;
