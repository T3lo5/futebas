import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { generateDraw, DRAW_ALGORITHM_VERSION } from "@/domain/draw";
import type { DrawInput, DrawResult } from "@/domain/draw/types";
import { confirmDraw, getHistoryPairs, listDrawsForRound, saveDrawResult } from "./api";

export const drawsQueryKey = (roundId: string) => ["draws", roundId] as const;
export const historyPairsQueryKey = (roundId: string, playerIds: string[]) =>
  ["history-pairs", roundId, ...playerIds.slice().sort()] as const;

export function useDraws(roundId: string | null) {
  return useQuery({
    queryKey: roundId ? drawsQueryKey(roundId) : ["draws", "none"],
    queryFn: () => listDrawsForRound(roundId as string),
    enabled: Boolean(roundId),
  });
}

export function useHistoryPairs(roundId: string | null, playerIds: string[]) {
  const sorted = playerIds.slice().sort();
  return useQuery({
    queryKey: roundId ? ["history-pairs", roundId, sorted.join(",")] : ["history-pairs", "none"],
    queryFn: () => getHistoryPairs(sorted),
    enabled: Boolean(roundId) && sorted.length >= 2,
  });
}

export function useGenerateAndSaveDraw(roundId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      input: Omit<DrawInput, "roundId" | "algorithmVersion"> & { algorithmVersion?: string },
    ) => {
      const result: DrawResult = generateDraw({
        ...input,
        roundId,
        algorithmVersion: input.algorithmVersion ?? DRAW_ALGORITHM_VERSION,
      });
      return saveDrawResult(roundId, result);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: drawsQueryKey(roundId) }),
  });
}

export function useConfirmDraw(roundId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (drawId: string) => confirmDraw(roundId, drawId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: drawsQueryKey(roundId) });
      qc.invalidateQueries({ queryKey: ["rounds"] });
    },
  });
}
