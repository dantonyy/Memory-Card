# Pendências do GAMEmora

Última revisão: 2026-12-12.

Lista viva do que falta fazer, do que foi adiado de propósito e do que precisa ser
verificado. O que foi concluído sai daqui e fica registrado em `visao.md` (decisões) e
`design.md` (telas).

## Próxima sessão (começar por aqui)

1. **Conquistas e badges no perfil.** Pensar o sistema: quais conquistas existem, regras de
   cada uma, onde guardar (tabela de conquistas e de quem ganhou o quê) e como mostrar. Os
   badges **substituem os 3 quadros** do cabeçalho do perfil (jogos na biblioteca, zerados e
   horas jogadas). Esses 3 números ficam **empilhados ao lado das Conexões**, na parte de
   dentro do cartão, em formato mais horizontal. Hoje os quadros ficam abaixo da bio, à
   esquerda (`CabecalhoDoPerfil.tsx`)
2. **Identidade visual (urgente).** Definir logo, nome, paleta e fontes. Depois: ajustar as
   5 cores do site (ponto 4 da lista pós-Vercel) para remeterem à identidade, e atualizar
   `design.md` e as instruções do Claude Project (ainda falam na direção A; o nome GAMEmora já está certo)
3. **Estatísticas do site:** os números públicos da tela inicial e a foto diária já estão
   feitos (ver a seção "Estatísticas e crescimento do site" abaixo). Falta o painel interno
   com o gráfico de crescimento e as métricas de acessos e dispositivos (Vercel Web
   Analytics, só funciona online)
4. **Publicar:** aplicar na Neon as migrations `estatisticas_do_site` e
   `gacha_publico_por_padrao` **antes** do `git push origin main:producao` (ver `deploy.md`)

## Estatísticas e crescimento do site

Ideia (2026-12-12): mostrar números do site na tela inicial e **guardar o histórico** para
acompanhar o crescimento da plataforma. Duas camadas, com públicos diferentes:

### 1. Números públicos (tela inicial)

Só totais agregados, nunca dados de uma pessoa. Candidatos:

- Usuários cadastrados e **ativos** (proposta: ativo = abriu o site nos últimos 7 dias; mostrar
  também os dos últimos 30)
- Jogos no catálogo e jogos adicionados em bibliotecas
- Horas jogadas somadas de todos e quantidade de jogos zerados
- Avaliações (notas) dadas
- Contas de jogos conectadas (Steam, Discord, gacha) e quantidade de pulls importados
- Jogo mais adicionado e mais bem avaliado da semana
- Novos usuários na semana ("crescendo +N")

### 2. Métricas internas (só para o dono)

Tela restrita (ex.: `/admin/estatisticas`), liberada só para a sua conta. Candidatos:

- **Acessos:** visitas e páginas vistas por dia, páginas mais visitadas, de onde vieram
  (link direto, Discord, Google, Instagram...)
- **Dispositivos:** celular x computador x tablet, sistema (Windows, Android, iOS, macOS),
  navegador, idioma e país (aproximado)
- **PWA:** quantos usam o app instalado (modo `standalone`) x navegador
- **Uso:** cadastros por dia e por método (e-mail, Discord), retenção (voltaram em 7 e 30
  dias), horário de pico, recursos mais usados (Estatísticas, Biblioteca, Steam)
- **Saúde:** erros de importação e falhas de login

### Como guardar (proposta)

- **Acessos e dispositivos:** usar o **Vercel Web Analytics** (não usa cookies, não guarda
  IP, já mostra dispositivos, navegadores, países, origens e páginas). Evita montar e manter
  isso à mão e evita aviso de cookies
- **Crescimento:** tabela própria de **fotos diárias** (ex.: `SiteStatDaily`: data, usuários,
  novos, ativos 1/7/30 dias, entradas de biblioteca, horas, notas, contas conectadas), gerada
  uma vez por dia. Assim o histórico fica no nosso banco, não depende do plano da Vercel
- **Usuário ativo:** campo `lastSeenAt` no usuário, atualizado no máximo 1 vez por hora
- **Dispositivo por usuário (opcional):** contadores agregados por dia (sem guardar IP nem o
  texto completo do navegador), só se o Web Analytics não bastar

### Privacidade (LGPD)

- Nada de IP nem identificação individual nas métricas; só contagens agregadas
- Informar no site e em `docs/visao.md` o que é medido
- Estatísticas públicas mostram só totais (nada por usuário)

