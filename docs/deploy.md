# Publicação online (deploy)

Como o Memory Card roda online e como publicar uma versão nova. **Nenhum segredo fica
neste arquivo** (nem no Git): senhas, chaves e strings de conexão ficam só na Vercel, na
Neon e no `.env` de cada PC.

## Os dois ambientes

| | Teste (o do dia a dia) | Online |
|---|---|---|
| App | `pnpm dev` no PC | Vercel (projeto `memorycard`) |
| Banco | PostgreSQL local | Neon (projeto `memorycard`, região São Paulo) |
| Endereço | `http://localhost:3000` | `https://memorycard-wheat.vercel.app` |
| Quem usa | só eu | os amigos que estão testando |

Os dois bancos são **separados**: o que acontece num não aparece no outro.

## Como o código chega ao ar

- Dia a dia: trabalho e dou `push` na branch `main`. Isso **não publica nada**.
- A Vercel publica só a branch **`producao`** (Settings > Environments > Production >
  Branch Tracking). Em "Ignored Build Step" o build das outras branches é pulado.
- Para **publicar**, mando a `main` para a `producao`:

```powershell
git status --short
git push origin main:producao
```

O `git status --short` deve vir vazio antes. O deploy leva de 1 a 3 minutos; o andamento
aparece em Deployments, na Vercel.

## Publicar uma versão que tem migration nova

A ordem importa: **primeiro o banco online, depois o código**.

1. Numa janela nova do PowerShell, apontar a sessão para o banco online (a string da Neon
   é pedida na hora e **não fica gravada** em arquivo nem no histórico):

```powershell
cd C:\Users\danto\dev\memorycard
$env:DATABASE_URL = (Read-Host "Cole a string da Neon").Replace("-pooler", "")
([uri]$env:DATABASE_URL).Host
```

O endereço deve ser `ep-…neon.tech`, sem `-pooler`. **Se aparecer `localhost`, parar.**

2. Aplicar as migrations e desfazer a variável:

```powershell
pnpm exec prisma migrate deploy --config prisma7.config.ts
Remove-Item Env:DATABASE_URL
```

3. Publicar o código (`git push origin main:producao`).

A string da Neon se pega no painel da Neon (botão **Connect**). A direta (usada nas
migrations) é a mesma sem o `-pooler`. O app online usa a string **com** `-pooler`.

## Variáveis de ambiente (só os nomes)

Cadastradas na Vercel (Settings > Environment Variables). Os valores vêm do `.env` local e
dos painéis da Neon e do Discord, nunca do chat nem do Git.

- `DATABASE_URL`: string **pooled** da Neon (com `-pooler`)
- `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`: IGDB
- `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`: login e conexão com o Discord
- `STEAM_API_KEY`: importar a biblioteca da Steam
- `BLOB_READ_WRITE_TOKEN`: fotos de perfil (Vercel Blob, armazenamento público `avatares`).
  Entra no projeto ao ligar o armazenamento a ele (Storage > `avatares` > Projects), com a
  opção do token de leitura e escrita marcada, então normalmente já está cadastrada
- `RESEND_API_KEY`, `EMAIL_REMETENTE`, `EMAIL_DE_TESTE`: e-mails (recuperar senha). **Ainda
  não cadastradas na Vercel**; cadastrar quando o e-mail for ao ar. Em modo de teste o
  Resend só entrega ao e-mail da própria conta (`EMAIL_DE_TESTE`) e só envia de
  `onboarding@resend.dev`; ao verificar um domínio, `EMAIL_REMETENTE` passa a ser um
  endereço desse domínio e o app sai do modo de teste sozinho
- `BETTER_AUTH_SECRET`: **valor próprio do site online** (diferente do `.env` local)
- `BETTER_AUTH_URL`: `https://memorycard-wheat.vercel.app` (também usado pelo retorno da
  Steam). Mudou o endereço do site? Atualizar aqui e refazer o deploy.

Variável nova só vale em deploy novo: depois de mudar, fazer **Redeploy**.

## Discord

No portal do Discord (OAuth2 > Redirects) ficam **dois** endereços de retorno: o do
`localhost` (ambiente de teste) e
`https://memorycard-wheat.vercel.app/api/auth/callback/discord` (online).

## O que há no banco online

- **Jogos do IGDB:** copiados do banco local (27.916 jogos, gêneros, plataformas,
  empresas e o `sync_state`) com `pg_dump` e `psql`, porque a importação direta pela
  internet levaria horas (cada gravação viaja até a Neon).
- **Catálogo do gacha:** `scripts/gacha-catalogo-sincronizar.ts` rodado contra o banco
  online (370 itens).
- **Usuários:** só quem criou conta no site online. Nada do banco local foi copiado.

Para rodar um script contra o banco online, usar o mesmo truque da sessão
(`$env:DATABASE_URL = …`) e **sempre** terminar com `Remove-Item Env:DATABASE_URL`, para o
dia a dia não apontar para o banco online por engano.

## Cuidados

- **Nunca** rodar `truncate` ou `migrate reset` no banco online depois que houver
  usuários: apaga os dados dos amigos.
- Não deixar `DATABASE_URL` do banco online definida numa janela do PowerShell em uso.
- Plano grátis da Neon: 1 GB por projeto e o computador do banco "dorme" após 5 minutos
  sem uso (a primeira visita depois disso demora um pouco mais). Hoje o banco usa cerca de
  60 MB.
- A Vercel no plano Hobby é para uso pessoal, sem fins comerciais.
- O `package.json` declara `pnpm@12`. Se a Vercel falhar por causa do pnpm, cadastrar a
  variável `ENABLE_EXPERIMENTAL_COREPACK=1` e refazer o deploy.
- O aviso de SSL do `pg` ao rodar scripts contra a Neon é inofensivo.

## Checklist do próximo deploy

O site online está na versão do último `git push origin main:producao`. Tudo o que foi
feito depois ainda **não está no ar**. Antes de publicar:

1. Listar as migrations novas desde aquele push (`git log --oneline -- prisma/migrations`) e
   aplicar **todas** na Neon, com o procedimento acima. Já conhecidas: `cor_do_site` e
   `perfil_privado`; conferir também a do enum de jogos (`ENDFIELD`) e qualquer outra
2. Cadastrar na Vercel `RESEND_API_KEY`, `EMAIL_REMETENTE` e `EMAIL_DE_TESTE` (só se o
   e-mail for ao ar) e fazer **Redeploy**
3. Publicar o código (`git push origin main:producao`)
4. Rodar contra a Neon (com o truque da sessão) os scripts de catálogo que faltarem:
   `gacha-catalogo-sincronizar.ts` (Genshin) e, depois que alguém importar desejos do
   HSR, `gacha-catalogo-hsr-sincronizar.ts`
5. Testar online: cadastro, entrar, Steam, foto, perfil privado, esqueci minha senha (só
   funciona para o e-mail de teste) e a importação do HSR

## Ainda falta para abrir ao público

Domínio próprio no Resend (a recuperação de senha por e-mail já existe, em modo de teste),
verificar e-mail, moderação e termos de uso. Hoje qualquer
pessoa com o endereço pode criar conta; por isso o endereço só vai para amigos. Ver
`pendencias.md`.

## Atualizar o catálogo de jogos online

A atualização incremental do IGDB (`scripts/igdb-atualizar.ts`) hoje só roda no banco
local. Para refletir jogos novos online, rodar o script contra o banco online (com o truque
da sessão acima) ou refazer a cópia do catálogo. Ainda não é automático.
