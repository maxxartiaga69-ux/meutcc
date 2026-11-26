import {
  integer,
  pgTable,
  varchar,
  text,
  uuid,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

export const jogosTable = pgTable(
  "jogos",
  {
    id: uuid()
      .primaryKey()
      .default(sql`gen_random_uuid()`),

    name: varchar().notNull(),

    image: varchar().notNull(),

    descricao: text(),

    descricaoPt: text("descricao_pt"),

    anoLancamento: integer("ano_lancamento"),

    popularidade: integer().notNull().default(0),

    rawgId: integer("rawg_id"),
  },
  (table) => [uniqueIndex("jogos_rawg_id_unique").on(table.rawgId)]
);