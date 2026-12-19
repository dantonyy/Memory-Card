# Design do GAMEmora

Protótipos: https://claude.ai/artifact/PsJKNWpeGBsRjLGh5rZLVe (as telas da direção D
ficam no fim do canvas).

## Nome: GAMEmora (decidido em 2026-12-18)

O nome "Memory Card" foi abandonado. Só o que o usuário vê mudou: textos do site, e-mails e
documentação. Nomes técnicos continuam como estavam (repositório `Memory-Card`, pasta e banco
`memorycard`, projeto da Vercel e da Neon, endereço `memorycard-wheat.vercel.app`): trocá-los
mexe em callback do Discord, `BETTER_AUTH_URL` e no banco, e fica para depois, se valer a pena.
O logo novo (cartão-balão com "G") está em `src/components/Logo.tsx` (2026-12-18).

## Direção visual: Aurora (decidido em 2026-12-18)

Substitui a Fogueira. Fonte da verdade: o guia de marca "GAMEmora: guia de marca"
(versão 1.0, dezembro de 2026, no projeto do Claude). Resumo:

- Interface **escura, violeta e branca** (60% escuro, 25% violeta, 10% branco, 5% rosa).
  **Um botão rosa por área.** Âmbar só para nota e raridade lendária; vermelho só para erro.
- Fontes (provisórias, ainda não confirmadas): **Red Hat Display** Black Italic 900 nos
  títulos, nomes de jogo e números (classe `font-display`, sempre itálico), **Inter** no
  texto. Rótulo: classe `rotulo` (13 px, 700, maiúsculas, 0,14 em).
- Logo: `Logo` (símbolo, abaixo de 30 px perde a ponta do balão) e `NomeDaMarca`
  (GAME negrito + mora leve). Favicon: `src/app/icon.svg` (versão pequena). Ícone do app:
  `public/app-icon.svg`, `icon-192.png`, `icon-512.png` e `src/app/apple-icon.png`.
- Elementos: `canto-quebrado` (cartões grandes, `classeCartaoGrande`), `vidro` (painéis
  translúcidos; a navegação do celular usa), anel de nota (o `ChipNota` já segue as cores:
  dourado 9+, violeta 7 a 9, cinza abaixo), fundo com aurora, grade de pontos e estrelas.
- Temas: **Aurora** é o padrão e a identidade da marca; Fogueira, Noite violeta e Arcade
  calmo ficam como **opcionais** em Configurações > Personalização (decidido em
  2026-12-18). Aurora abre escura; o modo claro dela foi derivado por nós (o guia só
  define o escuro) e **está aprovado**.
- Celular primeiro (PWA), com layout próprio para telas largas (`md:`). Em telas muito
  largas o conteúdo fica centralizado, com no máximo 1400 px.
- Navegação: **em aberto** no guia (sem menu lateral nem abas Início/Explorar). Por ora
  continua a pílula no celular e o menu no topo no computador.
- As cores de cartão, cartão 2 e borda (`#15122B`, `#1E1A3F`, `#2E2A55`) não estão no guia:
  foram derivadas do fundo `#0A0916` e aprovadas em 2026-12-18.
- Texto sobre o violeta no escuro é `#0A0916` (4,7:1); branco daria 4,2:1. Aprovado.

## Sistema visual (regras para todo componente novo)

### Papel de cada cor

| Token         | Para que serve                                                        |
| ------------- | --------------------------------------------------------------------- |
| `acao`        | Rosa: ação principal. **No máximo um botão rosa por área.**           |
| `primaria`    | Violeta: identidade, seleção, item ativo e foco. Nunca em botão de ação. |
| `destaque`    | Violeta claro: links e detalhes.                                      |
| `amarelo`     | Só nota (9 ou mais) e raridade lendária.                              |
| `menta`       | Só sucesso e "Público".                                               |
| `perigo`      | Só erro e exclusão.                                                   |
| `cartao-2`    | Fundo de campos, etiquetas e botões secundários.                      |
| `borda`       | Contorno de cartões e campos.                                         |

Regra: além da primária, no máximo **uma** cor de destaque por tela.

### Formas (quatro raios, nada além)

- **Cartão** 18 px (`rounded-cartao`): cartões, painéis, janelas.
- **Controle** 12 px (`rounded-controle`): botões, campos, selects e botões de barras de
  ferramentas.
- **Etiqueta** pílula (`rounded-full`): só chips, tags, filtros e contadores.
- **Selo** 10 px (`rounded-selo`): avatares, miniaturas e o selo de nota.

Botão de ação é **controle**, não pílula.

### Espaçamento (escala 4 · 8 · 12 · 16 · 24 · 32)

- Dentro de um grupo: `gap-2` (8).
- Entre grupos de um formulário: `gap-4` (16).
- Entre seções da página: `gap-6` (24).
- Padding de cartão: `p-4` no celular e `md:p-5` (`classeCartao`, em `ui/estilos.ts`). Todo
  cartão tem `shadow-suave`.
- Altura de controle: `h-11` (44, alvo de toque). `h-9` (36) só em barras de ferramentas
  e só a partir de `md:`.

### Estados

- Desabilitado: fundo `cartao-2` e texto `texto-suave`. **Sem `opacity`**, que deixa o botão
  lavado.
