// Entrega o script do PowerShell que a pessoa executa colando o comando do site.
// O script roda só na memória (irm + scriptblock) e nunca mostra o link nem a chave.
// Escrito sem crases e sem "${" para caber dentro de um template do TypeScript.

const SCRIPT = String.raw`param(
  [Parameter(Mandatory = $true)][string]$Codigo
)

$ErrorActionPreference = 'Stop'
$servidor = '__SERVIDOR__'

try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch {}

function Dizer($texto, $cor) { Write-Host $texto -ForegroundColor $cor }

function Finalizar {
  Write-Host ''
  [void](Read-Host 'Pressione Enter para finalizar')
}

function Explicar($codigoDoErro) {
  switch ($codigoDoErro) {
    'chave-expirada'  { 'A chave do jogo venceu (ela dura 24 horas). Abra Desejos > Histórico no jogo e gere um comando novo no site.' }
    'chave-invalida'  { 'A HoYoverse não aceitou a chave. Abra Desejos > Histórico no jogo de novo e gere um comando novo no site.' }
    'limite'          { 'A HoYoverse limitou as consultas. Espere alguns minutos e gere um comando novo no site.' }
    'indisponivel'    { 'Não consegui falar com a HoYoverse agora. Tente de novo em alguns minutos com um comando novo.' }
    'resposta-invalida' { 'A HoYoverse respondeu algo inesperado. Tente de novo com um comando novo.' }
    'sem-pulls'       { 'Não encontrei nenhum desejo no histórico dessa conta.' }
    'link-invalido'   { 'O link encontrado no jogo não parece ser do histórico de desejos do Genshin (servidor global).' }
    'uid-diferente'   { 'O UID do jogo aberto é diferente do UID da conta escolhida no Memory Card. Escolha a conta certa no site.' }
    default           { 'Algo deu errado do nosso lado. Gere um comando novo no site e tente de novo.' }
  }
}

Write-Host ''
Dizer '=== Memory Card: importar histórico de desejos (Genshin Impact) ===' 'Cyan'
Dizer 'Este comando só lê o link do histórico que o jogo guarda neste computador e o envia ao Memory Card. Ele não usa senha.' 'Gray'
Write-Host ''

# 1) Procura o link no registro do jogo
$caminho = Join-Path $env:USERPROFILE 'AppData\LocalLow\miHoYo\Genshin Impact\output_log.txt'
if (-not (Test-Path -LiteralPath $caminho)) {
  Dizer 'Não encontrei o registro do Genshin Impact (servidor global) neste computador.' 'Red'
  Finalizar
  return
}

$texto = $null
try {
  $fluxo = [IO.File]::Open($caminho, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::ReadWrite)
  try {
    $leitor = New-Object IO.StreamReader($fluxo)
    $texto = $leitor.ReadToEnd()
  } finally {
    $fluxo.Dispose()
  }
} catch {
  Dizer 'Não consegui ler o registro do jogo.' 'Red'
  Finalizar
  return
}

$achados = [regex]::Matches($texto, 'https://[^\s"''<>]*authkey=[^\s"''<>]*')
if ($achados.Count -eq 0) {
  Dizer 'Não achei o link do histórico.' 'Yellow'
  Dizer 'Abra o Genshin, entre em Desejos > Histórico, espere carregar e rode o comando de novo.' 'Yellow'
  Finalizar
  return
}
$link = $achados[$achados.Count - 1].Value
Dizer '1/3 Link do histórico encontrado.' 'Green'

# 2) Envia ao Memory Card
$corpo = @{ codigo = $Codigo; link = $link } | ConvertTo-Json -Compress
try {
  [void](Invoke-RestMethod -Uri ($servidor + '/api/gacha/importar/enviar') -Method Post -ContentType 'application/json; charset=utf-8' -Body $corpo)
} catch {
  $http = 0
  try { $http = [int]$_.Exception.Response.StatusCode } catch {}
  if ($http -eq 403) {
    Dizer 'O código deste comando já foi usado, venceu ou está errado. Gere um comando novo no site.' 'Red'
  } else {
    Dizer 'Não consegui falar com o Memory Card. Confira a internet e tente de novo.' 'Red'
  }
  Finalizar
  return
}
Dizer '2/3 Link enviado. O Memory Card está baixando o seu histórico...' 'Green'
Dizer '    Pode fechar esta janela quando quiser: a importação continua no servidor e o andamento aparece no site.' 'Gray'

# 3) Acompanha o andamento
$cabecalho = @{ 'x-codigo' = $Codigo }
$limite = (Get-Date).AddMinutes(10)
$estado = $null
$terminou = $false
$retorno = [string][char]13

while ((Get-Date) -lt $limite) {
  Start-Sleep -Seconds 2
  try {
    $estado = Invoke-RestMethod -Uri ($servidor + '/api/gacha/importar/estado') -Headers $cabecalho -Method Get
  } catch {
    continue
  }
  if ($estado.status -eq 'DONE' -or $estado.status -eq 'FAILED') { $terminou = $true; break }

  if ($estado.status -eq 'SAVING') {
    $linha = '  Gravando ' + [string]$estado.pullsRead + ' desejos...'
  } elseif ($estado.status -eq 'FETCHING') {
    $linha = '  Baixando... ' + [string]$estado.pullsRead + ' desejos lidos'
  } else {
    $linha = '  Recebido, preparando...'
  }
  Write-Host -NoNewline ($retorno + $linha.PadRight(60))
}
Write-Host ''
Write-Host ''

if (-not $terminou) {
  Dizer 'Está demorando mais que o esperado. Veja o andamento no site.' 'Yellow'
} elseif ($estado.status -eq 'DONE') {
  Dizer '3/3 Pronto! Histórico importado.' 'Green'
  Dizer ('  Desejos novos: ' + [string]$estado.pullsNew + '   Já conhecidos: ' + [string]$estado.pullsKnown) 'White'
  Dizer '  Pode voltar ao site: a página já está atualizada.' 'Gray'
} else {
  Dizer 'A importação não terminou.' 'Red'
  Dizer ('  ' + (Explicar $estado.errorCode)) 'Red'
}

Finalizar
`;

export async function GET(request: Request) {
  const servidor = new URL(request.url).origin;
  return new Response(SCRIPT.replace("__SERVIDOR__", servidor), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
