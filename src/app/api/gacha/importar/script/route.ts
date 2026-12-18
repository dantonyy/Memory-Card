// Entrega o script do PowerShell que a pessoa executa colando o comando do site
// (?jogo=GENSHIN, ?jogo=HSR, ?jogo=ZZZ ou ?jogo=WUWA; só muda o trecho que procura o link no computador).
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
    'chave-expirada'  { 'A chave do jogo venceu__DURACAO__. Abra __ONDE__ no jogo e gere um comando novo no site.' }
    'chave-invalida'  { 'A __EMPRESA__ não aceitou a chave. Abra __ONDE__ no jogo de novo e gere um comando novo no site.' }
    'limite'          { 'A __EMPRESA__ limitou as consultas. Espere alguns minutos e gere um comando novo no site.' }
    'indisponivel'    { 'Não consegui falar com a __EMPRESA__ agora. Tente de novo em alguns minutos com um comando novo.' }
    'resposta-invalida' { 'A __EMPRESA__ respondeu algo inesperado. Tente de novo com um comando novo.' }
    'sem-pulls'       { 'Não encontrei nenhum desejo no histórico dessa conta.' }
    'link-invalido'   { 'O link encontrado no jogo não parece ser do histórico de desejos de __JOGO_NOME__ (servidor global).' }
    'servidor-desconhecido' { 'Defina o servidor da conta (America, Europe, Asia, HMT ou SEA) no cartão do jogo no Memory Card e tente de novo.' }
    'uid-diferente'   { 'O UID do jogo aberto é diferente do UID da conta escolhida no Memory Card. Escolha a conta certa no site.' }
    default           { 'Algo deu errado do nosso lado. Gere um comando novo no site e tente de novo.' }
  }
}

Write-Host ''
Dizer '=== Memory Card: importar histórico de desejos (__JOGO_NOME__) ===' 'Cyan'
Dizer 'Este comando só lê o link do histórico que o jogo guarda neste computador e o envia ao Memory Card. Ele não usa senha.' 'Gray'
Write-Host ''

__BUSCA__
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

const BUSCA_GENSHIN = String.raw`# 1) Procura o link no registro do jogo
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
`;

const BUSCA_HSR = String.raw`# 1) Procura o link no cache do jogo (pode ficar aberto: o arquivo é copiado antes)
$dados = $null
foreach ($nome in @('Player.log', 'Player-prev.log')) {
  $registro = Join-Path $env:USERPROFILE ('AppData\LocalLow\Cognosphere\Star Rail\' + $nome)
  if (-not (Test-Path -LiteralPath $registro)) { continue }
  $conteudoDoRegistro = $null
  try {
    $fluxo = [IO.File]::Open($registro, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::ReadWrite)
    try {
      $leitor = New-Object IO.StreamReader($fluxo)
      $conteudoDoRegistro = $leitor.ReadToEnd()
    } finally {
      $fluxo.Dispose()
    }
  } catch {
    continue
  }
  $achou = [regex]::Match($conteudoDoRegistro, '[A-Za-z]:[\\/][^"\r\n]*?StarRail_Data')
  if ($achou.Success) {
    $dados = $achou.Value -replace '/', '\'
    break
  }
}
if (-not $dados) {
  Dizer 'Não encontrei o Honkai: Star Rail (servidor global) neste computador.' 'Red'
  Finalizar
  return
}

$cache = $null
try {
  $cache = Get-ChildItem -LiteralPath (Join-Path $dados 'webCaches') -Recurse -Filter 'data_2' -ErrorAction Stop |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
} catch {}
if (-not $cache) {
  Dizer 'Não achei o histórico guardado pelo jogo.' 'Yellow'
  Dizer 'Abra o Honkai: Star Rail, entre em __ONDE__, espere carregar e rode o comando de novo.' 'Yellow'
  Finalizar
  return
}

# Lê uma cópia temporária, porque o jogo aberto pode travar o original.
# A cópia tem a chave do histórico, então é apagada logo em seguida.
$bytes = $null
$copia = Join-Path ([IO.Path]::GetTempPath()) ('memorycard_' + [Guid]::NewGuid().ToString('N'))
try {
  Copy-Item -LiteralPath $cache.FullName -Destination $copia -Force
  $bytes = [IO.File]::ReadAllBytes($copia)
} catch {
  Dizer 'Não consegui copiar o arquivo do histórico.' 'Yellow'
  Dizer 'Feche o Honkai: Star Rail por completo e rode o comando de novo.' 'Yellow'
  Finalizar
  return
} finally {
  if (Test-Path -LiteralPath $copia) { Remove-Item -LiteralPath $copia -Force }
}

$conteudo = [Text.Encoding]::GetEncoding(28591).GetString($bytes)
$achados = [regex]::Matches($conteudo, 'https://public-operation-hkrpg-sg\.hoyoverse\.com/common/hkrpg_gacha_record/api/getGachaLog\?[A-Za-z0-9_%+/=&.\-]+')
if ($achados.Count -eq 0) {
  Dizer 'Não achei o link do histórico.' 'Yellow'
  Dizer 'Abra o Honkai: Star Rail, entre em __ONDE__, espere carregar e rode o comando de novo.' 'Yellow'
  Finalizar
  return
}
# O cache guarda links antigos e nem sempre o último é o mais novo: testa cada um
# na própria HoYoverse, do fim para o começo, e fica com o primeiro aceito
$candidatos = @($achados | ForEach-Object { $_.Value })
[array]::Reverse($candidatos)
$candidatos = @($candidatos | Select-Object -Unique | Select-Object -First 30)
Dizer ('Testando os links guardados pelo jogo (' + $candidatos.Count + ')...') 'Gray'
$link = $null
foreach ($candidato in $candidatos) {
  try {
    $resposta = Invoke-RestMethod -Uri $candidato -Method Get -TimeoutSec 15
    if ($resposta.retcode -eq 0) { $link = $candidato; break }
  } catch {}
  Start-Sleep -Milliseconds 400
}
if (-not $link) {
  Dizer 'Todos os links guardados pelo jogo já venceram.' 'Yellow'
  Dizer 'Abra o Honkai: Star Rail, entre em __ONDE__, troque de página e rode o comando de novo.' 'Yellow'
  Finalizar
  return
}
`;

