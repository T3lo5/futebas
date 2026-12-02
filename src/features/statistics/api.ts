import { getSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type GoalRow = Database["public"]["Tables"]["goals"]["Row"];
type MatchRow = Database["public"]["Tables"]["matches"]["Row"];
type MatchTeamRow = Database["public"]["Tables"]["match_teams"]["Row"];
type TeamPlayerRow = Database["public"]["Tables"]["team_players"]["Row"];
type AttendanceRow = Database["public"]["Tables"]["attendance"]["Row"];
type RoundRow = Database["public"]["Tables"]["rounds"]["Row"];
type TeamRow = Database["public"]["Tables"]["teams"]["Row"];

export type StatsData = {
  rounds: RoundRow[];
  matches: MatchRow[];
  matchTeams: MatchTeamRow[];
  goals: GoalRow[];
  teamPlayers: TeamPlayerRow[];
  attendance: AttendanceRow[];
  teams: TeamRow[];
};

export async function fetchStatsData(): Promise<StatsData> {
  const supabase = getSupabaseClient();
  const [rounds, matches, matchTeams, goals, teamPlayers, attendance, teams] = await Promise.all([
    supabase.from("rounds").select("*").order("round_date", { ascending: false }),
    supabase.from("matches").select("*"),
    supabase.from("match_teams").select("*"),
    supabase.from("goals").select("*"),
    supabase.from("team_players").select("*"),
    supabase.from("attendance").select("*"),
    supabase.from("teams").select("*"),
  ]);

  for (const r of [rounds, matches, matchTeams, goals, teamPlayers, attendance, teams]) {
    if (r.error) throw new Error(r.error.message);
  }

  return {
    rounds: (rounds.data ?? []) as RoundRow[],
    matches: (matches.data ?? []) as MatchRow[],
    matchTeams: (matchTeams.data ?? []) as MatchTeamRow[],
    goals: (goals.data ?? []) as GoalRow[],
    teamPlayers: (teamPlayers.data ?? []) as TeamPlayerRow[],
    attendance: (attendance.data ?? []) as AttendanceRow[],
    teams: (teams.data ?? []) as TeamRow[],
  };
}
