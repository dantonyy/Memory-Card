import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ehAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { Avatar } from "./Avatar";
import { SeloDeCargo } from "./SeloDeCargo";
import { SeletorDePapel } from "./SeletorDePapel";
import { arroba } from "@/lib/arroba";

export async function ListaDeCargos({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string | string[] }>;
}) {
  if (!(await ehAdmin())) notFound();
  const [t, sessao, parametros] = await Promise.all([
    getTranslations("Admin"),
    obterSessao(),
    searchParams,
  ]);
  const busca = (typeof parametros.busca === "string" ? parametros.busca : "")
    .trim()
    .replace(/^@/, "")
    .slice(0, 50);

  // Sem busca, mostra quem já tem cargo. O e-mail das pessoas não aparece aqui.
  const pessoas = await prisma.user.findMany({
    where: busca
      ? {
          OR: [
            { name: { contains: busca, mode: "insensitive" } },
            { username: { contains: busca.toLowerCase() } },
          ],
        }
      : { papel: { not: "USUARIO" } },
    orderBy: { name: "asc" },
    take: 20,
    select: {
      id: true,
      name: true,
      username: true,
      displayUsername: true,
      image: true,
      bordaDoAvatar: true,
      papel: true,
    },
  });

  return (
    <section className="flex flex-col gap-4 rounded-cartao bg-cartao p-4 md:p-6">
      {/* Formulário comum: a busca vai para a URL (?busca=...) */}
      <form method="get" className="flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          name="busca"
          defaultValue={busca}
          aria-label={t("buscar")}
          placeholder={t("buscarDica")}
          className="min-h-11 w-full min-w-0 rounded-full border border-borda bg-cartao-2 px-5 text-sm text-texto"
        />
        <button
          type="submit"
          className="min-h-11 shrink-0 rounded-full bg-cartao-2 px-5 text-sm font-semibold"
        >
          {t("buscar")}
        </button>
      </form>

      <h2 className="font-display text-lg font-bold">
        {busca ? t("resultados") : t("comCargo")}
      </h2>

      {pessoas.length === 0 ? (
        <p className="text-sm text-texto-suave">{t("ninguem")}</p>
      ) : (
        <ul className="divide-y divide-borda rounded-2xl bg-cartao-2">
          {pessoas.map((pessoa) => (
            <li
              key={pessoa.id}
              className="flex flex-col gap-3 p-4 md:flex-row md:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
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
                  {pessoa.username && (
                    <Link
                      href={`/u/${pessoa.username}`}
                      className="block truncate text-sm text-texto-suave hover:underline"
                    >
                      @{pessoa.displayUsername ?? pessoa.username}
                    </Link>
                  )}
                </span>
              </div>
              {pessoa.id === sessao?.user.id ? (
                <p className="text-sm text-texto-suave">{t("voce")}</p>
              ) : (
                <SeletorDePapel
                  key={pessoa.papel}
                  pessoaId={pessoa.id}
                  nome={arroba(pessoa)}
                  papel={pessoa.papel}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
