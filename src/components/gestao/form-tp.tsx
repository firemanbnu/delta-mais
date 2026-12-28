"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { salvarTpAction, type ResultadoTP } from "@/app/acoes/tp";
import { Button } from "@/components/ui/button";
import { CLASSE_SELECT } from "@/components/gestao/comum";
import {
  EQUIPES_TP,
  ITENS_TP,
  NUMERO_INTEGRANTES,
  ROTULO_EQUIPE_TP,
  type ItemTP,
  type RegistroTP,
  type Situacao,
} from "@/lib/tp";

const CLASSE_CAMPO =
  "h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export function FormTp({ inicial }: { inicial: RegistroTP }) {
  const router = useRouter();
  const [enviando, iniciarEnvio] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  const [equipe, setEquipe] = useState(inicial.equipe);
  const [data, setData] = useState(inicial.data);
  const [horario, setHorario] = useState(inicial.horario);
  const [local, setLocal] = useState(inicial.local);
  const [responsavel, setResponsavel] = useState(inicial.responsavel);
  const [cargo, setCargo] = useState(inicial.cargo);
  const [assinar, setAssinar] = useState(inicial.assinar);
  const [integrantes, setIntegrantes] = useState<(string | null)[]>(inicial.integrantes);
  const [itens, setItens] = useState<ItemTP[]>(inicial.itens);

  function atualizarItem(indice: number, mudanca: Partial<ItemTP>) {
    setItens((atuais) => atuais.map((item, i) => (i === indice ? { ...item, ...mudanca } : item)));
  }

  function alternarIntegrante(indice: number, numero: number) {
    const item = itens[indice];
    const marcados = item.integrantes.includes(numero)
      ? item.integrantes.filter((n) => n !== numero)
      : [...item.integrantes, numero];
    atualizarItem(indice, { integrantes: marcados.sort((a, b) => a - b) });
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    const registro = {
      id: inicial.id,
      data,
      horario,
      local,
      responsavel,
      cargo,
      equipe,
      integrantes: integrantes.map((nome) => (nome?.trim() ? nome.trim() : null)),
      itens,
      assinar,
    };
    const dados = new FormData();
    dados.set("registro", JSON.stringify(registro));
    if (inicial.id !== null) dados.set("id", String(inicial.id));

    iniciarEnvio(async () => {
      const resultado: ResultadoTP = await salvarTpAction(null, dados);
      if (resultado.ok) {
        toast.success("Verificação salva.");
        router.push("/gestao/tp");
        router.refresh();
      } else {
        setErro(resultado.erro);
      }
    });
  }

  return (
    <form onSubmit={enviar} className="mt-6 space-y-6">
      <section className="grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="grid gap-1 text-sm">
          Data da verificação
          <input type="date" className={CLASSE_CAMPO} value={data} onChange={(e) => setData(e.target.value)} required />
        </label>
        <label className="grid gap-1 text-sm">
          Horário
          <input type="time" className={CLASSE_CAMPO} value={horario} onChange={(e) => setHorario(e.target.value)} required />
        </label>
        <label className="grid gap-1 text-sm">
          Equipe
          <select className={CLASSE_SELECT} value={equipe} onChange={(e) => setEquipe(e.target.value as typeof equipe)}>
            {EQUIPES_TP.map((eq) => (
              <option key={eq} value={eq}>
                {ROTULO_EQUIPE_TP[eq]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Local/contrato
          <input className={CLASSE_CAMPO} value={local} onChange={(e) => setLocal(e.target.value)} required />
        </label>
        <label className="grid gap-1 text-sm">
          Responsável pela verificação
          <input className={CLASSE_CAMPO} value={responsavel} onChange={(e) => setResponsavel(e.target.value)} required />
        </label>
        <label className="grid gap-1 text-sm">
          Cargo
          <input className={CLASSE_CAMPO} value={cargo} onChange={(e) => setCargo(e.target.value)} required />
        </label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2 lg:col-span-3">
          <input type="checkbox" checked={assinar} onChange={(e) => setAssinar(e.target.checked)} />
          Imprimir a assinatura do responsável no campo ASSINATURA
        </label>
      </section>

      <section className="rounded-xl border p-4">
        <h2 className="text-sm font-semibold">Integrantes</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Os números (1 a 13) são os que aparecem nas observações dos itens.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {integrantes.map((nome, i) => (
            <label key={i} className="flex items-center gap-2 text-sm">
              <span className="w-6 text-right tabular-nums text-muted-foreground">{i + 1}.</span>
              <input
                className={CLASSE_CAMPO}
                value={nome ?? ""}
                onChange={(e) =>
                  setIntegrantes((atuais) => atuais.map((n, j) => (j === i ? e.target.value : n)))
                }
                placeholder="(vazio)"
              />
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-xl border p-4">
        <h2 className="text-sm font-semibold">Itens de verificação</h2>
        <div className="mt-3 space-y-4">
          {ITENS_TP.map((pergunta, indice) => {
            const item = itens[indice];
            return (
              <fieldset key={item.numero} className="grid gap-2 border-b pb-4 last:border-0">
                <legend className="text-sm">
                  <span className="mr-2 tabular-nums text-muted-foreground">{item.numero}.</span>
                  {pergunta}
                </legend>
                <div className="flex flex-wrap gap-4 text-sm">
                  {(["S", "N"] as Situacao[]).map((valor) => (
                    <label key={valor} className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name={`item-${item.numero}`}
                        checked={item.situacao === valor}
                        onChange={() => atualizarItem(indice, { situacao: valor })}
                      />
                      {valor === "S" ? "S (sim)" : "N (não)"}
                    </label>
                  ))}
                  <button
                    type="button"
                    className="text-xs text-muted-foreground underline"
                    onClick={() => atualizarItem(indice, { situacao: null })}
                  >
                    limpar resposta
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: NUMERO_INTEGRANTES }, (_, k) => k + 1).map((numero) => {
                    const marcado = item.integrantes.includes(numero);
                    return (
                      <button
                        key={numero}
                        type="button"
                        aria-pressed={marcado}
                        onClick={() => alternarIntegrante(indice, numero)}
                        className={`size-8 rounded-md border text-xs tabular-nums ${marcado ? "border-foreground bg-foreground text-background" : "border-input"}`}
                      >
                        {numero}
                      </button>
                    );
                  })}
                </div>
                <input
                  className={CLASSE_CAMPO}
                  placeholder="Descrição da não conformidade (ex.: zíper da jaqueta descosturado)"
                  value={item.descricao}
                  onChange={(e) => atualizarItem(indice, { descricao: e.target.value })}
                />
              </fieldset>
            );
          })}
        </div>
      </section>

      {erro ? (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {erro}
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={enviando}>
          {enviando ? "Salvando..." : "Salvar verificação"}
        </Button>
      </div>
    </form>
  );
}
