import { describe, expect, it } from "vitest";
import { computePlayerStats, topScorers } from "./compute";

describe("computePlayerStats", () => {
  it("computes goals and W/D/L for finished 2-team matches", () => {
    const stats = computePlayerStats({
      rounds: [{ id: "r1", round_date: "2026-12-01", status: "completed" }],
      matches: [{ id: "m1", round_id: "r1", status: "finished" }],
      matchTeams: [
        { match_id: "m1", team_id: "t1" },
        { match_id: "m1", team_id: "t2" },
      ],
      goals: [
        { match_id: "m1", team_id: "t1", player_id: "p1", goal_type: "regular" },
        { match_id: "m1", team_id: "t1", player_id: "p1", goal_type: "penalty" },
        { match_id: "m1", team_id: "t2", player_id: "p2", goal_type: "own_goal" },
      ],
      teamPlayers: [
        { team_id: "t1", round_id: "r1", player_id: "p1" },
        { team_id: "t2", round_id: "r1", player_id: "p2" },
      ],
      attendance: [
        { round_id: "r1", player_id: "p1", status: "confirmed" },
        { round_id: "r1", player_id: "p2", status: "confirmed" },
      ],
      teams: [
        { id: "t1", round_id: "r1", team_index: 0, name: "A" },
        { id: "t2", round_id: "r1", team_index: 1, name: "B" },
      ],
    });
    const p1 = stats.get("p1");
    const p2 = stats.get("p2");
    expect(p1?.goals).toBe(2);
    expect(p1?.wins).toBe(1);
    expect(p2?.ownGoals).toBe(1);
    expect(p2?.losses).toBe(1);
    expect(topScorers(stats)[0]?.playerId).toBe("p1");
  });
});