- Foco visível em tudo que clica; contagem de caracteres perto do campo, não solta.

### Peças base

`Botao` (primário, secundário, fantasma; `classesDoBotao` para links), `Chip` (filtros e abas;
escolhido = pílula clara, nunca rosa), `Selecao` e as classes de `ui/estilos.ts`
(campo, cartão, etiqueta). Componente novo usa essas peças, sem `rounded-*` nem `h-*` soltos. Ordem de
migração: Compositor de publicações, Início, Jogos, Perfil, Biblioteca, Configurações.

## Paleta (Aurora)

| Token       | Claro (proposta) | Escuro    |
| ----------- | ---------------- | --------- |
| fundo       | `#F4F1FF`        | `#0A0916` |
| cartão      | `#FFFFFF`        | `#15122B` |
| cartão 2    | `#ECE7FF`        | `#1E1A3F` |
| borda       | `#D9D1F5`        | `#2E2A55` |
| texto       | `#1A1535`        | `#F4F1FF` |
| texto suave | `#5B5680`        | `#A9A4C8` |
| primária    | `#6D3FE0`        | `#8B5CF6` |
| ação (rosa) | `#E0187B`        | `#E0187B` |
| destaque    | `#6D3FE0`        | `#B79CFF` |
| amarelo     | `#FFC857`        | `#FFC857` |
| menta       | `#0F7A57`        | `#2FD3A0` |
| perigo      | `#C4263A`        | `#FF5A6E` |

Os valores reais ficam em `src/app/globals.css` (variáveis CSS). Este quadro é só referência.

> Mais abaixo, algumas seções ainda falam em Jersey 10, pixel art ou "direção D". É
> histórico: vira Aurora conforme cada página for migrada para o sistema acima.

## Navegação e topo

- **Menu (desktop, canvas Aurora):** barra de vidro **flutuante, vertical, fixa no meio da
  tela** (96 px de largura), no estilo do protótipo. Itens com ícone e rótulo de 11 px:
  Início, Jogos, Comunidade, Notícias, Biblioteca, Perfil; o ativo é uma pílula violeta com
  brilho. No pé: o botão rosa **Publicar** (abre o modal de nova publicação) e o avatar
  (menu do usuário). Sem logo, busca nem sino dentro dela.
  - **Fica fora da largura do site** (1400 px): em tela larga flutua na margem esquerda e o
    conteúdo não perde largura; só quando a margem é pequena o conteúdo ganha recuo.
  - O menu antigo (círculo com entalhe, escondível) foi aposentado.
  - **Celular:** pílula flutuante embaixo com 4 itens (Início, Jogos, Biblioteca, Perfil). O
    botão "Registrar jogo" saiu do topo e do menu: não faz sentido como ação global.
- **Topo:** logo (G + nome) no canto esquerdo; **busca e sino no canto direito**, em vidro. No
  celular o avatar entra ao lado do sino. A saudação ("Boa noite, Nome") fica na página
  Início. Idioma e tema ficam em Configurações > Aparência. O selo BETA foi para o item
  "Ajuda" do menu do usuário (Meu perfil, Configurações, Conexões, Ajuda, Sair).
- **Busca global:** resultados aparecem enquanto a pessoa digita (a partir de 2 letras, com
  espera de 250 ms). Dois grupos: **Jogos** (os 6 mais populares que combinam, com capa e
  ano) e **Páginas e configurações** (Início, Jogos, Biblioteca, Configurações, Tema e
  idioma, Conexões; ignora acentos e entende palavras-chave como "steam" e "tema").
  Teclado: setas escolhem, Enter abre (sem item escolhido, vai para `/jogos?q=...`), Esc
  fecha. A busca também acha **pessoas** (até 4, por nome ou @usuario). Discussões entram
  quando existirem. **É a única barra de busca do app**: a página Jogos não tem barra própria.
- **Avatar:** componente único `Avatar.tsx` (foto, ou a inicial se não houver), arredondado,
  usado no perfil, no menu do topo, nas listas de seguidores e na atividade de amigos. Ver
  "Bordas de avatar".

## Páginas

- **Início** (estrutura do canvas "Inicio", decidida em 2026-12-18; no celular tudo empilha):
  - **Faixa do topo:** carrossel de destaques (400 px) com o cartão lateral separado ao lado
    (o jogo da lista de desejos, "Novo na sua lista de desejos"). Os slides são o jogo que a
    pessoa está jogando (com o que falta nas conquistas), "Em alta · nº 1", mais jogados aqui
    e mais bem avaliados. O selo de cada destaque fica **em cima do nome do jogo**. Setas e
    bolinhas no centro; a pausa fica no canto (o carrossel anda sozinho).
  - **O que você tem jogado** (até 4 cartões largos, link "Ver tudo" para a Biblioteca).
    Clicar abre a página do jogo, com as discussões. Só jogos com status Jogando.
  - **Coluna da esquerda, seguindo o protótipo à risca:** Posts de quem você segue (fileira
    de cartões de vidro que rola para o lado, link "Abrir a Comunidade"), Novos jogos (fileira
    de capas com a data, abas **Lançamentos** e **Em breve**; as demais listas ficam em
    Jogos) e Banners no ar (um cartão por gacha, com a arte dos personagens esmaecida ao fundo,
    versão, dias restantes e zoom ao passar o mouse).
  - **Coluna da direita:** Suas horas (total, aviso de jogos sem horas, barras por gênero) e
    Atividade de amigos (lista compacta).
  - **Saíram do Início:** o feed com abas (Atividades, Comunidade, Avaliações, Notícias) e os
    cartões Novidades e Indicados. Os componentes antigos continuam no projeto, sem uso.
  - Tudo lê do banco (sem dados de exemplo), com estado vazio quando não há nada.
  - **Atividade de amigos:** lê o histórico (`Activity`) de quem a pessoa segue, só o que for
    público. **Suas horas:** soma só os jogos que têm horas; um jogo com 2 gêneros conta nos
    dois, então a % é a fatia entre os gêneros mais jogados.
  - **Pendente do protótipo:** botão "+" ao lado de "Ver o jogo" no destaque e as miniaturas
    no cabeçalho.