const BUSCA_ZZZ = String.raw`# 1) Procura o link no registro do jogo (Player.log guarda o link do histórico aberto)
$link = $null
foreach ($nome in @('Player.log', 'Player-prev.log')) {
  $caminho = Join-Path $env:USERPROFILE ('AppData\LocalLow\miHoYo\ZenlessZoneZero\' + $nome)
  if (-not (Test-Path -LiteralPath $caminho)) { continue }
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
    continue
  }
  $achados = [regex]::Matches($texto, 'https://gs\.hoyoverse\.com/nap/event/[A-Za-z0-9_\-]+/index\.html\?[A-Za-z0-9_%+/=&.\-]+')
  if ($achados.Count -gt 0) {
    $link = $achados[$achados.Count - 1].Value
    break
  }
}
if (-not $link) {
  Dizer 'Não achei o link do histórico.' 'Yellow'
  Dizer 'Abra o Zenless Zone Zero, entre em __ONDE__, espere carregar e rode o comando de novo.' 'Yellow'
  Finalizar
  return
}
`;

const BUSCA_WUWA = String.raw`# 1) Procura o jogo e o link do histórico no registro dele (o Client.log é codificado)
if (-not ('MemoryCardKuro' -as [type])) {
  Add-Type -TypeDefinition @"
public static class MemoryCardKuro {
  public static string Decodificar(byte[] b) {
    var c = new char[b.Length];
    for (int i = 0; i < b.Length; i++) { c[i] = (char)(((b[i] & 1) != 0) ? (b[i] ^ 0xA5) : (b[i] ^ 0xEF)); }
    return new string(c);
  }
}
"@
}

$pastas = New-Object System.Collections.Generic.List[string]
# a) Programas que o Windows já viu rodar (guarda o caminho do executável do jogo)
try {
  $mui = Get-ItemProperty -Path 'HKCU:\Software\Classes\Local Settings\Software\Microsoft\Windows\Shell\MuiCache' -ErrorAction Stop
  foreach ($propriedade in $mui.PSObject.Properties) {
    if ($propriedade.Name -match '(?i)^(.*?)\\Client\\Binaries\\Win64\\Client-Win64-Shipping\.exe') {
      [void]$pastas.Add($Matches[1])
    }
  }
} catch {}
# b) Não achou: procura uma pasta com "wuthering" no nome nos discos
if ($pastas.Count -eq 0) {
  $bases = @($env:LOCALAPPDATA, $env:ProgramFiles, [Environment]::GetEnvironmentVariable('ProgramFiles(x86)'))
  $bases += (Get-PSDrive -PSProvider FileSystem | ForEach-Object { $_.Root })
  foreach ($base in $bases) {
    if (-not $base -or -not (Test-Path -LiteralPath $base)) { continue }
    $achadas = Get-ChildItem -LiteralPath $base -Directory -Recurse -Depth 2 -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -match 'wuthering' }
    foreach ($achada in $achadas) { [void]$pastas.Add($achada.FullName) }
  }
}

$registros = @()
foreach ($pasta in ($pastas | Select-Object -Unique)) {
  foreach ($raiz in @($pasta, (Join-Path $pasta 'Wuthering Waves Game'))) {
    $arquivo = Join-Path $raiz 'Client\Saved\Logs\Client.log'
    if (Test-Path -LiteralPath $arquivo) { $registros += Get-Item -LiteralPath $arquivo }
  }
}
$registros = @($registros | Sort-Object LastWriteTime -Descending)
if ($registros.Count -eq 0) {
  Dizer 'Não encontrei o Wuthering Waves (servidor global) neste computador.' 'Red'
  Finalizar
  return
}

$padrao = [regex]'https://aki-gm-resources(-oversea)?\.aki-game\.(net|com)/aki/gacha/index\.html#/record[^"\s]*'
$link = $null
foreach ($registro in $registros) {
  $bytes = $null
  try {
    $fluxo = [IO.File]::Open($registro.FullName, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::ReadWrite)
    try {
      $bytes = New-Object byte[] $fluxo.Length
      $lido = 0
      while ($lido -lt $bytes.Length) {
        $n = $fluxo.Read($bytes, $lido, $bytes.Length - $lido)
        if ($n -le 0) { break }
        $lido += $n
      }
    } finally {
      $fluxo.Dispose()
    }
  } catch {
    continue
  }
  $achados = $padrao.Matches([MemoryCardKuro]::Decodificar($bytes))
  if ($achados.Count -eq 0) { $achados = $padrao.Matches([Text.Encoding]::GetEncoding(28591).GetString($bytes)) }
  if ($achados.Count -gt 0) {
    $link = $achados[$achados.Count - 1].Value
    break
  }
}
if (-not $link) {
  Dizer 'Não achei o link do histórico.' 'Yellow'
  Dizer 'Abra o Wuthering Waves, entre em __ONDE__, espere a lista carregar e rode o comando de novo.' 'Yellow'
  Finalizar
  return
}
`;

