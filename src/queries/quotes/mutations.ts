import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import {
  createQuote,
  updateQuote,
  deleteQuote,
  createQuoteItem,
  updateQuoteItem,
  deleteQuoteItem,
  updateQuoteStatus,
  updateCompanyState,
} from "@/services/quotes";
import { queryKeys } from "@/queryKeys";
import type { Quote, QuoteItem } from "@/types/database";
import type { QuoteStatus, CompanyState } from "@/constants/quoteStatus";
import { useMutationWithToast } from "@/hooks/useMutationWithToast";

type QuoteListPage = {
  data: Quote[];
  count: number | null;
  nextOffset?: number;
};

export function useCreateQuote() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: (quote: Omit<Quote, "id" | "created_at" | "updated_at">) =>
      createQuote(quote),
    successMessage: "Quote created successfully",
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.lists() });
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.lists() });
    },
  });
}

export function useUpdateQuote() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Omit<Quote, "id" | "created_at">>;
    }) => updateQuote(id, updates),
    successMessage: "Quote updated successfully",
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.quotes.lists() });
      const snapshot = queryClient.getQueriesData<{
        pages: QuoteListPage[];
        pageParams: unknown[];
      }>({ queryKey: queryKeys.quotes.lists() });
      queryClient.setQueriesData<{
        pages: QuoteListPage[];
        pageParams: unknown[];
      }>({ queryKey: queryKeys.quotes.lists() }, (old) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((p) => ({
            ...p,
            data: p.data.map((c) =>
              c.id === id ? ({ ...c, ...updates } as Quote) : c
            ),
          })),
        };
      });
      return { snapshot };
    },
    onError: (_err, _vars, context) => {
      (context?.snapshot ?? []).forEach(([key, data]) => {
        queryClient.setQueryData(key as QueryKey, data);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.lists() });
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.lists() });
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.quotes.detail(data.id), data);
    },
  });
}

export function useDeleteQuote() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: (id: string) => deleteQuote(id),
    successMessage: "Quote deleted successfully",
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.quotes.lists() });
      const snapshot = queryClient.getQueriesData<{
        pages: QuoteListPage[];
        pageParams: unknown[];
      }>({ queryKey: queryKeys.quotes.lists() });
      queryClient.setQueriesData<{
        pages: QuoteListPage[];
        pageParams: unknown[];
      }>({ queryKey: queryKeys.quotes.lists() }, (old) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((p) => ({
            ...p,
            data: p.data.filter((c) => c.id !== id),
            count: p.count != null ? Math.max(0, p.count - 1) : p.count,
          })),
        };
      });
      return { snapshot };
    },
    onError: (_err, _vars, context) => {
      (context?.snapshot ?? []).forEach(([key, data]) => {
        queryClient.setQueryData(key as QueryKey, data);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.lists() });
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.lists() });
    },
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.quotes.detail(id) });
    },
  });
}

export function useCreateQuoteItem() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: (item: Omit<QuoteItem, "id">) => createQuoteItem(item),
    successMessage: "Item added",
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.quotes.items(variables.quote_id),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.quotes.detail(variables.quote_id),
      });
    },
  });
}

export function useUpdateQuoteItem() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: ({
      id,
      quoteId,
      updates,
    }: {
      id: string;
      quoteId: string;
      updates: Partial<Omit<QuoteItem, "id">>;
    }) => updateQuoteItem(id, updates),
    successMessage: "Item updated",
    onSuccess: (_, { quoteId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.quotes.items(quoteId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.quotes.detail(quoteId),
      });
    },
  });
}

export function useDeleteQuoteItem() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: async ({ id, quoteId }: { id: string; quoteId: string }) => {
      await deleteQuoteItem(id);
      return { id, quoteId };
    },
    successMessage: "Item removed",
    onSuccess: (_, { quoteId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.quotes.items(quoteId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.quotes.detail(quoteId),
      });
    },
  });
}

/**
 * Mutation: update internal quote status (State 1).
 * DB trigger creates invoice when status = 'approved' or 'won'.
 */
export function useUpdateQuoteStatus() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: ({
      id,
      status,
      reviewMeta,
    }: {
      id: string;
      status: QuoteStatus;
      reviewMeta?: {
        reviewed_by?: string;
        review_comment?: string;
        note?: string;
      };
    }) => updateQuoteStatus(id, status, reviewMeta),
    successMessage: "Quote status updated",
    onSuccess: (data, { status }) => {
      queryClient.setQueryData(queryKeys.quotes.detail(data.id), data);
      // DB trigger creates invoice when status = 'approved'
      if (status === "approved") {
        queryClient.invalidateQueries({
          queryKey: queryKeys.invoices.lists(),
        });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.lists() });
    },
  });
}

/**
 * Mutation: update company state (State 2).
 * When approved → invoice is auto-created by DB trigger.
 */
export function useUpdateCompanyState() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: ({
      id,
      companyState,
    }: {
      id: string;
      companyState: CompanyState;
    }) => updateCompanyState(id, companyState),
    successMessage: "Company state updated",
    onSuccess: (data, { companyState }) => {
      queryClient.setQueryData(queryKeys.quotes.detail(data.id), data);
      // DB trigger creates invoice when company_state = 'approved'
      if (companyState === "approved") {
        queryClient.invalidateQueries({
          queryKey: queryKeys.invoices.lists(),
        });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.lists() });
    },
  });
}