- **Jogos** (`/jogos`, feito): catálogo com grade de capas (24 por página, com paginação),
  só jogos com capa. Tudo fica na URL (link compartilhável, botão voltar funciona):
  - **Busca** pelo nome (`?q=`), feita **pela barra do topo** (sem barra própria na
    página). Com busca ativa aparece a etiqueta "Busca: zelda ✕" acima dos filtros; clicar
    nela limpa a busca e mantém filtros e ordem.
  - **Ordenação** (`?ordem=`): Mais populares (padrão, por número de avaliações), Melhor
    nota, Lançamentos recentes, Mais antigos, A–Z e Z–A. Em "Melhor nota" só entram jogos
    com 10 avaliações ou mais, e a tela avisa; "Lançamentos recentes" ignora datas futuras.
  - **Filtros** (um valor por vez, combináveis; valor inválido na URL é ignorado):
    - Gênero (`?genero=`): 23 gêneros do IGDB, com nomes traduzidos, em ordem alfabética.
    - Plataforma (`?plataforma=`): 38 plataformas principais (das 168 do banco), em grupos
      (PC e web, PlayStation, Xbox, Nintendo, Celular, Sega, Realidade virtual, Retrô).
    - Ano (`?ano=`): por década (Anos 2020 a 1980) ou por ano (do atual até 1980).
    - Nota mínima (`?nota=`): 90, 80, 70 ou 60 ou mais (exige 10 avaliações).
    - Duração (`?duracao=`): Curto (até 5 h), Médio (5 a 20 h) ou Longo (mais de 20 h),
      pelo tempo "normal" para zerar do IGDB; só aparecem jogos com esse dado.
  - Trocar um filtro, a busca ou a ordem volta para a página 1.
- **Página do jogo** (feito): dados do IGDB e o cartão **"Na sua biblioteca"**:
  - **Status** em 6 botões (ver "Status da biblioteca" abaixo).
  - **Nota em estrelas**, de 0,5 a 5, com meias estrelas (cada metade da estrela é um
    clique; clicar na nota atual limpa). Só aparece depois que o jogo tem um status.
  - **Horas jogadas**: campo (aceita `12,5` ou `12.5`), caixa "É uma estimativa" e botão
    Salvar. Quando o valor veio da Steam aparece "Importado da Steam"; ao editar, passa a
    ser manual.
  - Quem não está logado vê um convite para entrar.
  - O fórum do jogo entra na fase da comunidade.
- **Biblioteca** (`/biblioteca`, feito): filtros por status com a contagem de cada um (só os
  que têm jogos) e um ponto colorido; 7 ordenações (horas, A–Z, Z–A, mudou de status
  recentemente, lançamento, nota geral; padrão: mais horas primeiro); grade de capas. Cada
  cartão mostra o **selo de status colorido, clicável** (toque abre a lista de status do
  navegador e muda na hora), as horas e a **sua nota** (`★ 4,5`). Estado vazio com atalho
  para a página de Conexões. Hoje não tem paginação (renderiza tudo).
- **Conexões** (`/conexoes`, feito): separa os três tipos de ligação.
  - Identidade e dados: **Steam** (vincular, trocar conta, ver perfil, **importar a
    biblioteca**, desvincular) e **Discord** (vincular e desvincular; não deixa desvincular
    a única forma de entrar na conta).
  - Destinos de compartilhamento (Instagram etc.): não precisam de conexão (ver Decidido).
- **Perfil** (`/u/[usuario]`, feito, redesenhado em 2026-12-10): ver a seção "Perfil" abaixo.
- **Configurações, Entrar, Criar conta:** funcionam, com o visual novo só nas cores e fontes.

## Perfil (`/u/[usuario]`)

Cabeçalho, vitrine e três abas. Tudo na direção visual atual do app (cartões arredondados,
cores do tema).

- **Cabeçalho:** foto grande (com a borda escolhida), nome, @usuario, "Membro desde",
  seguidores e seguindo, botão Editar perfil (ou Seguir, para visitantes) e o **Sobre mim**
  (até 160 caracteres). Abaixo, uma linha de quadradinhos: os **3 números da biblioteca**
  (jogos, zerados, horas) seguidos dos **Destaques** fixados e do botão **+**.
