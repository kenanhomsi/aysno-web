import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { fetchContacts, fetchContact } from "@/services/contacts";
import { queryKeys } from "@/queryKeys";
import type { QueryFilters } from "@/types/api";

const PAGE_SIZE = 10;

export function useContactsQuery(filters?: QueryFilters, companyId?: string, page = 1) {
  return useQuery({
    queryKey: companyId
      ? [...queryKeys.contacts.byCompany(companyId), page]
      : [...queryKeys.contacts.list(filters), page],
    queryFn: async () => {
      const offset = (page - 1) * PAGE_SIZE;
      const result = await fetchContacts({
        offset,
        limit: PAGE_SIZE,
        filters,
        companyId,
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

export { PAGE_SIZE as CONTACTS_PAGE_SIZE };

export function useContactQuery(id: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.contacts.detail(id ?? ""),
    queryFn: () => fetchContact(id!),
    enabled: enabled && !!id,
    staleTime: 60 * 1000,
  });
}
