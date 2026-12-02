import { useQuery } from "@tanstack/react-query";
import { fetchStatsData } from "./api";

export const statsQueryKey = ["statistics"] as const;

export function useStatsData() {
  return useQuery({
    queryKey: statsQueryKey,
    queryFn: fetchStatsData,
  });
}
