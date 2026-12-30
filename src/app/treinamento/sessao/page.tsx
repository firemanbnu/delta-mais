import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { BotaoImprimir } from "@/components/escala/botao-imprimir";
import { FormSessao, type MembroSessao } from "@/components/treinamento/form-sessao";
import { lerInicioPrograma, listarAcompanhados, obterAcompanhado, obterSessao, todosRegistros } from "@/db/treinamento";
import { exigirGestao } from "@/lib/acesso-gestao";
import {
  ROTULO_TIPO_SESSAO,
  SEMANAS_PROGRAMA,
  TIPOS_SESSAO,
  dataBR,
  ehSemanaDeAvaliacao,
  faseDaSemana,
  hojeSaoPaulo,
  idadeEm,
  inicioDaPessoa,
  prescricaoIndividual,
  rotuloAvaliacao,
  situacaoDaSemana,
  semanaDoPrograma,
  textoPrescricao,
  ultimoResultado,
  type TipoSessao,
} from "@/lib/taf";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sessão · Treinamento físico" };

function texto(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default async function PaginaSessao({ searchParams }: PageProps<"/treinamento/sessao">) {
  const busca = await searchParams;
  const id = Number(texto(busca.id));
  const temId = Number.isInteger(id) && id > 0;
  await exigirGestao(temId ? `/treinamento/sessao?id=${id}` : "/treinamento/sessao");

  const [salva, membrosBase, registros, { inicio }] = await Promise.all([
    temId ? obterSessao(id) : Promise.resolve(null),
    listarAcompanhados(),
    todosRegistros(),
    lerInicioPrograma(),
  ]);
  if (temId && !salva) notFound();

  const hoje = hojeSaoPaulo();
  const dataParam = texto(busca.data);
  const data = salva?.sessao.data ?? (dataParam && /^\d{4}-\d{2}-\d{2}$/.test(dataParam) ? dataParam : hoje);
  const tipoParam = texto(busca.tipo);
  const semana = semanaDoPrograma(inicio, data);
  const semanaPlano = Math.min(Math.max(semana, 1), SEMANAS_PROGRAMA);
  const tipo: TipoSessao =
    (salva?.sessao.tipo as TipoSessao | undefined) ??
    ((TIPOS_SESSAO as readonly string[]).includes(tipoParam ?? "")
      ? (tipoParam as TipoSessao)
      : ehSemanaDeAvaliacao(semanaPlano)
        ? "AVALIACAO"
        : "TREINO");

  // Quem já está na ficha salva continua aparecendo, mesmo se saiu da equipe.
  const ids = new Set(membrosBase.map((m) => m.pessoa.id));
  const extras = await Promise.all(
    (salva?.registros ?? []).filter((r) => !ids.has(r.efetivoId)).map((r) => obterAcompanhado(r.efetivoId)),
  );
  const membros = [...membrosBase, ...extras.filter((m) => m !== null)];

  const lista: MembroSessao[] = membros.map(({ pessoa, perfil }) => {
    const sexo = perfil?.sexo === "M" || perfil?.sexo === "F" ? perfil.sexo : null;
    const nascimento = perfil?.nascimento ? String(perfil.nascimento) : null;
    const ultimo = ultimoResultado(registros.filter((r) => r.efetivoId === pessoa.id && r.data < data)).valores;
    const inicioPessoa = inicioDaPessoa(perfil?.inicio ? String(perfil.inicio) : null, inicio);
    const semanaPessoa = semanaDoPrograma(inicioPessoa, data);
    const situacao = situacaoDaSemana(semanaPessoa);
    return {
      id: pessoa.id,
      nome: pessoa.nome,
      rotulo: pessoa.nomeGuerra ?? pessoa.nome,
      sexo,
      nascimento,
      adaptado: perfil?.adaptado ?? false,
      prescricao:
        situacao === "ANTES"
          ? `começa em ${dataBR(inicioPessoa)}`
          : situacao === "CONCLUIDO"
            ? "programa concluído"
            : situacao === "AVALIACAO"
              ? `${rotuloAvaliacao(semanaPessoa)} (semana ${semanaPessoa})`
              : sexo && nascimento
                ? `${textoPrescricao(prescricaoIndividual(semanaPessoa, sexo, idadeEm(nascimento, data), ultimo))}${inicioPessoa !== inicio ? ` · semana ${semanaPessoa}` : ""}`
                : null,
    };
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <Link href="/treinamento" className="sem-impressao inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Treinamento físico
      </Link>
      <header className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">
            Ficha de aplicação (modelo Anexo A) ·{" "}
            {semana >= 1 && semana <= SEMANAS_PROGRAMA
              ? `semana ${semana} de ${SEMANAS_PROGRAMA}, fase ${faseDaSemana(semana).numero}`
              : `programa começa em ${dataBR(inicio)}`}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {salva ? `${ROTULO_TIPO_SESSAO[tipo]} de ${dataBR(data)}` : `Nova sessão: ${ROTULO_TIPO_SESSAO[tipo].toLowerCase()}`}
          </h1>
        </div>
        <div className="sem-impressao">
          <BotaoImprimir />
        </div>
      </header>
      <FormSessao
        key={salva?.sessao.id ?? `${data}-${tipo}`}
        id={salva?.sessao.id ?? null}
        dataInicial={data}
        tipoInicial={tipo}
        aplicadorInicial={salva?.sessao.aplicador ?? null}
        observacoesInicial={salva?.sessao.observacoes ?? null}
        membros={lista}
        registros={salva?.registros ?? []}
        minutosSugeridos={faseDaSemana(semanaPlano).aerobioMinutos}
      />
    </div>
  );
}
