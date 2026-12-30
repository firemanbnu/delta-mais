import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { BotaoImprimir } from "@/components/escala/botao-imprimir";
import { BotoesPlano } from "@/components/treinamento/botoes-plano";
import { lerInicioPrograma, obterAcompanhado, todosRegistros } from "@/db/treinamento";
import { exigirGestao } from "@/lib/acesso-gestao";
import {
  EXERCICIOS,
  ORIENTACOES,
  ROTULO_TESTE,
  SEMANAS_AVALIACAO,
  SEMANAS_PROGRAMA,
  TESTES,
  UNIDADE_TESTE,
  dataBR,
  fasesDaPessoa,
  hojeSaoPaulo,
  idadeEm,
  inicioDaPessoa,
  limitesDe,
  semanaDoPrograma,
  textoPlanoIndividual,
  ultimoResultado,
} from "@/lib/taf";

export const dynamic = "force-dynamic";
export const metadata = { title: "Plano individual · Treinamento físico" };

export default async function PlanoIndividual({ params }: PageProps<"/treinamento/[id]/plano">) {
  const id = Number((await params).id);
  await exigirGestao(`/treinamento/${id}/plano`);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [membro, registros, { inicio }] = await Promise.all([obterAcompanhado(id), todosRegistros(id), lerInicioPrograma()]);
  if (!membro) notFound();
  const { pessoa, perfil } = membro;
  const sexo = perfil?.sexo === "M" || perfil?.sexo === "F" ? perfil.sexo : null;
  const nascimento = perfil?.nascimento ? String(perfil.nascimento) : null;
  const voltar = (
    <Link href={`/treinamento/${id}`} className="sem-impressao inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden /> Ficha de {pessoa.nomeGuerra ?? pessoa.nome}
    </Link>
  );
  if (!sexo || !nascimento) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6">
        {voltar}
        <p className="mt-4 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Preencha sexo e data de nascimento na ficha para gerar o plano.
        </p>
      </div>
    );
  }

  const hoje = hojeSaoPaulo();
  const idade = idadeEm(nascimento, hoje);
  const ultimo = ultimoResultado(registros).valores;
  const inicioPessoa = inicioDaPessoa(perfil?.inicio ? String(perfil.inicio) : null, inicio);
  const semana = semanaDoPrograma(inicioPessoa, hoje);
  const fases = fasesDaPessoa(sexo, idade, ultimo);
  const adaptado = perfil?.adaptado ?? false;
  const texto = textoPlanoIndividual({
    nome: pessoa.nome,
    sexo,
    idade,
    ultimo,
    semana,
    inicio: inicioPessoa,
    adaptado,
    observacao: perfil?.observacao ?? null,
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      {voltar}
      <header className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Treinamento físico · Equipe Delta · início em {dataBR(inicioPessoa)}</p>
          <h1 className="text-2xl font-semibold tracking-tight">Plano de {pessoa.nome}</h1>
        </div>
        <div className="sem-impressao flex flex-wrap gap-2">
          <BotoesPlano texto={texto} />
          <BotaoImprimir />
        </div>
      </header>
      <p className="sem-impressao mt-2 text-xs text-muted-foreground">
        &quot;Enviar pelo WhatsApp&quot; abre o WhatsApp com o texto pronto; você escolhe o contato e envia.
      </p>

      <section className="mt-5 rounded-xl border bg-card p-4">
        <h2 className="font-semibold">Meta no TAF (conceito NOR, Apto)</h2>
        <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-3">
          {TESTES.map((t) => (
            <li key={t}>
              <span className="text-muted-foreground">{ROTULO_TESTE[t]}:</span>{" "}
              <span className="font-semibold tabular-nums">
                {limitesDe(sexo, idade, t).NOR} {UNIDADE_TESTE[t]}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-4 overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr className="text-left">
              <th className="px-3 py-2 font-medium">Mês</th>
              <th className="px-2 py-2 font-medium">Flexão</th>
              <th className="px-2 py-2 font-medium">Abdominal</th>
              <th className="px-2 py-2 font-medium">Aeróbio</th>
            </tr>
          </thead>
          <tbody>
            {fases.map((f) => {
              const atual = semana >= f.fase.inicio && semana <= f.fase.fim;
              return (
                <tr key={f.fase.numero} className={`border-t align-top ${atual ? "bg-primary/10" : ""}`}>
                  <td className="px-3 py-2">
                    <span className="font-medium">
                      {f.fase.numero}. {f.fase.nome}
                    </span>
                    <span className="block text-xs text-muted-foreground">semanas {f.fase.inicio} a {f.fase.fim}</span>
                  </td>
                  <td className="px-2 py-2 tabular-nums">
                    {f.flexao.series} × {f.flexao.repeticoes}
                  </td>
                  <td className="px-2 py-2 tabular-nums">
                    {f.abdominal.series} × {f.abdominal.repeticoes}
                  </td>
                  <td className="px-2 py-2">{f.fase.aerobio}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="border-t px-3 py-2 text-xs text-muted-foreground">
          Avaliações nas semanas {SEMANAS_AVALIACAO.join(", ")} (de {SEMANAS_PROGRAMA}). As repetições podem subir depois
          de cada avaliação.
        </p>
      </section>

      {adaptado ? (
        <section className="mt-4 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Versão adaptada</h2>
          {perfil?.observacao ? <p className="mt-1 text-sm">{perfil.observacao}</p> : null}
          <ul className="mt-2 space-y-1 text-sm">
            {TESTES.map((t) => (
              <li key={t}>
                <span className="font-medium">{EXERCICIOS[t].nome}:</span> {EXERCICIOS[t].alternativas.join(" ou ")}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Como fazer</h2>
          <dl className="mt-2 space-y-2 text-sm">
            {TESTES.map((t) => (
              <div key={t}>
                <dt className="font-medium">{EXERCICIOS[t].nome}</dt>
                <dd className="text-muted-foreground">{EXERCICIOS[t].execucao}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Cuidados</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {ORIENTACOES.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
