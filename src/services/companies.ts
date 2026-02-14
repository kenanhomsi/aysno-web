import { createClient } from "@/lib/supabase/client";
import { dateToStartOfDay, dateToEndOfDay } from "@/utils/dateHelpers";
import type { Company } from "@/types/database";
import type { PaginationParams, QueryFilters } from "@/types/api";

export interface PaginatedResponse<T> {
  data: T[];
  count: number | null;
  error: unknown;
}

export async function fetchCompanies(
  params: PaginationParams & { filters?: QueryFilters }
): Promise<PaginatedResponse<Company>> {
  const supabase = createClient();
  let query = supabase.from("company").select("*", { count: "exact" });

  const search = params.filters?.search?.trim();
  if (search) {
    query = query.ilike("name", `%${search}%`);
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

export async function fetchCompaniesForMap(): Promise<
  Array<Pick<Company, "id" | "name" | "latitude" | "longitude" | "address" | "city" | "country">>
> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("company")
    .select("id, name, latitude, longitude, address, city, country")
    .not("latitude", "is", null);

  if (error) throw error;
  return data ?? [];
}

export async function fetchCompany(id: string): Promise<Company> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("company")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

export async function createCompany(
  company: Omit<Company, "id" | "created_at" | "updated_at">
): Promise<Company> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("company")
    .insert(company)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateCompany(
  id: string,
  updates: Partial<Omit<Company, "id" | "created_at">>
): Promise<Company> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("company")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCompany(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("company").delete().eq("id", id);
  if (error) throw error;
}

/** Lightweight lookup – fetches all companies (id + name only) for dropdowns / maps. */
export async function fetchAllCompaniesLookup(): Promise<
  Pick<Company, "id" | "name">[]
> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("company")
    .select("id, name")
    .order("name");

  if (error) throw error;
  return data ?? [];
}
