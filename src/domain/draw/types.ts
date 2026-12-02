import type { PlayerPosition } from "@/domain/players/types";

export type DrawPlayer = {
  id: string;
  name: string;
  primaryPosition: PlayerPosition;
  secondaryPositions: PlayerPosition[];
  skillRating: number; // 1..5
  isGoalkeeper: boolean;
};

export type DrawTeamConfig = {
  teamCount: number;
  playersPerTeam: number; // target size per team (before reserves handling)
  maxTeamSizeDifference: number; // default 1
};

export type DrawHistoryPair = {
  playerAId: string;
  playerBId: string;
  timesTogether: number;
  timesTogetherRecent: number; // weighted recent window
  opportunitiesTogether: number; // rounds where both were present/eligible
  lastTogetherRoundIndex?: number | null;
};

export type DrawInput = {
  roundId: string;
  players: DrawPlayer[];
  config: DrawTeamConfig;
  historyPairs: DrawHistoryPair[];
  seed: string;
  algorithmVersion: string;
  maxIterations?: number;
  lockedAssignments?: Array<{ playerId: string; teamIndex: number }>; // teamIndex 0-based
};

export type DrawWarningCode =
  | "insufficient_goalkeepers"
  | "position_imbalance"
  | "skill_imbalance"
  | "odd_players"
  | "history_conflict"
  | "locked_conflict";

export type DrawWarning = {
  code: DrawWarningCode;
  message: string;
};

export type DrawTeamMetrics = {
  teamIndex: number;
  playerIds: string[];
  size: number;
  skillTotal: number;
  skillAverage: number;
  goalkeeperCount: number;
  positionCounts: Record<PlayerPosition, number>;
};

export type DrawMetrics = {
  totalCost: number;
  skillImbalance: number;
  positionImbalance: number;
  goalkeeperPenalty: number;
  repetitionPenalty: number;
  teamMetrics: DrawTeamMetrics[];
};

export type DrawAssignment = {
  playerId: string;
  teamIndex: number; // 0-based, -1 for reserve
  isReserve: boolean;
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
