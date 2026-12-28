import { ITENS_TP, NUMERO_INTEGRANTES, ROTULO_EQUIPE_TP, observacaoItem, type RegistroTP } from "@/lib/tp";
import { dataBR } from "@/components/gestao/comum";

/**
 * Folha do formulário MMS.BR.ST.FOR.007, no mesmo layout do modelo Word
 * (folha deitada A4). Usada na tela de impressão e no PDF.
 */
export function DocumentoTP({ registro }: { registro: RegistroTP }) {
  const celula = "border border-black px-1.5 py-1 align-middle";
  const rotulo = "text-[10px] font-bold uppercase";
  const marca = (ativo: boolean) => (ativo ? "X" : "");

  const linhasIntegrantes = Array.from({ length: 5 }, (_, linha) => [linha + 1, linha + 6, linha + 11]);

  return (
    <article
      id="documento-tp"
      className="impressao mx-auto bg-white p-6 font-sans text-[11px] text-black"
      style={{ width: 1123, fontFamily: "Arial, Helvetica, sans-serif" }}
    >
      <table className="w-full border-collapse">
        <tbody>
          <tr>
            <td className={`${celula} w-[170px] text-center`} rowSpan={2}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/tp/logo-med.png" alt="Group Med+" className="mx-auto h-12 w-auto" />
            </td>
            <td className={`${celula} text-center`} colSpan={2}>
              FORMULÁRIO (FOR)
            </td>
            <td className={`${celula} text-center text-[9px]`}>
              <div className="font-bold">Código:</div>
              MMS.BR.ST.FOR.007
            </td>
          </tr>
          <tr>
            <td className={`${celula} text-center text-[13px] font-bold`} colSpan={2}>
              CHECKLIST DE VERIFICAÇÃO DE TRAJES DE PROTEÇÃO (TP’s)
            </td>
            <td className={`${celula} text-center text-[9px]`}>
              <div className="flex justify-around">
                <span className="font-bold">Revisão:</span>
                <span className="font-bold">Página:</span>
              </div>
              <div className="flex justify-around">
                <span>00</span>
                <span />
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <table className="mt-3 w-full border-collapse">
        <tbody>
          <tr>
            <td className={`${celula} w-1/3`}>
              <span className={rotulo}>Data da verificação:</span>
              <div className="text-right">{dataBR(registro.data)}</div>
            </td>
            <td className={`${celula} w-1/3`}>
              <span className={rotulo}>Horário da verificação:</span>
              <div className="text-right">{registro.horario} hrs</div>
            </td>
            <td className={`${celula}`}>
              <span className={rotulo}>Local/contrato:</span>
              <div className="text-right">{registro.local}</div>
            </td>
          </tr>
          <tr>
            <td className={`${celula} h-14`} colSpan={3}>
              <div className="grid grid-cols-[1.4fr_2.2fr_1.6fr_1.4fr] items-center">
                <span className={rotulo}>Responsável pela verificação</span>
                <span>
                  <span className={rotulo}>Nome:</span> {registro.responsavel}
                </span>
                <span>
                  <span className={rotulo}>Cargo:</span> {registro.cargo}
                </span>
                <span className="flex items-center justify-end gap-1">
                  <span className={rotulo}>Assinatura:</span>
                  {registro.assinar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src="/tp/assinatura-responsavel.png" alt="" className="h-9 w-auto" />
                  ) : null}
                </span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <table className="mt-3 w-full border-collapse">
        <tbody>
          <tr>
            <td className={`${celula} w-[90px] ${rotulo}`}>Equipe:</td>
            {(["ALFA", "BRAVO", "CHARLIE", "DELTA"] as const).map((eq) => (
              <td key={eq} className={`${celula} text-center font-bold`}>
                {`( ${registro.equipe === eq ? "X" : " "} ) ${ROTULO_EQUIPE_TP[eq]}`}
              </td>
            ))}
          </tr>
        </tbody>
      </table>

      <table className="w-full border-collapse">
        <tbody>
          {linhasIntegrantes.map((colunas, linha) => (
            <tr key={linha}>
              {linha === 0 ? (
                <td className={`${celula} w-[90px] ${rotulo}`} rowSpan={5}>
                  Integrantes:
                </td>
              ) : null}
              {colunas.map((numero) => (
                <td key={numero} className={`${celula} font-bold`}>
                  {numero <= NUMERO_INTEGRANTES ? (
                    <>
                      {numero}. {registro.integrantes[numero - 1] ?? ""}
                    </>
                  ) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <table className="mt-3 w-full border-collapse">
        <tbody>
          <tr>
            <td className={`${celula} w-[90px] ${rotulo}`}>Legenda:</td>
            <td className={celula}>S - SIM &nbsp;&nbsp;&nbsp; N - NÃO (QUANDO “NÃO”, DESCREVER O ITEM NÃO CONFORME).</td>
          </tr>
        </tbody>
      </table>

      <table className="mt-3 w-full border-collapse">
        <thead>
          <tr className="bg-neutral-200">
            <th className={`${celula} w-[40px] text-center`}>
              <span className="inline-block [writing-mode:vertical-rl] rotate-180">ITEM</span>
            </th>
            <th className={`${celula} text-center`}>VERIFICAÇÃO</th>
            <th className={`${celula} w-[40px] text-center`}>S</th>
            <th className={`${celula} w-[40px] text-center`}>N</th>
            <th className={`${celula} w-[260px] text-center`}>DESCRIÇÃO DA NÃO CONFORMIDADE/ INTEGRANTE (Conforme número acima)</th>
          </tr>
        </thead>
        <tbody>
          {ITENS_TP.map((pergunta, i) => {
            const item = registro.itens[i];
            return (
              <tr key={item.numero} className="break-inside-avoid">
                <td className={`${celula} text-center`}>{item.numero}</td>
                <td className={celula}>{pergunta}</td>
                <td className={`${celula} text-center font-bold`}>{marca(item.situacao === "S")}</td>
                <td className={`${celula} text-center font-bold`}>{marca(item.situacao === "N")}</td>
                <td className={celula}>{observacaoItem(item)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </article>
  );
}
