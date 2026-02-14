import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  fetchCompanies,
  fetchCompany,
  fetchCompaniesForMap,
  fetchAllCompaniesLookup,
} from "@/services/companies";
import { queryKeys } from "@/queryKeys";
import type { QueryFilters } from "@/types/api";

const PAGE_SIZE = 10;

export function useCompaniesQuery(filters?: QueryFilters, page = 1) {
  return useQuery({
    queryKey: [...queryKeys.companies.list(filters), page],
    queryFn: async () => {
      const offset = (page - 1) * PAGE_SIZE;
      const result = await fetchCompanies({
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

export { PAGE_SIZE as COMPANIES_PAGE_SIZE };

/** Fetches all companies (id + name) for dropdowns / lookup maps. */
export function useAllCompaniesQuery() {
  return useQuery({
    queryKey: [...queryKeys.companies.all, "lookup"],
    queryFn: fetchAllCompaniesLookup,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCompanyQuery(id: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.companies.detail(id ?? ""),
    queryFn: () => fetchCompany(id!),
    enabled: enabled && !!id,
    staleTime: 60 * 1000,
  });
}

export function useCompaniesForMapQuery() {
  return useQuery({
    queryKey: queryKeys.companies.map(),
    queryFn: fetchCompaniesForMap,
    staleTime: 5 * 60 * 1000,
  });
}
