export const PLAYER_POSITIONS = ["goleiro", "zagueiro", "lateral", "meia", "atacante"] as const;

export type PlayerPosition = (typeof PLAYER_POSITIONS)[number];

export const PLAYER_POSITION_LABELS: Record<PlayerPosition, string> = {
  goleiro: "Goleiro",
  zagueiro: "Zagueiro",
  lateral: "Lateral",
  meia: "Meia",
  atacante: "Atacante",
};

export type Player = {
  id: string;
  name: string;
  nickname: string | null;
  primaryPosition: PlayerPosition;
  secondaryPositions: PlayerPosition[];
  skillRating: number;
  isGoalkeeper: boolean;
  isActive: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PlayerInput = {
  name: string;
  nickname?: string | null;
  primaryPosition: PlayerPosition;
  secondaryPositions: PlayerPosition[];
  skillRating: number;
  isGoalkeeper: boolean;
  isActive: boolean;
  notes?: string | null;
};
