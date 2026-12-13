"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

type Pessoa = { id: string; name: string; arroba: string; username: string };

// O "@..." que está sendo digitado, logo antes do cursor
const DIGITANDO = /(^|\s)@([a-zA-Z0-9_.]{2,20})$/;

// Caixa de texto que sugere pessoas quando se digita @
export function CampoComMencoes({
  valor,
  mudar,
  ...resto
}: {
  valor: string;
  mudar: (valor: string) => void;
} & Omit<React.ComponentProps<"textarea">, "value" | "onChange">) {
  const t = useTranslations("Comunidade");
  const campo = useRef<HTMLTextAreaElement>(null);
  const [cursor, setCursor] = useState(0);
  const [resultado, setResultado] = useState<{
    termo: string;
    pessoas: Pessoa[];
  } | null>(null);

  const termo = valor.slice(0, cursor).match(DIGITANDO)?.[2] ?? "";

  useEffect(() => {
    if (!termo) return undefined;

    const controle = new AbortController();
    const espera = setTimeout(async () => {
      try {
        const resposta = await fetch(
          `/api/busca?q=${encodeURIComponent(termo)}`,
          { signal: controle.signal },
        );
        const dados = (await resposta.json()) as { pessoas: Pessoa[] };
        setResultado({ termo, pessoas: dados.pessoas });
      } catch {
        // Sem sugestões: dá para digitar o nome inteiro do mesmo jeito
      }
    }, 200);

    return () => {
      clearTimeout(espera);
      controle.abort();
    };
  }, [termo]);

  const pessoas = termo && resultado?.termo === termo ? resultado.pessoas : [];

  function escolher(pessoa: Pessoa) {
    const antes = valor
      .slice(0, cursor)
      .replace(DIGITANDO, `$1@${pessoa.username} `);
    mudar(antes + valor.slice(cursor));
    setCursor(antes.length);
    campo.current?.focus();
  }

  return (
    <div className="flex flex-col gap-1">
      <textarea
        {...resto}
        ref={campo}
        value={valor}
        onChange={(e) => {
          mudar(e.target.value);
          setCursor(e.target.selectionStart);
        }}
        onSelect={(e) => setCursor(e.currentTarget.selectionStart)}
      />
      {pessoas.length > 0 && (
        <ul aria-label={t("sugestoes")} className="flex flex-wrap gap-2">
          {pessoas.map((pessoa) => (
            <li key={pessoa.id}>
              <button
                type="button"
                onClick={() => escolher(pessoa)}
                className="min-h-11 rounded-full bg-cartao-2 px-4 text-sm font-semibold"
              >
                {pessoa.name}{" "}
                <span className="text-texto-suave">@{pessoa.arroba}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
