"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { IconeParaEscolher } from "@/lib/acoes-icones";
import { marcadorDeIcone } from "@/lib/postagens";
import { sugerirIcones } from "@/lib/sugerir-icones";

type Pessoa = { id: string; name: string; arroba: string; username: string };

// O "@..." que está sendo digitado, logo antes do cursor
const DIGITANDO = /(^|\s)@([a-zA-Z0-9_.]{2,20})$/;

// O que quem usa o campo pode pedir a ele (ex.: o seletor de ícones)
export type ControleDoCampo = { inserir: (trecho: string) => void };

// Caixa de texto que sugere pessoas quando se digita @
export function CampoComMencoes({
  valor,
  mudar,
  controle,
  icones = [],
  ...resto
}: {
  valor: string;
  mudar: (valor: string) => void;
  controle?: React.Ref<ControleDoCampo>;
  // Ícones do jogo: quando o nome de um aparece no texto, ele é sugerido
  icones?: IconeParaEscolher[];
} & Omit<React.ComponentProps<"textarea">, "value" | "onChange">) {
  const t = useTranslations("Comunidade");
  const campo = useRef<HTMLTextAreaElement>(null);
  const [cursor, setCursor] = useState(0);
  const [resultado, setResultado] = useState<{
    termo: string;
    pessoas: Pessoa[];
  } | null>(null);

  // Coloca um trecho onde está o cursor (ou no fim, se o campo nunca foi tocado)
  useImperativeHandle(
    controle,
    () => ({
      inserir(trecho: string) {
        const el = campo.current;
        const inicio = el?.selectionStart ?? valor.length;
        const fim = el?.selectionEnd ?? inicio;
        const novo = valor.slice(0, inicio) + trecho + valor.slice(fim);
        if (resto.maxLength !== undefined && novo.length > resto.maxLength) {
          return;
        }
        mudar(novo);
        const posicao = inicio + trecho.length;
        setCursor(posicao);
        requestAnimationFrame(() => {
          el?.focus();
          el?.setSelectionRange(posicao, posicao);
        });
      },
    }),
    [valor, mudar, resto.maxLength],
  );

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
  // Só sugere ícone quando não está digitando uma menção
  const iconesSugeridos = termo ? [] : sugerirIcones(valor.slice(0, cursor), icones);

  // O nome digitado fica; o ícone entra logo depois dele
  function escolherIcone(icone: IconeParaEscolher) {
    const antes = `${valor.slice(0, cursor)} ${marcadorDeIcone(icone.id)} `;
    const novo = antes + valor.slice(cursor);
    if (resto.maxLength !== undefined && novo.length > resto.maxLength) return;
    mudar(novo);
    setCursor(antes.length);
    requestAnimationFrame(() => {
      campo.current?.focus();
      campo.current?.setSelectionRange(antes.length, antes.length);
    });
  }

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
      {iconesSugeridos.length > 0 && (
        <ul aria-label={t("iconesSugeridos")} className="flex flex-wrap gap-2">
          {iconesSugeridos.map((icone) => (
            <li key={icone.id}>
              <button
                type="button"
                onClick={() => escolherIcone(icone)}
                className="flex min-h-14 items-center gap-2 rounded-full bg-cartao-2 py-1 pr-4 pl-1 text-sm font-semibold"
              >
                <Image
                  src={icone.imageUrl}
                  alt=""
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-full object-contain"
                />
                {icone.name}
              </button>
            </li>
          ))}
        </ul>
      )}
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
