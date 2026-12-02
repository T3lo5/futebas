import { z } from "zod";
import { GOALKEEPER_MODES, ROUND_STATUSES, legacyTeamConfigs, normalizeGoalkeeperMode } from "./types";

export const teamConfigSchema = z.object({
  name: z.string().trim().min(1, "Nome do time é obrigatório.").max(40, "Nome muito longo."),
  targetSize: z.coerce.number().int().min(1, "Mínimo 1 jogador.").max(11, "Máximo 11 por time."),
});

const baseRoundSchema = z.object({
  roundDate: z.string().min(1, "Data é obrigatória."),
  status: z.enum(ROUND_STATUSES),
  teamConfigs: z.array(teamConfigSchema).min(2, "Mínimo 2 equipes.").max(12, "Máximo 12 equipes.").optional(),
  teamCount: z.coerce.number().int().min(2).max(12).optional(),
  playersPerTeam: z.coerce.number().int().min(1).max(11).optional(),
  goalkeeperMode: z.enum(GOALKEEPER_MODES).optional(),
  notes: z
    .string()
    .trim()
    .max(500, "Observações muito longas.")
    .optional()
    .nullable()
    .transform((v) => (v === "" ? null : (v ?? null))),
});

export const roundInputSchema = baseRoundSchema.transform((v, ctx) => {
  const teamConfigs =
    v.teamConfigs && v.teamConfigs.length >= 2
      ? v.teamConfigs
      : legacyTeamConfigs(v.teamCount ?? 2, v.playersPerTeam ?? 5);
  if (teamConfigs.length < 2) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Mínimo 2 equipes.", path: ["teamConfigs"] });
  }
  return {
    roundDate: v.roundDate,
    status: v.status,
    teamConfigs,
    goalkeeperMode: normalizeGoalkeeperMode(v.goalkeeperMode),
    notes: v.notes,
  };
});

export type RoundInputSchema = z.infer<typeof roundInputSchema>;
