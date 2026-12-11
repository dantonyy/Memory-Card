# Como reproduzir o ambiente em outro computador

Última revisão: 2026-12-08.

Guia para montar o Memory Card do zero em um PC com Windows (PowerShell).
Os **dados do banco não são sincronizados** pelo Git: cada computador tem o seu banco, e a
estrutura vem das migrations.

> **Segredos nunca vão para o Git nem para o chat:** o arquivo `.env` (senhas, Twitch,
> Discord, Steam, `BETTER_AUTH_SECRET`) fica só na sua máquina. Para levar de um PC ao
> outro, use o gerenciador de senhas.

## 1. Programas necessários

- **Git**
- **fnm** (gerenciador do Node) e **Node 26**
- **pnpm**
- **PostgreSQL 19** (guarde a senha do usuário `postgres`)
- **VS Code** (o comando `code` precisa funcionar no terminal)

Conferir:

```powershell
git --version
node --version
pnpm --version
psql --version
```

Se o `node` não for o 26, rode `fnm use 26` (ou `fnm install 26` na primeira vez).

## 2. Clonar o projeto

```powershell
cd C:\Users\danto\dev
git clone https://github.com/dantonyy/Memory-Card memorycard
cd memorycard
pnpm install
```

O repositório é privado: o Git pede o login do GitHub na primeira vez.

## 3. Criar o banco

No PowerShell (pede a senha do `postgres`):

```powershell
psql -U postgres -c "CREATE DATABASE memorycard;"
```

Se já existir um banco com esse nome, o comando avisa e não faz mal.

## 4. Criar o arquivo `.env`

Na raiz do projeto, crie o `.env` com estas variáveis (os valores abaixo são **de
exemplo**; use os seus):

```env
DATABASE_URL="postgresql://postgres:SUA_SENHA@localhost:5432/memorycard"

# IGDB (Twitch)
TWITCH_CLIENT_ID="..."
TWITCH_CLIENT_SECRET="..."

# Login (Better Auth)
BETTER_AUTH_SECRET="uma-string-longa-e-aleatoria"
BETTER_AUTH_URL="http://localhost:3000"

# Discord
DISCORD_CLIENT_ID="..."
DISCORD_CLIENT_SECRET="..."

# Steam (chave da API; usada pelos scripts e pela importação da biblioteca)
STEAM_API_KEY="..."

# Fotos de perfil (Vercel Blob): token do armazenamento "avatares"
BLOB_READ_WRITE_TOKEN="..."

# E-mail (Resend): recuperar senha. Em modo de teste só entrega ao e-mail da conta do Resend
RESEND_API_KEY="..."
EMAIL_REMETENTE="onboarding@resend.dev"
EMAIL_DE_TESTE="e-mail-da-sua-conta-do-resend"
```

- A `RESEND_API_KEY` vem do painel do Resend (API Keys). Sem ela o app funciona, só não envia
  e-mails (a recuperação de senha não chega). Para testar o envio:
  `pnpm exec tsx --env-file=.env scripts/testar-email.ts`.
- Confirme que o `.env` está no `.gitignore` e **nunca** aparece no `git status`.
- O arquivo `.env.example` do repositório tem só valores falsos, como modelo.
- O `BLOB_READ_WRITE_TOKEN` vem do painel da Vercel (Storage > `avatares` > Projects >
  Update Project Connection, ligando o token de leitura e escrita). **Não use
  `vercel env pull`**: ele traz também a `DATABASE_URL` de produção e o `pnpm dev` passaria
  a gravar no banco da Neon. Sem o token, o envio da foto do perfil falha, e o resto
  do app funciona.
- As fotos enviadas no PC vão para o mesmo armazenamento do site online (não existe
  emulador local), mas só aparecem no app local, porque o link fica no banco local.
- No Discord, o endereço de retorno (redirect) cadastrado precisa bater com o
  `BETTER_AUTH_URL`.

## 5. Preparar o Prisma

O projeto usa o Prisma 7 com o arquivo `prisma7.config.ts`, então **todo comando do Prisma
precisa de `--config prisma7.config.ts`**:

```powershell
pnpm exec prisma migrate deploy --config prisma7.config.ts
pnpm exec prisma generate --no-hints --config prisma7.config.ts
```

- `migrate deploy` cria as tabelas a partir das migrations versionadas.
- `generate` cria o client em `src/generated/prisma`. **Depois de rodar `generate`,
  reinicie o `pnpm dev`.**
- Para criar uma migration nova (só quando você mudar o `schema.prisma`):
  `pnpm exec prisma migrate dev --name <nome> --config prisma7.config.ts`

## 6. Importar os jogos (IGDB)

O banco começa vazio. A importação completa leva um bom tempo (o IGDB limita as
chamadas); deixe rodando:

