export const MATCH_STATUSES = ["scheduled", "in_progress", "finished", "cancelled"] as const;
export type MatchStatus = (typeof MATCH_STATUSES)[number];

export const MATCH_STATUS_LABELS: Record<MatchStatus, string> = {
  scheduled: "Agendada",
  in_progress: "Em andamento",
  finished: "Encerrada",
  cancelled: "Cancelada",
};

export const GOAL_TYPES = ["regular", "own_goal", "penalty"] as const;
export type GoalType = (typeof GOAL_TYPES)[number];

export const GOAL_TYPE_LABELS: Record<GoalType, string> = {
  regular: "Normal",
  own_goal: "Contra",
  penalty: "Pênalti",
};

export type Team = {
  id: string;
  roundId: string;
  drawId: string;
  teamIndex: number;
  name: string;
};

export type TeamPlayer = {
  id: string;
  teamId: string;
  roundId: string;
  playerId: string;
};

export type MatchTeam = {
  id: string;
  matchId: string;
  teamId: string;
  roundId: string;
};

export type Goal = {
  id: string;
  matchId: string;
  teamId: string;
  playerId: string;
  roundId: string;
  goalType: GoalType;
  minute: number | null;
  createdAt: string;
};

export type Match = {
  id: string;
  roundId: string;
  status: MatchStatus;
  startedAt: string | null;
  endedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MatchWithDetails = Match & {
  teamIds: string[];
  goals: Goal[];
};
