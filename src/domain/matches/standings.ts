import { computeMatchScore } from "./score";
import type { MatchWithDetails } from "./types";

export type TeamStanding = {
  teamId: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
};

export function computeTeamStandings(matches: MatchWithDetails[], teamIds: string[]): TeamStanding[] {
  const map = new Map<string, TeamStanding>();
  for (const id of teamIds) {
    map.set(id, { teamId: id, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, goalDiff: 0, points: 0 });
  }

  for (const match of matches) {
    if (match.status !== "finished") continue;
    if (match.teamIds.length !== 2) continue;
    const [aId, bId] = match.teamIds;
    if (!aId || !bId) continue;
    const a = map.get(aId);
    const b = map.get(bId);
    if (!a || !b) continue;
    const score = computeMatchScore(match.teamIds, match.goals);
    const aG = score[aId] ?? 0;
    const bG = score[bId] ?? 0;
    a.played++; b.played++;
    a.goalsFor += aG; a.goalsAgainst += bG;
    b.goalsFor += bG; b.goalsAgainst += aG;
    if (aG > bG) { a.wins++; a.points += 3; b.losses++; }
    else if (bG > aG) { b.wins++; b.points += 3; a.losses++; }
    else { a.draws++; b.draws++; a.points++; b.points++; }
  }

  for (const s of map.values()) s.goalDiff = s.goalsFor - s.goalsAgainst;

  return Array.from(map.values()).sort(
    (a, b) => b.points - a.points || b.wins - a.wins || b.goalDiff - a.goalDiff || b.goalsFor - a.goalsFor || a.teamId.localeCompare(b.teamId),
  );
}

export function isRoundRobinComplete(matches: MatchWithDetails[], teamIds: string[], cycles = 1): boolean {
  if (teamIds.length < 2) return false;
  const needed = new Map<string, number>();
  for (let i = 0; i < teamIds.length; i++) {
    for (let j = i + 1; j < teamIds.length; j++) {
      const a = teamIds[i]!;
      const b = teamIds[j]!;
      needed.set(pairKey(a, b), cycles);
    }
  }
  for (const m of matches) {
    if (m.status === "cancelled") continue;
    if (m.teamIds.length !== 2) continue;
    const key = pairKey(m.teamIds[0]!, m.teamIds[1]!);
    if (needed.has(key)) needed.set(key, Math.max(0, (needed.get(key) ?? 0) - 1));
  }
  for (const v of needed.values()) if (v > 0) return false;
  return true;
}

export function countRoundRobinCycles(matches: MatchWithDetails[], teamIds: string[]): number {
  if (teamIds.length < 2) return 0;
  let cycles = 0;
  while (isRoundRobinComplete(matches, teamIds, cycles + 1)) cycles++;
  return cycles;
}

export function pairKey(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}