### Em aberto

- **Foto diária (feito):** gerada quando alguém logado abre o site (`garantirFotoDeHoje`,
  que refaz a foto se tiver mais de 3 h), sem tarefa agendada. Dia sem visita logada fica
  sem foto
- **Números públicos (feito):** usuários, ativos na semana, jogos nas bibliotecas, zerados,
  horas jogadas e notas dadas. O resto (acessos, dispositivos, retenção) fica para o painel
  interno
- Como marcar o dono como admin (campo na conta ou lista de IDs no `.env`)

## Próximos passos (ordem sugerida)

1. Publicar e testar online (Steam, edição de perfil, cadastro por e-mail, perfil privado)
   antes de convidar os amigos. **Antes do push de produção, aplicar na Neon as migrations
   `cor_do_site` e `perfil_privado`** (ver `deploy.md`, "Publicando com migrations")
2. Configurações: trocar o e-mail e verificar e-mail. A recuperação de senha já funciona,
   mas em **modo de teste** do Resend (só chega ao e-mail da conta do Resend); para valer
   para todos é preciso um domínio próprio verificado (ver "Conta e login")
3. Zenless Zone Zero: importador do histórico e painel nas Estatísticas (hoje mostra "em
   breve"). O Honkai: Star Rail já tem importador e painel de pity
4. Riot / League of Legends: testar a chave de desenvolvimento (ver "Integrações")
5. Bordas de avatar mais elaboradas
6. Posts e comunidade (fórum por jogo)
7. Depois: retrospectiva, compatibilidade e demais integrações

## Já feito (resumo, para referência)

- Login (e-mail e senha, nome de usuário, Discord), preferências de idioma e tema na conta
- Banco: status Pausado, contagem de vezes que zerou, origem das horas
  (`playtimeSource`: MANUAL ou STEAM) e marca de estimativa (`playtimeIsEstimate`)
- Atividades `LIBRARY_ADDED` e `STATUS_CHANGED` registradas por `definirStatus`
- Página do jogo com o cartão "Na sua biblioteca" (status, nota em estrelas e horas)
- Biblioteca com filtros, 7 ordenações, selo de status clicável, horas e nota
- Sexto status "Na estante"; nota em estrelas de 0,5 a 5 (campo `rating`, estrela = 20)
- Steam: vincular por OpenID, importar biblioteca e horas (`ExternalAccount`; usamos
  `lastSyncedAt`, a tabela `IntegrationSync` não foi criada)
- Página Conexões; vincular e desvincular Discord
- Catálogo `/jogos` com busca, 6 ordenações, 5 filtros e paginação
- Busca global no topo (jogos e páginas)
- Início: Em alta, Novos jogos, Continuar jogando, Suas horas, Atividade de amigos
- Gacha (Genshin Impact), ver a seção "Gacha" abaixo: contas no perfil, importação do
  histórico pelo site, página de estatísticas, privacidade e ícones dos itens
- Perfil `/u/[usuario]` redesenhado (2026-12-10): cabeçalho com conexões, vitrine, abas,
  Estatísticas por jogo escolhido, cadeado público/privado, Destaques, bordas de avatar
  (ver `design.md`, seções "Perfil" e "Bordas de avatar")
- Menu lateral escondível no desktop; uma só barra de busca (a do topo)
- Capa do perfil (gradiente, arte oficial ou capa de jogo, fundo da página inteira) e tela de
  Privacidade (atividade e biblioteca) em Configurações
- **Site online** (Vercel + Neon) para amigos testarem; ver `deploy.md`
- Modal obrigatório de nome de usuário (quem entra pelo Discord), avisos (Sonner) e
  carregamento nas conexões e no gacha; regra geral em `design.md` ("Avisos e feedback")
- Configurações com menu lateral e **cor do site** (5 cores, na conta); página de Conexões
  com logos oficiais (Discord e Steam) e layout largo
- Estatísticas: painel vazio com importação em janela e passo a passo no "+" (biblioteca,
  conta e guia, sem sair da aba)
- Configurações em 4 seções (Perfil, Conta e segurança, Privacidade, Personalização) e
  criar/trocar senha
- **Perfil privado** (2026-12-11): tudo nasce público; o perfil privado mostra só o
  cabeçalho; seguir vira pedido com aprovação; remover seguidor; selo "Amigos" / "Segue
  você" (ver `design.md`, "Perfil privado e seguidores")
- Foto do perfil: enviar, trocar e remover em Configurações > Perfil (Vercel Blob, até 2 MB);
  botão "Remover" também na lista de seguidores
- Sino do topo com contador de pedidos para seguir e painel de notificações (hoje só
  mostra pedidos; outras notificações entram na mesma lista)
- Atividades `RATED` e `FOLLOWED` registradas (a nota repetida na mesma janela atualiza o
  evento em vez de duplicar)
- **E-mail com Resend em modo de teste** (`src/lib/email.ts`) e **recuperação de senha
  completa** (2026-12-11): "Esqueci minha senha" em Entrar, e-mail com o link, tela de
  redefinir senha (mínimo de 8 caracteres). Ver `design.md`, "E-mails e recuperação de senha"
- **Arknights: Endfield** só com cartão manual (UID, servidor, apelido, nível): o jogo não
  expõe mais o link do histórico (ver `design.md`, "Arknights: Endfield")
- **Honkai: Star Rail**: importação do histórico de desejos pelo site (mesmo fluxo do
  Genshin) e painel de Estatísticas só com **pity** (sem 50/50). Ver `design.md`,
  "Honkai: Star Rail"
- Janela de andamento ao importar o histórico (Genshin e HSR): passos, contador grande e
  bloqueio de fechar durante a importação

## Gacha

### Como funciona hoje (Genshin Impact e Honkai: Star Rail)

- Contas de gacha no perfil (Genshin, Honkai: Star Rail e Zenless): dados básicos pela
  Enka ou cadastro manual. O dono só vincula contas de jogos que tem na biblioteca
- Importação do histórico de desejos pelo site: o botão gera um comando de uso único
  (código de 32 caracteres, vale 15 minutos, só o hash fica no banco). A pessoa cola o
  comando no PowerShell, que lê o link do histórico **no próprio computador** e envia ao
  servidor; o servidor busca na API da HoYoverse. O link e o authkey nunca são salvos
  nem registrados em log. A importação é incremental (para no primeiro desejo já
  conhecido) e sem duplicatas (`@@unique([accountId, recordId])`)
- Página `/u/<usuario>/gacha/genshin`: total de desejos, 3★/4★/5★, pity por banner com
  barra de progresso, "garantido ou 50/50", médias, balanço de 50/50, 5★ por banner,
  últimos 5★ e coleção com constelações (C) e refinamentos (R)
- Privacidade: o histórico nasce **público** (`historyPublic` verdadeiro, decidido em
  2026-12-12; contas criadas antes continuam como estavam). O dono pode torná-lo privado;
  visitante recebe 404 enquanto estiver privado
- Catálogo `gacha_items` (nome, tipo, raridade, `standardSince`, `iconPath`). Os ícones
  de personagens e armas vêm da Enka (`enka.network/ui/...`); no banco guardamos só o
  caminho, nada é copiado para o repositório. Sem ícone, a tela mostra a inicial do
  nome na cor da raridade
- Os dados do catálogo ficam **no banco, não no Git**: em cada computador, depois das
  migrations, rodar `scripts/gacha-catalogo-sincronizar.ts`
- **Honkai: Star Rail:** mesmo fluxo de importação (`/api/gacha/importar/script?jogo=HSR`),
  com o servidor buscando o histórico num endereço fixo da HoYoverse. A página
  `/u/<usuario>/gacha/hsr` e o cartão do perfil mostram pity (personagem 90, cone de luz
  80, padrão 90), médias, 5★, coleção (eidolons E e sobreposições S) e "sua sorte" só com
  a média por 5★. **Não calculam 50/50** (ver pendência abaixo). O catálogo do HSR vem de
  `scripts/gacha-catalogo-hsr-sincronizar.ts`, que cria itens 4★/5★ a partir dos desejos
  já importados

### Pendências

- [ ] Importar histórico por arquivo, sem link: **UIGF v4** (o leitor `lerUigf` já existe,
      falta a tela e a ação) e **paimon.moe** (JSON; o `.xlsx` depende dos cabeçalhos da
      planilha, ainda não vistos). Regras: importar só desejos mais antigos que o primeiro
      já guardado; `recordId` sintético sem colidir; raridade pelo catálogo
- [ ] Zenless Zone Zero: endereço de API e regras de pity próprias (a pesquisar antes de
      implementar)
- [ ] **HSR, 50/50:** desde a versão 3.2 o "Celestial Invitation" deixa a pessoa escolher 7
      personagens (padrão ou limitados) que podem sair ao perder o 50/50; por isso "5★ na
      lista padrão = perdeu" não vale mais. O jeito certo é um catálogo de banners (o
      `gacha_id` de cada desejo já está em `bannerId`) com o destaque de cada um, mantido a
      cada versão. Enquanto não existe, o HSR mostra só pity e o 5★ fica "indeterminado"
