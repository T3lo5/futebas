import { describe, expect, it } from "vitest";
import { computeMatchScore } from "./score";

const g = (teamId: string, goalType: "regular" | "own_goal" | "penalty" = "regular") => ({
  id: "g",
  matchId: "m",
  teamId,
  playerId: "p",
  roundId: "r",
  goalType,
  minute: null,
  createdAt: "",
});

describe("computeMatchScore", () => {
  it("sums regular and penalty goals for team", () => {
    const score = computeMatchScore(["a", "b"], [g("a"), g("a", "penalty"), g("b")]);
    expect(score).toEqual({ a: 2, b: 1 });
  });

  it("counts own goal for opponent in 2-team match", () => {
    const score = computeMatchScore(["a", "b"], [g("a", "own_goal")]);
    expect(score).toEqual({ a: 0, b: 1 });
  });
});