- **Conexões (à direita do cabeçalho):** cada uma em duas linhas (nome pequeno da plataforma
  em maiúsculas e, embaixo, o usuário ou UID). Aparecem no perfil **até a pessoa desligar**
  (a opção de esconder cada uma fica em Conexões). Limite de 5 e link "Ver todas". O nome
  do Discord é guardado em `User.discordUsername`, com botão para atualizar.
- **Vitrine (aba Visão geral):** bloco em destaque **"Jogo do momento"**, escolhido à mão
  (é só um destaque visual, não muda o status da biblioteca), com capa desfocada ao fundo e
  borda violeta; embaixo, a grade de **jogos favoritos**.
- **Abas** (`?aba=`): Visão geral (padrão), Biblioteca (`?aba=biblioteca`) e Estatísticas
  (`?aba=estatisticas`). Links antigos `?status=` abrem a Biblioteca. Trocar de aba não
  rola a página (`scroll={false}`).
- **Estatísticas (master-detail):** lista de jogos à esquerda (no celular, no topo) e o
  painel do jogo escolhido ao lado (`?aba=estatisticas&jogo=genshin`). **Cada pessoa escolhe
  quais jogos aparecem** no botão "+ Adicionar jogos": só entram jogos que ela já conectou.
  A escolha fica na tabela `perfil_estatisticas` (`userId`, `jogo`, `posicao`). Jogos sem
  painel pronto (Honkai: Star Rail e Zenless Zone Zero) mostram "Estatísticas em breve".
  - **Painel do Genshin:** "Sua sorte em Genshin Impact" (só o dono vê), cartão-resumo
    (pity atual dos três banners, último 5★ e 50/50 ganhos, perdidos e taxa) e, abaixo, o
    **Histórico detalhado** num bloco recolhível. A página completa
    `/u/<usuario>/gacha/genshin` continua existindo e mostra os mesmos detalhes.
  - **"Sua sorte"** = média de desejos por 5★ no banner de personagem e média de desejos
    até vir um personagem **em destaque**, contando os 50/50 perdidos no caminho. O contador
    em andamento (pity atual) fica de fora, porque ainda não terminou.
- **Cadeado público/privado:** todo controle de visibilidade usa o mesmo componente
  (`CadeadoDePrivacidade`): **verde "Público"** com cadeado aberto ou **vermelho "Privado"**
  com cadeado fechado, sempre com texto, e um ícone de troca mostrando que dá para clicar.
  Usado no histórico do Genshin, na visibilidade das conexões e nos Destaques.
- **Destaques:** cards fixáveis na linha de números do cabeçalho, escolhidos no **+** (janela
  com a lista, cadeado e Fixar/Remover de cada um). Hoje há três: **pity do banner de
  personagem** (ex.: 24/90), **taxa de vitória no 50/50** e **desejos por 5★** (a média de
  "Sua sorte"). Tabela `perfil_destaques` (`userId`, `tipo`, `posicao`, `publico`).
  - Nascem **públicos**.
  - **Regra de segurança:** um card de Genshin só aparece para visitantes se o card for
    público **e** o histórico de Genshin também for público. O dono sempre vê tudo; um
    cadeadinho vermelho no canto do quadradinho avisa quando o card está escondido.
  - Tipos novos entram em `src/lib/destaques.ts`, sem migration (o tipo é texto no banco).

## Bordas de avatar

- A pessoa escolhe em **Configurações > Borda da foto**; vale em todo lugar onde a foto
  aparece, porque tudo usa o componente `Avatar`. Salva na hora.
- Seis bordas: violeta, ciano, ouro, duplo, neon (pulsa) e arco-íris (muda de cor). Mais a
  opção "Sem borda". Quem pede "reduzir movimento" vê as animadas paradas.
- Implementação: o banco guarda só a **chave** (`User.bordaDoAvatar`), validada contra a
  lista fixa em `src/lib/bordas-de-avatar.ts`; o visual é CSS com `box-shadow`
  (`.borda-avatar-*` em `globals.css`), que acompanha o arredondamento da foto. Borda nova
  entra na lista e no CSS, sem migration.
- A ideia de bordas mais elaboradas (formas e molduras, talvez desbloqueáveis) ficou para
  depois.

## Capa do perfil

- A capa é o **fundo da página inteira** do perfil (a janela toda, de ponta a ponta, desde
  a barra do topo, atrás do menu lateral e dos cartões), e **não** uma faixa dentro do
  cartão do perfil nem limitada à coluna central. Fica parada ao rolar.
- A pessoa escolhe em **Configurações > Capa do perfil**; salva na hora. Três fontes:
  - **Gradiente** pronto (aurora, pôr do sol, oceano, neon, floresta, noite). Aurora é o
    padrão de quem não escolheu nada.
  - **Arte oficial do jogo** (imagem larga ou print do IGDB), mostrada nítida.
  - **Capa vertical do jogo**, aberta e desfocada (alternativa quando o jogo não tem arte).
- Só se escolhe entre jogos da **própria biblioteca**. As artes não ficam no banco: são
  buscadas no IGDB na hora da escolha (ação `buscarArtesDoJogo`), sem reimportar o catálogo.
- Formato do campo `User.capa` (texto, validado em `src/lib/capa-do-perfil.ts`):
  `grad:<chave>`, `arte:<id da imagem no IGDB>` ou `jogo:<id do jogo>`. Vazio = padrão.
