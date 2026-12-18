# GAMEmora: Visão do projeto

## Objetivo

Rede social sobre jogos, feita como projeto pessoal e de treino
nas tecnologias Next.js, React, TypeScript e PostgreSQL.

O app é **social** (seguir pessoas, feed, comunidade por jogo), não um diário pessoal.
A ideia central: o GAMEmora é o lugar onde a identidade gamer de uma pessoa é
construída, registrada e compartilhada. O perfil precisa ter valor mesmo quando a pessoa
não publica nada (biblioteca, notas e histórico já contam uma história).

Produto **híbrido**: biblioteca e perfil criam a identidade, feed e comunidades fazem as
pessoas voltarem, integrações tornam o app difícil de substituir.

## Escopo do MVP (primeira versão)

Marcado o que já está pronto (2026-12-04):

- [x] Criar conta e fazer login (e-mail e senha, nome de usuário, Discord)
- [x] Buscar jogos e importar de uma API externa (IGDB); catálogo em `/jogos` com busca,
      ordenação e filtros; busca global no topo
- [x] Biblioteca pessoal com 6 status: Quero jogar, Jogando, Pausado, Zerado, Abandonado e
      Na estante ("Rejogando" é a contagem de vezes que zerou, não um status)
- [x] Dar nota aos jogos (estrelas, de 0,5 a 5, com meias estrelas) e registrar horas
      jogadas (opcionais, com a origem do número)
- [x] Importar a biblioteca e as horas da Steam
- [ ] Seguir outras pessoas (sem aprovação)
- [ ] Perfil público com a biblioteca e as notas
- [ ] Página Início com destaque, atividade de quem você segue e novidades (parte pronta)
- [ ] Instalável no celular (PWA)

## Horas jogadas

Nem todo jogo tem como saber as horas (Genshin, por exemplo, não mostra um total).
Por isso:

- Horas são **opcionais**. Um jogo pode estar na biblioteca sem horas.
- Cada número guarda a **origem** (manual, Steam, ...) e se é **estimativa** ("~600 h").
- Horas da Steam vêm da importação e **nunca são somadas** às manuais. Quem digita as horas
  passa a ser a fonte (manual), e a importação não sobrescreve.
- "Suas horas" soma só quem tem horas e avisa quantos jogos estão sem.
- Ideias: cronômetro "Estou jogando agora" (soma o que for jogado a partir daqui) e, para
  jogos de serviço contínuo, mostrar "jogando desde 2021" no lugar das horas.

## Integrações

- **Steam (feita):** vincular a conta pelo login OpenID da Steam (só nos entrega o ID),
  importar a biblioteca e as horas pela API oficial (`GetOwnedGames`). Só funciona se a
  pessoa deixar os detalhes dos jogos públicos na Steam; o tempo total também pode estar
  escondido. Os jogos entram como "Na estante", sem gerar atividade. Jogos da Steam que o
  IGDB não tem (betas, demos, servidores de teste) ficam de fora. A chave da API fica só
  no `.env`.
- **Discord (feita como conexão):** vincular e desvincular em Conexões. Ainda falta mostrar
  nome e foto.
- **Epic:** sem API oficial para a biblioteca. Só link de identidade e cadastro manual. Não
  guardar token da conta em interface não oficial.
- **miHoYo / HoYoverse (Genshin, Star Rail, Zenless):** pesquisado em 2026-12-04. Não há API
  pública que entregue horas jogadas; as bibliotecas existentes usam a API não oficial do
  HoYoLAB, que exige os cookies da conta (acesso à conta) e não traz horas. Para essas
  jogos, horas **manuais com a marca de estimativa**. O histórico de gacha só chega por
  **arquivo no padrão UIGF** enviado pela pessoa (sem login nem cookie).
- **Google:** só como opção de login, no futuro. **Battle.net e Riot:** depois, como
  conexões de nicho.
- Instagram e Facebook: link de identidade e destino de compartilhamento, não importação.
  Compartilhar não exige conexão.
- Separar três tipos: identidade (links), dados (importação) e destinos de compartilhamento.

## Comunidade (fase seguinte ao MVP)

Mini fórum por jogo, "tipo um mini Reddit":

- Cada jogo tem seu fórum (na prática, uma consulta aos posts daquele jogo).
- Qualquer pessoa **lê**, mesmo sem login.
- **Regra "meio a meio":** a categoria **Ajuda e dúvidas** é aberta a qualquer pessoa
  logada (quem ainda não tem o jogo pode perguntar antes de comprar). As outras categorias
  (discussão, guia, resultado, conquista) exigem o jogo na biblioteca como Jogando,
  Pausado, Zerado ou Abandonado. Quem tem o jogo ganha um selo no perfil e nos posts.
