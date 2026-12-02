export type RawStats = {
  rounds: Array<{ id: string; round_date: string; status: string }>;
  matches: Array<{ id: string; round_id: string; status: string }>;
  matchTeams: Array<{ match_id: string; team_id: string }>;
  goals: Array<{
    match_id: string;
    team_id: string;
    player_id: string;
    goal_type: "regular" | "own_goal" | "penalty";
  }>;
  teamPlayers: Array<{ team_id: string; round_id: string; player_id: string }>;
  attendance: Array<{ round_id: string; player_id: string; status: string }>;
  teams: Array<{ id: string; round_id: string; team_index: number; name: string }>;
};

export type PlayerStats = {
  playerId: string;
  goals: number;
  ownGoals: number;
  penalties: number;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  attendanceConfirmed: number;
  attendanceTotal: number;
};

export function computePlayerStats(data: RawStats): Map<string, PlayerStats> {
  const stats = new Map<string, PlayerStats>();

  const ensure = (playerId: string): PlayerStats => {
    let s = stats.get(playerId);
    if (!s) {
      s = {
        playerId,
        goals: 0,
        ownGoals: 0,
        penalties: 0,
        matchesPlayed: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        attendanceConfirmed: 0,
        attendanceTotal: 0,
      };
      stats.set(playerId, s);
    }
    return s;
  };

  // Attendance
  for (const a of data.attendance) {
    const s = ensure(a.player_id);
    s.attendanceTotal += 1;
    if (a.status === "confirmed") s.attendanceConfirmed += 1;
  }

  // Goals
  for (const g of data.goals) {
    const s = ensure(g.player_id);
    if (g.goal_type === "own_goal") {
      s.ownGoals += 1;
    } else {
      s.goals += 1;
      if (g.goal_type === "penalty") s.penalties += 1;
    }
  }

  // Match outcomes (only finished, 2-team matches)
  const matchTeamsByMatch = new Map<string, string[]>();
  for (const mt of data.matchTeams) {
    const arr = matchTeamsByMatch.get(mt.match_id) ?? [];
    arr.push(mt.team_id);
    matchTeamsByMatch.set(mt.match_id, arr);
  }

  const goalsByMatch = new Map<string, RawStats["goals"]>();
  for (const g of data.goals) {
    const arr = goalsByMatch.get(g.match_id) ?? [];
    arr.push(g);
    goalsByMatch.set(g.match_id, arr);
  }

  const teamPlayersByTeam = new Map<string, string[]>();
  for (const tp of data.teamPlayers) {
    const arr = teamPlayersByTeam.get(tp.team_id) ?? [];
    arr.push(tp.player_id);
    teamPlayersByTeam.set(tp.team_id, arr);
  }

  for (const m of data.matches) {
    if (m.status !== "finished") continue;
    const teamIds = matchTeamsByMatch.get(m.id) ?? [];
    if (teamIds.length !== 2) continue;
    const goals = goalsByMatch.get(m.id) ?? [];

    const score: Record<string, number> = {};
    for (const tid of teamIds) score[tid] = 0;
    for (const g of goals) {
      if (g.goal_type === "own_goal") {
        const opp = teamIds.find((id) => id !== g.team_id);
        if (opp) score[opp] = (score[opp] ?? 0) + 1;
      } else if (g.team_id in score) {
        score[g.team_id] = (score[g.team_id] ?? 0) + 1;
      }
    }

    const [t1, t2] = teamIds;
    if (!t1 || !t2) continue;
    const s1 = score[t1] ?? 0;
    const s2 = score[t2] ?? 0;

    for (const tid of teamIds) {
      const players = teamPlayersByTeam.get(tid) ?? [];
      for (const pid of players) {
        const ps = ensure(pid);
        ps.matchesPlayed += 1;
        const mine = score[tid] ?? 0;
        const theirs = tid === t1 ? s2 : s1;
        if (mine > theirs) ps.wins += 1;
        else if (mine < theirs) ps.losses += 1;
        else ps.draws += 1;
      }
    }
  }

  return stats;
}

export function topScorers(stats: Map<string, PlayerStats>, limit = 20): PlayerStats[] {
  return Array.from(stats.values())
    .filter((s) => s.goals > 0)
    .sort(
      (a, b) =>
        b.goals - a.goals || b.penalties - a.penalties || a.playerId.localeCompare(b.playerId),
    )
    .slice(0, limit);
}
