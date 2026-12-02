import { getSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type { DrawHistoryPair, DrawResult } from "@/domain/draw/types";

type DrawRow = Database["public"]["Tables"]["round_draws"]["Row"];
type DrawAssignmentRow = Database["public"]["Tables"]["round_draw_assignments"]["Row"];

export type StoredDraw = {
  id: string;
  roundId: string;
  version: number;
  seed: string;
  algorithmVersion: string;
  params: unknown;
  metrics: unknown;
  warnings: unknown;
  isOfficial: boolean;
  confirmedAt: string | null;
  createdAt: string;
  assignments: Array<{ playerId: string; teamIndex: number; isReserve: boolean }>;
};

function mapDraw(row: DrawRow, assignments: DrawAssignmentRow[]): StoredDraw {
  return {
    id: row.id,
    roundId: row.round_id,
    version: row.version,
    seed: row.seed,
    algorithmVersion: row.algorithm_version,
    params: row.params,
    metrics: row.metrics,
    warnings: row.warnings,
    isOfficial: row.is_official,
    confirmedAt: row.confirmed_at,
    createdAt: row.created_at,
    assignments: assignments.map((a) => ({
      playerId: a.player_id,
      teamIndex: a.team_index,
      isReserve: a.is_reserve,
    })),
  };
}

export async function listDrawsForRound(roundId: string): Promise<StoredDraw[]> {
  const supabase = getSupabaseClient();
  const { data: draws, error } = await supabase
    .from("round_draws")
    .select("*")
    .eq("round_id", roundId)
    .order("version", { ascending: false });
  if (error) throw new Error(error.message);
  if (!draws?.length) return [];

  const drawIds = draws.map((d) => d.id);
  const { data: assignments, error: aErr } = await supabase
    .from("round_draw_assignments")
    .select("*")
    .in("draw_id", drawIds);
  if (aErr) throw new Error(aErr.message);

  const byDraw = new Map<string, DrawAssignmentRow[]>();
  for (const a of (assignments ?? []) as DrawAssignmentRow[]) {
    const arr = byDraw.get(a.draw_id) ?? [];
    arr.push(a);
    byDraw.set(a.draw_id, arr);
  }

  return (draws as DrawRow[]).map((d) => mapDraw(d, byDraw.get(d.id) ?? []));
}

export async function saveDrawResult(
  roundId: string,
  result: DrawResult,
  params?: Record<string, unknown>,
): Promise<StoredDraw> {
  const supabase = getSupabaseClient();

  const { data: existing, error: exErr } = await supabase
    .from("round_draws")
    .select("version")
    .eq("round_id", roundId)
    .order("version", { ascending: false })
    .limit(1);
  if (exErr) throw new Error(exErr.message);
  const nextVersion = ((existing?.[0]?.version as number | undefined) ?? 0) + 1;

  const { data: draw, error } = await supabase
    .from("round_draws")
    .insert({
      round_id: roundId,
      version: nextVersion,
      seed: result.seed,
      algorithm_version: result.algorithmVersion,
      params: (params ?? {
        teamCount: result.metrics.teamMetrics.length,
        playersPerTeam: 0,
        maxTeamSizeDifference: 1,
      }) as unknown as Database["public"]["Tables"]["round_draws"]["Insert"]["params"],
      metrics:
        result.metrics as unknown as Database["public"]["Tables"]["round_draws"]["Insert"]["metrics"],
      warnings:
        result.warnings as unknown as Database["public"]["Tables"]["round_draws"]["Insert"]["warnings"],
      is_official: false,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  const rows = result.assignments.map((a) => ({
    draw_id: (draw as DrawRow).id,
    player_id: a.playerId,
    team_index: a.teamIndex,
    is_reserve: a.isReserve,
  }));

  if (rows.length > 0) {
    const { error: insErr } = await supabase.from("round_draw_assignments").insert(rows);
    if (insErr) throw new Error(insErr.message);
  }

  const { data: asg, error: aErr } = await supabase
    .from("round_draw_assignments")
    .select("*")
    .eq("draw_id", (draw as DrawRow).id);
  if (aErr) throw new Error(aErr.message);

  return mapDraw(draw as DrawRow, (asg ?? []) as DrawAssignmentRow[]);
}

export async function confirmDraw(roundId: string, drawId: string): Promise<void> {
  const supabase = getSupabaseClient();

  // Block if matches already exist (teams would become inconsistent)
  const { count: matchCount, error: matchErr } = await supabase
    .from("matches")
    .select("id", { count: "exact", head: true })
    .eq("round_id", roundId);
  if (matchErr) throw new Error(matchErr.message);
  if ((matchCount ?? 0) > 0) {
    throw new Error(
      "Não é possível alterar a formação oficial: já existem partidas registradas nesta rodada.",
    );
  }

  // Fetch draw assignments
  const { data: assignments, error: asgErr } = await supabase
    .from("round_draw_assignments")
    .select("player_id, team_index, is_reserve")
    .eq("draw_id", drawId);
  if (asgErr) throw new Error(asgErr.message);

  const teamAssignments = (assignments ?? []).filter((a) => !a.is_reserve);
  const teamIndexes = Array.from(new Set(teamAssignments.map((a) => a.team_index))).sort(
    (a, b) => a - b,
  );

  // Unset any previous official draw for this round
  const { error: unsetErr } = await supabase
    .from("round_draws")
    .update({ is_official: false, confirmed_at: null })
    .eq("round_id", roundId)
    .eq("is_official", true);
  if (unsetErr) throw new Error(unsetErr.message);

  const { error } = await supabase
    .from("round_draws")
    .update({ is_official: true, confirmed_at: new Date().toISOString() })
    .eq("id", drawId)
    .eq("round_id", roundId);
  if (error) throw new Error(error.message);

  // Fetch round team configs for names
  const { data: roundRow, error: roundFetchErr } = await supabase
    .from("rounds")
    .select("team_configs")
    .eq("id", roundId)
    .single();
  if (roundFetchErr) throw new Error(roundFetchErr.message);
  const rawConfigs = Array.isArray(roundRow.team_configs) ? roundRow.team_configs : [];
  const configName = (idx: number) => {
    const c = rawConfigs[idx] as { name?: unknown } | undefined;
    const name = typeof c?.name === "string" ? c.name.trim() : "";
    return name || `Time ${idx + 1}`;
  };

  // Replace materialized teams for the round
  const { error: delPlayersErr } = await supabase
    .from("team_players")
    .delete()
    .eq("round_id", roundId);
  if (delPlayersErr) throw new Error(delPlayersErr.message);

  const { error: delTeamsErr } = await supabase.from("teams").delete().eq("round_id", roundId);
  if (delTeamsErr) throw new Error(delTeamsErr.message);

  if (teamIndexes.length > 0) {
    const teamRows = teamIndexes.map((idx) => ({
      round_id: roundId,
      draw_id: drawId,
      team_index: idx,
      name: configName(idx),
    }));
    const { data: insertedTeams, error: teamInsErr } = await supabase
      .from("teams")
      .insert(teamRows)
      .select("id, team_index");
    if (teamInsErr) throw new Error(teamInsErr.message);

    const teamIdByIndex = new Map<number, string>();
    for (const t of insertedTeams ?? []) {
      teamIdByIndex.set(t.team_index as number, t.id as string);
    }

    const playerRows = teamAssignments
      .map((a) => {
        const teamId = teamIdByIndex.get(a.team_index as number);
        if (!teamId) return null;
        return {
          team_id: teamId,
          round_id: roundId,
          player_id: a.player_id as string,
        };
      })
      .filter((r): r is { team_id: string; round_id: string; player_id: string } => r !== null);

    if (playerRows.length > 0) {
      const { error: tpErr } = await supabase.from("team_players").insert(playerRows);
      if (tpErr) throw new Error(tpErr.message);
    }
  }

  const { error: roundErr } = await supabase
    .from("rounds")
    .update({ status: "draw_confirmed" })
    .eq("id", roundId);
  if (roundErr) throw new Error(roundErr.message);
}

export async function getHistoryPairs(playerIds: string[]): Promise<DrawHistoryPair[]> {
  if (playerIds.length < 2) return [];
  const supabase = getSupabaseClient();

  // Get all official draw assignments for these players
  const { data: assignments, error } = await supabase
    .from("round_draw_assignments")
    .select(
      "draw_id, player_id, team_index, is_reserve, round_draws!inner(round_id, is_official, created_at)",
    )
    .in("player_id", playerIds)
    .eq("is_reserve", false);
  if (error) throw new Error(error.message);

  type Row = {
    draw_id: string;
    player_id: string;
    team_index: number;
    is_reserve: boolean;
    round_draws: { round_id: string; is_official: boolean; created_at: string };
  };

  const rows = (assignments ?? []) as unknown as Row[];
  const official = rows.filter((r) => r.round_draws.is_official);

  // group by draw_id -> team_index -> playerIds
  const drawTeams = new Map<string, Map<number, Set<string>>>();
  const drawOrder: Array<{ drawId: string; createdAt: string }> = [];
  const seenDraw = new Set<string>();
  for (const r of official) {
    if (!seenDraw.has(r.draw_id)) {
      seenDraw.add(r.draw_id);
      drawOrder.push({ drawId: r.draw_id, createdAt: r.round_draws.created_at });
    }
    let teams = drawTeams.get(r.draw_id);
    if (!teams) {
      teams = new Map();
      drawTeams.set(r.draw_id, teams);
    }
    let set = teams.get(r.team_index);
    if (!set) {
      set = new Set();
      teams.set(r.team_index, set);
    }
    set.add(r.player_id);
  }

  // Sort draws chronologically for recency
  drawOrder.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const drawIndex = new Map(drawOrder.map((d, i) => [d.drawId, i]));
  const totalDraws = drawOrder.length;

  const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const pairs = new Map<string, DrawHistoryPair>();
  const pairTogether = new Map<string, number>();
  const pairLastDrawIdx = new Map<string, number>();

  for (const [drawId, teams] of drawTeams.entries()) {
    const idx = drawIndex.get(drawId) ?? 0;
    for (const members of teams.values()) {
      const arr = Array.from(members)
        .filter((id) => playerIds.includes(id))
        .sort();
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          const a = arr[i];
          const b = arr[j];
          if (!a || !b) continue;
          const k = pairKey(a, b);
          pairTogether.set(k, (pairTogether.get(k) ?? 0) + 1);
          pairLastDrawIdx.set(k, idx); // chronological; last wins
        }
      }
    }
  }

  for (const [k, gamesTogether] of pairTogether.entries()) {
    const [a, b] = k.split("|");
    if (!a || !b) continue;
    const lastIdx = pairLastDrawIdx.get(k) ?? 0;
    pairs.set(k, {
      playerA: a,
      playerB: b,
      gamesTogether,
      lastPlayedRoundIndex: Math.max(0, totalDraws - 1 - lastIdx),
    });
  }

  return Array.from(pairs.values());
}