- [ ] HSR: banners de colaboração (gacha_type 21 e 22) ainda não são importados
- [ ] HSR: confirmar o tamanho de página da API (usamos 20; o jogo usa 5) e quanto
      histórico ela guarda
- [ ] HSR: o catálogo só tem os 4★/5★ que já apareceram nos desejos importados; rodar
      `scripts/gacha-catalogo-hsr-sincronizar.ts` depois de importar itens novos (inclusive
      no banco online) e avaliar sincronizar o catálogo completo pela Enka
- [ ] Wuthering Waves
- [ ] Arknights: Endfield: **só o cartão manual**, por decisão. Desde a versão 1.1 o log do
      jogo não guarda mais o link do histórico; o único caminho restante exige o token da
      conta (credencial mestra), que o site nunca vai pedir nem guardar. Reavaliar só se
      surgir um jeito seguro (por exemplo, arquivo exportado por uma ferramenta local)
- [ ] Estatísticas do perfil inteiro: jogo com mais e menos sorte, quantos desejos até
      ganhar um 50/50
- [ ] Mais de uma conta de Genshin por pessoa: hoje a página mostra só a de histórico
      mais recente
- [ ] A lista de armas 5★ do banner padrão foi escrita de memória: conferir numa fonte
- [ ] O primeiro trecho de pity pode estar incompleto (a API guarda cerca de 1 ano de
      histórico); a página já avisa
