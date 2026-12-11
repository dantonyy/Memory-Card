// Envia um e-mail de teste pelo Resend, para conferir a chave e o remetente.
// Por padrão manda para o EMAIL_DE_TESTE do .env (o e-mail da sua conta Resend).
//
// Uso: pnpm exec tsx --env-file=.env scripts/testar-email.ts

import { emailEstaEmModoDeTeste, enviarEmail } from "../src/lib/email";

async function principal() {
  const para = process.argv[2] ?? process.env.EMAIL_DE_TESTE;
  if (!para) {
    console.log("Falta o EMAIL_DE_TESTE no .env (o e-mail da sua conta Resend).");
    process.exit(1);
  }

  console.log(
    emailEstaEmModoDeTeste()
      ? "Modo de teste (remetente resend.dev): só envia para o EMAIL_DE_TESTE."
      : "Domínio próprio: envia para qualquer endereço.",
  );

  const resultado = await enviarEmail({
    para,
    assunto: "Teste do Memory Card",
    texto: "Se você recebeu este e-mail, o envio do Memory Card está funcionando.",
  });

  if (resultado.ok) {
    console.log(`ok: e-mail enviado (id ${resultado.id ?? "sem id"}). Confira a caixa de entrada e o spam.`);
  } else {
    console.log(
      `falha: ${resultado.motivo}${resultado.detalhe ? ` (${resultado.detalhe})` : ""}`,
    );
    process.exit(1);
  }
}

principal().catch((erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
