import { describe, expect, it } from "vitest";
import { roundInputSchema } from "./validation";

describe("roundInputSchema", () => {
  it("aceita dados válidos", () => {
    const result = roundInputSchema.safeParse({
      roundDate: "2026-12-10",
      status: "draft",
      teamCount: 2,
      playersPerTeam: 7,
      notes: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejeita menos de 2 equipes", () => {
    const result = roundInputSchema.safeParse({
      roundDate: "2026-12-10",
      status: "draft",
      teamCount: 1,
      playersPerTeam: 7,
      notes: "",
    });
    expect(result.success).toBe(false);
  });

  it("normaliza observações vazias para null", () => {
    const result = roundInputSchema.parse({
      roundDate: "2026-12-10",
      status: "draft",
      teamCount: 2,
      playersPerTeam: 7,
      notes: "  ",
    });
    expect(result.notes).toBeNull();
  });
});
