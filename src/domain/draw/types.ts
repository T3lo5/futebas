import type { PlayerPosition } from "@/domain/players/types";

export type DrawPlayer = {
  id: string;
  name: string;
  primaryPosition: PlayerPosition;
  secondaryPositions: PlayerPosition[];
  skillRating: number; // 1..5
  isGoalkeeper: boolean;
};

export type DrawTeamConfigEntry = {
  name: string;
  targetSize: number;
};

export type DrawGoalkeeperMode = "line" | "rotate";

export type DrawTeamConfig = {
  /** Config por equipe: nome e tamanho alvo. Fonte de verdade. */
  teams: DrawTeamConfigEntry[];
  maxTeamSizeDifference: number;
  /** Quando há menos goleiros que times: "line" = jogador de linha vai ao gol; "rotate" = goleiros revezam entre times. */
  goalkeeperMode?: DrawGoalkeeperMode;
  /** @deprecated derivado de teams.length */
  teamCount?: number;
  /** @deprecated derivado de teams; mantido para leitura de draws antigos */
  playersPerTeam?: number;
};

export type DrawHistoryPair = {
  playerA: string; // playerId
  playerB: string; // playerId
  gamesTogether: number; // in recent window
  lastPlayedRoundIndex: number; // 0 = most recent
};

export type DrawInput = {
  roundId: string;
  seed: string;
  players: DrawPlayer[];
  config: DrawTeamConfig;
  lockedAssignments?: DrawAssignment[];
  historyPairs: DrawHistoryPair[];
  maxIterations?: number;
  algorithmVersion?: string;
};

export type DrawAssignment = {
  playerId: string;
  teamIndex: number; // 0-based, -1 for reserve
  isReserve: boolean;
};

export type DrawTeamMetrics = {
  teamIndex: number;
  name: string;
  skillTotal: number;
  skillAverage: number;
  /** @deprecated alias for skillTotal */
  skillSum?: number;
  /** @deprecated alias for skillAverage */
  avgSkill?: number;
  size: number;
  positionCount: Record<PlayerPosition, number>;
  goalkeeperCount: number;
};

export type DrawMetrics = {
  totalCost: number;
  skillImbalance: number;
  positionImbalance: number;
  goalkeeperPenalty: number;
  repetitionPenalty: number;
  teams: DrawTeamMetrics[];
  /** @deprecated alias for teams */
  teamMetrics: DrawTeamMetrics[];
};

export type DrawWarningCode =
  | "insufficient_goalkeepers"
  | "unbalanced_positions"
  | "skill_variance_high"
  | "repetition_unavoidable"
  | "reserves_unavoidable"
  | "locked_conflict"
  | "team_size_imbalance"
  | "team_undercapacity"
  | "missing_goalkeeper"
  | "goalkeeper_surplus"
  | "history_conflict"
  | "odd_players"
  | "position_unavailable";

export type DrawWarning = {
  code: DrawWarningCode;
  message: string;
};

export type DrawResult = {
  roundId: string;
  seed: string;
  algorithmVersion: string;
  assignments: DrawAssignment[];
  reserves: string[]; // playerIds
  metrics: DrawMetrics;
  warnings: DrawWarning[];
  generatedAt: string;
};
