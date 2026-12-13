"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { moderar } from "@/lib/acoes-moderacao";
import { TAMANHO_DA_MENSAGEM } from "@/lib/denuncias";

type Decisao = "OCULTAR" | "MANTER" | "RESTAURAR";

const principal =
  "min-h-10 rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria disabled:opacity-60";
const secundario =
  "min-h-10 rounded-full bg-cartao-2 px-5 text-sm font-semibold disabled:opacity-60";

function Mensagem({
  rotulo,
  valor,
  mudar,
}: {
  rotulo: string;
  valor: string;
  mudar: (valor: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-semibold text-texto-suave">
      {rotulo}
      <textarea
        value={valor}
        onChange={(evento) => mudar(evento.target.value)}
        maxLength={TAMANHO_DA_MENSAGEM}
        rows={2}
        className="w-full resize-y rounded-xl border border-borda bg-fundo px-3 py-2 text-sm font-normal text-texto"
      />
    </label>
  );
}

// Escolher a decisão abre as mensagens (opcionais); confirmar envia
export function BotoesDeModeracao({
  postId,
  replyId,
  oculto = false,
}: {
  postId: number;
  replyId: number | null;
  oculto?: boolean;
}) {
  const t = useTranslations("Moderacao");
  const [decisao, setDecisao] = useState<Decisao | null>(null);
  const [denunciante, setDenunciante] = useState("");
  const [autor, setAutor] = useState("");
  const [enviando, iniciar] = useTransition();

  function confirmar(escolhida: Decisao) {
    iniciar(async () => {
      const resultado = await moderar(postId, replyId, escolhida, {
        denunciante,
        autor,
      }).catch(() => ({ ok: false }));
      if (resultado.ok) toast.success(t(`feito.${escolhida}`));
      else toast.error(t("erro"));
    });
  }

  if (!decisao) {
    return oculto ? (
      <button
        type="button"
        onClick={() => setDecisao("RESTAURAR")}
        className={`${secundario} self-start`}
      >
        {t("restaurar")}
      </button>
    ) : (
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setDecisao("OCULTAR")}
          className={principal}
        >
          {t("ocultar")}
        </button>
        <button
          type="button"
          onClick={() => setDecisao("MANTER")}
          className={secundario}
        >
          {t("manter")}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 border-t border-borda pt-3">
      {decisao !== "RESTAURAR" && (
        <Mensagem
          rotulo={t("mensagemDenunciante")}
          valor={denunciante}
          mudar={setDenunciante}
        />
      )}
      {decisao !== "MANTER" && (
        <Mensagem
          rotulo={t("mensagemAutor")}
          valor={autor}
          mudar={setAutor}
        />
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={enviando}
          onClick={() => confirmar(decisao)}
          className={principal}
        >
          {t(`confirmar.${decisao}`)}
        </button>
        <button
          type="button"
          disabled={enviando}
          onClick={() => setDecisao(null)}
          className={secundario}
        >
          {t("cancelar")}
        </button>
      </div>
    </div>
  );
}
