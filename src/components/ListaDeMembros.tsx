import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { Avatar } from "./Avatar";
import { BotaoSeguir, type EstadoDoSeguir } from "./BotaoSeguir";
import { classesDoBotao } from "./ui/Botao";
import { SeloDeAmizade } from "./SeloDeAmizade";
import { SeloDeCargo } from "./SeloDeCargo";

const POR_PAGINA = 30;

// Todo mundo que tem conta, para as pessoas se encontrarem.
// Só com login, e nunca mostra e-mail nem a última vez que a pessoa entrou.
export async function ListaDeMembros({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string | string[]; pagina?: string }>;
}) {
  const [t, sessao, parametros] = await Promise.all([
    getTranslations("Pessoas"),
    obterSessao(),
    searchParams,
  ]);
  if (!sessao) {
    return (
      <p className="text-sm text-texto-suave">
        {t("entrarParaVer")}{" "}
        <Link href="/entrar" className="font-semibold underline">
          {t("entrar")}
        </Link>
      </p>
    );
  }
  const meuId = sessao.user.id;
  const busca = (typeof parametros.busca === "string" ? parametros.busca : "")
    .trim()
    .replace(/^@/, "")
    .slice(0, 50);
  const pagina = /^[1-9]\d{0,3}$/.test(parametros.pagina ?? "")
    ? Number(parametros.pagina)
    : 1;

  const where = {
    id: { not: meuId },
    // Sem username não há perfil para abrir; conta bloqueada não aparece
    username: { not: null },
    blockedAt: null,
    ...(busca
      ? {
          OR: [
            { name: { contains: busca, mode: "insensitive" as const } },
            { username: { contains: busca.toLowerCase() } },
          ],
        }
      : {}),
  };
  const [total, pessoas] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      // Quem chegou por último aparece primeiro
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
      select: {
        id: true,
        name: true,
        username: true,
        displayUsername: true,
        image: true,
        bordaDoAvatar: true,
        papel: true,
        bio: true,
        profilePublic: true,
      },
    }),
  ]);

  const ids = pessoas.map((pessoa) => pessoa.id);
  const [euSigo, meSeguem] = await Promise.all([
    prisma.follow.findMany({
      where: { followerId: meuId, followingId: { in: ids } },
      select: { followingId: true, status: true },
    }),
    prisma.follow.findMany({
      where: {
        followingId: meuId,
        followerId: { in: ids },
        status: "ACCEPTED",
      },
      select: { followerId: true },
    }),
  ]);
  const meuEstado = new Map(euSigo.map((l) => [l.followingId, l.status]));
  const seguidores = new Set(meSeguem.map((l) => l.followerId));

  const paginaDe = (numero: number) =>
    `/pessoas?${new URLSearchParams({
      ...(busca ? { busca } : {}),
      pagina: String(numero),
    })}`;
  const classePagina = classesDoBotao({ variante: "secundario" });

  return (
    <div className="flex flex-col gap-6">
      <p className="-mt-4 text-sm text-texto-suave">{t("total", { total })}</p>

      <form
        method="get"
        className="flex max-w-[640px] items-end gap-2.5"
      >
        <label className="flex w-full min-w-0 flex-col gap-1.5">
          <span className="text-xs font-semibold text-texto-suave">
            {t("buscar")}
          </span>
          <span className="flex h-11 items-center gap-2.5 rounded-xl border border-luz bg-white/[.06] px-3.5 focus-within:ring-2 focus-within:ring-primaria-clara">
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
              className="shrink-0 text-texto-suave"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              name="busca"
              defaultValue={busca}
              placeholder={t("buscarDica")}
              className="h-full w-full min-w-0 bg-transparent text-sm text-texto outline-none placeholder:text-texto-suave"
            />
          </span>
        </label>
        <button type="submit" className={classesDoBotao({ variante: "secundario" })}>
          {t("buscar")}
        </button>
      </form>

      {pessoas.length === 0 ? (
        <p className="vidro rounded-[20px] border border-luz p-5 text-sm text-texto-suave">
          {t("ninguem")}
        </p>
      ) : (
        <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {pessoas.map((pessoa) => {
            const status = meuEstado.get(pessoa.id);
            const estado: EstadoDoSeguir =
              status === "ACCEPTED"
                ? "SEGUINDO"
                : status === "PENDING"
                  ? "PENDENTE"
                  : "NENHUM";
            const relacao = seguidores.has(pessoa.id)
              ? estado === "SEGUINDO"
                ? "amigos"
                : "segueVoce"
              : null;

            return (
              <li
                key={pessoa.id}
                className="vidro flex min-w-0 items-center gap-3.5 rounded-[20px] border border-luz p-4"
              >
                <Link
                  href={`/u/${pessoa.username}`}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <Avatar
                    image={pessoa.image}
                    nome={pessoa.name}
                    borda={pessoa.bordaDoAvatar}
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <span className="truncate">{pessoa.name}</span>
                      <SeloDeCargo papel={pessoa.papel} />
                    </span>
                    <span className="block truncate text-sm text-texto-suave">
                      @{pessoa.displayUsername ?? pessoa.username}
                    </span>
                    {/* Perfil privado não mostra a descrição aqui */}
                    {pessoa.bio && pessoa.profilePublic && (
                      <span className="block truncate text-xs text-texto-suave">
                        {pessoa.bio}
                      </span>
                    )}
                    {relacao && (
                      <span className="mt-1 block">
                        <SeloDeAmizade tipo={relacao} />
                      </span>
                    )}
                  </span>
                </Link>
                <div className="shrink-0 text-sm">
                  <BotaoSeguir
                    alvoId={pessoa.id}
                    estado={estado}
                    alvoPrivado={!pessoa.profilePublic}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {(pagina > 1 || pagina * POR_PAGINA < total) && (
        <div className="flex justify-center gap-3">
          {pagina > 1 && (
            <Link href={paginaDe(pagina - 1)} className={classePagina}>
              {t("anterior")}
            </Link>
          )}
          {pagina * POR_PAGINA < total && (
            <Link href={paginaDe(pagina + 1)} className={classePagina}>
              {t("proxima")}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
