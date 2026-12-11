import { createTranslator } from "next-intl";
import ptBR from "../../messages/pt-BR.json";
import en from "../../messages/en.json";

// Textos dos e-mails do app. Fora de uma página não existe "idioma da requisição",
// então o idioma é escolhido aqui pela preferência salva na conta (campo `idioma`).

type Idioma = "pt-BR" | "en";

function escolherIdioma(idioma?: string | null): Idioma {
  return idioma === "en" ? "en" : "pt-BR";
}

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export type EmailMontado = { assunto: string; texto: string; html: string };

export function montarEmailDeRecuperarSenha(dados: {
  nome: string;
  idioma?: string | null;
  url: string;
}): EmailMontado {
  const locale = escolherIdioma(dados.idioma);
  const t = createTranslator({
    locale,
    messages: locale === "en" ? en : ptBR,
    namespace: "Email.recuperarSenha",
  });
  const saudacao = t("saudacao", { nome: dados.nome });

  const texto = [
    saudacao,
    "",
    t("corpo"),
    "",
    dados.url,
    "",
    t("validade"),
    t("ignorar"),
  ].join("\n");

  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1f1f2e">
<h2 style="margin:0 0 16px">${escapar(saudacao)}</h2>
<p>${escapar(t("corpo"))}</p>
<p style="margin:24px 0"><a href="${escapar(dados.url)}" style="background:#8B5CF6;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">${escapar(t("botao"))}</a></p>
<p style="font-size:13px;color:#555">${escapar(t("validade"))}<br>${escapar(t("ignorar"))}</p>
<p style="font-size:12px;color:#777">${escapar(t("linkAlternativo"))}<br>${escapar(dados.url)}</p>
</div>`;

  return { assunto: t("assunto"), texto, html };
}
