import type {
  DrawMetrics,
  DrawPlayer,
  DrawTeamConfig,
  DrawWarning,
} from "./types";
import {
  ALL_POSITIONS,
  buildTeamMetrics,
  computeTeamSizes,
  createEmptyPositionCounts,
} from "./utils";
import type { HistoryLookup } from "./history";

export type InternalSolution = {
  teams: string[][]; // index = teamIndex, value = playerIds
  reserves: string[];
};

export type ScoreResult = {
  totalCost: number;
  skillImbalance: number;
  positionImbalance: number;
  goalkeeperPenalty: number;
  repetitionPenalty: number;
};

const W_SKILL = 1.0;
const W_POSITION = 0.7;
const W_GOALKEEPER = 3.0;
const W_HISTORY = 0.9;

export function buildPlayersById(players: DrawPlayer[]): Map<string, DrawPlayer> {
  return new Map(players.map((p) => [p.id, p]));
}

export function computeSkillImbalance(
  teams: string[][],
  playersById: Map<string, DrawPlayer>,
  teamNames: string[],
): number {
  const teamMetrics = teams.map((t, i) => buildTeamMetrics(i, t, playersById, teamNames[i]));
  const averages = teamMetrics.map((t) => t.skillAverage);
  if (averages.length === 0) return 0;
  const mean = averages.reduce((a, b) => a + b, 0) / averages.length;
  let varianceSum = 0;
  for (const avg of averages) {
    const d = avg - mean;
    varianceSum += d * d;
  }
  return varianceSum / averages.length;
}

export function computePositionImbalance(
  teams: string[][],
  playersById: Map<string, DrawPlayer>,
  teamNames: string[],
): number {
  const teamMetrics = teams.map((t, i) => buildTeamMetrics(i, t, playersById, teamNames[i]));
  if (teamMetrics.length === 0) return 0;

  let imbalance = 0;
  for (const pos of ALL_POSITIONS) {
    const counts = teamMetrics.map((t) => t.positionCount[pos]);
    const mean = counts.reduce((a, b) => a + b, 0) / counts.length;
    let v = 0;
    for (const c of counts) {
      const d = c - mean;
      v += d * d;
    }
    v /= counts.length;
    const weight = pos === "goleiro" ? 1.5 : 1.0;
    imbalance += weight * v;
  }
  return imbalance;
}

export function computeGoalkeeperImbalance(
  teams: string[][],
  playersById: Map<string, DrawPlayer>,
  teamNames: string[],
): number {
  const teamMetrics = teams.map((t, i) => buildTeamMetrics(i, t, playersById, teamNames[i]));
  const teamCount = teams.length;
  if (teamCount === 0) return 0;
  const gkCounts = teamMetrics.map((t) => t.goalkeeperCount);
  const zeroGkTeams = gkCounts.filter((c) => c === 0).length;
  const totalGks = gkCounts.reduce((a, b) => a + b, 0);
  if (totalGks === 0) return zeroGkTeams * 5;
  const idealPerTeam = totalGks / teamCount;
  let variance = 0;
  for (const c of gkCounts) {
    const d = c - idealPerTeam;
    variance += d * d;
  }
  variance /= teamCount;
  const zeroPenalty = zeroGkTeams > 0 && totalGks >= teamCount ? zeroGkTeams * 2 : 0;
  const surplusPenalty = gkCounts
    .filter((c) => c > 1)
    .reduce((acc, c) => acc + (c - 1) * 1.5, 0);
  return variance * 3 + zeroPenalty + surplusPenalty;
}

export function computeRepetitionPenalty(
  teams: string[][],
  history: HistoryLookup | undefined,
): number {
  if (!history) return 0;
  let penalty = 0;
  for (const team of teams) {
    for (let i = 0; i < team.length; i++) {
      for (let j = i + 1; j < team.length; j++) {
        const idA = team[i];
        const idB = team[j];
        if (!idA || !idB) continue;
        penalty += history.getPairPenalty(idA, idB);
      }
    }
  }
  return penalty;
}

