import { useQuery } from "@tanstack/react-query";
import {
  fetchDashboardStats,
  fetchRecentActivity,
  fetchRecentQuotes,
} from "@/services/dashboard";
import { queryKeys } from "@/queryKeys";

export function useDashboardStatsQuery() {
  return useQuery({
    queryKey: queryKeys.dashboard.stats(),
    queryFn: fetchDashboardStats,
    staleTime: 60 * 1000,
  });
}

export function useRecentActivityQuery() {
  return useQuery({
    queryKey: queryKeys.dashboard.recentActivity(),
    queryFn: fetchRecentActivity,
    staleTime: 30 * 1000,
  });
}

export function useRecentQuotesQuery() {
  return useQuery({
    queryKey: queryKeys.dashboard.recentQuotes(),
    queryFn: fetchRecentQuotes,
    staleTime: 30 * 1000,
  });
}
