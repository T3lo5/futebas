import { getSupabaseClient } from "@/lib/supabase/client";

export type PublicNextRound = {
  id: string;
  round_date: string;
  status: "draft" | "attendance_closed" | "draw_confirmed" | "completed";
};

export type PublicTeam = {
  id: string;
  round_id: string;
  name: string;
  color: string | null;
  team_order: number;
};

export type PublicPlayer = {
  id: string;
  display_name: string;
  primary_position: string;
  is_goalkeeper: boolean;
};

export type PublicScorer = {
  player_id: string;
  display_name: string;
  goals: number;
};

export type PublicAssignment = {
  round_id: string;
  player_id: string;
  team_index: number;
  is_reserve: boolean;
};

export async function fetchPublicNextRound(): Promise<PublicNextRound | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("public_next_round")
    .select("id, round_date, status")
    .maybeSingle();
  if (error) throw error;
  return (data as PublicNextRound | null) ?? null;
}

export async function fetchPublicTeams(roundId: string): Promise<PublicTeam[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("public_teams")
    .select("id, round_id, name, color, team_order")
    .eq("round_id", roundId)
    .order("team_order");
  if (error) throw error;
  return (data ?? []) as PublicTeam[];
}

export async function fetchPublicPlayers(): Promise<PublicPlayer[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("public_players")
    .select("id, display_name, primary_position, is_goalkeeper")
    .order("display_name");
  if (error) throw error;
  return (data ?? []) as PublicPlayer[];
}

export async function fetchPublicScorers(limit = 10): Promise<PublicScorer[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("public_scorers")
    .select("player_id, display_name, goals")
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as PublicScorer[];
}

export async function fetchPublicAttendance(roundId: string): Promise<number> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("public_round_attendance")
    .select("confirmed_count")
    .eq("round_id", roundId)
    .maybeSingle();
  if (error) throw error;
  return (data as { confirmed_count: number } | null)?.confirmed_count ?? 0;
}

export async function fetchPublicAssignments(roundId: string): Promise<PublicAssignment[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("public_round_assignments")
    .select("round_id, player_id, team_index, is_reserve")
    .eq("round_id", roundId);
  if (error) throw error;
  return (data ?? []) as PublicAssignment[];
}
