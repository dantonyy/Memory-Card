import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Conexões virou uma seção das Configurações: o endereço antigo continua valendo
  async redirects() {
    return [
      {
        source: "/conexoes",
        destination: "/configuracoes?secao=conexoes",
        permanent: false,
      },
      {
        source: "/:locale(pt-BR|en)/conexoes",
        destination: "/:locale/configuracoes?secao=conexoes",
        permanent: false,
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.discordapp.com" },
      { protocol: "https", hostname: "images.igdb.com" },
      // Ícones de personagens e armas do gacha (dados públicos da Enka.Network)
      { protocol: "https", hostname: "enka.network" },
      // Ícones do Wuthering Waves (dados públicos do encore.moe)
      { protocol: "https", hostname: "api-v2.encore.moe" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};
const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