```powershell
pnpm exec tsx scripts/igdb-importar-tudo.ts
```

Depois, preencha o `steamAppId` dos jogos (precisa do `STEAM_API_KEY` no `.env` e **deve
rodar depois** da importação):

```powershell
pnpm exec tsx scripts/igdb-steam-appids.ts
```

Opcional, para quem tem biblioteca na Steam e quer cobrir jogos que ficaram de fora:

```powershell
pnpm exec tsx scripts/steam-faltantes.ts
pnpm exec tsx scripts/steam-importar-faltantes.ts
```

A atualização incremental diária está documentada em `agendamento-diario.md` (adiada de
propósito).

## 7. Catálogo do gacha (itens, raridade e ícones)

A tabela `gacha_items` guarda nome, tipo, raridade e ícone de cada personagem e arma do
Genshin Impact. As migrations criam só os 18 itens do banner padrão; o resto vem de um
script que lê os dados públicos da Enka.Network. **Esses dados ficam no banco, não no
Git**, então rode o script uma vez em cada computador (precisa de internet; leva cerca de
1 minuto por causa da pausa entre os pedidos):

```powershell
pnpm exec tsx --env-file=.env scripts/gacha-catalogo-sincronizar.ts
```

**O que você deve ver:** `Candidatos: ~370 | já no catálogo: 18`, uns marcadores de
progresso e, no fim, `Itens novos inseridos: ~350`, `Itens que já existiam e receberam
ícone: 18` e `Sem nenhuma imagem na Enka: 0` (ou poucos nomes listados).

- Rodar de novo é seguro: por padrão ele só processa itens novos ou sem ícone. Use
  `--refazer` para reconferir todos os ícones.
- Rode também quando sair personagem ou arma nova no jogo.
- Sem esse passo a página de histórico funciona, mas mostra a inicial do nome no lugar
  dos ícones.
- **Honkai: Star Rail:** o catálogo é criado a partir dos desejos já importados. Depois de
  importar o histórico do HSR, rode
  `pnpm exec tsx --env-file=.env scripts/gacha-catalogo-hsr-sincronizar.ts` (e de novo
  quando vierem itens novos). Sem isso, as telas do HSR mostram a inicial do nome.
- O **histórico de desejos importado** num computador não existe no outro (cada PC tem o
  seu banco). Em desenvolvimento, o comando gerado pelo botão "Importar histórico" aponta
  para `http://localhost:3000`, então só funciona no próprio PC em que o app está rodando.

## 8. Rodar o app

```powershell
pnpm dev
```

Abra http://localhost:3000. **O que você deve ver:** a página inicial do Memory Card. Crie
uma conta (ou entre com o Discord) e confira `/jogos`.

## 9. Rotina diária (dois computadores)

**Ao começar:**

```powershell
cd C:\Users\danto\dev\memorycard
git pull
pnpm install
pnpm exec prisma migrate deploy --config prisma7.config.ts
pnpm exec prisma generate --no-hints --config prisma7.config.ts
```

(`install` e `generate` só são necessários se o `package.json` ou o `schema.prisma`
mudaram; rodar sempre não faz mal.) Depois de um `generate`, ou se o `next.config.ts`
mudou, reinicie o `pnpm dev`.

**Ao terminar:**

```powershell
git --no-pager status --short
```

Confira que o `.env` **não** está na lista, adicione os arquivos **pelo nome** (nada de
`git add .`), faça o commit (Conventional Commits, mensagem curta em português) e o push:

```powershell
git add <arquivos>
git commit -m "feat: ..."
git push
```

## 10. Problemas comuns

- **Erro de configuração do Prisma ou "datasource" não encontrado:** faltou
  `--config prisma7.config.ts` no comando.
- **Tipos do Prisma desatualizados depois de um `pull`:** rode o `generate` e reinicie o
  `pnpm dev`.
- **Erro de conexão com o banco:** confira se o serviço do PostgreSQL está rodando e se a
  `DATABASE_URL` tem a senha e o nome do banco certos.
- **Login com o Discord falha:** confira as chaves do Discord e o endereço de retorno
  cadastrado no portal de desenvolvedores.
- **Importação da Steam não traz horas:** a pessoa precisa deixar os detalhes dos jogos
  públicos na Steam.
- **Página de histórico do gacha mostra letras no lugar dos ícones:** faltou rodar o
  script do catálogo (seção 7) neste computador.
- **Imagem do `enka.network` não carrega ("hostname not configured"):** o `next.config.ts`
  mudou e o `pnpm dev` não foi reiniciado.
- **Acentos estranhos ("nÃ£o") no terminal:** é só a exibição do PowerShell 5.1; os arquivos
  estão certos (UTF-8).
- **Aviso "CRLF will be replaced by LF":** só o Git avisando sobre o fim de linha; pode
  ignorar.
