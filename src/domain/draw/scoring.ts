import { PLAYER_POSITIONS, type PlayerPosition } from "@/domain/players/types";
import type {
  DrawMetrics,
  DrawPlayer,
  DrawTeamConfig,
  DrawTeamMetrics,
  DrawWarning,
} from "./types";
import { buildTeamMetrics, createEmptyPositionCounts, variance } from "./utils";
import { pairRepetitionPenalty, type HistoryLookup } from "./history";

/**
 * Cost weights. These are domain constants, not user-facing tuning knobs.
 *
 * - W_SKILL: skill average variance is typically small (0–4 for 1..5 ratings),
 *   so it is weighted up to make skill balance a primary objective.
 * - W_POSITION: position deficits matter, but are softer because secondary
 *   positions provide flexibility and real matches tolerate some imbalance.
 * - W_GOALKEEPER: goalkeeper distribution is important and easy to perceive;
 *   penalize teams without a goalkeeper when distribution is possible.
 * - W_HISTORY: repetition is a soft objective. It should influence the draw
 *   but not dominate skill/goalkeeper balance.
 */
export const W_SKILL = 10;
export const W_POSITION = 5;
export const W_GOALKEEPER = 20;
export const W_HISTORY = 3;

export type InternalSolution = {
  teams: string[][]; // teamIndex -> playerIds
  reserves: string[];
};

export function buildPlayersById(players: DrawPlayer[]): Map<string, DrawPlayer> {
  return new Map(players.map((p) => [p.id, p]));
}

export function computeSkillImbalance(teamMetrics: DrawTeamMetrics[]): number {
  if (teamMetrics.length === 0) return 0;
  const averages = teamMetrics.map((t) => t.skillAverage);
  const avgVariance = variance(averages);

  // When team sizes differ, also account for total-skill spread normalized by size.
  const sizes = teamMetrics.map((t) => t.size);
  const maxSize = Math.max(1, ...sizes);
  const minSize = Math.min(...sizes);
  let sizeAdjusted = 0;
  if (maxSize !== minSize) {
    const normalizedTotals = teamMetrics.map((t) => (t.size > 0 ? t.skillTotal / maxSize : 0));
    sizeAdjusted = variance(normalizedTotals);
  }

  return avgVariance + sizeAdjusted;
}

type PositionNeed = {
  position: PlayerPosition;
  idealPerTeam: number;
};

function computeIdealPositionPerTeam(players: DrawPlayer[], teamSizes: number[]): PositionNeed[] {
  // Ideal distribution based on primary positions, scaled to each team's size.
  // We return the global per-team ideal for a team of average size; per-team
  // scaling is applied during deficit calculation.
  const totals = createEmptyPositionCounts();
  for (const p of players) {
    totals[p.primaryPosition] += 1;
  }
  const avgSize =
    teamSizes.length > 0 ? teamSizes.reduce((a, b) => a + b, 0) / teamSizes.length : 0;
  const totalPlayers = players.length;

  return PLAYER_POSITIONS.map((position) => {
    const count = totals[position];
    // Ideal per team proportional to team size; use average size as baseline.
    const idealPerTeam = totalPlayers > 0 ? (count / totalPlayers) * avgSize : 0;
    return { position, idealPerTeam };
  });
}

