import { useQuery } from "@tanstack/react-query";
import {
  fetchPublicAssignments,
  fetchPublicAttendance,
  fetchPublicNextRound,
  fetchPublicPlayers,
  fetchPublicScorers,
  fetchPublicTeams,
} from "./api";

export function usePublicNextRound() {
  return useQuery({ queryKey: ["public", "next-round"], queryFn: fetchPublicNextRound, staleTime: 60_000 });
}

export function usePublicTeams(roundId: string | undefined) {
  return useQuery({
    queryKey: ["public", "teams", roundId],
    queryFn: () => fetchPublicTeams(roundId!),
    enabled: Boolean(roundId),
    staleTime: 60_000,
  });
}

export function usePublicPlayers() {
  return useQuery({ queryKey: ["public", "players"], queryFn: fetchPublicPlayers, staleTime: 5 * 60_000 });
}

export function usePublicScorers() {
  return useQuery({ queryKey: ["public", "scorers"], queryFn: () => fetchPublicScorers(10), staleTime: 60_000 });
}

export function usePublicAttendance(roundId: string | undefined) {
  return useQuery({
    queryKey: ["public", "attendance", roundId],
    queryFn: () => fetchPublicAttendance(roundId!),
    enabled: Boolean(roundId),
    staleTime: 60_000,
  });
}

export function usePublicAssignments(roundId: string | undefined) {
  return useQuery({
    queryKey: ["public", "assignments", roundId],
    queryFn: () => fetchPublicAssignments(roundId!),
    enabled: Boolean(roundId),
    staleTime: 60_000,
  });
}