- Implementação: `CapaDoPerfil` (servidor) lê a capa e entrega para `FundoDaPagina`
  (cliente), que desenha a camada `fixed` direto no `<body>` (portal). Não pode ficar
  dentro da página porque a animação de troca de página (`ViewTransition`) prende
  elementos `fixed` dentro da coluna. Opacidade 55% mais um degradê para a cor do fundo,
  para os cartões continuarem legíveis.

## Avisos e feedback (regra geral)

**Princípio:** o app sempre diz ao usuário o que aconteceu e o que está acontecendo. Nenhuma ação termina em silêncio.

- **Avisos (toasts)** com a biblioteca **Sonner**, no topo da tela (`src/components/Avisos.tsx`, montado no layout). Em qualquer componente cliente: `toast.success(...)`, `toast.error(...)`.
- **Ações que demoram** (importar, vincular, salvar, desvincular): botão desabilitado com texto "Salvando...", "Importando...", "Conectando..." **e** um aviso `toast.loading(...)` que vira sucesso ou erro com o mesmo `id`.
- **Erros** sempre com o motivo em linguagem simples e, quando fizer sentido, o que fazer em seguida. Duração maior (8 a 10 s).
- **Volta de serviços externos** (Steam, Discord): o resultado vem na URL e é mostrado como aviso; depois a URL é limpa (`AvisoDoResultado`).
- **Confirmações** (ex.: "Tem certeza?") continuam inline ou em `<dialog>` nativo, não em aviso.
- **Bloqueio obrigatório**: quem não tem `@usuario` (ex.: entrou pelo Discord) vê um modal que impede usar o site até escolher (`ExigirNomeDeUsuario`). Ao salvar, mostra um painel de sucesso por ~1,5 s e leva ao perfil novo.
- **Texto sempre nas mensagens** (`messages/pt-BR.json` e `en.json`), nunca fixo no componente.

## Foto do perfil

- Em Configurações > Perfil: **Escolher/Trocar foto** e **Remover foto** (com confirmação).
  A foto aparece em todo lugar pelo componente `Avatar`.
- Formatos JPG, PNG e WebP, até **2 MB**. O navegador confere tipo e tamanho na hora, e o
  servidor confere de novo pelos primeiros bytes do arquivo (não confia no tipo informado).
- O arquivo vai para o **Vercel Blob** (armazenamento público `avatares`, plano Hobby:
  1 GB) pela rota `POST /api/perfil/foto`; o link é salvo em `User.image`. Trocar ou
  remover apaga o arquivo antigo do Blob; a foto do Discord (link externo) nunca é apagada.
- Remover deixa o perfil com a inicial do nome (a foto do Discord não volta sozinha).
- A foto é **pública** (qualquer pessoa com o link vê), e isso está dito na tela.
- Trocar de serviço depois (ex.: Cloudflare R2) é simples: o banco só guarda o link, então
  basta copiar os arquivos e atualizar os links.

## Configurações

- Menu lateral em seções, como as guias de Estatísticas (no celular vira uma faixa que
  rola para o lado). A seção aberta fica na URL:
  `?secao=perfil|conta|privacidade|personalizacao` (links antigos `geral`, `avatar` e `capa`
  caem em Perfil).
- **Perfil**: dados do perfil (nome, usuário, "sobre mim"), foto, borda do avatar e capa do
  perfil.
- **Conta e segurança**: e-mail (só leitura por enquanto) e senha (criar ou trocar).
- **Privacidade**: perfil público ou privado, atividade, biblioteca, pedidos para seguir e
  lista de seguidores (ver "Perfil privado e seguidores").
- **Personalização**: cor do site, tema claro/escuro e idioma.
- Cada subseção tem um título grande (`text-2xl`) e textos de ajuda em `text-sm`; o nome da
  seção aberta já aparece destacado no menu, então o `h2` dela fica só para leitores de tela.

## Perfil privado e seguidores

- **Tudo nasce público**, absolutamente tudo (`User.profilePublic` padrão verdadeiro). Só
  se a pessoa quiser é que ela privatiza partes (atividade, biblioteca, conexões, histórico
  do gacha, Destaques) ou o perfil inteiro, em Configurações > Privacidade.
- **Perfil privado**: quem não segue (e não foi aceito) vê só o **cabeçalho** (foto, nome,
  @usuário, Sobre mim e números de seguidores, sem link) e um cartão com cadeado no lugar das
  abas. Ficam escondidos: vitrine, biblioteca, estatísticas, Destaques, conexões, listas de
  seguidores/seguindo e a página de estatísticas do gacha (404). O dono sempre vê tudo.
- **Seguir um perfil privado é um pedido**: o botão vira "Pedir para seguir" e depois "Pedido
  enviado" (clicar de novo cancela). O dono aceita ou recusa em Configurações > Privacidade.
  Quem já seguia antes continua seguindo.
- `Follow.status`: `PENDING` (pedido) ou `ACCEPTED` (segue). Só `ACCEPTED` conta nos números,
  nas listas e no feed de atividade. O evento "X seguiu Y" só nasce quando o seguimento vale
  (na hora, no perfil público; ao aceitar, no privado).
- **Remover seguidor**: em Configurações > Privacidade, com confirmação. A pessoa não é
  avisada; com o perfil privado, para voltar ela precisa pedir de novo.
