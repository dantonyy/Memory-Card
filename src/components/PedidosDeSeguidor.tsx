import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { Avatar } from "./Avatar";
import { BotoesDoPedido } from "./BotoesDoPedido";
import { SeloDeCargo } from "./SeloDeCargo";
import { arroba } from "@/lib/arroba";

// Pedidos para seguir esperando a minha resposta (só existem com perfil privado)
export async function PedidosDeSeguidor() {
  const [t, sessao] = await Promise.all([
    getTranslations("GerenciarSeguidores"),
    obterSessao(),
  ]);
  if (!sessao) return null;

  const pedidos = await prisma.follow.findMany({
    where: { followingId: sessao.user.id, status: "PENDING" },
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
    <section aria-labelledby="pedidos-titulo" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2
          id="pedidos-titulo"
          className="text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase"
        >
          {t("pedidosTitulo")}
          {pedidos.length > 0 && (
            <span className="ml-2 rounded-full border border-primaria-clara/30 bg-primaria/20 px-2 py-0.5 align-middle text-[11px] tracking-normal text-primaria-clara">
              {pedidos.length}
            </span>
          )}
        </h2>
        <p className="text-sm text-texto-suave">{t("pedidosAjuda")}</p>
      </div>

      {pedidos.length === 0 ? (
        <p className="text-sm text-texto-suave">{t("semPedidos")}</p>
      ) : (
        <ul className="divide-y divide-luz overflow-hidden rounded-2xl border border-luz bg-white/5">
          {pedidos.map(({ follower }) => (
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
              <BotoesDoPedido seguidorId={follower.id} nome={arroba(follower)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
