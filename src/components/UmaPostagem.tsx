import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ehModerador } from "@/lib/admin";
import { buscarPostagens } from "@/lib/buscar-postagens";
import { buscarJogosEmDiscussao } from "@/lib/jogos-da-comunidade";
import { obterSessao } from "@/lib/sessao";
import { itensDasPostagens } from "./itensDasPostagens";
import { LateralDaComunidade } from "./LateralDaComunidade";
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
  const [postagens, moderador, emDiscussao] = await Promise.all([
    buscarPostagens(meuId, { id: numero }, 1),
    ehModerador(),
    buscarJogosEmDiscussao(meuId),
  ]);
  const [item] = await itensDasPostagens(postagens, {
    meuId,
    moderador,
    abertas: true,
  });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-4">
      {item && <RegistrarVisita postId={numero} />}
      <Link
        href="/comunidade"
        className="flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primaria-clara hover:underline"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m15 6-6 6 6 6" />
        </svg>
        {t("voltar")}
      </Link>
      <div className="vidro rounded-[22px] border border-luz p-4 md:p-5">
        {item ? (
          item.conteudo
        ) : (
          <p className="p-2 text-sm text-texto-suave">{t("naoEncontrada")}</p>
        )}
      </div>
      </div>

      <aside className="flex min-w-0 flex-col gap-4">
        <LateralDaComunidade
          escolhido={null}
          grupos={[{ titulo: t("emDiscussao"), jogos: emDiscussao }]}
        />
      </aside>
    </div>
  );
}
