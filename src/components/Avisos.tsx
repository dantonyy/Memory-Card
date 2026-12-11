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
            "!rounded-xl !border !border-borda !bg-cartao !px-5 !py-4 !text-base !text-texto !shadow-suave",
          success: "!border-nota/70 !shadow-[0_0_24px_rgba(94,234,212,0.25)]",
          error: "!border-rose-400/70 !shadow-[0_0_24px_rgba(251,113,133,0.25)]",
          title: "!font-semibold",
          description: "!text-texto-suave",
          closeButton: "!border-borda !bg-cartao !text-texto",
        },
      }}
    />
  );
}
