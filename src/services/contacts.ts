import { createClient } from "@/lib/supabase/client";
import { dateToStartOfDay, dateToEndOfDay } from "@/utils/dateHelpers";
import type { Contact } from "@/types/database";
import type { PaginationParams, QueryFilters } from "@/types/api";

export interface PaginatedResponse<T> {
  data: T[];
  count: number | null;
  error: unknown;
}

export async function fetchContacts(
  params: PaginationParams & { filters?: QueryFilters; companyId?: string }
): Promise<PaginatedResponse<Contact>> {
  const supabase = createClient();
  let query = supabase.from("contact").select("*", { count: "exact" });

  if (params.companyId) {
    query = query.eq("company_id", params.companyId);
  }

  const search = params.filters?.search?.trim();
  if (search) {
    query = query.or(
      `first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%`
    );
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

export async function fetchContact(id: string): Promise<Contact> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("contact")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

export async function createContact(
  contact: Omit<Contact, "id" | "created_at" | "updated_at">
): Promise<Contact> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("contact")
    .insert(contact)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateContact(
  id: string,
  updates: Partial<Omit<Contact, "id" | "created_at">>
): Promise<Contact> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("contact")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteContact(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("contact").delete().eq("id", id);
  if (error) throw error;
}
