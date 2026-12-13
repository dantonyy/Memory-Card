import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ehModerador } from "@/lib/admin";
import { buscarPostagens } from "@/lib/buscar-postagens";
import { obterSessao } from "@/lib/sessao";
import { itensDasPostagens } from "./itensDasPostagens";
import { RegistrarVisita } from "./RegistrarVisita";

// Uma publicação com as respostas abertas: é para onde a notificação leva
export async function UmaPostagem({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, t, sessao] = await Promise.all([
    params,
    getTranslations("Comunidade"),
    obterSessao(),
  ]);
  const numero = /^\d{1,9}$/.test(id) ? Number(id) : 0;
  const meuId = sessao?.user.id ?? null;
  const [postagens, moderador] = await Promise.all([
    buscarPostagens(meuId, { id: numero }, 1),
    ehModerador(),
  ]);
  const [item] = await itensDasPostagens(postagens, {
    meuId,
    moderador,
    abertas: true,
  });

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      {item && <RegistrarVisita postId={numero} />}
      <Link
        href="/comunidade"
        className="self-start text-sm font-semibold text-primaria-clara underline"
      >
        {t("voltar")}
      </Link>
      <div className="rounded-cartao bg-cartao p-3">
        {item ? (
          item.conteudo
        ) : (
          <p className="p-2 text-sm text-texto-suave">{t("naoEncontrada")}</p>
        )}
      </div>
    </div>
  );
}
