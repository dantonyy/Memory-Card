import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarConquistas } from "@/lib/conquistas";
import { prisma } from "@/lib/prisma";
import { Emblema } from "./Emblema";

// Badges já conquistadas, no cartão do perfil. Tocar abre a aba Conquistas.
export async function BadgesDoCartao({
  pessoaId,
  usuario,
  veBiblioteca,
  souEu,
}: {
  pessoaId: string;
  usuario: string;
  veBiblioteca: boolean;
  souEu: boolean;
}) {
  const [t, conquistas, pessoa] = await Promise.all([
    getTranslations("Conquistas"),
    buscarConquistas(pessoaId, veBiblioteca, souEu),
    prisma.user.findUnique({
      where: { id: pessoaId },
      select: { hiddenBadges: true },
    }),
  ]);
  const alcancadas = conquistas.filter(
    (c) => c.nivel > 0 && !pessoa?.hiddenBadges.includes(c.chave),
  );
  if (alcancadas.length === 0) return null;

  return (
    <ul className="flex flex-wrap justify-center gap-2 border-t border-borda pt-4">
      {alcancadas.map((c) => {
        const nome = t(`itens.${c.chave}.nome`);
        const titulo =
          c.niveis.length === 1 ? nome : `${nome} (${t(`nivel.${c.nivel}`)})`;
        return (
          <li key={c.chave}>
            <Link
              href={`/u/${usuario}?aba=conquistas`}
              scroll={false}
              title={titulo}
              aria-label={titulo}
              className="block"
            >
              <Emblema
                chave={c.chave}
                nivel={c.nivel}
                niveis={c.niveis.length}
                pequeno
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
