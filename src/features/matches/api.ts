import { getSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type {
  Goal,
  GoalType,
  Match,
  MatchStatus,
  MatchWithDetails,
  Team,
  TeamPlayer,
} from "@/domain/matches/types";

type TeamRow = Database["public"]["Tables"]["teams"]["Row"];
type TeamPlayerRow = Database["public"]["Tables"]["team_players"]["Row"];
type MatchRow = Database["public"]["Tables"]["matches"]["Row"];
type MatchTeamRow = Database["public"]["Tables"]["match_teams"]["Row"];
type GoalRow = Database["public"]["Tables"]["goals"]["Row"];

function mapTeam(r: TeamRow): Team {
  return {
    id: r.id,
    roundId: r.round_id,
    drawId: r.draw_id,
    teamIndex: r.team_index,
    name: r.name,
  };
}

function mapTeamPlayer(r: TeamPlayerRow): TeamPlayer {
  return {
    id: r.id,
    teamId: r.team_id,
    roundId: r.round_id,
    playerId: r.player_id,
  };
}

function mapMatch(r: MatchRow): Match {
  return {
    id: r.id,
    roundId: r.round_id,
    status: r.status as MatchStatus,
    startedAt: r.started_at,
    endedAt: r.ended_at,
    notes: r.notes,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapGoal(r: GoalRow): Goal {
  return {
    id: r.id,
    matchId: r.match_id,
    teamId: r.team_id,
    playerId: r.player_id,
    roundId: r.round_id,
    goalType: r.goal_type as GoalType,
    minute: r.minute,
    createdAt: r.created_at,
  };
}

export async function listTeamsForRound(roundId: string): Promise<Team[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("teams")
    .select("*")
    .eq("round_id", roundId)
    .order("team_index", { ascending: true });
  if (error) throw new Error(error.message);
  return (data as TeamRow[]).map(mapTeam);
}

export async function listTeamPlayersForRound(roundId: string): Promise<TeamPlayer[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from("team_players").select("*").eq("round_id", roundId);
  if (error) throw new Error(error.message);
  return (data as TeamPlayerRow[]).map(mapTeamPlayer);
}

export async function listMatchesForRound(roundId: string): Promise<MatchWithDetails[]> {
  const supabase = getSupabaseClient();
  const { data: matches, error } = await supabase
    .from("matches")
    .select("*")
    .eq("round_id", roundId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  const rows = (matches ?? []) as MatchRow[];
  if (rows.length === 0) return [];

  const ids = rows.map((m) => m.id);
  const [{ data: mtData, error: mtErr }, { data: gData, error: gErr }] = await Promise.all([
    supabase.from("match_teams").select("*").in("match_id", ids),
    supabase.from("goals").select("*").in("match_id", ids).order("created_at", { ascending: true }),
  ]);
  if (mtErr) throw new Error(mtErr.message);
  if (gErr) throw new Error(gErr.message);

  const mtByMatch = new Map<string, string[]>();
  for (const mt of (mtData ?? []) as MatchTeamRow[]) {
    const arr = mtByMatch.get(mt.match_id) ?? [];
    arr.push(mt.team_id);
    mtByMatch.set(mt.match_id, arr);
  }
  const goalsByMatch = new Map<string, Goal[]>();
  for (const g of (gData ?? []) as GoalRow[]) {
    const arr = goalsByMatch.get(g.match_id) ?? [];
    arr.push(mapGoal(g));
    goalsByMatch.set(g.match_id, arr);
  }

  return rows.map((m) => ({
    ...mapMatch(m),
    teamIds: mtByMatch.get(m.id) ?? [],
    goals: goalsByMatch.get(m.id) ?? [],
  }));
}

export async function createMatch(input: {
  roundId: string;
  teamIds: string[];
  notes?: string | null;
}): Promise<void> {
  const supabase = getSupabaseClient();
  const { data: match, error } = await supabase
    .from("matches")
    .insert({
      round_id: input.roundId,
      status: "scheduled",
      notes: input.notes ?? null,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  const matchId = (match as { id: string }).id;
  const rows = input.teamIds.map((teamId) => ({
    match_id: matchId,
    team_id: teamId,
    round_id: input.roundId,
  }));
  const { error: mtErr } = await supabase.from("match_teams").insert(rows);
  if (mtErr) throw new Error(mtErr.message);
}

export async function updateMatchStatus(matchId: string, status: MatchStatus): Promise<void> {
  const supabase = getSupabaseClient();
  const patch: Database["public"]["Tables"]["matches"]["Update"] = { status };
  if (status === "in_progress") patch.started_at = new Date().toISOString();
  if (status === "finished") patch.ended_at = new Date().toISOString();
  if (status === "scheduled") {
    patch.started_at = null;
    patch.ended_at = null;
  }
  const { error } = await supabase.from("matches").update(patch).eq("id", matchId);
  if (error) throw new Error(error.message);
}

export async function deleteMatch(matchId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("matches").delete().eq("id", matchId);
  if (error) throw new Error(error.message);
}

export async function addGoal(input: {
  matchId: string;
  teamId: string;
  playerId: string;
  roundId: string;
  goalType: GoalType;
  minute: number | null;
}): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("goals").insert({
    match_id: input.matchId,
    team_id: input.teamId,
    player_id: input.playerId,
    round_id: input.roundId,
    goal_type: input.goalType,
    minute: input.minute,
  });
  if (error) throw new Error(error.message);
}

export async function deleteGoal(goalId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("goals").delete().eq("id", goalId);
  if (error) throw new Error(error.message);
}
