"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { salvarOrdemDasConexoes } from "@/lib/acoes-conexoes";
import { CadeadoDePrivacidade } from "./CadeadoDePrivacidade";

export type ItemDaLista = {
  // "discord", "steam" ou "gacha-<id>": é a mesma chave que a ordem guarda no banco
  chave: string;
  rotulo: string;
  publico: boolean;
  // Função do servidor que liga/desliga a conexão no perfil público
  acao: (publico: boolean) => Promise<{ ok: boolean }>;
};

function Linha({ item }: { item: ItemDaLista }) {
  const t = useTranslations("Conexoes");
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.chave });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex min-h-14 flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-white/[.07] bg-white/[.04] px-2 py-2 ${
        isDragging ? "relative z-10 shadow-suave ring-2 ring-primaria" : ""
      }`}
    >
      {/* Só a alça arrasta: assim rolar a página com o dedo não bagunça a ordem */}
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={t("ordemAlca", { nome: item.rotulo })}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-texto-suave focus-visible:ring-2 focus-visible:ring-primaria active:cursor-grabbing"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <circle cx="9" cy="6" r="1.6" />
          <circle cx="15" cy="6" r="1.6" />
          <circle cx="9" cy="12" r="1.6" />
          <circle cx="15" cy="12" r="1.6" />
          <circle cx="9" cy="18" r="1.6" />
          <circle cx="15" cy="18" r="1.6" />
        </svg>
      </button>

      <span className="min-w-0 flex-1 basis-40 text-sm font-bold">
        {item.rotulo}
      </span>

      <CadeadoDePrivacidade
        publico={item.publico}
        acao={item.acao}
        rotulo={item.rotulo}
      />
    </li>
  );
}

// Lista das conexões que a pessoa reordena arrastando (ou com o teclado).
// A ordem nova aparece na hora e é salva no servidor; se falhar, volta ao que era.
export function ListaDeConexoesOrdenavel({ itens }: { itens: ItemDaLista[] }) {
  const t = useTranslations("Conexoes");
  const [ordem, setOrdem] = useState(itens);
  const [, iniciar] = useTransition();

  const sensores = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function aoSoltar(evento: DragEndEvent) {
    const { active, over } = evento;
    if (!over || active.id === over.id) return;

    const de = ordem.findIndex((item) => item.chave === active.id);
    const para = ordem.findIndex((item) => item.chave === over.id);
    if (de < 0 || para < 0) return;

    const anterior = ordem;
    const nova = arrayMove(ordem, de, para);
    setOrdem(nova);

    iniciar(async () => {
      const resultado = await salvarOrdemDasConexoes(
        nova.map((item) => item.chave),
      );
      if (!resultado.ok) {
        setOrdem(anterior);
        toast.error(t("ordemErro"));
      }
    });
  }

  return (
    <DndContext
      // id fixo: evita diferença entre o HTML do servidor e o do navegador
      id="ordem-das-conexoes"
      sensors={sensores}
      collisionDetection={closestCenter}
      onDragEnd={aoSoltar}
      accessibility={{
        screenReaderInstructions: { draggable: t("ordemInstrucoes") },
      }}
    >
      <SortableContext
        items={ordem.map((item) => item.chave)}
        strategy={verticalListSortingStrategy}
      >
        <ul className="flex flex-col gap-2">
          {ordem.map((item) => (
            <Linha key={item.chave} item={item} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
