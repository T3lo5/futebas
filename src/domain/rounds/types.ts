export const ROUND_STATUSES = [
  "draft",
  "attendance_closed",
  "draw_confirmed",
  "completed",
] as const;
export type RoundStatus = (typeof ROUND_STATUSES)[number];

export const ROUND_STATUS_LABELS: Record<RoundStatus, string> = {
  draft: "Rascunho",
  attendance_closed: "Presença fechada",
  draw_confirmed: "Sorteio confirmado",
  completed: "Concluída",
};

export const ATTENDANCE_STATUSES = ["pending", "confirmed", "absent"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  absent: "Ausente",
};

export const GOALKEEPER_MODES = ["line", "rotate"] as const;
export type GoalkeeperMode = (typeof GOALKEEPER_MODES)[number];

export const GOALKEEPER_MODE_LABELS: Record<GoalkeeperMode, string> = {
  line: "Linha vai pro gol",
  rotate: "Goleiros revezam",
};

export function normalizeGoalkeeperMode(value: unknown): GoalkeeperMode {
  return value === "rotate" ? "rotate" : "line";
}

export type TeamConfig = {
  name: string;
  targetSize: number;
};

export type Round = {
  id: string;
  roundDate: string;
  status: RoundStatus;
  /** @deprecated derive from teamConfigs.length; mantido para compat. */
  teamCount: number;
  /** @deprecated derive from teamConfigs; mantido para compat. */
  playersPerTeam: number;
  teamConfigs: TeamConfig[];
  goalkeeperMode: GoalkeeperMode;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RoundInput = {
  roundDate: string;
  status: RoundStatus;
  teamConfigs: TeamConfig[];
  goalkeeperMode: GoalkeeperMode;
  notes?: string | null;
};

export type Attendance = {
  id: string;
  roundId: string;
  playerId: string;
  status: AttendanceStatus;
  createdAt: string;
  updatedAt: string;
};

/** Deriva teamConfigs a partir do modelo legado teamCount/playersPerTeam. */
export function legacyTeamConfigs(teamCount: number, playersPerTeam: number): TeamConfig[] {
  const count = Math.max(2, Math.min(8, teamCount || 2));
  const size = Math.max(1, Math.min(11, playersPerTeam || 5));
  return Array.from({ length: count }, (_, i) => ({
    name: `Time ${i + 1}`,
    targetSize: size,
  }));
}

/** Normaliza configs: garante >=2 times, nomes válidos, tamanhos 0-11. */
export function normalizeTeamConfigs(configs: TeamConfig[]): TeamConfig[] {
  const cleaned = configs.map((c, i) => ({
    name: String(c.name ?? "").trim() || `Time ${i + 1}`,
    targetSize: Math.max(0, Math.min(11, Math.floor(Number(c.targetSize) || 0))),
  }));
  if (cleaned.length < 2) {
    if (cleaned.length === 1) {
      const first = cleaned[0]!;
      return [first, { name: "Time 2", targetSize: first.targetSize }];
    }
    return legacyTeamConfigs(2, 5);
  }
  return cleaned;
}
