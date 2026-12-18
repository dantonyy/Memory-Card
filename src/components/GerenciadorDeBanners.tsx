"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { apagarBanner, publicarBanners } from "@/lib/acoes-banners";
import type { BannerDaTela, ItemDoCatalogo } from "@/lib/banners-admin";
import { FormularioDeBanner } from "./FormularioDeBanner";
import { Botao } from "./ui/Botao";

const NOMES_DOS_JOGOS = { GENSHIN: "Genshin", HSR: "Honkai" } as const;

// Rascunhos para publicar, banners no ar e o formulário de cadastro
export function GerenciadorDeBanners({
  rascunhos,
  publicados,
  catalogo,
}: {
  rascunhos: BannerDaTela[];
  publicados: BannerDaTela[];
  catalogo: ItemDoCatalogo[];
}) {
  const t = useTranslations("AdminBanners");
  const locale = useLocale();
  const [pendente, iniciar] = useTransition();
  // "novo", o id de um banner em edição, ou nada
  const [formulario, setFormulario] = useState<"novo" | number | null>(null);
  const [marcados, setMarcados] = useState<number[]>([]);

  const data = new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  function publicar(ids: number[], valor: boolean) {
    iniciar(async () => {
      const r = await publicarBanners(ids, valor).catch(() => ({ ok: false }));
      if (r.ok) {
        toast.success(t(valor ? "publicadoMsg" : "despublicadoMsg"));
        setMarcados([]);
      } else toast.error(t("erro"));
    });
  }

  function apagar(id: number) {
    if (!window.confirm(t("apagarPergunta"))) return;
    iniciar(async () => {
      const r = await apagarBanner(id).catch(() => ({ ok: false }));
      if (r.ok) toast.success(t("apagadoMsg"));
      else toast.error(t("erro"));
    });
  }

  function linha(banner: BannerDaTela) {
    const emEdicao = formulario === banner.id;
    if (emEdicao) {
      return (
        <li key={banner.id}>
          <FormularioDeBanner
            banner={banner}
            catalogo={catalogo}
            aoTerminar={() => setFormulario(null)}
          />
        </li>
      );
    }
    const marcado = marcados.includes(banner.id);
    return (
      <li
        key={banner.id}
        className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-white/[.07] bg-white/[.04] p-3.5"
      >
        {banner.rascunho && (
          <input
            type="checkbox"
            checked={marcado}
            onChange={() =>
              setMarcados(
                marcado
                  ? marcados.filter((id) => id !== banner.id)
                  : [...marcados, banner.id],
              )
            }
            aria-label={t("marcar", { nome: banner.destaqueNome })}
            className="size-5 shrink-0 accent-primaria"
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            <span className="truncate">{banner.destaqueNome}</span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold">
              {NOMES_DOS_JOGOS[banner.jogo]}
              {banner.versao && ` ${banner.versao}`}
            </span>
            {banner.manual && (
              <span className="rounded-full border border-primaria-clara/30 bg-primaria/20 px-2 py-0.5 text-[11px] font-bold text-primaria-clara">
                {t("manual")}
              </span>
            )}
          </p>
          <p className="text-xs text-texto-suave">
            {[
              banner.nome,
              `${data.format(new Date(banner.inicio))} – ${data.format(new Date(banner.fim))}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {banner.extrasNomes.length > 0 && (
            <p className="truncate text-xs text-texto-suave">
              {banner.extrasNomes.join(", ")}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {banner.rascunho ? (
            <Botao
              variante="primario"
              tamanho="compacto"
              disabled={pendente}
              onClick={() => publicar([banner.id], true)}
            >
              {t("publicar")}
            </Botao>
          ) : (
            <Botao
              tamanho="compacto"
              disabled={pendente}
              onClick={() => publicar([banner.id], false)}
            >
              {t("tirarDoAr")}
            </Botao>
          )}
          {banner.tipo && (
            <Botao
              tamanho="compacto"
              disabled={pendente}
              onClick={() => setFormulario(banner.id)}
            >
              {t("editarBotao")}
            </Botao>
          )}
          <Botao
            variante="fantasma"
            tamanho="compacto"
            disabled={pendente}
            className="text-perigo"
            onClick={() => apagar(banner.id)}
          >
            {t("apagar")}
          </Botao>
        </div>
      </li>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {formulario === "novo" ? (
        <FormularioDeBanner
          catalogo={catalogo}
          aoTerminar={() => setFormulario(null)}
        />
      ) : (
        <div>
          <Botao variante="primario" onClick={() => setFormulario("novo")}>
            {t("novo")}
          </Botao>
        </div>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-xl">{t("rascunhos")}</h2>
            <p className="text-sm text-texto-suave">{t("rascunhosAjuda")}</p>
          </div>
          {rascunhos.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Botao
                tamanho="compacto"
                onClick={() =>
                  setMarcados(
                    marcados.length === rascunhos.length
                      ? []
                      : rascunhos.map((b) => b.id),
                  )
                }
              >
                {marcados.length === rascunhos.length
                  ? t("desmarcarTodos")
                  : t("marcarTodos")}
              </Botao>
              <Botao
                variante="primario"
                tamanho="compacto"
                disabled={pendente || marcados.length === 0}
                onClick={() => publicar(marcados, true)}
              >
                {t("publicarSelecionados", { n: marcados.length })}
              </Botao>
            </div>
          )}
        </div>
        {rascunhos.length === 0 ? (
          <p className="vidro rounded-[20px] border border-luz p-5 text-sm text-texto-suave">
            {t("semRascunhos")}
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">{rascunhos.map(linha)}</ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl">{t("publicados")}</h2>
          <p className="text-sm text-texto-suave">{t("publicadosAjuda")}</p>
        </div>
        {publicados.length === 0 ? (
          <p className="vidro rounded-[20px] border border-luz p-5 text-sm text-texto-suave">
            {t("semPublicados")}
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">{publicados.map(linha)}</ul>
        )}
      </section>
    </div>
  );
}