- [ ] Traduzir os nomes dos itens (hoje só em inglês; a Enka tem `locs.json` com
      português)
- [ ] Rodar `scripts/gacha-catalogo-sincronizar.ts` quando sair personagem ou arma nova
      (`--refazer` reconfere todos os ícones)
- [ ] Ícones dos **jogos** (capa do IGDB com emblema de reserva) nos cartões de conta:
      `IconeDoJogo.tsx` e `gacha-capas.ts` estão prontos, mas sem uso e fora do Git.
      Decidir: usar ou apagar
- [ ] Detalhes de personagem e montador de equipes (Enka)
- [ ] Cards compartilháveis para o Instagram com layouts prontos

## Atividade e Início

- [ ] Botão "Ver tudo" na Atividade de amigos
- [ ] Faixa de posts de quem você segue (depende da comunidade)
- [ ] Transformar o "Em alta" em carrossel de banners
- [ ] "Continuar jogando" só mostra jogos com status Jogando; os importados da Steam são
      Na estante. Avaliar um atalho para promover jogos importados com horas recentes

## Perfil e pessoas

- [ ] Capa do perfil: opção de **enviar uma imagem própria** (o armazenamento já existe, o
      Vercel Blob; falta a tela); a capa de hoje é gradiente ou arte de jogo da biblioteca
- [ ] Foto do perfil: cortar em quadrado e reduzir o tamanho no envio; recomprimir fotos
      pesadas; vigiar o limite de 1 GB do Blob (plano Hobby) e apagar fotos órfãs
- [ ] Moderação de imagens enviadas (denunciar, remover) antes de abrir para muita gente
- [ ] Bordas de avatar mais elaboradas (formas, molduras, talvez desbloqueáveis)
- [ ] Mais tipos de Destaque (hoje: pity, 50/50 e sorte do Genshin); quando houver outros
      jogos, criar os equivalentes em `src/lib/destaques.ts`
- [ ] Reordenar os Destaques e as guias de Estatísticas (a coluna `posicao` já existe)
- [ ] Nome do Discord: buscar automaticamente no login (hoje é por botão). O token do
      Discord expira, então o nome pode ficar velho até a pessoa atualizar
- [ ] Campo `@instagram` no perfil (só um link, sem verificação)
- [ ] Esconder só certos tipos de atividade (hoje é tudo ou nada; o `isPublic` por evento já
      existe)
