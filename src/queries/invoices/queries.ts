import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { fetchInvoices } from "@/services/invoices";
import { queryKeys } from "@/queryKeys";

const PAGE_SIZE = 10;

export function useInvoicesQuery(page = 1) {
  return useQuery({
    queryKey: [...queryKeys.invoices.list(), page],
    queryFn: async () => {
      const offset = (page - 1) * PAGE_SIZE;
      const result = await fetchInvoices({
        offset,
        limit: PAGE_SIZE,
      });
      return {
        data: result.data,
        count: result.count,
      };
    },
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
}

export { PAGE_SIZE as INVOICES_PAGE_SIZE };
