import { and, asc, desc, eq, getTableColumns, ilike, inArray, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { jogosTable } from "../db/schemas/jogos.js";
import { generosTable } from "../db/schemas/genero.js";
import { jogosGenerosTable } from "../db/schemas/jogosGenero.js";
import { avaliacoesTable } from "../db/schemas/avaliacoes.js";
import { bibliotecaTable } from "../db/schemas/biblioteca.js";

const notaMedia = sql`coalesce(round(avg(${avaliacoesTable.nota}), 2), 0)`.mapWith(Number);
const totalAvaliacoes = sql`count(${avaliacoesTable.id})`.mapWith(Number);

const ORDENACAO = {
  populares: [desc(jogosTable.popularidade), asc(jogosTable.name)],
  nota: [desc(notaMedia), desc(totalAvaliacoes), asc(jogosTable.name)],
  recentes: [sql`${jogosTable.anoLancamento} desc nulls last`, asc(jogosTable.name)],
  nome: [asc(jogosTable.name)],
};

export const jogosService = {
  async listar({ q, genero, ordem = "populares", limite, offset }) {
    const condicoes = [];

    if (q) {
      condicoes.push(ilike(jogosTable.name, `%${q.replace(/[\\%_]/g, "\\$&")}%`));
    }

    if (genero) {
      condicoes.push(
        inArray(
          jogosTable.id,
          db
            .select({ id: jogosGenerosTable.jogoId })
            .from(jogosGenerosTable)
            .innerJoin(generosTable, eq(jogosGenerosTable.generoId, generosTable.id))
            .where(eq(generosTable.name, genero))
        )
      );
    }

    const where = condicoes.length ? and(...condicoes) : undefined;

    const [jogos, [{ total }]] = await Promise.all([
      db
        .select({
          id: jogosTable.id,
          name: jogosTable.name,
          image: jogosTable.image,
          anoLancamento: jogosTable.anoLancamento,
          notaMedia,
          totalAvaliacoes,
        })
        .from(jogosTable)
        .leftJoin(avaliacoesTable, eq(avaliacoesTable.jogoId, jogosTable.id))
        .where(where)
        .groupBy(jogosTable.id)
        .orderBy(...(ORDENACAO[ordem] ?? ORDENACAO.populares))
        .limit(limite)
        .offset(offset),

      db
        .select({ total: sql`count(*)`.mapWith(Number) })
        .from(jogosTable)
        .where(where),
    ]);

    return { jogos, total };
  },

  async listarGeneros() {
    return db
      .select({ id: generosTable.id, name: generosTable.name })
      .from(generosTable)
      .orderBy(asc(generosTable.name));
  },

  async detalhe(id, usuarioId) {
    const [jogo] = await db
      .select({
        ...getTableColumns(jogosTable),
        notaMedia,
        totalAvaliacoes,
      })
      .from(jogosTable)
      .leftJoin(avaliacoesTable, eq(avaliacoesTable.jogoId, jogosTable.id))
      .where(eq(jogosTable.id, id))
      .groupBy(jogosTable.id);

    if (!jogo) return null;

    const generos = await db
      .select({ id: generosTable.id, name: generosTable.name })
      .from(jogosGenerosTable)
      .innerJoin(generosTable, eq(jogosGenerosTable.generoId, generosTable.id))
      .where(eq(jogosGenerosTable.jogoId, id));

    const linhas = await db
      .select({
        nota: avaliacoesTable.nota,
        total: sql`count(*)`.mapWith(Number),
      })
      .from(avaliacoesTable)
      .where(eq(avaliacoesTable.jogoId, id))
      .groupBy(avaliacoesTable.nota);

    const distribuicao = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const l of linhas) distribuicao[l.nota] = l.total;

    let minhaAvaliacao = null;
    let meuStatus = null;

    if (usuarioId) {
      const [av] = await db
        .select({ nota: avaliacoesTable.nota, comentario: avaliacoesTable.comentario })
        .from(avaliacoesTable)
        .where(and(eq(avaliacoesTable.usuarioId, usuarioId), eq(avaliacoesTable.jogoId, id)));

      const [bib] = await db
        .select({ status: bibliotecaTable.status })
        .from(bibliotecaTable)
        .where(and(eq(bibliotecaTable.usuarioId, usuarioId), eq(bibliotecaTable.jogoId, id)));

      minhaAvaliacao = av ?? null;
      meuStatus = bib?.status ?? null;
    }

    return { ...jogo, generos, distribuicao, minhaAvaliacao, meuStatus };
  },
};