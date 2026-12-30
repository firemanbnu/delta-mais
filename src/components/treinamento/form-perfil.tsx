"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { incluirNoTreinoAction, salvarPerfilAction } from "@/app/acoes/treinamento";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function FormPerfil({
  efetivoId,
  sexo,
  nascimento,
  inicio,
  inicioGeral,
  adaptado,
  observacao,
  incluido,
}: {
  efetivoId: number;
  sexo: string | null;
  nascimento: string | null;
  inicio: string | null;
  inicioGeral: string;
  adaptado: boolean;
  observacao: string | null;
  /** É de outra equipe e foi incluído na lista. */
  incluido: boolean;
}) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [s, setS] = useState(sexo ?? "");
  const [n, setN] = useState(nascimento ?? "");
  const [i, setI] = useState(inicio ?? "");
  const [a, setA] = useState(adaptado);
  const [o, setO] = useState(observacao ?? "");

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await salvarPerfilAction({
            efetivoId,
            sexo: s === "M" || s === "F" ? s : null,
            nascimento: n || null,
            inicio: i || null,
            adaptado: a,
            observacao: o,
          });
          if (r.ok) {
            toast.success(r.mensagem);
            router.refresh();
          } else toast.error(r.erro);
        });
      }}
    >
      <label className="grid gap-1 text-sm">
        <span className="text-xs text-muted-foreground">Sexo (escolhe a tabela do TAF)</span>
        <select
          value={s}
          onChange={(e) => setS(e.target.value)}
          className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring dark:bg-input/30"
        >
          <option value="">Não informado</option>
          <option value="M">Masculino</option>
          <option value="F">Feminino</option>
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        <span className="text-xs text-muted-foreground">Data de nascimento (escolhe a faixa etária)</span>
        <Input type="date" value={n} onChange={(e) => setN(e.target.value)} />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="text-xs text-muted-foreground">
          Início no treinamento (vazio = início geral, {inicioGeral.split("-").reverse().join("/")})
        </span>
        <Input type="date" value={i} onChange={(e) => setI(e.target.value)} />
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" checked={a} onChange={(e) => setA(e.target.checked)} className="size-4 accent-primary" />
        Faz a versão adaptada dos exercícios
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        <span className="text-xs text-muted-foreground">
          O que adaptar (ex.: &quot;sem impacto: caminhada no lugar do trote&quot;). Não anote diagnóstico.
        </span>
        <Input value={o} onChange={(e) => setO(e.target.value)} maxLength={500} />
      </label>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={pendente}>
          Salvar
        </Button>
        {incluido ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={pendente}
            onClick={() =>
              iniciar(async () => {
                const r = await incluirNoTreinoAction(efetivoId, false);
                if (r.ok) {
                  toast.success(r.mensagem);
                  router.push("/treinamento");
                } else toast.error(r.erro);
              })
            }
          >
            Retirar da lista do treinamento
          </Button>
        ) : null}
      </div>
    </form>
  );
}
