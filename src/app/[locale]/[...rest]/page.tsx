import { notFound } from "next/navigation";

// Qualquer endereço que não existe cai aqui e mostra a página "não encontrada"
// dentro do layout do site (com o cabeçalho e o menu).
export default function CaminhoInexistente() {
  notFound();
}
