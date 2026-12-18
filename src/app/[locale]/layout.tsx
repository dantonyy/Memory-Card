import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, Red_Hat_Display, Space_Grotesk } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Cabecalho } from "@/components/Cabecalho";
import { BarraLateral } from "@/components/BarraLateral";
import { BarraNavegacao } from "@/components/BarraNavegacao";
import { ScriptInline } from "@/components/ScriptInline";
import { SincronizarPreferencias } from "@/components/SincronizarPreferencias";
import { MarcarPresenca } from "@/components/MarcarPresenca";
import { ExigirNomeDeUsuario } from "@/components/ExigirNomeDeUsuario";
import { Avisos } from "@/components/Avisos";
import { JanelaDeCompartilhar } from "@/components/JanelaDeCompartilhar";
import "../globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

// Fonte dos títulos e do nome da marca (guia de marca Aurora, tipografia provisória):
// Red Hat Display, Black Italic para títulos; 500 e 900 itálico no nome GAMEmora.
const redHatDisplay = Red_Hat_Display({
  subsets: ["latin"],
  weight: ["500", "900"],
  style: ["italic"],
  variable: "--font-red-hat",
});

// Roda antes da página aparecer: aplica o tema salvo para o site não piscar no tema
// errado. Sem escolha salva, vale o escuro: a interface da marca Aurora é escura.
const scriptTema = `(function(){try{var t=localStorage.getItem("tema");if(t!=="light"&&t!=="dark"){t="dark"}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="dark"}})()`;

// Também antes da página aparecer: aplica o tema de cor escolhido (aurora = padrão, sem atributo)
const scriptCor = `(function(){try{var c=localStorage.getItem("cor");if(["fogueira","violeta","arcade"].indexOf(c)>-1){document.documentElement.dataset.cor=c}}catch(e){}})()`;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    title: t("titulo"),
    description: t("descricao"),
  };
}

export default async function LocaleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      data-theme="dark"
      className={`${inter.variable} ${spaceGrotesk.variable} ${redHatDisplay.variable}`}
      suppressHydrationWarning
    >
      <head>
        <ScriptInline html={scriptTema} />
        <ScriptInline html={scriptCor} />
      </head>
      <body className="pb-24 md:pb-0">
        <NextIntlClientProvider>
          {/* Os dois componentes abaixo leem o endereço da página (usePathname).
              Em rotas como /jogos/[slug] ele só existe na requisição, então ficam
              em <Suspense> para não travar a pré-renderização do resto. */}
          <Suspense fallback={null}>
            <SincronizarPreferencias />
          </Suspense>

          {/* Quem ainda não tem @usuario (ex.: entrou pelo Discord) vê um aviso
              que bloqueia o site até escolher um */}
          <Suspense fallback={null}>
            <ExigirNomeDeUsuario />
          </Suspense>

          {/* Marca a presença de quem está logado (conta os usuários ativos) */}
          <Suspense fallback={null}>
            <MarcarPresenca />
          </Suspense>

          {/* Largura máxima: em telas muito largas o conteúdo não estica */}
          <div className="mx-auto w-full max-w-[1400px]">
            <Cabecalho />
            {/* Computador: a barra lateral flutua na margem, fora desta largura. Só quando
                a margem é pequena demais (janela estreita) o conteúdo recua para ela caber. */}
            <div className="md:pl-[max(0px,calc(8.5rem-max(0px,calc((100vw-1400px)/2))))]">
              {children}
            </div>
          </div>

          <Suspense fallback={null}>
            <BarraNavegacao />
          </Suspense>

          {/* Menu do computador: barra flutuante no meio da tela, à esquerda */}
          <Suspense fallback={null}>
            <BarraLateral />
          </Suspense>

          {/* Avisos de sucesso e erro (toasts) de qualquer parte do site */}
          <Avisos />

          {/* "Deseja compartilhar?", aberta ao mudar o status de um jogo */}
          <JanelaDeCompartilhar />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