- **Selo de amizade** nas listas e ao lado do botão de seguir: "Amigos" (nos seguimos, com
  um coração) ou "Segue você" (ela me segue e eu ainda não sigo de volta). Não existe aviso
  de "não segue você". A comparação é sempre entre quem está olhando e a pessoa.

## Cor do site

- 5 cores de destaque (violeta padrão, ciano, verde, rosa e laranja) em
  `src/lib/cores-do-site.ts`. Só trocam as cores primárias; o resto do tema não muda.
- Valem para o modo claro e o escuro (regras `[data-cor="..."]` em `globals.css`, com tons
  que mantêm o texto branco legível).
- Salvas na conta (`User.corDoSite`) e no navegador; um script no `<head>` aplica antes da
  página aparecer. As cores são provisórias: ajustar quando a identidade visual for definida.

## Logos dos serviços

- Logos oficiais em `public/logos/<servico>/` (Discord: SVG; Steam: PNG preto e branco).
  Usar sempre o componente `IconeDoServico` (troca sozinho entre tema claro e escuro;
  `branco` para botões coloridos). Novos serviços: baixar o kit oficial de marca.

## Conexões

- Página larga (até `max-w-4xl`) com margens responsivas: Steam e Discord lado a lado no
  desktop, uma coluna no celular.
- Cada conta de jogo (gacha) mostra o ícone do jogo ao lado do nome (`IconeDoJogo`: capa do
  jogo no catálogo; sem capa, a sigla colorida de reserva). Nada de logos oficiais de jogos.

## Estatísticas do site

- A tela inicial termina com "O GAMEmora em números": usuários, ativos na semana, jogos
  nas bibliotecas, jogos zerados, horas jogadas e notas dadas (6 cartões; 2 colunas no
  celular, 3 no tablet, 6 no desktop). Só totais do site inteiro, nunca dados de uma pessoa.
  Os números ficam em cache por alguns minutos (`'use cache'`).
- **Usuário ativo** = abriu o site (logado) no período. O campo `User.lastSeenAt` é
  atualizado no máximo 1 vez por hora (`marcarPresenca`).
- **Foto diária** (`SiteStatDaily`, uma linha por dia, só totais) para acompanhar o
  crescimento. É gravada quando alguém logado abre o site e refeita se tiver mais de 3 h;
  não há tarefa agendada.
- Sem IP, sem cookie e sem rastreio individual. Acessos e dispositivos ficam para o Vercel
  Web Analytics (sem cookies), e o painel interno só do dono é um passo futuro.

## Status da biblioteca (selos)

Cada status tem a sua cara, só com cores do tema:

| Status      | Selo                                      |
| ----------- | ----------------------------------------- |
| Jogando     | menta, com anel branco (o mais chamativo) |
| Pausado     | amarelo                                   |
| Quero jogar | primária                                  |
| Zerado      | cartão                                    |
| Abandonado  | destaque (rosa)                           |
| Na estante  | cartão 2, texto suave (o mais discreto)   |

## E-mails e recuperação de senha

- Serviço: **Resend**, em `src/lib/email.ts` (`enviarEmail`). Os textos dos e-mails ficam nas
  mensagens (`Email.*`), montados em `src/lib/emails-do-app.ts` com `createTranslator`, no
  idioma da pessoa.
- **Modo de teste:** sem domínio verificado o Resend só envia de `onboarding@resend.dev` e só
  entrega ao e-mail da própria conta (`EMAIL_DE_TESTE`). O app sai do modo de teste sozinho
  quando `EMAIL_REMETENTE` não termina em `@resend.dev`.
- Fluxo de **esqueci minha senha**: link em Entrar > página `/esqueci-senha` (só pede o
  e-mail; a resposta é sempre a mesma, exista a conta ou não) > e-mail com o link > página
  `/redefinir-senha` (senha nova com no mínimo 8 caracteres). O envio é disparado sem
  esperar (`void enviarEmail`), para o tempo de resposta não revelar se o e-mail existe.
- Faltam: verificação de e-mail e troca de e-mail (ver `pendencias.md`).

## Honkai: Star Rail

- **Importação:** mesmo fluxo do Genshin (comando de uso único no PowerShell, link lido no
  computador da pessoa, servidor busca o histórico). O script acha a pasta do jogo pelo
  `Player.log` (`AppData\LocalLow\Cognosphere\Star Rail`), lê o arquivo `data_2` do cache
  web e pega o último link `getGachaLog`. O arquivo fica **travado com o jogo aberto**: é
  preciso fechar o jogo antes. O servidor só consulta um endereço fixo da HoYoverse e
  confere região e jogo do link (`hkrpg_global`, região `prod_official_*`).
- **Banners** (`gacha_type`): 1 padrão, 2 iniciante, 11 personagem, 12 cone de luz. As
  colaborações (21 e 22) ainda não entram.
- **Pity (regras confirmadas em fontes):** personagem 90 (50/50), cone de luz 80 (75/25),
  padrão 90, iniciante 50; 4★ garantido a cada 10 em todos; o pity de cada tipo de banner
  conta separado e passa de um banner para o próximo do mesmo tipo.
