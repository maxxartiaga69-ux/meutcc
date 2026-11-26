ALTER TABLE "jogos" ADD COLUMN "popularidade" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "jogos" ADD COLUMN "rawg_id" integer;--> statement-breakpoint
CREATE UNIQUE INDEX "jogos_rawg_id_unique" ON "jogos" ("rawg_id");