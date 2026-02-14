import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { fetchAuditLogs } from "@/services/auditLogs";
import { queryKeys } from "@/queryKeys";

const PAGE_SIZE = 10;

export function useAuditLogsQuery(page = 1) {
  return useQuery({
    queryKey: [...queryKeys.auditLogs.list(), page],
    queryFn: async () => {
      const offset = (page - 1) * PAGE_SIZE;
      const result = await fetchAuditLogs({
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

export { PAGE_SIZE as AUDIT_LOGS_PAGE_SIZE };
