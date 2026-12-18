import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { Avatar } from "./Avatar";
import { BotaoRemoverSeguidor } from "./BotaoRemoverSeguidor";
import { SeloDeCargo } from "./SeloDeCargo";
import { arroba } from "@/lib/arroba";

// Quem me segue, com a opção de remover (em Configurações > Privacidade)
export async function MeusSeguidores() {
  const [t, sessao] = await Promise.all([
    getTranslations("GerenciarSeguidores"),
    obterSessao(),
  ]);
  if (!sessao) return null;

  const seguidores = await prisma.follow.findMany({
    where: { followingId: sessao.user.id, status: "ACCEPTED" },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      follower: {
        select: {
          id: true,
          name: true,
          username: true,
          displayUsername: true,
          image: true,
          bordaDoAvatar: true,
          papel: true,
        },
      },
    },
  });

  return (
    <section
      aria-labelledby="meus-seguidores-titulo"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="meus-seguidores-titulo"
          className="text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase"
        >
          {t("seguidoresTitulo")}
        </h2>
        <p className="text-sm text-texto-suave">{t("seguidoresAjuda")}</p>
      </div>

      {seguidores.length === 0 ? (
        <p className="text-sm text-texto-suave">{t("semSeguidores")}</p>
      ) : (
        <ul className="divide-y divide-luz overflow-hidden rounded-2xl border border-luz bg-white/5">
          {seguidores.map(({ follower }) => (
            <li key={follower.id} className="flex items-center gap-3 p-4">
              <Avatar
                image={follower.image}
                nome={follower.name}
                borda={follower.bordaDoAvatar}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-semibold">
                  <span className="truncate">{follower.name}</span>
                  <SeloDeCargo papel={follower.papel} />
                </span>
                <span className="block truncate text-sm text-texto-suave">
                  @{follower.displayUsername ?? follower.username}
                </span>
              </span>
              <BotaoRemoverSeguidor
                seguidorId={follower.id}
                nome={arroba(follower)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
