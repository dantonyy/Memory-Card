"use client";

import { useMemo, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { salvarBanner } from "@/lib/acoes-banners";
import type {
  BannerDaTela,
  ItemDoCatalogo,
  JogoDoBanner,
  TipoDoBanner,
} from "@/lib/banners-admin";
import { Botao } from "./ui/Botao";
import { classeCampo } from "./ui/estilos";

const NOMES_DOS_JOGOS: Record<JogoDoBanner, string> = {
  GENSHIN: "Genshin Impact",
  HSR: "Honkai: Star Rail",
};

// Sem acento e em minúsculas, para a busca achar "Kazuha" digitando "kaz"
const simples = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Busca no catálogo e lista o que foi escolhido (com ✕ para tirar)
function EscolherItens({
  rotulo,
  itens,
  escolhidos,
  mudar,
  maximo,
}: {
  rotulo: string;
  itens: ItemDoCatalogo[];
  escolhidos: string[];
  mudar: (chaves: string[]) => void;
  maximo: number;
}) {
  const t = useTranslations("AdminBanners");
  const [busca, setBusca] = useState("");
  const termo = simples(busca.trim());
  const resultados =
    termo === ""
      ? []
      : itens
          .filter(
            (i) => !escolhidos.includes(i.chave) && simples(i.nome).includes(termo),
          )
          .slice(0, 8);
  const nomeDe = (chave: string) =>
    itens.find((i) => i.chave === chave)?.nome ?? chave;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold text-texto-suave">{rotulo}</span>
      {escolhidos.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {escolhidos.map((chave) => (
            <li key={chave}>
              <button
                type="button"
                onClick={() => mudar(escolhidos.filter((c) => c !== chave))}
                className="flex min-h-9 items-center gap-2 rounded-full border border-primaria-clara/40 bg-primaria/25 px-3 text-[13px] font-semibold"
                aria-label={t("tirar", { nome: nomeDe(chave) })}
              >
                {nomeDe(chave)}
                <span aria-hidden="true">✕</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {escolhidos.length < maximo && (
        <>
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder={t("buscarItem")}
            aria-label={rotulo}
            className={classeCampo}
          />
          {termo !== "" &&
            (resultados.length === 0 ? (
              <p className="text-xs text-texto-suave">{t("nenhumItem")}</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {resultados.map((item) => (
                  <li key={item.chave}>
                    <button
                      type="button"
                      onClick={() => {
                        mudar([...escolhidos, item.chave]);
                        setBusca("");
                      }}
                      className="vidro flex min-h-9 items-center gap-1.5 rounded-full border border-luz px-3 text-[13px] font-semibold hover:bg-white/10"
                    >
                      <span aria-hidden="true">+</span>
                      {item.nome}
                      <span className="text-xs text-texto-suave">
                        {item.raridade}★
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ))}
        </>
      )}
    </div>
  );
}

// Cadastra um banner novo ou edita um que já existe (o jogo não muda ao editar)
export function FormularioDeBanner({
  banner,
  catalogo,
  aoTerminar,
}: {
  banner?: BannerDaTela;
  catalogo: ItemDoCatalogo[];
  aoTerminar: () => void;
}) {
  const t = useTranslations("AdminBanners");
  const [pendente, iniciar] = useTransition();
  const [jogo, setJogo] = useState<JogoDoBanner>(banner?.jogo ?? "GENSHIN");
  const [tipo, setTipo] = useState<TipoDoBanner>(banner?.tipo ?? "personagem");
  const [destaque, setDestaque] = useState<string[]>(
    banner ? [banner.destaque] : [],
  );
  const [extras, setExtras] = useState<string[]>(banner?.extras ?? []);
  const [nome, setNome] = useState(banner?.nome ?? "");
  const [versao, setVersao] = useState(banner?.versao ?? "");
  const [inicio, setInicio] = useState(banner?.inicio.slice(0, 16) ?? "");
  const [fim, setFim] = useState(banner?.fim.slice(0, 16) ?? "");
  const [publicar, setPublicar] = useState(banner ? !banner.rascunho : true);

  // Só os itens do jogo escolhido; o destaque é 5★ do tipo certo
  const doJogo = useMemo(
    () => catalogo.filter((i) => i.jogo === jogo),
    [catalogo, jogo],
  );
  const principais = useMemo(
    () =>
      doJogo.filter(
        (i) => i.raridade === 5 && i.personagem === (tipo === "personagem"),
      ),
    [doJogo, tipo],
  );
  const secundarios = useMemo(
    () => doJogo.filter((i) => i.personagem === (tipo === "personagem")),
    [doJogo, tipo],
  );

  function trocarJogo(novo: JogoDoBanner) {
    setJogo(novo);
    setDestaque([]);
    setExtras([]);
  }
  function trocarTipo(novo: TipoDoBanner) {
    setTipo(novo);
    setDestaque([]);
    setExtras([]);
  }

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    if (destaque.length === 0) {
      toast.error(t("erroInvalido"));
      return;
    }
    iniciar(async () => {
      const resultado = await salvarBanner({
        id: banner?.id,
        jogo,
        tipo,
        destaque: destaque[0],
        extras,
        nome,
        versao,
        inicio,
        fim,
        publicar,
      }).catch(() => ({ ok: false as const, erro: "invalido" as const }));
      if (resultado.ok) {
        toast.success(t("salvo"));
        aoTerminar();
      } else {
        toast.error(
          resultado.erro === "existe"
            ? t("erroExiste")
            : resultado.erro === "invalido"
              ? t("erroInvalido")
              : t("erro"),
        );
      }
    });
  }

  const rotulo = "text-xs font-semibold text-texto-suave";

  return (
    <form
      onSubmit={enviar}
      className="vidro flex flex-col gap-4 rounded-[20px] border border-luz p-4 md:p-5"
    >
      <h3 className="font-display text-lg">
        {banner ? t("editar") : t("novo")}
      </h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className={rotulo}>{t("jogo")}</span>
          <select
            value={jogo}
            disabled={banner !== undefined}
            onChange={(e) => trocarJogo(e.target.value as JogoDoBanner)}
            className={classeCampo}
          >
            {(Object.keys(NOMES_DOS_JOGOS) as JogoDoBanner[]).map((j) => (
              <option key={j} value={j}>
                {NOMES_DOS_JOGOS[j]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={rotulo}>{t("tipo")}</span>
          <select
            value={tipo}
            onChange={(e) => trocarTipo(e.target.value as TipoDoBanner)}
            className={classeCampo}
          >
            <option value="personagem">{t("personagem")}</option>
            <option value="arma">
              {jogo === "HSR" ? t("cone") : t("arma")}
            </option>
          </select>
        </label>
      </div>

      <EscolherItens
        rotulo={t("destaque")}
        itens={principais}
        escolhidos={destaque}
        mudar={setDestaque}
        maximo={1}
      />
      <EscolherItens
        rotulo={t("extras")}
        itens={secundarios.filter((i) => !destaque.includes(i.chave))}
        escolhidos={extras}
        mudar={setExtras}
        maximo={12}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className={rotulo}>{t("nome")}</span>
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={200}
            placeholder={t("nomeDica")}
            className={classeCampo}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={rotulo}>{t("versao")}</span>
          <input
            value={versao}
            onChange={(e) => setVersao(e.target.value)}
            maxLength={20}
            placeholder="6.4"
            className={classeCampo}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={rotulo}>{t("inicio")}</span>
          <input
            type="datetime-local"
            required
            value={inicio}
            onChange={(e) => setInicio(e.target.value)}
            className={classeCampo}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={rotulo}>{t("fim")}</span>
          <input
            type="datetime-local"
            required
            value={fim}
            onChange={(e) => setFim(e.target.value)}
            className={classeCampo}
          />
        </label>
      </div>

      <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
        <input
          type="checkbox"
          checked={publicar}
          onChange={(e) => setPublicar(e.target.checked)}
          className="size-5 accent-primaria"
        />
        {t("publicarAgora")}
      </label>

      <div className="flex flex-wrap justify-end gap-2">
        <Botao type="button" onClick={aoTerminar} disabled={pendente}>
          {t("cancelar")}
        </Botao>
        <Botao type="submit" variante="primario" disabled={pendente}>
          {pendente ? t("salvando") : t("salvar")}
        </Botao>
      </div>
    </form>
  );
}
