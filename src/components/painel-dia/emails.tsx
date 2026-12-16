"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Archive, ChevronDown, ExternalLink, Mail, MailOpen, RefreshCw, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  arquivarAction,
  listarEmailsAction,
  lixeiraAction,
  marcarLidaAction,
  responderAction,
} from "@/app/acoes/emails";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { EmailLinha } from "@/lib/gmail";

/** Intervalo em que a tela busca novidades na caixa de entrada. */
const INTERVALO_MS = 30_000;

function quando(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function EmailsPainel() {
  const [linhas, setLinhas] = useState<EmailLinha[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [podeEditar, setPodeEditar] = useState(false);
  const [atualizadoEm, setAtualizadoEm] = useState<string | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const [rascunhos, setRascunhos] = useState<Record<string, string>>({});
  const [pendente, iniciar] = useTransition();

  const carregar = useCallback(async () => {
    const r = await listarEmailsAction();
    if (r.ok && r.dados) {
      setLinhas(r.dados.linhas);
      setPodeEditar(r.dados.podeEditar);
      setAtualizadoEm(r.dados.atualizadoEm);
      setErro(null);
    } else if (!r.ok) {
      setErro(r.erro);
    }
  }, []);

  useEffect(() => {
    // Carga inicial e atualização periódica: a tela só muda quando o Gmail responde.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
    const timer = setInterval(carregar, INTERVALO_MS);
    const aoVoltar = () => {
      if (document.visibilityState === "visible") carregar();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [carregar]);

  function executar(f: () => Promise<{ ok: boolean; erro?: string }>, sucesso: string) {
    iniciar(async () => {
      const r = await f();
      if (r.ok) {
        toast.success(sucesso);
        await carregar();
      } else toast.error(r.erro ?? "Não foi possível concluir.");
    });
  }

  function lerLinha(e: EmailLinha) {
    executar(() => marcarLidaAction(e.threadId, e.naoLido), e.naoLido ? "Marcada como lida." : "Marcada como não lida.");
  }

  function arquivarLinha(e: EmailLinha) {
    setAberto(null);
    executar(() => arquivarAction(e.threadId), "Arquivada.");
  }

  function lixeiraLinha(e: EmailLinha) {
    if (!window.confirm(`Mover "${e.assunto}" para a lixeira do Gmail?`)) return;
    setAberto(null);
    executar(() => lixeiraAction(e.threadId), "Movida para a lixeira.");
  }

  function enviarResposta(e: EmailLinha) {
    const texto = rascunhos[e.threadId] ?? "";
    iniciar(async () => {
      const r = await responderAction(e.threadId, texto);
      if (r.ok) {
        toast.success("Resposta enviada.");
        setRascunhos((s) => ({ ...s, [e.threadId]: "" }));
        setAberto(null);
        await carregar();
      } else toast.error(r.erro);
    });
  }

  const naoLidos = linhas?.filter((e) => e.naoLido).length ?? 0;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {atualizadoEm ? `Atualiza sozinho a cada 30 s · última leitura ${quando(atualizadoEm)}` : "Carregando…"}
        </span>
        <Button variant="ghost" size="sm" onClick={() => carregar()} disabled={pendente} aria-label="Atualizar agora">
          <RefreshCw className={`size-3.5 ${pendente ? "animate-spin" : ""}`} aria-hidden /> Atualizar
        </Button>
      </div>

      {erro ? (
        <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">{erro}</p>
      ) : linhas === null ? (
        <p className="text-sm text-muted-foreground">Carregando e-mails…</p>
      ) : linhas.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum e-mail nos últimos 7 dias.</p>
      ) : (
        <ul className="divide-y">
          {linhas.map((e) => {
            const expandido = aberto === e.threadId;
            return (
              <li key={e.threadId} className="py-2">
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={() => setAberto(expandido ? null : e.threadId)}
                    className="group min-w-0 flex-1 rounded-md text-left"
                    aria-expanded={expandido}
                  >
                    <span className="flex items-baseline justify-between gap-2 text-sm">
                      <span className={`truncate ${e.naoLido ? "font-semibold" : ""}`}>{e.assunto}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{quando(e.recebidoEm)}</span>
                    </span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      {e.importante ? (
                        <Badge variant="outline" className="h-4 px-1 text-[10px]">
                          importante
                        </Badge>
                      ) : null}
                      {e.naoLido ? <span className="size-1.5 rounded-full bg-sky-500" aria-label="Não lida" /> : null}
                      <span className="truncate">{e.de}</span>
                      {e.total > 1 ? <span>· {e.total} msgs</span> : null}
                      <ChevronDown className={`size-3 transition ${expandido ? "rotate-180" : ""}`} aria-hidden />
                    </span>
                  </button>
                </div>

                {expandido ? (
                  <div className="mt-2 space-y-2 rounded-lg bg-secondary/40 p-3">
                    {e.trecho ? <p className="text-xs text-muted-foreground">{e.trecho}</p> : null}
                    {podeEditar ? (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => lerLinha(e)} disabled={pendente}>
                            {e.naoLido ? <MailOpen className="size-3.5" aria-hidden /> : <Mail className="size-3.5" aria-hidden />}
                            {e.naoLido ? "Marcar como lida" : "Marcar como não lida"}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => arquivarLinha(e)} disabled={pendente}>
                            <Archive className="size-3.5" aria-hidden /> Arquivar
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => lixeiraLinha(e)} disabled={pendente}>
                            <Trash2 className="size-3.5" aria-hidden /> Lixeira
                          </Button>
                          <a
                            href={`https://mail.google.com/mail/u/0/#all/${e.threadId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm text-muted-foreground hover:text-foreground"
                          >
                            <ExternalLink className="size-3.5" aria-hidden /> Abrir no Gmail
                          </a>
                        </div>
                        <div className="space-y-1.5">
                          <Textarea
                            aria-label="Resposta"
                            rows={3}
                            placeholder={`Responder para ${e.de}…`}
                            value={rascunhos[e.threadId] ?? ""}
                            onChange={(ev) => setRascunhos((s) => ({ ...s, [e.threadId]: ev.target.value }))}
                          />
                          <div className="flex justify-end">
                            <Button
                              size="sm"
                              onClick={() => enviarResposta(e)}
                              disabled={pendente || (rascunhos[e.threadId] ?? "").trim().length === 0}
                            >
                              <Send className="size-3.5" aria-hidden /> Enviar resposta
                            </Button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Entre na Gestão para marcar, arquivar ou responder e-mails.
                      </p>
                    )}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {linhas ? <p className="mt-2 text-xs text-muted-foreground">{naoLidos} não lidos</p> : null}
    </div>
  );
}
