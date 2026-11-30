"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, Wand2 } from "lucide-react";

import { aplicarInstrutoresAction, salvarRodizioAction } from "@/app/acoes/ptrba";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { LinhaRodizio } from "@/lib/ptrba";

type Linha = { numero: number; titulo: string; instrutor: string; fixo: boolean };

/** Edita a lista de assuntos e instrutores do mês mostrado. */
export function EditorRodizio({
  ano,
  mes,
  linhas,
  nomes,
}: {
  ano: number;
  mes: number;
  linhas: LinhaRodizio[];
  nomes: string[];
}) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [aberto, setAberto] = useState(false);
  const inicial = (): Linha[] => linhas.map((l) => ({ ...l, instrutor: l.instrutor ?? "" }));
  const [form, setForm] = useState<Linha[]>(inicial);

  const mudar = (i: number, campo: Partial<Linha>) =>
    setForm((f) => f.map((x, j) => (j === i ? { ...x, ...campo } : x)));

  if (!aberto) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setForm(inicial());
          setAberto(true);
        }}
      >
        <Pencil /> Editar instrutores deste mês
      </Button>
    );
  }

  return (
    <form
      className="space-y-2 rounded-lg border p-3"
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await salvarRodizioAction({ ano, mes, linhas: form });
          if (r.ok) {
            toast.success(r.mensagem);
            setAberto(false);
            router.refresh();
          } else toast.error(r.erro);
        });
      }}
    >
      <p className="text-xs text-muted-foreground">
        O que você gravar aqui vale para este mês; os próximos meses giram a partir dele.
      </p>
      <datalist id="nomes-ptrba">
        {nomes.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
      {form.map((l, i) => (
        <div key={i} className="grid grid-cols-[3.5rem_1fr] gap-1.5 sm:grid-cols-[3.5rem_1fr_9rem_auto_auto]">
          <Input
            type="number"
            aria-label="Número"
            value={l.numero}
            onChange={(e) => mudar(i, { numero: Number(e.target.value) })}
          />
          <Input aria-label="Assunto" value={l.titulo} onChange={(e) => mudar(i, { titulo: e.target.value })} />
          <Input
            aria-label="Instrutor"
            list="nomes-ptrba"
            value={l.instrutor}
            onChange={(e) => mudar(i, { instrutor: e.target.value })}
          />
          <label className="flex items-center gap-1 text-xs">
            <input type="checkbox" checked={l.fixo} onChange={(e) => mudar(i, { fixo: e.target.checked })} />
            fixo
          </label>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Remover assunto"
            onClick={() => setForm((f) => f.filter((_, j) => j !== i))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() =>
            setForm((f) => [
              ...f,
              { numero: Math.max(0, ...f.map((x) => x.numero)) + 1, titulo: "", instrutor: "", fixo: false },
            ])
          }
        >
          <Plus /> Assunto
        </Button>
        <span className="flex gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => setAberto(false)}>
            Cancelar
          </Button>
          <Button type="submit" size="sm" disabled={pendente}>
            Salvar
          </Button>
        </span>
      </div>
    </form>
  );
}

/** Copia os instrutores do rodízio para o cronograma do mês (Painel do dia). */
export function BotaoAplicarInstrutores({ ano, mes }: { ano: number; mes: number }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  return (
    <Button
      size="sm"
      disabled={pendente}
      onClick={() =>
        iniciar(async () => {
          const r = await aplicarInstrutoresAction({ ano, mes });
          if (r.ok) {
            toast.success(r.mensagem);
            router.refresh();
          } else toast.error(r.erro);
        })
      }
    >
      <Wand2 /> Aplicar instrutores no cronograma
    </Button>
  );
}
