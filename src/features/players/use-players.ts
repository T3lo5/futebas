import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PlayerInput } from "@/domain/players/types";
import { createPlayer, listPlayers, setPlayerActive, updatePlayer } from "./api";

export const playersQueryKey = ["players"] as const;

export function usePlayers() {
  return useQuery({
    queryKey: playersQueryKey,
    queryFn: listPlayers,
  });
}

export function useCreatePlayer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PlayerInput) => createPlayer(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: playersQueryKey }),
  });
}

export function useUpdatePlayer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: PlayerInput }) => updatePlayer(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: playersQueryKey }),
  });
}

export function useSetPlayerActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      setPlayerActive(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: playersQueryKey }),
  });
}