- **Decisão (2026-12-11): o HSR mostra só pity, sem 50/50.** Desde a versão 3.2 o
  "Celestial Invitation" deixa escolher 7 personagens (padrão ou limitados) que podem sair ao
  perder o 50/50, então não dá mais para saber "ganhou ou perdeu" pela lista padrão. Com o
  catálogo padrão vazio o 5★ fica "indeterminado" em vez de chutar. O caminho certo é um
  catálogo de banners com o destaque de cada um (pendência).
- **Telas:** o mesmo cartão do perfil e a mesma página de histórico do Genshin, com ajustes:
  "banner de cone de luz", eidolons (E1 a E6) e sobreposições (S2 a S5) no lugar de
  constelações e refinamentos, sem blocos de 50/50. Rota `/u/<usuario>/gacha/hsr`.
- **Ícones:** da Enka (`/ui/hsr/SpriteOutput/AvatarRoundIcon/Avatar/<id>.png` e
  `LightConeFigures/<id>.png`), guardados só como caminho no catálogo.

## Arknights: Endfield

- Só **cartão manual** (UID, servidor, apelido, nível). **Decisão:** não haverá importação de
  desejos pelo site. O jogo, desde a versão 1.1, não escreve mais o link do histórico no log
  (`HGWebview.log`), e o único caminho que sobra usa o token da conta da Gryphline/SKPORT,
  que é uma credencial mestra. O site **nunca pede nem guarda** esse token.
- O histórico do jogo continua guardado no servidor da Gryphline (desinstalar o jogo não
  apaga); só não conseguimos lê-lo com segurança.

## Janela de andamento da importação

- Ao gerar o comando, o importador abre um `<dialog>` nativo com três etapas. Esperando: ícone
  girando, comando, botão copiar e cancelar. Importando: contador grande de desejos e o aviso
  "Não feche esta página"; Esc e botões ficam bloqueados nesse trecho. Fim: resultado e, se
  falhou, "Gerar novo comando".
- Motivo: a mensagem de espera e o contador eram discretos demais e a tela parecia travada.

## Adaptação das telas ao Aurora (2026-12-18)

Todas as telas foram migradas da Fogueira para o Aurora, uma por vez, seguindo o canvas
"GAMEmora: direção visual". Padrões usados em qualquer tela nova:

- **Cartão de vidro:** `vidro rounded-[20px] border border-luz p-4 md:p-5`. Linhas dentro de
  cartão: `rounded-2xl border border-white/[.07] bg-white/[.04]`. Item escolhido:
  `border-primaria-clara/70 bg-primaria/15`.
- **Título de página:** `font-display text-4xl leading-[1.05] tracking-tight md:text-[40px]`
  com subtítulo `text-sm text-texto-suave`. Título de seção: `font-display text-xl`.
  Rótulo pequeno: `text-[11px] font-bold tracking-[.14em] uppercase text-texto-suave`.
- **Botões** sempre por `Botao` ou `classesDoBotao` (`primario` rosa, `secundario`, `fantasma`;
  tamanho `normal` ou `compacto`). **Campos** por `classeCampo` (`ui/estilos`). Nada de
  `rounded-full bg-primaria` solto.
- **Chips e abas:** ativo `bg-texto text-fundo`; inativo `vidro border border-luz
  text-texto-suave`; altura `h-11` no celular e `md:h-9`.
- **Janelas (`<dialog>`):** `rounded-[24px] border border-luz bg-fundo/90 backdrop-blur-2xl
  backdrop:bg-black/60`. **Menus e popovers:** `rounded-2xl border border-luz bg-fundo/95
  backdrop-blur-2xl`.
- **Interruptor:** 46×26, ligado com degradê violeta, desligado `bg-white/[.14]`.
- **Avisos (toast):** fundo `#1B1832`; sucesso com borda verde-água, erro com borda vermelha,
  informação com borda violeta.
- **Erro** é sempre `text-perigo`. `text-destaque` e `text-rose-*` foram aposentados.
- Rosa só na ação principal da área; violeta é identidade e seleção; âmbar só nota.

Telas migradas: Início, Jogos, Jogo, Perfil (com Gacha), Biblioteca, Configurações (inclui
Conexões), Registrar, Tema (gênero e plataforma), Entrar, Criar conta, Esqueci e Redefinir
senha, Admin (abas em `AbasDoAdmin`, cabeçalho em `CabecalhoDoAdmin`), Moderação
(`CabecalhoDaModeracao`), Fale conosco, janelas e estados vazios, e as páginas **404**
(`not-found.tsx`) e **erro** (`error.tsx`) do idioma. URL desconhecida cai em
`[...rest]/page.tsx`, que chama `notFound()`.

Ficou de fora, de propósito, para uma próxima rodada: botão "+" do herói no Início, botões
Entrar/Criar conta na lateral do visitante, gaveta de Filtros no celular, Configurações
"Sessões" e "Zona de risco", mais interruptores de Privacidade, "Respondendo a" no detalhe
da postagem, status em linha no Registrar e o carrossel da página de Tema.

Arquivos antigos sem uso (podem ser apagados): `LinkDoTopo`, `MenuLateral`, `BuscaDaBarra`,
`NovidadesNoInicio`, `Indicados`, `AtividadeDeAmigos`, `ListaDaBiblioteca` e a página
`/u/[usuario]/gacha/[jogo]`.

