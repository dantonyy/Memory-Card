// Nomes em inglês dos personagens e cones de luz do Honkai: Star Rail, pelo id.
// Fonte pública: github.com/Mar-7th/StarRailRes

const BASE =
  "https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/index_min/en/";

export type ItemHsr = { name: string; itemType: "Character" | "Light Cone" };

async function lerArquivo(
  arquivo: string,
  itemType: ItemHsr["itemType"],
): Promise<[string, ItemHsr][]> {
  const resposta = await fetch(BASE + arquivo, {
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!resposta.ok) throw new Error(`StarRailRes respondeu ${resposta.status}`);
  const dados = (await resposta.json()) as Record<string, { name?: unknown }>;

  return Object.entries(dados).flatMap(([id, item]) =>
    typeof item.name === "string"
      ? [[id, { name: item.name.slice(0, 80), itemType }] as [string, ItemHsr]]
      : [],
  );
}

export async function buscarItensDoHsr(): Promise<Map<string, ItemHsr>> {
  const [personagens, cones] = await Promise.all([
    lerArquivo("characters.json", "Character"),
    lerArquivo("light_cones.json", "Light Cone"),
  ]);
  return new Map([...personagens, ...cones]);
}
