import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  fetchQuotes,
  fetchQuote,
  fetchQuoteItems,
} from "@/services/quotes";
import { queryKeys } from "@/queryKeys";
import type { QueryFilters } from "@/types/api";

const PAGE_SIZE = 10;

export function useQuotesQuery(filters?: QueryFilters, page = 1) {
  return useQuery({
    queryKey: [...queryKeys.quotes.list(filters), page],
    queryFn: async () => {
      const offset = (page - 1) * PAGE_SIZE;
      const result = await fetchQuotes({
        offset,
        limit: PAGE_SIZE,
        filters,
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

export { PAGE_SIZE as QUOTES_PAGE_SIZE };

export function useQuoteQuery(id: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.quotes.detail(id ?? ""),
    queryFn: () => fetchQuote(id!),
    enabled: enabled && !!id,
    staleTime: 60 * 1000,
  });
}

export function useQuoteItemsQuery(quoteId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.quotes.items(quoteId ?? ""),
    queryFn: () => fetchQuoteItems(quoteId!),
    enabled: enabled && !!quoteId,
    staleTime: 60 * 1000,
  });
}
