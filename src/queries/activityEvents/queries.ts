import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { fetchActivityEvents } from "@/services/activityEvents";
import { queryKeys } from "@/queryKeys";

const PAGE_SIZE = 10;

export function useActivityEventsQuery(page = 1) {
  return useQuery({
    queryKey: [...queryKeys.activityEvents.list(), page],
    queryFn: async () => {
      const offset = (page - 1) * PAGE_SIZE;
      const result = await fetchActivityEvents({
        offset,
        limit: PAGE_SIZE,
      });
      return {
        data: result.data,
        count: result.count,
      };
    },
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

export { PAGE_SIZE as ACTIVITY_EVENTS_PAGE_SIZE };
