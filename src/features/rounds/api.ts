import { getSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type { Attendance, AttendanceStatus, Round, RoundInput } from "@/domain/rounds/types";

type RoundRow = Database["public"]["Tables"]["rounds"]["Row"];
type AttendanceRow = Database["public"]["Tables"]["attendance"]["Row"];

function mapRound(row: RoundRow): Round {
  return {
    id: row.id,
    roundDate: row.round_date,
    status: row.status as Round["status"],
    teamCount: row.team_count,
    playersPerTeam: row.players_per_team,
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
  const { data, error } = await supabase
    .from("rounds")
    .insert({
      round_date: input.roundDate,
      status: input.status,
      team_count: input.teamCount,
      players_per_team: input.playersPerTeam,
      notes: input.notes ?? null,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return mapRound(data as RoundRow);
}

export async function updateRound(id: string, input: RoundInput): Promise<Round> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("rounds")
    .update({
      round_date: input.roundDate,
      status: input.status,
      team_count: input.teamCount,
      players_per_team: input.playersPerTeam,
      notes: input.notes ?? null,
    })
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
