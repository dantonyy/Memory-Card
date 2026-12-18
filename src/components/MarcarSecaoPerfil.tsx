"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { guardarSecao } from "./BarraNavegacao";

// Não desenha nada: na página do próprio perfil, avisa o menu de qual seção está
// aberta (o endereço /u/usuario não diz isso sozinho): "Biblioteca", se a aba
// Biblioteca está aberta, ou "Perfil" nas outras. Precisa estar dentro de <Suspense>.
export function MarcarSecaoPerfil() {
  const parametros = useSearchParams();
  const aba = parametros.get("aba");
  // Links antigos da biblioteca (?status=...) também abrem a aba Biblioteca
  const naBiblioteca =
    aba === "biblioteca" || (aba === null && parametros.has("status"));

  useEffect(() => {
    guardarSecao(naBiblioteca ? "/biblioteca" : "/perfil");
  }, [naBiblioteca]);

  return null;
}
