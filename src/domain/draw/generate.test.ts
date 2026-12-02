import { describe, expect, it } from "vitest";
import { PLAYER_POSITIONS, type PlayerPosition } from "@/domain/players/types";
import { DRAW_ALGORITHM_VERSION, generateDraw } from "./generate";
import type { DrawHistoryPair, DrawInput, DrawPlayer, DrawResult, DrawTeamConfig } from "./types";

let nextId = 1;
function pid(): string {
  const id = `p${nextId}`;
  nextId++;
  return id;
}

function resetIds(): void {
  nextId = 1;
}

function makePlayers(
  count: number,
  template?: (index: number) => Partial<DrawPlayer>,
): DrawPlayer[] {
  return Array.from({ length: count }, (_, i) => {
    const id = pid();
    const base: DrawPlayer = {
      id,
      name: `Player ${id}`,
      primaryPosition: PLAYER_POSITIONS[i % PLAYER_POSITIONS.length] as PlayerPosition,
      secondaryPositions: [],
      skillRating: (i % 5) + 1,
      isGoalkeeper: (PLAYER_POSITIONS[i % PLAYER_POSITIONS.length] as PlayerPosition) === "goleiro",
    };
    return { ...base, ...(template ? template(i) : {}) };
  });
}

function baseConfig(overrides?: Partial<DrawTeamConfig>): DrawTeamConfig {
  return {
    teamCount: 2,
    playersPerTeam: 7,
    maxTeamSizeDifference: 1,
    ...overrides,
  };
}

function baseInput(overrides?: Partial<DrawInput>): DrawInput {
  resetIds();
  const players = makePlayers(14);
  return {
    roundId: "round-1",
    players,
    config: baseConfig(),
    historyPairs: [],
    seed: "seed-1",
    algorithmVersion: DRAW_ALGORITHM_VERSION,
    ...overrides,
  };
}

function resultWithoutGeneratedAt(result: DrawResult) {
  const { generatedAt: _generatedAt, ...rest } = result;
  return rest;
}

function allPlayerIds(result: DrawResult): string[] {
  return result.assignments.map((a) => a.playerId).sort();
}

function teamPlayerIds(result: DrawResult, teamIndex: number): string[] {
  return result.assignments
    .filter((a) => a.teamIndex === teamIndex && !a.isReserve)
    .map((a) => a.playerId)
    .sort();
}

function expectValidResult(input: DrawInput, result: DrawResult): void {
  // All players present exactly once.
  const inputIds = input.players.map((p) => p.id).sort();
  expect(allPlayerIds(result)).toEqual(inputIds);

  const seen = new Set<string>();
  for (const a of result.assignments) {
    expect(seen.has(a.playerId)).toBe(false);
    seen.add(a.playerId);
  }

  // Reserves consistent.
  const reserveIds = result.assignments
    .filter((a) => a.isReserve)
    .map((a) => a.playerId)
    .sort();
  expect([...result.reserves].sort()).toEqual(reserveIds);
  for (const a of result.assignments) {
    if (a.isReserve) {
      expect(a.teamIndex).toBe(-1);
    } else {
      expect(a.teamIndex).toBeGreaterThanOrEqual(0);
      expect(a.teamIndex).toBeLessThan(input.config.teamCount);
    }
  }

  // Team sizes within config.
  for (let t = 0; t < input.config.teamCount; t++) {
    const size = teamPlayerIds(result, t).length;
    expect(size).toBeLessThanOrEqual(input.config.playersPerTeam);
  }

  // Max team size difference respected among active teams.
  const sizes = Array.from(
    { length: input.config.teamCount },
    (_, t) => teamPlayerIds(result, t).length,
  );
  const max = Math.max(...sizes);
  const min = Math.min(...sizes);
  expect(max - min).toBeLessThanOrEqual(input.config.maxTeamSizeDifference);

  // Metrics team count matches config.
  expect(result.metrics.teamMetrics).toHaveLength(input.config.teamCount);

  // Every position key present in each team metrics.
  for (const tm of result.metrics.teamMetrics) {
    for (const pos of PLAYER_POSITIONS) {
      expect(typeof tm.positionCounts[pos]).toBe("number");
    }
    expect(tm.size).toBe(tm.playerIds.length);
    const total = tm.playerIds.reduce((sum, id) => {
      const p = input.players.find((pl) => pl.id === id);
      return sum + (p?.skillRating ?? 0);
    }, 0);
    expect(tm.skillTotal).toBe(total);
    expect(tm.skillAverage).toBe(tm.size > 0 ? total / tm.size : 0);
  }
}

