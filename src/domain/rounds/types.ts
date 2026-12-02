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

export type Round = {
  id: string;
  roundDate: string;
  status: RoundStatus;
  teamCount: number;
  playersPerTeam: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RoundInput = {
  roundDate: string;
  status: RoundStatus;
  teamCount: number;
  playersPerTeam: number;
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