export function computePositionImbalance(
  teams: string[][],
  playersById: Map<string, DrawPlayer>,
  allAssignedPlayers: DrawPlayer[],
): number {
  if (teams.length === 0) return 0;

  const teamSizes = teams.map((t) => t.length);
  const ideals = computeIdealPositionPerTeam(allAssignedPlayers, teamSizes);
  const totalAssigned = allAssignedPlayers.length;

  let totalDeficit = 0;

  for (let teamIndex = 0; teamIndex < teams.length; teamIndex++) {
    const teamIds = teams[teamIndex] ?? [];
    const teamSize = teamIds.length;
    const counts = createEmptyPositionCounts();
    for (const id of teamIds) {
      const p = playersById.get(id);
      if (p) counts[p.primaryPosition] += 1;
    }

    // For each position, compute ideal for this specific team size.
    const deficits: Array<{ position: PlayerPosition; deficit: number }> = [];
    for (const need of ideals) {
      const totalForPosition = allAssignedPlayers.filter(
        (p) => p.primaryPosition === need.position,
      ).length;
      const idealForTeam = totalAssigned > 0 ? (totalForPosition / totalAssigned) * teamSize : 0;
      // We care about being short; excess is less harmful but slight penalty.
      const actual = counts[need.position];
      const deficit = idealForTeam - actual;
      if (deficit > 0.5) {
        deficits.push({ position: need.position, deficit });
      } else if (deficit < -1.5) {
        // Mild penalty for over-concentration.
        totalDeficit += Math.abs(deficit) * 0.25;
      }
    }

    // Allow secondary positions to cover deficits. Each player can cover at most
    // one deficit via a secondary position (no duplication).
    const usedAsFlex = new Set<string>();
    // Sort deficits largest first for deterministic greedy fill.
    deficits.sort((a, b) => b.deficit - a.deficit || a.position.localeCompare(b.position));

    for (const d of deficits) {
      let remaining = d.deficit;
      for (const id of teamIds) {
        if (remaining <= 0.5) break;
        if (usedAsFlex.has(id)) continue;
        const p = playersById.get(id);
        if (!p) continue;
        if (p.primaryPosition === d.position) continue;
        if (p.secondaryPositions.includes(d.position)) {
          usedAsFlex.add(id);
          remaining -= 1;
        }
      }
      if (remaining > 0) {
        totalDeficit += remaining * remaining;
      }
    }
  }

  return totalDeficit;
}

export function computeGoalkeeperPenalty(
  teamMetrics: DrawTeamMetrics[],
  allAssignedPlayers: DrawPlayer[],
): number {
  if (teamMetrics.length === 0) return 0;
  const totalGoalkeepers = allAssignedPlayers.filter((p) => p.isGoalkeeper).length;
  const teamCount = teamMetrics.length;

  if (totalGoalkeepers === 0) {
    // No goalkeepers available: penalty reflects the unavoidable gap but
    // should not explode. One penalty unit per team missing a GK.
    return teamCount;
  }

  let penalty = 0;
  const idealPerTeam = totalGoalkeepers / teamCount;

  for (const t of teamMetrics) {
    if (t.goalkeeperCount === 0) {
      // Missing a goalkeeper when some exist is bad.
      penalty += 2;
    }
    // Penalize deviation from ideal distribution.
    const diff = Math.abs(t.goalkeeperCount - idealPerTeam);
    if (diff > 1) {
      penalty += (diff - 1) * 0.5;
    }
    // Extra penalty for hoarding goalkeepers in one team when others lack.
    if (t.goalkeeperCount > 1 && idealPerTeam <= 1.5) {
      penalty += (t.goalkeeperCount - 1) * 0.5;
    }
  }

  return penalty;
}

export function computeRepetitionPenalty(teams: string[][], history: HistoryLookup): number {
  let penalty = 0;
  for (const team of teams) {
    for (let i = 0; i < team.length; i++) {
      for (let j = i + 1; j < team.length; j++) {
        const a = team[i];
        const b = team[j];
        if (a !== undefined && b !== undefined) {
          penalty += pairRepetitionPenalty(a, b, history);
        }
      }
    }
  }
  return penalty;
}

export type ScoreResult = {
  totalCost: number;
  skillImbalance: number;
  positionImbalance: number;
  goalkeeperPenalty: number;
  repetitionPenalty: number;
};

export function scoreSolution(
  solution: InternalSolution,
  playersById: Map<string, DrawPlayer>,
  history: HistoryLookup,
): ScoreResult {
  const assignedIds = new Set(solution.teams.flat());
  const allAssignedPlayers = Array.from(assignedIds)
    .map((id) => playersById.get(id))
    .filter((p): p is DrawPlayer => p !== undefined);

  const teamMetrics = solution.teams.map((ids, i) => buildTeamMetrics(i, ids, playersById));

  const skillImbalance = computeSkillImbalance(teamMetrics);
  const positionImbalance = computePositionImbalance(
    solution.teams,
    playersById,
    allAssignedPlayers,
  );
  const goalkeeperPenalty = computeGoalkeeperPenalty(teamMetrics, allAssignedPlayers);
  const repetitionPenalty = computeRepetitionPenalty(solution.teams, history);

  const totalCost =
    W_SKILL * skillImbalance +
    W_POSITION * positionImbalance +
    W_GOALKEEPER * goalkeeperPenalty +
    W_HISTORY * repetitionPenalty;

  return {
    totalCost,
    skillImbalance,
    positionImbalance,
    goalkeeperPenalty,
    repetitionPenalty,
  };
}

