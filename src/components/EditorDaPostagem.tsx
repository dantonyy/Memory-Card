"use client";

import Image from "next/image";
import { useEffect, useImperativeHandle, useState } from "react";
import { useTranslations } from "next-intl";
import { Color } from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import {
  EditorContent,
  Mark,
  Node as NoDoTiptap,
  mergeAttributes,
  useEditor,
  useEditorState,
  type Editor,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { IconeParaEscolher } from "@/lib/acoes-icones";
import { CLASSE_DO_TAMANHO, CLASSES_DO_CORPO } from "@/lib/estilo-do-corpo";
import { sugerirIcones } from "@/lib/sugerir-icones";
import { SeletorDeCor } from "./SeletorDeCor";

type Pessoa = { id: string; name: string; arroba: string; username: string };

// O "@..." que está sendo digitado, logo antes do cursor
const DIGITANDO = /(^|\s)@([a-zA-Z0-9_.]{2,20})$/;

// Marca de tamanho: "pequeno" ou "grande" (o médio é o normal, sem marca)
const Tamanho = Mark.create({
  name: "tamanho",
  addAttributes() {
    return {
      valor: {
        default: null,
        parseHTML: (el: HTMLElement) => el.getAttribute("data-tamanho"),
        renderHTML: (attrs: { valor?: "pequeno" | "grande" | null }) =>
          attrs.valor
            ? { "data-tamanho": attrs.valor, class: CLASSE_DO_TAMANHO[attrs.valor] }
            : {},
      },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-tamanho]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

// Ícone do jogo no meio do texto (uma peça só: apaga-se de uma vez)
const Icone = NoDoTiptap.create({
  name: "icone",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      id: { default: null },
      name: { default: "" },
      imageUrl: { default: "" },
    };
  },
  parseHTML() {
    return [{ tag: "img[data-icone-id]" }];
  },
  renderHTML({ node }) {
    return [
      "img",
      {
        "data-icone-id": node.attrs.id,
        src: node.attrs.imageUrl,
        alt: node.attrs.name,
        title: node.attrs.name,
        class: "mx-0.5 inline-block h-12 w-12 rounded-lg object-contain align-middle",
      },
    ];
  },
});

// Só o que o servidor aceita guardar (veja src/lib/corpo-da-postagem.ts)
const EXTENSOES = [
  StarterKit.configure({
    heading: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    link: false,
  }),
  TextStyle,
  Color,
  Tamanho,
  Icone,
];

// Estado da barra enquanto o editor ainda não nasceu (o Tiptap devolve null)
const ESTADO_INICIAL = {
  vazio: true,
  negrito: false,
  italico: false,
  sublinhado: false,
  riscado: false,
  pequeno: false,
  grande: false,
  cor: "",
  lista: false,
  listaNumerada: false,
  citacao: false,
};

export type ControleDoEditor = {
  inserirIcone: (icone: IconeParaEscolher) => void;
  limpar: () => void;
};

function textoAntesDoCursor(editor: Editor): string {
  const { $from } = editor.state.selection;
  return $from.parent.textBetween(0, $from.parentOffset, undefined, " ");
}

// Ícones da barra (desenhados aqui para ficarem nítidos em qualquer tamanho)
const PROPS_ICONE = {
  viewBox: "0 0 20 20",
  fill: "currentColor",
  "aria-hidden": true,
  className: "h-5 w-5",
} as const;

function IconeLista() {
  return (
    <svg {...PROPS_ICONE}>
      <circle cx="3.5" cy="5" r="1.5" />
      <circle cx="3.5" cy="10" r="1.5" />
      <circle cx="3.5" cy="15" r="1.5" />
      <rect x="7" y="4" width="11" height="2" rx="1" />
      <rect x="7" y="9" width="11" height="2" rx="1" />
      <rect x="7" y="14" width="11" height="2" rx="1" />
    </svg>
  );
}

function IconeListaNumerada() {
  return (
    <svg {...PROPS_ICONE}>
      <text x="1" y="7" fontSize="6.5" fontWeight="700">
        1
      </text>
      <text x="1" y="12" fontSize="6.5" fontWeight="700">
        2
      </text>
      <text x="1" y="17" fontSize="6.5" fontWeight="700">
        3
      </text>
      <rect x="7" y="4" width="11" height="2" rx="1" />
      <rect x="7" y="9" width="11" height="2" rx="1" />
      <rect x="7" y="14" width="11" height="2" rx="1" />
    </svg>
  );
}

function IconeCitacao() {
  return (
    <svg {...PROPS_ICONE}>
      <rect x="2" y="3" width="2.5" height="14" rx="1.25" />
      <rect x="7" y="5" width="11" height="2" rx="1" />
      <rect x="7" y="9" width="8" height="2" rx="1" />
      <rect x="7" y="13" width="10" height="2" rx="1" />
    </svg>
  );
}

function BotaoDaBarra({
  ativo,
  rotulo,
  aoClicar,
  children,
}: {
  ativo: boolean;
  rotulo: string;
  aoClicar: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      aria-label={rotulo}
      title={rotulo}
      // Não tira o foco do texto ao clicar na barra
      onMouseDown={(e) => e.preventDefault()}
      onClick={aoClicar}
      className="flex h-11 min-w-11 items-center justify-center rounded-[9px] px-2 text-sm font-bold text-texto hover:bg-white/10 aria-pressed:bg-primaria/40 md:h-9 md:min-w-9"
    >
      {children}
    </button>
  );
}

// Editor visual das publicações: barra de formatação + texto, com sugestão de
// ícones e de @pessoas enquanto se digita
export function EditorDaPostagem({
  controle,
  icones,
  aoMudar,
  rotulo,
  placeholder,
}: {
  controle?: React.Ref<ControleDoEditor>;
  icones: IconeParaEscolher[];
  // Recebe o JSON do editor a cada mudança (o servidor confere de novo)
  aoMudar: (corpo: unknown) => void;
  rotulo: string;
  placeholder: string;
}) {
  const t = useTranslations("Comunidade");
  const [antes, setAntes] = useState("");
  const [resultado, setResultado] = useState<{
    termo: string;
    pessoas: Pessoa[];
  } | null>(null);

  const editor = useEditor({
    extensions: EXTENSOES,
    // Next renderiza no servidor primeiro: o editor só nasce no navegador
    immediatelyRender: false,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": rotulo,
        class: `${CLASSES_DO_CORPO} min-h-32 px-3 py-2 text-[15px] leading-relaxed outline-none`,
      },
    },
    onUpdate: ({ editor: ed }) => {
      aoMudar(ed.getJSON());
      setAntes(textoAntesDoCursor(ed));
    },
    onSelectionUpdate: ({ editor: ed }) => setAntes(textoAntesDoCursor(ed)),
  });

  const estadoDoEditor = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      vazio: e?.isEmpty ?? true,
      negrito: e?.isActive("bold") ?? false,
      italico: e?.isActive("italic") ?? false,
      sublinhado: e?.isActive("underline") ?? false,
      riscado: e?.isActive("strike") ?? false,
      pequeno: e?.isActive("tamanho", { valor: "pequeno" }) ?? false,
      grande: e?.isActive("tamanho", { valor: "grande" }) ?? false,
      cor: String(e?.getAttributes("textStyle").color ?? "").toUpperCase(),
      lista: e?.isActive("bulletList") ?? false,
      listaNumerada: e?.isActive("orderedList") ?? false,
      citacao: e?.isActive("blockquote") ?? false,
    }),
  });

  const estado = estadoDoEditor ?? ESTADO_INICIAL;

  useImperativeHandle(
    controle,
    () => ({
      inserirIcone(icone: IconeParaEscolher) {
        editor
          ?.chain()
          .focus()
          .insertContent([
            {
              type: "icone",
              attrs: { id: icone.id, name: icone.name, imageUrl: icone.imageUrl },
            },
            { type: "text", text: " " },
          ])
          .run();
      },
      limpar() {
        editor?.commands.clearContent(true);
      },
    }),
    [editor],
  );

  const termo = antes.match(DIGITANDO)?.[2] ?? "";

  useEffect(() => {
    if (!termo) return undefined;

    const controleDaBusca = new AbortController();
    const espera = setTimeout(async () => {
      try {
        const resposta = await fetch(`/api/busca?q=${encodeURIComponent(termo)}`, {
          signal: controleDaBusca.signal,
        });
        const dados = (await resposta.json()) as { pessoas: Pessoa[] };
        setResultado({ termo, pessoas: dados.pessoas });
      } catch {
        // Sem sugestões: dá para digitar o nome inteiro do mesmo jeito
      }
    }, 200);

    return () => {
      clearTimeout(espera);
      controleDaBusca.abort();
    };
  }, [termo]);

  const pessoas = termo && resultado?.termo === termo ? resultado.pessoas : [];
  // Só sugere ícone quando não está digitando uma menção
  const iconesSugeridos = termo ? [] : sugerirIcones(antes, icones);

  function escolherPessoa(pessoa: Pessoa) {
    if (!editor) return;
    const { from } = editor.state.selection;
    editor
      .chain()
      .focus()
      .deleteRange({ from: from - termo.length - 1, to: from })
      .insertContent(`@${pessoa.username} `)
      .run();
  }

  // O nome digitado fica; o ícone entra logo depois dele
  function escolherIcone(icone: IconeParaEscolher) {
    editor
      ?.chain()
      .focus()
      .insertContent([
        { type: "text", text: " " },
        {
          type: "icone",
          attrs: { id: icone.id, name: icone.name, imageUrl: icone.imageUrl },
        },
        { type: "text", text: " " },
      ])
      .run();
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-[14px] border border-luz bg-white/5 text-texto focus-within:border-primaria focus-within:ring-2 focus-within:ring-primaria/30">
        <div
          role="toolbar"
          aria-label={t("editorBarra")}
          className="relative flex flex-wrap items-center gap-1 border-b border-luz p-2"
        >
          <BotaoDaBarra
            ativo={estado.negrito}
            rotulo={t("editorNegrito")}
            aoClicar={() => editor?.chain().focus().toggleBold().run()}
          >
            <strong>B</strong>
          </BotaoDaBarra>
          <BotaoDaBarra
            ativo={estado.italico}
            rotulo={t("editorItalico")}
            aoClicar={() => editor?.chain().focus().toggleItalic().run()}
          >
            <em>I</em>
          </BotaoDaBarra>
          <BotaoDaBarra
            ativo={estado.sublinhado}
            rotulo={t("editorSublinhado")}
            aoClicar={() => editor?.chain().focus().toggleUnderline().run()}
          >
            <span className="underline">U</span>
          </BotaoDaBarra>
          <BotaoDaBarra
            ativo={estado.riscado}
            rotulo={t("editorRiscado")}
            aoClicar={() => editor?.chain().focus().toggleStrike().run()}
          >
            <span className="line-through">S</span>
          </BotaoDaBarra>

          <span aria-hidden="true" className="mx-1 h-6 w-px bg-white/15" />

          <BotaoDaBarra
            ativo={estado.pequeno}
            rotulo={t("editorPequeno")}
            aoClicar={() =>
              editor?.chain().focus().setMark("tamanho", { valor: "pequeno" }).run()
            }
          >
            <span className="text-xs">A</span>
          </BotaoDaBarra>
          <BotaoDaBarra
            ativo={!estado.pequeno && !estado.grande}
            rotulo={t("editorMedio")}
            aoClicar={() => editor?.chain().focus().unsetMark("tamanho").run()}
          >
            A
          </BotaoDaBarra>
          <BotaoDaBarra
            ativo={estado.grande}
            rotulo={t("editorGrande")}
            aoClicar={() =>
              editor?.chain().focus().setMark("tamanho", { valor: "grande" }).run()
            }
          >
            <span className="text-lg">A</span>
          </BotaoDaBarra>

          <span aria-hidden="true" className="mx-1 h-6 w-px bg-white/15" />

          <SeletorDeCor
            valor={estado.cor}
            // Sem focar o editor: o seletor continua em uso enquanto se arrasta
            aoEscolher={(cor) => editor?.chain().setColor(cor).run()}
            aoLimpar={() => editor?.chain().focus().unsetColor().run()}
          />

          <span aria-hidden="true" className="mx-1 h-6 w-px bg-white/15" />

          <BotaoDaBarra
            ativo={estado.lista}
            rotulo={t("editorLista")}
            aoClicar={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <IconeLista />
          </BotaoDaBarra>
          <BotaoDaBarra
            ativo={estado.listaNumerada}
            rotulo={t("editorListaNumerada")}
            aoClicar={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <IconeListaNumerada />
          </BotaoDaBarra>
          <BotaoDaBarra
            ativo={estado.citacao}
            rotulo={t("editorCitacao")}
            aoClicar={() => editor?.chain().focus().toggleBlockquote().run()}
          >
            <IconeCitacao />
          </BotaoDaBarra>
        </div>

        <div className="relative">
          {estado.vazio && (
            <span className="pointer-events-none absolute top-2 left-3 text-[15px] text-texto-suave">
              {placeholder}
            </span>
          )}
          <EditorContent editor={editor} />
        </div>
      </div>

      {iconesSugeridos.length > 0 && (
        <ul aria-label={t("iconesSugeridos")} className="flex flex-wrap gap-2">
          {iconesSugeridos.map((icone) => (
            <li key={icone.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => escolherIcone(icone)}
                className="flex min-h-14 items-center gap-2 vidro rounded-full border border-luz py-1 pr-4 pl-1 text-sm font-semibold"
              >
                <Image
                  src={icone.imageUrl}
                  alt=""
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-full object-contain"
                />
                {icone.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {pessoas.length > 0 && (
        <ul aria-label={t("sugestoes")} className="flex flex-wrap gap-2">
          {pessoas.map((pessoa) => (
            <li key={pessoa.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => escolherPessoa(pessoa)}
                className="vidro min-h-11 rounded-full border border-luz px-4 text-sm font-semibold"
              >
                {pessoa.name}{" "}
                <span className="text-texto-suave">@{pessoa.arroba}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
