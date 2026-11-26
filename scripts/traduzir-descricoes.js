import "dotenv/config";
import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { db } from "../src/db/index.js";
import { jogosTable } from "../src/db/schemas/jogos.js";

const EMAIL = process.env.TRANSLATE_EMAIL;
const MAX_CHARS = 700; // quanto de cada descrição será traduzido
const TAM_BLOCO = 450; // o MyMemory aceita no máximo 500 por pedido

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function encurtar(texto) {
  if (texto.length <= MAX_CHARS) return texto;
  const corte = texto.slice(0, MAX_CHARS);
  const fim = Math.max(corte.lastIndexOf(". "), corte.lastIndexOf("! "), corte.lastIndexOf("? "));
  return fim > 200 ? corte.slice(0, fim + 1) : corte;
}

function dividir(texto) {
  const frases = texto.split(/(?<=[.!?])\s+/);
  const blocos = [];
  let atual = "";

  for (const frase of frases) {
    if ((atual + " " + frase).trim().length <= TAM_BLOCO) {
      atual = (atual + " " + frase).trim();
    } else {
      if (atual) blocos.push(atual);
      atual = frase.slice(0, TAM_BLOCO);
    }
  }
  if (atual) blocos.push(atual);
  return blocos;
}

function limpar(texto) {
  return texto
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}

async function traduzirBloco(bloco) {
  const url = new URL("https://api.mymemory.translated.net/get");
  url.searchParams.set("q", bloco);
  url.searchParams.set("langpair", "en|pt-br");
  if (EMAIL) url.searchParams.set("de", EMAIL);

  const res = await fetch(url);
  const data = await res.json();
  const traduzido = data?.responseData?.translatedText;

  if (Number(data.responseStatus) !== 200 || !traduzido || /MYMEMORY WARNING/i.test(traduzido)) {
    const erro = new Error("Limite diário do MyMemory atingido.");
    erro.cota = true;
    throw erro;
  }

  return limpar(traduzido);
}

const jogos = await db
  .select({ id: jogosTable.id, name: jogosTable.name, descricao: jogosTable.descricao })
  .from(jogosTable)
  .where(and(isNotNull(jogosTable.descricao), isNull(jogosTable.descricaoPt)));

console.log(`${jogos.length} descrições para traduzir.\n`);

let feitos = 0;
for (const jogo of jogos) {
  try {
    const texto = encurtar(jogo.descricao.replace(/\s+/g, " ").trim());
    const partes = [];

    for (const bloco of dividir(texto)) {
      partes.push(await traduzirBloco(bloco));
      await esperar(300);
    }

    await db
      .update(jogosTable)
      .set({ descricaoPt: partes.join(" ") })
      .where(eq(jogosTable.id, jogo.id));

    feitos++;
    console.log(`✓ ${jogo.name}`);
  } catch (err) {
    if (err.cota) {
      console.log("\nLimite diário atingido. Rode `npm run traduzir` de novo amanhã para continuar.");
      break;
    }
    console.error(`✗ ${jogo.name}: ${err.message}`);
  }
}

console.log(`\nPronto: ${feitos} descrições traduzidas.`);