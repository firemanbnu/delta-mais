/**
 * Acesso à caixa de entrada do Gmail da equipe pela API oficial.
 *
 * Configuração (variáveis de ambiente, na Vercel):
 * - GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET: credenciais OAuth do projeto no Google Cloud.
 * - GMAIL_REFRESH_TOKEN: token de longa duração da conta da equipe, com escopo gmail.modify e gmail.send.
 */

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API = "https://gmail.googleapis.com/gmail/v1/users/me";
/** Mesma busca que a rotina de sincronização usava. */
export const QUERY_CAIXA = "in:inbox newer_than:7d -category:promotions -category:social";
const DOMINIOS_IMPORTANTES = ["@medmais.com", "autentique.com.br"];

export function gmailConfigurado(): boolean {
  return Boolean(
    process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET && process.env.GMAIL_REFRESH_TOKEN,
  );
}

let tokenCache: { valor: string; expiraEm: number } | null = null;

async function tokenDeAcesso(): Promise<string> {
  if (tokenCache && tokenCache.expiraEm > Date.now() + 60_000) return tokenCache.valor;
  const corpo = new URLSearchParams({
    client_id: process.env.GMAIL_CLIENT_ID ?? "",
    client_secret: process.env.GMAIL_CLIENT_SECRET ?? "",
    refresh_token: process.env.GMAIL_REFRESH_TOKEN ?? "",
    grant_type: "refresh_token",
  });
  const r = await fetch(TOKEN_URL, { method: "POST", body: corpo, cache: "no-store" });
  if (!r.ok) throw new Error(`Gmail: falha ao renovar o acesso (${r.status}).`);
  const j = (await r.json()) as { access_token: string; expires_in: number };
  tokenCache = { valor: j.access_token, expiraEm: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

async function chamar<T>(caminho: string, init: { method?: string; corpo?: unknown } = {}): Promise<T> {
  const r = await fetch(`${API}${caminho}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${await tokenDeAcesso()}`,
      ...(init.corpo ? { "Content-Type": "application/json" } : {}),
    },
    body: init.corpo ? JSON.stringify(init.corpo) : undefined,
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Gmail: ${init.method ?? "GET"} ${caminho} falhou (${r.status}).`);
  return (r.status === 204 ? {} : await r.json()) as T;
}

type Cabecalho = { name: string; value: string };
type MensagemMeta = {
  id: string;
  threadId: string;
  labelIds?: string[];
  snippet?: string;
  internalDate?: string;
  payload?: { headers?: Cabecalho[] };
};

export type EmailLinha = {
  threadId: string;
  mensagemId: string;
  /** Nome de quem enviou (ou o endereço, se não houver nome). */
  de: string;
  endereco: string;
  assunto: string;
  trecho: string;
  recebidoEm: string;
  naoLido: boolean;
  importante: boolean;
  /** Cabeçalho Message-ID da última mensagem, para responder na mesma conversa. */
  messageIdCabecalho: string;
  total: number;
};

function cabecalho(m: MensagemMeta, nome: string): string {
  return m.payload?.headers?.find((h) => h.name.toLowerCase() === nome.toLowerCase())?.value ?? "";
}

function separarRemetente(de: string): { nome: string; endereco: string } {
  const m = de.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  if (m) return { nome: m[1].trim() || m[2], endereco: m[2].trim() };
  return { nome: de.trim(), endereco: de.trim() };
}

/** Lista as conversas da caixa de entrada, da mais recente para a mais antiga. */
export async function listarCaixa(limite = 30): Promise<EmailLinha[]> {
  const lista = await chamar<{ threads?: { id: string }[] }>(
    `/threads?q=${encodeURIComponent(QUERY_CAIXA)}&maxResults=${limite}`,
  );
  const threads = lista.threads ?? [];
  const detalhes = await Promise.all(
    threads.map((t) =>
      chamar<{ id: string; messages?: MensagemMeta[] }>(
        `/threads/${t.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date&metadataHeaders=Message-ID`,
      ),
    ),
  );

  const linhas: EmailLinha[] = [];
  for (const d of detalhes) {
    const msgs = d.messages ?? [];
    const ultima = msgs[msgs.length - 1];
    if (!ultima) continue;
    const { nome, endereco } = separarRemetente(cabecalho(ultima, "From"));
    const labels = msgs.flatMap((m) => m.labelIds ?? []);
    const dataMs = Number(ultima.internalDate ?? Date.now());
    linhas.push({
      threadId: d.id,
      mensagemId: ultima.id,
      de: nome,
      endereco,
      assunto: cabecalho(ultima, "Subject") || "(sem assunto)",
      trecho: (ultima.snippet ?? "").slice(0, 200),
      recebidoEm: new Date(dataMs).toISOString(),
      naoLido: labels.includes("UNREAD"),
      importante:
        labels.includes("IMPORTANT") || DOMINIOS_IMPORTANTES.some((dom) => endereco.toLowerCase().includes(dom)),
      messageIdCabecalho: cabecalho(ultima, "Message-ID"),
      total: msgs.length,
    });
  }
  return linhas.sort((a, b) => (a.recebidoEm < b.recebidoEm ? 1 : -1));
}

export async function marcarLida(threadId: string, lida: boolean): Promise<void> {
  await chamar(`/threads/${threadId}/modify`, {
    method: "POST",
    corpo: lida ? { removeLabelIds: ["UNREAD"] } : { addLabelIds: ["UNREAD"] },
  });
}

export async function arquivar(threadId: string): Promise<void> {
  await chamar(`/threads/${threadId}/modify`, { method: "POST", corpo: { removeLabelIds: ["INBOX"] } });
}

export async function enviarParaLixeira(threadId: string): Promise<void> {
  await chamar(`/threads/${threadId}/trash`, { method: "POST" });
}

function cabecalhoUtf8(nome: string, valor: string): string {
  // Cabeçalhos com acento precisam de codificação RFC 2047.
  return /^[\x20-\x7e]*$/.test(valor) ? `${nome}: ${valor}` : `${nome}: =?UTF-8?B?${Buffer.from(valor).toString("base64")}?=`;
}

/** Responde a conversa no próprio Gmail, na mesma thread. */
export async function responderConversa(threadId: string, texto: string): Promise<void> {
  const detalhe = await chamar<{ messages?: MensagemMeta[] }>(
    `/threads/${threadId}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Message-ID`,
  );
  const ultima = detalhe.messages?.[detalhe.messages.length - 1];
  if (!ultima) throw new Error("Conversa não encontrada.");
  const para = separarRemetente(cabecalho(ultima, "From")).endereco;
  const assuntoOriginal = cabecalho(ultima, "Subject");
  const assunto = /^re:/i.test(assuntoOriginal) ? assuntoOriginal : `Re: ${assuntoOriginal}`;
  const msgId = cabecalho(ultima, "Message-ID");

  const linhas = [
    `To: ${para}`,
    cabecalhoUtf8("Subject", assunto),
    ...(msgId ? [`In-Reply-To: ${msgId}`, `References: ${msgId}`] : []),
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(texto, "utf8").toString("base64"),
  ];
  const raw = Buffer.from(linhas.join("\r\n"), "utf8").toString("base64url");
  await chamar(`/messages/send`, { method: "POST", corpo: { raw, threadId } });
}