export function scoreSolution(
  solution: InternalSolution,
  playersById: Map<string, DrawPlayer>,
  history: HistoryLookup | undefined,
  config: DrawTeamConfig,
): ScoreResult {
  const teams = solution.teams;
  const teamNames = config.teams.map((t) => t.name);
  const skillImbalance = computeSkillImbalance(teams, playersById, teamNames);
  const positionImbalance = computePositionImbalance(teams, playersById, teamNames);
  const goalkeeperImbalance = computeGoalkeeperImbalance(teams, playersById, teamNames);
  const repetitionPenalty = computeRepetitionPenalty(teams, history);
  const assignedCount = teams.reduce((acc, t) => acc + t.length, 0) + solution.reserves.length;
  const targetSizes = computeTeamSizes(assignedCount, config);
  let underfillPenalty = 0;
  for (let i = 0; i < teams.length; i++) {
    const target = targetSizes[i] ?? 0;
    const actual = teams[i]?.length ?? 0;
    const diff = target - actual;
    if (diff !== 0) underfillPenalty += Math.abs(diff) * 200;
  }
  const totalCost =
    W_SKILL * skillImbalance +
    W_POSITION * positionImbalance +
    W_GOALKEEPER * goalkeeperImbalance +
    W_HISTORY * repetitionPenalty +
    underfillPenalty;
  return {
    totalCost,
    skillImbalance,
    positionImbalance,
    goalkeeperPenalty: goalkeeperImbalance,
    repetitionPenalty,
  };
}

export function buildMetrics(
  solution: InternalSolution,
  playersById: Map<string, DrawPlayer>,
  history: HistoryLookup | undefined,
  config: DrawTeamConfig,
  score?: ScoreResult,
): DrawMetrics {
  const teams = solution.teams;
  const teamNames = config.teams.map((t) => t.name);
  const teamMetrics = teams.map((t, idx) => buildTeamMetrics(idx, t, playersById, teamNames[idx]));
  const resolved = score ?? scoreSolution(solution, playersById, history, config);
  return {
    totalCost: resolved.totalCost,
    skillImbalance: resolved.skillImbalance,
    positionImbalance: resolved.positionImbalance,
    goalkeeperPenalty: resolved.goalkeeperPenalty,
    repetitionPenalty: resolved.repetitionPenalty,
    teams: teamMetrics,
    teamMetrics,
  };
}

