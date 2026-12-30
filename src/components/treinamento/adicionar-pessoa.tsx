"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";

import { adicionarPessoaTreinoAction } from "@/app/acoes/treinamento";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const NOVA = "nova";

/** Adiciona à lista do treinamento alguém de outra equipe ou uma pessoa nova, com a data de início dela. */
export function AdicionarPessoa({
  opcoes,
  inicioGeral,
}: {
  opcoes: { id: number; nome: string; detalhe: string }[];
  inicioGeral: string;
}) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [aberto, setAberto] = useState(false);
  const [quem, setQuem] = useState(NOVA);
  const [nome, setNome] = useState("");
  const [sexo, setSexo] = useState("");
  const [nascimento, setNascimento] = useState("");
  const [inicio, setInicio] = useState(inicioGeral);

  const campoSelect =
    "h-8 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring dark:bg-input/30";

  if (!aberto) {
    return (
      <Button size="sm" variant="outline" className="sem-impressao" onClick={() => setAberto(true)}>
        <UserPlus data-icon="inline-start" />
        Adicionar pessoa
      </Button>
    );
  }

  return (
    <form
      className="sem-impressao mt-2 grid w-full gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5"
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await adicionarPessoaTreinoAction({
            efetivoId: quem === NOVA ? null : Number(quem),
            nome,
            sexo: sexo === "M" || sexo === "F" ? sexo : null,
            nascimento: nascimento || null,
            inicio: inicio && inicio !== inicioGeral ? inicio : null,
          });
          if (r.ok) {
            toast.success(r.mensagem);
            setAberto(false);
            setNome("");
            setSexo("");
            setNascimento("");
            setQuem(NOVA);
            router.refresh();
          } else toast.error(r.erro);
        });
      }}
    >
      <label className="grid gap-1 text-sm lg:col-span-2">
        <span className="text-xs text-muted-foreground">Quem</span>
        <select value={quem} onChange={(e) => setQuem(e.target.value)} className={campoSelect}>
          <option value={NOVA}>Pessoa nova (digitar o nome)</option>
          {opcoes.map((o) => (
            <option key={o.id} value={o.id}>
              {o.nome} ({o.detalhe})
            </option>
          ))}
        </select>
        {quem === NOVA ? (
          <Input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Nome completo"
            maxLength={120}
            className="mt-1"
            required
          />
        ) : null}
      </label>
      <label className="grid content-start gap-1 text-sm">
        <span className="text-xs text-muted-foreground">Sexo</span>
        <select value={sexo} onChange={(e) => setSexo(e.target.value)} className={campoSelect}>
          <option value="">Não informado</option>
          <option value="M">Masculino</option>
          <option value="F">Feminino</option>
        </select>
      </label>
      <label className="grid content-start gap-1 text-sm">
        <span className="text-xs text-muted-foreground">Data de nascimento</span>
        <Input type="date" value={nascimento} onChange={(e) => setNascimento(e.target.value)} />
      </label>
      <label className="grid content-start gap-1 text-sm">
        <span className="text-xs text-muted-foreground">Início no treinamento</span>
        <Input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} required />
      </label>
      <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-3">
        Pessoa nova entra também no Efetivo da Gestão, como integrante da Delta.
      </p>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-2 lg:justify-end">
        <Button type="button" size="sm" variant="ghost" onClick={() => setAberto(false)} disabled={pendente}>
          Cancelar
        </Button>
        <Button type="submit" size="sm" disabled={pendente}>
          Adicionar
        </Button>
      </div>
    </form>
  );
}
