// Exploração da API do Enka.Network: mostra o formato dos dados do perfil de um UID.
// Só consulta e imprime; não grava nada.
//
// Uso:
//   pnpm exec tsx scripts/enka-explorar.ts genshin SEU_UID
//   pnpm exec tsx scripts/enka-explorar.ts hsr SEU_UID
//   pnpm exec tsx scripts/enka-explorar.ts zzz SEU_UID

// O Enka pede um User-Agent próprio para identificar quem consulta
const USER_AGENT =
  "MemoryCard/0.1 (projeto pessoal; github.com/dantonyy/Memory-Card)";

const CAMINHOS: Record<string, string> = {
  genshin: "uid",
  hsr: "hsr/uid",
  zzz: "zzz/uid",
};

const MENSAGENS_DE_ERRO: Record<number, string> = {
  400: "UID em formato errado",
  404: "esse UID não existe",
  424: "jogo em manutenção ou atualização",
  429: "limite de requisições (espere um pouco)",
  500: "erro no servidor do Enka",
  503: "Enka temporariamente fora do ar",
};

async function consultar(url: string) {
  return fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(15_000),
  });
}

// Mostra a estrutura inteira de forma compacta: listas viram só a contagem
// de itens (em qualquer nível) e o resto sai com o valor, indentado.
function resumir(valor: unknown, recuo = 0): string[] {
  const espaco = "  ".repeat(recuo);

  if (Array.isArray(valor)) {
    return [`${espaco}[lista com ${valor.length} item(ns)]`];
  }

  if (typeof valor === "object" && valor !== null) {
    const linhas: string[] = [];
    for (const [chave, filho] of Object.entries(valor)) {
      if (Array.isArray(filho)) {
        linhas.push(`${espaco}${chave}: [lista com ${filho.length} item(ns)]`);
      } else if (typeof filho === "object" && filho !== null) {
        linhas.push(`${espaco}${chave}:`);
        linhas.push(...resumir(filho, recuo + 1));
      } else {
        linhas.push(`${espaco}${chave}: ${JSON.stringify(filho)}`);
      }
    }
    return linhas;
  }

  return [`${espaco}${JSON.stringify(valor)}`];
}

async function principal() {
  const [jogo, uid] = process.argv.slice(2);
  const caminho = jogo ? CAMINHOS[jogo] : undefined;

  if (!caminho || !uid || !/^\d{6,12}$/.test(uid)) {
    console.log(
      "Uso: pnpm exec tsx scripts/enka-explorar.ts <genshin|hsr|zzz> <UID>",
    );
    process.exit(1);
  }

  const base = `https://enka.network/api/${caminho}/${uid}`;

  // Primeiro tenta só as informações do jogador (?info); se o jogo não aceitar, pede tudo
  let url = `${base}?info`;
  let resposta = await consultar(url);
  if (resposta.status === 400) {
    console.log("(?info não aceito neste jogo; pedindo a resposta completa)");
    url = base;
    resposta = await consultar(url);
  }

  console.log(`\n${jogo} | ${url} -> HTTP ${resposta.status}`);

  if (!resposta.ok) {
    console.log(MENSAGENS_DE_ERRO[resposta.status] ?? "erro não previsto");
    process.exit(1);
  }

  const dados: unknown = await resposta.json();
  if (typeof dados !== "object" || dados === null) {
    console.log("Resposta inesperada:", dados);
    process.exit(1);
  }

  console.log(resumir(dados).join("\n"));
}

principal().catch((erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
