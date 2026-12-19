"use client";

import { Toaster } from "sonner";

// Avisos de sucesso/erro no topo da tela (biblioteca Sonner).
// Para disparar um aviso em qualquer componente cliente:
//   import { toast } from "sonner";
//   toast.success("Salvo!");  toast.error("Não deu certo");
export function Avisos() {
  return (
    <Toaster
      position="top-center"
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "!rounded-[14px] !border !border-luz !bg-[#1B1832] !px-4 !py-3 !text-sm !text-texto !shadow-[0_16px_40px_-12px_rgba(0,0,0,.7)]",
          success: "!border-[#2FD3A0]",
          error: "!border-[rgba(255,90,110,.6)]",
          info: "!border-primaria-clara",
          title: "!font-semibold",
          description: "!text-texto-suave",
          closeButton: "!border-luz !bg-[#1B1832] !text-texto",
        },
      }}
    />
  );
}
