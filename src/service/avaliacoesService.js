import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { avaliacoesTable } from "../db/schemas/avaliacoes.js";
import { usersTable } from "../db/schemas/usuarios.js";
import { jogosTable } from "../db/schemas/jogos.js";

const campos = {
  id: avaliacoesTable.id,
  nota: avaliacoesTable.nota,
  comentario: avaliacoesTable.comentario,
  createdAt: avaliacoesTable.createdAt,
  updatedAt: avaliacoesTable.updatedAt,
};

const campoUsuario = {
  id: usersTable.id,
  name: usersTable.name,
  username: usersTable.username,
  avatar: usersTable.avatar,
};

const campoJogo = {
  id: jogosTable.id,
  name: jogosTable.name,
  image: jogosTable.image,
};

export const avaliacoesService = {
  // cria ou substitui a avaliação do usuário para o jogo
  async salvar(usuarioId, { jogoId, nota, comentario }) {
    const [avaliacao] = await db
      .insert(avaliacoesTable)
      .values({ usuarioId, jogoId, nota, comentario })
      .onConflictDoUpdate({
        target: [avaliacoesTable.usuarioId, avaliacoesTable.jogoId],
        set: { nota, comentario, updatedAt: new Date() },
      })
      .returning();

    return avaliacao;
  },

  async listarPorJogo(jogoId, { limite, offset, apenasComentarios }) {
    const condicoes = [eq(avaliacoesTable.jogoId, jogoId)];
    if (apenasComentarios) condicoes.push(isNotNull(avaliacoesTable.comentario));
    const where = and(...condicoes);

    const [avaliacoes, [{ total }]] = await Promise.all([
      db
        .select({ ...campos, usuario: campoUsuario })
        .from(avaliacoesTable)
        .innerJoin(usersTable, eq(avaliacoesTable.usuarioId, usersTable.id))
        .where(where)
        .orderBy(desc(avaliacoesTable.createdAt))
        .limit(limite)
        .offset(offset),

      db
        .select({ total: sql`count(*)`.mapWith(Number) })
        .from(avaliacoesTable)
        .where(where),
    ]);

    return { avaliacoes, total };
  },

  async listarPorUsuario(usuarioId, { limite, offset }) {
    const where = eq(avaliacoesTable.usuarioId, usuarioId);

    const [avaliacoes, [{ total }]] = await Promise.all([
      db
        .select({ ...campos, jogo: campoJogo })
        .from(avaliacoesTable)
        .innerJoin(jogosTable, eq(avaliacoesTable.jogoId, jogosTable.id))
        .where(where)
        .orderBy(desc(avaliacoesTable.createdAt))
        .limit(limite)
        .offset(offset),

      db
        .select({ total: sql`count(*)`.mapWith(Number) })
        .from(avaliacoesTable)
        .where(where),
    ]);

    return { avaliacoes, total };
  },

  async recentes(limite) {
    return db
      .select({ ...campos, usuario: campoUsuario, jogo: campoJogo })
      .from(avaliacoesTable)
      .innerJoin(usersTable, eq(avaliacoesTable.usuarioId, usersTable.id))
      .innerJoin(jogosTable, eq(avaliacoesTable.jogoId, jogosTable.id))
      .orderBy(desc(avaliacoesTable.createdAt))
      .limit(limite);
  },

  async remover(usuarioId, jogoId) {
    const removidas = await db
      .delete(avaliacoesTable)
      .where(and(eq(avaliacoesTable.usuarioId, usuarioId), eq(avaliacoesTable.jogoId, jogoId)))
      .returning({ id: avaliacoesTable.id });

    return removidas.length > 0;
  },
};