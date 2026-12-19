"use client";

import { useState, useTransition } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { definirNota } from "@/lib/acoes-biblioteca";

const ESTRELAS = [1, 2, 3, 4, 5];

// Quanto da estrela está pintado: nada, metade ou inteira
function preenchimentoDaEstrela(valor: number, estrela: number): 0 | 0.5 | 1 {
  if (valor >= estrela) return 1;
  if (valor >= estrela - 0.5) return 0.5;
  return 0;
}

function Estrela({ preenchimento }: { preenchimento: 0 | 0.5 | 1 }) {
  const desenho = (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-8 max-w-none shrink-0"
    >
      <path
        fill="currentColor"
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
      />
    </svg>
  );

  return (
    <span className="relative block size-8">
      <span className="absolute inset-0 text-texto-suave/40">{desenho}</span>
      <span
        className="absolute inset-y-0 left-0 overflow-hidden text-amarelo"
        style={{ width: `${preenchimento * 100}%` }}
      >
        {desenho}
      </span>
    </span>
  );
}

export function NotaEmEstrelas({
  gameId,
  notaInicial,
}: {
  gameId: number;
  // Como está no banco: de 0 a 100 (cada estrela vale 20), ou null
  notaInicial: number | null;
}) {
  const t = useTranslations("Jogo");
  const format = useFormatter();
  const [nota, setNota] = useState<number | null>(notaInicial);
  // Valor (em estrelas) sob o mouse, para mostrar uma prévia antes de clicar
  const [previa, setPrevia] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciarSalvamento] = useTransition();

  const valorSalvo = nota === null ? 0 : nota / 20;
  const valorMostrado = previa ?? valorSalvo;

  function formatar(valor: number) {
    return format.number(valor, { maximumFractionDigits: 1 });
  }

  function escolher(valor: number | null) {
    if (salvando) return;
    const anterior = nota;
    const nova = valor === null ? null : valor * 20;
    // Clicar na nota que já está marcada limpa a nota
    const final = nova === anterior ? null : nova;

    setErro(null);
    setNota(final);
    iniciarSalvamento(async () => {
      const resultado = await definirNota(gameId, final);
      if (!resultado.ok) {
        setNota(anterior);
        setErro(resultado.erro === "login" ? t("erroLogin") : t("erroSalvar"));
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-texto-suave">{t("suaNota")}</p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div
          role="group"
          aria-label={t("suaNota")}
          className="flex"
          onMouseLeave={() => setPrevia(null)}
        >
          {ESTRELAS.map((estrela) => (
            <span key={estrela} className="relative block size-8">
              <Estrela
                preenchimento={preenchimentoDaEstrela(valorMostrado, estrela)}
              />
              {/* Duas áreas clicáveis por estrela: metade esquerda e direita */}
              {[estrela - 0.5, estrela].map((valor, lado) => (
                <button
                  key={valor}
                  type="button"
                  aria-label={t("darNota", { nota: formatar(valor) })}
                  aria-pressed={valorSalvo === valor}
                  disabled={salvando}
                  onMouseEnter={() => setPrevia(valor)}
                  onFocus={() => setPrevia(valor)}
                  onBlur={() => setPrevia(null)}
                  onClick={() => escolher(valor)}
                  className={`absolute inset-y-0 w-1/2 focus-visible:ring-2 focus-visible:ring-primaria ${
                    lado === 0 ? "left-0 rounded-l-md" : "right-0 rounded-r-md"
                  }`}
                />
              ))}
            </span>
          ))}
        </div>

        <span className="text-sm font-semibold text-texto">
          {nota === null
            ? t("semNota")
            : t("notaDe", { nota: formatar(valorSalvo) })}
        </span>

        {nota !== null && (
          <button
            type="button"
            disabled={salvando}
            onClick={() => escolher(valorSalvo)}
            className="text-sm font-semibold text-primaria-clara underline disabled:opacity-60"
          >
            {t("limparNota")}
          </button>
        )}
      </div>

      {erro && (
        <p role="alert" className="text-sm font-semibold text-perigo">
          {erro}
        </p>
      )}
    </div>
  );
}
