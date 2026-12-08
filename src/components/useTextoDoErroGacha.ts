import { useTranslations } from "next-intl";
import type { ResultadoGacha } from "@/lib/acoes-gacha";

type Falha = Extract<ResultadoGacha, { ok: false }>;

// Transforma o código de erro das ações de gacha em uma frase na língua da pessoa
export function useTextoDoErroGacha() {
  const t = useTranslations("Gacha");

  return (falha: Falha): string => {
    switch (falha.erro) {
      case "login":
        return t("erroLogin");
      case "invalido":
      case "uid-invalido":
        return t("erroInvalido");
      case "fora-da-biblioteca":
        return t("erroForaDaBiblioteca");
      case "ja-vinculada":
        return t("erroJaVinculada");
      case "limite-de-contas":
        return t("erroLimiteDeContas");
      case "nao-encontrada":
        return t("erroNaoEncontrada");
      case "uid-nao-existe":
        return t("erroUidNaoExiste");
      case "manutencao":
        return t("erroManutencao");
      case "limite":
        return t("erroLimite");
      case "indisponivel":
        return t("erroIndisponivel");
      case "resposta-invalida":
        return t("erroRespostaInvalida");
      case "espere":
        return t("erroEspere", {
          minutos: Math.max(1, Math.ceil((falha.faltaMs ?? 0) / 60_000)),
        });
      default:
        return t("erroGeral");
    }
  };
}
