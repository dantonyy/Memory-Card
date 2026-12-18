# Agendamento diário

## Banners e catálogo do gacha (Vercel Cron) — FEITO em 17/12/2026

Todo dia às 09:00 UTC (06:00 em Brasília) a Vercel chama `GET /api/cron/banners`
(configurado em `vercel.json`). A rota faz o mesmo que os botões do `/admin`:
banners do Honkai, banners do Genshin e, depois, o catálogo (ícones) de cada um.
Cada tarefa é independente: se uma falhar, as outras rodam.

- Proteção: a rota só responde com o cabeçalho `Authorization: Bearer <CRON_SECRET>`,
  que a Vercel manda sozinha. A variável `CRON_SECRET` existe só na Vercel (ambiente
  Production); nunca vai para o chat nem para o Git. Sem ela configurada, a rota devolve 401.
- Plano Hobby: 1 execução por dia, sem garantia do minuto exato.
- Testar à mão: painel da Vercel → Settings → Cron Jobs → Run; depois ver a linha
  "Atualização diária dos banners" em Logs (as quatro tarefas devem trazer números, não "falhou").
- Trocar a senha: gerar outro valor, atualizar `CRON_SECRET` na Vercel e fazer um novo deploy.
- Se a Enka ainda não tiver um patch novo, os itens novos ficam sem ícone; o próprio
  agendamento corrige no dia em que ela publicar.

## Atualização do IGDB

**Status: PENDENTE.** Nada disto foi executado ainda.

O script `scripts/igdb-atualizar.ts` já funciona manualmente
(`pnpm exec tsx scripts/igdb-atualizar.ts`). Este documento explica
como agendá-lo para rodar sozinho uma vez por dia.

Referência de desempenho medida em 2026-11-28: cerca de 3.400 jogos
atualizados por execução, em aproximadamente 1 minuto.

## Opção A: Agendador de Tarefas do Windows (banco local)

Serve enquanto o banco for local. Só roda com o computador ligado
(o `StartWhenAvailable` recupera a execução perdida quando ele volta).

O Agendador não carrega o perfil do PowerShell, então o fnm não está
ativo. Por isso usamos um script intermediário.

### 1. Script `scripts/atualizar-diario.ps1`

Já existe no repositório e foi testado manualmente em 2026-11-28.
Conteúdo, para referência:

```powershell
$ErrorActionPreference = "Stop"

# Ativa o fnm (o Agendador não carrega o perfil do PowerShell)
fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression

$projeto = Split-Path -Parent $PSScriptRoot
Set-Location $projeto
fnm use

New-Item -ItemType Directory -Force -Path "logs" | Out-Null
$log = "logs\atualizacao-$(Get-Date -Format yyyy-MM-dd).log"

"=== Início: $(Get-Date -Format s) ===" | Tee-Object -FilePath $log -Append
pnpm exec tsx scripts/igdb-atualizar.ts *>&1 | Tee-Object -FilePath $log -Append
"=== Fim: $(Get-Date -Format s) ===" | Tee-Object -FilePath $log -Append
```

### 2. Ignorar os logs no Git

Acrescentar ao `.gitignore`:

```
# logs das tarefas agendadas
/logs
```

### 3. Testar manualmente antes de agendar

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\Users\SEU_USUARIO\dev\memorycard\scripts\atualizar-diario.ps1"
Get-ChildItem logs
```

### 4. Criar a tarefa (todo dia às 04:00)

```powershell
$acao = New-ScheduledTaskAction -Execute "powershell.exe" -Argument '-NoProfile -ExecutionPolicy Bypass -File "C:\Users\SEU_USUARIO\dev\memorycard\scripts\atualizar-diario.ps1"'
$gatilho = New-ScheduledTaskTrigger -Daily -At 4:00
$config = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 2)
Register-ScheduledTask -TaskName "Memory Card - Atualizar IGDB" -Action $acao -Trigger $gatilho -Settings $config -Description "Atualiza os jogos do banco a partir do IGDB"
```

### 5. Testar a tarefa agendada

```powershell
Start-ScheduledTask -TaskName "Memory Card - Atualizar IGDB"
Start-Sleep -Seconds 90
Get-ScheduledTaskInfo -TaskName "Memory Card - Atualizar IGDB"
```

`LastTaskResult` igual a 0 indica sucesso. Conferir também o fim do log
mais recente em `logs\`.

### Remover a tarefa

```powershell
Unregister-ScheduledTask -TaskName "Memory Card - Atualizar IGDB" -Confirm:$false
```

## Opção B: depois de hospedar o projeto

A lógica está em `src/lib/sincronizar-igdb.ts`, na função
`atualizarJogos()`, separada do script justamente para poder ser
chamada de outro lugar. Caminhos possíveis:

- Uma rotina agendada da hospedagem chamando uma rota protegida por
  segredo, que executa `atualizarJogos()`.
- Uma rotina agendada do GitHub Actions rodando o script contra o
  banco em nuvem.

Cuidado: funções serverless têm limite de tempo. A atualização
incremental (cerca de 1 minuto) pode caber; a importação completa
**não** deve rodar assim. Verificar os limites da hospedagem escolhida.

## Reconciliação mensal

A busca incremental não detecta jogos removidos do IGDB nem jogos que
passaram a ter avaliações sem o registro ser atualizado. Uma vez por
mês, rodar a importação completa do início (cerca de 5 minutos):

```powershell
pnpm exec tsx scripts/igdb-importar-tudo.ts --reiniciar
```
