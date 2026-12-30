"use client";

import { Copy, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

/** Abre o WhatsApp com o texto pronto (você escolhe o contato) ou copia o texto. */
export function BotoesPlano({ texto }: { texto: string }) {
  return (
    <>
      <Button size="sm" render={<a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" />}>
        <MessageCircle data-icon="inline-start" />
        Enviar pelo WhatsApp
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(texto);
            toast.success("Texto do plano copiado.");
          } catch {
            toast.error("Não consegui copiar. Selecione o texto na tela.");
          }
        }}
      >
        <Copy data-icon="inline-start" />
        Copiar texto
      </Button>
    </>
  );
}
