import { describe, expect, it } from "vitest";
import { playerInputSchema } from "./validation";

const valid = {
  name: "João Silva",
  nickname: "João",
  primaryPosition: "meia" as const,
  secondaryPositions: ["lateral" as const],
  skillRating: 4,
  isGoalkeeper: false,
  isActive: true,
  notes: "",
};

describe("playerInputSchema", () => {
  it("aceita dados válidos", () => {
    const result = playerInputSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("rejeita nota abaixo de 1", () => {
    const result = playerInputSchema.safeParse({ ...valid, skillRating: 0 });
    expect(result.success).toBe(false);
  });

  it("rejeita nota acima de 5", () => {
    const result = playerInputSchema.safeParse({ ...valid, skillRating: 6 });
    expect(result.success).toBe(false);
  });

  it("rejeita nota não inteira", () => {
    const result = playerInputSchema.safeParse({ ...valid, skillRating: 3.5 });
    expect(result.success).toBe(false);
  });

  it("rejeita secundária igual à principal", () => {
    const result = playerInputSchema.safeParse({
      ...valid,
      primaryPosition: "meia",
      secondaryPositions: ["meia"],
    });
    expect(result.success).toBe(false);
  });

  it("rejeita secundárias duplicadas", () => {
    const result = playerInputSchema.safeParse({
      ...valid,
      secondaryPositions: ["lateral", "lateral"],
    });
    expect(result.success).toBe(false);
  });

  it("normaliza apelido vazio para null", () => {
    const result = playerInputSchema.parse({ ...valid, nickname: "" });
    expect(result.nickname).toBeNull();
  });
});
