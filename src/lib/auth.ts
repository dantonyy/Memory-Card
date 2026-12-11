import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { username } from "better-auth/plugins";
import { prisma } from "./prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    discord: {
      clientId: process.env.DISCORD_CLIENT_ID as string,
      clientSecret: process.env.DISCORD_CLIENT_SECRET as string,
    },
  },
  account: {
    accountLinking: {
      disableImplicitLinking: true,
    },
  },
  user: {
    // Preferências da pessoa, guardadas na conta para acompanhá-la entre dispositivos
    additionalFields: {
      idioma: { type: "string", required: false },
      modo: { type: "string", required: false },
      // Cor de destaque do site (uma das chaves de src/lib/cores-do-site.ts)
      corDoSite: { type: "string", required: false },
      // Borda da foto; só o servidor grava (input: false), o navegador não escolhe sozinho
      bordaDoAvatar: { type: "string", required: false, input: false },
    },
  },
  plugins: [
    username({
      minUsernameLength: 3,
      maxUsernameLength: 20,
    }),
  ],
});
