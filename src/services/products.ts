import { createClient } from "@/lib/supabase/client";
import { dateToStartOfDay, dateToEndOfDay } from "@/utils/dateHelpers";
import type { Product, ProductCategory } from "@/types/database";
import type { PaginationParams, QueryFilters } from "@/types/api";

export interface PaginatedResponse<T> {
  data: T[];
  count: number | null;
  error: unknown;
}

export async function fetchProducts(
  params: PaginationParams & { filters?: QueryFilters }
): Promise<PaginatedResponse<Product>> {
  const supabase = createClient();
  let query = supabase.from("product").select("*", { count: "exact" });

  const search = params.filters?.search?.trim();
  if (search) {
    query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%`);
  }

  const from = dateToStartOfDay(params.filters?.fromDate);
  if (from) {
    query = query.gte("created_at", from);
  }

  const to = dateToEndOfDay(params.filters?.toDate);
  if (to) {
    query = query.lte("created_at", to);
  }

  query = query
    .order("created_at", { ascending: false })
    .range(params.offset, params.offset + params.limit - 1);

  const { data, count, error } = await query;
  return { data: data ?? [], count, error };
}

export async function fetchProduct(id: string): Promise<Product> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("product")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

export async function fetchProductCategories(): Promise<ProductCategory[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("product_category")
    .select("*")
    .order("name");

  if (error) throw error;
  return data ?? [];
}

export async function createProduct(
  product: Omit<Product, "id" | "created_at" | "updated_at">
): Promise<Product> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("product")
    .insert(product)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateProduct(
  id: string,
  updates: Partial<Omit<Product, "id" | "created_at">>
): Promise<Product> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("product")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("product").delete().eq("id", id);
  if (error) throw error;
}

/** Fetch all active products (for dropdowns / selectors) */
export async function fetchAllActiveProducts(): Promise<Product[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("product")
    .select("*")
    .eq("is_active", true)
    .order("name");

  if (error) throw error;
  return data ?? [];
}