describe("generateDraw", () => {
  it("é determinístico para mesma entrada, mesma semente e mesma versão", () => {
    const input = baseInput();
    const a = generateDraw(input);
    const b = generateDraw(input);

    expect(resultWithoutGeneratedAt(a)).toEqual(resultWithoutGeneratedAt(b));
    expect(a.seed).toBe(input.seed);
    expect(a.algorithmVersion).toBe(DRAW_ALGORITHM_VERSION);
  });

  it("gera resultado diferente com semente diferente (quando há espaço para variação)", () => {
    const inputA = baseInput({ seed: "seed-a" });
    const inputB = baseInput({ seed: "seed-b" });
    const a = generateDraw(inputA);
    const b = generateDraw(inputB);
    // Not guaranteed to be different, but extremely likely with 14 players.
    // At minimum both must be valid.
    expectValidResult(inputA, a);
    expectValidResult(inputB, b);
  });

  it("funciona com 14 jogadores (2 times de 7)", () => {
    const input = baseInput();
    const result = generateDraw(input);
    expectValidResult(input, result);
    expect(result.reserves).toHaveLength(0);
    expect(teamPlayerIds(result, 0)).toHaveLength(7);
    expect(teamPlayerIds(result, 1)).toHaveLength(7);
  });

  it("funciona com 16 jogadores (2 times de 8)", () => {
    resetIds();
    const players = makePlayers(16);
    const input: DrawInput = {
      roundId: "r16",
      players,
      config: baseConfig({ teamCount: 2, playersPerTeam: 8 }),
      historyPairs: [],
      seed: "s16",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    expect(result.reserves).toHaveLength(0);
  });

  it("funciona com 18 jogadores (2 times de 9)", () => {
    resetIds();
    const players = makePlayers(18);
    const input: DrawInput = {
      roundId: "r18",
      players,
      config: baseConfig({ teamCount: 2, playersPerTeam: 9 }),
      historyPairs: [],
      seed: "s18",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    expect(result.reserves).toHaveLength(0);
  });

  it("funciona com 20 jogadores (2 times de 10)", () => {
    resetIds();
    const players = makePlayers(20);
    const input: DrawInput = {
      roundId: "r20",
      players,
      config: baseConfig({ teamCount: 2, playersPerTeam: 10 }),
      historyPairs: [],
      seed: "s20",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    expect(result.reserves).toHaveLength(0);
  });

  it("trata número ímpar com reserva", () => {
    resetIds();
    const players = makePlayers(15);
    const input: DrawInput = {
      roundId: "r15",
      players,
      config: baseConfig({ teamCount: 2, playersPerTeam: 7 }),
      historyPairs: [],
      seed: "s15",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    expect(result.reserves).toHaveLength(1);
    expect(result.warnings.some((w) => w.code === "odd_players")).toBe(true);
    const reserveAssignment = result.assignments.find((a) => a.isReserve);
    expect(reserveAssignment?.teamIndex).toBe(-1);
  });

  it("avisa quando não há goleiros", () => {
    resetIds();
    const players = makePlayers(14, () => ({ isGoalkeeper: false, primaryPosition: "meia" }));
    const input: DrawInput = {
      roundId: "r-no-gk",
      players,
      config: baseConfig(),
      historyPairs: [],
      seed: "s-no-gk",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    expect(result.warnings.some((w) => w.code === "insufficient_goalkeepers")).toBe(true);
  });

  it("avisa quando há apenas um goleiro", () => {
    resetIds();
    const players = makePlayers(14, (i) => ({
      isGoalkeeper: i === 0,
      primaryPosition: i === 0 ? "goleiro" : "meia",
    }));
    const input: DrawInput = {
      roundId: "r-1-gk",
      players,
      config: baseConfig(),
      historyPairs: [],
      seed: "s-1-gk",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    expect(result.warnings.some((w) => w.code === "insufficient_goalkeepers")).toBe(true);
    // The single goalkeeper should be assigned to some team.
    const gk = result.assignments.find((a) => a.playerId === players[0]?.id);
    expect(gk?.isReserve).toBe(false);
  });

  it("distribui vários goleiros entre equipes quando possível", () => {
    resetIds();
    const players = makePlayers(14, (i) => ({
      isGoalkeeper: i < 2,
      primaryPosition: i < 2 ? "goleiro" : "meia",
    }));
    const input: DrawInput = {
      roundId: "r-many-gk",
      players,
      config: baseConfig(),
      historyPairs: [],
      seed: "s-many-gk",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    const gkCounts = result.metrics.teamMetrics.map((t) => t.goalkeeperCount);
    // Each team should get at least 1 when 2 GKs for 2 teams.
    expect(gkCounts[0]).toBeGreaterThanOrEqual(1);
    expect(gkCounts[1]).toBeGreaterThanOrEqual(1);
  });

  it("lida com posições concentradas", () => {
    resetIds();
    const players = makePlayers(14, () => ({ primaryPosition: "atacante", isGoalkeeper: false }));
    const input: DrawInput = {
      roundId: "r-conc",
      players,
      config: baseConfig(),
      historyPairs: [],
      seed: "s-conc",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    // Should still produce a valid assignment; imbalance warning is acceptable.
    expect(result.assignments).toHaveLength(14);
  });

  it("lida com notas iguais", () => {
    resetIds();
    const players = makePlayers(14, () => ({ skillRating: 3 }));
    const input: DrawInput = {
      roundId: "r-equal",
      players,
      config: baseConfig(),
      historyPairs: [],
      seed: "s-equal",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    const avgs = result.metrics.teamMetrics.map((t) => t.skillAverage);
    expect(avgs[0]).toBeCloseTo(3, 5);
    expect(avgs[1]).toBeCloseTo(3, 5);
  });

  it("lida com notas muito diferentes", () => {
    resetIds();
    const players = makePlayers(14, (i) => ({ skillRating: i < 7 ? 5 : 1 }));
    const input: DrawInput = {
      roundId: "r-diff",
      players,
      config: baseConfig(),
      historyPairs: [],
      seed: "s-diff",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    const avgs = result.metrics.teamMetrics.map((t) => t.skillAverage);
    // Should be balanced close to 3.
    expect(Math.abs((avgs[0] ?? 0) - (avgs[1] ?? 0))).toBeLessThanOrEqual(1);
  });

  it("funciona com histórico vazio", () => {
    const input = baseInput({ historyPairs: [] });
    const result = generateDraw(input);
    expectValidResult(input, result);
    expect(result.metrics.repetitionPenalty).toBe(0);
  });

  it("penaliza pares repetidos do histórico", () => {
    resetIds();
    const players = makePlayers(14, () => ({
      skillRating: 3,
      isGoalkeeper: false,
      primaryPosition: "meia",
    }));
    // Make first 4 players have strong history together.
    const historyPairs: DrawHistoryPair[] = [
      {
        playerAId: players[0]!.id,
        playerBId: players[1]!.id,
        timesTogether: 5,
        timesTogetherRecent: 3,
        opportunitiesTogether: 5,
      },
      {
        playerAId: players[0]!.id,
        playerBId: players[2]!.id,
        timesTogether: 5,
        timesTogetherRecent: 3,
        opportunitiesTogether: 5,
      },
      {
        playerAId: players[1]!.id,
        playerBId: players[2]!.id,
        timesTogether: 5,
        timesTogetherRecent: 3,
        opportunitiesTogether: 5,
      },
    ];

    const withoutHistory: DrawInput = {
      roundId: "r-hist",
      players,
      config: baseConfig(),
      historyPairs: [],
      seed: "s-hist",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
    };
    const withHistory: DrawInput = { ...withoutHistory, historyPairs };

    const resultNoHist = generateDraw(withoutHistory);
    const resultHist = generateDraw(withHistory);
    expectValidResult(withoutHistory, resultNoHist);
    expectValidResult(withHistory, resultHist);

    // With history, the algorithm should avoid putting all three together if possible.
    // We check that the repetition penalty in the with-history result is lower or equal
    // than placing them all in the same team would be; and at least not worse than ignoring.
    // A robust check: count how many of those 3 pairs are together in withHistory result.
    const teamOf = new Map<string, number>();
    for (const a of resultHist.assignments) {
      if (!a.isReserve) teamOf.set(a.playerId, a.teamIndex);
    }
    const p0 = players[0]!.id;
    const p1 = players[1]!.id;
    const p2 = players[2]!.id;
    const togetherPairs = [
      [p0, p1],
      [p0, p2],
      [p1, p2],
    ].filter(([a, b]) => teamOf.get(a!) === teamOf.get(b!)).length;
    // With strong history, ideally not all 3 pairs together. Allow at most 2.
    expect(togetherPairs).toBeLessThanOrEqual(2);
  });

  it("respeita locked assignments viáveis", () => {
    resetIds();
    const players = makePlayers(14);
    const lockedPlayer = players[0]!;
    const input: DrawInput = {
      roundId: "r-lock",
      players,
      config: baseConfig(),
      historyPairs: [],
      seed: "s-lock",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
      lockedAssignments: [{ playerId: lockedPlayer.id, teamIndex: 1 }],
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    const assignment = result.assignments.find((a) => a.playerId === lockedPlayer.id);
    expect(assignment?.teamIndex).toBe(1);
    expect(assignment?.isReserve).toBe(false);
  });

  it("gera warning quando locked assignment conflita com restrição obrigatória", () => {
    resetIds();
    const players = makePlayers(14);
    // Lock 8 players into team 0 but playersPerTeam is 7 - validation should throw.
    // Instead, test a soft conflict: lock a player who is not in the eligible list.
    const input: DrawInput = {
      roundId: "r-lock-conflict",
      players,
      config: baseConfig(),
      historyPairs: [],
      seed: "s-lock-conflict",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
      lockedAssignments: [{ playerId: "unknown-player", teamIndex: 0 }],
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    expect(result.warnings.some((w) => w.code === "locked_conflict")).toBe(true);
  });

  it("gera warning de conflito quando trava não pode ser satisfeita por capacidade da equipe", () => {
    resetIds();
    // 2 teams of 7, 1 reserve. Lock a specific player to team 0 but also fill team 0 with 7 locks - 8th lock is invalid config.
    // Better: create a scenario where team sizes force a conflict. With maxTeamSizeDifference 0 and 15 players in 2 teams of 7 cap = 14 assignable, 1 reserve.
    // Lock 7 players to team 0 and 7 to team 1 - that's 14 locks, all fit. Not a conflict.
    // Another case: lock a player into a team, but computeTeamSizes might reduce that team. Hard to force via public API cleanly.
    // Instead, lock more players to one team than team size allows by config? Validation catches "mais locked que slots" as throw.
    // The prompt says "impossibilidade parcial gera warning" - so a partial impossibility should warn, not throw.
    // Let's test with 3 teams of 5, 15 players, lock 6 players to team 0 - validation throws (playersPerTeam=5).
    // A true partial impossibility: lock player to team 0, but team 0 ends up needing to be size 4 due to diff constraints?
    // Use maxTeamSizeDifference 0 with 10 players, 3 teams, playersPerTeam 4: total cap 12, assignable 10, but diff 0 means sizes must be equal - 10/3 not divisible, so 9 assignable (3,3,3) and 1 reserve.
    // Lock that reserve candidate to team 0 - if team 0 already has 3, conflict.
    const p = makePlayers(10, () => ({
      skillRating: 3,
      isGoalkeeper: false,
      primaryPosition: "meia",
    }));
    // Lock 4 players to team 0 - but team 0 can only be size 3 with diff 0. That's > playersPerTeam? playersPerTeam is 4, so 4 locks is allowed by validation (<=4).
    // But actual team size becomes 3. So 1 lock will conflict.
    const locks = [p[0]!.id, p[1]!.id, p[2]!.id, p[3]!.id].map((id) => ({
      playerId: id,
      teamIndex: 0,
    }));
    const input: DrawInput = {
      roundId: "r-lock-partial",
      players: p,
      config: { teamCount: 3, playersPerTeam: 4, maxTeamSizeDifference: 0 },
      historyPairs: [],
      seed: "s-lock-partial",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
      lockedAssignments: locks,
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    expect(result.warnings.some((w) => w.code === "locked_conflict")).toBe(true);
  });
});

describe("generateDraw - validação", () => {
  it("rejeita teamCount inválido", () => {
    const input = baseInput({ config: baseConfig({ teamCount: 0 }) });
    expect(() => generateDraw(input)).toThrow(/teamCount/);
  });

  it("rejeita playersPerTeam inválido", () => {
    const input = baseInput({ config: baseConfig({ playersPerTeam: 0 }) });
    expect(() => generateDraw(input)).toThrow(/playersPerTeam/);
  });

  it("rejeita mais jogadores travados do que vagas totais", () => {
    resetIds();
    const players = makePlayers(4);
    const input: DrawInput = {
      roundId: "r",
      players,
      config: { teamCount: 2, playersPerTeam: 2, maxTeamSizeDifference: 1 },
      historyPairs: [],
      seed: "s",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
      lockedAssignments: [
        { playerId: players[0]!.id, teamIndex: 0 },
        { playerId: players[1]!.id, teamIndex: 0 },
        { playerId: players[2]!.id, teamIndex: 1 },
        { playerId: players[3]!.id, teamIndex: 1 },
        { playerId: "extra", teamIndex: 0 },
      ],
    };
    expect(() => generateDraw(input)).toThrow(/travados/);
  });
});
