import "dotenv/config";
import { db } from "../src/db/index.js";
import { jogosTable } from "../src/db/schemas/jogos.js";
import { generosTable } from "../src/db/schemas/genero.js";
import { jogosGenerosTable } from "../src/db/schemas/jogosGenero.js";

const KEY = process.env.RAWG_API_KEY;
if (!KEY) {
  console.error("Defina RAWG_API_KEY no .env (chave grátis em https://rawg.io/apidocs).");
  process.exit(1);
}

const PAGINAS = Number(process.argv[2] ?? 3); // 40 jogos por página
const BASE = "https://api.rawg.io/api";

async function rawg(caminho, params = {}) {
  const url = new URL(`${BASE}${caminho}`);
  url.searchParams.set("key", KEY);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));

  const res = await fetch(url);
  if (!res.ok) throw new Error(`RAWG respondeu ${res.status} em ${caminho}`);
  return res.json();
}

const lista = [];
for (let pagina = 1; pagina <= PAGINAS; pagina++) {
  const data = await rawg("/games", { page_size: 40, page: pagina, ordering: "-added" });
  lista.push(...data.results);
  console.log(`Página ${pagina}/${PAGINAS} baixada.`);
}

const jogos = lista.filter((j) => j.background_image);

// gêneros
const nomesGeneros = [...new Set(jogos.flatMap((j) => (j.genres ?? []).map((g) => g.name)))];
if (nomesGeneros.length) {
  await db
    .insert(generosTable)
    .values(nomesGeneros.map((name) => ({ name })))
    .onConflictDoNothing();
}
const generosBanco = await db.select().from(generosTable);
const idGenero = new Map(generosBanco.map((g) => [g.name, g.id]));

// jogos
let ok = 0;
for (const j of jogos) {
  try {
    let descricao = null;
    try {
      const detalhe = await rawg(`/games/${j.id}`);
      descricao = detalhe.description_raw?.slice(0, 2000) || null;
    } catch {
      // segue sem descrição
    }

    const dados = {
      name: j.name,
      image: j.background_image,
      descricao,
      anoLancamento: j.released ? Number(j.released.slice(0, 4)) : null,
      popularidade: j.ratings_count ?? 0,
      rawgId: j.id,
    };

    const [salvo] = await db
      .insert(jogosTable)
      .values(dados)
      .onConflictDoUpdate({ target: jogosTable.rawgId, set: dados })
      .returning({ id: jogosTable.id });

    const ligacoes = (j.genres ?? [])
      .map((g) => idGenero.get(g.name))
      .filter(Boolean)
      .map((generoId) => ({ jogoId: salvo.id, generoId }));

    if (ligacoes.length) {
      await db.insert(jogosGenerosTable).values(ligacoes).onConflictDoNothing();
    }

    ok++;
    console.log(`✓ ${j.name}`);
  } catch (err) {
    console.error(`✗ ${j.name}: ${err.message}`);
  }
}

console.log(`\nPronto: ${ok} jogos importados.`);