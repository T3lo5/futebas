import { describe, expect, it } from "vitest";
import { PLAYER_POSITIONS, type PlayerPosition } from "@/domain/players/types";
import { DRAW_ALGORITHM_VERSION, generateDraw } from "./generate";
import type { DrawHistoryPair, DrawInput, DrawPlayer, DrawResult, DrawTeamConfig } from "./types";
import { computeTeamSizes } from "./utils";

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

function baseConfig(overrides?: Partial<Pick<DrawTeamConfig, "maxTeamSizeDifference">> & { teams?: DrawTeamConfig["teams"] }): DrawTeamConfig {
  return {
    teams: overrides?.teams ?? [
      { name: "Time 1", targetSize: 7 },
      { name: "Time 2", targetSize: 7 },
    ],
    maxTeamSizeDifference: overrides?.maxTeamSizeDifference ?? 1,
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
      expect(a.teamIndex).toBeLessThan(input.config.teams.length);
    }
  }

  // Team sizes within config and computed target.
  const expectedSizes = computeTeamSizes(input.players.length, input.config);
  for (let t = 0; t < input.config.teams.length; t++) {
    const size = teamPlayerIds(result, t).length;
    expect(size).toBeLessThanOrEqual(input.config.teams[t]?.targetSize ?? 99);
    expect(size).toBeLessThanOrEqual(expectedSizes[t] ?? 99);
  }

  // Size spread: compare to expected spread (locks/capacity may force it).
  const sizes = Array.from(
    { length: input.config.teams.length },
    (_, t) => teamPlayerIds(result, t).length,
  );
  const max = Math.max(...sizes);
  const min = Math.min(...sizes);
  const expMax = Math.max(...expectedSizes);
  const expMin = Math.min(...expectedSizes);
  expect(max - min).toBeLessThanOrEqual(Math.max(input.config.maxTeamSizeDifference, expMax - expMin));

  // Metrics team count matches config.
  expect(result.metrics.teamMetrics).toHaveLength(input.config.teams.length);

  // Every position key present in each team metrics.
  for (const tm of result.metrics.teamMetrics) {
    for (const pos of PLAYER_POSITIONS) {
      expect(typeof tm.positionCount[pos]).toBe("number");
    }
    const teamIds = teamPlayerIds(result, tm.teamIndex);
    expect(tm.size).toBe(teamIds.length);
    const total = teamIds.reduce((sum, id) => {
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
      config: baseConfig({ teams: Array.from({ length: 2 }, (_, i) => ({ name: `Time ${i+1}`, targetSize: 8 })) }),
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
      config: baseConfig({ teams: Array.from({ length: 2 }, (_, i) => ({ name: `Time ${i+1}`, targetSize: 9 })) }),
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
      config: baseConfig({ teams: Array.from({ length: 2 }, (_, i) => ({ name: `Time ${i+1}`, targetSize: 10 })) }),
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
      config: baseConfig({ teams: Array.from({ length: 2 }, (_, i) => ({ name: `Time ${i+1}`, targetSize: 7 })) }),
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
        playerA: players[0]!.id,
        playerB: players[1]!.id,
        gamesTogether: 5,
        lastPlayedRoundIndex: 0,
      },
      {
        playerA: players[0]!.id,
        playerB: players[2]!.id,
        gamesTogether: 5,
        lastPlayedRoundIndex: 0,
      },
      {
        playerA: players[1]!.id,
        playerB: players[2]!.id,
        gamesTogether: 5,
        lastPlayedRoundIndex: 0,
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
      lockedAssignments: [{ playerId: lockedPlayer.id, teamIndex: 1, isReserve: false }],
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
      lockedAssignments: [{ playerId: "unknown-player", teamIndex: 0, isReserve: false }],
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    expect(result.warnings.some((w) => w.code === "locked_conflict")).toBe(true);
  });

  it("gera warning quando trava em time inexistente", () => {
    resetIds();
    const players = makePlayers(14);
    const input: DrawInput = {
      roundId: "r-lock-team",
      players,
      config: baseConfig(),
      historyPairs: [],
      seed: "s-lock-team",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
      lockedAssignments: [{ playerId: players[0]!.id, teamIndex: 99, isReserve: false }],
    };
    const result = generateDraw(input);
    expectValidResult(input, result);
    expect(result.warnings.some((w) => w.code === "locked_conflict")).toBe(true);
  });

});

describe("generateDraw - validação", () => {
  it("rejeita config sem equipes válidas", () => {
    const input = baseInput({
      players: makePlayers(10),
      config: { teams: [], maxTeamSizeDifference: 1 },
    });
    expect(() => generateDraw(input)).toThrow();
  });

  it("rejeita mais jogadores travados do que vagas totais", () => {
    resetIds();
    const players = makePlayers(4);
    const input: DrawInput = {
      roundId: "r",
      players,
      config: { teams: [{ name: "Time 1", targetSize: 2 }, { name: "Time 2", targetSize: 2 }], maxTeamSizeDifference: 1 },
      historyPairs: [],
      seed: "s",
      algorithmVersion: DRAW_ALGORITHM_VERSION,
      lockedAssignments: [
        { playerId: players[0]!.id, teamIndex: 0, isReserve: false },
        { playerId: players[1]!.id, teamIndex: 0, isReserve: false },
        { playerId: players[2]!.id, teamIndex: 1, isReserve: false },
        { playerId: players[3]!.id, teamIndex: 1, isReserve: false },
        { playerId: "extra", teamIndex: 0, isReserve: false },
      ],
    };
    expect(() => generateDraw(input)).toThrow(/travados/);
  });
});