- [ ] Pedidos e seguidores em Configurações mostram só os 100 mais recentes (sem paginação)
- [ ] Conteúdo público de quem é privado: conferir se a busca do topo e a página de jogo
      não revelam nada além do cabeçalho
- [ ] Fotos das pessoas nos resultados da busca do topo ainda não usam o componente `Avatar`
      (não mostram a borda escolhida)
- [ ] Nos links internos da Biblioteca (`?status=`) incluir `aba=biblioteca`; hoje funcionam
      pela regra de compatibilidade
- [ ] Texto do botão "Gerenciar conexões" no perfil e "Gerenciar" em outro ponto: padronizar

## Comunidade

- [ ] Fórum por jogo (leitura aberta; regra "meio a meio")
- [ ] Tipos de post: resultado de partida, gacha, conquista, discussão
- [ ] Página pública do post com imagem de pré-visualização e botão de compartilhar
- [ ] Moderação (denunciar, remover, limite contra spam) e termos de uso antes de abrir
      ao público

## Biblioteca e jogos

- [ ] Paginação na Biblioteca (hoje renderiza tudo; pesa com bibliotecas grandes)
- [ ] Seleção de mais de um gênero nos filtros de `/jogos`
- [ ] Traduzir gêneros e resumos dos jogos (os resumos ainda vêm em inglês)
- [ ] Importar sob demanda um jogo que falta no catálogo (do IGDB), inclusive durante a
      importação da Steam pelo site. Leva ~2 a 3 s por jogo, então precisa de barra de
      progresso ou execução em segundo plano
- [ ] Os 15 itens da Steam sem correspondência no IGDB são betas, demos e servidores de
      teste; ficam de fora de propósito
- [ ] Listas personalizadas e favoritos
- [ ] Review em texto e tags pessoais (separados da nota)

## Busca

- [ ] Chaves de tradução sem uso: `Catalogo.buscar` e `Catalogo.buscarBotao` (a barra da
      página Jogos saiu)
- [ ] Limitar a taxa de chamadas de `/api/busca`
- [ ] Busca tolerante a erros de digitação e sem diferenciar acentos (extensão `pg_trgm`
      e índice no nome dos jogos)

## Integrações

- [ ] Discord: mostrar nome e foto em Conexões
- [ ] "Entrar com a Steam" (só para contas já vinculadas)
- [ ] Login com Google (só como opção de entrada)
- [ ] **Riot / League of Legends:** testar com a chave de desenvolvimento (vale 24 h; chave
      pessoal só para projeto pessoal; vincular conta de verdade exige chave de produção e
      RSO). Guardar `RIOT_API_KEY` só no `.env` (nunca no chat nem no Git) e usar o Riot ID
      (`Nome#TAG`) para buscar. Quando entrar, vira mais um jogo no botão "+" das
      Estatísticas
- [ ] Battle.net (verificar se o Generic OAuth do Better Auth atende); perguntar quais
      jogos da Blizzard interessam antes de começar
- [ ] Horas de jogos que não têm API (miHoYo, Epic): seguem manuais, com a marca de
      estimativa. Não existe API pública de horas para a miHoYo
- [ ] Histórico de partidas (LoL, Dead by Daylight)
- [ ] Cronômetro "Estou jogando agora" e "jogando desde 2021" para jogos de serviço

## Conta e login

- [ ] Configurações > Conta e segurança: trocar o e-mail (o Resend já está ligado; falta
      `user.changeEmail`, o e-mail de confirmação e a tela em `SegurancaDaConta.tsx`)
- [ ] Verificação de e-mail (`sendVerificationEmail` e `requireEmailVerification`)
- [ ] **Domínio próprio no Resend:** sem ele, o Resend só entrega ao e-mail da própria conta
      (`EMAIL_DE_TESTE`). Enquanto for assim, recuperar senha só funciona para essa pessoa;
      as telas de verificação e troca de e-mail só podem exigir envio onde o envio é possível
- [ ] Excluir conta e exportar os meus dados

## Adiado de propósito

- Agendamento diário da atualização do IGDB: documentado em `agendamento-diario.md`,
  adiado até o app ter uso real
- Migração para Prisma 8, quando for estável
- Moderação das imagens enviadas pelos usuários (o envio da foto do perfil já existe, no
  Vercel Blob)
- Retrospectiva anual e compatibilidade entre jogadores (precisam de dado acumulado)
- PWA completo (instalável, ícones, funcionamento offline básico)