const JOGOS = {
  GENSHIN: {
    nome: "Genshin Impact",
    empresa: "HoYoverse",
    duracao: " (ela dura 24 horas)",
    onde: "Desejos > Histórico",
    busca: BUSCA_GENSHIN,
  },
  HSR: {
    nome: "Honkai: Star Rail",
    empresa: "HoYoverse",
    duracao: " (ela dura 24 horas)",
    onde: "Warp > Histórico",
    busca: BUSCA_HSR,
  },
  ZZZ: {
    nome: "Zenless Zone Zero",
    empresa: "HoYoverse",
    duracao: " (ela dura 24 horas)",
    onde: "Busca de Sinal > Histórico",
    busca: BUSCA_ZZZ,
  },
  WUWA: {
    nome: "Wuthering Waves",
    empresa: "Kuro Games",
    duracao: "",
    onde: "Convocação > Histórico",
    busca: BUSCA_WUWA,
  },
} as const;

export async function GET(request: Request) {
  const url = new URL(request.url);
  // Só os jogos da lista: qualquer outro valor vira Genshin
  const pedido = url.searchParams.get("jogo");
  const jogo =
    pedido === "HSR"
      ? "HSR"
      : pedido === "ZZZ"
        ? "ZZZ"
        : pedido === "WUWA"
          ? "WUWA"
          : "GENSHIN";
  const config = JOGOS[jogo];

  // Função no replace: um texto com "$" seria interpretado como padrão de troca
  const script = SCRIPT.replace("__BUSCA__", () => config.busca)
    .replaceAll("__JOGO_NOME__", config.nome)
    .replaceAll("__ONDE__", config.onde)
    .replaceAll("__EMPRESA__", config.empresa)
    .replaceAll("__DURACAO__", config.duracao)
    .replace("__SERVIDOR__", url.origin);

  return new Response(script, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
