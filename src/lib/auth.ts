import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { username } from "better-auth/plugins";
import { prisma } from "./prisma";
import { enviarEmail } from "./email";
import { montarEmailDeRecuperarSenha } from "./emails-do-app";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    // Recuperar senha. O envio NÃO leva await de propósito: assim o tempo de resposta
    // não revela se o e-mail existe (e não segura a requisição esperando o Resend).
    sendResetPassword: async ({ user, url }) => {
      const email = montarEmailDeRecuperarSenha({
        nome: user.name,
        idioma: (user as { idioma?: string | null }).idioma,
        url,
      });
      void enviarEmail({
        para: user.email,
        assunto: email.assunto,
        texto: email.texto,
        html: email.html,
      });
    },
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
