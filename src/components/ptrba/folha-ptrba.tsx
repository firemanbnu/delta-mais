import { DIAS_SEMANA_CURTO, formatarDataBR, paraData } from "@/lib/calendario";
import { HORARIOS_PTRBA, programaPtrba, ptrbaEmDestaque, type LinhaPtrba } from "@/lib/painel-dia";

export type NoiteFolha = {
  data: string;
  linhas: LinhaPtrba[];
  /** Nomes (em maiúsculas) de quem está fora nesta noite: férias, atestado, dispensa ou troca. */
  fora: string[];
};

function Celula({
  assunto,
  instrutor,
  fora,
}: {
  assunto: string;
  instrutor: string | null;
  fora: boolean;
}) {
  const [numero, ...resto] = assunto.split(". ");
  const titulo = resto.length > 0 ? resto.join(". ") : assunto;
  const temNumero = resto.length > 0;
  const destaque = ptrbaEmDestaque(assunto);
  return (
    <td className={`border border-black px-1.5 py-1 align-middle ${destaque ? "bg-[#d9ffcf] font-bold" : ""}`}>
      {temNumero ? <span className={`font-bold ${destaque ? "text-[#0a7d00]" : ""}`}>{numero} </span> : null}
      {titulo}
      {instrutor ? (
        <span className={`block font-bold ${fora ? "text-red-700" : "text-orange-700"}`}>
          {instrutor}
          {fora ? " *" : ""}
        </span>
      ) : (
        <span className="block font-normal italic text-neutral-500">instrutor a definir</span>
      )}
    </td>
  );
}

/** Folha de uma página com as PTR-BA das noites do mês, para imprimir ou mandar como imagem. */
export function FolhaPtrba({ titulo, noites }: { titulo: string; noites: NoiteFolha[] }) {
  const temFora = noites.some((n) =>
    n.linhas.some((l) => l.ordem > 0 && l.instrutor && n.fora.includes(l.instrutor)),
  );
  return (
    <article className="impressao rounded-xl border bg-white p-6 text-black">
      <header className="flex items-end justify-between gap-4 border-b-4 border-black pb-2">
        <div>
          <h1 className="text-lg font-bold uppercase tracking-wide">Programação de PTR-BA</h1>
          <p className="text-xs">Equipe Delta · SESCINC Navegantes (SBNF) · plantões noturnos</p>
        </div>
        <span className="rounded bg-black px-3 py-1 text-sm font-bold uppercase text-white">{titulo}</span>
      </header>
      <table className="mt-3 w-full table-fixed border-collapse text-[10px] leading-tight">
        <thead>
          <tr className="bg-black text-white">
            <th className="w-[13%] border border-black px-1 py-1">Noite</th>
            <th className="border border-black px-1 py-1">1ª PTR-BA · {HORARIOS_PTRBA[0]}</th>
            <th className="border border-black px-1 py-1">2ª PTR-BA · {HORARIOS_PTRBA[1]}</th>
            <th className="border border-black px-1 py-1">3ª PTR-BA ou Ed. Física · {HORARIOS_PTRBA[2]}</th>
          </tr>
        </thead>
        <tbody>
          {noites.map((n) => {
            const programa = programaPtrba(n.linhas).instrucoes;
            const instr = [0, 1, 2].map((c) => programa.find((x) => x.coluna === c));
            return (
              <tr key={n.data}>
                <th className="border border-black bg-neutral-100 px-1 py-1 text-xs">
                  {formatarDataBR(n.data).slice(0, 5)}
                  <span className="block text-[9px] font-semibold uppercase text-neutral-600">
                    {DIAS_SEMANA_CURTO[paraData(n.data).getDay()]}
                  </span>
                </th>
                {instr.map((l, i) =>
                  !l ? (
                    <td key={i} className="border border-black px-1.5 py-1 text-center text-neutral-400">
                      —
                    </td>
                  ) : l.atividade ? (
                    <td key={i} className="border border-black px-1.5 py-1 text-center italic text-neutral-500">
                      {l.assunto}
                    </td>
                  ) : (
                    <Celula
                      key={i}
                      assunto={l.assunto}
                      instrutor={l.instrutor}
                      fora={!!l.instrutor && n.fora.includes(l.instrutor)}
                    />
                  ),
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="mt-2 space-y-0.5 text-[9px]">
        <p>Educação Física todas as noites; quando não há 3ª PTR-BA, ela ocupa o horário das 22h às 23h.</p>
        <p>
          <span className="mr-1 inline-block h-2.5 w-3.5 border border-black bg-[#d9ffcf] align-middle" />
          Em destaque: familiarização com o aeródromo e com as aeronaves, sistemas de comunicação e alarme,
          artigos perigosos, PLEM e PCINC.
        </p>
        {temFora ? (
          <p>
            <b className="text-red-700">*</b> Instrutor fora nesta noite (troca de serviço, férias ou atestado):
            substituto a definir.
          </p>
        ) : null}
      </div>
    </article>
  );
}
