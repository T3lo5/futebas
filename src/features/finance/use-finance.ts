import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FeeLedgerKind, PaymentMethod } from "@/domain/finance/types";
import {
  createLedgerEntry,
  generateFeesForCompetence,
  getAppSettings,
  listEntriesForFees,
  listFeesByCompetence,
  listPlayerFees,
  updateDefaultMonthlyFee,
  updateMonthlyFeeAmount,
} from "./api";

export const settingsQueryKey = ["app-settings"] as const;
export const feesQueryKey = (competence: string) => ["monthly-fees", competence] as const;
export const feeEntriesQueryKey = (competence: string) => ["fee-entries", competence] as const;

export function useAppSettings() {
  return useQuery({ queryKey: settingsQueryKey, queryFn: getAppSettings });
}

export function useUpdateDefaultFee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (cents: number) => updateDefaultMonthlyFee(cents),
    onSuccess: () => qc.invalidateQueries({ queryKey: settingsQueryKey }),
  });
}

export function useFeesByCompetence(competence: string) {
  return useQuery({
    queryKey: feesQueryKey(competence),
    queryFn: () => listFeesByCompetence(competence),
    enabled: /^\d{4}-(0[1-9]|1[0-2])$/.test(competence),
  });
}

export function useFeeEntries(competence: string, feeIds: string[]) {
  return useQuery({
    queryKey: [...feeEntriesQueryKey(competence), feeIds.slice().sort().join(",")],
    queryFn: () => listEntriesForFees(feeIds),
    enabled: feeIds.length > 0,
  });
}

export function useGenerateFees(competence: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      playerIds: string[];
      amountCentsByPlayer: Record<string, number>;
      defaultCents: number;
    }) => generateFeesForCompetence({ competence, ...input }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: feesQueryKey(competence) });
      qc.invalidateQueries({ queryKey: ["fee-entries", competence] });
    },
  });
}

export function useCreateLedgerEntry(competence: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      monthlyFeeId: string;
      playerId: string;
      kind: FeeLedgerKind;
      amountCents: number;
      paidAt: string | null;
      method: PaymentMethod | null;
      notes: string | null;
    }) => createLedgerEntry(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: feesQueryKey(competence) });
      qc.invalidateQueries({ queryKey: ["fee-entries", competence] });
    },
  });
}

export function useUpdateMonthlyFeeAmount(competence: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ feeId, amountCents }: { feeId: string; amountCents: number }) =>
      updateMonthlyFeeAmount(feeId, amountCents),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: feesQueryKey(competence) });
      qc.invalidateQueries({ queryKey: ["fee-entries", competence] });
    },
  });
}

export function usePlayerFees(playerId: string | null) {
  return useQuery({
    queryKey: ["player-fees", playerId],
    queryFn: () => listPlayerFees(playerId as string),
    enabled: Boolean(playerId),
  });
}

export function usePlayerFeeEntries(playerId: string | null, feeIds: string[]) {
  return useQuery({
    queryKey: ["player-fee-entries", playerId, feeIds.slice().sort().join(",")],
    queryFn: () => listEntriesForFees(feeIds),
    enabled: Boolean(playerId) && feeIds.length > 0,
  });
}