## Temas futuros

O visual é feito de variáveis (cores, raio dos cantos, espessura do pixel, fonte dos
títulos). Um tema novo é um conjunto de valores para essas variáveis (atributo
`data-tema` no `<html>`, ao lado do `data-theme` claro/escuro). Ver `convencoes.md`.

## A decidir

- Quem aparece no fórum de um jogo sem login (leitura aberta, mas e o perfil dos autores?).
- O feed do Início também deve incluir posts dos jogos da biblioteca da pessoa, além dos
  de quem ela segue?
- Esconder só certos tipos de atividade (hoje a atividade é tudo ou nada, e o campo
  `isPublic` por evento já existe).
- Mudar a nota várias vezes seguidas gera vários eventos de atividade ou um só?

## Decidido

- Login do MVP: e-mail e senha, nome de usuário e Discord (Google e X depois; Google só como
  opção de entrada).
- Preferências de idioma e tema acompanham a conta (salvas no banco).
- O app é social (seguir, feed, comunidade por jogo), não um diário pessoal. Equilibrado,
  com a identidade (perfil e histórico) no centro.
- **Nota em estrelas, de 0,5 a 5, com meias estrelas** (decidido em 2026-12-04, no lugar de
  "0 a 10"). No banco continua o campo `rating` de 0 a 100: cada estrela vale 20 e cada meia
  estrela, 10.
- **Status da biblioteca (6):** Quero jogar, Jogando, Pausado, Zerado, Abandonado e
  **Na estante** (tem o jogo, ainda sem classificação; é o padrão de tudo o que vem da
  importação da Steam). "Rejogando" é a contagem de vezes que zerou (e novas datas), não um
  status.
- Horas jogadas são opcionais, com origem (manual, Steam) e marca de estimativa. A
  importação da Steam nunca sobrescreve horas digitadas à mão.
- Seguir é de mão única, sem aprovação.
- Fórum por jogo, "meio a meio": leitura aberta; Ajuda e dúvidas aberta a qualquer pessoa
  logada; as outras categorias exigem o jogo na biblioteca. Selo para quem tem o jogo.
- Feed do Início: faixa de posts de quem a pessoa segue, em destaque.
- Atividade de amigos mostra qualquer atividade pública (adicionou jogo, mudou status,
  avaliou, seguiu alguém; depois, posts). É um histórico de eventos (tabela `Activity`),
  separado do estado atual da biblioteca (`LibraryEntry`). **Importações não geram
  atividade** (um import traria centenas de eventos de uma vez).
- O banner "Em alta" deixa de ser um jogo só: vira um carrossel com vários banners.
- **Biblioteca e Jogos são páginas separadas** (não abas da mesma página). O menu lembra de
  onde a pessoa veio ao abrir um jogo.
- **Instagram não precisa de conexão para compartilhar** (gera a imagem e usa o
  compartilhar do celular ou o download). O "@instagram" do perfil é só um link, sem
  verificação. Battle.net e Riot ficam para depois, como conexões de nicho.
- "Entrar com a Steam" fica para depois, e só para contas já vinculadas.
- **URL do perfil: `/u/<usuario>`** (em minúsculas).
- **Perfil em três abas** (Visão geral, Biblioteca, Estatísticas), com a aba na URL.
- **Estatísticas por jogo escolhido pela pessoa**, só com jogos que ela conectou.
- **Privacidade com um cadeado só**, verde (público) e vermelho (privado), em todo o app.
- **Destaques nascem públicos**, mas card de Genshin exige também o histórico público.
- **"Jogo do momento" é manual** e só dá destaque visual (não mexe no status).
- **Conexões visíveis no perfil até a pessoa desligar**; limite de 5 e "Ver todas".
- **Borda do avatar** escolhida em Configurações, em lista fixa no código.
- **Menu lateral escondível** no desktop; a escolha fica no navegador.
- **Uma busca só**: a barra do topo; o catálogo mostra o termo atual numa etiqueta.
- **Tudo nasce público**; privar é escolha da pessoa, por parte ou pelo perfil inteiro.
- **Perfil privado deixa só o cabeçalho visível**; seguir vira pedido com aprovação, e existe
  "remover seguidor".
- **Selo de amizade discreto** ("Amigos" quando se seguem, "Segue você" quando só ela segue).
- **Configurações em 4 seções**: Perfil, Conta e segurança, Privacidade e Personalização.
- **Foto do perfil no Vercel Blob**, com envio pelo próprio site (JPG, PNG ou WebP, até 2 MB).
- **E-mail pelo Resend, em modo de teste** até haver domínio próprio; recuperar senha por
  e-mail já funciona.
- **Arknights: Endfield só com cartão manual**; o site nunca pede o token da conta do jogo.
- **HSR com só pity** (sem 50/50) enquanto não houver catálogo de banners com o destaque de
  cada um.
- **Gacha nasce público** como o resto do site (`historyPublic` padrão verdadeiro); só fica
  privado se a pessoa mudar nas configurações (decidido em 2026-12-12).
- **Estatísticas do site:** números públicos agregados na tela inicial e foto diária no
  banco; acessos e dispositivos pelo Vercel Web Analytics (sem cookies); sem tarefa
  agendada por enquanto.
