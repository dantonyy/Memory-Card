# Pendências do Memory Card

Última revisão: 2026-12-11.

Lista viva do que falta fazer, do que foi adiado de propósito e do que precisa ser
verificado. O que foi concluído sai daqui e fica registrado em `visao.md` (decisões) e
`design.md` (telas).

## Próximos passos (ordem sugerida)

1. Publicar e testar online (Steam, edição de perfil, cadastro por e-mail, perfil privado)
   antes de convidar os amigos. **Antes do push de produção, aplicar na Neon as migrations
   `cor_do_site` e `perfil_privado`** (ver `deploy.md`, "Publicando com migrations")
2. Configurações: trocar e-mail e foto do perfil (ver "Conta e login")
3. Honkai: Star Rail e Zenless Zone Zero: importador do histórico e painel nas
   Estatísticas (hoje mostram "em breve")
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

## Gacha

### Como funciona hoje (Genshin Impact)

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
- Privacidade: o histórico começa **privado** (`historyPublic` falso). Só o dono vê e
  decide tornar público; visitante recebe 404 enquanto estiver privado
- Catálogo `gacha_items` (nome, tipo, raridade, `standardSince`, `iconPath`). Os ícones
  de personagens e armas vêm da Enka (`enka.network/ui/...`); no banco guardamos só o
  caminho, nada é copiado para o repositório. Sem ícone, a tela mostra a inicial do
  nome na cor da raridade
- Os dados do catálogo ficam **no banco, não no Git**: em cada computador, depois das
  migrations, rodar `scripts/gacha-catalogo-sincronizar.ts`

### Pendências

- [ ] Importar histórico por arquivo, sem link: **UIGF v4** (o leitor `lerUigf` já existe,
      falta a tela e a ação) e **paimon.moe** (JSON; o `.xlsx` depende dos cabeçalhos da
      planilha, ainda não vistos). Regras: importar só desejos mais antigos que o primeiro
      já guardado; `recordId` sintético sem colidir; raridade pelo catálogo
- [ ] Honkai: Star Rail e Zenless Zone Zero: outros endereços de API e regras de pity
      próprias (a pesquisar antes de implementar)
- [ ] Wuthering Waves
- [ ] Arknights: Endfield: cartão manual; histórico só por arquivo de uma ferramenta local.
      Nunca pedir token ao usuário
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

- [ ] Registrar `RATED` (ao dar nota) e `FOLLOWED` (ao seguir alguém)
- [ ] Decidir: mudar a nota várias vezes gera vários eventos ou um só (juntar eventos
      próximos)?
- [ ] Botão "Ver tudo" na Atividade de amigos
- [ ] Faixa de posts de quem você segue (depende da comunidade)
- [ ] Transformar o "Em alta" em carrossel de banners
- [ ] "Continuar jogando" só mostra jogos com status Jogando; os importados da Steam são
      Na estante. Avaliar um atalho para promover jogos importados com horas recentes
- [ ] Sino de notificações ainda é só visual

## Perfil e pessoas

- [ ] Capa do perfil: opção de **enviar uma imagem própria** (precisa decidir onde guardar
      os arquivos); a capa de hoje é gradiente ou arte de jogo da biblioteca (feito)
- [ ] Bordas de avatar mais elaboradas (formas, molduras, talvez desbloqueáveis)
- [ ] Mais tipos de Destaque (hoje: pity, 50/50 e sorte do Genshin); quando houver outros
      jogos, criar os equivalentes em `src/lib/destaques.ts`
- [ ] Reordenar os Destaques e as guias de Estatísticas (a coluna `posicao` já existe)
- [ ] Nome do Discord: buscar automaticamente no login (hoje é por botão). O token do
      Discord expira, então o nome pode ficar velho até a pessoa atualizar
- [ ] Campo `@instagram` no perfil (só um link, sem verificação)
- [ ] Esconder só certos tipos de atividade (hoje é tudo ou nada; o `isPublic` por evento já
      existe)
- [ ] Perfil privado: botão "Remover" também na lista `/u/<usuario>/seguidores` do dono
      (hoje só em Configurações > Privacidade)
- [ ] Perfil privado: avisar o dono quando chega um pedido (hoje ele só vê ao abrir
      Configurações > Privacidade; ideia: contador no menu do usuário)
- [ ] Pedidos e seguidores em Configurações mostram só os 100 mais recentes (sem paginação)
- [ ] Conteúdo público de quem é privado: conferir se a busca do topo e a página de jogo
      não revelam nada além do cabeçalho
- [ ] Estado vazio da aba Estatísticas para quem ainda não conectou nenhum jogo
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

- [ ] Configurações > Conta e segurança: trocar o e-mail (precisa de um serviço de e-mail;
      criar e trocar a senha já funcionam)
- [ ] Configurações > Perfil: trocar a foto do perfil (hoje vem do Discord; upload exige
      armazenamento, ver "Adiado de propósito")
- [ ] Recuperar senha por e-mail (precisa de um serviço de e-mail)
- [ ] Verificação de e-mail
- [ ] Excluir conta e exportar os meus dados

## Adiado de propósito

- Agendamento diário da atualização do IGDB: documentado em `agendamento-diario.md`,
  adiado até o app ter uso real
- Migração para Prisma 8, quando for estável
- Upload de imagens pelos usuários (exige armazenamento e moderação)
- Retrospectiva anual e compatibilidade entre jogadores (precisam de dado acumulado)
- PWA completo (instalável, ícones, funcionamento offline básico)

## A verificar

- [ ] Conferir os números da página de histórico com o jogo (pity de cada banner e se o
      próximo 5★ é garantido ou 50/50); testar a página `/u/<usuario>/gacha/genshin`
      também no celular
- [ ] Revisar "Próximos passos" e "Perfil e pessoas": parte já foi feita (o perfil
      `/u/[usuario]` existe); riscar o que estiver pronto
- [ ] Testar o `SETUP.md` do zero no notebook (clonar, instalar, banco, `.env`, importar,
      catálogo do gacha)
- [ ] Atualizar as instruções do Claude Project: ainda falam em GAMEmora e direção A.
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
  - `genshin-historico-testar.ts` e `genshin-estatisticas-testar.ts`: testes de
    desenvolvimento do histórico e dos cálculos do gacha (não usar em produção)
- Todo comando do Prisma precisa de `--config prisma7.config.ts`; depois de `generate`,
  reinicie o `pnpm dev`
- Leituras do banco ficam dentro de `<Suspense>` (Cache Components)
