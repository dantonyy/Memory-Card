import { classeCartao } from "./ui/estilos";
import { getFormatter, getTranslations } from "next-intl/server";
import { linhasDaNovidade } from "@/lib/novidades";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { AutorDaNovidade } from "./AutorDaNovidade";
import { IdeiasDaVersao } from "./IdeiasDaVersao";
import { JanelaDeNovidades } from "./JanelaDeNovidades";
import { arroba } from "@/lib/arroba";

// Bloco com a versão mais recente e, na primeira visita depois dela, a janela de aviso.
export async function NovidadesNoInicio() {
  const sessao = await obterSessao();
  if (!sessao) return null;

  const [versoes, pessoa] = await Promise.all([
    prisma.siteUpdate.findMany({
      orderBy: { id: "desc" },
      take: 4,
      include: { author: { select: { name: true, username: true } } },
    }),
    prisma.user.findUnique({
      where: { id: sessao.user.id },
      select: { seenUpdateId: true },
    }),
  ]);
  const [ultima, ...anteriores] = versoes;
  if (!ultima) return null;

  // Só o que está no mural pode ser mostrado com o nome de quem sugeriu
  const acatadas = await prisma.feedback.findMany({
    where: {
      status: "DONE",
      type: { not: "BUG" },
      isPublic: true,
      hiddenAt: null,
      version: { in: versoes.map((versao) => versao.version) },
    },
    orderBy: { id: "asc" },
    select: {
      id: true,
      body: true,
      version: true,
      user: { select: { name: true, username: true } },
    },
  });
  const ideiasDa = (versao: string) =>
    acatadas
      .filter((item) => item.version === versao)
      .map((item) => ({
        id: item.id,
        nome: arroba(item.user),
        usuario: item.user.username,
        trecho:
          item.body.length > 90 ? `${item.body.slice(0, 90)}…` : item.body,
      }));

  const [t, format] = await Promise.all([
    getTranslations("Novidades"),
    getFormatter(),
  ]);
  const etiqueta = (versao: (typeof versoes)[number]) =>
    `${t("versao", { versao: versao.version })} · ${format.dateTime(
      versao.createdAt,
      { day: "2-digit", month: "short" },
    )}`;
  const lista = (texto: string) => (
    <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-texto-suave">
      {linhasDaNovidade(texto).map((item, indice) => (
        <li key={indice}>{item}</li>
      ))}
    </ul>
  );

  return (
    <section
      aria-labelledby="novidades-titulo"
      className={`flex flex-col gap-3 ${classeCartao}`}
    >
      <div className="flex flex-col gap-1">
        <h2 id="novidades-titulo" className="font-display text-lg font-bold">
          {t("titulo")}
        </h2>
        <p className="text-xs font-bold text-primaria-clara">
          {etiqueta(ultima)}
        </p>
        <p className="font-semibold">{ultima.title}</p>
        <AutorDaNovidade autor={ultima.author} />
      </div>
      {lista(ultima.body)}
      <IdeiasDaVersao ideias={ideiasDa(ultima.version)} />
      {anteriores.length > 0 && (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-primaria-clara">
            {t("anteriores")}
          </summary>
          <div className="flex flex-col gap-3">
            {anteriores.map((versao) => (
              <div key={versao.id} className="flex flex-col gap-1">
                <p className="text-xs text-texto-suave">{etiqueta(versao)}</p>
                <p className="text-sm font-semibold">{versao.title}</p>
                <AutorDaNovidade autor={versao.author} />
                {lista(versao.body)}
                <IdeiasDaVersao ideias={ideiasDa(versao.version)} />
              </div>
            ))}
          </div>
        </details>
      )}
      {(pessoa?.seenUpdateId ?? 0) < ultima.id && (
        <JanelaDeNovidades
          key={ultima.id}
          id={ultima.id}
          etiqueta={etiqueta(ultima)}
          titulo={ultima.title}
          itens={linhasDaNovidade(ultima.body)}
          textoFechar={t("entendi")}
          autor={ultima.author}
          ideias={ideiasDa(ultima.version)}
        />
      )}
    </section>
  );
}
