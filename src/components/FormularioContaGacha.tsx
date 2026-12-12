"use client";

import { type FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { salvarContaManual, vincularContaEnka } from "@/lib/acoes-gacha";
import { ehJogoEnka, type JogoGacha } from "@/lib/gacha";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { useTextoDoErroGacha } from "./useTextoDoErroGacha";

const classeDoCampo =
  "mt-1 h-11 w-full rounded-full bg-cartao-2 px-4 text-[15px] font-medium text-texto outline-none placeholder:text-texto-suave focus-visible:ring-2 focus-visible:ring-primaria";
const classeDoRotulo =
  "text-xs font-bold tracking-wide text-texto-suave uppercase";

// Sugestões de servidor para os jogos preenchidos à mão (o campo continua livre)
const SERVIDORES_MANUAIS = ["America", "Europe", "Asia", "HMT", "SEA"];

export function FormularioContaGacha({
  jogos,
  abertoDeInicio = false,
}: {
  // Só os jogos de gacha que a pessoa tem na biblioteca (nunca vem vazio)
  jogos: JogoGacha[];
  // Já começa com o formulário aberto (usado dentro de uma janela)
  abertoDeInicio?: boolean;
}) {
  const t = useTranslations("Gacha");
  const router = useRouter();
  const textoDoErro = useTextoDoErroGacha();
  const [jogoEscolhido, setJogoEscolhido] = useState<JogoGacha>(jogos[0]);
  const [uid, setUid] = useState("");
  const [servidor, setServidor] = useState("");
  const [apelido, setApelido] = useState("");
  const [nivel, setNivel] = useState("");
  const [pendente, iniciar] = useTransition();

  // Se a lista mudar (a pessoa tirou um jogo da biblioteca), volta ao primeiro
  const jogo = jogos.includes(jogoEscolhido) ? jogoEscolhido : jogos[0];

  // Jogos sem consulta pública por UID são preenchidos à mão
  const manual = !ehJogoEnka(jogo);

  function trocarJogo(novo: JogoGacha) {
    setJogoEscolhido(novo);
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    // Aviso de "carregando" que vira sucesso ou erro quando termina
    const aviso = toast.loading(
      manual ? t("avisoSalvando") : t("avisoConsultando"),
    );

    iniciar(async () => {
      try {
        const resultado = manual
          ? await salvarContaManual(
              jogo,
              uid,
              servidor,
              apelido,
              nivel.trim() === "" ? null : Number(nivel),
            )
          : await vincularContaEnka(jogo, uid);

        if (resultado.ok) {
          setUid("");
          setServidor("");
          setApelido("");
          setNivel("");
          toast.success(t("sucesso"), { id: aviso });
          // Atualiza as partes da página que vêm do servidor (ex.: janela de Estatísticas)
          router.refresh();
        } else {
          toast.error(textoDoErro(resultado), { id: aviso, duration: 10000 });
        }
      } catch {
        toast.error(t("avisoFalha"), { id: aviso, duration: 10000 });
      }
    });
  }

  return (
    <details
      open={abertoDeInicio || undefined}
      className="rounded-cartao bg-cartao p-4 shadow-suave"
    >
      <summary className="cursor-pointer font-display text-lg font-bold">
        {t("vincularTitulo")}
      </summary>

      <form onSubmit={enviar} className="mt-4 flex flex-col gap-4">
        <p className="text-sm text-texto-suave">
          {manual ? t("dicaManual") : t("vincularDica")}
        </p>

        <fieldset>
          <legend className={classeDoRotulo}>{t("campoJogo")}</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {jogos.map((opcao) => (
              <label
                key={opcao}
                className="cursor-pointer rounded-full bg-cartao-2 px-4 py-2 text-sm font-semibold has-checked:bg-primaria has-checked:text-sobre-primaria has-focus-visible:ring-2 has-focus-visible:ring-primaria"
              >
                <input
                  type="radio"
                  name="jogo"
                  value={opcao}
                  checked={jogo === opcao}
                  onChange={() => trocarJogo(opcao)}
                  className="sr-only"
                />
                {NOME_DO_JOGO[opcao]}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block">
          <span className={classeDoRotulo}>{t("campoUid")}</span>
          <input
            type="text"
            inputMode="numeric"
            value={uid}
            onChange={(evento) => setUid(evento.target.value)}
            maxLength={12}
            required
            autoComplete="off"
            className={classeDoCampo}
          />
        </label>

        {manual && (
          <>
            <label className="block">
              <span className={classeDoRotulo}>{t("campoServidor")}</span>
              <input
                type="text"
                list="servidores-manuais"
                value={servidor}
                onChange={(evento) => setServidor(evento.target.value)}
                maxLength={20}
                autoComplete="off"
                className={classeDoCampo}
              />
              <datalist id="servidores-manuais">
                {SERVIDORES_MANUAIS.map((nome) => (
                  <option key={nome} value={nome} />
                ))}
              </datalist>
            </label>

            <label className="block">
              <span className={classeDoRotulo}>{t("campoApelido")}</span>
              <input
                type="text"
                value={apelido}
                onChange={(evento) => setApelido(evento.target.value)}
                maxLength={40}
                autoComplete="off"
                className={classeDoCampo}
              />
            </label>

            <label className="block">
              <span className={classeDoRotulo}>{t("campoNivel")}</span>
              <input
                type="number"
                min={1}
                max={200}
                value={nivel}
                onChange={(evento) => setNivel(evento.target.value)}
                className={classeDoCampo}
              />
            </label>
          </>
        )}

        <button
          type="submit"
          disabled={pendente}
          className="h-11 self-start rounded-full bg-primaria px-6 text-sm font-bold text-sobre-primaria disabled:opacity-60"
        >
          {pendente
            ? t("aguarde")
            : manual
              ? t("botaoSalvar")
              : t("botaoVincular")}
        </button>
      </form>
    </details>
  );
}
