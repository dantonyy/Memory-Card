import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarAcessoAoPerfil } from "@/lib/acesso-ao-perfil";
import { buscarListaDePessoas, type TipoDeLista } from "@/lib/lista-de-pessoas";
import { obterSessao } from "@/lib/sessao";
import { Avatar } from "./Avatar";
import { BotaoRemoverSeguidor } from "./BotaoRemoverSeguidor";
import { BotaoSeguir } from "./BotaoSeguir";
import { PerfilPrivado } from "./PerfilPrivado";
import { SeloDeAmizade } from "./SeloDeAmizade";

export async function ListaDePessoas({
  params,
  tipo,
}: {
  params: Promise<{ usuario: string }>;
  tipo: TipoDeLista;
}) {
  const { usuario } = await params;
  const [t, sessao] = await Promise.all([
    getTranslations("PerfilPublico"),
    obterSessao(),
  ]);

  const resultado = await buscarListaDePessoas(
    usuario,
    tipo,
    sessao?.user.id ?? null,
  );
  if (!resultado) notFound();

  const { dono, pessoas } = resultado;
  const arrobaDoDono = dono.displayUsername ?? dono.username;
  const acesso = await buscarAcessoAoPerfil(dono, sessao?.user.id ?? null);
  // Na minha própria lista de seguidores posso remover alguém
  const podeRemover = tipo === "seguidores" && sessao?.user.id === dono.id;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-3xl font-bold">
          {tipo === "seguidores" ? t("listaSeguidores") : t("listaSeguindo")}
        </h1>
        <Link
          href={`/u/${dono.username}`}
          className="text-sm font-semibold text-primaria-clara hover:underline"
        >
          {t("voltarAoPerfil", { nome: dono.name })} (@{arrobaDoDono})
        </Link>
      </div>

      {!acesso.pode ? (
        <PerfilPrivado
          logado={sessao !== null}
          pedidoEnviado={acesso.pedidoEnviado}
        />
      ) : pessoas.length === 0 ? (
        <p className="text-sm text-texto-suave">
          {tipo === "seguidores" ? t("semSeguidores") : t("semSeguindo")}
        </p>
      ) : (
        <ul className="divide-y divide-borda rounded-cartao bg-cartao shadow-suave">
          {pessoas.map((pessoa) => {
            const arroba = pessoa.displayUsername ?? pessoa.username;

            const avatar = (
              <Avatar
                image={pessoa.image}
                nome={pessoa.name}
                borda={pessoa.bordaDoAvatar}
              />
            );

            const identidade = (
              <>
                {avatar}
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-texto">
                    {pessoa.name}
                  </span>
                  {arroba && (
                    <span className="block truncate text-sm text-texto-suave">
                      @{arroba}
                    </span>
                  )}
                  {pessoa.relacao && (
                    <span className="mt-1 block">
                      <SeloDeAmizade tipo={pessoa.relacao} />
                    </span>
                  )}
                </span>
              </>
            );

            return (
              <li key={pessoa.id} className="flex items-center gap-3 p-4">
                {/* Sem username não existe página de perfil: fica só o texto */}
                {pessoa.username ? (
                  <Link
                    href={`/u/${pessoa.username}`}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    {identidade}
                  </Link>
                ) : (
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {identidade}
                  </div>
                )}

                {sessao && !pessoa.souEu && (
                  <div className="flex shrink-0 flex-col items-stretch gap-2 md:flex-row md:items-center">
                    <BotaoSeguir
                      alvoId={pessoa.id}
                      estado={pessoa.estado}
                      alvoPrivado={!pessoa.profilePublic}
                    />
                    {podeRemover && (
                      <BotaoRemoverSeguidor
                        seguidorId={pessoa.id}
                        nome={pessoa.name}
                      />
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