## A verificar

- [ ] **Contas de gacha criadas antes de 2026-12-12 continuam com o histórico privado**
      (a migration só mudou o padrão das novas). Cada pessoa liga o público nas
      Estatísticas; se quiser, uma migration pode tornar públicas todas as atuais
- [ ] Confirmar se o e-mail de teste do Resend chegou (caixa de entrada ou spam)
- [ ] Antes do próximo deploy: listar as migrations criadas desde o último push de
      produção e aplicar todas na Neon (ver `deploy.md`, "Checklist do próximo deploy")
- [ ] Conferir os números da página de histórico com o jogo (pity de cada banner e se o
      próximo 5★ é garantido ou 50/50); testar a página `/u/<usuario>/gacha/genshin`
      também no celular
- [ ] Testar o `SETUP.md` do zero no notebook (clonar, instalar, banco, `.env`, importar,
      catálogo do gacha)
- [ ] Atualizar as instruções do Claude Project: ainda falam na direção A (o nome GAMEmora já está certo) e a direção hoje é Fogueira.
      Incluir a regra "abrir os arquivos no VS Code" e a preferência de commits sem
      atribuição
- [ ] Aviso de CRLF do Git no Windows: avaliar um `.gitattributes`
- [ ] Depois de `git pull` no notebook: `pnpm install`, `pnpm exec prisma migrate deploy
      --config prisma7.config.ts` (migrations novas: `perfil_estatisticas`,
      `perfil_destaques`, `borda_do_avatar`, `capa_do_perfil`, `privacidade_do_perfil`),
      `pnpm exec prisma generate --config prisma7.config.ts` e reiniciar `pnpm dev`. Conferir se o segredo do Discord está no
      `.env` de lá (nunca no Git)
- [ ] O bloco "Histórico detalhado" (`<details>`) renderiza o conteúdo pesado mesmo
      fechado; otimizar (carregar só ao abrir)
- [ ] Chaves de tradução sem uso: `CartoesGacha.*`, `tresRotulo` e `ajudaTres`,
      `visivelNoPerfil`, `ocultaNoPerfil` e `erroVisibilidade`, e do grupo `Destaques` as
      chaves `secao`, `semOpcoes`, `vazioDono` e `privacidadeCard`
- [ ] Comentário "temporário" em `src/lib/acoes-discord.ts`: revisar
- [ ] Aviso de proporção de imagem no console (cosmético)

## Dados e técnico

- [ ] Atualizar o comentário do campo `rating` em `prisma/schema.prisma`: ainda diz
      "0 a 100 em décimos (85 = 8,5)"; agora é em estrelas (estrela = 20, meia = 10)
- Scripts em `scripts/` (rodam com `pnpm exec tsx scripts/<nome>.ts`; os de gacha precisam
  também de `--env-file=.env`):
  - `igdb-importar-tudo.ts`: importação completa do catálogo
  - `igdb-steam-appids.ts`: preenche o `steamAppId` dos jogos. Rodar **depois** de
    importar os jogos; precisa de `STEAM_API_KEY` no `.env`
  - `steam-faltantes.ts`: lista o que a Steam tem e o catálogo não
  - `steam-importar-faltantes.ts`: importa esses jogos do IGDB para o catálogo
  - `steam-explorar.ts`: exploração da API da Steam (uso de desenvolvimento)
  - `gacha-catalogo-sincronizar.ts`: preenche `gacha_items` (nome, tipo, raridade e
    ícone) com os dados públicos da Enka. Rodar uma vez em cada computador; `--refazer`
    reconfere todos os ícones
  - `gacha-catalogo-hsr-sincronizar.ts`: cria no catálogo os itens 4★/5★ do HSR que já
    aparecem nos desejos importados, com o ícone da Enka. Rodar depois de importar
  - `genshin-historico-testar.ts`, `genshin-estatisticas-testar.ts` e
    `hsr-estatisticas-testar.ts`: testes de desenvolvimento do histórico e dos cálculos do
    gacha (não usar em produção)
  - `testar-email.ts`: envia um e-mail de teste pelo Resend (precisa de `RESEND_API_KEY` e
    `EMAIL_DE_TESTE` no `.env`)
- Todo comando do Prisma precisa de `--config prisma7.config.ts`; depois de `generate`,
  reinicie o `pnpm dev`
- Leituras do banco ficam dentro de `<Suspense>` (Cache Components)
