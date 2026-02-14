import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import {
  createProduct,
  updateProduct,
  deleteProduct,
} from "@/services/products";
import { queryKeys } from "@/queryKeys";
import type { Product } from "@/types/database";
import { useMutationWithToast } from "@/hooks/useMutationWithToast";

type ProductListPage = {
  data: Product[];
  count: number | null;
  nextOffset?: number;
};

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: (product: Omit<Product, "id" | "created_at" | "updated_at">) =>
      createProduct(product),
    successMessage: "Product created successfully",
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.categories() });
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Omit<Product, "id" | "created_at">>;
    }) => updateProduct(id, updates),
    successMessage: "Product updated successfully",
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.products.lists() });
      const snapshot = queryClient.getQueriesData<{
        pages: ProductListPage[];
        pageParams: unknown[];
      }>({ queryKey: queryKeys.products.lists() });
      queryClient.setQueriesData<{
        pages: ProductListPage[];
        pageParams: unknown[];
      }>({ queryKey: queryKeys.products.lists() }, (old) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((p) => ({
            ...p,
            data: p.data.map((c) =>
              c.id === id ? ({ ...c, ...updates } as Product) : c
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
      queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.products.detail(data.id), data);
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: (id: string) => deleteProduct(id),
    successMessage: "Product deleted successfully",
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.products.lists() });
      const snapshot = queryClient.getQueriesData<{
        pages: ProductListPage[];
        pageParams: unknown[];
      }>({ queryKey: queryKeys.products.lists() });
      queryClient.setQueriesData<{
        pages: ProductListPage[];
        pageParams: unknown[];
      }>({ queryKey: queryKeys.products.lists() }, (old) => {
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
      queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });
    },
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.products.detail(id) });
    },
  });
}
