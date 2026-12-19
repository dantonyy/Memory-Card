"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { moderar } from "@/lib/acoes-moderacao";
import { TAMANHO_DA_MENSAGEM } from "@/lib/denuncias";
import { classesDoBotao } from "./ui/Botao";
import { classeCampo } from "./ui/estilos";

type Decisao = "OCULTAR" | "MANTER" | "RESTAURAR";

const principal = classesDoBotao({ variante: "primario", tamanho: "compacto" });
const secundario = classesDoBotao({ tamanho: "compacto" });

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
        className={`${classeCampo} h-auto w-full resize-y py-2 font-normal`}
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
    <div className="flex flex-col gap-3 border-t border-white/10 pt-3">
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
