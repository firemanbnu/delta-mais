"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { definirInicioAction } from "@/app/acoes/treinamento";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Data da semana 1 do programa (a avaliação inicial). */
export function FormInicio({ inicio, definido }: { inicio: string; definido: boolean }) {
  const router = useRouter();
  const [valor, setValor] = useState(inicio);
  const [pendente, iniciar] = useTransition();
  return (
    <form
      className="sem-impressao flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await definirInicioAction(valor);
          if (r.ok) {
            toast.success(r.mensagem);
            router.refresh();
          } else toast.error(r.erro);
        });
      }}
    >
      <label className="grid gap-1 text-xs text-muted-foreground">
        Início do programa (semana 1)
        <Input type="date" value={valor} onChange={(e) => setValor(e.target.value)} className="w-40" required />
      </label>
      <Button type="submit" size="sm" variant={definido ? "outline" : "default"} disabled={pendente}>
        {definido ? "Alterar" : "Confirmar início"}
      </Button>
    </form>
  );
}
