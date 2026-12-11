import { Resend } from "resend";

// Envio de e-mails (Resend). É o único lugar do app que fala com o Resend.
//
// MODO DE TESTE: sem um domínio verificado, o remetente é o `onboarding@resend.dev` e o
// Resend só entrega para o e-mail da sua própria conta. Nesse modo, só enviamos para o
// endereço de EMAIL_DE_TESTE (o e-mail da conta Resend) e as funções de e-mail ficam
// desligadas para as outras pessoas. Quando o domínio estiver verificado, é só trocar o
// EMAIL_REMETENTE para um endereço desse domínio: o modo de teste desliga sozinho.

const REMETENTE =
  process.env.EMAIL_REMETENTE?.trim() || "Memory Card <onboarding@resend.dev>";

export function emailEstaEmModoDeTeste(): boolean {
  return REMETENTE.toLowerCase().includes("@resend.dev");
}

// Este endereço pode receber e-mail do app agora?
export function podeReceberEmail(endereco: string): boolean {
  if (!process.env.RESEND_API_KEY) return false;
  if (!emailEstaEmModoDeTeste()) return true;
  const teste = process.env.EMAIL_DE_TESTE?.trim().toLowerCase();
  return !!teste && endereco.trim().toLowerCase() === teste;
}

export type ResultadoDoEmail =
  | { ok: true; id: string | null }
  | {
      ok: false;
      // SEM_CHAVE: falta RESEND_API_KEY; MODO_DE_TESTE: destino não liberado;
      // FALHA: o Resend recusou ou deu erro
      motivo: "SEM_CHAVE" | "MODO_DE_TESTE" | "FALHA";
      detalhe?: string;
    };

export async function enviarEmail(dados: {
  para: string;
  assunto: string;
  texto: string;
  html?: string;
}): Promise<ResultadoDoEmail> {
  const chave = process.env.RESEND_API_KEY;
  if (!chave) return { ok: false, motivo: "SEM_CHAVE" };
  if (!podeReceberEmail(dados.para)) {
    return { ok: false, motivo: "MODO_DE_TESTE" };
  }

  try {
    const resend = new Resend(chave);
    const { data, error } = await resend.emails.send({
      from: REMETENTE,
      to: dados.para,
      subject: dados.assunto,
      text: dados.texto,
      html: dados.html,
    });
    if (error) {
      // Só o nome do erro: a mensagem pode trazer endereços de e-mail
      return { ok: false, motivo: "FALHA", detalhe: error.name };
    }
    return { ok: true, id: data?.id ?? null };
  } catch {
    return { ok: false, motivo: "FALHA", detalhe: "erro de rede" };
  }
}
