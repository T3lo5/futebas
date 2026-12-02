import { z } from "zod";
import { PLAYER_POSITIONS } from "./types";

export const playerPositionSchema = z.enum(PLAYER_POSITIONS);

export const playerInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nome deve ter pelo menos 2 caracteres.")
      .max(120, "Nome muito longo."),
    nickname: z
      .string()
      .trim()
      .max(60, "Apelido muito longo.")
      .optional()
      .nullable()
      .transform((v) => (v === "" ? null : (v ?? null))),
    primaryPosition: playerPositionSchema,
    secondaryPositions: z.array(playerPositionSchema).default([]),
    skillRating: z.coerce
      .number()
      .int("Nota deve ser inteira.")
      .min(1, "Nota mínima é 1.")
      .max(5, "Nota máxima é 5."),
    isGoalkeeper: z.boolean().default(false),
    isActive: z.boolean().default(true),
    notes: z
      .string()
      .trim()
      .max(500, "Observações muito longas.")
      .optional()
      .nullable()
      .transform((v) => (v === "" ? null : (v ?? null))),
  })
  .superRefine((value, ctx) => {
    const uniqueSecondary = new Set(value.secondaryPositions);
    if (uniqueSecondary.size !== value.secondaryPositions.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["secondaryPositions"],
        message: "Posições secundárias não podem ser duplicadas.",
      });
    }
    if (value.secondaryPositions.includes(value.primaryPosition)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["secondaryPositions"],
        message: "Posição secundária não pode ser igual à principal.",
      });
    }
  });

export type PlayerInputSchema = z.infer<typeof playerInputSchema>;
