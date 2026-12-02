export type RoundRobinPairing = { teamAId: string; teamBId: string };

export function generateRoundRobinPairings(teamIds: string[], cycles = 1): RoundRobinPairing[] {
  const ids = [...teamIds];
  if (ids.length < 2 || cycles < 1) return [];
  const out: RoundRobinPairing[] = [];
  for (let c = 0; c < cycles; c++) {
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i]!;
        const b = ids[j]!;
        if (c % 2 === 0) out.push({ teamAId: a, teamBId: b });
        else out.push({ teamAId: b, teamBId: a });
      }
    }
  }
  return out;
}

export function roundRobinTotalMatches(teamCount: number, cycles = 1): number {
  if (teamCount < 2 || cycles < 1) return 0;
  return (teamCount * (teamCount - 1) / 2) * cycles;
}
