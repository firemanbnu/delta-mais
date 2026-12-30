"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save, Trash2 } from "lucide-react";

import { excluirSessaoAction, salvarSessaoAction } from "@/app/acoes/treinamento";
import { SeloConceito } from "@/components/treinamento/comum";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ROTULO_TIPO_SESSAO,
  classificar,
  idadeEm,
  type Sexo,
  type Teste,
  type TipoSessao,
} from "@/lib/taf";

export type MembroSessao = {
  id: number;
  nome: string;
  rotulo: string;
  sexo: Sexo | null;
  nascimento: string | null;
  adaptado: boolean;
  /** Ex.: "Flexão 2×7 · Abdominal 2×12". */
  prescricao: string | null;
};

type Linha = {
  efetivoId: number;
  presente: boolean;
  flexoes: string;
  abdominais: string;
  corrida: string;
  aerobioMin: string;
  adaptado: boolean;
  observacao: string;
};

export type RegistroSalvo = {
  efetivoId: number;
  presente: boolean;
  flexoes: number | null;
  abdominais: number | null;
  corrida: number | null;
  aerobioMin: number | null;
  adaptado: boolean;
  observacao: string | null;
};

function numero(v: string): number | null {
  const t = v.trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

const campo =
  "h-8 w-16 rounded-md border border-input bg-transparent px-1.5 text-right text-sm tabular-nums outline-none focus-visible:border-ring dark:bg-input/30";

export function FormSessao({
  id,
  dataInicial,
  tipoInicial,
  aplicadorInicial,
  observacoesInicial,
  membros,
  registros,
  minutosSugeridos,
}: {
  id: number | null;
  dataInicial: string;
  tipoInicial: TipoSessao;
  aplicadorInicial: string | null;
  observacoesInicial: string | null;
  membros: MembroSessao[];
  registros: RegistroSalvo[];
  minutosSugeridos: number;
}) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [data, setData] = useState(dataInicial);
  const [tipo, setTipo] = useState<TipoSessao>(tipoInicial);
  const [aplicador, setAplicador] = useState(aplicadorInicial ?? "");
  const [observacoes, setObservacoes] = useState(observacoesInicial ?? "");
  const salvos = new Map(registros.map((r) => [r.efetivoId, r]));
  const [linhas, setLinhas] = useState<Linha[]>(() =>
    membros.map((m) => {
      const r = salvos.get(m.id);
      return {
        efetivoId: m.id,
        presente: r ? r.presente : !id,
        flexoes: r?.flexoes?.toString() ?? "",
        abdominais: r?.abdominais?.toString() ?? "",
        corrida: r?.corrida?.toString() ?? "",
        aerobioMin: r?.aerobioMin?.toString() ?? (id ? "" : String(minutosSugeridos)),
        adaptado: r ? r.adaptado : m.adaptado,
        observacao: r?.observacao ?? "",
      };
    }),
  );
  const avaliacao = tipo === "AVALIACAO";

  function mudar(i: number, parte: Partial<Linha>) {
    setLinhas((atual) => atual.map((l, j) => (j === i ? { ...l, ...parte } : l)));
  }

  function conceito(m: MembroSessao, teste: Teste, valor: string) {
    const v = numero(valor);
    if (v === null || !m.sexo || !m.nascimento) return null;
    return classificar(m.sexo, idadeEm(m.nascimento, data), teste, v);
  }

  function salvar() {
    iniciar(async () => {
      const r = await salvarSessaoAction({
        id,
        data,
        tipo,
        aplicador,
        observacoes,
        registros: linhas.map((l) => ({
          efetivoId: l.efetivoId,
          presente: l.presente,
          flexoes: l.presente ? numero(l.flexoes) : null,
          abdominais: l.presente ? numero(l.abdominais) : null,
          corrida: l.presente && avaliacao ? numero(l.corrida) : null,
          aerobioMin: l.presente ? numero(l.aerobioMin) : null,
          adaptado: l.adaptado,
          observacao: l.observacao,
        })),
      });
      if (r.ok) {
        toast.success(r.mensagem);
        if (!id && r.id) router.replace(`/treinamento/sessao?id=${r.id}`);
        else router.refresh();
      } else toast.error(r.erro);
    });
  }

  function excluir() {
    if (!id || !window.confirm("Apagar esta sessão e a ficha de todos?")) return;
    iniciar(async () => {
      const r = await excluirSessaoAction(id);
      if (r.ok) {
        toast.success(r.mensagem);
        router.push("/treinamento");
      } else toast.error(r.erro);
    });
  }

  const presentes = linhas.filter((l) => l.presente).length;

  return (
    <div className="mt-5 space-y-4">
      <div className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-4">
        <label className="grid gap-1 text-sm">
          <span className="text-xs text-muted-foreground">Data</span>
          <Input type="date" value={data} onChange={(e) => setData(e.target.value)} required />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-xs text-muted-foreground">Tipo</span>
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoSessao)}
            className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring dark:bg-input/30"
          >
            {(Object.keys(ROTULO_TIPO_SESSAO) as TipoSessao[]).map((t) => (
              <option key={t} value={t}>
                {ROTULO_TIPO_SESSAO[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-xs text-muted-foreground">Aplicador</span>
          <Input value={aplicador} onChange={(e) => setAplicador(e.target.value)} maxLength={120} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-xs text-muted-foreground">Observações da sessão</span>
          <Input value={observacoes} onChange={(e) => setObservacoes(e.target.value)} maxLength={1000} />
        </label>
      </div>

      <p className="text-xs text-muted-foreground">
        {avaliacao
          ? "Avaliação: anote flexões (sem tempo), abdominais em 1 minuto e metros da corrida de 12 minutos. O conceito aparece na hora. Quem fez a alternativa sem correr deixa a corrida em branco e anota os minutos."
          : "Treino: marque quem participou e, se quiser, as repetições da melhor série e os minutos de aeróbio. Serve para comprovar a atividade."}
      </p>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr className="text-left">
              <th className="px-3 py-2 font-medium">Nome</th>
              <th className="px-2 py-2 text-center font-medium">Presente</th>
              <th className="px-2 py-2 font-medium">Flexões</th>
              <th className="px-2 py-2 font-medium">Abdominais</th>
              {avaliacao ? <th className="px-2 py-2 font-medium">Corrida (m)</th> : null}
              <th className="px-2 py-2 font-medium">Aeróbio (min)</th>
              <th className="px-2 py-2 text-center font-medium">Adaptado</th>
              <th className="px-2 py-2 font-medium">Observação</th>
            </tr>
          </thead>
          <tbody>
            {membros.map((m, i) => {
              const l = linhas[i];
              return (
                <tr key={m.id} className={`border-t align-top ${l.presente ? "" : "opacity-55"}`}>
                  <td className="px-3 py-2">
                    <span className="font-medium">{m.rotulo}</span>
                    <span className="block text-xs text-muted-foreground">
                      {!m.sexo || !m.nascimento ? "Falta sexo/nascimento" : (m.prescricao ?? "")}
                    </span>
                  </td>
                  <td className="px-2 py-2 text-center">
                    <input
                      type="checkbox"
                      aria-label={`${m.rotulo} presente`}
                      checked={l.presente}
                      onChange={(e) => mudar(i, { presente: e.target.checked })}
                      className="size-4 accent-primary"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input inputMode="numeric" className={campo} aria-label={`Flexões de ${m.rotulo}`} value={l.flexoes} disabled={!l.presente} onChange={(e) => mudar(i, { flexoes: e.target.value })} />
                    {avaliacao ? <div className="mt-1"><SeloConceito conceito={conceito(m, "FLEXAO", l.flexoes)} /></div> : null}
                  </td>
                  <td className="px-2 py-2">
                    <input inputMode="numeric" className={campo} aria-label={`Abdominais de ${m.rotulo}`} value={l.abdominais} disabled={!l.presente} onChange={(e) => mudar(i, { abdominais: e.target.value })} />
                    {avaliacao ? <div className="mt-1"><SeloConceito conceito={conceito(m, "ABDOMINAL", l.abdominais)} /></div> : null}
                  </td>
                  {avaliacao ? (
                    <td className="px-2 py-2">
                      <input inputMode="numeric" className={`${campo} w-20`} aria-label={`Corrida de ${m.rotulo}`} value={l.corrida} disabled={!l.presente} onChange={(e) => mudar(i, { corrida: e.target.value })} />
                      <div className="mt-1"><SeloConceito conceito={conceito(m, "CORRIDA", l.corrida)} /></div>
                    </td>
                  ) : null}
                  <td className="px-2 py-2">
                    <input inputMode="numeric" className={campo} aria-label={`Minutos de aeróbio de ${m.rotulo}`} value={l.aerobioMin} disabled={!l.presente} onChange={(e) => mudar(i, { aerobioMin: e.target.value })} />
                  </td>
                  <td className="px-2 py-2 text-center">
                    <input
                      type="checkbox"
                      aria-label={`${m.rotulo} fez a versão adaptada`}
                      checked={l.adaptado}
                      onChange={(e) => mudar(i, { adaptado: e.target.checked })}
                      className="size-4 accent-primary"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      className="h-8 w-full min-w-40 rounded-md border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring dark:bg-input/30"
                      aria-label={`Observação de ${m.rotulo}`}
                      value={l.observacao}
                      maxLength={300}
                      placeholder={l.presente ? "" : "Motivo da ausência"}
                      onChange={(e) => mudar(i, { observacao: e.target.value })}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="sem-impressao flex flex-wrap items-center gap-2">
        <Button onClick={salvar} disabled={pendente}>
          <Save data-icon="inline-start" />
          Salvar sessão
        </Button>
        <span className="text-sm text-muted-foreground">
          {presentes} de {linhas.length} presentes
        </span>
        {id ? (
          <Button variant="ghost" className="ml-auto text-destructive" onClick={excluir} disabled={pendente}>
            <Trash2 data-icon="inline-start" />
            Apagar sessão
          </Button>
        ) : null}
      </div>
    </div>
  );
}
