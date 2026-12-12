import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, Jersey_10, Space_Grotesk } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Cabecalho } from "@/components/Cabecalho";
import { BarraNavegacao } from "@/components/BarraNavegacao";
import { ScriptInline } from "@/components/ScriptInline";
import { SincronizarPreferencias } from "@/components/SincronizarPreferencias";
import { MarcarPresenca } from "@/components/MarcarPresenca";
import { ExigirNomeDeUsuario } from "@/components/ExigirNomeDeUsuario";
import { Avisos } from "@/components/Avisos";
import "../globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

// Fonte pixel dos títulos. Para testar outra, troque só esta linha e o import acima.
const fontePixel = Jersey_10({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pixel",
});

// Roda antes da página aparecer: aplica o tema salvo (ou o do sistema)
// para o site não piscar no tema errado.
const scriptTema = `(function(){try{var t=localStorage.getItem("tema");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})()`;

// Também antes da página aparecer: aplica a cor de destaque escolhida (violeta = padrão, sem atributo)
const scriptCor = `(function(){try{var c=localStorage.getItem("cor");if(["ciano","verde","rosa","laranja"].indexOf(c)>-1){document.documentElement.dataset.cor=c}}catch(e){}})()`;

// Também antes da página aparecer: se o menu lateral foi escondido, esconde já
const scriptMenu = `(function(){try{if(localStorage.getItem("menu-lateral")==="oculto"){document.documentElement.dataset.menu="oculto"}}catch(e){}})()`;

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
      className={`${inter.variable} ${spaceGrotesk.variable} ${fontePixel.variable}`}
      suppressHydrationWarning
    >
      <head>
        <ScriptInline html={scriptTema} />
        <ScriptInline html={scriptCor} />
        <ScriptInline html={scriptMenu} />
      </head>
      <body className="pb-24 md:pb-0 md:pl-32">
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
            {children}
          </div>

          <Suspense fallback={null}>
            <BarraNavegacao />
          </Suspense>

          {/* Avisos de sucesso e erro (toasts) de qualquer parte do site */}
          <Avisos />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