export function buildMetrics(
  solution: InternalSolution,
  playersById: Map<string, DrawPlayer>,
  history: HistoryLookup,
): DrawMetrics {
  const score = scoreSolution(solution, playersById, history);
  const teamMetrics = solution.teams.map((ids, i) => buildTeamMetrics(i, ids, playersById));
  return {
    totalCost: score.totalCost,
    skillImbalance: score.skillImbalance,
    positionImbalance: score.positionImbalance,
    goalkeeperPenalty: score.goalkeeperPenalty,
    repetitionPenalty: score.repetitionPenalty,
    teamMetrics,
  };
}

export function buildWarnings(
  solution: InternalSolution,
  playersById: Map<string, DrawPlayer>,
  _config: DrawTeamConfig,
  lockedConflicts: string[],
): DrawWarning[] {
  const warnings: DrawWarning[] = [];
  const assignedIds = solution.teams.flat();
  const assignedPlayers = assignedIds
    .map((id) => playersById.get(id))
    .filter((p): p is DrawPlayer => p !== undefined);

  // Odd/reserve players
  if (solution.reserves.length > 0) {
    warnings.push({
      code: "odd_players",
      message: `${solution.reserves.length} jogador(es) ficaram na reserva por falta de vaga nas equipes.`,
    });
  }

  // Goalkeepers
  const totalGoalkeepers = assignedPlayers.filter((p) => p.isGoalkeeper).length;
  const teamsWithoutGk = solution.teams.filter((team) => {
    return !team.some((id) => playersById.get(id)?.isGoalkeeper);
  }).length;
  if (totalGoalkeepers === 0) {
    warnings.push({
      code: "insufficient_goalkeepers",
      message: "Nenhum goleiro disponível entre os jogadores alocados.",
    });
  } else if (teamsWithoutGk > 0) {
    warnings.push({
      code: "insufficient_goalkeepers",
      message: `${teamsWithoutGk} equipe(s) ficaram sem goleiro; não há goleiros suficientes para distribuir.`,
    });
  }

  // Position imbalance warning - heuristic: if any team is missing 2+ core positions entirely
  const corePositions: PlayerPosition[] = ["zagueiro", "lateral", "meia", "atacante"];
  let teamsWithPositionGaps = 0;
  for (const team of solution.teams) {
    const counts = createEmptyPositionCounts();
    for (const id of team) {
      const p = playersById.get(id);
      if (p) counts[p.primaryPosition] += 1;
    }
    const missingCore = corePositions.filter((pos) => counts[pos] === 0).length;
    if (missingCore >= 2) teamsWithPositionGaps++;
  }
  if (teamsWithPositionGaps > 0) {
    warnings.push({
      code: "position_imbalance",
      message: `${teamsWithPositionGaps} equipe(s) têm lacunas significativas de posições principais.`,
    });
  }

  // Skill imbalance warning
  const teamMetrics = solution.teams.map((ids, i) => buildTeamMetrics(i, ids, playersById));
  if (teamMetrics.length >= 2) {
    const averages = teamMetrics.map((t) => t.skillAverage);
    const maxAvg = Math.max(...averages);
    const minAvg = Math.min(...averages);
    if (maxAvg - minAvg >= 1.0) {
      warnings.push({
        code: "skill_imbalance",
        message: `Diferença de média técnica entre equipes é alta (${(maxAvg - minAvg).toFixed(2)}).`,
      });
    }
  }

  // Locked conflicts
  for (const msg of lockedConflicts) {
    warnings.push({
      code: "locked_conflict",
      message: msg,
    });
  }

  return warnings;
}
