import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  fetchProducts,
  fetchProduct,
  fetchProductCategories,
  fetchAllActiveProducts,
} from "@/services/products";
import { queryKeys } from "@/queryKeys";
import type { QueryFilters } from "@/types/api";

const PAGE_SIZE = 10;

export function useProductsQuery(filters?: QueryFilters, page = 1) {
  return useQuery({
    queryKey: [...queryKeys.products.list(filters), page],
    queryFn: async () => {
      const offset = (page - 1) * PAGE_SIZE;
      const result = await fetchProducts({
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

export { PAGE_SIZE as PRODUCTS_PAGE_SIZE };

export function useProductQuery(id: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.products.detail(id ?? ""),
    queryFn: () => fetchProduct(id!),
    enabled: enabled && !!id,
    staleTime: 60 * 1000,
  });
}

export function useProductCategoriesQuery() {
  return useQuery({
    queryKey: queryKeys.products.categories(),
    queryFn: fetchProductCategories,
    staleTime: 5 * 60 * 1000,
  });
}

/** All active products (for dropdowns / selectors) */
export function useAllActiveProductsQuery() {
  return useQuery({
    queryKey: [...queryKeys.products.all, "allActive"],
    queryFn: fetchAllActiveProducts,
    staleTime: 2 * 60 * 1000,
  });
}
