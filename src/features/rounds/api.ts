import { getSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type { Attendance, AttendanceStatus, Round, RoundInput } from "@/domain/rounds/types";
import { normalizeGoalkeeperMode, normalizeTeamConfigs } from "@/domain/rounds/types";

type RoundRow = Database["public"]["Tables"]["rounds"]["Row"];
type AttendanceRow = Database["public"]["Tables"]["attendance"]["Row"];

function mapRound(row: RoundRow): Round {
  const rawConfigs = (row as RoundRow & { team_configs?: unknown }).team_configs;
  const teamConfigs = normalizeTeamConfigs(
    Array.isArray(rawConfigs)
      ? rawConfigs.map((c: any, i: number) => ({
          name: String(c?.name ?? `Time ${i + 1}`),
          targetSize: Number(c?.targetSize ?? 0),
        }))
      : [],
  );
  const maxTarget = teamConfigs.reduce((m, t) => Math.max(m, t.targetSize), 0);
  return {
    id: row.id,
    roundDate: row.round_date,
    status: row.status as Round["status"],
    teamCount: teamConfigs.length,
    playersPerTeam: maxTarget,
    teamConfigs,
    goalkeeperMode: normalizeGoalkeeperMode((row as RoundRow & { goalkeeper_mode?: unknown }).goalkeeper_mode),
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAttendance(row: AttendanceRow): Attendance {
  return {
    id: row.id,
    roundId: row.round_id,
    playerId: row.player_id,
    status: row.status as AttendanceStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listRounds(): Promise<Round[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("rounds")
    .select("*")
    .order("round_date", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as RoundRow[]).map(mapRound);
}

export async function createRound(input: RoundInput): Promise<Round> {
  const supabase = getSupabaseClient();
  const teamConfigs = normalizeTeamConfigs(input.teamConfigs);
  const maxTarget = teamConfigs.reduce((m, t) => Math.max(m, t.targetSize), 0);
  const { data, error } = await supabase
    .from("rounds")
    .insert({
      round_date: input.roundDate,
      status: input.status,
      team_count: teamConfigs.length,
      players_per_team: maxTarget,
      team_configs: teamConfigs,
      notes: input.notes ?? null,
    } as Database["public"]["Tables"]["rounds"]["Insert"])
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return mapRound(data as RoundRow);
}

export async function updateRound(id: string, input: RoundInput): Promise<Round> {
  const supabase = getSupabaseClient();
  const teamConfigs = normalizeTeamConfigs(input.teamConfigs);
  const maxTarget = teamConfigs.reduce((m, t) => Math.max(m, t.targetSize), 0);
  const { data, error } = await supabase
    .from("rounds")
    .update({
      round_date: input.roundDate,
      status: input.status,
      team_count: teamConfigs.length,
      players_per_team: maxTarget,
      team_configs: teamConfigs,
      notes: input.notes ?? null,
    } as Database["public"]["Tables"]["rounds"]["Update"])
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return mapRound(data as RoundRow);
}

export async function listAttendanceForRound(roundId: string): Promise<Attendance[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("attendance")
    .select("*")
    .eq("round_id", roundId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data as AttendanceRow[]).map(mapAttendance);
}

export async function upsertAttendance(
  roundId: string,
  playerId: string,
  status: AttendanceStatus,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("attendance").upsert(
    {
      round_id: roundId,
      player_id: playerId,
      status,
    },
    { onConflict: "round_id,player_id" },
  );
  if (error) throw new Error(error.message);
}

export async function bulkUpsertAttendance(
  roundId: string,
  entries: Array<{ playerId: string; status: AttendanceStatus }>,
): Promise<void> {
  const supabase = getSupabaseClient();
  const rows = entries.map((e) => ({
    round_id: roundId,
    player_id: e.playerId,
    status: e.status,
  }));
  const { error } = await supabase
    .from("attendance")
    .upsert(rows, { onConflict: "round_id,player_id" });
  if (error) throw new Error(error.message);
}
