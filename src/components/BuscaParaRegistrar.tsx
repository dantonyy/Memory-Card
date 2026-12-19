"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { classesDoBotao } from "./ui/Botao";
import { classeCampo } from "./ui/estilos";

type JogoEncontrado = {
  id: number;
  title: string;
  slug: string;
  coverImageId: string | null;
  ano: number | null;
};

// Primeiro passo do registro: achar o jogo. O status e a nota são marcados na
// página do jogo, que já tem esses controles.
export function BuscaParaRegistrar() {
  const t = useTranslations("Registrar");
  const [texto, setTexto] = useState("");
  const [resultado, setResultado] = useState<{
    consulta: string;
    jogos: JogoEncontrado[];
  } | null>(null);

  const consulta = texto.trim();
  const buscaValida = consulta.length >= 2;

  // Consulta o servidor 250 ms depois da última tecla, cancelando a anterior
  useEffect(() => {
    if (!buscaValida) return undefined;

    const controle = new AbortController();
    const espera = setTimeout(async () => {
      try {
        const resposta = await fetch(
          `/api/busca?q=${encodeURIComponent(consulta)}`,
          { signal: controle.signal },
        );
        if (!resposta.ok) throw new Error("A busca falhou");
        const dados = (await resposta.json()) as { jogos: JogoEncontrado[] };
        setResultado({ consulta, jogos: dados.jogos });
      } catch {
        if (controle.signal.aborted) return;
        setResultado({ consulta, jogos: [] });
      }
    }, 250);

    return () => {
      clearTimeout(espera);
      controle.abort();
    };
  }, [consulta, buscaValida]);

  const atual =
    buscaValida && resultado?.consulta === consulta ? resultado : null;

  return (
    <div className="flex flex-col gap-4">
      <input
        type="search"
        value={texto}
        onChange={(evento) => setTexto(evento.target.value)}
        autoComplete="off"
        aria-label={t("rotuloBusca")}
        placeholder={t("rotuloBusca")}
        className={`${classeCampo} w-full`}
      />

      <div aria-live="polite">
        {!buscaValida ? (
          <p className="text-sm text-texto-suave">{t("dica")}</p>
        ) : !atual ? (
          <p className="text-sm text-texto-suave">{t("buscando")}</p>
        ) : atual.jogos.length === 0 ? (
          <p className="text-sm text-texto-suave">{t("nenhum")}</p>
        ) : (
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {atual.jogos.map((jogo) => (
              <li key={jogo.id}>
                <Link
                  href={`/jogos/${jogo.slug}`}
                  className="vidro flex items-center gap-3 rounded-[18px] border border-luz p-3 transition-colors hover:bg-white/[.07]"
                >
                  {jogo.coverImageId ? (
                    <Image
                      src={`https://images.igdb.com/igdb/image/upload/t_cover_small/${jogo.coverImageId}.jpg`}
                      alt=""
                      width={54}
                      height={72}
                      className="h-[72px] w-[54px] shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="h-[72px] w-[54px] shrink-0 rounded-xl bg-white/10" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">
                      {jogo.title}
                    </span>
                    {jogo.ano && (
                      <span className="block text-xs text-texto-suave">
                        {jogo.ano}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 rounded-full bg-linear-to-b from-[#FF4D9A] to-[#E0187B] px-3 py-1.5 text-xs font-bold text-white">
                    {t("registrar")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="vidro flex flex-col gap-3 rounded-[20px] border border-luz p-4 md:flex-row md:items-center md:justify-between md:p-5">
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-bold">{t("muitosJogos")}</p>
          <p className="text-[13px] text-texto-suave">{t("muitosJogosAjuda")}</p>
        </div>
        <Link
          href="/configuracoes?secao=conexoes"
          className={classesDoBotao({ variante: "secundario", className: "shrink-0" })}
        >
          {t("importarSteam")}
        </Link>
      </div>
    </div>
  );
}
