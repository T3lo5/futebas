import { getSupabaseClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type { Player, PlayerInput, PlayerPosition } from "@/domain/players/types";

type PlayerRow = Database["public"]["Tables"]["players"]["Row"];
type PlayerSecondaryRow = Database["public"]["Tables"]["player_secondary_positions"]["Row"];

type PlayerRowWithSecondary = PlayerRow & {
  player_secondary_positions: Pick<PlayerSecondaryRow, "position">[];
};

function mapPlayer(row: PlayerRowWithSecondary): Player {
  return {
    id: row.id,
    name: row.name,
    nickname: row.nickname,
    primaryPosition: row.primary_position as PlayerPosition,
    secondaryPositions: row.player_secondary_positions.map((p) => p.position as PlayerPosition),
    skillRating: row.skill_rating,
    isGoalkeeper: row.is_goalkeeper,
    isActive: row.is_active,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const PLAYER_SELECT = "*, player_secondary_positions(position)";

export async function listPlayers(): Promise<Player[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("players")
    .select(PLAYER_SELECT)
    .order("is_active", { ascending: false })
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);
  return (data as PlayerRowWithSecondary[]).map(mapPlayer);
}

export async function createPlayer(input: PlayerInput): Promise<Player> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("players")
    .insert({
      name: input.name.trim(),
      nickname: input.nickname?.trim() || null,
      primary_position: input.primaryPosition,
      skill_rating: input.skillRating,
      is_goalkeeper: input.isGoalkeeper,
      is_active: input.isActive,
      notes: input.notes?.trim() || null,
    })
    .select(PLAYER_SELECT)
    .single();

  if (error) throw new Error(error.message);

  const player = data as PlayerRowWithSecondary;
  if (input.secondaryPositions.length > 0) {
    const { error: secError } = await supabase.from("player_secondary_positions").insert(
      input.secondaryPositions.map((position) => ({
        player_id: player.id,
        position,
      })),
    );
    if (secError) throw new Error(secError.message);
  }

  const { data: refreshed, error: refreshError } = await supabase
    .from("players")
    .select(PLAYER_SELECT)
    .eq("id", player.id)
    .single();
  if (refreshError) throw new Error(refreshError.message);
  return mapPlayer(refreshed as PlayerRowWithSecondary);
}

export async function updatePlayer(id: string, input: PlayerInput): Promise<Player> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("players")
    .update({
      name: input.name.trim(),
      nickname: input.nickname?.trim() || null,
      primary_position: input.primaryPosition,
      skill_rating: input.skillRating,
      is_goalkeeper: input.isGoalkeeper,
      is_active: input.isActive,
      notes: input.notes?.trim() || null,
    })
    .eq("id", id);

  if (error) throw new Error(error.message);

  const { error: delError } = await supabase
    .from("player_secondary_positions")
    .delete()
    .eq("player_id", id);
  if (delError) throw new Error(delError.message);

  if (input.secondaryPositions.length > 0) {
    const { error: secError } = await supabase.from("player_secondary_positions").insert(
      input.secondaryPositions.map((position) => ({
        player_id: id,
        position,
      })),
    );
    if (secError) throw new Error(secError.message);
  }

  const { data: refreshed, error: refreshError } = await supabase
    .from("players")
    .select(PLAYER_SELECT)
    .eq("id", id)
    .single();
  if (refreshError) throw new Error(refreshError.message);
  return mapPlayer(refreshed as PlayerRowWithSecondary);
}

export async function setPlayerActive(id: string, isActive: boolean): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("players").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);
}
