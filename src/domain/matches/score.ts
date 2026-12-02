import type { Goal } from "./types";

export function computeMatchScore(teamIds: string[], goals: Goal[]): Record<string, number> {
  const score: Record<string, number> = {};
  for (const id of teamIds) score[id] = 0;

  for (const g of goals) {
    if (g.goalType === "own_goal") {
      if (teamIds.length === 2) {
        const opponent = teamIds.find((id) => id !== g.teamId);
        if (opponent) score[opponent] = (score[opponent] ?? 0) + 1;
      }
      // For >2 teams, own goal is not attributed to a specific opponent.
      continue;
    }
    if (g.teamId in score) {
      score[g.teamId] = (score[g.teamId] ?? 0) + 1;
    }
  }

  return score;
}
