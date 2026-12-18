import type { ReactNode } from "react";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { arroba } from "@/lib/arroba";
import { buscarAtividadeDeQuemSegue } from "@/lib/biblioteca";
import { obterSessao } from "@/lib/sessao";
import { Avatar } from "./Avatar";
import { ChipNota } from "./ChipNota";
import { NomeDaPessoa } from "./NomeDaPessoa";
import { classeCartao } from "./ui/estilos";

// Cartão "Atividade de amigos" da coluna da direita do Início (canvas Aurora):
// uma lista curta e compacta do que quem você segue fez por último.
export async function AtividadeDosAmigos() {
  const t = await getTranslations("Inicio");
  const format = await getFormatter();
  const sessao = await obterSessao();
  const atividades = sessao
    ? await buscarAtividadeDeQuemSegue(sessao.user.id, 6)
    : [];
  // Depois da sessão (dado dinâmico), para o Cache Components aceitar o "agora"
  const agora = new Date();

  return (
    <section aria-labelledby="amigos-titulo" className={classeCartao}>
      <h2 id="amigos-titulo" className="font-display text-lg">
        {t("atividadeAmigos")}
      </h2>

      {atividades.length === 0 ? (
        <p className="mt-3 text-sm text-texto-suave">
          {sessao ? t("atividadeVazio") : t("atividadeEntrar")}
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3.5">
          {atividades.map(({ principal: item }) => {
            // <n> = nome em negrito com link para o perfil; <j> = link do jogo.
            // A 1ª <n> é quem fez a atividade; a 2ª (só em "seguiu") é quem foi seguido.
            let nomesDesenhados = 0;
            const negrito = (chunks: ReactNode) => {
              const pessoa = nomesDesenhados === 0 ? item.actor : item.target;
              nomesDesenhados += 1;
              return pessoa ? (
                <NomeDaPessoa
                  name={pessoa.name}
                  username={pessoa.username}
                  papel={pessoa.papel}
                />
              ) : (
                <strong className="font-bold text-texto">{chunks}</strong>
              );
            };
            const linkDoJogo = (chunks: ReactNode) =>
              item.game ? (
                <Link
                  href={`/jogos/${item.game.slug}`}
                  className="font-bold text-primaria-clara"
                >
                  {chunks}
                </Link>
              ) : (
                chunks
              );
            const valores = {
              nome: arroba(item.actor),
              jogo: item.game?.title ?? "",
              alvo: item.target ? arroba(item.target) : "",
              n: negrito,
              j: linkDoJogo,
            };

            let frase: ReactNode;
            if (item.type === "FOLLOWED") {
              frase = t.rich("atividade.seguiu", valores);
            } else if (item.type === "RATED") {
              frase = t.rich("atividade.avaliou", valores);
            } else if (item.status) {
              frase = t.rich(`atividade.status.${item.status}`, valores);
            } else {
              frase = t.rich("atividade.atualizou", valores);
            }

            return (
              <li key={item.id} className="flex items-center gap-3">
                <Avatar
                  image={item.actor.image}
                  nome={item.actor.name}
                  borda={item.actor.bordaDoAvatar}
                  tamanho="pequeno"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug text-texto-suave">{frase}</p>
                  <time
                    dateTime={(item.happenedAt ?? item.createdAt).toISOString()}
                    className="text-xs text-texto-suave"
                  >
                    {item.happenedAt
                      ? format.dateTime(item.happenedAt, {
                          dateStyle: "medium",
                          timeZone: "UTC",
                        })
                      : format.relativeTime(item.createdAt, agora)}
                  </time>
                </div>
                {item.rating != null && <ChipNota nota={item.rating} />}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
