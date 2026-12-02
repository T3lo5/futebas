import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AttendanceStatus, RoundInput } from "@/domain/rounds/types";
import {
  bulkUpsertAttendance,
  createRound,
  listAttendanceForRound,
  listRounds,
  updateRound,
  upsertAttendance,
} from "./api";

export const roundsQueryKey = ["rounds"] as const;
export const attendanceQueryKey = (roundId: string) => ["attendance", roundId] as const;

export function useRounds() {
  return useQuery({ queryKey: roundsQueryKey, queryFn: listRounds });
}

export function useCreateRound() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: RoundInput) => createRound(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: roundsQueryKey }),
  });
}

export function useUpdateRound() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RoundInput }) => updateRound(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: roundsQueryKey }),
  });
}

export function useAttendance(roundId: string | null) {
  return useQuery({
    queryKey: roundId ? attendanceQueryKey(roundId) : ["attendance", "none"],
    queryFn: () => listAttendanceForRound(roundId as string),
    enabled: Boolean(roundId),
  });
}

export function useUpsertAttendance(roundId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ playerId, status }: { playerId: string; status: AttendanceStatus }) =>
      upsertAttendance(roundId, playerId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: attendanceQueryKey(roundId) }),
  });
}

export function useBulkUpsertAttendance(roundId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entries: Array<{ playerId: string; status: AttendanceStatus }>) =>
      bulkUpsertAttendance(roundId, entries),
    onSuccess: () => qc.invalidateQueries({ queryKey: attendanceQueryKey(roundId) }),
  });
}
