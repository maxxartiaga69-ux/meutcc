import { z } from "zod";

export const avaliacaoSchema = z.object({
  jogoId: z.string().uuid("jogoId inválido."),
  nota: z
    .number()
    .int("A nota deve ser um número inteiro.")
    .min(1, "A nota mínima é 1.")
    .max(5, "A nota máxima é 5."),
  comentario: z
    .string()
    .trim()
    .max(2000, "O comentário pode ter no máximo 2000 caracteres.")
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
});