- O mesmo post aparece no fórum do jogo, no perfil e no feed de quem postou e de quem
  a segue (um registro só, consultado em lugares diferentes).
- Tipos de post: resultado de partida (LoL), resultado de gacha, conquista, discussão.
  Depois: guia, pedido de ajuda, curiosidade.
- Conteúdo estruturado por tipo (campos próprios, guardados como JSON validado no código).
  Integrações (Riot, Steam) poderão preencher esses campos automaticamente.
- Compartilhável em redes sociais: página pública do post com imagem de pré-visualização
  gerada pelo Next, link, botão de compartilhar e download da imagem (para o Instagram).
- Depois: comentários em árvore, reações, "resolvido" em pedidos de ajuda, fixar guias.
- Moderação (denunciar, remover, limite contra spam) e termos de uso antes de abrir
  o app ao público.

## Fora do MVP (fases futuras)

- Integrações restantes (ver acima)
- Listas personalizadas (estilo Letterboxd) e jogos favoritos no perfil
- Review em texto e tags pessoais, separados da nota
- Retrospectiva anual e compatibilidade entre jogadores (precisam de dado acumulado)
- Histórico de partidas (LoL, DBD)
- Histórico de gacha (por arquivo UIGF; só depois da base social)
- Upload de imagens pelos usuários (exige armazenamento e moderação)

## Ordem de trabalho

Feito: página do jogo com status, nota e horas; Biblioteca; importação da Steam; Conexões;
catálogo `/jogos` com filtros; busca global.

Próximo:

1. Perfil (`/u/usuario`) e seguir pessoas
2. Registrar as atividades que faltam (nota e seguir)
3. Listas e favoritos
4. Posts e comunidade
5. Depois: Riot, retrospectiva, compatibilidade e demais integrações

## Stack

Next.js 16 (App Router, Cache Components), React, TypeScript, Tailwind v4, PostgreSQL 19,
Prisma 7, Better Auth, next-intl, pnpm.

## Decisões

- 2026-11-28: Prisma 7 em vez de 8. O 8 ainda estava em release candidate
  e com mudanças entre versões; o 7 é estável e mais documentado.
  Migrar para o 8 depois, quando for estável.
- 2026-11-28: PostgreSQL instalado em cada computador. A estrutura do
  banco é versionada por migrations; os dados não são compartilhados.
- 2026-11-28: GitHub (repositório privado) como remoto para sincronizar
  os dois computadores.
- 2026-12-03: nota guardada como inteiro de 0 a 100; horas jogadas guardadas em minutos.
  (Em 2026-12-04 a escala da nota passou a ser em estrelas; ver abaixo.)
- 2026-12-03: seguir é de mão única, sem aprovação (como Instagram e Letterboxd).
- 2026-12-03: progresso e horas por gênero são **calculados** a partir da biblioteca, não
  guardados em colunas próprias (evita números duplicados). A atividade de amigos é um
  **histórico de eventos** (tabela `Activity`), separado do estado atual (`LibraryEntry`).
- 2026-12-03: fórum por jogo, aberto para leitura; regra "meio a meio" (Ajuda e dúvidas
  aberta a qualquer pessoa logada; as outras categorias exigem o jogo na biblioteca).
- 2026-12-03: horas opcionais, com origem (manual, Steam) e marca de estimativa.
- 2026-12-03: Steam é a primeira integração (API oficial). Epic não tem API oficial para a
  biblioteca, então fica só link e cadastro manual.
- 2026-12-03: público principal são jogadores de PC e console que acompanham o que jogam
  (gacha como nicho); perfil híbrido (vitrine visual com estatísticas); social equilibrado,
  com a identidade (perfil e histórico) no centro.
- 2026-12-04: **sexto status "Na estante"** (tem o jogo, sem classificação), padrão da
  importação da Steam. Os status passam a ser 6.
- 2026-12-04: **nota em estrelas, de 0,5 a 5** (cada estrela vale 20 no campo `rating` de 0
  a 100). Substitui "0 a 10 com meio ponto".
- 2026-12-04: importações nunca sobrescrevem status, nota nem horas digitadas à mão, e não
  geram atividade.
- 2026-12-04: Biblioteca e Jogos são páginas separadas; o menu lembra a seção de origem.
- 2026-12-04: miHoYo não tem API de horas; usar horas manuais com estimativa e, no futuro,
  gacha por arquivo UIGF. Não pedir cookies de conta aos usuários.
- 2026-12-04: Instagram sem conexão para compartilhar; Google só como login; Battle.net e
  Riot depois.
