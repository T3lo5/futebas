import { z } from "zod";
import { GOAL_TYPES, MATCH_STATUSES } from "./types";

export const matchInputSchema = z.object({
  roundId: z.string().uuid(),
  status: z.enum(MATCH_STATUSES),
  teamIds: z.array(z.string().uuid()).min(2, "Selecione pelo menos 2 equipes."),
  notes: z
    .string()
    .trim()
    .max(500, "Observações muito longas.")
    .optional()
    .nullable()
    .transform((v) => (v === "" ? null : (v ?? null))),
});

export const goalInputSchema = z.object({
  matchId: z.string().uuid(),
  teamId: z.string().uuid(),
  playerId: z.string().uuid(),
  roundId: z.string().uuid(),
  goalType: z.enum(GOAL_TYPES),
  minute: z.coerce
    .number()
    .int()
    .min(0)
    .max(200)
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
});

export type MatchInputSchema = z.infer<typeof matchInputSchema>;
export type GoalInputSchema = z.infer<typeof goalInputSchema>;
