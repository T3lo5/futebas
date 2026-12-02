import { z } from "zod";
import { ROUND_STATUSES } from "./types";

export const roundInputSchema = z.object({
  roundDate: z.string().min(1, "Data é obrigatória."),
  status: z.enum(ROUND_STATUSES),
  teamCount: z.coerce.number().int().min(2, "Mínimo 2 equipes.").max(8, "Máximo 8 equipes."),
  playersPerTeam: z.coerce
    .number()
    .int()
    .min(1, "Mínimo 1 jogador por equipe.")
    .max(11, "Máximo 11 por equipe."),
  notes: z
    .string()
    .trim()
    .max(500, "Observações muito longas.")
    .optional()
    .nullable()
    .transform((v) => (v === "" ? null : (v ?? null))),
});

export type RoundInputSchema = z.infer<typeof roundInputSchema>;