export function buildWarnings(
  solution: InternalSolution,
  playersById: Map<string, DrawPlayer>,
  config: DrawTeamConfig,
  history: HistoryLookup | undefined,
  lockedConflicts: string[],
): DrawWarning[] {
  const warnings: DrawWarning[] = [];
  const teams = solution.teams;
  const teamConfigs = config.teams ?? [];
  const teamCount = teams.length;
  const teamNames = Array.from({ length: teamCount }, (_, i) => teamConfigs[i]?.name ?? `Time ${i + 1}`);
  const metrics = buildMetrics(solution, playersById, history, config);
  const teamMetrics = metrics.teams.map((tm, i) => ({ ...tm, name: teamNames[i] ?? tm.name }));
  const sizes = teamMetrics.map((t) => t.size);
  const minSize = sizes.length ? Math.min(...sizes) : 0;
  const maxSize = sizes.length ? Math.max(...sizes) : 0;
  const totalPlayers = sizes.reduce((a, b) => a + b, 0);
  const gkPlayers = Array.from(playersById.values()).filter((p) => p.isGoalkeeper || p.primaryPosition === "goleiro");
  const rawMode = config.goalkeeperMode as string | undefined;
  const mode = rawMode === "rotate" || rawMode === "rotation" ? "rotate" : "line";

  if (maxSize - minSize > config.maxTeamSizeDifference) {
    warnings.push({
      code: "team_size_imbalance",
      message: `Diferença de tamanho entre equipes é ${maxSize - minSize} (máximo permitido ${config.maxTeamSizeDifference}).`,
    });
  }
  if (teamCount >= 2 && totalPlayers % teamCount !== 0) {
    warnings.push({
      code: "odd_players",
      message: `Total de ${totalPlayers} jogadores não divide igualmente entre ${teamCount} equipes.`,
    });
  }

  if (gkPlayers.length < teamCount && teamCount > 0) {
    if (mode === "rotate" && gkPlayers.length > 0) {
      warnings.push({
        code: "insufficient_goalkeepers",
        message: `Apenas ${gkPlayers.length} goleiro(s) para ${teamCount} equipes; modo rodízio ativo.`,
      });
    } else {
      warnings.push({
        code: "insufficient_goalkeepers",
        message: gkPlayers.length === 0
          ? `Nenhum goleiro disponível para ${teamCount} equipes; times sem goleiro usarão jogador de linha.`
          : `Apenas ${gkPlayers.length} goleiro(s) para ${teamCount} equipes; times sem goleiro usarão jogador de linha.`,
      });
    }
  }

  for (let i = 0; i < teamCount; i++) {
    const team = teamMetrics[i];
    if (!team) continue;
    const teamName = teamNames[i] ?? `Time ${i + 1}`;
    const target = teamConfigs[i]?.targetSize ?? 0;
    if (target > 0 && team.size < target) {
      warnings.push({
        code: "team_undercapacity",
        message: `${teamName} tem ${team.size} jogadores, abaixo do alvo de ${target}.`,
      });
    }
    if (team.goalkeeperCount === 0) {
      if (mode === "rotate" && gkPlayers.length > 0 && gkPlayers.length < teamCount) {
        warnings.push({
          code: "missing_goalkeeper",
          message: `${teamName} sem goleiro fixo; rodízio de goleiros aplicado.`,
        });
      } else if (gkPlayers.length < teamCount) {
        warnings.push({
          code: "missing_goalkeeper",
          message: `${teamName} ficou sem goleiro fixo; um jogador de linha assume o gol.`,
        });
      } else {
        warnings.push({
          code: "missing_goalkeeper",
          message: `${teamName} ficou sem goleiro.`,
        });
      }
    }
  }
  const idealPerTeam = teamCount > 0 ? gkPlayers.length / teamCount : 0;
  for (let i = 0; i < teamCount; i++) {
    const team = teamMetrics[i];
    if (!team) continue;
    const teamName = teamNames[i] ?? `Time ${i + 1}`;
    if (team.goalkeeperCount > 1 && idealPerTeam <= 1) {
      warnings.push({
        code: "goalkeeper_surplus",
        message: `${teamName} ficou com ${team.goalkeeperCount} goleiros; distribuição desigual inevitável.`,
      });
    }
  }

  if (metrics.repetitionPenalty > 0) {
    const assignedCount = teams.reduce((a, t) => a + t.length, 0);
    const pairsCount = (assignedCount * (assignedCount - 1)) / 2;
    const avgPairPenalty = pairsCount > 0 ? metrics.repetitionPenalty / pairsCount : 0;
    if (avgPairPenalty > 0.5) {
      warnings.push({
        code: "history_conflict",
        message:
          "Repetição de companheiros está alta dadas as restrições. Considere revisar travas ou aceitar variação.",
      });
    }
  }

  const assignedPlayers = teams.flatMap((t) =>
    t.map((id) => playersById.get(id)).filter((p): p is DrawPlayer => p !== undefined),
  );
  const globalPositionCount = createEmptyPositionCounts();
  for (const player of assignedPlayers) {
    globalPositionCount[player.primaryPosition]++;
  }
  const missingPosition = ALL_POSITIONS.filter((pos) => globalPositionCount[pos] === 0);
  if (missingPosition.length > 0) {
    warnings.push({
      code: "position_unavailable",
      message: `Posições sem jogadores disponíveis em nenhuma equipe: ${missingPosition.join(", ")}.`,
    });
  }

  const playerTotal = playersById.size;
  if (teamCount > 0 && playerTotal % teamCount !== 0) {
    warnings.push({
      code: "odd_players",
      message: `Total de jogadores (${playerTotal}) não divide igualmente em ${teamCount} times.`,
    });
  }

  for (const msg of lockedConflicts) {
    warnings.push({ code: "locked_conflict", message: msg });
  }

  return warnings;
}
