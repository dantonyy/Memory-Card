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
import { SeloDeCargo } from "./SeloDeCargo";
import { arroba } from "@/lib/arroba";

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

  const { dono, pessoas, totais } = resultado;
  const arrobaDoDono = dono.displayUsername ?? dono.username;
  const acesso = await buscarAcessoAoPerfil(dono, sessao?.user.id ?? null);
  // Na minha própria lista de seguidores posso remover alguém
  const podeRemover = tipo === "seguidores" && sessao?.user.id === dono.id;

  const abas = [
    { chave: "seguidores", rotulo: t("listaSeguidores") },
    { chave: "seguindo", rotulo: t("listaSeguindo") },
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/u/${dono.username}`}
        className="flex min-h-11 w-fit items-center text-sm font-semibold text-primaria-clara hover:underline"
      >
        {`← ${t("voltarAoPerfil", { nome: arroba(dono) })}`}
      </Link>

      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-4xl leading-[1.05] tracking-tight md:text-[40px]">
          {tipo === "seguidores" ? t("listaSeguidores") : t("listaSeguindo")}
        </h1>
        <p className="text-sm text-texto-suave">
          {t("listaTotal", { n: totais[tipo] })}
        </p>
      </div>

      <nav className="flex flex-wrap gap-2">
        {abas.map((aba) => (
          <Link
            key={aba.chave}
            href={`/u/${dono.username}/${aba.chave}`}
            aria-current={aba.chave === tipo ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-full px-[15px] text-[13px] font-semibold md:min-h-[34px] ${
              aba.chave === tipo
                ? "bg-texto text-fundo"
                : "vidro border border-luz text-texto"
            }`}
          >
            {aba.rotulo}
          </Link>
        ))}
      </nav>

      {!acesso.pode ? (
        <PerfilPrivado
          logado={sessao !== null}
          pedidoEnviado={acesso.pedidoEnviado}
        />
      ) : pessoas.length === 0 ? (
        <p className="vidro rounded-[20px] border border-luz p-5 text-sm text-texto-suave">
          {tipo === "seguidores" ? t("semSeguidores") : t("semSeguindo")}
        </p>
      ) : (
        <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {pessoas.map((pessoa) => {
            const usuario = pessoa.displayUsername ?? pessoa.username;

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
                  <span className="flex items-center gap-1.5 font-semibold text-texto">
                    <span className="truncate">{pessoa.name}</span>
                    <SeloDeCargo papel={pessoa.papel} />
                  </span>
                  {usuario && (
                    <span className="block truncate text-sm text-texto-suave">
                      @{usuario}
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
              <li
                key={pessoa.id}
                className="vidro flex min-w-0 items-center gap-3.5 rounded-[20px] border border-luz p-3.5"
              >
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
                  <div className="flex shrink-0 flex-col items-stretch gap-2 text-sm">
                    <BotaoSeguir
                      alvoId={pessoa.id}
                      estado={pessoa.estado}
                      alvoPrivado={!pessoa.profilePublic}
                    />
                    {podeRemover && (
                      <BotaoRemoverSeguidor
                        seguidorId={pessoa.id}
                        nome={arroba(pessoa)}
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
