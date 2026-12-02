import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GoalType, MatchStatus } from "@/domain/matches/types";
import {
  addGoal,
  createMatch,
  createRoundRobinMatches,
  deleteGoal,
  deleteMatch,
  listMatchesForRound,
  listTeamPlayersForRound,
  listTeamsForRound,
  updateMatchStatus,
} from "./api";

export const teamsQueryKey = (roundId: string) => ["teams", roundId] as const;
export const teamPlayersQueryKey = (roundId: string) => ["team-players", roundId] as const;
export const matchesQueryKey = (roundId: string) => ["matches", roundId] as const;

export function useTeams(roundId: string | null) {
  return useQuery({
    queryKey: roundId ? teamsQueryKey(roundId) : ["teams", "none"],
    queryFn: () => listTeamsForRound(roundId as string),
    enabled: Boolean(roundId),
  });
}

export function useTeamPlayers(roundId: string | null) {
  return useQuery({
    queryKey: roundId ? teamPlayersQueryKey(roundId) : ["team-players", "none"],
    queryFn: () => listTeamPlayersForRound(roundId as string),
    enabled: Boolean(roundId),
  });
}

export function useMatches(roundId: string | null) {
  return useQuery({
    queryKey: roundId ? matchesQueryKey(roundId) : ["matches", "none"],
    queryFn: () => listMatchesForRound(roundId as string),
    enabled: Boolean(roundId),
  });
}

export function useCreateMatch(roundId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { teamIds: string[]; notes?: string | null }) =>
      createMatch({ roundId, ...input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: matchesQueryKey(roundId) }),
  });
}

export function useUpdateMatchStatus(roundId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ matchId, status }: { matchId: string; status: MatchStatus }) =>
      updateMatchStatus(matchId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: matchesQueryKey(roundId) }),
  });
}

export function useDeleteMatch(roundId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (matchId: string) => deleteMatch(matchId),
    onSuccess: () => qc.invalidateQueries({ queryKey: matchesQueryKey(roundId) }),
  });
}

export function useAddGoal(roundId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      matchId: string;
      teamId: string;
      playerId: string;
      goalType: GoalType;
      minute: number | null;
    }) => addGoal({ ...input, roundId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: matchesQueryKey(roundId) }),
  });
}

export function useDeleteGoal(roundId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (goalId: string) => deleteGoal(goalId),
    onSuccess: () => qc.invalidateQueries({ queryKey: matchesQueryKey(roundId) }),
  });
}


export function useCreateRoundRobinMatches(roundId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { teamIds: string[]; cycles?: number }) =>
      createRoundRobinMatches({ roundId, ...input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: matchesQueryKey(roundId) }),
  });
}
