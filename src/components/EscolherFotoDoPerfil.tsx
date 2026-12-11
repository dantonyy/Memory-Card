"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "@/i18n/navigation";
import { Avatar } from "./Avatar";

const TAMANHO_MAXIMO = 2 * 1024 * 1024; // 2 MB (o servidor confere de novo)
const TIPOS = ["image/jpeg", "image/png", "image/webp"];

// Foto do perfil (em Configurações > Perfil): enviar, trocar e remover.
// O arquivo vai para /api/perfil/foto, que guarda no Vercel Blob e salva o link na conta.
export function EscolherFotoDoPerfil() {
  const t = useTranslations("FotoDoPerfil");
  const router = useRouter();
  const { data: sessao } = authClient.useSession();
  const campoDeArquivo = useRef<HTMLInputElement>(null);
  const janela = useRef<HTMLDialogElement>(null);
  const [ocupado, setOcupado] = useState(false);
  // undefined = usar a foto da sessão; string ou null = resultado do último envio/remoção
  const [foto, setFoto] = useState<string | null | undefined>(undefined);

  if (!sessao) return null;

  const imagemAtual = foto === undefined ? sessao.user.image : foto;

  async function atualizarSessao() {
    authClient.$store.notify("$sessionSignal");
    router.refresh();
  }

  async function enviar(arquivo: File) {
    if (!TIPOS.includes(arquivo.type)) {
      toast.error(t("erroTipo"));
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO) {
      toast.error(t("erroTamanho"));
      return;
    }

    const idDoAviso = "foto-do-perfil";
    setOcupado(true);
    toast.loading(t("enviando"), { id: idDoAviso });
    try {
      const corpo = new FormData();
      corpo.append("foto", arquivo);
      const resposta = await fetch("/api/perfil/foto", {
        method: "POST",
        body: corpo,
      });
      const dados = (await resposta.json()) as {
        ok: boolean;
        url?: string;
        erro?: string;
      };

      if (!dados.ok || !dados.url) {
        const mensagem =
          dados.erro === "TIPO"
            ? t("erroTipo")
            : dados.erro === "TAMANHO"
              ? t("erroTamanho")
              : t("erroGeral");
        toast.error(mensagem, { id: idDoAviso });
        return;
      }
      setFoto(dados.url);
      await atualizarSessao();
      toast.success(t("avisoSalva"), { id: idDoAviso });
    } catch {
      toast.error(t("erroGeral"), { id: idDoAviso });
    } finally {
      setOcupado(false);
      // Permite escolher o mesmo arquivo de novo
      if (campoDeArquivo.current) campoDeArquivo.current.value = "";
    }
  }

  async function remover() {
    janela.current?.close();
    const idDoAviso = "foto-do-perfil";
    setOcupado(true);
    toast.loading(t("removendo"), { id: idDoAviso });
    try {
      const resposta = await fetch("/api/perfil/foto", { method: "DELETE" });
      const dados = (await resposta.json()) as { ok: boolean };
      if (!dados.ok) {
        toast.error(t("erroGeral"), { id: idDoAviso });
        return;
      }
      setFoto(null);
      await atualizarSessao();
      toast.success(t("avisoRemovida"), { id: idDoAviso });
    } catch {
      toast.error(t("erroGeral"), { id: idDoAviso });
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section aria-labelledby="foto-titulo" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2
          id="foto-titulo"
          className="font-display text-2xl font-semibold"
        >
          {t("titulo")}
        </h2>
        <p className="text-sm text-texto-suave">{t("ajuda")}</p>
      </div>

      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <Avatar
          image={imagemAtual}
          nome={sessao.user.name}
          borda={sessao.user.bordaDoAvatar}
          tamanho="grande"
        />

        <div className="flex flex-wrap gap-2">
          <input
            ref={campoDeArquivo}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-label={t("escolher")}
            onChange={(evento) => {
              const arquivo = evento.target.files?.[0];
              if (arquivo) void enviar(arquivo);
            }}
          />
          <button
            type="button"
            disabled={ocupado}
            onClick={() => campoDeArquivo.current?.click()}
            className="min-h-11 rounded-full bg-primaria px-5 text-sm font-semibold text-sobre-primaria disabled:opacity-60"
          >
            {ocupado ? t("enviando") : imagemAtual ? t("trocar") : t("escolher")}
          </button>
          {imagemAtual && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => janela.current?.showModal()}
              className="min-h-11 rounded-full bg-cartao-2 px-5 text-sm font-semibold text-texto disabled:opacity-60"
            >
              {t("remover")}
            </button>
          )}
        </div>
      </div>

      <dialog
        ref={janela}
        aria-labelledby="remover-foto-titulo"
        className="m-auto w-[min(92vw,26rem)] rounded-cartao bg-cartao p-6 text-texto shadow-suave backdrop:bg-black/60"
      >
        <h3
          id="remover-foto-titulo"
          className="font-display text-xl font-semibold"
        >
          {t("removerTitulo")}
        </h3>
        <p className="mt-2 text-sm text-texto-suave">{t("removerTexto")}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => janela.current?.close()}
            className="min-h-11 rounded-full bg-cartao-2 px-4 text-sm font-semibold text-texto"
          >
            {t("cancelar")}
          </button>
          <button
            type="button"
            onClick={remover}
            className="min-h-11 rounded-full bg-primaria px-4 text-sm font-semibold text-sobre-primaria"
          >
            {t("confirmarRemover")}
          </button>
        </div>
      </dialog>
    </section>
  );
}
